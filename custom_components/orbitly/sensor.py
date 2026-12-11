"""Sensors for Orbitly moon, aurora, satellite, and sky figures."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import PERCENTAGE, UnitOfLength, UnitOfTime
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN, PLATFORMS_SENSOR
from .coordinator import OrbitlyDataUpdateCoordinator
from .entity import OrbitlyEntity
from .models import OrbitlySnapshot, SkyEvent

_PHASE_ICONS = {
    "new moon": "mdi:moon-new",
    "waxing crescent": "mdi:moon-waxing-crescent",
    "first quarter": "mdi:moon-first-quarter",
    "waxing gibbous": "mdi:moon-waxing-gibbous",
    "full moon": "mdi:moon-full",
    "waning gibbous": "mdi:moon-waning-gibbous",
    "last quarter": "mdi:moon-last-quarter",
    "third quarter": "mdi:moon-last-quarter",
    "waning crescent": "mdi:moon-waning-crescent",
}


def moon_phase_icon(phase: str | None) -> str:
    """Return an icon for a moon-phase name."""
    if not phase:
        return "mdi:moon-waxing-crescent"
    return _PHASE_ICONS.get(phase.strip().lower(), "mdi:moon-waxing-crescent")


def _event_name(
    select: Callable[[OrbitlySnapshot], SkyEvent | None],
) -> Callable[[OrbitlySnapshot], str | None]:
    """Return the name of a selected sky event."""

    def _value(data: OrbitlySnapshot) -> str | None:
        event = select(data)
        if event is None:
            return None
        return event.name

    return _value


def _sky_attributes(event: SkyEvent | None) -> dict[str, Any]:
    if event is None:
        return {}
    return event.as_attributes()


def _people_attributes(data: OrbitlySnapshot) -> dict[str, Any]:
    attributes: dict[str, Any] = {}
    if data.iss_crew is not None:
        attributes["iss_crew"] = data.iss_crew
    if data.craft_occupancy:
        attributes["craft_occupancy"] = dict(data.craft_occupancy)
    return attributes


def _full_moon_attributes(data: OrbitlySnapshot) -> dict[str, Any]:
    if data.days_until_full_moon is None:
        return {}
    return {"days_until": data.days_until_full_moon}


@dataclass(frozen=True, slots=True)
class OrbitlySensorDescription:
    """Description of one Orbitly sensor."""

    key: str
    name: str
    icon: str
    value_fn: Callable[[OrbitlySnapshot], Any]
    attributes_fn: Callable[[OrbitlySnapshot], dict[str, Any]] | None = None
    unit: str | None = None
    device_class: SensorDeviceClass | None = None
    state_class: SensorStateClass | None = None
    precision: int | None = None


SENSORS: tuple[OrbitlySensorDescription, ...] = (
    OrbitlySensorDescription(
        key="moon_phase",
        name="Moon Phase",
        icon="mdi:moon-waxing-crescent",
        value_fn=lambda data: data.moon_phase_name,
    ),
    OrbitlySensorDescription(
        key="moon_illumination",
        name="Moon Illumination",
        icon="mdi:brightness-percent",
        value_fn=lambda data: data.moon_illumination_percent,
        unit=PERCENTAGE,
        state_class=SensorStateClass.MEASUREMENT,
        precision=0,
    ),
    OrbitlySensorDescription(
        key="moon_age",
        name="Moon Age",
        icon="mdi:calendar-clock",
        value_fn=lambda data: data.moon_age_days,
        unit=UnitOfTime.DAYS,
        state_class=SensorStateClass.MEASUREMENT,
        precision=1,
    ),
    OrbitlySensorDescription(
        key="next_full_moon",
        name="Next Full Moon",
        icon="mdi:moon-full",
        value_fn=lambda data: data.next_full_moon,
        attributes_fn=_full_moon_attributes,
        device_class=SensorDeviceClass.TIMESTAMP,
    ),
    OrbitlySensorDescription(
        key="next_new_moon",
        name="Next New Moon",
        icon="mdi:moon-new",
        value_fn=lambda data: data.next_new_moon,
        device_class=SensorDeviceClass.TIMESTAMP,
    ),
    OrbitlySensorDescription(
        key="aurora_kp_index",
        name="Aurora Kp Index",
        icon="mdi:magnet",
        value_fn=lambda data: data.aurora_kp_index,
        state_class=SensorStateClass.MEASUREMENT,
        precision=2,
    ),
    OrbitlySensorDescription(
        key="people_in_space",
        name="People in Space",
        icon="mdi:account-group",
        value_fn=lambda data: data.people_in_space,
        attributes_fn=_people_attributes,
        state_class=SensorStateClass.MEASUREMENT,
        precision=0,
    ),
    OrbitlySensorDescription(
        key="iss_altitude",
        name="ISS Altitude",
        icon="mdi:space-station",
        value_fn=lambda data: data.iss_altitude_km,
        unit=UnitOfLength.KILOMETERS,
        device_class=SensorDeviceClass.DISTANCE,
        state_class=SensorStateClass.MEASUREMENT,
        precision=1,
    ),
    OrbitlySensorDescription(
        key="tiangong_altitude",
        name="Tiangong Altitude",
        icon="mdi:space-station",
        value_fn=lambda data: data.tiangong_altitude_km,
        unit=UnitOfLength.KILOMETERS,
        device_class=SensorDeviceClass.DISTANCE,
        state_class=SensorStateClass.MEASUREMENT,
        precision=1,
    ),
    OrbitlySensorDescription(
        key="hubble_altitude",
        name="Hubble Altitude",
        icon="mdi:telescope",
        value_fn=lambda data: data.hubble_altitude_km,
        unit=UnitOfLength.KILOMETERS,
        device_class=SensorDeviceClass.DISTANCE,
        state_class=SensorStateClass.MEASUREMENT,
        precision=1,
    ),
    OrbitlySensorDescription(
        key="starlink_satellites",
        name="Starlink Satellites",
        icon="mdi:satellite-variant",
        value_fn=lambda data: data.starlink_satellites,
        state_class=SensorStateClass.MEASUREMENT,
        precision=0,
    ),
    OrbitlySensorDescription(
        key="total_satellites",
        name="Total Satellites",
        icon="mdi:satellite",
        value_fn=lambda data: data.total_satellites,
        state_class=SensorStateClass.MEASUREMENT,
        precision=0,
    ),
    OrbitlySensorDescription(
        key="next_sky_event",
        name="Next Sky Event",
        icon="mdi:star-shooting",
        value_fn=_event_name(lambda data: data.next_sky_event()),
        attributes_fn=lambda data: _sky_attributes(data.next_sky_event()),
    ),
    OrbitlySensorDescription(
        key="next_meteor_shower",
        name="Next Meteor Shower",
        icon="mdi:meteor",
        value_fn=_event_name(lambda data: data.next_meteor_shower()),
        attributes_fn=lambda data: _sky_attributes(data.next_meteor_shower()),
    ),
    OrbitlySensorDescription(
        key="next_eclipse",
        name="Next Eclipse",
        icon="mdi:eclipse",
        value_fn=_event_name(lambda data: data.next_eclipse()),
        attributes_fn=lambda data: _sky_attributes(data.next_eclipse()),
    ),
)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Orbitly sensors."""
    coordinator: OrbitlyDataUpdateCoordinator = hass.data[DOMAIN][entry.entry_id]
    async_add_entities(
        OrbitlySensor(coordinator, description) for description in SENSORS
    )


class OrbitlySensor(OrbitlyEntity, SensorEntity):
    """A sensor fed by the Orbitly coordinator."""

    def __init__(
        self,
        coordinator: OrbitlyDataUpdateCoordinator,
        description: OrbitlySensorDescription,
    ) -> None:
        """Initialize the sensor from its description."""
        super().__init__(
            coordinator,
            unique_key=f"{PLATFORMS_SENSOR}_{description.key}",
            translation_key=description.key,
            name=description.name,
        )
        self._description = description
        self._attr_icon = description.icon
        if description.unit is not None:
            self._attr_native_unit_of_measurement = description.unit
        if description.device_class is not None:
            self._attr_device_class = description.device_class
        if description.state_class is not None:
            self._attr_state_class = description.state_class
        if description.precision is not None:
            self._attr_suggested_display_precision = description.precision

    @property
    def native_value(self) -> Any:
        """Return the current sensor value."""
        data = self.coordinator.data
        if data is None:
            return None
        return self._description.value_fn(data)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return extra attributes for this sensor."""
        data = self.coordinator.data
        if data is None or self._description.attributes_fn is None:
            return {}
        return self._description.attributes_fn(data)

    @property
    def icon(self) -> str | None:
        """Return the icon, varying the moon phase with the current name."""
        if self._description.key == "moon_phase":
            data = self.coordinator.data
            phase = data.moon_phase_name if data is not None else None
            return moon_phase_icon(phase)
        return self._description.icon
