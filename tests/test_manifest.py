"""Tests for repository metadata required by HACS and hassfest."""

from __future__ import annotations

import json
from pathlib import Path

from custom_components.orbitly.const import VERSION

ROOT = Path(__file__).resolve().parents[1]


def test_hacs_json() -> None:
    """hacs.json matches the Marketplace metadata for Orbitly."""
    payload = json.loads((ROOT / "hacs.json").read_text())
    assert payload == {
        "name": "Orbitly",
        "render_readme": True,
        "homeassistant": "2024.12.0",
    }


def test_manifest_json() -> None:
    """The integration manifest matches the HACS submission contract."""
    manifest = json.loads(
        (ROOT / "custom_components" / "orbitly" / "manifest.json").read_text()
    )
    assert list(manifest) == [
        "domain",
        "name",
        "categories",
        "codeowners",
        "config_flow",
        "dependencies",
        "documentation",
        "integration_type",
        "iot_class",
        "issue_tracker",
        "requirements",
        "version",
    ]
    assert manifest["domain"] == "orbitly"
    assert manifest["name"] == "Orbitly"
    assert manifest["categories"] == ["weather_alerts"]
    assert manifest["codeowners"] == ["@jamieharwood"]  # pragma: allowlist secret
    assert manifest["config_flow"] is True
    assert manifest["dependencies"] == ["frontend", "http"]
    assert manifest["documentation"] == (
        "https://github.com/jamieharwood/orbitly-ha-integration"  # pragma: allowlist secret
    )
    assert manifest["integration_type"] == "service"
    assert manifest["iot_class"] == "cloud_polling"
    assert manifest["issue_tracker"] == (
        "https://github.com/jamieharwood/orbitly-ha-integration/issues"  # pragma: allowlist secret
    )
    assert manifest["requirements"] == []
    assert manifest["version"] == "1.1.1"
    assert manifest["version"] == VERSION


def test_strings_match_english_translation() -> None:
    """English translations stay in lockstep with strings.json."""
    component = ROOT / "custom_components" / "orbitly"
    strings = json.loads((component / "strings.json").read_text())
    english = json.loads((component / "translations" / "en.json").read_text())
    assert strings == english
    assert "base_url" in strings["config"]["step"]["user"]["data"]
    assert "scan_interval" in strings["options"]["step"]["init"]["data"]
    assert "cannot_connect" in strings["config"]["error"]
    assert "already_configured" in strings["config"]["abort"]


def test_workflows_required_for_hacs_default() -> None:
    """GitHub Actions run HACS, hassfest, and pytest without ignored checks."""
    workflows = ROOT / ".github" / "workflows"
    hacs = (workflows / "hacs.yaml").read_text()
    hassfest = (workflows / "hassfest.yaml").read_text()
    tests = (workflows / "tests.yaml").read_text()

    assert "hacs/action@main" in hacs
    assert "category: integration" in hacs
    assert "ignore:" not in hacs
    assert "home-assistant/actions/hassfest@master" in hassfest
    assert "pytest" in tests
    assert "requirements_test.txt" in tests
