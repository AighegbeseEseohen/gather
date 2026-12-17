import logging
import threading
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone

from apscheduler.schedulers.background import BackgroundScheduler
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from .config import get_settings
from .database import Base, SessionLocal, engine, ensure_database
from .jobs.refresh import run_refresh
from .services.category_photos import photos_are_stale, refresh_category_photos
from .routers import admin, events, meta

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
settings = get_settings()


def _add_missing_columns():
    """create_all() won't add new columns to tables that already exist.
    This adds columns introduced after your first run (a tiny migration)."""
    cols = {c["name"] for c in inspect(engine).get_columns("events")}
    if "image_url" not in cols:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE events ADD COLUMN image_url VARCHAR(1000) NOT NULL DEFAULT ''"))
        logging.getLogger("gather").info("Added events.image_url column")


@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_database()  # creates the MySQL database if needed
    Base.metadata.create_all(engine)  # creates tables on first run
    _add_missing_columns()

    # Fetch category photos in the background if we have none (or they're old)
    def _photos():
        with SessionLocal() as db:
            if photos_are_stale(db):
                refresh_category_photos(db)

    threading.Thread(target=_photos, daemon=True).start()

    scheduler = None
    if settings.refresh_enabled and settings.gemini_api_key:
        scheduler = BackgroundScheduler(timezone="Africa/Lagos")
        scheduler.add_job(
            run_refresh,
            "interval",
            hours=settings.refresh_interval_hours,
            # first run shortly after startup, then every N hours
            next_run_time=datetime.now(timezone.utc) + timedelta(seconds=20),
            id="ai_refresh",
            max_instances=1,
            coalesce=True,
        )
        scheduler.start()
        logging.getLogger("gather").info("AI refresh scheduled every %sh", settings.refresh_interval_hours)
    else:
        logging.getLogger("gather").info("AI refresh off (set GEMINI_API_KEY and REFRESH_ENABLED=true)")

    yield

    if scheduler:
        scheduler.shutdown(wait=False)


app = FastAPI(title="Gather API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Sample flyers (and any other static files) at /static/...
app.mount("/static", StaticFiles(directory=Path(__file__).parent / "static"), name="static")

app.include_router(meta.router)
app.include_router(events.router)
app.include_router(admin.router)


@app.get("/api/health")
def health():
    return {"ok": True}
