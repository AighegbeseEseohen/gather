import logging
import sys

from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import get_settings

settings = get_settings()
log = logging.getLogger("gather.db")

engine = create_engine(settings.database_url, pool_pre_ping=True, pool_recycle=3600)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_database() -> None:
    """Create the MySQL database if it doesn't exist yet, and turn connection
    errors into a clear message instead of a long traceback."""
    url = make_url(settings.database_url)
    try:
        if url.get_backend_name() == "mysql" and url.database:
            server = create_engine(url.set(database=""), pool_pre_ping=True)
            with server.begin() as conn:
                conn.execute(
                    text(
                        f"CREATE DATABASE IF NOT EXISTS `{url.database}` "
                        "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
                    )
                )
            server.dispose()
        with engine.connect():
            pass
    except OperationalError as exc:
        reason = str(exc.orig) if exc.orig else str(exc)
        msg = (
            "\n\n  Can't connect to MySQL.\n"
            f"  Reason: {reason}\n\n"
            "  Check that:\n"
            "   1. The MySQL service is running (Windows: press Win+R, type services.msc, find MySQL, click Start).\n"
            "   2. DATABASE_URL in backend/.env has your real MySQL username and password:\n"
            "        mysql+pymysql://root:YOUR_PASSWORD@127.0.0.1:3306/gather?charset=utf8mb4\n"
            "      If your password contains @ : / or #, replace them with %40 %3A %2F %23.\n"
        )
        log.error(msg)
        sys.exit(msg)
