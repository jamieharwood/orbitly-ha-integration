/**
 * Sections and masonry layouts for the Orbitly cards.
 * `bug` locks each card to the old fixed row height Home Assistant uses.
 * `sections`, `masonry`, and `long` show the content-sized layout.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const FRONTEND = path.join(ROOT, "custom_components/orbitly/frontend/orbitly-cards.js");
const LOGO = path.join(ROOT, "custom_components/orbitly/brand/logo.png");
const OUT = "/opt/cursor/artifacts";
const PORT = 8771;
const MODE = process.argv[2] || "bug";

const STATES = [
  ["binary_sensor.space_orbitly_full_moon_tonight", "full_moon_tonight", "off", {}],
  ["binary_sensor.space_orbitly_new_moon_tonight", "new_moon_tonight", "off", {}],
  ["binary_sensor.space_orbitly_sky_event_tonight", "sky_event_tonight", "off", {}],
  ["binary_sensor.space_orbitly_geomagnetic_storm_active", "geomagnetic_storm", "off", {}],
  ["sensor.space_orbitly_moon_phase", "moon_phase", "First Quarter", {}],
  ["sensor.space_orbitly_moon_illumination", "moon_illumination", "50", {}],
  ["sensor.space_orbitly_moon_age", "moon_age", "8", {}],
  ["sensor.space_orbitly_next_full_moon", "next_full_moon", "2026-12-24T01:34:36+00:00", { days_until: 7 }],
  ["sensor.space_orbitly_next_new_moon", "next_new_moon", "2027-01-07T20:23:31+00:00", {}],
  ["sensor.space_orbitly_aurora_kp_index", "aurora_kp_index", "0", {}],
  ["sensor.space_orbitly_people_in_space", "people_in_space", "10", {
    iss_crew: 7,
    craft_occupancy: { "Crew-13 Dragon ★": 4, "Soyuz MS-29 ★": 3, "Shenzhou 24": 2, "Shenzhou 23": 1 },
  }],
  ["sensor.space_orbitly_iss_altitude", "iss_altitude", "424.14", {}],
  ["sensor.space_orbitly_tiangong_altitude", "tiangong_altitude", "396.43", {}],
  ["sensor.space_orbitly_hubble_altitude", "hubble_altitude", "475.08", {}],
  ["sensor.space_orbitly_starlink_satellites", "starlink_satellites", "12354", {}],
  ["sensor.space_orbitly_total_satellites", "total_satellites", "25751", {}],
  ["sensor.space_orbitly_next_sky_event", "next_sky_event", "Ursids", {
    name: "Ursids", date: "2026-12-22", event_type: "meteor_shower",
    description: "up to ~10/hr · Moon 94% lit (bright Moon)", days_from_today: 5,
  }],
  ["sensor.space_orbitly_next_meteor_shower", "next_meteor_shower", "Ursids", {
    name: "Ursids", date: "2026-12-22", event_type: "meteor_shower",
    description: "up to ~10/hr · Moon 94% lit (bright Moon)", days_from_today: 5,
  }],
  ["sensor.space_orbitly_next_eclipse", "next_eclipse", "Annular solar eclipse", {
    name: "Annular solar eclipse", date: "2027-02-06", event_type: "solar_eclipse",
    description: "South America, Atlantic, Africa (partial)", days_from_today: 51,
  }],
  ["event.space_orbitly_sky_event", "sky_event", "2026-12-14T00:08:04.595+00:00", {
    name: "Geminids", date: "2026-12-14", description: "up to ~150/hr · Moon 21% lit (dark skies)",
  }],
];

const LONG_STATES = STATES.map((row) => {
  const [id, key, value, attributes] = row;
  if (key === "moon_phase") return [id, key, "Waxing gibbous under a very long translated phase name", attributes];
  if (key === "next_sky_event" || key === "next_meteor_shower") {
    return [id, key, "Ursids of the far northern radiant with a very long translated name", {
      ...attributes,
      name: "Ursids of the far northern radiant with a very long translated name",
      description: "A long translated shower note that has to wrap inside a narrow section instead of running past the card edge",
    }];
  }
  if (key === "next_eclipse") {
    return [id, key, "Annular solar eclipse with a long translated visibility note", {
      ...attributes,
      name: "Annular solar eclipse with a long translated visibility note",
      description: "Visible from a very long translated list of places that must stay inside the card",
    }];
  }
  if (key === "people_in_space") {
    return [id, key, value, {
      iss_crew: 7,
      craft_occupancy: {
        "Crew-13 Dragon with a very long translated craft name ★": 4,
        "Soyuz MS-29 ★": 3,
      },
    }];
  }
  return row;
});

const CARDS = [
  ["orbitly-tonight-card", 1, "Tonight under a very long translated heading"],
  ["orbitly-moon-card", 1, "Moon phase with a long translated card title"],
  ["orbitly-space-weather-card", 1, "Aurora and space weather with a long translated title"],
  ["orbitly-sky-events-card", 1, "Meteor showers and eclipses with a long translated title"],
  ["orbitly-near-earth-card", 1, "Near Earth with a long translated title"],
  ["orbitly-history-card", 2, "History with a long translated title"],
];

function historyPayload() {
  const end = Date.now();
  const start = end - 7 * 86400000;
  const series = (fn) => Array.from({ length: 22 }, (_, index) => ({
    s: String(fn(index / 21)),
    lu: (start + ((end - start) * index) / 21) / 1000,
  }));
  return {
    "sensor.space_orbitly_moon_illumination": series((t) => (18 + t * 32).toFixed(1)),
    "sensor.space_orbitly_aurora_kp_index": series((t) => [0, 1.2, 2.4, 0.4, 1.8, 0.2][Math.floor(t * 21) % 6]),
    "sensor.space_orbitly_iss_altitude": series(() => "424"),
    "sensor.space_orbitly_tiangong_altitude": series(() => "396"),
    "sensor.space_orbitly_hubble_altitude": series(() => "475"),
  };
}

function page(mode) {
  const rows = mode === "long" ? LONG_STATES : STATES;
  const layout = mode === "bug" ? "bug" : mode === "masonry" ? "masonry" : "sections";
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    :root {
      --ha-card-background:#071526; --ha-card-border-color:#0d2a4a;
      --primary-text-color:#c8dff0; --secondary-text-color:#7aa8cc;
      --orbitly-card-background:#071526; --orbitly-border:#0d2a4a;
      --orbitly-text:#c8dff0; --orbitly-muted:#7aa8cc; --orbitly-glow:#00d4ff;
      --orbitly-moon:#f0e68c; --orbitly-quiet:#00ff88; --orbitly-unsettled:#ffaa00; --orbitly-storm:#ff4444;
      background:#030a1a; color:#c8dff0;
    }
    body { margin:0; background:#030a1a; }
    .view { box-sizing:border-box; padding:16px 32px 28px; }
    .banner { width:100%; max-height:72px; object-fit:contain; object-position:left center; display:block; margin-bottom:12px; }
    .sections { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px 32px; align-items:start; }
    .section { min-width:0; }
    .section.span-2 { grid-column:span 2; }
    .section.span-3 { grid-column:span 3; }
    .slot { min-width:0; }
    .slot.fit-rows {
      grid-column:1 / -1;
      min-height:0;
      height:calc((var(--row-size) * (56px + 8px)) - 8px);
      overflow:hidden;
    }
    .slot.fit-rows > * { height:100%; min-height:0; overflow:hidden; }
    .bug-grid { display:grid; grid-template-columns:repeat(12, minmax(0, 1fr)); grid-auto-rows:auto; row-gap:8px; }
    .masonry { column-count:3; column-gap:16px; }
    .masonry .slot { break-inside:avoid; display:inline-block; width:100%; margin:0 0 16px; }
    @media (max-width:600px) {
      .view { padding:8px; }
      .sections { grid-template-columns:1fr; gap:8px; }
      .section.span-2, .section.span-3 { grid-column:auto; }
      .masonry { column-count:1; }
    }
  </style></head><body>
  <div class="view" id="root"></div>
  <script type="module">
    import "/orbitly-cards.js";
    const mode = ${JSON.stringify(mode)};
    const layout = ${JSON.stringify(layout)};
    const rows = ${JSON.stringify(rows)};
    const cards = ${JSON.stringify(CARDS)};
    const states = {};
    const entities = {};
    for (const [id, key, value, attributes] of rows) {
      states[id] = { state: value, attributes };
      entities[id] = { entity_id: id, platform: "orbitly", translation_key: key, disabled_by: null };
    }
    const history = ${JSON.stringify(historyPayload())};
    const hass = {
      config: { time_zone: "UTC" },
      states, entities,
      callWS: async (message) => message.type === "history/history_during_period" ? history : {},
    };
    const root = document.getElementById("root");
    const banner = document.createElement("img");
    banner.className = "banner";
    banner.src = "/logo.png";
    banner.alt = "Orbitly";
    root.append(banner);
    const mount = document.createElement("div");
    mount.className = layout === "bug" ? "bug-grid" : layout === "masonry" ? "masonry" : "sections";
    root.append(mount);
    const elements = [];
    for (const [type, span, longTitle] of cards) {
      const el = document.createElement(type);
      el.dataset.shot = type;
      const slot = document.createElement("div");
      slot.className = layout === "sections" ? "section slot span-" + span : "slot";
      slot.append(el);
      mount.append(slot);
      const config = { show_header: true, hours_to_show: 168 };
      if (mode === "long") config.title = longTitle;
      el.setConfig(config);
      el.hass = hass;
      elements.push(el);
    }
    window.__ready = (async () => {
      if (banner && !banner.complete) {
        await new Promise((resolve) => { banner.onload = resolve; banner.onerror = resolve; });
      }
      const deadline = Date.now() + 5000;
      while (Date.now() < deadline) {
        if (elements.every((node) => node.getAttribute("data-ready") === "1")) break;
        await new Promise((resolve) => setTimeout(resolve, 40));
      }
      if (layout === "bug") {
        for (const el of elements) {
          const options = el.getGridOptions();
          const rows = typeof options.rows === "number" ? options.rows : 4;
          el.parentElement.classList.add("fit-rows");
          el.parentElement.style.setProperty("--row-size", String(rows));
        }
      }
      const problems = [];
      const visit = (node) => {
        if (node.nodeType !== 1) return;
        const style = getComputedStyle(node);
        if (style.display !== "inline" && node.scrollWidth > node.clientWidth + 4 && node.clientWidth > 0) {
          const tag = node.tagName.toLowerCase();
          if (!["svg", "path", "line", "text"].includes(tag)) {
            problems.push(tag + ":" + node.scrollWidth + ">" + node.clientWidth);
          }
        }
        if (node.shadowRoot) visit(node.shadowRoot);
        for (const child of node.children || []) visit(child);
      };
      if (layout !== "bug") visit(root);
      window.__overflow = problems.slice(0, 12);
      return elements.every((node) => node.getAttribute("data-ready") === "1");
    })();
  </script></body></html>`;
}

function startServer() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
    if (url.pathname === "/orbitly-cards.js") {
      res.setHeader("content-type", "text/javascript");
      fs.createReadStream(FRONTEND).pipe(res);
      return;
    }
    if (url.pathname === "/logo.png") {
      res.setHeader("content-type", "image/png");
      fs.createReadStream(LOGO).pipe(res);
      return;
    }
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end(page(url.searchParams.get("mode") || MODE));
  });
  return new Promise((resolve) => server.listen(PORT, "127.0.0.1", () => resolve(server)));
}

let debugPort = 9340;
const pending = new Map();
const events = new Map();
let nextId = 0;

function send(ws, method, params = {}) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout ${method}`)), 20000);
    pending.set(id, (message) => {
      clearTimeout(timer);
      if (message.error) reject(new Error(`${method}: ${JSON.stringify(message.error)}`));
      else resolve(message.result);
    });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

function waitFor(method) {
  return new Promise((resolve) => {
    const queue = events.get(method) || [];
    queue.push(resolve);
    events.set(method, queue);
  });
}

async function openChrome(url, width) {
  const port = debugPort++;
  const chrome = spawn("/usr/bin/google-chrome", [
    "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
    `--remote-debugging-port=${port}`, `--window-size=${width},900`,
    `--user-data-dir=/tmp/orbitly-grid-${port}`, "about:blank",
  ], { stdio: "ignore" });
  let version;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
      break;
    } catch (_error) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  if (!version) throw new Error("Chrome did not open a debugging port");
  const created = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, { method: "PUT" });
  const target = await created.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", reject);
  });
  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    }
    if (message.method && events.has(message.method)) {
      for (const resolve of events.get(message.method)) resolve(message.params);
      events.set(message.method, []);
    }
  });
  return { chrome, ws };
}

async function shoot(ws, width, file) {
  const metrics = { width, height: 900, deviceScaleFactor: 1, mobile: false, screenWidth: width, screenHeight: 900 };
  await send(ws, "Emulation.setDeviceMetricsOverride", metrics);
  const loaded = waitFor("Page.loadEventFired");
  await send(ws, "Page.reload", { ignoreCache: true });
  await loaded;
  await send(ws, "Emulation.setDeviceMetricsOverride", metrics);
  const ready = await send(ws, "Runtime.evaluate", {
    expression: `new Promise((resolve) => {
      const start = Date.now();
      const tick = () => {
        if (window.__ready) window.__ready.then((value) => resolve({ ok: value, overflow: window.__overflow || [] }));
        else if (Date.now() - start > 8000) resolve({ ok: false, overflow: [] });
        else setTimeout(tick, 40);
      };
      tick();
    })`,
    awaitPromise: true,
    returnByValue: true,
  });
  const value = ready.result?.value || {};
  if (value.ok !== true) throw new Error(`Cards were not ready at ${width}px`);
  if (MODE !== "bug" && value.overflow?.length) {
    throw new Error(`Horizontal overflow at ${width}px: ${value.overflow.join(", ")}`);
  }
  const layout = await send(ws, "Page.getLayoutMetrics");
  const content = layout.cssContentSize || layout.contentSize;
  const shot = await send(ws, "Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: content.width, height: content.height, scale: 1 },
  });
  fs.writeFileSync(path.join(OUT, file), Buffer.from(shot.data, "base64"));
  console.log(file, content.width, content.height, "overflow", value.overflow?.length || 0);
}

async function runPass(width, file) {
  const { chrome, ws } = await openChrome(`http://127.0.0.1:${PORT}/?mode=${MODE}`, width);
  try {
    await send(ws, "Page.enable");
    await send(ws, "Runtime.enable");
    await shoot(ws, width, file);
  } finally {
    ws.close();
    chrome.kill();
  }
}

const server = await startServer();
fs.mkdirSync(OUT, { recursive: true });
const prefix = MODE === "bug" ? "orbitly-bug" : `orbitly-${MODE}`;
try {
  await runPass(1440, `${prefix}-desktop.png`);
  await runPass(412, `${prefix}-phone.png`);
} finally {
  server.close();
}
