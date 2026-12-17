// The board's Student link panel (js/boardTools.js "hub"): the period's hub link as a QR, or how to make the links.
// node tools/hub/board-panel-e2e.mjs [shots-dir]
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), SHOTS = process.argv[2] || "";
let n = 0; const ok = (name) => { n++; console.log("ok " + n + " - " + name); };
const server = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (u === "/__t.html") { res.writeHead(200, { "Content-Type": "text/html" }); res.end('<!doctype html><link rel="stylesheet" href="/css/board.css?v=60"><link rel="stylesheet" href="/css/panels.css"><body style="background:#0B2559;padding:20px"><div id="host" style="width:420px"></div>'); return; }
    const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": f.endsWith(".js") ? "text/javascript" : f.endsWith(".css") ? "text/css" : "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const BASE = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch(), page = await browser.newPage({ deviceScaleFactor: SHOTS ? 2 : 1 });
const errs = []; page.on("pageerror", (e) => errs.push(e.message));
await page.goto(BASE + "/__t.html");
const draw = (links, period) => page.evaluate(async ([links, period]) => {
    const T = await import("/js/boardTools.js"), S = { period, tools: T.defaultTools() };
    const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    const card = (label, cls) => { const c = el("section", "card " + cls), i = el("div", "in"); c.append(el("h3", null, label), i); return { c, i }; };
    const api = { S, el, card, push() {}, now: Date.now, rosters: () => ({}), hubLink: (p) => (links[p] ? location.origin + "/hub.html#" + links[p] : "") };
    const host = document.getElementById("host"); host.replaceChildren(T.buildWidget("hub", api));
    return { text: host.textContent, qr: !!host.querySelector("svg[role=img]"), listed: T.TOOL_LIST.some((x) => x[0] === "hub" && x[1] === "Student link") };
}, [links, period]);
let r = await draw({}, "1st");
assert.ok(r.listed); assert.ok(!r.qr); assert.match(r.text, /No student link for 1st period yet. Open Students > Codes/);
ok("listed as Student link; with no links yet it says where to make them");
r = await draw({ "1st": "a".repeat(24), "2nd": "b".repeat(24) }, "2nd");
assert.ok(r.qr); assert.match(r.text, /Scan for your work.*2nd period · tap your name, type your code/);
if (SHOTS) await page.locator("#host").screenshot({ path: path.join(SHOTS, "11-board-panel.png") });
ok("the period on the board gets its own QR");
assert.deepEqual(errs, []); ok("no page errors");
await browser.close(); server.close(); console.log("1.." + n);
