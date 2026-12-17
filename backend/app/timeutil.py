from datetime import datetime, timedelta, timezone

# Nigeria is UTC+1 all year (no daylight saving). All event times are stored
# as naive local West Africa Time.
WAT = timezone(timedelta(hours=1))


def now_wat() -> datetime:
    return datetime.now(WAT).replace(tzinfo=None)


def window(when: str) -> tuple[datetime, datetime | None]:
    """Return (start, end) for a date filter. end=None means no upper limit."""
    now = now_wat()
    start_of_today = now.replace(hour=0, minute=0, second=0, microsecond=0)

    if when == "today":
        return now, start_of_today + timedelta(days=1)
    if when == "weekend":
        weekday = now.weekday()  # Mon=0 ... Sun=6
        if weekday >= 5:  # already the weekend
            sunday_end = start_of_today + timedelta(days=7 - weekday)
            return now, sunday_end
        friday_evening = start_of_today + timedelta(days=4 - weekday, hours=17)
        return max(now, friday_evening), friday_evening + timedelta(days=2, hours=7)
    if when == "week":
        return now, now + timedelta(days=7)
    if when == "month":
        return now, now + timedelta(days=30)
    return now, None
