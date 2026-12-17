from datetime import datetime

from pydantic import BaseModel, ConfigDict


class EventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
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
    image_url: str
    source: str
    verified: bool
    distance_km: float | None = None


class EventList(BaseModel):
    count: int
    events: list[EventOut]


class StateOut(BaseModel):
    name: str
    city: str
    latitude: float
    longitude: float


class PhotoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    url: str
    small_url: str
    alt: str
    photographer: str
    photographer_url: str
    photo_page_url: str


class CategoryOut(BaseModel):
    slug: str
    name: str
    photos: list[PhotoOut] = []


class LocateOut(BaseModel):
    state: str
    city: str
    distance_to_city_km: float


class StatsOut(BaseModel):
    upcoming_events: int
    by_category: dict[str, int]
    by_state: dict[str, int]
    last_refresh: datetime | None
