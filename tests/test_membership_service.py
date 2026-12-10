import os
import re
import sqlite3
import sys
import tempfile
import unittest
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch


_test_directory = tempfile.TemporaryDirectory(prefix="kronos-membership-tests-")
_test_database = Path(_test_directory.name) / "kronos-membership-test.db"
with sqlite3.connect(_test_database):
    pass
if "database" not in sys.modules:
    os.environ["KRONOS_SQLITE_PATH"] = str(_test_database)
if not os.environ.get("SESSION_SECRET_KEY"):
    os.environ["SESSION_SECRET_KEY"] = "test-only-secret-key-with-32-bytes-minimum"

import auth  # noqa: E402
import database  # noqa: E402
import membership_service  # noqa: E402
import models  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from main import DAYS_OF_WEEK, app  # noqa: E402
from sqlalchemy import create_engine, event  # noqa: E402
from sqlalchemy.exc import IntegrityError  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402


test_engine = create_engine(
    f"sqlite:///{_test_database.as_posix()}",
    connect_args={"check_same_thread": False, "timeout": 5},
)
event.listen(test_engine, "connect", database.configure_sqlite)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
models.Base.metadata.create_all(bind=test_engine)


def _override_get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def setUpModule():
    app.dependency_overrides[database.get_db] = _override_get_db


def tearDownModule():
    app.dependency_overrides.pop(database.get_db, None)
    test_engine.dispose()
    _test_directory.cleanup()


def _sample_splits():
    return [(d, f"Focus {d}", f"Workout for {d}") for d in DAYS_OF_WEEK]


class MembershipDateAndServiceTests(unittest.TestCase):
    def setUp(self):
        with SessionLocal() as db:
            db.query(models.Membership).delete()
            db.query(models.WorkoutPlan).delete()
            db.query(models.Member).delete()
            db.query(models.MembershipPlan).delete()
            db.query(models.AdminSession).delete()
            db.query(models.AdminLoginAttempt).delete()
            db.query(models.Admin).delete()
            db.add(models.Admin(username="owner", password_hash=auth.hash_password("A-test-password-long-enough-2026"), is_active=True))
            db.commit()
            membership_service.ensure_membership_plans(db)

    def test_add_calendar_months_month_end_and_leap_years(self):
        # Non-leap Jan 31 -> Feb 28
        self.assertEqual(membership_service.add_calendar_months(date(2026, 1, 31), 1), date(2026, 2, 28))
        # Leap year Jan 31 -> Feb 29
        self.assertEqual(membership_service.add_calendar_months(date(2024, 1, 31), 1), date(2024, 2, 29))
        # Month-end 3, 6, 12 months
        self.assertEqual(membership_service.add_calendar_months(date(2026, 1, 31), 3), date(2026, 4, 30))
        self.assertEqual(membership_service.add_calendar_months(date(2026, 8, 31), 6), date(2027, 2, 28))
        self.assertEqual(membership_service.add_calendar_months(date(2024, 2, 29), 12), date(2025, 2, 28))
        self.assertEqual(membership_service.add_calendar_months(date(2024, 2, 29), 48), date(2028, 2, 29))

    def test_inclusive_expiry_and_no_drift_across_renewals(self):
        # Jan 1 + 1 Month -> inclusive expiry Jan 31; renewal starts Feb 1 -> Feb 28
        exp1 = membership_service.calculate_inclusive_expiry(date(2026, 1, 1), 1)
        self.assertEqual(exp1, date(2026, 1, 31))
        exp2 = membership_service.calculate_inclusive_expiry(exp1 + timedelta(days=1), 1)
        self.assertEqual(exp2, date(2026, 2, 28))
        # Leap year Feb 1..Feb 29
        exp_leap = membership_service.calculate_inclusive_expiry(date(2024, 2, 1), 1)
        self.assertEqual(exp_leap, date(2024, 2, 29))

    def test_asia_kolkata_timezone_offset(self):
        fixed_utc = datetime(2026, 12, 10, 19, 0, tzinfo=timezone.utc)  # 00:30 IST next day (Dec 11)
        with patch.object(membership_service, "datetime") as mock_dt:
            mock_dt.now.return_value = fixed_utc.astimezone(membership_service.KOLKATA_TZ)
            self.assertEqual(membership_service.today_ist(), date(2026, 12, 11))

    def test_active_renewal_starts_day_after_expiry_and_preserves_history(self):
        today = date(2026, 12, 10)
        with SessionLocal() as db:
            member, first = membership_service.create_member_with_membership(
                db,
                full_name="Arjun Verma",
                username="9876500001",
                password="password123",
                trainer_name="Coach Vikram",
                has_diet_plan=True,
                diet_details="High protein",
                plan_code="1_month",
                joined_date_raw="2026-12-01",
                workout_splits=_sample_splits(),
            )
            self.assertEqual(first.start_date, date(2026, 12, 1))
            self.assertEqual(first.expiry_date, date(2026, 12, 31))
            self.assertTrue(first.is_current)

            second = membership_service.renew_membership(
                db,
                member_id=member.id,
                plan_code="3_months",
                reference_date=today,
            )
            # Active renewal MUST start the day AFTER 2026-12-31 -> 2027-01-01
            self.assertEqual(second.start_date, date(2027, 1, 1))
            self.assertEqual(second.expiry_date, date(2027, 3, 31))
            self.assertTrue(second.is_current)
            self.assertEqual(second.renewed_from_id, first.id)
            self.assertGreater(second.start_date, first.expiry_date)

            detail = membership_service.get_member_with_history(db, member.id, reference_date=today)
            self.assertIsNotNone(detail)
            overview, history, plans_dict = detail
            self.assertEqual(overview.status, membership_service.STATUS_ACTIVE)
            self.assertEqual(len(history), 2)
            self.assertFalse(history[1].is_current)
            self.assertEqual(history[1].expiry_date, date(2026, 12, 31))
            self.assertEqual(len(plans_dict), 7)

    def test_expired_renewal_restarts_from_today_ist(self):
        today = date(2026, 12, 10)
        with SessionLocal() as db:
            member, first = membership_service.create_member_with_membership(
                db,
                full_name="Karan Mehta",
                username="9876500002",
                password="password123",
                trainer_name="Coach Rakesh",
                has_diet_plan=False,
                diet_details=None,
                plan_code="1_month",
                joined_date_raw="2026-10-01",
                workout_splits=_sample_splits(),
            )
            self.assertEqual(first.expiry_date, date(2026, 10, 31))
            detail_before = membership_service.get_member_with_history(db, member.id, reference_date=today)
            self.assertEqual(detail_before[0].status, membership_service.STATUS_EXPIRED)

            renewed = membership_service.renew_membership(
                db,
                member_id=member.id,
                plan_code="6_months",
                reference_date=today,
            )
            self.assertEqual(renewed.start_date, today)
            self.assertEqual(renewed.expiry_date, date(2027, 6, 9))
            detail_after = membership_service.get_member_with_history(db, member.id, reference_date=today)
            self.assertEqual(detail_after[0].status, membership_service.STATUS_ACTIVE)
            self.assertEqual(len(detail_after[1]), 2)

    def test_unassigned_legacy_member_and_deactivation_rules(self):
        today = date(2026, 12, 10)
        with SessionLocal() as db:
            legacy = models.Member(
                username="9876500003",
                full_name="Legacy Athlete",
                password_hash=auth.hash_password("legacy123"),
                trainer_name="Coach Vikram",
                has_diet_plan=False,
                is_active=True,
                joined_date=date(2026, 9, 10),
            )
            db.add(legacy)
            db.commit()
            db.refresh(legacy)

            detail = membership_service.get_member_with_history(db, legacy.id, reference_date=today)
            self.assertEqual(detail[0].status, membership_service.STATUS_UNASSIGNED)
            self.assertEqual(len(detail[1]), 0)

            # Deactivate prevents renewal until reactivated
            membership_service.deactivate_member(db, member_id=legacy.id)
            detail_deact = membership_service.get_member_with_history(db, legacy.id, reference_date=today)
            self.assertEqual(detail_deact[0].status, membership_service.STATUS_DEACTIVATED)

            with self.assertRaises(membership_service.MembershipRuleError):
                membership_service.renew_membership(db, member_id=legacy.id, plan_code="1_month", reference_date=today)

            membership_service.reactivate_member(db, member_id=legacy.id)
            assigned = membership_service.renew_membership(db, member_id=legacy.id, plan_code="12_months", reference_date=today)
            self.assertEqual(assigned.start_date, today)
            self.assertEqual(assigned.expiry_date, date(2027, 12, 9))

    def test_duplicate_current_membership_blocked_by_sqlite_index_and_on_delete_restrict(self):
        with SessionLocal() as db:
            member, _ = membership_service.create_member_with_membership(
                db,
                full_name="Constraint Guard",
                username="9876500004",
                password="password123",
                trainer_name="Coach Vikram",
                has_diet_plan=False,
                diet_details=None,
                plan_code="1_month",
                joined_date_raw="2026-12-10",
                workout_splits=_sample_splits(),
            )
            plan = membership_service.get_plan_by_code(db, "3_months")
            db.add(
                models.Membership(
                    member_id=member.id,
                    plan_id=plan.id,
                    start_date=date(2027, 1, 10),
                    expiry_date=date(2027, 4, 9),
                    is_current=True,
                )
            )
            with self.assertRaises(IntegrityError):
                db.commit()
            db.rollback()

            # ON DELETE RESTRICT protects membership history from direct SQL delete
            with self.assertRaises(IntegrityError):
                db.delete(member)
                db.commit()
            db.rollback()

    def test_transaction_rollback_on_create_failure(self):
        with SessionLocal() as db:
            with patch("models.WorkoutPlan", side_effect=RuntimeError("Simulated workout insert crash")):
                with self.assertRaises(RuntimeError):
                    membership_service.create_member_with_membership(
                        db,
                        full_name="Rollback Check",
                        username="9876500005",
                        password="password123",
                        trainer_name="Coach Vikram",
                        has_diet_plan=False,
                        diet_details=None,
                        plan_code="1_month",
                        joined_date_raw="2026-12-10",
                        workout_splits=_sample_splits(),
                    )
            self.assertEqual(db.query(models.Member).count(), 0)
            self.assertEqual(db.query(models.Membership).count(), 0)
            self.assertEqual(db.query(models.WorkoutPlan).count(), 0)

    def test_dashboard_stats_upcoming_expiries_and_filtering(self):
        today = date(2026, 12, 10)
        with SessionLocal() as db:
            # Active expiring in 5 days (2026-11-16 + 1 month -> 2026-12-15)
            membership_service.create_member_with_membership(
                db,
                full_name="Soon Expiring",
                username="9876500010",
                password="password123",
                trainer_name="Coach Vikram",
                has_diet_plan=False,
                diet_details=None,
                plan_code="1_month",
                joined_date_raw="2026-11-16",
                workout_splits=_sample_splits(),
            )
            # Expired member
            membership_service.create_member_with_membership(
                db,
                full_name="Already Expired",
                username="9876500011",
                password="password123",
                trainer_name="Coach Simran",
                has_diet_plan=False,
                diet_details=None,
                plan_code="1_month",
                joined_date_raw="2026-10-01",
                workout_splits=_sample_splits(),
            )
            # Deactivated member
            deact_member, _ = membership_service.create_member_with_membership(
                db,
                full_name="Paused Athlete",
                username="9876500012",
                password="password123",
                trainer_name="Coach Raghav",
                has_diet_plan=False,
                diet_details=None,
                plan_code="12_months",
                joined_date_raw="2026-12-01",
                workout_splits=_sample_splits(),
            )
            membership_service.deactivate_member(db, member_id=deact_member.id)

            data = membership_service.get_dashboard_data(db, reference_date=today)
            self.assertEqual(data["stats"]["total_members"], 3)
            self.assertEqual(data["stats"]["active_members"], 1)
            self.assertEqual(data["stats"]["expired_members"], 1)
            self.assertEqual(data["stats"]["deactivated_members"], 1)
            self.assertEqual(data["stats"]["upcoming_expiries_count"], 1)
            self.assertEqual(data["upcoming_expiries"][0].member.username, "9876500010")

            filtered = membership_service.get_dashboard_data(
                db, query="simran", status_filter="expired", plan_filter="1_month", reference_date=today
            )
            self.assertEqual(len(filtered["filtered_overviews"]), 1)
            self.assertEqual(filtered["filtered_overviews"][0].member.username, "9876500011")


class MembershipRouteSecurityTests(unittest.TestCase):
    password = "A-test-password-long-enough-2026"

    def setUp(self):
        with SessionLocal() as db:
            db.query(models.Membership).delete()
            db.query(models.WorkoutPlan).delete()
            db.query(models.Member).delete()
            db.query(models.MembershipPlan).delete()
            db.query(models.AdminSession).delete()
            db.query(models.AdminLoginAttempt).delete()
            db.query(models.Admin).delete()
            db.add(models.Admin(username="owner", password_hash=auth.hash_password(self.password), is_active=True))
            db.commit()
            membership_service.ensure_membership_plans(db)
        self.client = TestClient(app, follow_redirects=False)

    def tearDown(self):
        self.client.close()

    def _login(self) -> str:
        page = self.client.get("/admin/login")
        csrf_login = re.search(r'name="csrf_token" value="([^"]+)"', page.text).group(1)
        resp = self.client.post(
            "/admin/login",
            data={"username": "owner", "password": self.password, "csrf_token": csrf_login},
        )
        self.assertEqual(resp.status_code, 303)
        raw_token = self.client.cookies.get(auth.ADMIN_SESSION_COOKIE)
        token_hash = auth.hashlib.sha256(raw_token.encode("ascii")).hexdigest()
        with SessionLocal() as db:
            return db.get(models.AdminSession, token_hash).csrf_token

    def test_routes_require_auth_and_csrf_and_disable_hard_delete(self):
        # Unauthenticated requests redirect
        self.assertEqual(self.client.get("/admin/members/1").status_code, 302)
        self.assertEqual(self.client.post("/admin/members/1/renew", data={"plan_code": "1_month", "csrf_token": "x"}).status_code, 302)
        self.assertEqual(self.client.post("/admin/members/1/deactivate", data={"csrf_token": "x"}).status_code, 302)
        self.assertEqual(self.client.post("/admin/members/1/reactivate", data={"csrf_token": "x"}).status_code, 302)
        self.assertEqual(self.client.post("/admin/members/1/delete", data={"csrf_token": "x"}).status_code, 302)

        csrf = self._login()

        # Backend validation rejects invalid phone and invalid plan_code
        bad_resp = self.client.post(
            "/admin/members/new",
            data={
                "full_name": "Test User",
                "username": "bad-phone",
                "password": "password123",
                "plan_code": "1_month",
                "csrf_token": csrf,
            },
        )
        self.assertEqual(bad_resp.status_code, 303)
        self.assertIn("error=", bad_resp.headers["location"])

        bad_plan = self.client.post(
            "/admin/members/new",
            data={
                "full_name": "Test User",
                "username": "9876511111",
                "password": "password123",
                "plan_code": "99_months",
                "csrf_token": csrf,
            },
        )
        self.assertEqual(bad_plan.status_code, 303)
        self.assertIn("error=", bad_plan.headers["location"])
        with SessionLocal() as db:
            self.assertEqual(db.query(models.Member).count(), 0)

        # Valid create
        ok_resp = self.client.post(
            "/admin/members/new",
            data={
                "full_name": "Vikramaditya Singh",
                "username": "9876511111",
                "password": "password123",
                "trainer_name": "Coach Vikram",
                "plan_code": "3_months",
                "joined_date": "2026-12-01",
                "csrf_token": csrf,
            },
        )
        self.assertEqual(ok_resp.status_code, 303)
        self.assertIn("/admin/members/", ok_resp.headers["location"])

        with SessionLocal() as db:
            member = db.query(models.Member).one()
            member_id = member.id

        # Profile loads cleanly
        self.assertEqual(self.client.get(f"/admin/members/{member_id}").status_code, 200)

        # CSRF check on renew/deactivate/delete
        self.assertEqual(
            self.client.post(f"/admin/members/{member_id}/renew", data={"plan_code": "1_month", "csrf_token": "bad"}).status_code,
            403,
        )
        self.assertEqual(
            self.client.post(f"/admin/members/{member_id}/delete", data={"csrf_token": "bad"}).status_code,
            403,
        )

        # Hard delete is permanently disabled (410 Gone) and preserves member + history
        del_resp = self.client.post(f"/admin/members/{member_id}/delete", data={"csrf_token": csrf})
        self.assertEqual(del_resp.status_code, 410)
        with SessionLocal() as db:
            self.assertEqual(db.query(models.Member).count(), 1)
            self.assertEqual(db.query(models.Membership).count(), 1)

        # Renew, deactivate, reactivate flow
        renew_resp = self.client.post(
            f"/admin/members/{member_id}/renew",
            data={"plan_code": "1_month", "csrf_token": csrf},
        )
        self.assertEqual(renew_resp.status_code, 303)
        self.assertIn("success=", renew_resp.headers["location"])

        deact_resp = self.client.post(
            f"/admin/members/{member_id}/deactivate",
            data={"csrf_token": csrf},
        )
        self.assertEqual(deact_resp.status_code, 303)
        self.assertIn("success=", deact_resp.headers["location"])

        # Renew while deactivated fails cleanly
        blocked_renew = self.client.post(
            f"/admin/members/{member_id}/renew",
            data={"plan_code": "1_month", "csrf_token": csrf},
        )
        self.assertEqual(blocked_renew.status_code, 303)
        self.assertIn("error=", blocked_renew.headers["location"])

        react_resp = self.client.post(
            f"/admin/members/{member_id}/reactivate",
            data={"csrf_token": csrf},
        )
        self.assertEqual(react_resp.status_code, 303)
        self.assertIn("success=", react_resp.headers["location"])


if __name__ == "__main__":
    unittest.main()
