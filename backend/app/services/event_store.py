import hashlib
import re
from dataclasses import asdict

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Event
from .ai_finder import FoundEvent


def fingerprint(title: str, start_date: str, state: str) -> str:
    norm = re.sub(r"[^a-z0-9]+", " ", title.lower()).strip()
    return hashlib.sha256(f"{norm}|{start_date}|{state}".encode()).hexdigest()


def upsert_events(db: Session, found: list[FoundEvent], source: str = "ai") -> tuple[int, int]:
    """Insert new events, refresh existing ones. Returns (inserted, updated)."""
    inserted = updated = 0
    seen: set[str] = set()
    for ev in found:
        fp = fingerprint(ev.title, ev.start_time.date().isoformat(), ev.state)
        if fp in seen:
            continue
        seen.add(fp)

        data = asdict(ev)
        existing = db.scalar(select(Event).where(Event.fingerprint == fp))
        if existing:
            if existing.source != source:
                continue  # never overwrite seed or (later) organizer-posted events
            for key, value in data.items():
                # Don't replace good data with blanks from a weaker search result
                if value not in ("", None):
                    setattr(existing, key, value)
            updated += 1
        else:
            db.add(Event(**data, source=source, verified=False, fingerprint=fp))
            inserted += 1
    db.commit()
    return inserted, updated
