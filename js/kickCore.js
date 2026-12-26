/* ==========================================
   Anchor Board — the match itself (Dec 26 2026, Harbor Kickoff). Eddie: "I want the mechanics of the soccer that's played ... to feel like a real video game."
   Rules, ball, and everyone's mind: pass to feet, into space or over the top, power and placed shots, headers and first time finishes, standing and sliding tackles, four skill moves, keepers who set
   themselves, dive, hold on or push it away, teammates who offer, run in behind and mark, kickoffs, throws, corners, goal kicks, free kicks and penalties. Nothing here knows about the page or the picture.
   The numbers are in js/kickField.js, the shapes of everything are in tools/arena/kick/BUILD.md. The same seed plays the same match, so tools/arena/kick/core.test.mjs can play whole ones.

   makeGame({ mode, seed, teams, secs, gap, auto }) -> G     auto: nobody plays, the student's side thinks for itself too (tests, a match to watch)
     Offside, 11 v 11 only (Dec 26): judged the moment a mate kicks it, called when the player who was past the line plays it. G.off holds the last call until play goes on (tools/arena/kick/BUILD.md).
     G.step(dt, input)   G.take() -> what happened   G.go(team) the ball goes to that side and play goes on   G.heat(team, n) form
========================================== */
import { PITCH, ON, BALL, GRAV, PACE, ACTS, side, inBox } from "./kickField.js?v=1";
const STEP = 1 / 60, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = Math.hypot, wrap = (a) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2, lerp = (a, b, u) => a + (b - a) * u, smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
/* where each one belongs: how far up the pitch (-1 their own line, 1 the other side's) and how far across (-1..1). The first is the striker, the last the keeper */
const SHAPE = {
    five: [["fw", 0.42, 0], ["mf", 0.08, -0.74], ["mf", 0.08, 0.74], ["df", -0.52, 0], ["gk", -1, 0]],
    match: [["fw", 0.52, 0], ["fw", 0.42, -0.68], ["fw", 0.42, 0.68], ["mf", 0.02, -0.34], ["mf", -0.12, 0.02], ["mf", 0.04, 0.36], ["df", -0.42, -0.72], ["df", -0.52, -0.24], ["df", -0.52, 0.24], ["df", -0.42, 0.72], ["gk", -1, 0]],
};
/* how the ball slows: on the grass (a little always, more the faster), in the air, and off a bounce */
const ROLL = 58, DRAG = 0.4, AIR = 0.14, HOP = 0.56;
const FEET = { pass: 1, shot: 1, lob: 1, toss: 1, bowl: 1, punt: 1 }, DOWN = { slide: 1, fall: 1, dive: 1, stumble: 1 }, SKILLS = { step: 1, roll: 1, turn: 1, cut: 1 };

export function makeGame(o) {
    const mode = o.mode || "five", P = PITCH[ON[mode]], pens = mode === "pens", walk = mode === "walk", laws = mode === "match", secs = o.secs || 100, GW = P.goal.hw, GH = P.goal.h, small = P.k === "five", gap = Object.assign(small ? { min: 16, max: 29 } : { min: 22, max: 42 }, o.gap);   // gap: seconds of play between questions. Shorter on the small pitch: goals bring most of them there, and keepers let in fewer now
    let r32 = (o.seed || 1) >>> 0; const rand = () => { r32 = (r32 + 0x6d2b79f5) | 0; let t = Math.imul(r32 ^ (r32 >>> 15), 1 | r32); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, near0 = () => rand() + rand() - 1;   // near0: mostly close to 0, never past 1
    let events = [], owe = 0, actId = 0, kickId = 1, was = {}, path = [], pathAt = -1, since = 0, stateT = 0, flag = null, onLine = [0, 0], switchT = 9, still = null, after = 0, press = false, charge = null, plan = null;
    const say = (k, x) => { if (events.length < 400) events.push(Object.assign({ k }, x)); };

    /* ---------- the players ---------- */
    const list = (team) => (o.teams[team] || []).map((m, i, l) => { const shape = SHAPE[P.k], solo = l.length === 1, gk = walk ? team === 1 : i === l.length - 1, [role, u, w] = gk ? ["gk", -1, 0] : shape[Math.min(i, shape.length - 2)]; void solo; return { id: 0, team, nm: m.nm, lk: m.lk, no: m.no, gk, role, u, w, sk: clamp(m.skill == null ? 0.6 : m.skill, 0, 1), best: clamp(m.skill == null ? 0.6 : m.skill, 0, 1), x: 0, y: 0, z: 0, vx: 0, vz: 0, ax: 0, az: 0, face: team ? -Math.PI / 2 : Math.PI / 2, ball: false, act: null, look: null, tired: 0, jock: false, hands: false, lefty: (i * 7 + team * 3) % 5 === 2, off: 0, slow: 0, think: 0, tried: 0, cool: 0, spot: null, spotT: 0, run: null, runT: 1 + (i % 4), way: [0, 0], fast: false, mark: null, order: null, to: null, beat: 0, safe: 0, sly: false }; });
    const players = [...list(0), ...list(1)]; players.forEach((p, i) => (p.id = i)); const teamOf = [players.filter((p) => p.team === 0), players.filter((p) => p.team === 1)], keeperOf = teamOf.map((l) => l.find((p) => p.gk)), out = teamOf.map((l) => l.filter((p) => !p.gk));
    const b = { x: 0, y: BALL, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, by: null, held: false, hot: false, last: null, to: null, kind: "", age: 9, net: 0, id: 1, t: 0 };
    const G = { mode, pitch: P, players, ball: b, score: [0, 0], state: walk ? "live" : "set", why: pens ? "pen" : "kickoff", due: 0, spot: [0, 0], ask: false, me: players[0], next: null, t: 0, fire: [0, 0], heatOf: [0, 0], meter: null, aim: null, poss: 0, clock: { half: 1, left: secs, min: 0 }, pens: null, off: null, stat: { shots: [0, 0], on: [0, 0], pass: [0, 0], ok: [0, 0], won: [0, 0], time: [0, 0], off: [0, 0] } };
    const foes = (p) => teamOf[1 - p.team], mates = (p) => teamOf[p.team], D = (p, q) => hyp(p.x - q.x, p.z - q.z), ahead = (p, d) => [p.x + Math.sin(p.face) * d, p.z + Math.cos(p.face) * d], busy = (p) => !!p.act && !!(DOWN[p.act.k] || FEET[p.act.k]), free = (p) => !p.act || p.act.k === "trap" || p.act.k === "cheer" || p.act.k === "sad";
    const form = (t) => (G.fire[t] > 0 ? 1 : G.heatOf[t] * 0.22), isMe = (p) => p === G.me && !o.auto, nearest = (l, q, but) => { let m = null, d = 1e9; for (const p of l) { if (p === but) continue; const e = D(p, q); if (e < d) { d = e; m = p; } } return m; }, closeness = (p) => { let d = 1e9; for (const q of foes(p)) d = Math.min(d, D(p, q)); return d; };
    function act(p, k, x) { p.act = Object.assign({ k, t: 0, id: ++actId, secs: ACTS[k].secs, hit: ACTS[k].hit, left: p.lefty, high: 0, side: 1, pow: 0, n: 0, did: false, run: null }, x); return p.act; }
    function setMe(p) { if (!p || p === G.me) return; G.me = p; switchT = 0; charge = null; G.meter = null; p.order = null; say("switch", { p }); }

    /* ---------- the ball ---------- */
    /** One moment of a ball nobody has. */
    function fly(q, h) {
        if (q.y > BALL + 0.6 || q.vy > 40) { const k = 1 - AIR * h; q.vx *= k; q.vz *= k; if (q.spin) { const a = q.spin * h, c = Math.cos(a), s = Math.sin(a), x = q.vx; q.vx = x * c + q.vz * s; q.vz = -x * s + q.vz * c; q.spin *= 1 - 0.4 * h; } q.vy -= GRAV * h; }
        else { const v = hyp(q.vx, q.vz), d = (ROLL + DRAG * v) * h, k = v > d ? (v - d) / v : 0; q.vx *= k; q.vz *= k; q.vy = 0; q.y = BALL; q.spin = 0; }
        q.x += q.vx * h; q.y += q.vy * h; q.z += q.vz * h; let hop = 0; if (q.y < BALL) { q.y = BALL; if (q.vy < -75) { hop = -q.vy; q.vy *= -HOP; q.vx *= 0.88; q.vz *= 0.88; q.spin *= 0.5; } else q.vy = 0; } return hop;
    }
    const flip = (q, nx, nz, keep) => { const d = q.vx * nx + q.vz * nz; if (d >= 0) return 0; q.vx -= (1 + keep) * d * nx; q.vz -= (1 + keep) * d * nz; return -d; };
    /** The boards round the small pitch: how hard it hit them, or 0. */
    function boards(q) {
        if (!P.boards || q.y > 170) return 0; const cx = P.hx - P.r, cz = P.hz - P.r, sx = q.x < 0 ? -1 : 1, sz = q.z < 0 ? -1 : 1, ax = Math.abs(q.x), az = Math.abs(q.z);
        if (ax > cx && az > cz) { const dx = ax - cx, dz = az - cz, d = hyp(dx, dz), m = P.r - BALL; if (d > m) { const nx = (dx / d) * sx, nz = (dz / d) * sz; q.x -= nx * (d - m); q.z -= nz * (d - m); return flip(q, -nx, -nz, 0.62); } return 0; }
        if (az > P.hz - BALL) { q.z = sz * (P.hz - BALL); return flip(q, 0, -sz, 0.62); } if (ax > P.hx - BALL && az > GW) { if (ax > P.hx + 20) return 0; q.x = sx * (P.hx - BALL); return flip(q, -sx, 0, 0.62); } return 0;
    }
    /** The posts and the bar. */
    function posts(q) {
        const s = q.x < 0 ? -1 : 1, R = P.goal.post + BALL, dx = q.x - s * P.hx; if (Math.abs(dx) > R) return 0; for (const e of [-1, 1]) { const dz = q.z - e * (GW + P.goal.post), d = hyp(dx, dz); if (d < R && q.y < GH + R) { const n = d || 1; q.x += (dx / n) * (R - d); q.z += (dz / n) * (R - d); return flip(q, dx / n, dz / n, 0.7); } }
        const dy = q.y - (GH + P.goal.post), d = hyp(dx, dy); if (d < R && Math.abs(q.z) < GW + R) { const n = d || 1, nx = dx / n, ny = dy / n, v = q.vx * nx + q.vy * ny; q.x += nx * (R - d); q.y += ny * (R - d); if (v < 0) { q.vx -= 1.7 * v * nx; q.vy -= 1.7 * v * ny; return -v; } } return 0;
    }
    /** Where a ball nobody has is going, 20 times a second for two and a half seconds. */
    function look() { if (pathAt === tick && path.id === b.id) return path; const q = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, spin: b.spin }; path = [{ x: q.x, y: q.y, z: q.z, t: 0 }]; for (let i = 1; i <= 50; i++) { fly(q, 0.025); boards(q); fly(q, 0.025); boards(q); path.push({ x: q.x, y: q.y, z: q.z, t: i * 0.05 }); } path.id = b.id; pathAt = tick; return path; }
    let tick = 0;
    /** Where p gets to the ball first, and when. */
    function meet(p, v = PACE.sprint * 0.9) { const L = look(); for (let i = 0; i < L.length; i++) { const q = L[i]; if (q.y > 105) continue; const d = hyp(q.x - p.x, q.z - p.z) - 26; if (d <= v * q.t) return q; } const e = L[L.length - 1]; return { x: e.x, y: e.y, z: e.z, t: Math.max(2.6, (hyp(e.x - p.x, e.z - p.z) - 26) / v) }; }
    /** How hard to roll it so it gets d away still going at va. */
    function roll(d, va) { let v = va, x = 0; while (x < d) { v += (ROLL + DRAG * v) / 30; x += v / 30; } return v; }
    const lane = (x0, z0, x1, z1, l, v) => { const dx = x1 - x0, dz = z1 - z0, L = hyp(dx, dz) || 1; let m = 1e9; for (const q of l) { const t = clamp(((q.x - x0) * dx + (q.z - z0) * dz) / (L * L), 0.06, 1), d = hyp(q.x - x0 - dx * t, q.z - z0 - dz * t) - (t * L / v) * 190; if (d < m) m = d; } return m; };   // how far the nearest of them is from a ball rolled that way, with time to step across

    /* ---------- offside (11 v 11): the real rule ---------- */
    /** Where a player of this team must not be past when a mate kicks it: the second last of the other side (the keeper is usually the last), the ball, or halfway, whichever is furthest up. Seen from the side attacking. */
    function lineOf(team) { const s = side(team); let a = -1e9, c = -1e9; for (const q of teamOf[1 - team]) { const x = q.x * s; if (x > a) { c = a; a = x; } else if (x > c) c = x; } return Math.max(c, b.x * s, 0); }
    const exempt = (p) => !!still && still.p === p && (still.why === "throw" || still.why === "corner" || still.why === "goalkick"), LEVEL = 14, past = (p, m = LEVEL) => laws && p.x * side(p.team) > onLine[p.team] + m;   // level is on: only clearly past it counts
    /** A mate has just kicked it: who is offside now? Throw-ins, corners and goal kicks don't count. */
    function judge(p, kind) {
        flag = null; if (!laws || exempt(p)) return; const L = (onLine[p.team] = lineOf(p.team)); let l = null;
        for (const m of teamOf[p.team]) if (m !== p && past(m)) (l = l || []).push({ p: m, x: m.x, z: m.z }); if (l) flag = { team: p.team, by: p, mine: isMe(p), kind, x: L * side(p.team), l };
    }
    const offNow = (p) => !!flag && flag.team === p.team && flag.l.some((q) => q.p === p);
    /** They were past it, and now they are playing the ball: that is the moment it is called. */
    function called(p) { if (!offNow(p) || G.state !== "live") return false; const q = flag.l.find((r) => r.p === p), F = flag; stop("free", 1 - p.team, [clamp(b.x, -P.hx + 60, P.hx - 60), clamp(b.z, -P.hz + 50, P.hz - 50)], { team: p.team, p, by: F.by, mine: F.mine, kind: F.kind, x: F.x, at: [q.x, q.z] }); return true; }

    /* What is counted (G.stat) is what a person watching would count, because js/statMath.js asks students about it: a pass once the ball has left, complete when a mate gets it (a header on isn't one); a shot once it is struck, on goal at most once, and never for an own goal. */
    let passed = false, aimed = -1; const onGoal = (team) => { if (aimed === team) G.stat.on[team]++; aimed = -1; };
    /** p kicks (or heads or throws) it. */
    function send(p, kind, vx, vy, vz, x = {}) {
        judge(p, kind); passed = kind === "pass" || kind === "thru" || kind === "lob"; aimed = -1; if (!pens) { if (passed) G.stat.pass[p.team]++; else if (kind === "shot") { G.stat.shots[p.team]++; aimed = p.team; } }
        b.by = null; b.held = false; p.ball = false; p.hands = false; b.vx = vx; b.vy = vy; b.vz = vz; b.spin = x.spin || 0; b.last = p; b.to = x.to || null; b.kind = kind; b.age = 0; b.id = ++kickId; b.hot = !!x.hot; b.from = [b.x, b.z]; p.off = 0.3; p.order = null; G.poss = p.team;
        if (x.to) { x.to.run = null; x.to.spot = null; if (p.team === 0 && !walk && !o.auto) setMe(x.to); } if (still && still.p === p) { still = null; for (const q of players) q.to = null; }
    }
    function gain(p, how) {
        flag = null; const old = b.last, turn = !!old && old.team !== p.team && G.poss !== p.team; b.by = p; b.held = how === "hands"; p.ball = true; p.hands = b.held; if (passed && b.to && old && old.team === p.team && old !== p) G.stat.ok[p.team]++; passed = false; aimed = -1; b.last = p; b.to = null; b.vy = 0; b.spin = 0; b.hot = false; b.kind = ""; b.net = 0; b.id = ++kickId; p.hold = 0; p.think = p.gk ? 0 : 0.16 + (1 - p.sk) * 0.3; p.run = null; p.phase = 0; G.poss = p.team; if (turn) { G.stat.won[p.team]++; say("win", { p, from: old }); } if (p.team === 0 && !walk && !o.auto) setMe(p);
    }
    const drop = () => { if (b.by) { b.by.ball = b.by.hands = false; b.last = b.by; } b.by = null; b.held = false; };

    /* ---------- who to pass to ---------- */
    /** The mate that fits a way to go and a strength best. want: how far, or 0 for don't mind. */
    function pick(p, dx, dz, want, wide = 1.25) {
        const L = hyp(dx, dz) || 1, free_ = exempt(p); let best = null, bu = -1e9; for (const m of mates(p)) { if (m === p || (m.gk && p.x * side(p.team) > -P.hx * 0.2) || (m.act && DOWN[m.act.k])) continue; const mx = m.x + m.vx * 0.35 - p.x, mz = m.z + m.vz * 0.35 - p.z, d = hyp(mx, mz); if (d < 70) continue; const off = Math.acos(clamp((mx * dx + mz * dz) / (d * L), -1, 1)); if (off > wide) continue; const u = -off * 1.7 - Math.abs(d - want) / 1500 * (want ? 1 : 0) - (want ? 0 : d / 2600) + clamp(closeness(m), 0, 220) / 900 + clamp(lane(p.x, p.z, m.x, m.z, foes(p), 700), 0, 120) / 500 - (m.gk ? 0.5 : 0) - (laws && !free_ && past(m) ? 0.55 : 0); if (u > bu) { bu = u; best = m; } } return best;
    }
    /** Where to play it for m: to feet while they stand, ahead of them while they run, or well ahead (thru). */
    function lead(p, m, thru) {
        const s = side(m.team), v = hyp(m.vx, m.vz); if (!thru) { const d = D(p, m), t = d / 560; return [clamp(m.x + m.vx * t * 0.75, -P.hx + 40, P.hx - 40), clamp(m.z + m.vz * t * 0.75, -P.hz + 40, P.hz - 40)]; }
        let dx = s * 1.2 + (v > 60 ? m.vx / v : 0), dz = (v > 60 ? m.vz / v : 0) * 0.9 - clamp(m.z / P.hz, -1, 1) * 0.25; const l = hyp(dx, dz) || 1, far = small ? 260 : 420; return [clamp(m.x + (dx / l) * far, -P.hx + 90, P.hx - 90), clamp(m.z + (dz / l) * far, -P.hz + 50, P.hz - 50)];
    }
    /** How much a kick goes astray: skill, hurry, how far they had to turn, and form. */
    const wobble = (p, a) => { const c = closeness(p), turned = Math.abs(wrap(a - p.face)); return (0.012 + (1 - p.sk) * 0.05 + clamp((95 - c) / 95, 0, 1) * 0.045 + Math.max(0, turned - 1.1) * 0.05 + (hyp(p.vx, p.vz) > 360 ? 0.018 : 0)) * (1 - form(p.team) * 0.55) * (isMe(p) ? 0.7 : 1); };
    /** Kick now: the act starts, and the ball goes when the foot gets to it. f(p) sends it. */
    function kick(p, k, a, f, x) { const back = b.by === p && (Math.sin(p.face - 0) * 0, false); void back; const ld = b.by === p ? local(p, b.x, b.z)[0] : 0; act(p, k, Object.assign({ left: Math.abs(ld) > 9 ? ld > 0 : p.lefty, run: f, turn: a }, x)); p.jock = false; }
    const local = (p, x, z) => { const c = Math.cos(p.face), s = Math.sin(p.face), dx = x - p.x, dz = z - p.z; return [dx * c - dz * s, dx * s + dz * c]; };   // to their left, ahead

    function pass(p, dx, dz, v, x = {}) {
        const m = x.m || pick(p, dx, dz, v == null ? 0 : 200 + v * (small ? 900 : 1500)), thru = !!x.thru; let tx, tz, a; const gkHands = b.held && b.by === p; if (m) [tx, tz] = x.at || lead(p, m, thru); else { const l = hyp(dx, dz) || 1, d = 260 + (v || 0.3) * 700; tx = p.x + (dx / l) * d; tz = p.z + (dz / l) * d; } a = Math.atan2(tx - p.x, tz - p.z);
        const throwIn = still && still.why === "throw" && still.p === p, k = throwIn ? "toss" : gkHands ? "bowl" : "pass"; if (m && thru) { m.run = { x: tx, z: tz, t: 1.6 }; }
        kick(p, k, a, () => {
            if (m && !thru && !x.at) [tx, tz] = lead(p, m, false); const d = hyp(tx - b.x, tz - b.z), e = Math.atan2(tx - b.x, tz - b.z) + near0() * wobble(p, a) * (gkHands ? 0.4 : 1); let sp, vy = 0;
            if (k === "toss") { const t = clamp(d / 620, 0.35, 1.1); sp = d / t; vy = (BALL - b.y + 0.5 * GRAV * t * t) / t; } else { sp = clamp(roll(d, thru ? (small ? 190 : 230) : 330 + (v || 0) * 120), 330, 1180); if (d > 900 || (m && lane(b.x, b.z, tx, tz, foes(p), sp) < 20 && d > 420)) vy = clamp(d / 9, 60, 190); } if (vy > 60 && k !== "toss") sp *= 0.93;
            send(p, thru ? "thru" : "pass", Math.sin(e) * sp, vy, Math.cos(e) * sp, { to: m }); say("pass", { p, pow: clamp(sp / 1180, 0, 1), to: m }); if (thru && m) m.run = { x: tx, z: tz, t: 1.8 };
        }); return true;
    }
    /** Over the top: a cross if they are out wide near the end, a long ball or a chip otherwise. */
    function lob(p, dx, dz, v, x = {}) {
        const s = side(p.team), wide = Math.abs(p.z) > P.hz * 0.42 && p.x * s > P.hx * (small ? 0.35 : 0.52), corner = still && still.why === "corner" && still.p === p, L = hyp(dx, dz) || 1; let m = x.m || null, tx, tz, up = 0;
        if (!m && (wide || corner)) { let bu = -1e9; for (const q of mates(p)) { if (q === p || q.gk || q.x * s < P.hx * 0.5 || (laws && !corner && past(q))) continue; const u = -Math.abs(q.z) / 700 - Math.abs(q.x * s - (P.hx - (small ? 170 : 420))) / 700 + clamp(closeness(q), 0, 160) / 400 + (((q.x - p.x) * dx + (q.z - p.z) * dz) / (L * (D(p, q) || 1))) * 0.4; if (u > bu) { bu = u; m = q; } } if (m) { tx = m.x + m.vx * 0.5; tz = m.z + m.vz * 0.5; up = 142; } else { tx = s * (P.hx - (small ? 190 : 480)); tz = (0.2 + v * 0.8) * -Math.sign(p.z) * GW * 0.6; up = 120; } }
        else { const d0 = small ? 320 + v * 900 : 460 + v * 1900; m = m || pick(p, dx, dz, d0, 0.7); if (m) [tx, tz] = lead(p, m, false); else { tx = p.x + (dx / L) * d0; tz = p.z + (dz / L) * d0; } up = 20; }
        tx = clamp(tx, -P.hx + 50, P.hx - 50); tz = clamp(tz, -P.hz + 40, P.hz - 40); const a = Math.atan2(tx - p.x, tz - p.z), hands = b.held && b.by === p, throwIn = still && still.why === "throw" && still.p === p;
        kick(p, throwIn ? "toss" : hands ? "punt" : "lob", a, () => { const d = hyp(tx - b.x, tz - b.z), e = Math.atan2(tx - b.x, tz - b.z) + near0() * wobble(p, a) * 1.3, t = throwIn ? clamp(d / 640, 0.4, 1.3) : clamp(0.62 + d / 1750, 0.7, 1.9), k = 1 + (AIR * t) / 2, sp = (d / t) * k; send(p, "lob", Math.sin(e) * sp, (up - b.y + 0.5 * GRAV * t * t) / t, Math.cos(e) * sp, { to: m }); say("lob", { p, pow: v, to: m }); }, { pow: v }); return true;
    }
    /** At goal. sx, sz: the way they push, v: how long they held it, 0 to 1. */
    function shoot(p, sx, sz, v, x = {}) {
        const s = side(p.team), gx = s * P.hx, k = keeperOf[1 - p.team], kz = pens ? 0 : k ? k.z : 0, kind = x.head ? "head" : "shot"; let az; const L = hyp(sx, sz);
        if (x.az != null) az = x.az; else if (L > 0.3 && Math.abs(sz) > 0.28) az = Math.sign(sz) * GW * (0.5 + 0.36 * Math.min(1, Math.abs(sz) * 1.2)); else { const lo = -GW - kz, hi = GW - kz; void lo; void hi; az = kz > 12 ? -GW * 0.66 : kz < -12 ? GW * 0.66 : (p.z > 0 ? -1 : 1) * GW * 0.62; }
        const a = Math.atan2(gx - p.x, az - p.z);
        kick(p, kind, a, () => {
            const d = hyp(gx - b.x, az - b.z), f = form(p.team), far = clamp((d - 500) / (small ? 900 : 1500), 0, 1), err = wobble(p, a) * (1 + far * 0.6) * (x.first ? 1.35 : 1) * (x.head ? 1.3 : 1); let sp = x.head ? 640 + 240 * v : (780 + 860 * Math.pow(v, 0.8)) * (0.94 + p.sk * 0.08 + f * 0.05), ty = x.ay != null ? x.ay : 14 + Math.pow(v, 1.5) * GH * 0.98; if (x.head) ty = 30 + 60 * rand();
            const over = Math.max(0, v - 0.86) * 3.2 * (1 - f * 0.6); ty += (over * 70 + near0() * err * d * 0.55); let e = Math.atan2(gx - b.x, az - b.z); e += near0() * err; const t = (d / sp) * (1 + (AIR * d) / sp / 2), curl = !x.head && d > 420 && v < 0.82 ? clamp(d / 1500, 0.2, 0.6) * 0.16 * (az > b.z ? 1 : -1) * s : 0; e -= (curl * t) / 2;   // a placed shot from outside bends back in
            const hot = sp > 1280 || G.fire[p.team] > 0; send(p, "shot", Math.sin(e) * sp * (1 + AIR * t * 0.4), (Math.max(ty, BALL) - b.y + 0.5 * GRAV * t * t) / t, Math.cos(e) * sp * (1 + AIR * t * 0.4), { spin: curl, hot }); say(kind === "head" ? "head" : "shot", { p, pow: v, d }); if (Math.abs(az) < GW && ty < GH + 10) { /* on its way */ }
        }, Object.assign({ pow: v, high: x.head ? 1 : clamp((b.y - 20) / 100, 0, 1) }, x.head ? { hit: ACTS.head.hit } : {})); return true;
    }
    /** Get it out of here. */
    const clear = (p) => { const s = side(p.team); return lob(p, s, (p.z > 0 ? 0.5 : -0.5), small ? 0.6 : 0.55); };

    /* ---------- skill moves: which one depends on the way they push ---------- */
    function skill(p, dx, dz) {
        if (p.cool > 0 || !free(p)) return; const L = hyp(dx, dz), a = L > 0.25 ? wrap(Math.atan2(dx, dz) - p.face) : 0, v = hyp(p.vx, p.vz), k = Math.abs(a) > 2.2 ? "turn" : Math.abs(a) > 0.75 ? (v > 300 ? "cut" : "roll") : "step", sd = a >= 0 ? 1 : -1; p.cool = 0.75; const A = act(p, k, { side: k === "step" ? (rand() < 0.5 ? -1 : 1) : sd, left: sd > 0 }); p.safe = 0.42; A.f0 = p.face; A.v0 = Math.max(150, v); A.go = k === "step" ? p.face : p.face + a; say("skill", { p, n: ["step", "roll", "turn", "cut"].indexOf(k) });
        for (const q of foes(p)) { const d = D(p, q); if (d > 150 || q.gk || q.act) continue; const luck = 0.3 + (1 - q.sk) * 0.4 + form(p.team) * 0.2 + (d < 95 ? 0.15 : 0) - (p.lastSkill && G.t - p.lastSkill < 1.6 ? 0.25 : 0); if (rand() < luck) { q.beat = 0.55 + rand() * 0.3; if (rand() < 0.3) act(q, "stumble"); say("beat", { p, q }); } } p.lastSkill = G.t;
    }

    /* ---------- winning it back ---------- */
    function tackle(p) { if (!free(p) || p.cool > 0) return; const q = b.by; act(p, "tackle", { turn: Math.atan2(b.x - p.x, b.z - p.z), left: local(p, b.x, b.z)[0] > 0, run: () => { const [fx, fz] = ahead(p, 26), d = hyp(b.x - fx, b.z - fz), t = b.by; p.cool = 0.35; if (!t || t.team === p.team || b.held) { if (!t && d < 56 && b.y < 60) { gain(p); say("tackle", { p, won: true }); } else say("tackle", { p, won: false }); return; } if (d > 50) { p.slow = 0.35; say("tackle", { p, won: false }); return; }
        const back = local(t, p.x, p.z)[1] < -8, luck = clamp(0.56 + (p.sk - t.sk) * 0.45 - (back ? 0.3 : 0) - (t.safe > 0 ? 0.5 : 0) + clamp(hyp(b.x - t.x, b.z - t.z) - 26, 0, 50) / 130 + (form(p.team) - form(t.team)) * 0.14 + (isMe(p) ? 0.14 : 0), 0.06, 0.94); if (rand() < luck) { drop(); t.off = 0.5; t.slow = 0.35; if (rand() < 0.35) act(t, "stumble"); const f = Math.atan2(b.x - p.x, b.z - p.z); if (rand() < 0.7) gain(p); else { flag = null; b.vx = Math.sin(f) * 260; b.vz = Math.cos(f) * 260; b.vy = 0; b.last = p; b.to = null; b.id = ++kickId; b.age = 0; b.kind = ""; } say("tackle", { p, won: true }); } else { p.slow = 0.5; say("tackle", { p, won: false }); if (back && rand() < 0.16) foul(p, t); } } }); void q; }
    function slide(p) { if (!free(p) || p.cool > 0) return; const A = act(p, "slide", { left: rand() < 0.5 }); A.go = p.face; A.v0 = clamp(hyp(p.vx, p.vz) + 120, 400, 540); p.cool = 1.2; }
    function sliding(p, A) {   // while they are down there
        if (A.t > 0.08 && A.t < 0.62 && !A.did) { const [fx, fz] = ahead(p, 40), t = b.by; if (!b.held && b.y < 42 && hyp(b.x - fx, b.z - fz) < 42 && (!t || t.team !== p.team) && !(t && t.safe > 0 && rand() < 0.5)) { A.did = true; if (t) { drop(); t.off = 0.6; if (rand() < 0.5) act(t, "stumble"); } flag = null; const f = p.face + near0() * 0.7; b.vx = Math.sin(f) * 430; b.vz = Math.cos(f) * 430; b.vy = 40; b.last = p; b.to = null; b.kind = ""; b.id = ++kickId; b.age = 0; p.off = 0.5; G.poss = p.team; if (t) { G.stat.won[p.team]++; say("win", { p, from: t }); } say("slide", { p, won: true }); return; }
            for (const q of foes(p)) { if (q.act && DOWN[q.act.k]) continue; if (hyp(q.x - fx, q.z - fz) < 27) { A.did = true; const back = local(q, p.x, p.z)[1] < -6; if (b.by === q) { drop(); b.vx = q.vx * 0.6; b.vz = q.vz * 0.6; } act(q, "fall"); q.vx *= 0.4; q.vz *= 0.4; say("slide", { p, won: false }); if (rand() < (back ? 0.9 : 0.6)) foul(p, q); return; } } }
    }
    function foul(p, on) { if (walk || pens || G.state !== "live") return; say("foul", { p, on }); if (!on.act) act(on, "fall"); const s = side(on.team), box = inBox(P, on.x, on.z, s); if (box) stop("pen", on.team, [s * (P.hx - P.spot), 0]); else stop("free", on.team, [clamp(on.x, -P.hx + 60, P.hx - 60), clamp(on.z, -P.hz + 50, P.hz - 50)]); }

    /* ---------- moving ---------- */
    /** Take p the way (dx, dz), up to 1 long, at a pace. */
    function drive(p, h, dx, dz, top, eye) {
        let L = hyp(dx, dz); if (L > 1) { dx /= L; dz /= L; L = 1; } const A = p.act; let k = 1; if (p.ball) k *= PACE.ball; if (p.beat > 0) k *= 0.3; if (p.slow > 0) k *= 0.5; if (p.jock) k *= 0.72; if (A && FEET[A.k]) k *= A.t < (A.hit || 0) ? 0.72 : 0.55; else if (A && (A.k === "tackle" || A.k === "head" || A.k === "block")) k *= 0.8; else if (A && A.k === "trap") k *= 0.8;
        k *= (p.team === 1 ? 0.87 + p.sk * 0.13 : isMe(p) ? 1 : 0.95) * (1 + form(p.team) * 0.05) * (top > 380 ? 1 - p.tired * 0.17 : 1); const wx = dx * top * k, wz = dz * top * k, ex = wx - p.vx, ez = wz - p.vz, e = hyp(ex, ez), v = hyp(p.vx, p.vz), acc = (p.ball ? 1150 : 1350) * (v > 340 ? 0.8 : 1) * h, u = e > acc ? acc / e : 1; p.vx += ex * u; p.vz += ez * u; p.ax = (ex * u) / h; p.az = (ez * u) / h;
        let f = null; const vv = hyp(p.vx, p.vz); if (A && A.turn != null && A.t < (A.hit || 0.2) + 0.1) f = A.turn; else if (eye) f = Math.atan2(b.x - p.x, b.z - p.z); else if (L > 0.12) f = vv > 130 ? Math.atan2(p.vx, p.vz) : Math.atan2(dx, dz); if (f != null) { const d = wrap(f - p.face), r = (A && A.turn != null ? 17 : vv > 330 ? 8.5 : 12) * h; p.face = wrap(p.face + clamp(d, -r, r)); }
    }
    /** Go to a place and stop there. eye: watch the ball on the way. */
    function goTo(p, h, x, z, hurry, eye) { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz), v = d < 10 ? 0 : hurry > 1 ? PACE.sprint : d > 260 ? (hurry ? PACE.sprint * 0.94 : PACE.run) : d > 90 ? (hurry ? PACE.run : PACE.jog * 1.1) : hurry ? PACE.jog : PACE.walk * 1.15, k = d < 45 ? d / 45 : 1; if (v > 380) p.dash = true; drive(p, h, d ? (dx / d) * k : 0, d ? (dz / d) * k : 0, v, eye && d < 330); if (d < 10 && !eye && !p.ball) { const f = wrap(Math.atan2(b.x - p.x, b.z - p.z) - p.face); p.face = wrap(p.face + clamp(f, -6 * h, 6 * h)); } }

    /* ---------- the student ---------- */
    function student(p, I, h) {
        const mag = hyp(I.x, I.z), has = b.by === p, down = (k) => I[k] && !was[k], up = (k) => !I[k] && was[k]; p.jock = false; let dx = I.x, dz = I.z; const fx = mag > 0.25 ? I.x : Math.sin(p.face), fz = mag > 0.25 ? I.z : Math.cos(p.face), ours = has || b.to === p || (!b.by && (G.poss === 0 || D(p, b) < 150)) || (b.by && b.by.team === 0);
        if (still && still.p === p) { still.idle += h; if (still.loose && mag > 0.35) { still = null; for (const q of players) q.to = null; } else if (still.idle > 8) { still.idle = 0; plays(p); } }
        if (ours) {
            for (const [k, full] of [["shoot", 0.8], ["lob", 0.85], ["pass", 0.6], ["thru", 0.6]]) { if (down(k) && !charge) charge = { k, t: 0, full }; }
            if (charge) { charge.t += h; const v = clamp(charge.t / charge.full, 0, 1), k = charge.k; G.meter = k === "thru" ? { k: "pass", v } : { k, v }; if (!I[k] || charge.t > charge.full + 0.35) { charge = null; G.meter = null; const ord = { k, v: v < 0.14 ? (k === "shoot" ? 0.3 : k === "lob" ? 0.35 : 0) : v, dx: fx, dz: fz, t: 0.75 }; if (has && (free(p) || SKILLS[(p.act || {}).k])) obey(p, ord); else p.order = ord; } }
            if (has && down("skill") && !still) skill(p, I.x, I.z);
        } else {
            charge = null; G.meter = null; p.order = null; if (down("shoot")) tackle(p); if (down("lob")) slide(p); if (down("pass")) setMe(G.next); press = !!I.thru; if (I.skill && b.by && b.by.team !== 0) p.jock = true;
        }
        p.eyeOn = p.jock; let top = I.run && p.tired < 0.985 ? PACE.sprint : mag < 0.55 ? PACE.jog : PACE.run; p.dash = !!I.run && mag > 0.5; if (still && still.p === p) { drive(p, h, dx * 0.001, dz * 0.001, 1); if (mag > 0.3) { const d = wrap(Math.atan2(I.x, I.z) - p.face); p.face = wrap(p.face + clamp(d, -7 * h, 7 * h)); } return; }
        if (p.hands) { p.hold += h; if (mag > 0.3) { const d = wrap(Math.atan2(I.x, I.z) - p.face); p.face = wrap(p.face + clamp(d, -7 * h, 7 * h)); } drive(p, h, 0, 0, 1); if (p.hold > 5) plays(p); return; }
        if (!has && !b.by && (b.to === p || (mag < 0.2 && D(p, b) < 260 && G.poss === 0))) { const q = meet(p), d = hyp(q.x - p.x, q.z - p.z); if (mag < 0.25) { goTo(p, h, q.x, q.z, d > 120 && q.t < 1.2 ? 2 : 1, true); return; } const pull = clamp(1 - d / 240, 0, 0.75); if (d > 8) { dx = lerp(dx, (q.x - p.x) / d, pull); dz = lerp(dz, (q.z - p.z) / d, pull); } }   // the ball is coming to them: they step to it unless told to go elsewhere, and are helped onto it
        if (p.jock && b.by) { const g = -P.hx, qx = b.x - p.x, qz = b.z - p.z; void g; if (mag < 0.2) { const tx = b.x - 62 * unit(b.x + P.hx, b.z)[0], tz = b.z - 62 * unit(b.x + P.hx, b.z)[1]; goTo(p, h, tx, tz, 1, true); return; } void qx; void qz; }
        drive(p, h, dx, dz, top, p.jock);
    }
    const unit = (x, z) => { const l = hyp(x, z) || 1; return [x / l, z / l]; };
    /** Do what was asked, now that the ball is here. */
    function obey(p, q, first) { p.order = null; if (q.k === "shoot") { const s = side(p.team), d = hyp(s * P.hx - p.x, p.z); if (p.hands) return lob(p, q.dx, q.dz, q.v); if (still && still.why === "throw") return pass(p, q.dx, q.dz, q.v); if (d > (small ? 1500 : 2300)) return lob(p, q.dx, q.dz, q.v); return shoot(p, q.dx, q.dz, q.v, { first }); } if (q.k === "lob") return lob(p, q.dx, q.dz, q.v); return pass(p, q.dx, q.dz, q.v, { thru: q.k === "thru" && !p.hands && !(still && still.why === "throw") }); }

    /* ---------- the others with the ball ---------- */
    /** What is the best thing to do with it? */
    function plays(p) {
        const s = side(p.team), sk = p.sk, near = closeness(p), gx = s * P.hx, d = hyp(gx - p.x, p.z), L = foes(p), noise = () => near0() * (0.1 + (1 - sk) * 0.3); let best = -1, go = null; const offer = (u, f) => { if (u > best) { best = u; go = f; } };
        const throwIn = still && still.p === p && still.why === "throw", fixed = still && still.p === p, anyone = !laws || exempt(p);
        if (walk && p !== G.me) { if (p.team === 0 && !p.gk) { pass(p, G.me.x - p.x, G.me.z - p.z, 0.2, { m: G.me }); return; } if (p.gk) { pass(p, G.me.x - p.x, G.me.z - p.z, 0.4, { m: null, at: null }); return; } }
        if (!p.hands && !throwIn) {   // a shot: how much of the goal they see, how far, who is in the way
            const w = Math.abs(wrap(Math.atan2(gx - p.x, GW - p.z) - Math.atan2(gx - p.x, -GW - p.z))), far = small ? 1150 : 1650, block = L.filter((q) => !q.gk && (q.x - p.x) * s > 10 && D(p, q) < 260 && Math.abs(wrap(Math.atan2(q.x - p.x, q.z - p.z) - Math.atan2(gx - p.x, -p.z))) < 0.22).length; let u = clamp(w / 0.62, 0, 1.15) * 0.85 + clamp(1 - d / far, 0, 1) * 0.55 - block * 0.22 + noise() * 0.5 - (near < 60 ? 0.06 : 0); if (d > far) u = -1; if (still && still.why === "pen") u = 3; if (still && still.why === "corner") u = -1; u *= 0.86 + sk * 0.2; offer(u, () => { const k = keeperOf[1 - p.team], kz = k ? k.z : 0, c = rand() < 0.25 + sk * 0.7 ? (kz > 0 ? -1 : 1) : rand() < 0.5 ? -1 : 1, v = clamp(0.32 + d / (small ? 2400 : 3400) + near0() * 0.2, 0.2, 0.95); const off = p.team ? ease : 0; shoot(p, 0, 0, clamp(v + off * 0.16, 0.2, 0.95), { az: c * GW * (0.45 + sk * 0.32 + rand() * 0.12) + near0() * GW * 2.2 * off }); });
        }
        for (const m of mates(p)) {   // a pass
            if (m === p || (m.act && DOWN[m.act.k]) || (!anyone && past(m, m.sly ? 110 : 4))) continue; if (m.gk && (fixed || near > 90)) continue; const e = D(p, m); if (e < 110 || e > (throwIn ? 900 : small ? 1500 : 1700)) continue; const [tx, tz] = lead(p, m, false), op = closeness(m), ln = lane(p.x, p.z, tx, tz, L, 720), prog = ((tx - p.x) * s) / 900; let u = 0.34 + clamp(prog, -0.6, 0.8) * (small ? 0.42 : 0.62) + clamp(op, 0, 260) / 260 * 0.34 + (ln < 30 ? -0.6 : clamp(ln, 0, 110) / 110 * 0.18) - e / 5200 + noise() - (m.gk ? 0.25 : 0) + (near < 105 ? 0.12 : 0) + (p.hold > 1.6 ? 0.18 : 0) - (fixed || p.hands ? 0 : clamp(1.1 - p.hold, 0, 1) * (near > 110 ? 0.34 : near > 64 ? 0.22 : 0.08)); if (m === p.from && p.hold < 1) u -= 0.18; offer(u, () => pass(p, tx - p.x, tz - p.z, clamp(e / 1500, 0, 0.8), { m }));
            if (!p.hands && !throwIn && !m.gk && m.x * s > -P.hx * 0.3) { const [ax, az] = lead(p, m, true); if ((ax - p.x) * s > 120) { const l2 = lane(p.x, p.z, ax, az, L, 760), race = L.reduce((q, f) => Math.min(q, hyp(f.x - ax, f.z - az)), 1e9) - hyp(m.x - ax, m.z - az), u2 = 0.33 + clamp(((ax - p.x) * s) / 1100, 0, 0.7) * 0.45 + clamp(race, -200, 240) / 600 + (l2 < 34 ? -0.6 : 0) + noise() + (m.run ? 0.14 : 0) - (1 - sk) * 0.16 - (fixed ? 0 : clamp(0.9 - p.hold, 0, 1) * 0.14); if (hyp(ax - p.x, az - p.z) < 1500) offer(u2, () => pass(p, ax - p.x, az - p.z, 0.5, { m, thru: true, at: [ax, az] })); } }
            if (!throwIn && !m.gk && e > (small ? 700 : 850) && (p.hands || near < 260)) { const u3 = (p.hands ? 0.24 : 0.02) + clamp(((m.x - p.x) * s) / 2200, 0, 0.5) * 0.6 + clamp(op, 0, 300) / 300 * 0.3 + noise(); if (e < 2300) offer(u3, () => lob(p, m.x - p.x, m.z - p.z, 0.5, { m })); }
        }
        const cross = !p.hands && (still && still.why === "corner" || (Math.abs(p.z) > P.hz * 0.48 && p.x * s > P.hx * 0.6 && !throwIn)); if (cross && mates(p).some((q) => q !== p && q.x * s > P.hx * 0.58 && Math.abs(q.z) < P.hz * 0.42)) offer(0.86 + noise(), () => lob(p, 0, -p.z, 0.5));
        if (!fixed && !p.hands) {   // keep it: which way is open
            let bw = null, bs = -1e9; const to = Math.atan2(gx - p.x, clamp(p.z * 0.4, -GW, GW) - p.z); for (let i = -4; i <= 4; i++) { const a = to + i * 0.42, x1 = p.x + Math.sin(a) * 230, z1 = p.z + Math.cos(a) * 230; if (Math.abs(x1) > P.hx - 30 || Math.abs(z1) > P.hz - 40) continue; let room = 260; for (const q of L) { const c = clamp(((q.x - p.x) * Math.sin(a) + (q.z - p.z) * Math.cos(a)), 0, 230); room = Math.min(room, hyp(q.x + q.vx * 0.25 - p.x - Math.sin(a) * c, q.z + q.vz * 0.25 - p.z - Math.cos(a) * c)); } const v = Math.cos(i * 0.42) * 0.6 + room / 260 * 0.75 - Math.abs(wrap(a - p.face)) * 0.07; if (v > bs) { bs = v; bw = [Math.sin(a), Math.cos(a), room]; } }
            if (bw) offer(0.42 + bw[2] / 260 * 0.4 + noise() * 0.6 - clamp(p.hold - 1.4, 0, 2) * 0.12 - (near < 75 ? 0.1 : 0), () => { p.way = bw; p.fast = bw[2] > 170 || near < 120; if (near < 125 && p.cool <= 0 && rand() < 0.1 + sk * 0.3) { const q = nearest(L, p), a = Math.atan2(q.x - p.x, q.z - p.z), sd = rand() < 0.5 ? 1 : -1, k = Math.abs(wrap(a - p.face)) < 1 ? sd * 1.3 : 0; skill(p, Math.sin(p.face + k), Math.cos(p.face + k)); } });
        }
        if (p.x * s < -P.hx * 0.45 && near < 120 && !p.hands && !fixed && best < 0.55) offer(best + 0.1, () => clear(p)); if (go) go(); else if (p.hands || fixed) clear(p); p.think = 0.2 + (1 - sk) * 0.24 + rand() * 0.12;
    }
    function carrier(p, h) {
        p.hold += h; p.think -= h; if (still && still.p === p) { still.idle += h; const w = still.why === "corner" || still.why === "free" ? 1.5 : 0.9; const f = wrap(Math.atan2(side(p.team) * P.hx * 0.6 - p.x, -p.z * 0.5) - p.face); p.face = wrap(p.face + clamp(f, -5 * h, 5 * h)); drive(p, h, 0, 0, 1); if (still.idle > w && free(p)) plays(p); return; }
        if (p.hands) { drive(p, h, 0, 0, 1); const f = wrap(Math.atan2(side(p.team), 0) - p.face); p.face = wrap(p.face + clamp(f, -5 * h, 5 * h)); if (p.hold > 1.2 + (1 - p.sk) * 0.5 && !p.act) plays(p); return; } if (p.think <= 0 && free(p)) plays(p); if (b.by !== p) return; p.dash = p.fast; const a = p.way; drive(p, h, a[0], a[1], p.fast ? PACE.sprint : PACE.run);
    }

    /* ---------- the others without it ---------- */
    let lineX = [0, 0], chaser = [null, null], cover = [null, null];   // lineX: how far up each side's last defender is, seen from the side attacking them
    function home(p, att) {
        const s = side(p.team), bx = b.x * s, up = att ? 0.13 : -0.13; let x = (p.u * (att ? 0.66 : 0.58) + up) * P.hx + bx * (small ? 0.36 : 0.46), z = p.w * P.hz * (att ? 0.92 : 0.62) + b.z * (att ? 0.1 : 0.34); x = clamp(x, -P.hx * 0.86, P.hx * 0.86); if (att && laws) x = Math.min(x, onLine[p.team] - 24); else if (att && p.role === "fw" && !small) x = Math.min(x, Math.max(lineX[p.team] - 20, bx)); if (!att && p.role === "df") x = Math.min(x, bx - 60); return [x * s, clamp(z, -P.hz * 0.92, P.hz * 0.92)];
    }
    /** Each side, now and then: who goes to the ball, who covers, who picks up whom. */
    function orders(team) {
        const s = side(team), L = out[team], att = G.poss === team, F = out[1 - team]; lineX[team] = foes({ team }).filter((q) => !q.gk).reduce((m, q) => Math.max(m, q.x * s), -1e9); const by = b.by, target = by && by.team !== team ? by : null;
        const cost = (p) => (target ? hyp(p.x - (target.x + target.vx * 0.3 - s * 50), p.z - (target.z + target.vz * 0.3)) + ((p.x - target.x) * s > 40 ? 130 : 0) : meet(p).t * 400) + (p.act && DOWN[p.act.k] ? 400 : 0); const S = L.map((p) => [cost(p) - (p === chaser[team] ? 40 : 0) + (flag && offNow(p) ? 5000 : 0), p]).sort((q, r) => q[0] - r[0]); chaser[team] = S.length ? S[0][1] : null; cover[team] = S.length > 1 ? S[1][1] : null;
        for (const p of L) p.mark = null; if (!att) { const G_ = -s * P.hx, T = F.filter((q) => q !== by).sort((q, r) => hyp(q.x - G_, q.z) - hyp(r.x - G_, r.z)), got = new Set([chaser[team]]); if (team === 0 && !o.auto) got.add(G.me); for (const q of T) { let m = null, d = small ? 620 : 760; for (const p of L) { if (got.has(p)) continue; const [hx, hz] = home(p, false), e = hyp(p.x - q.x, p.z - q.z) * 0.6 + hyp(hx - q.x, hz - q.z) * 0.6; if (e < d) { d = e; m = p; } } if (m) { got.add(m); m.mark = q; } } }
    }
    /** A place to be passed to: near their own place, open, with a clear way to it from the ball. */
    function offerSpot(p) { const [hx, hz] = home(p, true), s = side(p.team), c = b.by || b, R0 = small ? 430 : 520; let best = [hx, hz], bu = -1e9; for (let i = 0; i < 9; i++) { let x, z; if (i === 0) { x = hx; z = hz; } else if (i < 5) { const a = rand() * 6.28, r = 70 + rand() * 150; x = hx + Math.cos(a) * r; z = hz + Math.sin(a) * r; } else { const a = rand() * 6.28, r = R0 + rand() * 220; x = lerp(hx, c.x + Math.cos(a) * r, 0.5); z = lerp(hz, c.z + Math.sin(a) * r, 0.5); } if (Math.abs(x) > P.hx - 60 || Math.abs(z) > P.hz - 45) continue; if (laws ? x * s > onLine[p.team] - 16 : !small && x * s > lineX[p.team] + 10 && x * s > c.x * s) continue; let op = 1e9; for (const q of foes(p)) op = Math.min(op, hyp(q.x - x, q.z - z)); for (const q of mates(p)) if (q !== p && !q.gk && hyp(q.x - x, q.z - z) < 330) op -= 110; const d = hyp(x - c.x, z - c.z), u = clamp(op, 0, 280) / 280 + clamp(lane(c.x, c.z, x, z, foes(p), 700), -20, 90) / 130 - Math.abs(d - R0 * 1.25) / 1100 - hyp(x - hx, z - hz) / 700 + ((x - c.x) * s) / 3200; if (u > bu) { bu = u; best = [x, z]; } } return best; }
    function other(p, h) {
        const s = side(p.team), att = G.poss === p.team, loose = !b.by; p.jock = false; p.dash = false; if (p.act && DOWN[p.act.k]) return;
        if (still && p.to) { goTo(p, h, p.to[0], p.to[1], 1, true); return; }
        if (walk) { const w = p.team ? [p.x, p.z] : [P.hx - [0, 700, 800, 1250][p.id], [0, -620, 560, -260][p.id]]; if (loose && b.to === p) { const q = meet(p); goTo(p, h, q.x, q.z, 2, true); } else goTo(p, h, w[0], w[1], 0, true); return; }
        if (loose && !(flag && offNow(p) && !p.sly)) { const mine = b.to === p; if (mine || (chaser[p.team] === p && !(b.to && b.to.team === p.team))) { const q = meet(p); goTo(p, h, q.x, q.z, q.t > 0.25 ? 2 : 1, hyp(q.x - p.x, q.z - p.z) < 120); if (!mine && b.y > 90) return; return; } }
        if (att) {
            p.runT -= h; if (p.run) { p.run.t -= h; if (p.run.t <= 0 || hyp(p.run.x - p.x, p.run.z - p.z) < 40) { p.run = null; p.runT = 2 + rand() * 2.5; } else { const most = onLine[p.team] - (p.sly ? -70 : 12); if (laws && !loose && p.run.x * s > most && (p.run.x - p.x) * s > 0) { const left = most - p.x * s; goTo(p, h, s * most, lerp(p.z, p.run.z, 0.6), left > 60 ? 2 : 0, left < 60); } else goTo(p, h, p.run.x, p.run.z, 2); return; } }
            if (laws && past(p, 0) && b.by && !still) { goTo(p, h, s * (onLine[p.team] - 40), p.z, 1, true); return; }   // back on side before anything else
            const c = b.by; if (p.runT <= 0 && c && c !== p && !still && (p.role === "fw" || (p.role === "mf" && rand() < 0.3)) && c.x * s > -P.hx * 0.45) { p.runT = 1.4 + rand() * 2.2; const tx = Math.min(P.hx * 0.88, Math.max(lineX[p.team], p.x * s) + (small ? 230 : 340)); p.sly = laws && rand() < (p.team || o.auto ? 0.12 + (1 - p.sk) * 0.4 : 0.08); if (tx > p.x * s + 100) p.run = { x: tx * s, z: clamp(p.z * 0.72 + (rand() - 0.5) * 260, -P.hz * 0.85, P.hz * 0.85), t: 1.7 }; }
            const wide = c && Math.abs(c.z) > P.hz * 0.45 && c.x * s > P.hx * 0.5; if (wide && p.role !== "df") { const i = out[p.team].indexOf(p), tx = s * (P.hx - (small ? 150 + i * 55 : [300, 420, 520, 760, 900, 1000][i % 6])), tz = -Math.sign(c.z) * [GW * 0.1, GW * 0.8, -GW * 0.5, GW * 1.4, 0, -GW * 1.5][i % 6]; goTo(p, h, laws ? s * Math.min(tx * s, onLine[p.team] - 24) : tx, tz, 1, true); return; }
            p.spotT -= h; if (p.spotT <= 0 || !p.spot) { p.spotT = 0.7 + rand() * 0.6; p.spot = p.role === "df" ? home(p, true) : offerSpot(p); } goTo(p, h, p.spot[0], p.spot[1], hyp(p.spot[0] - p.x, p.spot[1] - p.z) > 420 ? 1 : 0, true); return;
        }
        const q = b.by; if (q && q.team !== p.team && !b.held) {
            const human = p.team === 0 && !o.auto, gone = human && (q.x - G.me.x) * G.me.vx + (q.z - G.me.z) * G.me.vz < 0 && hyp(G.me.vx, G.me.vz) > 60, meNear = human ? D(G.me, q) + (gone ? 400 : 0) : 1e9, first = chaser[p.team] === p && !(human && meNear < D(p, q) + 60 && !press), second = human && press && (p === chaser[0] || p === cover[0]);
            if (first || second) {   // close them down, stay between them and the goal, and pick the moment
                const [ux, uz] = unit(-s * P.hx - q.x, -q.z), d = D(p, q), hard = second || p.team === 1 || meNear > 330, keep = hard ? (p.lunge > 0 ? 30 : 60) : 110; p.lunge = Math.max(0, (p.lunge || 0) - h); goTo(p, h, q.x + q.vx * 0.22 + ux * keep, q.z + q.vz * 0.22 + uz * keep, d > 140 ? 2 : 1, d < 260); p.think -= h; if (hard && d < 84 && p.think <= 0 && p.lunge <= 0 && free(p) && p.cool <= 0) { p.think = 0.75 + (1 - p.sk) * 1.1 + rand() * 0.5 + (human ? 0.4 : 0); p.lunge = 0.5; } if (hard && p.lunge > 0 && hyp(b.x - p.x, b.z - p.z) < 48 && free(p) && p.cool <= 0) { p.lunge = 0; const loose_ = hyp(b.x - q.x, b.z - q.z) > 34; if (q.safe <= 0 && (loose_ || rand() < 0.35 + p.sk * 0.35)) tackle(p); }
                /* they are getting away: now and then a slide, never in front of their own goal */
                if (!human && d > 62 && d < 150 && b.y < 30 && q.vx * -s > 215 && !inBox(P, b.x, b.z, -s) && free(p) && p.cool <= 0 && p.beat <= 0 && rand() < h * (0.25 + p.sk * 0.5)) { p.face = Math.atan2(b.x + b.vx * 0.2 - p.x, b.z + b.vz * 0.2 - p.z); slide(p); } return;
            }
            if (cover[p.team] === p) { const [ux, uz] = unit(-s * P.hx - q.x, -q.z), k = small ? 190 : 230; const [hx, hz] = home(p, false); goTo(p, h, lerp(q.x + ux * k, hx, 0.35), lerp(q.z + uz * k, hz, 0.35), 1, true); return; }
        }
        const [hx, hz] = home(p, false); if (p.mark) { const m = p.mark, [ux, uz] = unit(-s * P.hx - m.x, -m.z), tight = 70 + (1 - p.sk) * 130, far_ = hyp(m.x - b.x, m.z - b.z), box_ = (m.x * -s) > P.hx * 0.62, near = box_ ? 0.78 : lerp(0.68, 0.3, clamp((far_ - 300) / (small ? 700 : 900), 0, 1)); const [bx, bz] = unit(b.x - m.x, b.z - m.z); goTo(p, h, lerp(hx, m.x + ux * tight + bx * 34, near), lerp(hz, m.z + uz * tight + bz * 34, near), 1, true); } else goTo(p, h, hx, hz, hyp(hx - p.x, hz - p.z) > 300 ? 1 : 0, true);
    }

    /* ---------- keepers ---------- */
    function keeper(p, h) {
        const gs = pens ? 1 : -side(p.team), gx = gs * P.hx; if (p.act && (p.act.k === "dive" || p.act.k === "save" || p.act.k === "scoop")) return; p.jock = false; const coming = !b.by && b.vx * gs > 160 && b.last && (b.last.team !== p.team || b.kind !== "pass");
        if (coming) {   // where will it cross?
            const L = look(); let at = null, line = null; for (const q of L) { if (!at && (q.x - p.x) * gs >= -6) at = q; if ((q.x - gx) * gs >= 0) { line = q; break; } } const on = line && Math.abs(line.z) < GW + 46 && line.y < GH + 34; if (on && !p.sawOn) p.sawOn = b.id; const wait = 0.27 - p.sk * 0.16; if (at && on && b.age > wait) {
                const dz = at.z - p.z, off = Math.abs(dz), fast = hyp(b.vx, b.vz), stand = off < 40 && at.y < 178; if (p.tried !== b.id) { const T = stand ? ACTS.save.hit : ACTS.dive.hit; if (at.t <= T + 0.02) { p.tried = b.id; saveNow(p, at, dz, stand, fast, gs); return; } }
                const v = 210 + p.sk * 130; if (off > 14) { drive(p, h, 0, clamp(dz / 40, -1, 1), v, true); p.vx *= 0.8; return; } drive(p, h, 0, 0, 1, true); return;
            }
        }
        if (!b.by && !coming || (!b.by && b.y < 60 && hyp(b.vx, b.vz) < 420)) {   // a loose ball in the area is theirs if they get there first
            const q = meet(p, 330); if (inBox(P, q.x, q.z, gs)) { const f = foes(p).reduce((m, r) => Math.min(m, meet(r).t), 9), back = b.last && b.last.team === p.team && (b.kind === "pass" || b.kind === "thru"); if ((q.t < f - 0.05 || D(p, b) < 70) && !back) { if (D(p, b) < 62 && b.y < 90 && !p.act) { act(p, "scoop", { high: clamp(b.y / 100, 0, 1), turn: Math.atan2(b.x - p.x, b.z - p.z), run: () => { if (!b.by && D(p, b) < 80) { gain(p, "hands"); say("save", { p, kind: "catch", easy: true }); } } }); b.vx *= 0.5; b.vz *= 0.5; } else goTo(p, h, q.x, q.z, 2, true); return; } }
        }
        /* a high one near them: come and claim it */
        if (!b.by && b.y > 80 && !p.act) { const q = look().find((r) => r.t > 0.12 && r.t < 0.6 && r.y > 90 && r.y < 190 && hyp(r.x - p.x, r.z - p.z) < 60 + r.t * 260); if (q && inBox(P, q.x, q.z, gs) && Math.abs(q.z) < GW * 1.6 && b.kind !== "shot") { goTo(p, h, q.x, q.z, 2, true); if (q.t < 0.2 && hyp(q.x - p.x, q.z - p.z) < 50) act(p, "save", { high: 1, run: () => { if (!b.by && hyp(b.x - p.x, b.z - p.z) < 70 && b.y < 210) { if (rand() < 0.5 + p.sk * 0.4) { gain(p, "hands"); say("save", { p, kind: "catch" }); } else punch(p, gs); } } }); return; } }
        const c = b.by, [ux, uz] = unit(b.x - gx, b.z), d = hyp(b.x - gx, b.z), alone = c && c.team !== p.team && d < (small ? 620 : 900) && !out[p.team].some((q) => (q.x - c.x) * gs > 20 && Math.abs(q.z - c.z) < 170); let o_ = clamp(46 + d * (small ? 0.07 : 0.1), 46, small ? 170 : 300); if (alone) o_ = clamp(d * 0.42, 60, small ? 230 : 420); goTo(p, h, gx + ux * o_, clamp(uz * o_, -GW * 0.8, GW * 0.8), alone ? 1 : hyp(gx + ux * o_ - p.x, uz * o_ - p.z) > 60 ? 1 : 0, true);
        if (alone && c && !b.held && D(p, b) < 66 && !p.act && c.safe <= 0 && p.cool <= 0) { p.cool = 0.9; act(p, "scoop", { turn: Math.atan2(b.x - p.x, b.z - p.z), run: () => { if (b.by && b.by.team !== p.team && D(p, b) < 72 && rand() < 0.3 + p.sk * 0.4) { const t = b.by; drop(); act(t, "stumble"); t.off = 0.6; gain(p, "hands"); say("save", { p, kind: "catch" }); } } }); }
    }
    const punch = (p, gs) => { b.vx = -gs * (300 + rand() * 200); b.vz = near0() * 420; b.vy = 170 + rand() * 90; b.last = p; b.to = null; b.kind = ""; b.id = ++kickId; b.age = 0; b.hot = false; say("save", { p, kind: "parry" }); };
    function saveNow(p, at, dz, stand, fast, gs) {
        const gx = gs * P.hx;
        const sd = local(p, p.x, p.z + dz)[0] >= 0 ? 1 : -1, reach = 172, off = Math.abs(dz), out_ = off > reach || at.y > 186; if (off > reach + 90) { act(p, "dive", { side: sd, high: clamp((at.y - 30) / 88, 0, 1) }).push = 420 * Math.sign(dz); return; }
        /* how likely: at them, nearly always. Less the further they stretch, the harder it is hit, the higher it is, and the less time they had to see it: so a long shot has to find a corner, and a close one doesn't */
        const seen_ = b.age + (stand ? ACTS.save.hit : ACTS.dive.hit), luck = clamp(1.12 + (p.sk - 0.5) * 0.34 - Math.pow(clamp((off - 40) / 120, 0, 1), 1.6) * 0.75 - clamp(fast - 950, 0, 800) / 2600 - clamp(0.6 - seen_, 0, 0.5) * 0.8 - clamp(at.y - 100, 0, 80) / 420 - form(1 - p.team) * 0.14, 0.04, 0.97), ok = !out_ && rand() < luck, clean = ok && off < 105 && rand() < 1.05 - (fast - 500) / 1250 - off / 400;
        const A = act(p, stand ? "save" : "dive", { side: sd, high: clamp(stand ? (at.y - 20) / 130 : (at.y - 30) / 88, 0, 1), run: () => {
            if (!ok || b.by) return; onGoal(1 - p.team); if (clean) { gain(p, "hands"); say("save", { p, kind: "catch" }); return; }
            const zs = Math.sign(dz || near0()) || 1, k = rand(), away = Math.max(20, (gx - b.x) * gs); b.vz = zs * (280 + rand() * 260); b.vy = 90 + rand() * 170; b.vx = -gs * (60 + k * 260);
            if (off > 50 && k < 0.6) { const t = Math.max(0.06, (GW + 34 - b.z * zs) / Math.abs(b.vz)); b.vx = gs * Math.min(380, away / (t * 1.15)); }   // at full stretch: round the post
            else if (at.y > 112 && k > 0.5) { b.vy = 300 + rand() * 60; b.vz *= 0.35; b.vx = gs * (away * 2.1 + 50); }   // up high: over the bar
            b.last = p; b.to = null; b.kind = ""; b.id = ++kickId; b.age = 0; b.hot = false; b.spin = 0; say("save", { p, kind: "parry" });
        } }); if (!stand) A.push = clamp((dz - Math.sign(dz) * 74) / ACTS.dive.hit, -430, 430);
    }

    /* ---------- the ball and the feet round it ---------- */
    function carried(h) {   // it rolls ahead of them and they catch it up, further the faster they go
        const p = b.by, v = hyp(p.vx, p.vz), A = p.act, ox = b.x, oz = b.z; if (b.held) { const up = p.gk ? 74 : 142, f = p.gk ? 17 : 4; b.x = p.x + Math.sin(p.face) * f; b.z = p.z + Math.cos(p.face) * f; b.y = lerp(b.y, up, 1 - Math.exp(-14 * h)); b.vx = p.vx; b.vz = p.vz; b.vy = 0; return; }
        const rate = v > 330 ? 1.9 : v > 90 ? 2.5 : 1.2, was_ = p.phase || 0; p.phase = was_ + rate * h; if (Math.floor(p.phase) !== Math.floor(was_) && v > 60) say("touch", { p }); const u = p.phase % 1, out_ = v > 330 ? 34 : v > 200 ? 18 : 6; let fwd = 19 + out_ * Math.sin(Math.PI * Math.min(1, u * 1.15)) * clamp(v / 200, 0, 1), left = (p.lefty ? 5 : -5); let a = p.face; if (A && SKILLS[A.k]) { const w = Math.sin(Math.PI * clamp(A.t / A.secs, 0, 1)); if (A.k === "roll") left = A.side * 20 * w; else if (A.k === "turn") { a = lerp(p.face, A.go, 0); fwd = 19 - 34 * w; } else if (A.k === "step") fwd = 24; } else if (A && FEET[A.k]) { fwd = 21; left = A.left ? 7 : -7; }
        const tx = p.x + Math.sin(a) * fwd + Math.cos(a) * left, tz = p.z + Math.cos(a) * fwd - Math.sin(a) * left, k = 1 - Math.exp(-(A && FEET[A.k] ? 24 : 15) * h); b.x += p.vx * h; b.z += p.vz * h; b.x += (tx - b.x) * k; b.z += (tz - b.z) * k; if (b.y > BALL) { b.vy -= GRAV * h; b.y = Math.max(BALL, b.y + b.vy * h); } b.vx = (b.x - ox) / h; b.vz = (b.z - oz) / h;
        if (P.boards) boards(b);
    }
    /** Who gets to a ball nobody has. */
    function claim() {
        if (b.net) return; let best = null, bd = 1e9; for (const p of players) { if (p.off > 0 || (p.act && (DOWN[p.act.k] || FEET[p.act.k] || p.act.k === "save" || p.act.k === "scoop"))) continue; const [fx, fz] = ahead(p, 13), d = hyp(b.x - fx, b.z - fz), R = (b.y < 78 ? 31 : b.y < 122 ? 25 : 0) + (b.to === p ? 13 : 0) + (isMe(p) ? 5 : 0); if (d < R && d < bd) { bd = d; best = p; } }
        if (!best || (flag && called(best))) return; const p = best, rv = hyp(b.vx - p.vx, b.vz - p.vz), mine = b.to === p, same = b.last && b.last.team === p.team; if (p.gk && !(b.last && b.last.team === p.team && (b.kind === "pass" || b.kind === "thru")) && inBox(P, b.x, b.z, pens ? 1 : -side(p.team)) && rv < 700) { gain(p, "hands"); return; }
        if (!mine && rv > 260) { if (p.tried === b.id && G.t - p.triedAt < 0.45) return; p.tried = b.id; p.triedAt = G.t; const [, front] = local(p, b.x - b.vx * 0.05, b.z - b.vz * 0.05), luck = clamp(1.02 - rv / 1000 + p.sk * 0.22 + (same ? 0.25 : 0) - (b.age < 0.2 ? 0.5 : 0) - (front < -4 ? 0.3 : 0), 0.04, 1); if (rand() > luck) { if (rv > 420 && !same && bd < 19 && rand() < 0.5) { act(p, "block", { left: local(p, b.x, b.z)[0] > 0 }); const s = Math.sign(b.vx) || 1; b.vx = -s * rv * (0.12 + rand() * 0.2); b.vz = b.vz * 0.4 + near0() * rv * 0.45; b.vy = Math.max(b.vy, rand() * 190); b.last = p; b.to = null; b.kind = ""; b.id = ++kickId; b.age = 0; b.hot = false; p.off = 0.3; say("block", { p }); } return; } }
        const high = b.y > 34, q = p.order; gain(p); if (q && q.t > 0 && p === G.me) { b.vx = p.vx; b.vz = p.vz; obey(p, q, true); return; } if (rv > 300 || high) { act(p, "trap", { high: clamp(b.y / 105, 0, 1), left: local(p, b.x, b.z)[0] > 0 }); say("trap", { p }); } else say("touch", { p }); if (rv > 700 && rand() < (0.5 - p.sk * 0.4) * (mine ? 0.7 : 1)) { drop(); b.vx = b.vx * 0.12 + Math.sin(p.face) * 190; b.vz = b.vz * 0.12 + Math.cos(p.face) * 190; b.id = ++kickId; p.off = 0.18; }
    }
    /** First time, before it is under control: a shot or pass that was asked for early, a header, a clearance. */
    function early() {
        if (b.net || b.held || b.by) return; const L = look(); for (const p of players) {
            if (p.act || p.off > 0 || p.gk) continue; const me = isMe(p) || (walk && p === G.me), q = p.order; if (me && !q) continue; const hh = L[3], hf = L[Math.min(3, L.length - 1)]; if (!hh) continue; const px = p.x + p.vx * 0.15, pz = p.z + p.vz * 0.15, d = hyp(hh.x - px, hh.z - pz);
            if (hh.y > 96 && hh.y < 186 && d < 48) {   // up there
                const s = side(p.team), dg = hyp(s * P.hx - p.x, p.z), atk = dg < (small ? 520 : 820) && Math.abs(p.z) < GW * 2.4, def = p.x * s < -P.hx * 0.42; if (p.tried === b.id && !me) continue; p.tried = b.id; if (me ? q.k === "shoot" : atk && b.last && b.last.team === p.team && rand() < 0.85) { p.order = null; if (atk || me) { if (called(p)) return; shoot(p, q ? q.dx : 0, q ? q.dz : 0, q ? Math.max(0.35, q.v) : 0.5, { head: true }); return; } } if ((me && q) || (!me && (def || rand() < 0.45))) { p.order = null; if (called(p)) return; const dx = q ? q.dx : s, dz = q ? q.dz : p.z > 0 ? 0.6 : -0.6; kick(p, "head", Math.atan2(dx, dz), () => { const m = pick(p, dx, dz, 420, 1.4), [ux, uz] = m ? unit(m.x - b.x, m.z - b.z) : unit(dx, dz); const v = def && !m ? 560 : 430; send(p, "head", ux * v, def ? 190 : 60, uz * v, { to: m }); say("head", { p }); }, { high: 1 }); return; } continue;
            }
            if (me && q && q.k === "shoot" && hf.y < 92 && d < 52 && hyp(b.vx, b.vz) > 200) { const s = side(p.team), dg = hyp(s * P.hx - p.x, p.z); if (dg < (small ? 1000 : 1500)) { p.order = null; if (called(p)) return; shoot(p, q.dx, q.dz, q.v, { first: true }); return; } }
        }
    }

    /* ---------- play stops, play goes on ---------- */
    function stop(why, due, spot, off = null) {
        drop(); level(); flag = null; G.off = off; if (off) { G.stat.off[off.team]++; say("offside", off); } G.state = "set"; G.why = why; G.due = due; G.spot = spot; stateT = 0; charge = null; G.meter = null; G.aim = null; still = null; press = false; const must = why === "goal" || why === "half" || why === "kickoff"; G.ask = !walk && !pens && (must || why === "break" || (since > gap.min && why !== "pen" && !(why === "corner" && due === 0 && since < gap.max))); if (o.auto) G.ask = false; for (const p of players) { p.order = null; p.run = null; p.spot = null; p.jock = false; p.beat = p.slow = 0; if (p.act && p.act.k !== "fall" && !(p.act.k === "cheer" || p.act.k === "sad" || p.act.k === "slide" || p.act.k === "dive")) p.act = null; } if (why !== "goal") say("whistle", { n: why === "half" ? 2 : 1 }); say("set", { why, due, ask: G.ask }); if (!G.ask) arrange(due);
    }
    /** Two or more goals down, the student's teammates sharpen up and the other side eases off, more with every goal, so a match is never hopeless. Back to normal as the gap closes. */
    let ease = 0; function level() { if (o.auto || walk || pens) return; const u = (ease = clamp((G.score[1] - G.score[0] - 1) / 4, 0, 1)); for (const p of players) p.sk = p.team ? p.best * (1 - 0.7 * u) : lerp(p.best, 0.95, u); }
    /** Where everyone goes for a restart. */
    function arrange(team, snap) {
        const why = G.why, s = side(team), [sx, sz] = G.spot, cen = why === "kickoff" || why === "goal" || why === "half"; let T; const L = out[team], K = keeperOf[team]; const far = small ? 190 : why === "throw" ? 130 : why === "break" ? 200 : 549;
        if (cen) T = L[0]; else if (why === "goalkick") T = K; else if (why === "corner") T = L.length > 5 ? L[sz < 0 ? 1 : 2] : L[sz < 0 ? 1 : 2] || L[0]; else if (why === "pen") T = team === 0 ? L[0] : L[0]; else T = nearest(L, { x: sx, z: sz }) || L[0]; const bx = b.x, bz = b.z; b.x = sx; b.z = sz; G.poss = team;
        players.forEach((p) => { const ss = side(p.team), mine = p.team === team; let x, z; if (p.gk) { x = -ss * (P.hx - 50); z = clamp(sz * 0.15, -GW * 0.5, GW * 0.5); } else if (cen) { x = ss * Math.min(-(mine ? 60 : P.circle + 40), (p.u * 0.62 - 0.24) * P.hx); z = p.w * P.hz * 0.8; if (mine && p === L[1]) { x = -ss * 60; z = -P.circle * 0.75; } } else [x, z] = home(p, mine);
            if (why === "corner" && !p.gk) { const i = out[p.team].indexOf(p), gx = s * P.hx, sg = Math.sign(sz) || 1; if (mine && p.role !== "df") { x = gx - s * (small ? [130, 260, 330, 700][i] || 500 : [330, 480, 420, 600, 1080, 720][i] || 900); z = small ? [-sg * 60, sg * 120, -sg * 190, 0][i] || 0 : [0, -sg * 260, sg * 200, -sg * 90, sg * 160, -sg * 420][i] || 0; } else if (mine) x = Math.min(Math.abs(x), P.hx * 0.35) * s; else { x = gx - s * (small ? [600, 200, 170, 90][i] || 300 : [1500, 1250, 700, 520, 380, 620, 260, 330, 210, 420][i] || 600); z = small ? [0, -sg * 40, sg * 130, 0][i] || 0 : [0, sg * 700, -sg * 300, -sg * 180, sg * 60, sg * 260, sg * 160, -sg * 60, sg * 20, -sg * 300][i] || 0; } }
            if (why === "pen" && !p.gk && p !== T) { x = Math.min(x * s, P.hx - (P.box ? P.box.x : P.area) - 70 - (p.id % 4) * 45) * s; } if (p === T) { x = sx; z = sz; } else if (!mine && !p.gk) { const d = hyp(x - sx, z - sz); if (d < far) { const [ux, uz] = d > 5 ? unit(x - sx, z - sz) : [ss * -1, 0]; x = sx + ux * far; z = sz + uz * far; } }
            p.to = [clamp(x, -P.hx + 20, P.hx - 20), clamp(z, -P.hz + 24, P.hz - 24)]; });
        /* two come short for a throw, each with somebody near them */
        if (why === "throw" && T) { const sg = Math.sign(sz), ms = L.filter((p) => p !== T).sort((p, q) => hyp(p.to[0] - sx, p.to[1] - sz) - hyp(q.to[0] - sx, q.to[1] - sz)).slice(0, 2).sort((p, q) => (p.to[0] - q.to[0]) * s), F = out[1 - team].slice(); ms.forEach((p, i) => { const x = clamp(sx + s * (i ? 330 : -230), -P.hx + 80, P.hx - 80), z = sz - sg * (i ? 260 : 330); p.to = [x, z]; const q = nearest(F, { x, z }); if (q) { F.splice(F.indexOf(q), 1); q.to = [clamp(x + s * 120, -P.hx + 40, P.hx - 40), z - sg * 110]; } }); }
        if (T) { const f = why === "throw" ? [0, -Math.sign(sz)] : why === "corner" ? unit(s * (P.hx - 300) - sx, -sz) : why === "goalkick" || cen || why === "break" || why === "free" ? [s, 0] : [s, 0], back = why === "throw" ? -6 : 24; T.to = [sx - f[0] * back, sz - f[1] * back]; T.faceTo = Math.atan2(f[0], f[1]); } G.taker = T; b.x = bx; b.z = bz; if (snap) players.forEach((p) => { [p.x, p.z] = p.to; p.y = 0; p.vx = p.vz = 0; p.act = null; p.face = p === T ? T.faceTo : Math.atan2(sx - p.x, sz - p.z); });
    }
    /** Give it to the one who takes it, and on we go. */
    function begin(team) {
        const T = G.taker, why = G.why, [sx, sz] = G.spot; if (!T) return; G.off = flag = null; T.x = T.to[0]; T.z = T.to[1]; T.face = T.faceTo; T.vx = T.vz = 0; T.act = null; b.x = sx; b.z = sz; b.y = BALL; b.vx = b.vy = b.vz = 0; b.net = 0; b.last = null; G.poss = team; const hands = why === "throw" || (why === "goalkick" && small); b.last = T; gain(T, hands ? "hands" : ""); T.think = 0.5; if (hands) b.y = why === "throw" ? 142 : 74; G.state = "live"; stateT = 0; const open = why === "kickoff" || why === "goal" || why === "half" || why === "break"; still = why === "goalkick" && small ? null : { why, p: T, team, idle: 0, loose: open }; if (!still) for (const p of players) p.to = null; if (team === 1 && !o.auto && !walk) setMe(nearest(out[0], b)); say("go", { team, why }); if (why !== "throw") say("whistle", { n: 1 }); orders(0); orders(1);
    }
    /** The page's answer to G.ask: this side has the ball. If the rules said the other side, the restart turns into the one that fits. */
    G.go = (team) => {
        if (G.state !== "set" || !G.ask) return false; G.ask = false; since = 0; if (team === 1) G.heatOf[0] = 0; if (pens) { PN.sure = team === 0; startPen(); return true; } let [x, z] = G.spot; const s = side(team); if (team !== G.due) { if (G.why === "corner") { G.why = "goalkick"; x = -s * (P.hx - (small ? 60 : 300)); z = GW * 0.5 * Math.sign(z || 1); } else if (G.why === "goalkick") { if (team === 0) { G.why = "corner"; x = s * (P.hx - 14); z = (z < 0 ? -1 : 1) * (P.hz - 14); if (small) { x = s * (P.hx - 130); z = Math.sign(z) * (P.hz - 130); } } else { G.why = "throw"; x = s * P.hx * 0.15; z = (z < 0 ? -1 : 1) * (P.hz + 4); if (small) z = Math.sign(z) * (P.hz - 20); } } else if (G.why === "free") { x = clamp(x * s, -P.hx * 0.6, P.hx * 0.45) * s; } }
        if (G.why === "break") { x = clamp(x, -P.hx * 0.35, P.hx * 0.35); z = clamp(z, -P.hz * 0.7, P.hz * 0.7); } G.spot = [x, z]; G.due = team; arrange(team, true); begin(team); return true;
    };
    G.heat = (team, n) => { if (G.fire[team] > 0) { G.fire[team] = Math.max(G.fire[team], 30); return; } G.heatOf[team] = Math.min(3, G.heatOf[team] + n); if (G.heatOf[team] >= 3) { G.heatOf[team] = 0; G.fire[team] = 40; say("fire", { team }); } };
    function scored(s) {
        const team = s > 0 ? 0 : 1, p = b.last, own = !!p && p.team !== team, who = own ? p : p; b.net = s; if (G.state !== "live") return; if (pens) return; if (!walk) G.score[team]++; onGoal(team); say("net", { x: b.x, y: b.y, z: b.z, s }); say("goal", { team, own, p: who, kind: b.kind === "head" ? "head" : "shot", dist: b.from ? hyp(s * P.hx - b.from[0], b.from[1]) : 0 }); if (walk) { after = 1.6; for (const q of teamOf[0]) if (!busy(q)) act(q, "cheer", { n: q.id }); return; }
        G.state = "goal"; stateT = 0; still = null; charge = null; G.meter = null; for (const q of players) { q.order = null; q.run = null; q.to = null; if (!q.gk || q.team === team) { if (q.team === team) { if (q === who && !own) { q.party = true; act(q, "cheer", { n: Math.floor(rand() * 3) }); } else act(q, "cheer", { n: q.id }); } else act(q, "sad", { n: q.id }); } else act(q, "sad", { n: 0 }); }
    }
    function over() { G.state = "over"; stateT = 0; drop(); const [x, y] = G.score, w = x > y ? 0 : y > x ? 1 : -1; say("whistle", { n: 3 }); say("end", { team: w }); for (const p of players) act(p, w < 0 || p.team !== w ? "sad" : "cheer", { n: p.id }); }

    /* ---------- a shootout ---------- */
    const PN = { t: 0, v: 0.6, tz: 0, ty: 40, dive: null, done: false, ok: false, sure: true };   // sure: this round's question was right, so the student's kick is steadier, harder to read, and their keeper reaches further
    function lineUp() {
        const S = G.pens, me = S.turn === 0, K = out[S.turn][0], W = keeperOf[1 - S.turn], x = P.hx - P.spot; for (const p of players) { p.act = null; p.vx = p.vz = 0; p.ball = p.hands = false; p.to = null; if (p !== K && p !== W) { p.x = -200 - p.id * 60; p.z = 500; } } K.x = x - 150; K.z = K.lefty ? 46 : -46; K.face = Math.atan2(150, -K.z); W.x = P.hx - 14; W.z = 0; W.face = -Math.PI / 2; Object.assign(b, { x, y: BALL, z: 0, vx: 0, vy: 0, vz: 0, by: null, held: false, net: 0, last: null, to: null, spin: 0, hot: false, kind: "", age: 9, id: ++kickId }); S.phase = "aim"; S.aim = { z: 0, y: 60 }; G.me = me ? K : W; PN.t = 0; PN.dive = null; PN.done = false; charge = null; G.meter = null; G.spot = [x, 0]; G.due = S.turn; G.why = "pen";
    }
    function startPen() { G.state = "live"; stateT = 0; PN.t = 0; say("go", { team: G.pens.turn, why: "pen" }); say("whistle", { n: 1 }); }
    function pensStep(I, h) {
        const S = G.pens, K = out[S.turn][0], W = keeperOf[1 - S.turn], x = P.hx - P.spot, mine = S.turn === 0 && !o.auto, dive = S.turn === 1 && !o.auto; PN.t += h; const mag = hyp(I.x, I.z);
        if (S.phase === "aim") {
            K.vx = K.vz = 0; W.z = Math.sin(G.t * 2.4) * 16; W.vz = Math.cos(G.t * 2.4) * 38; W.face = -Math.PI / 2;
            if (mine) { S.aim.z = clamp(S.aim.z + I.z * 260 * h, -GW - 30, GW + 30); S.aim.y = clamp(S.aim.y + I.x * 170 * h, 12, GH + 24); if (I.shoot && !was.shoot) charge = { t: 0 }; if (charge) { charge.t += h; const v = clamp(charge.t / 0.95, 0, 1); G.meter = { k: "shoot", v }; if (!I.shoot || charge.t > 1.25) { PN.v = Math.max(0.12, v); PN.tz = S.aim.z; PN.ty = S.aim.y; charge = null; G.meter = null; S.phase = "run"; PN.t = 0; } } }
            else if (PN.t > 1 + rand() * 0.02) { const sk = K.sk; PN.v = 0.5 + rand() * 0.3; PN.tz = (rand() < 0.5 ? -1 : 1) * GW * (0.35 + 0.5 * Math.pow(rand(), 1 - sk * 0.6)); PN.ty = 16 + rand() * GH * (0.45 + sk * 0.16); S.phase = "run"; PN.t = 0; }
            if (dive) aimDive(I, h, S); return;
        }
        const RUN = 0.72; if (S.phase === "run") {
            const u = clamp(PN.t / RUN, 0, 1), e = u * u * (3 - 2 * u) * 0.6 + u * 0.4, z0 = K.lefty ? 46 : -46, ox = K.x, oz = K.z; K.x = lerp(x - 150, x - 24, e); K.z = lerp(z0, K.lefty ? 9 : -9, e); K.vx = (K.x - ox) / h; K.vz = (K.z - oz) / h; const show = smooth((u - 0.55) / 0.4); K.face = lerp(Math.atan2(150, -z0), Math.atan2(P.spot, PN.tz * 0.8), show); if (dive) aimDive(I, h, S);   // the last steps give away the side, for a keeper who watches
            if (PN.t > RUN - ACTS.shot.hit && !K.act) act(K, "shot", { pow: PN.v, left: K.lefty, turn: K.face, run: () => { const f = form(K.team), v = PN.v, sweet = v > 0.86 ? (v - 0.86) * 5 : 0, er = (0.016 + (1 - K.sk) * 0.05 + sweet * 0.05) * (1 - f * 0.6) * (K.team || o.auto ? 1 : PN.sure ? 0.45 : 1.7), sp = 820 + 760 * v, ty = Math.max(BALL, PN.ty + near0() * er * 620 + sweet * 95 * (1 - f * 0.6)), tz = PN.tz + near0() * er * 700, d = hyp(P.spot, tz), t = d / sp, a = Math.atan2(P.spot, tz); send(K, "shot", Math.sin(a) * sp * (1 + AIR * t * 0.5), (ty - b.y + 0.5 * GRAV * t * t) / t, Math.cos(a) * sp * (1 + AIR * t * 0.5), { hot: v > 0.8 || G.fire[K.team] > 0 }); G.stat.shots[K.team]++; say("shot", { p: K, pow: v, d: P.spot }); S.phase = "fly"; PN.t = 0; if (!dive) { const read = rand() < 0.24 + W.sk * 0.34 - (f > 0.9 ? 0.08 : 0) + (K.team || o.auto ? 0 : PN.sure ? -0.12 : 0.12); PN.guess = read ? (Math.abs(tz) < 62 ? 0 : Math.sign(tz)) : rand() < 0.18 ? 0 : rand() < 0.5 ? -1 : 1; PN.at = Math.max(0.02, t * 0.5 - 0.05 + rand() * 0.07); } } });
            return;
        }
        if (S.phase === "fly") {
            K.vx *= 1 - 5 * h; K.vz *= 1 - 5 * h; K.x += K.vx * h; K.z += K.vz * h; if (dive) aimDive(I, h, S); else if (!PN.dive && PN.t > PN.at) { PN.dive = { t: G.t, sd: PN.guess }; const y = look().find((q) => q.x > P.hx - 20) || { y: 60, z: 0 }; if (PN.guess) { const A = act(W, "dive", { side: local(W, W.x, W.z + PN.guess)[0] > 0 ? 1 : -1, high: clamp((y.y - 30) / 88 + near0() * 0.4, 0, 1) }); A.push = PN.guess * (150 + W.sk * 110 + Math.min(80, Math.abs(y.z) * 0.3)); } else act(W, "save", { high: 0.4 }); }
            if (!PN.done && b.x > W.x - 26 && b.x < P.hx + 8 && !b.net) {   // does the keeper get to it?
                const A = W.act, dz = b.z - W.z, sd = Math.sign(dz) || 1; let ok = false; if (A && A.k === "dive") { const way = A.push ? Math.sign(A.push) : sd, u = A.t, stretch = dive ? (PN.sure ? 106 : 84) : 52 + W.sk * 34, hi = 34 + 96 * A.high; ok = sd === way ? Math.abs(dz) < stretch + 14 && Math.abs(b.y - hi) < 62 : Math.abs(dz) < (dive && PN.sure ? 78 : 52) && b.y < 96; } else ok = Math.abs(dz) < 44 && b.y < 175; const fast = b.vx; if (ok && rand() < clamp(1.08 - fast / 5200 - (G.fire[S.turn] > 0 ? 0.12 : 0), 0.4, 0.96)) { PN.done = true; b.vx = -160 - rand() * 240; b.vz = sd * (180 + rand() * 260); b.vy = 80 + rand() * 160; b.last = W; b.id = ++kickId; say("save", { p: W, kind: "parry" }); G.stat.on[S.turn]++; endPen(false); } else if (ok) PN.done = true; else PN.done = b.x > W.x;
            }
            if (S.phase === "fly" && (PN.t > 2.2 || (b.x < x - 60 && PN.t > 0.6) || hyp(b.vx, b.vz) < 30 && PN.t > 1)) endPen(false); return;
        }
        if (PN.t > 1.7) { S.turn = 1 - S.turn; const [a, c] = S.shots, n = Math.min(a.length, c.length), A = a.filter(Boolean).length, C = c.filter(Boolean).length, la = Math.max(0, S.of - a.length), lc = Math.max(0, S.of - c.length); let won = null; if (a.length <= S.of && c.length <= S.of) { if (A > C + lc) won = 0; else if (C > A + la) won = 1; } if (won == null && a.length === c.length && n >= S.of && A !== C) won = A > C ? 0 : 1; if (won != null) { G.state = "over"; say("whistle", { n: 3 }); say("end", { team: won }); for (const p of players) act(p, p.team === won ? "cheer" : "sad", { n: p.id }); return; } lineUp(); G.state = "set"; stateT = 0; G.ask = S.turn === 0 && !o.auto; say("set", { why: "pen", due: S.turn, ask: G.ask }); }
    }
    function aimDive(I, h, S) { const W = G.me; S.aim.z = clamp(S.aim.z + (I.z * 170 - S.aim.z) * Math.min(1, 9 * h), -GW, GW); S.aim.y = clamp(S.aim.y + (60 + I.x * 60 - S.aim.y) * Math.min(1, 9 * h), 20, GH); if (S.phase !== "aim" && !PN.dive && I.shoot && !was.shoot) { const sd = Math.abs(I.z) > 0.2 ? Math.sign(I.z) : 0; PN.dive = { t: G.t, sd }; if (sd) act(W, "dive", { side: local(W, W.x, W.z + sd)[0] > 0 ? 1 : -1, high: clamp(0.45 + I.x * 0.6, 0, 1) }).push = sd * ((PN.sure ? 320 : 240) + form(0) * 50); else act(W, "save", { high: clamp(0.4 + I.x * 0.6, 0, 1) }); } }
    function endPen(ok) { const S = G.pens; if (S.phase === "done") return; S.phase = "done"; PN.t = 0; S.shots[S.turn].push(ok ? 1 : 0); G.score = S.shots.map((l) => l.filter(Boolean).length); say("pen", { ok, team: S.turn, p: out[S.turn][0] }); const K = out[S.turn][0], W = keeperOf[1 - S.turn]; if (!K.act || K.act.t > 0.4) act(K, ok ? "cheer" : "sad", { n: K.id + S.shots[0].length }); else K.next = ok ? "cheer" : "sad"; void W; }

    /* ---------- one moment ---------- */
    function one(I, h) {
        G.t += h; tick++; stateT += h; switchT += h; b.age += h; for (const t of [0, 1]) if (G.fire[t] > 0 && G.state === "live") G.fire[t] = Math.max(0, G.fire[t] - h);
        /* moves run their course */
        for (const p of players) {
            p.off = Math.max(0, p.off - h); p.slow = Math.max(0, p.slow - h); p.beat = Math.max(0, p.beat - h); p.safe = Math.max(0, p.safe - h); p.cool = Math.max(0, p.cool - h); if (p.order && (p.order.t -= h) <= 0) p.order = null; const A = p.act; if (!A) continue; A.t += h;
            if (A.k === "slide") { const v = A.v0 * clamp(1.15 - A.t * 1.7, 0, 1); p.vx = Math.sin(A.go) * v; p.vz = Math.cos(A.go) * v; if (G.state === "live") sliding(p, A); } else if (A.k === "dive") { const v = A.push * (A.t < 0.3 ? 1 : clamp(1 - (A.t - 0.3) * 3.4, 0, 1)); p.vx *= 1 - 6 * h; p.vz = v || 0; } else if (DOWN[A.k]) { p.vx *= 1 - 5 * h; p.vz *= 1 - 5 * h; }
            else if (SKILLS[A.k]) { const u = A.t / A.secs, a = A.k === "roll" ? A.f0 + A.side * 0.95 : A.k === "cut" ? lerp(A.f0, A.f0 + wrap(A.go - A.f0), smooth(u * 2)) : A.k === "turn" ? A.f0 + wrap(A.go - A.f0) * smooth((u - 0.2) / 0.6) : A.f0, v = A.k === "roll" ? Math.max(230, A.v0 * 0.9) : A.k === "turn" ? A.v0 * (u < 0.45 ? 0.35 : 0.8) : A.k === "cut" ? A.v0 * 0.85 : A.v0 * (u < 0.5 ? 0.8 : 1.18); p.vx = Math.sin(a) * v; p.vz = Math.cos(a) * v; if (A.k !== "roll") p.face = wrap(a); }
            if (!A.did && A.run && A.hit != null && A.t >= A.hit) { A.did = true; const own = b.by === p, reach = !b.by && hyp(b.x - p.x, b.z - p.z) < 82 && b.y < 200; if (!FEET[A.k] && A.k !== "head" || own || reach) A.run(p); } if (A.t >= A.secs) { p.act = null; if (p.next) { const k = p.next; p.next = null; act(p, k, { n: p.id + G.score[0] }); } }
        }
        if (pens) { if (G.state === "set") { if (!G.ask && stateT > 0.9) startPen(); } else if (G.state === "live") pensStep(I, h); for (const p of players) { if (p.act && (p.act.k === "dive")) p.z += p.vz * h; } rollOn(h); return; }

        if (G.state === "set") {
            const set = !G.ask, late = G.off ? 0.75 : 0; /* offside: everyone waits a moment, so it can be seen */ if (set && stateT > 0.55 + late) { for (const p of players) { if (p.act && DOWN[p.act.k]) continue; if (p.to) { const d = hyp(p.to[0] - p.x, p.to[1] - p.z); goTo(p, h, p.to[0], p.to[1], d > 500 ? 2 : 1, true); } else drive(p, h, 0, 0, 1, true); } const T = G.taker, d = T ? hyp(T.to[0] - T.x, T.to[1] - T.z) : 0; if (stateT > 1.1 + late && (d < 46 || stateT > 2.6 + late)) { if (d > 260) { T.x = T.to[0]; T.z = T.to[1]; } begin(G.due); } } else for (const p of players) drive(p, h, 0, 0, 1, true); rollOn(h); move(h); return;
        }
        if (G.state === "goal") { const W = players.find((p) => p.party); for (const p of players) { if (p === W && p.act) { const s = side(p.team); drive(p, h, s * 0.5, (p.z >= 0 ? 1 : -1) * 0.9, stateT < 1.9 ? PACE.run : 40); } else if (W && p.team === W.team && !p.gk) goTo(p, h, W.x - 60 + (p.id % 3) * 60, W.z - 50 * (p.id % 2), 1); else drive(p, h, 0, 0, 1); } rollOn(h); move(h); if (stateT > 3) { for (const p of players) p.party = false; const t = b.net > 0 ? 1 : 0; if (o.golden && G.score[0] !== G.score[1]) { over(); return; } stop("goal", t, [0, 0]); } return; }
        if (G.state === "over") { for (const p of players) drive(p, h, 0, 0, 1); rollOn(h); move(h); return; }

        /* play */
        if (!still) { since += h; if (!walk && Number.isFinite(secs)) { G.clock.left = Math.max(0, G.clock.left - h); G.clock.min = (G.clock.half - 1) * 45 + 45 * (1 - G.clock.left / secs); } if (b.by) G.stat.time[b.by.team] += h; }
        if (!walk && G.clock.left <= 0 && Number.isFinite(secs) && !(b.kind === "shot" && b.age < 1.2) && !b.net) { if (G.clock.half === 1) { G.clock.half = 2; G.clock.left = secs; G.clock.min = 45; stop("half", 1, [0, 0]); return; } over(); return; }
        if (!walk && !o.auto && since > gap.max && !still && calm()) { stop("break", b.by ? b.by.team : G.poss, [b.x, b.z]); return; }
        if (laws && tick % 3 === 0) onLine[G.poss] = lineOf(G.poss); if (tick % 12 === 0) orders(0); if (tick % 12 === 6) orders(1); if (still && still.p !== b.by) still = null;
        if (walk && after > 0) { after -= h; if (after <= 0) again(); }
        /* who the student moves: whoever has it for their side, and when the other side has it, the one who can do something about it */
        if (!o.auto && !walk) { let n = null, nd = 1e9; const q = b.by && b.by.team === 1 ? { x: b.x + b.by.vx * 0.3 - 40, z: b.z } : b; for (const p of out[0]) { if (p === G.me || (p.act && DOWN[p.act.k])) continue; const d = D(p, q); if (d < nd) { nd = d; n = p; } } G.next = n; if (G.me.gk && b.by !== G.me && !b.to && n) setMe(n); if (b.by !== G.me && !(b.by && b.by.team === 0) && !(b.to && b.to.team === 0) && n && switchT > 1.1 && !charge && !busy(G.me) && nd + 330 < D(G.me, q)) setMe(n); }
        for (const p of players) { p.dash = false; if (isMe(p) || (walk && p === G.me && !o.auto)) { if (p.act && DOWN[p.act.k]) { charge = null; G.meter = null; } else student(p, I, h); } else if (b.by === p) carrier(p, h); else if (p.gk) keeper(p, h); else other(p, h); }
        aimMark(I); early(); rollOn(h); move(h); if (!b.by && G.state === "live") claim();
        /* running hard tires them, and a breather puts it right */
        for (const p of players) p.tired = clamp(p.tired + (p.dash && hyp(p.vx, p.vz) > 340 ? 0.085 : -0.075) * h * (small ? 1 : 0.8), 0, 1);
    }
    const calm = () => { const q = b.by; if (!q || busy(q)) return false; if (b.held) return q.hold > 0.5; const s = side(q.team); return q.x * s < P.hx * 0.3 && closeness(q) > 90 && !charge; };
    function aimMark(I) { const p = G.me; G.aim = null; if (o.auto || b.by !== p || (p.act && FEET[p.act.k])) return; if (charge && charge.k === "shoot") return; const m = hyp(I.x, I.z) > 0.25, dx = m ? I.x : Math.sin(p.face), dz = m ? I.z : Math.cos(p.face), q = pick(p, dx, dz, charge ? 200 + clamp(charge.t / charge.full, 0, 1) * (small ? 900 : 1500) : 0); if (q) { const [x, z] = lead(p, q, charge && charge.k === "thru"); G.aim = { x, z, to: q }; } }
    /** Everyone moves; nobody stands inside anybody, or outside the ground. */
    function move(h) {
        for (const p of players) { p.x += p.vx * h; p.z += p.vz * h; } for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) { const p = players[i], q = players[j], dx = q.x - p.x, dz = q.z - p.z; if (dx > 30 || dx < -30 || dz > 30 || dz < -30) continue; const d = hyp(dx, dz) || 1, R = 27; if (d >= R || (p.act && DOWN[p.act.k]) || (q.act && DOWN[q.act.k])) continue; const k = (R - d) / d, w = b.by === p ? 0.3 : b.by === q ? 0.7 : 0.5; p.x -= dx * k * w; p.z -= dz * k * w; q.x += dx * k * (1 - w); q.z += dz * k * (1 - w); }
        const mx = P.hx + (P.boards ? -14 : 150), mz = P.hz + (P.boards ? -14 : 120); for (const p of players) { const net = Math.abs(p.z) < GW - 12 && P.boards; p.x = clamp(p.x, net ? -P.hx - 30 : -mx, net ? P.hx + 30 : mx); p.z = clamp(p.z, -mz, mz); if (P.boards) { const cx = P.hx - P.r, cz = P.hz - P.r, ax = Math.abs(p.x) - cx, az = Math.abs(p.z) - cz; if (ax > 0 && az > 0) { const d = hyp(ax, az), m = P.r - 14; if (d > m) { p.x = Math.sign(p.x) * (cx + (ax / d) * m); p.z = Math.sign(p.z) * (cz + (az / d) * m); } } } }
    }
    /** The ball's own moment: at someone's feet, or on its way, off the wood, into the net or out. */
    function rollOn(h) {
        if (b.by) { carried(h); if (G.state === "live" && !still && !b.held) outside(); return; }
        const v = hyp(b.vx, b.vy, b.vz), n = clamp(Math.ceil((v * h) / 7), 1, 5); for (let i = 0; i < n; i++) {
            const x0 = b.x; const hop = fly(b, h / n); if (hop > 90 && !b.net) say("bounce", { hard: clamp(hop / 700, 0, 1), x: b.x, z: b.z }); if (b.net) { const s = b.net, dd = P.goal.d; if ((b.x - s * P.hx) * s > dd - 8) { b.x = s * (P.hx + dd - 8); b.vx *= -0.12; b.vz *= 0.5; } if ((b.x - s * P.hx) * s < 10 && b.vx * s < 0) b.vx *= -0.3; if (Math.abs(b.z) > GW - 8) { b.z = Math.sign(b.z) * (GW - 8); b.vz *= -0.2; } if (b.y > GH - 8) { b.y = GH - 8; b.vy = Math.min(b.vy, 0) * 0.3; } b.vx *= 1 - 1.6 * (h / n); b.vz *= 1 - 1.6 * (h / n); continue; }
            const w = posts(b); if (w > 0) { say("post", { hard: clamp(w / 1300, 0, 1), x: b.x, y: b.y, z: b.z }); b.spin = 0; b.id = ++kickId; if (b.kind === "shot") b.kind = "loose"; b.to = null; } const s = b.x < 0 ? -1 : 1; if (b.x * s > P.hx + BALL && x0 * s <= P.hx + BALL && Math.abs(b.z) < GW && b.y < GH) { if (pens) { b.net = 1; say("net", { x: b.x, y: b.y, z: b.z, s }); G.stat.on[G.pens.turn]++; endPen(true); } else scored(s); continue; }
            const e = boards(b); if (e > 0) { if (e > 60) say("board", { hard: clamp(e / 1100, 0, 1), x: b.x, z: b.z }); b.id = ++kickId; b.spin = 0; if (b.to && e > 200) b.to = b.to.team === 0 ? b.to : null; }
        }
        if (G.state === "live" && !b.net) outside();
    }
    function outside() {
        const ax = Math.abs(b.x), az = Math.abs(b.z), s = b.x < 0 ? -1 : 1; if (ax <= P.hx + BALL && az <= P.hz + BALL) return; if (P.boards && b.by) return; const last = b.last ? b.last.team : 1; if (pens) { if (G.pens.phase === "fly" && ax > P.hx + 60) { say("wide", { p: b.last }); endPen(false); } return; }
        if (walk) { if (after <= 0) { after = 0.9; say("wide", { p: b.last }); } return; } if (small) { if (ax > P.hx + BALL) { const own = s > 0 ? 1 : 0; if (last !== own) { say("over", { p: b.last }); stop("goalkick", own, [s * (P.hx - 60), 0]); } else stop("corner", 1 - own, [s * (P.hx - 130), (b.z < 0 ? -1 : 1) * (P.hz - 130)]); } else stop("throw", 1 - last, [clamp(b.x, -P.hx + 330, P.hx - 330), Math.sign(b.z) * (P.hz - 20)]); return; }
        if (ax > P.hx + BALL) { const own = s > 0 ? 1 : 0; if (last !== own) { if (b.kind === "shot" || b.kind === "head") say("wide", { p: b.last }); stop("goalkick", own, [s * (P.hx - 300), (b.z < 0 ? -1 : 1) * GW * 0.6]); } else stop("corner", 1 - own, [s * (P.hx - 10), (b.z < 0 ? -1 : 1) * (P.hz - 10)]); } else stop("throw", 1 - last, [clamp(b.x, -P.hx + 40, P.hx - 40), Math.sign(b.z) * (P.hz + 4)]);
    }
    /** The kickabout: the ball comes back to the student. */
    function again() { const p = G.me; drop(); b.net = 0; const f = Math.atan2(P.hx - p.x, -p.z); if (p.x > P.hx - 260) { p.x = P.hx - 1100; p.z = clamp(p.z, -500, 500); } p.face = f; Object.assign(b, { x: p.x + Math.sin(f) * 30, z: p.z + Math.cos(f) * 30, y: BALL, vx: 0, vy: 0, vz: 0, last: p }); p.act = null; gain(p); after = 0; }

    G.take = () => { const e = events; events = []; return e; };
    G.step = (dt, I) => { I = { x: +(I && I.x) || 0, z: +(I && I.z) || 0, run: !!(I && I.run), pass: !!(I && I.pass), shoot: !!(I && I.shoot), lob: !!(I && I.lob), thru: !!(I && I.thru), skill: !!(I && I.skill) }; owe = Math.min(0.25, owe + dt); while (owe >= STEP) { owe -= STEP; if (G.state === "live" || G.state === "goal" || G.state === "set") one(I, STEP); else one({ x: 0, z: 0 }, STEP); was = I; } };

    /* ---------- begin ---------- */
    if (pens) { G.pens = { turn: 0, shots: [[], []], of: 5, phase: "aim", aim: { z: 0, y: 60 } }; lineUp(); G.ask = !o.auto; say("set", { why: "pen", due: 0, ask: G.ask }); }
    else if (walk) { teamOf[0].forEach((p, i) => { p.x = P.hx - [980, 700, 800, 1250][i]; p.z = [0, -620, 560, -260][i]; p.face = Math.PI / 2; }); teamOf[1].forEach((p) => { p.x = P.hx - 50; p.z = 0; }); again(); }
    else { G.why = "kickoff"; G.spot = [0, 0]; G.due = 0; arrange(0, true); b.x = b.z = 0; G.ask = !o.auto; say("set", { why: "kickoff", due: 0, ask: G.ask }); }
    return G;
}
