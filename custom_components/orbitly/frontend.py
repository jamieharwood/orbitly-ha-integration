"""Serve Orbitly Lovelace cards and load them with the frontend."""

from __future__ import annotations

import logging
from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant

from .const import DOMAIN, VERSION

_LOGGER = logging.getLogger(__name__)

FRONTEND_PATH = Path(__file__).parent / "frontend"
STATIC_URL = "/orbitly_static"
DATA_FRONTEND_REGISTERED = f"{DOMAIN}_frontend_registered"


def cards_script_url() -> str:
    """Return the card module URL, cache-busted with the integration version."""
    return f"{STATIC_URL}/orbitly-cards.js?v={VERSION}"


async def async_register_cards(hass: HomeAssistant) -> None:
    """Register the card bundle once and ask the frontend to load it.

    A missing HTTP integration is ignored so sensor setup can continue.
    """
    if hass.data.get(DATA_FRONTEND_REGISTERED):
        return
    http = getattr(hass, "http", None)
    register_async = getattr(http, "async_register_static_paths", None)
    register_sync = getattr(http, "register_static_path", None)
    if http is None or (register_async is None and register_sync is None):
        _LOGGER.debug("Orbitly cards are waiting for the HTTP integration")
        return
    try:
        if register_async is not None:
            await register_async(
                [StaticPathConfig(STATIC_URL, str(FRONTEND_PATH), cache_headers=True)]
            )
        else:
            result = register_sync(STATIC_URL, str(FRONTEND_PATH), True)
            if hasattr(result, "__await__"):
                await result
        add_extra_js_url(hass, cards_script_url())
    except Exception:
        _LOGGER.exception("Orbitly Lovelace cards were not registered")
        return
    hass.data[DATA_FRONTEND_REGISTERED] = True
