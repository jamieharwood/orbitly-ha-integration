"""Tests for Orbitly sensors."""

from __future__ import annotations

from datetime import datetime, timezone

import pytest
from homeassistant.const import PERCENTAGE, UnitOfLength, UnitOfTime
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util

from custom_components.orbitly.const import DOMAIN
from custom_components.orbitly.sensor import moon_phase_icon

from tests.helpers import setup_integration

UTC = timezone.utc


def test_moon_phase_icon() -> None:
    """Known phase names map to moon icons."""
    assert moon_phase_icon("Waxing Crescent") == "mdi:moon-waxing-crescent"
    assert moon_phase_icon("Full Moon") == "mdi:moon-full"
    assert moon_phase_icon("Third Quarter") == "mdi:moon-last-quarter"
    assert moon_phase_icon(None) == "mdi:moon-waxing-crescent"
    assert moon_phase_icon("Blue Moon") == "mdi:moon-waxing-crescent"


async def test_sensors_expose_orbitly_figures(hass, aioclient_mock) -> None:
    """Sensors publish the parsed Orbitly snapshot on one device."""
    entry = await setup_integration(hass, aioclient_mock)

    phase = hass.states.get("sensor.orbitly_moon_phase")
    assert phase.state == "Waxing Crescent"
    assert phase.attributes["friendly_name"] == "Orbitly Moon Phase"

    illumination = hass.states.get("sensor.orbitly_moon_illumination")
    assert float(illumination.state) == pytest.approx(4)
    assert illumination.attributes["unit_of_measurement"] == PERCENTAGE

    age = hass.states.get("sensor.orbitly_moon_age")
    assert float(age.state) == pytest.approx(2)
    assert age.attributes["unit_of_measurement"] == UnitOfTime.DAYS

    full_moon = hass.states.get("sensor.orbitly_next_full_moon")
    assert dt_util.parse_datetime(full_moon.state) == datetime(
        2026, 12, 24, 1, 34, 36, tzinfo=UTC
    )
    assert full_moon.attributes["days_until"] == 13
    new_moon = hass.states.get("sensor.orbitly_next_new_moon")
    assert dt_util.parse_datetime(new_moon.state) == datetime(
        2027, 1, 7, 20, 23, 31, tzinfo=UTC
    )

    assert float(hass.states.get("sensor.orbitly_aurora_kp_index").state) == pytest.approx(
        0.67
    )
    people = hass.states.get("sensor.orbitly_people_in_space")
    assert int(float(people.state)) == 10
    assert people.attributes["iss_crew"] == 7
    assert people.attributes["craft_occupancy"] == {
        "Crew-13 Dragon": 4,
        "Soyuz MS-29": 3,
    }

    iss = hass.states.get("sensor.orbitly_iss_altitude")
    assert float(iss.state) == pytest.approx(423.80468662701605)
    assert iss.attributes["unit_of_measurement"] == UnitOfLength.KILOMETERS
    assert float(hass.states.get("sensor.orbitly_tiangong_altitude").state) == pytest.approx(
        393.52378595718073
    )
    assert float(hass.states.get("sensor.orbitly_hubble_altitude").state) == pytest.approx(
        475.24217180725645
    )
    assert int(float(hass.states.get("sensor.orbitly_starlink_satellites").state)) == 12354
    assert int(float(hass.states.get("sensor.orbitly_total_satellites").state)) == 25746

    sky = hass.states.get("sensor.orbitly_next_sky_event")
    assert sky.state == "Geminids"
    assert sky.attributes["date"] == "2026-12-14"
    assert sky.attributes["event_type"] == "meteor_shower"
    assert sky.attributes["zhr"] == 150
    assert sky.attributes["moon_lit_percent"] == 21
    assert sky.attributes["description"] == "up to ~150/hr · Moon 21% lit (dark skies)"

    assert hass.states.get("sensor.orbitly_next_meteor_shower").state == "Geminids"
    eclipse = hass.states.get("sensor.orbitly_next_eclipse")
    assert eclipse.state == "Annular solar eclipse"
    assert eclipse.attributes["event_type"] == "solar_eclipse"
    assert eclipse.attributes["date"] == "2027-02-06"
    assert eclipse.attributes["zhr"] is None
    assert eclipse.attributes["moon_lit_percent"] is None
    assert eclipse.attributes["description"] == "South America, Atlantic, Africa (partial)"

    registry = er.async_get(hass)
    phase_entry = registry.async_get("sensor.orbitly_moon_phase")
    assert phase_entry.unique_id == f"{entry.entry_id}_sensor_moon_phase"
    device = dr.async_get(hass).async_get(phase_entry.device_id)
    assert device.name == "Orbitly"
    assert (DOMAIN, entry.entry_id) in device.identifiers

    eclipse_entry = registry.async_get("sensor.orbitly_next_eclipse")
    assert eclipse_entry.device_id == phase_entry.device_id
