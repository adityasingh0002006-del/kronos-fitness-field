import hashlib
import os
import re
import sqlite3
import tempfile
import unittest
from datetime import timedelta
from pathlib import Path


_test_directory = tempfile.TemporaryDirectory(prefix="kronos-auth-tests-")
_test_database = Path(_test_directory.name) / "kronos-test.db"
with sqlite3.connect(_test_database):
    pass
os.environ["KRONOS_SQLITE_PATH"] = str(_test_database)
os.environ["SESSION_SECRET_KEY"] = "test-only-secret-key-with-32-bytes-minimum"

import auth  # noqa: E402
import models  # noqa: E402
from database import Base, SessionLocal, engine  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from main import app  # noqa: E402


Base.metadata.create_all(bind=engine)


def tearDownModule():
    engine.dispose()
    _test_directory.cleanup()


class AdminAuthTests(unittest.TestCase):
    password = "A-test-password-long-enough-2026"

    def setUp(self):
        with SessionLocal() as db:
            db.query(models.AdminSession).delete()
            db.query(models.AdminLoginAttempt).delete()
            db.query(models.WorkoutPlan).delete()
            db.query(models.Member).delete()
            db.query(models.Admin).delete()
            db.add(models.Admin(username="owner", password_hash=auth.hash_password(self.password), is_active=True))
            db.commit()
        self.client = TestClient(app, follow_redirects=False)

    def tearDown(self):
        self.client.close()

    def login_form(self, username="owner", password=None):
        page = self.client.get("/admin/login")
        self.assertEqual(page.status_code, 200)
        member_cookies = [value.decode("latin1") for name, value in page.headers.raw if name.lower() == b"set-cookie" and b"kronos_session=" in value]
        if member_cookies:
            self.member_cookie = member_cookies[0]
        token = re.search(r'name="csrf_token" value="([^"]+)"', page.text)
        self.assertIsNotNone(token)
        return {"username": username, "password": password or self.password, "csrf_token": token.group(1)}

    def login(self):
        response = self.client.post("/admin/login", data=self.login_form())
        self.assertEqual(response.status_code, 303)
        self.assertTrue(self.client.cookies.get(auth.ADMIN_SESSION_COOKIE))
        return self.client.cookies.get(auth.ADMIN_SESSION_COOKIE)

    def test_valid_login_creates_opaque_server_session(self):
        raw_token = self.login()
        token_hash = hashlib.sha256(raw_token.encode("ascii")).hexdigest()
        with SessionLocal() as db:
            row = db.get(models.AdminSession, token_hash)
            self.assertIsNotNone(row)
            self.assertNotEqual(row.token_hash, raw_token)
        self.assertIn("httponly", self.member_cookie.lower())
        self.assertIn("samesite=lax", self.member_cookie.lower())
        self.assertEqual(self.client.get("/admin/dashboard").status_code, 200)

    def test_invalid_login_is_generic(self):
        response = self.client.post("/admin/login", data=self.login_form(password="incorrect"))
        self.assertEqual(response.status_code, 401)
        self.assertIn("Invalid username or password.", response.text)
        with SessionLocal() as db:
            self.assertEqual(db.query(models.AdminLoginAttempt).count(), 1)

    def test_rate_limit_blocks_after_five_failures(self):
        for _ in range(5):
            response = self.client.post("/admin/login", data=self.login_form(password="incorrect"))
            self.assertEqual(response.status_code, 401)
        response = self.client.post("/admin/login", data=self.login_form(password="incorrect"))
        self.assertEqual(response.status_code, 429)

    def test_logout_revokes_server_session(self):
        raw_token = self.login()
        token_hash = hashlib.sha256(raw_token.encode("ascii")).hexdigest()
        with SessionLocal() as db:
            row = db.get(models.AdminSession, token_hash)
            csrf = row.csrf_token
        response = self.client.post("/admin/logout", data={"csrf_token": csrf})
        self.assertEqual(response.status_code, 303)
        with SessionLocal() as db:
            self.assertIsNone(db.get(models.AdminSession, token_hash))
        self.assertEqual(self.client.get("/admin/dashboard").status_code, 302)

    def test_expired_session_does_not_authorize_dashboard(self):
        raw_token, row = None, None
        with SessionLocal() as db:
            admin = db.query(models.Admin).one()
            raw_token, row = auth.create_admin_session(db, admin)
            row.expires_at = auth.utc_now() - timedelta(seconds=1)
            db.commit()
        self.client.cookies.set(auth.ADMIN_SESSION_COOKIE, raw_token, domain="testserver.local", path="/")
        self.assertEqual(self.client.get("/admin/dashboard").status_code, 302)

    def test_idle_expired_session_does_not_authorize_dashboard(self):
        with SessionLocal() as db:
            admin = db.query(models.Admin).one()
            raw_token, row = auth.create_admin_session(db, admin)
            row.last_activity_at = auth.utc_now() - auth.SESSION_IDLE_LIFETIME - timedelta(seconds=1)
            db.commit()
        self.client.cookies.set(auth.ADMIN_SESSION_COOKIE, raw_token, domain="testserver.local", path="/")
        self.assertEqual(self.client.get("/admin/dashboard").status_code, 302)

    def test_inactive_admin_cannot_log_in_or_use_existing_session(self):
        raw_token = self.login()
        with SessionLocal() as db:
            admin = db.query(models.Admin).one()
            admin.is_active = False
            db.commit()
        self.assertEqual(self.client.get("/admin/dashboard").status_code, 302)
        self.client.cookies.clear()
        response = self.client.post("/admin/login", data=self.login_form())
        self.assertEqual(response.status_code, 401)
        self.assertIsNotNone(raw_token)

    def test_unauthorized_dashboard_and_member_management_are_blocked(self):
        self.assertEqual(self.client.get("/admin/dashboard").status_code, 302)
        response = self.client.post(
            "/admin/members/new",
            data={"full_name": "Unauthorized", "username": "000", "password": "unused", "csrf_token": "x"},
        )
        self.assertEqual(response.status_code, 302)
        with SessionLocal() as db:
            self.assertEqual(db.query(models.Member).count(), 0)

    def test_csrf_required_for_login_and_member_changes(self):
        form = self.login_form()
        form["csrf_token"] = "invalid-token"
        response = self.client.post("/admin/login", data=form)
        self.assertEqual(response.status_code, 403)

        self.login()
        response = self.client.post(
            "/admin/members/new",
            data={"full_name": "Unauthorized", "username": "000", "password": "unused", "csrf_token": "invalid-token"},
        )
        self.assertEqual(response.status_code, 403)
        with SessionLocal() as db:
            self.assertEqual(db.query(models.Member).count(), 0)

    def test_session_persists_across_engine_restart(self):
        raw_token = self.login()
        self.client.close()
        engine.dispose()
        self.client = TestClient(app, follow_redirects=False)
        self.client.cookies.set(auth.ADMIN_SESSION_COOKIE, raw_token, domain="testserver.local", path="/")
        self.assertEqual(self.client.get("/admin/dashboard").status_code, 200)

    def test_cookies_are_secure_when_served_over_https(self):
        client = TestClient(app, base_url="https://testserver", follow_redirects=False)
        try:
            page = client.get("/admin/login")
            member_cookie = next(value.decode("latin1") for name, value in page.headers.raw if name.lower() == b"set-cookie" and b"kronos_session=" in value)
            self.assertIn("secure", member_cookie.lower())
            csrf = re.search(r'name="csrf_token" value="([^"]+)"', page.text).group(1)
            response = client.post("/admin/login", data={"username": "owner", "password": self.password, "csrf_token": csrf})
            admin_cookie = next(value.decode("latin1") for name, value in response.headers.raw if name.lower() == b"set-cookie" and b"kronos_admin_session=" in value)
            self.assertIn("secure", admin_cookie.lower())
            self.assertIn("httponly", admin_cookie.lower())
            self.assertIn("samesite=lax", admin_cookie.lower())
        finally:
            client.close()


if __name__ == "__main__":
    unittest.main()
