"""Base entity shared by Orbitly platforms."""

from __future__ import annotations

from datetime import date, tzinfo

from homeassistant.core import callback
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.util import dt as dt_util

from .const import ATTRIBUTION, DOMAIN, NAME, VERSION
from .coordinator import OrbitlyDataUpdateCoordinator


def local_today() -> tuple[date, tzinfo]:
    """Return today's date in the Home Assistant time zone."""
    zone = dt_util.get_default_time_zone()
    return dt_util.now(zone).date(), zone


def orbitly_device_info(entry_id: str, configuration_url: str) -> DeviceInfo:
    """Return the single Orbitly device shared by every entity."""
    return DeviceInfo(
        identifiers={(DOMAIN, entry_id)},
        name=NAME,
        manufacturer=NAME,
        model=NAME,
        sw_version=VERSION,
        configuration_url=configuration_url,
    )


class OrbitlyEntity(CoordinatorEntity[OrbitlyDataUpdateCoordinator]):
    """An Orbitly entity attached to the shared device."""

    _attr_has_entity_name = True
    _attr_attribution = ATTRIBUTION

    def __init__(
        self,
        coordinator: OrbitlyDataUpdateCoordinator,
        *,
        unique_key: str,
        translation_key: str,
        name: str,
    ) -> None:
        """Set the unique id, translated name, and device."""
        super().__init__(coordinator)
        entry = coordinator.config_entry
        if entry is None:
            raise RuntimeError("Orbitly coordinator is missing its config entry")
        self._attr_unique_id = f"{entry.entry_id}_{unique_key}"
        self._attr_translation_key = translation_key
        self._attr_name = name
        self._attr_device_info = orbitly_device_info(entry.entry_id, coordinator.base_url)

    @callback
    def _handle_coordinator_update(self) -> None:
        """Publish the latest coordinator data."""
        for prop in ("native_value", "extra_state_attributes", "icon", "is_on"):
            self.__dict__.pop(prop, None)
        super()._handle_coordinator_update()
