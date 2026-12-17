/**
 * Orbitly Lovelace cards.
 * Loaded by the Orbitly integration. No Lovelace resource step.
 * Figures are almost live from https://getorbitly.app.
 */

const WEBSITE = "https://getorbitly.app";
const LUNAR_CYCLE_DAYS = 29.5;
const PHASE_ORDER = [
  "new moon",
  "waxing crescent",
  "first quarter",
  "waxing gibbous",
  "full moon",
  "waning gibbous",
  "last quarter",
  "waning crescent",
];
const PHASE_STRIP = [
  { illum: 0, waxing: true },
  { illum: 25, waxing: true },
  { illum: 50, waxing: true },
  { illum: 80, waxing: true },
  { illum: 100, waxing: true },
  { illum: 80, waxing: false },
  { illum: 50, waxing: false },
  { illum: 25, waxing: false },
];
const EVENT_LABELS = {
  meteor_shower: "meteor shower",
  solar_eclipse: "solar eclipse",
  lunar_eclipse: "lunar eclipse",
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const CRATERS = [
  [72, 74, 11],
  [124, 96, 8],
  [90, 124, 6],
  [136, 64, 4.5],
  [58, 108, 4],
  [110, 70, 3],
];
const ICONS = {
  spark: '<path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z" fill="currentColor"/>',
  full: '<circle cx="12" cy="12" r="8" fill="currentColor"/>',
  new: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  meteor: '<path d="M14 4l1.2 3.3L18.5 8.5l-3.3 1.2L14 13l-1.2-3.3L9.5 8.5l3.3-1.2z" fill="currentColor"/><path d="M3 20l7-7M6 21l5-5" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  meteor2: '<path d="M20 4l-8 8" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="9" cy="15" r="4" fill="currentColor"/>',
  aurora: '<path d="M3 18c3-8 5-8 8 0M9 18c3-10 5-10 8 0M13 18c2-6 4-6 7 0" fill="none" stroke="currentColor" stroke-width="2"/>',
  magnet: '<path d="M5 4h4v8a3 3 0 0 0 6 0V4h4v8a7 7 0 0 1-14 0z" fill="currentColor"/><path d="M5 4h4v3H5zm10 0h4v3h-4z" fill="#0006"/>',
  eclipse: '<circle cx="12" cy="12" r="8" fill="currentColor"/><circle cx="15" cy="10" r="6.5" fill="var(--oc-bg)" opacity="0.72"/>',
  calendar: '<path d="M5 4h14v17H5z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9l1.2 2.6 2.8.3-2.1 1.9.6 2.8L12 15.1l-2.5 1.5.6-2.8L8 11.9l2.8-.3z" fill="currentColor"/>',
};

function entitySpec(key, domain, translationKey, suffixes, label) {
  return { key, domain, translationKey, suffixes, label };
}

export const SPECS = {
  full_moon_tonight: entitySpec("full_moon_tonight", "binary_sensor", "full_moon_tonight", ["_full_moon_tonight", "_full_moon_today"], "Full moon tonight"),
  new_moon_tonight: entitySpec("new_moon_tonight", "binary_sensor", "new_moon_tonight", ["_new_moon_tonight"], "New moon tonight"),
  sky_event_tonight: entitySpec("sky_event_tonight", "binary_sensor", "sky_event_tonight", ["_sky_event_tonight"], "Sky event tonight"),
  geomagnetic_storm: entitySpec("geomagnetic_storm", "binary_sensor", "geomagnetic_storm", ["_geomagnetic_storm_active", "_geomagnetic_storm"], "Geomagnetic storm"),
  moon_phase: entitySpec("moon_phase", "sensor", "moon_phase", ["_moon_phase"], "Moon phase"),
  moon_illumination: entitySpec("moon_illumination", "sensor", "moon_illumination", ["_moon_illumination"], "Moon illumination"),
  moon_age: entitySpec("moon_age", "sensor", "moon_age", ["_moon_age"], "Moon age"),
  next_full_moon: entitySpec("next_full_moon", "sensor", "next_full_moon", ["_next_full_moon"], "Next full moon"),
  next_new_moon: entitySpec("next_new_moon", "sensor", "next_new_moon", ["_next_new_moon"], "Next new moon"),
  aurora_kp_index: entitySpec("aurora_kp_index", "sensor", "aurora_kp_index", ["_aurora_kp_index"], "Aurora Kp index"),
  people_in_space: entitySpec("people_in_space", "sensor", "people_in_space", ["_people_in_space"], "People in space"),
  iss_altitude: entitySpec("iss_altitude", "sensor", "iss_altitude", ["_iss_altitude"], "ISS altitude"),
  tiangong_altitude: entitySpec("tiangong_altitude", "sensor", "tiangong_altitude", ["_tiangong_altitude"], "Tiangong altitude"),
  hubble_altitude: entitySpec("hubble_altitude", "sensor", "hubble_altitude", ["_hubble_altitude"], "Hubble altitude"),
  starlink_satellites: entitySpec("starlink_satellites", "sensor", "starlink_satellites", ["_starlink_satellites"], "Starlink satellites"),
  total_satellites: entitySpec("total_satellites", "sensor", "total_satellites", ["_total_satellites_in_orbit", "_total_satellites"], "Total satellites"),
  next_sky_event: entitySpec("next_sky_event", "sensor", "next_sky_event", ["_next_sky_event"], "Next sky event"),
  next_meteor_shower: entitySpec("next_meteor_shower", "sensor", "next_meteor_shower", ["_next_meteor_shower"], "Next meteor shower"),
  next_eclipse: entitySpec("next_eclipse", "sensor", "next_eclipse", ["_next_eclipse"], "Next eclipse"),
  sky_event: entitySpec("sky_event", "event", "sky_event", ["_sky_event"], "Sky event"),
};

const TONIGHT_KEYS = ["full_moon_tonight", "new_moon_tonight", "sky_event_tonight", "geomagnetic_storm", "next_sky_event", "moon_phase", "moon_illumination", "sky_event"];
const MOON_KEYS = ["moon_phase", "moon_illumination", "moon_age", "next_full_moon", "next_new_moon"];
const SPACE_KEYS = ["aurora_kp_index", "geomagnetic_storm"];
const SKY_KEYS = ["next_sky_event", "next_meteor_shower", "next_eclipse", "sky_event"];
const NEAR_KEYS = ["people_in_space", "iss_altitude", "tiangong_altitude", "hubble_altitude", "starlink_satellites", "total_satellites"];
const HISTORY_KEYS = ["moon_illumination", "aurora_kp_index", "iss_altitude", "tiangong_altitude", "hubble_altitude"];

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function trimNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || Math.abs(number) < 0.005) return "0";
  return number.toFixed(2).replace(/\.?0+$/, "");
}

export function isBlankState(state) {
  return state == null || state === "" || state === "unavailable" || state === "unknown" || state === "none";
}

export function asNumber(state) {
  if (typeof state === "number") return Number.isFinite(state) ? state : null;
  if (isBlankState(state)) return null;
  const value = Number(state);
  return Number.isFinite(value) ? value : null;
}

export function binaryOn(state) {
  if (state === "on") return true;
  if (state === "off") return false;
  return null;
}

export function timeZoneOf(hass) {
  const zone = hass?.config?.time_zone || hass?.locale?.time_zone;
  if (typeof zone !== "string" || !zone) return "UTC";
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: zone }).format(new Date());
    return zone;
  } catch (_error) {
    return "UTC";
  }
}

export function ymdInZone(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function calendarDaysUntil(iso, now = new Date(), timeZone = "UTC") {
  if (iso == null || iso === "" || isBlankState(iso)) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const today = Date.parse(`${ymdInZone(now, timeZone)}T00:00:00Z`);
  const target = Date.parse(`${ymdInZone(date, timeZone)}T00:00:00Z`);
  if (!Number.isFinite(today) || !Number.isFinite(target)) return null;
  return Math.round((target - today) / 86400000);
}

export function formatCalendarDate(iso, { year = true, long = false } = {}) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? "").trim());
  if (!match) return null;
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null;
  const month = long ? MONTHS_LONG[monthIndex] : MONTHS[monthIndex];
  return year ? `${day} ${month} ${match[1]}` : `${day} ${month}`;
}

export function formatTimestamp(iso, timeZone = "UTC") {
  if (iso == null || iso === "" || isBlankState(iso)) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const day = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone,
  }).format(date).replaceAll("\u202f", " ");
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(date).replaceAll("\u202f", "");
  return `${day}, ${time}`;
}

export function inDaysLabel(days) {
  if (days == null || days === "" || !Number.isFinite(Number(days))) return null;
  const count = Math.round(Number(days));
  if (count === 0) return "today";
  if (count === 1) return "in 1 day";
  if (count === -1) return "1 day ago";
  if (count < 0) return `${Math.abs(count)} days ago`;
  return `in ${count} days`;
}

export function formatPercent(value) {
  const number = asNumber(value);
  if (number == null) return null;
  return `${Math.round(number)}%`;
}

export function formatDays(value, digits = 1) {
  const number = asNumber(value);
  if (number == null) return null;
  return `${number.toFixed(digits)} days`;
}

export function formatKp(value) {
  const number = asNumber(value);
  if (number == null) return null;
  return (Math.round(number * 10) / 10).toFixed(1);
}

export function formatCount(value) {
  const number = asNumber(value);
  if (number == null) return null;
  return Math.round(number).toLocaleString("en-US");
}

export function formatAltitude(value) {
  const number = asNumber(value);
  if (number == null) return null;
  return `${Math.round(number)} km`;
}

export function periodLabel(hours) {
  const count = Number(hours);
  if (!Number.isFinite(count)) return "7 days";
  if (count % 24 === 0) {
    const days = count / 24;
    return days === 1 ? "1 day" : `${days} days`;
  }
  return count === 1 ? "1 hour" : `${count} hours`;
}

export function isWaxingPhase(name) {
  const text = String(name || "").trim().toLowerCase();
  if (!text) return true;
  if (text.includes("wan") || text.includes("last") || text.includes("third")) return false;
  return true;
}

export function phaseIndex(name) {
  const text = String(name || "").trim().toLowerCase();
  if (text === "third quarter") return 6;
  return PHASE_ORDER.indexOf(text);
}

export function moonLitGeometry(illuminationPercent, waxing, cx, cy, radius) {
  const illumination = Number(illuminationPercent);
  if (!Number.isFinite(illumination)) return { kind: "unknown" };
  const fraction = clamp(illumination / 100, 0, 1);
  if (fraction <= 0.004) return { kind: "new" };
  if (fraction >= 0.996) return { kind: "full" };
  const rx = Math.abs(1 - 2 * fraction) * radius;
  const top = cy - radius;
  const bottom = cy + radius;
  const sweepOuter = waxing ? 1 : 0;
  const gibbous = fraction > 0.5;
  const sweepInner = waxing ? (gibbous ? 1 : 0) : (gibbous ? 0 : 1);
  const d = `M${trimNumber(cx)},${trimNumber(top)} A${trimNumber(radius)},${trimNumber(radius)} 0 0 ${sweepOuter} ${trimNumber(cx)},${trimNumber(bottom)} A${trimNumber(rx)},${trimNumber(radius)} 0 0 ${sweepInner} ${trimNumber(cx)},${trimNumber(top)} Z`;
  return { kind: "partial", d };
}

export function kpSegmentColor(index) {
  if (index <= 3) return "#00ff88";
  if (index === 4) return "#ffaa00";
  return "#ff4444";
}

export function kpActiveIndex(kp) {
  const value = asNumber(kp);
  if (value == null) return null;
  if (value >= 9) return 8;
  return Math.floor(clamp(value, 0, 9));
}

export function kpLevel(kp, stormOn) {
  const value = asNumber(kp);
  if (stormOn === true || (value != null && value >= 5)) return { key: "storm", label: "Storm" };
  if (value == null) return { key: "missing", label: "unavailable" };
  if (value >= 4) return { key: "unsettled", label: "Unsettled" };
  return { key: "quiet", label: "Quiet" };
}

export function tonightSummary(flags) {
  const known = flags.filter((flag) => flag.known);
  const active = known.filter((flag) => flag.on);
  if (!known.length || (!active.length && known.length < flags.length)) {
    return {
      tone: "missing",
      headline: "unavailable",
      detail: known.length ? "Some Orbitly entities are not available" : "Orbitly entities are not available",
    };
  }
  if (!active.length) {
    return {
      tone: "quiet",
      headline: "Quiet skies tonight",
      detail: "No full moon, new moon, sky event or geomagnetic storm flagged",
    };
  }
  if (active.length === 1) return { tone: "active", headline: active[0].headline, detail: "" };
  return { tone: "active", headline: "Tonight", detail: active.map((flag) => flag.headline).join(" · ") };
}

export function preferEntity(hass, ids) {
  if (!ids.length) return null;
  const score = (id) => {
    const state = hass?.states?.[id]?.state;
    let value = 0;
    if (state && !isBlankState(state)) value += 10;
    if (id.includes("space_orbitly_")) value += 1;
    return value;
  };
  return ids.slice().sort((a, b) => score(b) - score(a) || a.localeCompare(b))[0];
}

export function resolveEntityId(hass, spec, override) {
  if (typeof override === "string" && override.trim()) return override.trim();
  const registry = hass?.entities ? Object.values(hass.entities) : [];
  const disabled = new Set(
    registry.filter((entry) => entry?.disabled_by && entry.entity_id).map((entry) => entry.entity_id),
  );
  const fromRegistry = registry
    .filter((entry) => {
      if (!entry || entry.disabled_by) return false;
      if (entry.platform !== "orbitly") return false;
      if (spec.translationKey && entry.translation_key !== spec.translationKey) return false;
      if (spec.domain && !String(entry.entity_id || "").startsWith(`${spec.domain}.`)) return false;
      return Boolean(entry.entity_id);
    })
    .map((entry) => entry.entity_id);
  if (fromRegistry.length) return preferEntity(hass, fromRegistry);
  const suffixes = spec.suffixes || [];
  const fromStates = Object.keys(hass?.states || {}).filter((id) => {
    if (disabled.has(id)) return false;
    if (spec.domain && !id.startsWith(`${spec.domain}.`)) return false;
    return suffixes.some((suffix) => id.endsWith(suffix));
  });
  return preferEntity(hass, fromStates);
}

export function resolveAll(hass, specs, overrides) {
  const map = overrides && typeof overrides === "object" ? overrides : {};
  return specs.map((spec) => ({
    ...spec,
    entityId: resolveEntityId(hass, spec, map[spec.key]),
  }));
}

export function readEntity(hass, entityId) {
  const state = entityId ? hass?.states?.[entityId] : null;
  if (!state) {
    return { entityId: entityId || null, missing: true, state: "unavailable", attributes: {}, blank: true };
  }
  return {
    entityId,
    missing: false,
    state: state.state,
    attributes: state.attributes || {},
    blank: isBlankState(state.state),
  };
}

function attr(entity, key) {
  const value = entity?.attributes?.[key];
  if (value == null || value === "") return null;
  return value;
}

function indexResolved(hass, resolved) {
  const map = {};
  for (const spec of resolved) map[spec.key] = readEntity(hass, spec.entityId);
  return map;
}

export function normalizeConfig(config, { hours = false } = {}) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new Error("Card configuration should be an object");
  }
  const entities = config.entities && typeof config.entities === "object" && !Array.isArray(config.entities)
    ? config.entities
    : {};
  const normalized = {
    title: typeof config.title === "string" ? config.title : "",
    showHeader: config.show_header !== false && config.showHeader !== false,
    entities,
  };
  if (hours) {
    const raw = Number(config.hours_to_show ?? config.hoursToShow ?? 168);
    normalized.hoursToShow = Number.isFinite(raw) ? Math.min(2160, Math.max(1, raw)) : 168;
  }
  return normalized;
}

export function editorFields(specs, showHours) {
  const fields = [
    { name: "title", type: "text", label: "Title" },
    { name: "show_header", type: "checkbox", label: "Show header" },
  ];
  if (showHours) fields.push({ name: "hours_to_show", type: "number", label: "Hours to show" });
  for (const spec of specs) {
    fields.push({ name: spec.key, type: "entity", label: spec.label, domain: spec.domain });
  }
  return fields;
}

function displayName(entity) {
  const named = attr(entity, "name");
  if (named) return String(named);
  if (!entity.blank) return String(entity.state);
  return "unavailable";
}

function moonWhen(iso, days, timeZone) {
  const when = iso ? formatTimestamp(iso, timeZone) : null;
  const left = inDaysLabel(days);
  if (when && left) return `${when} · ${left}`;
  return when || left || "unavailable";
}

export function buildTonightModel(ctx) {
  const map = indexResolved(ctx.hass, ctx.resolved);
  const zone = timeZoneOf(ctx.hass);
  const skyName = attr(map.next_sky_event, "name")
    || (!map.next_sky_event.blank ? map.next_sky_event.state : null)
    || attr(map.sky_event, "name");
  const flags = [
    { entity: map.full_moon_tonight, label: "Full moon tonight", icon: "full", headline: "Full moon tonight", storm: false },
    { entity: map.new_moon_tonight, label: "New moon tonight", icon: "new", headline: "New moon tonight", storm: false },
    { entity: map.sky_event_tonight, label: "Sky event tonight", icon: "meteor", headline: skyName ? `${skyName} tonight` : "Sky event tonight", storm: false },
    { entity: map.geomagnetic_storm, label: "Geomagnetic storm", icon: "aurora", headline: "Geomagnetic storm active", storm: true },
  ].map((flag) => {
    const on = binaryOn(flag.entity.state);
    return {
      label: flag.label,
      icon: flag.icon,
      headline: flag.headline,
      storm: flag.storm,
      known: on !== null,
      on: on === true,
      value: on === null ? "unavailable" : on ? "On" : "Off",
    };
  });
  const summary = tonightSummary(flags);
  const skyDate = formatCalendarDate(attr(map.next_sky_event, "date"), { year: false });
  const skyBits = [
    !map.next_sky_event.blank ? map.next_sky_event.state : attr(map.next_sky_event, "name"),
    skyDate,
    inDaysLabel(attr(map.next_sky_event, "days_from_today")),
  ].filter(Boolean);
  const phaseName = !map.moon_phase.blank ? map.moon_phase.state : null;
  const percent = formatPercent(map.moon_illumination.state);
  const moonBits = [phaseName, percent ? `${percent} lit` : null].filter(Boolean);
  return {
    kind: "tonight",
    title: ctx.config.title.trim() || "☾ Tonight",
    meta: "almost live",
    showHeader: ctx.config.showHeader,
    tone: summary.tone,
    headline: summary.headline,
    detail: summary.detail,
    flags,
    rows: [
      { label: "Next sky event", value: skyBits.length ? skyBits.join(" · ") : "unavailable", tone: "cyan" },
      { label: "Moon tonight", value: moonBits.length ? moonBits.join(" · ") : "unavailable", tone: "moon" },
    ],
    zone,
  };
}

export function buildMoonModel(ctx) {
  const map = indexResolved(ctx.hass, ctx.resolved);
  const zone = timeZoneOf(ctx.hass);
  const now = ctx.now || new Date();
  const phaseName = !map.moon_phase.blank ? String(map.moon_phase.state) : null;
  const illumination = asNumber(map.moon_illumination.state);
  const age = asNumber(map.moon_age.state);
  const fullIso = !map.next_full_moon.blank ? map.next_full_moon.state : null;
  const newIso = !map.next_new_moon.blank ? map.next_new_moon.state : null;
  const fullDays = asNumber(attr(map.next_full_moon, "days_until"));
  const cycle = age == null ? null : clamp((age / LUNAR_CYCLE_DAYS) * 100, 0, 100);
  return {
    kind: "moon",
    title: ctx.config.title.trim() || "🌙 Moon phase",
    meta: "almost live",
    showHeader: ctx.config.showHeader,
    phaseName: phaseName || "unavailable",
    illumination,
    waxing: isWaxingPhase(phaseName),
    illuminationText: illumination == null ? "unavailable" : formatPercent(illumination),
    ageText: age == null ? "unavailable" : formatDays(age, 1),
    cycleText: age == null ? "unavailable" : `Day ${age.toFixed(1)} of ${LUNAR_CYCLE_DAYS}`,
    cyclePercent: cycle,
    activePhase: phaseIndex(phaseName),
    rows: [
      { label: "Next full moon", value: moonWhen(fullIso, fullDays ?? calendarDaysUntil(fullIso, now, zone), zone), tone: "moon" },
      { label: "Next new moon", value: moonWhen(newIso, calendarDaysUntil(newIso, now, zone), zone), tone: "moon" },
      { label: "Moon age", value: age == null ? "unavailable" : formatDays(age, 1), tone: "" },
    ],
  };
}

export function buildSpaceWeatherModel(ctx) {
  const map = indexResolved(ctx.hass, ctx.resolved);
  const kp = asNumber(map.aurora_kp_index.state);
  const storm = binaryOn(map.geomagnetic_storm.state);
  const level = kpLevel(kp, storm === true);
  return {
    kind: "space",
    title: ctx.config.title.trim() || "🌌 Aurora & space weather",
    meta: "almost live",
    showHeader: ctx.config.showHeader,
    kp,
    kpText: kp == null ? "unavailable" : formatKp(kp),
    level: level.label,
    levelKey: level.key,
    pill: storm === true ? "Storm" : storm === false ? "No storm" : "unavailable",
    pillKey: storm === true ? "storm" : storm === false ? "quiet" : "missing",
    stormText: storm === true ? "Active" : storm === false ? "Not active" : "unavailable",
    stormOn: storm === true,
  };
}

function eventKindLabel(kind) {
  if (!kind) return "";
  return EVENT_LABELS[kind] || String(kind).replaceAll("_", " ");
}

function eclipseDetail(description) {
  if (!description) return "";
  if (/^visible from/i.test(String(description))) return String(description);
  return `Visible from: ${description}`;
}

function skyLine(entity, prefix) {
  const missing = entity.missing || (entity.blank && !attr(entity, "name"));
  const date = formatCalendarDate(attr(entity, "date"), { year: true });
  const pill = missing ? "" : (inDaysLabel(attr(entity, "days_from_today")) || "");
  let line = "unavailable";
  if (!missing) {
    if (prefix) line = date ? `${prefix} · ${date}` : prefix;
    else line = [date, eventKindLabel(attr(entity, "event_type"))].filter(Boolean).join(" · ");
  }
  return {
    title: missing && !prefix ? "unavailable" : displayName(entity),
    pill,
    line,
    sub: missing ? "" : (attr(entity, "description") || ""),
    missing,
  };
}

export function buildSkyModel(ctx) {
  const map = indexResolved(ctx.hass, ctx.resolved);
  const next = skyLine(map.next_sky_event);
  const meteor = skyLine(map.next_meteor_shower, "Next meteor shower");
  const eclipse = skyLine(map.next_eclipse, "Next eclipse");
  const alertName = attr(map.sky_event, "name");
  return {
    kind: "sky",
    title: ctx.config.title.trim() || "🌠 Meteor showers & eclipses",
    meta: "almost live",
    showHeader: ctx.config.showHeader,
    events: [
      {
        icon: "meteor",
        iconClass: "",
        title: next.missing ? "Next sky event: unavailable" : `Next sky event: ${next.title}`,
        pill: next.pill,
        pillTone: "cyan",
        line: next.line,
        sub: next.sub || "",
      },
      {
        icon: "meteor2",
        iconClass: "",
        title: meteor.missing ? "unavailable" : meteor.title,
        pill: meteor.pill,
        pillTone: "cyan",
        line: meteor.line,
        sub: meteor.sub || "",
      },
      {
        icon: "eclipse",
        iconClass: "moon",
        title: eclipse.missing ? "unavailable" : eclipse.title,
        pill: eclipse.pill,
        pillTone: "moon",
        line: eclipse.line,
        sub: eclipse.missing ? "" : eclipseDetail(eclipse.sub),
      },
      {
        icon: "calendar",
        iconClass: "",
        title: alertName ? `Last sky event alert: ${alertName}` : "Last sky event alert",
        pill: "",
        pillTone: "",
        line: formatCalendarDate(attr(map.sky_event, "date"), { year: true, long: true }) || "unavailable",
        sub: attr(map.sky_event, "description") || "",
      },
    ],
  };
}

export function buildNearEarthModel(ctx) {
  const map = indexResolved(ctx.hass, ctx.resolved);
  const station = (key, name, color) => ({
    name,
    color,
    value: formatAltitude(map[key].state) || "unavailable",
  });
  const people = asNumber(map.people_in_space.state);
  const issCrew = asNumber(attr(map.people_in_space, "iss_crew"));
  const occupancy = attr(map.people_in_space, "craft_occupancy");
  const crew = occupancy && typeof occupancy === "object" && !Array.isArray(occupancy)
    ? Object.entries(occupancy).map(([name, count]) => ({
      name: String(name),
      value: formatCount(count) || String(count),
    }))
    : [];
  return {
    kind: "near",
    title: ctx.config.title.trim() || "🛰 Near Earth",
    meta: "almost live",
    showHeader: ctx.config.showHeader,
    stations: [
      station("iss_altitude", "ISS", "var(--oc-cyan, #00d4ff)"),
      station("tiangong_altitude", "Tiangong", "var(--oc-moon, #f0e68c)"),
      station("hubble_altitude", "Hubble", "var(--oc-text, #c8dff0)"),
    ],
    starlink: formatCount(map.starlink_satellites.state) || "unavailable",
    total: formatCount(map.total_satellites.state) || "unavailable",
    people: people == null ? "unavailable" : formatCount(people),
    crew,
    issNote: issCrew == null ? "" : `★ aboard the ISS · ${formatCount(issCrew)} crew`,
  };
}

export function parseHistorySeries(payload, entityId) {
  const rows = payload?.[entityId];
  if (!Array.isArray(rows)) return [];
  const points = [];
  for (const row of rows) {
    if (!row) continue;
    let state;
    let when;
    if (Array.isArray(row)) {
      state = row[0];
      when = row[2] ?? row[1];
    } else {
      state = row.s ?? row.state;
      when = row.lu ?? row.lc ?? row.last_updated ?? row.last_changed;
    }
    const value = Number(state);
    let time = NaN;
    if (typeof when === "number") time = when < 1e12 ? when * 1000 : when;
    else if (typeof when === "string") time = Date.parse(when);
    if (Number.isFinite(value) && Number.isFinite(time)) points.push({ t: time, v: value });
  }
  points.sort((a, b) => a.t - b.t);
  return points;
}

export function clipSeries(points, start, end) {
  const sorted = (points || [])
    .filter((point) => Number.isFinite(point?.t) && Number.isFinite(point?.v))
    .slice()
    .sort((a, b) => a.t - b.t);
  let carry = null;
  const inside = [];
  for (const point of sorted) {
    if (point.t < start) carry = point;
    else if (point.t <= end) inside.push(point);
  }
  if (carry) inside.unshift({ t: start, v: carry.v });
  if (inside.length && inside[inside.length - 1].t < end) {
    inside.push({ t: end, v: inside[inside.length - 1].v });
  }
  return inside;
}

export function historyStepPath(points, xOf, yOf) {
  if (!points.length) return "";
  let path = `M${xOf(points[0].t).toFixed(1)},${yOf(points[0].v).toFixed(1)}`;
  for (let index = 1; index < points.length; index += 1) {
    path += ` H${xOf(points[index].t).toFixed(1)} V${yOf(points[index].v).toFixed(1)}`;
  }
  return path;
}

export function niceTicks(min, max, count = 4) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  if (lo === hi) {
    const pad = Math.abs(lo) >= 100 ? Math.abs(lo) * 0.05 : 1;
    return niceTicks(lo - pad, hi + pad, count);
  }
  const target = (hi - lo) / Math.max(1, count - 1);
  const pow = 10 ** Math.floor(Math.log10(target));
  const scaled = target / pow;
  const step = (scaled >= 7 ? 10 : scaled >= 3 ? 5 : scaled >= 1.5 ? 2 : 1) * pow;
  const start = Math.floor(lo / step) * step;
  const end = Math.ceil((hi - step * 1e-6) / step) * step;
  const ticks = [];
  for (let value = start; value <= end + step * 0.001; value += step) {
    ticks.push(Math.round(value * 1000) / 1000);
    if (ticks.length > 8) break;
  }
  return ticks.length >= 2 ? ticks : [lo, hi];
}

function formatTick(value) {
  const rounded = Math.round(value * 10) / 10;
  if (Math.abs(rounded - Math.round(rounded)) < 0.05) return String(Math.round(rounded));
  return String(rounded);
}

export function dayTicks(start, end, timeZone) {
  const span = end - start;
  const steps = span > 2 * 86400000 ? 7 : 6;
  const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone });
  const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone });
  const ticks = [];
  for (let index = 0; index < steps; index += 1) {
    const t = span > 2 * 86400000
      ? start + (span * (index + 0.5)) / steps
      : start + (span * index) / Math.max(1, steps - 1);
    const date = new Date(t);
    ticks.push({
      t,
      label: span > 2 * 86400000 ? weekday.format(date) : clock.format(date).replaceAll("\u202f", ""),
    });
  }
  return ticks;
}

export function chartSvg(series, { start, end, timeZone = "UTC", width = 800, height = 230 } = {}) {
  const clipped = (series || []).map((item) => ({
    ...item,
    points: clipSeries(item.points || [], start, end),
  }));
  const values = clipped.flatMap((item) => item.points.map((point) => point.v));
  if (!values.length || !(end > start)) return "";
  const ticks = niceTicks(Math.min(...values), Math.max(...values), 4);
  const domainMin = ticks[0];
  const domainMax = ticks[ticks.length - 1];
  const domain = domainMax - domainMin || 1;
  const pad = { l: 44, r: 28, t: 16, b: 36 };
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const xOf = (t) => pad.l + ((t - start) / (end - start)) * innerW;
  const yOf = (v) => pad.t + (1 - (v - domainMin) / domain) * innerH;
  const parts = [];
  for (const tick of ticks) {
    const y = yOf(tick);
    parts.push(`<line x1="${pad.l}" y1="${y.toFixed(1)}" x2="${width - pad.r}" y2="${y.toFixed(1)}" class="grid"/>`);
    parts.push(`<text x="${pad.l - 8}" y="${y.toFixed(1)}" class="ytick" text-anchor="end" dominant-baseline="middle">${escapeHtml(formatTick(tick))}</text>`);
  }
  for (const tick of dayTicks(start, end, timeZone)) {
    const x = xOf(tick.t);
    parts.push(`<line x1="${x.toFixed(1)}" y1="${pad.t}" x2="${x.toFixed(1)}" y2="${(height - pad.b).toFixed(1)}" class="grid"/>`);
    parts.push(`<text x="${x.toFixed(1)}" y="${height - 12}" class="xtick" text-anchor="middle">${escapeHtml(tick.label)}</text>`);
  }
  for (const item of clipped) {
    const path = historyStepPath(item.points, xOf, yOf);
    if (!path) continue;
    parts.push(`<path d="${path}" fill="none" stroke="${item.color}" stroke-width="2"/>`);
  }
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img">${parts.join("")}</svg>`;
}

function historySeries(spec, name, color, history) {
  const entityId = spec?.entityId || null;
  const points = entityId && history && !history.missing ? parseHistorySeries(history, entityId) : [];
  return { name, color, points, missing: !entityId };
}

export function buildHistoryModel(ctx) {
  const map = {};
  for (const spec of ctx.resolved) map[spec.key] = spec;
  const hours = ctx.config.hoursToShow || 168;
  const now = ctx.now || new Date();
  const end = now.getTime();
  return {
    kind: "history",
    title: ctx.config.title.trim() || "📈 History",
    meta: periodLabel(hours),
    showHeader: ctx.config.showHeader,
    ready: Boolean(ctx.historyReady),
    error: Boolean(ctx.historyError),
    start: end - hours * 3600000,
    end,
    timeZone: timeZoneOf(ctx.hass),
    blocks: [
      {
        title: `Moon illumination (${periodLabel(hours)})`,
        series: [historySeries(map.moon_illumination, "Moon lit", "var(--oc-cyan, #00d4ff)", ctx.history)],
      },
      {
        title: `Aurora Kp index (${periodLabel(hours)})`,
        series: [historySeries(map.aurora_kp_index, "Kp", "var(--oc-green, #00ff88)", ctx.history)],
      },
      {
        title: `Orbital altitudes (${periodLabel(hours)})`,
        series: [
          historySeries(map.iss_altitude, "ISS", "var(--oc-cyan, #00d4ff)", ctx.history),
          historySeries(map.tiangong_altitude, "Tiangong", "var(--oc-moon, #f0e68c)", ctx.history),
          historySeries(map.hubble_altitude, "Hubble", "var(--oc-text, #c8dff0)", ctx.history),
        ],
      },
    ],
  };
}

function icon(name) {
  return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}

function craterMarkup(opacity) {
  return CRATERS.map(([x, y, radius]) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="#c8b56a" opacity="${opacity}"/>`).join("");
}

export function moonSvg(illumination, waxing, uid) {
  const geom = moonLitGeometry(illumination, waxing, 100, 100, 78);
  const clip = geom.kind === "partial"
    ? `<clipPath id="${uid}-clip"><path d="${geom.d}"/></clipPath>`
    : geom.kind === "full"
      ? `<clipPath id="${uid}-clip"><circle cx="100" cy="100" r="78"/></clipPath>`
      : "";
  const lit = geom.kind === "new" || geom.kind === "unknown"
    ? ""
    : `<g clip-path="url(#${uid}-clip)"><circle cx="100" cy="100" r="78" fill="url(#${uid}-lit)"/>${craterMarkup(0.38)}</g>`;
  return `<svg viewBox="0 0 200 200" aria-hidden="true">
    <defs>
      <radialGradient id="${uid}-dark" cx="38%" cy="36%" r="70%">
        <stop offset="0%" stop-color="#1a3d62"/><stop offset="100%" stop-color="#071018"/>
      </radialGradient>
      <radialGradient id="${uid}-lit" cx="32%" cy="32%" r="75%">
        <stop offset="0%" stop-color="#fff7d2"/><stop offset="55%" stop-color="#f0e68c"/><stop offset="100%" stop-color="#c2b15c"/>
      </radialGradient>
      ${clip}
    </defs>
    <circle cx="100" cy="100" r="86" fill="none" stroke="var(--oc-moon, #f0e68c)" stroke-opacity="0.18" stroke-width="8"/>
    <circle cx="100" cy="100" r="78" fill="url(#${uid}-dark)"/>
    ${craterMarkup(0.16)}
    ${lit}
    <circle cx="100" cy="100" r="78" fill="none" stroke="var(--oc-moon, #f0e68c)" stroke-opacity="0.45" stroke-width="1.2"/>
  </svg>`;
}

export function phaseIconSvg(illumination, waxing, active) {
  const geom = moonLitGeometry(illumination, waxing, 12, 12, 11);
  const lit = geom.kind === "full"
    ? '<circle cx="12" cy="12" r="11" fill="var(--oc-moon, #f0e68c)"/>'
    : geom.kind === "partial"
      ? `<path d="${geom.d}" fill="var(--oc-moon, #f0e68c)"/>`
      : "";
  const ring = active
    ? '<circle cx="12" cy="12" r="11.2" fill="none" stroke="var(--oc-cyan, #00d4ff)" stroke-width="1.5"/>'
    : "";
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="var(--oc-track, #0d2a4a)"/>${lit}${ring}</svg>`;
}

function arcPath(cx, cy, radius, start, end) {
  const p0x = cx + radius * Math.cos(start);
  const p0y = cy + radius * Math.sin(start);
  const p1x = cx + radius * Math.cos(end);
  const p1y = cy + radius * Math.sin(end);
  const large = end - start > Math.PI ? 1 : 0;
  return `M${p0x.toFixed(1)},${p0y.toFixed(1)} A${radius},${radius} 0 ${large} 1 ${p1x.toFixed(1)},${p1y.toFixed(1)}`;
}

export function kpRingSvg(kp) {
  const cx = 75;
  const cy = 75;
  const radius = 60;
  const start = (150 * Math.PI) / 180;
  const sweep = (240 * Math.PI) / 180;
  const gap = 0.055;
  const active = kpActiveIndex(kp);
  let markup = "";
  for (let index = 0; index < 9; index += 1) {
    const a0 = start + (sweep * index) / 9 + gap;
    const a1 = start + (sweep * (index + 1)) / 9 - gap;
    const mid = (a0 + a1) / 2;
    const labelRadius = radius - 16;
    const opacity = active === index ? "1" : "0.35";
    markup += `<path d="${arcPath(cx, cy, radius, a0, a1)}" stroke="${kpSegmentColor(index)}" stroke-opacity="${opacity}" stroke-width="12" fill="none" stroke-linecap="round"/>`;
    markup += `<text x="${(cx + labelRadius * Math.cos(mid)).toFixed(1)}" y="${(cy + labelRadius * Math.sin(mid)).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="9" fill="var(--oc-muted, #7aa8cc)" font-family="system-ui, sans-serif">${index}</text>`;
  }
  if (kp != null && Number.isFinite(Number(kp))) {
    const angle = start + sweep * (clamp(Number(kp), 0, 9) / 9);
    markup += `<circle cx="${(cx + radius * Math.cos(angle)).toFixed(1)}" cy="${(cy + radius * Math.sin(angle)).toFixed(1)}" r="5" fill="var(--oc-text, #c8dff0)" stroke="var(--oc-bg, #030a1a)" stroke-width="2"/>`;
  }
  return `<svg viewBox="0 0 150 150" aria-hidden="true">${markup}</svg>`;
}

const ORBIT_SVG = `<svg class="orbits" viewBox="0 0 360 150" aria-hidden="true">
  <defs><radialGradient id="orbitly-earth" cx="40%" cy="40%"><stop offset="0" stop-color="#3b82c4"/><stop offset="1" stop-color="#0b2a4f"/></radialGradient></defs>
  <ellipse cx="180" cy="75" rx="150" ry="52" fill="none" stroke="var(--oc-border, #0d2a4a)" stroke-width="1.2"/>
  <ellipse cx="180" cy="75" rx="120" ry="42" fill="none" stroke="#1d4e78" stroke-width="1" stroke-dasharray="3 4" transform="rotate(-12 180 75)"/>
  <ellipse cx="180" cy="75" rx="165" ry="30" fill="none" stroke="#12365c" stroke-width="1" transform="rotate(14 180 75)"/>
  <circle cx="180" cy="75" r="30" fill="url(#orbitly-earth)"/>
  <circle cx="180" cy="75" r="30" fill="none" stroke="var(--oc-cyan, #00d4ff)" stroke-opacity="0.5"/>
  <circle cx="62" cy="60" r="3.5" fill="var(--oc-moon, #f0e68c)"/>
  <circle cx="300" cy="95" r="3.5" fill="var(--oc-cyan, #00d4ff)"/>
  <circle cx="232" cy="30" r="3" fill="var(--oc-text, #c8dff0)"/>
  <circle cx="120" cy="112" r="1.8" fill="var(--oc-muted, #7aa8cc)"/>
  <circle cx="262" cy="52" r="1.8" fill="var(--oc-muted, #7aa8cc)"/>
  <circle cx="90" cy="92" r="1.8" fill="var(--oc-muted, #7aa8cc)"/>
  <circle cx="210" cy="124" r="1.8" fill="var(--oc-muted, #7aa8cc)"/>
</svg>`;

function headHtml(model) {
  if (!model.showHeader) return "";
  return `<div class="oc-head"><span class="title">${escapeHtml(model.title)}</span><span class="meta">${escapeHtml(model.meta)}</span></div>`;
}

function rowsHtml(rows) {
  if (!rows?.length) return "";
  return `<div class="rows">${rows.map((row) => `<span class="k">${escapeHtml(row.label)}</span><span class="v ${row.tone || ""}">${escapeHtml(row.value)}</span>`).join("")}</div>`;
}

function websiteLink() {
  return `<a href="${WEBSITE}" target="_blank" rel="noopener noreferrer">getorbitly.app</a>`;
}

export function renderCard(model) {
  return `${headHtml(model)}${renderBody(model)}`;
}

function renderBody(model) {
  switch (model.kind) {
    case "tonight":
      return renderTonight(model);
    case "moon":
      return renderMoon(model);
    case "space":
      return renderSpace(model);
    case "sky":
      return renderSky(model);
    case "near":
      return renderNear(model);
    case "history":
      return renderHistory(model);
    default:
      return "";
  }
}

function renderTonight(model) {
  const flags = model.flags.map((flag) => {
    const classes = ["flag", flag.on ? "on" : "", flag.storm && flag.on ? "storm" : ""].filter(Boolean).join(" ");
    return `<div class="${classes}">${icon(flag.icon)}<span class="name">${escapeHtml(flag.label)}</span><span class="fs">${escapeHtml(flag.value)}</span></div>`;
  }).join("");
  const detail = model.detail ? `<div class="sub">${escapeHtml(model.detail)}</div>` : "";
  return `<div class="hero ${model.tone}"><div class="spark">${icon("spark")}</div><div><div class="big">${escapeHtml(model.headline)}</div>${detail}</div></div><div class="flags">${flags}</div>${rowsHtml(model.rows)}<div class="note">Almost live night-sky data · ${websiteLink()}</div>`;
}

function renderMoon(model) {
  const width = model.cyclePercent == null ? "0" : model.cyclePercent.toFixed(1);
  const strip = PHASE_STRIP.map((phase, index) => phaseIconSvg(phase.illum, phase.waxing, index === model.activePhase)).join("");
  return `<div class="moon-hero"><div class="moon-stage" role="img" aria-label="${escapeHtml(model.phaseName)}">${moonSvg(model.illumination, model.waxing, "hero")}</div><div class="moon-illum">${escapeHtml(model.illuminationText)}</div><div class="moon-illum-label">Illuminated</div><div class="moon-phase">${escapeHtml(model.phaseName)}</div></div><div class="cycle"><div class="cycle-head"><span>Lunar cycle</span><span class="num">${escapeHtml(model.cycleText)}</span></div><div class="cycle-track"><div class="cycle-fill" style="width:${width}%"></div></div><div class="phase-strip">${strip}</div></div>${rowsHtml(model.rows)}`;
}

function renderSpace(model) {
  const bars = Array.from({ length: 9 }, (_, index) => `<span style="background:${kpSegmentColor(index)}"></span>`).join("");
  return `<div class="kp-wrap"><div class="kp-ring" role="img" aria-label="Kp index ${escapeHtml(model.kpText)}">${kpRingSvg(model.kp)}<div class="kp-center"><div class="kv">${escapeHtml(model.kpText)}</div><div class="kl">KP INDEX</div></div></div><div class="kp-side"><div class="lvl ${model.levelKey}">${escapeHtml(model.level)}</div><div class="txt">Kp runs from 0 to 9.<br>A geomagnetic storm starts at Kp 5.</div><div class="pill-row"><span class="pill ${model.pillKey}">${escapeHtml(model.pill)}</span></div></div></div><div class="kp-scale">${bars}</div><div class="kp-scale-labels"><span>Quiet</span><span>Unsettled</span><span>Storm</span></div><div class="sw-storm">${icon("magnet")}<span>Geomagnetic storm</span><span class="state">${escapeHtml(model.stormText)}</span></div>`;
}

function renderSky(model) {
  return model.events.map((event) => {
    const pill = event.pill ? `<span class="pill ${event.pillTone}">${escapeHtml(event.pill)}</span>` : "";
    const sub = event.sub ? `<div class="evs">${escapeHtml(event.sub)}</div>` : "";
    return `<div class="ev"><div class="evi ${event.iconClass}">${icon(event.icon)}</div><div class="evt"><div class="evn"><span class="name">${escapeHtml(event.title)}</span>${pill}</div><div class="evd">${escapeHtml(event.line)}</div>${sub}</div></div>`;
  }).join("");
}

function renderNear(model) {
  const stations = model.stations.map((row) => `<tr><td><span class="dot" style="background:${row.color}"></span>${escapeHtml(row.name)}</td><td class="r">${escapeHtml(row.value)}</td></tr>`).join("");
  const crew = model.crew.map((row) => `<tr><td>${escapeHtml(row.name)}</td><td class="r">${escapeHtml(row.value)}</td></tr>`).join("");
  const note = model.issNote ? `<div class="iss-note">${escapeHtml(model.issNote)}</div>` : "";
  return `${ORBIT_SVG}<table class="ne-table"><tr><th>Stations &amp; telescopes</th><th class="r">Altitude</th></tr>${stations}</table><div class="ne-sub"><span>Satellites</span></div><table class="ne-table"><tr><td><span class="dot" style="background:var(--oc-text, #c8dff0)"></span>Starlink</td><td class="r">${escapeHtml(model.starlink)}</td></tr></table><div class="ne-sub"><span>Total in orbit</span><span class="v">${escapeHtml(model.total)}</span></div><div class="ne-sub"><span>People in space</span><span class="v">${escapeHtml(model.people)}</span></div><table class="ne-table">${crew}</table>${note}`;
}

function renderHistory(model) {
  const foot = `<div class="foot">Data provided by <b>Orbitly</b> · ${websiteLink()} · <span>almost live</span></div>`;
  if (!model.ready) return `<p class="empty">Loading history...</p>`;
  if (model.error) return `<p class="empty">History could not be loaded.</p>${foot}`;
  const blocks = model.blocks.map((block) => {
    const svg = chartSvg(block.series, { start: model.start, end: model.end, timeZone: model.timeZone });
    const missing = block.series.every((series) => series.missing);
    const body = svg
      ? `${svg}<div class="legend">${block.series.filter((series) => series.points.length).map((series) => `<span><i style="background:${series.color}"></i>${escapeHtml(series.name)}</span>`).join("")}</div>`
      : `<p class="empty">${missing ? "unavailable" : "No history for this period yet."}</p>`;
    return `<div class="oh-block"><div class="htitle">${escapeHtml(block.title)}</div>${body}</div>`;
  }).join("");
  return `${blocks}${foot}`;
}

const CARD_CSS = `
:host {
  --oc-bg: var(--orbitly-card-background, var(--ha-card-background, #071526));
  --oc-border: var(--orbitly-border, var(--ha-card-border-color, #0d2a4a));
  --oc-text: var(--orbitly-text, var(--primary-text-color, #c8dff0));
  --oc-muted: var(--orbitly-muted, var(--secondary-text-color, #7aa8cc));
  --oc-cyan: var(--orbitly-glow, #00d4ff);
  --oc-moon: var(--orbitly-moon, #f0e68c);
  --oc-green: var(--orbitly-quiet, #00ff88);
  --oc-amber: var(--orbitly-unsettled, #ffaa00);
  --oc-red: var(--orbitly-storm, #ff4444);
  --oc-track: #0d2a4a;
  --oc-track: color-mix(in srgb, var(--oc-muted) 28%, var(--oc-bg));
  display: block;
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  height: auto;
  min-width: 0;
  overflow: visible;
  overflow-wrap: anywhere;
  background: var(--oc-bg);
  color: var(--oc-text);
  border: 1px solid var(--oc-border);
  border-radius: var(--ha-card-border-radius, 12px);
  padding: 14px 16px 16px;
  font-family: var(--ha-font-family-body, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif);
  line-height: 1.35;
  container-type: inline-size;
}
:host *, :host *::before, :host *::after { box-sizing: border-box; }
.oc-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 12px; font-family: "Courier New", Courier, monospace; font-size: 15px; }
.oc-head .title { min-width: 0; overflow-wrap: anywhere; }
.oc-head .meta { color: var(--oc-muted); font-size: 11px; letter-spacing: 0.04em; white-space: nowrap; }
a { color: var(--oc-cyan); text-decoration: none; }
a:hover { text-decoration: underline; }
.num, .kv, .big, .moon-illum, .moon-phase, .lvl, .rows .v, .flag .fs, .pill, td.r, th.r, .ne-sub .v { font-family: "Courier New", Courier, monospace; }
.hero { display: flex; gap: 12px; align-items: flex-start; margin: 0 0 14px; }
.spark { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; flex: none; background: color-mix(in srgb, var(--oc-cyan) 16%, transparent); color: var(--oc-cyan); }
.hero.missing .spark { color: var(--oc-muted); background: transparent; }
.ic { width: 22px; height: 22px; display: block; }
.big { font-size: 22px; line-height: 1.2; }
.sub, .note, .txt, .evd, .iss-note, .empty { color: var(--oc-muted); }
.sub { margin-top: 4px; font-size: 13px; }
.note { margin-top: 12px; font-size: 11px; }
.flags { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.flag { min-width: 0; display: flex; flex-direction: column; gap: 6px; padding: 10px; border-radius: 10px; border: 1px solid var(--oc-border); background: color-mix(in srgb, var(--oc-border) 55%, transparent); }
.flag .name { font-size: 13px; line-height: 1.25; overflow-wrap: anywhere; }
.flag .ic, .flag .fs { color: var(--oc-muted); }
.flag.on .ic, .flag.on .fs { color: var(--oc-cyan); }
.flag.on.storm .ic, .flag.on.storm .fs { color: var(--oc-red); }
.flag .fs { font-size: 12px; }
.rows { display: grid; grid-template-columns: minmax(0, max-content) minmax(0, 1fr); column-gap: 16px; row-gap: 8px; align-items: baseline; margin-top: 14px; }
.rows .k { color: var(--oc-muted); font-size: 13px; }
.rows .v { text-align: right; font-size: 14px; overflow-wrap: anywhere; }
.rows .v.cyan { color: var(--oc-cyan); }
.rows .v.moon { color: var(--oc-moon); }
.moon-hero { display: grid; grid-template-columns: 168px minmax(0, 1fr); gap: 4px 18px; align-items: center; }
.moon-stage { grid-row: 1 / span 3; width: 168px; }
.moon-stage svg, .kp-ring svg { width: 100%; height: auto; display: block; }
.orbits { width: 100%; max-width: min(560px, 100%); height: auto; display: block; margin: 0 auto 4px; }
.chart { width: 100%; max-width: 100%; height: auto; display: block; }
.moon-illum { font-size: 42px; line-height: 1; color: var(--oc-moon); }
.moon-illum-label { color: var(--oc-muted); font-size: 13px; }
.moon-phase { font-size: 20px; }
.cycle { margin-top: 14px; }
.cycle-head, .ne-sub, .kp-scale-labels { display: flex; justify-content: space-between; gap: 8px; }
.cycle-head { color: var(--oc-muted); font-size: 13px; flex-wrap: wrap; row-gap: 2px; }
.cycle-head .num { color: var(--oc-text); margin-left: auto; overflow-wrap: anywhere; }
.cycle-track { margin-top: 6px; height: 8px; border-radius: 99px; background: var(--oc-track); overflow: hidden; }
.cycle-fill { height: 100%; border-radius: 99px; background: linear-gradient(90deg, var(--oc-moon), var(--oc-cyan)); }
.phase-strip { display: flex; justify-content: space-between; gap: 6px; margin-top: 10px; max-width: 520px; }
.phase-strip svg { width: 28px; height: 28px; flex: 0 0 auto; }
.kp-wrap { display: grid; grid-template-columns: minmax(180px, 240px) minmax(0, 1fr); gap: 8px 18px; align-items: center; }
.kp-ring { position: relative; }
.kp-center { position: absolute; inset: 28% 24% 36%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; pointer-events: none; }
.kv { font-size: 28px; line-height: 1; }
.kl { margin-top: 4px; font-size: 11px; letter-spacing: 0.14em; color: var(--oc-muted); }
.lvl { font-size: 28px; line-height: 1.1; }
.lvl.storm { color: var(--oc-red); }
.lvl.unsettled { color: var(--oc-amber); }
.lvl.quiet { color: var(--oc-green); }
.txt { font-size: 13px; margin-top: 6px; }
.pill-row { margin-top: 10px; }
.pill { display: inline-flex; border-radius: 999px; padding: 2px 8px; font-size: 11px; border: 1px solid currentColor; white-space: nowrap; }
.pill.quiet { color: var(--oc-green); }
.pill.unsettled { color: var(--oc-amber); }
.pill.storm { color: var(--oc-red); }
.pill.cyan { color: var(--oc-cyan); }
.pill.moon { color: var(--oc-moon); }
.pill.missing { color: var(--oc-muted); }
.kp-scale { display: grid; grid-template-columns: repeat(9, 1fr); gap: 4px; margin-top: 12px; }
.kp-scale span { height: 8px; border-radius: 2px; opacity: 0.9; }
.kp-scale-labels { margin-top: 4px; color: var(--oc-muted); font-size: 11px; }
.sw-storm { display: flex; align-items: center; gap: 8px; margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--oc-border); }
.sw-storm .state { margin-left: auto; color: var(--oc-muted); font-family: "Courier New", Courier, monospace; }
.ev { display: flex; gap: 12px; align-items: flex-start; padding: 10px 0; border-bottom: 1px solid var(--oc-border); }
.ev:last-child { border-bottom: 0; }
.evi { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; flex: none; background: var(--oc-track); color: var(--oc-cyan); }
.evi.moon { color: var(--oc-moon); }
.evi .ic { width: 20px; height: 20px; }
.evt { min-width: 0; flex: 1; }
.evn { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; align-items: flex-start; }
.evn .name { font-size: 15px; min-width: 0; overflow-wrap: anywhere; }
.evd, .evs { font-size: 13px; margin-top: 2px; }
.evs { color: var(--oc-text); }
table { width: 100%; border-collapse: collapse; }
th, td { padding: 7px 0; border-bottom: 1px solid var(--oc-border); text-align: left; font-weight: 500; overflow-wrap: anywhere; }
th { color: var(--oc-muted); font-size: 12px; }
td.r, th.r { text-align: right; }
.dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; margin-right: 8px; }
.ne-sub { margin-top: 12px; color: var(--oc-muted); font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; align-items: baseline; }
.ne-sub .v { color: var(--oc-text); letter-spacing: 0; text-transform: none; font-size: 18px; }
.iss-note { margin-top: 8px; font-size: 12px; }
.htitle { margin: 10px 0 2px; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--oc-muted); }
.grid { stroke: var(--oc-border); stroke-width: 1; }
.ytick, .xtick { fill: var(--oc-muted); font-size: 11px; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
.legend { display: flex; flex-wrap: wrap; gap: 12px; font-size: 12px; color: var(--oc-muted); margin: 2px 0 8px; }
.legend i { display: inline-block; width: 14px; height: 3px; border-radius: 2px; margin-right: 6px; vertical-align: middle; }
.empty { font-size: 13px; padding: 8px 0; }
.foot { text-align: center; font-size: 11px; color: var(--oc-muted); border-top: 1px solid var(--oc-border); padding-top: 10px; margin-top: 8px; }
.foot b { color: var(--oc-text); font-weight: 600; }
@container (max-width: 560px) {
  .flags { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .moon-hero, .kp-wrap, .rows { grid-template-columns: 1fr; }
  .moon-stage { grid-row: auto; margin: 0 auto; }
  .moon-illum, .moon-phase, .moon-illum-label, .rows .v { text-align: center; }
  .rows .v { text-align: left; }
  .big { font-size: 18px; }
  .kv { font-size: 28px; }
}
@media (max-width: 560px) {
  .flags { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .moon-hero, .kp-wrap, .rows { grid-template-columns: 1fr; }
  .moon-stage { grid-row: auto; margin: 0 auto; }
  .moon-illum, .moon-phase, .moon-illum-label { text-align: center; }
  .rows .v { text-align: left; }
  .big { font-size: 18px; }
}
`;

const EDITOR_CSS = `
:host { display: block; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--primary-text-color, #c8dff0); }
.field, .check { display: flex; margin: 0 0 12px; font-size: 14px; }
.field { flex-direction: column; gap: 4px; }
.check { align-items: center; gap: 8px; }
input[type="text"], input[type="number"] {
  width: 100%; box-sizing: border-box; padding: 8px 10px; border-radius: 8px;
  border: 1px solid var(--divider-color, #0d2a4a);
  background: var(--card-background-color, #071526); color: inherit; font: inherit;
}
.hint { color: var(--secondary-text-color, #7aa8cc); font-size: 12px; margin: -4px 0 12px; }
`;

class OrbitlyCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._config = null;
    this._sig = "";
    this._history = null;
    this._historyKey = "";
    this._historyStamp = "";
    this._historyPending = "";
    this._historyError = false;
    this._historyLoadedAt = 0;
  }

  setConfig(config) {
    this._config = normalizeConfig(config, { hours: this.constructor.showHours });
    this._sig = "";
    this._renderIfReady();
  }

  set hass(hass) {
    this._hass = hass;
    this._renderIfReady();
    if (this.constructor.showHours) this._ensureHistory();
  }

  getCardSize() {
    return this.constructor.cardSize;
  }

  getGridOptions() {
    return { columns: "full", rows: "auto", min_columns: 6 };
  }

  static getStubConfig() {
    const config = { show_header: true };
    if (this.showHours) config.hours_to_show = 168;
    return config;
  }

  static getConfigElement() {
    const editor = document.createElement("orbitly-card-editor");
    editor.specs = this.entitySpecs;
    editor.showHours = Boolean(this.showHours);
    return editor;
  }

  connectedCallback() {
    this._renderIfReady();
    if (this.constructor.showHours) this._ensureHistory();
  }

  _resolved() {
    return resolveAll(this._hass, this.constructor.entitySpecs, this._config?.entities);
  }

  _signature() {
    const states = this._resolved().map((spec) => {
      const state = this._hass?.states?.[spec.entityId];
      return [spec.key, spec.entityId, state?.state, state?.attributes];
    });
    return JSON.stringify({
      title: this._config.title,
      show: this._config.showHeader,
      hours: this._config.hoursToShow || null,
      states,
      stamp: this._historyStamp,
      err: this._historyError,
      day: new Date().toISOString().slice(0, 10),
      zone: timeZoneOf(this._hass),
    });
  }

  _model() {
    return this.constructor.model({
      hass: this._hass,
      config: this._config,
      resolved: this._resolved(),
      now: new Date(),
      history: this._history,
      historyError: this._historyError,
      historyReady: Boolean(this._historyStamp),
    });
  }

  _renderIfReady() {
    if (!this._config || !this.shadowRoot) return;
    const signature = this._signature();
    if (signature === this._sig) return;
    this._sig = signature;
    const ready = !this.constructor.showHours || (this._historyStamp !== "" && this._historyStamp === this._historyKey);
    this.setAttribute("data-ready", ready ? "1" : "0");
    this.shadowRoot.innerHTML = `<style>${CARD_CSS}</style>${renderCard(this._model())}`;
  }

  _ensureHistory() {
    if (!this._config || !this._hass || !this.constructor.showHours) return;
    const ids = this._resolved().map((spec) => spec.entityId).filter(Boolean);
    const key = JSON.stringify({ ids, hours: this._config.hoursToShow });
    if (this._historyPending === key) return;
    const fresh = key === this._historyKey && this._historyStamp === key && Date.now() - this._historyLoadedAt < 15 * 60 * 1000;
    if (fresh) return;
    this._historyKey = key;
    this._historyPending = key;
    const hass = this._hass;
    const hours = this._config.hoursToShow;
    Promise.resolve()
      .then(async () => {
        if (!ids.length || typeof hass.callWS !== "function") return { missing: true };
        const end = new Date();
        const start = new Date(end.getTime() - hours * 3600000);
        return hass.callWS({
          type: "history/history_during_period",
          start_time: start.toISOString(),
          end_time: end.toISOString(),
          entity_ids: ids,
          significant_changes_only: false,
          minimal_response: true,
          no_attributes: true,
        });
      })
      .then((payload) => {
        if (this._historyKey !== key) return;
        this._history = payload;
        this._historyError = false;
      })
      .catch(() => {
        if (this._historyKey !== key) return;
        this._history = null;
        this._historyError = true;
      })
      .finally(() => {
        if (this._historyKey !== key) return;
        this._historyPending = "";
        this._historyStamp = key;
        this._historyLoadedAt = Date.now();
        this._renderIfReady();
      });
  }
}

function defineCard(options) {
  class Card extends OrbitlyCard {
    static entitySpecs = options.specs.map((key) => SPECS[key]);
    static defaultTitle = options.title;
    static kind = options.kind;
    static cardSize = options.size;
    static showHours = Boolean(options.hours);
    static model = options.model;
  }
  return Card;
}

const OrbitlyTonightCard = defineCard({ kind: "tonight", title: "☾ Tonight", size: 7, specs: TONIGHT_KEYS, model: buildTonightModel });
const OrbitlyMoonCard = defineCard({ kind: "moon", title: "🌙 Moon phase", size: 9, specs: MOON_KEYS, model: buildMoonModel });
const OrbitlySpaceWeatherCard = defineCard({ kind: "space", title: "🌌 Aurora & space weather", size: 8, specs: SPACE_KEYS, model: buildSpaceWeatherModel });
const OrbitlySkyEventsCard = defineCard({ kind: "sky", title: "🌠 Meteor showers & eclipses", size: 8, specs: SKY_KEYS, model: buildSkyModel });
const OrbitlyNearEarthCard = defineCard({ kind: "near", title: "🛰 Near Earth", size: 15, specs: NEAR_KEYS, model: buildNearEarthModel });
const OrbitlyHistoryCard = defineCard({ kind: "history", title: "📈 History", size: 18, specs: HISTORY_KEYS, hours: true, model: buildHistoryModel });

class OrbitlyCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.specs = [];
    this.showHours = false;
    this._config = {};
    this._built = false;
    this._entityInputs = new Map();
    this._lists = new Map();
  }

  setConfig(config) {
    this._config = config && typeof config === "object" ? config : {};
    if (!this._built) this._build();
    else if (!this.shadowRoot.activeElement) this._apply();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._built) this._fillLists();
  }

  _build() {
    const root = this.shadowRoot;
    root.innerHTML = `<style>${EDITOR_CSS}</style>`;
    const form = document.createElement("div");
    this._title = this._labeled(form, "Title", "text");
    this._header = document.createElement("input");
    this._header.type = "checkbox";
    const check = document.createElement("label");
    check.className = "check";
    check.append(this._header, document.createTextNode("Show header"));
    form.append(check);
    if (this.showHours) this._hours = this._labeled(form, "Hours to show", "number");
    const hint = document.createElement("div");
    hint.className = "hint";
    hint.textContent = "Leave an entity blank and the card uses the Orbitly entity from the registry.";
    form.append(hint);
    const seq = OrbitlyCardEditor._seq += 1;
    for (const spec of this.specs || []) {
      const input = this._labeled(form, spec.label, "text");
      input.setAttribute("placeholder", `${spec.domain}.…`);
      const listId = `orbitly-entities-${seq}-${spec.key}`;
      input.setAttribute("list", listId);
      const list = document.createElement("datalist");
      list.id = listId;
      form.append(list);
      this._entityInputs.set(spec.key, input);
      this._lists.set(spec.key, { domain: spec.domain, element: list });
    }
    const emit = () => this._emit();
    form.addEventListener("input", emit);
    form.addEventListener("change", emit);
    root.append(form);
    this._built = true;
    this._apply();
    this._fillLists();
  }

  _labeled(form, labelText, type) {
    const label = document.createElement("label");
    label.className = "field";
    label.append(document.createTextNode(labelText));
    const input = document.createElement("input");
    input.type = type;
    if (type === "number") input.min = "1";
    label.append(input);
    form.append(label);
    return input;
  }

  _apply() {
    const config = this._config || {};
    if (this._title) this._title.value = typeof config.title === "string" ? config.title : "";
    if (this._header) this._header.checked = config.show_header !== false;
    if (this._hours) this._hours.value = String(config.hours_to_show ?? 168);
    const entities = config.entities && typeof config.entities === "object" ? config.entities : {};
    for (const [key, input] of this._entityInputs) {
      input.value = typeof entities[key] === "string" ? entities[key] : "";
    }
  }

  _fillLists() {
    const ids = this._hass?.states ? Object.keys(this._hass.states).sort() : [];
    for (const [key, list] of this._lists) {
      const options = ids.filter((id) => id.startsWith(`${list.domain}.`));
      list.element.innerHTML = options.map((id) => `<option value="${escapeHtml(id)}"></option>`).join("");
    }
  }

  _emit() {
    const config = { show_header: Boolean(this._header?.checked) };
    const title = this._title?.value.trim();
    if (title) config.title = title;
    if (this._hours) {
      const hours = Number(this._hours.value);
      config.hours_to_show = Number.isFinite(hours) ? hours : 168;
    }
    const entities = {};
    for (const [key, input] of this._entityInputs) {
      if (input.value.trim()) entities[key] = input.value.trim();
    }
    if (Object.keys(entities).length) config.entities = entities;
    this.dispatchEvent(new CustomEvent("config-changed", {
      detail: { config },
      bubbles: true,
      composed: true,
    }));
  }
}

OrbitlyCardEditor._seq = 0;

export const CARD_TYPES = [
  ["orbitly-tonight-card", OrbitlyTonightCard, "Orbitly Tonight", "Flags for tonight, the next sky event, and the moon. Figures are almost live."],
  ["orbitly-moon-card", OrbitlyMoonCard, "Orbitly Moon", "Moon phase, illumination, and the next full and new moon. Figures are almost live."],
  ["orbitly-space-weather-card", OrbitlySpaceWeatherCard, "Orbitly Space Weather", "Aurora Kp index and the geomagnetic storm flag. Figures are almost live."],
  ["orbitly-sky-events-card", OrbitlySkyEventsCard, "Orbitly Sky Events", "Meteor showers, eclipses, and the latest sky-event alert. Figures are almost live."],
  ["orbitly-near-earth-card", OrbitlyNearEarthCard, "Orbitly Near Earth", "People in space, station altitudes, and satellite counts. Figures are almost live."],
  ["orbitly-history-card", OrbitlyHistoryCard, "Orbitly History", "Charts of moon illumination, Kp, and altitudes from Home Assistant history."],
];

export function registerOrbitlyCards(scope = globalThis) {
  const registry = scope.customElements;
  if (!registry || typeof registry.define !== "function") return;
  if (!registry.get("orbitly-card-editor")) registry.define("orbitly-card-editor", OrbitlyCardEditor);
  const target = scope.window || scope;
  const existing = Array.isArray(target.customCards) ? target.customCards : [];
  const seen = new Set(existing.map((entry) => entry && entry.type));
  for (const [type, cls, name, description] of CARD_TYPES) {
    if (!registry.get(type)) registry.define(type, cls);
    if (!seen.has(type)) {
      existing.push({
        type,
        name,
        description,
        preview: true,
        documentationURL: "https://github.com/jamieharwood/orbitly-ha-integration#lovelace-cards", // pragma: allowlist secret
      });
    }
  }
  target.customCards = existing;
}

registerOrbitlyCards();
