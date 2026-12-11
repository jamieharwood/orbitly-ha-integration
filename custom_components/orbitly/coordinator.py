"""Data update coordinator for Orbitly."""

from __future__ import annotations

import logging
from datetime import timedelta

import aiohttp
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import OrbitlyApiError, OrbitlyClient
from .const import (
    CONF_BASE_URL,
    CONF_SCAN_INTERVAL,
    DEFAULT_SCAN_INTERVAL,
    MAX_SCAN_INTERVAL,
    MIN_SCAN_INTERVAL,
    NAME,
)
from .models import OrbitlySnapshot

_LOGGER = logging.getLogger(__name__)


def scan_interval_minutes(entry: ConfigEntry) -> int:
    """Return a scan interval in minutes, falling back to the default."""
    raw = entry.options.get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL)
    if isinstance(raw, bool):
        return DEFAULT_SCAN_INTERVAL
    try:
        minutes = int(round(float(raw)))
    except (TypeError, ValueError):
        return DEFAULT_SCAN_INTERVAL
    if minutes < MIN_SCAN_INTERVAL or minutes > MAX_SCAN_INTERVAL:
        return DEFAULT_SCAN_INTERVAL
    return minutes


class OrbitlyDataUpdateCoordinator(DataUpdateCoordinator[OrbitlySnapshot]):
    """Poll Orbitly on a configurable interval."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        """Create the client and coordinator for one config entry."""
        self.base_url = entry.data[CONF_BASE_URL]
        self.client = OrbitlyClient(async_get_clientsession(hass), self.base_url)
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=NAME,
            update_interval=timedelta(minutes=scan_interval_minutes(entry)),
        )

    async def _async_update_data(self) -> OrbitlySnapshot:
        """Fetch a snapshot or raise UpdateFailed on a network or payload error."""
        try:
            return await self.client.async_fetch()
        except OrbitlyApiError as err:
            raise UpdateFailed(str(err)) from err
        except (aiohttp.ClientError, TimeoutError) as err:
            raise UpdateFailed(f"Error communicating with Orbitly: {err}") from err
