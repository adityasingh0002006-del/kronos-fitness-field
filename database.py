import os
from pathlib import Path

from sqlalchemy import create_engine, event
from sqlalchemy.orm import declarative_base, sessionmaker


DATABASE_PATH = Path(
    os.getenv("KRONOS_SQLITE_PATH", Path(__file__).resolve().parent / "kronos.db")
).expanduser().resolve()
if not DATABASE_PATH.exists():
    raise FileNotFoundError(f"SQLite database does not exist: {DATABASE_PATH}")

SQLITE_URL = f"sqlite:///{DATABASE_PATH.as_posix()}"
engine = create_engine(
    SQLITE_URL,
    connect_args={"check_same_thread": False, "timeout": 5},
)


@event.listens_for(engine, "connect")
def configure_sqlite(dbapi_connection, _connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys = ON")
    cursor.execute("PRAGMA busy_timeout = 5000")
    cursor.close()


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
