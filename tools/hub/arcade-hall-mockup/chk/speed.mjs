import { createRequire } from "node:module"; import path from "node:path"; const { chromium } = createRequire(import.meta.url)("playwright");
const D = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await (await b.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
await p.addInitScript(() => { window.HALL_FORCE = true; window.HALL_MANUAL = true; }); await p.goto("file://" + D + "/local.html"); await p.waitForFunction(() => document.body.classList.contains("ready"), null, { timeout: 40000 });
console.log(JSON.stringify(await p.evaluate(async () => { const h = window.__hall, out = {}; let ts = 1000; const step = (dt, q) => { ts += dt * 1000; h.frame(ts, dt, q); };
  // worst place and direction for drawing, in every look
  for (const k of ["hall", "roof", "pier"]) { h.look(k); step(0.05); step(0.05); let w = { tris: 0, calls: 0 }; for (const [x, z] of [[0, 392], [-262, 380], [250, 392], [0, 0], [0, -300], [-120, 120]]) for (let a = 0; a < 8; a++) { h.place(x, z, a * Math.PI / 4); step(0.05); const i = h.info(); if (i.tris > w.tris) w = { ...w, tris: i.tris, at: [x, z, a] }; if (i.calls > w.calls) w.calls = i.calls; } out[k] = w; }
  h.look("hall"); h.place(0, 392, 0); step(0.05);
  // the page's own work per frame, with the drawing left out
  const cost = (n, f) => { const t = []; for (let i = 0; i < n; i++) { f && f(i); const s = performance.now(); step(1 / 60, true); t.push(performance.now() - s); } t.sort((a, b) => a - b); return { mid: +t[n >> 1].toFixed(2), p95: +t[Math.floor(n * 0.95)].toFixed(2), max: +t[n - 1].toFixed(1) }; };
  out.still = cost(400); h.walk(0, -200); out.walking = cost(400); h.visit("golf", { fast: true }); for (let i = 0; i < 40; i++) step(0.05, true); out.docked = cost(300); h.surface(18); out.tickets = cost(400); return out; })));
await b.close();
