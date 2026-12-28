/* ==========================================
   Anchor Board — the playbook of Harbor Gridiron (Dec 27 2026): where eleven people line up, what each of them does, and the plays each side can call. Pure data and a little arithmetic; all in yards.
   u is downfield (0 the ball, under 0 behind it), w is across (over 0: to the offense's right). A play is written strong side right and can be flipped.

   PLAYS    what the offense can call: { id, t, kind: "run" | "option" | "pass" | "special", say, form, ... }
     run/option: who carries (by: "RB" | "QB" | "SL"), hole: [[u, w], ...] the way they aim to go, lead: positions who run ahead and block, read: the QB may keep it, pitch: the QB may pitch it, rpo: the QB may throw it
     pass: routes { X, Z, SL, TE, RB }: points [u, out] from where they stand, out toward their own sideline (under 0: toward the middle). "block" stays in. go: after the last point they keep going (default) or sit: true
   CALLS    what the defense can call: { id, t, say, man, deep: how many, rush: how many, box: extra people near the line }
   FORMS    where the offense stands, POS   the order of a team's eleven on each side
   lineup(play, flip, zBall) -> { POS: [u, w] }   where everyone stands, kept inside the lines
   path(play, pos, flip, line) -> [[u, w], ...]   a route as places on the field, the start first
   art(play, flip) -> { men: [{ pos, at: [u, w], n }], ways: [{ pos, pts, kind: "route" | "carry" | "block" | "fake" }] } for drawing a play on its card
   menu(situation) -> [play, ...]   what fits, the best first
========================================== */
/** A team's eleven, in the order of its list. The first is the student: quarterback, and the middle linebacker on defense. */
export const OFF = ["QB", "RB", "X", "Z", "SL", "TE", "LT", "LG", "C", "RG", "RT"], DEF = ["MLB", "WLB", "CB1", "CB2", "NB", "SS", "DE1", "DT1", "FS", "DT2", "DE2"];
export const LINE = { LT: [-1, -3.3], LG: [-0.9, -1.65], C: [-0.6, 0], RG: [-0.9, 1.65], RT: [-1, 3.3] };
/** Who a receiver's number is: 1 to 5, as over their heads. Left to right on the field is worked out when they line up. */
export const CATCHERS = ["X", "Z", "SL", "TE", "RB"];
export const FORMS = {
    gun: { t: "Shotgun", QB: [-5, 0], RB: [-5.2, -1.9], X: [-0.6, -17], Z: [-1.2, 17], SL: [-1.2, 9.5], TE: [-1.2, -9] },
    tight: { t: "Shotgun, tight end", QB: [-5, 0], RB: [-5.2, 1.9], X: [-0.6, -17], Z: [-1.4, 16], SL: [-1.4, -9], TE: [-1, 5] },
    trips: { t: "Trips", QB: [-5, 0], RB: [-5.2, -1.9], X: [-0.6, -17], Z: [-0.8, 18], SL: [-1.4, 13], TE: [-1.4, 8.5] },
    iform: { t: "I formation", QB: [-1.5, 0], RB: [-7, 0], X: [-0.6, -16], Z: [-1.4, 15], SL: [-4.4, 0], TE: [-1, 5] },
    empty: { t: "Five wide", QB: [-5, 0], RB: [-1.2, -11], X: [-0.6, -18], Z: [-0.8, 18], SL: [-1.4, 12], TE: [-1.4, 6.5] },
    kick: { t: "Field goal", QB: [-7, 0.6], RB: [-8.6, -1.6], X: [-1.2, -6.4], Z: [-1.2, 6.4], SL: [-1.6, 8], TE: [-1, 4.9] },
    punt: { t: "Punt", QB: [-13, 0], RB: [-6, 1.6], X: [-0.6, -17], Z: [-0.6, 17], SL: [-5, -1.8], TE: [-1, 5] },
};
export const PLAYS = [
    /* ---------- runs ---------- */
    { id: "izone", t: "Inside Zone", kind: "run", form: "tight", by: "RB", hole: [[0, 0.8], [5, 1.4]], say: "Straight ahead. Find the gap." },
    { id: "ozone", t: "Outside Zone", kind: "run", form: "gun", by: "RB", hole: [[-3, 3.4], [1, 5.4], [6, 6.6]], say: "Run wide, then turn upfield." },
    { id: "power", t: "Power", kind: "run", form: "iform", by: "RB", hole: [[-2, 2.6], [4, 3.6]], lead: ["SL", "LG"], say: "Two blockers lead the way." },
    { id: "counter", t: "Counter", kind: "run", form: "tight", by: "RB", hole: [[-4.4, 0.4], [-1.8, -2.6], [4, -4]], lead: ["RG", "TE"], late: 0.25, say: "Step one way, run the other." },
    { id: "jet", t: "Jet Sweep", kind: "run", form: "trips", by: "SL", hole: [[-3.6, 0], [-2.6, -8], [3, -13], [8, -14]], motion: true, say: "A fast receiver takes it wide." },
    { id: "draw", t: "QB Draw", kind: "run", form: "empty", by: "QB", hole: [[-1, 0.6], [5, 1]], late: 0.8, say: "Look like a pass, then run up the middle." },
    /* ---------- options ---------- */
    { id: "read", t: "Read Option", kind: "option", form: "gun", by: "RB", read: true, hole: [[-2.5, 1.6], [4, 2.4]], keep: [[-4.6, -4.5], [1, -8.5], [6, -10]], say: "Hand it off, or keep it yourself." },
    { id: "speed", t: "Speed Option", kind: "option", form: "gun", by: "QB", pitch: true, hole: [[-4, 5], [0, 8.5], [5, 9.5]], trail: [-2.6, 4.2], say: "Run wide. Pitch it if they come at you." },
    { id: "rpo", t: "RPO Bubble", kind: "option", form: "trips", by: "RB", rpo: true, hole: [[-2.5, 0.8], [4, 1.2]], routes: { SL: { pts: [[-2.2, 3], [-1.4, 6]] }, Z: "block", TE: { pts: [[6, -2], [9, -8]] }, X: { pts: [[2, 0], [8, -9]] } }, say: "Hand it off, or throw it quick." },
    /* ---------- passes ---------- */
    { id: "slants", t: "Slants", kind: "pass", form: "gun", quick: true, routes: { X: { pts: [[3, 0], [10, -9]] }, Z: { pts: [[3, 0], [10, -9]] }, SL: { pts: [[2, 0], [3.4, 6]] }, TE: { pts: [[2.5, 0], [9, -7]] }, RB: { pts: [[1, 3], [2, 8]] } }, say: "Quick throws over the middle." },
    { id: "curls", t: "Curls", kind: "pass", form: "tight", quick: true, routes: { X: { pts: [[9, 0], [7, -1]], sit: true }, Z: { pts: [[9, 0], [7, -1]], sit: true }, SL: { pts: [[6, 0], [6, 4]] }, TE: { pts: [[6.5, 0], [5, -1.5]], sit: true }, RB: { pts: [[0, 3], [1.5, 7]] } }, say: "Run, stop, turn around." },
    { id: "mesh", t: "Mesh", kind: "pass", form: "gun", routes: { X: { pts: [[12, 0], [14, -8]] }, Z: { pts: [[8, 0], [18, 0]] }, SL: { pts: [[4.5, -3], [5.5, -22]] }, TE: { pts: [[3.5, -3], [4.5, -22]] }, RB: { pts: [[1, 4], [12, 6]] } }, say: "Two receivers cross. Great against man." },
    { id: "smash", t: "Corner Smash", kind: "pass", form: "gun", routes: { X: { pts: [[5, 0], [4.5, -1]], sit: true }, Z: { pts: [[5, 0], [4.5, -1]], sit: true }, SL: { pts: [[9, 0], [20, 8]] }, TE: { pts: [[9, 0], [20, 8]] }, RB: { pts: [[4, 1], [5, 0]], sit: true } }, say: "One short, one deep to the corner." },
    { id: "flood", t: "Flood Right", kind: "pass", form: "trips", routes: { X: { pts: [[12, 0], [15, -12]] }, Z: { pts: [[10, 0], [26, 0]] }, SL: { pts: [[10, 0], [11.5, 9]] }, TE: { pts: [[3, 1], [4, 12]] }, RB: "block" }, say: "Three receivers, one side, three depths." },
    { id: "verts", t: "Four Verticals", kind: "pass", form: "gun", routes: { X: { pts: [[12, 0], [30, 0]] }, Z: { pts: [[12, 0], [30, 0]] }, SL: { pts: [[8, 0], [30, -1]] }, TE: { pts: [[8, 0], [30, -1]] }, RB: { pts: [[1, 3], [4, 5]], sit: true } }, say: "Everybody goes deep." },
    { id: "paction", t: "Play Action Deep", kind: "pass", form: "tight", fake: true, routes: { X: { pts: [[13, 0], [26, -10]] }, Z: { pts: [[12, 0], [28, 1]] }, SL: { pts: [[5, -3], [8, -20]] }, TE: { pts: [[2, 1], [5, 12]] }, RB: "block" }, say: "Fake the run, then throw deep." },
    { id: "screen", t: "Running Back Screen", kind: "pass", form: "gun", screen: true, routes: { X: { pts: [[12, 0], [28, 0]] }, Z: { pts: [[12, 0], [28, 0]] }, SL: { pts: [[8, 0], [20, -3]] }, TE: { pts: [[6, 0], [16, -4]] }, RB: { pts: [[-0.5, 2], [-1.5, 7]], sit: true } }, say: "Let the rush come, then flip it over them." },
    /* ---------- kicks ---------- */
    { id: "fg", t: "Field Goal", kind: "special", form: "kick", kick: "fg", say: "3 points" }, { id: "punt", t: "Punt", kind: "special", form: "punt", kick: "punt", say: "Give them the ball far away." }, { id: "xp", t: "Kick for 1", kind: "special", form: "kick", kick: "xp", say: "A short kick" },
];
export const CALLS = [
    { id: "cover3", t: "Cover 3", say: "Safe. Three stay deep.", deep: 3, rush: 4, box: 0 }, { id: "cover2", t: "Cover 2", say: "Stops short passes on the outside.", deep: 2, rush: 4, box: 0 },
    { id: "man", t: "Man to Man", say: "Everybody takes one player.", man: true, deep: 1, rush: 4, box: 0 }, { id: "blitz", t: "Blitz", say: "Six chase the quarterback. A risk.", man: true, deep: 0, rush: 6, box: 1 },
    { id: "stuff", t: "Stop the Run", say: "Extra players up front.", deep: 1, rush: 5, box: 2 }, { id: "prevent", t: "Prevent", say: "Nothing gets behind you.", deep: 4, rush: 3, box: -1 },
];
export const playOf = (id) => PLAYS.find((p) => p.id === id) || null, callOf = (id) => CALLS.find((c) => c.id === id) || null;
const HZ = 26.67, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Where everyone stands. zBall: where across the field the ball is, in yards to the offense's right of the middle. */
export function lineup(play, flip = false, zBall = 0) {
    const F = FORMS[play.form], s = flip ? -1 : 1, o = {}; for (const k of OFF) { const [u, w] = LINE[k] || F[k]; o[k] = [u, clamp(w * s, -HZ + 2 - zBall, HZ - 2 - zBall)]; }
    if (flip) { [o.LT, o.RT] = [o.RT, o.LT]; [o.LG, o.RG] = [o.RG, o.LG]; } return o;
}
/** Who does a line position's job when the play is flipped: the left guard's becomes the right guard's. */
export const mirror = (pos, flip) => (!flip ? pos : { LT: "RT", RT: "LT", LG: "RG", RG: "LG" }[pos] || pos);
/** A receiver's way, as places [u, w] from the ball, the start first. null: they block. */
export function path(play, pos, flip = false, at = null, zBall = 0) {
    const r = play.routes && play.routes[pos]; if (!r || r === "block") return null; const s0 = at || lineup(play, flip, zBall)[pos], own = FORMS[play.form][pos][1] * (flip ? -1 : 1), out = own >= 0 ? 1 : -1, l = [[s0[0], s0[1]]];
    for (const [u, w] of r.pts) l.push([(pos === "RB" && u < 3 ? 0 : s0[0]) + u, clamp(s0[1] + w * out, -HZ + 1.5 - zBall, HZ - 1.5 - zBall)]); return l;
}
/** A carrier's way, or the quarterback's own (keep). */
export const way = (pts, flip) => pts.map(([u, w]) => [u, flip ? -w : w]);
/** What a play's card shows. Numbers go over the heads of those who can catch it, left to right. */
export function art(play, flip = false) {
    const L = lineup(play, flip), men = OFF.map((pos) => ({ pos, at: L[pos], n: 0 })), ways = []; numbers(play, L).forEach((pos, i) => { men.find((m) => m.pos === pos).n = i + 1; });
    for (const pos of CATCHERS) { const p = path(play, pos, flip, L[pos]); if (p) ways.push({ pos, pts: p, kind: "route", sit: !!play.routes[pos].sit }); }
    if (play.hole) { ways.push({ pos: play.by, pts: [L[play.by], ...way(play.hole, flip)], kind: "carry" }); if (play.keep) ways.push({ pos: "QB", pts: [L.QB, ...way(play.keep, flip)], kind: "fake" }); if (play.trail) ways.push({ pos: "RB", pts: [L.RB, [L.QB[0] - 1, (flip ? -1 : 1) * 8]], kind: "fake" }); for (const k of play.lead || []) { const q = mirror(k, flip); ways.push({ pos: q, pts: [L[q], way(play.hole, flip)[play.hole.length - 1]], kind: "block" }); } }
    return { men, ways };
}
/** Who can be thrown to on this play, left to right: the first is number 1. */
export const numbers = (play, L) => (play.routes ? CATCHERS.filter((k) => play.routes[k] && play.routes[k] !== "block").sort((a, b) => L[a][1] - L[b][1]) : []);
/** What a coach would offer: every play, the ones that fit the down best first. o: { down, togo, yard (0 own goal, 100 theirs), kick: a field goal is in reach } */
export function menu(o) {
    const { down = 1, togo = 10, yard = 25 } = o, short = togo <= 3, long = togo >= 8, near = yard > 90, w = (p) => { let s = 0; if (p.kind === "run") s += short ? 3 : long ? 0 : 2; if (p.kind === "option") s += short ? 2.5 : long && down > 2 ? 0.5 : 2.2; if (p.kind === "pass") s += short ? (p.quick ? 2 : 0.5) : long ? 2.5 : 1.5; if (p.quick && down === 3 && togo > 6) s -= 0.5; if ((p.id === "verts" || p.id === "paction") && near) s -= 2.5; if (p.id === "paction") s += down === 1 ? 1.4 : 0; if (p.id === "power") s += near && short ? 1.5 : 0; if (p.id === "screen") s += down === 3 && long ? 1 : 0; return s; };
    return PLAYS.filter((p) => p.kind !== "special").map((p, i) => [w(p) - i * 0.01, p]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}
