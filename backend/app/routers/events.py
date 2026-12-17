from datetime import timedelta
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session

from ..constants import CATEGORY_SLUGS, normalize_state
from ..database import get_db
from ..models import Event
from ..schemas import EventList, EventOut
from ..services.geo import bounding_box, haversine_km
from ..timeutil import window

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("", response_model=EventList)
def list_events(
    lat: float | None = Query(None, ge=-90, le=90),
    lng: float | None = Query(None, ge=-180, le=180),
    radius_km: float = Query(25, gt=0, le=500),
    state: str | None = None,
    category: str | None = None,
    when: Literal["any", "today", "weekend", "week", "month"] = "any",
    q: str | None = Query(None, max_length=100),
    sort: Literal["date", "distance"] = "date",
    limit: int = Query(60, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """Find upcoming events.

    - With `lat` + `lng`: events within `radius_km` of that point (near-me search).
    - Otherwise with `state`: events in that state.
    - `category`, `when` and `q` narrow the results further. All filters are optional.
    """
    start, end = window(when)
    # Keep events that started in the last few hours but are still running
    still_on = start - timedelta(hours=4)
    stmt = select(Event).where(
        or_(
            Event.start_time >= start,
            and_(Event.start_time >= still_on, Event.end_time.is_not(None), Event.end_time >= start),
        )
    )
    if end is not None:
        stmt = stmt.where(Event.start_time < end)

    if category:
        if category not in CATEGORY_SLUGS:
            raise HTTPException(400, f"Unknown category '{category}'")
        stmt = stmt.where(Event.category == category)

    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(Event.title.ilike(like), Event.venue.ilike(like), Event.description.ilike(like)))

    near_me = lat is not None and lng is not None
    if near_me:
        min_lat, max_lat, min_lng, max_lng = bounding_box(lat, lng, radius_km)
        stmt = stmt.where(Event.latitude.between(min_lat, max_lat), Event.longitude.between(min_lng, max_lng))
    elif state:
        canonical = normalize_state(state)
        if not canonical:
            raise HTTPException(400, f"Unknown state '{state}'")
        stmt = stmt.where(Event.state == canonical)

    rows = db.scalars(stmt.order_by(Event.start_time)).all()

    results: list[EventOut] = []
    for ev in rows:
        out = EventOut.model_validate(ev)
        if near_me:
            d = haversine_km(lat, lng, ev.latitude, ev.longitude)
            if d > radius_km:
                continue  # inside the square but outside the circle
            out.distance_km = round(d, 1)
        results.append(out)

    if near_me and sort == "distance":
        results.sort(key=lambda e: (e.distance_km or 0, e.start_time))

    results = results[:limit]
    return EventList(count=len(results), events=results)


@router.get("/{event_id}", response_model=EventOut)
def get_event(event_id: int, db: Session = Depends(get_db)):
    ev = db.get(Event, event_id)
    if not ev:
        raise HTTPException(404, "Event not found")
    return EventOut.model_validate(ev)
