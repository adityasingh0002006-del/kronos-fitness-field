from getpass import getpass
from pathlib import Path
import re
import sys
from sqlalchemy import inspect

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from database import SessionLocal  # noqa: E402
from models import Admin, AdminLoginAttempt, AdminSession  # noqa: E402
from auth import hash_password  # noqa: E402


def prompt_password() -> str:
    password = getpass("New administrator password (14–72 UTF-8 bytes): ")
    confirmation = getpass("Confirm new password: ")
    if password != confirmation:
        raise ValueError("Passwords did not match")
    encoded = password.encode("utf-8")
    if len(encoded) < 14 or len(encoded) > 72:
        raise ValueError("Password must be 14–72 UTF-8 bytes")
    return password


def setup_admin() -> None:
    db = SessionLocal()
    try:
        tables = set(inspect(db.get_bind()).get_table_names())
        if not {"admin_sessions", "admin_login_attempts"}.issubset(tables):
            raise RuntimeError("SQLite auth migration has not been applied")
        admins = db.query(Admin).order_by(Admin.id.asc()).all()
        if len(admins) > 1:
            raise RuntimeError("Multiple admin accounts exist; review them manually before continuing")

        if admins:
            confirm = input("Reset and activate the existing administrator account? [y/N]: ").strip().casefold()
            if confirm not in {"y", "yes"}:
                print("No changes made.")
                return
            admin = admins[0]
        else:
            username = input("New administrator username: ").strip()
            if not re.fullmatch(r"[A-Za-z0-9_.@+-]{3,50}", username):
                raise ValueError("Username must be 3–50 characters and use letters, numbers, . _ @ + or -")
            admin = Admin(username=username, password_hash="pending", is_active=True)
            db.add(admin)
            db.flush()

        password = prompt_password()
        admin.password_hash = hash_password(password)
        admin.is_active = True
        db.query(AdminSession).filter(AdminSession.admin_id == admin.id).delete(synchronize_session=False)
        db.query(AdminLoginAttempt).delete(synchronize_session=False)
        db.commit()
        print("Administrator account is ready. Password and hash were not displayed.")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    try:
        setup_admin()
    except (EOFError, KeyboardInterrupt):
        print("No changes made.")
        raise SystemExit(1)
