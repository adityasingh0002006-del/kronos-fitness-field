import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
from sqlalchemy import case, select
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.orm import Session

from models import Admin, AdminLoginAttempt, AdminSession


BCRYPT_ROUNDS = 12
ADMIN_SESSION_COOKIE = "kronos_admin_session"
SESSION_ABSOLUTE_LIFETIME = timedelta(days=7)
SESSION_IDLE_LIFETIME = timedelta(hours=12)
LOGIN_WINDOW = timedelta(minutes=15)
LOGIN_BLOCK = timedelta(minutes=15)
MAX_FAILED_LOGINS = 5


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _utc(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def hash_password(password: str) -> str:
    password_bytes = password.encode("utf-8")
    if not password_bytes or len(password_bytes) > 72:
        raise ValueError("Password must be between 1 and 72 UTF-8 bytes")
    return bcrypt.hashpw(password_bytes, bcrypt.gensalt(rounds=BCRYPT_ROUNDS)).decode("ascii")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        password_bytes = plain_password.encode("utf-8")
        if len(password_bytes) > 72:
            return False
        return bcrypt.checkpw(password_bytes, hashed_password.encode("ascii"))
    except (ValueError, TypeError, UnicodeError):
        return False


def password_hash_needs_upgrade(hashed_password: str) -> bool:
    try:
        parts = hashed_password.split("$")
        rounds = int(parts[2])
        return parts[1] not in {"2a", "2b", "2y"} or rounds < BCRYPT_ROUNDS
    except (IndexError, ValueError, TypeError):
        return True


def login_attempt_key(username: str, client_ip: str) -> str:
    material = f"{username.strip().casefold()}\0{client_ip}".encode("utf-8")
    return hashlib.sha256(material).hexdigest()


def login_is_blocked(db: Session, attempt_key: str, now: datetime | None = None) -> bool:
    row = db.get(AdminLoginAttempt, attempt_key)
    return bool(row and row.blocked_until and _utc(row.blocked_until) > (now or utc_now()))


def record_login_failure(db: Session, attempt_key: str, now: datetime | None = None) -> None:
    now = now or utc_now()
    cutoff = now - LOGIN_WINDOW
    table = AdminLoginAttempt
    stale_window = table.window_started_at < cutoff
    next_count = case((stale_window, 1), else_=table.failed_attempts + 1)
    stmt = sqlite_insert(table).values(
        attempt_key=attempt_key,
        failed_attempts=1,
        window_started_at=now,
        blocked_until=None,
        updated_at=now,
    )
    stmt = stmt.on_conflict_do_update(
        index_elements=[table.attempt_key],
        set_={
            "failed_attempts": next_count,
            "window_started_at": case((stale_window, now), else_=table.window_started_at),
            "blocked_until": case((next_count >= MAX_FAILED_LOGINS, now + LOGIN_BLOCK), else_=None),
            "updated_at": now,
        },
    )
    db.execute(stmt)
    db.commit()


def clear_login_failures(db: Session, attempt_key: str) -> None:
    db.query(AdminLoginAttempt).filter(AdminLoginAttempt.attempt_key == attempt_key).delete()
    db.commit()


def create_admin_session(db: Session, admin: Admin, now: datetime | None = None) -> tuple[str, AdminSession]:
    now = now or utc_now()
    raw_token = secrets.token_urlsafe(32)
    csrf_token = secrets.token_urlsafe(32)
    row = AdminSession(
        token_hash=hashlib.sha256(raw_token.encode("ascii")).hexdigest(),
        admin_id=admin.id,
        csrf_token=csrf_token,
        created_at=now,
        last_activity_at=now,
        expires_at=now + SESSION_ABSOLUTE_LIFETIME,
    )
    db.add(row)
    db.commit()
    return raw_token, row


def _raw_session_token(request) -> str | None:
    token = request.cookies.get(ADMIN_SESSION_COOKIE)
    if not token or len(token) > 128:
        return None
    return token


def get_admin_session(db: Session, request, *, touch: bool = True, allow_expired: bool = False):
    raw_token = _raw_session_token(request)
    if raw_token is None:
        return None
    token_hash = hashlib.sha256(raw_token.encode("ascii")).hexdigest()
    row = db.execute(
        select(AdminSession, Admin)
        .join(Admin, Admin.id == AdminSession.admin_id)
        .where(AdminSession.token_hash == token_hash)
    ).first()
    if row is None:
        return None
    session, admin = row
    if not admin.is_active:
        return None
    now = utc_now()
    if not allow_expired and (
        _utc(session.expires_at) <= now
        or _utc(session.last_activity_at) <= now - SESSION_IDLE_LIFETIME
    ):
        return None
    if touch and not allow_expired:
        session.last_activity_at = now
        db.commit()
    return admin, session


def admin_session_csrf_token(db: Session, request) -> str | None:
    raw_token = _raw_session_token(request)
    if raw_token is None:
        return None
    token_hash = hashlib.sha256(raw_token.encode("ascii")).hexdigest()
    row = db.get(AdminSession, token_hash)
    return row.csrf_token if row else None


def revoke_admin_session(db: Session, request) -> None:
    raw_token = _raw_session_token(request)
    if raw_token is None:
        return
    token_hash = hashlib.sha256(raw_token.encode("ascii")).hexdigest()
    db.query(AdminSession).filter(AdminSession.token_hash == token_hash).delete()
    db.commit()


def verify_csrf(expected: str | None, submitted: str | None) -> bool:
    return bool(
        expected
        and submitted
        and len(expected) <= 128
        and len(submitted) <= 128
        and hmac.compare_digest(expected, submitted)
    )
