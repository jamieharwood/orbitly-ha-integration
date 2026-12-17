"""Tests for Orbitly Lovelace card registration."""

from __future__ import annotations

from pathlib import Path

from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL, UrlManager

from custom_components.orbitly import async_setup
from custom_components.orbitly.const import VERSION
from custom_components.orbitly.frontend import (
    DATA_FRONTEND_REGISTERED,
    STATIC_URL,
    async_register_cards,
    cards_script_url,
)

ROOT = Path(__file__).resolve().parents[1]
BUNDLE = ROOT / "custom_components" / "orbitly" / "frontend" / "orbitly-cards.js"

CARD_TYPES = (
    "orbitly-tonight-card",
    "orbitly-moon-card",
    "orbitly-space-weather-card",
    "orbitly-sky-events-card",
    "orbitly-near-earth-card",
    "orbitly-history-card",
)


def test_cards_bundle_is_self_contained() -> None:
    """The bundle exposes the picker API and does not pull in other card libraries."""
    text = BUNDLE.read_text()
    for card_type in CARD_TYPES:
        assert card_type in text
    assert "history/history_during_period" in text
    assert "getStubConfig" in text
    assert "getConfigElement" in text
    assert "getCardSize" in text
    assert "getGridOptions" in text
    lowered = text.lower()
    for banned in ("unpkg.com", "jsdelivr", "apexcharts", "card-mod", "button-card", "cdn."):
        assert banned not in lowered
    assert "lit-element" not in lowered
    assert 'from "lit"' not in text
    assert "almost live" in lowered


def test_script_url_includes_version() -> None:
    """The frontend URL changes when the integration version changes."""
    assert cards_script_url() == f"{STATIC_URL}/orbitly-cards.js?v={VERSION}"
    source = (ROOT / "custom_components" / "orbitly" / "frontend.py").read_text()
    assert "add_extra_js_url" in source
    assert "async_register_static_paths" in source
    assert "register_static_path" in source


async def test_async_setup_without_http(hass) -> None:
    """Card registration must not block the integration when HTTP is absent."""
    hass.http = None
    assert await async_setup(hass, {}) is True
    assert not hass.data.get(DATA_FRONTEND_REGISTERED)


def _install_frontend_urls(hass) -> None:
    """Give add_extra_js_url a URL registry when the frontend is not set up."""
    if DATA_EXTRA_MODULE_URL not in hass.data:
        hass.data[DATA_EXTRA_MODULE_URL] = UrlManager(lambda *_args: None, [])


async def test_register_cards_modern_static_path(hass) -> None:
    """The modern static-path API serves the frontend folder and loads the module."""

    class HTTP:
        def __init__(self) -> None:
            self.configs = None

        async def async_register_static_paths(self, configs) -> None:
            self.configs = configs

    http = HTTP()
    hass.http = http
    _install_frontend_urls(hass)
    await async_register_cards(hass)
    assert hass.data[DATA_FRONTEND_REGISTERED] is True
    assert http.configs[0].url_path == STATIC_URL
    assert http.configs[0].cache_headers is True
    assert cards_script_url() in hass.data[DATA_EXTRA_MODULE_URL].urls


async def test_register_cards_legacy_static_path(hass) -> None:
    """Older Home Assistant still gets the bundle through register_static_path."""

    class HTTP:
        def __init__(self) -> None:
            self.args = None

        def register_static_path(self, url, path, cache) -> None:
            self.args = (url, path, cache)

    hass.data.pop(DATA_FRONTEND_REGISTERED, None)
    http = HTTP()
    hass.http = http
    _install_frontend_urls(hass)
    await async_register_cards(hass)
    assert http.args[0] == STATIC_URL
    assert http.args[2] is True
    assert hass.data[DATA_FRONTEND_REGISTERED] is True


async def test_register_cards_is_idempotent(hass) -> None:
    """A second setup does not register the static path again."""
    calls = {"count": 0}

    class HTTP:
        async def async_register_static_paths(self, configs) -> None:
            calls["count"] += 1

    hass.data.pop(DATA_FRONTEND_REGISTERED, None)
    hass.http = HTTP()
    _install_frontend_urls(hass)
    await async_register_cards(hass)
    await async_register_cards(hass)
    assert calls["count"] == 1
