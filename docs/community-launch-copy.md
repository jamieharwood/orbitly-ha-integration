# Orbitly Home Assistant launch copy (DRAFT, not published)

https://getorbitly.app

Two ready-to-paste pieces. Everything between the `BEGIN` / `END` markers is meant to be pasted as-is. The notes under each piece are for Jamie and Tony only and should not be pasted.

---

## Piece 1: Home Assistant Community Forum ("Share your Projects") announcement post

### Suggested title

```text
Orbitly: almost live moon, aurora, satellite and sky-event data for Home Assistant (Marketplace integration + self-hosted App)
```

### Post body

<!-- BEGIN PIECE 1 -->
Hi all,

I'm Jamie, and I've been building [Orbitly](https://getorbitly.app), a free, ad-free night-sky dashboard that needs no account. I've just brought it to Home Assistant in two forms, and I'd love feedback from people who like automating around the sky.

**1. Orbitly Marketplace integration (easiest install)**

A custom integration, `jamieharwood/orbitly-ha-integration`, that adds Orbitly entities to Home Assistant with no broker or extra container to run. <!-- pragma: allowlist secret -->

[![Open your Home Assistant instance and show the repository in the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=jamieharwood&repository=orbitly-ha-integration&category=integration) <!-- pragma: allowlist secret -->

Until it's accepted into the Marketplace defaults, add `https://github.com/jamieharwood/orbitly-ha-integration` as a custom repository (category: Integration) in the Marketplace (HACS), then download Orbitly and restart Home Assistant. <!-- pragma: allowlist secret -->

**2. Orbitly App (self-hosted)**

`jamieharwood/orbitly-home-assistant` is a Home Assistant App Store repository. It runs the Orbitly dashboard itself on your Home Assistant machine (amd64 and aarch64), opens it from the sidebar, and publishes native `sensor`, `binary_sensor` and `event` entities through MQTT Discovery under one **Orbitly** device. The Mosquitto broker app is needed for the entities; the dashboard still works without it. <!-- pragma: allowlist secret -->

[![Open your Home Assistant instance and add this App repository.](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fjamieharwood%2Forbitly-home-assistant) <!-- pragma: allowlist secret -->

Or add `https://github.com/jamieharwood/orbitly-home-assistant` under **Settings → Apps → App Store → ⋮ → Repositories**. The first install builds the App on your machine, so it takes a few minutes. <!-- pragma: allowlist secret -->

**What the Marketplace integration adds**

Values are almost live. The integration polls Orbitly every 15 minutes by default. These are the entities it creates, on one Orbitly device:

- **Moon:** Moon Phase, Moon Illumination (%), Moon Age (days), Next Full Moon (attribute `days_until`), Next New Moon
- **Aurora:** Aurora Kp Index, Geomagnetic Storm Active when Kp is 5 or higher, and a Geomagnetic Storm event
- **People in space:** People in Space, with attributes for ISS crew and craft occupancy, plus ISS Altitude, Tiangong Altitude, and Hubble Altitude
- **Satellites:** Starlink Satellites and Total Satellites
- **Sky events:** Next Sky Event, Next Meteor Shower (attributes `date`, `zhr`, `moon_lit_percent`, and `days_from_today`), Next Eclipse, and Sky Event Tonight
- **Binary sensors:** Full Moon Tonight, New Moon Tonight, Geomagnetic Storm Active, and Sky Event Tonight
- **Events:** Full Moon, Geomagnetic Storm, and Sky Event, so automations can react when each condition turns on

Automation blueprints for a geomagnetic storm alert, full moon lighting, and a meteor shower reminder are in `blueprints/automation/orbitly/`. Orbitly notifications cover geomagnetic storms and full moons.

A ready-to-paste Sections dashboard card that uses built-in Home Assistant cards only (no custom frontend cards) is in `dashboards/orbitly-sections-card.yaml` in this repository. Scenes and example automations are in the [App repository's `examples` folder](https://github.com/jamieharwood/orbitly-home-assistant/tree/main/examples). Notifications in those examples cover geomagnetic storms and full moons. <!-- pragma: allowlist secret -->

Orbitly is free, with no ads and no account needed.

**Links**

- Website: https://getorbitly.app
- Marketplace integration: https://github.com/jamieharwood/orbitly-ha-integration <!-- pragma: allowlist secret -->
- Self-hosted App: https://github.com/jamieharwood/orbitly-home-assistant <!-- pragma: allowlist secret -->

Feedback, bug reports and ideas for entities you'd like to see are very welcome. Clear skies!
<!-- END PIECE 1 -->

### Notes for Jamie / Tony (do not paste)

- The Marketplace integration entity list above matches this repository. Don't post the forum thread until the pull request is merged, the install is checked in Home Assistant, and the HACS and hassfest actions are green.
- The install steps for the Marketplace integration match the root README: custom repository, download, restart, then add the Orbitly integration. No API key or account is required.
- If you want to say the integration is already in the Marketplace defaults, only do that after the `hacs/default` PR is merged. Until then, keep the "Until it's accepted…" sentence.
- Both one-click links and both badge SVGs were checked on 11 Dec 2026 and returned HTTP 200. The HACS redirect page is now titled "Link to Marketplace: repository".

---

## Piece 2: `hacs/default` PR description and checklist

Target: add `jamieharwood/orbitly-ha-integration` to the `integration` file in `hacs/default` (one line, `jamieharwood/orbitly-ha-integration`, inserted in alphabetical order, from a new branch of a fork, not `master`). <!-- pragma: allowlist secret -->

### PR title

```text
Adds new integration [jamieharwood/orbitly-ha-integration] <!-- pragma: allowlist secret -->
```

### PR body

<!-- BEGIN PIECE 2 -->
<!--
DO NOT REQUEST REVIEWS, THAT IS JUST RUDE, IF YOU DO THE PULL REQUEST WILL BE CLOSED!
Make sure to check out the guide here: https://hacs.xyz/docs/publish/start
-->
## Checklist

<!-- Do not open a pull request before you have completed all these, it will be closed. -->

- [ ] I've read the [publishing documentation](https://hacs.xyz/docs/publish/start).
- [ ] I've added the [HACS action](https://hacs.xyz/docs/publish/action) to my repository.
- [ ] (For integrations only) I've added the [hassfest action](https://developers.home-assistant.io/blog/2020/04/16/hassfest/) to my repository.
- [ ] The actions are passing without any disabled checks in my repository.
- [ ] I've added a link to the action run on my repository below in the links section.
- [ ] I've created a new release of the repository after the validation actions were run successfully.

## Links

<!-- Do not open a pull request before you have provided all these, it will be closed. -->

Link to current release: <PASTE_RELEASE_URL>
Link to successful HACS action (without the `ignore` key): <PASTE_HACS_ACTION_RUN_URL>
Link to successful hassfest action (if integration): <PASTE_HASSFEST_ACTION_RUN_URL>

<!-- tid:73253df5-5376-4e68-8c16-b234da6a2de3 -->
<!-- END PIECE 2 -->

### Pre-submission checks for Jamie / Tony (do not paste)

The checklist boxes above stay unticked until each item is actually done. The integration code, README, hacs.json, MIT LICENSE, brand icons, and GitHub Actions are in the pull request. A GitHub release still has to be published after those actions pass, and the repository still needs a GitHub topic HACS accepts (`home-assistant`). GitHub identifies the license from the default branch, so the license check stays open until LICENSE is on main.

- [ ] Integration code pushed: `custom_components/<domain>/` with a `manifest.json` containing at least `domain`, `documentation`, `issue_tracker`, `codeowners`, `name` and `version`, and only one integration in the repo.
- [ ] `hacs.json` at the repo root with at least `name`.
- [ ] Brand assets: a `brand/` directory with at least `icon.png`.
- [ ] README explains how to install and use it, and follows the Orbitly copy rules.
- [ ] GitHub repo description set (already present: "Orbitly Home Assistant Marketplace integration — almost live moon, aurora, satellite, and sky event entities from getorbitly.app").
- [ ] GitHub topics set (could not be confirmed from here; check on the repo page).
- [ ] Issues enabled on the repo.
- [ ] An OSI-approved license that GitHub can identify is added.
- [ ] HACS action and hassfest action added, passing with no errors and no `ignore` keys.
- [ ] A full GitHub release (not just a tag) published after those validation runs succeed.
- [ ] The three link placeholders above replaced with the real release and action-run URLs, and the checklist boxes ticked only once each is true.
- [ ] PR opened by Jamie (repo owner) from a personal account, and no review requested (the template says requesting reviews gets the PR closed).
