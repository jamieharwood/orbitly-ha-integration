"""The Orbitly integration."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant

from .api import entry_title
from .const import CONF_BASE_URL, DOMAIN
from .coordinator import OrbitlyDataUpdateCoordinator
from .frontend import async_register_cards

PLATFORMS: list[Platform] = [
    Platform.SENSOR,
    Platform.BINARY_SENSOR,
    Platform.EVENT,
]


async def async_setup(hass: HomeAssistant, _config: dict[str, Any]) -> bool:
    """Register Lovelace cards once. Entity platforms are unchanged."""
    await async_register_cards(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Orbitly from a config entry."""
    await async_register_cards(hass)
    coordinator = OrbitlyDataUpdateCoordinator(hass, entry)
    await coordinator.async_config_entry_first_refresh()
    hass.data.setdefault(DOMAIN, {})[entry.entry_id] = coordinator
    try:
        await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    except Exception:
        hass.data[DOMAIN].pop(entry.entry_id, None)
        raise
    entry.async_on_unload(entry.add_update_listener(async_reload_entry))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload an Orbitly config entry."""
    unload_ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unload_ok:
        hass.data.get(DOMAIN, {}).pop(entry.entry_id, None)
    return unload_ok


async def async_reload_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Reload Orbitly when options or the base URL change."""
    options_url = entry.options.get(CONF_BASE_URL)
    if isinstance(options_url, str) and options_url:
        if (
            entry.data.get(CONF_BASE_URL) != options_url
            or entry.unique_id != options_url
        ):
            hass.config_entries.async_update_entry(
                entry,
                data={CONF_BASE_URL: options_url},
                unique_id=options_url,
                title=entry_title(options_url),
            )
            return
    await hass.config_entries.async_reload(entry.entry_id)
