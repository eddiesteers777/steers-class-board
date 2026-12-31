/* ==========================================
   Anchor Board — how a kart drives (Dec 26 2026, QUEUE 404). Rules only: no picture, no page, no sound, no random numbers, so it is the same on every Chromebook and node can test it.

   The kart points one way (yaw) and travels another (dir); its grip pulls the second toward the first. Hold the drift key in a bend and the grip lets go a little: the tail hangs out, and the longer
   it is held the bigger the boost when it is let go. Ideas (no code) from published write-ups and MIT-licensed web racers, all listed in tools/hub/world-mock/karts/SOURCES.md.

     newKart(o) -> k             o: { x, z, yaw, y, feel (js/kartGarage.js feelOf: { top, acc, turn, weight, boost: each about 1; rough: points over or under even }) }
     step(k, input, world, dt)   one moment, always DT long (js/kartView.js keeps the clock). world: js/kartMap.js open()
       input { steer (-1 right to 1 LEFT), gas (0 to 1), brake (0 to 1), drift (held), help (0 to 1: steering help that keeps a beginner on the road), on (in a race: { road, s, a } js/kartRace.js knows; left out: the road under it) }
       k { x, y, z, yaw, dir, v (units a second along dir, under 0 backward), vy, up (true: on the ground), air (seconds since it left it), steer (smoothed), turn (radians a second), drift (0, or which way: 1 left, -1 right),
           charge (seconds' worth), tier (0 to 3), boost (seconds left), kick (how strong), spin (seconds left of a spin-out), wet, kind, road, s, a, nx, ny, nz (the ground's own up), slip (dir against yaw), off (off the road),
           safe (seconds in which nothing slows it: js/kartItems.js's life ring),
           ev: what happened in this step: [{ t: "hop" | "drift" | "tier" (n) | "boost" (n, why) | "air" | "trick" | "land" (hard, air, far) | "wall" (hard) | "bump" (hard) | "splash" | "rescue" | "spin" | "surface" (kind) }] }
     push(k, seconds, strong, why)   a boost (a pad, a good start, a tow)
     rescue(k, world, road, s)       back on the road, standing still
     meet(list)                      karts against each other: they shove, lighter ones further
     tow(list, dt)                   close behind another at speed: a tow, then a boost
   Units: js/kartMap.js (62 to a meter). A boost never makes a kart faster than TOP * 1.3.
========================================== */
import { U, SEA, KINDS, PADS, PAD } from "./kartMap.js?v=1";
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, u) => a + (b - a) * u, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const DT = 1 / 60;
/** Every number that makes it feel the way it does, in one place. Speeds in units a second, times in seconds, turns in radians a second. */
export const TUNE = {
    top: 27 * U, acc: 11 * U, back: 8 * U, brake: 26 * U, coast: 4 * U, g: 25 * U, size: 0.85 * U,
    steerIn: 9, steerOut: 14,                                  // how fast an on-off key becomes a turned wheel, and lets go again
    turnSlow: 2.35, turnFast: 1.28, grip: 9, turnEase: 10,
    hop: 3.1 * U, driftFrom: 9 * U, driftBase: 1.14, driftLean: 0.78, driftGrip: 3.5, driftKeep: 0.965,
    tiers: [0.75, 1.7, 2.9], boosts: [[0.65, 0.2], [1.15, 0.24], [1.8, 0.28]],    // seconds of drift; and [how long, how much faster]
    pad: [1, 0.28], airTurn: 0.35, trick: [0.55, 0.2], trickIn: 0.22,          // press drift within this long of leaving a lip
    tow: { near: 2.5 * U, far: 13 * U, wide: 1.6 * U, need: 1.25, give: [0.9, 0.18] }, most: 1.3,
};
/** Under a wheel that nothing slows (js/kartItems.js, the life ring). */
const AFLOAT = { ...KINDS.asphalt, top: 1.05 };
const EVEN = { top: 1, acc: 1, turn: 1, weight: 1, boost: 1, rough: 0 };
/** Off the pavement the tires count (feel.rough, points over or under even): dirt, and more so grass, sand, rock and the shallows. */
const ROUGH = { dirt: [0.015, 0.03], grass: [0.03, 0.03], sand: [0.03, 0.04], rock: [0.03, 0.02], shallow: [0.03, 0.02] };
export const topOn = (kind, rough = 0) => KINDS[kind].top + (ROUGH[kind] ? ROUGH[kind][0] * rough : 0), gripOn = (kind, rough = 0) => KINDS[kind].grip + (ROUGH[kind] ? ROUGH[kind][1] * rough : 0);
export function newKart(o = {}) {
    return { x: o.x || 0, y: o.y || 0, z: o.z || 0, yaw: o.yaw || 0, dir: o.yaw || 0, v: 0, vy: 0, gy: 0, gv: 0, up: true, air: 0, steer: 0, turn: 0, drift: 0, held: false, charge: 0, tier: 0, boost: 0, kick: 0, spin: 0, spun: 0, wet: 0, kind: "asphalt", road: null, s: 0, a: 0, nx: 0, ny: 1, nz: 0, slip: 0, off: false, bump: 0, lip: 9, pad: null, tricked: false, towed: 0, stuck: 0, safe: 0, lazy: 0, from: [0, 0], feel: o.feel || EVEN, weight: (o.feel || EVEN).weight, ev: [], first: true };
}
const say = (k, t, more) => { k.ev.push(more ? Object.assign({ t }, more) : { t }); };
export function push(k, secs, strong, why, n = 0) { secs *= 0.5 + 0.5 * k.feel.boost; k.boost = Math.min(2.6, Math.max(k.boost, 0) * 0.4 + secs); k.kick = Math.max(k.boost > secs ? k.kick : 0, strong); say(k, "boost", { why, n }); }
export function rescue(k, world, road, s) {
    if (!road) { const l = world.roadsNear(k.x, k.z).filter((q) => !world.part(q.road, q.s)); if (l.length) { road = l[0].road; s = l[0].s; } else { let b = 1e18; for (const r of Object.values(world.roads)) { const q = r.near(k.x, k.z); if (q.d < b && !world.part(r, q.s)) { b = q.d; road = r; s = q.s; } } } }
    while (road.closed && world.part(road, s) === 3) s = road.wrap(s - 200); const p = road.place(s, 0, 0), d = road.dir(s); Object.assign(k, { x: p[0], y: p[1] + 30, z: p[2], yaw: Math.atan2(d[0], d[1]), v: 0, vy: 0, drift: 0, charge: 0, tier: 0, boost: 0, spin: 0, wet: 0, stuck: 0, turn: 0, steer: 0, first: true }); k.dir = k.yaw; say(k, "rescue");
}
const G = {};
/** The way out of a wall: slide along it, lose a little for a graze and a lot for a head-on, and turn to face along it. */
function bounce(k, nx, nz, depth, dt) {
    k.x += nx * depth; k.z += nz * depth; let vx = Math.sin(k.dir) * k.v, vz = Math.cos(k.dir) * k.v; const into = -(vx * nx + vz * nz); if (into <= 0) return;
    vx += nx * into * 1.28; vz += nz * into * 1.28; const hard = into / U; if (k.bump <= 0) { const keep = k.safe > 0 ? 1 : 1 - Math.min(0.34, 0.02 * hard); vx *= keep; vz *= keep; if (hard > 1.2) say(k, "wall", { hard }); k.bump = 0.25; if (hard > 9 && !(k.safe > 0)) { k.boost = 0; k.drift = 0; k.charge = 0; k.tier = 0; } } else { vx *= 1 - 0.25 * dt; vz *= 1 - 0.25 * dt; }
    const tx = -nz, tz = nx, side = Math.sin(k.yaw) * tx + Math.cos(k.yaw) * tz >= 0 ? 1 : -1, face = Math.atan2(tx * side + nx * 0.07, tz * side + nz * 0.07); k.yaw += wrap(face - k.yaw) * (1 - Math.exp(-5.5 * dt)) * (k.v >= 0 ? 1 : 0.2);
    const sp = Math.hypot(vx, vz), ahead = vx * Math.sin(k.yaw) + vz * Math.cos(k.yaw) >= 0 ? 1 : -1; if (sp > 1) { k.dir = Math.atan2(vx * ahead, vz * ahead); k.v = sp * ahead; }
}
const LANE = { steer: 0, top: 1, edge: 0 };
/** The road for somebody who is new to it: which way to turn the wheel for the place on the road they are asking for, and how fast the bend ahead can be driven. In a race it knows the road and which way is on (input.on); in free drive
 *  it is the road under the wheels, the way they are going, and only while there is one. Nothing here is faster than driving well: it slows for bends sooner than a good driver does, and never drifts. */
function guide(k, asked, input) {
    const on = input.on, r = on ? on.road : k.road; if (!r || !k.up || k.v < 3 * U) return null; const s = on ? on.s : k.s, a = on ? on.a : k.a, T = r.dir(s), way = on || Math.cos(k.yaw - Math.atan2(T[0], T[1])) >= 0 ? 1 : -1, edge = r.half - 95, off = Math.abs(a) > r.half + 20;
    const far = 230 + k.v * 0.42, lat = !on ? a + way * asked * 420 : off ? clamp(a, -edge * 0.5, edge * 0.5) : clamp(a * 0.9 + way * asked * 190, -edge, edge), p = r.place(r.wrap(s + way * far), lat), e = wrap(Math.atan2(p[0] - k.x, p[2] - k.z) - k.dir);
    let bend = 0; for (let n = 0; n < 7; n++) bend = Math.max(bend, Math.abs(r.curv(r.wrap(s + way * (n * 0.17) * Math.max(k.v, 500))))); const Q = TUNE, can = ((k.drift ? 1.35 : 0.78) * Q.turnFast * k.feel.turn) / Math.max(bend, 1e-6);
    LANE.steer = clamp((e - k.turn * 0.1) * 3, -1, 1); LANE.top = clamp(can / Q.top, 0.55, 1); if (asked || !on) k.lazy = 0; else if (Math.abs(r.curv(s)) > 1 / 4500) k.lazy = Math.min(3, (k.lazy || 0) + DT); if (k.lazy > 0.7) LANE.top = Math.min(LANE.top, 1 - 0.17 * (k.lazy - 0.7));   // it helps whoever steers: bend after bend with no hand on the wheel gets round, and gets round last
    LANE.edge = clamp((Math.abs(a + way * Math.sin(k.dir - Math.atan2(T[0] * way, T[1] * way)) * k.v * 0.45) / edge - 0.7) / 0.4, 0, 1); if (off || Math.abs(e) > 1) LANE.top = Math.min(LANE.top, 0.8); if (!on) { LANE.edge = 0; LANE.top = Math.max(LANE.top, 0.85); if (asked) LANE.steer = LANE.steer * 0.5 + asked * 0.5; } return LANE;
}
export function step(k, input, world, dt = DT) {
    const Q = TUNE, ease = (r) => 1 - Math.exp(-r * dt); k.ev.length = 0; k.bump -= dt; if (k.first) { const g = world.surface(k.x, k.z, k.y + 60, G); k.y = k.gy = g.y; k.up = true; k.first = false; k.gv = 0; k.from[0] = k.x; k.from[1] = k.z; }
    let want = k.spin > 0 ? 0 : clamp(input.steer || 0, -1, 1), gas = k.spin > 0 ? 0 : input.gas || 0, brake = k.spin > 0 ? 0 : input.brake || 0; const top0 = Q.top, sp = Math.abs(k.v), K = k.safe > 0 ? AFLOAT : KINDS[k.kind] || KINDS.grass; if (k.safe > 0) k.safe -= dt;
    // steering help (js/kartPage.js, on to begin with): the wheel says where on the road to be, and the bends are followed for them. Letting go too late, or turning too long, no longer ends on the grass
    let hush = 1, tame = 1; if (input.help) { const g = guide(k, want, input); if (g) { const h = mix(input.help, 1, g.edge); want = mix(want, g.steer, h); hush = mix(1, g.top, h); if (k.drift && g.steer * k.drift < -0.15) tame = 1 + 1.3 * h * g.steer * k.drift; } }
    k.steer += (want - k.steer) * ease(Math.abs(want) > Math.abs(k.steer) && want * k.steer >= 0 ? Q.steerIn : Q.steerOut);

    /* ---------- the drift: a hop, a slide, a charge, a boost ---------- */
    const hold = !!input.drift && k.spin <= 0, fresh = hold && !k.held; k.held = hold;
    if (fresh) { if (k.up && !k.drift) { k.vy += Q.hop; k.hopped = true; say(k, "hop"); } else if (!k.up && k.lip < Q.trickIn + 0.12 && !k.tricked && !k.hopped) { k.tricked = true; say(k, "trick"); } }
    if (hold && !k.drift && k.v > Q.driftFrom && Math.abs(want) > 0.3 && (fresh || k.up)) { k.drift = Math.sign(want); k.charge = 0; k.tier = 0; say(k, "drift"); }
    if (k.drift && (!hold || k.v < Q.driftFrom * 0.8)) { if (!hold && k.tier) { const [a, b] = Q.boosts[k.tier - 1]; push(k, a, b, "drift", k.tier); } k.drift = 0; k.charge = 0; k.tier = 0; }
    let w; const fast = clamp(sp / top0, 0, 1);
    if (k.drift) { const inn = k.steer * k.drift; w = k.drift * (Q.driftBase + Q.driftLean * inn) * mix(1, 0.86, fast) * tame; if (k.up) { k.charge += dt * (0.6 + 0.65 * clamp(inn, 0, 1)) * k.feel.boost; const n = Q.tiers.filter((t) => k.charge >= t).length; if (n > k.tier) { k.tier = n; say(k, "tier", { n }); } } }
    else w = k.steer * mix(Q.turnSlow, Q.turnFast, fast) * Math.min(1, sp / (3.2 * U)) * (k.v < 0 ? -1 : 1);
    w *= k.feel.turn; if (!k.up) w *= k.hopped ? 0.8 : Q.airTurn; if (k.spin > 0) { k.spin -= dt; k.spun += dt * 9; w = 0; } else k.spun = 0; k.turn += (w - k.turn) * ease(Q.turnEase); k.yaw = wrap(k.yaw + k.turn * dt);

    /* ---------- how fast ---------- */
    const grade = k.up ? -(k.nx * Math.sin(k.dir) + k.nz * Math.cos(k.dir)) / (k.ny || 1) : 0;   // above 0: uphill
    let top = top0 * (k.boost > 0 ? 1 + k.kick : K === AFLOAT ? K.top : topOn(k.kind, k.feel.rough)) * clamp(1 - 0.3 * grade, 0.84, 1.13) * (k.drift ? Q.driftKeep : 1) * (input.top || 1) * k.feel.top * (k.boost > 0 ? Math.max(hush, input.help ? 0.76 : 0.86) : hush); top = Math.min(top, top0 * Q.most);
    const grip = K === AFLOAT ? K.grip : gripOn(k.kind, k.feel.rough); if (k.up) {
        if (brake > 0 && k.v > 20) k.v = Math.max(0, k.v - Q.brake * brake * dt); else if (brake > 0 && !gas) k.v = Math.max(-Q.top * 0.36, k.v - Q.back * brake * dt);
        else if (gas > 0 || k.boost > 0) { const t = top * (k.boost > 0 ? 1 : gas), cap = k.boost > 0 ? 25 * U : Q.acc * k.feel.acc; k.v = k.v < t ? Math.min(t, k.v + Math.min(cap, (t - k.v) * (k.boost > 0 ? 6 : 2.3 * k.feel.acc) + 0.9 * U) * dt) : Math.max(t, k.v - 11 * U * dt); }
        else k.v -= Math.sign(k.v) * Math.min(Math.abs(k.v), Q.coast * dt); if (k.spin > 0) k.v *= Math.exp(-1.6 * dt);
        if (!gas && !brake) k.v -= grade * Q.g * 0.35 * dt; k.dir = wrap(k.dir + wrap(k.yaw - k.dir) * ease((k.drift ? Q.driftGrip : Q.grip) * grip));
    } else if (k.hopped) k.dir = wrap(k.dir + wrap(k.yaw - k.dir) * ease(Q.driftGrip * 0.8 * grip));   // a hop still turns, so a drift starts in the bend and not past it
    if (k.boost > 0) k.boost -= dt; k.slip = wrap(k.dir - k.yaw);

    /* ---------- where to ---------- */
    const x0 = k.x, z0 = k.z, a0 = k.a, r0 = k.road; k.x += Math.sin(k.dir) * k.v * dt; k.z += Math.cos(k.dir) * k.v * dt; const hit = world.solids.hit(k.x, k.z, k.y + 20, Q.size); if (hit) { bounce(k, hit.nx, hit.nz, hit.depth, dt); if (hit.q.told) say(k, "hit", { q: hit.q }); }
    let g = world.surface(k.x, k.z, k.y, G);
    if (g.road) {   // rails: on bridges, in tunnels, and where the road has them
        const r = g.road, p = world.part(r, g.s); let lim = 0; if (p === 1 || p === 2) lim = r.half - 48; else if (r.rails.length && r0 === r) for (const [s0, s1, side] of r.rails) if (r.within([[s0, s1]], g.s) && (!side || side === Math.sign(g.a))) lim = r.half - 20;
        if (lim && Math.abs(g.a) > lim && (p || Math.abs(a0) <= lim + 6)) { const d = r.dir(g.s), side = -Math.sign(g.a); bounce(k, d[1] * side, -d[0] * side, Math.min(60, Math.abs(g.a) - lim), dt); g = world.surface(k.x, k.z, k.y, G); }
    }
    if (g.wall) { const bx = x0 - k.x, bz = z0 - k.z, l = Math.hypot(bx, bz) || 1; let nx = g.nx, nz = g.nz; const m = Math.hypot(nx, nz); if (m > 0.05) { nx /= m; nz /= m; } else { nx = bx / l; nz = bz / l; } k.x = x0; k.z = z0; bounce(k, nx, nz, 4, dt); g = world.surface(k.x, k.z, k.y, G); }
    /* ---------- up and down: it keeps to the ground unless the ground falls away faster than it can drop ---------- */
    const was = k.gy; k.gy = g.y; /* a step in the ground (a deck's side, a lip) isn't a ramp */ const lean = (-(g.nx * Math.sin(k.dir) + g.nz * Math.cos(k.dir)) / g.ny) * k.v, rate = clamp(Math.abs(g.y - was - lean * dt) > 16 ? lean : (g.y - was) / dt, -34 * U, 18 * U); /* no faster upward than a real ramp sends it: steep rock is no elevator */ k.gv += (rate - k.gv) * ease(40); k.vy -= Q.g * dt; let y = k.y + k.vy * dt;
    if (y <= g.y) {
        if (!k.up) { const hard = (k.gv - k.vy) / U, far = Math.hypot(k.x - k.from[0], k.z - k.from[1]) / U; if (k.air > 0.12) say(k, "land", { hard, air: k.air, far }); if (k.tricked) { push(k, ...Q.trick, "trick"); } k.tricked = false; if (k.hopped && k.air < 0.5 && k.drift === 0 && hold && Math.abs(want) > 0.3 && k.v > Q.driftFrom) { k.drift = Math.sign(want); k.charge = 0; k.tier = 0; say(k, "drift"); } k.gv = clamp(rate, -20 * U, 20 * U) * 0.5; }
        k.up = true; k.air = 0; k.hopped = false; y = g.y; k.vy = Math.max(k.vy, k.gv);
    } else if (k.up && !k.hopped && y - g.y < 0.13 * U && Math.abs(k.vy - k.gv) < 1.7 * U) { y = g.y; k.vy = k.gv; }   // sticky: a small dip isn't a jump
    else { if (k.up) { k.up = false; k.lip = 0; k.from[0] = k.x; k.from[1] = k.z; say(k, "air"); if (hold && !k.drift && !k.hopped) { k.tricked = true; } } k.air += dt; k.lip += dt; }
    k.y = y; if (k.up) { const e = ease(18); k.nx += (g.nx - k.nx) * e; k.ny += (g.ny - k.ny) * e; k.nz += (g.nz - k.nz) * e; } else { const e = ease(1.6); k.nx += -k.nx * e; k.ny += (1 - k.ny) * e; k.nz += -k.nz * e; }
    if (g.kind !== k.kind && k.up) { if ((g.kind === "shallow" || g.kind === "deep") && k.kind !== "shallow" && k.kind !== "deep") say(k, "splash", { hard: sp / U }); k.kind = g.kind; say(k, "surface", { kind: g.kind }); } k.road = g.road; k.s = g.s; k.a = g.a; k.off = k.up && !g.road && g.kind !== "wood" && g.kind !== "stone";
    if (k.up && k.road) for (const p of PADS) if (p.road === k.road && Math.abs(k.a - p.a) < PAD[0] + 40 && Math.abs(k.road.gap(p.s, k.s)) < PAD[1]) { if (k.pad !== p) { k.pad = p; push(k, ...Q.pad, "pad"); k.v = Math.max(k.v, top0 * 0.9); } break; } else if (k.pad === p) k.pad = null;
    /* ---------- deep water, or stuck ---------- */
    if (k.y < SEA - 46) { k.wet += dt; k.v *= Math.exp(-2.2 * dt); if (k.wet > 0.7) rescue(k, world); } else k.wet = 0; k.stuck = gas > 0 && Math.abs(k.v) < 0.8 * U && k.up ? k.stuck + dt : 0; return k;
}
/** Karts against each other. */
export function meet(list) {
    const D = TUNE.size * 2; for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= D || Math.abs(a.y - b.y) > 70) continue; const nx = d > 1e-3 ? dx / d : 1, nz = d > 1e-3 ? dz / d : 0, wa = 1 / a.weight, wb = 1 / b.weight, over = D - d, sum = wa + wb; a.x -= (nx * over * wa) / sum; a.z -= (nz * over * wa) / sum; b.x += (nx * over * wb) / sum; b.z += (nz * over * wb) / sum;
        const va = [Math.sin(a.dir) * a.v, Math.cos(a.dir) * a.v], vb = [Math.sin(b.dir) * b.v, Math.cos(b.dir) * b.v], close = (va[0] - vb[0]) * nx + (va[1] - vb[1]) * nz; if (close <= 0) continue; const J = (1.35 * close) / sum;
        for (const [k, v, m, s] of [[a, va, wa, -1], [b, vb, wb, 1]]) { if (k.safe > 0) continue; v[0] += s * nx * J * m; v[1] += s * nz * J * m; const sp = Math.hypot(...v), f = v[0] * Math.sin(k.yaw) + v[1] * Math.cos(k.yaw) >= 0 ? 1 : -1; if (sp > 1) { k.dir = Math.atan2(v[0] * f, v[1] * f); k.v = sp * f; } if (close > 1.5 * U) k.ev.push({ t: "bump", hard: close / U, by: s < 0 ? b : a }); }
    }
}
/** Close behind another at speed: first the air goes quiet (k.towed 0 to 1), then a boost past them. */
export function tow(list, dt = DT) {
    const Q = TUNE.tow; for (const k of list) { let on = false; if (k.up && k.v > TUNE.top * 0.72 && k.boost <= 0) { const s = Math.sin(k.dir), c = Math.cos(k.dir); for (const o of list) { if (o === k || o.v < TUNE.top * 0.6) continue; const dx = o.x - k.x, dz = o.z - k.z, along = dx * s + dz * c, side = Math.abs(dx * c - dz * s); if (along > Q.near && along < Q.far && side < Q.wide && Math.abs(o.y - k.y) < 90) { on = true; break; } } } k.towed = clamp(k.towed + (on ? dt / Q.need : -dt * 1.6), 0, 1); if (k.towed >= 1) { k.towed = 0; push(k, ...Q.give, "tow"); } }
}
/** Everything about a kart that a picture between two steps needs: js/kartView.js draws mix(last, now). */
export const snap = (k, o = {}) => { o.x = k.x; o.y = k.y; o.z = k.z; o.yaw = k.yaw; o.nx = k.nx; o.ny = k.ny; o.nz = k.nz; o.steer = k.steer; o.slip = k.slip; return o; };
export const between = (a, b, u, o = {}) => { for (const q of ["x", "y", "z", "nx", "ny", "nz", "steer"]) o[q] = mix(a[q], b[q], u); o.yaw = a.yaw + wrap(b.yaw - a.yaw) * u; o.slip = a.slip + wrap(b.slip - a.slip) * u; return o; };
