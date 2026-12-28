/* ==========================================
   Anchor Board — Harbor Glass on a student's Chromebook (play.html, loaded only for a Harbor Glass game). Dec 23 2026.
   The student draws a stained glass window by mouse, trackpad, touch or pen. A right answer lets them pick one of three powers
   and heats the kiln; a hot kiln fires the window. All of it runs here, with the rules in js/glassCore.js and the drawing in
   js/glassDraw.js; js/soloGame.js keeps it safe, saves it and asks the questions.

   Saves: one when a window is fired (its whole drawing is a few hundred letters), one if 90 seconds pass with answers not sent
   yet, and one when time is up. Nothing is sent while they draw, and an unfinished drawing never leaves this Chromebook.
   This page never gets anyone else's drawing.
   js/arenaPlay.js hands over the screen and lends U (js/play.js).
========================================== */
import * as R from "./glassCore.js?v=5";
import * as A from "./glassArt.js?v=1";
import * as D from "./glassDraw.js?v=1";
import { soloGame, lineIcon } from "./soloGame.js?v=10";

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const ICON = {
    kiln: '<path d="M12 3c1 3.500 5 5 5 9.500a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.500 1 2 1.600 2C11.500 8.500 10.500 6 12 3z"/>', win: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17M3.500 12h17M6 6l12 12M18 6 6 18"/>', star: '<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
    sound: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', ask: '<path d="M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>', erase: '<path d="m7 21-4-4a1.500 1.500 0 0 1 0-2L13.500 4.500a1.500 1.500 0 0 1 2 0l5 5a1.500 1.500 0 0 1 0 2L11 21zM8.500 9.500l7 7M11 21h9"/>', bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
    p: '<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/>', g: '<path d="M12 3 20 9l-3 11H7L4 9z" fill="currentColor" fill-opacity=".35"/>', r: '<path d="M3 17c4-12 8 4 11-6 1-4 4-5 7-4"/><path d="M4 20c4-11 8 3 11-6 1-3 3-4 6-3"/>', b: '<circle cx="5" cy="16" r="2.500"/><circle cx="11" cy="12" r="3"/><circle cx="18" cy="8" r="2.500"/>', s: '<path d="m8 4 1.300 3.700L13 9l-3.700 1.300L8 14l-1.300-3.700L3 9l3.700-1.300zM17 12l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>', l: '<path d="M4 20C8 14 12 10 20 5M9 14c-3 0-4-2-4-5 3 0 5 2 4 5zM13 10c0-3 1-5 4-6 1 3-1 5-4 6zM12 11c1 3 3 4 6 3-1-3-3-4-6-3z"/>',
    idea: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.500.8 1.100.8 2.100h5.400c0-1 .2-1.600.8-2.100A6 6 0 0 0 12 3z"/>', swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>', trace: '<path d="M4 17c2-8 5-11 8-11s6 3 8 11" stroke-dasharray="1 4"/><circle cx="12" cy="6" r="1.500"/>', save: '<path d="M12 4v11M7.500 11 12 15.500 16.500 11M4 20h16"/>', more: '<path d="M9 5l7 7-7 7"/>', door: '<path d="M14 4H6v16h8M10 12h10M17 8.5l3.500 3.500-3.500 3.500"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
};
const KEEP = 24;   // windows a student keeps in the Arcade
const icon = (k, cls) => lineIcon(ICON[k], cls);
/** A small drop with a tail, to show what a move does before there is a drawing. */
const GLYPH = { moves: [], strokes: [{ b: "g", c: 5, w: 0, m: 0, p: [[560, 420], [600, 300], [690, 190], [770, 210], [770, 300], [690, 390]] }, { b: "g", c: 1, w: 0, m: 0, p: [[690, 270], [715, 250], [735, 275], [710, 300]] }] };
const SQUIG = [[120, 640], [230, 420], [360, 330], [470, 460], [520, 640], [640, 690], [760, 520], [880, 300]];
let mine = { code: "", wins: [], open: null };   // this student's windows, for the Game over card
/** This student's own windows from the game with this code (js/arenaPlay.js shows them at Game over). */
export const myWindows = (code) => (mine.code === code ? { wins: mine.wins.slice(), open: mine.open } : { wins: [], open: null });
/** One of my windows, drawn px across. */
export function pictureOf(text, px) { const a = A.read(text); if (!a) return null; const c = document.createElement("canvas"); c.width = c.height = px; D.picture(c.getContext("2d"), a, px, 1); return c; }
/** Save one of my windows as a picture on this device. */
export function savePicture(text, n) {
    const a = A.read(text); if (!a) return; const S = 1400, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"), r = S * 0.94, o = (S - r) / 2; g.fillStyle = "#0B1941"; g.fillRect(0, 0, S, S); g.translate(o, o); D.picture(g, a, r, 1); g.setTransform(1, 0, 0, 1, 0, 0); g.lineWidth = S * 0.018; g.strokeStyle = "#D9A24C"; g.beginPath(); g.arc(S / 2, S / 2, r / 2 + S * 0.006, 0, TAU); g.stroke();
    c.toBlob((b) => { if (!b) return; const l = document.createElement("a"); l.href = URL.createObjectURL(b); l.download = "my-window-" + n + ".png"; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 5000); }, "image/png");
}

/** One student's game. U: what js/arenaPlay.js lends. Returns { el, view(m), stop() }. */
export function mountGlass(U, m0) {
    const { el, btn, ST } = U, root = el("div", "wickg glassg"); root.setAttribute("aria-live", "off"); if (U.race) root.classList.add("racing");
    let art = { moves: [], strokes: [] }, on = 0, tool = "p", col = 1, wid = 1, erase = false, past = [], ahead = [], S = 0, kpx = 1, base = null, layerC = null, bg = null, cur = null, raf = 0, anim = null, dead = false, board = null, rank = 0, upSeen = null, trace = false, idea = 0, busyFire = false, dirty = true, fullSaid = 0, hover = null, spaceOn = false;

    const G = soloGame(U, m0, {
        key: "glass", rules: R, root,
        words: { loading: "Warming the kiln…", back: () => "Back to drawing", backTip: "Back to your window", right: (r) => "Right! +" + r.add, streak: (n) => n + " in a row: +" + R.worth(n) + " points", lost: "Keep drawing. Your windows are safe on this Chromebook.", over: "Time!", overSub: U.solo ? "Adding up everyone's points…" : "Your last windows are on their way to your teacher." },
        flush() {}, reset() { load(); sync(); }, opened() { stopStroke(); pick.hidden = true; paint(); }, closed() { paint(); try { cv.focus({ preventScroll: true }); } catch (e) { /* ok */ } },
        answered(r) { if (!r.ok) return; bump(kiln); say((r.again ? "Got it this time! +" : S0().st >= 3 ? S0().st + " in a row! +" : "Right! +") + r.add + " points", "good"); setTimeout(() => { G.close(); paint(); }, 0); },
        finish() { stopStroke(); pick.hidden = true; if (!lit.hidden) endLit(); if (ready()) fireNow(true); remember(); U.sfx("start"); }, paint: () => paint(), heard: onBoard,
    });
    const S0 = () => G.S, m = () => G.m, icons = () => G.extra;
    const say = (text, cls) => { document.querySelectorAll(".ptoast").forEach((x) => x.remove()); U.toast(text, cls); }, set = (e, x) => { if (e.textContent !== x) e.textContent = x; }, bump = (e) => { e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); };

    /* ---------- the parts of the screen ---------- */
    const bar = el("div", "wkbar"), kiln = el("div", "wkglass gkiln"), pips = el("span", "gpips"), keeps = !!U.solo && !U.race, wins = keeps ? btn("wkchip gwins", null, () => album(true)) : el("span", "wkchip gwins"), winN = el("b", null, "0"); wins.append(icon("win"), winN); if (!keeps) wins.setAttribute("role", "img"); kiln.append(icon("kiln"), pips, wins); kiln.setAttribute("role", "group");
    const idb = el("div", "wkglass gidea"), idt = el("span", "gidt"), sw = btn("gmini", null, () => { idea = (idea + 1) % A.IDEAS.length; icons().idea = idea; G.keep(); trace = trace && !!A.IDEAS[idea][1]; ideas(); draw(); U.sfx("tap"); }), tr = btn("gmini", null, () => { trace = !trace; ideas(); draw(); U.sfx("tap"); }); sw.append(icon("swap")); sw.title = "Another idea"; sw.setAttribute("aria-label", "Another idea"); tr.append(icon("trace")); tr.title = "A shape to trace"; tr.setAttribute("aria-label", "Show a shape to trace"); idb.append(icon("idea"), idt, sw, tr);
    const side = el("div", "wkglass wkside"), pts = el("span", "wkpts"), tm = el("span", "wktime"), tmb = el("b", null, ""); tm.append(icon("clock"), tmb); const snd = btn("wksnd", null, () => { U.store.set("mute", U.store.get("mute") === "1" ? "" : "1"); sound(); U.sfx("tap"); }); side.append(pts, tm, snd); if (U.leave) { const x = btn("wksnd", null, U.leave); x.append(icon("door")); x.setAttribute("aria-label", "Back to the Arcade"); x.title = "Back to the Arcade"; side.append(x); } bar.append(kiln, idb, side);
    const hall = el("div", "ghall"), left = el("div", "wkglass gtray gleft"), mid = el("div", "glmid"), right = el("div", "wkglass gtray gright");
    const frame = el("div", "gframe"), rays = el("i", "grays"), heat = el("i", "gheat"), cv = el("canvas", "gcv"), ring = el("img", "glring"), note = el("p", "gnote"); ring.src = "art/glass/ring.webp?v=1"; ring.alt = ""; ring.draggable = false; cv.tabIndex = 0; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Your window. Draw on it with a mouse, trackpad, finger or pen."); frame.append(rays, cv, heat, ring, note); mid.append(frame);
    const brushes = el("div", "gset gbr"), widths = el("div", "gset gwd"), acts = el("div", "gset gac"), colors = el("div", "gset gco"), powers = el("div", "gset gpw"), goBox = el("div", "ggo"); left.append(brushes, widths, acts); right.append(colors, powers);
    const ask = btn("pbtn go gask", null, () => G.open()), fire = btn("pbtn go gfire", null, () => fireNow(false)); ask.append(icon("ask"), el("span", null, "Answer a question")); fire.append(icon("kiln"), el("span", null, "Fire this window")); goBox.append(fire, ask); hall.append(left, mid, right, goBox);
    const pick = el("section", "gpick"), lit = el("section", "glit"), shelf = el("section", "gpick gshelfw"); pick.hidden = lit.hidden = shelf.hidden = true; shelf.setAttribute("role", "dialog"); shelf.setAttribute("aria-label", "Your windows"); shelf.onclick = (e) => { if (e.target === shelf) album(false); }; pick.tabIndex = -1; pick.setAttribute("role", "dialog"); pick.setAttribute("aria-label", "Pick a power"); lit.setAttribute("role", "status");
    root.prepend(bar, hall, pick, lit, shelf); root.append(G.cover);
    const tool1 = (k, name, fn, cls) => { const b = btn("gtool " + (cls || ""), null, () => { U.sfx("tap"); fn(); }); b.append(typeof k === "string" ? icon(k) : k); b.title = name; b.setAttribute("aria-label", name); return b; };
    const undoB = tool1("undo", "Undo", undo), redoB = tool1("redo", "Redo", redo), eraB = tool1("erase", "Take away a line", () => { erase = !erase; paint(); }), binB = tool1("bin", "Start this window over", clearAll); acts.append(undoB, redoB, eraB, binB);
    [0, 1, 2].forEach((i) => { const d = el("i", "gdot d" + i), b = tool1(d, ["Thin", "Medium", "Thick"][i], () => { wid = i; erase = false; paint(); }); widths.append(b); });
    function sound() { snd.hidden = !!(ST.room && ST.room.snd === false); const o = U.store.get("mute") !== "1"; snd.textContent = ""; snd.append(icon(o ? "sound" : "mute")); snd.setAttribute("aria-label", o ? "Sound is on. Tap to mute." : "Sound is off. Tap to turn it on."); snd.setAttribute("aria-pressed", String(o)); }
    const theme = () => String((ST.room && ST.room.theme) || "").slice(0, 80);
    function ideas() { const t = theme(); set(idt, t ? "Draw: " + t : "Idea: " + A.IDEAS[idea][0]); idt.title = idt.textContent; sw.hidden = !!t; tr.hidden = !!t || !A.IDEAS[idea][1]; tr.setAttribute("aria-pressed", String(trace)); tr.classList.toggle("on", trace); }

    /* ---------- small pictures on buttons ---------- */
    const pics = new Map();
    /** What a power does: a move shows this student's own drawing with it on (own), or the little drop; a color or brush shows a line. */
    function show(key, px, own) {
        const c = el("canvas", "gpic"), k = Math.min(2, window.devicePixelRatio || 1); c.width = c.height = Math.round(px * k); c.style.width = c.style.height = px + "px"; const g = c.getContext("2d"); let a;
        if (A.MOVES[key]) { const src = own && art.strokes.length ? art : GLYPH, i = src === art ? art.moves.length : 0; a = { moves: (src === art ? art.moves : []).concat([key]), strokes: src.strokes.map((s) => ({ b: s.b, c: s.c, w: s.w, m: s.m | (1 << i), p: s.p })) }; }
        else { const q = A.KEEPS[key]; a = { moves: [], strokes: [{ b: q.br || "p", c: q.col || col, w: 2, m: 0, p: SQUIG }] }; }
        if (own) D.picture(g, a, c.width, 0.35); else { const z = A.MOVES[key] ? (/[erg]/.test(key) ? 1.7 : 1.25) : 1; g.translate(c.width / 2, c.width / 2); g.scale((z * c.width) / 1000, (z * c.width) / 1000); g.translate(-500 - (/[erg]/.test(key) ? 0 : 0), -500); a.strokes.forEach((s) => D.stroke(g, s, a.moves)); } return c;
    }
    const small = (key) => { if (!pics.has(key)) pics.set(key, show(key, 40, false)); return pics.get(key); };

    /* ---------- the window ---------- */
    /** The rules' state and the drawing agree: the moves won for this window are on it. */
    function sync() { S0().mv.forEach((k) => { if (!art.moves.includes(k)) { art.moves.push(k); on |= 1 << (art.moves.length - 1); } }); }
    function load() { const x = icons(), a = x.cur ? A.read(x.cur) : null; art = a && a.moves.every((k) => S0().mv.includes(k)) ? a : { moves: [], strokes: [] }; on = x.on == null ? 0 : +x.on || 0; past = []; ahead = []; idea = Number.isInteger(x.idea) ? x.idea % A.IDEAS.length : Math.floor(Math.random() * A.IDEAS.length); x.idea = idea; dirty = true; }
    /** Kept on this Chromebook after every line. */
    function keepArt() { const x = icons(); x.cur = A.write(art); x.on = on; G.keep(); remember(); }
    function remember() { mine = { code: ST.code, wins: (icons().wins || []).slice(), open: art.strokes.length ? A.write(art) : null }; }
    const snap = () => art.strokes.map((s) => [s, s.m]), back = (l) => { art.strokes = l.map(([s, k]) => { if (s.m !== k) { s.m = k; s.t = null; } return s; }); dirty = true; };
    const mark = () => { past.push(snap()); if (past.length > 80) past.shift(); ahead = []; };
    function undo() { if (!past.length || anim) return; ahead.push(snap()); back(past.pop()); keepArt(); draw(); paint(); }
    function redo() { if (!ahead.length || anim) return; past.push(snap()); back(ahead.pop()); keepArt(); draw(); paint(); }
    function clearAll() { if (!art.strokes.length || anim) return; mark(); art.strokes = []; dirty = true; keepArt(); draw(); paint(); say("Cleared. Undo brings it back."); }
    const room = () => art.strokes.length < A.STROKES_MAX && A.write(art).length < A.ART_MAX - 560;

    function size() {
        const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; root.classList.toggle("slim", w < 700 || h > w * 1.15); root.classList.toggle("tall", w >= 700 && h > w * 1.15); root.classList.toggle("flat", h < 480); document.body.style.setProperty("--wkt", Math.round(root.getBoundingClientRect().top) + "px");
        const r = mid.getBoundingClientRect(), F = Math.max(120, Math.floor(Math.min(r.width, r.height))), P = F * D.RING; frame.style.width = frame.style.height = F + "px"; const k = Math.min(2, window.devicePixelRatio || 1), n = Math.round(P * k); if (!n || n === S) return; S = n; kpx = S / 1000; cv.width = cv.height = S; bg = null; dirty = true; draw();
    }
    const canvasOf = (n) => { const c = document.createElement("canvas"); c.width = c.height = n; return c; };
    /** The drawing so far, on its own canvas: only made again when a line is added, taken away or repeated. */
    function layerNow() { if (dirty || !layerC || layerC.width !== S) { layerC = D.layer(art, S); dirty = false; } return layerC; }
    function draw() { if (!raf) raf = requestAnimationFrame(paintGlass); }
    function paintGlass(ts) {
        raf = 0; if (dead || !S) return; const g = cv.getContext("2d");
        if (!bg) { bg = canvasOf(S); const b = bg.getContext("2d"); b.scale(kpx, kpx); D.pane(b, 0); }
        g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, TAU); g.clip(); g.drawImage(bg, 0, 0); if (trace && !anim) { g.save(); g.scale(kpx, kpx); D.guide(g, A.IDEAS[idea][1], 1); g.restore(); }
        if (anim) { anim.t0 = anim.t0 || ts; const u = clamp((ts - anim.t0) / anim.ms, 0, 1), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; anim.paint(g, e, u); g.restore(); if (u >= 1) { const d = anim.done; anim = null; if (d) d(); draw(); } else draw(); return; }
        g.drawImage(layerNow(), 0, 0); if (cur && cur.p.length) { g.save(); g.scale(kpx, kpx); D.stroke(g, cur, art.moves); g.restore(); }
        if (on && !art.strokes.length && !cur) { g.save(); g.scale(kpx, kpx); g.strokeStyle = "rgba(214,230,252,.22)"; g.lineWidth = 2; g.setLineDash([4, 10]); g.beginPath(); g.moveTo(500, 0); g.lineTo(500, 1000); g.moveTo(0, 500); g.lineTo(1000, 500); g.stroke(); g.restore(); }
        g.restore();
    }
    /** A move just won: every copy leaves from the drawing and lands in its place. */
    function bloomIn(key) {
        const i = art.moves.indexOf(key), bit = 1 << i; if (!art.strokes.length) { draw(); return; } const was = layerNow(), to = A.MOVES[key].to; mark(); art.strokes.forEach((s) => { s.m |= bit; s.t = null; }); dirty = true; keepArt();
        if (calm()) { draw(); return; } const paintAt = (g, e) => to.forEach((c) => { const q = A.matOf(c, e); g.save(); g.scale(kpx, kpx); g.transform(q[0], q[1], q[2], q[3], q[4], q[5]); g.drawImage(was, 0, 0, 1000, 1000); g.restore(); });
        anim = { ms: 950, paint: paintAt, done: () => U.sfx("box") }; draw();
    }

    /* ---------- drawing ---------- */
    const at = (e) => { const r = cv.getBoundingClientRect(); return [clamp(((e.clientX - r.left) / r.width) * 1000, 0, 1000), clamp(((e.clientY - r.top) / r.height) * 1000, 0, 1000)]; };
    const can = () => !G.over && !G.paused() && !G.asking && pick.hidden && lit.hidden && shelf.hidden && !anim;
    function begin(q) { if (!can()) return false; if (erase) { rub(q); return true; } if (!room()) { if (Date.now() - fullSaid > 3000) { fullSaid = Date.now(); say("This window is full. Fire it, or undo a line."); } return false; } cur = { b: tool, c: col, w: wid, m: on, p: [q] }; draw(); return true; }
    function add(q) { if (!cur) return; const l = cur.p[cur.p.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) < 4) return; if (cur.p.length >= 900) return; cur.p.push([l[0] + (q[0] - l[0]) * 0.72, l[1] + (q[1] - l[1]) * 0.72]); draw(); }
    function stopStroke() { const s = cur; cur = null; ptr = null; if (!s) return; let p = A.thin(s.p); while (p.length > A.PTS_MAX) p = A.thin(p, 4 + p.length / 60).slice(0, A.PTS_MAX); if (s.b === "g" && (p.length < 3 || area(p) < 260)) { s.b = "p"; if (p.length < 2) p = [s.p[0]]; } mark(); art.strokes.push({ b: s.b, c: s.c, w: s.w, m: s.m, p: p.map(([x, y]) => [Math.round(x / 3) * 3, Math.round(y / 3) * 3]) }); const top = art.strokes[art.strokes.length - 1]; if (layerC && !dirty && layerC.width === S) { const g = layerC.getContext("2d"); g.save(); g.setTransform(kpx, 0, 0, kpx, 0, 0); D.stroke(g, top, art.moves); g.restore(); } else dirty = true; if (A.write(art).length > A.ART_MAX) { back(past.pop()); say("No room for a line that long. Fire this window, or undo a line."); } keepArt(); draw(); paint(); }
    const area = (p) => Math.abs(p.reduce((n, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return n + x * v - u * y; }, 0)) / 2;
    function rub(q) { const g = cv.getContext("2d"), i = D.hit(g, art, q[0], q[1]); if (i < 0) return; mark(); art.strokes.splice(i, 1); dirty = true; U.sfx("tap"); keepArt(); draw(); paint(); }
    let ptr = null;
    cv.addEventListener("pointerdown", (e) => { if (ptr != null || e.button > 0) return; if (begin(at(e))) { ptr = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } } cv.focus({ preventScroll: true }); e.preventDefault(); });
    cv.addEventListener("pointermove", (e) => { hover = at(e); if (ptr === e.pointerId && cur) { const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (l.length ? l : [e]).forEach((x) => add(at(x))); } else if (spaceOn && cur) add(hover); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((k) => cv.addEventListener(k, (e) => { if (ptr === e.pointerId) { ptr = null; stopStroke(); } })); cv.addEventListener("pointerleave", () => { if (!spaceOn) hover = null; });
    const typing = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); };
    const onKey = (e) => {
        if (dead || !root.isConnected || G.over) return; const k = e.key.toLowerCase(); if (k === "escape" && G.asking) { G.close(); e.preventDefault(); return; } if (!shelf.hidden) { if (k === "escape") { album(false); e.preventDefault(); } return; } if (typing() || G.asking || e.altKey) return;
        if (e.ctrlKey || e.metaKey) { if (k === "z") { e.shiftKey ? redo() : undo(); e.preventDefault(); } else if (k === "y") { redo(); e.preventDefault(); } return; }
        if (!pick.hidden) { const i = "123".indexOf(k); if (i >= 0 && S0().of && S0().of[i] && !e.repeat) { take(i); e.preventDefault(); } return; }
        if (k === " " && hover && !spaceOn && lit.hidden && !(document.activeElement && document.activeElement.tagName === "BUTTON" && document.activeElement !== cv && !hover)) { spaceOn = true; begin(hover); e.preventDefault(); return; } if (k === " " && spaceOn) { e.preventDefault(); return; }   // hold Space and glide: no click to hold on a trackpad
        if (k === "e" && lit.hidden && !e.repeat) { G.open(); e.preventDefault(); }
    }, offKey = (e) => { if (e.key === " " && spaceOn) { spaceOn = false; if (ptr == null) stopStroke(); e.preventDefault(); } }, noKeys = () => { spaceOn = false; stopStroke(); };
    document.addEventListener("keydown", onKey, true); document.addEventListener("keyup", offKey); window.addEventListener("blur", noKeys); const quiet = (e) => e.preventDefault(); root.addEventListener("contextmenu", quiet);

    /* ---------- powers ---------- */
    let pickFor = "";
    function openPick() {
        const of = S0().of, k = of ? S0().en + of.join() : ""; if (!of) { pick.hidden = true; return; } if (!pick.hidden && pickFor === k) return; pickFor = k; stopStroke(); pick.textContent = ""; pick.hidden = false;
        const box = el("div", "gpbox"), row = el("div", "gcards"), px = (root.classList.contains("slim") && !root.classList.contains("tall")) || root.classList.contains("flat") ? 84 : 168; box.append(el("h2", null, "Pick a power"), row);
        of.forEach((key, i) => { const q = A.MOVES[key] || A.KEEPS[key], b = btn("gcard" + (q.rare ? " rare" : ""), null, () => take(i)), t = el("span", "gct"); t.append(el("b", null, q.n), el("small", null, q.say), el("em", null, (q.rare ? "Rare. " : "") + (A.MOVES[key] ? "For this window" : "Yours all game"))); b.append(show(key, px, true), t); row.append(b); });
        pick.append(box); pick.focus({ preventScroll: true });
    }
    function take(i) {
        const r = G.happen(["c", i]); if (!r) return; pick.hidden = true; U.sfx("streak"); const key = r.key;
        if (A.MOVES[key]) { sync(); bloomIn(key); if (!art.strokes.length) say(A.MOVES[key].n + " is on. Everything you draw repeats."); } else { const q = A.KEEPS[key]; if (q.col) col = q.col; else tool = q.br; erase = false; say(q.n + " is yours. Try it!"); }
        icons().on = on; keepArt(); paint(); try { cv.focus({ preventScroll: true }); } catch (e) { /* ok */ }
    }

    /* ---------- the kiln ---------- */
    const hot = () => S0().ht >= S0().need, ready = () => hot() && !R.cantFire(S0(), A.read(A.write(art)));
    function fireNow(quiet) {
        if (busyFire || (!quiet && !can())) return; stopStroke(); const text = A.write(art); if (R.cantFire(S0(), A.read(text)) === "empty") { say("Draw a little more first, then fire it."); return; }
        const was = art, l = layerNow(), r = G.happen(["f", text]); if (!r) { say("This window can't be fired yet."); return; } const x = icons(); x.wins = (x.wins || []).concat([text]).slice(-12); if (keeps) U.store.set("wins", JSON.stringify(kept().concat([text]).slice(-KEEP))); art = { moves: [], strokes: [] }; on = 0; past = []; ahead = []; dirty = true; idea = (idea + 1 + Math.floor(Math.random() * 4)) % A.IDEAS.length; x.idea = idea; trace = false; keepArt(); if (quiet) { draw(); paint(); return; } G.save();
        busyFire = true; root.classList.add("glfire"); U.sfx("bonus"); const full = canvasOf(S); D.picture(full.getContext("2d"), was, S, 1, l);
        const endFire = () => { busyFire = false; root.classList.remove("glfire"); root.classList.add("gllit"); U.sfx("win"); showLit(text, r.n, full); };
        anim = { ms: calm() ? 60 : 1700, paint(g, e, u) { g.drawImage(l, 0, 0); const h = Math.min(1, u / 0.62); g.globalCompositeOperation = "lighter"; const q = g.createRadialGradient(S / 2, S * 0.62, 0, S / 2, S * 0.62, S * (0.2 + 0.6 * h)); q.addColorStop(0, "rgba(255,150,50," + 0.85 * h + ")"); q.addColorStop(0.6, "rgba(230,70,30," + 0.5 * h + ")"); q.addColorStop(1, "rgba(120,20,30,0)"); g.fillStyle = q; g.fillRect(0, 0, S, S); g.globalCompositeOperation = "source-over"; if (u > 0.6) { const w = Math.min(1, (u - 0.6) / 0.4); g.globalAlpha = w; g.drawImage(full, 0, 0); g.globalAlpha = 1; const f = Math.max(0, 1 - Math.abs(u - 0.68) / 0.16); g.fillStyle = "rgba(255,246,214," + 0.9 * f + ")"; g.fillRect(0, 0, S, S); } }, done: endFire }; paint(); draw();
    }
    let litArt = null;
    function showLit(text, n, full) {
        litArt = full; anim = { ms: 1e9, paint(g) { g.drawImage(full, 0, 0, S, S); }, done: null }; lit.textContent = ""; const box = el("div", "wkglass glbox"), t = el("div", "glt"), row = el("div", "glrow"); t.append(el("b", null, n === 1 ? "Your first window is lit!" : "Window " + n + " is lit!"), el("span", null, "+" + R.FIRE + " points." + (keeps ? " It's in your windows now." : U.solo ? "" : " Your teacher can put it up on the board.")));
        const sv = btn("pbtn ghost", null, () => savePicture(text, n)), nx = btn("pbtn go", null, endLit); sv.append(icon("save"), el("span", null, "Save picture")); nx.append(el("span", null, "New window"), icon("more")); row.append(sv, nx); box.append(t, row); lit.append(box); lit.hidden = false; root.classList.add("glshow"); paint(); setTimeout(() => { try { if (!lit.hidden) nx.focus({ preventScroll: true }); } catch (e) { /* ok */ } }, 50);
    }
    function endLit() { lit.hidden = true; litArt = null; anim = null; root.classList.remove("gllit", "glshow"); dirty = true; ideas(); draw(); paint(); }

    /* ---------- the Arcade: the windows this student has made, kept on this Chromebook only ---------- */
    let keptS = null, keptL = [];
    function kept() { const t = keeps ? U.store.get("wins") : ""; if (t !== keptS) { keptS = t; try { keptL = JSON.parse(t || "[]").filter((x) => typeof x === "string" && A.read(x)); } catch (e) { keptL = []; } } return keptL; }
    function album(on) {
        shelf.hidden = !on; shelf.textContent = ""; if (!on) { paint(); try { cv.focus({ preventScroll: true }); } catch (e) { /* ok */ } return; } stopStroke(); const l = kept(), box = el("div", "wkglass gshelf"), top = el("div", "gshtop"), x = btn("gmini", null, () => album(false)), row = el("div", "gshrow"); x.append(icon("x")); x.setAttribute("aria-label", "Close"); top.append(el("h2", null, l.length === 1 ? "Your window" : "Your " + l.length + " windows"), x);
        l.slice().reverse().forEach((t, i) => { const c = pictureOf(t, 300); if (!c) return; const d = el("div"), b = btn("pbtn ghost", null, () => savePicture(t, l.length - i)); b.append(icon("save"), el("span", null, "Save")); b.setAttribute("aria-label", "Save window " + (l.length - i) + " as a picture"); d.append(c, b); row.append(d); });
        box.append(top, row, el("p", null, "They stay on this device. The newest " + KEEP + " are kept.")); shelf.append(box); x.focus({ preventScroll: true });
    }

    /* ---------- keeping the screen true ---------- */
    let trayK = "";
    function trays() {
        const s = S0(), k = [tool, col, wid, erase, on, s.mv.join(""), s.got.join()].join("|"); if (k === trayK) return; trayK = k; brushes.textContent = colors.textContent = powers.textContent = "";
        A.BRUSHES.forEach((b) => { if (b.won && !s.got.includes(b.won)) return; const x = tool1(b.k, b.n, () => { tool = b.k; erase = false; paint(); }); x.setAttribute("aria-pressed", String(!erase && tool === b.k)); brushes.append(x); });
        [...widths.children].forEach((b, i) => b.setAttribute("aria-pressed", String(wid === i))); eraB.setAttribute("aria-pressed", String(erase));
        A.COLORS.forEach((c, i) => { if (c.won && !s.got.includes(c.won)) return; const b = btn("gcol", null, () => { col = i; erase = false; U.sfx("tap"); paint(); }); b.style.background = c.c.length > 2 ? "linear-gradient(135deg," + c.c.join() + ")" : "radial-gradient(circle at 34% 28%," + c.c[0] + "," + c.c[1] + ")"; b.title = c.n; b.setAttribute("aria-label", c.n); b.setAttribute("aria-pressed", String(!erase && col === i)); colors.append(b); });
        powers.append(el("small", "gcap", art.moves.length ? "Your moves" : "Right answers win moves that repeat your drawing, colors and brushes.")); art.moves.forEach((key, i) => { const lit = !!(on & (1 << i)), b = tool1(small(key), A.MOVES[key].n + (lit ? ": on. Tap to turn it off for new lines." : ": off. Tap to turn it on."), () => { on ^= 1 << i; icons().on = on; G.keep(); draw(); paint(); }, "gmv"); b.append(el("span", null, A.MOVES[key].n)); b.setAttribute("aria-pressed", String(lit)); powers.append(b); });
        cv.classList.toggle("rub", erase); if (S) requestAnimationFrame(size);
    }
    function paint() {
        if (dead) return; const s = S0(); if (pips.childElementCount !== s.need) { pips.textContent = ""; for (let i = 0; i < s.need; i++) pips.append(el("i")); } [...pips.children].forEach((p, i) => p.classList.toggle("on", i < s.ht)); kiln.classList.toggle("hot", hot()); kiln.setAttribute("aria-label", "Kiln: " + Math.min(s.ht, s.need) + " of " + s.need + " right answers. Windows lit: " + s.wn); kiln.title = Math.min(s.ht, s.need) + " of " + s.need + " right answers to fire this window"; { const n = keeps ? kept().length : s.wn; set(winN, String(n)); wins.title = keeps ? "Your windows. Tap to see them." : "Windows you have lit"; if (keeps) { wins.setAttribute("aria-label", "Your windows: " + n); wins.disabled = !n; } }
        const team = m().tm && board && board.teams ? board.teams.find((x) => x.t === m().tm.t) : null, place = team && team.sc > 0 ? 1 + board.teams.filter((x) => x.sc > team.sc).length : 0, key = s.sc + "|" + rank + "|" + (board ? board.np : 0) + "|" + place;
        if (pts.dataset.k !== key) { pts.dataset.k = key; pts.textContent = ""; pts.append(icon("star"), el("b", null, String(s.sc))); if (m().tm) pts.append(el("small", null, m().tm.ic + " " + m().tm.nm + (place ? ", " + U.ordinal(place) : ""))); else if (rank && board.np > 1 && s.sc > 0) pts.append(el("small", null, U.ordinal(rank) + " of " + board.np)); }
        side.classList.toggle("notime", !(ST.room && ST.room.ends)); set(tmb, G.clockText()); const l = G.leftMs(); tm.classList.toggle("hot", l != null && l < 30000); ideas();
        undoB.disabled = !past.length; redoB.disabled = !ahead.length; binB.disabled = !art.strokes.length; trays();
        const h = hot(); fire.hidden = !h; fire.disabled = busyFire; ask.classList.toggle("ghost2", h); goBox.classList.toggle("off", G.asking || G.over || !lit.hidden); if (!h && !busyFire) set(ask.lastChild, "Answer a question"); else set(ask.lastChild, "Answer another");
        const nt = G.over || art.strokes.length || cur || anim || trace ? "" : s.wn ? "A fresh pane" : "Draw here"; set(note, nt); if (s.of && !G.asking && !G.over && !anim && !busyFire && lit.hidden) openPick(); else if (!s.of) pick.hidden = true;
    }
    function onBoard(d, me) {
        board = d; if (me) rank = 1 + d.kd.filter((r) => r[3] > me[3]).length; const up = (d.gw || []).filter((w) => w[2] === m().no).length; if (upSeen != null && up > upSeen) { say("Your window is up on the board!", "good"); U.sfx("crack"); } upSeen = up; paint();
    }

    load(); sync(); sound(); const ro = typeof ResizeObserver === "function" ? new ResizeObserver(size) : null; if (ro) { ro.observe(root); ro.observe(mid); } requestAnimationFrame(() => { size(); paint(); G.ready(); });
    if (typeof window !== "undefined" && (window.__wickLab || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) root.__g = { G, art: () => art, put(a) { mark(); a.strokes.forEach((s) => art.strokes.push(Object.assign({}, s, { m: s.m & ((1 << art.moves.length) - 1), t: null }))); dirty = true; keepArt(); draw(); paint(); }, set: (o) => { if (o.tool) tool = o.tool; if (o.col != null) col = o.col; if (o.wid != null) wid = o.wid; paint(); } };
    return { el: root, state: () => ({ S: S0() }), view(v) { G.view(v); if (!art.moves.every((k) => S0().mv.includes(k))) { load(); } sync(); paint(); }, stop() { remember(); dead = true; if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); G.stop(); document.removeEventListener("keydown", onKey, true); document.removeEventListener("keyup", offKey); window.removeEventListener("blur", noKeys); document.body.style.removeProperty("--wkt"); } };
}
