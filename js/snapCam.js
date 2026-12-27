/* ==========================================
   Anchor Board — where Harbor Gridiron is seen from (Dec 27 2026). Numbers only. The play camera stands behind the student's side, high enough to see over the lines, and looks up the field (+x) on offense and on defense,
   so up on the screen never changes. It is not steered: each moment has a list of places that must be on the screen (before the snap everybody lined up and the grass ahead of them; the quarterback and who he can
   throw to; a ball in the air with where it comes down and who is under it; a runner with room ahead), and the closest spot from which all of them fit is worked out, on any shape of screen. It glides there, out
   quickly and in slowly, and the ball itself is never let off the screen. The near stand is only ever seen from behind, and is drawn from the front only, so it is never in the way.

   makeLens({ calm }) -> { aim(G, dt, view, W, H) -> { eye, at, fov }, hit(n) a shake, cut() go there at once, star(p) who the "td" camera goes round, who() that player, way(sx, sy) -> [x, z], copy(lens), now() }
     view.cam: "play" | "walk" the same, closer | "kick" low behind the kicker, looking at the posts (theirs: from behind our own posts) | "td" round the scorer | "show" a slow turn over the field | "intro" two seconds down from the sky into "play"
========================================== */
import { FIELD, YD, TALL } from "./snapField.js?v=1";
const damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt)), clamp = (v, a, b) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v))), smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); }, D2R = Math.PI / 180, P = FIELD;
export function makeLens({ calm = false } = {}) {
    const at = [0, 40, 0], eye = [0, 900, -1600], spot = [0, 0, 0], pull = [0, 0, 0], lead = [0, 0]; let fov = 40, first = true, shake = 0, was = "", t0 = 0, star = null, clock = 0, look = null, tall = false, el = 24, haste = 3;
    const live = (G) => G.state === "live" || G.state === "kick", holder = (G) => G.players.find((p) => p.ball) || null;
    /** What has to be on the screen: places, the middle of attention, and how near and how far it may stand. */
    function wants(G, close) {
        const b = G.ball, me = G.me || G.players[0], los = G.los == null ? b.x : G.los, L = [], put = (x, z, y = 0) => L.push([clamp(x, -P.hx - 60, P.hx + 60), y, clamp(z, -P.hz - 60, P.hz + 60)]), man = (p, up = 1) => { put(p.x, p.z - 22, 0); put(p.x, p.z + 22, TALL * up); }, run = holder(G); let near = close ? 880 : 1020, far = 2350, mid = [b.x, b.z], rate = 3.2, slow = 1.5, down = 0;   // down: how far under the middle of the screen the middle of attention goes, 0 to 1
        
        if (!live(G)) {
            if (G.state === "line" || G.state === "call" || G.state === "break") { const mine = G.side !== 1; if (G.state === "line" || G.state === "break") for (const p of G.players) { if (p.off && Math.abs(p.x - los) < 14 * YD) man(p); } else for (const w of [-17, 17]) put(los - 3 * YD, b.z + w * YD, 0); man(me); put(los - (mine ? 7 : 9) * YD, b.z); put(los + (mine ? 19 : 9) * YD, b.z); mid = [los, b.z]; far = 2600; rate = 2.6; down = mine ? 0.3 : -0.06; }
            else { const q = run || me; man(q); put(b.x, b.z); put(q.x + 9 * YD, q.z - 7 * YD); put(q.x - 5 * YD, q.z + 7 * YD); mid = [b.x, b.z]; rate = 2; }
        } else if (run && G.pocket) { man(run); put(run.x - 3 * YD, run.z); put(los + 13 * YD, run.z); for (const c of G.catchers || []) { const p = c.p, x = Math.min(p.x, los + 24 * YD); put(x, p.z, TALL); } mid = [los, run.z]; far = 2350; rate = 2.4; down = 0.26; }
        else if (run) { const s = run.team ? -1 : 1, v = clamp(run.vx, -450, 450), mine = run.team === 0; lead[0] = v * 0.42; lead[1] = clamp(run.vz * 0.4, -170, 170); man(run); put(run.x + lead[0] + s * 11 * YD, run.z + lead[1] + 7.5 * YD); put(run.x + lead[0] - s * 5 * YD, run.z + lead[1] - 7.5 * YD); if (!mine) { const d = Math.hypot(me.x - run.x, me.z - run.z); if (d < 24 * YD) man(me); } mid = [run.x + lead[0] * 0.8, run.z + lead[1]]; rate = 3.8; slow = 1.1; down = mine ? 0.3 : -0.2; }
        else { const A = G.aim; put(b.x, b.z, b.y + 24); put(b.x, b.z, Math.max(0, b.y - 24)); mid = [b.x, b.z]; if (A) { put(A.x + 5 * YD, A.z - 4 * YD); put(A.x - 3 * YD, A.z + 4 * YD); if (A.p) man(A.p); mid = [(b.x + A.x) / 2, (b.z + A.z) / 2]; } else put(b.x + 9 * YD, b.z); if (me.team === 1 || (G.side === 1 && Math.hypot(me.x - b.x, me.z - b.z) < 26 * YD)) man(me); far = 3000; rate = 4.4; slow = 1.2; }
        return { L, mid, near, far, rate, slow, down, must: [b.x + (b.vx || 0) * 0.08, Math.min(b.y, 420), b.z + (b.vz || 0) * 0.08] };
    }
    /** The nearest spot from which every place fits, looking along +x and el degrees down. In the camera's own directions: a across, b up, c forward. */
    function fit(w, T, tx, up, low, s, c, tight) {
        let A1 = -1e9, A2 = 1e9, B1 = -1e9, B2 = 1e9; const k = (q) => [q[2], q[0] * s + q[1] * c, q[0] * c - q[1] * s]; for (const q of w.L) { const [a, b, f] = k(q); A1 = Math.max(A1, a - tx * f); A2 = Math.min(A2, a + tx * f); B1 = Math.max(B1, b - up * f); B2 = Math.min(B2, b + low * f); }
        const m = k([w.mid[0], 30, w.mid[1]]), C = clamp(Math.min((A2 - A1) / (2 * tx), (B2 - B1) / (up + low)), m[2] - w.far * tight, m[2] - w.near * tight), D = m[2] - C, inA = (v, n) => clamp(v, m[0] - tx * D * n, m[0] + tx * D * n), inB = (v, n) => clamp(v, m[1] - up * D * n, m[1] + low * D * n); return [inA(clamp(m[0], A1 + tx * C, A2 - tx * C), 0.8), inB(clamp(m[1] + w.down * T * D, B1 + up * C, B2 - low * C), 0.8), C];
    }
    function tv(G, dt, W, H, close) {
        const as = W / H, slim = clamp((1.35 - as) / 0.85, 0, 1), F = 40 + 20 * slim, T = Math.tan((F / 2) * D2R), tx = T * as * 0.93, up = T * (0.8 - 0.04 * slim), low = T * (0.84 - 0.12 * slim), w = wants(G, close), own = smooth((-P.gx + 900 - w.mid[0]) / 1100), e1 = 23 + 13 * slim + 5 * own; el = first ? e1 : damp(el, e1, 2, dt); const s = Math.sin(el * D2R), c = Math.cos(el * D2R), q = fit(w, T, tx, up, low, s, c, 1 + 0.6 * slim);
        const glide = (k, r) => { const w = 2 * r, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = spot[k] - q[k], t = (pull[k] + w * d) * dt; pull[k] = (pull[k] - w * t) * e; spot[k] = q[k] + (d + t) * e; };   // a soft spring: it never starts or stops with a jerk
        if (first) { for (let i = 0; i < 3; i++) { spot[i] = q[i]; pull[i] = 0; } haste = w.rate; } else { haste = damp(haste, w.rate, 5, dt); glide(0, haste); glide(1, haste); glide(2, q[2] < spot[2] || (live(G) && Math.abs(q[2] - spot[2]) > 500) ? haste : Math.max(w.slow, haste * 0.72)); }
        /* whatever the gliding did, the ball stays on the screen */
        const m = [w.must[2], w.must[0] * s + w.must[1] * c, w.must[0] * c - w.must[1] * s]; let D = m[2] - spot[2]; if (D < 520) { spot[2] = m[2] - 520; D = 520; } spot[0] = clamp(spot[0], m[0] - tx * D * 0.9, m[0] + tx * D * 0.9); spot[1] = clamp(spot[1], m[1] - up * D, m[1] + low * D);
        const E = [spot[2] * c + spot[1] * s, spot[1] * c - spot[2] * s, spot[0]]; return { eye: E, at: [E[0] + 1000 * c, E[1] - 1000 * s, E[2]], fov: F, rate: 0 };
    }
    function aim(G, dt, v, W, H) {
        const kicks = v.cam === "kick" && G.kick && G.kick.k !== "punt", cam = v.cam === "kick" && !kicks ? "play" : v.cam || "play", b = G.ball, me = G.me || G.players[0], as = W / H, base = cam === "walk" || cam === "intro" ? "play" : cam; clock += dt; tall = as < 0.9; if (base !== was.split(" ")[0] || (cam === "intro" && !was.endsWith("intro"))) { first = true; t0 = clock; } was = base + " " + cam; const t = clock - t0; let q;
        if (cam === "kick") {
            const K = G.kick, wide = clamp(1.45 / as, 1, 2.6); if (K.team) q = { eye: [-P.hx - 560, 470, b.z * 0.2], at: [Math.min(G.los || 0, -P.hx + 2600) * 0.6 - P.hx * 0.4, 40, b.z * 0.3], fov: clamp(38 * wide, 38, 62), rate: 4 };
            else { const from = G.los == null ? b.x : G.los - 7 * YD, z = first ? b.z : spot[0], dx = P.hx - from, d = Math.hypot(dx, z), fx = dx / d, fz = -z / d, k = K.phase === "fly" || K.phase === "done" ? smooth((b.x - from) / 1600) : 0; if (first) spot[0] = b.z; const FV = clamp(clamp(34 * (2200 / Math.max(1500, dx)) + 8, 26, 40) * Math.pow(wide, 0.75), 26, 62), low = 330 - Math.tan((23.5 - 0.76 * FV / 2) * D2R) * (dx + 760); q = { eye: [from - fx * 760 + fx * 420 * k, 330 + 20 * k, z - fz * 760 + fz * 420 * k], at: [P.hx, low + (250 - low) * k, 0], fov: FV, rate: 5 }; }
        } else if (cam === "td") {   // round the scorer, from the front, slowly
            const p = star || holder(G) || b.by || me, a = p.face + 0.75 - Math.min(5, t) * 0.32, r = (tall ? 470 : 350) - 40 * smooth(t / 3), x = clamp(p.x + Math.sin(a) * r, -P.hx - 230, P.hx + 230), z = clamp(p.z + Math.cos(a) * r, -P.hz - 230, P.hz + 230), d = Math.hypot(x - p.x, z - p.z); q = { eye: [x, 96 + Math.max(0, r - d) * 0.9, z], at: [p.x, 72, p.z], fov: 38, rate: 5 };
        } else if (cam === "show") { const a = clock * 0.06 - 1.1; q = { eye: [Math.sin(a) * 2900, 900, Math.cos(a) * 1800], at: [Math.sin(a) * -300, 40, Math.cos(a) * -150], fov: tall ? 56 : 38, rate: 6 }; }
        else { q = tv(G, dt, W, H, cam === "walk"); if (cam === "intro") { const u = smooth(t / 2), k = 1 - u, a = k * 1.05, C = [q.eye[0] + 1500 * Math.cos(el * D2R), q.eye[1] - 1500 * Math.sin(el * D2R), q.eye[2]], D = [q.eye[0] - C[0], q.eye[1] - C[1], 0], m = 1 + k * 0.8; q.at = C; q.eye = [C[0] + D[0] * Math.cos(a) * m, C[1] + D[1] * (1 + k * 1.7), C[2] + D[0] * Math.sin(a) * m]; q.fov += 10 * k; } }
        if (first || !q.rate) { for (let i = 0; i < 3; i++) { at[i] = q.at[i]; eye[i] = q.eye[i]; } fov = q.fov; first = false; } else { for (let i = 0; i < 3; i++) { at[i] = damp(at[i], q.at[i], q.rate, dt); eye[i] = damp(eye[i], q.eye[i], q.rate, dt); } fov = damp(fov, q.fov, 5, dt); }
        shake = Math.max(0, shake - dt * 2.6); const j = calm ? 0 : shake * shake * 11; look = { eye: [eye[0], eye[1] + Math.cos(clock * 83) * j, eye[2] + Math.sin(clock * 71) * j], at: [...at], fov }; return look;
    }
    return { aim, hit(n = 1) { shake = Math.min(1, Math.max(shake, n)); }, cut() { first = true; t0 = clock; }, star(p) { star = p; }, who: () => star, now: () => ({ at, eye, fov, spot, el, first }), copy(l) { const f = l.now(); for (let i = 0; i < 3; i++) { at[i] = f.at[i]; eye[i] = f.eye[i]; spot[i] = f.spot[i]; pull[i] = 0; } fov = f.fov; el = f.el; first = f.first; },
        /** A stick or the arrow keys (sx right, sy up on the screen) as a way on the field: it always looks along +x. */
        way: (sx, sy) => [sy, sx] };
}
