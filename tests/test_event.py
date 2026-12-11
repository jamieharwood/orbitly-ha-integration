"""Tests for Orbitly event entities."""

from __future__ import annotations

from homeassistant.const import STATE_UNKNOWN
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util

from custom_components.orbitly.const import DOMAIN
from custom_components.orbitly.parser import parse_snapshot

from tests.helpers import setup_integration
from tests.payloads import SAMPLE_DATA, SAMPLE_EVENTS


async def _refresh(hass, entry, data: dict, events: list) -> None:
    coordinator = hass.data[DOMAIN][entry.entry_id]

    async def fetch():
        return parse_snapshot(data, events)

    coordinator.client.async_fetch = fetch
    await coordinator.async_refresh()
    await hass.async_block_till_done()


async def test_events_do_not_fire_during_setup(hass, aioclient_mock) -> None:
    """Startup does not emit events, even when a storm is already active."""
    payload = dict(SAMPLE_DATA)
    payload["auroraKpIndex"] = 6
    entry = await setup_integration(hass, aioclient_mock, data=payload)

    storm = hass.states.get("event.orbitly_geomagnetic_storm")
    full_moon = hass.states.get("event.orbitly_full_moon")
    sky = hass.states.get("event.orbitly_sky_event")
    assert storm.state == STATE_UNKNOWN
    assert full_moon.state == STATE_UNKNOWN
    assert sky.state == STATE_UNKNOWN
    assert storm.attributes["event_types"] == ["geomagnetic_storm"]
    assert full_moon.attributes["event_types"] == ["full_moon"]
    assert sky.attributes["event_types"] == ["sky_event"]

    registry = er.async_get(hass)
    storm_entry = registry.async_get("event.orbitly_geomagnetic_storm")
    assert storm_entry.unique_id == f"{entry.entry_id}_event_geomagnetic_storm"
    sensor = registry.async_get("sensor.orbitly_moon_phase")
    assert storm_entry.device_id == sensor.device_id


async def test_geomagnetic_storm_event_fires_on_rising_edge(hass, aioclient_mock) -> None:
    """A storm event fires when Kp crosses 5, and not again while it stays high."""
    entry = await setup_integration(hass, aioclient_mock)
    active = dict(SAMPLE_DATA)
    active["auroraKpIndex"] = 6.33
    await _refresh(hass, entry, active, SAMPLE_EVENTS)

    storm = hass.states.get("event.orbitly_geomagnetic_storm")
    assert storm.state != STATE_UNKNOWN
    assert storm.attributes["event_type"] == "geomagnetic_storm"
    assert storm.attributes["aurora_kp_index"] == 6.33
    fired_at = storm.state

    await _refresh(hass, entry, active, SAMPLE_EVENTS)
    assert hass.states.get("event.orbitly_geomagnetic_storm").state == fired_at

    quiet = dict(SAMPLE_DATA)
    quiet["auroraKpIndex"] = 1
    await _refresh(hass, entry, quiet, SAMPLE_EVENTS)
    assert hass.states.get("event.orbitly_geomagnetic_storm").state == fired_at

    active["auroraKpIndex"] = 7
    await _refresh(hass, entry, active, SAMPLE_EVENTS)
    again = hass.states.get("event.orbitly_geomagnetic_storm")
    assert again.state != fired_at
    assert again.attributes["aurora_kp_index"] == 7


async def test_full_moon_and_sky_events_fire_on_rising_edge(hass, aioclient_mock) -> None:
    """Full moon and sky event entities fire when those conditions turn on."""
    entry = await setup_integration(hass, aioclient_mock)
    today = dt_util.now().date().isoformat()
    payload = dict(SAMPLE_DATA)
    payload["nextFullMoon"] = dt_util.now().isoformat()
    payload["moonPhaseName"] = "Full Moon"
    payload["moonIlluminationPercent"] = 100
    events = [
        {
            "kind": "meteor_shower",
            "key": "geminids",
            "name": "Geminids",
            "date": today,
            "daysFromToday": 0,
            "detail": "peak",
            "zhr": 150,
            "moonLitPercent": 21,
        }
    ]
    await _refresh(hass, entry, payload, events)

    full_moon = hass.states.get("event.orbitly_full_moon")
    assert full_moon.state != STATE_UNKNOWN
    assert full_moon.attributes["event_type"] == "full_moon"
    assert full_moon.attributes["moon_phase"] == "Full Moon"
    assert full_moon.attributes["illumination_percent"] == 100

    sky = hass.states.get("event.orbitly_sky_event")
    assert sky.state != STATE_UNKNOWN
    assert sky.attributes["event_type"] == "sky_event"
    assert sky.attributes["name"] == "Geminids"
    assert sky.attributes["zhr"] == 150
    assert sky.attributes["moon_lit_percent"] == 21
    assert sky.attributes["description"] == "peak"
    assert sky.attributes["date"] == today
    assert sky.attributes["events"][0]["name"] == "Geminids"
