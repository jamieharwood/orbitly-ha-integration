# Orbitly

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=jamieharwood&repository=orbitly-ha-integration&category=integration) <!-- pragma: allowlist secret -->

Orbitly for Home Assistant. Moon phase, aurora Kp, people in space, satellite counts, and upcoming meteor showers and eclipses, polled from [https://getorbitly.app](https://getorbitly.app).

Orbitly is free, ad-free, and no account is needed. Figures are almost live. The default scan interval is 15 minutes. Orbitly notifications cover geomagnetic storms and full moons.

Requires [HACS](https://hacs.xyz/) and Home Assistant 2024.12.0 or newer.

## Install

Use the button above, or add the repository yourself:

1. In Home Assistant, open **HACS → Integrations**.
2. Open the menu and choose **Custom repositories**.
3. Add `https://github.com/jamieharwood/orbitly-ha-integration` with category **Integration**. <!-- pragma: allowlist secret -->
4. Search for **Orbitly** and download it.
5. Restart Home Assistant.
6. Go to **Settings → Devices & services → Add Integration** and choose **Orbitly**.
7. Submit the form. The default base URL is `https://getorbitly.app`. No API key is required.

To point at a self-hosted instance, set **Base URL** during setup or later under **Configure**. Change **Scan interval (minutes)** in the same places. The default is 15 minutes.

## Entities

Every entity belongs to one **Orbitly** device.

| Entity | Platform | What it shows |
| --- | --- | --- |
| Moon Phase | Sensor | Current phase name |
| Moon Illumination | Sensor | Illumination, in percent |
| Moon Age | Sensor | Age, in days |
| Next Full Moon | Sensor | Timestamp of the next full moon, with days remaining |
| Next New Moon | Sensor | Timestamp of the next new moon |
| Aurora Kp Index | Sensor | Planetary Kp index |
| People in Space | Sensor | People in space, plus ISS crew and craft occupancy |
| ISS Altitude | Sensor | ISS altitude, in kilometers |
| Tiangong Altitude | Sensor | Tiangong altitude, in kilometers |
| Hubble Altitude | Sensor | Hubble altitude, in kilometers |
| Starlink Satellites | Sensor | Starlink satellites in orbit |
| Total Satellites | Sensor | Satellites in orbit |
| Next Sky Event | Sensor | Next meteor shower or eclipse. Attributes: date, event type, ZHR, moon lit percent, description |
| Next Meteor Shower | Sensor | Next meteor shower, with the same sky-event attributes |
| Next Eclipse | Sensor | Next solar or lunar eclipse, with the same sky-event attributes |
| Full Moon Tonight | Binary sensor | On when the next full moon falls today |
| New Moon Tonight | Binary sensor | On when the next new moon falls today |
| Geomagnetic Storm Active | Binary sensor | On when Kp is 5 or higher |
| Sky Event Tonight | Binary sensor | On when a meteor shower or eclipse falls today |
| Full Moon | Event | Emitted when Full Moon Tonight turns on |
| Geomagnetic Storm | Event | Emitted when a geomagnetic storm becomes active |
| Sky Event | Event | Emitted when Sky Event Tonight turns on |

The event entities are for your own Home Assistant automations. Orbitly notifications cover geomagnetic storms and full moons.

The integration polls `{base}/api/data` and `{base}/api/sky-events?count=40`.

## Dashboard

A ready-to-paste Sections card is in [`dashboards/orbitly-sections-card.yaml`](dashboards/orbitly-sections-card.yaml). It uses built-in Home Assistant cards only. No custom frontend cards are required.

On a Sections view, edit the dashboard, choose **Add card**, then **Manual**, and paste the file. Moon, aurora, satellite, and sky figures on the card are almost live from [https://getorbitly.app](https://getorbitly.app).

The card uses the entities this integration creates. It does not expect separate days-until sensors, an ISS crew sensor, or meteor-peak and eclipse-today binary sensors. Orbitly also ships its own cards, described under Lovelace cards. The sections file above stays on built-in cards:

| What the card shows | Entity or attribute |
| --- | --- |
| Aurora Kp badge and gauge | `sensor.orbitly_aurora_kp_index` |
| Next sky event badge | `sensor.orbitly_next_sky_event` |
| Geomagnetic storm | `binary_sensor.orbitly_geomagnetic_storm_active` |
| Full moon tonight | `binary_sensor.orbitly_full_moon_tonight` |
| Sky event tonight | `binary_sensor.orbitly_sky_event_tonight` |
| Days until full moon | `days_until` on `sensor.orbitly_next_full_moon` |
| Next meteor shower and eclipse | `sensor.orbitly_next_meteor_shower` and `sensor.orbitly_next_eclipse` (`date`, `days_from_today`, `description`) |
| ISS crew | `iss_crew` on `sensor.orbitly_people_in_space` |

A meteor shower or eclipse that falls today is called out from `days_from_today` and `date` on those sensors. Shower text is the `description` attribute. Sky-event dates are calendar dates, so the card prints them as written instead of shifting them through a time zone.

## Lovelace cards

Orbitly ships six cards inside the integration. After you update and restart Home Assistant, they appear in the card picker. There is no Lovelace resource to add. Home Assistant loads `orbitly-cards.js` from the integration, and the script URL includes the integration version so the browser picks up a new bundle after an update.

| Card | What it shows |
| --- | --- |
| `custom:orbitly-tonight-card` | Tonight's flags, the next sky event, and the moon |
| `custom:orbitly-moon-card` | Moon phase, illumination, lunar cycle, next full moon, and next new moon |
| `custom:orbitly-space-weather-card` | Aurora Kp index and the geomagnetic storm flag |
| `custom:orbitly-sky-events-card` | Next sky event, meteor shower, eclipse, and the latest sky-event alert |
| `custom:orbitly-near-earth-card` | People in space, station altitudes, and satellite counts |
| `custom:orbitly-history-card` | Charts for illumination, Kp, and altitudes, from Home Assistant history |

Each card looks up Orbitly entities in the entity registry (platform `orbitly`, by translation key), so the entity id prefix can be `orbitly_` or anything else, including an MQTT `orbitly_` set. Set `entities` on the card when you want to pin an entity id. A missing entity is shown as unavailable.

Card options are `title`, `show_header`, and `entities`. The history card also takes `hours_to_show` (default 168, which is 7 days).

```yaml
type: custom:orbitly-moon-card
show_header: true
entities:
  moon_phase: sensor.orbitly_moon_phase
```

Leave `entities` out and the card finds them. Headings and numbers use Courier New. Labels use the system sans-serif, so long names wrap instead of being cut off.

Figures on the cards are almost live from [https://getorbitly.app](https://getorbitly.app).

### Theme

Home Assistant reads themes only from the config folder. Copy [`themes/orbitly.yaml`](themes/orbitly.yaml) to `/config/themes/orbitly.yaml`, then reload themes under **Developer tools → YAML**. Choose **orbitly** for your user, or set `theme: orbitly` on the dashboard view.

The cards use the Orbitly dark palette when those colours are not set. Home Assistant theme variables (`--ha-card-background`, `--primary-text-color`, and the `orbitly-*` keys in the theme file) override that palette, including in light mode.

### Example dashboard

[`examples/orbitly-dashboard.yaml`](examples/orbitly-dashboard.yaml) is a Sections view that uses these cards, the Orbitly theme, and the Orbitly banner. It sets `max_columns: 3` and gives each card its own section, so on a wide screen the cards sit next to each other. History spans two columns. On a narrow screen the sections stack. Badge entity ids in that file use the default `orbitly_` prefix. The cards themselves do not need those ids. If your entities use another prefix, edit the badges and leave the cards as they are.

The built-in sections card remains at [`dashboards/orbitly-sections-card.yaml`](dashboards/orbitly-sections-card.yaml).

## Blueprints

Automation blueprints are in [`blueprints/automation/orbitly/`](blueprints/automation/orbitly/README.md):

| Blueprint | Entities to select |
| --- | --- |
| [Geomagnetic storm alert](blueprints/automation/orbitly/orbitly_geomagnetic_storm_alert.yaml) | `binary_sensor.orbitly_geomagnetic_storm_active` and `sensor.orbitly_aurora_kp_index` |
| [Full moon lighting](blueprints/automation/orbitly/orbitly_full_moon_lighting.yaml) | `binary_sensor.orbitly_full_moon_tonight` and `sensor.orbitly_moon_illumination` |
| [Meteor shower reminder](blueprints/automation/orbitly/orbitly_meteor_shower_reminder.yaml) | `sensor.orbitly_next_meteor_shower` (`zhr`, `moon_lit_percent`, `date`, `days_from_today`) |

## Publish v1.0.0 and submit to HACS default

- [ ] On the GitHub repository, add the topic `home-assistant`. HACS rejects a repository that does not have that topic (or `homeassistant`, `hass`, or `hassio`).
- [ ] Push this repository and wait until the HACS, hassfest, and tests workflows pass. The HACS workflow must not set any `ignore` options.
- [ ] Create a GitHub release tagged `v1.0.0` after those runs succeed. The tag must match `version` in `custom_components/orbitly/manifest.json`.
- [ ] Open a pull request against [hacs/default](https://github.com/hacs/default) and follow that repository's template. Do not request reviews.
- [ ] Add `jamieharwood/orbitly-ha-integration` to the `integration` list. <!-- pragma: allowlist secret -->
- [ ] In the pull request, link the `v1.0.0` release plus the successful HACS and hassfest action runs.
