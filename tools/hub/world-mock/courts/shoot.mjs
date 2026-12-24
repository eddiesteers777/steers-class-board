// Mock-up only: pictures of the four new places. node shoot.mjs OUT_DIR DPR tennis aerial ... ("name={json camera}" takes any other view)
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
import { SHOTS } from "./shots.js";
const { chromium } = createRequire(import.meta.url)("playwright"), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../.."), [dir, dpr, ...shots] = process.argv.slice(2);
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => server.listen(0, r)); fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: +dpr })).newPage(), errs = new Set(), t0 = Date.now(), say = (s) => console.log(s, Math.round((Date.now() - t0) / 1000) + "s");
p.on("pageerror", (e) => errs.add(e.message)); p.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/GPU stall|fonts\.g|ERR_/.test(m.text())) errs.add(m.text().slice(0, 700)); });
await p.goto("http://127.0.0.1:" + server.address().port + "/tools/hub/world-mock/courts/courts.html"); await p.waitForFunction(() => document.body.classList.contains("ready"), null, { timeout: 400000 }).catch((e) => errs.add(e.message.split("\n")[0])); say("built");
if (await p.evaluate(() => !!window.town)) for (const s of shots) {
    const [n, cam] = s.split(/=(.*)/s), [v, tags] = cam ? [JSON.parse(cam), []] : SHOTS[n];
    const tris = await p.evaluate(([v, t]) => window.place(v, t), [v, tags]).catch((e) => errs.add(s + ": " + e.message.slice(0, 400))); await p.screenshot({ path: path.join(dir, n + ".jpg"), type: "jpeg", quality: 90, timeout: 200000 }); say(n + " " + tris);
}
if (errs.size) console.log("ERRORS", [...errs].slice(0, 6).join("\n  ")); await b.close(); server.close();
