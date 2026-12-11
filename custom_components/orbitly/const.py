"""Constants for the Orbitly integration."""

from __future__ import annotations

DOMAIN = "orbitly"
NAME = "Orbitly"
VERSION = "1.0.0"

DEFAULT_BASE_URL = "https://getorbitly.app"
DEFAULT_SCAN_INTERVAL = 15
MIN_SCAN_INTERVAL = 1
MAX_SCAN_INTERVAL = 1440

GEOMAGNETIC_STORM_KP = 5.0

DATA_PATH = "/api/data"
SKY_EVENTS_PATH = "/api/sky-events?count=40"
REQUEST_TIMEOUT = 30

CONF_BASE_URL = "base_url"
CONF_SCAN_INTERVAL = "scan_interval"

USER_AGENT = f"OrbitlyHomeAssistant/{VERSION} (+{DEFAULT_BASE_URL})"
ATTRIBUTION = "Data provided by Orbitly"

METEOR_KIND = "meteor_shower"
ECLIPSE_KINDS = frozenset({"solar_eclipse", "lunar_eclipse"})

PLATFORMS_SENSOR = "sensor"
PLATFORMS_BINARY = "binary_sensor"
PLATFORMS_EVENT = "event"
