// The student's own page (hub.html, js/hub.js) with the real server code (functions-hub), in plain node (Dec 26, QUEUE 400). No browser and no 3D: the park and the fair are their maps
// and lists, and the Arcade is its page. For tests that ask where a student is and what they can do from there (areas.test.mjs).
// Needs jsdom. If it isn't beside the project, JSDOM=/a/folder/that/has/it node tools/hub/areas.test.mjs
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { pathToFileURL, fileURLToPath } from "node:url";
import { makeHub } from "../../functions-hub/hub.js"; import { fakeStore, UID, seed, T } from "./fixture.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), { JSDOM, VirtualConsole } = createRequire(path.join(process.env.JSDOM || ROOT, "x.js"))("jsdom");
if (process.env.WALK) await import("./page-still3d.mjs");   // as on a computer with 3D
export const walks = globalThis.__walks || [];
const clock = Date.now, skew = T - clock(); let on = 0; Date.now = () => clock() + on;   // on: how far the clock has been moved along
const store = fakeStore(Object.assign(JSON.parse(JSON.stringify(seed)), { ["teacher/" + UID + "/standards/progress"]: { "8th": { "8.16": { s: "teaching", d: "2026-12-10" }, "8.17": { s: "taught", d: "2026-12-01" }, "8.14": { s: "taught", d: "2026-11-20" }, "8.22": { s: "taught", d: "2026-11-10" } } } })), hub = makeHub(store, { now: () => Date.now() + skew, approved: async () => true }), teach = { uid: UID, token: { email: "t@x.org", email_verified: true } }, day = new Date(T).toISOString().slice(0, 10);
/** A week on the class page and a bell ringer for today, so there is a question to answer and something to start. The clock moves on ten minutes too: that is how long the server keeps the answer "no week posted yet" (hub.js weekOf), and a whole run has asked by then. */
export const week = () => {
    on += 601e3;
    const d = (l) => ({ title: l, agendaLine: l, agenda: ["Bell ringer", "Notes"], reminders: [] }), mon = new Date(T - ((new Date(T).getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10), w = { id: "w1", monday: mon, classes: { "8th": { weekLT: "I can find slope.", days: [d("Slope from a graph"), d("Slope from a table"), d("Review"), d("Slope quiz"), d("Fix it Friday")] } } }, PS = [{ q: "What is √49?", a: "7", std: "8.2", bankId: "b1" }];
    store.docs.set("pub/" + UID, { weeks: [{ id: "w1", monday: mon }] }); for (const full of [false, true]) { const x = JSON.parse(JSON.stringify(w)); x.classes["8th"].days.forEach((y) => { y.problems = PS.map((q) => (full ? q : { q: q.q })); }); if (full) store.docs.set("teacher/" + UID + "/weekfiles/w1", { json: JSON.stringify(x), at: T }); else store.docs.set("pub/" + UID + "/weeks/w1", x); }
};
export const bell = (d) => hub(Object.assign({ op: "tBell", per: "1st", date: day }, d), teach);
const link = (await hub({ op: "tLinks", pers: [["1st", "8th"]] }, teach)).links["1st"], sign = await hub({ op: "enter", k: link, nm: "Ava R.", code: "2580", again: "2580" });
const tell = (d) => hub(Object.assign({ op: "tDoors", per: "1st" }, d), teach), area = (ar) => tell({ ar });

const strip = (s, a, b) => { for (;;) { const i = s.indexOf(a); if (i < 0) return s; s = s.slice(0, i) + s.slice(s.indexOf(b, i) + b.length); } };
const html = strip(fs.readFileSync(path.join(ROOT, "hub.html"), "utf8"), "<script", "</script>").split("\n").filter((l) => !l.includes("fonts.googleapis")).join("\n");
const errs = [], kept = new Map(), timers = new Set(), ST = globalThis.setTimeout, SI = globalThis.setInterval; let w = null, n = 0, calls = [];
const def = (k, v) => Object.defineProperty(globalThis, k, { value: v, writable: true, configurable: true });
const NODE = new Set(["globalThis", "window", "self", "performance", "console", "queueMicrotask", "structuredClone", "setTimeout", "clearTimeout", "setInterval", "clearInterval", "crypto", "TextEncoder", "TextDecoder", "Blob", "File", "URL", "URLSearchParams", "eval", "fetch"]), LANG = new Set(Object.getOwnPropertyNames(globalThis).filter((k) => !/Event|Abort|Node/.test(k)));
def("setTimeout", (f, ms, ...a) => { const t = ST(f, ms, ...a); timers.add(t); return t; }); def("setInterval", (f, ms, ...a) => { const t = SI(f, ms, ...a); timers.add(t); return t; });
const INK = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === "then" ? undefined : INK), apply: () => INK, set: () => true, has: () => true });   // drawing goes nowhere
const wait = (ms) => new Promise((r) => ST(r, ms)), why = (e) => String((e && e.stack) || e).slice(0, 700);
const bad = (kind) => (e) => { if (e && (e.stop || e.code === "ERR_ASSERTION" || /\.test\.mjs/.test(String(e.stack)) || /not-found|invalid-argument|permission-denied/.test(e.code))) { console.log("not ok - " + e.message + "\n" + String(e.stack).slice(0, 900) + "\non the page: " + txt().slice(0, 900) + "\n" + errs.join("\n")); process.exit(1); } errs.push(kind + why(e)); }; process.on("unhandledRejection", bad("rejected: ")); process.on("uncaughtException", bad("thrown: "));

/** Opens the page, signed in on this Chromebook. Again is a refresh. search: a sample page, "?demo..." */
/** They sign out: the next open asks who they are. */
export const out = () => { const k = "anchorboard-hub:" + link; w.localStorage.removeItem(k); fresh = true; };
let fresh = false;
export async function open(search = "", hash = "#" + link) {
    timers.forEach((t) => clearTimeout(t)); timers.clear(); if (w) { kept.clear(); for (let i = 0; i < w.localStorage.length; i++) kept.set(w.localStorage.key(i), w.localStorage.getItem(w.localStorage.key(i))); w.document.body.replaceChildren(); }
    const vc = new VirtualConsole(); vc.on("jsdomError", (e) => { if (!/Not implemented|Could not (parse CSS|load)/.test(e.message)) errs.push("page: " + why(e.detail || e)); });
    w = new JSDOM(html, { url: "https://x.test/hub.html" + search + hash, pretendToBeVisual: true, virtualConsole: vc }).window; if (!kept.size && !fresh) kept.set("anchorboard-hub:" + link, JSON.stringify({ s: sign.s })); kept.forEach((v, k) => w.localStorage.setItem(k, v));
    for (const k of Object.getOwnPropertyNames(w)) { if (NODE.has(k) || (n === 0 && LANG.has(k) && k !== "navigator") || (n > 0 && LANG.has(k) && k !== "navigator")) continue; try { def(k, w[k]); } catch { /* the page's own */ } }
    for (const k of ["document", "location", "localStorage", "sessionStorage", "history", "navigator"]) def(k, w[k]); def("window", globalThis); def("self", globalThis);
    for (const k of ["addEventListener", "removeEventListener", "dispatchEvent", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame"]) def(k, w[k].bind(w));
    const mm = (q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }), P = w.HTMLElement.prototype; def("matchMedia", mm); w.matchMedia = mm; URL.createObjectURL = () => "blob:x"; URL.revokeObjectURL = () => {}; def("scrollTo", () => {}); if (process.env.WALK) { def("WebGL2RenderingContext", function () {}); w.WebGL2RenderingContext = globalThis.WebGL2RenderingContext; } w.scrollTo = () => {}; def("innerWidth", 1366); def("innerHeight", 768);
    for (const k of ["IntersectionObserver", "ResizeObserver"]) def(k, class { observe() {} unobserve() {} disconnect() {} });
    P.animate = () => ({ finished: Promise.resolve(), cancel() {}, addEventListener() {} }); w.Element.prototype.scrollIntoView = () => {}; P.scrollTo = () => {}; w.HTMLCanvasElement.prototype.getContext = (k) => (k === "2d" ? INK : null); w.document.fonts = { load: async () => [], ready: Promise.resolve(), add() {} };
    for (const k of ["offsetWidth", "offsetHeight", "clientWidth", "clientHeight"]) Object.defineProperty(P, k, { configurable: true, get() { return 100; } }); Object.defineProperty(P, "offsetParent", { configurable: true, get() { return this.parentNode; } });
    new w.MutationObserver((l) => { for (const m of l) for (const x of m.addedNodes) if (x.tagName === "LINK") ST(() => x.onload && x.onload()); }).observe(w.document.documentElement, { childList: true, subtree: true });
    calls = []; def("fetch", async (u, o) => {
        if (!o || !o.body) throw new Error("no network here: " + u); const { data } = JSON.parse(o.body); calls.push(data); if (data.date) data.date = day;
        try { const r = await hub(data, null); return { ok: true, status: 200, json: async () => ({ result: JSON.parse(JSON.stringify(r)) }) }; } catch (e) { if (!e.code) errs.push("server: " + why(e)); return { ok: false, status: 400, json: async () => ({ error: { status: String(e.code || "internal").toUpperCase().split("-").join("_"), message: e.message } }) }; }
    });
    await import(pathToFileURL(path.join(ROOT, "js/hub.js")).href + "?t=" + ++n);
}
export const $ = (s) => w.document.querySelector(s), $$ = (s) => [...w.document.querySelectorAll(s)], txt = () => (w ? w.document.body.textContent.split(/\s+/).join(" ") : "");
export const until = async (f, what, t = 9000) => { const e = Date.now() + t; for (;;) { let v; try { v = f(); } catch { v = null; } if (v) return v; if (Date.now() > e) throw Object.assign(new Error("waited for " + (what || f)), { stop: true }); await wait(25); } };
/** A button or a link, by its words or its label. */
export const btn = (t, where = "body") => $$(where + " button, " + where + " a").find((b) => (typeof t === "string" ? b.textContent.trim() === t || b.getAttribute("aria-label") === t : t.test(b.textContent) || t.test(b.getAttribute("aria-label") || "")));
export const tap = async (t, where) => { const b = await until(() => btn(t, where), "a button: " + t); b.click(); await wait(60); };
/** The page's 20-second check, without the 20 seconds. */
export const check = async () => { on += 21e3; w.document.dispatchEvent(new w.Event("visibilitychange")); await wait(300); };
export { area, tell, wait, errs, store, hub, teach, link, sign, kept, T };
export const page = () => w, sent = () => calls;
