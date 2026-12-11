"""Binary sensors for tonight's moons and sky, and an active geomagnetic storm."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass

from homeassistant.components.binary_sensor import BinarySensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN, PLATFORMS_BINARY
from .coordinator import OrbitlyDataUpdateCoordinator
from .entity import OrbitlyEntity, local_today
from .models import OrbitlySnapshot


@dataclass(frozen=True, slots=True)
class OrbitlyBinarySensorDescription:
    """Description of one Orbitly binary sensor."""

    key: str
    name: str
    icon: str
    is_on_fn: Callable[[OrbitlySnapshot], bool | None]


def _full_moon(data: OrbitlySnapshot) -> bool | None:
    today, zone = local_today()
    return data.full_moon_tonight(today, zone)


def _new_moon(data: OrbitlySnapshot) -> bool | None:
    today, zone = local_today()
    return data.new_moon_tonight(today, zone)


def _sky_event(data: OrbitlySnapshot) -> bool:
    today, _zone = local_today()
    return data.sky_event_tonight(today)


BINARY_SENSORS: tuple[OrbitlyBinarySensorDescription, ...] = (
    OrbitlyBinarySensorDescription(
        key="full_moon_tonight",
        name="Full Moon Tonight",
        icon="mdi:moon-full",
        is_on_fn=_full_moon,
    ),
    OrbitlyBinarySensorDescription(
        key="new_moon_tonight",
        name="New Moon Tonight",
        icon="mdi:moon-new",
        is_on_fn=_new_moon,
    ),
    OrbitlyBinarySensorDescription(
        key="geomagnetic_storm",
        name="Geomagnetic Storm Active",
        icon="mdi:magnet",
        is_on_fn=lambda data: data.geomagnetic_storm_active(),
    ),
    OrbitlyBinarySensorDescription(
        key="sky_event_tonight",
        name="Sky Event Tonight",
        icon="mdi:star-shooting",
        is_on_fn=_sky_event,
    ),
)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Orbitly binary sensors."""
    coordinator: OrbitlyDataUpdateCoordinator = hass.data[DOMAIN][entry.entry_id]
    async_add_entities(
        OrbitlyBinarySensor(coordinator, description) for description in BINARY_SENSORS
    )


class OrbitlyBinarySensor(OrbitlyEntity, BinarySensorEntity):
    """A binary sensor fed by the Orbitly coordinator."""

    def __init__(
        self,
        coordinator: OrbitlyDataUpdateCoordinator,
        description: OrbitlyBinarySensorDescription,
    ) -> None:
        """Initialize the binary sensor from its description."""
        super().__init__(
            coordinator,
            unique_key=f"{PLATFORMS_BINARY}_{description.key}",
            translation_key=description.key,
            name=description.name,
        )
        self._description = description
        self._attr_icon = description.icon

    @property
    def is_on(self) -> bool | None:
        """Return whether the condition is active."""
        data = self.coordinator.data
        if data is None:
            return None
        return self._description.is_on_fn(data)
