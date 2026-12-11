"""Tests for the Orbitly payload parser and derived conditions."""

from __future__ import annotations

from datetime import date, datetime, timezone, timedelta

from custom_components.orbitly.parser import parse_snapshot

from tests.payloads import SAMPLE_DATA, SAMPLE_EVENTS

UTC = timezone.utc


def _parse(data: dict | None = None, events: list | None = None):
    payload = dict(SAMPLE_DATA if data is None else data)
    sky = list(SAMPLE_EVENTS if events is None else events)
    return parse_snapshot(payload, sky)


def test_parse_live_shape() -> None:
    """The public payload maps onto moon, aurora, crew, and sky fields."""
    snapshot = _parse()

    assert snapshot.moon_phase_name == "Waxing Crescent"
    assert snapshot.moon_illumination_percent == 4
    assert snapshot.moon_age_days == 2
    assert snapshot.days_until_full_moon == 13
    assert snapshot.next_full_moon == datetime(2026, 12, 24, 1, 34, 36, tzinfo=UTC)
    assert snapshot.next_new_moon == datetime(2027, 1, 7, 20, 23, 31, tzinfo=UTC)
    assert snapshot.aurora_kp_index == 0.67
    assert snapshot.people_in_space == 10
    assert snapshot.iss_crew == 7
    assert snapshot.craft_occupancy == (
        ("Crew-13 Dragon", 4),
        ("Soyuz MS-29", 3),
    )
    assert snapshot.iss_altitude_km == 423.80468662701605
    assert snapshot.tiangong_altitude_km == 393.52378595718073
    assert snapshot.hubble_altitude_km == 475.24217180725645
    assert snapshot.starlink_satellites == 12354
    assert snapshot.total_satellites == 25746
    assert snapshot.last_updated == "2026-12-11T00:00:00"
    assert not hasattr(snapshot, "sunrise_time")
    assert not hasattr(snapshot, "sunset_time")

    assert snapshot.next_sky_event() is not None
    assert snapshot.next_sky_event().name == "Geminids"
    meteor = snapshot.next_meteor_shower()
    assert meteor is not None
    assert meteor.name == "Geminids"
    assert meteor.zhr == 150
    assert meteor.moon_lit_percent == 21
    assert meteor.detail == "up to ~150/hr · Moon 21% lit (dark skies)"
    eclipse = snapshot.next_eclipse()
    assert eclipse is not None
    assert eclipse.name == "Annular solar eclipse"
    assert eclipse.kind == "solar_eclipse"
    assert eclipse.zhr is None
    assert eclipse.moon_lit_percent is None


def test_parse_skips_malformed_events_and_coerces_strings() -> None:
    """Bad rows are dropped and numeric strings are accepted."""
    snapshot = _parse(
        {
            "moonPhaseName": "  Full Moon  ",
            "auroraKpIndex": "6.2",
            "moonIlluminationPercent": "100",
            "daysUntilFullMoon": "0",
            "nextFullMoon": "not-a-date",
            "craftOccupancy": {"ISS": "7", "skip": "nope", 3: 1},
        },
        [
            "nope",
            {"kind": "meteor_shower"},
            {
                "name": "Orionids",
                "kind": "meteor_shower",
                "date": "2027-10-21",
                "daysFromToday": "12",
                "zhr": "18",
                "moonLitPercent": "5",
                "detail": "modest",
            },
            {"name": "Broken date", "kind": "solar_eclipse", "date": "soon"},
        ],
    )

    assert snapshot.moon_phase_name == "Full Moon"
    assert snapshot.aurora_kp_index == 6.2
    assert snapshot.moon_illumination_percent == 100
    assert snapshot.days_until_full_moon == 0
    assert snapshot.next_full_moon is None
    assert snapshot.craft_occupancy == (("ISS", 7),)
    assert [event.name for event in snapshot.sky_events] == [
        "Orionids",
        "Broken date",
    ]
    orionids = snapshot.sky_events[0]
    assert orionids.zhr == 18
    assert orionids.moon_lit_percent == 5
    assert orionids.days_from_today == 12
    assert snapshot.sky_events[1].date is None


def test_soonest_skips_past_events() -> None:
    """A negative countdown does not hide a later shower."""
    snapshot = _parse()
    assert snapshot.next_meteor_shower().name == "Geminids"
    assert snapshot.next_sky_event().name == "Geminids"


def test_full_and_new_moon_tonight() -> None:
    """Tonight follows the event timestamp, then the full-moon countdown."""
    snapshot = _parse()
    assert snapshot.full_moon_tonight(date(2026, 12, 24), UTC) is True
    assert snapshot.full_moon_tonight(date(2026, 12, 11), UTC) is False
    assert snapshot.new_moon_tonight(date(2027, 1, 7), UTC) is True
    assert snapshot.new_moon_tonight(date(2026, 12, 11), UTC) is False

    countdown = _parse(
        {
            "daysUntilFullMoon": 0,
            "moonPhaseName": "Full Moon",
        },
        [],
    )
    assert countdown.full_moon_tonight(date(2020, 1, 1), UTC) is True
    assert countdown.new_moon_tonight(date(2020, 1, 1), UTC) is None

    local = timezone(timedelta(hours=-5))
    late = _parse(
        {"nextFullMoon": "2026-12-24T03:30:00Z", "moonPhaseName": "Full Moon"},
        [],
    )
    assert late.full_moon_tonight(date(2026, 12, 23), local) is True
    assert late.full_moon_tonight(date(2026, 12, 24), local) is False


def test_geomagnetic_storm_threshold() -> None:
    """Kp of 5 is an active storm and a missing index is unknown."""
    assert _parse().geomagnetic_storm_active() is False
    assert _parse({"auroraKpIndex": 5, "moonPhaseName": "Full Moon"}, []).geomagnetic_storm_active()
    assert _parse({"auroraKpIndex": 4.99, "moonPhaseName": "Full Moon"}, []).geomagnetic_storm_active() is False
    assert (
        _parse({"moonPhaseName": "Full Moon"}, []).geomagnetic_storm_active() is None
    )


def test_sky_event_tonight_uses_countdown_or_date() -> None:
    """A zero countdown or today's date marks a sky event."""
    tonight = _parse(
        {"moonPhaseName": "Waxing Crescent"},
        [
            {
                "name": "Geminids",
                "kind": "meteor_shower",
                "date": "2026-12-14",
                "daysFromToday": 0,
                "zhr": 150,
                "moonLitPercent": 21,
                "detail": "peak",
            }
        ],
    )
    assert tonight.sky_event_tonight(date(2026, 12, 11)) is True
    assert tonight.sky_events_tonight(date(2026, 12, 11))[0].name == "Geminids"

    by_date = _parse(
        {"moonPhaseName": "Waxing Crescent"},
        [
            {
                "name": "Ursids",
                "kind": "meteor_shower",
                "date": "2026-12-22",
                "zhr": 10,
                "moonLitPercent": 90,
            }
        ],
    )
    assert by_date.sky_event_tonight(date(2026, 12, 22)) is True
    assert by_date.sky_event_tonight(date(2026, 12, 21)) is False
    assert _parse({"moonPhaseName": "Waxing Crescent"}, []).sky_event_tonight(
        date(2026, 12, 11)
    ) is False


def test_missing_fields_are_none() -> None:
    """An Orbitly object with only a marker still parses."""
    snapshot = _parse({"moonPhaseName": "New Moon"}, [])
    assert snapshot.people_in_space is None
    assert snapshot.iss_altitude_km is None
    assert snapshot.sky_events == ()
    assert snapshot.next_eclipse() is None
