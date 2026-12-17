import threading

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..database import get_db
from ..jobs.refresh import run_refresh
from ..models import RefreshRun

router = APIRouter(prefix="/api/admin", tags=["admin"])


def require_admin(x_admin_token: str = Header(...)):
    if x_admin_token != get_settings().admin_token:
        raise HTTPException(401, "Invalid admin token")


@router.post("/refresh", dependencies=[Depends(require_admin)])
def trigger_refresh(states: list[str] | None = None):
    """Start an AI refresh in the background. Body (optional): ["Lagos", "FCT"]"""
    threading.Thread(target=run_refresh, args=(states,), daemon=True).start()
    return {"started": True, "states": states or "configured default"}


@router.get("/refresh-runs", dependencies=[Depends(require_admin)])
def refresh_runs(db: Session = Depends(get_db)):
    runs = db.scalars(select(RefreshRun).order_by(RefreshRun.id.desc()).limit(50)).all()
    return [
        {"state": r.state, "started_at": r.started_at, "found": r.found,
         "inserted": r.inserted, "updated": r.updated, "error": r.error}
        for r in runs
    ]
