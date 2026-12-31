/* ==========================================
   Anchor Board — the computer's drivers in kart country (Dec 26 2026, QUEUE 404). They hold the same four things a student holds (steer, gas, brake, drift) and js/kartCore.js moves their karts by the same rules: nobody is
   put on a rail, nobody gets a faster kart. What makes one driver better than another is what makes a student better: a tidier line, later braking, longer drifts, a trick off a lip, fewer slips. Numbers only: node tests it.

     newTrack(road), follow(T, x, z), locate(T, x, z)   where something is along a road: T { s, a (left of the middle), i, far }. follow looks on from last time (cheap, makes nothing), locate looks everywhere
     lineOf(world, road)      the fastest way round a loop, worked out once from the road itself: straight through the bends, over the pads, straight over the jumps -> { A (how far left, at each point of the road), lips }
     newDriver(o) -> d        o: { world, road, rider, skill (0 to 1, js/kartDrivers.js skillOf), how (js/kartGarage.js RIVALS), rnd }
       d.think(dt, car, cars, racing)   fills in rider.input. car, cars: js/kartRace.js's { k, T, total }
       d.help                           top speed help from pack(), 0.97 to 1.03
       d.lost                           seconds it has been getting nowhere: js/kartRace.js puts it back on the road
     skillOf(level, how, rnd, road)  how good that driver is today on that road
     pack(...)                keeps a field together, hardly at all: see there
   How it drives: the wanted place on the road is its own line, plus a step aside for others. From there: which way to point (the bend itself, plus a lean back toward the line), and from that the wheel. How fast: every point of
   its line has a speed it can be turned at, worked back from the bend to where the braking starts. A drift is begun when enough bend is left to earn a boost, and let go when the next step up won't come in time.
========================================== */
import { U, PADS, PAD } from "./kartMap.js?v=1";
import { TUNE, topOn, gripOn } from "./kartCore.js?v=4";
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, u) => a + (b - a) * u, wrap = (a) => (a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a), TOP = TUNE.top, G = TUNE.g;

/* ---------- where along a road ---------- */
export const newTrack = (road, s = 0) => ({ road, i: 0, s, a: 0, far: 0 });
function settle(T, x, z, i, e) { const r = T.road, ox = x - r.X[i], oz = z - r.Z[i]; T.i = i; T.s = r.wrap(i * r.step + clamp(ox * r.TX[i] + oz * r.TZ[i], -r.step, r.step)); T.a = ox * r.TZ[i] - oz * r.TX[i]; T.far = Math.sqrt(e); return T; }
export function follow(T, x, z) {
    const { X, Z, n } = T.road; let i = T.i, e = (X[i] - x) ** 2 + (Z[i] - z) ** 2;
    for (let way = 1; way >= -1; way -= 2) for (let m = 0; m < n; m++) { let j = i + way; if (j < 0) j += n; else if (j >= n) j -= n; const f = (X[j] - x) ** 2 + (Z[j] - z) ** 2; if (f >= e) break; e = f; i = j; }
    return settle(T, x, z, i, e);
}
export function locate(T, x, z) { const { X, Z, n } = T.road; let i = 0, e = 1e18; for (let j = 0; j < n; j++) { const f = (X[j] - x) ** 2 + (Z[j] - z) ** 2; if (f < e) { e = f; i = j; } } return settle(T, x, z, i, e); }
export function setTrack(T, s) { const r = T.road; T.s = r.wrap(s); T.i = Math.round(T.s / r.step) % r.n; T.a = 0; T.far = 0; return T; }

/* ---------- where a road throws karts in the air ---------- */
/** Goes along the middle of the road at speed v and says where the wheels leave the ground: [{ from, to (points of the road), air (seconds) }]. The same rule for up and down as js/kartCore.js. */
export function jumps(world, road, v = TOP) {
    const { n, step, len } = road, dt = 1 / 60, out = [], ground = (s) => (world.part(road, road.wrap(s)) === 3 ? -1e6 : road.y(s)); let y = road.y(0), vy = 0, gv = 0, gy = y, up = true, lip = 0, air = 0;
    for (let s = 0; s < len + 3000; s += v * dt) {
        const g = ground(s), rate = clamp((g - gy) / dt, -34 * U, 34 * U); gy = g; gv += (rate - gv) * (1 - Math.exp(-40 * dt)); vy -= G * dt; let q = y + vy * dt;
        if (q <= g) { if (!up && air > 0.24 && lip < len) out.push({ from: Math.round(lip / step) % n, to: Math.round(s / step) % n, air }); if (!up) gv = clamp(rate, -20 * U, 20 * U) * 0.5; up = true; air = 0; q = g; vy = Math.max(vy, gv); }
        else if (up && q - g < 0.13 * U && Math.abs(vy - gv) < 1.7 * U) { q = g; vy = gv; } else { if (up) { up = false; lip = s; } air += dt; } y = q;
    }
    return out.filter((j) => j.from !== j.to);
}

/* ---------- the fastest line ---------- */
const LINES = new Map();
/** A springy band laid along the road: it wants to be short and to bend as little as it can, and it has to stay on the road, touch the pads and be straight where karts fly. tight: how much it wants to be short. */
export function lineOf(world, road, o = {}) {
    const key = road.id + (o.key || ""); if (LINES.has(key)) return LINES.get(key);
    const { n, step, len } = road, tight = o.tight || 1 / 1500, edge = o.edge || 78, stiff = o.stiff || 26, lips = jumps(world, road, TOP * (o.fast || 1.16)), M0 = Math.round(len / 640), flying = new Uint8Array(n);
    for (const j of lips) { const m = (j.to - j.from + n) % n; for (let q = -5; q <= m; q++) flying[(j.from + q + n) % n] = 1; }
    let A = null, M = 0;
    for (let m = M0; m <= M0 * 4; m *= 2) {
        const h = len / m, X = new Float64Array(m), Z = new Float64Array(m), NX = new Float64Array(m), NZ = new Float64Array(m), W = new Float64Array(m), lo = new Float64Array(m), hi = new Float64Array(m), B = new Float64Array(m), px = new Float64Array(m), pz = new Float64Array(m);
        for (let i = 0; i < m; i++) { const s = i * h, p = road.at(s), d = road.dir(s); X[i] = p[0]; Z[i] = p[1]; NX[i] = d[1]; NZ[i] = -d[0]; W[i] = 1 + stiff * flying[Math.round(s / step) % n]; hi[i] = road.half - edge - 40 * flying[Math.round(s / step) % n]; lo[i] = -hi[i]; if (A) { const f = i / 2, a = Math.floor(f); B[i] = mix(A[a], A[(a + 1) % M], f - a); } }
        if (!o.nopads) for (const p of PADS) if (p.road === road) { const i = Math.round(p.s / h) % m; hi[i] = Math.min(hi[i], p.a + PAD[0] - 22); lo[i] = Math.max(lo[i], p.a - PAD[0] + 22); }
        const at = (i) => { px[i] = X[i] + NX[i] * B[i]; pz[i] = Z[i] + NZ[i] * B[i]; }; for (let i = 0; i < m; i++) { B[i] = clamp(B[i], lo[i], hi[i]); at(i); } const pull = (tight * h) ** 2;
        const turns = Math.round((150 * M0) / m); for (let turn = 0; turn < turns; turn++) for (let q = 0; q < m; q++) {   // most of the work while it is still coarse
            const i = turn & 1 ? m - 1 - q : q, a = i ? i - 1 : m - 1, b = i + 1 < m ? i + 1 : 0, aa = a ? a - 1 : m - 1, bb = b + 1 < m ? b + 1 : 0, wa = W[a], w = W[i], wb = W[b];
            const dx = w * (px[a] - 2 * px[i] + px[b]), dz = w * (pz[a] - 2 * pz[i] + pz[b]), ax = wa * (px[aa] - 2 * px[a] + px[i]), az = wa * (pz[aa] - 2 * pz[a] + pz[i]), bx = wb * (px[i] - 2 * px[b] + px[bb]), bz = wb * (pz[i] - 2 * pz[b] + pz[bb]);
            const gx = ax - 2 * dx + bx + pull * (2 * px[i] - px[a] - px[b]), gz = az - 2 * dz + bz + pull * (2 * pz[i] - pz[a] - pz[b]); B[i] = clamp(B[i] - (1.5 * (gx * NX[i] + gz * NZ[i])) / (wa + 4 * w + wb + 2 * pull), lo[i], hi[i]); at(i);
        }
        A = B; M = m;
    }
    const full = new Float32Array(n), soft = new Float32Array(n); for (let i = 0; i < n; i++) { const f = (i / n) * M, a = Math.floor(f); full[i] = mix(A[a % M], A[(a + 1) % M], f - a); } for (let t = 0; t < 3; t++) { for (let i = 0; i < n; i++) soft[i] = (full[(i + n - 2) % n] + 2 * full[(i + n - 1) % n] + 2 * full[i] + 2 * full[(i + 1) % n] + full[(i + 2) % n]) / 8; full.set(soft); }
    const line = { road, A: full, lips, flying }; LINES.set(key, line); return line;
}

/** One driver's own way round: their line's places, which way it points (H), how it bends (K, above 0: left), how fast each point can be taken (V), how much bend is left there (R), how far the next lip is (L). */
function plan(world, road, base, my) {
    const { n, step, len } = road, A = new Float32Array(n), H = new Float32Array(n), K = new Float32Array(n), V = new Float32Array(n), R = new Float32Array(n), L = new Float32Array(n).fill(1e6), D = new Float32Array(n), X = new Float64Array(n), Z = new Float64Array(n);
    for (let i = 0; i < n; i++) { const u = (i / n) * Math.PI * 2, lazy = my.bias + my.wander * (Math.sin(u * 5 + my.phase) * 0.6 + Math.sin(u * 11 + my.phase * 2.3) * 0.4), a = mix(base.flying[i] ? lazy * 0.4 : lazy, base.A[i], my.tidy); A[i] = clamp(a, -road.half + 80, road.half - 80); X[i] = road.X[i] + road.TZ[i] * A[i]; Z[i] = road.Z[i] - road.TX[i] * A[i]; }
    for (let i = 0; i < n; i++) { const a = (i + n - 2) % n, b = (i + 2) % n; H[i] = Math.atan2(X[b] - X[a], Z[b] - Z[a]); D[i] = Math.hypot(X[b] - X[a], Z[b] - Z[a]) / 4 / step; }
    for (let i = 0; i < n; i++) { const a = (i + n - 3) % n, b = (i + 3) % n; K[i] = wrap(H[b] - H[a]) / (6 * step * D[i]); }
    // how fast: the speed at which the wheel, turned as far as this driver likes to turn it, still follows the line; braking worked out backward; nobody brakes in the air
    const T = TUNE, turn = my.turn, cap = my.cap * TOP; for (let i = 0; i < n; i++) { const c = Math.abs(K[i]) + 1e-7, plain = (T.turnSlow * turn) / (c + ((T.turnSlow - T.turnFast) * turn) / TOP), slide = ((T.driftBase + T.driftLean * 0.92) * turn) / (c + (0.14 * (T.driftBase + T.driftLean * 0.92) * turn) / TOP); V[i] = Math.min(my.slides ? Math.max(plain, slide) : plain, cap * 1.4); if (my.care) V[i] = Math.min(V[i], cap * (1 - my.care * clamp(c * 1500 - 0.25, 0, 1))); }
    const dash = new Uint8Array(n); for (const [g] of road.gaps) for (let s = g - 2300; s <= g + 200; s += step) { const i = Math.round(road.wrap(s) / step) % n; dash[i] = 1; V[i] = Math.max(V[i], Math.min(TOP * 1.4, (T.turnSlow * 0.93) / (Math.abs(K[i]) + 1e-7 + ((T.turnSlow - T.turnFast) * 0.93) / TOP))); }   // everybody takes a run at the big leap
    for (let t = 0; t < 2; t++) for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n; V[i] = Math.min(V[i], base.flying[i] ? V[j] : Math.sqrt(V[j] * V[j] + 2 * my.brakes * step)); }
    for (const j of base.lips) for (let q = 0; q < 60; q++) { const i = (j.from - q + n) % n; L[i] = Math.min(L[i], q * step); }
    const least = 1 / 5200; for (let t = 0; t < 2; t++) for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n; R[i] = !base.flying[i] && Math.abs(K[i]) > least ? (K[j] * K[i] > 0 ? Math.min(R[j] + step, len) : step) : 0; }
    return { A, H, K, V, R, L, D, dash };
}

/** Easy, medium, hard on each loop, set so that somebody new, somebody with a few races behind them and somebody practised each find their match (tools/hub/kart/balance.mjs). */
export const SKILLS = { harbor: [0.26, 0.45, 0.68], pine: [0.1, 0.36, 0.68], kettle: [0.08, 0.36, 0.54] };
export const skillOf = (level, how = {}, rnd = () => 0.5, road = "harbor") => clamp((SKILLS[road] || SKILLS.harbor)[level] + ((how.pace || 1) - 0.975) * [5.5, 5, 4][level] + (rnd() - 0.5) * 0.06, -0.5, 1);
/** Keeps a field together, hardly at all; but at Easy the ones in front wait for somebody who is far back, up to a sixteenth of their speed, so a first race is still a race (tools/hub/kart/easy-check.mjs). gone: how many seconds a driver is ahead of the student (under 0: behind). Nothing within a second and a half, nothing in the first moments, less and less over the last fifth of the
 *  race, and never more than three parts in a hundred of top speed: less than one drift is worth. */
export function pack(gone, time, share, level = 1) { const far = Math.abs(gone) - 1.5; if (far <= 0 || time < 8) return 1; if (!level && gone > 3) return 1 - 0.06 * Math.min(1, (gone - 3) / 6) * Math.min(1, (time - 8) / 6) * clamp((1 - share) / 0.06, 0, 1); return 1 - Math.sign(gone) * 0.03 * Math.min(1, far / 5) * Math.min(1, (time - 8) / 6) * clamp((1 - share) / 0.2, 0, 1) * (level > 1 ? 0.6 : 1); }
/** What a driver of that skill is like. */
function manner(skill, how, rnd) {
    const x = skill, { brave = 0.5, slide = 0.5, rough = 0.4 } = how; return {
        tidy: clamp(0.35 + 0.75 * x, 0, 1), bias: (rnd() - 0.5) * 200 * Math.min(1, 1 - x), wander: 80 * Math.min(1, 1 - x), phase: rnd() * 6.28, turn: clamp(0.7 + 0.24 * x + 0.05 * brave, 0, 0.985), cap: Math.min(1, 0.87 + 0.17 * x), care: Math.max(0, 0.2 * (1 - x) - 0.03 * brave - 0.03), brakes: mix(9, 23, clamp(x + 0.2 * (brave - 0.5), 0, 1)) * U,
        slides: x + slide * 0.3 > 0.75, drift: clamp(x * 1.15 - 0.2 + 0.4 * (slide - 0.5), 0, 1), aim: x + slide * 0.25 > 0.8 ? 3 : x > 0.4 ? 2 : 1, trick: clamp(x * 1.3 - 0.25, 0, 1), slips: mix(1.3, 0.25, Math.max(0, x)), late: mix(0.42, 0.05, Math.max(0, x)), rough, room: mix(165, 125, rough),
    };
}
/** For tests and medals: a driver who makes no slips at all. */
export const ACE = { tidy: 1, bias: 0, wander: 0, phase: 0, turn: 0.985, cap: 1, care: 0, brakes: 23 * U, slides: true, drift: 1, aim: 3, trick: 1, slips: 0, late: 0, rough: 0.4, room: 140 };

/** How long the wheel needs to answer, in seconds: so far ahead a driver reads the bend. */
const FF = 0.16;
export function newDriver({ world, road, rider, skill = 0.6, how = {}, rnd, line, my }) {
    const base = line || lineOf(world, road), m = my || manner(skill, how, rnd), P = plan(world, road, base, { ...m, turn: m.turn * rider.k.feel.turn }), { n, step } = road, { A, H, K, V, R, L, dash } = P, flying = base.flying, k = rider.k, inp = rider.input, wide = road.half - 70, Q = TUNE, kindGrip = road.kind === "dirt" ? gripOn("dirt", k.feel.rough) : 1, LONG = 0.5 + 0.5 * k.feel.boost;
    const read = (B, s) => { let v = s / step; const i = Math.floor(v); v -= i; const a = ((i % n) + n) % n; return B[a] + (B[a + 1 === n ? 0 : a + 1] - B[a]) * v; }, readH = (s) => { let v = s / step; const i = Math.floor(v); v -= i; const a = ((i % n) + n) % n; return H[a] + wrap(H[(a + 1) % n] - H[a]) * v; }, ix = (s) => { const i = Math.floor(s / step) % n; return i < 0 ? i + n : i; };
    const d = { rider, skill, manner: m, plan: P, help: 1, lost: 0, side: 0, aside: 0, easy: 1, slip: null, slipLeft: 0, slipAt: 0, back: 0, look: 0, aim: 0, ponder: 0, trick: false, inAir: false, lane: false, gate: -1 };
    const roll = () => (rnd ? rnd() : 0.5), sharp = m.sharp || 3.9;
    const nextSlip = (s) => { d.slipAt = m.slips > 0 ? road.wrap(s + (road.len / m.slips) * (0.55 + 0.9 * roll())) : -1; }; nextSlip(0);
    d.reset = () => { d.side = d.aside = 0; d.lost = 0; d.back = 0; d.aim = 0; d.slip = null; d.slipLeft = 0; d.gate = -1; };

    /** The wheel, for the real kart and for thinking ahead. off: how far left of the line, phi and psi: how the way it travels and the way it points stand against the line, grip: how fast the first follows the second (loose in a
     *  drift), hop: how long before the wheels are down again. The gains put all three to rest together, without swinging. */
    function wheel(s, off, phi, psi, v, drift, grip, hop) {
        const w0 = drift ? sharp * 0.86 : sharp, k3 = Math.max(1.2, 3 * w0 - grip), k2 = (3 * w0 * w0) / grip - k3, k1 = (w0 * w0 * w0) / grip, vv = Math.max(v, 6 * U), lean = clamp((k1 * off) / vv, -(k2 + k3) * 0.6, (k2 + k3) * 0.6);
        const u = read(K, s + v * (FF + 1 / grip + hop)) * v - lean - k2 * phi - k3 * (psi - (read(K, s + v * (0.04 + hop)) * v) / grip), fast = Math.min(1, v / TOP);
        if (drift) return clamp(((u * drift) / (k.feel.turn * (1 - 0.14 * fast)) - Q.driftBase) / Q.driftLean, -1, 1) * drift; return clamp(u / ((Q.turnSlow + (Q.turnFast - Q.turnSlow) * fast) * k.feel.turn * Math.min(1, vv / (3.2 * U))), -1, 1);
    }
    /* ---------- thinking ahead: if the drift is begun now (or held, or let go) and kept till step n, where is the kart in a few seconds? In the line's own terms, 30 looks a second ---------- */
    const h = 1 / 30, E = (r) => 1 - Math.exp(-r * h), IN = E(Q.steerIn), OUT = E(Q.steerOut), TURN = E(Q.turnEase), GRIP = E(Q.grip * kindGrip), LOOSE = E(Q.driftGrip * kindGrip), HOP = E(Q.driftGrip * 0.8 * kindGrip), road1 = road.kind === "dirt" ? topOn("dirt", k.feel.rough) : 1;
    function ahead(s, off, phi, psi, aim, way, secs) {
        let v = k.v, st = k.steer, turn = k.turn, drift = k.drift, charge = k.charge, tier = k.tier, boost = k.boost, kick = k.kick, hop = 0, bad = 0, go = 0, done = false;
        if (aim && !drift) { drift = way; charge = 0; tier = 0; hop = 0.25; } if (!aim && drift) { if (tier) { boost = Q.boosts[tier - 1][0] * LONG; kick = Q.boosts[tier - 1][1]; } drift = 0; }
        for (let t = 0; t < secs; t += h) {
            const i = ix(s), fly = flying[i] || hop > 0, grip = (drift ? Q.driftGrip : Q.grip) * kindGrip, want = wheel(s, off, phi, psi, v, drift, grip, hop > 0 ? hop : 0), x = want - st; st += x * (Math.abs(want) > Math.abs(st) && want * st >= 0 ? IN : OUT); const fast = Math.min(1, v / TOP);
            if (drift && tier >= aim && !done) { boost = Q.boosts[tier - 1][0] * LONG; kick = Q.boosts[tier - 1][1]; drift = 0; done = true; }
            let w; if (drift) { const inn = st * drift; w = drift * (Q.driftBase + Q.driftLean * inn) * (1 - 0.14 * fast); if (!fly) { charge += h * (0.6 + 0.65 * clamp(inn, 0, 1)) * k.feel.boost; while (tier < 3 && charge >= Q.tiers[tier]) tier++; } } else w = st * (Q.turnSlow + (Q.turnFast - Q.turnSlow) * fast);
            w *= k.feel.turn * (hop > 0 ? 0.8 : fly ? Q.airTurn : 1); turn += (w - turn) * TURN; const top = TOP * k.feel.top * (boost > 0 ? 1 + kick : road1) * (drift ? Q.driftKeep : 1), most = V[i];
            if (!fly) { if (v > most * 1.05) v -= Q.brake * 0.5 * h; else if (v < top) v = Math.min(top, v + Math.min(boost > 0 ? 25 * U : Q.acc * k.feel.acc, (top - v) * (boost > 0 ? 6 : 2.3 * k.feel.acc) + 0.9 * U) * h); else v = Math.max(top, v - 11 * U * h); }
            boost -= h; hop -= h; const bend = K[i], ds = (v * Math.cos(phi) * h) / Math.max(0.4, 1 - bend * off); if (hop > 0) phi += (psi - phi) * HOP; else if (!fly) phi += (psi - phi) * (drift ? LOOSE : GRIP); const e = off + v * Math.sin(phi) * h; phi -= bend * ds; psi += turn * h - bend * ds; off = e; s += ds; go += ds; const a = Math.abs(A[i] + d.side + off) - wide; if (a > 0) { bad += a * h * 6; if (a > 95) bad += 60; }
        }
        return go + Math.max(0, boost) * kick * TOP * 0.8 + (drift ? tier * 40 : 0) - bad - Math.abs(off) * 0.12;
    }
    /** Others on the road: who is ahead and slower, who is beside: a step aside, or a little less gas. */
    function traffic(car, cars) {
        const s = car.T.s, a = car.T.a; let aside = 0, ease = 1, seen = false, tight = false;
        for (const o of cars) {
            if (o === car || o.off) continue; const ds = road.gap(s, o.T.s); if (ds < -190 || ds > 1100 || Math.abs(o.k.y - k.y) > 160) continue; const da = o.T.a - a, close = k.v - o.k.v;
            if (Math.abs(ds) < 125) { if (Math.abs(da) < m.room) { aside -= (Math.sign(da) || (a > 0 ? 1 : -1)) * (m.room - Math.abs(da)) * mix(1, 0.45, m.rough); tight = true; } continue; }   // beside: room for both
            if (ds < 0) continue; const own = read(A, o.T.s), away = o.T.a - own; if (Math.abs(da) > 135 && Math.abs(away - d.side) > 150) continue; const until = close > 0 ? (ds - 110) / close : 99;
            if ((until < 1.15 || (k.towed > 0.8 && ds < 620) || (ds < 230 && close > -40)) && !seen) {   // coming up on one: past them on the side with more room
                seen = true; const left = wide - o.T.a, right = o.T.a + wide, stay = d.side > away ? 1 : -1; let go = Math.abs(d.side - away) > 60 ? stay : left > right ? 1 : -1; if ((go > 0 ? left : right) < 120) go = -go; aside = away + go * 150;
                if (ds < 260 && Math.abs(da) < 90 && close > -20) ease = Math.min(ease, clamp(1 - close / (6 * U) - (260 - ds) / 900, mix(0.72, 0.9, m.rough), 1));
            }
        }
        d.aside = tight ? clamp(d.side + aside * 0.8, -320, 320) : seen ? aside : 0; d.easy = ease;
    }
    d.think = function (dt, car, cars, racing = true) {
        const T = car.T, s = T.s, v = Math.max(0, k.v), i = ix(s); inp.help = 0; inp.top = d.help;
        const dirn = Math.atan2(road.TX[T.i], road.TZ[T.i]), head = wrap(k.yaw - dirn), over = Math.abs(T.a) - road.half, moving = (Math.sin(k.dir) * road.TX[T.i] + Math.cos(k.dir) * road.TZ[T.i]) * k.v; d.lost = moving < 3 * U || (over > 500 && k.up) ? d.lost + dt : Math.max(0, d.lost - 2.5 * dt);
        if (d.back > 0) { d.back -= dt; inp.gas = 0; inp.brake = 1; inp.drift = false; inp.steer = clamp(head * 2, -1, 1); return inp; }   // backing out, turning the nose the right way
        if (k.stuck > 0.55 && k.spin <= 0) d.back = 0.8;
        /* ---------- which way ---------- */
        d.look -= dt; if (d.look <= 0 && cars) { d.look = 0.07; traffic(car, cars); } if (L[i] < Math.max(450, v * 0.45) || flying[i]) { if (!d.lane) { d.lane = true; const own = read(A, s); d.side = clamp(T.a, -wide, wide) - own; } } else { d.lane = false; d.side += clamp(d.aside - d.side, -260 * dt, 260 * dt) * (k.up ? 1 : 0.2); }   // near a lip everybody stays in their lane: in the air nobody can steer
        const place = clamp(read(A, s) + d.side, -wide, wide), off = T.a - place, line = readH(s), phi = wrap(k.dir - line), psi = wrap(k.yaw - line), grip = (k.drift ? Q.driftGrip : Q.grip) * (KIND[k.kind] || 1);
        let steer = wheel(s, off, phi, psi, v, k.drift, grip, k.up ? 0 : k.drift ? 0.1 : 0); if (Math.abs(psi) > 2.2 && Math.abs(steer) > 0.2) steer = Math.sign(steer);
        /* ---------- a small slip now and then: turns in late, or lifts for nothing ---------- */
        if (d.slipLeft > 0) { d.slipLeft -= dt; if (d.slip === "wide") steer *= 0.72; if (d.slipLeft <= 0) d.slip = null; }
        else if (racing && d.slipAt >= 0 && Math.abs(road.gap(d.slipAt, s)) < 60 && k.up && L[i] > 1500) { d.slip = Math.abs(K[i]) > 1 / 3200 && roll() < 0.6 ? "wide" : "lift"; d.slipLeft = d.slip === "wide" ? mix(0.5, 0.35, d.skill) : mix(0.75, 0.4, d.skill); nextSlip(s); }
        /* ---------- how fast ---------- */
        const most = read(V, s + v * (0.04 + m.late * 0.1)); let gas = 1, brake = 0; if (v > most * 1.015) { gas = 0; brake = v > most * 1.05 ? clamp((v / most - 1.03) * 6, 0.15, 1) : 0; } else if (m.cap < 1 && !dash[i]) gas = clamp(most / TOP, 0.4, m.cap); if (!racing) gas = Math.min(gas, 0.7);
        if (Math.abs(phi) > 0.7 && v > 13 * U) { gas = 0; brake = Math.max(brake, 0.35); } if (d.easy < 1) gas = Math.min(gas, d.easy); if (d.slip === "lift" && !dash[i]) gas = Math.min(gas, 0.62); if (L[i] < 1400 && brake > 0 && v < most * 1.12) { brake = 0; gas = 1; }
        /* ---------- the drift key: a hop and a slide where it pays, a trick off a lip ---------- */
        let hold = false; if (!k.up) { if (k.drift) hold = true; else if (!k.hopped && k.lip < 0.3 && k.air > 0.03) { if (!d.inAir) { d.inAir = true; d.trick = roll() < m.trick; } if (d.trick && !k.tricked) hold = !k.held; } }
        else {
            d.inAir = false; d.ponder -= dt; const j = ix(s + v * 0.35), far = Math.max(R[i], R[j]), way = Math.sign(K[R[i] > R[j] ? i : j]);
            if (k.drift && off * k.drift > 80 && steer * k.drift < -0.9) hold = false;   // sliding in too far with the wheel already the other way: let go
            else if (k.drift) { hold = true; if (d.ponder <= 0) { d.ponder = 0.1; if (k.tier >= m.aim) hold = false; else { const go = ahead(s, off, phi, psi, 0, 0, 3.2); let best = go, to = 0; for (let a = k.tier + 1; a <= m.aim; a++) { const g = ahead(s, off, phi, psi, a, 0, 3.2); if (g > best + 8) { best = g; to = a; } } hold = to > 0; } } }
            else if (racing && !k.held && m.drift > 0 && v > Q.driftFrom * 1.25 && far > v * 0.7 && !d.slip && d.ponder <= 0 && steer * way > 0.31) {
                d.ponder = 0.07; const gate = Math.round((s + far) / 300); if (gate !== d.gate) { d.gate = gate; d.want = roll() < m.drift; } if (d.want) { const no = ahead(s, off, phi, psi, 0, 0, 3.6); for (let a = m.aim; a > 0 && !hold; a--) if (ahead(s, off, phi, psi, a, way, 3.6) > no + 25) hold = true; }
            }
        }
        inp.steer = steer; inp.gas = gas; inp.brake = brake; inp.drift = hold; return inp;
    };
    d.ahead = ahead; return d;
}
const KIND = { asphalt: 1, dirt: 0.84, wood: 0.95, stone: 0.95, curb: 0.95, grass: 0.8, sand: 0.66, rock: 0.85, shallow: 0.7, deep: 0.4 };
