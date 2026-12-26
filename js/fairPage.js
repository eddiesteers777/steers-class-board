/* ==========================================
   Anchor Board — Fairwinds, the page round the 3D (Dec 24 2026, QUEUE 387): the fair on its own island, one zip line away from Anchor Harbor. The island, its places, and (Dec 25, QUEUE 389) the game at Castaway Greens.

   js/hub.js loads this file and css/fair.css only when a student rides out to it. It lies over the hub's page, which stays as it is underneath. Everything here is words, buttons and the map; the island is
   js/fair3d.js, its places js/fairPlaces.js. Nothing here saves and nothing is asked of a server. (Two small notes stay on the device: that the 3D was slow here, and that the tip has been seen.)
   Every place can be reached without walking: the Map button has the map and a list of all of them, and when 3D isn't there or is too slow, that is the whole page.

   A place with a game of its own (js/fairPlaces.js kind "game"): the game lies over all of this (js/hubSolo.js), the island waits behind it without drawing, and they come back to the same spot.

   makeFair(o) -> { close(), busy, root }
   o: { nm, per, cls, lk() their character, left(why), arrive: true to come in on the zip line, flat: true to open as the map and the list, at: a place's id to stand at it from the start (back from Kart Country), note: a line to say then,
        over: the crossing that is on while this page is made (js/crossing.js), or nothing,
        game(place): what is played there, or null: { t, d, counts (it counts for their game work: "3 of 10 right"; or ""), state: "ready" | "none" | "wait" | "err", play(done(xp)) } (js/hubArcade.js fair). Left out: nothing is }
   left why: "" they left, "zip" they rode home to town. Called once, when the page is already gone. close(): it goes without that. busy: they are on the zip line, wait a moment.
   With less motion there is no ride: they stand where the line lets you off, and the way home is at once.
========================================== */
import { PLACES, GROUPS } from "./fairPlaces.js?v=2";
import * as P2 from "./fairPlan.js?v=1";
const NS = "http://www.w3.org/2000/svg", TAU = Math.PI * 2;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const ICON = { x: '<path d="M6 6l12 12M18 6 6 18"/>', map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>', out: '<path d="M14 4h5v16h-5M4 12h10M10 8l4 4-4 4"/>', zip: '<path d="M2 5l20 5M12 7.5V10M12 10l-3.5 5M12 10l3.5 5M7.5 15h9v3h-9z"/>', skip: '<path d="M5 5l8 7-8 7zM13 5l8 7-8 7z"/>', walk: '<circle cx="13" cy="4.5" r="1.7"/><path d="m9 21 2.5-6.5L9 12l1-4.5 4 1 1.5 3 3 1M14 15l2.5 6M10 7.5 7 9.5l-.5 3"/>' };
const icon = (k) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "fw-i"); s.innerHTML = ICON[k]; return s; };
const SHUT = "Not open yet", OPEN = "Open to play", COUNTS = "Counts today", SEEN = "anchorboard-fair-seen", REST = "anchor-3d-fair", REST_MS = 3 * 864e5, LONG = 14000;   // REST: the 3D ran slowly here, so the map opens first for three days. LONG: the 3D is taking a while, so there is a way round it
/** What of the island the map shows: [west, north, how wide, how tall], in the fair's own units. */
const VIEW = [-1770, -1330, 3540, 3100];

/** The map, drawn from the same numbers as the island (js/fairPlan.js). The track and the course come when their files do; without them the map is only plainer. */
function drawMap() {
    const s = document.createElementNS(NS, "svg"), r = Math.round, pts = (a, shut = true) => "M" + a.map((q) => r(q[0]) + "," + r(q[1])).join("L") + (shut ? "Z" : ""), disc = (x, z, q, c) => `<circle class="${c}" cx="${x}" cy="${z}" r="${q}"/>`, box = (x0, z0, x1, z1, c, q = 0) => `<rect class="${c}" x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" rx="${q}"/>`, line = (a, w, c) => `<path class="${c}" d="${pts(a, false)}" stroke-width="${w}"/>`;
    const shore = (d) => Array.from({ length: 160 }, (_, i) => { const a = (i / 160) * TAU, x = Math.sin(a), z = Math.cos(a); let lo = 0, hi = 3000; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (P2.landD(x * m, z * m) < d) lo = m; else hi = m; } return [x * lo, z * lo]; });
    const { PIER, END, ZIP, WALKS, MIDWAY, CAROUSEL, WHEEL, GATE, BOOTHS, BOOTH, ZONES } = P2, spokes = (x, z, q, n) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return line([[x, z], [x + q * Math.sin(a), z + q * Math.cos(a)]], 9, "k"); }).join("");
    let h = `<path class="s2" d="${pts(shore(90))}"/><path class="s1" d="${pts(shore(0))}"/>` + box(-PIER.w, PIER.z0 - 60, PIER.w, PIER.z1, "w") + box(END.x0, END.z0, END.x1, END.z1, "w") + `<path class="g" d="${pts(shore(-80))}"/>`;
    for (const { a, b, w } of WALKS) h += line([a, b], w * 2, "p"); h += line([[0, MIDWAY.z0], [0, MIDWAY.z1]], MIDWAY.half * 2, "p") + disc(CAROUSEL.x, CAROUSEL.z, CAROUSEL.plaza, "q") + disc(WHEEL.x, WHEEL.z, WHEEL.plaza, "q") + `<g class="more">${box(ZONES.kart.x[0], ZONES.kart.z[0], ZONES.kart.x[1], ZONES.kart.z[1], "z", 90)}${box(ZONES.putt.x[0], ZONES.putt.z[0], ZONES.putt.x[1], ZONES.putt.z[1], "z", 90)}</g>`;
    for (const b of BOOTHS) h += box(b.x - BOOTH.d / 2, b.z - BOOTH.w / 2, b.x + BOOTH.d / 2, b.z + BOOTH.w / 2, "b", 16);
    h += disc(CAROUSEL.x, CAROUSEL.z, CAROUSEL.r, "b") + spokes(CAROUSEL.x, CAROUSEL.z, CAROUSEL.r, 12) + box(-WHEEL.r, WHEEL.z - 50, WHEEL.r, WHEEL.z + 50, "b", 24) + disc(830, -752, 162, "b") + spokes(830, -752, 162, 10) + disc(1205, -610, 112, "b") + disc(1012, -334, 84, "b") + disc(-276, 574, 46, "b");
    h += line([[-GATE.half, GATE.z], [GATE.half, GATE.z]], 26, "l") + disc(-GATE.half, GATE.z, 44, "a") + disc(GATE.half, GATE.z, 44, "a"); for (const o of [-ZIP.off, ZIP.off]) h += line([[ZIP.x + o, ZIP.z], [ZIP.x + o, 1900]], 12, "l"); h += disc(ZIP.x + ZIP.off, ZIP.z, 66, "a") + disc(ZIP.x - ZIP.off, ZIP.z + 40, 48, "l2");
    s.setAttribute("viewBox", VIEW.join(" ")); s.setAttribute("aria-hidden", "true"); s.innerHTML = h;
    Promise.all([import("./fairKart.js?v=9"), import("./fairPutt.js?v=7")]).then(([{ TRACK }, { HOLES }]) => {
        const n = 150, road = Array.from({ length: n + 1 }, (_, i) => TRACK.at((i % n) / n)), up = []; let run = []; for (const p of [...road, null]) if (p && p[1] > 60) run.push(p); else { if (run.length > 1) up.push(run); run = []; }
        const way = (a, w, c) => line(a.map((p) => [p[0], p[2]]), w, c), W = TRACK.half * 2; s.querySelector(".more").innerHTML = way(road, W + 44, "l2o") + way(road, W, "r") + up.map((a) => way(a, W + 44, "l2o") + way(a, W, "r")).join("") + way(road, 9, "d") + HOLES.map((o) => `<path class="o" d="${pts(o.edge)}"/>` + (o.cup ? disc(r(o.cup[0]), r(o.cup[1]), 15, "a") : "")).join("");
    }).catch((e) => { console.warn("The map stays plain:", e); });
    return s;
}

export function makeFair(o) {
    const root = el("div", "fw"), stage = el("div", "fw-stage"), blink = el("div", "fw-blink"), ui = el("div", "fw-ui"), top = el("div", "fw-top"), tools = el("div", "fw-tools"), panel = el("section", "fw-panel fw-pop off"), toast = el("div", "fw-toast fw-pop off"), tip = el("ul", "fw-tip fw-pop off"), wait = el("div", "fw-wait"), live = el("p", "fw-sr"), less = matchMedia("(prefers-reduced-motion: reduce)"), ends = [], times = new Set();
    root.setAttribute("role", "region"); root.setAttribute("aria-label", "Fairwinds, the fair"); stage.tabIndex = 0; stage.setAttribute("role", "application"); stage.setAttribute("aria-label", "Fairwinds. Walk with the arrow keys. M opens the map, which reaches every place without walking."); live.setAttribute("aria-live", "polite"); toast.setAttribute("role", "status"); panel.setAttribute("aria-labelledby", "fw-title"); panel.tabIndex = -1; tip.setAttribute("aria-label", "How to get around");
    const kbd = el("kbd", null, "E"), pw = el("span"), prompt = btn("fw-prompt fw-pop off", null, () => use()), card = el("div", "fw-card fw-pop off"); kbd.setAttribute("aria-hidden", "true"); prompt.append(kbd, pw); [prompt, card, panel, toast].forEach((e) => { e.inert = true; });
    const brand = el("div", "fw-brand"), logo = el("img"), bw = el("div"); logo.src = "brand/logo.svg"; logo.alt = ""; bw.append(el("h1", null, "Fairwinds"), el("span", null, [o.nm, o.per ? o.per + " period" : ""].filter(Boolean).join(", "))); brand.append(logo, bw);
    const tool = (cls, k, words, fn, more) => { const b = btn("fw-tool " + cls, null, fn); b.append(icon(k), el("span", null, words)); if (more) b.setAttribute("aria-label", more); return b; };
    const bMap = tool("", "map", "Map", () => (shown ? close() : openMap()), "Map and list of places"), bZip = tool("", "zip", "Zip line to town", () => zipHome(), "Zip line to town"), bLeave = tool("", "out", "Leave", () => leave("")), bSkip = tool("fw-skip", "skip", "Skip the ride", () => skipRide()); bMap.setAttribute("aria-expanded", "false"); bSkip.hidden = bMap.hidden = true; bLeave.setAttribute("aria-label", "Leave the fair");
    tools.append(bMap, bZip, bLeave); top.append(brand, tools); ui.append(wait, top, bSkip, toast, tip, card, prompt, panel); root.append(stage, blink, ui, live);

    let P = null, opening = null, dead = false, riding = "", arriving = !!o.arrive, shown = false, flat = false, spot = null, target = "", carded = "", toastT = 0, tipT = 0, fails = 0, can3d = false, again = false, zipping = false, map = null, me = null, picked = "", late = 0, because = "", playing = false, after = null, playB = null;   // playing: a game lies over the page. after: what to do about the 3D once it is over. riding: "in" while they come in, "out" while they ride home
    const later = (f, ms) => { const id = setTimeout(() => { times.delete(id); if (!dead) f(); }, ms); times.add(id); return id; }, never = (id) => { clearTimeout(id); times.delete(id); };
    const say = (t) => { live.textContent = ""; later(() => { live.textContent = t; }, 40); }, on = (t, n, f, h) => { t.addEventListener(n, f, h); ends.push(() => t.removeEventListener(n, f, h)); }, show = (e, yes) => { e.classList.toggle("off", !yes); e.inert = !yes; };
    const calm = () => less.matches, rest = () => { if (!flat) stage.focus({ preventScroll: true }); }; root.classList.toggle("calm", calm()); on(less, "change", () => root.classList.toggle("calm", calm()));

    /* ---------- the map and the list: one panel, or the whole page ---------- */
    const pinAt = (x, z) => ((x - VIEW[0]) / VIEW[2]) * 100 + "%," + ((z - VIEW[1]) / VIEW[3]) * 100 + "%", put = (e, x, z) => { const [l, t] = pinAt(x, z).split(","); e.style.left = l; e.style.top = t; }, rows = new Map(), pins = new Map(), ORDER = GROUPS.flatMap(([g]) => PLACES.filter((p) => p.g === g));
    const mark = (id) => { pins.forEach((e, k) => e.classList.toggle("on", k === id)); };
    function build() {
        const head = el("div", "fw-shead"), h = el("h2", null, "Map"), x = btn("fw-x", null, close), body = el("div", "fw-body"), left = el("div", "fw-mapside"), m = (map = el("div", "fw-map")), list = el("div", "fw-list"), note = el("p", "fw-note"); h.id = "fw-title"; x.append(icon("x"), el("span", null, "Close")); head.append(h, x); note.setAttribute("role", "status"); rows.clear(); pins.clear();
        m.append(drawMap()); me = el("i", "fw-me"); me.hidden = true; m.append(me);
        ORDER.forEach((p, i) => { const e = el("i", "fw-pin", String(i + 1)); e.style.setProperty("--c", p.c); put(e, ...p.dot); e.setAttribute("aria-hidden", "true"); pins.set(p.id, e); m.append(e); });
        m.onclick = (e) => { const b = m.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top; let best = null, bd = 60; for (const p of ORDER) { const d = Math.hypot(((p.dot[0] - VIEW[0]) / VIEW[2]) * b.width - px, ((p.dot[1] - VIEW[1]) / VIEW[3]) * b.height - py); if (d < bd) { bd = d; best = p; } } if (best) choose(best); };   // the numbers are close together on a phone: a tap means the nearest one
        for (const [g, name] of GROUPS) { const ul = el("ul"); list.append(el("h3", null, name)); ORDER.forEach((p, i) => { if (p.g !== g) return; const li = el("li"), b = btn("fw-row", null, () => choose(p)), n = el("i", null, String(i + 1)), w = el("span"); b.style.setProperty("--c", p.c); n.setAttribute("aria-hidden", "true"); w.append(el("b", null, p.kind === "zip" ? "Zip line to town" : p.t), el("small", null, p.d)); b.append(n, w); if (p.kind !== "zip") b.append(el("em", null, SHUT)); b.onpointerenter = b.onfocus = () => mark(p.id); b.onpointerleave = b.onblur = () => mark(picked); li.append(b); ul.append(li); rows.set(p.id, b); }); list.append(ul); }
        playB = btn("fw-go", null, () => play(PLACES.find((p) => p.id === picked))); playB.hidden = true; left.append(m, note, playB); body.append(left, list); panel.replaceChildren(head, body); panel.querySelector(".fw-shead").hidden = flat; return note;
    }
    let note = null;
    /** What is played at a place: null when nothing is. Its words, for a place whose game isn't ready. */
    const gameAt = (p) => (p && p.kind === "game" && o.game ? o.game(p.id) : null), notYet = (g) => (g.state === "wait" ? ["Checking what your class is learning", "One moment"] : g.state === "err" ? [g.t + " didn't load. It tries again in a minute.", SHUT] : [g.t + " opens when your class gets to its math.", SHUT]);
    const openNow = () => { const l = []; PLACES.forEach((p) => { const g = gameAt(p), yes = !!g && g.state === "ready", b = rows.get(p.id), e = b && b.querySelector("em"); if (e) { e.textContent = yes ? (g.counts ? COUNTS : OPEN) : g && g.state === "wait" ? "Checking…" : SHUT; e.classList.toggle("yes", yes); } if (yes) l.push(p.t); }); return l; };
    /** The line over the list, and the word on each row. While a game is still being asked about it says so, and looks again until it knows. */
    function sum() {
        const ready = openNow(), gs = PLACES.map(gameAt), of = (k) => gs.find((g) => g && g.state === k), asks = of("wait"), bad = of("err");
        const x = flat ? (because ? because + " " : "") + (ready.length ? ready.join(" and ") + (ready.length > 1 ? " are" : " is") + " open to play." : asks ? "Checking what is open to play…" : bad ? notYet(bad)[0] : "Nothing is open to play yet.") + " Pick a place to see what it is." : "Pick a place and you'll walk there."; if (note.textContent !== x) note.textContent = x;
        if (asks || bad) lookAgain(() => { if (shown && !(flat && picked)) sum(); });
    }
    function openMap() { if (dead || riding || (!P && !flat)) return; if (!note) note = build(); playB.hidden = true; panel.querySelector(".fw-shead").hidden = flat; sum(); if (flat && can3d) { const b = btn("fw-ghost", null, () => walkAgain()); b.append(icon("walk"), el("span", null, "Walk the island in 3D")); playB.after(b); } else { const b = panel.querySelector(".fw-ghost"); if (b) b.remove(); }
        shown = true; if (P) { P.letGo(); P.over(true); } here(); mark(picked); show(panel, true); bMap.setAttribute("aria-expanded", "true"); tidy(); if (!flat) { panel.scrollTop = 0; (rows.get(spot ? spot.id : "zip") || panel).focus({ preventScroll: true }); say("The map, and a list of " + PLACES.length + " places."); } }
    function close() { if (flat || !shown) return; shown = false; bMap.setAttribute("aria-expanded", "false"); if (P) P.over(false); show(panel, false); tidy(); rest(); }
    /** With no 3D: a place's line under the map, and its game's button. */
    function tell(p) {
        const g = gameAt(p), yes = !!g && g.state === "ready", w = g && !yes ? notYet(g) : null; note.replaceChildren(el("b", null, p.t), document.createTextNode(" " + (yes ? (g.counts ? COUNTS + ", " + g.counts + ". " : "") + g.d : w ? w[0] + (/[.]$/.test(w[0]) ? "" : ".") : p.d) + " "), ...(yes ? [] : [el("em", null, w ? w[1] : SHUT)]));
        playB.hidden = !yes; if (yes) { playB.replaceChildren(el("span", null, "Play " + g.t)); playB.scrollIntoView({ block: "nearest" }); note.scrollIntoView({ block: "nearest" }); } openNow(); if (g && (g.state === "wait" || g.state === "err")) lookAgain(() => { if (flat && picked === p.id) tell(p); });
    }
    /** What a class is learning is on its way: look again in a second. */
    let looks = 0; const lookAgain = (f) => { never(looks); looks = later(f, 1000); };
    /** The dot that says where they are, and which way they look. */
    function here() { if (!me) return; me.hidden = flat || !P; if (!P || flat) return; put(me, P.at.x, P.at.z); me.style.rotate = Math.round(180 - (P.at.yaw * 180) / Math.PI) + "deg"; }
    /** A place on the map or in the list: they walk there. With no 3D its line is under the map. */
    function choose(p) {
        if (dead || riding) return; if (flat) { if (p.kind === "zip") { zipHome(); return; } picked = p.id; mark(p.id); rows.forEach((b, k) => { if (k === p.id) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }); tell(p); return; }
        close(); target = p.id; if (P && P.go(p.id)) { tidy(); flash("Walking to " + (p.kind === "zip" ? "the zip line" : p.t), 2600); hideTip(true); }
    }

    /* ---------- what floats over the picture ---------- */
    /** What they are standing at, once they are there: walking past a place on the way to another says nothing. */
    const there = () => (spot && !(P && P.going && target && target !== spot.id) ? spot : null);
    const tag = () => { if (P) P.counts(PLACES.filter((p) => { const g = gameAt(p); return g && g.counts && g.state === "ready"; }).map((p) => p.id)); };
    function tidy() {
        tag();
        const s = !shown && !riding && P && !flat ? there() : null, zip = !!s && s.kind === "zip", g = s && !zip ? gameAt(s) : null, yes = !!g && g.state === "ready", k = s ? s.id + (g ? " " + g.state + g.counts : "") : ""; root.classList.toggle("riding", !!riding); root.classList.toggle("paneled", shown); bSkip.hidden = !riding; bMap.hidden = !!riding || flat || !P; bZip.hidden = !!riding; bLeave.hidden = riding === "out";
        if (s && carded !== k) { if (zip) pw.replaceChildren(el("b", null, "Ride the zip line"), el("span", null, "Back to town")); else if (yes) pw.replaceChildren(el("b", null, "Play " + g.t), el("span", null, g.counts ? COUNTS + ", " + g.counts : g.d)); else { const w = g ? notYet(g) : [s.d, SHUT]; card.replaceChildren(el("b", null, s.t), el("p", null, w[0]), el("em", null, w[1])); } (zip || yes ? prompt : card).style.setProperty("--c", s.c); say(zip ? "Ride the zip line back to town. Press E." : yes ? s.t + ". " + (g.counts ? COUNTS + ", " + g.counts + ". " : "") + g.d + " Press E to play " + g.t + "." : s.t + ". " + card.querySelector("p").textContent + " " + card.querySelector("em").textContent + "."); }
        carded = k; show(prompt, zip || yes); show(card, !!s && !zip && !yes); if (g && (g.state === "wait" || g.state === "err")) lookAgain(tidy);
    }
    function use() { if (shown || riding || !P) return; const s = there(); if (s && s.kind === "zip") zipHome(); else if (s && play(s)) return; else if (s) { card.classList.remove("nod"); void card.offsetWidth; card.classList.add("nod"); say(s.t + ". " + SHUT + "."); } }
    /** The game at a place, over all of this -> true when it opened. The island keeps still behind it, and they come back to where they stood. */
    function play(p) {
        const g = gameAt(p); if (!g || g.state !== "ready" || playing || dead || riding) return false; playing = true; target = ""; hideTip(true); show(toast, false); if (P) { P.letGo(); P.over(true); P.pause(true); }
        const back = (xp) => {
            if (!playing) return; playing = false; if (dead) return; if (P) { P.pause(false); P.over(shown); } const t = xp > 0 ? "+" + xp + " XP from " + g.t + "." : "", told = "You're back at " + p.t + "." + (t ? " You earned " + xp + " XP." : ""); if (after) { const f = after; after = null; f(); if (t) { if (flat) note.append(" " + t); else flash(t); say(told); } return; } tidy(); if (flat) { tell(p); if (t) note.append(" " + t); (playB.hidden ? panel : playB).focus({ preventScroll: true }); } else rest();
            if (t && !flat) flash(t); say(told);
        }; if (!g.play(back)) back(0); return true;
    }
    function flash(t, ms = 5200) { toast.replaceChildren(el("p", null, t)); show(toast, true); never(toastT); toastT = later(() => show(toast, false), ms); }

    /* ---------- the zip line ---------- */
    /** They stand on the pier, or skipped the ride. */
    function landed() { if (riding !== "in") return; riding = ""; tidy(); howTo(); rest(); say("You're at the fair. The gate is straight ahead, up the pier."); }
    function skipRide() { if (!P || !riding) return; P.skip(); }
    /** Up the stair, into the seat and off toward town; then the page is the hub's again. From anywhere: the ones who aren't at the tower are put at the foot of its stair first. */
    function zipHome() {
        if (dead || riding || zipping) return; if (!P || flat || calm()) { leave("zip"); return; } zipping = true; if (shown) close(); target = ""; hideTip(true); show(toast, false);
        const ride = () => { if (dead) return; if (!P) { leave("zip"); return; } riding = "out"; tidy(); bSkip.focus({ preventScroll: true }); say("Up the stairs, and off on the zip line to town. Skip the ride is a button here."); P.depart().then(() => leave("zip")); }, z = PLACES[0].at;
        if (Math.hypot(P.at.x - z.x, P.at.z - z.z) < 130) ride(); else { blink.classList.add("go"); later(ride, 210); later(() => blink.classList.remove("go"), 520); }
    }

    /* ---------- keys ---------- */
    const WALK = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
    on(document, "keydown", (e) => {
        if (dead || playing || e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target, k = e.key, low = k.length === 1 ? k.toLowerCase() : k, button = !!t && t.tagName === "BUTTON", hit = (f) => { e.preventDefault(); e.stopPropagation(); if (!e.repeat) f(); }; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
        if (riding) { if (k === "Escape" || low === "e" || ((k === "Enter" || k === " ") && !button)) hit(skipRide); return; }   // on the line there is one thing to press
        if (shown) { if (!flat && (k === "Escape" || low === "m")) return hit(close); if (k !== "ArrowDown" && k !== "ArrowUp") return; const l = [...rows.values()], i = l.indexOf(t); if (flat && i < 0 && t !== panel) return; e.preventDefault(); l[Math.max(0, Math.min(l.length - 1, i + (k === "ArrowDown" ? 1 : -1)))].focus(); return; }
        if (!P) return; if (k === "Shift") P.key("run", true); if (WALK[low]) { e.preventDefault(); target = ""; P.key(WALK[low], true); hideTip(); return; }
        if (button && (k === "Enter" || k === " ")) return; if (low === "e" || k === "Enter") hit(use); else if (low === "m") hit(openMap);
    });
    on(document, "keyup", (e) => { if (!P) return; const k = e.key, low = k.length === 1 ? k.toLowerCase() : k; if (k === "Shift") P.key("run", false); if (WALK[low]) P.key(WALK[low], false); }); on(window, "blur", () => P && P.letGo());
    on(stage, "pointerdown", () => { target = ""; hideTip(); }, { passive: true });
    const hideTip = (now) => { if (tip.classList.contains("off") || (!now && performance.now() - tipT < 1500)) return; show(tip, false); };
    function howTo() { let n = 0; try { n = +localStorage.getItem(SEEN) || 0; localStorage.setItem(SEEN, String(n + 1)); } catch { /* fine */ } if (n > 2) return; tip.replaceChildren(...[[["←", "↑", "↓", "→"], "walk"], [["Drag"], "look round"], [["Tap"], "go there"]].map(([ks, w]) => { const li = el("li"), d = el("div"); ks.forEach((x) => d.append(el("kbd", null, x))); li.append(d, el("span", null, w)); return li; })); tipT = performance.now(); show(tip, true); later(() => show(tip, false), 11000); }

    /* ---------- opening, and going ---------- */
    const waiting = (words, more) => { const c = el("div", "fw-waitc"); c.setAttribute("role", "status"); c.append(el("i", "fw-spin"), el("p", null, words)); if (more) c.append(more); wait.replaceChildren(c); wait.hidden = false; root.classList.remove("ready"); };
    let voyage = o.over || null; const ashoreNow = () => { const c = voyage; voyage = null; if (c) c.end(); };   // the crossing's picture goes when there is something to see here
    const rested = () => { try { const t = +localStorage.getItem(REST); return t > 0 && Date.now() - t < REST_MS; } catch { return false; } }, webgl = () => { try { return !!window.WebGL2RenderingContext; } catch { return false; } };
    const load3d = () => import("./fair3d.js?v=10").catch(() => null);
    /** From the map back to the 3D (it was slow here last time, or it stopped). */
    async function walkAgain() { const m = await load3d(); if (dead || !flat) return; if (!m) { flash("The 3D didn't load. Check the wifi and try again."); return; } again = true; flat = shown = false; fails = 0; picked = ""; root.classList.remove("flat"); show(panel, false); try { localStorage.removeItem(REST); } catch { /* fine */ } start(m); }
    async function open() {
        if (o.note) because = o.note; waiting("Getting the fair ready"); tidy(); if (o.flat || (rested() && !again)) { can3d = webgl(); plain(o.note); return; } if (!webgl()) { plain("The 3D doesn't run on this computer, so here is the fair as a map and a list."); return; }
        tooLong(); const m = await load3d(); if (dead || flat) return; if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load("800 40px 'Bricolage Grotesque'"), document.fonts.load("700 30px 'Instrument Sans'")]), new Promise((r) => later(r, 1200))]).catch(() => {}); if (dead || flat) return;   // the signs are painted with them
        if (!m) { plain("The 3D didn't load, so here is the fair as a map and a list."); return; } if (voyage) { await voyage.up(); if (dead || flat) return; } start(m, true);
    }
    /** Slow wifi, or a slow computer: after a while a button says there is another way in. It counts from when they set off, and goes on through the making. */
    function tooLong() { never(late); late = later(() => { if (P || flat) return; const b = btn("fw-ghost", "See the map instead", () => { const q = opening; opening = null; if (q && q.stop) q.stop(); can3d = true; plain(); }); waiting("This is taking a while", b); ashoreNow(); b.focus({ preventScroll: true }); }, LONG); }
    async function start(m, counting) {   // counting: the clock of open() goes on
        const mine = (opening = {}), going = () => !dead && opening === mine, come = arriving && !calm(); let got = null; arriving = false; if (!counting) { waiting("Getting the fair ready"); tooLong(); } tidy();
        try { got = await m.openFair(stage, { look: o.lk ? o.lk() : "", name: o.nm, calm: calm(), arrive: come, breathe: voyage ? voyage.breathe : null, held(f) { mine.stop = f; },
            at: o.at, async begin() { never(late); if (!going()) return; riding = come ? "in" : ""; if (voyage) await voyage.land(); },
            on: { spot(s) { spot = s; if (s && s.id === target && /^Walking to /.test(toast.textContent)) show(toast, false); tidy(); }, use, landed, moved() { if (shown) here(); if (P && !P.going) { if (spot) target = ""; tidy(); } }, gone(why) { P = null; if (going()) stopped(m, why); } } }); }
        catch (e) { never(late); if (!going()) return; console.warn("The fair's 3D didn't open:", e); riding = ""; if (e && e.message === "lost" && fails++ < 1) { later(() => start(m), 400); return; } plain("The 3D didn't open on this computer, so here is the fair as a map and a list."); return; }
        if (!going()) { got.stop(); return; } P = got; ashoreNow(); window.__fw = o.sample ? { P } : undefined; wait.hidden = true; root.classList.add("ready"); if (riding && !P.riding) riding = ""; tidy();
        if (riding) { bSkip.focus({ preventScroll: true }); say("You're on the zip line, coming in to the fair. Skip the ride is a button here."); return; } const from = o.at && PLACES.find((p) => p.id === o.at); if (!from) howTo(); rest(); if (o.note) flash(o.note); say(from ? "You're back at " + from.t + "." + (o.note ? " " + o.note : "") : "You're at the fair. The gate is straight ahead, up the pier.");
    }
    /** The 3D stopped by itself. */
    function stopped(m, why) {
        if (playing) { after = () => stopped(m, why); return; }   // behind a game: nothing to see to until it is over
        if (riding === "out") { leave("zip"); return; } riding = ""; zipping = false; spot = null; if (why === "slow") try { localStorage.setItem(REST, String(Date.now())); } catch { /* fine */ }
        if (why === "lost" && fails++ < 1) { if (shown) { shown = false; show(panel, false); bMap.setAttribute("aria-expanded", "false"); } waiting("Setting the picture up again"); tidy(); later(() => start(m), 400); return; }
        can3d = why === "slow"; plain(why === "slow" ? "The 3D runs slowly on this computer, so here is the fair as a map and a list." : "The 3D stopped on this computer, so here is the fair as a map and a list.");
    }
    function plain(why) { ashoreNow(); never(late); because = why || ""; flat = true; riding = ""; zipping = false; spot = null; show(prompt, false); show(card, false); hideTip(true); root.classList.add("flat", "ready"); wait.hidden = true; show(toast, false); openMap(); say(why || "Fairwinds, as a map and a list."); panel.focus({ preventScroll: true }); }
    function leave(why) { if (dead) return; shutDown(); if (o.left) o.left(why); }
    function shutDown() { dead = true; ashoreNow(); riding = ""; if (opening && opening.stop && !P) opening.stop(); opening = null; times.forEach(clearTimeout); times.clear(); ends.forEach((f) => f()); ends.length = 0; if (P) { P.stop(); P = null; } if (window.__fw) delete window.__fw; root.remove(); document.body.classList.remove("fw-on"); }
    document.body.classList.add("fw-on"); document.body.append(root); open();
    return { close() { if (!dead) shutDown(); }, get busy() { return !dead && !!riding; }, root };
}
