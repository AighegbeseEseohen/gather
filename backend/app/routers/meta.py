from collections import defaultdict
from datetime import timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..constants import CATEGORIES, STATES
from ..database import get_db
from ..models import CategoryPhoto, Event, RefreshRun
from ..schemas import CategoryOut, LocateOut, PhotoOut, StateOut, StatsOut
from ..timeutil import now_wat
from ..services.geo import nearest_state

router = APIRouter(prefix="/api", tags=["meta"])


@router.get("/categories", response_model=list[CategoryOut])
def categories(db: Session = Depends(get_db)):
    """Categories, each with its stock photos (empty list if none fetched yet)."""
    photos: dict[str, list[PhotoOut]] = defaultdict(list)
    for p in db.scalars(select(CategoryPhoto).order_by(CategoryPhoto.id)):
        photos[p.category].append(PhotoOut.model_validate(p))
    return [CategoryOut(slug=c["slug"], name=c["name"], photos=photos[c["slug"]]) for c in CATEGORIES]


@router.get("/states", response_model=list[StateOut])
def states():
    return [StateOut(name=n, city=c, latitude=la, longitude=lo) for n, (c, la, lo) in sorted(STATES.items())]


@router.get("/locate", response_model=LocateOut)
def locate(lat: float = Query(..., ge=-90, le=90), lng: float = Query(..., ge=-180, le=180)):
    """Turn the user's coordinates into a (best-guess) state name, no external API needed."""
    state, dist = nearest_state(lat, lng)
    return LocateOut(state=state, city=STATES[state][0], distance_to_city_km=round(dist, 1))


@router.get("/stats", response_model=StatsOut)
def stats(db: Session = Depends(get_db)):
    """Counts of upcoming events, for the landing page."""
    upcoming = Event.start_time >= now_wat() - timedelta(hours=4)
    by_cat = dict(db.execute(select(Event.category, func.count()).where(upcoming).group_by(Event.category)).all())
    by_state = dict(db.execute(select(Event.state, func.count()).where(upcoming).group_by(Event.state)).all())
    last = db.scalar(select(func.max(RefreshRun.started_at)).where(RefreshRun.error == ""))
    return StatsOut(
        upcoming_events=sum(by_state.values()),
        by_category=by_cat,
        by_state=by_state,
        last_refresh=last,
    )
