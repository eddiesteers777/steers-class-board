/* ==========================================
   Anchor Board — walking about in the main lobby (Dec 24 2026, QUEUE 385). Eddie: "I want the main lobby area that they start in to be walkable". The same hands as in the Arcade and
   the town (js/hall3d.js): arrow keys or W A S D, a drag to look, a tap on the floor to stroll there, the pad on a touch screen, E at whatever is in front of you, and the same floor
   map (js/hallKit.js ground), so nothing has to be learned twice.

   STOPS(path) -> what there is to step up to: { id, kind, x, z, yaw, tx, tz (where you would stand), near, hit: [half as wide, from, up to], out (how far its face is from x, z) }
   makeWalk(o) -> { P (where you are: { x, z, yaw, pitch }), free (are they on foot?), on(yes), put(x, z, yaw), stick(x, y), step(dt), near, busy, bob: { x, y }, walk(x, z), spot(x, z) (where a tap there would have them stand), land, end() }
     o: { canvas, solid: [[x, z, r]], more: other things to step up to (js/lobbyTable.js), safe: [x, z] open floor to start from, path, calm, ray(clientX, clientY) -> { p, d } | null, pet(p, d) -> how far, near(stop | null), tap(id) (a door, the desk or the board was tapped,
        or walked into), use(id) (E, Enter or Space), petted(), moved() (they have taken a step), ring(x, z | null), blink() }
========================================== */
import { ground } from "./hallKit.js?v=5";
import { BAYS, LOBBY, SIDE } from "./townMap.js?v=20";
import { WALK, TURN } from "./hallStops.js?v=13";
const D2R = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const EYE = 98;
/** How far from a doorway your eyes stay until you go through it, and how far round the walls. */
const WALLR = 40;

export function STOPS(path = true) {
    return BAYS.filter((b) => (b.kind === "door" && (b.id !== "ferry" || path)) || b.kind === "desk" || b.kind === "board").map((b) => { const a = Math.sin(b.yaw * D2R), c = Math.cos(b.yaw * D2R), d = b.kind === "board" ? 236 : b.kind === "desk" ? 128 : 96, out = b.kind === "desk" ? 40 : b.kind === "board" ? 26 : 8; return { id: b.id, kind: b.kind, x: b.x, z: b.z, yaw: b.yaw, a, c, tx: b.x + a * d, tz: b.z + c * d, near: b.kind === "board" ? 150 : b.kind === "desk" ? 104 : 118, hit: b.kind === "board" ? [226, 84, 352] : b.kind === "desk" ? [72, 0, 238] : [76, 0, 238], out }; });
}

export function makeWalk(o) {
    const { canvas: cv, calm } = o, stops = STOPS(o.path).concat(o.more || []), ends = [], P = { x: 0, z: 290, yaw: 0, pitch: 0, vx: 0, vz: 0 }, keys = new Set(), down = new Set(), stick = { x: 0, y: 0 }, bob = { x: 0, y: 0, k: 0, ph: 0 };
    // the walls: a square for the back of the room, and stones along the curved front for the rest
    const solids = o.solid.map(([x, z, r]) => [x, z, r, 1]); for (const b of BAYS) { const n = Math.ceil(b.w / 26), s = Math.sin(b.yaw * D2R), c = Math.cos(b.yaw * D2R); for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * b.w; solids.push([b.x + c * a - s * 14, b.z - s * a - c * 14, WALLR, 1]); } }
    const land = ground(solids, { x1: SIDE - 30, z0: -LOBBY.R, z1: LOBBY.BACK - 36, me: 16, safe: o.safe || [0, 60], rooms: [{ x0: 40 - SIDE, x1: SIDE - 40, z0: -LOBBY.R + 20, z1: LOBBY.BACK - 38 }] });
    // the floor they can really get to, from the middle of the room, in squares: a tap behind the stand or a sofa takes them to the nearest of it, never into the gap
    const C = 11, X0 = 20 - SIDE, Z0 = -LOBBY.R, NX = Math.ceil((2 * SIDE - 40) / C), NZ = Math.ceil((LOBBY.BACK + LOBBY.R) / C), reached = new Uint8Array(NX * NZ), px = (i) => ({ x: X0 + (i % NX) * C, z: Z0 + Math.floor(i / NX) * C }), cell = (x, z) => clamp(Math.round((z - Z0) / C), 0, NZ - 1) * NX + clamp(Math.round((x - X0) / C), 0, NX - 1);
    { const q = [cell(...(o.safe || [0, 60]))]; reached[q[0]] = 1; while (q.length) { const i = q.pop(), x = i % NX; for (const j of [x ? i - 1 : -1, x < NX - 1 ? i + 1 : -1, i - NX, i + NX]) { if (j < 0 || j >= reached.length || reached[j]) continue; const p = px(j); if (land.open(p.x, p.z)) { reached[j] = 1; q.push(j); } } } }
    /** Where they would stand for a tap here. */
    function spot(x, z) { const p = land.stand(x, z); if (reached[cell(p.x, p.z)] && Math.hypot(p.x - x, p.z - z) < 90) return p; let best = null, w = Infinity; for (let i = 0; i < reached.length; i++) if (reached[i]) { const q = px(i), d = Math.hypot(q.x - x, q.z - z); if (d < w) { w = d; best = q; } } return best || p; }
    let free = false, go = null, near = null, drag = null, began = false;
    const setNear = (s) => { if (s === near) return; near = s; o.near(s); }, halt = () => { if (go) { go = null; o.ring(null); } }, still = () => { keys.clear(); stick.x = stick.y = 0; P.vx = P.vz = 0; drag = null; }, first = () => { if (!began) { began = true; o.moved(); } };
    /** Stroll to a place on the floor, round whatever is in the way. */
    function walk(x, z) { const p = spot(x, z), d = Math.hypot(p.x - P.x, p.z - P.z); if (d < 14) return; first(); if (calm) { if (o.blink) o.blink(); P.yaw = Math.atan2(P.x - p.x, P.z - p.z); P.x = p.x; P.z = p.z; return; } const w = land.way(P.x, P.z, p.x, p.z), y = Math.atan2(P.x - p.x, P.z - p.z); go = { w, k: 0, dur: clamp(w.len / 300 + 0.35, 0.5, 3.4), y0: P.yaw, y1: P.yaw + wrap(y - P.yaw), p0: P.pitch }; o.ring(p.x, p.z); }

    /* ---------- hands ---------- */
    const KEY = { ArrowUp: "f", KeyW: "f", ArrowDown: "b", KeyS: "b", ArrowLeft: "tl", ArrowRight: "tr", KeyA: "l", KeyD: "r" }, typing = (e) => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName), on = (t, n, f, q) => { t.addEventListener(n, f, q); ends.push(() => t.removeEventListener(n, f, q)); };
    on(window, "keydown", (e) => { if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return; const k = KEY[e.code]; if (k) down.add(k); if (!free) return; if (k) { e.preventDefault(); halt(); keys.add(k); first(); } else if (near && (e.code === "KeyE" || ((e.code === "Enter" || e.code === "Space") && !(e.target.closest && e.target.closest("button,a,input"))))) { e.preventDefault(); if (!e.repeat) o.use(near.id); } });
    on(window, "keyup", (e) => { keys.delete(KEY[e.code]); down.delete(KEY[e.code]); }); on(window, "blur", () => { down.clear(); still(); });
    /** What is under the pointer: "pet", a stop, or a place on the floor. */
    function hit(x, y) {
        const r = o.ray(x, y); if (!r) return null; const { p, d } = r; let best = null, k = Infinity;
        for (const s of stops) { const nd = d[0] * s.a + d[2] * s.c; if (nd > -0.05) continue; const t = ((s.x + s.a * s.out - p[0]) * s.a + (s.z + s.c * s.out - p[2]) * s.c) / nd; if (t <= 0 || t >= k) continue; const h = p[1] + d[1] * t, side = (p[0] + d[0] * t - s.x) * s.c - (p[2] + d[2] * t - s.z) * s.a; if (h >= s.hit[1] && h <= s.hit[2] && Math.abs(side) <= s.hit[0]) { k = t; best = s; } }
        const pk = o.pet(p, d); if (pk < k) return { pet: true }; const f = d[1] < -0.02 ? -p[1] / d[1] : Infinity; if (best && k < f + 30) return { s: best }; if (f > 1300) return null; return { x: p[0] + d[0] * f, z: p[2] + d[2] * f };
    }
    on(cv, "pointerdown", (e) => { if (!free || e.button || (drag && drag.id !== e.pointerId)) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, sx: e.clientX, sy: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (q) { /* fine */ } });
    on(cv, "pointermove", (e) => { if (!free) { cv.style.cursor = ""; return; } if (!drag) { if (e.pointerType === "mouse") { const h = hit(e.clientX, e.clientY); cv.style.cursor = h && (h.s || h.pet) ? "pointer" : "grab"; } return; } if (e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy)); if (drag.far < 7) return; halt(); first(); cv.style.cursor = "grabbing"; P.yaw += dx * 0.0042; P.pitch = clamp(P.pitch + dy * 0.0034, -0.62, 0.8); });
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) on(cv, n, (e) => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; cv.style.cursor = "grab"; if (!free || d.far >= 7 || n !== "pointerup") return; const h = hit(e.clientX, e.clientY); if (!h) return; if (h.pet) o.petted(); else if (h.s) o.tap(h.s.id); else walk(h.x, h.z); });
    on(cv, "wheel", (e) => { if (!free || e.ctrlKey) return; e.preventDefault(); const u = e.deltaMode ? 24 : 1, d = clamp(e.deltaY * u, -240, 240) * 0.55; P.yaw += e.deltaX * 0.0022 * u; if (d) { halt(); first(); land.slide(P, Math.sin(P.yaw) * d, Math.cos(P.yaw) * d); } }, { passive: false });

    /** How good a place this is to step up from: small is best, -1 is not close enough or not in front of you. */
    const reach = (s) => { const d = Math.hypot(s.tx - P.x, s.tz - P.z); if (d >= s.near) return -1; const a = Math.abs(wrap(Math.atan2(P.x - s.x, P.z - s.z) - P.yaw)); return a < 0.95 ? d + a * 60 : -1; };
    function step(dt) {
        if (!free) { bob.k *= Math.exp(-8 * dt); bob.x *= bob.k; bob.y *= bob.k; return; } const X = P.x, Z = P.z;
        if (go) { go.k = Math.min(1, go.k + dt / go.dur); const e = smooth(go.k); go.w.at(e, P); P.yaw = go.y0 + (go.y1 - go.y0) * smooth(go.k * 1.6); P.pitch = go.p0 * (1 - 0.6 * e); if (go.k >= 1) { go = null; o.ring(null); } }
        else {
            const f = (keys.has("f") ? 1 : 0) - (keys.has("b") ? 1 : 0) - stick.y, r = (keys.has("r") ? 1 : 0) - (keys.has("l") ? 1 : 0), tr = (keys.has("tl") ? 1 : 0) - (keys.has("tr") ? 1 : 0) - stick.x * 0.85; P.yaw += tr * TURN * dt; const l = Math.max(1, Math.hypot(f, r)), wx = ((-Math.sin(P.yaw) * f + Math.cos(P.yaw) * r) / l) * WALK, wz = ((-Math.cos(P.yaw) * f - Math.sin(P.yaw) * r) / l) * WALK, e = 1 - Math.exp(-11 * dt); P.vx += (wx - P.vx) * e; P.vz += (wz - P.vz) * e;
            if (Math.hypot(P.vx, P.vz) < 1) P.vx = P.vz = 0; else { land.slide(P, P.vx * dt, P.vz * dt); for (const s of stops) { if (s.kind !== "door") continue; const a = P.x - s.x, b = P.z - s.z; if (a * s.a + b * s.c < 62 && Math.abs(a * s.c - b * s.a) < 44 && -(P.vx * s.a + P.vz * s.c) > 60) { still(); o.tap(s.id); return; } } }   // walking into a doorway takes you through
        }
        const sp = go || calm ? 0 : Math.hypot(P.x - X, P.z - Z) / Math.max(dt, 0.001); bob.k += (Math.min(1, sp / WALK) - bob.k) * (1 - Math.exp(-8 * dt)); bob.ph += (sp * dt * Math.PI * 2) / 92; bob.y = bob.k * 1.5 * (Math.cos(bob.ph * 2) - 1) * 0.5; bob.x = bob.k * 0.8 * Math.sin(bob.ph);
        let best = null, w = 1e9; for (const s of stops) { const v = reach(s); if (v >= 0 && v < w) { w = v; best = s; } } if (!go || best === near) setNear(best); else if (near && reach(near) < 0) setNear(null);
    }
    return { P, bob, land, stops, spot, step, walk, get free() { return free; }, get near() { return near; }, get busy() { return !!go || !!drag || keys.size > 0 || !!stick.x || !!stick.y || !!P.vx || !!P.vz || bob.k > 0.02; }, on(yes) { if (free === yes) return; free = yes; halt(); still(); cv.style.cursor = yes ? "grab" : ""; if (!yes) setNear(null); else if (down.size) { for (const k of down) keys.add(k); first(); } }, put(x, z, yaw, pitch = 0) { halt(); still(); P.x = x; P.z = z; P.yaw = yaw; P.pitch = pitch; }, stick(x, y) { if (!free) return; stick.x = x; stick.y = y; if (x || y) { halt(); first(); } }, end() { ends.forEach((f) => f()); } };
}
