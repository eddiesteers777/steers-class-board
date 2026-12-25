/* ==========================================
   Anchor Board — the math of the park games in the Student hub's Arcade (Dec 24 2026): Shot Range on the basketball court and Set the Play on the
   soccer field, and the game they all run on. Pace Light and Paint the Key are js/parkMore.js, Thread the Serve and Stripe Pass js/parkAim.js, Fast Break and Read the Keeper js/parkRead.js, Bounce Test and Coach's Map js/parkScale.js. Rules only: no page, no pictures, no network, so tools/arena/park.test.mjs can play every problem.

   Eddie's rule for every math game: "do they actually really have to know the standard they're being questioned on?" and "doing something, they answer a
   question ... it requires them to do and know at the same time". So here what they do IS the answer:
     Shot Range    the ball flies exactly as far as the distance they worked out (8.27), or they step back exactly as far as the leg they found (8.28).
     Set the Play  the runners go exactly where they were sent, and the pass goes where the reflection, slide, turn or dilation says (8.23, 8.22).
   Nothing on the screen changes as an answer gets closer. A try is used only by Shoot or Run the play. The first miss says what that answer IS, never what the
   right one is. The second shows the right one with the reason, and the same idea comes back with new numbers. Only a first try counts for XP.

   KINDS: every sort of problem, each at one level (1 on-ramp, 2 on level, 3 stretch). task(k, sd) makes one: the same number always makes the same one.
   judge(t, r) -> { ok, say, nudge (true: not a try, only how to write it), at (Set the Play: which runners are right), bad (Shot Range with three boxes: which side of the triangle
   is wrong, 0 or 1; then nobody shoots) }.
   The game: fresh(o) -> S, now(S) -> the problem, answer(S, r) -> what came of it. S is plain data, kept on the Chromebook by js/parkPlay.js.
   Places: the court is x −6 to 6, y −4 to 10 in meters, (0, 0) the center circle and the hoop at (0, 8). The field is x −8 to 8, y −5 to 5, (0, 0) the center spot.
========================================== */
import { rnd } from "./arenaCore.js?v=8";
import { MORE, USES2, judgeMore } from "./parkMore.js?v=5";   // Pace Light and Paint the Key
import { AIM, USES3, judgeAim } from "./parkAim.js?v=2";   // Thread the Serve and Stripe Pass
import { READ, USES4, judgeRead } from "./parkRead.js?v=3";   // Fast Break and Read the Keeper
import { BANK, FAIR4, judgeBank } from "./fairBank.js?v=1";   // Bank Shot, at the fair
import { SCALED, USES5, judgeScaled } from "./parkScale.js?v=4";   // Bounce Test and Coach's Map
import { climbStep, cleanCl } from "./climbCore.js?v=3";

export const HOOP = [0, 8], COURT = { x: [-6, 6], y: [-4, 10] }, FIELD = { x: [-8, 8], y: [-5, 5] }, SET = 5;
const RUN_X = 7, RUN_Y = 5;   // how far out a runner is ever sent
const MATES = ["Kai", "Mina", "Omar", "Theo", "Ana", "Ivy", "Leo", "Nia"];
const TRIPLES = [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13], [9, 12, 15], [12, 9, 15]];

/* ---------- small helpers ---------- */
export const num = (n) => (n < 0 ? "−" + -n : String(n));
export const pt = ([x, y]) => "(" + num(x) + ", " + num(y) + ")";
const ri = (o, a, b) => a + Math.floor(rnd(o) * (b - a + 1)), one = (o, l) => l[Math.floor(rnd(o) * l.length)], sgn = (o) => (rnd(o) < 0.5 ? -1 : 1);
const sq = (n) => n * n, whole = (s) => Number.isInteger(Math.sqrt(s)), tenth = (v) => Math.round(v * 10 + 1e-9) / 10, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const M = (n) => num(n) + (Math.abs(n) === 1 ? " meter" : " meters");
const SQ = (n) => num(n) + (Math.abs(n) === 1 ? " square" : " squares"), odd = (s) => !whole(s) && tenth(Math.sqrt(s)) % 1 > 0.01;   // a root worth finding: not a whole number, and not one that rounds to look like it
const onCourt = ([x, y]) => x >= COURT.x[0] && x <= COURT.x[1] && y >= COURT.y[0] && y <= COURT.y[1];
/** a and b in one sum, the way it is worked out: a² + b² = c². */
const sum = (a, b) => a + "² + " + b + "² = " + sq(a) + " + " + sq(b) + " = " + (sq(a) + sq(b));
/** √s in words: "√25 = 5" or "√41, about 6.4". */
const rootOf = (s) => (whole(s) ? "√" + s + " = " + Math.sqrt(s) : "√" + s + " ≈ " + tenth(Math.sqrt(s)));

/* ---------- Shot Range: places ---------- */
/** Two places a and b apart on the court. T: the hoop, or a teammate who isn't standing under it. Null when it can't be. */
function placed(o, a, b, hoop) {
    for (let i = 0; i < 40; i++) {
        const T = hoop ? HOOP : [ri(o, ...COURT.x), ri(o, ...COURT.y)], P = [T[0] + sgn(o) * a, T[1] + (hoop && b > 2 ? -1 : sgn(o)) * b];
        if (!onCourt(P) || (!hoop && far(T, HOOP) < 3) || far(P, HOOP) < 3) continue; return { T, P };
    }
    return null;
}
/** What it is to miss in each of the ways students do. a: across, b: up or down, s: what is under the root. */
function slips(a, b, s, over = null) {
    const c = Math.sqrt(s), l = [
        [a + b, a + b + " is " + a + " + " + b + ", the walk around the corner. The ball cuts straight across."],
        [s, s + " is " + a + "² + " + b + "². That is the square built on the shot, not the shot."],
        [s / 2, num(s / 2) + " is half of " + s + ". Taking a square root isn't cutting in half."],
        [2 * a + 2 * b, 2 * a + 2 * b + " is 2 × " + a + " + 2 × " + b + ". Squaring " + a + " means " + a + " × " + a + "."],
        [Math.sqrt(2 * a + 2 * b), "That is √" + (2 * a + 2 * b) + ", from 2 × " + a + " + 2 × " + b + ". Squaring " + a + " means " + a + " × " + a + "."],
        [Math.sqrt(a + b), "That is √" + (a + b) + ", from " + a + " + " + b + ". Square each side before you add."],
        [Math.max(a, b), Math.max(a, b) + " is only the longer side of the corner. The shot is longer than that."], [Math.min(a, b), Math.min(a, b) + " is only the shorter side of the corner. The shot is longer than that."],
        [Math.abs(a - b), Math.abs(a - b) + " is " + Math.max(a, b) + " − " + Math.min(a, b) + ". Taking the sides away doesn't give the shot."],
    ]; if (over) l.unshift(...over); return l.filter(([v]) => v > 0 && Math.abs(v - c) > 0.06);
}
/** Counting across zero wrong: −4 to 2 taken as 2 apart. */
function zero(P, T, s) {
    const w = (i) => Math.abs(Math.abs(P[i]) - Math.abs(T[i])), out = []; for (const i of [0, 1]) if (P[i] * T[i] < 0) { const v = Math.sqrt(sq(w(i)) + sq(P[1 - i] - T[1 - i])); if (v > 0 && Math.abs(v - Math.sqrt(s)) > 0.06) out.push([v, "From " + num(P[i]) + " to " + num(T[i]) + " isn't " + SQ(w(i)) + ". Count across the zero."]); } return out;
}
const shotLines = (P, T, s) => ["Across: " + num(P[0]) + " to " + num(T[0]) + " is " + M(Math.abs(P[0] - T[0])) + ". Up and down: " + num(P[1]) + " to " + num(T[1]) + " is " + M(Math.abs(P[1] - T[1])) + ".", sum(Math.abs(P[0] - T[0]), Math.abs(P[1] - T[1])) + ", and " + rootOf(s)];
const WAYS = "Type √ and a number, or round to the nearest tenth.";

/* ---------- Set the Play: moves ---------- */
const FLIP = { y: ([x, y]) => [-x, y], x: ([x, y]) => [x, -y] }, TURN = { ccw: ([x, y]) => [-y, x], cw: ([x, y]) => [y, -x], half: ([x, y]) => [-x, -y] };
const slid = (a, b) => ([x, y]) => [x + a, y + b], grown = (k) => ([x, y]) => [x * k, y * k];
const TURNS = { ccw: "90° counterclockwise", cw: "90° clockwise", half: "180°" };
const signed = (v, n) => v + (n < 0 ? " − " + -n : " + " + n), rule = (a, b) => "(x, y) → (" + (a ? signed("x", a) : "x") + ", " + (b ? signed("y", b) : "y") + ")";
const KS = [[2, "2"], [3, "3"], [0.5, "{1/2}"], [1.5, "{3/2}"]];
const flipSay = (ax) => "Across the " + ax + "-axis, " + (ax === "y" ? "x changes sign and y stays the same: (x, y) → (−x, y)." : "y changes sign and x stays the same: (x, y) → (x, −y).");
const turnSay = { ccw: "A 90° counterclockwise turn: (x, y) → (−y, x).", cw: "A 90° clockwise turn: (x, y) → (y, −x).", half: "A 180° turn changes both signs: (x, y) → (−x, −y)." };
const OUT_OF_ORDER = "That does the second move first. The order matters.", FIRST = "That is only the first move.", SECOND = "That is only the second move.";
const okRun = ([x, y]) => Number.isInteger(x) && Number.isInteger(y) && Math.abs(x) <= RUN_X && Math.abs(y) <= RUN_Y;
const apart = (l, d) => l.every((p, i) => l.every((q, j) => i >= j || far(p, q) >= d)), area = ([a, b, c]) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]));
const same = (p, q) => p[0] === q[0] && p[1] === q[1], all = (l, f) => l.map(f), key = (l) => l.map((p) => p.join(",")).join(" ");
/** Three runners whose every stop is on the field, with room between them, and no place that is right by accident. steps: the moves in order. others: the slips. */
function runners(o, steps, others, { x = RUN_X, y = RUN_Y, n = 3, ok = () => true } = {}) {
    for (let i = 0; i < 900; i++) {
        const l = Array.from({ length: n }, () => [ri(o, -x, x), ri(o, -y, y)]), stops = [l]; let q = l; for (const f of steps) { q = all(q, f); stops.push(q); } if (!stops.every((s) => s.every(okRun)) || !apart(l, 2) || !apart(q, 1.9) || (n === 3 && area(l) < 4)) continue;
        if (l.some((p) => q.some((z) => far(p, z) < 1)) || l.some((p) => !p[0] || !p[1]) || q.some((p) => far(p, [0, 0]) < 1) || !ok(l, q)) continue;
        if (others.some(([f]) => l.every((p, j) => same(f(p), q[j])))) continue;   // a slip that would come out right teaches nothing
        return { l, q, stops };
    }
    return null;
}
const comma = (l) => (l.length > 2 ? l.slice(0, -1).join(", ") + " and " + l[l.length - 1] : l.join(" and "));
const LET = ["A", "B", "C"];
/** A field problem. others: [[move, what that one is, in a sentence]]: the slips. */
function play(o, say, steps, others, how, opt = {}) {
    const w = runners(o, steps, others, opt); if (!w) return null; const i = w.l.findIndex((p, j) => p[0] * p[1] !== 0 && !same(p, w.q[j])), e = Math.max(0, i), L = opt.names || LET;
    return { say, how: [how, L[e] + " " + w.stops.map((s) => pt(s[e])).join(" → ")], want: key(w.q), from: w.l, to: w.q, stops: w.stops, names: L.slice(0, w.l.length), slips: others, ask: "Tap the field where each runner should go.", go: "Run the play" };
}

/* ---------- the kinds ----------
   g: the game (hoop or field). std: the Alabama standard it answers (data/standards.js), also: another it fits. n: its name. what: what a student has to know. make(o): one problem, or null to try again. */
export const KINDS = {
    /* ===== Shot Range, 8.27: the distance between two points ===== */
    dist: { g: "hoop", std: "8.27", lv: 1, n: "Build the triangle, then shoot", what: "Find how far across and how far up from the coordinates, then use a² + b² = c².", make(o) {
        const c = one(o, [5, 10, 10, 13, 13, 15, 15]), [a, b] = one(o, TRIPLES.filter((t) => t[2] === c)), hoop = c < 15 && rnd(o) < 0.6, w = placed(o, a, b, hoop); if (!w) return null; const { T, P } = w, who = hoop ? "" : one(o, MATES), s = c * c;
        return { say: "You are at " + pt(P) + ". " + (hoop ? "The hoop is at " + pt(T) + ". How long is your shot?" : who + " is open at " + pt(T) + ". How long is your pass?"), boxes: [["across", "Across"], ["up", "Up or down"], ["c", hoop ? "Your shot" : "Your pass"]], want: [a, b, c].join(), n: c, from: P, to: T, who, legs: [a, b], how: shotLines(P, T, s), slips: slips(a, b, s, zero(P, T, s)) };
    } },
    root: { g: "hoop", std: "8.27", lv: 2, n: "Any spot on the court", what: "Find the distance between two points when it isn't a whole number.", make(o) {
        const a = ri(o, 1, 12), b = ri(o, 1, 14), s = a * a + b * b, hoop = a <= 6 && b <= 12 && rnd(o) < 0.6; if (!odd(s) || s < 9) return null; const w = placed(o, a, b, hoop); if (!w) return null; const { T, P } = w, who = hoop ? "" : one(o, MATES);
        return { say: "You are at " + pt(P) + ". " + (hoop ? "The hoop is at " + pt(T) + ". How long is your shot?" : who + " is open at " + pt(T) + ". How long is your pass?"), hint: WAYS, want: "r" + s, s, n: Math.sqrt(s), from: P, to: T, who, legs: [a, b], how: shotLines(P, T, s), slips: slips(a, b, s, zero(P, T, s)) };
    } },
    pass: { g: "hoop", std: "8.27", lv: 3, n: "Pass, then shoot", what: "Find two distances from coordinates and put them together.", make(o) {
        const K = one(o, [[3, -4], [-3, -4], [4, -3], [-4, -3], [6, -8], [-6, -8], [5, -12], [-5, -12]]).map((v, i) => v + HOOP[i]), c2 = far(K, HOOP), [a, b, c1] = one(o, TRIPLES), P = [K[0] + sgn(o) * a, K[1] + sgn(o) * b]; if (!onCourt(P) || far(P, HOOP) < 3 || !onCourt(K)) return null; const who = one(o, MATES), a2 = Math.abs(K[0]), b2 = Math.abs(K[1] - HOOP[1]), n = c1 + c2, st = far(P, HOOP);
        const l = [[a + b + a2 + b2, a + b + a2 + b2 + " walks around both corners. Each part of the ball's path is a straight line."], [st, "That is the straight line from you to the hoop. The ball goes through " + who + " first."], [c1, c1 + " is only your pass. " + who + " still has to shoot."], [c2, c2 + " is only " + who + "'s shot. Your pass comes first."], [sq(c1) + sq(c2), sq(c1) + sq(c2) + " adds the squares of the two parts. Find the length of each part first."], [Math.sqrt(sq(c1) + sq(c2)), "That treats the pass and the shot as two sides of a right triangle. The ball flies one, then the other."], [Math.abs(c1 - c2), Math.abs(c1 - c2) + " takes one part away from the other. The ball flies both."]].filter(([v]) => v > 0 && Math.abs(v - n) > 0.06);
        return { say: "You are at " + pt(P) + ". You pass to " + who + " at " + pt(K) + ", and " + who + " shoots at the hoop at " + pt(HOOP) + ". How far does the ball fly in all?", hint: "The pass and the shot, added together.", want: String(n), n, from: P, via: K, to: HOOP, who, parts: [c1, c2], how: ["Pass: " + sum(a, b) + ", and √" + sq(c1) + " = " + c1 + ". Shot: " + sum(a2, b2) + ", and √" + sq(c2) + " = " + c2 + ".", c1 + " + " + c2 + " = " + n + " meters in all"], slips: l };
    } },
    /* ===== Shot Range, 8.28: a side of a right triangle ===== */
    step: { g: "hoop", std: "8.28", lv: 1, n: "Step back", what: "Know which side is the hypotenuse, then find the missing leg.", make(o) {
        const b = one(o, [3, 4, 5, 6, 8, 9, 12]), [a, , c] = one(o, TRIPLES.filter((t) => t[1] === b)), hoop = a <= 6 && rnd(o) < 0.5, w = leg(o, a, b, hoop); if (!w) return null; const who = hoop ? "" : one(o, MATES), at = hoop ? "the hoop" : who, side = w.P[0] < w.T[0] ? "left" : "right";
        return { say: "Your " + (hoop ? "shot" : "pass") + " always flies exactly " + M(c) + ". You are " + M(a) + " to the " + side + " of " + at + ". How far do you step straight back?", boxes: [["c", "Longest side"], ["side", "Side to side"], ["back", "Step back"]], want: [c, a, b].join(), n: b, fly: c, ...stand(w, a, b, who), how: ["The " + (hoop ? "shot" : "pass") + " is the longest side: " + a + "² + b² = " + c + "².", "b² = " + sq(c) + " − " + sq(a) + " = " + sq(b) + ", and √" + sq(b) + " = " + b], slips: legSlips(a, b * b, c) };
    } },
    side: { g: "hoop", std: "8.28", lv: 2, n: "Step back, any distance", what: "Find a missing leg when it isn't a whole number.", make(o) {
        const c = ri(o, 5, 14), a = ri(o, 2, Math.min(c - 1, 11)), s = c * c - a * a, hoop = a <= 6 && s <= 144 && rnd(o) < 0.6; if (!odd(s) || s < 6 || s > 190) return null; const w = leg(o, a, Math.sqrt(s), hoop); if (!w) return null; const who = hoop ? "" : one(o, MATES), at = hoop ? "the hoop" : who, side = w.P[0] < w.T[0] ? "left" : "right";
        return { say: "Your " + (hoop ? "shot" : "pass") + " always flies exactly " + M(c) + ". You are " + M(a) + " to the " + side + " of " + at + ". How far do you step straight back?", hint: WAYS, want: "r" + s, s, n: Math.sqrt(s), fly: c, ...stand(w, a, Math.sqrt(s), who), how: ["The " + (hoop ? "shot" : "pass") + " is the longest side: " + a + "² + b² = " + c + "².", "b² = " + sq(c) + " − " + sq(a) + " = " + s + ", and " + rootOf(s)], slips: legSlips(a, s, c) };
    } },
    line: { g: "hoop", std: "8.28", lv: 3, n: "Find your spot", what: "Find a missing leg, then turn it into a coordinate.", make(o) {
        const [a, b, c] = one(o, TRIPLES), hoop = a <= 6 && b <= 12 && rnd(o) < 0.4, T = hoop ? HOOP : [ri(o, ...COURT.x), ri(o, ...COURT.y)], x = T[0] + sgn(o) * a, y = T[1] - b; if (!onCourt([x, y]) || T[1] + b <= COURT.y[1] || (!hoop && far(T, HOOP) < 3) || far([x, y], HOOP) < 3) return null; const who = hoop ? "" : one(o, MATES);
        const l = [[b, b + " is how far down you are from " + (hoop ? "the hoop" : who) + ". Where on the court does that put you?"], [-b, "You counted " + b + " down from 0. Count down from " + (hoop ? "the hoop" : who) + ", at y = " + num(T[1]) + "."], [T[1] - c, "You went straight down " + c + " from " + num(T[1]) + ". But you are also " + a + " to the side, and the " + (hoop ? "shot" : "pass") + " is the slanted side."], [T[1] - (c - a), "That comes from " + c + " − " + a + " = " + (c - a) + ". The sides don't subtract like that; their squares do."], [T[1] - a, a + " is how far you are to the side, not how far down."]].filter(([v]) => v !== y);
        return { say: "Your " + (hoop ? "shot" : "pass") + " always flies exactly " + M(c) + ". " + (hoop ? "The hoop is" : who + " is") + " at " + pt(T) + ". You stand on the line x = " + num(x) + ", lower on the court than " + (hoop ? "the hoop" : who) + ". What is your y?", hint: "Your y can be negative.", want: String(y), n: y, fly: c, from: [x, y], to: T, who, colX: x, legs: [a, b], how: ["Side to side: " + num(x) + " to " + num(T[0]) + " is " + a + ". Then b² = " + sq(c) + " − " + sq(a) + " = " + sq(b) + ", so you are " + b + " down.", num(T[1]) + " − " + b + " = " + num(y) + ", so you stand at " + pt([x, y])], slips: l };
    } },
    /* ===== Set the Play, 8.23 and 8.22 ===== */
    flip: { g: "field", std: "8.23", also: "8.22", lv: 1, n: "Mirror play", what: "Know which coordinate changes sign when a figure is reflected across an axis.", make(o) {
        const ax = one(o, ["x", "y"]), no = ax === "x" ? "y" : "x"; return play(o, "Reflect the play across the " + ax + "-axis.", [FLIP[ax]], [[FLIP[no], "That is a reflection across the " + no + "-axis."], [TURN.half, "Both signs changed. That is a 180° turn."], [([x, y]) => [y, x], "That trades x and y. A reflection across an axis doesn't."]], flipSay(ax));
    } },
    slide: { g: "field", std: "8.23", also: "8.22", lv: 1, n: "Slide play", what: "Read a translation rule: which number moves it left or right, and which moves it up or down.", make(o) {
        const a = ri(o, 2, 8) * sgn(o), b = ri(o, 1, 6) * sgn(o); if (Math.abs(a) === Math.abs(b)) return null; return play(o, "Slide the play by the rule " + rule(a, b) + ".", [slid(a, b)], [[slid(-a, -b), "That slides the opposite way. Check both signs."], [slid(b, a), "That uses the two numbers for each other. Which one goes with x?"], [slid(a, 0), "That only moves side to side. The rule changes y too."], [slid(0, b), "That only moves up or down. The rule changes x too."], [slid(-a, b), "That goes the wrong way side to side."], [slid(a, -b), "That goes the wrong way up or down."]], "Add " + num(a) + " to every x and " + num(b) + " to every y.");
    } },
    turn: { g: "field", std: "8.23", also: "8.22", lv: 2, n: "Turn play", what: "Turn a figure around the origin: which coordinates trade places and which sign changes.", make(o) {
        const w = one(o, ["ccw", "cw", "ccw", "cw", "half"]), T = (n) => [TURN[n], "That is a " + TURNS[n] + " turn."]; return play(o, "Turn the play " + TURNS[w] + " around (0, 0).", [TURN[w]], [...["ccw", "cw", "half"].filter((n) => n !== w).map(T), [FLIP.x, "That is a reflection across the x-axis, not a turn."], [FLIP.y, "That is a reflection across the y-axis, not a turn."], [([x, y]) => [y, x], "That trades x and y and changes no sign. That is a reflection, not a turn."], [([x, y]) => [-y, -x], "That trades x and y and changes both signs. That is a reflection, not a turn."]], turnSay[w], { x: 5 });
    } },
    grow: { g: "field", std: "8.23", lv: 2, n: "Dilate play", what: "Multiply both coordinates by the scale factor, from the origin.", make(o) {
        const [k, t] = one(o, KS); return play(o, "Dilate the play from (0, 0) by a scale factor of " + t + ".", [grown(k)], [[slid(k, k), "That adds " + t + " to each number. A scale factor multiplies."], [slid(-k, -k), "That takes " + t + " away from each number. A scale factor multiplies."], [grown(1 / k), "That is a scale factor of " + ({ 2: "{1/2}", 3: "{1/3}", 0.5: "2", 1.5: "{2/3}" })[k] + "."], [([x, y]) => [x * k, y], "That only multiplies x."], [([x, y]) => [x, y * k], "That only multiplies y."], [grown(-k), "That multiplies, but it changes the signs too."], [([x, y]) => [x + Math.sign(x) * k, y + Math.sign(y) * k], "That adds " + t + " to how far out each number is. A scale factor multiplies."]], "Multiply both coordinates by " + t + ": (x, y) → (" + t + "x, " + t + "y).");
    } },
    two: { g: "field", std: "8.23", also: "8.22", lv: 3, n: "Two moves in a row", what: "Carry out two rigid motions in the right order.", make(o) {
        const m = () => { const w = one(o, ["flip", "slide", "turn"]); if (w === "flip") { const ax = one(o, ["x", "y"]); return [w, FLIP[ax], "reflect it across the " + ax + "-axis"]; } if (w === "turn") { const t = one(o, ["ccw", "cw"]); return [w, TURN[t], "turn it " + TURNS[t] + " around (0, 0)"]; } const a = ri(o, 1, 5) * sgn(o), b = ri(o, 1, 4) * sgn(o); return [w, slid(a, b), "slide it by " + rule(a, b)]; }, A = m(), B = m(); if (A[0] === B[0]) return null; const f = A[1], g = B[1];
        return play(o, "First " + A[2].replace("it", "the play") + ". Then " + B[2] + ".", [f, g], [[(p) => f(g(p)), OUT_OF_ORDER], [f, FIRST], [g, SECOND]], "Do the first move to every runner, then the second move to where they landed.");
    } },
    mix: { g: "field", std: "8.23", lv: 3, n: "Dilate and move", what: "Combine a dilation with another move, in the right order.", make(o) {
        const [k, t] = one(o, KS.slice(0, 1).concat([KS[2]])), big = [grown(k), "dilate it from (0, 0) by a scale factor of " + t], w = one(o, ["flip", "slide", "slide"]), ax = one(o, ["x", "y"]), a = ri(o, 1, 4) * sgn(o), b = ri(o, 1, 3) * sgn(o), other = w === "flip" ? [FLIP[ax], "reflect it across the " + ax + "-axis"] : [slid(a, b), "slide it by " + rule(a, b)], [A, B] = w === "flip" || rnd(o) < 0.5 ? [big, other] : [other, big], f = A[0], g = B[0];
        return play(o, "First " + A[1].replace("it", "the play") + ". Then " + B[1] + ".", [f, g], [...(w === "flip" ? [] : [[(p) => f(g(p)), OUT_OF_ORDER]]), [f, FIRST], [g, SECOND], ...(w === "flip" ? [[(p) => FLIP[ax === "x" ? "y" : "x"](grown(k)(p)), "That reflects across the " + (ax === "x" ? "y" : "x") + "-axis."]] : [])], "Do the first move to every runner, then the second move to where they landed.");
    } },
    copy: { g: "field", std: "8.23", also: "8.22", lv: 3, n: "Run the same move", what: "Work out which move takes one figure to another, then use it on your own runners.", make(o) {
        const w = one(o, ["x", "y", "ccw", "cw", "half", "slide"]), a = ri(o, 3, 8) * sgn(o), b = ri(o, 1, 5) * sgn(o), f = FLIP[w] || TURN[w] || slid(a, b), nm = FLIP[w] ? "a reflection across the " + w + "-axis" : TURN[w] ? "a " + TURNS[w] + " turn around (0, 0)" : "the slide " + rule(a, b);
        const S = runners(o, [f], [], { x: TURN[w] && w !== "half" ? 5 : RUN_X }); if (!S) return null; const D = [S.q[0][0] - S.l[0][0], S.q[0][1] - S.l[0][1]], others = [...["x", "y"].filter((n) => n !== w).map((n) => [FLIP[n], "That is a reflection across the " + n + "-axis. Did A, B and C do that?"]), ...["ccw", "cw", "half"].filter((n) => n !== w).map((n) => [TURN[n], "That is a " + TURNS[n] + " turn. Did A, B and C do that?"]), ...(w === "slide" ? [[slid(-a, -b), "That slides the opposite way."]] : [[slid(...D), "That slides them the way A went. Did B and C slide that way too?"]])];
        const far2 = [...S.l, ...S.q], t = play(o, "The blue squad ran one move: A, B, C went to A′, B′, C′. Send your runners D and E through the same move.", [f], others, "It is " + nm + ".", { n: 2, x: TURN[w] && w !== "half" ? 5 : RUN_X, names: ["D", "E"], ok: (l, q) => [...l, ...q].every((p) => far2.every((z) => far(p, z) >= 1)) }); if (!t) return null;
        t.squad = [S.l, S.q]; t.ask = "Tap the field where D and E should go."; t.how[0] = "It is " + nm + ". " + (FLIP[w] ? flipSay(w) : TURN[w] ? turnSay[w] : "Add " + num(a) + " to x and " + num(b) + " to y."); return t;
    } },
};
Object.assign(KINDS, MORE, AIM, READ, BANK, SCALED);   // new ones only ever go at the end: a problem is made from its place in this list
export const KEYS = Object.keys(KINDS);
/** Level with their target, then straight back b. The place must have a clean way back on the court. */
function leg(o, a, b, hoop) { for (let i = 0; i < 40; i++) { const T = hoop ? HOOP : [ri(o, ...COURT.x), ri(o, ...COURT.y)], P = [T[0] + sgn(o) * a, T[1]]; if (!onCourt(P) || !onCourt([P[0], T[1] - b]) || (!hoop && far(T, HOOP) < 3) || far([P[0], T[1] - b], HOOP) < 3 || far(P, HOOP) < 2) continue; return { T, P }; } return null; }
const stand = (w, a, b, who) => ({ from: [w.P[0], w.T[1] - b], start: w.P, to: w.T, who, legs: [a, b] });
function legSlips(a, s, c) {
    return [[c - a, c - a + " is " + c + " − " + a + ". The sides don't subtract like that; their squares do."], [s, s + " is " + c + "² − " + a + "². That is the square built on your step, not the step."], [Math.sqrt(sq(c) + sq(a)), "You added the squares, so your step came out longer than the shot. The " + c + " meters is already the longest side."], [c + a, c + a + " is " + c + " + " + a + ". No side can be longer than the shot."], [c, c + " is the shot itself, the longest side."], [a, a + " is how far you are to the side, not how far back."], [s / 2, num(s / 2) + " is half of " + s + ". Taking a square root isn't cutting in half."], [2 * c - 2 * a, 2 * c - 2 * a + " is 2 × " + c + " − 2 × " + a + ". Squaring " + c + " means " + c + " × " + c + "."]].filter(([v]) => v > 0 && Math.abs(v - Math.sqrt(s)) > 0.06);
}

/* ---------- which kinds a class gets ---------- */
const code = (s) => (String(s).match(/^\d+\.\d+/) || [""])[0], codes = (l) => new Set([].concat(l || []).map(code));
/** The standards each game can use, for the Arcade page (js/soloGames.js lists the same ones, so it needn't load this). */
export const USES = { hoop: ["8.27", "8.28"], field: ["8.23", "8.22"], ...USES2, ...USES3, ...USES4, ...FAIR4, ...USES5 };
export const kindsFor = (g, stds) => { const s = codes(stds); return KEYS.filter((k) => KINDS[k].g === g && (s.has(KINDS[k].std) || s.has(KINDS[k].also))); };
/** The standard a kind counts for in this class. */
export const stdOf = (k, stds) => { const s = codes(stds), K = KINDS[k]; return s.has(K.std) || !K.also || !s.has(K.also) ? K.std : K.also; };

/** One problem. The same kind and number always make the same one. */
export function task(k, sd) {
    const o = { r: (Math.imul(sd | 0, 2654435761) ^ (KEYS.indexOf(k) * 7919 + 17)) >>> 0 }; let t = null; for (let i = 0; i < 4000 && !t; i++) t = KINDS[k].make(o);
    return Object.assign({ k, sd, g: KINDS[k].g, lv: KINDS[k].lv }, t, KINDS[k].g === "hoop" ? { unit: t && t.colX != null ? "" : "m", go: "Shoot" } : {});
}

/* ---------- reading an answer ---------- */
/** A typed number: 5, 6.4, −4, √41, 2√10. -> { v, s (what is under the root, when they used one), dp (decimal places) } or null. */
export function read(x) {
    const t = String(x == null ? "" : x).replace(/[\s,]/g, "").replace(/[−–]/g, "-"); let m;
    if ((m = /^(-?)(\d{0,3})√\(?(\d{1,4})\)?$/.exec(t))) { const k = m[2] === "" ? 1 : +m[2], s = k * k * +m[3], g = m[1] ? -1 : 1; return { v: g * Math.sqrt(s), s: g * s, dp: 0, k, in: +m[3] }; }
    if ((m = /^-?(\d{1,5})(\.(\d{0,6}))?$/.exec(t)) || (m = /^-?()(\.(\d{1,6}))$/.exec(t))) return { v: +t, s: null, dp: m[3] ? m[3].length : 0 };
    return null;
}
const near = (a, b) => Math.abs(a - b) < 0.051, round = (v, d) => Math.round(v * 10 ** d + 1e-9) / 10 ** d;
/** Is this what √s is? Exact with a root, or rounded right to as many places as they gave. */
const isRoot = (a, s) => (a.s != null ? a.s === s : a.dp >= 1 && Math.abs(a.v - round(Math.sqrt(s), a.dp)) < 1e-9);
const slipOf = (t, v) => { const x = t.slips.find(([w]) => (Number.isInteger(w) ? Math.abs(w - v) < 1e-9 : near(w, v))); return x ? x[1] : ""; };
const nudge = (say) => ({ ok: false, nudge: true, say });

function judgeHoop(t, r) {
    const parts = String(r).split(","), a = parts.map(read), last = t.boxes ? t.boxes.length : 1; if (parts.length !== last || a.some((x) => !x)) return nudge(last > 1 ? "Fill in all three first." : "Type your answer first.");
    if (!t.boxes) {
        const x = a[0]; if (t.s != null) { if (isRoot(x, t.s)) return { ok: true, say: "" }; const say = slipOf(t, x.v); if (say) return { ok: false, say }; if (x.s == null && !x.dp) return nudge("This one isn't a whole number. " + WAYS); return { ok: false, say: x.s == null && Math.abs(x.v - t.n) < 0.25 ? "Very close. Check your rounding." : other(t, x) }; }
        if (Math.abs(x.v - t.n) < 1e-9) return x.s != null ? nudge("Keep going: what whole number is that?") : { ok: true, say: "" };
        if (t.colX != null && Math.abs(x.v - (t.to[1] + t.legs[1])) < 1e-9) return nudge("That spot is off the court. There is another one the same distance away."); return { ok: false, say: slipOf(t, x.v) || other(t, x) };
    }
    const w = t.want.split(",").map(Number), hit = a.map((x, i) => Math.abs(x.v - w[i]) < 1e-9); if (hit.every(Boolean)) return a.some((x) => x.s != null) ? nudge("Keep going: write each side as a whole number.") : { ok: true, say: "" };
    if (t.k === "dist") {
        const flip = Math.abs(a[0].v - w[1]) < 1e-9 && Math.abs(a[1].v - w[0]) < 1e-9; if (hit[2] && flip && w[0] !== w[1]) return nudge("Your shot is worked out. But across is side to side, and up or down is the other way."); if (a[0].v < 0 || a[1].v < 0) return nudge("A distance is never negative. How many squares is it?");
        if (!flip && (!hit[0] || !hit[1])) { const i = hit[0] ? 1 : 0, P = t.from, T = t.to; return { ok: false, bad: i, say: P[i] * T[i] < 0 && Math.abs(a[i].v - Math.abs(Math.abs(P[i]) - Math.abs(T[i]))) < 1e-9 ? "From " + num(P[i]) + " to " + num(T[i]) + " isn't " + SQ(a[i].v) + ". Count across the zero." : (i ? "Up or down" : "Across") + " isn't " + num(a[i].v) + ". It goes from " + num(P[i]) + " to " + num(T[i]) + "." }; }
        return { ok: false, say: slipOf(t, a[2].v) || other(t, a[2]) };
    }
    if (!hit[0]) return { ok: false, bad: 0, say: Math.abs(a[0].v - w[1]) < 1e-9 ? "The longest side is the one across from the right angle: the slanted one. Which one is that here?" : "Which side is the slanted one? That is the longest side." };
    if (!hit[1]) return { ok: false, bad: 1, say: "Side to side isn't " + num(a[1].v) + ". Read where you stand again." }; return { ok: false, say: slipOf(t, a[2].v) || other(t, a[2]) };
}
const other = (t, x) => (t.colX != null ? "From y = " + num(round(x.v, 1)) + " it isn't " + t.fly + " meters. Which side of the triangle are you looking for?" : t.fly ? "From there it isn't " + t.fly + " meters. Which side of the triangle are you looking for?" : "The ball flew " + num(round(x.v, 1)) + " meters, and that isn't where it was going.");

function judgeField(t, r) {
    const l = String(r).split(" ").map((p) => p.split(",").map(Number)); if (l.length !== t.to.length || l.some((p) => p.length !== 2 || !p.every(Number.isInteger))) return nudge("Send every runner first."); const at = l.map((p, i) => same(p, t.to[i])); if (at.every(Boolean)) return { ok: true, say: "", at };
    const L = t.names.map((n) => n + "′"), good = L.filter((_, i) => at[i]), all1 = t.slips.find(([f]) => l.every((p, i) => same(p, f(t.from[i])))); let say;
    if (all1) say = all1[1];
    else if (l.every((p, i) => same(p, t.from[i]))) say = "Nobody moved. Every runner is still where the play started.";
    else if (l.every((p) => t.to.some((q) => same(p, q))) && new Set(l.map(String)).size === l.length) say = "Those are the right spots, with the wrong runners on them. Each letter goes to its own prime.";
    else { const i = at.findIndex((x) => !x), s = t.slips.find(([f]) => same(l[i], f(t.from[i]))); say = (good.length ? comma(good) + (good.length > 1 ? " are" : " is") + " right. " : "") + L[i] + " is at " + pt(l[i]) + ". " + (s ? s[1] : "Work out " + t.names[i] + " " + pt(t.from[i]) + " again."); }
    return { ok: false, say, at };
}
/** r: what they typed ("5", "√41", "3,4,5") or where they sent the runners ("6,1 4,4 2,1"). */
export const judge = (t, r) => (t.g === "hoop" ? judgeHoop(t, r) : t.g === "field" ? judgeField(t, r) : USES3[t.g] ? judgeAim(t, r) : t.g === "bank" ? judgeBank(t, r) : USES4[t.g] ? judgeRead(t, r) : USES5[t.g] ? judgeScaled(t, r) : judgeMore(t, r));

/* ---------- a game ----------
   S: { g, ks, std, cl (their record on these standards), n: problems done, r: right the first time, st, best (in a row), tk: [kind, number], tr: tries used on this one, say: what was wrong with the first, back: a kind to bring back, set: how each one in this set of five went (2 first try, 1 second try, 0 shown), r32 }. */
export function fresh(o) {
    const cl = cleanCl(o.cl), S = { g: o.g, ks: o.ks.slice(), std: o.std.slice(), cl: {}, en: 0, n: 0, r: 0, st: 0, best: 0, tk: null, tr: 0, back: "", last: "", turn: 0, set: [], done: 0, r32: o.seed >>> 0 };
    for (const c of new Set(S.std)) if (cl[c]) S.cl[c] = cl[c]; next(S); return S;
}
const lvOf = (S, c) => (S.cl[c] || {}).lv || 1;
function next(S) {
    const o = { r: S.r32 }, stds = [...new Set(S.std)], c = stds[S.turn++ % stds.length]; let k = S.back; S.back = "";
    if (!k) { const mine = (x) => S.ks.filter((_, i) => S.std[i] === c && KINDS[S.ks[i]].lv === x); let lv = lvOf(S, c), l = mine(lv); while (!l.length && lv > 1) l = mine(--lv); if (!l.length) l = S.ks.slice(); const rest = l.filter((x) => x !== S.last); k = one(o, rest.length ? rest : l); }
    S.tk = [k, 1 + Math.floor(rnd(o) * 2e9)]; S.last = k; S.tr = 0; S.say = ""; S.r32 = o.r;
}
export const now = (S) => task(...S.tk);
/** -> { ok, say, nudge, at, first: it was their first try, shown: the answer is shown now, i: which of ks, lv, t: the problem } */
export function answer(S, r, day = "") {
    const t = now(S), v = judge(t, r), i = S.ks.indexOf(t.k), first = !S.tr, out = { ...v, first, shown: false, i, lv: t.lv, t }; if (v.nudge) return out; S.en++;
    if (first) { S.n++; const c = S.std[i]; S.cl[c] = climbStep(S.cl[c], t.lv, v.ok ? 1 : 0, day || "2026-01-01"); if (v.ok) { S.r++; S.st++; S.best = Math.max(S.best, S.st); } else S.st = 0; }
    if (!v.ok && first) { S.tr = 1; S.say = v.say; return out; }
    out.shown = !v.ok; S.set.push(v.ok ? (first ? 2 : 1) : 0); S.done = 1; if (!(v.ok && first) && KINDS[t.k].lv <= lvOf(S, S.std[i])) S.back = t.k; return out;
}
/** On to the next one, once they have seen how this one came out. A full set starts over. */
export function onward(S) { if (!S.done) return; S.done = 0; if (S.set.length >= SET) S.set = []; next(S); }
export const hide = (q) => q, show = (q) => q;   // js/soloPage.js asks every game for these; there is nothing to hide in a play a student builds
