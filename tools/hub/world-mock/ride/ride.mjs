// Mock-up pictures of the ferry ride (tools/hub/world-mock/ride/ride.html), drawn by software like tools/hub/hall/cam.mjs.
//   node ride.mjs OUT_DIR W H "name=JS returning a view or {today: [...]}" ...   (QUERY=real=1 for today's My Path). Go through ride.sh: three browsers at most.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../.."), [dir, w, h, ...steps] = process.argv.slice(2);
const TYPES = { ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg" };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => server.listen(0, r)); fs.mkdirSync(dir, { recursive: true });
const dsf = +(process.env.DSF || 1), b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await (await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: dsf })).newPage(), errs = new Set();
p.on("pageerror", (e) => errs.add(e.message)); p.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/GPU stall|fonts\.g|ERR_|ReadPixels/.test(m.text())) errs.add(m.text().slice(0, 400)); if (m.type() === "log") console.log("page:", m.text().slice(0, 300)); });
const t0 = Date.now();
try {
    await p.goto("http://127.0.0.1:" + server.address().port + "/tools/hub/world-mock/ride/ride.html?" + (process.env.QUERY || ""));
    await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
    console.log("open", JSON.stringify(await p.evaluate(() => window.open3d())), ((Date.now() - t0) / 1000).toFixed(1) + "s");
    for (const s of steps) { const i = s.indexOf("="), n = s.slice(0, i), t1 = Date.now(); const r = await p.evaluate(async (src) => { const v = new Function("return (" + src + ")")(); return JSON.stringify(v.today ? await window.today(...v.today) : await window.shot(v)); }, s.slice(i + 1)).catch((e) => "FAILED " + e.message); await p.screenshot({ path: path.join(dir, n + ".jpg"), type: "jpeg", quality: 85 }); console.log(n, r, ((Date.now() - t1) / 1000).toFixed(1) + "s"); }
} catch (e) { errs.add(e.message.split("\n")[0]); }
if (errs.size) console.log("ERRORS", [...errs].slice(0, 8).join("\n  ")); await b.close(); server.close();
