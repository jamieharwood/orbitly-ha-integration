# Orbitly Home Assistant Blueprints

Ready-to-import Home Assistant automation blueprints for the free, ad-free **Orbitly** integration (no account required, almost live space and sky figures from [getorbitly.app](https://getorbitly.app)).

## Included blueprints

1. **`orbitly_geomagnetic_storm_alert.yaml`** — Sends a notification with the current Kp index whenever geomagnetic storm conditions (`Kp >= 5`) activate, and optionally triggers an aurora lighting scene during configurable evening hours. Select `binary_sensor.orbitly_geomagnetic_storm_active` and `sensor.orbitly_aurora_kp_index`.
2. **`orbitly_full_moon_lighting.yaml`** — Turns on silvery-white evening lighting (either a chosen scene or target lights with configurable brightness and Kelvin colour temperature) on full moon nights, with an optional notification showing moon illumination %. Select `binary_sensor.orbitly_full_moon_tonight` and `sensor.orbitly_moon_illumination`.
3. **`orbitly_meteor_shower_reminder.yaml`** — Sends an optional advance heads-up (`N` days before peak) plus a peak-night viewing alert with ZHR and moon illumination %, and can activate a dark-sky stargazing scene. Select `sensor.orbitly_next_meteor_shower`. The countdown uses the `days_from_today` attribute. `zhr`, `moon_lit_percent`, and `date` come from the same sensor. Peak night is `days_from_today` equal to 0.

## How to use

1. Import any blueprint via **Settings → Automations & Scenes → Blueprints → Import Blueprint** using its raw GitHub URL in this repository under `blueprints/automation/orbitly/`.
2. Pick the Orbitly entities named above, a notification action, and optional lights or scenes. No YAML editing is needed.
