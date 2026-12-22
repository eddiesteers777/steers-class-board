/* ==========================================
   Anchor Board — the student game's modes on the board (Dec 21, 2026).
   js/liveRoom.js calls playStage() on every redraw. The scene itself (the map, the storm, the reef, the trench) is kept
   between redraws and updated in place, so nothing jumps or restarts; the clock, standings and news beside it are rebuilt.
   Looping motion runs on the Web Animations clock, which keeps its place while the board redraws around it.
   C is liveRoom's modeCtx(): { k, H, G, order, teams, TEAMS, names, el, pic, face, skin, clock, tower, feed, join, code, … }.
========================================== */
import * as MC from "./modeCore.js?v=2";
import { LANDS, ISLES } from "./islandMap.js?v=1";
import { islandMap, img, el, src, move, calm } from "./modeArt.js?v=2";

const NEED = { grab: ["isles", "isles-deco"], kraken: ["storm", "kraken", "ship", "arm"], reef: ["reef", ...MC.CREATURES.map((c) => "cr-" + c[0])], dive: ["trench", ...MC.FINDS.map((f) => f[1])] };
const warmed = {};
/** Load a mode's pictures while the class is still joining. */
export function warm(k) { if (warmed[k] || !NEED[k]) return; warmed[k] = NEED[k].map((n) => { const i = new Image(); i.src = src(n); return i; }); }
/** The three steps beside the QR code while students join. */
export function lobbyHow(k) { const w = el("div", "mdhow"); MC.modeOf(k).how.forEach(([ic, t]) => { const r = el("p"); r.append(el("span", null, ic), el("b", null, t)); w.append(r); }); return w; }
/** The Remote's player rows: where this student is in the mode. */
export function rowBit(k, gs) {
    return k === "grab" ? gs.tr + (gs.tr === 1 ? " troop" : " troops") : k === "kraken" ? (gs.mv ? gs.mv + (gs.mv === 1 ? " move" : " moves") + " to use" : "") : k === "reef" ? gs.it.reduce((a, b) => a + b, 0) + " creatures" : k === "dive" ? (gs.d ? gs.d * MC.METERS + " m down, holding " + gs.h : "at the surface") : "";
}
/** What the scene shows, as a value: when it changes, the board redraws. */
export function sceneSig(C) {
    const G = C.G, ps = C.order.map((p) => [p.id, p.nm, p.lk || "", p.c, (+p.st || 0) >= 3 ? 1 : 0]);
    if (!G) return ["wait"];
    if (C.k === "grab") return [G.o.join(), G.n.join(), G.tn, C.teams.map((t) => [t.t, t.c, t.ids.length])];
    if (C.k === "kraken") return [G.lv, Math.ceil(G.hp), G.mx, Math.round(G.hull), Math.round(G.sh), G.big, G.nx, G.kd, G.hit && G.hit.t, G.sf, Math.round(G.ss), Math.round(G.sr), (G.ev || []).map((e) => e.t), C.order.length];
    if (C.k === "reef") return [ps, C.order.map((p) => (p.gs ? p.gs.it.join("") : ""))];
    return [ps, C.order.map((p) => (p.gs ? [p.gs.d, p.gs.h, p.gs.air] : 0)), C.order.map((p) => p.vs || 0)];
}

/* ---------- the kept scene ---------- */
let SC = null;
const MAKE = { grab: grabScene, kraken: krakenScene, reef: reefScene, dive: diveScene };
function sceneOf(C) {
    const id = C.k + "|" + C.H.code + "|" + C.H.t0;
    if (!SC || SC.id !== id) SC = Object.assign(MAKE[C.k](C), { id });
    SC.update(C); return SC;
}
/** Keep something moving for good: it holds its place in time while the board redraws. */
const loop = (e, frames, ms, at = 0, more = {}) => { if (calm() || !e.animate) return e; const a = e.animate(frames, Object.assign({ duration: ms, iterations: Infinity, easing: "ease-in-out", direction: "alternate" }, more)); a.currentTime = at; return e; };
const drift = (e, ms, at) => loop(e, [{ transform: "translateX(0)" }, { transform: "translateX(var(--go,60em))" }], ms, at, { easing: "linear", direction: "normal" });

export function playStage(C) {
    if (!C.G) return el("p", "vrempty", "Getting the game ready.");
    const grid = el("div", "mdplay mdplay-" + C.k), sc = sceneOf(C), side = el("div", "vrside mdside");
    side.append(C.clock());
    if (C.k === "grab") side.append(teamBoard(C)); else if (C.k === "kraken") side.append(crewBoard(C)); else side.append(C.tower(C.k === "reef" ? "Most shells earned" : "Most treasure banked"));
    if (C.k === "kraken") side.append(news(C)); side.append(el("p", "vrlate", "Joining late? " + C.join + " · code " + C.code));
    const main = el("div", "mdmain"); main.append(sc.el); if (C.k !== "kraken") main.append(news(C)); grid.append(main, side); return grid;
}
/** Every second: the Kraken's countdown. */
export function tickStage(H) { if (SC && SC.tick && SC.el.isConnected) SC.tick(H); }

/** The last few things that happened. With names off, only the lines that name no one. */
function news(C) {
    const fd = el("div", "vrfeed mdfeed"); if (C.k === "kraken") fd.append(el("p", "vrlab", "Latest"));
    let l = C.feed.filter((f) => ["start", "bonus", "box", "event", "shout", "win", "grab", "isle", "hold"].includes(f.k));
    if (!C.names) {
        l = l.filter((f) => ["start", "bonus", "event", "win", "isle", "hold"].includes(f.k)).map((f) => (f.k === "win" ? { ...f, txt: f.txt.split("!")[0] + "!" } : f));
        if (C.k === "grab") l = l.concat((C.G.ev || []).filter((e) => e.won && e.isle == null).map((e) => ({ t: e.t, k: "grab", txt: "The " + C.TEAMS[e.by][1] + " took " + LANDS[e.l].nm }))).sort((a, b) => a.t - b.t);
    }
    l.slice(C.k === "kraken" ? -5 : -2).reverse().forEach((f) => fd.append(el("p", "vrf " + f.k, f.txt)));
    return fd;
}

/* ---------- Island Grab ---------- */
const rowsAt = {};
/** Rows slide from where they were last time. */
function slide(key, rows) {
    requestAnimationFrame(() => rows.forEach((r) => { const id = key + r.dataset.id, y = r.offsetTop, old = rowsAt[id]; rowsAt[id] = y; if (old != null && old !== y) move(r, [{ transform: "translateY(" + (old - y) + "px)" }, { transform: "none" }], { duration: 700, easing: "cubic-bezier(.2,.8,.2,1)" }); }));
}
function teamBoard(C) {
    const w = el("div", "vrlead mdteams" + (C.teams.length > 6 ? " tight" : C.teams.length > 4 ? " snug" : "")); w.append(el("p", "vrlab", "Land held")); const rows = [];
    C.teams.forEach((t, i) => {
        const r = el("div", "mdteam" + (i === 0 && t.c > 0 ? " lead" : "")), lands = MC.landsOf(C.G, t.t).length, isl = MC.islesOf(C.G, t.t).length; r.dataset.id = t.t; r.style.setProperty("--tc", MC.TEAM_COLORS[t.t]);
        const tx = el("span"); tx.append(el("b", null, t.nm), el("small", null, C.names ? t.ids.map((id) => C.H.players[id].nm).join(", ") : t.ids.length + (t.ids.length === 1 ? " player" : " players")));
        r.append(el("i", null, t.ic), tx, el("strong", null, String(t.c))); r.title = lands + " lands"; if (isl) r.append(el("em", null, "👑".repeat(Math.min(3, isl)))); w.append(r); rows.push(r);
    });
    w.append(el("p", "mdrule", "1 point a land · whole island +2")); slide("t", rows); return w;
}
function grabScene(C) {
    const w = el("div", "mdscene mdgrab"), m = islandMap(C.TEAMS); w.append(m.el);
    [[5, 0, 64000, 0], [58, 1, 82000, 30000]].forEach(([top, , ms, at]) => { const c = el("i", "mdcloud"); c.style.top = top + "%"; w.append(drift(c, ms, at)); });
    return { el: w, update(c) { m.update(c.G); } };
}

/* ---------- Kraken ---------- */
function crewBoard(C) {
    const w = el("div", "vrlead mdcrew"), G = C.G; w.append(el("p", "vrlab", "The crew"));
    [["💥", "Cannon damage", Math.round(G.sf)], ["🛡️", "Shield raised", Math.round(G.ss)], ["🔨", "Ship repaired", Math.round(G.sr)]].forEach(([ic, t, v]) => { const r = el("div", "mdcrewrow"); r.append(el("i", null, ic), el("span", null, t), el("b", null, String(v))); w.append(r); });
    const b = el("div", "mdbeat vs"), side = (n, t, c) => { const s = el("div", c); s.append(el("b", null, String(n)), el("span", null, t)); return s; }; b.append(side(+G.kd || 0, "Crew", "us"), el("i", null, "–"), side(+G.sunk || 0, "Kraken", "them")); w.append(b); return w;
}
const bar = (cls, name) => { const w = el("div", "mdbar " + cls), f = el("i"), s = el("i", "mdbarshade"), t = el("div", "mdbartx"), n = el("b", null, name), v = el("span"); t.append(n, v); w.append(s, f, t); return { el: w, set(p, text) { f.style.width = s.style.width = Math.max(0, Math.min(100, p)) + "%"; v.textContent = text; }, name(x) { n.textContent = x; } }; };
function krakenScene() {
    const w = el("div", "mdscene mdkraken"), sky = img("mdbg", "storm"), rain = el("i", "mdrain"), boss = el("div", "mdboss"), body = img("mdkr", "kraken"), sea1 = el("i", "mdfoam a"), sea2 = el("i", "mdfoam b"), ship = el("div", "mdship"), hull = img("mdhull", "ship"), dome = el("i", "mddome"), fx = el("div", "mdfx");
    const arms = [[36, 1, 0], [90, -1, 900]].map(([x, f, at]) => { const a = el("div", "mdarm"), i = img("", "arm"); a.style.left = x + "%"; a.style.setProperty("--f", f); loop(i, [{ transform: "rotate(-5deg)" }, { transform: "rotate(6deg)" }], 2600, at); a.append(i); return a; });
    loop(body, [{ transform: "translateY(-1.5%) rotate(-1deg)" }, { transform: "translateY(2%) rotate(1.2deg)" }], 2900); loop(ship, [{ transform: "translateY(-3%) rotate(-1.6deg)" }, { transform: "translateY(3%) rotate(2deg)" }], 2300);
    loop(sea1, [{ backgroundPositionX: "0px" }, { backgroundPositionX: "120px" }], 5200); loop(sea2, [{ backgroundPositionX: "80px" }, { backgroundPositionX: "0px" }], 4300);
    boss.append(body, sea1); ship.append(hull, dome); const shipBox = el("div", "mdshipbox"); shipBox.append(ship, sea2);
    const hp = bar("hp", "The Kraken"), hu = bar("hull", "Ship"), sh = bar("shield", "Shield"), low = el("div", "mdbars"), next = el("div", "mdnext"), sec = el("b"), nt = el("span"); low.append(hu.el, sh.el); next.append(nt, sec);
    const say = el("p", "mdsay"); say.hidden = true; w.append(sky, rain, ...arms, boss, shipBox, fx, hp.el, low, next, say);
    let seenEv = null, seenHit = null, lv = 0, sayT = 0;
    const shout = (t, cls) => { say.textContent = t; say.className = "mdsay " + (cls || ""); say.hidden = false; move(say, [{ transform: "translate(-50%,-50%) scale(.3)", opacity: 0 }, { transform: "translate(-50%,-50%) scale(1.12)", opacity: 1, offset: 0.6 }, { transform: "translate(-50%,-50%) scale(1)", opacity: 1 }], { duration: 450, easing: "ease-out" }); clearTimeout(sayT); sayT = setTimeout(() => { say.hidden = true; }, 3400); };
    const num = (t, cls, x, y, wait = 0) => { const n = el("b", "mdnum " + cls, t); n.style.left = x + "%"; n.style.top = y + "%"; fx.append(n); const a = move(n, [{ transform: "translate(-50%,0) scale(.5)", opacity: 0 }, { transform: "translate(-50%,-40%) scale(1.2)", opacity: 1, offset: 0.2 }, { transform: "translate(-50%,-190%) scale(1)", opacity: 0 }], { duration: 1700, delay: wait, easing: "ease-out", fill: "backwards" }); if (a) a.onfinish = () => n.remove(); else setTimeout(() => n.remove(), 1500); };
    function shot(v, i) {
        const x1 = 58 + ((i * 23) % 17), y1 = 30 + ((i * 13) % 18), b = el("i", "mdball"), d = i * 170; fx.append(b);
        const a = move(b, [{ left: "29%", top: "63%", opacity: 1 }, { left: (29 + x1) / 2 + "%", top: "22%", opacity: 1, easing: "ease-in" }, { left: x1 + "%", top: y1 + "%", opacity: 1 }], { duration: 620, delay: d, fill: "backwards", easing: "ease-out" });
        const land = () => { b.remove(); const p = el("i", "mdpow"); p.style.left = x1 + "%"; p.style.top = y1 + "%"; fx.append(p); const q = move(p, [{ transform: "translate(-50%,-50%) scale(.2)", opacity: 1 }, { transform: "translate(-50%,-50%) scale(1.5)", opacity: 0 }], { duration: 480, easing: "ease-out" }); if (q) q.onfinish = () => p.remove(); else p.remove(); num("-" + v, "dmg", x1, y1 - 4); move(boss, [{ filter: "brightness(2.2)" }, { filter: "none" }], { duration: 260 }); };
        if (a) a.onfinish = land; else land();
    }
    function hitBy(h) {
        arms.forEach((a, i) => move(a, [{ transform: "scaleX(var(--f)) translateY(0)" }, { transform: "scaleX(var(--f)) translateY(-34%)", offset: 0.3 }, { transform: "scaleX(var(--f)) translate(26%,6%) rotate(" + (h.big ? 62 : 40) + "deg)", offset: 0.55 }, { transform: "scaleX(var(--f)) translateY(0)" }], { duration: 1250, delay: i * 120, easing: "ease-in-out" }));
        setTimeout(() => {
            move(shipBox, [0, -1.6, 1.4, -1, 0.7, 0].map((x) => ({ transform: "translateX(" + x * (h.big ? 1.6 : 1) + "em)" })), { duration: 520 });
            if (h.big) move(w, [0, -0.5, 0.45, -0.3, 0].map((x) => ({ transform: "translate(" + x + "em," + x / 2 + "em)" })), { duration: 420 });
            if (h.ab > 0) { move(dome, [{ opacity: 1, transform: "scale(1.12)" }, { opacity: 0, transform: "scale(1)" }], { duration: 900 }); num("Blocked " + Math.round(h.ab), "blk", 25, 40); }
            if (h.dm > 0) num("-" + Math.round(h.dm), "hurt", 25, 52, 160);
            if (h.sunk) shout("The ship sank! Point for the Kraken", "bad"); else if (h.big) shout(h.dm > 0 ? "SLAM!" : "The shield held!", h.dm > 0 ? "bad" : "good");
        }, 640);
    }
    function clock(G, paused) {
        const s = Math.max(0, Math.ceil((G.nx - (paused || Date.now())) / 1000)); sec.textContent = s; nt.textContent = G.big ? "BIG SLAM in" : "Next hit in"; next.classList.toggle("big", !!G.big); next.classList.toggle("soon", s <= 5);
        body.classList.toggle("mad", !!G.big && s <= 8);
    }
    return {
        el: w, tick(H) { if (H.gm) clock(H.gm, +H.paused || 0); },
        update(C) {
            const G = C.G, evs = G.ev || [], fresh = seenEv == null ? [] : evs.filter((e) => e.t > seenEv); seenEv = evs.length ? Math.max(seenEv || 0, evs[evs.length - 1].t) : seenEv || 0; fresh.slice(-5).forEach((e, i) => shot(e.v, i));
            const ht = G.hit ? G.hit.t : 0; if (seenHit != null && ht && ht !== seenHit) hitBy(G.hit); seenHit = ht || seenHit || 0;
            if (lv && G.lv > lv) { shout(MC.KRAKENS[(lv - 1) % MC.KRAKENS.length] + " is beaten!", "good"); move(boss, [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(70%) rotate(9deg)", opacity: 1, offset: 0.4 }, { transform: "translateY(75%)", opacity: 0, offset: 0.55 }, { transform: "translateY(0)", opacity: 1 }], { duration: 3600, easing: "ease-in-out" }); }
            lv = G.lv; boss.style.setProperty("--hue", ((G.lv - 1) % 6) * 47 + "deg"); arms.forEach((a) => a.style.setProperty("--hue", ((G.lv - 1) % 6) * 47 + "deg"));
            hp.name(MC.KRAKENS[(G.lv - 1) % MC.KRAKENS.length] + (G.lv > 1 ? " · level " + G.lv : "")); hp.set(100 * G.hp / G.mx, Math.max(0, Math.ceil(G.hp)) + " / " + G.mx); hu.set(G.hull, Math.round(G.hull) + "%"); sh.set(100 * G.sh / 60, G.sh > 0 ? "blocks " + Math.round(G.sh) : "down");
            hu.el.classList.toggle("low", G.hull < MC.HURT); hu.name(G.hull < MC.HURT ? "Hurt! Half power" : "Ship"); dome.style.opacity = Math.min(0.75, G.sh / 45); hull.style.filter = G.hull < MC.HURT ? "sepia(.5) brightness(.75)" : ""; clock(G, +C.H.paused || 0);
        },
    };
}

/* ---------- Reef Builder ---------- */
const SWIM = { clown: [0, 5.2], turtle: [0, 7.6], octo: [1, 6.4], dolphin: [0, 9], shark: [0, 11], whale: [0, 16.5], crab: [2, 5.4], coral: [3, 7] };
function reefScene() {
    const w = el("div", "mdscene mdreef"), bg = img("mdbg", "reef"), water = el("div", "mdswim"), sand = el("div", "mdsand"), sum = el("div", "mdsum"), n1 = el("b"), n2 = el("span"); sum.append(n1, n2);
    for (let i = 0; i < 3; i++) { const r = el("i", "mdray r" + i); loop(r, [{ transform: "skewX(-15deg)", opacity: 0.5 }, { transform: "skewX(11deg)", opacity: 1 }], 9000 + i * 2300, i * 1700); w.append(r); }
    w.prepend(bg); w.append(sand, water, sum);
    const have = new Map(), was = {}; let first = true;
    // One swimmer for each creature someone owns, up to 7 of a kind, so a big class's reef fills up without a crowd.
    function add(k, n, tag) {
        const [how, size] = SWIM[k], e = el("div", "mdcr c-" + k), p = img("", "cr-" + k), seed = (n * 7919 + k.length * 131 + k.charCodeAt(0) * 17) % 997, s = size * (0.82 + (seed % 30) / 100); e.style.width = s + "em"; e.append(p);
        if (how >= 2) { const at = how === 3 ? (n * 13.7 + 3) % 92 : (n * 21.3 + 11) % 88; e.style.left = at + "%"; e.style.bottom = (how === 3 ? (n % 3) * 3.4 - 1 : 1 + (n % 3) * 4) + "%"; if (how === 2) loop(p, [{ transform: "translateX(-1.4em) rotate(-4deg)" }, { transform: "translateX(1.4em) rotate(4deg)" }], 2400 + seed * 2, seed * 9); else loop(p, [{ transform: "rotate(-1.5deg)" }, { transform: "rotate(1.5deg)" }], 3200 + seed, seed * 7); sand.append(e); }
        else {
            const left = seed % 2, ms = (k === "whale" ? 70000 : k === "shark" ? 34000 : 42000) + seed * 9; e.style.top = (k === "whale" ? 6 + (n % 3) * 16 : 8 + ((seed * 1.7) % 58)) + "%"; if (left) p.style.scale = "-1 1";
            loop(e, left ? [{ left: "104%" }, { left: "-24%" }] : [{ left: "-24%" }, { left: "104%" }], ms, first ? (seed * 97 + n * 9000) % ms : ms * 0.1, { easing: "linear", direction: "normal" }); if (calm()) e.style.left = (seed % 80) + "%";
            loop(p, [{ transform: "translateY(-.5em) rotate(-2deg)" }, { transform: "translateY(.5em) rotate(2deg)" }], 1900 + seed * 2, seed * 5); water.append(e);
        }
        if (tag) { e.append(el("span", "mdcrtag" + (how >= 2 && parseFloat(e.style.left) > 72 ? " edge" : ""), tag)); setTimeout(() => { const t = e.querySelector(".mdcrtag"); if (t) t.remove(); }, 9000); }
        if (!first) move(p, [{ scale: "0" }, { scale: "1.25", offset: 0.7 }, { scale: getComputedStyle(p).scale === "-1 1" ? "-1 1" : "1" }], { duration: 700, easing: "ease-out" });
        return e;
    }
    return { el: w, update(C) {
        let total = 0; const kinds = new Set();
        MC.CREATURES.forEach(([k, nm], i) => {
            const n = C.order.reduce((a, p) => a + (p.gs ? p.gs.it[i] : 0), 0); total += n; if (n) kinds.add(k); const list = have.get(k) || []; have.set(k, list);
            let who = ""; C.order.forEach((p) => { const v = p.gs ? p.gs.it[i] : 0, o = was[p.id + k] || 0; if (v > o && !first) who = p.nm; was[p.id + k] = v; });
            while (list.length < Math.min(7, n)) list.push(add(k, list.length, C.names && who ? who + "'s " + nm.toLowerCase() : ""));
            while (list.length > Math.min(7, n)) list.pop().remove();
        });
        n1.textContent = total; n2.textContent = (total === 1 ? "creature" : "creatures") + " in the class reef · " + kinds.size + " of " + MC.CREATURES.length + " kinds"; first = false;
    } };
}

/* ---------- Deep or Done ---------- */
const TOP = 8, STEP = 8.9, depthY = (d) => (d ? 16 + d * STEP : TOP);
function diveScene() {
    const w = el("div", "mdscene mddive"), bg = img("mdbg", "trench"), marks = el("div", "mdmarks"), subs = el("div", "mdsubs"); w.append(bg);
    for (let i = 0; i < 9; i++) { const b = el("i", "mdbub"); b.style.left = (i * 41) % 97 + "%"; loop(b, [{ transform: "translateY(0)", opacity: 0 }, { opacity: 0.8, offset: 0.2 }, { transform: "translateY(-32em)", opacity: 0 }], 8000 + (i * 1300) % 5000, i * 1900, { easing: "linear", direction: "normal" }); w.append(b); }
    MC.FINDS.forEach(([nm, p, v], i) => { const m = el("div", "mdmark"); m.style.top = depthY(i + 1) + "%"; m.append(el("small", null, (i + 1) * MC.METERS + " m"), img("", p), el("b", null, "+" + v)); m.title = nm; marks.append(m); });
    w.append(marks, subs); const have = new Map(); let first = true;
    return { el: w, update(C) {
        // A lane for each student, by when they joined, so a sub only ever goes up and down.
        const ps = C.order.slice().sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1)), n = ps.length, seen = new Set(), size = n <= 8 ? 5 : n <= 14 ? 4.1 : n <= 20 ? 3.4 : 2.9; subs.style.setProperty("--sub", size + "em"); subs.classList.toggle("many", n > 14);
        ps.forEach((p, i) => {
            const gs = p.gs || { d: 0, h: 0 }; seen.add(p.id); let s = have.get(p.id); const lk = (C.names && p.lk) || "", key = p.vs + "|" + lk + "|" + C.names;
            if (!s) { s = { el: el("div", "mdsub"), d: gs.d }; have.set(p.id, s); subs.append(s.el); }
            if (s.key !== key) { s.key = key; s.el.textContent = ""; const bob = el("div", "vrbob mdbob"), port = el("span", "vrport" + (lk ? " bdport" : "")); if (lk) port.innerHTML = C.face(lk); else port.textContent = String(i + 1); bob.style.animation = "none"; loop(bob, [{ transform: "translateY(-.18em) rotate(-3deg)" }, { transform: "translateY(.18em) rotate(3deg)" }], 2800 + (i * 370) % 1400, i * 500); bob.append(img("vrsub3", "sub-" + C.skin(p)), port, img("vrglass", "glass")); s.tag = el("span", "vrtag"); s.hold = el("b", "mdhold"); s.el.append(bob, s.tag, s.hold); }
            s.tag.textContent = C.names ? p.nm : "#" + (i + 1); s.hold.textContent = gs.h ? gs.h : ""; s.hold.hidden = !gs.h;
            s.el.style.left = (n === 1 ? 60 : 28 + i * (66 / (n - 1))) + "%"; const y = depthY(gs.d) + (n > 8 && i % 2 ? 3.2 : 0); s.el.style.top = y + "%"; s.el.classList.toggle("deep", gs.d >= 5); s.el.classList.toggle("air", !!gs.air);
            if (!first && s.d !== gs.d) {
                move(s.el, [{ top: s.y + "%" }, { top: y + "%" }], { duration: gs.d < s.d ? 1700 : 1100, easing: "cubic-bezier(.35,.6,.25,1)" });
                if (gs.d < s.d) { const up = p.c - s.c, t = el("b", "mdbank" + (up > 0 ? "" : " none"), up > 0 ? "+" + up : "up"); t.style.left = s.el.style.left; subs.append(t); const a = move(t, [{ transform: "translate(-50%,0) scale(.6)", opacity: 0 }, { transform: "translate(-50%,-.4em) scale(1.15)", opacity: 1, offset: 0.3 }, { transform: "translate(-50%,-1.2em)", opacity: 0 }], { duration: 2300, delay: 900, fill: "backwards" }); if (a) a.onfinish = () => t.remove(); else t.remove(); }
            }
            s.d = gs.d; s.c = p.c; s.y = y;
        });
        have.forEach((s, id) => { if (!seen.has(id)) { s.el.remove(); have.delete(id); } }); first = false;
    } };
}

/* ---------- Game over ---------- */
let DONE = null;
/** Island Grab ends on the winning team and the final map, Kraken on what the whole class did. The others use the podium. */
export function doneStage(C) {
    if (!C.G) return null;
    if (C.k === "grab") {
        const key = JSON.stringify([C.H.code, C.G.o, C.names, C.teams]); if (DONE && DONE.key === key) return DONE.el;
        const w = el("div", "mdend"), m = islandMap(C.TEAMS), side = el("div", "mdendside"), T = C.teams[0]; m.update(C.G);
        if (T) {
            const tie = C.teams.filter((t) => t.c === T.c && t.t !== T.t).length > 0, h = el("div", "mdwin"); h.style.setProperty("--tc", MC.TEAM_COLORS[T.t]);
            h.append(el("i", null, T.ic), el("b", null, "The " + T.nm + " win!"), el("span", null, C.names ? T.ids.map((id) => C.H.players[id].nm).join(", ") : T.ids.length + " players")); if (tie) h.append(el("small", null, "Tied on land. The " + T.nm + " answered more questions right."));
            side.append(h);
        }
        if (C.teams.length > 5) side.classList.add("full"); const l = el("div", "mdteams" + (C.teams.length > 5 ? " tight" : C.teams.length > 3 ? " snug" : "")); C.teams.slice(0, 8).forEach((t, i) => { const r = el("div", "mdteam" + (i === 0 ? " lead" : "")); r.style.setProperty("--tc", MC.TEAM_COLORS[t.t]); const tx = el("span"), isl = MC.islesOf(C.G, t.t).length; tx.append(el("b", null, t.nm), el("small", null, MC.landsOf(C.G, t.t).length + " lands" + (isl ? " · " + isl + (isl === 1 ? " whole island" : " whole islands") : ""))); r.append(el("i", null, t.ic), tx, el("strong", null, String(t.c))); l.append(r); }); side.append(l);
        const box = el("div", "mdgrab"); box.append(m.el); w.append(box, side); DONE = { key, el: w }; return w;
    }
    if (C.k === "kraken") {
        const G = C.G, w = el("div", "mdend kr"), art = el("div", "mdendart"), side = el("div", "mdendside"), b = img("mdkr", "kraken"), s = img("mdhull", "ship"); art.append(img("mdbg", "storm"), b, s);
        const h = el("div", "mdwin"); const w8 = MC.crewLead(G); h.append(el("i", null, w8 > 0 ? "🏆" : w8 < 0 ? "🐙" : "⚓"), el("b", null, w8 > 0 ? "The crew wins!" : w8 < 0 ? "The Kraken wins!" : "It's a tie!"), el("span", null, "Crew " + (+G.kd || 0) + ", Kraken " + (+G.sunk || 0) + ". " + (w8 < 0 ? "Shield the big slams and repair early next time." : G.kd ? "Next up was " + MC.KRAKENS[(G.lv - 1) % MC.KRAKENS.length] + ", with " + Math.max(0, Math.ceil(G.hp)) + " of " + G.mx + " left." : "The Kraken had " + Math.max(0, Math.ceil(G.hp)) + " of " + G.mx + " left."))); side.append(h);
        const top = (k) => C.order.filter((p) => p.gs && p.gs[k] > 0).sort((x, y) => y.gs[k] - x.gs[k])[0], l = el("div", "mdhonor");
        [["f", "💥", "Top gunner", "shots"], ["s", "🛡️", "Shield captain", "shields raised"], ["r", "🔨", "Ship's carpenter", "repairs"]].forEach(([k, ic, t, u]) => { const p = top(k); if (!p) return; const r = el("div", "mdteam"); r.style.setProperty("--tc", "#1F66E5"); const tx = el("span"); tx.append(el("b", null, C.names ? p.nm : t), el("small", null, C.names ? t : "")); r.append(el("i", null, ic), tx, el("strong", null, String(p.gs[k])), el("em", null, u)); l.append(r); });
        side.append(l); w.append(art, side); return w;
    }
    return null;
}
