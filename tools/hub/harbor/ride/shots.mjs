// Pictures and numbers of My Path's side of the harbor (bench.html), drawn by software. Go through shots.sh: three browsers at most on this computer.
//   shots.sh OUT_DIR WIDTH HEIGHT "name=script" ...      in scripts: open3d, stand, go, over, snap, run, P (see bench.html). A name that starts with "-" takes no picture.
//   QUERY="cls=7th&lvl=2" goes to the bench; ROOT=/some/copy serves the site from there (the live files, to compare with); DPR=2.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"), HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = process.env.ROOT || path.resolve(HERE, "../../../.."), [dir, w, h, ...steps] = process.argv.slice(2);
const TYPES = { ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg" };
const server = http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname), f = u === "/bench.html" ? path.join(HERE, "bench.html") : path.join(ROOT, u); if ((!f.startsWith(ROOT) && !f.startsWith(HERE)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => server.listen(0, "127.0.0.1", r)); fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await (await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DPR || 1) })).newPage(), errs = new Set();
p.on("pageerror", (e) => errs.add(e.message)); p.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/GPU stall|fonts\.g|ERR_|ReadPixels/.test(m.text())) errs.add(m.text().slice(0, 500)); });
try {
    await p.goto("http://127.0.0.1:" + server.address().port + "/bench.html?" + (process.env.QUERY || "")); await p.waitForFunction(() => window.ready3d, null, { timeout: 60000 });
    for (const s of steps) { const i = s.indexOf("="), n = s.slice(0, i), t0 = Date.now(), r = await p.evaluate(async (src) => JSON.stringify(await new Function("return (async()=>{" + (/^\s*(return|const|let|await|for)\b/.test(src) || src.includes(";") ? src : "return " + src) + "})()")()), s.slice(i + 1)).catch((e) => "FAILED " + e.message.split("\n").slice(0, 3).join(" | ")); if (n[0] !== "-") await p.screenshot({ path: path.join(dir, n + ".jpg"), type: "jpeg", quality: 86 }); console.log(n, r, ((Date.now() - t0) / 1000).toFixed(1) + "s"); }
} catch (e) { errs.add(e.message.split("\n")[0]); }
if (errs.size) { console.log("ERRORS", [...errs].slice(0, 8).join("\n  ")); process.exitCode = 1; } await b.close(); server.close();
