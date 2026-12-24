// Pictures of the Arcade Hall on its own (bench.html), a few at a time, drawn by software.
//   node tools/hub/hall/cam.mjs OUT_DIR WIDTH HEIGHT "name=script" "name=script" ...   -> OUT_DIR/name.png, and the hall's own numbers for each
// In scripts: h (the hall: h.place(x, z, yaw, pitch), h.visit(id), h.dive(id, cb), h.surface(xp), h.back(), h.info()), board, run(n, dt = .05) moves time on
// without drawing, visit(id) walks up and waits, settle() waits for whatever is moving. yaw to look from a to b: at(ax, az, bx, bz).
// QUERY="depth=0&pick=golf" sets the bench's own switches. JPG=1 saves small .jpg files.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../.."), [dir, w, h, ...steps] = process.argv.slice(2);
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml" };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => server.listen(0, r)); fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await (await b.newContext({ viewport: { width: +w, height: +h } })).newPage(), errs = new Set();
p.on("pageerror", (e) => errs.add(e.message)); p.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/GPU stall|fonts\.g|ERR_/.test(m.text())) errs.add(m.text().slice(0, 400)); });
await p.goto("http://127.0.0.1:" + server.address().port + "/tools/hub/world-mock/lobby/bench.html?" + (process.env.QUERY || "")); await Promise.race([new Promise((r) => p.once("pageerror", r)), p.waitForFunction(() => document.body.classList.contains("ready"), null, { timeout: 45000 }).catch((e) => errs.add(e.message.split("\n")[0]))]);
if (!errs.size || (await p.evaluate(() => !!window.h))) {
    await p.evaluate(() => { const h = window.h; window.run = (n = 1, dt = 0.05) => { for (let i = 0; i < n; i++) h.frame(0, dt, true); }; window.settle = () => { let g = 0; while ((h.busy || h.crossing || h.inside === "in" || h.inside === "out") && g++ < 400) h.frame(0, 0.05, true); run(8); }; window.visit = (id, how) => { h.visit(id, how); settle(); }; window.at = (ax, az, bx, bz) => Math.atan2(-(bx - ax), -(bz - az)); });
    console.log("opened", JSON.stringify(await p.evaluate(() => window.opened.at(-1))));
    for (const s of steps) { const i = s.indexOf("="), n = s.slice(0, i); const r = await p.evaluate(async (t) => { const h = window.h, v = await new Function("h", "return (async()=>{" + t + "})()")(h); h.frame(0, 0.016); return JSON.stringify([h.info(), v]); }, s.slice(i + 1)).catch((e) => "FAILED " + e.message); console.log(n, r); await p.screenshot(process.env.JPG ? { path: path.join(dir, n + ".jpg"), type: "jpeg", quality: 82 } : { path: path.join(dir, n + ".png") }); }
}
if (errs.size) console.log("ERRORS", [...errs].slice(0, 6).join("\n  ")); await b.close(); server.close();
