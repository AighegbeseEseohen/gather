"""Category photos from Unsplash, used when an event has no picture of its own.

Each category gets several photos so cards don't all look the same. Photos are
saved in MySQL and refreshed monthly, so we call Unsplash about 12 times a month,
well inside the free limit (50 requests/hour).

Unsplash rules we follow: hotlink their image URLs, credit the photographer
(shown in the app), and ping the photo's download_location when we use it.
"""

import logging
from datetime import timedelta

import httpx
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..constants import CATEGORIES
from ..models import CategoryPhoto
from ..timeutil import now_wat

log = logging.getLogger("gather.photos")

PHOTOS_PER_CATEGORY = 6
REFRESH_AFTER = timedelta(days=30)

# Search terms tuned to look like events in Nigeria
QUERIES = {
    "music": "afrobeats concert crowd",
    "tech": "tech meetup africa",
    "business": "african business networking event",
    "arts": "african art exhibition",
    "food": "nigerian food jollof",
    "nightlife": "nightclub party lights",
    "faith": "worship concert hands raised",
    "sports": "marathon runners africa",
    "comedy": "stand up comedy microphone stage",
    "fashion": "african fashion runway",
    "education": "workshop students laptops africa",
    "community": "community volunteers africa",
}

UTM = "utm_source=gather&utm_medium=referral"


def _with_utm(url: str) -> str:
    return f"{url}{'&' if '?' in url else '?'}{UTM}" if url else ""


def photos_are_stale(db: Session) -> bool:
    newest = db.scalar(select(func.max(CategoryPhoto.fetched_at)))
    return newest is None or newest < now_wat() - REFRESH_AFTER


def _save(client: httpx.Client, db: Session, key: str, results: list[dict], fallback_alt: str) -> int:
    db.execute(delete(CategoryPhoto).where(CategoryPhoto.category == key))
    for r in results:
        user = r.get("user") or {}
        db.add(
            CategoryPhoto(
                category=key,
                url=r["urls"]["regular"],
                small_url=r["urls"]["small"],
                alt=(r.get("alt_description") or fallback_alt)[:500],
                photographer=(user.get("name") or "")[:255],
                photographer_url=_with_utm((user.get("links") or {}).get("html", ""))[:500],
                photo_page_url=_with_utm((r.get("links") or {}).get("html", ""))[:500],
            )
        )
        # Unsplash asks apps to register each photo they use
        dl = (r.get("links") or {}).get("download_location")
        if dl:
            try:
                client.get(dl)
            except Exception:
                pass
    db.commit()
    return len(results)


def refresh_category_photos(db: Session) -> int:
    """Fetch fresh photos for every category. Returns how many were saved."""
    key = get_settings().unsplash_access_key
    if not key:
        log.info("No UNSPLASH_ACCESS_KEY; using patterned covers instead of photos")
        return 0

    headers = {"Authorization": f"Client-ID {key}", "Accept-Version": "v1"}
    saved = 0
    with httpx.Client(base_url="https://api.unsplash.com", headers=headers, timeout=15) as client:

        def search(query: str, per_page: int) -> list[dict]:
            resp = client.get(
                "/search/photos",
                params={"query": query, "per_page": per_page, "orientation": "landscape", "content_filter": "high"},
            )
            resp.raise_for_status()
            return resp.json().get("results", [])

        for cat in CATEGORIES:
            slug = cat["slug"]
            try:
                results = search(QUERIES.get(slug, cat["name"]), PHOTOS_PER_CATEGORY)
            except Exception as exc:
                log.warning("Unsplash search failed for %s: %s", slug, exc)
                continue
            if results:
                saved += _save(client, db, slug, results, cat["name"])

    log.info("Saved %d photos", saved)
    return saved
