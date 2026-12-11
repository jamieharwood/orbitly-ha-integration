"""Tests for the Orbitly HTTP client."""

from __future__ import annotations

from typing import Any

import aiohttp
import pytest

from custom_components.orbitly.api import OrbitlyApiError, OrbitlyClient, normalize_base_url
from custom_components.orbitly.const import USER_AGENT

from tests.payloads import SAMPLE_DATA, SAMPLE_EVENTS


class _Response:
    def __init__(
        self,
        *,
        status: int = 200,
        payload: Any = None,
        json_error: Exception | None = None,
    ) -> None:
        self.status = status
        self._payload = payload
        self._json_error = json_error

    async def __aenter__(self) -> _Response:
        return self

    async def __aexit__(self, *_args: object) -> bool:
        return False

    async def json(self, content_type: str | None = None) -> Any:
        if self._json_error is not None:
            raise self._json_error
        return self._payload


class _Session:
    def __init__(self, responses: list[_Response | Exception]) -> None:
        self._responses = list(responses)
        self.urls: list[str] = []
        self.headers: list[dict[str, str]] = []

    def get(self, url: str, **kwargs: Any) -> _Response:
        self.urls.append(url)
        self.headers.append(kwargs["headers"])
        item = self._responses.pop(0)
        if isinstance(item, Exception):
            raise item
        return item


def test_normalize_base_url() -> None:
    """Base URLs are trimmed, lower-cased, and rejected when they are not http(s)."""
    assert normalize_base_url("https://GetOrbitly.app/") == "https://getorbitly.app"
    assert (
        normalize_base_url("http://example.com/orbitly/") == "http://example.com/orbitly"
    )
    with pytest.raises(OrbitlyApiError) as missing:
        normalize_base_url("   ")
    assert missing.value.kind == "invalid_url"
    with pytest.raises(OrbitlyApiError) as ftp:
        normalize_base_url("ftp://example.com")
    assert ftp.value.kind == "invalid_url"


async def test_fetch_reads_both_endpoints() -> None:
    """A successful fetch requests data and sky events and parses them."""
    session = _Session([_Response(payload=SAMPLE_DATA), _Response(payload=SAMPLE_EVENTS)])
    client = OrbitlyClient(session, "https://getorbitly.app/")
    snapshot = await client.async_fetch()

    assert snapshot.moon_phase_name == "Waxing Crescent"
    assert snapshot.next_meteor_shower().name == "Geminids"
    assert session.urls == [
        "https://getorbitly.app/api/data",
        "https://getorbitly.app/api/sky-events?count=40",
    ]
    assert session.headers[0]["User-Agent"] == USER_AGENT
    assert session.headers[0]["Accept"] == "application/json"


async def test_fetch_http_error_is_cannot_connect() -> None:
    """A non-200 response becomes a connection error."""
    session = _Session([_Response(status=503, payload={})])
    client = OrbitlyClient(session, "https://getorbitly.app")
    with pytest.raises(OrbitlyApiError) as err:
        await client.async_fetch()
    assert err.value.kind == "cannot_connect"


async def test_fetch_client_error_and_timeout() -> None:
    """Transport failures become connection errors."""
    session = _Session([aiohttp.ClientError("offline")])
    client = OrbitlyClient(session, "https://getorbitly.app")
    with pytest.raises(OrbitlyApiError) as offline:
        await client.async_fetch()
    assert offline.value.kind == "cannot_connect"

    timeout_session = _Session([TimeoutError()])
    client = OrbitlyClient(timeout_session, "https://getorbitly.app")
    with pytest.raises(OrbitlyApiError) as timed_out:
        await client.async_fetch()
    assert timed_out.value.kind == "cannot_connect"


async def test_fetch_rejects_unexpected_payloads() -> None:
    """The wrong JSON shape is an invalid response, not a silent success."""
    session = _Session(
        [_Response(payload=[]), _Response(payload=SAMPLE_EVENTS)]
    )
    client = OrbitlyClient(session, "https://getorbitly.app")
    with pytest.raises(OrbitlyApiError) as data_err:
        await client.async_fetch()
    assert data_err.value.kind == "invalid_response"

    events_session = _Session(
        [
            _Response(payload=SAMPLE_DATA),
            _Response(payload={"events": []}),
        ]
    )
    client = OrbitlyClient(events_session, "https://getorbitly.app")
    with pytest.raises(OrbitlyApiError) as events_err:
        await client.async_fetch()
    assert events_err.value.kind == "invalid_response"

    broken = _Session(
        [_Response(payload=SAMPLE_DATA, json_error=ValueError("not json"))]
    )
    client = OrbitlyClient(broken, "https://getorbitly.app")
    with pytest.raises(OrbitlyApiError) as json_err:
        await client.async_fetch()
    assert json_err.value.kind == "invalid_response"
