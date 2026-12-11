"""HTTP client for the Orbitly data and sky-event endpoints."""

from __future__ import annotations

import logging
from typing import Any

import aiohttp
from yarl import URL

from .const import (
    DATA_PATH,
    DEFAULT_BASE_URL,
    NAME,
    REQUEST_TIMEOUT,
    SKY_EVENTS_PATH,
    USER_AGENT,
)
from .models import OrbitlySnapshot
from .parser import looks_like_orbitly_data, parse_snapshot

_LOGGER = logging.getLogger(__name__)


class OrbitlyApiError(Exception):
    """Raised when Orbitly cannot be queried or the payload is unusable."""

    def __init__(self, message: str, *, kind: str = "cannot_connect") -> None:
        """Store a config-flow error kind alongside the message."""
        super().__init__(message)
        self.kind = kind


def normalize_base_url(url: str) -> str:
    """Return a stable http(s) base URL without a trailing slash."""
    cleaned = url.strip()
    if not cleaned:
        raise OrbitlyApiError("Base URL is required", kind="invalid_url")
    try:
        parsed = URL(cleaned)
    except ValueError as err:
        raise OrbitlyApiError("Base URL is not valid", kind="invalid_url") from err
    if parsed.scheme.lower() not in {"http", "https"} or not parsed.host:
        raise OrbitlyApiError(
            "Base URL must start with http:// or https://",
            kind="invalid_url",
        )
    path = parsed.path.rstrip("/")
    rebuilt = parsed.with_scheme(parsed.scheme.lower()).with_host(parsed.host.lower())
    rebuilt = rebuilt.with_path(path).with_fragment(None)
    return str(rebuilt).rstrip("/")


def entry_title(base_url: str) -> str:
    """Return the config-entry title for an Orbitly base URL."""
    if base_url == DEFAULT_BASE_URL:
        return NAME
    host = URL(base_url).host or base_url
    return f"{NAME} ({host})"


class OrbitlyClient:
    """Fetch and parse Orbitly endpoints with the shared Home Assistant session."""

    def __init__(self, session: aiohttp.ClientSession, base_url: str) -> None:
        """Normalize ``base_url`` and keep the shared aiohttp session."""
        self._session = session
        self.base_url = normalize_base_url(base_url)

    async def async_fetch(self) -> OrbitlySnapshot:
        """Return one snapshot from the data and sky-event endpoints."""
        data = await self._async_get_json(DATA_PATH)
        events = await self._async_get_json(SKY_EVENTS_PATH)
        if not isinstance(data, dict) or not looks_like_orbitly_data(data):
            raise OrbitlyApiError(
                "Unexpected payload from the Orbitly data endpoint",
                kind="invalid_response",
            )
        if not isinstance(events, list):
            raise OrbitlyApiError(
                "Unexpected payload from the Orbitly sky-event endpoint",
                kind="invalid_response",
            )
        return parse_snapshot(data, events)

    async def _async_get_json(self, path: str) -> Any:
        url = f"{self.base_url}{path}"
        _LOGGER.debug("Fetching Orbitly %s", url)
        try:
            async with self._session.get(
                url,
                headers={"Accept": "application/json", "User-Agent": USER_AGENT},
                timeout=aiohttp.ClientTimeout(total=REQUEST_TIMEOUT),
            ) as response:
                if response.status != 200:
                    raise OrbitlyApiError(
                        f"Orbitly returned HTTP {response.status}",
                        kind="cannot_connect",
                    )
                try:
                    return await response.json(content_type=None)
                except (aiohttp.ContentTypeError, ValueError) as err:
                    raise OrbitlyApiError(
                        "Orbitly returned invalid JSON",
                        kind="invalid_response",
                    ) from err
        except OrbitlyApiError:
            raise
        except (aiohttp.ClientError, TimeoutError) as err:
            raise OrbitlyApiError(
                "Could not connect to Orbitly",
                kind="cannot_connect",
            ) from err
