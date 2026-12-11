"""Tests that the Sections dashboard card matches Orbitly entities."""

from __future__ import annotations

import re
from pathlib import Path

import yaml
from homeassistant.helpers.template import Template
from homeassistant.util import dt as dt_util
from homeassistant.util import slugify

from custom_components.orbitly.binary_sensor import BINARY_SENSORS
from custom_components.orbitly.event import EVENTS
from custom_components.orbitly.parser import parse_snapshot
from custom_components.orbitly.sensor import SENSORS

from tests.helpers import setup_integration
from tests.payloads import SAMPLE_DATA, SAMPLE_EVENTS
from tests.test_blueprints import ENTITY_IDS

ROOT = Path(__file__).resolve().parents[1]
DASHBOARD = ROOT / "dashboards" / "orbitly-sections-card.yaml"

# `entity` is the built-in heading badge, not a custom card.
CARD_TYPES = {"grid", "heading", "conditional", "markdown", "gauge", "tile", "entity"}
STATE_CONTENT_BUILTINS = {"state", "last_changed", "last_updated"}

# Ids from the MQTT-style example that this integration does not create.
ABSENT_ENTITY_IDS = (
    "binary_sensor.orbitly_full_moon_today",
    "binary_sensor.orbitly_meteor_shower_peak_today",
    "binary_sensor.orbitly_eclipse_today",
    "sensor.orbitly_days_until_full_moon",
    "sensor.orbitly_days_until_next_meteor_shower",
    "sensor.orbitly_days_until_next_eclipse",
    "sensor.orbitly_iss_crew",
)


def _load() -> tuple[str, dict]:
    text = DASHBOARD.read_text()
    parsed = yaml.safe_load(text)
    assert isinstance(parsed, dict)
    return text, parsed


def _entity_id(domain: str, name: str) -> str:
    return f"{domain}.orbitly_{slugify(name)}"


def _entity_ids_from_descriptions() -> set[str]:
    ids = {_entity_id("sensor", sensor.name) for sensor in SENSORS}
    ids.update(_entity_id("binary_sensor", sensor.name) for sensor in BINARY_SENSORS)
    ids.update(_entity_id("event", event.name) for event in EVENTS)
    return ids


def _attribute_keys() -> dict[str, set[str]]:
    snapshot = parse_snapshot(SAMPLE_DATA, SAMPLE_EVENTS)
    keys: dict[str, set[str]] = {}
    for sensor in SENSORS:
        entity_id = _entity_id("sensor", sensor.name)
        if sensor.attributes_fn is None:
            keys[entity_id] = set()
            continue
        keys[entity_id] = set(sensor.attributes_fn(snapshot))
    return keys


def _walk(node: object, types: set[str], state_content: list[tuple[str, list]]) -> None:
    if isinstance(node, dict):
        card_type = node.get("type")
        if isinstance(card_type, str):
            types.add(card_type)
        entity = node.get("entity")
        content = node.get("state_content")
        if isinstance(entity, str) and content is not None:
            items = content if isinstance(content, list) else [content]
            state_content.append((entity, list(items)))
        for value in node.values():
            _walk(value, types, state_content)
    elif isinstance(node, list):
        for item in node:
            _walk(item, types, state_content)


def _markdown_contents(node: object) -> list[str]:
    found: list[str] = []
    if isinstance(node, dict):
        if node.get("type") == "markdown" and isinstance(node.get("content"), str):
            found.append(node["content"])
        for value in node.values():
            found.extend(_markdown_contents(value))
    elif isinstance(node, list):
        for item in node:
            found.extend(_markdown_contents(item))
    return found


def test_described_entity_ids_match_registry_ids() -> None:
    """Slugs of the integration names are the entity ids the hass tests observe."""
    assert _entity_ids_from_descriptions() == ENTITY_IDS


def test_dashboard_yaml_uses_real_entities_and_builtin_cards() -> None:
    """The sections card parses, and every entity and attribute exists."""
    text, data = _load()
    assert data["type"] == "grid"
    mentioned = set(
        re.findall(r"(?:binary_sensor|sensor|event)\.orbitly_[a-z0-9_]+", text)
    )
    assert mentioned <= ENTITY_IDS
    assert {
        "sensor.orbitly_aurora_kp_index",
        "sensor.orbitly_next_sky_event",
        "sensor.orbitly_moon_phase",
        "sensor.orbitly_moon_illumination",
        "sensor.orbitly_moon_age",
        "sensor.orbitly_next_full_moon",
        "sensor.orbitly_next_new_moon",
        "sensor.orbitly_next_meteor_shower",
        "sensor.orbitly_next_eclipse",
        "sensor.orbitly_people_in_space",
        "sensor.orbitly_iss_altitude",
        "sensor.orbitly_starlink_satellites",
        "binary_sensor.orbitly_geomagnetic_storm_active",
        "binary_sensor.orbitly_full_moon_tonight",
        "binary_sensor.orbitly_sky_event_tonight",
    } <= mentioned
    for entity_id in ABSENT_ENTITY_IDS:
        assert entity_id not in text
    assert (
        re.search(r"binary_sensor\.orbitly_geomagnetic_storm(?!_active)\b", text)
        is None
    )
    assert re.search(r"state_attr\([^)]*'detail'", text) is None
    assert "custom:" not in text

    attributes = _attribute_keys()
    assert attributes["sensor.orbitly_next_full_moon"] == {"days_until"}
    assert {"date", "days_from_today", "description"} <= attributes[
        "sensor.orbitly_next_meteor_shower"
    ]
    assert {"date", "days_from_today", "description"} <= attributes[
        "sensor.orbitly_next_eclipse"
    ]
    assert "iss_crew" in attributes["sensor.orbitly_people_in_space"]

    pairs = re.findall(
        r"state_attr\(\s*'((?:binary_sensor|sensor|event)\.orbitly_[a-z0-9_]+)'\s*,\s*'([a-z0-9_]+)'\s*\)",
        text,
    )
    assert pairs
    for entity_id, attr in pairs:
        assert attr in attributes[entity_id]

    types: set[str] = set()
    contents: list[tuple[str, list]] = []
    _walk(data, types, contents)
    assert types == CARD_TYPES
    for entity_id, items in contents:
        assert entity_id in ENTITY_IDS
        for item in items:
            if item not in STATE_CONTENT_BUILTINS:
                assert item in attributes[entity_id]

    tiles = [card for card in data["cards"] if card["type"] == "tile"]
    assert [tile["entity"] for tile in tiles] == [
        "sensor.orbitly_moon_phase",
        "sensor.orbitly_next_full_moon",
        "sensor.orbitly_next_meteor_shower",
        "sensor.orbitly_next_eclipse",
        "sensor.orbitly_people_in_space",
        "sensor.orbitly_people_in_space",
        "sensor.orbitly_iss_altitude",
        "sensor.orbitly_starlink_satellites",
    ]
    assert tiles[1]["state_content"] == ["days_until"]
    assert tiles[2]["state_content"] == ["state", "days_from_today"]
    assert tiles[3]["state_content"] == ["state", "days_from_today"]
    assert tiles[5]["name"] == "ISS CREW"
    assert tiles[5]["state_content"] == ["iss_crew"]

    gauges = [card for card in data["cards"] if card["type"] == "gauge"]
    assert [gauge["entity"] for gauge in gauges] == [
        "sensor.orbitly_moon_illumination",
        "sensor.orbitly_aurora_kp_index",
    ]

    conditional = data["cards"][1]
    assert conditional["type"] == "conditional"
    assert conditional["grid_options"]["columns"] == 12
    assert "grid_options" not in conditional["card"]

    readme = (ROOT / "README.md").read_text()
    assert "dashboards/orbitly-sections-card.yaml" in readme
    assert "built-in Home Assistant cards only" in readme
    assert "No custom frontend cards are required." in readme
    assert "binary_sensor.orbitly_geomagnetic_storm_active" in readme
    assert "`days_until` on `sensor.orbitly_next_full_moon`" in readme
    assert "`iss_crew` on `sensor.orbitly_people_in_space`" in readme


async def test_dashboard_templates_render_against_integration_states(
    hass, aioclient_mock
) -> None:
    """Markdown templates render the sample snapshot, including local moon dates."""
    await setup_integration(hass, aioclient_mock)
    await hass.config.async_set_time_zone("America/Los_Angeles")
    _, data = _load()
    contents = _markdown_contents(data)
    assert len(contents) == 2
    banner, summary = contents

    summary_text = Template(summary, hass).async_render()
    assert "🌒" in summary_text
    assert "WAXING CRESCENT" in summary_text
    assert "**4%**" in summary_text
    assert "▱▱▱▱▱▱▱▱▱▱" in summary_text
    assert "▰" not in summary_text
    assert re.search(r"2(?:\.0)? days old", summary_text)
    # 2026-12-24 01:34 UTC is still 23 December in Los Angeles.
    assert "23 Dec" in summary_text
    assert "24 Dec" not in summary_text
    assert "7 Jan" in summary_text
    assert "Geminids" in summary_text
    assert "14 Dec" in summary_text
    assert "in 13 days" in summary_text
    assert "in 3 days" in summary_text
    assert "up to ~150/hr · Moon 21% lit (dark skies)" in summary_text
    assert "Annular solar eclipse" in summary_text
    assert "6 Feb 2027" in summary_text
    assert "in 57 days" in summary_text

    hass.states.async_set("binary_sensor.orbitly_geomagnetic_storm_active", "off")
    hass.states.async_set("binary_sensor.orbitly_full_moon_tonight", "off")
    hass.states.async_set("binary_sensor.orbitly_sky_event_tonight", "off")
    hass.states.async_set(
        "sensor.orbitly_next_meteor_shower",
        "Geminids",
        {"days_from_today": 9, "date": "2099-06-01", "description": "later"},
    )
    hass.states.async_set(
        "sensor.orbitly_next_eclipse",
        "Annular solar eclipse",
        {"days_from_today": 9, "date": "2099-07-01", "description": "later"},
    )
    quiet = Template(banner, hass).async_render()
    assert "PEAK TONIGHT" not in quiet
    assert "ECLIPSE TODAY" not in quiet
    assert "GEOMAGNETIC STORM" not in quiet
    assert "TODAY" not in quiet

    today = dt_util.now().date().isoformat()
    hass.states.async_set("binary_sensor.orbitly_geomagnetic_storm_active", "on")
    hass.states.async_set("binary_sensor.orbitly_full_moon_tonight", "on")
    hass.states.async_set(
        "sensor.orbitly_next_meteor_shower",
        "Geminids",
        {"days_from_today": 0, "date": "2099-06-01", "description": "peak"},
    )
    hass.states.async_set(
        "sensor.orbitly_next_eclipse",
        "Annular solar eclipse",
        {"days_from_today": 4, "date": today, "description": "partial"},
    )
    alert = Template(banner, hass).async_render()
    assert "🌌 GEOMAGNETIC STORM" in alert
    assert "🌕 FULL MOON TONIGHT" in alert
    assert "☄️ GEMINIDS PEAK TONIGHT" in alert
    assert "🌑 ECLIPSE TODAY" in alert

    hass.states.async_set("binary_sensor.orbitly_geomagnetic_storm_active", "off")
    hass.states.async_set("binary_sensor.orbitly_full_moon_tonight", "off")
    hass.states.async_set("binary_sensor.orbitly_sky_event_tonight", "on")
    hass.states.async_set(
        "sensor.orbitly_next_meteor_shower",
        "Geminids",
        {"days_from_today": 9, "date": "2099-06-01", "description": "later"},
    )
    hass.states.async_set(
        "sensor.orbitly_next_eclipse",
        "Annular solar eclipse",
        {"days_from_today": 9, "date": "2099-07-01", "description": "later"},
    )
    hass.states.async_set(
        "sensor.orbitly_next_sky_event",
        "Quadrantids",
        {"days_from_today": 0, "date": today},
    )
    fallback = Template(banner, hass).async_render()
    assert "QUADRANTIDS TODAY" in fallback
    assert "PEAK TONIGHT" not in fallback
    assert "ECLIPSE TODAY" not in fallback
