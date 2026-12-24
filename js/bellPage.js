/* ==========================================
   Anchor Board — the bell ringer students start themselves (Dec 23 2026). Eddie: "a way for the kids to go straight into the activity for the day,
   like the bell ringer ... it's controlled by the teacher". One button in the main lobby opens it: the day's posted problems, one at a time, at their own pace.

   Two tries a problem. The page hears right or not yet from the hub server and never has the answers (functions-hub/bell.js). A problem that isn't something a
   page can mark is done on paper, and they tap that they did it. Every answer is saved as it is given, so closing the Chromebook loses nothing.

   makeBellPage(o) -> { close(), sync(), up(words) }
   o: { nm, per, load() -> { day, items: [{ id, n, q, ch, own, m }] } or { off }, answer(id, y, own) -> { ok, m, left } or { off } or { new },
        live() -> { go } while the class is in something, or null, join(), left(why): "" they went back, "done" with everything finished, "off" there is nothing to do or time is up }
========================================== */
import * as V from "./vaultCore.js?v=80";
import { answerBox } from "./answerBox.js?v=14";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
const ICON = { check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', dot: '<path d="M7 12h10"/>', pen: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M13.5 7.5l3 3"/>', go: '<path d="M5 12h14M13 6l6 6-6 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>' };
const icon = (k) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICON[k]; return s; };
const TRIES = 2, over = (m) => !!m && (m[2] === 1 || m[1] >= TRIES), words = (q) => String(q).replace(/\[\[[\s\S]*?\]\]/g, " picture ").replace(/\s+/g, " ").trim();
/** What sort of box a typed answer wants, from the question alone: the page is never told the answer, so this is only ever the plain box, or signs for an inequality. */
export const boxFor = (it) => (it.ch.length ? "mc" : /inequalit|[<>≤≥]/i.test(words(it.q)) ? "ineq" : "");

export function makeBellPage(o) {
    const root = el("div", "hl bl ready"), top = el("div", "hl-top"), tools = el("div", "hl-tools"), body = el("main", "bl-in"), live = el("p", "hl-sr"), brand = el("div", "hl-brand"), logo = el("img"), bw = el("div");
    root.setAttribute("role", "region"); root.setAttribute("aria-label", "Bell ringer"); live.setAttribute("aria-live", "polite"); logo.src = "brand/logo.svg"; logo.alt = ""; bw.append(el("h1", null, "Bell ringer"), el("span", null, [o.nm, o.per ? o.per + " period" : ""].filter(Boolean).join(", "))); brand.append(logo, bw);
    const join = btn("hl-tool first", "", () => { join.disabled = true; Promise.resolve(o.join()).finally(() => { join.disabled = false; }); }), back = btn("hl-tool", "Back to the lobby", () => leave(doneAll() ? "done" : "")); tools.append(join, back); top.append(brand, tools);
    const steps = el("nav", "bl-steps"), card = el("section", "bl-card"), slate = el("section", "bl-slate"); steps.setAttribute("aria-label", "Problems"); slate.hidden = true; slate.setAttribute("aria-label", "Whiteboard"); body.append(steps, card, slate); root.append(top, body, live);
    let items = [], at = 0, box = null, busy = false, dead = false, said = "", ended = false, padOn = false, pad = null, padFor = -1; const typed = new Map();
    const say = (t) => { live.textContent = ""; setTimeout(() => { if (!dead) live.textContent = t; }, 40); };
    const doneAll = () => items.length > 0 && items.every((x) => over(x.m));
    function leave(why) { if (dead) return; close(); o.left(why); }
    function close() { if (dead) return; dead = true; root.remove(); if (!document.querySelector("body>.hl")) document.body.classList.remove("hl-on"); }

    /* ---------- drawing ---------- */
    function sync() { const l = o.live && o.live(); join.hidden = !l; if (l) join.textContent = l.go; }
    function stepsEl() {
        steps.replaceChildren(...items.map((x, i) => { const b = btn(over(x.m) ? (x.m[2] ? "ok" : "no") : "", null, () => { if (!busy) go(i); }); b.append(over(x.m) ? icon(x.m[2] ? "check" : "dot") : el("span", null, String(i + 1))); b.setAttribute("aria-label", "Problem " + (i + 1) + (over(x.m) ? (x.own ? ", done" : x.m[2] ? ", right" : ", not yet") : "")); if (i === at && !ended) b.setAttribute("aria-current", "step"); return b; }));
    }
    function go(i) { if (box && !over(items[at].m)) typed.set(items[at].id, box.state()); at = i; ended = false; said = ""; draw(); card.scrollTop = 0; }
    /** The next one that isn't finished, after this one first. */
    function next() { const n = items.length; for (let k = 1; k <= n; k++) { const i = (at + k) % n; if (!over(items[i].m)) { go(i); return; } } ended = true; putAway(); draw(); }
    const math = (tag, cls, t) => { const e = el(tag, cls); e.append(V.mathText(t)); return e; };
    function draw() {
        if (dead) return; stepsEl(); card.replaceChildren(); root.classList.toggle("end", ended); if (ended) { endEl(); return; }
        const it = items[at], m = it.m, fin = over(m), h = el("div", "bl-h"); h.append(el("p", "bl-tag", "Problem " + (at + 1) + " of " + items.length)); if (!fin) { const w = btn("bl-pen", null, () => (padOn ? putAway() : slateOn())); w.append(icon("pen"), el("span", null, padOn ? "Put it away" : "Work it out")); w.setAttribute("aria-pressed", String(padOn)); h.append(w); }
        const q = math("div", "bl-q", it.q); q.id = "bl-q"; q.setAttribute("role", "heading"); q.setAttribute("aria-level", "2"); card.append(h, q); box = null;
        const msg = el("p", "bl-msg"); msg.setAttribute("role", "status");
        const row = el("div", "bl-row");
        if (fin) { msg.className = "bl-msg " + (m[2] ? "good" : "more"); msg.append(icon(m[2] ? "check" : "dot"), el("span", null, it.own ? "Done on paper." : m[2] ? (m[0] ? "Right!" : "Right on the second try. Good fix.") : "Not yet. Keep your work out. Your class will go over this one.")); const all = doneAll(), g = btn("bl-main", null, () => (all ? (ended = true, putAway(), draw()) : next())); g.append(el("span", null, all ? "Finish" : "Next problem"), icon("go")); g.dataset.first = "1"; row.append(g); card.append(msg, row); }
        else if (it.own) { msg.append(el("span", null, "Do this one on your paper. Your class will go over it.")); const g = btn("bl-main", "I did it on my paper", () => send("")); row.append(g); card.append(msg, row); }
        else {
            box = answerBox(boxFor(it), it.ch); if (typed.has(it.id)) box.restore(typed.get(it.id)); const g = btn("bl-main bl-check", "Check", check); row.append(g); if (m) { msg.className = "bl-msg more"; msg.append(icon("dot"), el("span", null, "Not yet. Look back at your work. You have one more try.")); } if (said) { msg.className = "bl-msg more"; msg.replaceChildren(el("span", null, said)); }
            card.append(box.el, msg, row); box.el.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.defaultPrevented && e.target.tagName === "INPUT") { e.preventDefault(); check(); } });
        }
        if (padOn && padFor !== at) { padFor = at; if (pad) pad.clear(); }
    }
    function endEl() {
        const s = items.filter((x) => !x.own), r = s.filter((x) => x.m && x.m[0] === 1).length, fixed = s.filter((x) => x.m && !x.m[0] && x.m[2]).length, i = el("div", "bl-won"); i.append(icon("check"));
        card.append(i, el("h2", null, "Bell ringer done"), el("p", "bl-sum", s.length ? r + " of " + s.length + " right the first time" + (fixed ? ", and " + fixed + " fixed" : "") + "." : "Everything is done."), el("p", "bl-sub", "Keep your paper out for when your class goes over it.")); const g = btn("bl-main", "Back to the lobby", () => leave("done")); g.dataset.first = "1"; const row = el("div", "bl-row"); row.append(g); card.append(row);
    }
    const focus = () => { const f = card.querySelector("[data-first]"); if (f) f.focus({ preventScroll: true }); };

    /* ---------- an answer ---------- */
    function check() { if (busy || !box) return; const a = box.read(); if (a.err || !a.t) { tell(a.err || "Put your answer in first."); return; } send(a.t); }
    function tell(t) { said = t; const m = card.querySelector(".bl-msg"); if (m) { m.className = "bl-msg more"; m.replaceChildren(el("span", null, t)); } said = ""; }
    async function send(y) {
        if (busy) return; busy = true; const it = items[at], g = card.querySelector(".bl-main"); if (box) typed.set(it.id, box.state()); if (g) { g.disabled = true; g.textContent = it.own ? "Saving…" : "Checking…"; } let r = null, bad = "";
        for (let i = 0; i < 3 && !r; i++) { try { r = await o.answer(it.id, y, it.own); } catch (e) { bad = (e && e.message) || "That didn't go through."; if (!e || e.code !== "net") break; await new Promise((ok) => setTimeout(ok, 1500)); } if (dead) return; }
        busy = false; if (!r) { draw(); tell(bad + " Your answer is still here."); return; }
        if (r.off) { leave("off"); return; } if (r.new) { await start(); if (!dead && items.length) tell("Your teacher changed the problems. Here are the new ones."); return; }
        it.m = r.m; if (over(it.m)) typed.delete(it.id); draw(); if (over(it.m)) { focus(); say(it.own ? "Done." : r.ok ? "Right." : "Not yet. Your class will go over this one."); } else { say("Not yet. You have one more try."); if (box && !it.ch.length) box.focus({ preventScroll: true }); }
    }

    /* ---------- the site's own whiteboard, beside the problem (js/studentPad.js), the way the Arcade and My Path have it; nothing on it is saved ---------- */
    const sheet = (p) => new Promise((ok) => { if (document.querySelector('link[href="' + p + '"]')) { ok(); return; } const l = el("link"); l.rel = "stylesheet"; l.onload = l.onerror = () => ok(); l.href = p; document.head.append(l); }); let padLoad = null;
    async function slateOn() {
        padOn = true; root.classList.add("slated"); slate.hidden = false; penB();
        try { padLoad = padLoad || Promise.all([import("./studentPad.js?v=10"), sheet("css/wb.css?v=13"), sheet("css/padbar.css?v=5")]); const [m] = await padLoad; if (dead || !padOn) return; if (!pad) { pad = m.createStudentPad({ grow: true, zoom: false }); const h = el("div", "wbpaper ppaper bl-paper"); slate.replaceChildren(h); pad.mount(h); padFor = at; } if (padFor !== at) { padFor = at; pad.clear(); } slate.scrollIntoView({ block: "nearest" }); }
        catch (e) { padLoad = null; if (dead) return; putAway(); tell("The whiteboard didn't load. Check the wifi and try again."); }
    }
    function putAway() { padOn = false; root.classList.remove("slated"); slate.hidden = true; penB(); }
    function penB() { const b = card.querySelector(".bl-pen"); if (b) { b.setAttribute("aria-pressed", String(padOn)); b.lastChild.textContent = padOn ? "Put it away" : "Work it out"; } }

    async function start() {
        let r = null; try { r = await o.load(); } catch (e) { if (dead) return; card.replaceChildren(el("h2", null, "That didn't open"), el("p", "bl-sub", (e && e.message) || "Check the wifi and try again.")); const row = el("div", "bl-row"); row.append(btn("bl-main", "Try again", () => { waiting(); start(); })); card.append(row); return; }
        if (dead) return; if (!r || r.off || !(r.items || []).length) { leave("off"); return; } items = r.items; ended = doneAll(); at = Math.max(0, items.findIndex((x) => !over(x.m))); draw();
    }
    const waiting = () => card.replaceChildren(el("i", "hb-spin"));
    waiting(); document.body.append(root); document.body.classList.add("hl-on"); sync(); start();
    return { close, sync, get busy() { return busy; } };
}
