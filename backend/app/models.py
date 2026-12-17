from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, Index, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from .database import Base


class Event(Base):
    __tablename__ = "events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(255))
    description: Mapped[str] = mapped_column(Text, default="")
    category: Mapped[str] = mapped_column(String(50), index=True)

    state: Mapped[str] = mapped_column(String(50), index=True)
    city: Mapped[str] = mapped_column(String(100), default="")
    venue: Mapped[str] = mapped_column(String(255), default="")
    address: Mapped[str] = mapped_column(String(255), default="")
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    # True when we only know the city/state, not the exact venue location
    location_approximate: Mapped[bool] = mapped_column(Boolean, default=False)

    start_time: Mapped[datetime] = mapped_column(DateTime, index=True)
    end_time: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    price_text: Mapped[str] = mapped_column(String(100), default="")
    is_free: Mapped[bool] = mapped_column(Boolean, default=False)
    organizer: Mapped[str] = mapped_column(String(255), default="")
    source_url: Mapped[str] = mapped_column(String(500), default="")
    # Picture of this specific event (flyer / banner), found on its web page
    image_url: Mapped[str] = mapped_column(String(1000), default="")

    source: Mapped[str] = mapped_column(String(20), default="ai")  # "ai" | "seed"
    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    # Hash of title + date + state; stops the AI job inserting the same event twice
    fingerprint: Mapped[str] = mapped_column(String(64), unique=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    __table_args__ = (Index("ix_events_lat_lng", "latitude", "longitude"),)


class RefreshRun(Base):
    """Log of each AI refresh, so you can see what the job did."""

    __tablename__ = "refresh_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    state: Mapped[str] = mapped_column(String(50))
    started_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    found: Mapped[int] = mapped_column(Integer, default=0)
    inserted: Mapped[int] = mapped_column(Integer, default=0)
    updated: Mapped[int] = mapped_column(Integer, default=0)
    error: Mapped[str] = mapped_column(Text, default="")


class CategoryPhoto(Base):
    """Stock photos (from Unsplash) shown when an event has no picture of its own."""

    __tablename__ = "category_photos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    category: Mapped[str] = mapped_column(String(50), index=True)
    url: Mapped[str] = mapped_column(String(1000))        # ~1080px wide
    small_url: Mapped[str] = mapped_column(String(1000))  # ~400px wide, for cards
    alt: Mapped[str] = mapped_column(String(500), default="")
    photographer: Mapped[str] = mapped_column(String(255), default="")
    photographer_url: Mapped[str] = mapped_column(String(500), default="")
    photo_page_url: Mapped[str] = mapped_column(String(500), default="")
    fetched_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
