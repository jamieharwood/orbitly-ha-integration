import assert from "node:assert/strict";
import test from "node:test";

import {
  CARD_TYPES,
  SPECS,
  asNumber,
  buildHistoryModel,
  buildMoonModel,
  buildNearEarthModel,
  buildSkyModel,
  buildSpaceWeatherModel,
  buildTonightModel,
  calendarDaysUntil,
  chartSvg,
  clipSeries,
  editorFields,
  escapeHtml,
  formatAltitude,
  formatCalendarDate,
  formatCount,
  formatTimestamp,
  historyStepPath,
  inDaysLabel,
  isWaxingPhase,
  kpActiveIndex,
  kpLevel,
  moonLitGeometry,
  niceTicks,
  normalizeConfig,
  parseHistorySeries,
  phaseIndex,
  preferEntity,
  resolveAll,
  resolveEntityId,
  tonightSummary,
} from "../../custom_components/orbitly/frontend/orbitly-cards.js";

const NOW = new Date("2026-12-17T12:00:00Z");

function state(value, attributes = {}) {
  return { state: value, attributes };
}

function jamieHass() {
  const states = {
    "binary_sensor.orbitly_geomagnetic_storm": state("unavailable"),
    "sensor.orbitly_moon_phase": state("unavailable"),
    "sensor.orbitly_total_satellites_in_orbit": state("unavailable"),
    "binary_sensor.space_orbitly_full_moon_tonight": state("off"),
    "binary_sensor.space_orbitly_new_moon_tonight": state("off"),
    "binary_sensor.space_orbitly_sky_event_tonight": state("off"),
    "binary_sensor.space_orbitly_geomagnetic_storm_active": state("off"),
    "sensor.space_orbitly_moon_phase": state("First Quarter"),
    "sensor.space_orbitly_moon_illumination": state("50", { unit_of_measurement: "%" }),
    "sensor.space_orbitly_moon_age": state("8", { unit_of_measurement: "d" }),
    "sensor.space_orbitly_next_full_moon": state("2026-12-24T01:34:36+00:00", { days_until: 7 }),
    "sensor.space_orbitly_next_new_moon": state("2027-01-07T20:23:31+00:00"),
    "sensor.space_orbitly_aurora_kp_index": state("0"),
    "sensor.space_orbitly_people_in_space": state("10", {
      iss_crew: 7,
      craft_occupancy: {
        "Crew-13 Dragon ★": 4,
        "Soyuz MS-29 ★": 3,
        "Shenzhou 24": 2,
        "Shenzhou 23": 1,
      },
    }),
    "sensor.space_orbitly_iss_altitude": state("424.141772257224", { unit_of_measurement: "km" }),
    "sensor.space_orbitly_tiangong_altitude": state("396.431082522045", { unit_of_measurement: "km" }),
    "sensor.space_orbitly_hubble_altitude": state("475.081645990965", { unit_of_measurement: "km" }),
    "sensor.space_orbitly_starlink_satellites": state("12354"),
    "sensor.space_orbitly_total_satellites": state("25751"),
    "sensor.space_orbitly_next_sky_event": state("Ursids", {
      name: "Ursids",
      date: "2026-12-22",
      event_type: "meteor_shower",
      description: "up to ~10/hr · Moon 94% lit (bright Moon)",
      days_from_today: 5,
    }),
    "sensor.space_orbitly_next_meteor_shower": state("Ursids", {
      name: "Ursids",
      date: "2026-12-22",
      event_type: "meteor_shower",
      description: "up to ~10/hr · Moon 94% lit (bright Moon)",
      days_from_today: 5,
    }),
    "sensor.space_orbitly_next_eclipse": state("Annular solar eclipse", {
      name: "Annular solar eclipse",
      date: "2027-02-06",
      event_type: "solar_eclipse",
      description: "South America, Atlantic, Africa (partial)",
      days_from_today: 51,
    }),
    "event.space_orbitly_sky_event": state("2026-12-14T00:08:04.595+00:00", {
      name: "Geminids",
      date: "2026-12-14",
      description: "up to ~150/hr · Moon 21% lit (dark skies)",
    }),
  };
  const entities = {};
  for (const spec of Object.values(SPECS)) {
    const entityId = Object.keys(states).find((id) => {
      if (!id.startsWith(`${spec.domain}.space_orbitly`)) return false;
      return spec.suffixes.some((suffix) => id.endsWith(suffix));
    });
    if (!entityId) continue;
    entities[entityId] = {
      entity_id: entityId,
      platform: "orbitly",
      translation_key: spec.translationKey,
      disabled_by: null,
    };
  }
  return {
    config: { time_zone: "UTC" },
    states,
    entities,
  };
}

function ctx(hass, keys, config = {}) {
  const specs = keys.map((key) => SPECS[key]);
  const normalized = normalizeConfig(
    { show_header: true, ...config },
    { hours: keys.includes("moon_illumination") && keys.includes("iss_altitude") && keys.length === 5 },
  );
  return {
    hass,
    config: normalized,
    resolved: resolveAll(hass, specs, normalized.entities),
    now: NOW,
  };
}

test("moon geometry matches the phase shapes", () => {
  assert.equal(
    moonLitGeometry(50, true, 12, 12, 11).d,
    "M12,1 A11,11 0 0 1 12,23 A0,11 0 0 0 12,1 Z",
  );
  assert.equal(
    moonLitGeometry(25, true, 12, 12, 11).d,
    "M12,1 A11,11 0 0 1 12,23 A5.5,11 0 0 0 12,1 Z",
  );
  assert.equal(
    moonLitGeometry(25, false, 12, 12, 11).d,
    "M12,1 A11,11 0 0 0 12,23 A5.5,11 0 0 1 12,1 Z",
  );
  assert.match(moonLitGeometry(80, true, 12, 12, 11).d, /A6\.6,11 0 0 1/);
  assert.equal(moonLitGeometry(100, true, 12, 12, 11).kind, "full");
  assert.equal(moonLitGeometry(0, true, 12, 12, 11).kind, "new");
  assert.equal(phaseIndex("First Quarter"), 2);
  assert.equal(phaseIndex("Third Quarter"), 6);
  assert.equal(isWaxingPhase("Waning Crescent"), false);
  assert.equal(isWaxingPhase("Last Quarter"), false);
});

test("kp bands and tonight copy", () => {
  assert.equal(kpLevel(3.9, false).label, "Quiet");
  assert.equal(kpLevel(4, false).label, "Unsettled");
  assert.equal(kpLevel(5, false).label, "Storm");
  assert.equal(kpLevel(0, true).key, "storm");
  assert.equal(kpLevel(null, false).label, "unavailable");
  assert.equal(kpActiveIndex(0), 0);
  assert.equal(kpActiveIndex(4.2), 4);
  assert.equal(kpActiveIndex(9), 8);
  assert.deepEqual(tonightSummary([
    { known: true, on: false, headline: "Full moon tonight" },
    { known: true, on: false, headline: "New moon tonight" },
    { known: true, on: false, headline: "Sky event tonight" },
    { known: true, on: false, headline: "Geomagnetic storm active" },
  ]), {
    tone: "quiet",
    headline: "Quiet skies tonight",
    detail: "No full moon, new moon, sky event or geomagnetic storm flagged",
  });
  const active = tonightSummary([
    { known: true, on: false, headline: "Full moon tonight" },
    { known: true, on: true, headline: "Ursids tonight" },
    { known: true, on: true, headline: "Geomagnetic storm active" },
  ]);
  assert.equal(active.headline, "Tonight");
  assert.match(active.detail, /Ursids tonight/);
  assert.match(active.detail, /Geomagnetic storm active/);
  assert.equal(tonightSummary([{ known: false, on: false, headline: "x" }]).headline, "unavailable");
});

test("dates stay on the calendar day and counts are grouped", () => {
  assert.equal(calendarDaysUntil("2027-01-07T20:23:31+00:00", NOW, "UTC"), 21);
  assert.equal(calendarDaysUntil("2026-12-24T01:34:36+00:00", NOW, "UTC"), 7);
  assert.equal(calendarDaysUntil(null, NOW, "UTC"), null);
  assert.equal(formatCalendarDate("2026-12-22"), "22 Dec 2026");
  assert.equal(formatCalendarDate("2026-12-14", { long: true }), "14 December 2026");
  assert.equal(formatCalendarDate("2026-12-22", { year: false }), "22 Dec");
  const stamp = formatTimestamp("2026-12-24T01:34:36+00:00", "UTC");
  assert.match(stamp, /24 Dec/);
  assert.match(stamp, /01:34/);
  assert.equal(inDaysLabel(0), "today");
  assert.equal(inDaysLabel(1), "in 1 day");
  assert.equal(inDaysLabel(5), "in 5 days");
  assert.equal(formatCount(12354), "12,354");
  assert.equal(formatCount(25751), "25,751");
  assert.equal(formatAltitude(424.14), "424 km");
  assert.equal(formatAltitude(396.43), "396 km");
  assert.equal(formatAltitude(475.08), "475 km");
  assert.equal(escapeHtml(`<a&">`), "&lt;a&amp;&quot;&gt;");
  assert.equal(asNumber("unavailable"), null);
});

test("entity lookup prefers the Orbitly platform, then an available entity", () => {
  const hass = jamieHass();
  assert.equal(
    resolveEntityId(hass, SPECS.moon_phase),
    "sensor.space_orbitly_moon_phase",
  );
  assert.equal(
    resolveEntityId(hass, SPECS.geomagnetic_storm),
    "binary_sensor.space_orbitly_geomagnetic_storm_active",
  );
  assert.equal(
    resolveEntityId(hass, SPECS.total_satellites),
    "sensor.space_orbitly_total_satellites",
  );
  assert.equal(
    resolveEntityId(hass, SPECS.moon_phase, "sensor.custom_moon"),
    "sensor.custom_moon",
  );
  const noRegistry = { states: hass.states, config: hass.config };
  assert.equal(resolveEntityId(noRegistry, SPECS.moon_phase), "sensor.space_orbitly_moon_phase");
  const disabled = {
    ...hass,
    entities: {
      ...hass.entities,
      "sensor.space_orbitly_moon_phase": {
        ...hass.entities["sensor.space_orbitly_moon_phase"],
        disabled_by: "user",
      },
    },
  };
  assert.equal(resolveEntityId(disabled, SPECS.moon_phase), "sensor.orbitly_moon_phase");
  assert.equal(preferEntity(hass, []), null);
});

test("card models use the sampled Orbitly states", () => {
  const hass = jamieHass();
  const tonight = buildTonightModel(ctx(hass, [
    "full_moon_tonight", "new_moon_tonight", "sky_event_tonight", "geomagnetic_storm",
    "next_sky_event", "moon_phase", "moon_illumination", "sky_event",
  ]));
  assert.equal(tonight.headline, "Quiet skies tonight");
  assert.equal(tonight.flags.map((flag) => flag.value).join(","), "Off,Off,Off,Off");
  assert.equal(tonight.rows[0].value, "Ursids · 22 Dec · in 5 days");
  assert.equal(tonight.rows[1].value, "First Quarter · 50% lit");

  const moon = buildMoonModel(ctx(hass, [
    "moon_phase", "moon_illumination", "moon_age", "next_full_moon", "next_new_moon",
  ]));
  assert.equal(moon.phaseName, "First Quarter");
  assert.equal(moon.illuminationText, "50%");
  assert.equal(moon.cycleText, "Day 8.0 of 29.5");
  assert.ok(Math.abs(moon.cyclePercent - (8 / 29.5) * 100) < 0.01);
  assert.equal(moon.activePhase, 2);
  assert.match(moon.rows[0].value, /24 Dec, 01:34 · in 7 days/);
  assert.match(moon.rows[1].value, /7 Jan, 20:23 · in 21 days/);
  assert.equal(moon.rows[2].value, "8.0 days");

  const space = buildSpaceWeatherModel(ctx(hass, ["aurora_kp_index", "geomagnetic_storm"]));
  assert.equal(space.kpText, "0.0");
  assert.equal(space.level, "Quiet");
  assert.equal(space.pill, "No storm");
  assert.equal(space.stormText, "Not active");

  const sky = buildSkyModel(ctx(hass, ["next_sky_event", "next_meteor_shower", "next_eclipse", "sky_event"]));
  assert.equal(sky.events[0].title, "Next sky event: Ursids");
  assert.equal(sky.events[0].pill, "in 5 days");
  assert.equal(sky.events[0].line, "22 Dec 2026 · meteor shower");
  assert.match(sky.events[0].sub, /up to ~10\/hr/);
  assert.equal(sky.events[1].title, "Ursids");
  assert.match(sky.events[1].line, /Next meteor shower · 22 Dec 2026/);
  assert.equal(sky.events[2].title, "Annular solar eclipse");
  assert.equal(sky.events[2].pill, "in 51 days");
  assert.equal(sky.events[2].sub, "Visible from: South America, Atlantic, Africa (partial)");
  assert.equal(sky.events[3].title, "Last sky event alert: Geminids");
  assert.equal(sky.events[3].line, "14 December 2026");

  const near = buildNearEarthModel(ctx(hass, [
    "people_in_space", "iss_altitude", "tiangong_altitude", "hubble_altitude",
    "starlink_satellites", "total_satellites",
  ]));
  assert.deepEqual(near.stations.map((row) => [row.name, row.value]), [
    ["ISS", "424 km"],
    ["Tiangong", "396 km"],
    ["Hubble", "475 km"],
  ]);
  assert.equal(near.starlink, "12,354");
  assert.equal(near.total, "25,751");
  assert.equal(near.people, "10");
  assert.equal(near.crew.length, 4);
  assert.equal(near.issNote, "★ aboard the ISS · 7 crew");

  const empty = buildTonightModel(ctx({ states: {}, entities: {} }, [
    "full_moon_tonight", "new_moon_tonight", "sky_event_tonight", "geomagnetic_storm",
    "next_sky_event", "moon_phase", "moon_illumination", "sky_event",
  ]));
  assert.equal(empty.headline, "unavailable");
  assert.equal(empty.headline.includes("Quiet"), false);
});

test("history parsing and the step chart", () => {
  const minimal = parseHistorySeries({
    "sensor.moon": [
      { s: "20", lu: 1_700_000_000 },
      { state: "unavailable", last_updated: "2026-12-12T00:00:00Z" },
      ["50", "2026-12-16T00:00:00Z", "2026-12-16T00:00:00Z"],
    ],
  }, "sensor.moon");
  assert.equal(minimal.length, 2);
  assert.equal(minimal[0].v, 20);
  assert.equal(minimal[1].v, 50);
  const start = Date.parse("2026-12-10T00:00:00Z");
  const end = Date.parse("2026-12-17T00:00:00Z");
  const clipped = clipSeries([{ t: start - 1000, v: 1 }, { t: start + 1000, v: 2 }], start, end);
  assert.equal(clipped[0].t, start);
  assert.equal(clipped[0].v, 1);
  assert.equal(clipped[clipped.length - 1].t, end);
  const path = historyStepPath(clipped, (t) => t, (v) => v);
  assert.match(path, /^M/);
  assert.match(path, / H/);
  const svg = chartSvg(
    [{ name: "Moon lit", color: "var(--oc-cyan, #00d4ff)", points: minimal }],
    { start: minimal[0].t - 1000, end: minimal[1].t + 1000, timeZone: "UTC" },
  );
  assert.match(svg, /<path /);
  assert.match(svg, /var\(--oc-cyan/);
  assert.equal(chartSvg([{ points: [] }], { start: 0, end: 10 }), "");
  const ticks = niceTicks(0, 3, 4);
  assert.equal(ticks[0], 0);
  assert.equal(ticks[ticks.length - 1] >= 3, true);

  const hass = jamieHass();
  const history = {
    "sensor.space_orbitly_moon_illumination": [
      { s: "20", lu: Date.parse("2026-12-12T00:00:00Z") / 1000 },
      { s: "50", lu: Date.parse("2026-12-17T00:00:00Z") / 1000 },
    ],
  };
  const model = buildHistoryModel({
    ...ctx(hass, ["moon_illumination", "aurora_kp_index", "iss_altitude", "tiangong_altitude", "hubble_altitude"], { hours_to_show: 168 }),
    history,
    historyReady: true,
    historyError: false,
  });
  assert.equal(model.meta, "7 days");
  assert.equal(model.blocks[0].series[0].points.length, 2);
  assert.match(chartSvg(model.blocks[0].series, model), /Moon illumination|path/);
});

test("config, editor fields, and a rendered card", async () => {
  assert.throws(() => normalizeConfig(null), /object/);
  assert.equal(normalizeConfig({ show_header: false, hours_to_show: 0 }, { hours: true }).hoursToShow, 1);
  assert.equal(normalizeConfig({ hours_to_show: 99999 }, { hours: true }).hoursToShow, 2160);
  assert.equal(editorFields([SPECS.moon_phase], false).length, 3);
  assert.equal(CARD_TYPES.length, 6);
  assert.equal(globalThis.customCards.length, 6);

  const hass = jamieHass();
  for (const [type] of CARD_TYPES) {
    const Card = customElements.get(type);
    assert.equal(typeof Card.getStubConfig, "function");
    assert.equal(typeof Card.getConfigElement, "function");
    const element = new Card();
    const stub = Card.getStubConfig();
    assert.equal(stub.show_header, true);
    element.setConfig(stub);
    element.hass = hass;
    assert.match(element.shadowRoot.innerHTML, /oc-head/);
    const grid = element.getGridOptions();
    assert.equal(grid.rows, "auto");
    assert.equal(grid.columns, "full");
    assert.equal(grid.min_rows, undefined);
    assert.equal(grid.max_rows, undefined);
    assert.equal(typeof grid.min_columns, "number");
    assert.ok(element.getCardSize() >= 6);
  }

  const tonight = new (customElements.get("orbitly-tonight-card"))();
  tonight.setConfig({});
  tonight.hass = hass;
  assert.match(tonight.shadowRoot.innerHTML, /Quiet skies tonight/);
  assert.match(tonight.shadowRoot.innerHTML, /almost live/);
  assert.equal(tonight.getAttribute("data-ready"), "1");

  const history = {
    "sensor.space_orbitly_moon_illumination": [
      { s: "40", lu: (Date.now() - 86400000) / 1000 },
      { s: "50", lu: Date.now() / 1000 },
    ],
    "sensor.space_orbitly_aurora_kp_index": [{ s: "1", lu: Date.now() / 1000 }],
    "sensor.space_orbitly_iss_altitude": [{ s: "424", lu: Date.now() / 1000 }],
    "sensor.space_orbitly_tiangong_altitude": [{ s: "396", lu: Date.now() / 1000 }],
    "sensor.space_orbitly_hubble_altitude": [{ s: "475", lu: Date.now() / 1000 }],
  };
  const historyCard = new (customElements.get("orbitly-history-card"))();
  historyCard.setConfig({ hours_to_show: 168 });
  historyCard.hass = { ...hass, callWS: async () => history };
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(historyCard.getAttribute("data-ready"), "1");
  assert.match(historyCard.shadowRoot.innerHTML, /<path /);
  assert.match(historyCard.shadowRoot.innerHTML, /almost live/);
});
