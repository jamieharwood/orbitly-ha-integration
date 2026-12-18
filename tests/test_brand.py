"""Brand-copy checks for Orbitly user-facing text."""

from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

FORBIDDEN = (
    re.compile(r"\bmoonphase\b", re.IGNORECASE),
    re.compile(r"greenlarma", re.IGNORECASE),
    re.compile(r"real[\s-]?time", re.IGNORECASE),
    re.compile(r"live data", re.IGNORECASE),
    re.compile(r"google play", re.IGNORECASE),
    re.compile(r"play\.google\.com", re.IGNORECASE),
    re.compile(r"sunrise", re.IGNORECASE),
    re.compile(r"sunset", re.IGNORECASE),
)


def _user_facing_files() -> list[Path]:
    files = [
        ROOT / "README.md",
        ROOT / "hacs.json",
        ROOT / "custom_components" / "orbitly" / "manifest.json",
        ROOT / "dashboards" / "orbitly-sections-card.yaml",
        ROOT / "docs" / "community-launch-copy.md",
    ]
    component = ROOT / "custom_components" / "orbitly"
    files.extend(component.rglob("*.py"))
    files.extend(component.rglob("*.json"))
    files.extend((component / "frontend").glob("*.js"))
    files.append(ROOT / "themes" / "orbitly.yaml")
    files.append(ROOT / "examples" / "orbitly-dashboard.yaml")
    return files


def test_brand_copy_has_no_forbidden_phrases() -> None:
    """User-facing copy follows the Orbitly brand rules."""
    for path in _user_facing_files():
        text = path.read_text()
        for pattern in FORBIDDEN:
            assert pattern.search(text) is None, f"{pattern.pattern} in {path}"
        stripped = re.sub(r"almost live", "", text, flags=re.IGNORECASE)
        assert re.search(r"live", stripped, re.IGNORECASE) is None, path


def test_readme_describes_orbitly() -> None:
    """The readme names Orbitly, the install button, and the notification scope."""
    readme = (ROOT / "README.md").read_text()
    assert "Orbitly" in readme
    assert "https://getorbitly.app" in readme
    assert "almost live" in readme.lower()
    assert "ad-free" in readme.lower()
    assert "no account" in readme.lower()
    assert (
        "https://my.home-assistant.io/redirect/hacs_repository/"
        "?owner=jamieharwood&repository=orbitly-ha-integration&category=integration"  # pragma: allowlist secret
        in readme
    )
    assert (
        "orbitly notifications cover geomagnetic storms and full moons."
        in readme.lower()
    )
    assert "15 minutes" in readme
    install = readme.split("## Install", 1)[1].split("## Entities", 1)[0]
    assert install.lower().index("search for **orbitly**") < install.lower().index(
        "custom repositories"
    )
    assert "hacs default repository list" in install.lower()
    assert "publish v1.0.0" not in readme.lower()
