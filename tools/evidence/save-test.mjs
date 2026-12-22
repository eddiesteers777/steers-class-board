// STEM Evidence saving, signed-in code path with a stand-in for the database: node tools/evidence/save-test.mjs
import { createRequire } from "node:module"; import http from "node:http"; import { readFile } from "node:fs/promises"; import path from "node:path"; import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright"), root = path.resolve(new URL("../..", import.meta.url).pathname);
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" }, js = (body) => ({ contentType: "text/javascript", body });
const srv = http.createServer(async (q, r) => { try { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); r.writeHead(200, { "content-type": T[path.extname(f)] || "text/plain" }).end(await readFile(f)); } catch { r.writeHead(404).end(); } }).listen(0);
const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(), errs = []; p.on("pageerror", (e) => errs.push(String(e)));
await p.route("**/js/boardStore.js*", (r) => r.fulfill(js(`
    const read = () => JSON.parse(localStorage.getItem("db") || "{}"), subs = new Map();
    const deep = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) ? deep(a[k] || {}, b[k]) : b[k]; return a; };
    const snap = (q) => { const d = read()[q]; return { exists: !!d, data: d, pending: false, fromCache: false }; };
    window.writes = []; window.down = 0;
    export const ready = async () => ({ uid: "T1" });
    export function watch(q, next) { const f = () => next(snap("teacher/T1/" + q)); (subs.get(q) || subs.set(q, new Set()).get(q)).add(f); setTimeout(f, 5); return () => subs.get(q).delete(f); }
    export const save = () => { throw new Error("this page never replaces a whole document"); };
    export const rooms = { uid: () => "T1", get: async (q) => read()[q] || null, save: async (q, data, merge) => { if (window.down) { window.down--; throw new Error("offline"); } window.writes.push({ q, data, merge }); const db = read(); db[q] = deep(db[q] || {}, data); localStorage.setItem("db", JSON.stringify(db)); (subs.get(q.replace("teacher/T1/", "")) || []).forEach((f) => setTimeout(f, 0)); } };`)));
await p.route("**/data/weeks.js*", (r) => r.fulfill(js('export const PACK = "calera", WEEKS = [], PERIODS = [["2nd", "8th"], ["5th", "7th"]];')));
await p.route("**/js/caleraOnly.js*", (r) => r.fulfill(js(""))); await p.route("**/js/weeksLive.js*", (r) => r.fulfill(js("export const watchPrivateWeeks = () => () => {};")));
const url = "http://localhost:" + srv.address().port + "/evidence.html", k = (x) => p.locator('[data-k="' + x + '"]').click(), db = () => p.evaluate(() => JSON.parse(localStorage.getItem("db") || "{}"));
await p.goto(url); await p.evaluate(() => { const d = new Date(), iso = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); localStorage.setItem("db", JSON.stringify({ "teacher/T1/settings/bells": { periods: { "5th": { start: "00:00", end: "23:59" } } }, "teacher/T1/rosters/all": { periods: { "5th": ["Ava", "Ben"] } }, ["teacher/T1/evidence/" + iso]: { day: iso, v: 1, ev: { other: { k: "note", at: 1, p: "5th", src: "me", t: "from another device" } } } })); });
await p.reload(); await p.locator('[data-k="per5th"][aria-pressed="true"]').waitFor();   // the clock says 5th, so it is one tap to start
await k("start"); await k("wait"); await p.evaluate(() => { window.down = 1; }); await k("wait"); await k("wait"); await k("sn:1");
await p.reload(); await p.locator(".evTime").waitFor(); assert.match(await p.locator(".evTime").textContent(), /^(20|19):/, "the capture is still running after a reload"); await p.getByText("1 of 2 answered").waitFor({ timeout: 5000 });   // nothing tapped was lost
await k("sn:2"); await k("undo"); await k("finish"); await p.waitForFunction(() => document.querySelector("#status").textContent === "Saved", null, { timeout: 15000 });
const all = await db(), key = Object.keys(all).filter((x) => x.includes("/evidence/")); assert.equal(key.length, 1); const ev = Object.values(all[key[0]].ev), live = ev.filter((e) => !e.x);
assert.equal(all[key[0]].ev.other.t, "from another device", "other entries are untouched"); assert.deepEqual(live.map((e) => e.k).sort(), ["note", "run", "seat", "wait"]); assert.equal(ev.filter((e) => e.x).length, 1);
const run = live.find((e) => e.k === "run"); assert.equal(run.n, 2); assert.ok(run.end >= run.at); live.filter((e) => e.k !== "note").forEach((e) => { ["at", "p", "topic", "std", "src", "run"].forEach((f) => assert.ok(f in e, e.k + " has " + f)); assert.equal(e.p, "5th"); assert.equal(e.src, "me"); });
assert.ok(!/Ava|Ben/.test(JSON.stringify(ev)), "seats are saved, not names"); const w = await p.evaluate(() => window.writes); assert.ok(w.every((x) => x.merge === true && /^teacher\/T1\/evidence\/\d{4}-\d\d-\d\d$/.test(x.q)), "only the day's evidence is written");
assert.equal(await p.evaluate(() => localStorage.getItem("anchorboard-evidence-wait:T1")), null, "nothing left waiting"); assert.deepEqual(errs, []);
await b.close(); srv.close(); console.log("evidence saving: ok");
