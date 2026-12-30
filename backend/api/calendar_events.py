"""Fetch and parse the public CPMSoc Google Calendar ICS feed."""

from __future__ import annotations

import logging
import re
import time as clock
import urllib.request
from datetime import date, datetime, time, timedelta, timezone, tzinfo
from collections.abc import Iterable
from html import unescape
from typing import Any
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

from dateutil.rrule import rrulestr
from django.conf import settings
from django.core.cache import cache
from icalendar import Calendar

logger = logging.getLogger(__name__)

CACHE_KEY_PREFIX = "upcoming_events_v3"
LAST_KNOWN_CACHE_KEY_PREFIX = "upcoming_events_v3_stale"
CACHE_TTL_SECONDS = 10 * 60
MAX_EVENTS = 6
SOCIETY_TIMEZONE = ZoneInfo("Australia/Sydney")
FETCH_TIMEOUT_SECONDS = 10
WAIT_AFTER_FAILURE_SECONDS = 5 * 60
MAX_FEED_BYTES = 5 * 1024 * 1024
MAX_PARSE_SECONDS = 5
MAX_DESCRIPTION_LENGTH = 10_000

_TAG_RE = re.compile(r"<[^<>]+>")
_WHITESPACE_RE = re.compile(r"\s+")

_FREQ_LABELS = {
    "DAILY": "Daily",
    "WEEKLY": "Weekly",
    "MONTHLY": "Monthly",
    "YEARLY": "Yearly",
}


def _strip_html(value: str) -> str:
    text = _TAG_RE.sub(" ", unescape((value or "")[:MAX_DESCRIPTION_LENGTH]))
    return _WHITESPACE_RE.sub(" ", text).strip()


def _as_aware_datetime(value: Any, is_end: bool = False) -> datetime | None:
    """Normalize icalendar DTSTART/DTEND values to timezone-aware UTC datetimes."""
    if value is None:
        return None

    if isinstance(value, datetime):
        if value.tzinfo is None:
            return value.replace(tzinfo=SOCIETY_TIMEZONE).astimezone(timezone.utc)
        return value.astimezone(timezone.utc)

    if isinstance(value, date):
        # All-day: start at midnight local; ICS end is exclusive next-day midnight.
        local_date = value
        if is_end:
            local_date = local_date - timedelta(days=1)
            end_local = datetime.combine(local_date, time(23, 59, 59), tzinfo=SOCIETY_TIMEZONE)
            return end_local.astimezone(timezone.utc)
        start_local = datetime.combine(local_date, time.min, tzinfo=SOCIETY_TIMEZONE)
        return start_local.astimezone(timezone.utc)

    return None


def _wall_clock(value: date, tz: tzinfo) -> datetime:
    """What a clock on the wall in tz shows at that moment, without a timezone."""
    if not isinstance(value, datetime):
        return datetime.combine(value, time.min)
    return value.astimezone(tz).replace(tzinfo=None) if value.tzinfo else value


def _excluded_dates(component) -> list[date]:
    """The occurrences that were deleted from a series."""
    exdates = component.get("exdate") or []
    if not isinstance(exdates, list):
        exdates = [exdates]
    return [excluded.dt for line in exdates for excluded in line.dts]


def _to_utc_text(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def _rrule_freq(component) -> str | None:
    rrule = component.get("rrule")
    if not rrule:
        return None
    freq = rrule.get("FREQ")
    if isinstance(freq, list):
        freq = freq[0] if freq else None
    if freq is None:
        return None
    return str(freq).upper()


def _recurrence_label(component) -> str | None:
    freq = _rrule_freq(component)
    if not freq:
        return None
    return _FREQ_LABELS.get(freq, freq.title())


def _instance_bounds(
    component, now: datetime, replaced: Iterable[date] = ()
) -> tuple[datetime, datetime, str | None] | None:
    """
    Return (start, end, recurrence_label) for the next relevant occurrence.

    For RRULE series: first occurrence that has not yet ended and was not deleted.
    ``replaced`` are the occurrences that the feed describes in an event of their own.
    For one-off events: the DTSTART/DTEND window if still upcoming/in progress.
    """
    start_raw = component.get("dtstart")
    if start_raw is None:
        return None

    start = _as_aware_datetime(start_raw.dt, is_end=False)
    if start is None:
        return None

    end_raw = component.get("dtend")
    if end_raw is not None:
        end = _as_aware_datetime(end_raw.dt, is_end=True)
    else:
        duration_prop = component.get("duration")
        if duration_prop is not None:
            end = start + duration_prop.dt
        elif not isinstance(start_raw.dt, datetime):  # whole days
            end = _as_aware_datetime(start_raw.dt + timedelta(days=1), is_end=True)
        else:
            end = start + timedelta(hours=1)

    if end is None:
        return None

    recurrence = _recurrence_label(component)
    rrule = component.get("rrule")

    if rrule:
        try:
            # A calendar has no use for an event every second, and expanding one takes forever.
            if _rrule_freq(component) not in _FREQ_LABELS or any(
                part in rrule for part in ("BYHOUR", "BYMINUTE", "BYSECOND")
            ) or any(int(n) < 1 for n in rrule.get("INTERVAL", [1])):
                logger.warning("Skipped an event with an unusual RRULE")
                return None
            # Repeat by the clock on the wall, so that 6 pm stays 6 pm when daylight saving starts or ends.
            tz = getattr(start_raw.dt, "tzinfo", None) or SOCIETY_TIMEZONE
            rrule = rrule.copy()
            until = rrule.pop("UNTIL", None)
            rule = rrulestr(rrule.to_ical().decode(), dtstart=_wall_clock(start_raw.dt, tz))
            if until:
                rule = rule.replace(until=_wall_clock(until[0] if isinstance(until, list) else until, tz))
            skipped = {_wall_clock(d, tz) for d in (*_excluded_dates(component), *replaced)}
            length = _wall_clock(end, tz) - _wall_clock(start, tz)
            # A day earlier than needed, as the clock may have changed. An occurrence in progress counts.
            for wall in rule.xafter(_wall_clock(now, tz) - length - timedelta(days=1)):
                next_end = (wall + length).replace(tzinfo=tz).astimezone(timezone.utc)
                if wall not in skipped and next_end > now:
                    return wall.replace(tzinfo=tz).astimezone(timezone.utc), next_end, recurrence
            return None
        except Exception:
            logger.exception("Failed to expand RRULE for %r", str(component.get("summary")))
            return None

    if end < now:
        return None
    return start, end, None


def _event_to_dict(component, now: datetime, replaced: Iterable[date] = ()) -> dict[str, Any] | None:
    if str(component.get("status", "")).upper() == "CANCELLED":
        return None
    bounds = _instance_bounds(component, now, replaced)
    if bounds is None:
        return None

    start, end, recurrence = bounds

    summary = str(component.get("summary", "") or "").strip()
    if not summary:
        return None

    start_raw = component.get("dtstart")
    all_day = isinstance(start_raw.dt, date) and not isinstance(start_raw.dt, datetime)
    location = str(component.get("location", "") or "").strip()
    description = _strip_html(str(component.get("description", "") or ""))

    return {
        "title": summary,
        "description": description,
        "location": location,
        "start": _to_utc_text(start),
        "end": _to_utc_text(end),
        "all_day": all_day,
        "recurrence": recurrence,
    }


def _calendar_config() -> tuple[str, str]:
    """Return (ics_url, google_subscribe_url) from Django admin Calendar settings."""
    from .models import (
        DEFAULT_CALENDAR_GOOGLE_SUBSCRIBE_URL,
        DEFAULT_CALENDAR_ICS_URL,
        CalendarSettings,
    )

    try:
        config = CalendarSettings.load()
        ics = (config.ics_url or "").strip()
        google = (config.google_subscribe_url or "").strip()
        if ics:
            return ics, google
    except Exception:
        # DB may be unavailable during migrate / first boot.
        logger.debug("CalendarSettings unavailable; using code defaults", exc_info=True)

    return DEFAULT_CALENDAR_ICS_URL, DEFAULT_CALENDAR_GOOGLE_SUBSCRIBE_URL


def _ics_url() -> str:
    return _calendar_config()[0]


def _cache_keys() -> tuple[str, str]:
    # Include URL so changing the feed does not serve a stale list.
    suffix = str(abs(hash(_ics_url())) % 10**8)  # at most 8 digits are plenty
    return f"{CACHE_KEY_PREFIX}:{suffix}", f"{LAST_KNOWN_CACHE_KEY_PREFIX}:{suffix}"


def calendar_subscribe_links() -> dict[str, str]:
    ics, google = _calendar_config()
    return {
        "google": google,
        "ics": ics,
    }


def check_feed_url(url: str) -> None:
    """The server opens this address itself, so it must not lead into its own network."""
    parts = urlsplit(url)
    if parts.scheme != "https" or parts.hostname not in settings.CALENDAR_HOSTS or parts.port not in (None, 443):
        raise ValueError(f"The calendar feed must be an https address on: {', '.join(settings.CALENDAR_HOSTS)}")


class _CheckedRedirects(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        check_feed_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def _fetch_ics_bytes() -> bytes:
    ics_url = _ics_url()
    if not ics_url:
        raise ValueError("Calendar ICS URL is not configured (set it in Django admin → Calendar settings)")
    check_feed_url(ics_url)
    request = urllib.request.Request(
        ics_url,
        headers={"User-Agent": "CPMSocWebsite/1.0 (upcoming-events)"},
    )
    opener = urllib.request.build_opener(_CheckedRedirects)
    with opener.open(request, timeout=FETCH_TIMEOUT_SECONDS) as response:
        feed = response.read(MAX_FEED_BYTES + 1)
    if len(feed) > MAX_FEED_BYTES:
        raise ValueError("The calendar feed is too large")
    return feed


def parse_upcoming_events(
    ics_bytes: bytes, *, limit: int = MAX_EVENTS, now: datetime | None = None
) -> list[dict[str, Any]]:
    calendar = Calendar.from_ical(ics_bytes)
    stop_at = clock.monotonic() + MAX_PARSE_SECONDS
    now = now or datetime.now(timezone.utc)
    events: list[dict[str, Any]] = []

    # One occurrence of a series that was moved, changed or cancelled is an event of its own,
    # with the UID of the series and the time that it replaces.
    components = calendar.walk("VEVENT")
    replaced: dict[str, list[date]] = {}
    for component in components:
        if (original := component.get("recurrence-id")) is not None:
            replaced.setdefault(str(component.get("uid")), []).append(original.dt)

    for component in components:
        if clock.monotonic() > stop_at:
            raise ValueError("The calendar feed takes too long to read")
        event = _event_to_dict(component, now, replaced.get(str(component.get("uid")), ()))
        if event is None:
            continue
        events.append(event)

    events.sort(key=lambda e: e["start"])
    return events[:limit]


def _without_past(events: list[dict[str, Any]]) -> list[dict[str, Any]]:
    now = _to_utc_text(datetime.now(timezone.utc).replace(microsecond=0))
    return [event for event in events if event["end"] > now]


def get_upcoming_events() -> list[dict[str, Any]]:
    cache_key, last_known_key = _cache_keys()
    cached = cache.get(cache_key)
    if cached is not None:
        return _without_past(cached)

    # Only one request at a time asks Google, and not again right after a failure.
    # The others get the last known events.
    retry_key = f"{cache_key}:retry"
    if not cache.add(retry_key, True, WAIT_AFTER_FAILURE_SECONDS):
        return _without_past(cache.get(last_known_key) or [])

    try:
        ics_bytes = _fetch_ics_bytes()
        events = parse_upcoming_events(ics_bytes)
        cache.set(cache_key, events, CACHE_TTL_SECONDS)
        cache.set(last_known_key, events, None)
        cache.delete(retry_key)
        return events
    except Exception:
        logger.exception("Failed to fetch or parse upcoming calendar events")
        return _without_past(cache.get(last_known_key) or [])


def get_upcoming_events_payload() -> dict[str, Any]:
    return {
        "events": get_upcoming_events(),
        "subscribe": calendar_subscribe_links(),
    }
