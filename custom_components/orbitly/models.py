"""Parsed Orbitly figures and the conditions derived from them."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime, tzinfo
from typing import Sequence

from .const import ECLIPSE_KINDS, GEOMAGNETIC_STORM_KP, METEOR_KIND

Number = int | float


@dataclass(frozen=True, slots=True)
class SkyEvent:
    """One upcoming meteor shower or eclipse."""

    kind: str
    key: str
    name: str
    date: str | None
    days_from_today: int | None
    detail: str | None
    zhr: Number | None
    moon_lit_percent: Number | None

    def as_attributes(self) -> dict[str, object]:
        """Return the attributes exposed on sky-event entities."""
        return {
            "name": self.name,
            "date": self.date,
            "event_type": self.kind,
            "zhr": self.zhr,
            "moon_lit_percent": self.moon_lit_percent,
            "description": self.detail,
            "days_from_today": self.days_from_today,
        }


@dataclass(frozen=True, slots=True)
class OrbitlySnapshot:
    """One combined reading from the Orbitly data and sky-event endpoints."""

    moon_phase_name: str | None
    moon_illumination_percent: Number | None
    moon_age_days: Number | None
    days_until_full_moon: int | None
    next_full_moon: datetime | None
    next_new_moon: datetime | None
    aurora_kp_index: Number | None
    people_in_space: int | None
    iss_crew: int | None
    iss_altitude_km: Number | None
    tiangong_altitude_km: Number | None
    hubble_altitude_km: Number | None
    starlink_satellites: int | None
    total_satellites: int | None
    craft_occupancy: tuple[tuple[str, int], ...]
    last_updated: str | None
    sky_events: tuple[SkyEvent, ...]

    def next_sky_event(self) -> SkyEvent | None:
        """Return the soonest upcoming sky event."""
        return soonest(self.sky_events)

    def next_meteor_shower(self) -> SkyEvent | None:
        """Return the soonest upcoming meteor shower."""
        return soonest(
            tuple(event for event in self.sky_events if event.kind == METEOR_KIND)
        )

    def next_eclipse(self) -> SkyEvent | None:
        """Return the soonest upcoming solar or lunar eclipse."""
        return soonest(
            tuple(event for event in self.sky_events if event.kind in ECLIPSE_KINDS)
        )

    def full_moon_tonight(self, today: date, zone: tzinfo) -> bool | None:
        """Return whether the next full moon falls on ``today`` in ``zone``."""
        if self.next_full_moon is not None:
            return self.next_full_moon.astimezone(zone).date() == today
        if self.days_until_full_moon is not None:
            return self.days_until_full_moon == 0
        return None

    def new_moon_tonight(self, today: date, zone: tzinfo) -> bool | None:
        """Return whether the next new moon falls on ``today`` in ``zone``."""
        if self.next_new_moon is None:
            return None
        return self.next_new_moon.astimezone(zone).date() == today

    def geomagnetic_storm_active(self) -> bool | None:
        """Return whether Kp is at or above the geomagnetic-storm threshold."""
        if self.aurora_kp_index is None:
            return None
        return self.aurora_kp_index >= GEOMAGNETIC_STORM_KP

    def sky_events_tonight(self, today: date) -> tuple[SkyEvent, ...]:
        """Return sky events whose date is today."""
        iso_today = today.isoformat()
        return tuple(
            event
            for event in self.sky_events
            if event.days_from_today == 0 or event.date == iso_today
        )

    def sky_event_tonight(self, today: date) -> bool:
        """Return whether any sky event falls today."""
        return bool(self.sky_events_tonight(today))


def soonest(events: Sequence[SkyEvent]) -> SkyEvent | None:
    """Return the nearest upcoming event, preserving API order on ties."""
    indexed = list(enumerate(events))
    if not indexed:
        return None
    upcoming = [
        (index, event)
        for index, event in indexed
        if event.days_from_today is None or event.days_from_today >= 0
    ]
    pool = upcoming or indexed
    ranked = [
        (index, event) for index, event in pool if event.days_from_today is not None
    ]
    if not ranked:
        return pool[0][1]
    return min(ranked, key=lambda item: (item[1].days_from_today, item[0]))[1]
