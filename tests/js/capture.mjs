/**
 * Render each Orbitly card in headless Chrome against the sampled entity states.
 * History points are synthetic: the state summary has no history series.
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
const PORT = 8765;

const STATES = [
  ["binary_sensor.space_orbitly_full_moon_tonight", "full_moon_tonight", "off", {}],
  ["binary_sensor.space_orbitly_new_moon_tonight", "new_moon_tonight", "off", {}],
  ["binary_sensor.space_orbitly_sky_event_tonight", "sky_event_tonight", "off", {}],
  ["binary_sensor.space_orbitly_geomagnetic_storm_active", "geomagnetic_storm", "off", {}],
  ["sensor.space_orbitly_moon_phase", "moon_phase", "First Quarter", {}],
  ["sensor.space_orbitly_moon_illumination", "moon_illumination", "50", { unit_of_measurement: "%" }],
  ["sensor.space_orbitly_moon_age", "moon_age", "8", { unit_of_measurement: "d" }],
  ["sensor.space_orbitly_next_full_moon", "next_full_moon", "2026-12-24T01:34:36+00:00", { days_until: 7 }],
  ["sensor.space_orbitly_next_new_moon", "next_new_moon", "2027-01-07T20:23:31+00:00", {}],
  ["sensor.space_orbitly_aurora_kp_index", "aurora_kp_index", "0", {}],
  ["sensor.space_orbitly_people_in_space", "people_in_space", "10", {
    iss_crew: 7,
    craft_occupancy: {
      "Crew-13 Dragon ★": 4,
      "Soyuz MS-29 ★": 3,
      "Shenzhou 24": 2,
      "Shenzhou 23": 1,
    },
  }],
  ["sensor.space_orbitly_iss_altitude", "iss_altitude", "424.141772257224", { unit_of_measurement: "km" }],
  ["sensor.space_orbitly_tiangong_altitude", "tiangong_altitude", "396.431082522045", { unit_of_measurement: "km" }],
  ["sensor.space_orbitly_hubble_altitude", "hubble_altitude", "475.081645990965", { unit_of_measurement: "km" }],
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
    name: "Geminids", date: "2026-12-14",
    description: "up to ~150/hr · Moon 21% lit (dark skies)",
  }],
];

const CARDS = [
  "orbitly-tonight-card",
  "orbitly-moon-card",
  "orbitly-space-weather-card",
  "orbitly-sky-events-card",
  "orbitly-near-earth-card",
  "orbitly-history-card",
];

function historyPayload() {
  const end = Date.now();
  const start = end - 7 * 86400000;
  const point = (index, steps, value) => ({
    s: String(value),
    lu: (start + ((end - start) * index) / steps) / 1000,
  });
  const moon = [];
  const kp = [];
  const iss = [];
  const tiangong = [];
  const hubble = [];
  const steps = 42;
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    moon.push(point(index, steps, (18 + t * 32).toFixed(1)));
    const spike = [0, 0.3, 1.2, 2.4, 0.4, 1.6, 0.2, 2.1, 0.7, 0][index % 10];
    kp.push(point(index, steps, spike));
    iss.push(point(index, steps, (424 + Math.sin(t * 6) * 0.4).toFixed(2)));
    tiangong.push(point(index, steps, (396 + Math.cos(t * 4) * 0.3).toFixed(2)));
    hubble.push(point(index, steps, (475 + Math.sin(t * 3) * 0.2).toFixed(2)));
  }
  return {
    "sensor.space_orbitly_moon_illumination": moon,
    "sensor.space_orbitly_aurora_kp_index": kp,
    "sensor.space_orbitly_iss_altitude": iss,
    "sensor.space_orbitly_tiangong_altitude": tiangong,
    "sensor.space_orbitly_hubble_altitude": hubble,
  };
}

function page(mode) {
  const light = mode === "light";
  const vars = light
    ? `--ha-card-background:#f7fbfe;--ha-card-border-color:#c5d7e6;--primary-text-color:#0b1c33;--secondary-text-color:#3d5f7a;--orbitly-card-background:#f7fbfe;--orbitly-border:#c5d7e6;--orbitly-text:#0b1c33;--orbitly-muted:#3d5f7a;--orbitly-glow:#007ea8;--orbitly-moon:#8a6a12;--orbitly-quiet:#0c7a45;--orbitly-unsettled:#a15c00;--orbitly-storm:#c62828;background:#e7f1f8;color:#0b1c33;`
    : `--ha-card-background:#071526;--ha-card-border-color:#0d2a4a;--primary-text-color:#c8dff0;--secondary-text-color:#7aa8cc;--orbitly-card-background:#071526;--orbitly-border:#0d2a4a;--orbitly-text:#c8dff0;--orbitly-muted:#7aa8cc;--orbitly-glow:#00d4ff;--orbitly-moon:#f0e68c;--orbitly-quiet:#00ff88;--orbitly-unsettled:#ffaa00;--orbitly-storm:#ff4444;background:#030a1a;color:#c8dff0;`;
  const pageBg = light ? "#e7f1f8" : "#030a1a";
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    :root { ${vars} }
    body { margin:0; background:${pageBg}; font-family:system-ui,-apple-system,"Segoe UI",sans-serif; }
    .page { width:100%; max-width:880px; margin:0 auto; box-sizing:border-box; padding:16px 16px 28px; }
    @media (max-width: 640px) { .page { max-width:none; padding:10px 10px 20px; } }
    .banner { width:100%; display:block; border-radius:12px; }
    .badges { display:flex; flex-wrap:wrap; gap:8px; margin:12px 0 16px; }
    .badge { display:flex; align-items:center; gap:8px; background:var(--orbitly-card-background); border:1px solid var(--orbitly-border); border-radius:999px; padding:6px 12px; }
    .bn { color:var(--orbitly-muted); font-size:12px; }
    .bv { color:var(--orbitly-text); font-family:"Courier New",monospace; font-size:13px; }
    .stack { display:flex; flex-direction:column; gap:12px; }
  </style></head><body>
  <div class="page">
    <img class="banner" src="/logo.png" alt="Orbitly - Astronomical dashboard">
    <div class="badges">
      <div class="badge"><span class="bn">Moon</span><span class="bv">First Quarter</span></div>
      <div class="badge"><span class="bn">Lit</span><span class="bv">50%</span></div>
      <div class="badge"><span class="bn">Kp</span><span class="bv">0</span></div>
      <div class="badge"><span class="bn">Next event</span><span class="bv">Ursids</span></div>
      <div class="badge"><span class="bn">Storm</span><span class="bv">Off</span></div>
    </div>
    <div class="stack" id="cards"></div>
  </div>
  <script type="module">
    import "/orbitly-cards.js";
    const rows = ${JSON.stringify(STATES)};
    const states = {};
    const entities = {};
    for (const [id, key, value, attributes] of rows) {
      states[id] = { state: value, attributes };
      entities[id] = { entity_id: id, platform: "orbitly", translation_key: key, disabled_by: null };
    }
    const history = ${JSON.stringify(historyPayload())};
    const hass = {
      config: { time_zone: "UTC" },
      states,
      entities,
      callWS: async (message) => message.type === "history/history_during_period" ? history : {},
    };
    const root = document.getElementById("cards");
    for (const type of ${JSON.stringify(CARDS)}) {
      const el = document.createElement(type);
      el.dataset.shot = type.replace("orbitly-", "").replace("-card", "");
      root.append(el);
      el.setConfig({ show_header: true, hours_to_show: 168 });
      el.hass = hass;
    }
    window.__ready = (async () => {
      const banner = document.querySelector(".banner");
      if (banner && !banner.complete) await new Promise((resolve) => { banner.onload = resolve; banner.onerror = resolve; });
      const deadline = Date.now() + 5000;
      while (Date.now() < deadline) {
        const nodes = [...document.querySelectorAll("[data-shot]")];
        if (nodes.length === ${CARDS.length} && nodes.every((node) => node.getAttribute("data-ready") === "1")) return true;
        await new Promise((resolve) => setTimeout(resolve, 40));
      }
      return false;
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
    res.end(page(url.searchParams.get("mode") || "dark"));
  });
  return new Promise((resolve) => server.listen(PORT, "127.0.0.1", () => resolve(server)));
}

function send(ws, method, params = {}, events = null) {
  const id = send.nextId = (send.nextId || 0) + 1;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout ${method}`)), 20000);
    send.pending.set(id, (message) => {
      clearTimeout(timer);
      if (message.error) reject(new Error(`${method}: ${JSON.stringify(message.error)}`));
      else resolve(message.result);
    });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
send.pending = new Map();

let debugPort = 9333;

async function openChrome(url, width) {
  const port = debugPort;
  debugPort += 1;
  const chrome = spawn("/usr/bin/google-chrome", [
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    `--remote-debugging-port=${port}`,
    `--window-size=${width},900`,
    `--user-data-dir=/tmp/orbitly-chrome-${port}`,
    "about:blank",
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
    if (message.id && send.pending.has(message.id)) {
      send.pending.get(message.id)(message);
      send.pending.delete(message.id);
    }
    if (message.method && send.events.has(message.method)) {
      for (const resolve of send.events.get(message.method)) resolve(message.params);
      send.events.set(message.method, []);
    }
  });
  return { chrome, ws, target };
}
send.events = new Map();

function waitFor(method) {
  return new Promise((resolve) => {
    const queue = send.events.get(method) || [];
    queue.push(resolve);
    send.events.set(method, queue);
  });
}

async function shoot(ws, width, prefix) {
  const metrics = {
    width,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
    screenWidth: width,
    screenHeight: 900,
  };
  await send(ws, "Emulation.setDeviceMetricsOverride", metrics);
  const loaded = waitFor("Page.loadEventFired");
  await send(ws, "Page.reload", { ignoreCache: true });
  await loaded;
  await send(ws, "Emulation.setDeviceMetricsOverride", metrics);
  const widthCheck = await send(ws, "Runtime.evaluate", {
    expression: "window.innerWidth",
    returnByValue: true,
  });
  const innerWidth = widthCheck.result?.value;
  if (Math.abs(innerWidth - width) > 80) {
    throw new Error(`Expected viewport near ${width}, got ${innerWidth}`);
  }
  const ready = await send(ws, "Runtime.evaluate", {
    expression: `new Promise((resolve) => {
      const start = Date.now();
      const tick = () => {
        if (window.__ready) window.__ready.then((value) => resolve(value));
        else if (Date.now() - start > 8000) resolve(false);
        else setTimeout(tick, 40);
      };
      tick();
    })`,
    awaitPromise: true,
    returnByValue: true,
  });
  if (ready.result?.value !== true) {
    throw new Error(`Cards were not ready at ${width}px`);
  }
  const layout = await send(ws, "Page.getLayoutMetrics");
  const content = layout.cssContentSize || layout.contentSize;
  const full = await send(ws, "Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: content.width, height: content.height, scale: 1 },
  });
  fs.writeFileSync(path.join(OUT, `${prefix}-dashboard.png`), Buffer.from(full.data, "base64"));
  const rects = await send(ws, "Runtime.evaluate", {
    expression: `JSON.stringify([...document.querySelectorAll("[data-shot]")].map((el) => {
      const rect = el.getBoundingClientRect();
      return { id: el.dataset.shot, x: rect.x, y: rect.y + window.scrollY, width: rect.width, height: rect.height };
    }))`,
    returnByValue: true,
  });
  for (const rect of JSON.parse(rects.result.value)) {
    const shot = await send(ws, "Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: true,
      clip: {
        x: Math.max(0, rect.x),
        y: Math.max(0, rect.y),
        width: rect.width,
        height: rect.height,
        scale: 1,
      },
    });
    fs.writeFileSync(path.join(OUT, `${prefix}-${rect.id}.png`), Buffer.from(shot.data, "base64"));
  }
}

async function runPass(width, prefix, mode) {
  const { chrome, ws } = await openChrome(`http://127.0.0.1:${PORT}/?mode=${mode}`, width);
  try {
    await send(ws, "Page.enable");
    await send(ws, "Runtime.enable");
    await shoot(ws, width, prefix);
  } finally {
    ws.close();
    chrome.kill();
  }
}

const server = await startServer();
fs.mkdirSync(OUT, { recursive: true });
try {
  await runPass(1440, "orbitly-desktop", "dark");
  await runPass(400, "orbitly-phone", "dark");
  await runPass(1440, "orbitly-light", "light");
} finally {
  server.close();
}
console.log("wrote screenshots to", OUT);
