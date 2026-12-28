/* ==========================================
   Anchor Board — Paint Pier, the rules only (no page, no database). Dec 27 2026.
   A first-person paintball game. Aim, movement and reload timing decide who wins: paint goes exactly where the crosshair
   is (no random spread), it takes time to fly, so a moving player has to be led. Two hits (or one to the head) freeze a
   player. A right answer brings them back. Paint runs out, and only a right answer fills the tank, so nobody plays a whole
   game without answering.

   Three parts, all pure:
     the match      makeMatch(), step(m, dt, inputs): players, paint balls, hits, computer players
     the net forms  netOf(p) / netRead(p, s): what one Chromebook tells the others (js/paintNet.js)
     the score      fresh(), apply(), hide/show/pack: the same shape as js/wickCore.js, so js/soloGame.js asks the questions
                    and the teacher's Remote checks the same list with the same file.
   Every number that changes how it plays is in TUNE. Tested by tools/arena/paint.test.mjs.
========================================== */
import * as V from "./vaultCore.js?v=80";
import * as CK from "./choiceKey.js?v=1";
import { rnd } from "./arenaCore.js?v=9";
import { hide, show, pack, unpack } from "./wickCore.js?v=7";
export { hide, show, pack, unpack };

export const TUNE = {
    walk: 5.2, sprint: 7.6, duck: 2.6, accel: 62, airAccel: 14, gravity: 19, jump: 6.6,
    slideSpeed: 10, slideS: 0.6, slideRest: 0.8,
    mag: 10, tank: 30,                    // paint in the marker, and all of it (the marker's included). A right answer fills the tank
    fireS: 0.17, airFireS: 0.32,          // seconds between shots, on the ground and in the air
    speed: 46, drop: 3.2, range: 2.4,     // paint: metres a second, how fast it falls, seconds it flies
    reloadS: 1.5, sweetAt: 0.52, sweetTo: 0.70, jamS: 0.7,   // press reload again inside the gold part to finish at once; outside it costs jamS
    hp: 2, headDmg: 2, healS: 4,          // hits to freeze, what a head hit counts as, seconds until a splat wears off
    shieldS: 3, startS: 6,                 // seconds nobody can splat you: after coming back, and as a game starts
    kick: 0.0075, kickMore: 0.0035,       // each shot nudges the aim up; the more in a row, the more (a set pattern, not luck)
    r: 0.42, tall: 1.55, low: 1.02, eye: 1.36, eyeLow: 0.86, headBand: 0.3,
    tagPts: 100, rightPts: 100,
};
/** Computer players. react: seconds before they shoot at someone new. err: how far their aim wanders (radians). turn: how fast they turn. lead: how well they lead a runner (1 is perfect). far: metres they shoot from. */
export const SKILLS = {
    easy: { n: "Easy", react: 1.5, err: 0.17, turn: 2.2, lead: 0.15, strafe: 0.3, burst: 1, rest: 1.6, far: 15 },
    med: { n: "Medium", react: 0.75, err: 0.085, turn: 4, lead: 0.55, strafe: 0.7, burst: 2, rest: 0.8, far: 26 },
    hard: { n: "Hard", react: 0.32, err: 0.03, turn: 8, lead: 0.95, strafe: 1, burst: 4, rest: 0.4, far: 40 },
};
export const TEAMS = [{ n: "Sunset", c: "#FF8A2A" }, { n: "Lagoon", c: "#14C2A8" }];
export const FFA_COLORS = ["#FF8A2A", "#14C2A8", "#E8489B", "#8B5CF6", "#F7C531", "#59C83C", "#F25C54", "#2FA8F0"];
export const BOT_NAMES = ["Pebble", "Marlin", "Skipper", "Coral", "Barnacle", "Gull", "Kelp", "Sandy", "Finn", "Dune", "Reef", "Shelly"];
export const colorOf = (m, p) => (m.teams ? TEAMS[p.team].c : FFA_COLORS[p.team % FFA_COLORS.length]);

/* ======================= the yard ======================= */
export const W = 28, D = 19;   // half the width (x) and half the depth (z)
/* kind "box": x, z middle, hw, hd half sizes. kind "can": a round one, r. h: how high. up to about 1.1 can be jumped onto. look: how it is drawn. */
const box = (x0, x1, z0, z1, h, look, more) => ({ kind: "box", x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, h, look, ...more });
const can = (x, z, r, h, look) => ({ kind: "can", x, z, r, h, look });
/** A wall of a house: taller than anyone, so nobody sees or shoots over it. Doorways are the gaps between walls. */
const TALL = 3.2, T = 0.2, wall = (x0, x1, z0, z1, c) => box(x0 - T, x1 + T, z0 - T, z1 + T, TALL, "house", { c });
/* One half of the yard. Two houses with rooms to get into, tall stacks to break the long views, and low cover to jump. */
const HALF = [
    // the boathouse: two doors in the sides, one at the front, a crate inside
    wall(-17, -9, -15, -15, 0), wall(-17, -14.5, -7, -7, 0), wall(-11.5, -9, -7, -7, 0),
    wall(-17, -17, -15, -12.5, 0), wall(-17, -17, -9.5, -7, 0), wall(-9, -9, -15, -12.5, 0), wall(-9, -9, -9.5, -7, 0),
    box(-13.7, -12.3, -11.7, -10.3, 1.05, "cube"),
    // the bait shop: a front door and a side door
    wall(-12, -10.6, 7, 7, 1), wall(-7.4, -6, 7, 7, 1), wall(-12, -6, 13, 13, 1), wall(-12, -12, 7, 13, 1), wall(-6, -6, 7, 8.6, 1), wall(-6, -6, 11.4, 13, 1),
    // screens in front of home, so nobody is shot as they step out
    box(-21.4, -20.6, -6.5, -2.5, 2.6, "wall"), box(-21.4, -20.6, 3.5, 7.5, 2.6, "wall"),
    // the middle ground
    box(-7, -5.6, -5, -0.6, 2.6, "wall"), box(-15.6, -14.4, -0.5, 3.5, 1.05, "snake"), box(-12, -8.6, -2.6, -1.5, 1.05, "snake"),
    box(-23, -19, 12, 13.2, 1.05, "snake"), box(-22.5, -20.3, -13.6, -11.4, 2.4, "cube"), box(-18.4, -16.2, 8.6, 10.8, 2.4, "cube"),
    box(-3.7, -1.9, 2.4, 4.2, 0.75, "step"), box(-5, 1, -18, -15.8, 1.05, "deck"),
    can(-4, 8.4, 1.2, 1.1, "drum"), can(-14, 16, 1.35, 1, "drum"), can(-2.8, -11.5, 0.95, 2.5, "pin"), can(-17.5, -2.6, 0.95, 2.5, "pin"),
];
/** Both sides get the same cover, turned half way round, so neither has the better end. */
export const SOLIDS = [{ kind: "can", x: 0, z: 0, r: 1.5, h: 3.6, look: "light" }].concat(...HALF.map((s) => [s, { ...s, x: -s.x, z: -s.z }]));
/** Where the two houses stand, for their roofs (drawn only: the walls are what block). */
export const HOUSES = [{ x: -13, z: -11, hw: 4.2, hd: 4.2, c: 0 }, { x: -9, z: 10, hw: 3.2, hd: 3.2, c: 1 }].flatMap((h) => [h, { ...h, x: -h.x, z: -h.z }]);
const spot = (x, z) => ({ x, z });
export const BASES = [[spot(-25, -6), spot(-25, -2), spot(-25, 2), spot(-25, 6), spot(-24, -11), spot(-24, 11), spot(-23.5, 0), spot(-26, 0)], []];
BASES[1] = BASES[0].map((s) => spot(-s.x, -s.z));
export const SPOTS = [spot(-25, -16), spot(25, 16), spot(-25, 16), spot(25, -16), spot(0, -8), spot(0, 8), spot(-25, 0), spot(25, 0), spot(-15, -11), spot(15, 11), spot(-9, 10), spot(9, -10)];

const overlaps = (s, x, z, r) => (s.kind === "can" ? (x - s.x) ** 2 + (z - s.z) ** 2 < (s.r + r) ** 2 : Math.abs(x - s.x) < s.hw + r && Math.abs(z - s.z) < s.hd + r);
/** The floor under (x, z) for somebody whose feet are at y. */
export function floorAt(x, z, y) { let f = 0; for (const s of SOLIDS) if (s.h <= y + 0.28 && s.h > f && overlaps(s, x, z, TUNE.r * 0.6)) f = s.h; return f; }
/** Push a player out of whatever is taller than their feet, and keep them in the yard. */
function collide(p) {
    const r = TUNE.r;
    for (const s of SOLIDS) {
        if (p.y >= s.h - 0.28 || !overlaps(s, p.x, p.z, r)) continue;
        if (s.kind === "can") {
            const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz) || 0.001, k = (s.r + r) / d; p.x = s.x + dx * k; p.z = s.z + dz * k;
        } else {
            const px = s.hw + r - Math.abs(p.x - s.x), pz = s.hd + r - Math.abs(p.z - s.z);
            if (px < pz) { p.x += p.x < s.x ? -px : px; p.vx = 0; } else { p.z += p.z < s.z ? -pz : pz; p.vz = 0; }
        }
    }
    p.x = Math.max(-W + r, Math.min(W - r, p.x)); p.z = Math.max(-D + r, Math.min(D - r, p.z));
}
/** Where a straight piece of flight from a to b first meets the yard: { t (0 to 1), nx, ny, nz } or null. */
export function hitWorld(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az; let best = null;
    const take = (t, nx, ny, nz) => { if (t >= 0 && t <= 1 && (!best || t < best.t)) best = { t, nx, ny, nz }; };
    if (by < 0 && ay >= 0) take(ay / (ay - by), 0, 1, 0);
    if (bx > W) take((W - ax) / dx, -1, 0, 0); if (bx < -W) take((-W - ax) / dx, 1, 0, 0);
    if (bz > D) take((D - az) / dz, 0, 0, -1); if (bz < -D) take((-D - az) / dz, 0, 0, 1);
    for (const s of SOLIDS) {
        if (Math.min(ay, by) > s.h) continue;
        if (s.kind === "can") {
            const fx = ax - s.x, fz = az - s.z, A = dx * dx + dz * dz, B = 2 * (fx * dx + fz * dz), C = fx * fx + fz * fz - s.r * s.r, k = B * B - 4 * A * C;
            if (A > 0 && k >= 0) { const t = (-B - Math.sqrt(k)) / (2 * A); if (t >= 0 && t <= 1 && ay + dy * t <= s.h) take(t, (fx + dx * t) / s.r, 0, (fz + dz * t) / s.r); }
            if (dy < 0 && ay > s.h) { const t = (ay - s.h) / -dy; if (t <= 1 && (fx + dx * t) ** 2 + (fz + dz * t) ** 2 <= s.r * s.r) take(t, 0, 1, 0); }
        } else {
            let t0 = 0, t1 = 1, n = null;
            const slab = (o, d, lo, hi, nx, ny, nz) => {
                if (Math.abs(d) < 1e-9) return o >= lo && o <= hi;
                let a = (lo - o) / d, b = (hi - o) / d, sg = -1; if (a > b) { [a, b] = [b, a]; sg = 1; }
                if (a > t0) { t0 = a; n = [nx * sg, ny * sg, nz * sg]; } if (b < t1) t1 = b; return t0 <= t1;
            };
            if (slab(ax, dx, s.x - s.hw, s.x + s.hw, 1, 0, 0) && slab(ay, dy, 0, s.h, 0, 1, 0) && slab(az, dz, s.z - s.hd, s.z + s.hd, 0, 0, 1) && n) take(t0, n[0], n[1], n[2]);
        }
    }
    return best;
}
export const eyeOf = (p) => p.y + (p.low ? TUNE.eyeLow : TUNE.eye);
export const tallOf = (p) => (p.low ? TUNE.low : TUNE.tall);
/** Can one player see another's head or middle? */
export function sees(a, b) {
    const ay = eyeOf(a);
    return !hitWorld(a.x, ay, a.z, b.x, eyeOf(b), b.z) || !hitWorld(a.x, ay, a.z, b.x, b.y + tallOf(b) * 0.55, b.z);
}
export const dirOf = (yaw, pitch) => { const c = Math.cos(pitch); return [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c]; };
export const yawTo = (dx, dz) => Math.atan2(-dx, -dz);
const turnBy = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

/* ======================= the match ======================= */
export function makePlayer(o) {
    return Object.assign({
        id: "me", nm: "You", team: 0, own: true, bot: null, lk: "",
        x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, ground: true, low: false, sprint: false,
        slide: 0, slideRest: 0, sx: 0, sz: 0,
        hp: 0, healT: 0, frozen: false, frozenT: 0, shield: 0, busy: false,   // busy: answering for paint; safe and still
        mag: TUNE.mag, tank: TUNE.tank, fireT: 0, reload: null, heat: 0, heatT: 0, kp: 0, ky: 0,
        tags: 0, outs: 0, by: "", shots: 0, hits: 0, was: {},
    }, o);
}
/** o: { teams (true: two teams, false: everyone for themself), seed }. */
export function makeMatch(o = {}) {
    return { teams: o.teams !== false, t: 0, players: [], balls: [], events: [], r: (o.seed || 1) >>> 0, seq: 0, live: true };
}
export const enemies = (m, a, b) => a !== b && (!m.teams || a.team !== b.team);
export const byId = (m, id) => m.players.find((p) => p.id === id);
/** Where to come back: the place at home (or anywhere, free for all) farthest from anyone who could shoot them. */
export function spawn(m, p) {
    const list = m.teams ? BASES[p.team] : SPOTS; let best = list[0], far = -1;
    for (const s of list) {
        let near = 99; for (const q of m.players) if (q !== p && !q.frozen) near = Math.min(near, Math.hypot(q.x - s.x, q.z - s.z) * (enemies(m, p, q) ? 1 : 2.5));
        const k = Math.min(near, 30) + rnd(m) * 4; if (k > far) { far = k; best = s; }
    }
    p.x = best.x; p.z = best.z; p.y = 0; p.vx = p.vy = p.vz = 0; p.yaw = yawTo(-best.x, -best.z * 0.6); p.pitch = 0; p.ground = true; p.low = false; p.slide = 0;
}
export function addPlayer(m, o) { const p = makePlayer(o); m.players.push(p); spawn(m, p); p.shield = TUNE.startS; return p; }
export const paintLeft = (p) => p.tank;
export function refill(p) { p.tank = TUNE.tank; p.mag = TUNE.mag; p.reload = null; }
export function freeze(m, p, by, head) {
    if (p.frozen) return; p.frozen = true; p.frozenT = 0; p.hp = 0; p.outs++; p.by = by; p.reload = null; p.slide = 0; p.sprint = false; p.vx = p.vz = 0;
    m.events.push({ k: "tag", v: p.id, by, head: !!head });
}
/** Back in: somewhere safe, a full tank, and a short shield. */
export function thaw(m, p) { p.frozen = false; p.busy = false; p.hp = 0; refill(p); spawn(m, p); p.shield = TUNE.shieldS; m.events.push({ k: "thaw", v: p.id }); }
/** A hit on a player this Chromebook looks after. */
export function damage(m, p, by, dmg, head) {
    if (p.frozen || p.shield > 0 || p.busy) return false;
    p.hp += dmg; p.healT = TUNE.healS; m.events.push({ k: "hit", v: p.id, by, head: !!head });
    if (p.hp >= TUNE.hp) freeze(m, p, by, head);
    return true;
}
export function startReload(m, p) {
    if (p.reload || p.frozen || p.mag >= Math.min(TUNE.mag, p.tank) || p.tank <= 0) return false;
    p.reload = { t: 0, tried: false, extra: 0 }; m.events.push({ k: "reload", v: p.id }); return true;
}
/** Reload pressed again while reloading: inside the gold part it is done at once, outside it jams. One try. */
export function tapReload(m, p) {
    const r = p.reload; if (!r || r.tried) return; r.tried = true; const at = r.t / TUNE.reloadS;
    if (at >= TUNE.sweetAt && at <= TUNE.sweetTo) { finishReload(p); m.events.push({ k: "sweet", v: p.id }); } else { r.extra = TUNE.jamS; m.events.push({ k: "jam", v: p.id }); }
}
function finishReload(p) { p.mag = Math.min(TUNE.mag, p.tank); p.reload = null; }
function shoot(m, p) {
    p.fireT = p.ground ? TUNE.fireS : TUNE.airFireS; p.mag--; p.tank--; p.shots++; p.shield = 0;
    const yaw = p.yaw + p.ky, pitch = p.pitch + p.kp, [dx, dy, dz] = dirOf(yaw, pitch), y = eyeOf(p);
    m.balls.push({ n: ++m.seq, by: p.id, x: p.x, y, z: p.z, vx: dx * TUNE.speed, vy: dy * TUNE.speed, vz: dz * TUNE.speed, age: 0, live: true });
    m.events.push({ k: "fire", v: p.id, yaw, pitch, x: p.x, y, z: p.z });
    p.heat++; p.heatT = 0.26;
    const up = TUNE.kick + TUNE.kickMore * Math.min(p.heat - 1, 6), side = [0, 0, 1, 1, -1, -1][Math.floor(p.heat - 1) % 6] * 0.004; p.kp += up; p.ky += side;
    if (p.tank <= 0) m.events.push({ k: "dry", v: p.id }); else if (p.mag <= 0) startReload(m, p);
}
/** One player this Chromebook looks after, for one step. in: { mx, mz (right and forward, -1 to 1), jump, sprint, duck, fire, reload (pressed now), yaw, pitch } */
function drive(m, p, dt, k) {
    if (k.yaw != null) { p.yaw = k.yaw; p.pitch = Math.max(-1.35, Math.min(1.35, k.pitch)); }
    p.fireT = Math.max(0, p.fireT - dt); p.shield = Math.max(0, p.shield - dt); p.slideRest = Math.max(0, p.slideRest - dt);
    if (p.hp && (p.healT -= dt) <= 0) p.hp = 0;
    if ((p.heatT -= dt) <= 0) { p.heat = Math.max(0, p.heat - dt * 14); const s = Math.min(1, dt * 9); p.kp -= p.kp * s; p.ky -= p.ky * s; }
    if (p.frozen) { p.frozenT += dt; return; }
    if (p.busy) { p.vx = p.vz = 0; return; }
    const mx = Math.max(-1, Math.min(1, k.mx || 0)), mz = Math.max(-1, Math.min(1, k.mz || 0)), len = Math.hypot(mx, mz) || 1, moving = !!(mx || mz);
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw), wx = (rx * mx + fx * mz) / len, wz = (rz * mx + fz * mz) / len;
    const pressDuck = !!k.duck && !p.was.duck, pressJump = !!k.jump && !p.was.jump;
    if (pressDuck && p.sprint && p.ground && moving && !p.slideRest) { p.slide = TUNE.slideS; p.slideRest = TUNE.slideS + TUNE.slideRest; p.sx = wx; p.sz = wz; m.events.push({ k: "slide", v: p.id }); }
    if (p.slide > 0) p.slide -= dt;
    p.low = p.slide > 0 || (!!k.duck && p.ground);
    p.sprint = !!k.sprint && moving && mz > 0 && !p.low && !k.fire;
    let tx = 0, tz = 0;
    if (p.slide > 0) { const v = TUNE.walk + (TUNE.slideSpeed - TUNE.walk) * (p.slide / TUNE.slideS); tx = p.sx * v; tz = p.sz * v; }
    else if (moving) { const v = p.low ? TUNE.duck : p.sprint ? TUNE.sprint : TUNE.walk; tx = wx * v; tz = wz * v; }
    const a = (p.ground ? TUNE.accel : TUNE.airAccel) * dt, ex = tx - p.vx, ez = tz - p.vz, el = Math.hypot(ex, ez);
    if (el <= a) { p.vx = tx; p.vz = tz; } else { p.vx += (ex / el) * a; p.vz += (ez / el) * a; }
    if (pressJump && p.ground) { p.vy = TUNE.jump; p.ground = false; p.slide = 0; m.events.push({ k: "jump", v: p.id }); }
    p.vy -= TUNE.gravity * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; collide(p);
    const f = floorAt(p.x, p.z, p.y - p.vy * dt); if (p.y <= f) { p.y = f; p.vy = 0; p.ground = true; } else p.ground = false;
    if (p.reload) { p.reload.t += dt; if (p.reload.t >= TUNE.reloadS + p.reload.extra) { finishReload(p); m.events.push({ k: "ready", v: p.id }); } }
    if (k.reload) { if (p.reload) tapReload(m, p); else startReload(m, p); }
    if (k.fire && !p.sprint && !p.fireT && !p.reload) { if (p.mag > 0) shoot(m, p); else if (p.tank > 0) startReload(m, p); else if (!p.was.fire) { m.events.push({ k: "dry", v: p.id }); p.fireT = 0.4; } }
    p.was = { duck: !!k.duck, jump: !!k.jump, fire: !!k.fire };
}
function fly(m, dt) {
    for (const b of m.balls) {
        const ax = b.x, ay = b.y, az = b.z; b.vy -= TUNE.drop * dt; const bx = ax + b.vx * dt, by = ay + b.vy * dt, bz = az + b.vz * dt; b.age += dt;
        if (!Number.isFinite(bx + by + bz)) { b.live = false; continue; }   // paint with no place to be hits nobody
        const from = byId(m, b.by), wall = hitWorld(ax, ay, az, bx, by, bz); let t = wall ? wall.t : 1, who = null, head = false;
        for (const p of m.players) {
            if (p.id === b.by || p.frozen || (from && !enemies(m, from, p))) continue;
            const dx = bx - ax, dz = bz - az, fx = ax - p.x, fz = az - p.z, R = TUNE.r + 0.07, A = dx * dx + dz * dz, B = 2 * (fx * dx + fz * dz), C = fx * fx + fz * fz - R * R, k = B * B - 4 * A * C;
            if (A <= 0 || k < 0) continue;
            const s = (-B - Math.sqrt(k)) / (2 * A), e = (-B + Math.sqrt(k)) / (2 * A); if (e < 0 || s > t) continue;
            const at = Math.max(0, s), y = ay + (by - ay) * at; if (y < p.y || y > p.y + tallOf(p) + 0.08) continue;
            t = at; who = p; head = y > p.y + tallOf(p) - TUNE.headBand;
        }
        b.x = ax + (bx - ax) * t; b.y = ay + (by - ay) * t; b.z = az + (bz - az) * t;
        if (who) {
            b.live = false; m.events.push({ k: "splat", by: b.by, v: who.id, x: b.x, y: b.y, z: b.z, nx: 0, ny: 0, nz: 0 });
            if (from && from.own && !who.shield && !who.busy) {   // only the shooter's own Chromebook calls a hit, from what they saw
                from.hits++; const dmg = head ? TUNE.headDmg : 1; m.events.push({ k: "mark", v: who.id, by: b.by, head });
                if (who.own) damage(m, who, b.by, dmg, head); else m.events.push({ k: "claim", v: who.id, by: b.by, dmg, head });
            }
        } else if (wall) { b.live = false; m.events.push({ k: "splat", by: b.by, x: b.x, y: b.y, z: b.z, nx: wall.nx, ny: wall.ny, nz: wall.nz }); }
        else if (b.age > TUNE.range) b.live = false;
    }
    m.balls = m.balls.filter((b) => b.live);
}
/** One step of the whole match. inputs: { id: keys } for people. Computer players this Chromebook looks after drive themselves. */
export function step(m, dt, inputs = {}) {
    m.t += dt;
    if (!m.live) return;
    for (const p of m.players) {
        if (!p.own) continue;
        if (p.bot) drive(m, p, dt, think(m, p, dt)); else drive(m, p, dt, inputs[p.id] || {});
    }
    fly(m, dt);
}

/* ======================= computer players ======================= */
export function addBot(m, o) { return addPlayer(m, { ...o, bot: { skill: SKILLS[o.skill] || SKILLS.med, tid: "", seen: 0, look: 0, path: [], goal: null, side: 1, sideT: 0, ex: 0, ey: 0, wx: 0, wy: 0, errT: 0, burst: 0, restT: 0, stuck: 0, lx: 0, lz: 0, wait: 0, cover: null } }); }
const NW = W * 2, ND = D * 2;
let GRID = null;
const cellOf = (x, z) => Math.max(0, Math.min(ND - 1, Math.floor(z + D))) * NW + Math.max(0, Math.min(NW - 1, Math.floor(x + W)));
const midOf = (c) => ({ x: (c % NW) + 0.5 - W, z: Math.floor(c / NW) + 0.5 - D });
function grid() {
    if (!GRID) { GRID = new Uint8Array(NW * ND); for (let c = 0; c < GRID.length; c++) { const s = midOf(c); GRID[c] = SOLIDS.some((q) => overlaps(q, s.x, s.z, TUNE.r)) ? 1 : 0; } }
    return GRID;
}
/** The way round things, cell by cell (breadth first: the yard is small). */
export function route(ax, az, bx, bz) {
    const g = grid(), from = cellOf(ax, az), to = cellOf(bx, bz), back = new Int32Array(g.length).fill(-1), q = [to]; back[to] = to;
    for (let h = 0; h < q.length && back[from] < 0; h++) {
        const c = q[h], x = c % NW, z = Math.floor(c / NW);
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
            const X = x + dx, Z = z + dz, n = Z * NW + X; if ((!dx && !dz) || X < 0 || X >= NW || Z < 0 || Z >= ND || back[n] >= 0 || (g[n] && n !== from)) continue;
            if (dx && dz && (g[z * NW + X] || g[Z * NW + x])) continue;
            back[n] = c; q.push(n);
        }
    }
    const out = []; if (back[from] < 0) return out; for (let c = from; c !== to; c = back[c]) out.push(midOf(back[c])); return out;
}
function think(m, p, dt) {
    const B = p.bot, S = B.skill, k = { mx: 0, mz: 0, fire: false, yaw: p.yaw, pitch: p.pitch };
    if (p.frozen) { if (!B.wait) B.wait = 4.5 + rnd(m) * 5; if (p.frozenT >= B.wait) { B.wait = 0; B.tid = ""; B.path = []; thaw(m, p); k.yaw = p.yaw; } return k; }   // as long as a classmate takes to answer
    if (p.tank <= 0) { B.wait = B.wait || 4 + rnd(m) * 4; if ((B.wait -= dt) <= 0.01) { B.wait = 0; refill(p); } }
    let tgt = byId(m, B.tid);
    if ((B.look -= dt) <= 0) {
        B.look = 0.18;
        let best = null, near = 99;
        for (const q of m.players) {
            if (!enemies(m, p, q) || q.frozen || q.shield > 0 || q.busy) continue;
            const d = Math.hypot(q.x - p.x, q.z - p.z) - (q.id === B.tid ? 3 : 0), ahead = Math.abs(turnBy(p.yaw, yawTo(q.x - p.x, q.z - p.z))) < 1.9 || d < 7 || p.hp > 0;
            if (ahead && d < near && sees(p, q)) { near = d; best = q; }
        }
        if (best) { if (best.id !== B.tid) { B.tid = best.id; B.seen = 0; B.burst = 0; } tgt = best; B.see = true; B.last = { x: best.x, z: best.z }; } else B.see = false;
    }
    if (tgt && (tgt.frozen || tgt.busy)) { tgt = null; B.tid = ""; B.see = false; B.last = null; }
    if ((B.errT -= dt) <= 0) { B.errT = 0.25 + rnd(m) * 0.35; B.wx = (rnd(m) - 0.5) * 2 * S.err; B.wy = (rnd(m) - 0.5) * 1.3 * S.err; }
    B.ex += (B.wx - B.ex) * Math.min(1, dt * 6); B.ey += (B.wy - B.ey) * Math.min(1, dt * 6);
    let wantYaw = null, wantPitch = 0, goX = 0, goZ = 0;
    if (tgt && B.see) {
        B.seen += dt;
        const d = Math.hypot(tgt.x - p.x, tgt.z - p.z), T = (d / TUNE.speed) * S.lead, ax = tgt.x + tgt.vx * T, az = tgt.z + tgt.vz * T, ay = tgt.y + tallOf(tgt) * 0.5 + 0.5 * TUNE.drop * (d / TUNE.speed) ** 2;
        wantYaw = yawTo(ax - p.x, az - p.z) + B.ex; wantPitch = Math.atan2(ay - eyeOf(p), Math.hypot(ax - p.x, az - p.z)) + B.ey;
        if ((B.sideT -= dt) <= 0) { B.sideT = 0.35 + rnd(m) * 0.8; B.side = rnd(m) < 0.5 ? -1 : 1; if (rnd(m) < 0.18 * S.strafe && p.ground) k.jump = true; }
        const ux = (tgt.x - p.x) / (d || 1), uz = (tgt.z - p.z) / (d || 1), push = d > 13 ? 0.8 : d < 6 ? -0.8 : 0;
        goX = -uz * B.side * S.strafe + ux * push; goZ = ux * B.side * S.strafe + uz * push;
        k.duck = p.reload != null && rnd(m) < 0.5;
        if (B.restT > 0) B.restT -= dt;
        else if (B.seen >= S.react && Math.abs(turnBy(p.yaw, wantYaw)) < 0.12 && d < (S.far || 34)) { k.fire = true; if (p.shots !== B.shot) { B.shot = p.shots; if (++B.burst >= S.burst) { B.burst = 0; B.restT = S.rest * (0.6 + rnd(m) * 0.8); } } }
    } else {
        // go to where they were last seen, or go hunting
        if (B.last && Math.hypot(B.last.x - p.x, B.last.z - p.z) < 2) B.last = null;
        const stale = !B.goal || Math.hypot(B.goal.x - p.x, B.goal.z - p.z) < 1.5 || B.stuck > 0.6;
        if (stale || (B.last && B.goal !== B.last)) {
            const foes = m.players.filter((q) => enemies(m, p, q) && !q.frozen), f = foes.length ? foes[Math.floor(rnd(m) * foes.length)] : null;
            B.goal = B.last && B.stuck <= 0.6 ? B.last : f && rnd(m) < 0.75 ? { x: f.x + (rnd(m) - 0.5) * 8, z: f.z + (rnd(m) - 0.5) * 8 } : SPOTS[Math.floor(rnd(m) * SPOTS.length)];
            B.path = route(p.x, p.z, B.goal.x, B.goal.z); B.stuck = 0; if (!B.path.length) { B.goal = null; B.last = null; }
        }
        while (B.path.length && Math.hypot(B.path[0].x - p.x, B.path[0].z - p.z) < 0.7) B.path.shift();
        const n = B.path[0]; if (n) { goX = n.x - p.x; goZ = n.z - p.z; wantYaw = yawTo(goX, goZ); }
        if (p.mag < TUNE.mag * 0.5 && !p.reload) k.reload = true;
    }
    if (wantYaw != null) { const max = S.turn * dt, dy = turnBy(p.yaw, wantYaw), dp = wantPitch - p.pitch; k.yaw = p.yaw + Math.max(-max, Math.min(max, dy)); k.pitch = p.pitch + Math.max(-max, Math.min(max, dp)); }
    const l = Math.hypot(goX, goZ);
    if (l > 0.01) { const fx = -Math.sin(k.yaw), fz = -Math.cos(k.yaw), rx = Math.cos(k.yaw), rz = -Math.sin(k.yaw); k.mz = (goX * fx + goZ * fz) / l; k.mx = (goX * rx + goZ * rz) / l; }
    if ((B.stuckT = (B.stuckT || 0) + dt) > 0.5) { B.stuckT = 0; if (l > 0.01 && Math.hypot(p.x - B.lx, p.z - B.lz) < 0.6) { B.stuck += 0.5; B.side = -B.side; if (p.ground) k.jump = true; } else B.stuck = 0; B.lx = p.x; B.lz = p.z; }
    return k;
}

/* ======================= what travels between Chromebooks ======================= */
const n1 = (v) => Math.round(v * 100);
/** x, y, z, yaw, pitch (hundredths), flags (1 ducking, 2 frozen, 4 shield, 8 answering), times frozen, who froze them, hits on them now. */
export const netOf = (p) => [n1(p.x), n1(p.y), n1(p.z), n1(p.yaw), n1(p.pitch), (p.low ? 1 : 0) | (p.frozen ? 2 : 0) | (p.shield > 0 ? 4 : 0) | (p.busy ? 8 : 0), p.outs, p.by || "", p.hp].join(",");
export function netRead(s) {
    const a = String(s || "").split(","); if (a.length < 9) return null;
    const v = a.slice(0, 7).map(Number); if (!v.every(Number.isFinite) || Math.abs(v[0]) > W * 100 + 100 || Math.abs(v[2]) > D * 100 + 100) return null;
    return { x: v[0] / 100, y: v[1] / 100, z: v[2] / 100, yaw: v[3] / 100, pitch: v[4] / 100, low: !!(v[5] & 1), frozen: !!(v[5] & 2), shield: v[5] & 4 ? 0.2 : 0, busy: !!(v[5] & 8), outs: v[6], by: a[7], hp: +a[8] || 0 };
}

/* ======================= the score, saved the way js/wickCore.js does it ======================= */
export const LOOK_S = 8, COOL_S = 15, TEXT_MAX = 80, BACK = 3;
export const bonusOf = (st) => (st >= 3 ? 1 : 0);
const shuffled = (n, o) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd(o) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rngOf = (s) => ({ get r() { return s.r32; }, set r(v) { s.r32 = v; } });
function deal(s, last) { s.dk = shuffled(s.nq, rngOf(s)); if (s.dk.length > 1 && s.dk[0] === last) s.dk.push(s.dk.shift()); }
export function fresh(nq, seed) { const s = { nq, r32: seed >>> 0, sc: 0, tg: 0, od: 0, st: 0, best: 0, r: 0, n: 0, en: 0, dk: [] }; deal(s); return s; }
export const nowQ = (s) => s.dk[0];
/** The most tags the paint a student has been given could have made (two hits freeze, one to the head; a full tank to start, one per right answer). */
export const tagsBy = (s) => TUNE.tank * (1 + s.r);
/**
 * ["a", q, text]  an answer        ["t", n]  n players frozen since the last line        ["o", n]  frozen themself n times
 */
export function apply(s, ev, qs) {
    if (!Array.isArray(ev)) return null;
    const [k, x, y] = ev;
    if (k === "a") {
        const q = Number.isInteger(x) ? qs[x] : null; if (!q || x !== s.dk[0] || (y != null && typeof y === "object")) return null;
        const typed = CK.readText(String(y == null ? "" : y).slice(0, TEXT_MAX), q.ch), ok = V.checkAnswer(q, typed);
        s.en++; s.n++; s.dk.shift();
        if (ok) { s.r++; s.st++; s.best = Math.max(s.best, s.st); s.sc += TUNE.rightPts; } else { s.st = 0; s.dk.splice(Math.min(BACK, s.dk.length), 0, x); }
        if (!s.dk.length) deal(s, x);
        return { k, ok, q: x, typed, add: ok ? TUNE.rightPts : 0 };
    }
    if (k === "t" || k === "o") {
        if (!Number.isInteger(x) || x < 1 || x > 60 || (k === "t" && s.tg + x > tagsBy(s))) return null;
        s.en++; if (k === "t") { s.tg += x; s.sc += x * TUNE.tagPts; } else s.od += x;
        return { k, n: x };
    }
    return null;
}
/** The most answers a student can have given after this many seconds, and how many a save would bring them to (js/wickCore.js). */
export const answersBy = (secs) => 15 + Math.floor(Math.max(0, secs) / 2);
export const answersIn = (s, t) => { const u = unpack(t); return u ? s.n + u.list.slice(Math.max(0, s.en - u.from)).filter((e) => Array.isArray(e) && e[0] === "a").length : 0; };
/* the Remote asks every game these two; Paint Pier has no class goal */
export const goalFor = () => 0, litOf = () => 0;
/** The Remote: apply what s hasn't had yet. False when the list doesn't fit. */
export function catchUp(s, t, qs, each) {
    const u = unpack(t); if (!u || u.from > s.en || +t.n < s.en) return false;
    for (let i = s.en - u.from; i < u.list.length; i++) { const r = apply(s, u.list[i], qs); if (!r) return false; if (each) each(r); }
    return true;
}
