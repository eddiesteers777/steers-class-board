// Mock-up only: pictures of the town mock (town.html). node shoot.mjs OUT_DIR W H DPR "name=view[:state]" ...  state: closed | off. Saves OUT_DIR/name.jpg.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../.."), [dir, w, h, dpr, ...shots] = process.argv.slice(2);
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".webp": "image/webp" };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => server.listen(0, r)); fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await (await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 })).newPage(), errs = new Set();
p.on("pageerror", (e) => errs.add(e.message)); p.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/GPU stall|fonts\.g|ERR_/.test(m.text())) errs.add(m.text().slice(0, 600)); });
const t0 = Date.now(); await p.goto("http://127.0.0.1:" + server.address().port + "/tools/hub/world-mock/town/town.html?dpr=" + dpr);
await p.waitForFunction(() => document.body.classList.contains("ready"), null, { timeout: 280000 }).catch((e) => errs.add(e.message.split("\n")[0]));
console.log("built", await p.evaluate(() => window.built || window.failed), (Date.now() - t0) / 1000 + "s");
if (await p.evaluate(() => !!window.town)) for (const s of shots) {
    const [n, rest] = s.split("="), [v, st] = rest.split(":"), t1 = Date.now();
    const [info, buf] = await p.evaluate(([v, st]) => { const T = window.town; T.set({ closed: st === "closed", off: st === "off" }); const i = T.view(v); return [i, document.getElementById("c").toDataURL("image/jpeg", 0.86)]; }, [v, st || ""]); fs.writeFileSync(path.join(dir, n + ".jpg"), Buffer.from(buf.split(",")[1], "base64"));
    console.log(n, JSON.stringify(info), (Date.now() - t1) / 1000 + "s");
}
if (errs.size) console.log("ERRORS", [...errs].slice(0, 8).join("\n  ")); await b.close(); server.close();
