"""Fixed reference data: categories and Nigerian states (with a central point for each)."""

CATEGORIES: list[dict] = [
    {"slug": "music", "name": "Music & Concerts"},
    {"slug": "tech", "name": "Tech"},
    {"slug": "business", "name": "Business & Networking"},
    {"slug": "arts", "name": "Arts & Culture"},
    {"slug": "food", "name": "Food & Drink"},
    {"slug": "nightlife", "name": "Parties & Nightlife"},
    {"slug": "faith", "name": "Faith & Spirituality"},
    {"slug": "sports", "name": "Sports & Fitness"},
    {"slug": "comedy", "name": "Comedy"},
    {"slug": "fashion", "name": "Fashion & Beauty"},
    {"slug": "education", "name": "Education & Workshops"},
    {"slug": "community", "name": "Community & Charity"},
]

CATEGORY_SLUGS = {c["slug"] for c in CATEGORIES}

# State -> (capital or main city, latitude, longitude)
STATES: dict[str, tuple[str, float, float]] = {
    "Abia": ("Umuahia", 5.5250, 7.4944),
    "Adamawa": ("Yola", 9.2035, 12.4954),
    "Akwa Ibom": ("Uyo", 5.0377, 7.9128),
    "Anambra": ("Awka", 6.2105, 7.0741),
    "Bauchi": ("Bauchi", 10.3158, 9.8442),
    "Bayelsa": ("Yenagoa", 4.9267, 6.2676),
    "Benue": ("Makurdi", 7.7337, 8.5214),
    "Borno": ("Maiduguri", 11.8311, 13.1510),
    "Cross River": ("Calabar", 4.9757, 8.3417),
    "Delta": ("Asaba", 6.1980, 6.7319),
    "Ebonyi": ("Abakaliki", 6.3249, 8.1137),
    "Edo": ("Benin City", 6.3350, 5.6037),
    "Ekiti": ("Ado-Ekiti", 7.6211, 5.2210),
    "Enugu": ("Enugu", 6.4584, 7.5464),
    "FCT": ("Abuja", 9.0765, 7.3986),
    "Gombe": ("Gombe", 10.2897, 11.1673),
    "Imo": ("Owerri", 5.4836, 7.0333),
    "Jigawa": ("Dutse", 11.7562, 9.3388),
    "Kaduna": ("Kaduna", 10.5105, 7.4165),
    "Kano": ("Kano", 12.0022, 8.5920),
    "Katsina": ("Katsina", 12.9908, 7.6018),
    "Kebbi": ("Birnin Kebbi", 12.4539, 4.1975),
    "Kogi": ("Lokoja", 7.8023, 6.7333),
    "Kwara": ("Ilorin", 8.4966, 4.5421),
    "Lagos": ("Lagos", 6.5244, 3.3792),
    "Nasarawa": ("Lafia", 8.4939, 8.5153),
    "Niger": ("Minna", 9.5836, 6.5463),
    "Ogun": ("Abeokuta", 7.1475, 3.3619),
    "Ondo": ("Akure", 7.2571, 5.2058),
    "Osun": ("Osogbo", 7.7827, 4.5418),
    "Oyo": ("Ibadan", 7.3775, 3.9470),
    "Plateau": ("Jos", 9.8965, 8.8583),
    "Rivers": ("Port Harcourt", 4.8156, 7.0498),
    "Sokoto": ("Sokoto", 13.0059, 5.2476),
    "Taraba": ("Jalingo", 8.8937, 11.3604),
    "Yobe": ("Damaturu", 11.7470, 11.9608),
    "Zamfara": ("Gusau", 12.1704, 6.6641),
}


def normalize_state(name: str) -> str | None:
    """Match loose input like 'lagos state', 'Abuja', 'akwa-ibom' to a key in STATES."""
    if not name:
        return None
    cleaned = name.lower().replace(" state", "").replace("-", " ").strip()
    if cleaned in {"abuja", "fct abuja", "federal capital territory"}:
        return "FCT"
    for state in STATES:
        if state.lower() == cleaned:
            return state
    return None
