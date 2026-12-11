"""Defensive parsers for the Orbitly HTTP payloads."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from .models import Number, OrbitlySnapshot, SkyEvent


def parse_snapshot(data: dict[str, Any], events: list[Any]) -> OrbitlySnapshot:
    """Build a snapshot from ``/api/data`` and ``/api/sky-events`` JSON."""
    sky_events = tuple(
        event for event in (_parse_sky_event(item) for item in events) if event
    )
    return OrbitlySnapshot(
        moon_phase_name=_as_text(data.get("moonPhaseName")),
        moon_illumination_percent=_as_number(data.get("moonIlluminationPercent")),
        moon_age_days=_as_number(data.get("moonAgeDays")),
        days_until_full_moon=_as_int(data.get("daysUntilFullMoon")),
        next_full_moon=_as_datetime(data.get("nextFullMoon")),
        next_new_moon=_as_datetime(data.get("nextNewMoon")),
        aurora_kp_index=_as_number(data.get("auroraKpIndex")),
        people_in_space=_as_int(data.get("totalPeopleInSpace")),
        iss_crew=_as_int(data.get("issCrew")),
        iss_altitude_km=_as_number(data.get("issAltitudeKm")),
        tiangong_altitude_km=_as_number(data.get("tiangongAltitudeKm")),
        hubble_altitude_km=_as_number(data.get("hubbleAltitudeKm")),
        starlink_satellites=_as_int(data.get("starlinkSatelliteCount")),
        total_satellites=_as_int(data.get("totalSatellitesInOrbit")),
        craft_occupancy=_parse_occupancy(data.get("craftOccupancy")),
        last_updated=_as_text(data.get("lastUpdated")),
        sky_events=sky_events,
    )


def looks_like_orbitly_data(data: dict[str, Any]) -> bool:
    """Return whether a JSON object resembles an Orbitly data payload."""
    markers = (
        "moonPhaseName",
        "auroraKpIndex",
        "issAltitudeKm",
        "totalPeopleInSpace",
        "starlinkSatelliteCount",
        "nextFullMoon",
    )
    return any(marker in data for marker in markers)


def _parse_sky_event(raw: Any) -> SkyEvent | None:
    if not isinstance(raw, dict):
        return None
    name = _as_text(raw.get("name"))
    if name is None:
        return None
    kind = _as_text(raw.get("kind")) or "unknown"
    key = _as_text(raw.get("key")) or ""
    return SkyEvent(
        kind=kind,
        key=key,
        name=name,
        date=_as_date(raw.get("date")),
        days_from_today=_as_int(raw.get("daysFromToday")),
        detail=_as_text(raw.get("detail")),
        zhr=_as_number(raw.get("zhr")),
        moon_lit_percent=_as_number(raw.get("moonLitPercent")),
    )


def _parse_occupancy(raw: Any) -> tuple[tuple[str, int], ...]:
    if not isinstance(raw, dict):
        return ()
    occupancy: list[tuple[str, int]] = []
    for name, count in raw.items():
        if not isinstance(name, str) or not name:
            continue
        parsed = _as_int(count)
        if parsed is None:
            continue
        occupancy.append((name, parsed))
    return tuple(occupancy)


def _as_text(value: Any) -> str | None:
    if not isinstance(value, str):
        return None
    text = value.strip()
    return text or None


def _as_date(value: Any) -> str | None:
    text = _as_text(value)
    if text is None:
        return None
    try:
        datetime.strptime(text, "%Y-%m-%d")
    except ValueError:
        return None
    return text


def _as_float(value: Any) -> float | None:
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        try:
            return float(value.strip())
        except ValueError:
            return None
    return None


def _as_number(value: Any) -> Number | None:
    number = _as_float(value)
    if number is None:
        return None
    if number.is_integer():
        return int(number)
    return number


def _as_int(value: Any) -> int | None:
    number = _as_float(value)
    if number is None or not number.is_integer():
        return None
    return int(number)


def _as_datetime(value: Any) -> datetime | None:
    text = _as_text(value)
    if text is None:
        return None
    if text.endswith(("Z", "z")):
        text = f"{text[:-1]}+00:00"
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError:
        return None
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed
