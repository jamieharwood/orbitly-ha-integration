"""Event entities for a full moon, a geomagnetic storm, and a sky event."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from homeassistant.components.event import EventEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN, PLATFORMS_EVENT
from .coordinator import OrbitlyDataUpdateCoordinator
from .entity import OrbitlyEntity, local_today
from .models import OrbitlySnapshot


@dataclass(frozen=True, slots=True)
class OrbitlyEventDescription:
    """Description of one Orbitly event entity."""

    key: str
    name: str
    event_type: str
    icon: str
    is_active_fn: Callable[[OrbitlySnapshot], bool | None]
    attributes_fn: Callable[[OrbitlySnapshot], dict[str, Any]]


def _full_moon_active(data: OrbitlySnapshot) -> bool | None:
    today, zone = local_today()
    return data.full_moon_tonight(today, zone)


def _full_moon_attributes(data: OrbitlySnapshot) -> dict[str, Any]:
    attributes: dict[str, Any] = {}
    if data.next_full_moon is not None:
        attributes["next_full_moon"] = data.next_full_moon.isoformat()
    if data.days_until_full_moon is not None:
        attributes["days_until"] = data.days_until_full_moon
    if data.moon_phase_name is not None:
        attributes["moon_phase"] = data.moon_phase_name
    if data.moon_illumination_percent is not None:
        attributes["illumination_percent"] = data.moon_illumination_percent
    return attributes


def _storm_attributes(data: OrbitlySnapshot) -> dict[str, Any]:
    if data.aurora_kp_index is None:
        return {}
    return {"aurora_kp_index": data.aurora_kp_index}


def _sky_active(data: OrbitlySnapshot) -> bool:
    today, _zone = local_today()
    return data.sky_event_tonight(today)


def _sky_attributes(data: OrbitlySnapshot) -> dict[str, Any]:
    today, _zone = local_today()
    events = data.sky_events_tonight(today)
    if not events:
        return {}
    attributes = events[0].as_attributes()
    # Home Assistant owns the event_type attribute on event entities.
    attributes.pop("event_type", None)
    attributes["events"] = [event.as_attributes() for event in events]
    return attributes


EVENTS: tuple[OrbitlyEventDescription, ...] = (
    OrbitlyEventDescription(
        key="full_moon",
        name="Full Moon",
        event_type="full_moon",
        icon="mdi:moon-full",
        is_active_fn=_full_moon_active,
        attributes_fn=_full_moon_attributes,
    ),
    OrbitlyEventDescription(
        key="geomagnetic_storm",
        name="Geomagnetic Storm",
        event_type="geomagnetic_storm",
        icon="mdi:magnet",
        is_active_fn=lambda data: data.geomagnetic_storm_active(),
        attributes_fn=_storm_attributes,
    ),
    OrbitlyEventDescription(
        key="sky_event",
        name="Sky Event",
        event_type="sky_event",
        icon="mdi:star-shooting",
        is_active_fn=_sky_active,
        attributes_fn=_sky_attributes,
    ),
)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Orbitly event entities."""
    coordinator: OrbitlyDataUpdateCoordinator = hass.data[DOMAIN][entry.entry_id]
    async_add_entities(
        OrbitlyAlertEvent(coordinator, description) for description in EVENTS
    )


class OrbitlyAlertEvent(OrbitlyEntity, EventEntity):
    """Emit an event when a condition turns on after setup."""

    def __init__(
        self,
        coordinator: OrbitlyDataUpdateCoordinator,
        description: OrbitlyEventDescription,
    ) -> None:
        """Initialize the event entity from its description."""
        super().__init__(
            coordinator,
            unique_key=f"{PLATFORMS_EVENT}_{description.key}",
            translation_key=description.key,
            name=description.name,
        )
        self._description = description
        self._attr_icon = description.icon
        self._attr_event_types = [description.event_type]
        self._previously_active: bool | None = None

    async def async_added_to_hass(self) -> None:
        """Record the current condition so setup does not emit an event."""
        self._previously_active = self._is_active()
        await super().async_added_to_hass()

    def _is_active(self) -> bool | None:
        data = self.coordinator.data
        if data is None:
            return None
        return self._description.is_active_fn(data)

    @callback
    def _handle_coordinator_update(self) -> None:
        """Fire on a rising edge, then publish state."""
        if self.coordinator.last_update_success:
            active = self._is_active()
            if active is True and self._previously_active is False:
                data = self.coordinator.data
                attributes = (
                    self._description.attributes_fn(data) if data is not None else {}
                )
                self._trigger_event(self._description.event_type, attributes)
            if active is not None:
                self._previously_active = active
        super()._handle_coordinator_update()
