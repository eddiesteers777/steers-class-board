/* ==========================================
   Anchor Board — a drive written down and played back (Dec 26 2026, QUEUE 395): the ghost of a time trial. Numbers only: node tests it.
   Where the kart was is kept seven and a half times a second (place to 2 units, the way it pointed to half a degree) and written as how much each thing changed from what was expected, so three laps are about 4 KB of plain
   letters. Played back on a smooth curve through those places, so it looks like the drive it was, jumps and all.
     makeTape() -> { add(k) once in every step, take() -> { v: 1, n, d: "letters" } or null when nothing or too much was driven, clear() }      js/kartRace.js adds m: when each mark of the road was passed
     readTape(tape) -> null, or { n, secs, at(t, out) -> out { x, y, z, yaw, on }, place(i) -> [x, y, z, yaw], every (seconds between two places) }
========================================== */
import { DT } from "./kartCore.js?v=1";
const EVERY = 8, FINE = 2, TURN = 720 / (Math.PI * 2), MOST = 3000, ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", CODE = new Map([...ABC].map((c, i) => [c, i]));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function makeTape() {
    const Q = new Int32Array(MOST * 4); let n = 0, tick = 0, yaw = 0, full = false; return {
        clear() { n = 0; tick = 0; yaw = 0; full = false; }, get n() { return n; },
        add(k) { if (tick++ % EVERY) return; if (n >= MOST) { full = true; return; } yaw = n ? yaw + wrap(k.yaw - yaw) : k.yaw; const i = n++ * 4; Q[i] = Math.round(k.x / FINE); Q[i + 1] = Math.round(k.y / FINE); Q[i + 2] = Math.round(k.z / FINE); Q[i + 3] = Math.round(yaw * TURN); },
        take() {
            if (n < 4 || full) return null; const out = [], put = (v) => { let u = v < 0 ? -v * 2 - 1 : v * 2; do { const low = u % 32; u = Math.floor(u / 32); out.push(ABC[low + (u ? 32 : 0)]); } while (u); };
            for (let i = 0; i < n; i++) for (let q = 0; q < 4; q++) { const j = i * 4 + q, a = i ? Q[j - 4] : 0, b = i > 1 ? Q[j - 8] : a; put(Q[j] - (2 * a - b)); } return { v: 1, n, d: out.join("") };
        },
    };
}
export function readTape(tape) {
    const d = tape && (typeof tape === "string" ? tape : tape.v === 1 ? tape.d : null); if (typeof d !== "string" || d.length < 16 || d.length > 60000) return null; const V = []; let u = 0, m = 1;
    for (const c of d) { const x = CODE.get(c); if (x == null) return null; u += (x % 32) * m; if (x >= 32) m *= 32; else { V.push(u % 2 ? -(u + 1) / 2 : u / 2); u = 0; m = 1; } } const n = Math.floor(V.length / 4); if (n < 4 || V.length % 4) return null;
    const P = new Float64Array(n * 4); for (let i = 0; i < n; i++) for (let q = 0; q < 4; q++) { const j = i * 4 + q, a = i ? P[j - 4] : 0, b = i > 1 ? P[j - 8] : a; P[j] = V[j] + 2 * a - b; } for (let j = 0; j < P.length; j++) { P[j] *= j % 4 === 3 ? 1 / TURN : FINE; if (!isFinite(P[j]) || Math.abs(P[j]) > 1e6) return null; }
    const every = EVERY * DT, secs = (n - 1) * every, far = (i) => Math.abs(P[i * 4 + 4] - P[i * 4]) + Math.abs(P[i * 4 + 6] - P[i * 4 + 2]) > 700, bend = (q, i, f) => { const b = P[i * 4 + q], c = P[i * 4 + 4 + q], a = i > 0 && !far(i - 1) ? P[i * 4 - 4 + q] : 2 * b - c, e = i + 2 < n && !far(i + 1) ? P[i * 4 + 8 + q] : 2 * c - b, p = (c - a) / 2, r = (e - b) / 2; return b + f * (p + f * (3 * (c - b) - 2 * p - r + f * (2 * (b - c) + p + r))); };
    return { n, secs, every, place: (i) => [P[i * 4], P[i * 4 + 1], P[i * 4 + 2], P[i * 4 + 3]], at(t, out = {}) { out.on = t >= 0 && t <= secs + 0.5; const u = Math.min(n - 1.0001, Math.max(0, t / every)), i = Math.floor(u), f = far(i) ? 0 : u - i; out.x = bend(0, i, f); out.y = bend(1, i, f); out.z = bend(2, i, f); out.yaw = wrap(bend(3, i, f)); return out; } };
}
