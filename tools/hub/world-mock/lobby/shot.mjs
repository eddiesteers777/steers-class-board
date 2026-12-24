// Mock-up camera (Dec 24 2026, not used by the site): node shot.mjs OUT.jpg W H DPR "url-path" [waitSelector] [jsAfter]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../..");
const [out, w, h, dpr, url, sel = "body", js = ""] = process.argv.slice(2);
const TYPES = { ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => server.listen(0, r));
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr, isMobile: +w < 600, hasTouch: +w < 600 });
await ctx.addInitScript(() => { try { localStorage.setItem("anchor-3d", "force"); localStorage.removeItem("anchor-lobby-plain"); } catch (e) {} });
if (process.env.NEW) await ctx.route(/\/js\/lobbyPage\.js/, (r) => { let t = fs.readFileSync(path.join(ROOT, "js/lobbyPage.js"), "utf8"); const sw = (a, b) => { if (!t.includes(a)) throw new Error("not found: " + a); t = t.split(a).join(b); };
    sw('import("./lobbyRoom.js?v=1")', 'import("/tools/hub/world-mock/lobby/room.js?v=" + Date.now())');   // the mock-up room in place of the live one
    sw('["arcade", "Arcade", "Games for what you\'re learning", "#F2B33D"]', '["arcade", "Arcade", "Across the square", "#F2B33D"]'); sw('["work", "My work", "Assignments and tests", "#46D08A"]', '["work", "My work", "The desk in the lobby", "#46D08A"]');
    sw('["mypath", "My Path", "Your next skill to light up", "#3FD6C8"]', '["mypath", "Ferry to My Path", "Down at the harbor", "#3FD6C8"]'); sw('["ward", "Wardrobe", "Your character, colors and Store", "#A98BFF"]', '["ward", "Wardrobe", "Across the square", "#A98BFF"]');
    sw('{ z: 262, fov: Math.min(88', '{ z: 300, fov: Math.min(88'); if (process.env.SHUTWORDS) sw('d.sm.textContent = why ? "Closed for now"', 'd.sm.textContent = why ? (id === "mypath" ? "Not running today" : "Closed for now")');
    r.fulfill({ contentType: "text/javascript", body: t }); });
if (process.env.INIT) await ctx.addInitScript(process.env.INIT);
const p = await ctx.newPage(); p.on("pageerror", (e) => console.log("PAGEERR", e.message)); p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning" || /^MOCK/.test(m.text())) console.log(m.type(), m.text().slice(0, 300)); });
await p.goto("http://127.0.0.1:" + server.address().port + url);
await p.waitForSelector(sel, { timeout: 150000 }).catch((e) => console.log("WAIT FAILED", e.message.split("\n")[0]));
await p.waitForTimeout(2500);
if (js) console.log("js:", JSON.stringify(await p.evaluate(js).catch((e) => "ERR " + e.message)));
if (process.env.CLICK) { await p.locator(process.env.CLICK).first().click({ force: true }).catch((e) => console.log("click", e.message.split("\n")[0])); await p.waitForTimeout(600); }
if (process.env.HOVER) await p.locator(process.env.HOVER).first().hover({ force: true }).catch((e) => console.log("hover", e.message.split("\n")[0]));
await p.waitForTimeout(800);
await p.screenshot({ path: out, type: "jpeg", quality: 85 });
await b.close(); server.close();
