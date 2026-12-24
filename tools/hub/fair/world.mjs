// The fair's world, counted and pictured (js/fairWorld.js). Two ways to use it, always through world.sh, which waits for a free browser place (three at once on this computer):
//   world.sh count [levels, like 0,1,2]            every standing place on the island looking 8 ways, and both zip line rides: the most triangles and draws at each level, where that was, how long it took to make, and page errors
//   world.sh shoot OUT_DIR level [name ...]        real pictures, 1280 x 720: names from world.js V, or name={"p":[x,y,z],"t":[x,y,z],"fov":60}
// The limits: 100 draws; 420,000 triangles on High, 320,000 on Medium, 220,000 on Low. It ends with 1 when one of them is broken.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../.."), [what, ...more] = process.argv.slice(2), NAMES = ["High", "Medium", "Low"], MOST = [420000, 320000, 220000], DRAWS = 100;
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => server.listen(0, "127.0.0.1", r)); const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }); let bad = 0; const t0 = Date.now(), s = () => ((Date.now() - t0) / 1000).toFixed(0) + " s";
const k = (n) => Math.round(n / 1000) + "k";
async function open(rank, query = "") {
    const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage(), errs = new Set(); p.errs = errs; p.on("pageerror", (e) => errs.add(e.message)); p.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/GPU stall|ERR_|404/.test(m.text())) errs.add(m.text().slice(0, 900)); });
    await p.goto("http://127.0.0.1:" + server.address().port + "/tools/hub/fair/world.html?rank=" + rank + query); await p.waitForFunction(() => document.body.classList.contains("ready"), null, { timeout: 240000 }).catch((e) => errs.add(e.message.split("\n")[0])); return p;
}
if (what === "count") for (const rank of (more[0] || "0,1,2").split(",").map(Number)) {
    const p = await open(rank); if (!(await p.evaluate(() => !!window.fw))) { console.log(NAMES[rank], "did not open:", [...p.errs].join("\n")); bad++; await p.close(); continue; }
    const r = await p.evaluate(() => ({ build: window.fw.build, walk: window.fw.walk(), rides: window.fw.rides(), memory: window.fw.memory() }));
    console.log(`\n${NAMES[rank]} (at most ${k(MOST[rank])} triangles, ${DRAWS} draws): made in ${r.build.ms} ms, ${r.build.steps} steps, longest ${r.build.slow.slice(0, 5).map(([m, l]) => m + " ms " + l).join(" | ")}\n  shapes ${JSON.stringify(r.memory)}`);
    for (const [name, q] of [["standing (" + r.walk.places + " places, " + r.walk.views + " views)", r.walk], ["riding (" + r.rides.views + " views)", r.rides]]) for (const w of ["wide", "tall"]) { const x = q[w], over = x.tris[0] > MOST[rank] || x.draws[0] > DRAWS; if (over) bad++; console.log(`  ${over ? "OVER" : "ok  "} ${name}, ${w}: ${k(x.tris[0])} triangles at ${x.tris[2].join(" ")}; ${x.draws[0]} draws at ${x.draws[2].join(" ")}`); if (more.includes("top")) console.log("       " + x.top.map((q) => k(q[0]) + " " + q[2].join(" ")).join("\n       ")); }
    if (p.errs.size) { bad++; console.log("  ERRORS", [...p.errs].slice(0, 5).join("\n  ")); } console.log("  " + s()); await p.close();
}
if (what === "shoot") {
    const [dir, rank, ...names] = more; fs.mkdirSync(dir, { recursive: true }); const p = await open(+rank, "&move"); console.log("made", s(), JSON.stringify(await p.evaluate(() => window.fw && window.fw.build)));
    if (await p.evaluate(() => !!window.fw)) for (const x of names.length ? names : await p.evaluate(() => Object.keys(window.fw.V))) { const [n, cam] = x.split(/=(.*)/s); try { const r = await p.evaluate(([n, c]) => window.fw.shot(c || n), [n, cam ? JSON.parse(cam) : null]); fs.writeFileSync(path.join(dir, n + "-" + NAMES[+rank].toLowerCase() + ".jpg"), Buffer.from(r.url.split(",")[1], "base64")); console.log(n, k(r.tris), r.calls + " draws", s()); } catch (e) { p.errs.add(n + ": " + e.message.slice(0, 400)); } }
    if (p.errs.size) { bad++; console.log("ERRORS", [...p.errs].slice(0, 6).join("\n  ")); }
}
if (what === "eval") { const p = await open(+more[0], more[2] || ""); console.log(JSON.stringify(await p.evaluate(more[1]), null, 1)); if (p.errs.size) console.log("ERRORS", [...p.errs].slice(0, 6).join("\n  ")); }   // for finding things out: world.sh eval level "fw.parts([0,92,900],[0,92,0])"
await b.close(); server.close(); process.exit(bad ? 1 : 0);
