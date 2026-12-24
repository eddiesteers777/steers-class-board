// The class waiting room in real 3D (js/lobby3d.js in js/buddyLobby.js), in Chromium with made-up students: it takes over from the
// drawing, walking and lines save exactly what they did before, and it goes back to the drawing when it should.
// node tools/arena/lobby3d-e2e.mjs [one part's name]      (PLAYWRIGHT_BROWSER: a browser file to use)
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const lib = process.env.PLAYWRIGHT ? await import(process.env.PLAYWRIGHT) : createRequire(import.meta.url)("playwright"), { chromium } = lib.default || lib;
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => server.listen(0, r)); const base = "http://127.0.0.1:" + server.address().port + "/tools/arena/lobby-page.html";
const b = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_BROWSER || undefined, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const open = async (mode, q = "n=4&at=50,70", o = {}) => { const c = await b.newContext({ viewport: { width: 520, height: 560 }, ...o }); await c.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort()); await c.addInitScript((m) => { if (m) localStorage.setItem("anchor-3d", m); }, mode); const p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message)); p.on("console", (m) => /3D/.test(m.text()) && p.errs.push(m.text())); await p.goto(base + "?" + q); return p; };
const up = (p, n = 5) => p.waitForFunction((n) => window.LB && LB.is3d() && LB.room().info().people >= n && LB.room().info().tris > n * 5000 && document.querySelectorAll(".bl-tags .bl-name").length === n, n, { timeout: 45000 });
// Dec 22: a burst of moves is one save, at most one every 0.8 seconds, so look once the last one has gone
const gone = (p) => p.waitForTimeout(900), me = async (p) => { await gone(p); return p.evaluate(() => window.sent[window.sent.length - 1]); }, sent = async (p) => { await gone(p); return p.evaluate(() => window.sent.length); }, T = {
    async room() {
        const p = await open("force"); assert.ok(await p.locator(".bl-char svg.bd").count() >= 1 || await p.evaluate(() => LB.is3d()), "the drawing shows first"); await up(p); assert.equal(await p.locator(".bl-char svg.bd").count(), 0); assert.equal(await p.locator("canvas.bl-3d").count(), 1); assert.match(await p.locator(".bl-count").textContent(), /5 here/); console.log("ok the 3D room takes over, everyone in it");
        await p.evaluate(() => document.querySelector(".bl-wrap").scrollIntoView()); await p.waitForTimeout(200); const n0 = await sent(p), r = await p.locator(".bl-stage").boundingBox(); await p.mouse.click(r.x + r.width * 0.5, r.y + r.height * 0.8); assert.equal(await sent(p), n0 + 1, "one save a tap"); const a = await me(p); assert.ok(a.tx > 40 && a.tx < 60 && a.ty > 66 && a.ty <= 92, "walks where I tapped: " + a.tx + ", " + a.ty);
        await p.mouse.click(r.x + r.width * 0.95, r.y + r.height * 0.1); const s = await me(p); assert.ok(s.ty === 36 && s.tx > 60 && s.tx <= 94, "a tap on the sky walks to the back: " + s.tx + ", " + s.ty); console.log("ok a tap walks there, one save each"); { const n = await sent(p); for (let i = 0; i < 6; i++) await p.mouse.click(r.x + r.width * (0.3 + 0.05 * i), r.y + r.height * 0.8); const l = await me(p), k = await sent(p) - n; assert.ok(k >= 1 && k <= 3, "six quick taps: " + k + " saves"); assert.ok(l.tx > 45 && l.tx < 65, "the last tap wins: " + l.tx); console.log("ok six quick taps, " + k + " saves, ending at the last one"); }
        const tag = await p.locator(".bl-name.mine").boundingBox(); assert.ok(tag.x > r.x - 60 && tag.x < r.x + r.width && tag.y > r.y && tag.y < r.y + r.height, "my name is in the room");
        const n1 = await sent(p); await p.locator(".bl-stage").focus(); await p.keyboard.down("ArrowLeft"); await p.waitForTimeout(300); await p.keyboard.up("ArrowLeft"); assert.equal(await sent(p), n1 + 2, "a held key: one save to go, one to stop"); console.log("ok arrow keys");
        await p.locator(".bl-btn", { hasText: "Dance" }).click(); assert.equal((await me(p)).e, "dance"); await p.locator(".bl-btn", { hasText: "Good luck!" }).click(); assert.equal((await me(p)).s, "Good luck!"); await p.waitForFunction(() => [...document.querySelectorAll(".bl-bub.on")].some((x) => x.textContent === "Good luck!")); console.log("ok moves and lines");
        await p.evaluate(() => { LB.setLook("s1h2c0e1m1t0u4b0v1f0w0a0k0g0x0"); }); await p.waitForTimeout(600); assert.equal((await me(p)).lk, "s1h2c0e1m1t0u4b0v1f0w0a0k0g0x0"); console.log("ok a new look");
        // moving the room to a redrawn page keeps it; the graphics going away brings the drawing back
        await p.evaluate(() => { const c = document.getElementById("card"); const e = LB.el; e.remove(); c.append(e); }); await p.waitForTimeout(500); assert.equal(await p.evaluate(() => LB.is3d()), true);
        await p.evaluate(() => document.querySelector("canvas.bl-3d").dispatchEvent(new Event("webglcontextlost", { cancelable: true }))); await p.waitForTimeout(400); assert.equal(await p.locator("canvas.bl-3d").count(), 0); assert.equal(await p.locator(".bl-char svg.bd").count(), 5); assert.equal(await p.locator(".bl-wrap.is3d").count(), 0); const n2 = await sent(p); await p.mouse.click(r.x + r.width * 0.3, r.y + r.height * 0.7); assert.equal(await sent(p), n2 + 1); console.log("ok graphics lost: the drawn room, still walking"); assert.deepEqual(p.errs, []);
    },
    async early() {   // someone cheers or dances the moment they come in, before their character is made
        const p = await open("force", "n=6&at=50,70"); await p.waitForFunction(() => window.LB && LB.is3d(), null, { timeout: 30000 }); await p.evaluate(() => { for (let i = 0; i < 6; i++) act("p" + i, i % 2 ? "cheer" : "dance", i % 3 ? "" : "Ready!"); }); await up(p, 7); await p.waitForTimeout(1500); assert.equal(await p.evaluate(() => LB.is3d()), true); assert.deepEqual(p.errs, []); console.log("ok a move before a character is ready");
    },
    async leave() {
        const p = await open("force"); await up(p); await p.evaluate(() => LB.stop()); await p.waitForTimeout(200); assert.equal(await p.locator("canvas.bl-3d").count(), 0); assert.equal(await p.evaluate(() => window.dropped), true); assert.equal(await p.evaluate(() => LB.is3d()), false); console.log("ok the game starts: the room and its graphics go"); assert.deepEqual(p.errs, []);
        const q = await open("force"); await q.evaluate(() => LB.stop()); await q.waitForTimeout(3500); assert.equal(await q.locator("canvas").count(), 0); console.log("ok left before 3D loaded: it never starts"); assert.deepEqual(q.errs, []);
    },
    async plain() {
        const p = await open(""); await p.waitForTimeout(4500); assert.equal(await p.locator("canvas.bl-3d").count(), 0); assert.equal(await p.locator(".bl-char svg.bd").count(), 5); console.log("ok no fast graphics: the drawn room, as before"); assert.deepEqual(p.errs, []);
    },
    async slow() {
        const p = await open("on", "n=3&at=50,70", { viewport: { width: 900, height: 700 } }); await p.waitForFunction(() => window.LB && LB.is3d(), null, { timeout: 20000 });
        await p.waitForFunction(() => +localStorage.getItem("anchor-3d-room") > 0, null, { timeout: 55000 }); await p.waitForTimeout(300); assert.equal(await p.locator("canvas.bl-3d").count(), 0); assert.equal(await p.locator(".bl-char svg.bd").count(), 4); assert.equal(await p.evaluate(() => localStorage.getItem("anchor-3d")), "on", "the hub decides for itself"); console.log("ok a slow device: back to the drawing, and it remembers"); await p.reload(); await p.waitForTimeout(4000); assert.equal(await p.locator("canvas.bl-3d").count(), 0); console.log("ok it doesn't try again right away"); assert.deepEqual(p.errs, []);
    },
    async calm() { const p = await open("force", "n=4&at=50,70", { reducedMotion: "reduce" }); await up(p); await p.waitForTimeout(800); assert.deepEqual(p.errs, []); console.log("ok reduced motion"); },
};
const which = process.argv[2]; for (const k of which ? [which] : Object.keys(T)) await T[k](); await b.close(); server.close(); process.exit(0);
