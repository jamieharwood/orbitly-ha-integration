"""Tests for Orbitly binary sensors."""

from __future__ import annotations

from homeassistant.const import STATE_OFF, STATE_ON, STATE_UNKNOWN
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util

from custom_components.orbitly.const import DOMAIN
from custom_components.orbitly.parser import parse_snapshot

from tests.helpers import setup_integration
from tests.payloads import SAMPLE_DATA, SAMPLE_EVENTS


async def test_binary_sensors_default_off(hass, aioclient_mock) -> None:
    """The sample snapshot is not a full moon, new moon, storm, or sky event today."""
    entry = await setup_integration(hass, aioclient_mock)

    assert hass.states.get("binary_sensor.orbitly_full_moon_tonight").state == STATE_OFF
    assert hass.states.get("binary_sensor.orbitly_new_moon_tonight").state == STATE_OFF
    assert (
        hass.states.get("binary_sensor.orbitly_geomagnetic_storm_active").state
        == STATE_OFF
    )
    assert hass.states.get("binary_sensor.orbitly_sky_event_tonight").state == STATE_OFF

    registry = er.async_get(hass)
    storm = registry.async_get("binary_sensor.orbitly_geomagnetic_storm_active")
    assert storm.unique_id == f"{entry.entry_id}_binary_sensor_geomagnetic_storm"
    sensor = registry.async_get("sensor.orbitly_moon_phase")
    assert storm.device_id == sensor.device_id


async def test_binary_sensors_turn_on_for_tonight_and_storm(hass, aioclient_mock) -> None:
    """Kp of 5 and events dated today turn the binary sensors on."""
    entry = await setup_integration(hass, aioclient_mock)
    today = dt_util.now().date().isoformat()
    now = dt_util.now().isoformat()
    payload = dict(SAMPLE_DATA)
    payload["auroraKpIndex"] = 5
    payload["nextFullMoon"] = now
    payload["nextNewMoon"] = now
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

    coordinator = hass.data[DOMAIN][entry.entry_id]

    async def fetch():
        return parse_snapshot(payload, events)

    coordinator.client.async_fetch = fetch
    await coordinator.async_refresh()
    await hass.async_block_till_done()

    assert hass.states.get("binary_sensor.orbitly_full_moon_tonight").state == STATE_ON
    assert hass.states.get("binary_sensor.orbitly_new_moon_tonight").state == STATE_ON
    assert (
        hass.states.get("binary_sensor.orbitly_geomagnetic_storm_active").state
        == STATE_ON
    )
    assert hass.states.get("binary_sensor.orbitly_sky_event_tonight").state == STATE_ON


async def test_geomagnetic_sensor_unknown_without_kp(hass, aioclient_mock) -> None:
    """A missing Kp index is unknown rather than off."""
    entry = await setup_integration(hass, aioclient_mock)
    payload = dict(SAMPLE_DATA)
    del payload["auroraKpIndex"]
    coordinator = hass.data[DOMAIN][entry.entry_id]

    async def fetch():
        return parse_snapshot(payload, SAMPLE_EVENTS)

    coordinator.client.async_fetch = fetch
    await coordinator.async_refresh()
    await hass.async_block_till_done()

    assert (
        hass.states.get("binary_sensor.orbitly_geomagnetic_storm_active").state
        == STATE_UNKNOWN
    )
