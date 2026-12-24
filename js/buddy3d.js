/* ==========================================
   Anchor Board — the student character in real 3D, on the page (Dec 21; Eddie: "make the 3D characters the students get to
   customize... look at current design and make it better like a real video game").

   js/char3d.js loads this only where one student's own character shows (the top of the Student hub, Make it yours, the
   Store, a level-up). Everywhere a whole class shows at once keeps the light drawing (js/buddy.js). The look string,
   pieces, moves and faces are the same, so every look already saved shows here by itself.

   One WebGL picture-maker draws every character and copies it onto that character's own canvas. It draws 30 times a second
   in a move, a spin or a drag, 20 when just standing and 9 once nobody has touched the page for a while, and stops while the character is off screen, behind something or
   the tab is hidden. If a Chromebook can't keep up it first drops the extra sharpness, then the soft shadows, and then
   goes back to the drawing for good on that device (js/char3d.js remembers).
   Reduced motion: a still picture; dragging still turns it.
========================================== */
import * as T from "./vendor/three.min.js?v=3";
import * as Buddy from "./buddy.js?v=2";
import { makeStage } from "./stage3d.js?v=2";
import { makeKid, makeMats, makeCache, geo, setFrame } from "./kid3d.js?v=5";
import { makeThing } from "./pets3d.js?v=4";
import { rgb, dark, light, tint, lathe, ring, ell, plate, tube, merge, WORLD, TAU, smooth, clamp, turned } from "./shape3d.js?v=2";
import { starPts, roundPts } from "./kid3d.js?v=5";

const HOME = -24;   // three-quarters: the way every character stands to begin with
let S = null, mat = null, cache = null, lost = null, tier = 0, raf = 0;
const LIVE = new Set();
const reduce = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const DPR = () => Math.min(tier >= 1 ? 1 : 2, window.devicePixelRatio || 1);

/** Get ready to draw. onFail(why): the graphics stopped, or this device is too slow; show the drawing instead. */
export function start(onFail) {
    if (S) return true;
    const c = document.createElement("canvas"); c.width = c.height = 64;
    S = makeStage(T, c); mat = makeMats(T); cache = makeCache(); lost = onFail;
    c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); fail("lost"); });
    return true;
}
function fail(why) { if (!S) return; [...LIVE].forEach((v) => v.stop()); LIVE.clear(); if (raf) cancelAnimationFrame(raf); raf = 0; S = null; const f = lost; lost = null; f && f(why); }

/* ---------- what stands with the character: the platform, an aura's bits, a pet, extras ---------- */
function plinth(accent) {
    const a = rgb(accent), navy = rgb("#16305F"), g = new T.Group(), own = [], put = (s, k, sh) => { const b = geo(T, s), m = new T.Mesh(b, mat(k)); own.push(b); m.receiveShadow = !!sh; m.frustumCulled = false; g.add(m); };
    put(lathe([0, -5.4, 0], [[0, 0], [28, 0], [30.5, 0.5], [31.4, 1.6], [31.2, 3.4], [30, 4.8], [28.6, 5.3], [27.8, 5.32], [14, 5.36], [0, 5.36]], (u, v) => (v < 0.6 ? tint(navy, dark(navy, 0.4), 1 - v) : light(navy, 0.1)), { nu: 56 }), "gloss", true);
    put(merge([ring([0, -0.02, 0], WORLD, 25.6, 0.42, a, { nv: 60, nu: 7 }), ring([0, -3.2, 0], WORLD, 31.5, 0.62, a, { nv: 60, nu: 7 })]), "glow");
    return { g, dispose() { own.forEach((x) => x.dispose()); if (g.parent) g.parent.remove(g); } };
}
/** An aura's floating bits (its glow stays behind, in css/hub.css): [shape, colors, how it moves, the light it throws]. */
export const AURA = {
    "au-glow": ["ball", ["#9BD8FF", "#5FB4FF"], "rise", "#6FBEFF"], "au-leaf": ["leaf", ["#6BE38A", "#B6F27A", "#4CC38A"], "swirl", "#7CF0A4"], "au-fire": ["flame", ["#FFB02E", "#FF6A24", "#FFE27A"], "rise", "#FF8A3C"],
    "au-storm": ["bolt", ["#E6DCFF", "#B79CFF"], "swirl", "#A585FF"], "au-stars": ["star", ["#FFFFFF", "#FFE9A8", "#BFDFFF"], "swirl", "#A9C4FF"], "au-rain": ["ball", ["#FF5E7E", "#FFB347", "#FFE66D", "#6BE38A", "#5EC8FF", "#9B7BFF"], "swirl", "#FFFFFF"], "au-gold": ["star", ["#FFD76E", "#FFF1B0"], "rise", "#FFCB52"],
};
export const BIT = {
    ball: (c) => ell([0, 0, 0], [1.1, 1.1, 1.1], c, { nu: 10, nv: 8 }), star: (c) => plate([0, 0, 0], WORLD, starPts(2.2, 0.42), 0.7, c), leaf: (c) => ell([0, 0, 0], [1, 2.4, 0.3], c, { nu: 10, nv: 8, e: 1, ey: 1.4 }),
    flame: (c) => lathe([0, -1.6, 0], [[0, 0], [1.2, 0.8], [0.8, 2.2], [0, 4.2]], c, { nu: 8, soft: 2 }), bolt: (c) => plate([0, 0, 0], WORLD, [[0.6, 3], [-1.5, -0.4], [-0.2, -0.4], [-0.7, -3], [1.5, 0.6], [0.2, 0.6]], 0.5, c),
};
function auraBits(id) {
    const A = AURA[id]; if (!A) return null;
    const g = new T.Group(), geos = A[1].map((c) => geo(T, BIT[A[0]](rgb(c)))), bits = [], N = 12;
    for (let i = 0; i < N; i++) { const m = new T.Mesh(geos[i % geos.length], mat("glow")); m.matrixAutoUpdate = false; m.frustumCulled = false; g.add(m); bits.push([m, i / N, ((i * 7) % N) / N]); }
    return { g, light: A[3], tick(t) { bits.forEach(([m, p, q]) => {
        const k = (t * (A[2] === "rise" ? 0.22 + 0.1 * q : 0.07) + p) % 1, a = TAU * (q + (A[2] === "rise" ? 0.1 * Math.sin(t + p * 9) : t * 0.16 + k * 0.5)), r = A[2] === "rise" ? 27 + 6 * q : 34 + 4 * Math.sin(t * 0.8 + p * 20), y = A[2] === "rise" ? -2 + 98 * k : 8 + 84 * ((p + t * 0.03) % 1);
        const s = 1.55 * (0.7 + 0.6 * q) * (A[2] === "rise" ? Math.sin(Math.PI * k) : Math.sin(Math.PI * ((p + t * 0.03) % 1))) * (A[0] === "star" || A[0] === "bolt" ? 0.75 + 0.35 * Math.sin(t * 5 + p * 30) : 1);
        setFrame(m, [r * Math.sin(a), y, r * Math.cos(a)], turned(WORLD, [0, t * 60 + p * 360, A[0] === "flame" ? 0 : t * 40 * (q - 0.5)]), Math.max(0.01, s)); }); },
    dispose() { geos.forEach((x) => x.dispose()); if (g.parent) g.parent.remove(g); } };
}
/** How far above the head a halo or crown floats, by hat and hair. */
const LIFT = (o) => ({ 1: 3, 2: 13, 3: 9, 5: 6, 6: 14, 7: 9 }[o.a] || (o.a === 0 || o.a === 4 ? { 1: 9, 2: 5, 4: 5 }[o.h] || 2 : 2));

const SHOT = { body: { high: 124, up: 50 }, head: { high: 86, up: 73 }, feet: { high: 78, up: 27 } };

/** One live character on the page. */
class View {
    /**
     * box: what holds the canvas. opts: { lk, on (Store things worn), high, up, side (what's in the picture), plinth (color) or none,
     * drag (the element to turn it by; the box when true), tap(view) for a tap on that element, keys }.
     */
    constructor(box, opts) {
        this.box = box; this.opts = opts; this.c = document.createElement("canvas"); this.c.className = "b3"; this.c.setAttribute("aria-hidden", "true");
        this.stage = new T.Group(); this.turnG = new T.Group(); this.stage.add(this.turnG);
        this.yaw = HOME; this.vy = 0; this.to = null; this.rest = HOME; this.touched = 0; this.t0 = performance.now() - 1500; this.move = ""; this.mt = 0; this.last = 0; this.hot = 0; this.lag = [0, 0, 0]; this.lagV = [0, 0, 0]; this.prev = null; this.gaze = [0, 0]; this.want = [0, 0]; this.vis = true; this.slow = 0; this.seen = 0; this.dirty = true;
        this.shot = Object.assign({}, SHOT.body, { high: opts.high || SHOT.body.high, up: opts.up != null ? opts.up : SHOT.body.up }); this.aim = Object.assign({}, this.shot); this.base = Object.assign({}, this.shot);
        if (opts.plinth) { this.pl = plinth(opts.plinth); this.turnG.add(this.pl.g); }
        this.wear(opts.on || {}, true); this.dress(opts.lk);
        box.append(this.c); this.size();
        if (opts.drag) this.grab(opts.drag === true ? box : opts.drag);
        if (typeof ResizeObserver === "function") { this.ro = new ResizeObserver(() => { this.size(); this.dirty = true; wake(); }); this.ro.observe(box); }
        if (typeof IntersectionObserver === "function") { this.io = new IntersectionObserver((es) => { this.vis = es[es.length - 1].isIntersecting; wake(); }); this.io.observe(this.c); }
        this.onMove = (e) => { if (e.pointerType === "touch") return; const r = this.c.getBoundingClientRect(); if (!r.width) return; this.want = [clamp((e.clientX - r.left - r.width / 2) / 500, -1, 1), clamp((e.clientY - r.top - r.height * 0.3) / 500, -1, 1)]; };
        window.addEventListener("pointermove", this.onMove, { passive: true });
        LIVE.add(this); this.draw(performance.now()); wake();
    }
    /** Match the canvas to its place on the page (never more than about a million dots). */
    size() { const cw = this.c.offsetWidth || 200, ch = this.c.offsetHeight || 200, k = Math.min(DPR(), Math.sqrt((tier >= 1 ? 7e5 : 12e5) / (cw * ch))), w = Math.max(40, Math.round(cw * k)), h = Math.max(40, Math.round(ch * k)); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; this.dirty = true; } }
    /** Put a look on. Only the pieces that changed are made again. */
    dress(lk) {
        if (lk === this.lk && this.kid && this.held === !!this.hn) return;
        const old = this.kid; this.lk = lk; this.held = !!this.hn;
        this.kid = makeKid(T, mat, lk, { cache, hold: this.held }); this.turnG.add(this.kid.root); if (old) old.dispose();
        this.place(); this.dirty = true; wake();
    }
    /** Wear Store things: { au, pe, hd, hn }. */
    wear(on, quiet) {
        const w = on || {}, set = (k, id, make) => { if ((this[k] ? this[k].id : "") === (id || "")) return false; if (this[k]) this[k].dispose(); const x = id ? make(id) : null; if (x) x.id = id; this[k] = x || null; return true; };
        let ch = false;
        if (set("au", w.au, auraBits)) { ch = true; if (this.au) this.stage.add(this.au.g); }
        if (set("pe", w.pe, (id) => makeThing(T, mat, id))) { ch = true; if (this.pe) { this.petG = this.petG || new T.Group(); this.stage.add(this.petG); this.petG.add(this.pe.root); this.pop = performance.now(); } }
        if (set("hd", w.hd, (id) => makeThing(T, mat, id))) { ch = true; if (this.hd) { this.hdG = this.hdG || new T.Group(); this.hdG.matrixAutoUpdate = false; this.hdG.add(this.hd.root); } }
        if (set("hn", w.hn, (id) => makeThing(T, mat, id))) { ch = true; if (this.hn) { this.hnG = this.hnG || new T.Group(); this.hnG.matrixAutoUpdate = false; this.hnG.add(this.hn.root); } }
        if (ch && !quiet) { this.dress(this.lk); this.place(); }
        const tall = this.hd || (this.hn && this.hn.id === "ex-balloon"); this.base.high = (this.opts.high || SHOT.body.high) + (tall ? 20 : 0); this.base.up = (this.opts.up != null ? this.opts.up : SHOT.body.up) + (tall ? 9 : 0); if (!this.zoomed) Object.assign(this.aim, this.base); if (quiet) Object.assign(this.shot, this.aim);
        if (ch) { this.dirty = true; wake(); }
    }
    place() { if (!this.kid) return; if (this.hd) this.kid.root.add(this.hdG); if (this.hn) this.kid.root.add(this.hnG); }
    /** Look closer at one part: "head", "feet", or "body" for all of it. */
    focus(k) { this.zoomed = !!(k && k !== "body" && SHOT[k]); Object.assign(this.aim, this.zoomed ? SHOT[k] : this.base); if (reduce()) { Object.assign(this.shot, this.aim); this.dirty = true; } this.hot = performance.now() + 900; wake(); }
    play(m, delay = 0) { if (!Buddy.MOVES[m]) return; if (reduce()) return; this.move = m; this.mt = performance.now() + delay * 1000; wake(); }
    /** Ease round to face a way (degrees), the short way. */
    face(deg = HOME) { this.rest = deg; const d = ((((this.yaw - deg) % 360) + 540) % 360) - 180; this.yaw = deg + d; this.vy = 0; this.touched = 0; if (reduce()) { this.yaw = deg; this.to = null; this.dirty = true; } else this.to = { t0: performance.now(), a: this.yaw, b: deg, dur: 420 + 3.4 * Math.abs(d) }; wake(); }
    spin() { if (reduce()) return; this.to = { t0: performance.now(), a: this.yaw - 360, b: this.yaw, dur: 1100 }; wake(); }
    turn(deg) { this.to = null; this.yaw += deg; this.touched = performance.now(); this.hot = this.touched + 300; this.dirty = true; wake(); }
    grab(el) {
        let id = null, x0 = 0, px = 0, pt = 0, far = false; this.el = el; el.classList.add("b3-grab");
        const down = (e) => { if (e.button) return; id = e.pointerId; x0 = px = e.clientX; pt = e.timeStamp; far = false; this.vy = 0; };
        const move = (e) => { if (e.pointerId !== id) return; const dx = e.clientX - px; if (!far && Math.abs(e.clientX - x0) < 6) return; if (!far) { far = true; el.classList.add("b3-turning"); try { el.setPointerCapture(id); } catch { /* fine without */ } } const dt = Math.max(8, e.timeStamp - pt); px = e.clientX; pt = e.timeStamp; this.turn(dx * 0.62); this.vy = 0.6 * this.vy + 0.4 * ((dx * 0.62) / dt) * 1000; };
        const up = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove("b3-turning"); if (!far) return; if (e.timeStamp - pt > 90 || reduce()) this.vy = 0; this.vy = clamp(this.vy, -900, 900); this.no = performance.now(); wake(); };
        const click = (e) => { if (performance.now() - (this.no || -1e4) < 350) { e.preventDefault(); e.stopImmediatePropagation(); return; } if (this.opts.tap) this.opts.tap(this); };   // letting go after a turn is not a tap
        const key = (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); this.turn(e.key === "ArrowLeft" ? -15 : 15); } };
        const on = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up], ["click", click, true]].concat(this.opts.keys ? [["keydown", key]] : []);
        on.forEach((a) => el.addEventListener(...a)); this.ungrab = () => { on.forEach((a) => el.removeEventListener(...a)); el.classList.remove("b3-grab", "b3-turning"); };
    }
    /** Is something going on (30 a second), or just standing (20)? */
    busy(ts) { const m = Buddy.MOVES[this.move]; return !!(this.to || Math.abs(this.vy) > 4 || ts < this.hot || (m && ts >= this.mt)) || Math.abs(this.shot.high - this.aim.high) > 0.3; }
    draw(ts) {
        const dt = this.last ? Math.min(0.1, (ts - this.last) / 1000) : 0.033, t = (ts - this.t0) / 1000; this.last = ts; this.dirty = false;
        const still = reduce(), m = Buddy.MOVES[this.move]; let mt = (ts - this.mt) / 1000, on = !!m && mt >= 0 && mt <= m.dur;
        if (m && mt > m.dur) { this.move = ""; this.hot = ts + 500; }
        // turning: easing to a side, or coasting after a flick; left alone for a while, back to the front
        const y0 = this.yaw;
        if (this.to) { const u = (ts - this.to.t0) / this.to.dur; if (u >= 1) { this.yaw = this.to.b; this.to = null; } else this.yaw = this.to.a + (this.to.b - this.to.a) * (1 - Math.pow(1 - Math.max(0, u), 3)); }
        else if (Math.abs(this.vy) > 2) { this.yaw += this.vy * dt; this.vy *= Math.exp(-2.6 * dt); } else { this.vy = 0; if (this.touched && ts - this.touched > 9000 && !still) this.face(this.rest); }
        const P = Buddy.poseAt(on ? this.move : "", mt, still ? 1.2 : t);
        const g = still ? [0, 0] : this.want, e = 1 - Math.exp(-5 * dt); this.gaze = [this.gaze[0] + (g[0] - this.gaze[0]) * e, this.gaze[1] + (g[1] - this.gaze[1]) * e];
        if (!on) { const facing = Math.max(0, Math.cos((this.yaw * Math.PI) / 180)); P.neck = [P.neck[0] + 8 * this.gaze[1] * facing, P.neck[1] + 20 * this.gaze[0] * facing, P.neck[2]]; }
        if (this.prev) {   // hair, capes and tassels trail behind a jump or a spin
            const w = clamp((this.yaw - y0) / Math.max(dt, 0.01), -500, 500), want = P.pos.map((x, i) => clamp((-(x - this.prev[i]) / Math.max(dt, 0.01)) * 0.09, -5, 5)); want[0] += clamp(w * 0.011, -4, 4);
            this.lagV = this.lagV.map((x, i) => x + (60 * (want[i] - this.lag[i]) - 8 * x) * dt); this.lag = this.lag.map((x, i) => clamp(x + this.lagV[i] * dt, -7, 7));
        }
        this.prev = P.pos.slice();
        const b = this.kid.pose(P, still ? 0.4 : t, this.lag), tt = still ? 0.6 : t;
        if (this.hd) { const hop = LIFT(this.kid.look), N = b.N, q = 26 + hop + 1.4 * Math.sin(tt * 2.2); setFrame(this.hdG, [b.head[0] + N[1][0] * q, b.head[1] + N[1][1] * q, b.head[2] + N[1][2] * q], turned(N, [this.hd.id === "ex-halo" ? 8 : 4, tt * 24, 0]), 0.94); this.hd.tick(tt); }
        if (this.hn) { const k = b.r, h = [k.wr[0] - k.W[1][0] * 4.4 + k.W[2][0] * 0.8, k.wr[1] - k.W[1][1] * 4.4 + k.W[2][1] * 0.8, k.wr[2] - k.W[1][2] * 4.4 + k.W[2][2] * 0.8]; setFrame(this.hnG, h, this.hn.id === "ex-balloon" ? WORLD : turned(WORLD, [0, 0, 6]), this.hn.id === "ex-balloon" ? 0.92 : 0.98); this.hn.tick(tt); }
        if (this.petG) this.petG.visible = !!this.pe && !(this.zoomed && this.aim.up > 60);   // out of a close-up of the face
        if (this.pe) {
            const p = this.petG, on2 = clamp((ts - this.pop) / 500, 0, 1), s = still ? 1 : on2 < 1 ? 1.12 * Math.sin((on2 * Math.PI) / 2 * 1.2) : 1, mv = this.pe.moves, float = mv.hop ? Math.pow(Math.abs(Math.sin(tt * 2.3)), 0.8) * 6 : 2.6 * Math.sin(tt * 1.9);
            p.position.set(37, 20 + float, 14); p.rotation.set(0, (-26 * Math.PI) / 180 + 0.16 * Math.sin(tt * 0.9), mv.sway ? 0.08 * Math.sin(tt * 3) : 0.03 * Math.sin(tt * 1.9)); p.scale.setScalar(1.06 * s); this.pe.tick(tt);
        }
        if (this.au) this.au.tick(tt);
        const k2 = still ? 1 : 1 - Math.exp(-6 * dt); this.shot.high += (this.aim.high - this.shot.high) * k2; this.shot.up += (this.aim.up - this.shot.up) * k2;
        S.back.color.set(this.au ? this.au.light : "#8FBCFF"); S.back.intensity = this.au ? 2.8 : 1.7;
        S.scene.add(this.stage); S.render(this.c.width, this.c.height, { root: this.turnG, yaw: this.yaw, high: this.shot.high, up: this.shot.up, side: this.opts.side || 0, pitch: this.opts.pitch }); S.copy(this.c, this.c.width, this.c.height); S.scene.remove(this.stage);
    }
    stop() {
        LIVE.delete(this); if (this.ro) this.ro.disconnect(); if (this.io) this.io.disconnect(); if (this.ungrab) this.ungrab(); window.removeEventListener("pointermove", this.onMove);
        [this.kid, this.pe, this.hd, this.hn, this.au, this.pl].forEach((x) => x && x.dispose()); this.kid = this.pe = this.hd = this.hn = this.au = this.pl = null; this.c.remove();
    }
}
const wake = () => { if (!raf && S && LIVE.size) raf = requestAnimationFrame(tick); };
let lastTs = 0, input = 0, later = 0;   // input: when someone last touched the page
["pointermove", "pointerdown", "keydown", "wheel"].forEach((k) => window.addEventListener(k, () => { input = performance.now(); }, { passive: true }));
function tick(ts) {
    raf = 0; if (!S) return;
    let any = false, drew = false, away = false;
    const gapNow = ts - lastTs; lastTs = ts;
    for (const v of LIVE) {
        /* Dec 22: off the page for now (an Arcade game or another tab is showing): wait for it. Before, 2 seconds away
           stopped the character for good, so the hub page came back without one until a reload. Its owner stops it. */
        if (!v.c.isConnected) { away = true; continue; }
        if (!v.vis || v.paused || document.hidden) continue;
        if (reduce()) { if (v.dirty || v.to || v.vy) v.draw(ts); any = any || !!v.to; continue; }
        any = true;
        const every = v.busy(ts) ? 31 : tier >= 3 || ts - input > 45000 ? 110 : 47; if (!v.dirty && ts - v.last < every) continue;
        v.draw(ts); drew = true; if (!S) return;
    }
    if (drew) { pace(gapNow, ts); if (!S) return; }   // once a page frame, however many characters are showing
    if (any) wake(); else if (away && !later) later = setTimeout(() => { later = 0; wake(); }, 250);   // all of them off the page: look again in a moment
}
/** Is this device keeping up? Long waits between page frames, again and again, mean no: do less, and in the end give up. */
/* Dec 22: strikes are what ends it, and good stretches take them back, so a few hiccups in a long visit (another tab
   loading, a video starting) no longer add up to "too slow". */
let bad = 0, n = 0, sum = 0, since = 0, strikes = 0, fine = 0;
export const TIERS = ["full", "no extra sharpness", "no soft shadows", "slower when standing", "the drawing"];
function pace(gap, ts) {
    if (forced()) return; if (!since) since = ts; if (ts - since < 2000 || gap > 4000) return;   // the page is still loading, or the tab was away
    n++; sum += Math.min(gap, 1000); if (gap > 58) bad++;
    if (n < 24) return;
    const awful = sum / n > 130, slow = bad > n * 0.6; n = sum = bad = 0; if (!slow) { if (strikes && ++fine >= 3) { fine = 0; strikes--; } return; }
    fine = 0; strikes += awful ? 2 : 1; tier = Math.min(3, tier + (awful ? 2 : 1)); since = ts - 1200;
    if (strikes >= 4) { fail("slow"); return; }
    if (tier >= 1) LIVE.forEach((v) => v.size()); if (tier >= 2 && S.renderer.shadowMap.enabled) S.setShadows(false);
}
const forced = () => { try { return localStorage.getItem("anchor-3d") === "force"; } catch { return false; } };
document.addEventListener("visibilitychange", () => { bad = n = sum = since = 0; wake(); });

/** Put a live 3D character in box. See View. Returns null when the graphics aren't there. */
export function show(box, opts) { if (!S) return null; try { return new View(box, opts); } catch (e) { console.error("3D character:", e); fail("error"); return null; } }

/* ---------- small still pictures (the tiles in Make it yours and the Store) ---------- */
const POSE = () => Buddy.poseAt("", 0, 1.2);
const jobs = []; let working = false;
/** Draw a picture when there's a free moment. to: a page canvas, sized w x h px. what: { lk, face, yaw } or { id } for a pet or extra. */
export function picture(to, w, h, what, done) { jobs.push({ to, w, h, what, done }); if (!working) { working = true; setTimeout(work, 0); } }
/** Forget pictures still waiting (the tab changed). */
export function forget() { jobs.length = 0; }
function work() {
    const t0 = performance.now();
    while (jobs.length && S && performance.now() - t0 < 14) {
        const j = jobs.shift(); if (!j.to.isConnected) continue;
        const d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(j.w * d), h = Math.round(j.h * d); j.to.width = w; j.to.height = h;
        const g = new T.Group(); let kid = null, th = null, o;
        S.back.color.set("#8FBCFF"); S.back.intensity = 1.7;
        if (j.what.id) { th = makeThing(T, mat, j.what.id); if (!th) continue; th.tick(0.6); g.add(th.root); const b = { "ex-halo": [34, 0], "ex-crown": [36, 7], "ex-balloon": [82, 32], "ex-trophy": [32, 3] }[j.what.id] || [31, 11]; o = { high: b[0], up: b[1], yaw: -20, pitch: j.what.id === "ex-halo" ? 16 : 7 }; }
        else { kid = makeKid(T, mat, j.what.lk, { cache }); kid.pose(POSE(), 0.6); g.add(kid.root); o = j.what.face ? { high: 66, up: 80, yaw: j.what.yaw != null ? j.what.yaw : HOME, pitch: 4 } : { high: 116, up: 51, yaw: j.what.yaw != null ? j.what.yaw : HOME }; }
        S.scene.add(g); S.render(w, h, Object.assign({ root: g }, o)); S.copy(j.to, w, h); S.scene.remove(g); if (kid) kid.dispose(); if (th) th.dispose();
        j.done && j.done();
    }
    if (jobs.length && S) setTimeout(work, 20); else { working = false; tidy(); }   // Dec 22: every new set of tiles lets old shapes go, not only closing the panel
}
/** Let go of shapes nobody is wearing. */
export function tidy() { if (S && !jobs.length && cache.size > 140) cache.trim(100); }   // a shape still worn is sent to the graphics again by itself
/** For the tests: pretend the graphics were taken away. */
export const testLose = () => fail("lost");
