/* ==========================================
   Anchor Board — Harbor Hoops: the game itself (Dec 26 2026). Players who run, dribble, cross over, spin, shoot, lay it up, dunk, guard, steal and block; a ball that really bounces off
   the ring and the glass; the computer's players; and the rules of each way to play. Pure: no page, no 3D, no network, and the same seed always plays the same, so the tests can run whole games.

   Some numbers and ideas (top speeds, how tight a perfect release is, how the ball meets the ring and the glass) follow "Vibe Basketball", MIT License, Copyright (c) 2026 mike007jd
   (github.com/mike007jd/vibebasketball); see tools/arena/run/SOURCES.md. The moves are recorded from real players: js/hoopsMoves.data.js.

   makeGame({ mode, seed, teams: [[{ nm, lk, skill }], [...]], walls, hoop, to }) -> G
     G.step(dt, input)   input for G.me: { x, z (which way, up to 1 long, in the world), run, shoot (held), cross, spin, steal, pass, jump }: the last five are true for one step
     G.players, G.ball, G.score, G.state: "walk" | "check" | "live" | "dead" | "over", G.events (taken with G.take()), G.meter, G.check(team) to start the next play, G.heat(n), G.side(team)
   modes: "walk" everyone on the floor, nothing counted; "one" and "two" (half court, first to `to`); "full" three on three, both hoops; "racks" the three point contest.
========================================== */
import { COURT, isThree, toRim, inside } from "./hoopsCourt.js?v=1";
import { makeAnim, ACTS } from "./hoopsAnim.js?v=1";
import { clip, rootAt } from "./hoopsMoves.js?v=1";
export const GRAV = 588;                                   // 9.8 m/s² at 60 units to a meter
const C = COURT, R = C.ball, STEP = 1 / 120, TAU = Math.PI * 2, WALK = 150, RUN = 268, SPRINT = 384, ACC = 1500, STOP = 2100, TURN = 2700;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (a) => a - Math.round(a / TAU) * TAU, ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const MODES = { walk: { n: 0, half: true }, one: { n: 1, half: true, to: 11 }, two: { n: 2, half: true, to: 15 }, full: { n: 3, half: false, to: 15 }, racks: { n: 1, half: true } };

export function makeGame(o = {}) {
    const mode = o.mode || "walk", M = MODES[mode], rand = rng(o.seed || 1), norm = () => (rand() + rand() + rand() + rand() - 2) * 0.86, players = [], score = [0, 0], events = [], walls = o.walls || [], hoopSide = o.hoop || -1;
    const say = (k, d) => events.push(Object.assign({ k }, d));
    const ball = { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, st: "loose", by: null, roll: 0, rx: 0, rz: 0, from: null, shot: null, air: null, last: null, pass: null, still: 0, hot: false };
    const G = { mode, half: M.half, players, ball, score, state: mode === "walk" ? "walk" : "check", events, me: null, meter: null, t: 0, to: o.to || M.to || 0, poss: 0, clear: true, heatOf: [0, 0], fire: [0, 0], stats: [], clock: 0, pace: 1, rival: 1 };
    const side = (t) => (mode === "walk" && G.me ? (G.me.z < 0 ? -1 : 1) : M.half ? hoopSide : t ? 1 : -1), rim = (s) => ({ x: 0, z: s * C.rimZ }); G.side = side;
    (o.teams || [[{ nm: "You" }], []]).forEach((l, team) => l.forEach((d, i) => { const p = { id: players.length, team, i, nm: d.nm, lk: d.lk, no: d.no, skill: d.skill == null ? 0.55 : d.skill, x: (team ? 60 : -60) + i * 70, z: 0, y: 0, vx: 0, vy: 0, vz: 0, ax: 0, az: 0, face: 0, hand: "r", ball: false, guard: false, act: null, wind: 1, lock: 0, spin: 0, anim: makeAnim(), brain: { t: rand(), go: null, mood: 0 }, cool: 0, pts: 0, made: 0, took: 0, pose: null }; players.push(p); })); G.me = players[0] || null; let ids = 0;
    const mates = (p) => players.filter((q) => q.team === p.team && q !== p), foes = (p) => players.filter((q) => q.team !== p.team), owner = () => ball.by;
    const act = (p, k, x) => { p.act = Object.assign({ k, t: 0, id: ++ids, secs: ACTS[k].secs }, x); return p.act; };
    const busy = (p) => p.act && !["cheer", "sad", "catch"].includes(p.act.k);

    /* ---------- the ball changes hands ---------- */
    function give(p, how) {
        players.forEach((q) => { q.ball = q === p; }); const was = ball.last; ball.by = p; ball.st = "hold"; ball.shot = null; ball.pass = null; ball.air = null; p.gather = false; p.drib = false; p.since = 0; ball.last = p; if (how) act(p, "catch");
        if (G.state === "live" && M.half && was && was.team !== p.team) { G.clear = false; } if (G.state === "live") { G.poss = p.team; if (was && was.team !== p.team && how) say(how === "steal" ? "steal" : "board", { p }); }
    }
    function free(vx, vy, vz) { const p = ball.by; if (p) { p.ball = false; ball.last = p; } ball.by = null; ball.st = "loose"; ball.air = null; ball.vx = vx; ball.vy = vy; ball.vz = vz; ball.still = 0; }

    /* ---------- shooting ---------- */
    /** How open: 0 nobody near, 1 a hand in the face. */
    function pressed(p) { const s = side(p.team), dx = -p.x, dz = s * C.rimZ - p.z, L = Math.hypot(dx, dz) || 1; let w = 0; for (const q of foes(p)) { const d = dist(p, q); if (d > 130) continue; const ahead = ((q.x - p.x) * dx + (q.z - p.z) * dz) / (L * (d || 1)); w = Math.max(w, clamp(1 - (d - 42) / 78, 0, 1) * (ahead > -0.2 ? 1 : 0.45) * (q.y > 14 || (q.act && q.act.k === "block") ? 1 : 0.55)); } return w; }
    /** How far off a perfect release may be and still be perfect, in seconds. */
    function window_(p, d, far) { const h = G.fire[p.team] > 0 ? 0.05 : G.heatOf[p.team] * 0.012; return Math.max(0.018, (p === G.me ? 0.052 : 0.03) + h - pressed(p) * 0.026 - clamp((d - 420) / 420, 0, 1) * 0.03 - (far ? 0.006 : 0)); }
    function shoot(p) {
        if (!p.ball || busy(p) || G.state === "dead") return; const s = side(p.team), d = toRim(p.x, p.z, s), v = Math.hypot(p.vx, p.vz), rx = -p.x, rz = s * C.rimZ - p.z, L = Math.hypot(rx, rz) || 1, to = v > 60 ? (p.vx * rx + p.vz * rz) / (v * L) : 0; if (M.half && !G.clear && mode !== "walk") { say("clearit", { p }); return; }
        const near = d < 330 && d > 40 && to > 0.35 && v > 120, open = pressed(p); p.left = false;
        if (near) { const dunk = d > 95 && v > 230 && (G.fire[p.team] > 0 || (open < 0.5 && rand() < (p === G.me ? 0.75 : p.skill * 0.6))), A = act(p, dunk ? "dunk" : "lay", { x0: p.x, z0: p.z, f0: p.face, lift: dunk ? 1 : 0.35 }); const want = dunk ? 21 : 34, ang = Math.atan2(-rx, -rz), aim = clamp(wrap(ang - (s > 0 ? Math.PI : 0)), -1.15, 1.15) + (s > 0 ? Math.PI : 0); A.x1 = Math.sin(aim) * want; A.z1 = s * C.rimZ + Math.cos(aim) * want; A.secs = ACTS[A.k].secs * clamp(d / 250, 0.8, 1.12); p.hand = p.x * s > 0 ? "l" : "r"; if (Math.abs(p.x) < 50) p.hand = "r"; A.off = ACTS[A.k].off; }
        else { const A = act(p, "shot", { fade: to < -0.3 && v > 120 ? 1 : 0 }); A.secs = ACTS.shot.secs * (p.since < 0.25 ? 0.9 : 1); A.off = ACTS.shot.off; A.vx = p.vx * 0.35; A.vz = p.vz * 0.35; }
        p.gather = true; p.drib = false; ball.air = null; const A = p.act; A.d = d; A.three = isThree(p.x, p.z, s); A.best = A.secs * A.off; A.win = window_(p, d, A.three); A.up = null; if (p === G.me) G.meter = { t: 0, best: A.best, win: A.win, let: null, kind: A.k, show: A.k === "shot" }; else A.up = A.best + norm() * (0.105 - p.skill * 0.075) * (1 + open * 0.8);
        if (A.k !== "shot") A.up = A.best; say("gather", { p, dunk: A.k === "dunk" });
    }
    function loose(p) {   // the ball leaves the shooter's hand
        const A = p.act, s = side(p.team), h = A.k === "shot" ? p.anim.hand(p, "r", 10) : p.anim.hand(p, p.hand, 10), press = pressed(p), err = (A.up == null ? A.best + 0.3 : A.up) - A.best, e = Math.abs(err); let green = false, make = false, early = err < 0; A.gone = true; p.took++; const pts = mode === "racks" ? (ball.money ? 2 : 1) : A.three ? 3 : 2;
        const blocker = foes(p).find((q) => (q.act && q.act.k === "block" && q.y > 12 && dist(p, q) < 74 + (A.k !== "shot" ? 14 : 0)) && rand() < (A.k === "dunk" ? 0.12 : 0.3 + q.skill * 0.35));
        p.ball = false; ball.by = null; ball.last = p; ball.x = h[0]; ball.y = Math.max(h[1], 60); ball.z = h[2]; ball.air = null;
        if (blocker && A.k !== "dunk" ? true : blocker) { const a = Math.atan2(ball.x - 0, ball.z - s * C.rimZ) + norm() * 0.7; ball.st = "loose"; ball.vx = Math.sin(a) * 210; ball.vz = Math.cos(a) * 210; ball.vy = 90; ball.still = 0; ball.shot = null; say("block", { p: blocker, on: p }); if (p === G.me && G.meter) G.meter.let = { err, green: false, blocked: true }; return; }
        if (A.k === "dunk") { make = true; green = true; } else if (A.k === "lay") make = rand() < clamp(0.94 - press * 0.42 + (p === G.me ? 0.04 : (p.skill - 0.7) * 0.3), 0.3, 0.98);
        else { green = e <= A.win; const base = clamp(0.8 - A.d * 0.00062, 0.24, 0.72) * (1 - press * 0.55) * (A.fade ? 0.86 : 1), k = e < 0.07 ? 0.8 : e < 0.13 ? 0.45 : e < 0.2 ? 0.16 : 0.03; make = green || rand() < base * k; }
        if (p === G.me && G.meter) G.meter.let = { err, green, early, press, d: A.d, k: A.k }; if (green && A.k === "shot") say("green", { p });
        ball.shot = { p, team: p.team, s, pts, make, green, d: A.d, three: A.three, hits: 0, k: A.k, over: false, in: false }; ball.st = "shot"; ball.hot = G.fire[p.team] > 0;
        if (A.k === "dunk") { ball.x = A.x1 * 0.2; ball.z = s * C.rimZ + (A.z1 - s * C.rimZ) * 0.2; ball.y = C.rimY + 9; ball.vx = 0; ball.vz = 0; ball.vy = -330; say("dunk", { p, s }); return; }
        let tx = 0, tz = s * C.rimZ; if (!make) { const far = A.k === "lay" ? 11 : clamp(12 + e * 40 + rand() * 7, 12, 25), a = A.k === "lay" ? rand() * TAU : Math.atan2(tx - ball.x, tz - ball.z) + (early ? Math.PI : 0) + norm() * 0.75; tx += Math.sin(a) * far; tz += Math.cos(a) * far; }
        /* a layup from the side goes off the glass */
        const bank = make && A.k === "lay" && Math.abs(ball.x) > 14, top = Math.max(ball.y, C.rimY) + (A.k === "lay" ? 20 : clamp(38 + A.d * 0.12, 50, 125)), vy = Math.sqrt(2 * GRAV * (top - ball.y)), t = vy / GRAV + Math.sqrt((2 * (top - C.rimY)) / GRAV); void bank; ball.vy = vy; ball.vx = (tx - ball.x) / t; ball.vz = (tz - ball.z) / t; ball.shot.t = t;
    }

    /* ---------- the ball on its own ---------- */
    function fly(ball, h) {
        const y0 = ball.y; ball.vy -= GRAV * h; ball.x += ball.vx * h; ball.y += ball.vy * h; ball.z += ball.vz * h; const sp = Math.hypot(ball.vx, ball.vz); ball.roll += ((ball.st === "shot" ? -7 : sp / R) * h) || 0; const S = ball.shot;
        if (S && S.make && !S.in && ball.vy < 0 && ball.y < C.rimY + 26 && ball.y > C.rimY - 4) { const q = clamp(h * 16, 0, 1); ball.x += (0 - ball.x) * q; ball.z += (S.s * C.rimZ - ball.z) * q; ball.vx *= 1 - q; ball.vz *= 1 - q; }   // a shot that was made doesn't fall out
        for (const s of M.half && mode !== "walk" ? [hoopSide] : [-1, 1]) {
            const cz = s * C.rimZ, dx = ball.x, dz = ball.z - cz, r = Math.hypot(dx, dz);
            if (Math.abs(ball.y - C.rimY) < 40 && r < C.rimR + 26 && !(S && S.make && S.s === s && !S.in)) {   // the ring: the nearest point of it
                const nx = r > 1e-4 ? dx / r : 1, nz = r > 1e-4 ? dz / r : 0, ex = dx - nx * C.rimR, ey = ball.y - C.rimY, ez = dz - nz * C.rimR, d = Math.hypot(ex, ey, ez), min = R + C.tube;
                if (d < min && d > 1e-5) { const a = ex / d, b = ey / d, c = ez / d; ball.x += a * (min - d); ball.y += b * (min - d); ball.z += c * (min - d); const vn = ball.vx * a + ball.vy * b + ball.vz * c; if (vn < 0) { const e = 0.56; ball.vx -= (1 + e) * vn * a; ball.vy -= (1 + e) * vn * b; ball.vz -= (1 + e) * vn * c; ball.vx += (rand() - 0.5) * 26; ball.vz += (rand() - 0.5) * 26; if (-vn > 26) say("rim", { s, hard: clamp(-vn / 330, 0.15, 1) }); if (S) S.hits++; } }
            }
            const fz = s * C.boardZ, deep = (ball.z - fz) * s; if (Math.abs(ball.x) < C.boardW + R * 0.6 && ball.y > C.boardLow - R * 0.5 && ball.y < C.boardHigh + R * 0.5 && deep > -R && deep < 10 && ball.vz * s > 0) { ball.z = fz - s * R; ball.vz *= -0.68; ball.vx *= 0.86; ball.vy *= 0.94; say("glass", { s, hard: clamp(Math.abs(ball.vz) / 300, 0.2, 1) }); }
            if (y0 >= C.rimY - 3 && ball.y < C.rimY - 3 && r < C.rimR - 2 && ball.vy < 0) {   // through the net
                const clean = !S || !S.hits; say("net", { s, clean, k: S && S.k }); ball.vx *= 0.25; ball.vz *= 0.25; ball.vy = Math.max(ball.vy * 0.45, -190); if (S && S.s === s && !S.in) { S.in = true; made(S, clean); } else if (mode === "walk" && ball.last) made({ p: ball.last, team: ball.last.team, pts: 2, s, k: "tip" }, clean); }
        }
        if (ball.y < R) { ball.y = R; if (ball.vy < -28) { say("bounce", { hard: clamp(-ball.vy / 420, 0.1, 1) }); ball.vy *= -0.74; ball.vx *= 0.93; ball.vz *= 0.93; } else { ball.vy = 0; const k = 1 - 1.1 * h; ball.vx *= k; ball.vz *= k; } if (S && !S.over) { S.over = true; if (!S.in) missed(S); } if (ball.st === "shot" || ball.st === "pass") { ball.st = "loose"; ball.pass = null; } }
        if (S && !S.over && !S.in && ball.vy < 0 && ball.y < C.rimY - 40) { S.over = true; missed(S); ball.st = "loose"; }
        const mx = C.W + 90, mz = C.L + 90; if (Math.abs(ball.x) > mx) { ball.x = Math.sign(ball.x) * mx; ball.vx *= -0.5; } if (Math.abs(ball.z) > mz) { ball.z = Math.sign(ball.z) * mz; ball.vz *= -0.5; }
        for (const w of walls) if (ball.y < 40 && ball.x > w[0] - R && ball.x < w[2] + R && ball.z > w[1] - R && ball.z < w[3] + R) { const l = ball.x - w[0] + R, rr = w[2] + R - ball.x, a = ball.z - w[1] + R, b = w[3] + R - ball.z, m = Math.min(l, rr, a, b); if (m === l) { ball.x = w[0] - R; ball.vx = -Math.abs(ball.vx) * 0.5; } else if (m === rr) { ball.x = w[2] + R; ball.vx = Math.abs(ball.vx) * 0.5; } else if (m === a) { ball.z = w[1] - R; ball.vz = -Math.abs(ball.vz) * 0.5; } else { ball.z = w[3] + R; ball.vz = Math.abs(ball.vz) * 0.5; } }
    }
    function made(S, clean) {
        S.p.made++; const n = S.pts; if (mode === "racks" && G.racks) G.racks.in++; if (G.state === "live" || mode === "racks") { score[S.team] += n; S.p.pts += n; } say("score", { p: S.p, team: S.team, n, clean, green: S.green, kind: S.k, d: S.d, three: S.three, s: S.s, fire: G.fire[S.team] > 0 }); if (mode === "walk" || mode === "racks") return; if (G.state !== "live") return;
        if (G.fire[S.team] > 0) G.fire[S.team]--; players.forEach((q) => { if (!busy(q) && (q.team === S.team || q === G.me)) act(q, q.team === S.team ? "cheer" : "sad", { n: q.id + score[0] }); }); G.wait = 1.7; G.state = "dead"; G.next = 1 - S.team; if (score[S.team] >= G.to) { G.state = "over"; G.won = S.team; say("over", { team: S.team }); }
    }
    function missed(S) { say("miss", { p: S.p, team: S.team }); if (S.p === G.me && rand() < 0.3 && !busy(S.p) && mode === "racks") act(S.p, "sad"); }

    /* ---------- a player who has the ball does something with it ---------- */
    function trick(p, k, ix, iz) {
        if (!p.ball || busy(p) || G.state === "dead" || !p.drib && k !== "spin" && Math.hypot(p.vx, p.vz) < 5 && false) return; const v = Math.hypot(p.vx, p.vz), s = side(p.team), to = Math.atan2(-p.x, s * C.rimZ - p.z), left = p.hand === "l"; ball.air = null; p.anim.air = 0; p.drib = true;
        const go = Math.hypot(ix, iz) > 0.3 ? Math.atan2(ix, iz) : v > 60 ? Math.atan2(p.vx, p.vz) : to;
        if (k === "spin") { const A = act(p, "spin", { way: go, left, r: [0, 0] }); p.face = go; A.keep = Math.max(v, 190); } else { const A = act(p, v < 120 && rand() < 0.45 ? "legs" : "cross", { left }); const out = p.hand === "r" ? 1 : -1, c = Math.cos(p.face), sn = Math.sin(p.face), n = v > 90 ? 150 : 205; A.px = c * out * n; A.pz = -sn * out * n; A.t0 = p.hand; }
        /* someone guarding too close, moving the wrong way, loses their feet */
        for (const q of foes(p)) { const d = dist(p, q); if (d > 125 || busy(q)) continue; const away = ((q.vx * (p.vx || 1) + q.vz * (p.vz || 1)) / ((Math.hypot(q.vx, q.vz) || 1) * (v || 1))); const luck = 0.1 + (1 - q.skill) * 0.3 + (G.fire[p.team] > 0 ? 0.2 : 0) + (d < 80 ? 0.14 : 0) + (away > 0.2 ? 0.1 : 0) - (p.lastTrick && G.t - p.lastTrick < 1.1 ? 0.16 : 0); if (rand() < luck) { const fall = rand() < 0.34; act(q, fall ? "fall" : "slip"); q.vx *= 0.3; q.vz *= 0.3; say("ankles", { p, on: q, fall }); } }
        p.lastTrick = G.t; say("move", { p, k });
    }
    function steal(p) {
        if (busy(p) || p.cool > 0) return; act(p, "steal"); p.cool = 0.75; const q = owner(); if (!q || q.team === p.team || dist(p, q) > 86) return; const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1, c = Math.cos(q.face), s = Math.sin(q.face), hx = (q.hand === "l" ? 1 : -1) * c, hz = (q.hand === "l" ? 1 : -1) * -s, open = (dx * hx + dz * hz) / d, front = (dx * s + dz * c) / d; if (q.act && ["shot", "lay", "dunk"].includes(q.act.k)) return;
        const luck = 0.1 + p.skill * 0.14 + (open > 0.3 ? 0.18 : 0) + (front > 0.2 ? 0.06 : -0.1) + (q.act && (q.act.k === "cross" || q.act.k === "legs") ? 0.2 : 0) - (q === G.me ? 0.1 : 0) - (G.fire[q.team] > 0 ? 0.1 : 0); if (rand() < luck) { free(-hx * 40 + dx * 1.2, 90, -hz * 40 + dz * 1.2); q.cool = 0.5; q.lock = 0.35; ball.last = p; ball.tip = p; say("poke", { p, on: q }); } else if (rand() < 0.4) p.lock = 0.3;
    }
    const jump = (p, k) => { if (busy(p) || p.y > 0) return; act(p, k); p.vy = 265; };
    function pass(p, to) { if (!p.ball || busy(p) || !to) return; act(p, "pass"); const h = p.anim.mid(p), d = Math.hypot(to.x - h[0], to.z - h[2]), t = clamp(d / 620, 0.14, 0.9), x = to.x + to.vx * t * 0.8, z = to.z + to.vz * t * 0.8; free((x - h[0]) / t, (78 - h[1]) / t + 0.5 * GRAV * t, (z - h[2]) / t); ball.x = h[0]; ball.y = h[1]; ball.z = h[2]; ball.st = "pass"; ball.pass = { to, from: p, t }; say("pass", { p, to }); }
    G.shoot = shoot; G.trick = trick; G.passTo = pass;

    /* ---------- the computer's players ---------- */
    function think(p, dt) {
        const b = p.brain, s = side(p.team), I = { x: 0, z: 0, run: false }; b.t -= dt; const q = owner(), aim = (x, z, fast, near = 12) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < near) return d; const k = clamp(d / 60, 0.25, 1); I.x = (dx / d) * k; I.z = (dz / d) * k; I.run = fast; return d; };
        if (G.state === "walk") return stroll(p, I, aim, dt); if (G.state === "check" || G.state === "over" || G.state === "dead") { if (p.spot && G.state !== "over") aim(p.spot[0], p.spot[1], true, 16); return I; }
        if (!q) {   // nobody has it
            if (ball.st === "pass" && ball.pass) { if (ball.pass.to === p) aim(ball.x + ball.vx * 0.15, ball.z + ball.vz * 0.15, true); else if (ball.pass.from.team !== p.team) cover(p, I, aim); return I; }
            const S = ball.shot; let x = ball.x, z = ball.z; if (S && !S.over) { const a = p.id * 2.1 + S.d; x = Math.sin(a) * 78; z = S.s * (C.rimZ - 70) + Math.cos(a) * 40; if (foes(p).length + mates(p).length > 2 && p.i > 1) { x *= 3; z = S.s * 380; } } else { const t = clamp(ball.y / 300, 0, 0.5); x += ball.vx * t; z += ball.vz * t; const best = players.filter((k) => k.team === p.team).sort((m, n) => dist(m, ball) - dist(n, ball))[0]; if (best !== p) { spread(p, I, aim, s); return I; } } aim(x, z, true, 6); if (ball.y > 105 && ball.y < 190 && ball.vy < 0 && dist(p, ball) < 60 && (!S || S.hits) && rand() < p.skill * 0.12) jump(p, "grab"); return I; }
        if (q === p) return attack(p, I, aim, s, dt); if (q.team === p.team) { spread(p, I, aim, s); return I; } cover(p, I, aim); return I;
    }
    /** Off the ball: a good place to stand, and now and then a cut to the hoop. */
    const SPOTS = [[-380, 700], [380, 700], [-330, 420], [330, 420], [0, 330], [-160, 620], [160, 620]];
    function spread(p, I, aim, s) { const b = p.brain; if (b.t <= 0 || !b.spot) { const taken = mates(p).map((q) => q.brain.spot || [q.x, s * q.z]), list = SPOTS.map((k) => ({ k, d: Math.min(400, ...taken.map((t) => Math.hypot(t[0] - k[0], t[1] - k[1]))) + rand() * 160 - Math.hypot(k[0] - p.x, k[1] - s * p.z) * 0.18 })).sort((m, n) => n.d - m.d); b.spot = rand() < 0.2 ? [clamp(-p.x * 0.3, -60, 60), 700] : list[0].k; b.t = 1.4 + rand() * 2.2; } aim(b.spot[0], s * b.spot[1], Math.abs(p.z - s * b.spot[1]) > 240, 20); }
    function cover(p, I, aim) {   // stay between your man and the hoop
        const q = owner(), mine = foes(p)[Math.min(p.i, foes(p).length - 1)] || q, m = q && foes(p).length === 1 ? q : mine; if (!m) return; const s = side(m.team), b = p.brain, on = m === q, d = toRim(m.x, m.z, s), dx = -m.x, dz = s * C.rimZ - m.z, L = Math.hypot(dx, dz) || 1; b.lag = b.lag || { x: m.x, z: m.z }; const k = 0.045 + p.skill * 0.05; b.lag.x += (m.x + m.vx * 0.16 - b.lag.x) * k; b.lag.z += (m.z + m.vz * 0.16 - b.lag.z) * k; const gap = on ? clamp(58 + (1 - p.skill) * 46 + (d > 520 ? 60 : 0), 50, 190) : clamp(L * 0.3, 60, 210); aim(b.lag.x + (dx / L) * gap, b.lag.z + (dz / L) * gap, dist(p, { x: b.lag.x, z: b.lag.z }) > 130 || d < 260, 7); p.guard = true;
        if (on && m.act && m.act.k === "shot" && !m.act.gone && dist(p, m) < 120 && m.act.t > m.act.best * (0.5 + (1 - p.skill) * 0.25) && !b.bit) { b.bit = m.act.id; if (rand() < 0.35 + p.skill * 0.5) jump(p, "block"); } else if (on && m.act && (m.act.k === "lay" || m.act.k === "dunk") && !m.act.gone && dist(p, m) < 110 && m.act.t > m.act.best * 0.55 && b.bit !== m.act.id) { b.bit = m.act.id; if (rand() < 0.2 + p.skill * 0.4) jump(p, "block"); } if (!m.act) b.bit = 0;
        if (on && !busy(p) && dist(p, m) < 72 && b.t <= 0) { b.t = 0.9 + rand() * 1.6; if (rand() < 0.16 + p.skill * 0.22) steal(p); }
    }
    function attack(p, I, aim, s, dt) {
        const b = p.brain, d = toRim(p.x, p.z, s), near = foes(p).reduce((m, q) => (!m || dist(p, q) < dist(p, m) ? q : m), null), gap = near ? dist(p, near) : 999, press = pressed(p); b.has = (b.has || 0) + dt; if (busy(p)) return I; if (p.since < 0.3) return I;
        if (M.half && !G.clear) { aim(p.x * 0.6, s * (C.rimZ - C.arc - 40), true, 10); return I; } if (!M.half && s * p.z < 60) { aim(p.x * 0.7, s * 330, true); if (near && gap < 90 && rand() < 0.012) trick(p, "cross", I.x, I.z); return I; }
        if (b.t <= 0) { const r = rand(), sk = p.skill; b.t = 0.35 + rand() * 0.7; const mate = mates(p).filter((q) => pressed(q) < 0.25 && dist(p, q) < 620).sort((m, n) => toRim(m.x, m.z, s) - toRim(n.x, n.z, s))[0]; b.go = mate && (r < 0.3 || (press > 0.6 && r < 0.6)) ? "pass" : press < 0.32 && d < C.arc + 60 && r < 0.3 + sk * 0.3 ? "shot" : b.has > 9 ? (d < 330 ? "shot" : "drive") : r < 0.62 ? "drive" : r < 0.8 ? "trick" : "size"; if (b.go === "pass") b.to = mate; b.way = rand() < 0.5 ? 1 : -1; if (b.has < 0.8 && b.go === "shot") b.go = "size"; }
        if (b.go === "pass" && b.to) { pass(p, b.to); b.go = "size"; } else if (b.go === "shot") { shoot(p); b.go = "size"; b.has = 0; }
        else if (b.go === "trick") { trick(p, d > 330 && rand() < 0.24 ? "spin" : "cross", -p.x / d, (s * C.rimZ - p.z) / d); b.go = "drive"; b.t = 0.8; }
        else if (b.go === "drive") { let tx = 0, tz = s * C.rimZ; if (near && gap < 110) { const ax = tx - p.x, az = tz - p.z, L = Math.hypot(ax, az) || 1; tx = p.x + (ax / L) * 120 + (-az / L) * b.way * 80; tz = p.z + (az / L) * 120 + (ax / L) * b.way * 80; if (gap < 78 && rand() < 0.02 + p.skill * 0.02) trick(p, d > 300 && rand() < 0.22 ? "spin" : "cross", ax / L, az / L); } aim(clamp(tx, -C.W + 40, C.W - 40), tz, true); if (d < 235 && Math.hypot(p.vx, p.vz) > 130) { shoot(p); b.has = 0; } else if (d < 90) { shoot(p); b.has = 0; } }
        else { const a = Math.sin(G.t * 1.3 + p.id) * 0.8; aim(p.x + a * 130, s * (C.rimZ - Math.max(300, d * 0.96)), false); } return I;
    }
    /** Nobody is keeping score: they shoot around, get their own ball, and watch. */
    function stroll(p, I, aim, dt) { const b = p.brain, home = p.home; if (!home) return I; if (p.toy) { const t = p.toy; void t; } b.wait = (b.wait || 0) - dt; if (b.wait > 0) return I; if (!b.spot) b.spot = [home[0] + (rand() - 0.5) * home[2], home[1] + (rand() - 0.5) * home[2]]; if (aim(b.spot[0], b.spot[1], false, 14) < 14) { b.spot = null; b.wait = 1.5 + rand() * 4; if (rand() < 0.4) act(p, "cheer", { n: Math.floor(rand() * 3) }); } return I; }

    /* ---------- one step ---------- */
    function move(p, I, h) {
        const A = p.act, s = side(p.team); p.cool = Math.max(0, p.cool - h); p.lock = Math.max(0, p.lock - h); p.since = (p.since || 0) + h; let mag = Math.hypot(I.x, I.z), ix = I.x, iz = I.z; if (mag > 1) { ix /= mag; iz /= mag; mag = 1; } const ox = p.vx, oz = p.vz; let top = mag < 0.5 ? WALK * Math.max(0.35, mag * 2) : I.run && p.wind > 0.05 ? SPRINT * (0.9 + p.wind * 0.1) : RUN; if (G.fire[p.team] > 0) top *= 1.06; if (p.ball) top *= 0.95; if (p.team === 1 && p !== G.me) top *= 0.9 + p.skill * 0.1; if (p.guard && !p.ball) top *= 0.97; if (p.lock > 0) top *= 0.35;
        const run = I.run && mag > 0.6 && Math.hypot(p.vx, p.vz) > 200; p.wind = clamp(p.wind + (run ? -0.085 : 0.16) * h, 0, 1); let wx = ix * (mag > 0.05 ? top : 0), wz = iz * (mag > 0.05 ? top : 0), rate = mag < 0.05 ? STOP : ox * wx + oz * wz < 0 ? TURN : ACC, steer = true;
        if (A) {
            A.t += h; const u = A.t / A.secs, D = ACTS[A.k];
            if (A.k === "cross" || A.k === "legs") { const k = Math.sin(clamp(u, 0, 1) * Math.PI); wx = wx * 0.55 + A.px * k; wz = wz * 0.55 + A.pz * k; rate = 3600; if (u >= D.back && !A.done) { A.done = true; p.hand = p.hand === "r" ? "l" : "r"; A.left = !A.left; } }
            else if (A.k === "spin") { const c = rootAt("spin", u, A.left), k = (A.keep / 250) * 1.0, sn = Math.sin(A.way), cs = Math.cos(A.way), x = c[0] * cs + c[1] * sn, z = -c[0] * sn + c[1] * cs, dx = (x - A.r[0]) * k, dz = (z - A.r[1]) * k; A.r = [x, z]; p.x += dx; p.z += dz; p.spin = c[2] * ease(u / 0.14); p.vx = Math.sin(A.way) * A.keep * 0.98; p.vz = Math.cos(A.way) * A.keep * 0.98; steer = false; p.face = A.way; }
            else if (A.k === "shot" || A.k === "set") { const k = clamp(1 - u * 2.4, 0, 1); wx = A.vx * k; wz = A.vz * k; rate = 2400; if (A.fade) { const f = u > 0.3 && u < 0.72 ? 1 : 0, L = toRim(p.x, p.z, s) || 1; wx += (p.x / L) * 95 * f; wz += ((p.z - s * C.rimZ) / L) * 95 * f; } }
            else if (A.k === "lay" || A.k === "dunk") { const e = clamp(u / A.off, 0, 1), k = e * (1.18 - 0.18 * e); if (!A.gone) { p.x = A.x0 + (A.x1 - A.x0) * k; p.z = A.z0 + (A.z1 - A.z0) * k; } else { const g = A.k === "dunk" ? 0.15 : 1; p.x += A.gx * g * h; p.z += A.gz * g * h; A.gx *= 1 - 2.2 * h; A.gz *= 1 - 2.2 * h; } const up = clamp((u - 0.36) / (A.off - 0.36), 0, 1), dn = clamp((u - (A.k === "dunk" ? 0.74 : A.off + 0.02)) / (A.k === "dunk" ? 0.16 : 0.2), 0, 1); p.y = A.lift * 38 * Math.sin(up * Math.PI * 0.5) * (1 - ease(dn)); p.vx = p.vz = 0; steer = false; }
            else if (A.k === "slip" || A.k === "fall") { wx = p.vx * 0.9; wz = p.vz * 0.9; rate = 700; } else if (A.k === "catch") { /* on the move */ } else if (A.k === "steal") { wx *= 0.7; wz *= 0.7; } else if ((A.k === "cheer" || A.k === "sad") && mag > 0.2) A.t = 99;
            if ((A.k === "shot" || A.k === "set" || A.k === "lay" || A.k === "dunk") && !A.gone && p.ball) { const when = Math.max(A.best, A.k === "shot" ? (A.up == null ? A.best + 0.24 : Math.min(A.up, A.best + 0.24)) : 0); if (A.t >= when) { if (A.k === "lay" || A.k === "dunk") { A.gx = ((A.x1 - A.x0) / A.best) * 0.7; A.gz = ((A.z1 - A.z0) / A.best) * 0.7; const L = Math.hypot(A.gx, A.gz) || 1; if (L > 260) { A.gx *= 260 / L; A.gz *= 260 / L; } } loose(p); } }
            if (A.t >= A.secs) { if (A.k === "spin") { p.face = wrap(A.way + (rootAt("spin", 1, A.left)[2] - (A.left ? -TAU : TAU))); p.spin = 0; } if (A.k === "lay" || A.k === "dunk") p.y = 0; p.act = null; }
        }
        if (p.vy || (p.y > 0 && !(p.act && (p.act.k === "lay" || p.act.k === "dunk")))) { p.y += p.vy * h; p.vy -= GRAV * 1.12 * h; if (p.y <= 0) { p.y = 0; p.vy = 0; } rate *= 0.12; }
        if (steer) { const dx = wx - p.vx, dz = wz - p.vz, d = Math.hypot(dx, dz), m = rate * h; if (d > m) { p.vx += (dx / d) * m; p.vz += (dz / d) * m; } else { p.vx = wx; p.vz = wz; } p.x += p.vx * h; p.z += p.vz * h; }
        const k = 1 - Math.exp(-9 * h); p.ax += ((p.vx - ox) / h - p.ax) * k; p.az += ((p.vz - oz) / h - p.az) * k;
        /* which way they face */
        const v = Math.hypot(p.vx, p.vz), q = owner(); let f = p.face, turn = 12; const hoop = Math.atan2(-p.x, s * C.rimZ - p.z);
        if (p.act && ["shot", "set"].includes(p.act.k)) { f = hoop; turn = 16; } else if (p.act && ["lay", "dunk"].includes(p.act.k)) { f = Math.atan2(-p.x, s * C.rimZ - p.z); if (p.act.gone) f = p.face; turn = 9; } else if (p.act && ["spin", "cross", "legs"].includes(p.act.k)) f = p.face; else if (p.guard && !p.ball && q && dist(p, q) < 420) f = Math.atan2(q.x - p.x, q.z - p.z); else if (v > 40) { f = Math.atan2(p.vx, p.vz); turn = 13; } else if (p.ball && (G.state !== "walk" || p.gather)) { f = hoop; turn = 7; } else if (p.look) f = p.look;
        p.face = wrap(p.face + wrap(f - p.face) * (1 - Math.exp(-turn * h)));
        /* the floor's edges and what stands on it */
        const X = p.ball && G.state !== "walk" ? C.W - 16 : C.apron.x - 24, Z = p.ball && G.state !== "walk" ? C.L - 16 : C.apron.z - 24, tun = Math.abs(p.x) < C.tunnel.w - 26 && p.z > Z - 4; p.x = clamp(p.x, tun && p.z > C.apron.z ? -C.tunnel.w + 26 : -X, tun && p.z > C.apron.z ? C.tunnel.w - 26 : X); p.z = clamp(p.z, -Z, tun && G.state === "walk" ? C.tunnel.to : Z); if (p.ball && !p.act && Math.abs(p.x) < C.boardW + 24 && Math.abs(p.z) > C.rimZ - 12 && G.state === "live") { if (Math.abs(p.z) > C.rimZ + 6 && Math.abs(p.x) > C.boardW - 10) p.x = Math.sign(p.x) * (C.boardW + 24); else p.z = Math.sign(p.z) * (C.rimZ - 12); } if (M.half && G.state === "live" && p.ball) p.z = s < 0 ? Math.min(p.z, 40) : Math.max(p.z, -40);
        for (const w of walls) if (p.x > w[0] - 22 && p.x < w[2] + 22 && p.z > w[1] - 22 && p.z < w[3] + 22) { const l = p.x - w[0] + 22, r = w[2] + 22 - p.x, a = p.z - w[1] + 22, b = w[3] + 22 - p.z, m = Math.min(l, r, a, b); if (m === l) p.x = w[0] - 22; else if (m === r) p.x = w[2] + 22; else { p.z = m === a ? w[1] - 22 : w[3] + 22; if (w[2] - w[0] < 160 && Math.abs(p.vz) > 20) p.x += (l < r ? -1 : 1) * Math.abs(p.vz) * h * 0.8; } }
    }
    function bump() { for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) { const p = players[i], q = players[j]; if (p.y > 30 || q.y > 30) continue; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1, m = p.team !== q.team ? 56 : 46; if (d >= m) continue; const k = (m - d) / d / 2, a = p.ball ? 0.8 : q.ball ? 1.2 : 1; p.x -= dx * k * a; p.z -= dz * k * a; q.x += dx * k * (2 - a); q.z += dz * k * (2 - a); if (p.team !== q.team) { const o_ = p.ball ? p : q.ball ? q : null; if (o_) { const g = o_ === p ? 1 : -1, into = ((o_.vx * dx + o_.vz * dz) * g) / d; if (into > 0) { o_.vx -= ((dx * g) / d) * into * 0.35; o_.vz -= ((dz * g) / d) * into * 0.35; } } } } }
    function ballStep(h) {
        const p = ball.by; if (p) { ball.shot = null; ball.hot = G.fire[p.team] > 0; return; } if (mode === "walk" && !ball.on) return; fly(ball, h); ball.still += h; const S = ball.shot, free_ = ball.st === "loose" || (ball.st === "shot" && S && S.over);
        if (ball.st === "pass" && ball.pass) { const q = ball.pass.to; ball.pass.t -= h; for (const f of foes(ball.pass.from)) if (dist(f, ball) < 40 && ball.y < 120 && ball.pass.t > 0.06 && rand() < 0.02 + f.skill * 0.03) { give(f, "steal"); return; } if (dist(q, ball) < 46 && ball.y < 150) { give(q, "catch"); q.drib = true; if (M.half) G.clear = true; return; } if (ball.pass.t < -0.4) { ball.st = "loose"; ball.pass = null; } }
        if (!free_ && !(S && S.hits && ball.vy < 0 && ball.y < C.rimY - 12 && !S.in)) return; if (S && S.in && mode !== "walk") return; let best = null, bd = 1e9; for (const q of players) { if (busy(q) && !["grab", "block", "steal"].includes(q.act.k)) continue; if (q.lock > 0 || (q.cool > 0.3 && ball.still < 0.4 && ball.last === q)) continue; const reach = 118 + q.y + (q.act && q.act.k === "grab" ? 26 : 0), d = dist(q, ball) - (ball.tip === q ? 24 : 0); if (ball.y < reach && d < 40 && d < bd) { bd = d; best = q; } } if (best && (ball.still > 0.12 || (S && S.over))) { ball.tip = null; give(best, "board"); best.drib = true; }
    }
    /** Put the ball where its owner's hands are, or on its way to the floor and back. */
    function hold(p, dt) {
        const A = p.act, a = p.anim; let q;
        if (ball.air) { const b = ball.air; b.t += dt; const u = b.t / b.secs, to = a.hand(p, b.to || p.hand, 9); if (u >= 1) { ball.air = null; } else { const e = ease(u), fl = 0.44, y = u < fl ? b.y0 + (R - b.y0) * (0.35 * (u / fl) + 0.65 * (u / fl) ** 2) : R + (to[1] - R) * (1 - (1 - (u - fl) / (1 - fl)) ** 1.8); q = [b.x0 + (to[0] - b.x0) * e + (b.wx || 0) * Math.sin(u * Math.PI), y, b.z0 + (to[2] - b.z0) * e + (b.wz || 0) * Math.sin(u * Math.PI)]; b.x0 += p.vx * dt * (1 - e); b.z0 += p.vz * dt * (1 - e); if (!b.hit && u > fl) { b.hit = true; say("dribble", { p }); } } }
        if (!q) { if (A && ACTS[A.k].let && !A.sent && A.t / A.secs >= ACTS[A.k].let) { A.sent = true; const h = a.hand(p, p.hand, 9), D = ACTS[A.k]; ball.air = { t: 0, secs: (D.back - D.let) * A.secs, x0: h[0], y0: h[1], z0: h[2], to: A.k === "spin" ? p.hand : p.hand === "r" ? "l" : "r" }; q = h; } else if (p.gather || (!p.drib && !A) || (A && ["catch", "pass"].includes(A.k) && !p.drib)) { q = A && (A.k === "lay" || A.k === "dunk") && A.t / A.secs > 0.34 ? a.hand(p, p.hand, 11) : a.mid(p); if (A && A.k === "shot" && A.t / A.secs > 0.3) { const r = a.hand(p, "r", 9), u = ease((A.t / A.secs - 0.3) / 0.12); q = q.map((v, i) => v + (r[i] - v) * u * 0.75); q[1] += 4 * u; } } else { q = a.hand(p, p.hand, 9); q[1] -= 3; } }
        const k = ball.air || p.y > 0 ? 1 : 1 - Math.exp(-34 * dt); ball.vx = (q[0] - ball.x) / dt; ball.vz = (q[2] - ball.z) / dt; ball.x += (q[0] - ball.x) * k; ball.y += (Math.max(R, q[1]) - ball.y) * k; ball.z += (q[2] - ball.z) * k; ball.roll += dt * 6;
    }
    const pushed = (p, secs) => { if (ball.by !== p || !p.drib || ball.air || p.gather) return; const h = p.anim.hand(p, p.hand, 9); ball.air = { t: 0, secs, x0: h[0], y0: h[1], z0: h[2], to: p.hand }; };

    /* ---------- between plays ---------- */
    /** Everyone to their places, the ball to this team at the top. */
    function check(team) {
        const s = side(team), top = M.half ? s * (C.rimZ - C.arc - 62) : -s * (C.L - 60), A = players.filter((p) => p.team === team), D = players.filter((p) => p.team !== team), spots = [[0, top], [-330, s * 430], [330, s * 430]]; G.poss = team; G.clear = true; players.forEach((p) => { p.act = null; p.spin = 0; p.y = 0; p.vy = 0; p.vx = p.vz = 0; p.lock = 0; p.gather = false; p.brain = { t: 0.4 + rand() * 0.5, has: 0 }; p.guard = p.team !== team; p.ball = false; p.wind = 1; });
        A.forEach((p, i) => { [p.x, p.z] = M.half ? spots[i] : [(i - (A.length - 1) / 2) * 150, top + s * (i ? 90 : 0)]; p.face = s < 0 ? Math.PI : 0; }); D.forEach((p, i) => { const a = A[Math.min(i, A.length - 1)]; if (M.half) { const dx = -a.x, dz = s * C.rimZ - a.z, L = Math.hypot(dx, dz); p.x = a.x + (dx / L) * 125; p.z = a.z + (dz / L) * 125; } else { p.x = (i - (D.length - 1) / 2) * 190; p.z = s * 160; } p.face = s < 0 ? 0 : Math.PI; }); ball.shot = null; ball.st = "hold"; ball.last = A[0]; give(A[0]); A[0].since = 0; const m = A[0]; m.anim.step(m, 0.001, watch(m)); const q = m.anim.mid(m); [ball.x, ball.y, ball.z] = q; G.state = "live"; G.meter = null; say("check", { team });
    }
    /* ---------- the three point contest: five racks round the line, five balls each. Balls in the air fly on their own while the next one is picked up ---------- */
    const more = G.more = []; const ANG = [-84, -42, 0, 42, 84];
    /** Rack i (0 to 4): walk to it with five balls. money: every ball on it is worth two. */
    G.rackAt = (i) => { const a = (ANG[i] * Math.PI) / 180, s = hoopSide, r = Math.abs(ANG[i]) > 80 ? C.corner + 16 : C.arc + 22; return Math.abs(ANG[i]) > 80 ? [Math.sign(ANG[i]) * r, s * (C.rimZ - 40)] : [Math.sin(a) * r, s * (C.rimZ - Math.cos(a) * r)]; };
    G.rack = (i, money) => { const p = G.me, [x, z] = G.rackAt(i); G.racks = { i, left: 5, money, wait: 0.45, in: 0 }; p.act = null; p.gather = false; p.ball = false; ball.by = null; ball.st = "none"; if (i === 0 || o.jump) { p.x = x; p.z = z; } p.to = [x, z]; p.face = Math.atan2(-x, hoopSide * C.rimZ - z); G.state = "live"; };
    function racking(h) {
        const K = G.racks, p = G.me; for (let i = more.length - 1; i >= 0; i--) { const b = more[i]; fly(b, h); b.age += h; if (b.age > 3.2) more.splice(i, 1); } if (!K) return;
        if (ball.st !== "none" && !ball.by && ball.shot) { more.push(Object.assign({}, ball, { age: 0 })); ball.shot = null; ball.st = "none"; K.wait = 0.34; K.left--; }
        if (ball.st === "none" && K.left > 0 && !(p.act && !p.act.gone) && Math.hypot(p.x - p.to[0], p.z - p.to[1]) < 14) { K.wait -= h; if (K.wait <= 0 && (!p.act || p.act.t / p.act.secs > 0.72)) { p.act = null; give(p); p.drib = false; p.gather = false; p.since = 0; ball.money = K.money || K.left === 1; const q = p.anim.mid(p); ball.x = q[0]; ball.y = q[1]; ball.z = q[2]; } } if (K.left === 0 && !more.length && !K.told) { K.told = true; say("rackdone", { i: K.i, in: K.in }); }
    }
    G.check = check; G.heat = (team, n) => { if (G.fire[team] > 0 && n > 0) return; G.heatOf[team] = clamp(G.heatOf[team] + n, 0, 3); if (G.heatOf[team] >= 3) { G.heatOf[team] = 0; G.fire[team] = 3; say("fire", { team }); } };
    /** A ball to play with on the open floor. */
    G.handBall = (p) => { ball.on = true; give(p); p.drib = true; }; G.dropBall = () => { if (ball.by) { ball.by.ball = false; ball.by.drib = false; } ball.by = null; ball.on = false; ball.shot = null; };
    const watch = (p) => { const q = owner(), s = side(p.team), S = ball.shot; return { drib: p.drib && !p.gather, push: pushed, look: S && !S.over ? [0, S.s * C.rimZ] : p.ball ? [0, s * C.rimZ] : q ? [q.x, q.z] : p.see || (ball.on || mode !== "walk" ? [ball.x, ball.z] : null), high: S && !S.over ? 0.35 : 0 }; };
    let left = 0; const NONE = { x: 0, z: 0 };
    G.step = (dt, input = NONE) => {
        dt = Math.min(0.05, dt); G.t += dt; const me = G.me; if (G.state === "dead") { G.wait -= dt; if (G.wait <= 0) { G.state = "check"; say("next", { team: G.next }); } }
        if (me && (G.state === "live" || G.state === "walk")) { if (me.ball) { if (input.shoot && !me.held && !busy(me)) { shoot(me); } if (input.cross) trick(me, "cross", input.x, input.z); if (input.spin) trick(me, "spin", input.x, input.z); if (input.pass) { const l = mates(me); if (l.length) pass(me, l.sort((a, b) => { const g = (q) => { const dx = q.x - me.x, dz = q.z - me.z, L = Math.hypot(dx, dz) || 1; return (dx * input.x + dz * input.z) / L - pressed(q) * 0.6; }; return g(b) - g(a); })[0]); } if (Math.hypot(input.x, input.z) > 0.1 && !me.gather) me.drib = true; }
            else { me.guard = G.state === "live" && G.poss !== me.team; if (input.steal || input.cross) steal(me); if ((input.jump || (input.shoot && !me.held)) && !busy(me)) jump(me, ball.shot || ball.st === "loose" ? "grab" : "block"); if (input.pass && ball.by && ball.by.team === me.team && ball.by !== me) { ball.by.brain.go = "pass"; ball.by.brain.to = me; ball.by.brain.t = 0.5; } }
            const A = me.act; if (A && A.k === "shot" && !A.gone) { if (!input.shoot && A.up == null) { A.up = A.t; if (A.t < 0.14 && me.ball) { A.k = "fake"; A.secs = ACTS.fake.secs; A.t = 0.08; A.id = ++ids; me.gather = true; G.meter = null; say("fake", { p: me }); const f = foes(me).find((q) => dist(q, me) < 110 && !busy(q)); if (f && rand() < 0.55 - f.skill * 0.3) jump(f, "block"); } } if (G.meter && G.meter.let == null) { G.meter.t = A.t; if (A.up != null && !G.meter.set) G.meter.set = A.up; } } me.held = !!input.shoot; if (A && A.k === "fake" && A.t + dt >= A.secs) { me.gather = false; me.drib = true; } }
        players.forEach((p) => { if (p !== me) { if (p.ball && p.since > 0.25 && !p.gather) p.drib = true; p.guard = false; p.in = think(p, dt); if (p.ball) p.guard = false; else if (G.state === "live" && owner() && owner().team !== p.team) p.guard = true; } }); let inp = me && (G.state === "live" || G.state === "walk") ? input : NONE; if (mode === "racks" && me) { const dx = me.to ? me.to[0] - me.x : 0, dz = me.to ? me.to[1] - me.z : 0, d = Math.hypot(dx, dz); inp = d > 10 && !me.act ? { x: (dx / d) * Math.min(1, d / 60), z: (dz / d) * Math.min(1, d / 60), run: d > 150 } : NONE; me.look = Math.atan2(-me.x, hoopSide * C.rimZ - me.z); }
        left += dt; let n = 0; while (left >= STEP && n++ < 8) { left -= STEP; players.forEach((p) => move(p, p === me ? inp : p.in || NONE, STEP)); if (players.length > 1) bump(); if (mode === "racks") racking(STEP); else ballStep(STEP); } if (n >= 8) left = 0;
        if (mode === "walk" && ball.on && !ball.by && me && (!ball.shot || ball.shot.over)) { ball.home = (ball.home || 0) + dt; const d = dist(me, ball); if (ball.home > 0.7 && !busy(me) && d < 60 && ball.y < 150) { ball.home = 0; give(me, "catch"); me.drib = true; } else if (ball.home > 1.1) { const t = clamp(d / 520, 0.35, 1.1); if (!ball.back) { ball.back = true; ball.vx = (me.x - ball.x) / t; ball.vz = (me.z - ball.z) / t; ball.vy = (80 - ball.y) / t + 0.5 * GRAV * t; ball.st = "loose"; ball.shot = null; } else if (ball.home > 1.1 + t + 0.25) { ball.back = false; ball.home = 0.9; } } } else if (ball.by) { ball.home = 0; ball.back = false; }
        players.forEach((p) => { p.pose = p.anim.step(p, dt, watch(p)); }); if (ball.by) hold(ball.by, dt); if (G.clear === false && ball.by && G.state === "live" && M.half && toRim(ball.by.x, ball.by.z, side(ball.by.team)) > C.arc + 6) { G.clear = true; say("cleared", { p: ball.by }); }
        if (G.meter && G.meter.let && !(me && me.act && me.act.k === "shot")) { G.meter.old = (G.meter.old || 0) + dt; if (G.meter.old > 0.9) G.meter = null; }
    };
    G.take = () => events.splice(0); G.pressed = pressed; G.busy = busy; G.act = act; void clip; void inside; return G;
}
