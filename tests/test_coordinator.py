"""Tests for the Orbitly data update coordinator."""

from __future__ import annotations

from datetime import timedelta

import aiohttp
from homeassistant.config_entries import ConfigEntryState
from homeassistant.const import STATE_UNAVAILABLE

from custom_components.orbitly.api import OrbitlyApiError
from custom_components.orbitly.const import (
    CONF_BASE_URL,
    CONF_SCAN_INTERVAL,
    DEFAULT_BASE_URL,
    DOMAIN,
)
from pytest_homeassistant_custom_component.common import MockConfigEntry

from tests.helpers import mock_orbitly, setup_integration


async def test_coordinator_uses_scan_interval_and_base_url(hass, aioclient_mock) -> None:
    """The coordinator polls the configured base URL on the configured interval."""
    entry = await setup_integration(
        hass, aioclient_mock, scan_interval=5, base_url=DEFAULT_BASE_URL
    )
    coordinator = hass.data[DOMAIN][entry.entry_id]

    assert coordinator.base_url == DEFAULT_BASE_URL
    assert coordinator.update_interval == timedelta(minutes=5)
    assert coordinator.last_update_success is True
    assert coordinator.data.moon_phase_name == "Waxing Crescent"


async def test_coordinator_update_failed_marks_entities_unavailable(
    hass, aioclient_mock
) -> None:
    """A later network error raises UpdateFailed and marks entities unavailable."""
    entry = await setup_integration(hass, aioclient_mock)
    coordinator = hass.data[DOMAIN][entry.entry_id]

    async def fail() -> None:
        raise OrbitlyApiError("down")

    coordinator.client.async_fetch = fail
    await coordinator.async_refresh()
    await hass.async_block_till_done()

    assert coordinator.last_update_success is False
    assert isinstance(coordinator.last_exception, Exception)
    assert "down" in str(coordinator.last_exception)
    assert hass.states.get("sensor.orbitly_moon_phase").state == STATE_UNAVAILABLE


async def test_setup_retries_when_the_first_fetch_fails(hass, aioclient_mock) -> None:
    """The config entry retries when Orbitly cannot be reached during setup."""
    mock_orbitly(aioclient_mock, data_exc=aiohttp.ClientError("offline"))
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_BASE_URL: DEFAULT_BASE_URL},
        options={CONF_SCAN_INTERVAL: 15},
        unique_id=DEFAULT_BASE_URL,
    )
    entry.add_to_hass(hass)

    assert not await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.SETUP_RETRY


async def test_unload_removes_entities(hass, aioclient_mock) -> None:
    """Unloading the entry removes its entities and coordinator."""
    entry = await setup_integration(hass, aioclient_mock)
    assert hass.states.get("sensor.orbitly_moon_phase") is not None

    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()

    assert entry.state is ConfigEntryState.NOT_LOADED
    assert entry.entry_id not in hass.data.get(DOMAIN, {})
    state = hass.states.get("sensor.orbitly_moon_phase")
    assert state is None or state.state == STATE_UNAVAILABLE
