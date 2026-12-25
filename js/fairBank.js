/* ==========================================
   Anchor Board — the math of Bank Shot at Castaway Greens, the fair's mini golf (Dec 25 2026, QUEUE 389): 8.22 and 8.23. Rules only, like js/parkMath.js, which takes it in: no page, no pictures, no
   network. tools/arena/bank.test.mjs plays every problem, and plays them as students who don't know the math.

   A crab sits in the way of the straight putt, so the ball has to come off a rail. Aim at the cup's mirror image over the rail and it goes in: the reflection keeps every length and angle, so the bent path
   is as long as the straight one. The point a student types is where the ball is sent, and it rolls by that alone. roll() works out where it ends; nothing is decided by comparing with an answer.
   The ball goes in for any point on the right line. Whole numbers only, and no point on the rail itself ever works, so finding the bounce by eye doesn't.
   The first miss says what their point IS, never what the right one is.

   A kind gives: say, how, want, slips [[a wrong answer, what it is]], boxes or box, and the hole, all of it in the grid's own numbers:
     hole [x0, y0, x1, y1]   the green                    rails [{ ax: "y" (it lies on y = v) or "x", v, a, b (from where to where) }]   what the ball bounces off. Every other edge is sand, and the ball stops there
     tee, cup, blocks [{ k: "crab" | "barrel", at, r }]   image: where to aim          over: which rails the image is over, in the order the ball meets them
     to       cart: where the cup is once it has slid     flag, who   put: where the friend aims. The rail isn't there yet; line: "y" or "x"
     look [x0, y0, x1, y1]   what of the grid the picture must show
========================================== */
import { rnd } from "./arenaCore.js?v=8";
import { num, plain } from "./parkMore.js?v=5";
const ri = (o, a, b) => a + Math.floor(rnd(o) * (b - a + 1)), one = (o, l) => l[Math.floor(rnd(o) * l.length)], coin = (o, p = 0.5) => rnd(o) < p, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), same = (a, b) => a[0] === b[0] && a[1] === b[1];
const pt = ([x, y]) => "(" + num(x) + ", " + num(y) + ")", SQ = (n) => n + (n === 1 ? " square" : " squares"), nudge = (say) => ({ ok: false, nudge: true, say }), PALS = ["Kai", "Mina", "Omar", "Theo", "Ana", "Ivy", "Leo", "Nia"];
const signed = (v, n) => v + (n < 0 ? " − " + -n : " + " + n), rule = (a, b) => "(x, y) → (" + signed("x", a) + ", " + signed("y", b) + ")";

/* ---------- the green ---------- */
export const DROP = 0.2, CRAB = 0.58, BARREL = 0.4;   // how near the ball passes and still drops; how far the crab and a barrel reach. In squares
const I = { y: 1, x: 0 }, name = (r) => r.ax + " = " + num(r.v);
/** A point's mirror image over the line a rail lies on. */
export const flip = (p, r) => (r.ax === "y" ? [p[0], 2 * r.v - p[1]] : [2 * r.v - p[0], p[1]]);
/** Where along a straight way from a toward unit d it comes nearest c, and how near. */
const pass = (a, d, c) => { const s = (c[0] - a[0]) * d[0] + (c[1] - a[1]) * d[1]; return [s, Math.hypot(a[0] + d[0] * s - c[0], a[1] + d[1] * s - c[1])]; };
/**
 * The putt: from the tee straight at aim, off the rails, until it drops, runs into something, or reaches the sand. -> { pts: every turn of its way, hits: which rails, in order, end: "cup" | "crab" | "barrel" | "sand" }
 * rails: other than the hole's own (put: where they laid it).
 */
export function roll(t, aim, rails = t.rails) {
    const [x0, y0, x1, y1] = t.hole, cup = t.to || t.cup, pts = [t.tee.slice()], hits = [], L = far(t.tee, aim); let p = t.tee, d = [(aim[0] - p[0]) / L, (aim[1] - p[1]) / L], off = -1;
    for (let n = 0; n < 6; n++) {
        let s = 1e9, end = "", rail = -1; const see = (v, k, i = -1) => { if (v > 1e-7 && v < s - 1e-9) { s = v; end = k; rail = i; } };
        rails.forEach((r, i) => { const j = I[r.ax]; if (i === off || Math.abs(d[j]) < 1e-9) return; const v = (r.v - p[j]) / d[j], q = p[1 - j] + d[1 - j] * v; if (q >= r.a - 1e-9 && q <= r.b + 1e-9) see(v, "rail", i); });
        for (const [j, v] of [[0, x0], [0, x1], [1, y0], [1, y1]]) if (Math.abs(d[j]) > 1e-9 && !rails.some((r) => I[r.ax] === j && r.v === v)) see((v - p[j]) / d[j], "sand");
        for (const b of t.blocks) { const [m, w] = pass(p, d, b.at); if (w < b.r) see(m - Math.sqrt(b.r * b.r - w * w), b.k); }
        const [m, w] = pass(p, d, cup); if (m > 0 && m <= s && w <= DROP + 1e-9) { pts.push(cup.slice()); return { pts, hits, end: "cup" }; }
        if (s > 1e8) return { pts, hits, end: "sand" }; p = [p[0] + d[0] * s, p[1] + d[1] * s]; pts.push(p); if (end !== "rail") return { pts, hits, end };
        hits.push(rail); off = rail; d = d.slice(); d[I[rails[rail].ax]] *= -1;
    }
    return { pts, hits, end: "sand" };
}
/** How near the straight way from a to b passes c. */
const clear = (a, b, c) => { const L = far(a, b) || 1, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], [s] = pass(a, d, c), u = Math.max(0, Math.min(L, s)); return Math.hypot(a[0] + d[0] * u - c[0], a[1] + d[1] * u - c[1]); };
const along = (pts, c) => pts.slice(1).reduce((m, q, i) => Math.min(m, clear(pts[i], q, c)), 1e9);

/* ---------- laying a hole out ---------- */
/** A green w by h with rails on these sides ("far" is the top of the picture), its lower left corner at x0, y0. */
const railOn = (side, [x0, y0, x1, y1]) => (side === "far" ? { ax: "y", v: y1, a: x0, b: x1 } : side === "near" ? { ax: "y", v: y0, a: x0, b: x1 } : side === "right" ? { ax: "x", v: x1, a: y0, b: y1 } : { ax: "x", v: x0, a: y0, b: y1 });
/** Every aim with whole numbers that is in the picture. */
const aims = (t) => { const l = []; for (let x = t.look[0]; x <= t.look[2]; x++) for (let y = t.look[1]; y <= t.look[3]; y++) if (!same([x, y], t.tee)) l.push([x, y]); return l; };
/**
 * Puts what blocks the way on the green: the crab on the straight putt, and a barrel on each way in that uses fewer rails than it should. Null when there is no room for them.
 */
function guard(o, t) {
    const right = roll(t, t.image); if (right.end !== "cup" || right.hits.length !== t.rails.length) return null; const cup = t.to || t.cup, ways = [[t.tee, cup]]; if (t.rails.length > 1) for (const r of t.rails) { const w = roll(t, flip(cup, r)); if (w.end === "cup") ways.push(w.pts); }
    for (const w of ways) {
        const k = w === ways[0] ? "crab" : "barrel", r = k === "crab" ? CRAB : BARREL, got = []; if (t.blocks.some((b) => along(w, b.at) < b.r - DROP - 0.05)) continue;   // what stands there already is in this way too
        for (let i = 1; i < w.length; i++) for (let u = 0.12; u < 0.9; u += 0.04) { const c = [w[i - 1][0] + (w[i][0] - w[i - 1][0]) * u, w[i - 1][1] + (w[i][1] - w[i - 1][1]) * u], room = Math.min(along(right.pts, c) - r - 0.28, far(c, t.tee) - r - 0.42, far(c, cup) - r - 0.42, far(c, t.cup) - r - 0.42, ...t.blocks.map((b) => far(c, b.at) - r - b.r - 0.1), c[0] - t.hole[0] - r + 0.05, t.hole[2] - c[0] - r + 0.05, c[1] - t.hole[1] - r + 0.05, t.hole[3] - c[1] - r + 0.05); if (room > 0) got.push([room + 0.2 * rnd(o), c]); }
        if (!got.length) return null; got.sort((a, b) => b[0] - a[0]); t.blocks.push({ k, at: got[0][1].map((v) => Math.round(v * 100) / 100), r });
    }
    return t;
}
/** How far from the cup the ball passes when they are off by x and y. */
const miss = (t, x, y) => { const q = [t.image[0] + x, t.image[1] + y], e = far(t.tee, q) || 1; return pass(t.tee, [(q[0] - t.tee[0]) / e, (q[1] - t.tee[1]) / e], t.image)[1]; };
/** A square off is plainly off, most of all when the squares to the rail were counted wrong. */
const plainly = (t) => [1, -1].every((e) => miss(t, e, 0) >= 0.34 && miss(t, 0, e) >= 0.34 && miss(t, e, e) >= DROP + 0.06 && miss(t, e, -e) >= DROP + 0.06 && t.rails.every((r) => (r.ax === "y" ? miss(t, 0, e) : miss(t, e, 0)) >= 0.44));
/** Is it a fair hole? The right putt goes in, off every rail in order and never in a corner, and no other way in is any use: not off the wrong rails, not a square off, and not by naming a spot on the rail. */
function fair(t) {
    const R = roll(t, t.image); if (R.end !== "cup" || R.hits.length !== t.rails.length || !t.rails.every((r, i) => R.hits[i] === i)) return false; const cup = t.to || t.cup; if (roll(t, cup).end !== "crab") return false;
    for (let i = 1; i < R.pts.length - 1; i++) { const r = t.rails[R.hits[i - 1]], q = R.pts[i][1 - I[r.ax]]; if (q < r.a + 0.7 || q > r.b - 0.7) return false; }
    const goals = [cup, t.image, ...(t.rails.length > 1 ? t.rails.map((r) => flip(cup, r)) : [])]; let wins = 0; for (const q of aims(t)) {
        const L = far(t.tee, q), d = [(q[0] - t.tee[0]) / L, (q[1] - t.tee[1]) / L]; if (!goals.some((g) => { const [m, w] = pass(t.tee, d, g); return m > 0 && w <= DROP + 0.01; })) continue; const w = roll(t, q); if (w.end !== "cup") continue;   // the ball gets to the cup only by a line through it or one of its images
        if (++wins > 3 || w.hits.length !== t.rails.length || Math.max(Math.abs(q[0] - t.image[0]), Math.abs(q[1] - t.image[1])) === 1 || t.rails.some((r) => q[I[r.ax]] === r.v)) return false;
    }
    return true;
}
/** What the picture shows: the green, where to aim, and a square round them. */
const seen = (h, more) => [Math.min(h[0], ...more.map((p) => p[0])) - 1, Math.min(h[1], ...more.map((p) => p[1])) - 1, Math.max(h[2], ...more.map((p) => p[0])) + 1, Math.max(h[3], ...more.map((p) => p[1])) + 1];
const moveBy = (p, a, b) => [p[0] + a, p[1] + b], shift = (t, a, b) => { const P = (p) => moveBy(p, a, b), B = (h) => [h[0] + a, h[1] + b, h[2] + a, h[3] + b], o = { ...t, hole: B(t.hole), look: B(t.look), tee: P(t.tee), cup: P(t.cup), image: P(t.image), rails: t.rails.map((r) => (r.ax === "y" ? { ...r, v: r.v + b, a: r.a + a, b: r.b + a } : { ...r, v: r.v + a, a: r.a + b, b: r.b + b })), blocks: t.blocks.map((q) => ({ ...q, at: P(q.at).map((v) => Math.round(v * 100) / 100) })) }; if (t.to) o.to = P(t.to); if (t.flag) o.flag = P(t.flag); return o; };
/** A hole with one rail, or two, before its numbers are moved. sides: where the rails are, in the order the ball meets them. slide: [a, b] or null: the cup's own move. d: how far the cup is from the rail; with two rails, up to 4 from each. */
function lay(o, sides, { slide = null, d = 0 } = {}) {
    const wide = sides.some((s) => s === "left" || s === "right"), tall = sides.some((s) => s === "far" || s === "near"), w = wide ? ri(o, Math.max(6, d + 2), 9) : ri(o, 7, 10), h = tall ? (wide ? ri(o, 5, 7) : ri(o, Math.max(4, d + 1), 7)) : ri(o, 5, 8), hole = [0, 0, w, h], rails = sides.map((s) => railOn(s, hole)), tee = [ri(o, 1, w - 1), ri(o, 1, h - 1)], cup = [ri(o, 1, w - 1), ri(o, 1, h - 1)], to = slide ? moveBy(cup, ...slide) : null, C = to || cup;
    if (to && (to[0] < 1 || to[1] < 1 || to[0] > w - 1 || to[1] > h - 1 || far(to, tee) < 1.5 || far(cup, tee) < 1.5)) return null; const off = (p, r) => Math.abs(p[I[r.ax]] - r.v); if (rails.some((r) => (d ? off(C, r) !== d : off(C, r) > 4) || off(C, r) === off(tee, r))) return null;   // as far from the rail as the ball is: halfway along it would do
    const image = rails.reduce((p, r) => flip(p, r), C), t = { hole, rails, tee, cup, blocks: [], image, over: rails.map(name), look: seen(hole, [image]) }; if (to) t.to = to; return far(tee, image) > 5 && far(tee, C) >= 3.4 && plainly(t) && guard(o, t) && fair(t) ? t : null;
}
/** Picks where the rail is first, and how far the cup is from it, so that no side and no distance comes up more than the others, and then tries until a hole like that can be played. */
const aside = (o, sides, f, n = 900) => { const s = one(o, sides); for (let j = 0; j < 6; j++) { const d = ri(o, 1, 5); for (let i = 0; i < n; i++) { const x = f(s, d); if (x) return x; } } return null; };   // no hole fits that distance: another one, on the same side

/* ---------- the words ---------- */
/** Which side of a rail, in words: [where the cup is, where past it is]. */
const SIDE = { far: ["below", "above"], near: ["above", "below"], right: ["to the left of", "to the right of"], left: ["to the right of", "to the left of"] };
const sideOf = (r, p) => (r.ax === "y" ? (p[1] < r.v ? "below" : "above") : p[0] < r.v ? "to the left of" : "to the right of");
/** The line a rail lies on: "the x-axis", or "y = 5". */
const LINE = (r) => (r.v === 0 ? (r.ax === "y" ? "the x-axis" : "the y-axis") : name(r));
const how1 = (C, r, im) => { const d = Math.abs(C[I[r.ax]] - r.v), a = sideOf(r, C), b = sideOf(r, im); return "The cup is " + SQ(d) + " " + a + " " + LINE(r) + ", so its mirror image is " + SQ(d) + " " + b + " it."; };
const keeps = (r) => (r.ax === "y" ? "The x stays the same" : "The y stays the same");
/** The slips anyone can make over one rail. C: the cup, where it is when the ball gets there. */
function slips1(t, r) {
    const C = t.to || t.cup, cup = t.to ? "where the cup stops" : "the cup", apart = t.to ? " is how many squares there are from where the cup stops to the rail." : " is how many squares the cup is from the rail.", j = I[r.ax], b = r.v, d = Math.abs(C[j] - b), put = (v) => (j ? [C[0], v] : [v, C[1]]), im = flip(C, r), other = j ? "x" : "y", l = [
        [C, (t.to ? "That is where the cup stops." : "That is the cup itself.") + " The crab is in the way of a straight putt."],
        [put(b), "That spot is on the rail, straight across from " + cup + ". The mirror image is past the rail."],
        [put(b + C[j]), "That adds " + num(b) + " and " + num(C[j]) + ". Count the squares from " + cup + " to the rail."], [put(Math.abs(b - C[j])), num(d) + apart + " It isn't a place on the grid."], [put(-Math.abs(b - C[j])), num(d) + apart + " It isn't a place on the grid."], [put(2 * b), "That doubles " + num(b) + ". It leaves out where the cup " + (t.to ? "stops." : "is.")],
        [[C[0], -C[1]], "That is the mirror image over the x-axis. The rail is on " + LINE(r) + "."], [[-C[0], C[1]], "That is the mirror image over the y-axis. The rail is on " + LINE(r) + "."], [[-C[0], -C[1]], "That changes both signs. A mirror image over one line doesn't."],
        [j ? [2 * b - C[0], C[1]] : [C[0], 2 * b - C[1]], "That is the mirror image over " + other + " = " + num(b) + ". The rail is on " + LINE(r) + "."],
        [[C[1], C[0]], t.to ? "That trades the x and y of where the cup stops." : "That trades the cup's x and y."], [[im[1], im[0]], "That is " + num(im[1]) + " for x and " + num(im[0]) + " for y. x is across, and y is up and down."],
        [flip(t.tee, r), "That is the ball's mirror image. Which one do you want the ball to go to?"],
    ];
    return l;
}
/** Anything else, over one rail: what it is, by counting. */
function near1(t, r, q) {
    const C = t.to || t.cup, j = I[r.ax], n = Math.abs(q[j] - r.v), rail = t.rails.length > 1 ? LINE(r) : "the rail"; if (q[1 - j] !== C[1 - j]) return pt(q) + " isn't straight across the rail from " + (t.to ? "where the cup stops." : "the cup."); const mine = Math.sign(q[j] - r.v) === Math.sign(C[j] - r.v);
    return mine ? pt(q) + " is on the cup's side of " + rail + ". A mirror image is on the other side." : pt(q) + " is " + SQ(n) + " past " + rail + ". How far is the cup from it" + (t.to ? ", once it stops?" : "?");
}
/** Only the slips that miss, each once. */
const tidy = (t, l) => { const got = new Set(); return l.filter(([p]) => { const k = p.map((v) => v + 0).join(); if (got.has(k) || same(p, t.image) || same(p, t.tee)) return false; got.add(k); return true; }).map(([p, s]) => [p.map((v) => v + 0), s]); };
/** A trick that comes out right teaches nothing: none of these may go in. */
const honest = (t) => t.slips.every(([p]) => roll(t, p).end !== "cup");
const AIM = [["x", "Aim x"], ["y", "Aim y"]], shot = (t, o) => { const x = { unit: "", go: "Putt", boxes: AIM, want: t.image.join(), ...t, ...o }; x.slips = tidy(x, x.slips); return honest(x) ? x : null; };
const OFF = ["The crab blocks the straight putt.", "The crab is in the way."];

const LV1 = ["far", "far", "right", "near", "left"], EVERY = ["far", "near", "right", "left"];
export const BANK = {
    count: { g: "bank", std: "8.22", also: "8.23", lv: 1, n: "Count to the rail", what: "A mirror image is as far past the line as the point is in front of it, straight across.", make: (o) => aside(o, LV1, (side, d) => {
        const t0 = lay(o, [side], { d }); if (!t0) return null; const t = shift(t0, 1 - t0.look[0] - ri(o, 0, 1), 1 - t0.look[1] - ri(o, 0, 1)), r = t.rails[0], im = t.image; if (r.v < 2 || t.cup.includes(0) || im.includes(0) || t.tee.includes(0)) return null;
        return shot(t, { say: "The rail is on the line " + name(r) + ". The cup is at " + pt(t.cup) + ". " + one(o, OFF) + " Aim at the cup's mirror image over the rail.", hint: "First, count the squares from the cup straight to the rail.", boxes: [["d", "Cup to rail"], ...AIM], want: [d, ...im].join(), d, slips: slips1(t, r), how: [how1(t.cup, r, im), keeps(r) + ": " + pt(t.cup) + " → " + pt(im) + "."] });
    }) },
    axis: { g: "bank", std: "8.23", also: "8.22", lv: 1, n: "Rail on an axis", what: "Know which coordinate changes sign in a reflection across an axis.", make: (o) => aside(o, EVERY, (side, d) => {
        const t0 = lay(o, [side], { d }); if (!t0) return null; const r0 = t0.rails[0], h = t0.hole, t = r0.ax === "y" ? shift(t0, -ri(o, 0, h[2]), -r0.v) : shift(t0, -r0.v, -ri(o, 0, h[3])), r = t.rails[0], ax = r.ax === "y" ? "x" : "y", [a, b] = t.cup; if (!a || !b || Math.abs(a) === Math.abs(b) || t.tee.includes(0)) return null;
        return shot(t, { say: "The rail is on the " + ax + "-axis. The cup is at " + pt(t.cup) + ". " + one(o, OFF) + " Aim at the cup's mirror image over the rail.", slips: slips1(t, r), how: ["Over the " + ax + "-axis, " + (ax === "x" ? "y changes sign and x stays the same." : "x changes sign and y stays the same."), pt(t.cup) + " → " + pt(t.image) + ", as far past the rail as the cup is in front of it."] });
    }) },
    rail: { g: "bank", std: "8.23", also: "8.22", lv: 2, n: "Any rail", what: "Reflect a point over a horizontal or vertical line that isn't an axis.", make: (o) => aside(o, EVERY, (side, d) => {
        const t0 = lay(o, [side], { d }); if (!t0) return null; const t = shift(t0, -ri(o, 0, t0.hole[2] + 1), -ri(o, 0, t0.hole[3] + 1)), r = t.rails[0]; if (!r.v || t.cup.every((v) => v > 0) || t.cup.includes(0) || t.tee.includes(0)) return null;
        return shot(t, { say: "The rail is on the line " + name(r) + ". The cup is at " + pt(t.cup) + ". " + one(o, OFF) + " Where do you aim so the ball comes off the rail and into the cup?", slips: slips1(t, r), how: [how1(t.cup, r, t.image), keeps(r) + ": " + pt(t.cup) + " → " + pt(t.image) + "."] });
    }) },
    put: { g: "bank", std: "8.22", also: "8.23", lv: 2, n: "Lay the rail", what: "Find the line of reflection that takes one point to another: halfway between them.", make: (o) => aside(o, EVERY, (side, d) => {
        const t0 = lay(o, [side], { d: Math.max(2, d) }); if (!t0) return null; const sh = coin(o, 0.45) ? [1 - t0.look[0], 1 - t0.look[1]] : [-ri(o, 0, t0.hole[2] + 1), -ri(o, 0, t0.hole[3] + 1)], t = shift(t0, ...sh), r = t.rails[0], j = I[r.ax], v = r.ax, who = one(o, PALS), c = t.cup[j], f = t.image[j], b = r.v; if (!b || !c || !f || t.cup.includes(0) || t.image.includes(0) || Math.abs(t.tee[j] - c) < 2) return null;   // the last: halfway from the ball to the flag is plainly another line
        const h = [Math.min(t.hole[0], t.image[0] - 1), Math.min(t.hole[1], t.image[1] - 1), Math.max(t.hole[2], t.image[0] + 1), Math.max(t.hole[3], t.image[1] + 1)], g = { ...t, hole: h, look: seen(h, []), flag: t.image, who, line: v, rails: [{ ...r, a: j ? h[0] : h[1], b: j ? h[2] : h[3] }] }, gap = Math.abs(c - f), at = v + " = ";
        const l = [[f, at + num(f) + " goes through " + who + "'s flag. The ball would never get back to the cup."], [c, at + num(c) + " goes right through the cup."], [gap, gap + " is how many squares apart the cup and the flag are. Which line is that?"], [-gap, gap + " is how many squares apart the cup and the flag are. Which line is that?"], [gap / 2, gap / 2 + " is how many squares the rail is from each of them. Which line is that?"], [-gap / 2, gap / 2 + " is how many squares the rail is from each of them. Which line is that?"], [c + f, "That adds " + num(c) + " and " + num(f) + "."], [t.cup[1 - j], num(t.cup[1 - j]) + " is the " + "xy"[1 - j] + " of the cup and the flag. The rail's line is " + at + "a number."], [(t.tee[j] + f) / 2, at + num((t.tee[j] + f) / 2) + " is halfway between the ball and the flag. The mirror image is the cup's, not the ball's."], [t.tee[j], at + num(t.tee[j]) + " goes through the ball."]];
        if (l.some(([x]) => x === b)) return null; const got = new Set(), slips = l.filter(([x]) => Number.isInteger(x) && x !== b && !got.has(x) && got.add(x)); if (slips.some(([x]) => roll(g, g.flag, laid(g, x)).end === "cup")) return null;
        return { ...g, unit: "", go: "Putt", box: v + " =", want: String(b), say: who + " putts straight at the flag at " + pt(g.flag) + ". Lay the rail so the ball comes off it and into the cup at " + pt(g.cup) + ". Which line does the rail go on?", slips, how: ["The flag is the cup's mirror image, so the rail is halfway between them: " + SQ(gap / 2) + " from each.", "From " + num(c) + " to " + num(f) + " is " + SQ(gap) + ", and halfway is " + at + num(b) + "."] };
    }) },
    both: { g: "bank", std: "8.22", also: "8.23", lv: 3, n: "Two rails", what: "Carry out two reflections in a row.", make: (o) => aside(o, [["far", "right"], ["far", "left"], ["near", "right"], ["near", "left"]], (two) => {
        const t0 = lay(o, coin(o) ? two : two.slice().reverse()); if (!t0) return null; const t = shift(t0, -ri(o, -2, t0.hole[2]), -ri(o, -2, t0.hole[3])), [a, b] = t.rails, C = t.cup, m = flip(C, a), one2 = flip(C, b), im = t.image, ax = t.rails.find((r) => r.ax === "x"), ay = t.rails.find((r) => r.ax === "y"); if ((!a.v && !b.v) || C.includes(0) || t.tee.includes(0)) return null;
        const l = [[m, "That is the mirror image over " + LINE(a) + " only. The ball comes off two rails."], [one2, "That is the mirror image over " + LINE(b) + " only. The ball comes off two rails."], [[-C[0], -C[1]], "That changes both signs. That works only when both rails are on the axes."], [[ax.v + C[0], ay.v + C[1]], "That adds the rails' numbers to the cup's. Count how far the cup is from each rail."], [[ax.v, ay.v], "That is the corner where the two rails meet."], [[2 * ay.v - C[0], 2 * ax.v - C[1]], "That uses the two rails for each other. A rail on " + name(ax) + " changes x."], [[im[1], im[0]], "That is " + num(im[1]) + " for x and " + num(im[0]) + " for y. x is across, and y is up and down."], [C, "That is the cup itself. The crab is in the way of a straight putt."], [flip(flip(t.tee, a), b), "That is the ball's own image. Which one do you want the ball to go to?"], [[C[1], C[0]], "That trades the cup's x and y."]];
        return shot(t, { say: "Bank the ball off two rails: first " + LINE(a) + ", then " + LINE(b) + ". The cup is at " + pt(C) + ". Where do you aim?", hint: t.blocks.length > 1 ? "The ways in off only one rail are blocked." : "", slips: l, how: ["Over " + LINE(a) + ": " + pt(C) + " → " + pt(m) + ". Then over " + LINE(b) + ": " + pt(m) + " → " + pt(im) + ".", "Each time, the image is as far past the line as the point is in front of it."], via: m });
    }) },
    cart: { g: "bank", std: "8.23", also: "8.22", lv: 3, n: "The cup moves", what: "Carry out a translation, then a reflection, in that order.", make: (o) => aside(o, EVERY, (side, d) => {
        const a = one(o, [-4, -3, -2, 2, 3, 4]), b = one(o, [-3, -2, -1, 1, 2, 3]); if (Math.abs(a) === Math.abs(b)) return null; const t0 = lay(o, [side], { slide: [a, b], d }); if (!t0) return null; const t = shift(t0, -ri(o, -2, t0.hole[2]), -ri(o, -2, t0.hole[3])), r = t.rails[0], C = t.cup, im = t.image; if (C.includes(0) || t.tee.includes(0)) return null;
        const l = [[flip(C, r), "That is the mirror image of where the cup is now. By the time the ball gets there, the cup has slid."], [moveBy(flip(C, r), a, b), "That slides the mirror image. The cup slides first, and then you reflect."], [flip(moveBy(C, -a, -b), r), "That slides the cup the opposite way."], [flip(moveBy(C, b, a), r), "That uses the two numbers for each other. Which one goes with x?"], [flip(moveBy(C, a, 0), r), "That slides the cup by x only. The rule changes y too."], [flip(moveBy(C, 0, b), r), "That slides the cup by y only. The rule changes x too."], [C, "That is where the cup is now. By the time the ball gets there, the cup has slid."], ...slips1(t, r)];
        return shot(t, { say: "The cup is on a cart at " + pt(C) + ". When you putt, it slides by the rule " + rule(a, b) + " and stops. Bank the ball off the rail on " + LINE(r) + " and into the cup. Where do you aim?", slide: [a, b], slips: l, how: ["The cup slides first: " + pt(C) + " → " + pt(t.to) + ".", "Then reflect over " + LINE(r) + ": " + pt(t.to) + " → " + pt(im) + "."] });
    }) },
};
export const FAIR4 = { bank: ["8.23", "8.22"] };
const inLine = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) === (b[1] - a[1]) * (c[0] - a[0]);
/** put: the rail, laid where they said. */
export const laid = (t, v) => [{ ...t.rails[0], v }];

/* ---------- reading an answer ---------- */
/** What they typed, as numbers. null: that box is empty. */
export const typedBank = (l) => l.map((x) => { const v = plain(x); return v == null || !Number.isInteger(v) ? null : v; });
/** r: "10,7" where they aim, "2,10,7" with the squares counted first, or "5": where the rail goes. */
export function judgeBank(t, r) {
    const a = typedBank(String(r).split(",")), n = t.boxes ? t.boxes.length : 1; if (a.length !== n || a.some((v) => v == null)) return nudge(n > 2 ? "Fill in all three first." : n > 1 ? "Fill in both numbers first." : "Type a number first.");
    if (t.k === "put") {
        const v = a[0], j = I[t.line], lo = t.hole[j], hi = t.hole[j + 2]; if (v < lo || v > hi) return nudge("The rail has to be on the green, from " + t.line + " = " + num(lo) + " to " + t.line + " = " + num(hi) + "."); if (roll(t, t.flag, laid(t, v)).end === "cup") return { ok: true, say: "" };
        const x = t.slips.find(([w]) => w === v), c = Math.abs(v - t.cup[j]), f = Math.abs(v - t.flag[j]); return { ok: false, say: x ? x[1] : t.line + " = " + num(v) + " is " + SQ(c) + " from the cup and " + SQ(f) + " from the flag." };
    }
    const q = a.slice(-2), wrong = n > 2 && a[0] !== t.d, all = n > 2 ? [1, 2] : [0, 1]; if (n > 2 && a[0] < 0) return nudge("How many squares? A count is never negative."); if (same(q, t.tee)) return nudge("That is where the ball is. Which point do you aim it at?");
    if (roll(t, q).end === "cup") return wrong ? nudge("Your aim works. Count the squares from the cup to the rail again.") : { ok: true, say: "", ...(same(q, t.image) ? {} : { note: "You aimed at " + pt(q) + ". " + (inLine(t.tee, q, t.image) ? "It is on the same line as the mirror image, so the putt goes in." : "That isn't the mirror image, but it is close enough to the line that the ball still drops.") }) };
    if (wrong) { const r1 = t.rails[0], j = I[r1.ax]; return { ok: false, redo: [0, 1, 2], say: "The cup isn't " + SQ(a[0]) + " from the rail. The cup's " + r1.ax + " is " + num(t.cup[j]) + ", and the rail is on " + name(r1) + "." }; }
    const x = t.slips.find(([p]) => same(p, q)); if (x) return { ok: false, redo: all, say: x[1] }; if (t.rails.length < 2) return { ok: false, redo: all, say: near1(t, t.rails[0], q) };
    const off = t.rails.find((r1) => q[I[r1.ax]] !== t.image[I[r1.ax]]), j = I[off.ax], past = Math.sign(q[j] - off.v) !== Math.sign(t.cup[j] - off.v) && q[j] !== off.v; return { ok: false, redo: all, say: past ? "Your " + off.ax + " is " + SQ(Math.abs(q[j] - off.v)) + " past " + LINE(off) + ". How far is the cup from that rail?" : "Your " + off.ax + " isn't past " + LINE(off) + ". The image is on the other side of both rails." };
}
