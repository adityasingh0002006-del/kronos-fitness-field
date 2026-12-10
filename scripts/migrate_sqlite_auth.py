from datetime import datetime
from pathlib import Path
import sqlite3

from sqlalchemy import inspect, text

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import models  # noqa: E402
from database import DATABASE_PATH, engine  # noqa: E402


def backup_database() -> Path:
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    backup_path = DATABASE_PATH.with_name(f"{DATABASE_PATH.name}.pre-auth-{stamp}.bak")
    if backup_path.exists():
        raise FileExistsError("Refusing to overwrite an existing database backup")
    with sqlite3.connect(DATABASE_PATH) as source, sqlite3.connect(backup_path) as destination:
        source.backup(destination)
    return backup_path


def migrate() -> Path:
    if not DATABASE_PATH.is_file():
        raise FileNotFoundError("The existing Kronos SQLite database was not found")

    backup_path = backup_database()
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    required = {"admins", "members", "workout_plans"}
    missing = required - tables
    if missing:
        raise RuntimeError("Expected existing SQLite tables are missing; no schema changes were made")

    before = {}
    with engine.connect() as connection:
        for table_name in ("admins", "members", "workout_plans"):
            before[table_name] = connection.execute(text(f'SELECT COUNT(*) FROM "{table_name}"')).scalar_one()

    with engine.begin() as connection:
        admin_columns = {column["name"] for column in inspect(connection).get_columns("admins")}
        if "is_active" not in admin_columns:
            connection.execute(text("ALTER TABLE admins ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT 1"))
        models.AdminSession.__table__.create(bind=connection, checkfirst=True)
        models.AdminLoginAttempt.__table__.create(bind=connection, checkfirst=True)

        after = {}
        for table_name in ("admins", "members", "workout_plans"):
            after[table_name] = connection.execute(text(f'SELECT COUNT(*) FROM "{table_name}"')).scalar_one()
        if before != after:
            raise RuntimeError("Existing account or member row counts changed; migration rolled back")

    final_tables = set(inspect(engine).get_table_names())
    expected = {"admins", "members", "workout_plans", "admin_sessions", "admin_login_attempts"}
    if not expected.issubset(final_tables):
        raise RuntimeError("SQLite auth schema verification failed")
    return backup_path


if __name__ == "__main__":
    backup = migrate()
    print(f"SQLite auth schema is ready. Backup: {backup}")
