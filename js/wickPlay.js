/* ==========================================
   Anchor Board — Wickwood on a student's Chromebook (play.html, loaded only for a Wickwood game). Dec 21 2026.
   The student walks the valley, answers at spark stones, gathers glow, drops it at the Beacon and buys upgrades. All of it
   runs here, with the rules in js/wickCore.js; nothing is sent while they walk, answer, gather or buy.

   Saves: one when they drop off at the Beacon (the whole list of what happened since the last one), and one if 90 seconds
   pass with answers not sent yet. The last one goes by itself when time runs out. The list stays on this Chromebook until
   the scoreboard shows the Remote has it, so a Wi-Fi drop or a reload loses nothing.
   js/arenaPlay.js hands over the screen and lends U (js/play.js: question box, sounds, sending).
========================================== */
import * as W from "./wickCore.js?v=1";
import * as M from "./wickMap.js?v=1";
import * as CK from "./choiceKey.js?v=1";
import { loadArt, makeWorld, makeWalkers, makeBits } from "./wickWorld.js?v=1";
import { makeKids } from "./wickKids.js?v=1";

const LATE_MS = 90000, PER_AREA = 14, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const NS = "http://www.w3.org/2000/svg";
/** Icons, drawn as one line style (no emoji). */
const ICON = {
    spark: '<path d="M13 2 5 13.5h5.5L9 22l9-12h-6z" fill="currentColor" stroke="none"/>', pack: '<path d="M9.500 5.500V4a1.500 1.500 0 0 1 1.500-1.500h2A1.500 1.500 0 0 1 14.500 4v1.500M6 20.500V11a6 6 0 0 1 12 0v9.500zM6 13H4.500A1.500 1.500 0 0 0 3 14.500V18a1.500 1.500 0 0 0 1.500 1.500H6M18 13h1.500a1.500 1.500 0 0 1 1.500 1.500V18a1.500 1.500 0 0 1-1.500 1.500H18M9 14.500h6v3.500H9zM9.500 9.500h5"/>',
    coin: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M9.8 9.6h3.4a1.6 1.6 0 0 1 0 3.2h-2.4a1.6 1.6 0 0 0 0 3.2h3.4" transform="translate(0 -.8)"/>', lamp: '<path d="M9 3h6l2.5 5-1.5 8H8L6.500 8zM8 20h8M12 16v4"/><path d="M12 7v5" stroke-width="3"/>',
    jar: '<path d="M8 3h8v3H8zM7 6h10l1.500 4v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9z"/><path d="m12.500 10-2.500 4h3l-1.500 3.500"/>', boot: '<path d="M7 3h6v9l6 2.500a3 3 0 0 1 2 2.800V19H7zM7 15.500h4M4 21h17"/>', star: '<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>', sound: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', shop: '<path d="M4 9h16l-1.500-5h-13zM5.500 9v11h13V9M9.500 20v-6h5v6"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', arrow: '<path d="M12 3 5 20l7-4 7 4z" fill="currentColor" stroke="none"/>',
};
const icon = (k, cls) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "wkic" + (cls ? " " + cls : "")); s.innerHTML = ICON[k]; return s; };
const UPIC = { l: "lamp", p: "pack", j: "jar", b: "boot" };

/** One student's game. U: what js/arenaPlay.js lends, plus board(next) -> stop: hears the scoreboard. Returns { el, view(m), stop() }. */
export function mountWick(U, m0) {
    const { el, btn, ST } = U, root = el("div", "wk"), canvas = el("canvas", "wkmap"); root.append(canvas);
    canvas.tabIndex = 0; canvas.setAttribute("role", "application"); canvas.setAttribute("aria-label", "Wickwood. Arrow keys or a tap on the ground to walk. E to answer, or to open the Workshop.");
    let m = m0, qs = (m.qs || []).map(W.show), dead = false, S = null, list = [], base = 0, first = true, saved = Date.now(), over = false, sentN = -1, rz = +m.rz || 0;
    root.setAttribute("aria-live", "off");
    const KEY = "wick-" + ST.code + "-" + m.no;

    /* ---------- keeping the game safe on this Chromebook ---------- */
    const keep = () => U.store.set(KEY, JSON.stringify({ s: S, base, list, rz }));
    (function begin() {
        let k = null; try { k = JSON.parse(U.store.get(KEY) || "null"); } catch (e) { /* none */ }
        if (k && k.s && Array.isArray(k.list) && k.rz === rz && k.s.nq === m.wk.nq && k.s.en >= m.wk.en) { S = k.s; base = Math.max(+k.base || 0, m.wk.en); list = k.list.slice(base - (+k.base || 0)); }   // the Remote only sends its copy now and then, so this Chromebook is usually ahead of it
        else { S = JSON.parse(JSON.stringify(m.wk)); base = S.en; }
    })();
    /** Something happened: apply it here at once, and put it on the list for the next save. */
    function happen(ev) { const r = W.apply(S, ev, qs); if (r) { list.push(ev); keep(); } return r; }
    function save() {
        if (!list.length || sentN === S.en) return; sentN = S.en; saved = Date.now();
        const out = { tl: W.pack(S.en, list) }; if (first) { out.lk = U.myLook(m); first = false; }
        Promise.resolve(U.send(out)).catch(() => { sentN = -1; });
    }
    /** The scoreboard says how far the Remote has got with my list: forget what it has. */
    function heard(n) { if (n > base) { list.splice(0, n - base); base = Math.min(n, S.en); keep(); } }

    /* ---------- the bars ---------- */
    const chip = (k, name, cls) => { const c = el("span", "wkchip " + (cls || "")), b = el("b", null, "0"); c.append(icon(k), b); c.title = name; c.setAttribute("aria-label", name); c.val = b; return c; };
    const bar = el("div", "wkbar"), mine = el("div", "wkglass wkmine"), sp = chip("spark", "Sparks", "sp"), pk = chip("pack", "Finds in your pack", "pk"), co = chip("coin", "Coins to spend", "co"); mine.append(sp, pk, co);
    const val = el("div", "wkglass wkval"), vt = el("span", "wkvt", ""), track = el("i", "wktrack"), fill = el("i", "wkfill"); track.append(fill); val.append(icon("lamp"), vt, track);
    const side = el("div", "wkglass wkside"), pts = el("span", "wkpts"), tm = el("span", "wktime"), tmb = el("b", null, ""); tm.append(icon("clock"), tmb); const snd = btn("wksnd", null, () => { U.store.set("mute", U.store.get("mute") === "1" ? "" : "1"); sound(); U.sfx("tap"); }); side.append(pts, tm, snd);
    bar.append(mine, val, side);
    const hint = el("div", "wkhint"), hintT = el("span"); hint.setAttribute("role", "status"); hint.append(hintT);
    const act = btn("pbtn go wkact", "", () => doAct()); act.hidden = true; const way = el("div", "wkway"); way.append(icon("arrow")); way.hidden = true;
    const mini = el("canvas", "wkmini"); mini.width = 192; mini.height = 128; mini.setAttribute("aria-hidden", "true");
    const foot = el("div", "wkfoot"); foot.append(hint, act); const pane = el("section", "wkpane"); pane.hidden = true; const cover = el("div", "wkcover"); cover.append(el("b", null, "Lighting the lamps…")); 
    root.append(bar, way, mini, foot, pane, cover);
    function sound() { snd.hidden = !!(ST.room && ST.room.snd === false); const on = U.store.get("mute") !== "1"; snd.textContent = ""; snd.append(icon(on ? "sound" : "mute")); snd.setAttribute("aria-label", on ? "Sound is on. Tap to mute." : "Sound is off. Tap to turn it on."); snd.setAttribute("aria-pressed", String(on)); }
    let board = null, rank = 0, lit = 0, dawn = 0, wantDawn = 0;
    const set = (e, t) => { if (e.textContent !== t) e.textContent = t; }, bump = (e) => { e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); };
    function bars() {
        set(sp.val, String(S.sp)); set(pk.val, S.held + "/" + W.has(S, "p")); set(co.val, String(S.co)); pk.classList.toggle("full", W.room(S) === 0); sp.classList.toggle("none", S.sp === 0);
        const t = board ? clamp(Math.floor((100 * board.tot) / Math.max(1, board.goal)), 0, 100) : 0; set(vt, t >= 100 ? "The sun is up!" : "Valley " + t + "% lit"); fill.style.width = t + "%";
        const key = S.sc + "|" + rank + "|" + (board ? board.np : 0); if (pts.dataset.k !== key) { pts.dataset.k = key; pts.textContent = ""; pts.append(icon("star"), el("b", null, String(S.sc))); if (m.tm) pts.append(el("small", null, m.tm.ic + " " + m.tm.nm)); else if (rank && board.np > 1 && S.sc > 0) pts.append(el("small", null, U.ordinal(rank) + " of " + board.np)); }
        side.classList.toggle("notime", !(ST.room && ST.room.ends));
    }

    /* ---------- the world ---------- */
    let world = null, kids = null; const walkers = makeWalkers(), bits = makeBits(), start = M.START[(+m.no || 0) % M.START.length];
    const me = { x: start[0], y: start[1], yaw: 0, p: 0, go: false, tx: null, ty: null, aim: null }, cam = { x: me.x, y: me.y, z: 1 }, keys = new Set(); let t = 0, last = 0, raf = 0, mark = null, shift = 0, toldShut = 0, toldNo = 0, near = null, glowBoost = 0;
    const finds = []; const shut = (i) => i + 1 > W.level(S, "l"), shutAll = () => M.ZONES.map((_, i) => shut(i));
    function stock() { for (let a = 0; a < 4; a++) if (!shut(a)) { let n = finds.filter((f) => f.a === a && !f.got).length; while (n < PER_AREA) { const q = M.spotIn(a, Math.random); if (Math.hypot(q[0] - me.x, q[1] - me.y) > 90 && !finds.some((f) => Math.hypot(f.x - q[0], f.y - q[1]) < 34)) finds.push({ a, x: q[0], y: q[1], at: t + Math.random() * 1.2 }); n++; } } }
    function size() { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; cam.z = clamp(Math.min(w / 1120, h / 640), 0.78, 2.6); root.classList.toggle("slim", w < 700); document.body.style.setProperty("--wkt", Math.round(root.getBoundingClientRect().top) + "px"); }
    function light() { return [165, 205, 250, 300][W.level(S, "l") - 1]; }

    function drop() {
        const n = S.held, from = S.bag.slice(), r = happen(["d"]); if (!r) return;
        let k = 0; from.forEach((v, a) => { if (v) { bits.fly(me.x, me.y, M.BEACON.x, M.BEACON.y, 130, Math.min(14, v), 3 + a); k += v; } });
        U.sfx("box"); U.toast("+" + r.gain + " glow delivered!", "good"); bump(pts); bump(co); glowBoost = 1; save(); bars(); panes(); return n;
    }
    function pick(f) {
        if (S.sp < 1 || W.room(S) < 1) { if (t - toldNo > 4) { toldNo = t; U.toast(W.room(S) < 1 ? "Your pack is full. Take it to the Beacon." : "No sparks left. Answer a question to get more."); } return; }
        const r = happen(["g", f.a, 1]); if (!r) return; f.got = 0.001;
        if (r.gold) { bits.burst(f.x, f.y, 22, [2, 0], 24, 1.2); U.sfx("streak"); U.toast("A golden " + W.AREAS[f.a].one + "! Worth " + r.gain + ".", "good"); } else { bits.burst(f.x, f.y, 6, 3 + f.a, 16, 0.7); U.sfx("tap"); }
        bump(pk); if (W.room(S) < 1) U.toast("Pack full! Take it to the Beacon.");
        bars();
    }
    /** What to do next: { say, x, y, up }. One line, one arrow. */
    function next() {
        const best = [3, 2, 1, 0].find((a) => !shut(a)), full = W.room(S) < 1, d2 = (q) => Math.hypot(q.x - me.x, q.y - me.y);
        const stone = () => { const z = M.ZONES[best], q = M.STONES.slice().sort((a, b) => d2(a) + 0.5 * Math.hypot(a.x - z.x, a.y - z.y) - d2(b) - 0.5 * Math.hypot(b.x - z.x, b.y - z.y))[0]; return { x: q.x, y: q.y, up: 96 }; };
        const buy = W.UP_KEYS.find((k) => W.canBuy(S, k));
        if (full || (S.sp < 1 && S.held >= Math.min(6, W.has(S, "p") / 2))) return { say: full ? "Pack full. Carry your glow to the Beacon." : "Out of sparks. Carry your glow to the Beacon.", x: M.BEACON.x, y: M.BEACON.y + 60, up: 60, beacon: true };
        if (buy && S.held === 0 && Math.hypot(me.x - M.CAMP.x, me.y - M.CAMP.y) < 420) return { say: "You can buy: " + W.UPS[buy].n + ". Visit the Workshop.", x: M.SHOP.x, y: M.SHOP.y + 20, up: 118 };
        if (S.sp < 1) return Object.assign({ say: S.n ? "Out of sparks. Answer at a spark stone." : "Answer at a spark stone to earn sparks." }, stone());
        const f = finds.filter((q) => q.a === best && !q.got).sort((a, b) => d2(a) - d2(b))[0], a = W.AREAS[best]; return { say: "Gather " + a.many + " in " + a.n + ". One spark each.", x: f ? f.x : M.ZONES[best].x, y: f ? f.y : M.ZONES[best].y, up: 40 };
    }
    function here() { const d = (q, r) => Math.hypot(me.x - q.x, (me.y - q.y) / M.SY) < r; const s = M.STONES.findIndex((q) => d(q, 118)); return s >= 0 ? "stone" : d({ x: M.SHOP.x, y: M.SHOP.y + 30 }, 135) ? "shop" : null; }
    function doAct() { if (over || paused()) return; const h = here(); if (h === "stone") openQ(); else if (h === "shop") openShop(); }
    const paused = () => !!(ST.room && +ST.room.paused);

    /* ---------- walking ---------- */
    const DIR = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] };
    const typing = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); };
    const onKey = (e) => {
        if (dead || over || !root.isConnected || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
        if (k === "escape" && pane.dataset.k) { closePane(); e.preventDefault(); return; } if (typing()) return;
        if (DIR[k]) { if (pane.dataset.k === "q" && k.length === 1) return; if (pane.dataset.k) closePane(); keys.add(k); me.tx = null; e.preventDefault(); }
        else if ((k === "e" || k === " " || k === "enter") && !pane.dataset.k && !(document.activeElement && document.activeElement.tagName === "BUTTON" && k !== "e")) { doAct(); e.preventDefault(); }
    }, offKey = (e) => keys.delete(e.key.toLowerCase()), noKeys = () => keys.clear();
    let held = false; const at = (e) => world && world.toMap({ x: cam.x, y: cam.y, z: cam.z }, e.clientX, e.clientY);
    function walkTo(e, tapped) {
        const q = at(e); if (!q) return; me.aim = null;
        if (tapped) { const s = M.STONES.find((o) => Math.abs(q.x - o.x) < 42 && q.y < o.y + 24 && q.y > o.y - 86); if (s) { me.aim = "stone"; q.x = s.x; q.y = s.y + 40; } else if (Math.abs(q.x - M.SHOP.x) < 90 && q.y < M.SHOP.y + 40 && q.y > M.SHOP.y - 130) { me.aim = "shop"; q.x = M.SHOP.x; q.y = M.SHOP.y + 66; } else if (Math.abs(q.x - M.BEACON.x) < 64 && q.y < M.BEACON.y + 20 && q.y > M.BEACON.y - 190) { q.x = M.BEACON.x; q.y = M.BEACON.y + 76; } mark = { x: q.x, y: q.y, a: 1 }; }
        me.tx = q.x; me.ty = q.y; me.still = 0;
    }
    canvas.addEventListener("pointerdown", (e) => { if (over || paused()) return; if (pane.dataset.k) closePane(); held = true; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } walkTo(e, true); canvas.focus({ preventScroll: true }); });
    canvas.addEventListener("pointermove", (e) => { if (held && Math.abs(e.movementX) + Math.abs(e.movementY) > 0) walkTo(e, false); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach((k) => canvas.addEventListener(k, () => { held = false; }));
    document.addEventListener("keydown", onKey); document.addEventListener("keyup", offKey); window.addEventListener("blur", noKeys); const ro = typeof ResizeObserver === "function" ? new ResizeObserver(size) : null; if (ro) ro.observe(root);

    function walk(dt) {
        let vx = 0, vy = 0; if (!over && !paused()) { keys.forEach((k) => { vx += DIR[k][0]; vy += DIR[k][1]; }); if (!vx && !vy && me.tx != null) { const dx = me.tx - me.x, dy = (me.ty - me.y) / M.SY, d = Math.hypot(dx, dy); if (d < 7) { me.tx = null; if (me.aim && here() === me.aim) { const a = me.aim; me.aim = null; a === "stone" ? openQ() : openShop(); } } else { vx = dx / d; vy = dy / d; } } }
        const n = Math.hypot(vx, vy); me.go = n > 0; if (!n) return; vx /= n; vy /= n;
        const sp = W.has(S, "b") * dt, q = M.settle(me.x + vx * sp, me.y + vy * sp * M.SY, shut), mv = Math.hypot(q[0] - me.x, (q[1] - me.y) / M.SY);
        if (q[2] >= 0 && t - toldShut > 3.5) { toldShut = t; me.tx = null; U.toast("Too dark in " + W.AREAS[q[2]].n + ". Get Lantern " + (q[2] + 1) + " at the Workshop."); }
        me.p += mv / 82; me.yaw = Math.atan2(vx, vy); me.x = q[0]; me.y = q[1]; if (me.tx != null) { me.still = mv < sp * 0.3 ? (me.still || 0) + dt : 0; if (me.still > 0.45) { const a = me.aim; me.tx = null; me.aim = null; if (a && here() === a) { a === "stone" ? openQ() : openShop(); } } }
    }

    /* ---------- every frame ---------- */
    let hintAt = 0, goal = null, miniAt = 0;
    function frame(ts) {
        raf = 0; if (dead) return; raf = requestAnimationFrame(frame); if (!root.isConnected || document.hidden) { last = 0; return; }
        if (last && ts - last < 15) return; const dt = last ? Math.min(0.06, (ts - last) / 1000) : 0; last = ts; t += dt;
        walk(dt); walkers.step(dt, (a) => { bits.fly(a.x, a.y, M.BEACON.x, M.BEACON.y, 130, 6, 3 + clamp(a.z, 0, 3)); }); bits.step(dt); kids.work(me.go ? 4 : 9);
        for (let i = finds.length - 1; i >= 0; i--) { const f = finds[i]; if (f.got) { f.got += dt * 3; if (f.got >= 1) finds.splice(i, 1); } else if (!over && !paused() && Math.hypot(f.x - me.x, (f.y - me.y) / M.SY) < 36 && t > f.at) pick(f); } if (Math.random() < 0.05) stock();
        if (!over && S.held && Math.hypot(me.x - M.BEACON.x, (me.y - M.BEACON.y) / M.SY) < M.BEACON.r) drop();
        const w = canvas.clientWidth, h = canvas.clientHeight, slim = root.classList.contains("slim"), sx = pane.dataset.k && !slim ? pane.offsetWidth / 2 / cam.z : 0, sy = pane.dataset.k && slim ? pane.offsetHeight / 2 / cam.z : 0; shift += ((pane.dataset.k ? 1 : 0) - shift) * Math.min(1, dt * 7);
        const hw = w / 2 / cam.z, hh = h / 2 / cam.z, cx = hw > M.W / 2 ? M.W / 2 : clamp(me.x, hw, M.W - hw) + sx * shift, cy = (hh > M.H / 2 ? M.H / 2 : clamp(me.y - 24, hh, M.H - hh)) + sy * shift; const e = dt ? 1 - Math.exp(-9 * dt) : 1; cam.x += (cx - cam.x) * e; cam.y += (cy - cam.y) * e;
        dawn += (wantDawn - dawn) * Math.min(1, dt * 0.6); glowBoost = Math.max(0, glowBoost - dt); if (mark) { mark.a -= dt * 2.2; if (mark.a <= 0) mark = null; }
        if (ts - hintAt > 220) { hintAt = ts; goal = over ? null : next(); hint.hidden = !goal || !!pane.dataset.k; if (goal) set(hintT, goal.say); const q = here(); if (q !== near) { near = q; act.hidden = !q; if (q) { act.textContent = ""; act.append(icon(q === "stone" ? "spark" : "shop"), el("span", null, q === "stone" ? "Answer" : "Open the Workshop"), el("kbd", null, "E")); } } act.hidden = !near || !!pane.dataset.k || over; clock(); if (list.length && !over && Date.now() - saved > LATE_MS && list.some((x) => x[0] === "a")) { sentN = -1; save(); } }
        const people = walkers.list().map((a) => ({ lk: a.lk, px: 1.3, x: a.x, y: a.y, yaw: a.yaw, p: a.p, go: a.go, name: a.name, light: 95 + a.lv * 14, zone: a.z }));
        people.push({ lk: U.myLook(m), px: 2, x: me.x, y: me.y, yaw: me.yaw, p: me.p, go: me.go, name: m.nm, mine: true, light: light() * (1 + 0.12 * glowBoost), carry: S.held ? 0.4 + 0.6 * (S.held / W.has(S, "p")) : 0, zone: S.z });
        world.draw({ cam: { x: cam.x, y: cam.y, z: cam.z }, t, dt, people, finds, lit, dawn, shut: shutAll(), mark, point: goal && !pane.dataset.k ? goal : null, bits: bits.list, named: true, tag: slim ? 11 : 12.5 });
        pointer(w, h); if (ts - miniAt > 200) { miniAt = ts; if (!slim) minimap(); }
    }
    /** An arrow at the edge of the screen while the next place is out of view. */
    function pointer(w, h) {
        if (!goal || pane.dataset.k) { way.hidden = true; return; } const x = (goal.x - cam.x) * cam.z + w / 2, y = (goal.y - 40 - cam.y) * cam.z + h / 2, top = 84, bot = 120; if (x > 30 && x < w - 30 && y > top && y < h - 60) { way.hidden = true; return; }
        const a = Math.atan2(y - h / 2, x - w / 2), k = Math.min((w / 2 - 44) / Math.max(0.001, Math.abs(Math.cos(a))), (Math.sin(a) < 0 ? h / 2 - top : h / 2 - bot) / Math.max(0.001, Math.abs(Math.sin(a)))); way.hidden = false; way.style.transform = "translate(-50%,-50%) translate(" + (w / 2 + Math.cos(a) * k).toFixed(1) + "px," + (h / 2 + Math.sin(a) * k).toFixed(1) + "px) rotate(" + ((a * 180) / Math.PI + 90).toFixed(1) + "deg)";
    }
    function minimap() {
        const g = mini.getContext("2d"), k = mini.width / M.W; g.clearRect(0, 0, 192, 128); const c = ["#3FD39A", "#7DBBFF", "#5CD3E8", "#C39BFF"];
        M.ZONES.forEach((z, i) => { g.globalAlpha = shut(i) ? 0.22 : 0.75; g.fillStyle = c[i]; g.beginPath(); g.ellipse(z.x * k, z.y * k, z.rx * k, z.ry * k, 0, 0, 7); g.fill(); }); g.globalAlpha = 0.8; g.fillStyle = "#E9DFC9"; g.beginPath(); g.ellipse(M.CAMP.x * k, M.CAMP.y * k, 21, 14, 0, 0, 7); g.fill(); g.globalAlpha = 1;
        g.fillStyle = "#8FE0FF"; M.STONES.forEach((s) => g.fillRect(s.x * k - 2, s.y * k - 2, 4, 4)); g.fillStyle = "rgba(255,255,255,.75)"; walkers.list().forEach((a) => { g.beginPath(); g.arc(a.x * k, a.y * k, 1.8, 0, 7); g.fill(); }); g.fillStyle = "#F2B33D"; g.strokeStyle = "#081B45"; g.lineWidth = 1.5; g.beginPath(); g.arc(me.x * k, me.y * k, 4.5, 0, 7); g.fill(); g.stroke();
    }
    function clock() {
        const R = ST.room || {}; if (!R.ends) { set(tmb, ""); return; } const l = Math.max(0, R.ends - (+R.paused || Date.now())); set(tmb, Math.floor(l / 60000) + ":" + ("0" + Math.floor((l % 60000) / 1000)).slice(-2)); tm.classList.toggle("hot", l < 30000);
        if (l <= 0 && !R.paused && !over) finish();
    }
    /** Time is up: what's in the pack counts, and the last save goes. */
    function finish() { over = true; keys.clear(); me.tx = null; closePane(); if (S.held) { const r = happen(["d"]); if (r) bits.fly(me.x, me.y, M.BEACON.x, M.BEACON.y, 130, 12, 3 + S.z); } bars(); setTimeout(save, Math.random() * 1500); cover.textContent = ""; cover.append(el("b", null, "Time!"), el("span", null, "Your glow is on its way to the Beacon.")); cover.classList.add("on", "clear"); U.sfx("start"); }

    /* ---------- the side card: a question, or the Workshop ---------- */
    function closePane() { pane.hidden = true; pane.dataset.k = ""; pane.textContent = ""; root.classList.remove("open"); try { canvas.focus({ preventScroll: true }); } catch (e) { /* ok */ } }
    function openPane(k) { keys.clear(); me.tx = null; pane.hidden = false; pane.dataset.k = k; root.classList.add("open"); hint.hidden = true; act.hidden = true; way.hidden = true; }
    const head = (title, ic) => { const h = el("header", "wkph"), c = btn("wkx", null, closePane); c.append(icon("x")); c.setAttribute("aria-label", "Close and go back to the valley"); h.append(icon(ic), el("h2", null, title), c); return h; };
    let fb = null, waitT = 0;
    function openQ() { if (over || paused()) return; fb = null; openPane("q"); question(); }
    function question() {
        pane.textContent = ""; pane.append(head("Spark stone", "spark")); const card = el("div", "arq wkq"); pane.append(card);
        const have = el("p", "wkhave"); have.append(icon("spark"), el("b", null, String(S.sp)), el("span", null, S.sp === 1 ? "spark" : "sparks")); if (S.st >= 2) have.append(el("em", null, S.st + " in a row" + (S.st >= W.STREAK - 1 ? ": +" + W.STREAK_SP + " spark" : ""))); card.append(have);
        if (fb && fb.ok) { const r = el("div", "arfb ok"); r.append(el("b", null, "Right!"), el("span", null, "+" + fb.add + " sparks")); card.append(r); }
        if (fb && !fb.ok) {   // a miss: read the right answer first, then go on; the question comes back later
            const q = qs[fb.q], r = el("div", "arfb no"); r.append(el("b", null, "Not this time.")); card.append(U.mathEl("p", "pq arqt", q.q), r); const a = el("p", "wkans"); a.append(el("small", null, "The answer"), U.mathEl("b", null, String(q.a))); card.append(a, el("p", "pnote", "You'll see this one again soon."));
            const go = btn("pbtn go", "", () => { if (go.disabled) return; fb = null; question(); }); card.append(go); let n = 3; const tick = () => { go.disabled = n > 0; go.textContent = n > 0 ? "Next question in " + n : "Next question"; if (n-- > 0) waitT = setTimeout(tick, 1000); else try { go.focus(); } catch (e) { /* ok */ } }; clearTimeout(waitT); tick(); return;
        }
        const i = W.nowQ(S), q = qs[i]; if (!q) { card.append(el("p", "plead", "Getting your question…")); return; }
        const top = el("div", "pqtop"); if (q.c) top.append(el("span", "pchip", q.c)); { const say = U.RA.speakBtn(() => ({ q: q.q, choices: Array.isArray(q.ch) && q.ch.length >= 2 ? q.ch : null })); if (say) top.append(say); }
        card.append(top, U.mathEl("p", "pq arqt", q.q)); { const x = U.RA.esLine(q.q, (s) => U.mathEl("p", null, s)); if (x) card.append(x); }
        const f = el("form", "pform ans arform"), box = U.answerBox(q.f || "", q.ch), err = el("p", "pnote err", ""), sub = el("button", "pbtn go arsubmit", "Submit"); sub.type = "submit"; if (box.wide) { const c = el("div", "pvch"); c.append(box.wide); f.append(c); f.classList.add("wch"); }
        f.onsubmit = (e) => { e.preventDefault(); const r = box.read(), s = r.t || ""; if (r.err || !s) { err.textContent = r.err || "Type your answer first."; return; } answer(i, CK.sendText(s, q.ch)); }; f.append(box.el, sub); card.append(f, err);
        if (S.sp > 0) { const g = btn("pbtn ghost wkgo", "Go gather", closePane); card.append(g); }
        if (!root.classList.contains("slim") || !q.ch) setTimeout(() => { try { if (pane.dataset.k === "q") box.focus(); } catch (e) { /* ok */ } }, 30);
    }
    function answer(i, text) { const r = happen(["a", i, text]); if (!r) { question(); return; } fb = r; if (r.ok) { U.sfx(S.st >= W.STREAK ? "streak" : "right"); bits.burst(me.x, me.y, 12, 1, 40, 0.8); bump(sp); } else U.sfx("miss"); bars(); question(); pane.scrollTop = 0; }

    function openShop() { if (over || paused()) return; openPane("shop"); shop(); }
    function shop() {
        pane.textContent = ""; pane.append(head("Workshop", "shop")); const box = el("div", "wkshop"), have = el("p", "wkhave"); have.append(icon("coin"), el("b", null, String(S.co)), el("span", null, S.co === 1 ? "coin to spend" : "coins to spend")); box.append(have);
        W.UP_KEYS.forEach((k) => {
            const u = W.UPS[k], lv = W.level(S, k), top = lv >= 4, row = el("div", "wkup" + (k === "l" ? " main" : "")), t = el("div", "wkut"), pips = el("span", "wkpips"); for (let i = 1; i <= 4; i++) pips.append(el("i", i <= lv ? "on" : "")); pips.setAttribute("aria-label", "Level " + lv + " of 4");
            const n = el("b", null, u.n); n.append(pips); t.append(n, el("small", null, top ? "Best there is: " + u.say(u.at[3], 3).replace(/^./, (c) => c.toLowerCase()) : u.say(u.at[lv], lv)));
            const b = btn("pbtn wkbuy" + (W.canBuy(S, k) ? " go" : ""), null, () => { const r = happen(["b", k]); if (!r) return; U.sfx("crack"); U.confetti(50, 0.75, 0.4); U.toast(k === "l" && r.lv <= 4 ? W.AREAS[r.lv - 1].n + " is open!" : u.n + " upgraded!", "good"); stock(); bars(); shop(); });
            if (top) b.append(el("span", null, "Done")); else b.append(icon("coin"), el("span", null, String(W.priceOf(S, k)))); b.disabled = !W.canBuy(S, k); b.setAttribute("aria-label", top ? u.n + " is at the top level" : "Buy " + u.n + " level " + (lv + 1) + " for " + W.priceOf(S, k) + " coins"); row.append(icon(UPIC[k]), t, b); box.append(row);
        });
        box.append(el("p", "pnote", "Buying never takes away points.")); pane.append(box);
    }
    function panes() { if (pane.dataset.k === "shop") shop(); }

    /* ---------- news from the class ---------- */
    function onBoard(d) {
        if (dead || !d || !d.kd) return; const was = lit; board = d; const rows = d.kd.slice().sort((a, b) => b[3] - a[3]), i = rows.findIndex((r) => r[0] === m.no); rank = i + 1; if (i >= 0) heard(+rows[i][6] || 0);
        lit = Math.max(was, d.lit || 0); wantDawn = 0.42 * Math.pow(lit / W.LAMPS, 1.4) + (d.tot >= d.goal ? 0.58 : 0); if (lit > was && world) { if (lit >= W.LAMPS) { U.toast("The whole valley is lit. The sun is coming up!", "good"); U.sfx("win"); U.confetti(150, 0.5, 0.3); } else if (t > 4) U.toast("Your class lit " + (lit - was === 1 ? "another lamp" : lit - was + " more lamps") + "!", "good"); }
        walkers.set(d.kd.filter((r) => r[0] !== m.no).map((r) => ({ id: r[0], name: r[1], lk: r[2], sc: r[3], z: r[4], lv: r[5] }))); bars();
    }
    const stopBoard = U.board ? U.board(onBoard) : null;

    sound(); bars(); size(); stock();
    loadArt(U.site || "").then((art) => { if (dead) return; kids = makeKids(); world = makeWorld({ art, kids, canvas }); kids.get(U.myLook(m), 2); cover.classList.add("gone"); setTimeout(() => { if (!over) cover.classList.remove("on"); }, 400); size(); raf = requestAnimationFrame(frame); try { canvas.focus({ preventScroll: true }); } catch (e) { /* ok */ } }, () => { cover.textContent = ""; cover.append(el("b", null, "The map didn't load."), el("span", null, "Check the Wi-Fi, then reload this page. Your game is saved.")); });
    cover.classList.add("on");
    return (root.wick = {
        el: root,
        /** A new view from the Remote (a new game state only when it says to start from its copy). */
        view(v) { m = v; if (v.qs && v.qs.length) qs = v.qs.map(W.show); if ((+v.rz || 0) !== rz && v.wk) { rz = +v.rz || 0; S = JSON.parse(JSON.stringify(v.wk)); list = []; base = S.en; sentN = -1; keep(); if (pane.dataset.k) closePane(); } if (over && ST.room && ST.room.ends > Date.now()) { over = false; cover.classList.remove("on", "clear"); } bars(); },
        save, state: () => ({ S, list, base, me, cam, finds, lit, near, tier: world && world.tier }), debug: { qs: () => qs, happen, openQ, openShop, walkTo: (x, y) => { me.tx = x; me.ty = y; me.still = 0; }, put: (x, y) => { me.x = x; me.y = y; cam.x = x; cam.y = y; } },
        stop() { if (dead) return; dead = true; if (raf) cancelAnimationFrame(raf); clearTimeout(waitT); if (stopBoard) stopBoard(); if (ro) ro.disconnect(); document.removeEventListener("keydown", onKey); document.removeEventListener("keyup", offKey); window.removeEventListener("blur", noKeys); if (kids) kids.stop(); root.remove(); },
    });
}
