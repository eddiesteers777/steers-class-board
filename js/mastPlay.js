/* ==========================================
   Anchor Board — Crow's Nest on a student's Chromebook (play.html, loaded only for a Crow's Nest game). Dec 23 2026.
   Jump block to block up the ship. A right answer earns jumps; every jump uses one. All of it runs here, with the rules in
   js/mastCore.js and the course in js/mastCourse.js; js/soloGame.js keeps it safe, saves it and asks the questions.

   Saves: one when they reach a new deck (never two within 15 seconds), one if 90 seconds pass with answers not sent yet,
   and one when time is up. Nothing is sent while they run, jump, fall or answer.
   js/arenaPlay.js hands over the screen and lends U (js/play.js).
========================================== */
import * as R from "./mastCore.js?v=6";
import * as C from "./mastCourse.js?v=1";
import { loadArt, makeWorld, makeClimbers, makeBits } from "./mastWorld.js?v=1";
import { makeKids } from "./wickKids.js?v=3";
import { soloGame, lineIcon } from "./soloGame.js?v=10";

const LAB = typeof window !== "undefined" && (!!window.__wickLab || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ICON = {
    jump: '<path d="M5 20h14"/><path d="M12 17V5M6.500 10.500 12 5l5.500 5.500"/>', pearl: '<circle cx="12" cy="12" r="7.500"/><path d="M8.800 10.500a3.800 3.800 0 0 1 3-2.600"/>', star: '<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
    ship: '<path d="M3 15h18l-3 5H6zM12 15V3M12 4l6 8h-6M12 6l-5 6h5"/>', sound: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', ask: '<path d="M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4"/>', door: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', up: '<path d="M5 15l7-7 7 7"/>',
};
const icon = (k) => lineIcon(ICON[k]);

/** One student's game. U: what js/arenaPlay.js lends. Returns { el, view(m), stop() }. */
export function mountMast(U, m0) {
    const { el, btn, ST } = U, root = el("div", "wickg mastg"), canvas = el("canvas", "wkmap"); root.append(canvas); root.setAttribute("aria-live", "off");
    canvas.tabIndex = 0; canvas.setAttribute("role", "application"); canvas.setAttribute("aria-label", "Crow's Nest. Left and right arrows to run, Space to jump, again in the air to jump higher. E to answer a question.");
    let world = null, kids = null, course = C.COURSE, broke = {}, me = null, used = 0, best = 0, t = 0, last = 0, raf = 0, left = 0, acc = 0, ring = 0, board = null, rank = 0, lit = 0, banner = 0, fallFrom = 0, land = 0, spin = 0, stride = 0, dead = false, told = {}, still = 0;
    const cam = { x: 15, y: 6, z: 48 }, keys = new Set(), touch = { x: 0, hold: false }, climbers = makeClimbers(), bits = makeBits(); let press = false;

    const jumps = (n) => n + (n === 1 ? " jump" : " jumps");
    const G = soloGame(U, m0, {
        key: "mast", rules: R, root,
        words: { loading: "Raising the sails…", back: (s) => (s.jp - used > 0 ? "Keep climbing" : "Back"), backTip: "Back to the ship", right: (r) => "Right! +" + jumps(r.add), streak: (n) => n + " in a row: +" + jumps(R.worth(n)), lost: "Keep playing. Your climb is safe on this Chromebook.", over: "Time!", overSub: U.solo ? "Adding up everyone's points…" : "Your height is on its way to the board." },
        /** Jumps spent and height gained since the last time go on the list as one line. */
        flush() { if (!me) return; const hi = Math.max(G.S.hi, best); if (used || hi > G.S.hi) { const n = used; used = 0; if (G.happen(["m", n, hi])) G.extra.u = G.extra.b = 0; else used = n; } },
        reset() { used = 0; G.extra.u = G.extra.b = 0; best = 0; place(); }, opened() { keys.clear(); touch.x = 0; touch.hold = press = false; hud(); }, closed() { last = 0; try { canvas.focus({ preventScroll: true }); } catch (e) { /* ok */ } hud(); },
        answered(r) { if (r.ok) { bump(jp); if (me) bits.burst(me.x, me.y + 1, 14, 1, 1.2); } paint(); }, finish() { keys.clear(); touch.x = 0; U.sfx("start"); }, paint: () => paint(), heard: onBoard,
    });
    const S = () => G.S, have = () => Math.max(0, S().jp - used);

    /* ---------- the bars ---------- */
    const chip = (k, name, cls) => { const c = el("span", "wkchip " + (cls || "")), b = el("b", null, "0"); c.append(icon(k), b); c.title = name; c.setAttribute("role", "img"); c.val = b; c.named = name; return c; };
    const bar = el("div", "wkbar"), mine = el("div", "wkglass wkmine"), jp = chip("jump", "Jumps left", "jp"), pl = chip("pearl", "Pearls", "pl"); mine.append(jp, pl);
    const val = el("div", "wkglass wkval"), vt = el("span", "wkvt", ""); val.append(icon("ship"), vt);
    const side = el("div", "wkglass wkside"), pts = el("span", "wkpts"), tm = el("span", "wktime"), tmb = el("b", null, ""); tm.append(icon("clock"), tmb); const snd = btn("wksnd", null, () => { U.store.set("mute", U.store.get("mute") === "1" ? "" : "1"); sound(); U.sfx("tap"); }); side.append(pts, tm, snd); if (U.leave) { const x = btn("wksnd", null, U.leave); x.append(icon("door")); x.setAttribute("aria-label", "Back to the Arcade"); x.title = "Back to the Arcade"; side.append(x); } bar.append(mine, val, side);
    const foot = el("div", "wkfoot"), hint = el("div", "wkhint"), ask = btn("pbtn go wkact", null, () => G.open()); hint.setAttribute("role", "status"); ask.append(icon("ask"), el("span", null, "Answer for jumps"), el("kbd", null, "E")); foot.append(hint, ask);
    const rail = el("canvas", "mrail"); rail.setAttribute("aria-hidden", "true"); const sign = el("div", "msign"); sign.hidden = true; sign.setAttribute("role", "status");
    const pad = el("div", "mpad"), hold = (k, label, down, up) => { const b = el("button", "mbtn " + k); b.type = "button"; b.append(icon(k)); b.setAttribute("aria-label", label); b.addEventListener("pointerdown", (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } b.classList.add("on"); down(); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => b.addEventListener(n, () => { b.classList.remove("on"); up(); })); return b; };
    const lr = el("div", "mlr"); lr.append(hold("left", "Run left", () => { touch.x = -1; }, () => { if (touch.x < 0) touch.x = 0; }), hold("right", "Run right", () => { touch.x = 1; }, () => { if (touch.x > 0) touch.x = 0; })); pad.append(lr, hold("up", "Jump", () => { press = true; touch.hold = true; }, () => { touch.hold = false; }));
    root.append(bar, rail, sign, foot, pad); root.append(G.cover); const fingers = () => { if (!root.classList.contains("touch")) { root.classList.add("touch"); size(); } }; if (typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches) fingers();
    function sound() { snd.hidden = !!(ST.room && ST.room.snd === false); const on = U.store.get("mute") !== "1"; snd.textContent = ""; snd.append(icon(on ? "sound" : "mute")); snd.setAttribute("aria-label", on ? "Sound is on. Tap to mute." : "Sound is off. Tap to turn it on."); snd.setAttribute("aria-pressed", String(on)); }
    const say = (text, cls) => { document.querySelectorAll(".ptoast").forEach((x) => x.remove()); U.toast(text, cls); }, set = (e, x) => { if (e.textContent !== x) e.textContent = x; }, bump = (e) => { e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); };
    const heightNow = () => Math.max(S().hi, best);
    function paint() {
        if (dead) return; const s = S(); set(jp.val, String(have())); set(pl.val, String(s.np)); [jp, pl].forEach((c) => { const n = c.named + ": " + c.val.textContent; if (c.getAttribute("aria-label") !== n) c.setAttribute("aria-label", n); }); jp.classList.toggle("none", have() === 0);
        const y = me ? me.y : 0, z = clamp(Math.floor((y + 0.01) / C.DECK), 0, course.levels.length); set(vt, C.feet(Math.max(0, me && me.on >= 0 ? me.y : heightAt())) + " ft · " + (z >= course.levels.length ? "The Crow's Nest" : course.levels[z].n));
        const sc = s.sc + Math.max(0, best - s.hi), team = m().tm && board && board.teams ? board.teams.find((x) => x.t === m().tm.t) : null, place = team && team.sc > 0 ? 1 + board.teams.filter((x) => x.sc > team.sc).length : 0, key = sc + "|" + rank + "|" + (board ? board.np : 0) + "|" + place;
        if (pts.dataset.k !== key) { pts.dataset.k = key; pts.textContent = ""; pts.append(icon("star"), el("b", null, String(sc))); if (m().tm) pts.append(el("small", null, m().tm.ic + " " + m().tm.nm + (place ? ", " + U.ordinal(place) : ""))); else if (rank && board.np > 1 && sc > 0) pts.append(el("small", null, U.ordinal(rank) + " of " + board.np)); }
        side.classList.toggle("notime", !(ST.room && ST.room.ends)); set(tmb, G.clockText()); const l = G.leftMs(); tm.classList.toggle("hot", l != null && l < 30000); hud();
    }
    const m = () => G.m, heightAt = () => (me ? me.y : 0);
    /** One line on what to do, and the Answer button (always there while they stand; it glows when they need it). */
    function hud() {
        const off = G.asking || G.over || !me || ring > 0, n = have(); foot.hidden = off; if (off) return; ask.classList.toggle("need", n < 1); ask.classList.toggle("low", n >= 1 && n < 4);
        const z = Math.floor((me.y + 0.01) / C.DECK), L = course.levels[z], touchy = root.classList.contains("touch"); let x = "";
        if (n < 1) x = "Out of jumps. A right answer gives you " + R.worth(S().st) + "."; else if (z >= course.levels.length) x = "You made it! Run to the bell."; else if (S().all + best < 30 && !S().lap) x = touchy ? "Hold an arrow to run. Tap jump, and again in the air." : "Arrows to run, Space to jump. Press Space again in the air."; else if (!told[z] && L && banner <= 0) x = L.tip;
        if (hint.textContent !== x) hint.textContent = x; hint.hidden = !x;
    }

    /* ---------- the climber ---------- */
    /** On the deck they last reached (a new game, a reload, or after the bell). */
    function place() { course = C.courseOf(S().lap); const z = clamp(S().z, 0, course.levels.length), f = course.blocks.find((b) => b.k === "f" && b.z === z), x = z >= course.levels.length ? C.W / 2 - 3 : S().lap % 2 ? C.W - 3 : 3; me = C.climber(x, f.y, f.i); me.face = S().lap % 2 ? -1 : 1; broke = {}; best = 0; fallFrom = me.y; cam.x = me.x; cam.y = me.y + 3; told = {}; if (world) world.fresh(); crowd(); }
    const DIR = { arrowleft: -1, a: -1, arrowright: 1, d: 1 }, UP = new Set([" ", "arrowup", "w"]), typing = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); }; let heldKey = "";
    const onKey = (e) => {
        if (dead || !root.isConnected || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
        if (k === "escape" && G.asking) { G.close(); e.preventDefault(); return; } if (e.repeat && k === heldKey) { e.preventDefault(); return; } if (typing() || G.asking || G.over) return;   // heldKey: still holding what opened the question
        if (DIR[k]) { keys.add(k); e.preventDefault(); } else if (UP.has(k)) { if (!(document.activeElement && document.activeElement.tagName === "BUTTON" && k === " " && document.activeElement !== ask)) { if (!e.repeat) { press = true; keys.add("up"); } e.preventDefault(); heldKey = k; } } else if (k === "e" || (k === "enter" && document.activeElement === canvas)) { heldKey = k; if (!e.repeat) G.open(); e.preventDefault(); }
    }, offKey = (e) => { const k = e.key.toLowerCase(); if (k === heldKey) heldKey = ""; keys.delete(k); if (UP.has(k)) keys.delete("up"); }, noKeys = () => { keys.clear(); touch.x = 0; touch.hold = false; };
    document.addEventListener("keydown", onKey); document.addEventListener("keyup", offKey); window.addEventListener("blur", noKeys); canvas.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") fingers(); canvas.focus({ preventScroll: true }); }); const quiet = (e) => e.preventDefault(); root.addEventListener("contextmenu", quiet);
    function size() { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; cam.z = clamp(Math.min(w / 25, h / 13.5), Math.min(30, w / 13), 96); root.classList.toggle("slim", w < 700); root.classList.toggle("flat", h < 480); document.body.style.setProperty("--wkt", Math.round(root.getBoundingClientRect().top) + "px"); const k = Math.min(2, window.devicePixelRatio || 1); rail.width = Math.round(rail.clientWidth * k); rail.height = Math.round(rail.clientHeight * k); }
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(size) : null; if (ro) ro.observe(root);

    function did(out, was) {
        for (const c of out) {
            if (c === "J" || c === "A") { used++; G.extra.u = used; if (c === "J") { bits.puff(me.x, was, 5); U.sfx("jump"); } else { bits.burst(me.x, me.y + 0.1, 7, 2, 0.8, -0.4); U.sfx("jump2"); spin = 1; } paint(); if (have() === 0) bump(jp); }
            else if (c === "B") { world && world.bounced(me.hit); bits.burst(me.x, me.y, 9, 1, 1.1); U.sfx("boing"); land = -0.22; }
            else if (c === "H") { bits.burst(me.x, me.y + 0.8, 12, 3, 1.2); U.sfx("hit"); }
            else if (c === "N") { if (me.on >= 0) G.open(); else { bump(jp); if (still < t) { still = t + 4; say("No jumps left. Land, then answer to earn more."); } } }
            else if (c === "L") {
                const drop = fallFrom - me.y; land = clamp(0.06 + drop * 0.03, 0.06, 0.3); bits.puff(me.x, me.y, drop > 5 ? 10 : 4); if (drop > 3) U.sfx("land"); fallFrom = me.y; const ft = C.feet(me.y); if (ft > heightNow()) { best = G.extra.b = ft; } const z = Math.floor(ft / R.LEVEL_FT); if (z > S().z) arrive(z); const r = Math.floor(me.y / C.DECK); if (me.y - r * C.DECK > 4) told[r] = 1; G.keep(); paint();
            }
        }
        if (me.on < 0) fallFrom = Math.max(fallFrom, me.y);
        for (const g of course.pearls) if (Math.abs(g.y - me.y - 0.8) < 1.05 && Math.abs(g.x - me.x) < 0.95 && !S().pl.includes(g.i) && g.z <= S().z) { if (G.happen(["p", g.i])) { if (world) world.took(g.i); bits.burst(g.x, g.y, 16, 3, 1.3); U.sfx("box"); bump(pl); bump(pts); say("A pearl! +" + R.PEARL + " points", "good"); paint(); } }
        if (me.on >= 0 && me.y >= course.top - 0.01 && Math.abs(me.x - course.bell.x) < 0.9 && !ring && !G.over) { G.happen(["m", used, R.TOP]); used = 0; best = 0; if (G.happen(["t"])) { ring = 3.2; U.sfx("win"); U.confetti(170, 0.5, 0.3); banner = 3; showSign("You rang the bell!", "+" + R.BELL + " points. Down the rope for climb " + (S().lap + 1) + "."); G.save(); paint(); } }
    }
    /** Onto a new deck. */
    function arrive(z) { G.happen(["m", used, best]); used = 0; G.extra.u = G.extra.b = 0; bits.burst(me.x, me.y + 0.5, 22, 1, 1.5); bump(pts); G.saveSoon(); if (z >= course.levels.length) { U.sfx("streak"); showSign("The Crow's Nest!", "Ring the bell."); } else { U.sfx("crack"); showSign(course.levels[z].n, course.levels[z].tip); } }
    function showSign(a, b) { sign.textContent = ""; sign.append(el("b", null, a), el("span", null, b)); sign.hidden = false; sign.classList.remove("in"); void sign.offsetWidth; sign.classList.add("in"); banner = 3; }

    /* ---------- every frame ---------- */
    let paintAt = 0, railAt = 0;
    function frame(ts) {
        raf = 0; if (dead) return; raf = requestAnimationFrame(frame); if (!root.isConnected || document.hidden) { last = 0; return; } if (last && ts - last < 12) return;
        const dt = last ? Math.min(0.06, (ts - last) / 1000) : 0; last = ts; left += dt; const stop = G.asking || G.paused() || G.over; kids.work(G.asking ? 10 : 4); climbers.step(course, dt, t);
        if (!stop) { bits.step(dt); if (banner > 0) { banner -= dt; if (banner <= 0) sign.hidden = true; } }
        if (!stop && ring > 0) { ring -= dt; t += dt; if (ring <= 0) { ring = 0; place(); paint(); showSign("Climb " + (S().lap + 1), "This time from the ship's other side."); } }
        else if (!stop) { let x = touch.x; if (!x) keys.forEach((k) => { x += DIR[k] || 0; }); acc = Math.min(acc + dt, 0.08); while (acc >= C.STEP) { acc -= C.STEP; t += C.STEP; const was = me.y, out = C.step(me, { x: Math.sign(x), jump: press, hold: keys.has("up") || touch.hold, can: have() > 0 }, t, course, broke); press = false; if (me.on >= 0) stride += Math.abs(me.vx) * C.STEP * 0.42; did(out, was); if (G.asking || ring > 0) break; } }
        if (G.asking) return;   // the whole screen is the question
        land += (0 - land) * Math.min(1, dt * 11); spin = Math.max(0, spin - dt * 3);
        const w = canvas.clientWidth, h = canvas.clientHeight, hw = w / 2 / cam.z, hh = h / 2 / cam.z, lift = root.classList.contains("touch") ? Math.min(h * 0.24, root.classList.contains("slim") ? 176 : 100) / cam.z : 0, lowest = -3.2 + hh - lift, ahead = me.on >= 0 ? hh * 0.2 : me.vy < -12 ? -hh * 0.2 : hh * 0.12, cx = hw * 2 >= C.W + 1 ? C.W / 2 : clamp(me.x + me.face * 1.2, hw - 0.5, C.W + 0.5 - hw), cy = clamp(me.y + 0.8 + ahead - lift / 2, lowest, course.top + 9 - hh * 0.5), e = 1 - Math.exp(-(me.vy < -14 ? 11 : 6) * dt), ex = 1 - Math.exp(-5 * dt); cam.x += (cx - cam.x) * ex; cam.y += (cy - cam.y) * e;
        const people = climbers.list().map((a) => ({ lk: a.lk, px: 1.3, x: a.x, y: a.y, right: a.right, f: a.f, front: a.front, stand: a.stand, name: a.name, dim: 0.92 })), run = me.on >= 0 && Math.abs(me.vx) > 0.8;
        people.push({ lk: U.myLook(m()), px: 2, x: me.x, y: me.y, right: me.face > 0, f: ring > 0 ? 11 + (Math.floor(t * 4) % 2) : me.on >= 0 ? (run ? 1 + (Math.floor(stride * 8) % 8) : 0) : me.vy > 1 ? 9 : 10, front: ring > 0 || (me.on >= 0 && !run && Math.abs(me.vx) < 0.1), stand: me.on >= 0, sq: 1 - land + (me.on < 0 && me.vy > 6 ? 0.05 : 0), name: m().nm, mine: true });
        const top = me.y >= course.top - 0.2 && !ring; world.draw({ C: course, turned: S().lap % 2 === 1 && !(ring > 0), cam, t, dt, broke, had: S().pl, people, bits: bits.list, named: true, tag: root.classList.contains("slim") ? 12 : 13, arrow: top ? { x: course.bell.x, y: course.bell.y + 4.3 } : null });
        if (ts - paintAt > 180) { paintAt = ts; paint(); } if (ts - railAt > 250) { railAt = ts; drawRail(); }
    }
    /** The whole climb down the side: six levels, everyone's height, mine in amber. */
    function drawRail() {
        const g = rail.getContext("2d"), W = rail.width, H = rail.height, n = course.levels.length; if (!W || !H) return; const p = W * 0.5, y = (ft) => H - p - ((H - 2 * p) * clamp(ft, 0, R.TOP)) / R.TOP, x = W / 2; g.clearRect(0, 0, W, H); const COL = ["#F2935F", "#B9773F", "#FFF0D2", "#7FAEDD", "#8E9BB5", "#8C9BFF"];
        for (let i = 0; i < n; i++) { g.fillStyle = COL[i % 6]; g.globalAlpha = heightNow() >= i * R.LEVEL_FT ? 0.95 : 0.4; const a = y((i + 1) * R.LEVEL_FT) + 1.5, b = y(i * R.LEVEL_FT) - 1.5; g.beginPath(); g.roundRect ? g.roundRect(x - W * 0.13, a, W * 0.26, b - a, W * 0.13) : g.rect(x - W * 0.13, a, W * 0.26, b - a); g.fill(); } g.globalAlpha = 1; g.fillStyle = "#F2B33D"; g.beginPath(); g.arc(x, y(R.TOP) - 1, W * 0.17, 0, 7); g.fill();
        g.fillStyle = "rgba(255,255,255,.9)"; g.strokeStyle = "rgba(8,27,69,.9)"; g.lineWidth = W * 0.04; climbers.list().forEach((a) => { g.beginPath(); g.arc(x + (a.u - 0.5) * W * 0.36, y(a.y * C.FT), W * 0.09, 0, 7); g.fill(); g.stroke(); }); g.fillStyle = "#F2B33D"; g.beginPath(); g.arc(x, y(me.y * C.FT), W * 0.2, 0, 7); g.fill(); g.stroke();
    }

    /* ---------- news from the class ---------- */
    function crowd() { if (board) climbers.set(course, board.kd.filter((r) => r[0] !== m().no).map((r) => ({ id: r[0], name: r[1], lk: r[2], hi: r[4], lap: r[5] }))); }
    function onBoard(d, mineRow) {
        board = d; rank = 1 + d.kd.filter((r) => r[0] !== m().no && r[3] > S().sc).length; const was = lit; lit = Math.max(was, d.lit || 0); if (lit > was && world && left > 4) { say("Together your class has out-climbed " + R.MARKS[lit - 1][0] + "!", "good"); U.sfx("box"); } crowd(); paint();
    }

    used = Math.max(0, Math.min(S().jp, +G.extra.u || 0)); { const b = +G.extra.b || 0; if (b > S().hi && G.happen(["m", used, b])) used = 0; G.extra.u = used; G.extra.b = 0; } sound(); place();   // height made since the last deck counts after a reload too size(); paint();
    loadArt(U.site || "").then((art) => { if (dead) return; kids = makeKids({ side: true }); world = makeWorld({ art, kids, canvas }); kids.get(U.myLook(m()), 2); G.ready(); size(); raf = requestAnimationFrame(frame); try { canvas.focus({ preventScroll: true }); } catch (e) { /* ok */ } }, () => G.shade("The ship didn't load.", "Check the Wi-Fi, then reload. Your climb is saved.", btn("pbtn go", "Reload", () => location.reload())));
    const api = {
        el: root, view: (v) => G.view(v),
        state: () => ({ S: S(), me, cam, used, best, t, broke, board, lit, ring, asking: G.asking, tier: world && world.tier, names: world ? world.names() : [] }), debug: { G, C, course: () => course, put(x, y) { me.x = x; me.y = y; me.on = -1; me.vy = 0; fallFrom = y; cam.x = x; cam.y = y + 2; }, climbers },
        stop() { if (dead) return; dead = true; if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); document.removeEventListener("keydown", onKey); document.removeEventListener("keyup", offKey); window.removeEventListener("blur", noKeys); G.stop(); if (kids) kids.stop(); root.remove(); },
    };
    if (LAB) root.mast = api; return api;
}
