"""Config and options flow for Orbitly."""

from __future__ import annotations

import logging
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.selector import (
    NumberSelector,
    NumberSelectorConfig,
    NumberSelectorMode,
    TextSelector,
    TextSelectorConfig,
    TextSelectorType,
)

from .api import OrbitlyApiError, OrbitlyClient, entry_title, normalize_base_url
from .const import (
    CONF_BASE_URL,
    CONF_SCAN_INTERVAL,
    DEFAULT_BASE_URL,
    DEFAULT_SCAN_INTERVAL,
    DOMAIN,
    MAX_SCAN_INTERVAL,
    MIN_SCAN_INTERVAL,
)

_LOGGER = logging.getLogger(__name__)

_DESCRIPTION_PLACEHOLDERS = {"website": DEFAULT_BASE_URL}

_BASE_URL_SELECTOR = TextSelector(TextSelectorConfig(type=TextSelectorType.URL))
_SCAN_INTERVAL_SELECTOR = NumberSelector(
    NumberSelectorConfig(
        min=MIN_SCAN_INTERVAL,
        max=MAX_SCAN_INTERVAL,
        step=1,
        mode=NumberSelectorMode.BOX,
        unit_of_measurement="min",
    )
)


def _parse_scan_interval(value: Any) -> int:
    if isinstance(value, bool):
        raise ValueError("invalid scan interval")
    try:
        minutes = int(round(float(value)))
    except (TypeError, ValueError) as err:
        raise ValueError("invalid scan interval") from err
    if minutes < MIN_SCAN_INTERVAL or minutes > MAX_SCAN_INTERVAL:
        raise ValueError("invalid scan interval")
    return minutes


async def async_validate_base_url(hass: HomeAssistant, base_url: str) -> str:
    """Normalize a base URL and confirm both Orbitly endpoints respond."""
    normalized = normalize_base_url(base_url)
    client = OrbitlyClient(async_get_clientsession(hass), normalized)
    await client.async_fetch()
    return normalized


class OrbitlyOptionsFlow(OptionsFlow):
    """Change the base URL and scan interval."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Manage Orbitly options."""
        errors: dict[str, str] = {}
        if user_input is not None:
            try:
                scan_interval = _parse_scan_interval(user_input.get(CONF_SCAN_INTERVAL))
                base_url = await async_validate_base_url(
                    self.hass, str(user_input.get(CONF_BASE_URL, ""))
                )
            except ValueError:
                errors[CONF_SCAN_INTERVAL] = "invalid_scan_interval"
            except OrbitlyApiError as err:
                errors["base"] = err.kind
            except Exception:
                _LOGGER.exception("Unexpected error while validating Orbitly options")
                errors["base"] = "unknown"
            else:
                if self._url_in_use(base_url):
                    errors["base"] = "already_configured"
                else:
                    return self.async_create_entry(
                        data={
                            CONF_BASE_URL: base_url,
                            CONF_SCAN_INTERVAL: scan_interval,
                        }
                    )

        current_url = self.config_entry.options.get(
            CONF_BASE_URL,
            self.config_entry.data.get(CONF_BASE_URL, DEFAULT_BASE_URL),
        )
        current_interval = self.config_entry.options.get(
            CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL
        )
        if user_input:
            current_url = user_input.get(CONF_BASE_URL, current_url)
            current_interval = user_input.get(CONF_SCAN_INTERVAL, current_interval)
        return self.async_show_form(
            step_id="init",
            data_schema=self.add_suggested_values_to_schema(
                vol.Schema(
                    {
                        vol.Required(CONF_BASE_URL): _BASE_URL_SELECTOR,
                        vol.Required(CONF_SCAN_INTERVAL): _SCAN_INTERVAL_SELECTOR,
                    }
                ),
                {
                    CONF_BASE_URL: current_url,
                    CONF_SCAN_INTERVAL: current_interval,
                },
            ),
            errors=errors,
            description_placeholders=_DESCRIPTION_PLACEHOLDERS,
        )

    def _url_in_use(self, base_url: str) -> bool:
        return any(
            entry.entry_id != self.config_entry.entry_id and entry.unique_id == base_url
            for entry in self.hass.config_entries.async_entries(DOMAIN)
        )


class OrbitlyConfigFlow(ConfigFlow, domain=DOMAIN):
    """Handle a config flow for Orbitly."""

    VERSION = 1

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OrbitlyOptionsFlow:
        """Create the options flow."""
        return OrbitlyOptionsFlow()

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Connect to Orbitly without an account or API key."""
        errors: dict[str, str] = {}
        if user_input is not None:
            raw_url = str(user_input.get(CONF_BASE_URL) or DEFAULT_BASE_URL)
            raw_interval = user_input.get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL)
            try:
                scan_interval = _parse_scan_interval(raw_interval)
                base_url = normalize_base_url(raw_url)
            except OrbitlyApiError as err:
                errors["base"] = err.kind
            except ValueError:
                errors[CONF_SCAN_INTERVAL] = "invalid_scan_interval"
            else:
                await self.async_set_unique_id(base_url)
                self._abort_if_unique_id_configured()
                try:
                    base_url = await async_validate_base_url(self.hass, base_url)
                except OrbitlyApiError as err:
                    errors["base"] = err.kind
                except Exception:
                    _LOGGER.exception("Unexpected error while connecting to Orbitly")
                    errors["base"] = "unknown"
                else:
                    return self.async_create_entry(
                        title=entry_title(base_url),
                        data={CONF_BASE_URL: base_url},
                        options={CONF_SCAN_INTERVAL: scan_interval},
                    )

        return self.async_show_form(
            step_id="user",
            data_schema=vol.Schema(
                {
                    vol.Optional(CONF_BASE_URL, default=DEFAULT_BASE_URL): (
                        _BASE_URL_SELECTOR
                    ),
                    vol.Optional(
                        CONF_SCAN_INTERVAL, default=DEFAULT_SCAN_INTERVAL
                    ): _SCAN_INTERVAL_SELECTOR,
                }
            ),
            errors=errors,
            description_placeholders=_DESCRIPTION_PLACEHOLDERS,
        )
