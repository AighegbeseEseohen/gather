import math

from ..constants import STATES

EARTH_RADIUS_KM = 6371.0


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Great-circle distance between two points on Earth, in kilometres."""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * EARTH_RADIUS_KM * math.asin(math.sqrt(a))


def bounding_box(lat: float, lng: float, radius_km: float) -> tuple[float, float, float, float]:
    """A square around the point. Cheap to filter in SQL (uses the lat/lng index)
    before computing the exact Haversine distance in Python."""
    dlat = radius_km / 111.0
    dlng = radius_km / (111.0 * max(math.cos(math.radians(lat)), 0.01))
    return lat - dlat, lat + dlat, lng - dlng, lng + dlng


def nearest_state(lat: float, lng: float) -> tuple[str, float]:
    """Approximate state lookup: the state whose capital is closest.
    Good enough as a default; the user can always change it in the UI."""
    best = min(STATES.items(), key=lambda kv: haversine_km(lat, lng, kv[1][1], kv[1][2]))
    name, (_, slat, slng) = best
    return name, haversine_km(lat, lng, slat, slng)
