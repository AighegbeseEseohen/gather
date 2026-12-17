"""Load sample events so you can build and test the UI before Gemini runs.

    python -m scripts.seed          # add sample events
    python -m scripts.seed --clear  # remove sample events

Sample events are fictional and show a "Sample" badge in the app.
Dates are generated relative to today so they always look upcoming.
"""

import random
import re
import sys
from datetime import timedelta

from sqlalchemy import delete

from app.database import Base, SessionLocal, engine, ensure_database
from app.models import Event
from app.services.ai_finder import FoundEvent
from app.services.event_store import upsert_events
from app.timeutil import now_wat

# (state, city, venue, lat, lng)
VENUES = [
    ("Lagos", "Victoria Island", "Eko Convention Centre", 6.4253, 3.4296),
    ("Lagos", "Lekki", "Landmark Centre", 6.4229, 3.4497),
    ("Lagos", "Ikoyi", "Muri Okunola Park", 6.4342, 3.4268),
    ("Lagos", "Lagos Island", "Freedom Park", 6.4495, 3.3950),
    ("Lagos", "Victoria Island", "Terra Kulture", 6.4281, 3.4208),
    ("Lagos", "Surulere", "Teslim Balogun Stadium", 6.4977, 3.3627),
    ("Lagos", "Yaba", "Yaba Tech Hub", 6.5158, 3.3876),
    ("Lagos", "Ikeja", "Ikeja City Mall Atrium", 6.6142, 3.3577),
    ("FCT", "Maitama", "Transcorp Hilton Ballroom", 9.0716, 7.4916),
    ("FCT", "Jabi", "Jabi Lake Park", 9.0700, 7.4250),
    ("FCT", "Maitama", "Millennium Park", 9.0703, 7.5010),
    ("FCT", "Garki", "MKO Abiola Stadium Grounds", 9.0437, 7.4552),
    ("Rivers", "Port Harcourt", "Hotel Presidential Hall", 4.8096, 7.0072),
    ("Rivers", "Port Harcourt", "Pleasure Park", 4.8434, 7.0257),
    ("Oyo", "Ibadan", "University of Ibadan Arts Theatre", 7.4443, 3.8995),
    ("Oyo", "Ibadan", "Agodi Gardens", 7.4034, 3.9156),
    ("Enugu", "Enugu", "Polo Park Event Centre", 6.4428, 7.5025),
    ("Kano", "Kano", "Kano Cultural Centre", 11.9935, 8.5200),
]

# (title, category, description, price_text, is_free)
IDEAS = [
    ("Afrobeats Under the Stars", "music", "An open-air night of live Afrobeats and highlife with a full band.", "₦10,000 – ₦35,000", False),
    ("Founders & Funders Mixer", "business", "Meet early-stage founders, angel investors and operators over small chops.", "₦5,000", False),
    ("Build With AI: Hands-on Workshop", "tech", "Bring a laptop and ship a small AI-powered app in an afternoon.", "Free", True),
    ("Weekend Art Walk", "arts", "Guided walk through pop-up galleries featuring emerging Nigerian painters.", "Free", True),
    ("Jollof Wars Food Fest", "food", "Vendors compete for the city's best jollof. Tasting tickets at the gate.", "₦3,000", False),
    ("Saturday Night Owambe Edition", "nightlife", "Aso-ebi optional, dancing compulsory. DJs till late.", "₦15,000", False),
    ("City Praise Night", "faith", "An evening of worship, choirs and prayer open to all.", "Free", True),
    ("5K Fun Run", "sports", "A relaxed 5K for all levels, with warm-up session and medals.", "₦7,500", False),
    ("Stand-Up Saturday", "comedy", "Fresh and established comedians test new material.", "₦8,000", False),
    ("Ankara Remix Fashion Show", "fashion", "Young designers reimagine Ankara on the runway.", "₦12,000", False),
    ("Intro to UI/UX Design Bootcamp", "education", "A one-day beginner workshop on Figma and design thinking.", "₦20,000", False),
    ("Community Clean-Up & Tree Planting", "community", "Volunteer to clean up and plant trees. Gloves provided.", "Free", True),
    ("Product Managers Meetup", "tech", "Talks and open discussion on building products for African users.", "Free", True),
    ("Highlife Brunch Sessions", "music", "Bottomless brunch with live highlife and palm-wine music.", "₦25,000", False),
    ("Small Business Masterclass", "business", "Pricing, branding and growing on social media for SMEs.", "₦10,000", False),
]


def flyer_url(title: str) -> str:
    """Sample flyers live in app/static/flyers/, named after the event."""
    return "/static/flyers/" + re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-") + ".jpg"


def build_events() -> list[FoundEvent]:
    rng = random.Random(42)
    now = now_wat().replace(minute=0, second=0, microsecond=0)
    events = []
    for i in range(48):
        state, city, venue, lat, lng = VENUES[i % len(VENUES)]
        title, cat, desc, price, free = IDEAS[(i * 7) % len(IDEAS)]
        day = rng.randint(0, 28)
        hour = rng.choice([10, 12, 14, 16, 18, 19, 20])
        start = (now + timedelta(days=day)).replace(hour=hour)
        if start < now:
            start = now + timedelta(hours=3)
        events.append(
            FoundEvent(
                title=f"{title} — {city}",
                description=desc,
                category=cat,
                state=state,
                city=city,
                venue=venue,
                address=f"{venue}, {city}",
                latitude=lat,
                longitude=lng,
                location_approximate=False,
                start_time=start,
                end_time=start + timedelta(hours=rng.choice([2, 3, 4, 6])),
                price_text=price,
                is_free=free,
                organizer="Gather Sample Events",
                source_url="",
                image_url=flyer_url(title),
            )
        )
    return events


if __name__ == "__main__":
    ensure_database()
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if "--clear" in sys.argv:
            n = db.execute(delete(Event).where(Event.source == "seed")).rowcount
            db.commit()
            print(f"Removed {n} sample events")
        else:
            ins, upd = upsert_events(db, build_events(), source="seed")
            print(f"Sample events: {ins} added, {upd} updated")
