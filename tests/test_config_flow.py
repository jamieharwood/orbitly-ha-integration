"""Tests for the Orbitly config and options flows."""

from __future__ import annotations

from datetime import timedelta

import pytest

from homeassistant.config_entries import SOURCE_USER
from homeassistant.data_entry_flow import FlowResultType, InvalidData

from custom_components.orbitly.config_flow import _parse_scan_interval
from custom_components.orbitly.const import (
    CONF_BASE_URL,
    CONF_SCAN_INTERVAL,
    DEFAULT_BASE_URL,
    DEFAULT_SCAN_INTERVAL,
    DOMAIN,
)
from pytest_homeassistant_custom_component.common import MockConfigEntry

from tests.helpers import mock_orbitly, setup_integration


async def test_user_flow_creates_entry(hass, aioclient_mock) -> None:
    """The user flow validates Orbitly and stores the base URL and interval."""
    mock_orbitly(aioclient_mock)
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )
    assert result["type"] is FlowResultType.FORM
    assert result["step_id"] == "user"

    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {CONF_BASE_URL: "https://GetOrbitly.app/", CONF_SCAN_INTERVAL: 20},
    )

    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Orbitly"
    assert result["data"] == {CONF_BASE_URL: DEFAULT_BASE_URL}
    assert result["options"] == {CONF_SCAN_INTERVAL: 20}
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    assert entry.unique_id == DEFAULT_BASE_URL


async def test_user_flow_self_hosted_title(hass, aioclient_mock) -> None:
    """A self-hosted base URL is kept and shown in the entry title."""
    mock_orbitly(aioclient_mock, base_url="https://example.com/orbitly")
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {
            CONF_BASE_URL: "https://example.com/orbitly/",
            CONF_SCAN_INTERVAL: DEFAULT_SCAN_INTERVAL,
        },
    )

    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Orbitly (example.com)"
    assert result["data"] == {CONF_BASE_URL: "https://example.com/orbitly"}


async def test_user_flow_cannot_connect(hass, aioclient_mock) -> None:
    """HTTP failures show a connection error and keep the form open."""
    mock_orbitly(aioclient_mock, data_status=500)
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {CONF_BASE_URL: DEFAULT_BASE_URL, CONF_SCAN_INTERVAL: 15},
    )

    assert result["type"] is FlowResultType.FORM
    assert result["errors"]["base"] == "cannot_connect"


async def test_user_flow_invalid_url_and_response(hass, aioclient_mock) -> None:
    """Bad URLs and unexpected JSON are reported separately."""
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )
    invalid = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {CONF_BASE_URL: "not-a-url", CONF_SCAN_INTERVAL: 15},
    )
    assert invalid["type"] is FlowResultType.FORM
    assert invalid["errors"]["base"] == "invalid_url"

    mock_orbitly(aioclient_mock, data=[])
    unexpected = await hass.config_entries.flow.async_configure(
        invalid["flow_id"],
        {CONF_BASE_URL: DEFAULT_BASE_URL, CONF_SCAN_INTERVAL: 15},
    )
    assert unexpected["errors"]["base"] == "invalid_response"


def test_scan_interval_parser_rejects_out_of_range_values() -> None:
    """The options parser keeps the interval between 1 and 1440 minutes."""
    assert _parse_scan_interval(15) == 15
    assert _parse_scan_interval(15.4) == 15
    with pytest.raises(ValueError):
        _parse_scan_interval(0)
    with pytest.raises(ValueError):
        _parse_scan_interval(1441)
    with pytest.raises(ValueError):
        _parse_scan_interval(True)


async def test_user_flow_invalid_scan_interval(hass, aioclient_mock) -> None:
    """The form rejects a scan interval below one minute."""
    mock_orbitly(aioclient_mock)
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )
    with pytest.raises(InvalidData):
        await hass.config_entries.flow.async_configure(
            result["flow_id"],
            {CONF_BASE_URL: DEFAULT_BASE_URL, CONF_SCAN_INTERVAL: 0},
        )


async def test_user_flow_already_configured(hass, aioclient_mock) -> None:
    """The same base URL cannot be added twice."""
    mock_orbitly(aioclient_mock)
    existing = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_BASE_URL: DEFAULT_BASE_URL},
        unique_id=DEFAULT_BASE_URL,
    )
    existing.add_to_hass(hass)
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {CONF_BASE_URL: "https://getorbitly.app/", CONF_SCAN_INTERVAL: 15},
    )
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "already_configured"


async def test_options_flow_updates_interval_and_reloads(hass, aioclient_mock) -> None:
    """Options save a new scan interval and reload the coordinator."""
    entry = await setup_integration(hass, aioclient_mock)
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] is FlowResultType.FORM

    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {CONF_BASE_URL: DEFAULT_BASE_URL, CONF_SCAN_INTERVAL: 30},
    )
    await hass.async_block_till_done()

    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options[CONF_SCAN_INTERVAL] == 30
    coordinator = hass.data[DOMAIN][entry.entry_id]
    assert coordinator.update_interval == timedelta(minutes=30)


async def test_options_flow_updates_base_url(hass, aioclient_mock) -> None:
    """Options can point the entry at a self-hosted instance."""
    entry = await setup_integration(hass, aioclient_mock)
    mock_orbitly(aioclient_mock, base_url="https://example.com")
    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {CONF_BASE_URL: "https://example.com/", CONF_SCAN_INTERVAL: 15},
    )
    await hass.async_block_till_done()

    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.data[CONF_BASE_URL] == "https://example.com"
    assert entry.unique_id == "https://example.com"
    assert hass.data[DOMAIN][entry.entry_id].base_url == "https://example.com"


async def test_options_flow_rejects_a_url_already_in_use(hass, aioclient_mock) -> None:
    """Options cannot switch onto another entry's base URL."""
    entry = await setup_integration(hass, aioclient_mock)
    other = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_BASE_URL: "https://example.com"},
        unique_id="https://example.com",
    )
    other.add_to_hass(hass)
    mock_orbitly(aioclient_mock, base_url="https://example.com")
    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {CONF_BASE_URL: "https://example.com", CONF_SCAN_INTERVAL: 15},
    )

    assert result["type"] is FlowResultType.FORM
    assert result["errors"]["base"] == "already_configured"
    assert entry.data[CONF_BASE_URL] == DEFAULT_BASE_URL
