// node shoot.mjs OUT_DIR [scale] [views...]: serves the repo root, opens map.html?view=..., saves map-*.jpg
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../.."), [dir, sc = "1", ...vs] = process.argv.slice(2);
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => server.listen(0, r)); fs.mkdirSync(dir, { recursive: true });
const NAMES = { today: "map-1-today", new: "map-2-new", journey: "map-3-journey", "7th": "map-4-7th" };
const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: +sc });
for (const v of vs.length ? vs : Object.keys(NAMES)) {
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${server.address().port}/tools/hub/world-mock/map/map.html?view=${v}`);
  await p.waitForFunction(() => document.body.classList.contains("ready"), null, { timeout: 30000 }).catch((e) => errs.push(e.message.split("\n")[0]));
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(dir, NAMES[v] + ".jpg"), type: "jpeg", quality: 88 });
  console.log(v, errs.length ? "ERRORS " + errs.join(" | ") : "ok"); await p.close();
}
await b.close(); server.close();
