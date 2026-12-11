"""Tests that Orbitly blueprints use entities and attributes the integration creates."""

from __future__ import annotations

import re
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
BLUEPRINT_DIR = ROOT / "blueprints" / "automation" / "orbitly"

# Attributes published by SkyEvent.as_attributes and the full-moon sensor.
SKY_ATTRIBUTES = {
    "name",
    "date",
    "event_type",
    "zhr",
    "moon_lit_percent",
    "description",
    "days_from_today",
}
FULL_MOON_ATTRIBUTES = {"days_until"}

ENTITY_IDS = {
    "binary_sensor.orbitly_geomagnetic_storm_active",
    "binary_sensor.orbitly_full_moon_tonight",
    "binary_sensor.orbitly_new_moon_tonight",
    "binary_sensor.orbitly_sky_event_tonight",
    "sensor.orbitly_moon_phase",
    "sensor.orbitly_moon_illumination",
    "sensor.orbitly_moon_age",
    "sensor.orbitly_next_full_moon",
    "sensor.orbitly_next_new_moon",
    "sensor.orbitly_aurora_kp_index",
    "sensor.orbitly_people_in_space",
    "sensor.orbitly_iss_altitude",
    "sensor.orbitly_tiangong_altitude",
    "sensor.orbitly_hubble_altitude",
    "sensor.orbitly_starlink_satellites",
    "sensor.orbitly_total_satellites",
    "sensor.orbitly_next_sky_event",
    "sensor.orbitly_next_meteor_shower",
    "sensor.orbitly_next_eclipse",
    "event.orbitly_full_moon",
    "event.orbitly_geomagnetic_storm",
    "event.orbitly_sky_event",
}


class _BlueprintLoader(yaml.SafeLoader):
    """Load Home Assistant blueprint tags as plain strings."""


def _construct_input(loader: yaml.SafeLoader, node: yaml.Node) -> str:
    if not isinstance(node, yaml.ScalarNode):
        raise yaml.YAMLError("blueprint !input must be a name")
    return str(loader.construct_scalar(node))


_BlueprintLoader.add_constructor("!input", _construct_input)


def _load(name: str) -> str:
    return (BLUEPRINT_DIR / name).read_text()


def _parse(name: str) -> dict:
    return yaml.load(_load(name), Loader=_BlueprintLoader)


def test_blueprint_files_exist() -> None:
    """Dave's three blueprints and their readme are in the automation folder."""
    names = {
        "orbitly_geomagnetic_storm_alert.yaml",
        "orbitly_full_moon_lighting.yaml",
        "orbitly_meteor_shower_reminder.yaml",
        "README.md",
    }
    assert names <= {path.name for path in BLUEPRINT_DIR.iterdir()}


def test_blueprints_only_name_real_orbitly_entities() -> None:
    """Hard-coded Orbitly entity ids in the blueprints are ones this integration creates."""
    mentioned = set()
    for path in BLUEPRINT_DIR.glob("*.yaml"):
        text = path.read_text()
        assert isinstance(_parse(path.name), dict)
        mentioned.update(re.findall(r"(?:binary_sensor|sensor|event)\.orbitly_[a-z0-9_]+", text))
    assert mentioned
    assert mentioned <= ENTITY_IDS


def test_meteor_blueprint_uses_shower_sensor_attributes() -> None:
    """The meteor reminder reads zhr, moon lit percent, date, and days from today."""
    text = _load("orbitly_meteor_shower_reminder.yaml")
    attrs = set(re.findall(r"state_attr\(\s*shower_sensor,\s*'([^']+)'\s*\)", text))
    assert attrs == {"zhr", "moon_lit_percent", "date", "days_from_today"}
    assert attrs <= SKY_ATTRIBUTES
    assert "days_until_shower_sensor" not in text
    assert "sensor.orbitly_next_meteor_shower" in text
    assert "days_until | int(-1) == 0" in text


def test_storm_and_full_moon_blueprints_match_sensors() -> None:
    """Storm and full moon blueprints point at the binary sensors and value sensors."""
    storm = _load("orbitly_geomagnetic_storm_alert.yaml")
    full_moon = _load("orbitly_full_moon_lighting.yaml")
    assert "binary_sensor.orbitly_geomagnetic_storm_active" in storm
    assert "sensor.orbitly_aurora_kp_index" in storm
    assert "states(kp_entity)" in storm
    assert "binary_sensor.orbitly_full_moon_tonight" in full_moon
    assert "sensor.orbitly_moon_illumination" in full_moon
    assert "states(illumination_entity)" in full_moon
    assert not re.findall(r"state_attr\([^)]+\)", storm + full_moon)


def test_brand_assets_and_license() -> None:
    """Brand icons and an MIT license are present for HACS."""
    brand = ROOT / "custom_components" / "orbitly" / "brand"
    for name in (
        "icon.png",
        "icon@2x.png",
        "logo.png",
        "logo@2x.png",
        "dark_logo.png",
        "dark_logo@2x.png",
    ):
        payload = (brand / name).read_bytes()
        assert payload.startswith(b"\x89PNG\r\n\x1a\n")
    license_text = (ROOT / "LICENSE").read_text()
    assert license_text.startswith("MIT License")
    assert "Permission is hereby granted, free of charge" in license_text
