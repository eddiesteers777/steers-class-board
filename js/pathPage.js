/* ==========================================
   Anchor Board — My Path, the page round the 3D (Dec 22 2026; Eddie: a room made for each student from their own class work,
   and a world of islands where every direction is a section of the ACAP and every island a standard).

   js/hub.js loads this file and css/mypath.css only when a student opens the room. It lies over the hub's page, which stays
   as it is underneath. Everything here is words, numbers and buttons; the places are js/path3d.js, what the numbers mean is
   js/pathReady.js and the questions are js/pathStop.js.

   Few saves: opening it reads once. Walking, looking and the map save nothing. A finished stop goes in the Arcade's waiting
   list (kept on this Chromebook), and that list is sent in one save when they bring their lights home or leave.

   Every place can be reached without walking (the List), and when 3D isn't there or is too slow the List is the whole page.

   makeMyPath(o) -> { close(), sync() }
   o: { nm, per, cls, sample, lk() their character, load() -> Promise({ me, t, off }), lamps() -> { code: 0-3 } with rounds still waiting,
        add(round) -> XP it earned, flush(), left(why),
        ferry() -> true when the ferry goes back to town (Dec 24 2026, QUEUE 375; without it there is only Leave), arrive: true to come in on it,
        over: the ferry's crossing that is on while this page is made (js/crossing.js), or nothing }
   left why: "" they left, "off" the teacher turned it off, "ferry" they took the ferry back to town
   The ride in and out saves nothing. With less motion there is no ride: it opens in the lighthouse's room, as it does without `arrive`.
========================================== */
import * as R from "./pathReady.js?v=1";
import * as Q from "./pathStop.js?v=1";
import * as Cel from "./hubCelebrate.js?v=4";
import { readNum } from "./climbCore.js?v=2";
import { topicOf } from "./findCore.js?v=2";
import { math } from "./hubClimb.js?v=23";
import { mapFor } from "./pathMap.js?v=4";
import { catOf } from "./readiness.js?v=1";

const NS = "http://www.w3.org/2000/svg";
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const ICON = { x: '<path d="M6 6l12 12M18 6 6 18"/>', map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', home: '<path d="M9 21h6M10 21l.8-11h2.4l.8 11M9.5 10h5M10.5 10V6.5L12 4l1.5 2.5V10M4 8l3 .6M20 8l-3 .6"/>', out: '<path d="M14 4h5v16h-5M4 12h10M10 8l4 4-4 4"/>', ferry: '<path d="M3 14h18l-2.5 5h-13zM6 14V7h9l2 7M6 10h10M2.5 21.5c1.6 0 1.6-1 3.2-1s1.6 1 3.2 1 1.6-1 3.2-1 1.6 1 3.2 1 1.6-1 3.2-1 1.6 1 3.2 1"/>', skip: '<path d="M5 5l8 7-8 7zM13 5l8 7-8 7z"/>',
    up: '<path d="M12 19V6M6 11l6-6 6 6"/>', pen: '<path d="M4 20l1-4.2L16.6 4.2a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19z"/>', lamp: '<path d="M8 9h8l1 9H7zM9 9V7a3 3 0 0 1 6 0v2M6 21h12"/>', del: '<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="m17 9-6 6M11 9l6 6"/>', walk: '<circle cx="13" cy="4.5" r="1.7"/><path d="m9 21 2.5-6.5L9 12l1-4.5 4 1 1.5 3 3 1M14 15l2.5 6M10 7.5 7 9.5l-.5 3"/>' };
const icon = (k) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "mp-i"); s.innerHTML = ICON[k]; return s; };
const pct = (v) => Math.round(v * 100) + "%", MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], dayWord = (d) => MONTH[+d.slice(5, 7) - 1] + " " + +d.slice(8, 10);
const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s"), TINT = Object.fromEntries(["7th", "8th"].flatMap((c) => mapFor(c).cats.map((x) => [c[0] + x.id, x.tint])));
const listWords = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
const SEEN = "anchorboard-mypath-seen", REST = "anchor-3d-path", REST_MS = 3 * 864e5;   // REST: the 3D ran slowly here, so the list opens first for three days

let thePad = null;   // one whiteboard for as long as the hub is open: it listens for keys on the whole page and never stops
export function makeMyPath(o) {
    const root = el("div", "mp"), stage = el("div", "mp-stage"), blink = el("div", "mp-blink"), tags = el("div", "mp-tags"), ui = el("div", "mp-ui"), top = el("div", "mp-top"), tools = el("div", "mp-tools"), next = el("section", "mp-next mp-pop off"), panel = el("section", "mp-panel mp-pop off"), paper = el("div", "mp-paper off"),
        legend = el("section", "mp-legend mp-pop off"), toast = el("div", "mp-toast mp-pop off"), tip = el("ul", "mp-tip mp-pop off"), wait = el("div", "mp-wait"), live = el("p", "mp-sr"), less = matchMedia("(prefers-reduced-motion: reduce)"), tall = matchMedia("(max-aspect-ratio: 1/1)"), key = o.cls === "7th" ? "7" : "8", ends = [];
    root.setAttribute("role", "region"); root.setAttribute("aria-label", "My Path"); stage.tabIndex = 0; stage.setAttribute("role", "application"); stage.setAttribute("aria-label", "My Path. Walk with the arrow keys. Press E to use what you are standing at. The List button reaches every stop without walking."); tags.setAttribute("aria-hidden", "true"); live.setAttribute("aria-live", "polite"); toast.setAttribute("role", "status"); panel.setAttribute("aria-labelledby", "mp-title"); tip.setAttribute("aria-label", "How to get around");
    const kbd = el("kbd", null, "E"), pw = el("span"), prompt = btn("mp-prompt mp-pop off", null, () => use()); kbd.setAttribute("aria-hidden", "true"); prompt.append(kbd, pw); [prompt, next, legend, panel, toast].forEach((e) => { e.inert = true; });
    const brand = el("div", "mp-brand"), logo = el("img"), bw = el("div"), sub = el("span"); logo.src = "brand/logo.svg"; logo.alt = ""; bw.append(el("h1", null, "My Path"), sub); brand.append(logo, bw);
    const tool = (cls, k, words, fn) => { const b = btn("mp-tool " + cls, null, fn); b.append(icon(k), el("span", null, words)); return b; };
    const bCarry = el("div", "mp-carry"), bHome = tool("", "home", "Lighthouse", () => go("room")), bMap = tool("", "map", "Map", () => mapOn(!mapped)), bList = tool("", "list", "List", () => (shown === "list" ? close() : listPanel())), bFerry = tool("", "ferry", "Ferry to town", () => ferryOut()), bLeave = tool("", "out", "Leave", () => leave("")), bSkip = tool("mp-skip", "skip", "Skip the ride", () => skipRide()); bFerry.setAttribute("aria-label", "Take the ferry back to town"); bSkip.hidden = bFerry.hidden = true; bCarry.hidden = true; bList.setAttribute("aria-expanded", "false"); bMap.setAttribute("aria-pressed", "false");
    tools.append(bCarry, bMap, bHome, bList, bFerry, bLeave); top.append(brand, tools); ui.append(top, bSkip, toast, tip, next, legend, prompt, paper, panel); root.append(stage, blink, tags, ui, wait, live);

    let riding = "", arriving = !!o.arrive;   // riding: "in" while the ferry comes in, "out" while it takes them to town
    let P = null, opening = null, D = null, v = null, dead = false, where = "room", spot = null, shown = "", mapped = false, flat = false, carried = 0, bank = null, list = null, stop = null, typed = "", pick = "", sent = false, tipT = 0, toastT = 0, xp = 0, pad = null, padOn = false, tier = 0, fails = 0;
    const say = (t) => { live.textContent = ""; setTimeout(() => { live.textContent = t; }, 40); }, on = (t, n, f, h) => { t.addEventListener(n, f, h); ends.push(() => t.removeEventListener(n, f, h)); }, show = (e, yes) => { e.classList.toggle("off", !yes); e.inert = !yes; };
    const calm = () => less.matches, topic = (c) => topicOf(c) || c, tint = (id) => TINT[key + id] || "#B9D3EE", catId = (c) => (catOf(o.cls, c) || {}).id || "", rest = () => { if (!flat) stage.focus({ preventScroll: true }); };
    const look = () => { v = R.viewOf({ cls: o.cls, me: D && D.me, t: D && D.t, lamps: o.lamps() }); return v; };
    /** A share in words a student who is just starting can like: no wall of zeros. */
    const lit = (q) => (q >= 0.005 ? pct(q) : "Not lit yet"), upFrom = () => "up from " + Math.max(0, Math.round(v.ready * 100) - v.grew) + "% on " + dayWord(v.since);
    const isleState = () => Object.fromEntries(Object.entries(v.isles).map(([c, x]) => [c, { st: x.st, lamps: x.lamps }])), shares = () => Object.fromEntries(v.cats.map((c) => [c.id, c.share]));
    root.classList.toggle("calm", calm()); on(less, "change", () => root.classList.toggle("calm", calm()));

    /* ---------- small pieces ---------- */
    const pips = (n, cls) => { const p = el("span", "mp-pips " + (cls || "")); for (let i = 0; i < 3; i++) p.append(el("i", i < n ? "on" : "")); p.setAttribute("role", "img"); p.setAttribute("aria-label", plural(n, "lamp") + " of 3 lit"); return p; };
    const grew = (n, small) => { const s = el("span", "mp-grew" + (small ? " sm" : "")); s.append(icon("up"), el("b", null, String(n))); s.setAttribute("aria-label", "up " + n); return s; };
    const actions = (...l) => { const f = el("div", "mp-row"); l.filter(Boolean).forEach(([cls, t, fn, k]) => { const b = btn(cls, k ? null : t, fn); if (k) b.append(icon(k), el("span", null, t)); f.append(b); }); return f; };
    const stateChip = (x) => { const s = el("span", "mp-st " + x.st, x.fresh ? "Time for a refresh" : R.KID_WORD[x.st]); return s; };
    function bar(share, can, c) { const b = el("div", "mp-bar"), f = el("i"); b.style.setProperty("--c", c); f.style.width = Math.max(share ? 2 : 0, share * 100) + "%"; b.append(f); if (can > 0.02 && can < 0.99) { const m = el("em"); m.style.left = can * 100 + "%"; b.append(m); } b.setAttribute("role", "img"); b.setAttribute("aria-label", pct(share) + " lit. Your class has covered " + pct(can) + "."); return b; }

    /* ---------- the panel ---------- */
    function openPanel(k, build, wide) {
        if (k !== "stop") dropStop();   // the List or an island opened over a question: what was answered still counts
        shown = k; panel.className = panel.className.replace(/ (is|wide)-?\S*/g, "") + " is-" + k.split(":")[0] + (wide ? " wide" : ""); panel.replaceChildren(); panel.style.removeProperty("--c"); build(panel); const h = panel.querySelector("h2"); if (h) h.id = "mp-title"; panel.scrollTop = 0;
        root.dataset.panel = k.split(":")[0]; show(panel, true); bList.setAttribute("aria-expanded", String(k === "list")); if (P) { P.letGo(); } room(); tidy();
        const b = panel.querySelector("[data-first]") || panel.querySelector(".mp-main") || panel.querySelector("button"); if (b) b.focus({ preventScroll: true });
    }
    function close() { dropStop(); shown = ""; delete root.dataset.panel; bList.setAttribute("aria-expanded", "false"); if (flat) { listPanel(); return; } show(panel, false); room(); tidy(); rest(); }
    /** The picture moves over so the student stays in sight beside an open panel. */
    /* the whiteboard sits right above the question, however tall the question is */
    if (window.ResizeObserver) new ResizeObserver(() => root.style.setProperty("--ph", panel.offsetHeight + "px")).observe(panel);
    function room() { if (!P) return; if (!shown || mapped) { P.room(0, 0); return; } if (tall.matches) P.room(0, 0.24); else { const slate = root.classList.contains("slated") ? paper.offsetWidth + 14 : 0; P.room(Math.min(slate ? 0.38 : 0.24, (panel.offsetWidth + 24 + slate) / 2 / Math.max(1, root.clientWidth)), 0); } }
    on(tall, "change", room);
    /** What floats over the picture, for where they are and what is open. */
    function tidy() {
        const s = !shown && !mapped && !riding ? spot : null; root.classList.toggle("riding", !!riding); bSkip.hidden = riding !== "in"; bList.hidden = !!riding; bFerry.hidden = !!riding || flat || !P || !ferryOn(); root.dataset.where = where; root.classList.toggle("mapped", mapped); root.classList.toggle("paneled", !!shown);
        bHome.hidden = bMap.hidden = where !== "world" || flat || !!riding; bCarry.hidden = !carried || flat; bMap.setAttribute("aria-pressed", String(mapped)); bMap.lastChild.textContent = mapped ? "Close map" : "Map";
        if (carried) { bCarry.replaceChildren(icon("lamp"), el("span", null, plural(carried, "light"))); bCarry.setAttribute("aria-label", "You are carrying " + plural(carried, "light")); }
        const w = s && words(s); if (w) { pw.replaceChildren(el("b", null, w[0]), el("span", null, w[1])); prompt.style.setProperty("--c", w[2] || "#F2B33D"); } show(prompt, !!w); show(legend, mapped && !shown && !flat); if (mapped && !shown) key2(); show(next, !!v && !shown && !mapped && !flat && !riding && (where === "room" || !(s && s.kind === "isle")));
        sub.textContent = [o.nm, o.per ? o.per + " period" : ""].filter(Boolean).join(", ") + (o.sample ? ". Sample student" : "");
    }
    /** Beside the map: the sections, how much of each is lit, and what the marks mean. */
    function key2() {
        const ul = el("ul"); v.cats.forEach((c) => { const li = el("li"); li.style.setProperty("--c", tint(c.id)); li.append(el("i"), el("span", null, c.short), el("b", null, lit(c.share))); ul.append(li); });
        const p1 = el("p", "mp-small"); p1.append(pips(1), " lamps you lit by practicing"); legend.replaceChildren(el("h3", null, "Your map"), ul, p1, el("p", "mp-small", "Green islands with trees are lit by class work. Tap any island to go there."));
    }
    const words = (s) => (s.kind === "isle" ? (v.isles[s.code].lamps >= 3 ? ["All three lamps lit", "Practice " + s.code + " again", tint(catId(s.code))] : ["Light a lamp", s.code + " " + topic(s.code), tint(catId(s.code))]) : s.kind === "door" ? ["Walk out", v.cats.find((c) => c.id === s.cat).name, tint(s.cat)] : s.kind === "core" ? ["Your readiness", "What it means and how it grew"] : s.kind === "home" ? ["Go inside", "Back to your lighthouse"] : s.kind === "out" ? ["Walk out", ferryOn() ? "The landing and the ferry" : "The landing", "#F2B33D"] : s.kind === "ferry" ? ["Take the ferry", "Back to town", "#F2B33D"] : null);
    function use() { if (shown || mapped || riding || !spot || !P) return; const s = spot; Cel.play("tap"); if (s.kind === "isle") islePanel(s.code); else if (s.kind === "door") catPanel(s.cat); else if (s.kind === "core") readyPanel(); else if (s.kind === "home") go("room"); else if (s.kind === "out") go("world", "ferry"); else if (s.kind === "ferry") ferryOut(); }

    /* ---------- the ferry ---------- */
    const ferryOn = () => { try { return !!(o.ferry && o.ferry()); } catch { return false; } };
    /** They are ashore, or skipped the ride. */
    function landed() { if (riding !== "in") return; riding = ""; tidy(); howTo(); rest(); say("You're on the landing. Your lighthouse is straight ahead."); }
    function skipRide() { if (riding !== "in" || !P) return; riding = ""; go("room"); howTo(); }
    /** Aboard, off toward town, and then the page is the hub's again. From anywhere: the ones not at the landing are put beside the ferry first. */
    function ferryOut() {
        if (riding || !P) return; if (!ferryOn()) { tidy(); flash("The ferry isn't running right now."); return; }
        const off = () => { if (dead || !P) return; if (!ferryOn()) { riding = ""; tidy(); flash("The ferry isn't running right now."); return; } say("Off to town."); P.depart().then(() => leave("ferry")); };
        const there = spot && spot.kind === "ferry"; if (there) { if (shown) close(); if (mapped) mapOn(false); riding = "out"; tidy(); off(); } else { go("world", "gangway", off); riding = "out"; tidy(); }
    }

    /* ---------- the lobby's panels ---------- */
    function line(h) {   // their readiness over time, only against their own earlier work
        const W = 300, H = 84, a = h.map((x) => ({ t: Date.parse(x.d), v: x.v })), end = { t: Date.now(), v: v.ready }; if (a.length && end.t - a[a.length - 1].t > 2 * 864e5) a.push(end); if (a.length < 2) return null;
        const t0 = a[0].t, t1 = a[a.length - 1].t, m = Math.max(0.1, ...a.map((x) => x.v)) * 1.12, X = (t) => 8 + ((t - t0) / Math.max(1, t1 - t0)) * (W - 16), Y = (q) => H - 8 - (q / m) * (H - 18), p = a.map((x) => X(x.t).toFixed(1) + " " + Y(x.v).toFixed(1)), s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 " + W + " " + H); s.setAttribute("class", "mp-line"); s.setAttribute("role", "img"); s.setAttribute("aria-label", "Your readiness went from " + pct(a[0].v) + " on " + dayWord(h[0].d) + " to " + pct(v.ready) + " now.");
        s.innerHTML = '<path class="a" d="M' + p[0].split(" ")[0] + " " + (H - 8) + "L" + p.join("L") + "L" + p[p.length - 1].split(" ")[0] + " " + (H - 8) + 'Z"/><path class="l" d="M' + p.join("L") + '"/>' + a.map((x, i) => '<circle cx="' + X(x.t).toFixed(1) + '" cy="' + Y(x.v).toFixed(1) + '" r="' + (i === a.length - 1 ? 5 : 3) + '"/>').join(""); const f = el("figure", "mp-fig"), c = el("figcaption"); c.append(el("span", null, dayWord(h[0].d) + ", " + pct(a[0].v)), el("span", null, "Now, " + pct(v.ready))); f.append(s, c); return f;
    }
    function readyPanel() {
        openPanel("ready", (p) => {
            const n = { secure: 0, developing: 0, notyet: 0, none: 0 }; Object.values(v.isles).forEach((x) => n[x.st]++);
            const h = el("div", "mp-big"); if (v.any) h.append(el("b", null, pct(v.ready)), el("span", null, "of the ACAP map is lit by your class work.")); else h.append(el("b", "w", "Ready to light")); p.append(el("p", "mp-tag", "Your readiness"), el("h2", "mp-sr", "Your readiness: " + (v.any ? pct(v.ready) : "ready to light")), h, bar(v.ready, v.can, "#F2B33D"));
            p.append(el("p", "mp-d", (v.can > 0 ? "Your class has covered " + pct(v.can) + " of the map so far (the mark on the bar). " : "") + (v.grew ? "You're " + upFrom() + "." : v.any ? "Every quiz, test and bellringer can light up more." : "Your first quiz, test or bellringer starts to fill it.")));
            const g = line(v.hist); if (g) p.append(g);
            const c = el("ul", "mp-count"); [["secure", "Secure"], ["developing", "Getting there"], ["notyet", "Just starting"], ["none", "Not checked yet"]].forEach(([k, t]) => { const li = el("li", k); li.append(el("b", null, String(n[k])), el("span", null, t)); c.append(li); }); p.append(c);
            if (v.next.length) { p.append(el("h3", null, "What helps most next")); const ul = el("ul", "mp-list"); v.next.slice(0, 3).forEach((x) => ul.append(rowOf(x.code, x.why))); p.append(ul); }
            p.append(el("p", "mp-small", "This comes from your tests, quizzes, bellringers, assignments and class games. A secure standard counts in full, and one that's getting there counts half. It's not a grade, and it doesn't predict your ACAP score."), actions(v.next[0] && ["mp-main", "Go to my next stop", () => goTo(v.next[0].code)], ["mp-ghost", "Close", close]));
        });
    }
    /** One standard as a row: where it stands, its lamps, and a way there. */
    function rowOf(c, why) {
        const x = v.isles[c], li = el("li"), t = el("div", "mp-rt"), a = btn("mp-go", flat ? "Open" : "Go", () => (flat ? islePanel(c) : goTo(c))); li.style.setProperty("--c", tint(catId(c))); const h = el("b"); h.append(el("i", null, c), " " + topic(c)); const s = el("span", "mp-rs"); s.append(stateChip(x), pips(x.lamps)); t.append(h, s); if (why) t.append(el("small", null, why)); a.setAttribute("aria-label", (flat ? "Open " : "Go to ") + c + " " + topic(c)); li.append(t, a); return li;
    }
    function catPanel(id) {
        const c = v.cats.find((x) => x.id === id); if (!c) return;
        openPanel("cat:" + id, (p) => {
            p.style.setProperty("--c", tint(id)); const h = el("div", "mp-big"); if (c.share >= 0.005) h.append(el("b", null, pct(c.share)), el("span", null, "of this path is lit by your class work.")); else h.append(el("b", "w", "Ready to light"));
            p.append(el("p", "mp-tag", plural(c.codes.length, "stop") + ", " + c.pts + " of the " + v.total + " ACAP points"), el("h2", null, c.name), h, bar(c.share, c.can, tint(id))); if (c.grew) p.append(el("p", "mp-d", "Up " + c.grew + " since " + dayWord(v.since) + ".")); else if (c.can < 0.02) p.append(el("p", "mp-d", "Your class hasn't started this path yet. You can explore it now."));
            const ul = el("ul", "mp-list"); c.codes.forEach((k) => ul.append(rowOf(k))); p.append(ul, actions(["mp-main", "Walk out on this path", () => go("world", id), "walk"], ["mp-ghost", "Close", close]));
        });
    }
    function listPanel() {
        openPanel("list", (p) => {
            const h = el("div", "mp-shead"); h.append(el("h2", null, flat ? "Your path" : "Every stop")); if (!flat) h.append(btn("mp-x", "Close", close)); p.append(h);
            if (flat) { const b = el("div", "mp-big"); if (v.any) b.append(el("b", null, pct(v.ready)), el("span", null, "of the ACAP map is lit by your class work" + (v.grew ? ", " + upFrom() : "") + ".")); else b.append(el("b", "w", "Ready to light")); const m = btn("mp-ghost", "What this means", readyPanel), f = el("div", "mp-two"); f.append(m); if (can3d) f.append(btn("mp-ghost", "Walk it in 3D", walkAgain)); p.append(b, bar(v.ready, v.can, "#F2B33D"), f); }
            if (v.next[0]) { p.append(el("h3", null, "Next stop")); const ul = el("ul", "mp-list first"); ul.append(rowOf(v.next[0].code, v.next[0].why)); p.append(ul); }
            v.cats.forEach((c) => { const t = el("h3"); t.style.setProperty("--c", tint(c.id)); t.append(el("span", null, c.name), el("em", null, lit(c.share))); const ul = el("ul", "mp-list"); c.codes.forEach((k) => ul.append(rowOf(k))); p.append(t, ul); });
        }, true);
    }

    /* ---------- an island ---------- */
    function islePanel(c, fromMap) {
        const x = v.isles[c], cat = v.cats.find((q) => q.codes.includes(c)), first = Q.startAt(x.st, x.lamps), info = P ? P.map.isles.find((i) => i.code === c) : mapFor(o.cls).isles.find((i) => i.code === c);
        openPanel("isle:" + c, (p) => {
            p.style.setProperty("--c", tint(cat.id)); p.append(el("p", "mp-tag", cat.short + ", standard " + c), el("h2", null, topic(c))); const s = el("p", "mp-d mp-inl"); s.append("In class: ", stateChip(x)); p.append(s);
            if (fromMap && !flat) { p.append(pips(x.lamps, "big")); }
            else {
                const ul = el("ul", "mp-lamps"); [1, 2, 3].forEach((l) => { const lit = x.lamps >= l, li = el("li", lit ? "lit" : ""), b = btn("mp-lamp" + (l === first && x.lamps < 3 ? " first" : ""), null, () => startStop(c, l)); b.append(icon("lamp")); const t = el("span"); t.append(el("b", null, Q.LEVEL[l]), el("small", null, lit ? "Lit. Practice it again any time" : ["", "Get ready for the standard", "What the standard asks for", "Harder than the standard asks"][l])); b.append(t, el("em", null, lit ? "Again" : l === first ? "Start here" : "Try it")); if (l === first) b.dataset.first = "1"; li.append(b); ul.append(li); });
                p.append(el("p", "mp-small", "Three right answers light a lamp. Take your time. A miss shows you how, and nothing is taken away."), ul);
            }
            const helps = info.lights.filter((k) => v.isles[k]), needs = info.needs.filter((k) => v.isles[k]); if (needs.length) p.append(el("p", "mp-d", "Builds on " + listWords(needs.map((k) => k + " " + topic(k))) + ".")); if (helps.length) p.append(el("p", "mp-d", "Helps with " + listWords(helps.map((k) => k + " " + topic(k))) + "."));
            p.append(fromMap && !flat ? actions(["mp-main", "Walk there", () => { mapOn(false); goTo(c); }, "walk"], ["mp-ghost", "Jump there", () => { mapOn(false); go("world", c); }], ["mp-ghost", "Close", close]) : actions(["mp-ghost", flat ? "Back to your path" : "Keep exploring", close]));
        });
        if (P) P.face(c);
    }

    /* ---------- a stop: the questions that light a lamp ---------- */
    async function startStop(c, lvl) {
        const mine = ++turn; dropStop(); shown = "stop"; openPanel("stop", (p) => p.append(el("p", "mp-d mp-load", "Getting your questions…")));
        try {
            bank = bank || await import("./freshAll.js?v=4"); if (!Q.freshOn(bank, c, lvl).length && !list) { list = (await (key === "7" ? import("../data/stdbank/g7.js?v=6") : import("../data/stdbank/g8.js?v=6"))).default.items; }
        } catch (e) { if (!dead && shown === "stop" && mine === turn) openPanel("oops", (p) => p.append(el("h2", null, "The questions didn't load"), el("p", "mp-d", "Check the wifi and try again."), actions(["mp-main", "Try again", () => startStop(c, lvl)], ["mp-ghost", "Close", close]))); return; }
        if (dead || shown !== "stop" || mine !== turn) return; const s = Q.newStop({ code: c, lvl, seed: Math.floor(Math.random() * 4e9), bank, list }); if (!s) { islePanel(c); return; }
        stop = s; typed = pick = ""; sent = false; xp = 0; if (P) P.face(c); draw(); if (choice && choice !== "off") paperOnNow(true);
    }
    /** The questions done go in the waiting list, once. */
    function endStop() { if (!stop || sent || !stop.log.length) { stop = null; return; } sent = true; xp = o.add(Q.stopRound(stop)) || 0; look(); if (stop.over !== "lit") stop = null; }
    function dropStop() { endStop(); stop = null; paperOff(); }
    let turn = 0;
    const can = () => (stop.item.how.typed ? !!readNum(typed) : !!pick);
    function check() {
        if (!stop || stop.last || !can()) return; const c = stop.code, l = stop.lvl, had = v.isles[c].lamps; stop = Q.answerStop(stop, stop.item.how.typed ? typed : pick); Cel.play(stop.last.ok ? (stop.over === "lit" ? "win" : "in") : "miss");
        if (stop.last.ok && P) { P.spark(c, l - 1); P.play(stop.over === "lit" ? "dance" : "cheer"); }
        if (stop.over === "lit") { endStop(); const n = v.isles[c].lamps; stop.fresh = n > had; if (stop.fresh) { carried++; if (P) { P.carry(carried); setTimeout(() => { if (P && !dead) P.lit(c, { lamps: n }); }, calm() ? 0 : 650); } } tidy(); }
        draw(true);
    }
    function onward() { if (!stop || !stop.last) return; if (stop.over) { over(); return; } const n = Q.nextAsk(stop, bank, list); typed = pick = ""; if (pad) pad.clear(); if (!n) { stop.over = "rest"; over(); return; } stop = n; draw(); }
    function type(k) {
        if (!stop || stop.last || !stop.item.how.typed) return; let t = typed;
        if (k === "del") t = t.slice(0, -1); else if (k === "±") t = t.startsWith("-") ? t.slice(1) : "-" + t; else if (k === " ") { if (/^-?\d+$/.test(t)) t += " "; } else if (k === "/") { if (/\d$/.test(t) && !/[/.]/.test(t)) t += "/"; } else if (k === ".") { if (!/[./ ]/.test(t)) t += "."; } else if (t.length < 12) t += k;
        if (t !== typed) { typed = t; const b = panel.querySelector(".mp-ans b"), g = panel.querySelector(".mp-check"); if (b) b.textContent = typed === "" ? "?" : shownNum(); if (g) g.disabled = !can(); }
    }
    const shownNum = () => typed.replace("-", "−").replace(/ $/, " _");
    function draw(answered) {
        const it = stop.item, L = stop.last, build = (p) => {
            p.style.setProperty("--c", tint(catId(stop.code))); const h = el("div", "mp-qh"), w = el("div"), sp = el("div", "mp-sparks"); w.append(el("b", null, stop.code + " " + topic(stop.code)), el("span", null, Q.LEVEL[stop.lvl] + (it.back ? ", same kind with new numbers" : ""))); for (let i = 0; i < Q.NEED; i++) sp.append(el("i", i < stop.sparks ? "on" : "")); sp.setAttribute("role", "img"); sp.setAttribute("aria-label", stop.sparks + " of " + Q.NEED + " right answers"); h.append(w, sp); p.append(el("h2", "mp-sr", "Question " + (stop.i + 1)), h);
            const body = el("div", "mp-q"); body.append(math("div", "mp-text", it.q));
            if (it.how.typed) { const a = el("div", "mp-ans" + (L ? (L.ok ? " ok" : " no") : "")); if (it.how.pre) a.append(el("span", null, it.how.pre)); a.append(el("b", null, typed === "" ? "?" : shownNum())); if (it.how.unit) a.append(el("span", null, it.how.unit.trim())); body.append(a); }
            else { const g = el("div", "mp-ch"); g.setAttribute("role", "group"); g.setAttribute("aria-label", "Choices"); it.ch.forEach((x, k) => { const b = btn("mp-chb" + (L && x === it.a ? " ok" : L && x === pick ? " no" : ""), null, () => { if (stop.last) return; pick = x; [...g.children].forEach((q) => q.setAttribute("aria-pressed", String(q === b))); panel.querySelector(".mp-check").disabled = false; }); b.append(el("i", null, "ABCDE"[k]), math("span", null, x)); b.setAttribute("aria-pressed", String(pick === x)); b.disabled = !!L; g.append(b); }); const len = it.ch.some((x) => /\[\[/.test(x)) ? 99 : Math.max(...it.ch.map((x) => String(x).length)); if (len < 19) g.classList.add("two"); if (len < 14) g.classList.add("short"); body.append(g); }
            p.append(body);
            if (!L) { if (it.how.typed) p.append(keys()); const go2 = btn("mp-main mp-check", "Check", check); go2.disabled = !can(); const wb = btn("mp-ghost mp-wb", null, () => (padOn ? putAway() : paperOnNow())); wb.append(icon("pen"), el("span", null, padOn ? "Put it away" : "Work it out")); wb.setAttribute("aria-pressed", String(padOn)); const f = el("div", "mp-row"); f.append(go2, wb, btn("mp-ghost", "Stop here", close)); p.append(f); return; }
            const m = el("div", "mp-msg " + (L.ok ? "good" : "how")); m.setAttribute("role", "status");
            if (L.ok) m.append(el("b", null, stop.over === "lit" ? "Right! That lights the lamp." : "Right! " + plural(Q.NEED - stop.sparks, "more spark") + " to light it."));
            else { m.append(el("b", null, "Not yet. Here's how:")); if ((it.st || []).length) { const ol = el("ol"); it.st.forEach((s) => ol.append(math("li", null, s))); m.append(ol); } const an = el("p"); an.append("The answer is ", math("b", null, it.a), "."); m.append(an); }
            const go3 = btn("mp-main", stop.over === "lit" ? "See your lamp" : stop.over ? "Finish" : L.ok || !Q.freshOn(bank, stop.code, stop.lvl).length ? "Next question" : "Try one like it", onward); go3.dataset.first = "1"; const f = el("div", "mp-row"); f.append(go3); p.append(m, f);
        };
        if (shown === "stop" && !panel.classList.contains("off")) { const y = panel.scrollTop; panel.replaceChildren(); build(panel); if (answered) { const m = panel.querySelector(".mp-msg"); panel.scrollTop = y; if (m) m.scrollIntoView({ block: "nearest" }); } else panel.scrollTop = 0; const b = panel.querySelector("[data-first]"); if (b) b.focus({ preventScroll: true }); else { panel.tabIndex = -1; panel.focus({ preventScroll: true }); } say(answered ? (L.ok ? "Right." : "Not yet. The answer is " + it.a) : it.q.replace(/\[\[.*?\]\]/g, "")); root.dataset.panel = "stop"; }
        else openPanel("stop", build);
    }
    function keys() { const w = el("div", "mp-keys"); ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "±", ".", "/", " ", "del"].forEach((k) => { const b = btn("mp-key", k === "del" ? null : k === "±" ? "−/+" : k === " " ? "1 ½" : k, () => type(k)); if (k === "del") b.append(icon("del")); const s = { del: "Delete", "±": "Make it negative or positive", ".": "Decimal point", "/": "Fraction bar", " ": "Space, for a whole number and a fraction like 1 2/3" }[k]; if (s) b.setAttribute("aria-label", s); w.append(b); }); return w; }
    function over() {
        const s = stop, c = s.code, lit = s.over === "lit", x = v.isles[c], info = mapFor(o.cls).isles.find((i) => i.code === c); paperOff(); if (!lit) { endStop(); look(); } stop = null; const r = s.log.filter((q) => q[2]).length;
        openPanel("over", (p) => {
            p.style.setProperty("--c", tint(catId(c)));
            if (lit) {
                p.append(el("p", "mp-tag", c + " " + topic(c)), el("h2", "mp-won", s.fresh ? Q.LEVEL[s.lvl] + " lamp lit!" : "Still got it!"), pips(v.isles[c].lamps, "big"), el("p", "mp-d", r + " of " + s.log.length + " right." + (xp ? " +" + xp + " XP." : "")));
                const helps = info.lights.filter((k) => v.isles[k]); if (helps.length) p.append(el("p", "mp-d", (flat ? "This one also helps with " : "See the light reach over the water? This one also helps with ") + listWords(helps.map((k) => k + " " + topic(k))) + "."));
                if (carried && !flat) p.append(el("p", "mp-d", "You're carrying " + plural(carried, "light") + ". Bring " + (carried === 1 ? "it" : "them") + " home to the lighthouse any time."));
                p.append(actions(v.isles[c].lamps < 3 && ["mp-main", "Light " + Q.LEVEL[v.isles[c].lamps + 1], () => startStop(c, v.isles[c].lamps + 1)], carried && !flat && [v.isles[c].lamps < 3 ? "mp-ghost" : "mp-main", carried === 1 ? "Carry it home" : "Carry them home", carryHome, "home"], ["mp-ghost", flat ? "Back to your path" : "Keep exploring", close]));
            } else {
                const low = s.lvl > 1 && x.lamps < s.lvl - 1, need = info.needs.filter((k) => v.isles[k] && v.isles[k].lamps < 2 && v.isles[k].st !== "secure")[0];
                p.append(el("p", "mp-tag", c + " " + topic(c)), el("h2", null, r ? "Good work. " + r + " right so far" : "Good work sticking with it"), el("p", "mp-d", "This lamp needs a little more. " + (low ? "The " + Q.LEVEL[s.lvl - 1] + " lamp is a good way in." : need ? need + " " + topic(need) + " is a good warm-up for this one." : "Have another look at the steps, then try again.") + (xp ? " +" + xp + " XP." : "")));
                p.append(actions(low ? ["mp-main", "Try " + Q.LEVEL[s.lvl - 1], () => startStop(c, s.lvl - 1)] : ["mp-main", "Try again", () => startStop(c, s.lvl)], need && !low && ["mp-ghost", "Go to " + need, () => (flat ? islePanel(need) : goTo(need))], ["mp-ghost", flat ? "Back to your path" : "Keep exploring", close]));
            }
        }); nextCard();
    }
    /* The site's own whiteboard beside the question, the way Depth Finder has it (Dec 22, Eddie: "I want the white board to
       appear to show their work if wanted", "use the same concept depth finder uses"): Work it out brings a small slate with
       the place still in sight, and Bigger gives it most of the screen. A tablet or a phone goes straight to the big one.
       Once it is out it comes with every question until they put it away. Nothing on it is saved. */
    let padLoad = null, size = "", choice = "";   // choice: what they last picked this visit: small, big or off
    const roomy = () => !flat && !tall.matches && root.clientWidth >= 1180 && root.clientHeight >= 540;
    const sheet = (path) => new Promise((done) => { const href = new URL(path, import.meta.url).href; if (document.querySelector('link[href="' + href + '"]')) { done(); return; } const l = el("link"); l.rel = "stylesheet"; l.onload = l.onerror = () => done(); l.href = href; document.head.append(l); });
    const pbar = el("div", "mp-pbar"), bSize = btn("mp-pb", "", () => { choice = size === "small" ? "big" : "small"; paperSize(); }), bShut = btn("mp-pb x", null, () => putAway()); bShut.append(icon("x")); bShut.setAttribute("aria-label", "Put the whiteboard away"); pbar.append(el("b", null, "Slate"), bSize, bShut);
    function paperSize() {
        size = !padOn ? "" : roomy() && choice !== "big" ? "small" : "big"; root.classList.toggle("slated", size === "small"); root.classList.toggle("papered", size === "big"); pbar.hidden = !roomy(); bSize.textContent = size === "small" ? "Bigger" : "Smaller"; bSize.setAttribute("aria-label", size === "small" ? "Make the whiteboard bigger" : "Make the whiteboard smaller");
        const b = panel.querySelector(".mp-wb"); if (b) { b.setAttribute("aria-pressed", String(padOn)); b.lastChild.textContent = padOn ? "Put it away" : "Work it out"; } room();
    }
    on(window, "resize", () => { if (padOn) paperSize(); });
    /** auto: it came along with the next question, so one that doesn't load says nothing. */
    async function paperOnNow(auto) {
        padOn = true; const mine = stop; if (!auto) choice = roomy() ? "small" : "big";
        try { padLoad = padLoad || Promise.all([import("./studentPad.js?v=10"), sheet("../css/wb.css?v=13"), sheet("../css/padbar.css?v=5")]); const [m] = await padLoad; if (dead || !padOn || shown !== "stop") return; pad = thePad = thePad || m.createStudentPad({ grow: true, zoom: false }); paper.classList.remove("off"); paperSize(); if (!paper.firstChild) { const h = el("div", "wbpaper ppaper mp-sheet"); paper.append(pbar, h); pad.mount(h); pad.clear(); } }
        catch (e) { padLoad = null; padOn = false; paper.classList.add("off"); paperSize(); if (mine === stop && !auto) flash("The whiteboard didn't load. Check the wifi and try again."); }
    }
    function paperOff() { padOn = false; paper.classList.add("off"); paperSize(); if (!stop && pad) pad.clear(); }
    function putAway() { choice = "off"; paperOff(); const b = panel.querySelector(".mp-wb"); if (b) b.focus({ preventScroll: true }); }

    /* ---------- getting around ---------- */
    function nextCard() {
        const x = v.next[0]; next.replaceChildren(); if (!x) return; const h = el("b"); h.append(el("i", null, x.code), " " + topic(x.code)); next.style.setProperty("--c", tint(catId(x.code))); const g = btn("mp-main sm", null, () => goTo(x.code)); g.append(icon("walk"), el("span", null, "Take me there")); const t = el("div"); t.append(el("p", "mp-tag", "Next stop"), h, el("p", "mp-small", x.why)); next.append(t, g); if (P) P.next(x.code);
    }
    function blinkNow(fn) { if (calm()) { fn(); return; } blink.classList.remove("go"); void blink.offsetWidth; blink.classList.add("go"); setTimeout(() => { if (!dead) fn(); }, 150); }
    function go(w, to, then) { if (!P) return; if (shown) { dropStop(); shown = ""; delete root.dataset.panel; show(panel, false); bList.setAttribute("aria-expanded", "false"); } mapped = false; P.over(false); blinkNow(() => { P.go(w, to); room(); tidy(); rest(); say(w === "room" ? "Inside your lighthouse." : "Out on the water."); if (then) then(); }); }
    /** Off to a stop on foot: out of the lighthouse first when they are inside. */
    function goTo(c) { if (!P) { islePanel(c); return; } const walk = () => { P.walkTo(c, () => { if (!shown && !mapped) say("You're at " + c + " " + topic(c) + "."); }); }; if (where === "room") go("world", catId(c), walk); else { if (shown) close(); walk(); rest(); } }
    function carryHome() { close(); P.walkTo("home"); }
    function mapOn(yes) { if (!P || where !== "world") return; if (yes && shown) close(); mapped = yes; P.over(yes); root.classList.toggle("mapped", yes); room(); tidy(); if (!yes) rest(); say(yes ? "The whole map. Tap an island, or use the List." : "Map closed."); }
    function flash(t, ms = 5200) { toast.replaceChildren(el("p", null, t)); show(toast, true); clearTimeout(toastT); toastT = setTimeout(() => show(toast, false), ms); }
    /** Home with the lights: they go up into the lighthouse, and that is when everything so far is saved. (By the Lighthouse button too.) */
    function home(yes) { if (!yes || !carried) return; const n = carried; carried = 0; P.carry(0); P.play("cheer"); if (where === "world") P.bring(n, () => Cel.play("win")); else Cel.play("win"); flash(plural(n, "light") + " home! " + v.lit + " of " + Object.keys(v.isles).length * 3 + " lamps lit on your path."); o.flush(); tidy(); }

    /* ---------- the names over islands and archways ---------- */
    const made = new Map();
    let hdW = 0, hdH = 60;   // under the top buttons, never behind them
    function label(l, over2) {
        const seen = new Set(), put = [], wide = root.clientWidth; if (wide !== hdW) { hdW = wide; hdH = top.offsetHeight + 4; }
        for (const x of l) {
            const k = x.ferry ? "ferry" : x.core ? "core" : x.cat ? "c" + x.cat : (over2 ? "m" : "i") + x.code; let e = made.get(k); if (!e) { e = el("div", "mp-tagb " + (x.core ? "core" : x.cat ? "arch" : over2 ? "dot" : "isle")); made.set(k, e); tags.append(e); }
            const q = x.ferry ? (ferryOn() ? "Ferry to town" : "Landing") : x.core ? pct(v.ready) : x.cat ? v.cats.find((c) => c.id === x.cat) : v.isles[x.code], sig = x.core || x.ferry ? q : x.cat ? pct(q.share) + q.grew : q.lamps + q.st + (x.code === (v.next[0] || {}).code); if (e._s !== sig) {
                e._s = sig; e.replaceChildren(); if (x.ferry) { e.style.setProperty("--c", "#F2B33D"); e.append(el("b", null, q)); } else if (x.core) { e.classList.toggle("new", !v.any); e.append(el("span", null, v.any ? "Readiness" : "Your lighthouse"), el("b", null, v.any ? q : "Ready to light")); } else if (x.cat) { e.style.setProperty("--c", x.tint); const r = el("span", "r"); r.append(el("b", q.share >= 0.005 ? "" : "w", lit(q.share))); if (q.grew) r.append(grew(q.grew, true)); e.append(el("span", "n", q.short), r); } else { e.style.setProperty("--c", x.tint); const isNext = x.code === (v.next[0] || {}).code; e.classList.toggle("nx", isNext); e.dataset.st = q.st; e.append(el("b", null, x.code)); if (!over2) e.append(el("span", "n", topic(x.code))); e.append(pips(q.lamps)); } e._w = 0; }
            if (!e._w) { e._w = e.offsetWidth || 80; e._h = e.offsetHeight || 30; }
            const hw = e._w / 2, cx = x.core || over2 ? x.x : Math.max(hw + 6, Math.min(wide - hw - 6, x.x)), up = over2 || x.core ? x.y - e._h / 2 : x.y - e._h - (x.cat ? 0 : 14), y0 = over2 || x.core ? up : Math.max(hdH, up), gap = over2 ? -4 : 2, hit = !x.core && (Math.abs(cx - x.x) > hw + 20 || y0 - up > 70) || put.some((b) => cx - hw < b[2] + gap && cx + hw > b[0] - gap && y0 < b[3] + gap && y0 + e._h > b[1] - gap); seen.add(k);
            e.classList.toggle("no", hit); if (!hit) put.push([cx - hw, y0, cx + hw, y0 + e._h]); const tr = "translate(" + (cx - hw).toFixed(1) + "px," + y0.toFixed(1) + "px)"; if (e._t !== tr) { e._t = tr; e.style.transform = tr; }
        }
        made.forEach((e, k) => { if (!seen.has(k)) e.classList.add("no"); });
    }

    /* ---------- keys ---------- */
    const WALK = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
    on(document, "keydown", (e) => {
        if (dead || e.ctrlKey || e.metaKey || e.altKey || document.querySelector(".cel")) return; const t = e.target; if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return; const k = e.key, low = k.length === 1 ? k.toLowerCase() : k, hit = (f) => { e.preventDefault(); e.stopPropagation(); if (!e.repeat || k === "Backspace") f(); };
        if (e.repeat && k === "Enter") { e.preventDefault(); return; }   // Enter held down doesn't run past the answer
        if (riding) { if (riding === "in" && (k === "Escape" || low === "e" || ((k === "Enter" || k === " ") && !(t && t.tagName === "BUTTON")))) hit(skipRide); return; }   // on the ferry there is one thing to press
        if (k === "Escape") { if (padOn) hit(paperOff); else if (shown && !flat) hit(close); else if (shown && flat && shown !== "list") hit(close); else if (mapped) hit(() => mapOn(false)); return; }
        if (shown === "stop" && stop) {
            if (stop.last) { if (k === "Enter" && !(t && t.tagName === "BUTTON")) hit(onward); return; }
            if (k === "Enter" && !(t && t.tagName === "BUTTON" && !t.classList.contains("mp-chb") && !t.classList.contains("mp-key"))) return hit(check);
            if (stop.item.how.typed) { if (/^[0-9./]$/.test(k) || (k === " " && !(t && t.tagName === "BUTTON"))) hit(() => type(k)); else if (k === "-") hit(() => type("±")); else if (k === "Backspace") hit(() => type("del")); } else { const n = "abcde".indexOf(low); if (k.length === 1 && n >= 0 && stop.item.ch[n] != null) hit(() => panel.querySelectorAll(".mp-chb")[n].click()); } return;
        }
        if (shown || !P) return; if (k === "Shift") P.key("run", true);
        if (WALK[low] || WALK[k]) { e.preventDefault(); if (mapped) mapOn(false); P.key(WALK[low] || WALK[k], true); hideTip(); return; }
        if (t && t.tagName === "BUTTON" && (k === "Enter" || k === " ")) return; if (low === "e" || k === "Enter") hit(use); else if (low === "m") hit(() => mapOn(!mapped)); else if (low === "l") hit(listPanel);
    });
    // Space draws on the whiteboard while the pointer is on it, and presses a button that has the cursor; right after a number was typed it is the space in 1 2/3
    let typedAt = 0, otherAt = 0; const other = () => { otherAt = performance.now(); }; on(paper, "pointermove", other, { passive: true }); on(root, "pointerdown", other, { passive: true });
    on(window, "keydown", (e) => {
        if (e.key === "Tab") other(); if (shown !== "stop" || !stop || stop.last || !stop.item.how.typed || e.ctrlKey || e.metaKey || e.altKey) return;
        if (/^[0-9./]$/.test(e.key)) typedAt = performance.now(); else if (e.key === " " && typedAt > otherAt) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) type(" "); }
    }, true);
    on(document, "keyup", (e) => { if (!P) return; const k = e.key, low = k.length === 1 ? k.toLowerCase() : k; if (k === "Shift") P.key("run", false); if (WALK[low] || WALK[k]) P.key(WALK[low] || WALK[k], false); }); on(window, "blur", () => P && P.letGo());
    on(root, "pointerdown", (e) => { root.classList.toggle("touch", e.pointerType === "touch"); hideTip(); }, { passive: true });
    const hideTip = () => { if (tip.classList.contains("off") || performance.now() - tipT < 1500) return; show(tip, false); };
    function howTo() { let was = 0; try { was = +localStorage.getItem(SEEN) || 0; localStorage.setItem(SEEN, String(was + 1)); } catch { /* fine */ } if (was > 2) return; tip.replaceChildren(...[[["←", "↑", "↓", "→"], "walk"], [["Drag"], "look round"], [["Tap"], "go there"]].map(([ks, w]) => { const li = el("li"), d = el("div"); ks.forEach((x) => d.append(el("kbd", null, x))); li.append(d, el("span", null, w)); return li; })); tipT = performance.now(); show(tip, true); setTimeout(() => !dead && show(tip, false), 11000); }

    /* ---------- opening, and going ---------- */
    const waitFor = (...n) => { wait.replaceChildren(...n); wait.hidden = false; };
    let voyage = o.over || null; const ashoreNow = () => { const c = voyage; voyage = null; if (c) c.end(); };   // the crossing goes when there is something to see here
    let again = false, can3d = false; const rested = () => { try { const t = +localStorage.getItem(REST); return t > 0 && Date.now() - t < REST_MS; } catch { return false; } };
    /** From the list back to the 3D (they picked the list, or this Chromebook was slow last time). */
    async function walkAgain() { const m = await import("./path3d.js?v=15").catch(() => null); if (dead) return; if (!m) { flash("The 3D didn't load. Check the wifi and try again."); return; } again = true; flat = false; shown = ""; delete root.dataset.panel; root.classList.remove("flat", "ready"); show(panel, false); try { localStorage.removeItem(REST); } catch { /* fine */ } waitFor(el("i", "mp-spin"), el("p", null, "Lighting your lamp…")); setTimeout(() => !dead && start(m), 30); }
    async function open() {
        waitFor(el("i", "mp-spin"), el("p", null, "Lighting your lamp…")); let m = null;
        try { const three = import("./path3d.js?v=15").catch(() => null); D = await o.load(); m = await three; if (document.fonts && document.fonts.load) await Promise.race([document.fonts.load("700 40px 'Bricolage Grotesque'"), new Promise((r) => setTimeout(r, 1200))]).catch(() => {}); }
        catch (e) { if (dead) return; ashoreNow(); waitFor(el("p", null, (e && e.message) || "Your path didn't load. Check the wifi and try again."), actions(["mp-main", "Try again", open], ["mp-ghost", "Back to the hub", () => leave("")])); wait.querySelector("button").focus(); return; }
        if (dead) return; if (D && D.off) { leave("off"); return; } look(); nextCard();
        if (!m || o.flat || (rested() && !again)) { can3d = !!m; plain(o.flat || m ? "" : "The 3D didn't load, so here's your path as a list."); return; }
        if (voyage) { await voyage.up(); if (dead) return; }   // the ride is on the screen first, then this is made behind it
        start(m);
    }
    async function start(m) {
        const mine = (opening = {}), going = () => !dead && opening === mine; let got = null;
        const come = arriving && !calm(); arriving = false; riding = come ? "in" : ""; tidy();
        try { got = await m.openPath(stage, { get ferry() { return ferryOn(); }, arrive: come, breathe: voyage ? voyage.breathe : null, begin: voyage ? voyage.land : null, held(f) { mine.stop = f; }, cls: o.cls === "7th" ? "7th" : "8th", look: o.lk(), isles: isleState(), ready: v.ready, cats: shares(), next: (v.next[0] || {}).code || "", where: "room", tier, calm: calm(), on: { spot(s) { spot = s; tidy(); }, use(s) { if (s.kind !== "map") return; if (s.ferry) { mapOn(false); P.walkTo("ferry"); say("Walking to the landing."); } else islePanel(s.code, true); }, label, moved(w) { where = w; spot = null; tidy(); if (w === "room" && P) home(true); }, home(yes) { if (where === "world") home(yes); }, landed, gone(why) { P = null; if (!going()) return; if (riding === "out") { leave("ferry"); return; } riding = ""; if (why === "slow") try { localStorage.setItem(REST, String(Date.now())); } catch { /* fine */ } if (why === "lost" && fails++ < 1) { if (shown) flash("Setting the picture up again…", 2500); else waitFor(el("i", "mp-spin"), el("p", null, "Setting the picture up again…")); setTimeout(() => !dead && start(m), 400); return; } plain(why === "slow" ? "The 3D runs slowly on this Chromebook, so here's your path as a list. Every stop works the same." : "The 3D stopped on this Chromebook, so here's your path as a list. Every stop works the same."); } } }); }
        catch (e) { if (!going()) return; console.error(e); P = null; riding = ""; plain("The 3D didn't open on this Chromebook, so here's your path as a list. Every stop works the same."); return; }
        if (!going()) { got.stop(); return; } P = got;
        const cut = !!voyage && voyage.why === "skip"; ashoreNow();
        window.__mp = o.sample ? { P, v: () => v, D, stop: () => stop, type } : undefined; wait.hidden = true; root.classList.add("ready"); tidy(); room(); if (riding === "in" && cut) { skipRide(); say("Inside your lighthouse."); return; }   // they skipped the crossing: the rest of the ride too
        if (riding === "in") { bSkip.focus({ preventScroll: true }); say("The ferry is coming in to your lighthouse. Skip the ride is a button here."); return; } howTo(); rest(); say("Inside your lighthouse. " + (v.any ? "Readiness " + pct(v.ready) + "." : "Ready to light."));
    }
    function plain(why) { ashoreNow(); flat = true; riding = ""; mapped = false; where = "room"; made.forEach((e) => e.remove()); made.clear(); root.classList.add("flat", "ready"); wait.hidden = true; if (shown === "stop" && stop && !stop.over) { tidy(); } else listPanel(); if (why) flash(why, 9000); }
    function leave(why) { if (dead) return; endStop(); shutDown(); o.flush(); o.left(why); }
    function shutDown() { dead = true; ashoreNow(); if (opening && opening.stop) opening.stop(); clearTimeout(toastT); ends.forEach((f) => f()); if (P) { P.stop(); P = null; } root.remove(); document.body.classList.remove("mp-on"); }
    document.body.classList.add("mp-on"); document.body.append(root); open();
    return { close() { if (dead) return; endStop(); shutDown(); }, sync() { if (dead || !v) return; look(); nextCard(); tidy(); }, get busy() { return !dead && !!stop && !stop.over && shown === "stop"; }, root };
}
