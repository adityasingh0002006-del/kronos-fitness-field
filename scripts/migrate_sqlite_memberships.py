from datetime import datetime
from pathlib import Path
import sqlite3
import sys

from sqlalchemy import inspect, text

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import models  # noqa: E402
from database import DATABASE_PATH, engine  # noqa: E402


CANONICAL_PLANS = (
    ("1_month", "1 Month", 1),
    ("3_months", "3 Months", 3),
    ("6_months", "6 Months", 6),
    ("12_months", "12 Months", 12),
)


def backup_database(db_path: Path = DATABASE_PATH) -> Path:
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    backup_path = db_path.with_name(f"{db_path.name}.pre-memberships-{stamp}.bak")
    if backup_path.exists():
        raise FileExistsError(f"Refusing to overwrite an existing database backup: {backup_path}")
    with sqlite3.connect(db_path) as source, sqlite3.connect(backup_path) as destination:
        source.backup(destination)
    with sqlite3.connect(backup_path) as verify_conn:
        result = verify_conn.execute("PRAGMA integrity_check").fetchone()
        if not result or result[0] != "ok":
            raise RuntimeError(f"Backup integrity check failed: {result}")
    return backup_path


def seed_membership_plans_on_connection(connection) -> None:
    for code, name, duration_months in CANONICAL_PLANS:
        connection.execute(
            text(
                """
                INSERT INTO membership_plans (code, name, duration_months, is_active)
                VALUES (:code, :name, :duration_months, 1)
                ON CONFLICT(code) DO UPDATE SET
                    name = excluded.name,
                    duration_months = excluded.duration_months,
                    is_active = 1
                """
            ),
            {"code": code, "name": name, "duration_months": duration_months},
        )


def migrate(target_engine=engine, target_db_path: Path = DATABASE_PATH) -> Path:
    if not target_db_path.is_file():
        raise FileNotFoundError(f"The existing Kronos SQLite database was not found: {target_db_path}")

    backup_path = backup_database(target_db_path)
    inspector = inspect(target_engine)
    tables = set(inspector.get_table_names())
    required = {"admins", "members", "workout_plans", "admin_sessions", "admin_login_attempts"}
    missing = required - tables
    if missing:
        raise RuntimeError(f"Expected existing SQLite tables are missing: {sorted(missing)}")

    preserved_tables = ("admins", "members", "workout_plans", "admin_sessions")
    before = {}
    with target_engine.connect() as connection:
        for table_name in preserved_tables:
            before[table_name] = connection.execute(text(f'SELECT COUNT(*) FROM "{table_name}"')).scalar_one()

    with target_engine.begin() as connection:
        member_columns = {column["name"] for column in inspect(connection).get_columns("members")}
        if "joined_date" not in member_columns:
            connection.execute(text("ALTER TABLE members ADD COLUMN joined_date DATE"))
        if "is_active" not in member_columns:
            connection.execute(text("ALTER TABLE members ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT 1"))
        if "deactivated_at" not in member_columns:
            connection.execute(text("ALTER TABLE members ADD COLUMN deactivated_at DATETIME"))
        if "notes" not in member_columns:
            connection.execute(text("ALTER TABLE members ADD COLUMN notes TEXT"))

        # Backfill joined_date from created_at shifted to Asia/Kolkata (+05:30) where missing
        connection.execute(
            text(
                """
                UPDATE members
                SET joined_date = DATE(DATETIME(created_at, '+330 minutes'))
                WHERE joined_date IS NULL AND created_at IS NOT NULL
                """
            )
        )
        connection.execute(text("CREATE INDEX IF NOT EXISTS ix_members_is_active ON members (is_active)"))

        models.MembershipPlan.__table__.create(bind=connection, checkfirst=True)
        models.Membership.__table__.create(bind=connection, checkfirst=True)
        seed_membership_plans_on_connection(connection)

        after = {}
        for table_name in preserved_tables:
            after[table_name] = connection.execute(text(f'SELECT COUNT(*) FROM "{table_name}"')).scalar_one()
        if before != after:
            raise RuntimeError("Existing row counts changed; migration rolled back")

    final_tables = set(inspect(target_engine).get_table_names())
    expected = {
        "admins",
        "members",
        "workout_plans",
        "admin_sessions",
        "admin_login_attempts",
        "membership_plans",
        "memberships",
    }
    if not expected.issubset(final_tables):
        raise RuntimeError("SQLite membership schema verification failed")

    # Verify ON DELETE RESTRICT is enforced in SQLite schema for memberships.member_id
    with target_engine.connect() as connection:
        fks = connection.execute(text("PRAGMA foreign_key_list('memberships')")).mappings().all()
        member_fk = next((fk for fk in fks if fk["from"] == "member_id"), None)
        if not member_fk or str(member_fk["on_delete"]).upper() != "RESTRICT":
            raise RuntimeError(f"Expected memberships.member_id ON DELETE RESTRICT, got: {member_fk}")

    return backup_path


if __name__ == "__main__":
    backup = migrate()
    print(f"SQLite membership schema is ready. Verified backup: {backup}")
