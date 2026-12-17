"""The scheduled AI refresh job.

Runs automatically inside the API (see main.py), or by hand:
    python -m app.jobs.refresh            # states from REFRESH_STATES (or all)
    python -m app.jobs.refresh Lagos FCT  # just these states
"""

import logging
import sys
import threading
import time
from datetime import timedelta

from sqlalchemy import delete

from ..config import get_settings
from ..constants import STATES, normalize_state
from ..database import Base, SessionLocal, engine, ensure_database
from ..models import Event, RefreshRun
from ..services.ai_finder import GeminiNotConfigured, find_events
from ..services.category_photos import photos_are_stale, refresh_category_photos
from ..services.images import add_event_images
from ..services.event_store import upsert_events
from ..timeutil import now_wat

log = logging.getLogger("gather.refresh")
_lock = threading.Lock()


def _states_to_refresh(override: list[str] | None) -> list[str]:
    names = override or get_settings().refresh_state_list or list(STATES)
    result = []
    for name in names:
        canonical = normalize_state(name)
        if canonical:
            result.append(canonical)
        else:
            log.warning("Skipping unknown state %r", name)
    return result


def run_refresh(states: list[str] | None = None) -> dict:
    """Search every configured state once. Safe to call from several places:
    if a refresh is already running, this one is skipped."""
    if not _lock.acquire(blocking=False):
        log.info("Refresh already running, skipping")
        return {"skipped": True}

    settings = get_settings()
    summary = {"states": {}, "skipped": False}
    try:
        with SessionLocal() as db:
            if photos_are_stale(db):
                refresh_category_photos(db)

        todo = _states_to_refresh(states)
        log.info("AI refresh starting for %d state(s)", len(todo))
        for i, state in enumerate(todo):
            db = SessionLocal()
            run = RefreshRun(state=state)
            try:
                found = find_events(state)
                if settings.find_event_images:
                    found = add_event_images(found)
                inserted, updated = upsert_events(db, found)
                run.found, run.inserted, run.updated = len(found), inserted, updated
                summary["states"][state] = {"found": len(found), "inserted": inserted, "updated": updated}
            except GeminiNotConfigured as exc:
                log.warning("%s — AI refresh disabled", exc)
                summary["error"] = str(exc)
                break
            except Exception as exc:  # one bad state shouldn't stop the rest
                db.rollback()
                log.exception("Refresh failed for %s", state)
                run.error = str(exc)[:2000]
                summary["states"][state] = {"error": str(exc)[:200]}
            finally:
                db.add(run)
                db.commit()
                db.close()
            if i < len(todo) - 1:
                time.sleep(settings.refresh_delay_seconds)

        # Housekeeping: drop AI events that ended more than a week ago
        with SessionLocal() as db:
            cutoff = now_wat() - timedelta(days=7)
            db.execute(delete(Event).where(Event.source == "ai", Event.start_time < cutoff))
            db.commit()
        log.info("AI refresh finished: %s", summary)
        return summary
    finally:
        _lock.release()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
    ensure_database()
    Base.metadata.create_all(engine)
    print(run_refresh(sys.argv[1:] or None))
