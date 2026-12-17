"""Fetch category photos from Unsplash by hand:  python -m app.jobs.photos"""

import logging

from ..database import Base, SessionLocal, engine, ensure_database
from ..services.category_photos import refresh_category_photos

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
    ensure_database()
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        print(f"Saved {refresh_category_photos(db)} photos")
