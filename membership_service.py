import calendar
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
import re
from typing import Iterable
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

import auth
import models


try:
    KOLKATA_TZ = ZoneInfo("Asia/Kolkata")
except ZoneInfoNotFoundError:
    # Asia/Kolkata has a fixed UTC+05:30 offset with no DST.
    KOLKATA_TZ = timezone(timedelta(hours=5, minutes=30), name="Asia/Kolkata")

CANONICAL_PLANS = (
    ("1_month", "1 Month", 1),
    ("3_months", "3 Months", 3),
    ("6_months", "6 Months", 6),
    ("12_months", "12 Months", 12),
)

VALID_PLAN_CODES = {code for code, _name, _months in CANONICAL_PLANS}
VALID_STATUS_FILTERS = {"all", "active", "expired", "unassigned", "deactivated"}
PHONE_PATTERN = re.compile(r"^[0-9]{10}$")

STATUS_ACTIVE = "Active"
STATUS_EXPIRED = "Expired"
STATUS_DEACTIVATED = "Deactivated"
STATUS_UNASSIGNED = "Unassigned"


class MembershipValidationError(ValueError):
    """Raised when submitted member or membership data fails backend validation."""


class MembershipRuleError(ValueError):
    """Raised when a business lifecycle rule is violated (e.g., renewing deactivated member)."""


class DuplicateMemberError(ValueError):
    """Raised when a member with the same phone/username already exists."""


class MemberNotFoundError(LookupError):
    """Raised when a target member does not exist."""


@dataclass(frozen=True)
class MemberOverview:
    member: models.Member
    current_membership: models.Membership | None
    current_plan: models.MembershipPlan | None
    status: str
    days_remaining: int | None


def now_ist() -> datetime:
    return datetime.now(KOLKATA_TZ)


def today_ist() -> date:
    return now_ist().date()


def add_calendar_months(base_date: date, months: int) -> date:
    """Add calendar months to base_date, clamping to the target month's last valid day."""
    if months <= 0:
        raise MembershipValidationError("Duration months must be a positive integer.")
    total_months = (base_date.year * 12 + (base_date.month - 1)) + months
    target_year = total_months // 12
    target_month = (total_months % 12) + 1
    last_day_of_target = calendar.monthrange(target_year, target_month)[1]
    target_day = min(base_date.day, last_day_of_target)
    return date(target_year, target_month, target_day)


def calculate_inclusive_expiry(start_date: date, duration_months: int) -> date:
    """Calculate inclusive expiry date so consecutive renewals start at expiry + 1 day without drift."""
    return add_calendar_months(start_date, duration_months) - timedelta(days=1)


def parse_iso_date(raw_value: str | None, *, default: date | None = None) -> date:
    if raw_value is None or not raw_value.strip():
        if default is not None:
            return default
        raise MembershipValidationError("Date is required.")
    try:
        parsed = date.fromisoformat(raw_value.strip())
    except ValueError as exc:
        raise MembershipValidationError("Invalid date format. Expected YYYY-MM-DD.") from exc

    min_date = date(2000, 1, 1)
    max_date = today_ist() + timedelta(days=366)
    if parsed < min_date or parsed > max_date:
        raise MembershipValidationError("Date is outside the allowed range.")
    return parsed


def validate_member_fields(
    *,
    full_name: str,
    username: str,
    trainer_name: str,
    password: str | None = None,
    password_required: bool = True,
) -> tuple[str, str, str, str | None]:
    clean_name = " ".join((full_name or "").strip().split())
    if len(clean_name) < 2 or len(clean_name) > 100:
        raise MembershipValidationError("Full name must be between 2 and 100 characters.")

    clean_phone = (username or "").strip()
    if not PHONE_PATTERN.fullmatch(clean_phone):
        raise MembershipValidationError("Phone number must be exactly 10 digits.")

    clean_trainer = " ".join((trainer_name or "Floor Trainer (General)").strip().split())
    if not clean_trainer:
        clean_trainer = "Floor Trainer (General)"
    if len(clean_trainer) > 100:
        raise MembershipValidationError("Trainer name must not exceed 100 characters.")

    clean_password: str | None = None
    if password is not None and password.strip():
        candidate = password.strip()
        encoded_len = len(candidate.encode("utf-8"))
        if encoded_len < 6 or encoded_len > 72:
            raise MembershipValidationError("Password must be between 6 and 72 bytes.")
        clean_password = candidate
    elif password_required:
        raise MembershipValidationError("Password is required (6 to 72 bytes).")

    return clean_name, clean_phone, clean_trainer, clean_password


def ensure_membership_plans(db: Session) -> list[models.MembershipPlan]:
    plans = (
        db.execute(
            select(models.MembershipPlan)
            .where(models.MembershipPlan.is_active.is_(True))
            .order_by(models.MembershipPlan.duration_months.asc())
        )
        .scalars()
        .all()
    )
    if len(plans) == len(CANONICAL_PLANS):
        return plans

    existing_by_code = {
        p.code: p
        for p in db.execute(select(models.MembershipPlan)).scalars().all()
    }
    created = False
    for code, name, duration_months in CANONICAL_PLANS:
        plan = existing_by_code.get(code)
        if plan is None:
            db.add(
                models.MembershipPlan(
                    code=code,
                    name=name,
                    duration_months=duration_months,
                    is_active=True,
                )
            )
            created = True
        elif not plan.is_active or plan.name != name or plan.duration_months != duration_months:
            plan.name = name
            plan.duration_months = duration_months
            plan.is_active = True
            created = True

    if created:
        db.flush()
        db.commit()

    return (
        db.execute(
            select(models.MembershipPlan)
            .where(models.MembershipPlan.is_active.is_(True))
            .order_by(models.MembershipPlan.duration_months.asc())
        )
        .scalars()
        .all()
    )


def get_plan_by_code(db: Session, plan_code: str) -> models.MembershipPlan:
    ensure_membership_plans(db)
    clean_code = (plan_code or "").strip()
    if clean_code not in VALID_PLAN_CODES:
        raise MembershipValidationError("Please select a valid membership plan (1, 3, 6, or 12 Months).")
    plan = (
        db.execute(
            select(models.MembershipPlan).where(
                models.MembershipPlan.code == clean_code,
                models.MembershipPlan.is_active.is_(True),
            )
        )
        .scalars()
        .first()
    )
    if plan is None:
        raise MembershipValidationError("Selected membership plan is unavailable.")
    return plan


def get_current_membership(member: models.Member) -> models.Membership | None:
    for m in member.memberships:
        if m.is_current:
            return m
    return None


def compute_member_status(
    member: models.Member,
    current_membership: models.Membership | None,
    *,
    reference_date: date | None = None,
) -> tuple[str, int | None]:
    if not member.is_active:
        return STATUS_DEACTIVATED, None
    if current_membership is None:
        return STATUS_UNASSIGNED, None
    today = reference_date or today_ist()
    days_remaining = (current_membership.expiry_date - today).days
    if days_remaining >= 0:
        return STATUS_ACTIVE, days_remaining
    return STATUS_EXPIRED, days_remaining


def build_member_overview(
    member: models.Member,
    *,
    reference_date: date | None = None,
) -> MemberOverview:
    current = get_current_membership(member)
    status, days_remaining = compute_member_status(member, current, reference_date=reference_date)
    return MemberOverview(
        member=member,
        current_membership=current,
        current_plan=current.plan if current else None,
        status=status,
        days_remaining=days_remaining,
    )


def create_member_with_membership(
    db: Session,
    *,
    full_name: str,
    username: str,
    password: str,
    trainer_name: str,
    has_diet_plan: bool,
    diet_details: str | None,
    plan_code: str,
    joined_date_raw: str | None,
    workout_splits: Iterable[tuple[str, str, str]],
    admin_id: int | None = None,
    notes: str | None = None,
) -> tuple[models.Member, models.Membership]:
    clean_name, clean_phone, clean_trainer, clean_password = validate_member_fields(
        full_name=full_name,
        username=username,
        trainer_name=trainer_name,
        password=password,
        password_required=True,
    )
    assert clean_password is not None
    joined_date = parse_iso_date(joined_date_raw, default=today_ist())
    plan = get_plan_by_code(db, plan_code)
    expiry_date = calculate_inclusive_expiry(joined_date, plan.duration_months)

    existing = (
        db.execute(select(models.Member).where(models.Member.username == clean_phone))
        .scalars()
        .first()
    )
    if existing is not None:
        raise DuplicateMemberError(f"Athlete with phone {clean_phone} already exists.")

    clean_diet = diet_details.strip() if (has_diet_plan and diet_details and diet_details.strip()) else None
    clean_notes = notes.strip() if (notes and notes.strip()) else None

    try:
        new_member = models.Member(
            username=clean_phone,
            full_name=clean_name,
            password_hash=auth.hash_password(clean_password),
            trainer_name=clean_trainer,
            has_diet_plan=bool(has_diet_plan),
            diet_details=clean_diet,
            joined_date=joined_date,
            is_active=True,
            deactivated_at=None,
            notes=clean_notes,
        )
        db.add(new_member)
        db.flush()

        initial_membership = models.Membership(
            member_id=new_member.id,
            plan_id=plan.id,
            start_date=joined_date,
            expiry_date=expiry_date,
            is_current=True,
            renewed_from_id=None,
            created_by_admin_id=admin_id,
            notes="Initial enrollment",
        )
        db.add(initial_membership)

        for day, muscle, exercises in workout_splits:
            db.add(
                models.WorkoutPlan(
                    member_id=new_member.id,
                    day_of_week=day,
                    muscle_group=(muscle or "REST & RECOVERY").strip()[:100],
                    exercise_list=(exercises or "Rest day protocol.").strip(),
                )
            )

        db.commit()
        db.refresh(new_member)
        db.refresh(initial_membership)
        return new_member, initial_membership
    except IntegrityError as exc:
        db.rollback()
        raise DuplicateMemberError(f"Athlete with phone {clean_phone} already exists.") from exc
    except Exception:
        db.rollback()
        raise


def renew_membership(
    db: Session,
    *,
    member_id: int,
    plan_code: str,
    admin_id: int | None = None,
    notes: str | None = None,
    reference_date: date | None = None,
) -> models.Membership:
    today = reference_date or today_ist()
    plan = get_plan_by_code(db, plan_code)

    member = (
        db.execute(
            select(models.Member)
            .options(selectinload(models.Member.memberships))
            .where(models.Member.id == member_id)
        )
        .scalars()
        .first()
    )
    if member is None:
        raise MemberNotFoundError("Athlete not found.")
    if not member.is_active:
        raise MembershipRuleError("Deactivated members cannot renew until reactivated.")

    current = get_current_membership(member)
    if current is not None and current.expiry_date >= today:
        # Active renewal starts the day AFTER the inclusive expiry date
        new_start_date = current.expiry_date + timedelta(days=1)
        default_note = f"Active renewal extending from {current.expiry_date.isoformat()}"
    else:
        # Expired or Unassigned starts today in Asia/Kolkata
        new_start_date = today
        default_note = "Renewal from expired/unassigned state" if current else "Initial plan assignment"

    new_expiry_date = calculate_inclusive_expiry(new_start_date, plan.duration_months)
    clean_notes = notes.strip() if (notes and notes.strip()) else default_note

    try:
        previous_id: int | None = None
        if current is not None:
            previous_id = current.id
            current.is_current = False
            db.flush()

        renewed = models.Membership(
            member_id=member.id,
            plan_id=plan.id,
            start_date=new_start_date,
            expiry_date=new_expiry_date,
            is_current=True,
            renewed_from_id=previous_id,
            created_by_admin_id=admin_id,
            notes=clean_notes,
        )
        db.add(renewed)
        db.commit()
        db.refresh(renewed)
        return renewed
    except Exception:
        db.rollback()
        raise


def deactivate_member(db: Session, *, member_id: int) -> models.Member:
    member = db.get(models.Member, member_id)
    if member is None:
        raise MemberNotFoundError("Athlete not found.")
    if not member.is_active:
        raise MembershipRuleError("Member is already deactivated.")
    try:
        member.is_active = False
        member.deactivated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(member)
        return member
    except Exception:
        db.rollback()
        raise


def reactivate_member(db: Session, *, member_id: int) -> models.Member:
    member = db.get(models.Member, member_id)
    if member is None:
        raise MemberNotFoundError("Athlete not found.")
    if member.is_active:
        raise MembershipRuleError("Member is already active.")
    try:
        member.is_active = True
        member.deactivated_at = None
        db.commit()
        db.refresh(member)
        return member
    except Exception:
        db.rollback()
        raise


def get_member_with_history(
    db: Session,
    member_id: int,
    *,
    reference_date: date | None = None,
) -> tuple[MemberOverview, list[models.Membership], dict[str, models.WorkoutPlan]] | None:
    member = (
        db.execute(
            select(models.Member)
            .options(
                selectinload(models.Member.memberships).selectinload(models.Membership.plan),
                selectinload(models.Member.memberships).selectinload(models.Membership.created_by_admin),
                selectinload(models.Member.workout_plans),
            )
            .where(models.Member.id == member_id)
        )
        .scalars()
        .first()
    )
    if member is None:
        return None
    overview = build_member_overview(member, reference_date=reference_date)
    history = sorted(member.memberships, key=lambda m: (m.start_date, m.id), reverse=True)
    plans_dict = {wp.day_of_week: wp for wp in member.workout_plans}
    return overview, history, plans_dict


def get_dashboard_data(
    db: Session,
    *,
    query: str = "",
    status_filter: str = "all",
    plan_filter: str = "all",
    upcoming_days: int = 7,
    reference_date: date | None = None,
) -> dict:
    today = reference_date or today_ist()
    plans = ensure_membership_plans(db)

    all_members = (
        db.execute(
            select(models.Member)
            .options(
                selectinload(models.Member.memberships).selectinload(models.Membership.plan),
                selectinload(models.Member.workout_plans),
            )
            .order_by(models.Member.created_at.desc(), models.Member.id.desc())
        )
        .scalars()
        .all()
    )

    overviews = [build_member_overview(m, reference_date=today) for m in all_members]

    active_count = sum(1 for o in overviews if o.status == STATUS_ACTIVE)
    expired_count = sum(1 for o in overviews if o.status == STATUS_EXPIRED)
    unassigned_count = sum(1 for o in overviews if o.status == STATUS_UNASSIGNED)
    deactivated_count = sum(1 for o in overviews if o.status == STATUS_DEACTIVATED)

    upcoming_expiries = sorted(
        [
            o
            for o in overviews
            if o.status == STATUS_ACTIVE
            and o.days_remaining is not None
            and 0 <= o.days_remaining <= upcoming_days
        ],
        key=lambda o: (o.current_membership.expiry_date, o.member.full_name.casefold()),  # type: ignore[union-attr]
    )

    plan_distribution = []
    for p in plans:
        current_count = sum(
            1
            for o in overviews
            if o.current_plan is not None and o.current_plan.id == p.id
        )
        active_plan_count = sum(
            1
            for o in overviews
            if o.status == STATUS_ACTIVE and o.current_plan is not None and o.current_plan.id == p.id
        )
        plan_distribution.append(
            {
                "code": p.code,
                "name": p.name,
                "duration_months": p.duration_months,
                "total_current": current_count,
                "active_count": active_plan_count,
            }
        )

    clean_query = (query or "").strip().casefold()
    clean_status = (status_filter or "all").strip().casefold()
    if clean_status not in VALID_STATUS_FILTERS:
        clean_status = "all"
    clean_plan = (plan_filter or "all").strip()

    filtered_overviews: list[MemberOverview] = []
    for o in overviews:
        if clean_query:
            haystack = " ".join(
                [
                    o.member.full_name or "",
                    o.member.username or "",
                    o.member.trainer_name or "",
                ]
            ).casefold()
            if clean_query not in haystack:
                continue

        if clean_status != "all" and o.status.casefold() != clean_status:
            continue

        if clean_plan != "all":
            if clean_plan == "unassigned":
                if o.current_plan is not None:
                    continue
            elif o.current_plan is None or o.current_plan.code != clean_plan:
                continue

        filtered_overviews.append(o)

    trainers = {m.trainer_name for m in all_members if m.trainer_name}

    return {
        "today_ist": today,
        "plans": plans,
        "all_overviews": overviews,
        "filtered_overviews": filtered_overviews,
        "members": [o.member for o in filtered_overviews],
        "active_trainers_count": len(trainers) if trainers else 1,
        "stats": {
            "total_members": len(all_members),
            "active_members": active_count,
            "expired_members": expired_count,
            "unassigned_members": unassigned_count,
            "deactivated_members": deactivated_count,
            "upcoming_expiries_count": len(upcoming_expiries),
        },
        "upcoming_expiries": upcoming_expiries,
        "plan_distribution": plan_distribution,
        "filters": {
            "q": query or "",
            "status": clean_status,
            "plan": clean_plan,
        },
    }
