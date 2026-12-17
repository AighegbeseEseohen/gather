"""Finds real upcoming events with Google Gemini + Google Search grounding.

Gemini searches the web, then we ask it to reply with a JSON array. Because
search grounding can't be combined with Gemini's strict JSON mode, we parse
the JSON out of the text ourselves and validate every field before saving.
"""

import json
import logging
import re
from dataclasses import dataclass
from datetime import datetime, timedelta

from ..config import get_settings
from ..constants import CATEGORIES, CATEGORY_SLUGS, STATES, normalize_state
from ..timeutil import now_wat
from .geo import haversine_km

log = logging.getLogger("gather.ai")

MAX_EVENTS_PER_STATE = 25
# Coordinates further than this from the state's main city are treated as wrong
MAX_KM_FROM_STATE_CENTER = 250


@dataclass
class FoundEvent:
    title: str
    description: str
    category: str
    state: str
    city: str
    venue: str
    address: str
    latitude: float
    longitude: float
    location_approximate: bool
    start_time: datetime
    end_time: datetime | None
    price_text: str
    is_free: bool
    organizer: str
    source_url: str
    image_url: str = ""  # filled in by services/images.py


class GeminiNotConfigured(RuntimeError):
    pass


def _build_prompt(state: str) -> str:
    city = STATES[state][0]
    today = now_wat().date()
    until = today + timedelta(days=30)
    cats = ", ".join(f'"{c["slug"]}" ({c["name"]})' for c in CATEGORIES)
    place = "the Federal Capital Territory (Abuja)" if state == "FCT" else f"{state} State"
    return f"""Search the web for real, public, in-person events taking place in {place}, Nigeria
(including {city} and other towns in the state) between {today.isoformat()} and {until.isoformat()}.

Look at event listing sites, venue pages, organizer pages and social media announcements.
For every event, look for its official flyer or poster (event pages, ticketing sites and organizers'
social posts usually have one) and give its direct image URL. Never invent or modify an image URL.
Include a mix of categories where possible. Only include events you actually found in search
results; never invent an event, date, venue or price. Skip events with no clear date.

Reply with ONLY a JSON array (no prose, no markdown) of at most {MAX_EVENTS_PER_STATE} objects:
[
  {{
    "title": string,
    "description": string (1-2 sentences in your own words),
    "category": one of [{cats}] (use the slug),
    "city": string,
    "venue": string,
    "address": string or "",
    "start_time": "YYYY-MM-DDTHH:MM" in Nigerian local time (use 10:00 if only the date is known),
    "end_time": "YYYY-MM-DDTHH:MM" or null,
    "price_text": string like "Free", "₦5,000", "₦10,000 – ₦50,000" or "" if unknown,
    "is_free": boolean,
    "organizer": string or "",
    "source_url": the URL of the page where you found the event,
    "image_url": direct URL of the event's own official flyer or poster image (a .jpg/.png/.webp file
                 from the event page, ticketing page or organizer's post), exactly as published, else "",
    "latitude": number or null (venue latitude, only if you are confident),
    "longitude": number or null
  }}
]
If you find no events, reply with []."""


def _extract_json_array(text: str) -> list:
    text = re.sub(r"```(?:json)?", "", text or "").strip()
    start, end = text.find("["), text.rfind("]")
    if start == -1 or end == -1 or end < start:
        return []
    try:
        data = json.loads(text[start : end + 1])
    except json.JSONDecodeError:
        log.warning("Gemini reply was not valid JSON")
        return []
    return data if isinstance(data, list) else []


def _parse_dt(value) -> datetime | None:
    if not value or not isinstance(value, str):
        return None
    value = value.strip().replace("Z", "")
    for fmt in ("%Y-%m-%dT%H:%M", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%d %H:%M", "%Y-%m-%d"):
        try:
            dt = datetime.strptime(value[: len(datetime(2000, 1, 1).strftime(fmt))], fmt)
            return dt.replace(hour=10) if fmt == "%Y-%m-%d" else dt
        except ValueError:
            continue
    try:
        return datetime.fromisoformat(value).replace(tzinfo=None)
    except ValueError:
        return None


def _s(value, limit: int) -> str:
    return str(value).strip()[:limit] if value is not None else ""


def _clean(raw: dict, state: str, fallback_url: str) -> FoundEvent | None:
    title = _s(raw.get("title"), 255)
    start = _parse_dt(raw.get("start_time"))
    if not title or not start:
        return None

    now = now_wat()
    if start < now - timedelta(hours=6) or start > now + timedelta(days=120):
        return None  # past, or suspiciously far away
    end = _parse_dt(raw.get("end_time"))
    if end and end < start:
        end = None

    category = _s(raw.get("category"), 50).lower()
    if category not in CATEGORY_SLUGS:
        category = "community"

    city = _s(raw.get("city"), 100) or STATES[state][0]
    center_lat, center_lng = STATES[state][1], STATES[state][2]

    lat, lng, approximate = raw.get("latitude"), raw.get("longitude"), False
    try:
        lat, lng = float(lat), float(lng)
        if haversine_km(lat, lng, center_lat, center_lng) > MAX_KM_FROM_STATE_CENTER:
            raise ValueError
    except (TypeError, ValueError):
        lat, lng, approximate = center_lat, center_lng, True

    price_text = _s(raw.get("price_text"), 100)
    is_free = bool(raw.get("is_free")) or price_text.lower() == "free"

    source_url = _s(raw.get("source_url"), 500)
    if not source_url.startswith("http"):
        source_url = fallback_url

    return FoundEvent(
        title=title,
        description=_s(raw.get("description"), 2000),
        category=category,
        state=state,
        city=city,
        venue=_s(raw.get("venue"), 255),
        address=_s(raw.get("address"), 255),
        latitude=lat,
        longitude=lng,
        location_approximate=approximate,
        start_time=start,
        end_time=end,
        price_text=price_text or ("Free" if is_free else ""),
        is_free=is_free,
        organizer=_s(raw.get("organizer"), 255),
        source_url=source_url,
        image_url=_s(raw.get("image_url"), 1000) if str(raw.get("image_url", "")).startswith("http") else "",
    )


def find_events(state: str) -> list[FoundEvent]:
    """Ask Gemini (with Google Search) for upcoming events in one state."""
    settings = get_settings()
    if not settings.gemini_api_key:
        raise GeminiNotConfigured("Set GEMINI_API_KEY in backend/.env")

    canonical = normalize_state(state)
    if not canonical:
        raise ValueError(f"Unknown state '{state}'")

    # Imported here so the rest of the app runs even if the SDK isn't installed
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=settings.gemini_api_key)
    response = client.models.generate_content(
        model=settings.gemini_model,
        contents=_build_prompt(canonical),
        config=types.GenerateContentConfig(
            tools=[types.Tool(google_search=types.GoogleSearch())],
            temperature=0.2,
        ),
    )

    fallback_url = ""
    try:
        chunks = response.candidates[0].grounding_metadata.grounding_chunks or []
        fallback_url = next((c.web.uri for c in chunks if c.web and c.web.uri), "")
    except (AttributeError, IndexError, TypeError):
        pass

    raw_items = _extract_json_array(response.text or "")
    events = []
    for raw in raw_items[: MAX_EVENTS_PER_STATE * 2]:
        if isinstance(raw, dict):
            ev = _clean(raw, canonical, fallback_url)
            if ev:
                events.append(ev)
    log.info("Gemini found %d usable events in %s (%d raw)", len(events), canonical, len(raw_items))
    return events[:MAX_EVENTS_PER_STATE]
