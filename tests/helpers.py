"""Shared setup helpers for Orbitly tests."""

from __future__ import annotations

from typing import Any

from custom_components.orbitly.const import (
    CONF_BASE_URL,
    CONF_SCAN_INTERVAL,
    DEFAULT_BASE_URL,
    DEFAULT_SCAN_INTERVAL,
    DOMAIN,
)
from pytest_homeassistant_custom_component.common import MockConfigEntry

from tests.payloads import SAMPLE_DATA, SAMPLE_EVENTS


def endpoint(base_url: str, path: str) -> str:
    """Return an absolute Orbitly endpoint."""
    return f"{base_url.rstrip('/')}{path}"


def mock_orbitly(
    aioclient_mock: Any,
    *,
    base_url: str = DEFAULT_BASE_URL,
    data: Any = None,
    events: Any = None,
    data_status: int = 200,
    events_status: int = 200,
    data_exc: Exception | None = None,
    events_exc: Exception | None = None,
) -> None:
    """Register the two Orbitly endpoints on the aiohttp mock."""
    data_kwargs: dict[str, Any] = {"status": data_status}
    events_kwargs: dict[str, Any] = {"status": events_status}
    if data_exc is not None:
        data_kwargs["exc"] = data_exc
    else:
        data_kwargs["json"] = SAMPLE_DATA if data is None else data
    if events_exc is not None:
        events_kwargs["exc"] = events_exc
    else:
        events_kwargs["json"] = SAMPLE_EVENTS if events is None else events
    aioclient_mock.get(endpoint(base_url, "/api/data"), **data_kwargs)
    aioclient_mock.get(endpoint(base_url, "/api/sky-events?count=40"), **events_kwargs)


async def setup_integration(
    hass: Any,
    aioclient_mock: Any,
    *,
    base_url: str = DEFAULT_BASE_URL,
    scan_interval: int = DEFAULT_SCAN_INTERVAL,
    data: Any = None,
    events: Any = None,
) -> MockConfigEntry:
    """Create a config entry and set the integration up against the mock."""
    mock_orbitly(aioclient_mock, base_url=base_url, data=data, events=events)
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Orbitly",
        data={CONF_BASE_URL: base_url},
        options={CONF_SCAN_INTERVAL: scan_interval},
        unique_id=base_url,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry
