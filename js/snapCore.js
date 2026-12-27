/* ==========================================
   Anchor Board — the football game itself (Dec 27 2026, Harbor Gridiron). Eddie: "I want it to be build like NCAA (the new one). I don't want to get to caught up in the graphics just the game play."
   Rules, ball, and everyone's mind: a snap, a pocket that gives way in time, five receivers on real routes, soft and hard throws led with the stick, handoffs, the read, the pitch, the quick throw off a run, blockers who
   hold on and lose, carriers who step round, spin, lower a shoulder or jump, zones and man coverage, a rush, tackles that hold or don't, interceptions, kicks, a clock, downs, tries and overtime. Nothing here knows about
   the page or the picture. The numbers are in js/snapField.js, the plays in js/snapBook.js, the shapes of everything in tools/arena/snap/BUILD.md. The same seed plays the same game, so tools/arena/snap-core.test.mjs
   can play whole ones.

   makeGame({ mode, seed, teams, secs, auto }) -> G     auto: nobody plays; the student's side thinks for itself too (tests)
     G.choose({ id, flip })   G.step(dt, input)   G.take() -> what happened   G.go(ok) after a question   G.heat(team, n) form
========================================== */
import { FIELD, YD, BALL, GRAV, PACE, ACTS, dirOf, xAt, yardAt } from "./snapField.js?v=1";
import { OFF, DEF, CATCHERS, CALLS, playOf, callOf, lineup, mirror, path, way, numbers, menu } from "./snapBook.js?v=1";
const STEP = 1 / 60, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = Math.hypot, wrap = (a) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2, lerp = (a, b, u) => a + (b - a) * u;
/* how fast each place on the field is, and how large it is drawn */
const FAST = { QB: 0.95, RB: 1.01, X: 1.02, Z: 1.02, SL: 1.01, TE: 0.94, LT: 0.76, LG: 0.76, C: 0.76, RG: 0.76, RT: 0.76, MLB: 0.96, WLB: 0.96, CB1: 1, CB2: 1, NB: 1, SS: 0.99, FS: 1, DE1: 0.86, DE2: 0.86, DT1: 0.76, DT2: 0.76 };
const BIG = { LT: 1.12, LG: 1.13, C: 1.12, RG: 1.13, RT: 1.12, DT1: 1.14, DT2: 1.14, DE1: 1.09, DE2: 1.09, TE: 1.05, MLB: 1.04, WLB: 1.03 }, FRONT = { DE1: 1, DT1: 1, DT2: 1, DE2: 1 }, OLINE = { LT: 1, LG: 1, C: 1, RG: 1, RT: 1 };
const DOWN = { tackled: 1, pancake: 1, dive: 1 }, MOVES = { juke: 1, spin: 1, truck: 1, stiff: 1, hurdle: 1 };
/* where a zone's middle is, in yards from the ball, and whether it is a deep one */
const ZONES = {
    cover3: { CB1: [18, -15, 1], CB2: [18, 15, 1], FS: [20, 0, 1], NB: [7, 11], SS: [7, -11], MLB: [8, -3.5], WLB: [8, 4] }, cover2: { SS: [18, -11, 1], FS: [18, 11, 1], CB1: [5, -17], CB2: [5, 17], NB: [9, 9], WLB: [9, -8], MLB: [11, 0] },
    prevent: { CB1: [24, -16, 1], CB2: [24, 16, 1], SS: [26, -6, 1], FS: [26, 6, 1], NB: [13, 11], WLB: [13, -11], MLB: [11, 0], DT2: [7, 3] },
};
const none = () => ({ act: null, f: null, e: null, r: null, q: null });

export function makeGame(o) {
    const mode = o.mode || "game", walk = mode === "walk", drill = mode === "drill", F = FIELD, secs = o.secs || 75; let r32 = (o.seed || 1) >>> 0; const rand = () => { r32 = (r32 + 0x6d2b79f5) | 0; let t = Math.imul(r32 ^ (r32 >>> 15), 1 | r32); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, near0 = () => rand() + rand() - 1;
    let events = [], owe = 0, was = {}, actId = 0, T = 0, live = 0, askAt = 0, res = null, hold = null, idle = 9, mesh = null, bite = 0, cut = null, snapT = 0, crash = false, key_ = null, trail = null, firstBall = 0, nextUp = null, cpu = null, lines = null, openAt = 0, ballZ = 0, tried = new Set(), jumpT = -9, landed = 0, thrown = null, loose = 0, scoreYards = 0, motion = null, swingT = 0, reveal = false, stalls = 0, setT = 0, early = 0;
    const say = (k, x) => { if (events.length < 400) events.push(Object.assign({ k }, x)); };
    const players = [0, 1].flatMap((team) => o.teams[team].map((m, i) => ({ id: 0, team, i, nm: m.nm, lk: m.lk, no: m.no, sk: clamp(m.skill == null ? 0.6 : m.skill, 0, 1), pos: "", off: false, big: 1, x: 0, y: 0, z: 0, vx: 0, vz: 0, ax: 0, az: 0, face: team ? -Math.PI / 2 : Math.PI / 2, ball: false, stance: null, back: false, eng: null, act: null, look: null, tired: 0, on: false, job: null, spot: [0, 0], beat: 0, slow: 0, cool: 0, react: 0, engT: 0, fix: 0, broke: 0, goT: 0 }))); players.forEach((p, i) => (p.id = i));
    const side = [players.filter((p) => !p.team), players.filter((p) => p.team)], b = { x: 0, y: 12, z: 0, vx: 0, vy: 0, vz: 0, by: null, kind: "", spiral: 0, hot: false, t: 0, to: null, last: null }, zero = () => [0, 0];
    const G = { mode, field: F, players, ball: b, me: players[0], next: null, state: "break", why: "drive", ask: false, side: 0, t: 0, ready: false, pocket: false, score: [0, drill ? 4 : 0], mo: 0, fire: zero(), heatOf: zero(), does: none(), menu: [], kicks: [], try: false, catchers: [], meter: null, aim: null, kick: null, last: null, play: null, flip: false, call: null, los: 0, mark: null, clock: { q: 1, left: drill ? o.secs || 75 : secs, on: false }, drive: { team: 0, down: 1, togo: 10, yard: 25, goal: false }, ot: null, goal: drill ? { need: 4 } : null, log: [],
        stat: Object.fromEntries("att cmp passY runs runY plays firsts third thirdOk sacks picks td fg fgTry bigs".split(" ").map((k) => [k, zero()])) };
    const D = (p, q) => hyp(p.x - q.x, p.z - q.z), at = (pos) => side[G.side].find((p) => p.pos === pos), dAt = (pos) => side[1 - G.side].find((p) => p.pos === pos), isMe = (p) => p === G.me && !o.auto, up = (p) => !(p.act && DOWN[p.act.k]), dir = () => dirOf(G.side), X = (u) => G.los + dir() * u * YD, Z = (w) => ballZ + dir() * w * YD, U = (x) => ((x - G.los) * dir()) / YD;
    /** How well a team is going: a right answer, three in a row, and the crowd. */
    const form = (t) => (G.fire[t] > 0 ? 0.16 : G.heatOf[t] * 0.035) + clamp(t ? -G.mo : G.mo, 0, 1) * 0.06, sk = (p) => clamp(p.sk + form(p.team), 0, 1.1), swing = (t, v) => { G.mo = clamp(G.mo + (t ? -v : v), -1, 1); };
    function act(p, k, x) { p.act = Object.assign({ k, t: 0, id: ++actId, secs: ACTS[k].secs, hit: ACTS[k].hit, side: 1, left: false, high: 0.5, pow: 0, n: 0, who: null }, x); return p.act; }
    function setMe(p, quiet) { if (!p || p === G.me) return; G.me = p; idle = 0; if (!quiet) say("switch", { p }); }
    const free = (p) => { if (p.eng) { p.eng.eng = null; p.eng = null; } };

    /* ---------- the ball ---------- */
    function give(p) { if (b.by) b.by.ball = false; b.by = p; b.kind = ""; b.vx = b.vy = b.vz = 0; b.spiral = 0; b.hot = false; b.to = null; b.last = p; p.ball = true; free(p); p.stance = null; }
    function loosen() { if (b.by) { b.by.ball = false; b.last = b.by; } b.by = null; }
    /** Send it from where it is to (x, y, z), there after t seconds. */
    function send(kind, x, y, z, t, to) { loosen(); b.kind = kind; b.vx = (x - b.x) / t; b.vz = (z - b.z) / t; b.vy = (y - b.y + 0.5 * GRAV * t * t) / t; b.t = 0; b.due = t; b.to = to || null; landed = 0; }

    /* ---------- drives, downs and the clock ---------- */
    function newDrive(team, yard, why) { yard = clamp(Math.round(yard), 1, 99); G.side = team; G.try = false; G.drive = { team, down: 1, togo: Math.min(10, 100 - yard), yard, goal: yard >= 90 }; G.why = why; ballZ = 0; reveal = false; spots(); }
    /** Before a drive: a question decides how it starts, unless the last one was a moment ago. */
    function breakFor(team, yard, why) { newDrive(team, yard, why); if (!team && walk) { toCall(); return; } G.state = "break"; T = 0; G.does = none(); G.kick = null; G.ask = !o.auto && !walk && (why === "half" || G.t - askAt > 11 || !askAt); if (!G.ask) nextUp = () => toCall(); }
    function spots() { const d = G.drive; G.los = xAt(d.team, d.yard); G.mark = d.goal || G.try ? null : xAt(d.team, d.yard + d.togo); b.x = G.los; b.z = ballZ; b.y = 10; loosen(); b.kind = ""; b.vx = b.vy = b.vz = 0; }
    /** What the student gets for a right answer: a big return, or the other side pinned deep. A miss is the usual spot. */
    G.go = (ok) => {
        if (!G.ask) return; G.ask = false; askAt = G.t || 0.01; const d = G.drive; if (ok) { swing(0, 0.22); reveal = true; } if (G.why !== "third" && G.why !== "overtime" && !G.try && ok) { const y = d.team ? Math.max(5, d.yard - 12) : Math.min(80, d.yard + 15); newDrive(d.team, y, G.why); reveal = true; } if (G.why === "overtime" && ok) { const y = d.team ? 70 : 80; newDrive(d.team, y, "overtime"); reveal = true; }
        toCall();
    };
    G.heat = (t, n) => { if (n <= 0) { G.heatOf[t] = 0; return; } G.heatOf[t] = Math.min(3, G.heatOf[t] + n); if (G.heatOf[t] >= 3 && !(G.fire[t] > 0)) { G.fire[t] = 45; G.heatOf[t] = 0; say("fire", { team: t }); } };
    G.take = () => { const e = events; events = []; return e; };
    const inReach = () => 117 - G.drive.yard <= 52;
    function toCall() {
        G.state = "call"; T = 0; G.last && 0; G.ready = false; G.pocket = false; G.meter = G.aim = null; G.kick = null; G.does = none(); G.play = G.call = null; G.catchers = []; hold = null; const d = G.drive; spots(); d.goal = d.yard + d.togo >= 100;
        /* everybody drifts back toward where they will be */
        for (const p of players) { p.off = p.team === G.side; p.pos = (p.off ? OFF : DEF)[p.i]; p.big = BIG[p.pos] || 1; free(p); p.job = null; p.look = null; p.y = 0; p.stance = null; p.spot = [G.los + dir() * (p.off ? -8 : 7) * YD + ((p.i % 3) - 1) * 60, ballZ + (p.i - 5) * 70]; } setMe(players[0], true);
        G.menu = G.side ? CALLS.map((c) => c.id) : menu({ down: d.down, togo: d.togo, yard: d.yard, kick: inReach() }).map((p) => p.id); if (G.side) { const s = d.togo <= 3, l = d.togo >= 8 && d.down > 1; G.menu.sort((x, y) => rank(y, s, l) - rank(x, s, l)); }
        G.kicks = G.side || walk ? [] : G.try ? ["xp"] : [...(inReach() ? ["fg"] : []), ...(d.down === 4 && !drill && !G.ot ? ["punt"] : [])];
        if (G.side) { cpu = theirPlay(); if (cpu.play.kick) { startKick(cpu.play.kick, 1); return; } }
        if (!G.ask && !walk && !o.auto && !G.try && d.down === 3 && !G.side && G.t - askAt > 40) { G.why = "third"; G.ask = true; }
    }
    const rank = (id, short, long) => ({ cover3: 3, cover2: 2.6, man: 2.4, blitz: long ? 1.6 : 1.9, stuff: short ? 4 : 1.8, prevent: long && G.drive.down > 2 && G.drive.togo > 13 ? 3.5 : 0.5 }[id] || 0);
    /** What the other team calls. */
    function theirPlay() {
        const d = G.drive, late = G.clock.q >= 4 && G.clock.left < 40, need = G.score[0] - G.score[1]; if (G.try) return { play: playOf(need === 2 && G.clock.q >= 4 ? "slants" : rand() < 0.88 ? "xp" : "mesh"), flip: rand() < 0.5 };
        if (d.down === 4 && !walk) { const must = (late && need > 0) || (G.ot && G.ot.turn && need > 3); if (!must && inReach() && !(d.togo <= 1 && rand() < 0.3)) return { play: playOf("fg") }; if (!must && !G.ot && d.yard < 66 && !(d.togo <= 1 && d.yard > 45 && rand() < 0.5)) return { play: playOf("punt") }; }
        const l = menu({ down: d.down, togo: d.togo, yard: d.yard }).slice(0, 9), k = Math.floor(Math.pow(rand(), 1.5) * l.length); return { play: l[k], flip: rand() < 0.5 };
    }
    /** What the other team's defense calls. */
    function theirCall() { const d = G.drive, u = rand(), long = d.togo >= 8 && d.down > 1; if (walk) return callOf("cover3"); if (d.togo <= 2 && u < 0.5) return callOf("stuff"); if (d.down >= 3 && d.togo > 14) return callOf(u < 0.6 ? "prevent" : "cover3"); return callOf(long ? (u < 0.34 ? "cover3" : u < 0.62 ? "cover2" : u < 0.85 ? "man" : "blitz") : u < 0.32 ? "cover3" : u < 0.52 ? "man" : u < 0.7 ? "cover2" : u < 0.84 ? "stuff" : "blitz"); }

    G.choose = ({ id, flip }) => {
        if (G.state !== "call" || G.ask) return false; if (!G.side && ["fg", "xp", "punt"].includes(id)) { if (!G.kicks.includes(id)) return false; startKick(id, 0); return true; }
        const play = G.side ? cpu.play : playOf(id), call = G.side ? callOf(id) : theirCall(); if (!play || play.kick || !call) return false; G.play = G.side ? null : play; G.flip = G.side ? !!cpu.flip : !!flip; lines = { play, call, flip: G.flip }; G.call = G.side || reveal ? call : null; setUp(); return true;
    };
    /** Everyone gets a place and something to do. */
    function setUp() {
        const { play, call, flip } = lines, s = dir(), zb = (s * ballZ) / YD, L = lineup(play, flip, zb); if (play.id === "jet") L.SL = [-1.2, clamp(7.5 * (flip ? -1 : 1), -24 - zb, 24 - zb)]; lines.L = L; G.state = "line"; T = 0; G.ready = false; mesh = null; cut = null; thrown = null; res = null; trail = null; key_ = null; bite = 0; tried = new Set(); motion = null; loose = 0; idle = 9; hold = null;
        for (const p of side[G.side]) { p.spot = [X(L[p.pos][0]), Z(L[p.pos][1])]; p.job = { k: "stand" }; } const n = numbers(play, L); lines.n = n;
        for (const pos of CATCHERS) { const w = path(play, pos, flip, L[pos], zb), p = at(pos); if (w) p.job = { k: "route", pts: w.map(([u, v]) => [X(u), Z(v)]), i: 1, sit: !!play.routes[pos].sit }; }
        if (!G.side) G.catchers = n.map((pos, i) => ({ n: i + 1, p: at(pos), pts: at(pos).job.pts, open: 0, first: true }));
        /* the defense */
        const W = { X: L.X[1], Z: L.Z[1], SL: L.SL[1], TE: L.TE[1], RB: L.RB[1] }, S = {}, wideW = ["X", "Z"].sort((a, c) => W[a] - W[c]), rest = ["SL", "TE", "RB"].sort((a, c) => Math.abs(W[c]) - Math.abs(W[a])), strong = W.SL >= 0 ? 1 : -1, press = call.id === "cover2" ? 5 : call.man || call.id === "stuff" ? 4.5 : call.id === "prevent" ? 11 : 7;
        S.DE1 = [1, -4.4]; S.DE2 = [1, 4.4]; S.DT1 = [1, -1.3]; S.DT2 = [1, 1.3]; S.MLB = [4.8, -0.6 * strong - (call.box > 0 ? 0 : 1)]; S.WLB = [4.8, 3 * strong * (call.id === "stuff" ? 0.6 : 1)]; S.CB1 = [press, W[wideW[0]]]; S.CB2 = [press, W[wideW[1]]]; S.NB = [5, W[rest[0]] * 0.96]; S.SS = [8, W[rest[1]] || -6 * strong]; S.FS = [13, 1.5 * strong];
        if (call.id === "cover2") { S.SS = [13, -10]; S.FS = [13, 10]; } if (call.id === "cover3") S.SS = [7, -strong * 6.5]; if (call.id === "prevent") { S.SS = [17, -7]; S.FS = [17, 7]; } if (call.id === "blitz") { S.FS = [7, W[rest[1]]]; S.SS = [6, W[rest[2]] * 0.6]; S.WLB = [2.4, 2.8 * strong]; S.MLB = [3, -1.6 * strong]; } if (call.id === "stuff") { S.SS = [5, W[rest[1]] * 0.9]; S.FS = [10, 0]; S.WLB = [3.2, 2.8 * strong]; S.MLB = [3.8, -2 * strong]; }
        const deepMost = 100 - G.drive.yard + 9; for (const p of side[1 - G.side]) { const q = S[p.pos]; q[0] = Math.min(q[0], Math.max(1, deepMost - 0.5)); q[1] = clamp(q[1], -25.5 - zb, 25.5 - zb); p.spot = [X(q[0]), Z(q[1])]; p.job = FRONT[p.pos] ? { k: "rush" } : { k: "zone", at: [p.spot[0], p.spot[1]] }; }
        const man = (d, r) => { const p = dAt(d); p.job = { k: "man", who: at(r) }; }; if (call.man || call.id === "stuff") { man("CB1", wideW[0]); man("CB2", wideW[1]); man("NB", rest[0]); if (call.id === "blitz") { man("FS", rest[1]); man("SS", rest[2]); dAt("WLB").job = { k: "rush" }; dAt("MLB").job = { k: "rush" }; } else { man("SS", rest[1]); if (call.id === "stuff") { man("MLB", rest[2]); dAt("WLB").job = { k: "rush" }; } else { man("WLB", rest[2]); dAt("MLB").job = { k: "zone", at: [X(7), Z(0)], r: 8 }; } dAt("FS").job = { k: "zone", deep: true, at: [X(19), Z(0)], r: 30 }; } }
        else { const zs = ZONES[call.id]; for (const k in zs) { const [u, w, deep] = zs[k], v = clamp(w * (["NB", "WLB"].includes(k) && call.id === "cover3" ? strong : k === "SS" && call.id === "cover3" ? strong : 1), -25 - zb, 25 - zb); dAt(k).job = { k: "zone", deep: !!deep, at: [X(Math.min(u, deepMost)), Z(v)], r: deep ? 13 : 8.5 }; } }
        /* who the quarterback reads: the end left alone on the side away from the run */
        if (play.read) { const w = way(play.hole, flip), right = w[w.length - 1][1] > 0; key_ = dAt(right ? "DE1" : "DE2"); crash = rand() < 0.5; key_.job = { k: "key" }; }
        assign(play, flip); setMe(players[0], true);
    }
    /** Who blocks whom. */
    function assign(play, flip) {
        const ol = side[G.side].filter((p) => OLINE[p.pos]).sort((p, q) => p.spot[1] - q.spot[1]), rush = side[1 - G.side].filter((p) => p.job.k === "rush").sort((p, q) => p.spot[1] - q.spot[1]), run = !!play.hole, lead = (play.lead || []).map((k) => mirror(k, flip)), hole = play.hole ? way(play.hole, flip) : null, taken = new Set();
        const cost = (p, q) => Math.abs(p.spot[1] - q.spot[1]) + 0.3 * Math.abs(p.spot[0] - q.spot[0]); for (const q of rush.slice().sort((x, y) => Math.abs(x.spot[1] - ballZ) - Math.abs(y.spot[1] - ballZ))) { let m = null, c = 260; for (const p of ol) { if (lead.includes(p.pos) || taken.has(p)) continue; const e = cost(p, q); if (e < c) { c = e; m = p; } } if (m) { taken.add(m); m.job = { k: "block", who: q }; } }
        for (const p of side[G.side]) { if (p.pos === "QB" || p.job.k === "route") continue; if (OLINE[p.pos] && taken.has(p)) continue; if (play.hole && play.by === p.pos) { p.job = { k: "carry" }; continue; } if (run && (p.pos === "X" || p.pos === "Z" || p.pos === "SL") && !lead.includes(p.pos)) { let m = null, e = 640; for (const q of side[1 - G.side]) { const d = hyp(q.spot[0] - p.spot[0], q.spot[1] - p.spot[1]); if (!taken.has(q) && d < e) { e = d; m = q; } } if (m) { taken.add(m); p.job = { k: "block", who: m, run }; continue; } }
            p.job = lead.includes(p.pos) ? { k: "lead", via: [X(hole[0][0] - 0.5), Z(hole[0][1])], hole: [X(1.5), Z(hole[hole.length - 1][1])] } : { k: "block", who: null, run, stay: !run }; }
    }

    /* ---------- the snap ---------- */
    function snap() {
        const { play } = lines, q = at("QB"); G.state = "live"; T = 0; live = 0; early = 0; G.ready = false; idle = 9; say("snap", { p: at("C") }); act(at("C"), "snap"); for (const p of players) { p.stance = null; p.react = p.off ? 0 : 0.1 + rand() * 0.12 + (1 - p.sk) * 0.12; p.goT = 0; }
        if (!G.side && drill) 0; b.x = at("C").x; b.z = at("C").z; b.y = 26; if (play.form === "iform") { give(q); snapT = 0.05; } else { send("snap", q.x + dir() * 14, 78, q.z, 0.3, q); snapT = 0.32; } G.pocket = play.kind === "pass" || !!play.rpo; if (play.kind === "pass" && play.fake) mesh = { k: "fake", p: at("RB"), at: 0.75 }; else if (play.kind === "run" && play.by !== "QB") mesh = { k: "hand", p: at(play.by), at: play.form === "iform" ? 0.75 : play.id === "jet" ? 0.3 : 0.45 }; else if (play.read || play.rpo) mesh = { k: "read", p: at("RB"), at: play.rpo ? 1.05 : 0.95 };
        if (mesh && mesh.k === "hand" && play.late) mesh.at += play.late; if (play.pitch) trail = at("RB"); if (play.by === "QB" && !play.pitch) bite = 0.7;
    }

    /* ---------- moving ---------- */
    /** Take p the way (dx, dz), up to 1 long, at a pace. */
    function drive(p, h, dx, dz, top, face) {
        const L = hyp(dx, dz); if (L > 1) { dx /= L; dz /= L; } let k = (FAST[p.pos] || 1) * (p.team ? 0.96 + p.sk * 0.07 : 0.975) * (1 + form(p.team) * 0.25); if (p.ball && !G.pocket) k *= 0.945; if (p.job && p.job.k === "lead" && live < 1.7) k = Math.max(k, 0.98); if (p.beat > 0) k *= 0.32; if (p.slow > 0) k *= 0.55; if (top > 380) k *= 1 - p.tired * 0.14; const A = p.act; if (A) { if (A.k === "throw" || A.k === "hand") k *= 0.55; else if (A.k === "take") k *= 0.92; else if (A.k === "catch") k *= 0.86; else if (A.k === "wrap" || A.k === "hit" || A.k === "stumble") k *= 0.35; else if (A.k === "truck") k *= 0.92; else if (A.k === "stiff") k *= 0.95; else if (A.k === "juke" || A.k === "spin") k *= 0.9; }
        const wx = dx * top * k, wz = dz * top * k, ex = wx - p.vx, ez = wz - p.vz, e = hyp(ex, ez), v = hyp(p.vx, p.vz), acc = (OLINE[p.pos] || FRONT[p.pos] ? 1000 : 1300) * (v > 330 ? 0.8 : 1) * h, u = e > acc ? acc / e : 1; p.vx += ex * u; p.vz += ez * u; p.ax = (ex * u) / h; p.az = (ez * u) / h;
        const vv = hyp(p.vx, p.vz); let f = face; if (f == null && vv > 40) f = Math.atan2(p.vx, p.vz); if (f != null) { const d = wrap(f - p.face), r = (vv > 330 ? 9 : 13) * h; p.face = wrap(p.face + clamp(d, -r, r)); } p.back = face != null && vv > 40 && Math.abs(wrap(Math.atan2(p.vx, p.vz) - face)) > 0.9;
    }
    /** Go to a place. hurry 0..2. face: look that way on the way. */
    function goTo(p, h, x, z, hurry = 2, face) { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz), v = hurry > 1 ? PACE.sprint : hurry ? PACE.run : PACE.jog, k = d < 50 ? d / 50 : 1; p.dash = hurry > 1; if (d < 6) { drive(p, h, 0, 0, 1, face); return true; } drive(p, h, (dx / d) * k, (dz / d) * k, v, face); return d < 26; }
    const toward = (p, q) => Math.atan2(q.x - p.x, q.z - p.z);
    /** Where p can meet q, who runs at v: ahead of them by the time it takes to get there. */
    function cutOff(p, q, sharp = 1) { const v = PACE.sprint * (FAST[p.pos] || 1) * 0.93; let t = 0; for (let i = 0; i < 4; i++) t = Math.min(2.2, hyp(q.x + q.vx * t - p.x, q.z + q.vz * t - p.z) / v); t *= sharp; return [q.x + q.vx * t, clamp(q.z + q.vz * t, -F.hz, F.hz)]; }

    /* ---------- blocking ---------- */
    function lock(p, q) { if (p.eng || q.eng || !up(p) || !up(q) || q.ball || p.ball || q.fix > 0) return; p.eng = q; q.eng = p; p.engT = q.engT = 0; q.act = p.act = null; if (rand() < 0.35) say("block", { p, on: q }); }
    /** Two who hold each other: who is winning, where they go, and when the one who wants past gets past. h: time. */
    function wrestle(p, h) {
        const q = p.eng, run = !!(b.by && b.by.pos !== "QB") || !!lines.play.hole; p.engT += h; const w = sk(q) - sk(p), carrier = b.by, s = dir(), size = (BIG[p.pos] || 1) - (BIG[q.pos] || 1); let push = run ? 58 - w * 60 + size * 160 : -34 - Math.min(40, p.engT * 24) - w * 44 + size * 90, goal = carrier || { x: X(-5), z: ballZ }; const a = toward(q, goal), dx = Math.sin(a), dz = Math.cos(a), sl = 60 + 26 * q.sk;
        p.vx = q.vx = s * push + dx * sl * (run ? 0.25 : 0.35); p.vz = q.vz = dz * sl * 0.9; const d = D(p, q) || 1, want = 42, m = (d - want) * 0.2, nx = (q.x - p.x) / d, nz = (q.z - p.z) / d; p.x += nx * m; p.z += nz * m; q.x -= nx * m; q.z -= nz * m;
        /* the blocker works round to stand between */
        if (carrier && carrier.team === p.team) { const cx = carrier.x - q.x, cz = carrier.z - q.z, l = hyp(cx, cz) || 1, tx = q.x + (cx / l) * want, tz = q.z + (cz / l) * want; p.x = lerp(p.x, tx, 2.6 * h * (1 - 0.4 * w)); p.z = lerp(p.z, tz, 2.6 * h * (1 - 0.4 * w)); }
        p.face = toward(p, q); q.face = toward(q, p); p.back = q.back = false;
        const near = carrier ? D(q, carrier) : 999, t = p.engT, slow = OLINE[p.pos] ? 1 : 1.9; let rate = run ? 0.1 + t * 0.2 : 0.06 + Math.max(0, t - 0.9) * 0.34; rate *= (1 + w * 1.9) * slow * (near < 95 ? 2.4 : 1) * (walk ? 0.3 : 1) * (G.fire[p.team] > 0 ? 0.6 : 1); if (isMe(q)) rate *= 1.35; if (!run && t < 0.95) rate = 0; if (rand() < rate * h) { shed(q, p); return; } if (rand() < 0.045 * h * (1 - w) && run) { free(p); act(q, "pancake", { who: p }); q.fix = 1.6; swing(p.team, 0.03); }
    }
    function shed(q, p) { free(q); act(q, "shed"); p.slow = 0.7; p.fix = 0.9; q.fix = 0.55; }
    /** A blocker with nobody in hand: the one they were given, or the nearest who could get to the ball. */
    function blocker(p, h) {
        const j = p.job, c = b.by, run = lines.play.hole && !G.pocket, s = dir(); let q = j.who && up(j.who) && !(j.who.eng && j.who.eng !== p) && U(j.who.x) > U(p.x) - 2.5 ? j.who : null; if (j.k === "lead" && !j.who && live < 1.6) { /* the first one with nobody on them out past the hole */ let m = null, e = 330; for (const d of side[1 - p.team]) if (!d.eng && up(d) && !players.some((o_) => o_ !== p && o_.job && o_.job.k === "lead" && o_.job.who === d)) { const u = hyp(d.x - s * 60 - j.hole[0], d.z - j.hole[1]); if (u < e) { e = u; m = d; } } if (m && (!j.via || hyp(p.x - j.via[0], p.z - j.via[1]) < 190)) { j.who = q = m; j.via = null; } }
        if (j.k === "lead" && live < 1.1 && j.via) { if (goTo(p, h, j.via[0], j.via[1], 2)) j.via = null; j.via && near(p, 60); return; }
        if (!q) { let e = 1e9; for (const d of side[1 - p.team]) { if (d.eng || !up(d)) continue; const from = c ? D(d, c) : D(d, p), me = D(d, p); if (j.stay && !run && c && c.pos === "QB" && me > 170) continue; const u = me + (c ? from * 0.75 : 0) + (c && (d.x - c.x) * s < -40 && run ? 500 : 0); if (u < e && me < 700) { e = u; q = d; } } }
        if (!q) { const back = lines.play.kind === "pass" || G.pocket; if (back) goTo(p, h, X(-1.6), p.spot[1], 0, s > 0 ? Math.PI / 2 : -Math.PI / 2); else if (c) goTo(p, h, c.x + s * 200, c.z + (p.z - c.z) * 0.5, 2); return; }
        const pass = lines.play.kind === "pass" && !(c && c.pos !== "QB"), d = D(p, q); if (d < 54) { lock(p, q); if (p.eng) return; } if (p.fix > 0) { drive(p, h, 0, 0, 1); return; }
        if (pass && c) { const a = toward(c, q), r = Math.max(70, Math.min(D(c, q) - 46, 4.6 * YD)); let x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; if (U(x) > -0.4) x = X(-0.7); goTo(p, h, x, z, d < 260 ? 1 : 0, toward(p, q)); } else { const x = q.x + q.vx * 0.2, z = q.z + q.vz * 0.2; goTo(p, h, lerp(x, c ? c.x : x, 0.12), lerp(z, c ? c.z : z, 0.12), 2); }
    }
    const near = (p, r) => { for (const q of side[1 - p.team]) if (!q.eng && up(q) && D(p, q) < r) { lock(p, q); return; } };

    /* ---------- receivers and those who cover them ---------- */
    function route(p, h) {
        const j = p.job; if (p.react > 0) return; if (b.kind === "pass") { chase(p, h); return; } if (j.i >= j.pts.length) { const q = at("QB"); if (j.sit) { goTo(p, h, j.pts[j.i - 1][0], j.pts[j.i - 1][1], 0, q ? toward(p, q) : null); return; } const [ax, az] = j.pts[j.i - 2], [cx, cz] = j.pts[j.i - 1], l = hyp(cx - ax, cz - az) || 1; let dx = (cx - ax) / l, dz = (cz - az) / l; if (Math.abs(p.z) > F.hz - 90 && dz * p.z > 0) { dz = 0; dx = Math.abs(dx) > 0.3 ? Math.sign(dx) : 0; } if (Math.abs(p.x) > F.hx - 90 && dx * p.x > 0) { dx = 0; dz *= 0.3; } drive(p, h, dx, dz, PACE.sprint); p.dash = true; return; }
        const [x, z] = j.pts[j.i], d = hyp(x - p.x, z - p.z), nx = j.pts[j.i + 1]; if (d < 34) { if (nx) { const a = Math.atan2(x - j.pts[j.i - 1][0], z - j.pts[j.i - 1][1]), c = Math.abs(wrap(Math.atan2(nx[0] - x, nx[1] - z) - a)); if (c > 0.5) { p.slow = 0.1; for (const q of side[1 - p.team]) if (q.job.k === "man" && q.job.who === p && !isMe(q)) q.beat = Math.max(q.beat, (0.16 + 0.42 * rand() * (1.1 - q.sk)) * Math.min(1.4, c)); } } j.i++; if (j.i >= j.pts.length && j.sit) for (const q of side[1 - p.team]) if (q.job.who === p) q.beat = Math.max(q.beat, 0.25 + 0.3 * (1 - q.sk)); return; } goTo(p, h, x, z, j.pts.length - j.i > 1 || !j.sit ? 2 : 1); if (d < 50) { const k = 1 / (hyp(x - p.x, z - p.z) || 1); drive(p, h, (x - p.x) * k, (z - p.z) * k, PACE.sprint); }
    }
    /** Where somebody on a route will be in t seconds. */
    function later(p, t) { const j = p.job, v = Math.max(300, PACE.sprint * (FAST[p.pos] || 1) * 0.95); if (!j || j.k !== "route") return [p.x + p.vx * t, p.z + p.vz * t]; let left = v * Math.max(0, t - 0.06), x = p.x, z = p.z, i = j.i; for (; i < j.pts.length; i++) { const [a, c] = j.pts[i], d = hyp(a - x, c - z); if (d >= left) return [x + ((a - x) / (d || 1)) * left, z + ((c - z) / (d || 1)) * left]; left -= d + 22; x = a; z = c; if (left <= 0) return [x, z]; } if (j.sit) return [x, z]; const [ax, az] = j.pts[j.pts.length - 2], [cx, cz] = j.pts[j.pts.length - 1], l = hyp(cx - ax, cz - az) || 1; return [x + ((cx - ax) / l) * left, z + ((cz - az) / l) * left]; }
    /** How open is this receiver, 0 to 1? The nearest defender, where both will be in a moment, and who stands in the way of the ball. */
    function openOf(p, q) {
        const t = 0.35 + (q ? D(p, q) / 3000 : 0), [x, z] = later(p, t); let d = 1e9, lane = 1e9; for (const e of side[1 - p.team]) { if (!up(e) || e.eng) continue; d = Math.min(d, hyp(e.x + e.vx * t - x, e.z + e.vz * t - z), D(e, p) * 1.25); if (q) { const dx = x - q.x, dz = z - q.z, L = hyp(dx, dz) || 1, u = ((e.x - q.x) * dx + (e.z - q.z) * dz) / (L * L); if (u > 0.15 && u < 0.92) lane = Math.min(lane, hyp(e.x - q.x - dx * u, e.z - q.z - dz * u) - 20 * u); } }
        const s = dirOf(p.team), young = p.job.k === "route" && p.job.i < 2 && live < 0.9 ? 0.45 : 1; return clamp((d - 55) / 165, 0, 1) * clamp((lane + 25) / 90, 0.35, 1) * young * (x * s > F.hx - 20 || Math.abs(z) > F.hz - 10 ? 0.2 : 1);
    }
    function cover(p, h) {
        const j = p.job, q = at("QB"), c = b.by; if (p.react > 0) { drive(p, h, 0, 0, 1); return; } if (b.kind === "pass" && thrown) { if (live - thrown.t > thrown.lag[p.i]) chase(p, h); else drive(p, h, p.vx / 500, p.vz / 500, PACE.sprint); return; }
        if (j.k === "man") { const r = j.who, s = dir(), deep = U(r.x); if (r.job && r.job.k !== "route") { goTo(p, h, X(Math.max(2.5, deep + 3)), r.z, 1, toward(p, r)); return; } const gap = lerp(74, 30, p.sk), over = (r.x - p.x) * s; const run = hyp(r.vx, r.vz); let x = r.x + r.vx * 0.12 + s * (over > -40 && deep < 6 ? 44 : 18), z = r.z + r.vz * 0.1 - Math.sign(r.z - ballZ) * gap * 0.5; if (deep < 3 && over < -90) { goTo(p, h, p.spot[0] + s * Math.min(4.5 * YD, live * 150), r.z - Math.sign(r.z - ballZ) * 30, 1, toward(p, r)); return; } goTo(p, h, x, z, run > 220 ? 2 : 1, over < -60 && run < 330 ? toward(p, r) : null); return; }
        /* a zone: the middle of it, leaning to whoever comes into it, deep ones never let anybody behind them */
        let [x, z] = j.at, best = null, e = 1e9; const R = (j.r || 8) * YD; for (const r of side[G.side]) { if (!r.job || r.job.k !== "route") continue; const d = hyp((r.x + r.vx * 0.35 - x) * (j.deep ? 0.35 : 1), r.z + r.vz * 0.3 - z); if (d < R && d < e) { e = d; best = r; } } const s = dir();
        if (j.deep) { let far = 0; for (const r of side[G.side]) if (r.job && r.job.k === "route" && Math.abs(r.z - z) < R * 1.25) far = Math.max(far, U(r.x + r.vx * 0.5)); x = X(clamp(Math.max(U(x) * Math.min(1, 0.72 + live * 0.12), far + 3.2 + (1 - p.sk) * 0.2), 9, 100 - G.drive.yard + 8)); if (best) z = lerp(z, best.z + best.vz * 0.3, 0.55 + 0.2 * p.sk); }
        else if (best) { x = lerp(x, best.x + s * 40, 0.45 + 0.35 * p.sk); z = lerp(z, best.z + best.vz * 0.25, 0.45 + 0.35 * p.sk); }
        if (c && c.pos === "QB" && !j.deep && U(c.x) > -1.2 && D(p, c) < 650) { [x, z] = cutOff(p, c); } goTo(p, h, x, z, j.deep && best ? 2 : hyp(x - p.x, z - p.z) > 190 ? 2 : 1, q ? toward(p, q) : null);
    }
    /** To where the ball comes down. */
    function chase(p, h) { const A = G.aim; if (!A) { drive(p, h, 0, 0, 1); return; } const left = Math.max(0.05, b.due - b.t), d = hyp(A.x - p.x, A.z - p.z), mine = A.p === p; if (!mine && p.team === G.side && p.off) { if (p.job.k !== "route" || d > 500) blocker(p, h); else goTo(p, h, A.x + dir() * 110, A.z, 2); return; } const x = A.x, z = A.z + (mine ? 0 : (p.i % 3 - 1) * 14); if (d / left < 230 && d < 60) { goTo(p, h, x, z, 1, toward(p, b)); return; } if (mine && d / left < 300) { const k = clamp(d / left / 440, 0.2, 1); drive(p, h, ((x - p.x) / d) * k, ((z - p.z) / d) * k, PACE.sprint); return; } goTo(p, h, x, z, 2, d < 70 ? toward(p, b) : null); }

    /* ---------- those who chase ---------- */
    function rush(p, h) {
        const c = b.by, q = at("QB"); if (p.react > 0) return; if (p.job.k === "key") { const rb = at("RB"), t = crash ? rb : q; if (live < 1.2) { goTo(p, h, X(crash ? -3.4 : -0.9), crash ? rb.z : lerp(p.spot[1], q.z, 0.12), crash ? 2 : 0, toward(p, t)); return; } } const t = c || q; const [x, z] = cutOff(p, t, 0.8), aim = p.fix > 0 ? 0.6 : 1; goTo(p, h, x, z, aim > 0.8 ? 2 : 1);
    }
    /** After the one with the ball: head them off, not where they are but where they will be. Those already beaten to one side come from behind. */
    function pursue(p, h) {
        const c = b.by; if (p.react > 0) { drive(p, h, p.vx / 600, p.vz / 600, PACE.run); return; } const d = D(p, c), s = dirOf(c.team), behind = (p.x - c.x) * s < -30, last = !side[p.team].some((q) => q !== p && up(q) && (q.x - c.x) * s > (p.x - c.x) * s + 60), sharp = clamp(0.62 + p.sk * 0.4, 0, 1); let [x, z] = cutOff(p, c, d < 130 ? 0.5 : sharp); if (last && !behind && d > 170) { x = Math.max(x * s, (c.x * s + p.x * s) / 2) * s; } goTo(p, h, x, z, 2);
        if (!p.act && p.cool <= 0 && behind && d > 60 && d < 105 && rand() < 0.5 * h * 3 * p.sk) dive(p);
    }
    function dive(p) { act(p, "dive"); p.cool = 1.4; const v = Math.max(330, hyp(p.vx, p.vz)); p.vx = Math.sin(p.face) * v * 1.06; p.vz = Math.cos(p.face) * v * 1.06; say("dive", { p }); }

    /** A tackle is tried when two bodies get near enough. How it goes: who they are, from which side, what move the carrier is in the middle of, and how many are on them. */
    function meet(p, c, tried_) {
        const s = dirOf(c.team), A = c.act, k = A && MOVES[A.k] ? A.k : "", u = A ? A.t / A.secs : 1, sp = hyp(c.vx, c.vz), ps = hyp(p.vx, p.vz), front = Math.cos(wrap(toward(c, p) - c.face)), dv = p.act && p.act.k === "dive", help = side[p.team].filter((q) => q !== p && up(q) && !q.eng && D(q, c) < 85).length;
        let luck = 0.63 + (sk(p) - sk(c)) * 0.34 + help * 0.13 + (front < -0.3 ? -0.05 : 0) + (dv ? -0.08 : 0) + (tried_ ? 0.16 : 0) - (c.broke > 1 ? -0.12 : 0) - (p.fix > 0 ? 0.25 : 0) - (isMe(p) && !tried_ ? 0.12 : 0); const act0 = k; if (walk && !c.team) luck -= 0.12;
        if (k && u < 0.8) { const mv = { juke: 0.6, spin: 0.55, truck: front > 0.4 ? 0.42 : 0.1, stiff: Math.abs(front) < 0.85 ? 0.45 : 0.2, hurdle: dv || p.act && p.act.k === "wrap" ? 0.95 : ps > 300 && front > 0.3 ? 0.42 : 0.12 }[k]; luck -= mv * (isMe(c) ? 1 : 0.85) * (c.fresh || 1); }
        p.cool = 0.55; if (rand() < clamp(luck, 0.05, 0.97)) { bring(p, c, tried_ || ps > 380, sp + ps, front, dv); return; }
        if (k === "truck") { act(p, "pancake", { who: c }); p.vx = c.vx * 0.5; p.vz = c.vz * 0.5; c.vx *= 0.62; c.vz *= 0.62; say("truck", { p: c, won: true }); } else if (k === "stiff") { act(p, "stumble"); p.beat = 0.8; say("stiff", { p: c, won: true }); } else { act(p, dv ? "dive" : "stumble", dv ? { t: p.act.t } : {}); p.beat = 0.75; if (!k) { c.vx *= 0.55; c.vz *= 0.55; c.slow = 0.22; act(c, "stumble"); c.fix = 0.3; } } c.broke++; swing(c.team, 0.05); if (c.broke < 5) say("broke", { p: c, from: p }); void act0; void s;
    }
    function bring(p, c, big, clash, front, dv) {
        const s = dirOf(c.team), hard = clamp((clash - 420) / 460, 0, 1) * (big ? 1 : 0.6) * (front > 0.2 ? 1 : 0.55); if (!dv) act(p, hard > 0.62 ? "hit" : "wrap", { who: c }); else p.act.who = c; if (isMe(p) || hard > 0.5) say("hit", { p, on: c, hard }); const f = wrap(Math.atan2(c.vx, c.vz) - c.face), v = hyp(c.vx, c.vz); act(c, "tackled", { n: hard > 0.72 && front > 0.6 ? 1 : Math.abs(front) < 0.45 ? 2 : 0, who: p, side: f > 0 ? 1 : -1 });
        if (c.act.n === 1) { c.vx = c.vx * 0.05 + Math.sin(p.face) * 130; c.vz = c.vz * 0.05 + Math.cos(p.face) * 130; } else { c.vx = c.vx * 0.74 + Math.sin(p.face) * 30; c.vz = c.vz * 0.74 + Math.cos(p.face) * 30; } void v; void s;
        if (!walk && rand() < 0.008 + hard * 0.02 * (1.4 - c.sk)) { fumble(c, p); return; } const sack = G.pocket && c.pos === "QB" && c.off; res = res || { k: sack ? "sack" : ran(c), by: c, on: p, t: 0.34, x: null };
    }
    const ran = (c) => (!c.off || c.team !== G.side ? "pick" : thrown ? "pass" : "run");
    function fumble(c, p) { say("fumble", { p: c }); loosen(); b.kind = "loose"; b.x = c.x; b.z = c.z; b.y = 46; b.vx = c.vx * 0.4 + near0() * 160; b.vz = c.vz * 0.4 + near0() * 160; b.vy = 150; loose = 0.01; G.pocket = false; G.catchers = []; void p; }

    /* ---------- the one with the ball, thinking for themselves ---------- */
    function carry(p, h) {
        const s = dirOf(p.team), j = p.job; let bx = s, bz = 0; if (p.off && !thrown && j.k === "carry") { const pts = j.pts; while (j.i < pts.length && (U(p.x) > U(pts[j.i][0]) - 0.3 && j.i > 0 || hyp(pts[j.i][0] - p.x, pts[j.i][1] - p.z) < 45)) j.i++; if (j.i < pts.length) { bx = pts[j.i][0] - p.x; bz = pts[j.i][1] - p.z; } } const base = Math.atan2(bx, bz); let best = base, bu = -1e9; const foes = side[1 - p.team];
        for (let i = -6; i <= 6; i++) { const a = base + i * 0.22, dx = Math.sin(a), dz = Math.cos(a); let u = Math.cos(a - base) * 1.3 + dx * s * 0.6; for (const t of [0.25, 0.5, 0.85]) { const x = p.x + dx * 400 * t, z = p.z + dz * 400 * t; if (Math.abs(z) > F.hz - 40) u -= 0.8; for (const q of foes) { if (!up(q)) continue; const d = hyp(q.x + (q.eng ? 0 : q.vx * t * 0.8) - x, q.z + (q.eng ? 0 : q.vz * t * 0.8) - z), r = q.eng ? 62 : 125; if (d < r) u -= ((r - d) / r) * (q.eng ? 0.7 : 1.15) * (1.1 - t * 0.5); } } if (Math.abs(wrap(a - p.head || 0)) < 0.3) u += 0.12; if (u > bu) { bu = u; best = a; } } p.head = best; drive(p, h, Math.sin(best), Math.cos(best), PACE.sprint); p.dash = true;
        if (!p.act && p.cool <= 0 && !G.pocket) { let q = null, e = 1e9; for (const f of foes) if (up(f) && !f.eng) { const d = D(f, p); if (d < e) { e = d; q = f; } } if (q && e < 125 && rand() < (1.2 + p.sk * 4.5) * h) { const l = wrap(toward(p, q) - p.face); trick(p, Math.abs(l) < 0.5 ? (rand() < 0.5 ? "truck" : "juke") : Math.abs(l) < 1.3 ? (rand() < 0.5 ? "spin" : "stiff") : "stiff", l > 0 ? -1 : 1); } }
    }
    /** A carrier's move. sd: 1 to their left, -1 to their right. */
    function trick(p, k, sd = 1) {
        if (p.act && !(p.act.k === "catch" || p.act.k === "take" || p.act.k === "stumble" && p.act.t > 0.25) || p.cool > 0) return false; p.fresh = p.lastTrick === k && G.t - p.trickAt < 1.7 ? 0.45 : 1; p.lastTrick = k; p.trickAt = G.t; act(p, k, { side: sd }); p.cool = k === "juke" ? 0.5 : 0.75; const f = p.face, v = Math.max(180, hyp(p.vx, p.vz)), lx = Math.sin(f + Math.PI / 2), lz = Math.cos(f + Math.PI / 2); say(k === "truck" || k === "stiff" ? "move" : k, { p });
        if (k === "juke") { p.vx = Math.sin(f) * v * 0.6 + lx * sd * 340; p.vz = Math.cos(f) * v * 0.6 + lz * sd * 340; } else if (k === "spin") { p.vx = Math.sin(f) * v * 0.82 + lx * sd * 190; p.vz = Math.cos(f) * v * 0.82 + lz * sd * 190; } else if (k === "truck") { p.vx *= 1.08; p.vz *= 1.08; } return true;
    }

    /* ---------- throwing ---------- */
    /** p throws to r. v: 0 soft to 1 hard. lx, lz: lead them that way. */
    function throwTo(p, r, v, lx = 0, lz = 0) {
        const hard = v > 0.42, face = toward(p, r); p.face = face; act(p, "throw", { pow: v, high: 0.5 }); b.x = p.x + Math.sin(face) * 16; b.z = p.z + Math.cos(face) * 16; b.y = 112; const time = (d) => (hard ? 0.12 + d / 1500 : 0.42 + d / 1230); let x = r.x, z = r.z, t = 0.5; for (let i = 0; i < 5; i++) { t = time(hyp(x - b.x, z - b.z)); [x, z] = later(r, t); } x += lx * 85; z += lz * 85; const d = hyp(x - b.x, z - b.z);
        let push = 1e9; for (const q of side[1 - p.team]) if (up(q)) push = Math.min(push, D(q, p) + (q.eng ? 60 : 0)); const err = (18 + d * 0.034) * (1.25 - sk(p) * 0.85) * (push < 110 ? 1.8 : 1) * (hyp(p.vx, p.vz) > 260 ? 1.45 : 1) * (hard && d > 1500 ? 1.4 : 1) * (isMe(p) ? 0.62 : p.team ? 0.95 : 0.8) * (walk ? 0.5 : 1); x += near0() * err; z += near0() * err; x = clamp(x, -F.hx - 120, F.hx + 120); t = time(hyp(x - b.x, z - b.z));
        send("pass", x, hard ? 88 : 96, z, t, r); b.spiral = 1; b.hot = G.fire[p.team] > 0; G.aim = { x, z, p: r }; G.pocket = false; G.meter = null; hold = null; thrown = { t: live, by: p, to: r, hard, los: G.los, lag: side[1 - p.team].map((q) => 0.16 + (1 - q.sk) * 0.34 + (q.job.who === r ? -0.1 : 0) + rand() * 0.12) }; tried = new Set(); say("throw", { p, to: r, n: lines.n.indexOf(r.pos) + 1, bullet: hard }); G.stat.att[p.team]++; for (const c of G.catchers) c.p.look = null; G.catchers = []; if (!p.team && !o.auto) setMe(r, true); else if (p.team && !o.auto) nextOne();
    }
    function away(p) { act(p, "throw"); b.x = p.x; b.z = p.z; b.y = 110; const s = p.z < 0 ? -1 : 1; send("pass", p.x + dir() * 420, 40, s * (F.hz + 260), 1.1, null); b.spiral = 1; G.pocket = false; G.catchers = []; thrown = { t: live, by: p, to: null, lag: side[1].map(() => 9), away: true }; G.stat.att[p.team]++; G.aim = null; say("throw", { p, to: null, n: 0, bullet: true }); }
    /** Who gets a hand on a ball in the air: everybody once, those it reaches first go first. */
    function grab() {
        if (b.t < 0.12 || thrown && thrown.away) return; const d0 = b.due - b.t; for (const p of players.slice().sort((x, y) => D(x, b) - D(y, b))) {
            const def = p.team !== thrown.by.team, d = D(p, b); if (d > 95) break; if (p === thrown.by || tried.has(p) || !up(p) || (!def && !CATCHERS.includes(p.pos)) || p.eng) continue; const want = isMe(p) && G.t - jumpT < 0.5, leap = want || (p.act && p.act.k === "leap"), R = (def ? 30 + p.sk * 14 : p === thrown.to ? 52 : 34) + (leap ? 16 : 0), top = leap ? 168 : 134; if (d > R || b.y > top || b.y < 14) continue; if (!def && p === thrown.to && d0 > 0.09 && d > 16) continue;
            tried.add(p); const high = clamp((b.y - 40) / 90, 0, 1);
            if (def) { const lazy = isMe(p) && !want && idle < 1 ? 0.6 : 1, pick = (0.045 + p.sk * 0.17 + (want ? 0.2 : 0) + (thrown.hard ? -0.05 : 0.03) + form(p.team)) * lazy, knock = (0.24 + p.sk * 0.3 + (want ? 0.3 : 0)) * lazy, u = rand(); if (u < pick && !walk) { act(p, leap ? "leap" : "catch", { high }); p.act.t = p.act.hit; intercept(p); return; } if (u < pick + knock) { act(p, "swat", { high }); p.act.t = 0.2; say("swat", { p }); G.aim = null; b.kind = "loose"; b.spiral = 0; b.vx = b.vx * 0.15 + near0() * 140; b.vz = b.vz * 0.15 + near0() * 140; b.vy = 60; landed = 0; loose = 0; res = { k: "drop", by: thrown.by, t: 0.75, inc: true }; return; } continue; }
            let e = 1e9, q = null; for (const f of side[1 - p.team]) if (up(f) && !f.eng) { const g = D(f, p); if (g < e) { e = g; q = f; } } const luck = 0.95 - clamp((74 - e) / 74, 0, 1) * (0.2 + (q ? q.sk : 0) * 0.24) - clamp((d - 26) / 40, 0, 1) * 0.3 - (thrown.hard && hyp(p.x - thrown.by.x, p.z - thrown.by.z) < 420 ? 0.07 : 0) + (want ? 0.12 : 0) + (sk(p) - 0.6) * 0.2 + form(p.team);
            if (rand() < luck) { act(p, leap ? "leap" : "catch", { high }); p.act.t = p.act.hit; G.stat.cmp[p.team]++; give(p); G.aim = null; p.job = { k: "carry", pts: [], i: 0 }; p.caughtAt = p.x; const yac = e > 150; say("catch", { p, yac }); swing(p.team, 0.03); if (!p.team && !o.auto) setMe(p, true); for (const f of side[1 - p.team]) { f.react = Math.max(f.react, f.eng ? 0 : (0.05 + (1 - f.sk) * 0.2) * (D(f, p) < 200 ? 1 : 1.5)); f.cool = Math.max(f.cool, 0.12); } if (Math.abs(p.z) > F.hz) { res = null; stopAt("drop", p, true); } return; }
            say("drop", { p }); act(p, "catch", { high }); p.act.t = p.act.hit; G.aim = null; b.kind = "loose"; b.vx *= 0.12; b.vz *= 0.12; b.vy = 70; b.spiral = 0; res = { k: "drop", by: thrown.by, t: 0.7, inc: true }; return;
        }
    }
    function intercept(p) { G.stat.picks[p.team]++; swing(p.team, 0.35); give(p); G.aim = null; p.job = { k: "carry", pts: [], i: 0 }; say("pick", { p }); for (const q of players) { free(q); q.react = q.team === p.team ? 0 : 0.2 + rand() * 0.2; } if (!o.auto) { if (!p.team) setMe(p, true); else nextOne(true); } }
    /** Who a switch goes to: the nearest to the ball, or to where it comes down. */
    function closest(but) { const q = G.aim || b.by || b; let m = null, e = 1e9; for (const p of side[0]) { if (p === but || !up(p) || (p.eng && OLINE[p.pos])) continue; const c = b.by, s = c ? dirOf(c.team) : -1, behind = c && (p.x - c.x) * s < -80 ? 260 : 0, d = hyp(q.x - p.x, q.z - p.z) + (p.eng ? 200 : 0) + behind; if (d < e) { e = d; m = p; } } return m; }
    function nextOne(go) { if (go) { const p = closest(null); if (p) setMe(p); } }

    /* ---------- the quarterback the computer plays ---------- */
    function thinker(p, h) {
        const s = dir(), t = live; let push = 1e9, who = null; for (const q of side[1 - p.team]) if (up(q) && !q.eng) { const d = D(q, p); if (d < push) { push = d; who = q; } } const quick = lines.play.quick, wait = (quick ? 0.75 : lines.play.screen ? 1.15 : 1.35) + (mesh && mesh.k === "fake" ? 0.5 : 0);
        if (t <= STEP * 1.5 || p.readAt == null) { p.reads = lines.n.map((pos) => at(pos)).sort((x, y) => (lines.play.screen ? (y.pos === "RB") - (x.pos === "RB") : 0) || rand() - 0.5); p.readAt = 0; p.think = wait; } p.think -= h; if (p.think <= 0 && p.reads.length) { const r = p.reads[p.readAt % p.reads.length], late = clamp((t - 2.6) / 2, 0, 1), need = lerp(0.72, 0.5, late) - (push < 120 ? 0.12 : 0) + (U(r.x) < 1 && !lines.play.screen ? 0.15 * (1 - late) : 0), v = openOf(r, p) + near0() * 0.16 * (1.15 - p.sk); if (v > need || (lines.play.screen && r.pos === "RB" && t > 1.2)) { throwTo(p, r, D(p, r) < 1500 && (v < 0.8 || rand() < 0.4) ? 0.8 : 0); return; } p.readAt++; p.think = 0.3 + 0.28 * (1.1 - p.sk) + rand() * 0.12; }
        if (t > 3.2 && push < 190 && rand() < 1.5 * h) { if (rand() < 0.55) { G.pocket = false; p.job = { k: "carry", pts: [], i: 0 }; } else away(p); return; }
        if (push < 210 && who) { const a = toward(who, p); drive(p, h, Math.sin(a) * 0.6 + s * (push < 120 ? 0.35 : 0), Math.cos(a) * 0.8, PACE.jog * 1.2, s > 0 ? Math.PI / 2 : -Math.PI / 2); } else goTo(p, h, X(lines.play.form === "iform" ? -6 : -6.4), Z(0), t < 1 ? 1 : 0, s > 0 ? Math.PI / 2 : -Math.PI / 2);
    }

    /* ---------- the student ---------- */
    const hitKey = (I, k) => I[k] && !was[k], leftOf = (p, x, z) => { const l = wrap(Math.atan2(x, z) - p.face); return Math.abs(l) < 0.15 ? 0 : l > 0 ? 1 : -1; };
    function student(p, I, h) {
        const m = hyp(I.x, I.z), top = I.run && p.tired < 0.98 ? PACE.sprint : m < 0.55 ? PACE.jog : PACE.run; if (m > 0.2) idle = 0; else idle += h; p.dash = !!I.run && m > 0.4;
        if (b.by === p && p.team === 0) {
            const does = G.does; if (G.pocket && p.pos === "QB") {
                const n = I.n || early; early = 0; if (n && !hold) { const c = G.catchers.find((x) => x.n === n); if (c) hold = { n, t: 0, c }; } else if (hold && n && n !== hold.n) { const c = G.catchers.find((x) => x.n === n); if (c) hold = { n, t: 0, c }; }
                if (hold) { hold.t += h; const v = clamp((hold.t - 0.08) / 0.45, 0, 1); G.meter = { k: "throw", v, n: hold.n }; p.look = [hold.c.p.x, 90, hold.c.p.z]; if (!n || hold.t > 0.62) { const c = hold.c; throwTo(p, c.p, v, I.x, I.z); return; } }
                if (hitKey(I, "q") && does.q === "away") { away(p); return; } if (hitKey(I, "f") && does.f) trick(p, "juke", -(leftOf(p, I.x, I.z) || 1) * -1); if (hitKey(I, "e") && does.e) trick(p, "spin", leftOf(p, I.x, I.z) || 1);
                const eyes = Math.PI / 2, run = I.run && m > 0.4; if (m > 0.15) drive(p, h, I.x, I.z, run ? PACE.sprint : I.x < -0.3 ? PACE.back : PACE.jog * 1.25, run ? null : hold ? toward(p, hold.c.p) : eyes); else drive(p, h, 0, 0, 1, hold ? toward(p, hold.c.p) : eyes); if (U(p.x) > 0.3) { G.pocket = false; G.catchers = []; hold = null; G.meter = null; p.look = null; } return;
            }
            if (does.act === "pitch" && hitKey(I, "act")) { pitch(p); return; }
            const sd = leftOf(p, I.x, I.z); if (hitKey(I, "f")) trick(p, "juke", sd || (rand() < 0.5 ? 1 : -1)); else if (hitKey(I, "e")) trick(p, "spin", sd || 1); else if (hitKey(I, "act") && does.act !== "keep") { const q = nearFoe(p); const l = q ? wrap(toward(p, q) - p.face) : 0; trick(p, q && Math.abs(l) > 0.7 ? "stiff" : "truck", l >= 0 ? 1 : -1); } else if (hitKey(I, "r")) trick(p, "hurdle"); else if (hitKey(I, "q")) { act(p, "dive"); const v = Math.max(300, hyp(p.vx, p.vz)); p.vx = Math.sin(p.face) * v; p.vz = Math.cos(p.face) * v; say("dive", { p }); res = res || { k: ran(p), by: p, t: 0.42 }; return; }
            if (m < 0.15) { if (idle > 0.35) carry(p, h); else drive(p, h, 0, 0, 1); return; } if (p.act && (p.act.k === "juke" || p.act.k === "spin") && p.act.t < 0.2) return; drive(p, h, I.x, I.z, top); return;
        }
        if (b.kind === "pass" && thrown) { if (hitKey(I, "e")) { jumpT = G.t; if (!p.act) act(p, "leap"); } if (p.team === thrown.by.team && G.aim && G.aim.p === p) { const d = hyp(G.aim.x - p.x, G.aim.z - p.z), left = Math.max(0.1, b.due - b.t); if (m < 0.2) { chase(p, h); return; } const pull = clamp(1.1 - d / 420, 0.35, 0.9), dx = (G.aim.x - p.x) / (d || 1), dz = (G.aim.z - p.z) / (d || 1); void left; drive(p, h, lerp(I.x, dx, pull), lerp(I.z, dz, pull), PACE.sprint); return; } }
        const foe = b.by && b.by.team !== 0; if (p.eng) { if (hitKey(I, "r") || hitKey(I, "act")) { if (G.t - (p.shook || -9) > 0.45) { p.shook = G.t; if (rand() < 0.42 + sk(p) * 0.2) { const q = p.eng; shed(p, q); } } } return; }
        if (hitKey(I, "f") && G.next) { setMe(G.next); return; } if (foe && !DOWN[(p.act || {}).k]) { const c = b.by, d = D(p, c); if (hitKey(I, "act")) { if (d < 74 && p.cool <= 0) { p.face = toward(p, c); meet(p, c, true); return; } p.lunge = 0.32; } if (p.lunge > 0) { p.lunge -= h; if (d < 60 && p.cool <= 0) { p.lunge = 0; p.face = toward(p, c); meet(p, c, true); return; } if (d < 240) { const a = toward(p, c); drive(p, h, Math.sin(a), Math.cos(a), PACE.sprint * 1.12); return; } } if (hitKey(I, "q") && p.cool <= 0) { p.face = d < 220 ? toward(p, c) : p.face; dive(p); return; } }
        if (m < 0.15) { if (idle > 0.45) mind(p, h, true); else drive(p, h, 0, 0, 1); return; } drive(p, h, I.x, I.z, top);
    }
    const nearFoe = (p) => { let m = null, e = 190; for (const q of side[1 - p.team]) if (up(q) && !q.eng) { const d = D(p, q); if (d < e) { e = d; m = q; } } return m; };
    function pitch(p) { const r = trail; if (!r || !up(r)) return; act(p, "pitch", { side: wrap(toward(p, r) - p.face) > 0 ? 1 : -1 }); const t = 0.3; b.x = p.x; b.z = p.z; b.y = 70; send("pitch", r.x + r.vx * t, 74, r.z + r.vz * t, t, r); trail = null; say("pitch", { p, to: r }); }

    /* ---------- everybody else ---------- */
    function mind(p, h) {
        if (p.eng) return; const c = b.by, off = p.team === G.side && p.off; if (b.kind === "loose" && loose) { goTo(p, h, b.x, b.z, 2); return; }
        if (c && c.team !== p.team && !(G.pocket || (c.pos === "QB" && lines.play.hole && !p.off && U(c.x) < -2 && live < 1.2 && !p.saw) || (mesh && !p.saw && !p.off))) { pursue(p, h); return; }
        if (c === p) { if (G.pocket && p.pos === "QB") { if (mesh) { qbMesh(p, h); return; } thinker(p, h); return; } if (p.pos === "QB" && mesh) { qbMesh(p, h); return; } if (p.pos === "QB" && trail && p.off) { const q = side[1 - p.team].find((f) => up(f) && !f.eng && D(f, p) < 150 && (f.x - p.x) * dir() > -40); if (q && live > 0.8 && rand() < 6 * h) { pitch(p); return; } } carry(p, h); return; }
        if (off) {
            if (p === trail) { const q = at("QB"), z = q.z + Math.sign(way(lines.play.hole, G.flip)[1][1] * dir()) * 4.2 * YD; goTo(p, h, q.x - dir() * 2.4 * YD, z, 2); return; } if (mesh && mesh.p === p) { const q = at("QB"), s = dir(); if (lines.play.id === "jet") { goTo(p, h, q.x + s * 40, q.z, 2); return; } goTo(p, h, q.x + s * 26, q.z + (p.z > q.z ? 16 : -16), live > mesh.at - 0.55 ? 2 : 0); return; }
            if (p.job.k === "route") { if (c && c !== p && !G.pocket && !thrown && b.kind !== "snap") blocker(p, h); else if (c && thrown && c !== p) blocker(p, h); else route(p, h); return; } if (p.pos === "QB") { drive(p, h, 0, 0, 1); return; }
            if (lines.play.screen && OLINE[p.pos] && live > 1 && !p.let) { p.let = true; } blocker(p, h); return;
        }
        if (p.off) { drive(p, h, 0, 0, 1); return; } if (p.react > 0) { drive(p, h, 0, 0, 1); return; } if (p.job.k === "rush" || p.job.k === "key") { rush(p, h); return; }
        if (lines.play.hole || lines.play.fake) { const bit = lines.play.fake && live < 0.95 && !p.job.deep; if (bit && ["MLB", "WLB", "SS", "NB"].includes(p.pos) && p.job.k === "zone") { goTo(p, h, X(1.6), Z(((p.spot[1] - ballZ) * dir()) / YD * 0.6), 1, toward(p, b)); return; } if (lines.play.hole && !p.job.deep && ["MLB", "WLB"].includes(p.pos) && live > 0.35) { const q = at("RB"); goTo(p, h, X(Math.max(3.4, U(p.spot[0]) - 0.6)), clamp(q.z + q.vz * 0.35, p.spot[1] - 160, p.spot[1] + 160), 0, toward(p, b)); return; } } cover(p, h);
    }
    /** The quarterback turned to whoever comes for the ball. */
    function qbMesh(p, h) { const q = mesh.p; if (lines.play.form === "iform" && live < 0.5) { goTo(p, h, X(-3.4), Z((G.flip ? -1 : 1) * 0.7), 1, toward(p, q)); return; } drive(p, h, 0, 0, 1, lerp(dir() * Math.PI / 2, dir() * Math.PI / 2 + wrap(toward(p, q) - dir() * Math.PI / 2), 0.6)); }
    function doMesh(I) {
        const q = at("QB"), r = mesh.p, d = D(q, r), keep = mesh.k === "read" && (isMe(q) ? I.act || mesh.keep : lines.play.read && crash && rand() < 0.02 + q.sk * 0.05); if (mesh.k === "read" && lines.play.read && keep) mesh.keep = true; if (live < mesh.at || b.by !== q || (d > 66 && live < mesh.at + 0.7)) return; const sd = wrap(toward(q, r) - q.face) > 0 ? 1 : -1, m = mesh; mesh = null;
        if (m.k === "fake" || m.keep) { act(q, "fake", { side: sd }); act(r, "take"); say("fake", { p: q }); r.job = { k: "block", who: null, run: true }; if (m.keep) { q.job = { k: "carry", pts: way(lines.play.keep, G.flip).map(([u, w]) => [X(u), Z(w)]), i: 0 }; for (const f of side[1 - G.side]) if (!f.job.deep) f.react = Math.max(f.react, 0.12 + (1 - f.sk) * 0.3); if (key_ && crash) key_.beat = 0.9; } else bite = 0.5; return; }
        act(q, "hand", { side: sd }); act(r, "take"); G.pocket = false; G.catchers = []; hold = null; G.meter = null; q.look = null; give(r); r.job = { k: "carry", pts: way(lines.play.hole, G.flip).map(([u, w]) => [X(u), Z(w)]), i: 0 }; q.job = { k: "idle" }; say("hand", { p: q, to: r }); for (const f of side[1 - G.side]) { f.saw = true; f.react = Math.max(f.react, 0.16 + (1 - f.sk) * 0.34 + (f.job.deep || f.job.k === "man" ? 0.32 : 0)); } if (key_) { key_.job = { k: "rush" }; if (!crash) key_.react = 0.35; } if (!G.side && !o.auto) { setMe(r, true); idle = 9; }
    }

    /* ---------- a moment of play ---------- */
    function fly(h) { b.t += h; b.vy -= GRAV * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; if (b.y < BALL * 0.7) { b.y = BALL * 0.7; if (!landed) landed = G.t; b.vy = b.vy < -60 ? -b.vy * 0.42 : 0; b.vx *= 0.7; b.vz = b.vz * 0.7 + (b.vy ? near0() * 40 : 0); b.spiral = 0; } }
    function play(h, I) {
        live += h; if (!walk && Number.isFinite(G.clock.left) && !G.try && !G.ot) G.clock.left = Math.max(0, G.clock.left - h); const c = b.by; if (!c && b.kind === "snap" && I.n) early = I.n; /* a number pressed before the ball gets there still counts */ if (mesh && !res) doMesh(I);
        if (c) { if (!G.pocket && c.pos === "QB" && lines.play.kind === "pass" && !c.sawRun) { c.sawRun = true; for (const f of side[1 - c.team]) { f.saw = true; f.react = Math.max(f.react, 0.15); } } }
        for (const p of players) { for (const k of ["beat", "slow", "cool", "react", "fix"]) if (p[k] > 0) p[k] -= h; if (p.act) { p.act.t += h; if (p.act.t >= p.act.secs) { const k = p.act.k; p.act = null; if (DOWN[k]) p.fix = 0.2; } } if (p.dash) p.tired = Math.min(1, p.tired + h * 0.055); else p.tired = Math.max(0, p.tired - h * 0.12); p.dash = false; p.on = G.fire[p.team] > 0; }
        for (const p of players) {
            if (p.act && DOWN[p.act.k]) { const k = Math.exp(-(p.act.k === "dive" ? (p.act.t < 0.42 ? 0.4 : 6) : 4.5) * h); p.vx *= k; p.vz *= k; continue; } if (p.eng) { if (p.team === (b.by || b.last || p).team) wrestle(p, h); if (p.eng && isMe(p)) student(p, I, h); continue; }
            if (isMe(p) && !(p.pos === "QB" && mesh && !G.pocket) && !(p === b.to && b.kind === "snap") && !res) { if (p.off && p.team === G.side && b.by !== p && b.kind !== "pass" && p !== trail && b.by && b.by.team === 0) mind(p, h); else if (p.pos === "QB" && mesh && G.pocket && !(I.n || hold || early)) { qbMesh(p, h); } else student(p, I, h); } else if (res && res.dead) drive(p, h, 0, 0, 1); else mind(p, h);
        }
        for (const p of players) { p.x = clamp(p.x + p.vx * h, -F.hx - 220, F.hx + 220); p.z = clamp(p.z + p.vz * h, -F.hz - 200, F.hz + 200); }
        for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) { const p = players[i], q = players[j]; if (p.eng === q || (p.act && p.act.who === q) || (q.act && q.act.who === p)) continue; const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz), w = mesh && (p === mesh.p || q === mesh.p) ? 16 : !up(p) || !up(q) ? 14 : 30; if (d < w && d > 0.01) { const m = ((w - d) / d) * 0.25; p.x -= dx * m; p.z -= dz * m; q.x += dx * m; q.z += dz * m; } }
        /* the ball */
        const q = b.by; if (q) { b.x = q.x + Math.sin(q.face) * 12; b.z = q.z + Math.cos(q.face) * 12; b.y = q.act && DOWN[q.act.k] ? 24 : 70; b.vx = q.vx; b.vz = q.vz; b.vy = 0; } else { fly(h); if (b.kind === "snap" || b.kind === "pitch") { if (b.t >= b.due) { const r = b.to; if (up(r)) { const pit = b.kind === "pitch"; give(r); if (pit) { r.job = { k: "carry", pts: [], i: 0 }; if (!G.side && !o.auto) { setMe(r, true); idle = 9; } for (const f of side[1 - G.side]) f.react = Math.max(f.react, 0.1 + (1 - f.sk) * 0.16); } else if (lines.play.by === "QB") { r.job = { k: "carry", pts: way(lines.play.hole, G.flip).map(([u, w]) => [X(u), Z(w)]), i: 0 }; idle = 9; } } } } else if (b.kind === "pass" && !res) { grab(); if (landed && !res && !b.by) { G.aim = null; res = { k: thrown.away ? "away" : "drop", by: thrown.by, t: 0.35, inc: true }; } } else if (b.kind === "loose" && loose) { loose += h; if (loose > 0.55) { const p = players.filter(up).sort((x, y) => D(x, b) - D(y, b))[0]; if (p && (D(p, b) < 46 || loose > 3)) { give(p); say("recover", { p }); loose = 0; res = { k: "fumble", by: p, t: 0.2, team: p.team }; act(p, "dive"); p.act.t = 0.5; } } } }
        /* tackles */
        const m = b.by; if (m && !res) { for (const p of side[1 - m.team]) { if (p.eng || p.cool > 0 || p.react > 0.25 || (p.act && p.act.k !== "leap" && p.act.k !== "dive" && p.act.k !== "shed") || (p.act && p.act.k === "dive" && p.act.t > 0.5) || p.beat > 0.35) continue; if (mesh && live < mesh.at && D(p, m) > 34) continue; const d = D(p, m), R = p.act && p.act.k === "dive" ? 58 : 44; if (d < R) { meet(p, m, false); if (res || !b.by) break; } }
            const s = dirOf(m.team); if (b.by === m) { if (m.x * s > F.gx - 6 && !(m.act && m.act.k === "tackled" && m.act.t > 0.3)) { touchdown(m); return; } if (Math.abs(m.z) > F.hz - 8 || Math.abs(m.x) > F.hx) { say("out", { p: m }); stopAt(ran(m) === "run" && G.pocket && U(m.x) < 0 ? "sack" : ran(m), m, false, true); return; } } }
        else if (m && res && !res.inc && res.k !== "fumble") { const s = dirOf(m.team); if (m.x * s > F.gx - 6) { res = null; touchdown(m); return; } }
        if (res) { res.t -= h; if (res.t <= 0) { const r = res; stopAt(r.k, r.by, !!r.inc, false, r); return; } }
        if (!G.side && !res) { if (live - openAt > 0.1) { openAt = live; const qb = at("QB"); for (const c_ of G.catchers) { const v = openOf(c_.p, qb), a = c_.open; c_.open = lerp(a, v, 0.55); if (a <= 0.6 && c_.open > 0.6 && live > 0.6) say("wide", { p: c_.p }); } } }
        if (live > 14 && !res && b.by) res = { k: ran(b.by), by: b.by, t: 0 };
    }

    /* ---------- the whistle ---------- */
    function count(k, team, yards) { const S = G.stat; if (G.try) return; S.plays[team]++; if (k === "run" || k === "sack") { S.runs[team]++; S.runY[team] += yards; } if (k === "pass") S.passY[team] += yards; if (yards >= 20) S.bigs[team]++; if (!team) G.log.push(yards); }
    function wrapUp(last) { G.last = last; G.state = "dead"; T = 0; G.pocket = false; G.catchers = []; G.meter = G.aim = null; G.does = none(); hold = null; mesh = null; for (const p of players) { free(p); p.look = null; } }
    function touchdown(p) {
        const team = p.team, d = G.drive, own = team === d.team; say("whistle", { n: 1 }); if (G.try) { G.score[team] += 2; say("try", { team, good: true, pts: 2 }); say("score", { team, n: 2 }); wrapUp({ k: "td", yards: 3, first: false, td: true, by: p, t: lines.play.t }); nextUp = () => afterScore(team === G.side ? team : 1 - team); return; }
        const yards = own ? 100 - d.yard : Math.round(Math.abs(yardAt(team, p.x) - 0)); if (own) count(thrown ? "pass" : "run", team, yards); else if (!G.side) G.log.push(0); G.stat.td[team]++; G.score[team] += 6; swing(team, 0.4); say("td", { team, p, yards: own ? yards : 0 }); say("score", { team, n: 6 }); for (const q of side[team]) if (up(q)) act(q, "cheer", { n: q.i % 3 }); wrapUp({ k: "td", yards, first: false, td: true, by: p, t: lines.play.t }); say("dead", { last: G.last });
        nextUp = () => { G.side = team; if (drill) { G.goal && (G.goal.need = 0); over(); return; } if (G.ot && G.ot.turn === 1 && G.score[team] > G.score[1 - team]) { over(); return; } G.try = true; G.drive = { team, down: 1, togo: 3, yard: 97, goal: true }; ballZ = 0; toCall(); };
    }
    /** The play is over, with p down (or the ball on the grass). */
    function stopAt(k, p, inc, out, r) {
        const d = G.drive, team = p.team, lost = k === "fumble" ? r.team !== d.team : !inc && team !== d.team; say("whistle", { n: 1 }); if (k === "tackle") k = "run"; if (!inc && k !== "fumble") { if (k === "sack") { G.stat.sacks[1 - team]++; swing(1 - team, 0.18); say("sack", { p: (p.act && p.act.who) || nearFoe(p) || side[1 - team][0], on: p }); } else if (p.act && p.act.who) say("tackle", { p: p.act.who, on: p }); }
        if (G.try) { say("try", { team: d.team, good: false, pts: 0 }); wrapUp({ k, yards: 0, first: false, td: false, by: p, t: lines.play.t }); nextUp = () => afterScore(d.team); return; }
        G.clock.on = !inc && !out; let y = inc ? d.yard : Math.round(yardAt(d.team, clamp(p.x, -F.gx + 1, F.gx - 1))); const raw = yardAt(d.team, p.x);
        if (!inc && !lost && raw <= 0) { const o_ = 1 - d.team; count(k === "pass" ? "pass" : k, d.team, -d.yard); G.score[o_] += 2; say("safety", { team: o_ }); say("score", { team: o_, n: 2 }); wrapUp({ k: "safety", yards: -d.yard, first: false, td: false, by: p, t: lines.play.t }); nextUp = () => { if (G.ot || drill) endTurn(); else change(o_, 35, "score"); }; return; } y = clamp(y, 1, 99); const yards = inc ? 0 : y - d.yard;
        if (lost) { count(thrown ? "pick" : "run", d.team, 0); if (k === "fumble") swing(team, 0.3); wrapUp({ k: k === "fumble" ? "fumble" : "pick", yards: 0, first: false, td: false, by: p, t: lines.play.t }); say("dead", { last: G.last }); const n = 1 - d.team, at_ = clamp(Math.round(yardAt(n, p.x)), 1, 99); say("turnover", { team: n }); nextUp = () => (G.ot || drill ? endTurn() : change(n, raw >= 100 || yardAt(n, p.x) <= 0 ? 20 : at_, "drive")); return; }
        if (k === "fumble") k = "run"; count(inc ? "miss" : k, d.team, yards); const third = d.down === 3, first = yards >= d.togo; if (third) { G.stat.third[d.team]++; if (first) G.stat.thirdOk[d.team]++; } if (yards >= 15) swing(d.team, 0.12); else if (yards < 0 || inc) swing(1 - d.team, 0.04); ballZ = clamp(p.z, -F.hash, F.hash); if (inc) ballZ = clamp(b0z, -F.hash, F.hash);
        wrapUp({ k, yards, first, td: false, by: p, t: lines.play.t }); d.yard = y; if (first) { d.down = 1; d.togo = Math.min(10, 100 - y); d.goal = y >= 90; G.stat.firsts[d.team]++; swing(d.team, 0.06); say("first", { team: d.team }); } else { d.down++; d.togo -= yards; }
        say("dead", { last: G.last }); if (walk) { nextUp = () => { if (d.down > 4 || d.yard > 85) newDrive(0, 30, "drive"); toCall(); }; return; }
        if (d.down > 4) { const n = 1 - d.team; say("turnover", { team: n }); swing(n, 0.2); nextUp = () => (G.ot || drill ? endTurn() : change(n, 100 - d.yard, "drive")); } else nextUp = () => toCall();
    }
    let b0z = 0;
    /** The other side's ball, unless a quarter has run out on the way. */
    function change(team, yard, why) { breakFor(team, yard, why); }
    function afterScore(team) { if (G.ot) { endTurn(); return; } if (G.clock.left <= 0 && turnQuarter(1 - team, 25, "score")) return; change(1 - team, 25, "score"); }
    /** Time is up in a quarter. -> true when that changes what comes next. */
    function turnQuarter(team, yard, why) {
        const c = G.clock; if (c.left > 0 || !Number.isFinite(c.left)) return false; if (drill) { over(); return true; } if (c.q === 4) { if (G.score[0] !== G.score[1] || walk) { over(); return true; } c.q = 5; c.left = 0; say("quarter", { q: 5 }); G.ot = { round: 1, first: 0, turn: 0 }; breakFor(0, 75, "overtime"); return true; }
        c.q++; c.left = secs; c.on = false; say("quarter", { q: c.q }); if (c.q === 3) { say("half", {}); breakFor(1 - firstBall, 25, "half"); return true; } if (team != null) { breakFor(team, yard, why); return true; } return false;
    }
    /** One side's turn in overtime, or a drive of the drill, is over. */
    function endTurn() {
        if (drill) { if (G.clock.left > 22) breakFor(0, 35, "drive"); else over(); return; } const t = G.ot; if (!t.turn) { t.turn = 1; breakFor(1 - t.first, 75, "overtime"); return; } if (G.score[0] !== G.score[1]) { over(); return; } t.round++; t.turn = 0; t.first = 1 - t.first; breakFor(t.first, 75, "overtime");
    }
    function over() { G.state = "over"; G.ask = false; T = 0; G.does = none(); const [x, y] = G.score, w = x === y ? -1 : x > y ? 0 : 1; if (w >= 0) for (const p of side[w]) act(p, "cheer", { n: p.i % 3 }); if (w >= 0) for (const p of side[1 - w]) act(p, "sad", { n: p.i % 2 }); say("whistle", { n: 3 }); say("end", { team: w }); }

    /* ---------- kicks ---------- */
    function startKick(k, team) {
        const p_ = playOf(k), L = lineup(p_, false, (dir() * ballZ) / YD), d = G.drive, dist = 117 - d.yard; lines = { play: p_, call: callOf("cover3"), flip: false, L, n: [] }; G.play = team ? null : p_; G.catchers = []; res = null; thrown = null;
        for (const p of side[G.side]) { p.spot = [X(L[p.pos][0]), Z(L[p.pos][1])]; p.job = { k: "stand" }; } const S = { DE1: [1, -4.5], DT1: [1, -1.4], DT2: [1, 1.4], DE2: [1, 4.5], MLB: [2.6, 0], WLB: [1.4, 6.6], NB: [1.4, -6.6], SS: [5, -4], CB1: [6, -14], CB2: [6, 14], FS: k === "punt" ? [44, 0] : [12, 0] }; for (const p of side[1 - G.side]) { const q = S[p.pos]; p.spot = [clamp(X(q[0]), -F.hx + 40, F.hx - 40), Z(q[1])]; p.job = { k: "stand" }; }
        G.state = "kick"; T = 0; swingT = rand() * 6; G.does = none(); setMe(players[0], true); G.kick = { k, team, dist, swing: 0, pow: 0, phase: "aim", good: null, need: k === "punt" ? 0 : clamp(0.16 + dist / 72, 0.3, 0.93), set: false }; if (k === "fg") G.stat.fgTry[team]++;
        cpu = team ? { swing: near0() * (0.1 + (1 - sk(side[1][0])) * 0.2), pow: k === "punt" ? 0.6 + rand() * 0.3 : clamp(G.kick.need + 0.12 + near0() * 0.17, 0.2, 1) } : null;
    }
    function kicking(h, I) {
        const K = G.kick, q = at("QB"), holder = at("RB"), s = dir(); for (const p of players) { if (p.act) { p.act.t += h; if (p.act.t >= p.act.secs) p.act = null; } if (K.phase === "aim" || p !== q) settle(p, h, K.phase === "aim"); } if (K.k !== "punt") holder.stance = hyp(holder.x - holder.spot[0], holder.z - holder.spot[1]) < 40 ? "down" : null;
        const ready = T > 0.9 && hyp(q.x - q.spot[0], q.z - q.spot[1]) < 60; if (K.phase === "aim") { if (K.k === "punt") { b.x = q.x + s * 16; b.y = 78; b.z = q.z; } else { b.x = X(-7); b.y = 14; b.z = ballZ; } if (T > 1.1 && !ready && T > 4) { q.x = q.spot[0]; q.z = q.spot[1]; } }
        if (K.phase === "aim" && ready) {
            swingT += h; if (!K.set) K.swing = Math.sin(swingT * (K.k === "xp" ? 1.5 : 1.9)); if (K.team || o.auto) { if (T > 1.7) { K.swing = cpu ? cpu.swing : near0() * 0.12; K.pow = cpu ? cpu.pow : Math.min(1, K.need + 0.15); boot(K, q); } }
            else { G.does = Object.assign(none(), { act: "kick" }); if (I.act && (K.set || !was.act)) { K.set = true; K.pow = Math.min(1, K.pow + h * 0.85); G.meter = { k: "kick", v: K.pow, n: 0 }; if (K.pow >= 1) boot(K, q); } else if (K.set && K.pow > 0.04) boot(K, q); else K.set = false; }
        } else if (K.phase === "run") { K.t += h; const A = q.act; if (A && A.t >= A.hit) { K.phase = "fly"; K.t = 0; launch(K, q, s); } }
        else if (K.phase === "fly") { K.t += h; fly(h); if (K.k === "punt" ? landed && K.t > 0.5 : (b.x * s > F.hx + 6 || landed || Math.abs(b.z) > F.hz + 300)) { K.phase = "done"; K.t = 0; done(K, s); } } else if (K.phase === "done") { K.t += h; fly(h); }
    }
    function boot(K, q) { K.phase = "run"; K.t = 0; G.meter = null; G.does = none(); act(q, K.k === "punt" ? "punt" : "kick"); q.face = dir() * Math.PI / 2; }
    /** Off the foot. A kick at the posts goes where the arrow pointed: ±1 is 0.3 radians. Enough power (need) carries it over the bar. */
    function launch(K, q, s) {
        b.kind = "kick"; b.spiral = 0.6; loosen(); b.t = 0; landed = 0; if (K.k === "punt") { const d = (24 + K.pow * 28) * YD, t = 1.6 + K.pow * 0.9, a = K.swing * 0.3; let x = b.x + s * d * Math.cos(a), z = clamp(b.z + s * Math.sin(a) * d, -F.hz + 60, F.hz - 60); b.vx = (x - b.x) / t; b.vz = (z - b.z) / t; b.vy = 0.5 * GRAV * t - b.y / t; say("punt", { p: q, yards: Math.round(d / YD) }); return; }
        const a = Math.atan2(-b.z * s, (F.hx * s - b.x) * s) + K.swing * 0.3, D_ = Math.abs(F.hx * s - b.x), t = clamp(D_ / 1500, 0.9, 1.9), y = K.pow >= K.need ? F.post.bar + 70 + (K.pow - K.need) * 520 : F.post.bar - 30 - (K.need - K.pow) * 900; b.vx = (s * D_) / t; b.vz = (Math.tan(a) * D_ * s) / t; b.vy = (Math.max(-60, y) - b.y + 0.5 * GRAV * t * t) / t;
    }
    function done(K, s) {
        const team = K.team, d = G.drive; if (K.k === "punt") { const yard = yardAt(1 - team, b.x), y = yard <= 0 ? 20 : clamp(Math.round(yard), 2, 60); G.last = { k: "punt", yards: 0, first: false, by: side[team][0], t: "Punt" }; say("whistle", { n: 1 }); say("turnover", { team: 1 - team }); finish(() => change(1 - team, y, "drive")); return; }
        const good = b.x * s > F.hx && Math.abs(b.z) < F.post.hw && b.y > F.post.bar; K.good = good; if (K.k === "xp") { if (good) G.score[team]++; say("try", { team, good, pts: 1 }); if (good) say("score", { team, n: 1 }); G.last = { k: "fg", yards: 0, first: false, by: side[team][0], t: "Extra point" }; finish(() => afterScore(team)); return; }
        say("fg", { team, good, dist: K.dist }); if (good) { G.score[team] += 3; G.stat.fg[team]++; say("score", { team, n: 3 }); swing(team, 0.15); } else swing(1 - team, 0.15); G.last = { k: "fg", yards: 0, first: false, by: side[team][0], t: "Field goal" }; finish(() => (G.ot || drill ? endTurn() : good ? afterScore(team) : (say("turnover", { team: 1 - team }), change(1 - team, Math.max(20, 107 - d.yard), "drive"))));
    }
    const finish = (f) => { nextUp = f; };

    /* ---------- between plays ---------- */
    /** Walk (or jog) to your place and get down in your stance. */
    function settle(p, h, still = true) { const dx = p.spot[0] - p.x, dz = p.spot[1] - p.z, d = hyp(dx, dz); p.eng = null; for (const k of ["beat", "slow", "cool", "react", "fix"]) p[k] = 0; p.y = 0; if (d < 12) { p.vx *= 0.7; p.vz *= 0.7; p.x = lerp(p.x, p.spot[0], 0.15); p.z = lerp(p.z, p.spot[1], 0.15); p.back = false; const f = wrap((p.team ? -Math.PI / 2 : Math.PI / 2) - p.face); p.face = wrap(p.face + clamp(f, -8 * h, 8 * h)); if (still && G.state !== "call") p.stance = p.pos === "QB" ? (lines && lines.play.form === "iform" ? "under" : "hands") : OLINE[p.pos] || FRONT[p.pos] || p.pos === "TE" && Math.abs((p.spot[1] - ballZ) / YD) < 6 ? "three" : "two"; } else { p.stance = null; const k = Math.min(1, d / 60), v = (d > 420 ? PACE.sprint : d > 120 ? PACE.run : PACE.jog) * 1.1; p.vx = lerp(p.vx, (dx / d) * v * k, 0.16); p.vz = lerp(p.vz, (dz / d) * v * k, 0.16); p.x += p.vx * h; p.z += p.vz * h; const f = wrap(Math.atan2(p.vx, p.vz) - p.face); p.face = wrap(p.face + clamp(f, -10 * h, 10 * h)); p.back = false; } p.tired = Math.max(0, p.tired - h * 0.14); }
    function idleStep(h) { for (const p of players) { if (p.act) { p.act.t += h; if (p.act.t >= p.act.secs) p.act = null; } if (p.act && (DOWN[p.act.k] || p.act.k === "cheer" || p.act.k === "sad")) { p.vx *= 0.9; p.vz *= 0.9; p.x += p.vx * h; p.z += p.vz * h; continue; } settle(p, h); } }
    /** What the five buttons do right now. */
    function hands() {
        const d = none(), p = G.me; if (G.state === "line") { if (G.side) d.f = "switch"; else { d.act = G.ready ? "snap" : null; d.f = "flip"; } } else if (G.state === "live" && !res) {
            const mine = b.by === p && !p.team; if (p.pos === "QB" && p.off && mesh && mesh.k === "read" && lines.play.read && b.by === p) d.act = "keep"; else if (mine && G.pocket) { d.f = "juke"; d.e = "spin"; d.q = "away"; } else if (mine && !(mesh && p.pos === "QB")) { const pit = trail && p.pos === "QB" && up(trail) && (trail.x - p.x) * dir() < 10; const q = nearFoe(p); d.act = pit ? "pitch" : q && Math.abs(wrap(toward(p, q) - p.face)) > 0.7 ? "stiff" : "truck"; d.f = "juke"; d.e = "spin"; d.r = "hurdle"; d.q = "dive"; }
            else if (b.kind === "pass" && thrown) { if (p.team === thrown.by.team) { if (p === thrown.to) d.e = "catch"; } else { d.e = "jump"; d.f = "switch"; } } else if (b.by && b.by.team !== p.team) { d.act = "tackle"; d.f = "switch"; d.q = "dive"; if (p.eng) d.r = "rush"; }
        } if (G.state === "kick") return; G.does = d;
    }
    function tick(h, I) {
        G.t += h; T += h; for (const t of [0, 1]) if (G.fire[t] > 0) { G.fire[t] = Math.max(0, G.fire[t] - (G.state === "live" ? h : h * 0.25)); } G.mo *= 1 - 0.006 * h; stalls = 0;
        if (G.state === "line") {
            for (const p of players) { if (motion && p === motion) continue; settle(p, h); } b.x = G.los - dir() * 4; b.z = ballZ; b.y = 10; const set = players.every((p) => hyp(p.spot[0] - p.x, p.spot[1] - p.z) < 34); if (!set && T > 3.4) for (const p of players) { p.x = p.spot[0]; p.z = p.spot[1]; } G.ready = (set && T > 0.55) || T > 3.5; setT = G.ready ? setT + h : 0; const mine = !G.side && !o.auto;
            if (mine && I.f && !was.f && T > 0.15) { const id = lines.play.id; void id; G.flip = lines.flip = !lines.flip; const c = lines.call, r = G.call; lines = { play: lines.play, call: c, flip: G.flip }; const t = T; setUp(); G.call = r; T = Math.min(t, 0.3); return; }
            if (!mine) { if (G.ready && setT > (o.auto ? 0.1 : 0.9)) go_(); } else if (motion) { if (!G.ready) return; } else if (I.act && !was.act) { if (G.ready) go_(); else lines.want = true; } else if (lines.want && G.ready) go_(); if (G.side && !o.auto) { G.next = nearest0(); if (I.f && !was.f) setMe(G.next); if (hyp(I.x, I.z) > 0.2 && G.me.team === 0 && !FRONT[G.me.pos]) { const p = G.me; p.spot[0] = clamp(p.spot[0] + I.x * 260 * h, G.los - 2600, G.los - 70); p.spot[1] = clamp(p.spot[1] + I.z * 260 * h, -F.hz + 40, F.hz - 40); if (p.job.k === "zone" && !p.job.deep) { /* they play from where they were put */ } } }
        } else if (G.state === "live") { play(h, I); if (G.state === "live") { const p = closest(G.me); G.next = G.side || (b.by && b.by.team) ? p : null; } }
        else if (G.state === "kick") { kicking(h, I); if (G.kick && G.kick.phase === "done" && G.kick.t > 1.5) { const f = nextUp; nextUp = null; if (f) f(); } }
        else if (G.state === "dead") { idleDead(h); const skip = T > 0.7 && I.act && !was.act; if (T > (G.last && G.last.td ? 2.6 : 1.45) || skip) next(); }
        else if (G.state === "call") idleStep(h); else if (G.state === "break") { idleStep(h); if (!G.ask && T > 0.5) { const f = nextUp; nextUp = null; if (f) f(); else toCall(); } } else if (G.state === "over") idleDead(h);
        hands();
    }
    const nearest0 = () => { const l = side[0].filter((p) => p !== G.me && !FRONT[p.pos]).sort((a, c) => hyp(a.x - b.x, a.z - b.z) - hyp(c.x - b.x, c.z - b.z)); return l[0] || null; };
    function go_() { b0z = ballZ; for (const p of players) { p.saw = p.sawRun = p.let = false; p.broke = 0; p.act = null; p.lunge = 0; p.readAt = null; } snap(); }
    function idleDead(h) { for (const p of players) { if (p.act) { p.act.t += h; if (p.act.t >= p.act.secs) p.act = null; } const k = Math.exp(-4 * h); p.vx *= k; p.vz *= k; p.x = clamp(p.x + p.vx * h, -F.hx - 220, F.hx + 220); p.z = clamp(p.z + p.vz * h, -F.hz - 200, F.hz + 200); } if (b.by) { const q = b.by; b.x = q.x + Math.sin(q.face) * 12; b.z = q.z + Math.cos(q.face) * 12; b.y = q.act && DOWN[q.act.k] ? 24 : 70; } else fly(h); }
    /** On to the next play: the clock runs on after a tackle in bounds, and a quarter may be over. */
    function next() { const f = nextUp; nextUp = null; const c = G.clock; if (Number.isFinite(c.left) && c.on && !G.try && !G.ot && !walk && !(G.last && G.last.td)) c.left = Math.max(0, c.left - (c.q === 2 || c.q === 4 || drill ? (c.left < 30 ? 2.5 : 5) : 6)); if (!walk && !G.ot && !G.try && !(G.last && G.last.td) && c.left <= 0) { const d = G.drive, turned = d.down > 4 || (G.last && ["pick", "fumble", "safety"].includes(G.last.k)); if (c.q === 2 || c.q === 4 || drill) { if (turnQuarter()) return; } else turnQuarter(); if (turned && f) { f(); return; } } if (f) f(); else toCall(); }
    G.step = (dt, I = {}) => { owe += Math.min(0.12, dt); while (owe >= STEP - 1e-9) { owe -= STEP; tick(STEP, I); was = { act: I.act, f: I.f, e: I.e, r: I.r, q: I.q }; } };

    for (const p of players) { p.off = !p.team; p.pos = (p.off ? OFF : DEF)[p.i]; p.big = BIG[p.pos] || 1; }
    if (walk) { newDrive(0, 30, "drive"); toCall(); } else if (drill) breakFor(0, 35, "drive"); else if (mode === "ot") { G.ot = { round: 1, first: 0, turn: 0 }; G.clock.q = 5; G.clock.left = 0; breakFor(0, 75, "overtime"); } else breakFor(0, 25, "drive");
    for (const p of players) { p.x = p.spot[0] || G.los + dir() * (p.off ? -400 : 400); p.z = p.spot[1] || (p.i - 5) * 90; } void stalls; return G;
}
