"""Pytest fixtures for the Orbitly integration."""

from __future__ import annotations

import sys
import types
from pathlib import Path

import pytest

# The test harness does not ship the frontend bundle. Orbitly depends on the
# frontend integration, whose setup asks hass_frontend where those files are.
_FRONTEND_STUB = Path("/tmp/hass_frontend_stub")
_FRONTEND_STUB.mkdir(parents=True, exist_ok=True)
for _name in (
    "service_worker.js",
    "sw-modern.js",
    "sw-modern.js.map",
    "sw-legacy.js",
    "sw-legacy.js.map",
    "robots.txt",
    "onboarding.html",
    "authorize.html",
):
    (_FRONTEND_STUB / _name).touch()
for _directory in ("static", "frontend_latest", "frontend_es5"):
    (_FRONTEND_STUB / _directory).mkdir(exist_ok=True)
_hass_frontend = types.ModuleType("hass_frontend")
_hass_frontend.where = lambda: _FRONTEND_STUB
sys.modules.setdefault("hass_frontend", _hass_frontend)

pytest_plugins = "pytest_homeassistant_custom_component"


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations: None) -> None:
    """Load the integration from custom_components."""
    return
