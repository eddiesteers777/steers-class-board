/* ==========================================
   Anchor Board — Fresh numbers with pictures, Phase 7B (Dec 4, 2026): 7.21, 8.22–8.25.
   Same shape and rules as js/freshPics.js (it gathers these): the same template and seed build the same problem; four
   choices whose wrong ones come from real mistakes. Tests: tools/fresh/pics.test.mjs with tools/fresh/solve-pics8t.mjs
   (every answer worked out again from the picture alone).
   Angle pictures ([[angle]]) are drawn to size: an arc labeled 52° spans 52°. Shapes on a grid ([[graph]] poly) sit on
   whole-number points inside −5..5, and an image never overlaps its pre-image. 8.25.p05 is the exception: its triangle
   is drawn so the interior angles match the labeled whole numbers, which integer grid corners cannot do.
========================================== */
import { F, frac, choices } from "./freshCore.js?v=2";

/* Point lists like [[1,2],[3,4]] would put "]]" inside the token, and some pages find a token's end by the first "]]":
   a space between closing brackets keeps the JSON the same and the first "]]" at the real end. */
const tok = (type, spec) => "[[" + type + " " + JSON.stringify(spec).replace(/\](?=\])/g, "] ") + "]]";
const S = (n) => frac(F(n));
const Sf = (n, d) => frac(F(n, d));
const deg = (n) => n + "°";
const pt = ([x, y]) => "(" + S(x) + ", " + S(y) + ")";
const isWhole = (n, d) => d !== 0 && n % d === 0;
/** x = …, a fraction when the mistake does not come out whole (null if it is not a number, or not positive). */
const xIs = (n, d) => (d === 0 || n / d <= 0 ? null : "x = " + Sf(n, d));   // a zero or negative x is no one's real answer for an angle

/* ---------- angle labels: x°, 3x°, (2x + 10)° ---------- */
function ex(m, c, unit = "°") {
    const core = (m === 1 ? "" : m) + "x";
    if (c === 0) return core + unit;
    return "(" + core + (c < 0 ? " − " : " + ") + Math.abs(c) + ")" + unit;
}

/** Would two arc labels overlap? The same placement js/figures.js uses (radius by the angle's size, label past the arc),
 *  with each label about 7.6 px a character wide and 15 px tall on the 220 × 160 picture. */
function crowded(arcs) {
    const box = arcs.filter((a) => a.t).map((a) => {
        const span = (((a.b - a.a) % 360) + 360) % 360, r = span < 40 ? 30 : 20, lr = r + (span < 40 ? 16 : 13), m = ((a.a + span / 2) * Math.PI) / 180;
        return [lr * Math.cos(m), -lr * Math.sin(m), 7.6 * a.t.length / 2 + 2, 9];
    });
    for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) if (Math.abs(box[i][0] - box[j][0]) < box[i][2] + box[j][2] && Math.abs(box[i][1] - box[j][1]) < box[i][3] + box[j][3]) return true;
    return false;
}

/* ---------- shapes on a grid ---------- */
const PRE = ["P", "Q", "R", "S"], IMG = PRE.map((v) => v + "′");
const bbox = (pts) => [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
const inGrid = (pts) => pts.every(([x, y]) => Math.abs(x) <= 5 && Math.abs(y) <= 5);
/** Apart by at least two grid squares left-right or up-down, so the shapes never overlap and their corner letters never touch. */
const apart = (A, B) => { const a = bbox(A), b = bbox(B); return a[1] + 2 <= b[0] || b[1] + 2 <= a[0] || a[3] + 2 <= b[2] || b[3] + 2 <= a[2]; };
const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
/** A scalene triangle (no two sides equal, not thin; o.iso allows two equal sides) with corners in a w × h box from (0, 0). */
function tri(r, w = 3, h = 3, o = {}) {
    for (let k = 0; k < 40; k++) {
        const P = [[r.int(0, w), r.int(0, h)], [r.int(0, w), r.int(0, h)], [r.int(0, w), r.int(0, h)]];
        if (o.flat) { P[1][1] = P[0][1]; if (P[1][0] === P[0][0]) continue; if (Math.abs(P[1][0] - P[0][0]) < 2) continue; }
        const A2 = Math.abs(cross(P[0], P[1], P[2])); if (A2 < 3) continue;
        const s = [d2(P[0], P[1]), d2(P[1], P[2]), d2(P[2], P[0])]; if (new Set(s).size < (o.iso ? 2 : 3)) continue;   // iso: two equal sides allowed (the letters still say which corners match)
        const bb = bbox(P); if (bb[1] - bb[0] < Math.min(2, w) || bb[3] - bb[2] < Math.min(2, h)) continue;
        return P.map(([x, y]) => [x - bb[0], y - bb[2]]);
    }
    return null;
}
/** A convex quadrilateral with no symmetry, corners in a 3 × 3 box. */
function quad(r) {
    for (let k = 0; k < 60; k++) {
        const P = []; for (let i = 0; i < 4; i++) P.push([r.int(0, 3), r.int(0, 3)]);
        const cx = P.reduce((a, p) => a + p[0], 0) / 4, cy = P.reduce((a, p) => a + p[1], 0) / 4;
        P.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
        let ok = true; for (let i = 0; i < 4; i++) if (cross(P[i], P[(i + 1) % 4], P[(i + 2) % 4]) <= 0) ok = false;
        if (!ok) continue;
        const s = [0, 1, 2, 3].map((i) => d2(P[i], P[(i + 1) % 4])); if (new Set(s).size < 4) continue;   // all sides different: no symmetry
        const bb = bbox(P); return P.map(([x, y]) => [x - bb[0], y - bb[2]]);
    }
    return null;
}
/** Clear of the axes: no corner on an axis, and the shape's middle (where its name goes) not on one, so no letter sits on
 *  the axis numbers. */
const clear = (P) => { const cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length; return P.every(([x, y]) => x !== 0 && y !== 0) && Math.abs(cx) >= 0.75 && Math.abs(cy) >= 0.75; };
const move = (P, dx, dy) => P.map(([x, y]) => [x + dx, y + dy]);
/** Somewhere on the grid with every corner at least 1 from both axes' ends (−5..5), at random. */
function place(r, P, o = {}) {
    const bb = bbox(P), w = bb[1], h = bb[3];
    for (let k = 0; k < 30; k++) {
        const dx = r.int(-5, 5 - w), dy = r.int(-5, 5 - h), Q = move(P, dx, dy);
        if (!clear(Q)) continue;
        if (o.quad && !Q.every(([x, y]) => Math.sign(x) === o.quad[0] && Math.sign(y) === o.quad[1])) continue;
        return Q;
    }
    return null;
}

/* ---------- rigid motions (rotations about the origin) ---------- */
const MO = {
    rx: { f: ([x, y]) => [x, -y], long: "A reflection across the x-axis", short: "a reflection across the x-axis", cmd: "Reflect across the x-axis", did: "She reflected it across the x-axis", ask: "reflect A across the x-axis", rule: "(x, −y)", step: "reflected across the x-axis" },
    ry: { f: ([x, y]) => [-x, y], long: "A reflection across the y-axis", short: "a reflection across the y-axis", cmd: "Reflect across the y-axis", did: "She reflected it across the y-axis", ask: "reflect A across the y-axis", rule: "(−x, y)", step: "reflected across the y-axis" },
    cw: { f: ([x, y]) => [y, -x], long: "A rotation 90° clockwise about the origin", short: "a 90° clockwise rotation", cmd: "Rotate 90° clockwise", did: "She rotated it 90° clockwise", ask: "rotate A 90° clockwise about the origin", rule: "(y, −x)", step: "rotated 90° clockwise about the origin" },
    ccw: { f: ([x, y]) => [-y, x], long: "A rotation 90° counterclockwise about the origin", short: "a 90° counterclockwise rotation", cmd: "Rotate 90° counterclockwise", did: "She rotated it 90° counterclockwise", ask: "rotate A 90° counterclockwise about the origin", rule: "(−y, x)", step: "rotated 90° counterclockwise about the origin" },
    r180: { f: ([x, y]) => [-x, -y], long: "A rotation 180° about the origin", short: "a 180° rotation", cmd: "Rotate 180°", did: "She rotated it 180°", ask: "rotate A 180° about the origin", rule: "(−x, −y)", step: "rotated 180° about the origin" },
};
const U = (n) => Math.abs(n) + (Math.abs(n) === 1 ? " unit " : " units ");
const unitsLR = (a) => Math.abs(a) + " " + (a < 0 ? "left" : "right"), unitsUD = (b) => Math.abs(b) + " " + (b < 0 ? "down" : "up");
const plusN = (v, a) => v + (a < 0 ? " − " : " + ") + Math.abs(a);
/** A translation a right (left if negative) and b up (down if negative). Both are never 0. */
function TR(a, b) {
    return { f: ([x, y]) => [x + a, y + b], tr: [a, b],
        long: "A translation " + U(a) + (a < 0 ? "left" : "right") + " and " + U(b) + (b < 0 ? "down" : "up"),
        short: "a translation " + unitsLR(a) + ", " + unitsUD(b), cmd: "Translate " + unitsLR(a) + ", " + unitsUD(b),
        did: "She translated it " + unitsLR(a) + ", " + unitsUD(b), ask: "translate A " + unitsLR(a) + " and " + unitsUD(b),
        rule: "(" + plusN("x", a) + ", " + plusN("y", b) + ")", step: "translated " + U(a) + (a < 0 ? "left" : "right") + " and " + U(b) + (b < 0 ? "down" : "up") };
}
/** "Rotations are about the origin. " when a rotation is named in a choice, else nothing. */
const ROT = (ch) => (ch && ch.some((c) => /[Rr]otat/.test(c)) ? "Rotations are about the origin. " : "");
const RULE = (m) => "(x, y) → " + m.rule;
const same = (A, B) => A.length === B.length && A.every((p, i) => p[0] === B[i][0] && p[1] === B[i][1]);
const graphOf = (polys) => tok("graph", { x: [-6, 6], y: [-6, 6], size: 12, poly: polys });
const shapeA = (P, t = "A") => ({ pts: P, t, v: PRE.slice(0, P.length) });
const shapeB = (P, v) => ({ pts: P, t: "B", v: v || IMG.slice(0, P.length), dash: 1 });
/** A placed pre-image A and its image B = m(A), both on the grid and apart. */
function pair(r, m, P0, o = {}) {
    for (let k = 0; k < 30; k++) {
        const A = place(r, P0, o); if (!A) continue;
        const B = A.map(m.f); if (!inGrid(B) || !apart(A, B) || !clear(B)) continue;
        return [A, B];
    }
    return null;
}
const randTR = (r) => TR(r.signed(2, 6), r.signed(2, 6));

/* ---------- parallel lines cut by a transversal ---------- */
const QS = ["tl", "tr", "bl", "br"];
const PNAME = { corr: "Corresponding angles", ai: "Alternate interior angles", ae: "Alternate exterior angles", ssi: "Same-side interior angles", vert: "Vertical angles", lin: "A linear pair" };
const PAIRS = {
    corr: QS.map((q) => [[1, q], [2, q]]),
    ai: [[[1, "bl"], [2, "tr"]], [[1, "br"], [2, "tl"]]],
    ae: [[[1, "tl"], [2, "br"]], [[1, "tr"], [2, "bl"]]],
    ssi: [[[1, "bl"], [2, "tl"]], [[1, "br"], [2, "tr"]]],
    vert: [1, 2].flatMap((p) => [[[p, "tr"], [p, "bl"]], [[p, "tl"], [p, "br"]]]),
    lin: [1, 2].flatMap((p) => [[[p, "tr"], [p, "tl"]], [[p, "tl"], [p, "bl"]], [[p, "bl"], [p, "br"]], [[p, "br"], [p, "tr"]]]),
};
const EQUAL = { corr: true, ai: true, ae: true, vert: true, ssi: false, lin: false };
/** The angle at one of the four spots: tr and bl measure the tilt, tl and br its supplement. */
const meas = (tilt, q) => (q === "tr" || q === "bl" ? tilt : 180 - tilt);
const tiltOf = (r) => { for (;;) { const t = r.int(42, 138); if (Math.abs(t - 90) >= 14) return t; } };
const parTok = (tilt, at) => tok("angle", { par: tilt, at: at.map(([p, q, t]) => ({ p, q, t })) });
const orient = (r, pair) => (r.next() < 0.5 ? pair : [pair[1], pair[0]]);

export const TEMPLATES = [
    /* ===== 7.21: angle facts and equations ===== */
    { id: "7.21.p01", std: "7.21", lvl: 1, pic: "angle", name: "Supplementary angles on a line: find x",
        make(r) {
            const k = r.int(35, 145), x = 180 - k, left = r.next() < 0.5, a = left ? x : k;   // the arc from 0° is x or the known angle
            const arcs = [{ a: 0, b: a, t: left ? "x°" : deg(k) }, { a, b: 180, t: left ? deg(k) : "x°" }];
            const ans = "x = " + x;
            if (crowded(arcs)) return null;
            return { q: "The two angles make a straight line. Find x. " + tok("angle", { rays: [0, a, 180], arcs }), a: ans,
                ch: choices(r, ans, ["x = " + k /* thought the angles are equal */, "x = " + (360 - k) /* used a full turn, 360° */, Math.abs(90 - k) ? "x = " + Math.abs(90 - k) /* used 90° */ : null], ["x = " + (x + 10), "x = " + (x - 10)]),
                st: ["Angles that make a straight line add to 180°.", "Write x + " + k + " = 180, then subtract " + k + " from both sides."] };
        } },
    { id: "7.21.p02", std: "7.21", lvl: 1, pic: "angle", name: "Complementary angles in a right angle: find x",
        make(r) {
            const k = r.int(25, 65), x = 90 - k, low = r.next() < 0.5, o = r.int(0, 18) * 5, a = o + (low ? x : k);   // o: the whole corner turned, so it is not always square to the page
            const arcs = [{ a: o, b: o + 90, sq: 1 }, { a: o, b: a, t: low ? "x°" : deg(k) }, { a, b: o + 90, t: low ? deg(k) : "x°" }];
            const ans = "x = " + x;
            if (crowded(arcs)) return null;
            return { q: "The two angles make a right angle. Find x. " + tok("angle", { rays: [o, a, o + 90], arcs }), a: ans,
                ch: choices(r, ans, ["x = " + (180 - k) /* used 180° */, "x = " + k /* thought the angles are equal */, "x = " + (90 + k) /* added instead of subtracting */], ["x = " + (x + 5), "x = " + (x - 5)]),
                st: ["The square corner means 90°. The two angles add to 90°.", "Write x + " + k + " = 90 and solve."] };
        } },
    { id: "7.21.p03", std: "7.21", lvl: 1, pic: "angle", name: "Two crossing lines: vertical or adjacent angle",
        make(r) {
            const d1 = r.int(0, 35), k = r.int(45, 135), d2 = d1 + k, vert = r.next() < 0.5;
            if (Math.abs(k - 90) < 12) return null;
            const xArc = vert ? { a: d1 + 180, b: d2 + 180, t: "x°" } : { a: d2, b: d1 + 180, t: "x°" }, x = vert ? k : 180 - k;
            const ans = "x = " + x;
            if (crowded([{ a: d1, b: d2, t: deg(k) }, xArc])) return null;
            return { q: "Two lines cross. Find x. " + tok("angle", { lines: [d1, d2], arcs: [{ a: d1, b: d2, t: deg(k) }, xArc] }), a: ans,
                ch: choices(r, ans, ["x = " + (vert ? 180 - k : k) /* mixed up vertical and side-by-side angles */, "x = " + (360 - k) /* used a full turn */, "x = " + Math.abs(90 - k) /* used 90° */]),
                st: ["Angles straight across from each other (vertical angles) are equal.", "Angles side by side on a line add to 180°."] };
        } },
    { id: "7.21.p04", std: "7.21", lvl: 2, pic: "angle", name: "Crossing lines: write and solve an equation",
        make(r) {
            const d1 = r.int(0, 30), k = r.int(50, 130), d2 = d1 + k, vert = r.next() < 0.5;
            if (Math.abs(k - 90) < 12) return null;
            const target = vert ? k : 180 - k, m = r.int(2, 5), x = Math.floor(target / m) - r.int(2, 12); if (x < 4) return null;
            const c = target - m * x; if (c === 0 || Math.abs(c) > 40) return null;
            const xArc = vert ? { a: d1 + 180, b: d2 + 180, t: ex(m, c) } : { a: d2, b: d1 + 180, t: ex(m, c) };
            const ans = "x = " + x, other = vert ? 180 - k : k;
            if (crowded([{ a: d1, b: d2, t: deg(k) }, xArc])) return null;
            return { q: "Two lines cross. Find x. " + tok("angle", { lines: [d1, d2], arcs: [{ a: d1, b: d2, t: deg(k) }, xArc] }), a: ans,
                ch: choices(r, ans, [xIs(other - c, m) /* used the wrong angle fact */, "x = " + target /* gave the angle, not x */, xIs(target + c, m) /* added the constant instead of subtracting */], ["x = " + (x + 3), "x = " + (x - 3)]),
                st: [vert ? "The marked angles are vertical angles, so they are equal." : "The marked angles are side by side on a line, so they add to 180°.", vert ? "Write " + ex(m, c, "") + " = " + k + " and solve for x." : "Write " + ex(m, c, "") + " + " + k + " = 180 and solve for x."] };
        } },
    { id: "7.21.p05", std: "7.21", lvl: 2, pic: "angle", name: "Two expressions on a straight line: find x",
        make(r) {
            const x = r.int(10, 40), A1 = r.next() < 0.5 ? r.int(40, 58) : r.int(122, 140), A2 = 180 - A1;   // lopsided, so the two long labels sit at different heights
            const fit = (A) => [1, 2, 3, 4].filter((m) => Math.abs(A - m * x) <= 40), f1 = fit(A1), f2 = fit(A2); if (!f1.length || !f2.length) return null;
            const m1 = r.pick(f1), m2 = r.pick(f2);
            const c1 = A1 - m1 * x, c2 = A2 - m2 * x; if (Math.abs(c1) > 40 || Math.abs(c2) > 40 || (c1 === 0 && c2 === 0) || (m1 === m2 && c1 === c2)) return null;
            const ans = "x = " + x;
            if (crowded([{ a: 0, b: A1, t: ex(m1, c1) }, { a: A1, b: 180, t: ex(m2, c2) }])) return null;
            return { q: "The two angles make a straight line. Find x. " + tok("angle", { rays: [0, A1, 180], arcs: [{ a: 0, b: A1, t: ex(m1, c1) }, { a: A1, b: 180, t: ex(m2, c2) }] }), a: ans,
                ch: choices(r, ans, [m1 !== m2 ? xIs(c2 - c1, m1 - m2) /* set the two angles equal */ : null, xIs(90 - c1 - c2, m1 + m2) /* used 90° */, "x = " + A1 /* gave an angle, not x */], [xIs(360 - c1 - c2, m1 + m2), "x = " + (x + 5), "x = " + A2]),
                st: ["The two angles make a straight line, so they add to 180°.", "Write " + ex(m1, c1, "") + " + " + ex(m2, c2, "") + " = 180. Combine like terms, then solve."] };
        } },
    { id: "7.21.p06", std: "7.21", lvl: 3, pic: "angle", name: "Three angles on a line: find an angle's measure",
        make(r) {
            const x = r.int(30, 50), m = r.int(2, 3), A3 = r.int(Math.max(45, m * x - 30), Math.min(105, m * x + 30)), c = A3 - m * x, k = 180 - x - A3;
            if (c === 0 || k < 32 || k > 100 || A3 === k || A3 === x) return null;
            const order = r.shuffle([["x°", x], [deg(k), k], [ex(m, c), A3]]);
            const rays = [0, order[0][1], order[0][1] + order[1][1], 180];
            const arcs = order.map(([t], i) => ({ a: rays[i], b: rays[i + 1], t }));
            const ans = deg(A3);
            if (crowded(arcs)) return null;
            return { q: "The three angles make a straight line. What is the measure of the angle labeled " + ex(m, c) + "? " + tok("angle", { rays, arcs }), a: ans,
                ch: choices(r, ans, [deg(x) /* stopped at x */, deg(180 - k) /* both unknown angles together */, deg(m * x) /* left off the constant */], [deg(A3 + 10), deg(A3 - 10)]),
                st: ["All three angles add to 180°: x + " + k + " + " + ex(m, c, "") + " = 180.", "Solve for x first. Then put x into " + ex(m, c, "") + "."] };
        } },
    { id: "7.21.p07", std: "7.21", lvl: 2, pic: "angle", name: "Which equation finds x?",
        make(r) {
            const right = r.next() < 0.5, T = right ? 90 : 180, k = right ? r.int(25, 60) : r.int(40, 120), A = T - k, c = r.int(5, 25) * r.sign(), xv = A - c;
            if (xv < 5 || (right && A < 25) || A === k) return null;   // equal angles would make "x + c = k" right too
            const e = ex(1, c, ""), low = r.next() < 0.5, a = low ? A : k;
            const arcs = (right ? [{ a: 0, b: 90, sq: 1 }] : []).concat([{ a: 0, b: a, t: low ? ex(1, c) : deg(k) }, { a, b: T, t: low ? deg(k) : ex(1, c) }]);
            const eq = (t) => e + " + " + k + " = " + t, ans = eq(T);
            if (crowded(arcs)) return null;
            return { q: (right ? "The two angles make a right angle." : "The two angles make a straight line.") + " Which equation can be used to find x? " + tok("angle", { rays: [0, a, T], arcs }), a: ans,
                ch: choices(r, ans, [eq(right ? 180 : 90) /* mixed up 90° and 180° */, e + " = " + k /* thought the angles are equal */, eq(360) /* used a full turn */]),
                st: [right ? "The square corner means the two angles add to 90°." : "Angles that make a straight line add to 180°.", "Add the two angle labels and set the sum equal to that total."] };
        } },

    /* ===== 8.25: parallel lines cut by a transversal ===== */
    { id: "8.25.p01", std: "8.25", lvl: 1, pic: "angle", name: "Name the angle pair",
        make(r) {
            const kind = r.pick(["corr", "corr", "ai", "ae", "ssi", "vert"]), [A, B] = orient(r, r.pick(PAIRS[kind])), tilt = tiltOf(r);
            const ans = PNAME[kind], near = { corr: ["ai", "ae", "ssi"], ai: ["ae", "ssi", "corr"], ae: ["ai", "corr", "vert"], ssi: ["ai", "corr", "ae"], vert: ["corr", "ae", "ai"] }[kind];
            return { q: "Two parallel lines are cut by a transversal. How are angles a and b related? " + parTok(tilt, [[...A, "a"], [...B, "b"]]), a: ans,
                ch: choices(r, ans, near.map((k) => PNAME[k])),
                st: ["Interior means between the parallel lines. Exterior means outside them.", "Alternate means on opposite sides of the transversal. Corresponding means in the same spot at each crossing."] };
        } },
    { id: "8.25.p02", std: "8.25", lvl: 1, pic: "angle", name: "Find an angle from a given angle",
        make(r) {
            const kind = r.pick(["corr", "ai", "ae", "ssi", "vert", "lin"]), [A, B] = orient(r, r.pick(PAIRS[kind])), tilt = tiltOf(r);
            const v = meas(tilt, A[1]), b = meas(tilt, B[1]), ans = deg(b);
            return { q: "Two parallel lines are cut by a transversal. Angle a measures " + deg(v) + ". What is the measure of angle b? " + parTok(tilt, [[...A, "a"], [...B, "b"]]), a: ans,
                ch: choices(r, ans, [deg(180 - b) /* equal and supplementary mixed up */, deg(Math.abs(90 - v)) /* used 90° */, deg(360 - v) /* used a full turn */]),
                st: ["Corresponding, alternate interior, alternate exterior and vertical angles are equal.", "Same-side interior angles and a linear pair add to 180°."] };
        } },
    { id: "8.25.p03", std: "8.25", lvl: 2, pic: "angle", name: "Which other angle has the same measure?",
        make(r) {
            const tilt = tiltOf(r), all = [1, 2].flatMap((p) => QS.map((q) => [p, q])), A = r.pick(all), v = meas(tilt, A[1]);
            const rest = all.filter((s) => !(s[0] === A[0] && s[1] === A[1])), eqs = r.shuffle(rest.filter((s) => meas(tilt, s[1]) === v)), sup = r.shuffle(rest.filter((s) => meas(tilt, s[1]) !== v));
            const picks = r.shuffle([eqs[0], sup[0], sup[1], sup[2]]), L = ["b", "c", "d", "e"];
            const at = [[...A, "a"]].concat(picks.map((s, i) => [...s, L[i]])), ans = "Angle " + L[picks.indexOf(eqs[0])];
            return { q: "Two parallel lines are cut by a transversal. Angle a measures " + deg(v) + ". Which other angle also measures " + deg(v) + "? " + parTok(tilt, at), a: ans,
                ch: choices(r, ans, L.filter((l) => "Angle " + l !== ans).map((l) => "Angle " + l /* an angle that adds with a to 180° */)),
                st: ["At each crossing, the four angles come in two sizes: two equal small ones and two equal big ones.", "The same spot at the other crossing (corresponding angles) has the same measure."] };
        } },
    { id: "8.25.p04", std: "8.25", lvl: 2, pic: "angle", name: "Parallel lines: write and solve an equation",
        make(r) {
            const kind = r.pick(["corr", "ai", "ae", "ssi"]), [A, B] = orient(r, r.pick(PAIRS[kind])), tilt = tiltOf(r);
            const M1 = meas(tilt, A[1]), M2 = meas(tilt, B[1]), x = r.int(8, 30), m1 = r.int(1, 5), m2 = r.int(1, 5);
            if (EQUAL[kind] && m1 === m2) return null;
            const c1 = M1 - m1 * x, c2 = M2 - m2 * x; if (Math.abs(c1) > 60 || Math.abs(c2) > 60) return null;
            const ans = "x = " + x, wrongRel = EQUAL[kind] ? xIs(180 - c1 - c2, m1 + m2) : m1 !== m2 ? xIs(c2 - c1, m1 - m2) : null;
            return { q: "Two parallel lines are cut by a transversal. Find x. " + parTok(tilt, [[...A, ex(m1, c1)], [...B, ex(m2, c2)]]), a: ans,
                ch: choices(r, ans, [wrongRel /* equal and supplementary mixed up */, "x = " + M1 /* gave an angle, not x */, EQUAL[kind] && m1 !== m2 ? xIs(c2 + c1, m1 - m2) /* sign slip moving a constant */ : xIs(180 + c1 + c2, m1 + m2)], ["x = " + (x + 2), "x = " + (x - 2), "x = " + M2]),
                st: ["Name the pair first: " + PNAME[kind].toLowerCase() + (EQUAL[kind] ? " are equal." : " add to 180°."), EQUAL[kind] ? "Set the two expressions equal, then solve." : "Add the two expressions, set the sum equal to 180, then solve."] };
        } },
    { id: "8.25.p05", std: "8.25", lvl: 2, pic: "graph", name: "Angle sum of a triangle",
        make(r) {
            const a = r.int(28, 124), b = r.int(28, 124), c = 180 - a - b; if (c < 28 || c > 124) return null;
            const rad = Math.PI / 180, PR = Math.sin(b * rad) / Math.sin(c * rad);
            let pts = [[0, 0], [1, 0], [PR * Math.cos(a * rad), PR * Math.sin(a * rad)]];
            const rot = r.next() * Math.PI * 2, cs = Math.cos(rot), sn = Math.sin(rot);
            pts = pts.map(([x, y]) => [x * cs - y * sn, x * sn + y * cs]);
            let bb = bbox(pts); const w0 = bb[1] - bb[0], h0 = bb[3] - bb[2]; if (w0 < 1e-6 || h0 < 1e-6) return null;
            const scale = Math.min(7.2 / w0, 7.2 / h0);
            pts = pts.map(([x, y]) => [(x - bb[0]) * scale, (y - bb[2]) * scale]);
            bb = bbox(pts); const W = bb[1] - bb[0], H = bb[3] - bb[2], dxMin = -5, dxMax = 5 - W, dyMin = -5, dyMax = 5 - H;
            if (dxMax < dxMin || dyMax < dyMin) return null;
            const rnd = (n) => Math.round(n * 1000) / 1000;
            const ang = (o, p, q) => { const u = [p[0] - o[0], p[1] - o[1]], w = [q[0] - o[0], q[1] - o[1]]; return Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1]) / Math.hypot(...u) / Math.hypot(...w)))) * 180 / Math.PI; };
            let P = null;
            for (let k = 0; k < 30; k++) {
                const dx = dxMin + r.next() * (dxMax - dxMin), dy = dyMin + r.next() * (dyMax - dyMin);
                const Q = pts.map(([x, y]) => [rnd(x + dx), rnd(y + dy)]);
                const cx = Q.reduce((s, p) => s + p[0], 0) / 3, cy = Q.reduce((s, p) => s + p[1], 0) / 3;
                if (Q.some(([x, y]) => Math.abs(x) < 0.35 || Math.abs(y) < 0.35 || Math.abs(x) > 5 || Math.abs(y) > 5)) continue;
                if (Math.abs(cx) < 0.75 || Math.abs(cy) < 0.75) continue;
                const sides = [Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), Math.hypot(Q[2][0] - Q[1][0], Q[2][1] - Q[1][1]), Math.hypot(Q[0][0] - Q[2][0], Q[0][1] - Q[2][1])];
                if (Math.min(...sides) < 2.2) continue;
                const drawn = [ang(Q[0], Q[1], Q[2]), ang(Q[1], Q[2], Q[0]), ang(Q[2], Q[0], Q[1])];
                if (Math.abs(drawn[0] - a) > 0.03 || Math.abs(drawn[1] - b) > 0.03 || Math.abs(drawn[2] - c) > 0.03) continue;
                P = Q; break;
            }
            if (!P) return null;
            const ans = deg(c);
            return { q: "In triangle PQR, ∠P = " + deg(a) + " and ∠Q = " + deg(b) + ". What is ∠R? " + tok("graph", { x: [-6, 6], y: [-6, 6], size: 12, poly: [{ pts: P, v: ["P", "Q", "R"] }] }), a: ans,
                ch: choices(r, ans, [deg(360 - a - b) /* used 360°, a four-sided shape's total */, deg(a + b) /* added the two angles */, deg(180 - a) /* subtracted only one angle */], [deg(180 - b), deg(c + 10)]),
                st: ["The three angles of any triangle add to 180°.", "Add the two angles you know, then subtract from 180°."] };
        } },
    { id: "8.25.p06", std: "8.25", lvl: 3, pic: "angle", name: "The right measure and the right reason",
        make(r) {
            const kind = r.pick(["corr", "ai", "ae", "ssi"]), [A, B] = orient(r, r.pick(PAIRS[kind])), tilt = tiltOf(r);
            const v = meas(tilt, A[1]), b = meas(tilt, B[1]), say = (m, k) => deg(m) + ": they are " + PNAME[k].toLowerCase();
            const ans = say(b, kind), alias = EQUAL[kind] ? (kind === "corr" ? "ai" : kind === "ai" ? "ae" : "corr") : "lin", flip = EQUAL[kind] ? "ssi" : "ai";
            return { q: "Two parallel lines are cut by a transversal, and angle a = " + deg(v) + ". Which gives angle b and a correct reason? " + parTok(tilt, [[...A, "a"], [...B, "b"]]), a: ans,
                ch: choices(r, ans, [say(180 - b, flip) /* wrong pair name, so the wrong measure */, say(b, alias) /* right measure, wrong name */, say(180 - b, kind) /* right name, wrong rule for it */]),
                st: ["Find where a and b are: same crossing or different, between the lines or outside, same side of the transversal or not.", "Corresponding and alternate angles are equal. Same-side interior angles add to 180°."] };
        } },

    /* ===== 8.22: rigid motions ===== */
    { id: "8.22.p01", std: "8.22", lvl: 1, pic: "graph", name: "Which rigid motion maps A onto B?",
        make(r) {
            const key = r.pick(["rx", "ry", "cw", "ccw", "r180", "tr", "tr"]), m = key === "tr" ? randTR(r) : MO[key];
            const T = tri(r); if (!T) return null;
            const g = pair(r, m, T, { offAxes: true }); if (!g) return null;
            const [A, B] = g, sh = [B[0][0] - A[0][0], B[0][1] - A[0][1]], shift = sh[0] && sh[1] ? TR(sh[0], sh[1]).long : null;
            const W = { rx: [MO.ry.long, MO.r180.long, shift], ry: [MO.rx.long, MO.r180.long, shift], cw: [MO.ccw.long, MO.r180.long, MO.ry.long], ccw: [MO.cw.long, MO.r180.long, MO.rx.long], r180: [MO.rx.long, MO.ry.long, MO.cw.long],
                tr: m.tr ? [TR(-m.tr[0], m.tr[1]).long /* left and right mixed up */, TR(m.tr[0], -m.tr[1]).long /* up and down mixed up */, Math.abs(m.tr[0]) !== Math.abs(m.tr[1]) ? TR(m.tr[1], m.tr[0]).long /* the two numbers swapped */ : null] : [] }[key];
            const ans = m.long;
            return { q: "Which single rigid motion maps figure A onto figure B? " + graphOf([shapeA(A), shapeB(B)]), a: ans,
                ch: choices(r, ans, W, [MO.r180.long, MO.ry.long, MO.cw.long, MO.rx.long]),
                st: ["Follow one corner: where does P go? Then check Q and R.", "A flip (reflection) reverses the order of the letters around the shape; a turn or a slide keeps it."] };
        } },
    { id: "8.22.p02", std: "8.22", lvl: 1, pic: "graph", name: "Rigid motions keep side lengths",
        make(r) {
            const key = r.pick(["rx", "ry", "cw", "ccw", "r180", "tr"]), m = key === "tr" ? randTR(r) : MO[key];
            const T = tri(r, r.int(3, 4), 3, { flat: true }); if (!T) return null;
            const g = pair(r, m, T, { offAxes: true }); if (!g) return null;
            const [A, B] = g, k = Math.abs(A[1][0] - A[0][0]), u = (n) => n + (n === 1 ? " unit" : " units"), ans = u(k);
            const others = [Math.sqrt(d2(A[1], A[2])), Math.sqrt(d2(A[2], A[0]))].filter(Number.isInteger);
            return { q: "Figure B is the image of figure A after a rigid motion. How long is side P′Q′? " + graphOf([shapeA(A), shapeB(B)]), a: ans,
                ch: choices(r, ans, [u(k + 1) /* counted the grid points, not the spaces */, u(2 * k) /* thought the image grows */, others[0] ? u(others[0]) /* measured a different side */ : u(k - 1)], [u(k + 2), u(k - 1)]),
                st: ["Rigid motions (slides, flips, turns) never change a side's length.", "Count the grid spaces from P to Q on figure A, or from P′ to Q′ on B."] };
        } },
    { id: "8.22.p03", std: "8.22", lvl: 2, pic: "graph", name: "A sequence of two rigid motions",
        make(r) {
            const key = r.pick(["rx", "ry", "cw", "ccw", "r180"]), m1 = MO[key], t = randTR(r);
            const T = tri(r); if (!T) return null;
            const m = { f: (p) => t.f(m1.f(p)) }, g = pair(r, m, T); if (!g) return null;
            const [A, B] = g, sh = [B[0][0] - A[0][0], B[0][1] - A[0][1]];
            const seq = (a, b) => a.cmd + ", then " + b.cmd.toLowerCase(), ans = seq(m1, t);
            const alt = { rx: MO.ry, ry: MO.rx, cw: MO.ccw, ccw: MO.cw, r180: MO.rx }[key];
            const ch = choices(r, ans, [sh[0] && sh[1] ? seq(m1, TR(sh[0], sh[1])) /* read the slide from A to B, ignoring the first move */ : null, seq(alt, t) /* the wrong flip or turn */, seq(m1, TR(-t.tr[0], t.tr[1])) /* left and right mixed up */], [seq(m1, TR(t.tr[0], -t.tr[1])), seq(alt, TR(-t.tr[0], -t.tr[1]))]);
            return { q: ROT(ch) + "Which sequence of rigid motions maps figure A onto figure B? " + graphOf([shapeA(A), shapeB(B)]), a: ans, ch,
                st: ["Do the first move to A in your head (or on scrap paper), then see what slide finishes the job.", "Check one corner all the way: P, then where the first move sends it, then the slide."] };
        } },
    { id: "8.22.p04", std: "8.22", lvl: 2, pic: "graph", name: "Which point is the image of P?",
        make(r) {
            const key = r.pick(["rx", "ry", "cw", "ccw", "r180"]), m = MO[key];
            const Q = quad(r); if (!Q) return null;
            const g = pair(r, m, Q, { offAxes: true }); if (!g) return null;
            const [A, B] = g, L = r.shuffle(["D", "E", "F", "G"]), ask = r.int(0, 3);
            const ans = "Point " + L[ask];
            return { q: "Figure A is " + m.step + " to make figure B. Which point is the image of " + PRE[ask] + "? " + graphOf([shapeA(A), shapeB(B, L)]), a: ans,
                ch: choices(r, ans, L.filter((l, i) => i !== ask).map((l) => "Point " + l /* followed a different corner, or the wrong motion */)),
                st: ["Find where " + PRE[ask] + " is, then move just that one point.", key === "rx" ? "A reflection across the x-axis keeps x and changes the sign of y." : key === "ry" ? "A reflection across the y-axis keeps y and changes the sign of x." : key === "r180" ? "A 180° turn changes the sign of both coordinates." : key === "cw" ? "A 90° clockwise turn: (x, y) → (y, −x)." : "A 90° counterclockwise turn: (x, y) → (−y, x)."] };
        } },
    { id: "8.22.p05", std: "8.22", lvl: 3, pic: "graph", name: "Congruent or not? Find the rigid motion",
        make(r) {
            const cong = r.next() < 0.6, T = tri(r, 3, 2); if (!T) return null;
            const C = (m) => "Congruent: " + m.short + " maps A onto B", NOT = "Not congruent: the sides are different lengths";
            if (cong) {
                const key = r.pick(["rx", "ry", "cw", "ccw", "r180", "tr"]), m = key === "tr" ? randTR(r) : MO[key];
                const g = pair(r, m, T, { offAxes: true }); if (!g) return null;
                const [A, B] = g, wrong = key === "tr" ? TR(-m.tr[0], m.tr[1]) : MO[{ rx: "ry", ry: "rx", cw: "ccw", ccw: "cw", r180: "ry" }[key]];
                const fake = key === "tr" ? "Not congruent: B is in a different place" : key[0] === "r" && key !== "r180" ? "Not congruent: B is flipped over" : "Not congruent: B is turned";
                const ans = C(m), ch = choices(r, ans, [C(wrong) /* the wrong motion */, fake /* thought moving it makes a new shape */, NOT /* misread the side lengths */]);
                return { q: ROT(ch) + "Is figure B congruent to figure A? " + graphOf([shapeA(A), shapeB(B)]), a: ans, ch,
                    st: ["Congruent means some slide, flip or turn (or a few) lands A exactly on B.", "Follow P to P′, Q to Q′ and R to R′ with the motion you pick."] };
            }
            const big = T.map(([x, y]) => [2 * x, 2 * y]);
            for (let k = 0; k < 30; k++) {
                const A = place(r, T), B = place(r, big); if (!A || !B || !apart(A, B)) continue;
                const sh = [B[0][0] - A[0][0], B[0][1] - A[0][1]]; if (!sh[0] || !sh[1]) continue;
                const ans = NOT, ch = choices(r, ans, ["Congruent: they are the same shape" /* same shape is similar, not congruent */, C(TR(sh[0], sh[1])) /* matched one corner only */, C(MO[r.pick(["ry", "rx", "r180"])])]);
                return { q: ROT(ch) + "Is figure B congruent to figure A? " + graphOf([shapeA(A), shapeB(B)]), a: ans, ch,
                    st: ["Compare one side on A with the matching side on B. Are they the same length?", "Rigid motions never change lengths, so different lengths means not congruent."] };
            }
            return null;
        } },

    /* ===== 8.23: transformations with coordinates ===== */
    { id: "8.23.p01", std: "8.23", lvl: 1, pic: "graph", name: "Coordinates after a translation",
        make(r) {
            const T = tri(r); if (!T) return null;
            const A = place(r, T); if (!A) return null;
            const a = r.signed(1, 5), b = r.signed(1, 5), i = r.int(0, 2), [x, y] = A[i], t = TR(a, b);
            const ans = pt([x + a, y + b]);
            return { q: "Triangle A is " + t.step + ". What are the coordinates of " + IMG[i] + "? " + graphOf([shapeA(A)]), a: ans,
                ch: choices(r, ans, [pt([x - a, y + b]) /* left and right mixed up */, pt([x + b, y + a]) /* the two numbers swapped */, pt([x + a, y - b]) /* up and down mixed up */], [pt([x - a, y - b]), pt([x, y])]),
                st: ["Right adds to x, left subtracts from x. Up adds to y, down subtracts from y.", "Read " + PRE[i] + " from the graph first: (x, y)."] };
        } },
    { id: "8.23.p02", std: "8.23", lvl: 1, pic: "graph", name: "Coordinates after a reflection or rotation",
        make(r) {
            const key = r.pick(["rx", "ry", "cw", "ccw", "r180"]), m = MO[key];
            const T = tri(r); if (!T) return null;
            const A = place(r, T, { offAxes: true }); if (!A) return null;
            const i = r.int(0, 2), [x, y] = A[i]; if (Math.abs(x) === Math.abs(y)) return null;
            const ans = pt(m.f([x, y]));
            const W = { rx: [MO.ry, MO.r180], ry: [MO.rx, MO.r180], cw: [MO.ccw, MO.r180], ccw: [MO.cw, MO.r180], r180: [MO.rx, MO.ry] }[key].map((w) => pt(w.f([x, y])));
            return { q: "Triangle A is " + m.step + ". What are the coordinates of " + IMG[i] + "? " + graphOf([shapeA(A)]), a: ans,
                ch: choices(r, ans, [W[0] /* the other axis or direction */, W[1], pt([y, x]) /* swapped x and y with no sign change */], [pt([-y, -x]), pt([x, y])]),
                st: ["Read " + PRE[i] + " from the graph first: (x, y).", "x-axis flip: (x, −y). y-axis flip: (−x, y). 180°: (−x, −y). 90° clockwise: (y, −x). 90° counterclockwise: (−y, x)."] };
        } },
    { id: "8.23.p03", std: "8.23", lvl: 2, pic: "graph", name: "Which rule maps A onto B?",
        make(r) {
            const key = r.pick(["rx", "ry", "cw", "ccw", "r180", "tr"]), m = key === "tr" ? randTR(r) : MO[key];
            const T = tri(r); if (!T) return null;
            const g = pair(r, m, T, { offAxes: true }); if (!g) return null;
            const [A, B] = g, ans = RULE(m);
            const W = key === "tr" ? [RULE(TR(-m.tr[0], m.tr[1])), RULE(TR(m.tr[0], -m.tr[1])), Math.abs(m.tr[0]) !== Math.abs(m.tr[1]) ? RULE(TR(m.tr[1], m.tr[0])) : RULE(TR(-m.tr[0], -m.tr[1]))]
                : { rx: [MO.ry, MO.r180, MO.ccw], ry: [MO.rx, MO.r180, MO.cw], cw: [MO.ccw, MO.r180, MO.rx], ccw: [MO.cw, MO.r180, MO.ry], r180: [MO.rx, MO.ry, MO.cw] }[key].map(RULE);
            return { q: "Which rule maps figure A onto figure B? " + graphOf([shapeA(A), shapeB(B)]), a: ans,
                ch: choices(r, ans, W /* the wrong axis, direction or sign */),
                st: ["Write P's coordinates and P′'s coordinates. What happened to x? To y?", "Test the rule on a second corner (Q to Q′) before you pick it."] };
        } },
    { id: "8.23.p04", std: "8.23", lvl: 2, pic: "graph", name: "Coordinates after a dilation from the origin",
        make(r) {
            const k = r.pick([2, 2, 3, "h"]), T = tri(r, 2, 2, { iso: true }); if (!T) return null;
            const P0 = k === "h" ? T.map(([x, y]) => [2 * x, 2 * y]) : T;
            let A = null; for (let j = 0; j < 30 && !A; j++) { const dx = r.int(-4, 4), dy = r.int(-4, 4), C = move(P0, k === "h" ? 2 * Math.round(dx / 2) : dx, k === "h" ? 2 * Math.round(dy / 2) : dy); if (clear(C) && C.every(([x, y]) => Math.abs(x) <= (k === 3 ? 3 : k === 2 ? 4 : 5) && Math.abs(y) <= (k === 3 ? 3 : k === 2 ? 4 : 5))) A = C; }
            if (!A) return null;
            const i = r.int(0, 2), [x, y] = A[i]; if (x === 0 || y === 0 || x === y) return null;
            const f = k === "h" ? (n) => n / 2 : (n) => n * k, ks = k === "h" ? "{1/2}" : String(k);
            const ans = pt([f(x), f(y)]);
            const W = k === "h" ? [pt([2 * x, 2 * y]) /* multiplied by 2 instead */, pt([f(x), y]) /* changed only x */, pt([x, f(y)]) /* changed only y */]
                : [pt([x + k, y + k]) /* added the scale factor */, pt([f(x), y]) /* changed only x */, pt([x, f(y)]) /* changed only y */];
            return { q: "Triangle A is dilated by a scale factor of " + ks + " with the origin as the center. What are the coordinates of " + IMG[i] + "? " + graphOf([shapeA(A)]), a: ans,
                ch: choices(r, ans, W, [pt([-f(x), -f(y)])]),
                st: ["A dilation from the origin multiplies BOTH coordinates by the scale factor.", "Read " + PRE[i] + " from the graph, then multiply x and y by " + ks + "."] };
        } },
    { id: "8.23.p05", std: "8.23", lvl: 3, pic: "graph", name: "Find the mistake in a student's image",
        make(r) {
            const key = r.pick(["rx", "ry", "cw", "ccw", "tr"]);
            const asked = key === "tr" ? randTR(r) : MO[key], did = key === "tr" ? TR(-asked.tr[0], asked.tr[1]) : MO[{ rx: "ry", ry: "rx", cw: "ccw", ccw: "cw" }[key]];
            const T = tri(r); if (!T) return null;
            const g = pair(r, did, T, { offAxes: true }); if (!g) return null;
            const [A, B] = g, ans = did.did;
            const W = key === "tr" ? [TR(asked.tr[0], -asked.tr[1]).did, MO.ry.did] : key === "rx" || key === "ry" ? [MO.r180.did, MO.cw.did] : [MO.r180.did, MO.ry.did];
            return { q: "Ava was asked to " + asked.ask + ". She drew figure B. What did she do instead? " + graphOf([shapeA(A), shapeB(B)]), a: ans,
                ch: choices(r, ans, ["Nothing is wrong: B is right" /* did not check a corner */].concat(W), [MO.rx.did, MO.ccw.did]),
                st: ["Check one corner: where should P go? Where did Ava put P′?", "Then name the move that really takes A to B."] };
        } },
    { id: "8.23.p06", std: "8.23", lvl: 3, pic: "graph", name: "Coordinates after two transformations",
        make(r) {
            const kind = r.pick(["rx", "ry", "r180"]), m1 = MO[kind];
            const a = kind === "rx" ? 0 : r.signed(1, 4), b = kind === "ry" ? 0 : r.signed(1, 4); if (kind === "r180" && (!a || !b)) return null;
            const T = tri(r); if (!T) return null;
            const A = place(r, T, { offAxes: true }); if (!A) return null;
            const i = r.int(0, 2), P = A[i], sh = (p) => [p[0] + a, p[1] + b];
            const step2 = a && b ? "translated " + unitsLR(a) + " and " + unitsUD(b) : a ? "translated " + U(a) + (a < 0 ? "left" : "right") : "translated " + U(b) + (b < 0 ? "down" : "up");
            const ans = pt(sh(m1.f(P)));
            return { q: "Triangle A is " + m1.step + ", then " + step2 + ". What are the coordinates of " + PRE[i] + "″? " + graphOf([shapeA(A)]), a: ans,
                ch: choices(r, ans, [pt(m1.f(sh(P))) /* did the two steps in the other order */, pt(m1.f(P)) /* stopped after the first step */, pt([m1.f(P)[0] - a, m1.f(P)[1] - b]) /* moved the wrong way */], [pt(sh(P))]),
                st: ["Do the steps in order: first " + m1.step.replace(" about the origin", "") + ", then slide.", "Write the point after each step: " + PRE[i] + ", then " + PRE[i] + "′, then " + PRE[i] + "″."] };
        } },

    /* ===== 8.24: similar figures ===== */
    { id: "8.24.p01", std: "8.24", lvl: 1, pic: "graph", name: "Scale factor between similar figures",
        make(r) {
            const k = r.pick([2, 2, 3, "h", "t"]), T = tri(r, 2, 2, { iso: true }); if (!T) return null;
            const up = k === 2 || k === 3, n = k === 3 || k === "t" ? 3 : 2, big = T.map(([x, y]) => [n * x, n * y]);
            for (let j = 0; j < 30; j++) {
                const s = place(r, T), b = place(r, big); if (!s || !b || !apart(s, b)) continue;
                const [A, B] = up ? [s, b] : [b, s], kStr = up ? String(n) : "{1/" + n + "}";
                const side = Math.round(Math.sqrt(d2(A[0], A[1]))), side2 = Math.round(Math.sqrt(d2(B[0], B[1])));
                const ans = kStr;
                return { q: "Figure B is similar to figure A. What is the scale factor from A to B? " + graphOf([shapeA(A), shapeB(B)]), a: ans,
                    ch: choices(r, ans, [up ? "{1/" + n + "}" : String(n) /* went from B to A */, Number.isInteger(Math.sqrt(d2(A[0], A[1]))) ? String(Math.abs(side2 - side)) /* subtracted the side lengths */ : null, up ? String(n + 1) : "{1/" + (n + 1) + "}"], [String(2 * n), "{2/" + n + "}", up ? String(n - 1) : "{1/" + (2 * n) + "}"]),
                    st: ["Scale factor = a side on B ÷ the matching side on A.", up ? "B is bigger, so the scale factor is more than 1." : "B is smaller, so the scale factor is less than 1."] };
            }
            return null;
        } },
    { id: "8.24.p02", std: "8.24", lvl: 2, pic: "graph", name: "Which sequence shows the figures are similar?",
        make(r) {
            const k = r.pick([2, 2, 3, "h"]), T = tri(r, 2, 2, { iso: true }); if (!T) return null;
            const kv = k === "h" ? 0.5 : k, ks = k === "h" ? "{1/2}" : String(k), kr = k === "h" ? "2" : "{1/" + k + "}";
            const base = k === "h" ? T.map(([x, y]) => [2 * x, 2 * y]) : T, lim = k === 3 ? 1 : 2;
            for (let j = 0; j < 40; j++) {
                const dx = r.int(-lim, lim) * (k === "h" ? 2 : 1), dy = r.int(-lim, lim) * (k === "h" ? 2 : 1), A = move(base, dx, dy);
                const mid = [A.reduce((t, q) => t + q[0], 0) / 3, A.reduce((t, q) => t + q[1], 0) / 3];
                if (!inGrid(A) || Math.abs(mid[0]) < 0.75 || Math.abs(mid[1]) < 0.75) continue;   // a dilation from the origin needs A near it: corners may touch an axis, its name may not
                const D = A.map(([x, y]) => [x * kv, y * kv]), a = r.signed(2, 6), b = r.signed(2, 6), B = move(D, a, b);
                if (!inGrid(B) || !apart(A, B) || !inGrid(D) || !clear(B)) continue;
                const sh = [B[0][0] - A[0][0], B[0][1] - A[0][1]]; if (!sh[0] || !sh[1] || (sh[0] === a && sh[1] === b)) continue;
                const seq = (kk, t) => "Dilate by " + kk + " from the origin, then " + t.cmd.toLowerCase();
                const ans = seq(ks, TR(a, b));
                return { q: "Which sequence maps figure A onto figure B? " + graphOf([shapeA(A), shapeB(B)]), a: ans,
                    ch: choices(r, ans, [seq(kr, TR(a, b)) /* the scale factor upside down */, seq(ks, TR(sh[0], sh[1])) /* read the slide from A to B, ignoring that the dilation moved it */, TR(sh[0], sh[1]).cmd /* left out the dilation */], [seq(ks, TR(-a, b)), seq(ks, TR(a, -b))]),
                    st: ["Dilate first: multiply each corner of A by the scale factor. Where does P land?", "Then find the slide from that point to P′."] };
            }
            return null;
        } },
    { id: "8.24.p03", std: "8.24", lvl: 2, pic: "graph", name: "Similar, congruent, or neither?",
        make(r) {
            const kind = r.pick(["cong", "sim", "sim", "none"]), T = tri(r, 2, 2, { iso: true }); if (!T) return null;
            const flip = r.next() < 0.5 ? (p) => [-p[0], p[1]] : (p) => p;
            const S2 = kind === "cong" ? T.map(flip) : kind === "sim" ? T.map(([x, y]) => [2 * x, 2 * y]) : T.map(([x, y]) => [2 * x, y]);
            const bb = bbox(S2), S3 = move(S2, -bb[0], -bb[2]);
            if (kind === "none") { const s1 = [d2(T[0], T[1]), d2(T[1], T[2]), d2(T[2], T[0])], s2 = [d2(S3[0], S3[1]), d2(S3[1], S3[2]), d2(S3[2], S3[0])]; if (s2[0] * s1[1] === s2[1] * s1[0] && s2[1] * s1[2] === s2[2] * s1[1]) return null; }
            for (let j = 0; j < 30; j++) {
                const A = place(r, T), B = place(r, S3); if (!A || !B || !apart(A, B)) continue;
                const N = { cong: "Congruent and similar", sim: "Similar, not congruent", none: "Neither similar nor congruent" }, ans = N[kind];
                return { q: "The letters show which corners match. How are figures A and B related? " + graphOf([shapeA(A), shapeB(B)]), a: ans,
                    ch: choices(r, ans, ["Congruent, not similar" /* congruent figures are always similar too */].concat(Object.values(N).filter((v) => v !== ans))),
                    st: ["Similar: every side is multiplied by the same number. Congruent: every side is the same length.", "Compare each side of A with its matching side of B."] };
            }
            return null;
        } },
    { id: "8.24.p04", std: "8.24", lvl: 3, pic: "graph", name: "Is Kai right about similar rectangles?",
        make(r) {
            const w = r.int(1, 3), h = r.int(1, 3); if (w === h) return null;
            const add = r.next() < 0.5, c = r.int(1, 2), W = add ? w + c : 2 * w, H = add ? h + c : 2 * h;
            if (W > 6 || H > 6) return null;
            const rect = (a, b) => [[0, 0], [a, 0], [a, b], [0, b]];
            for (let j = 0; j < 30; j++) {
                const A = place(r, rect(w, h)), B = place(r, rect(W, H)); if (!A || !B || !apart(A, B)) continue;
                const claim = add ? "Kai says B is similar to A because each side grew by " + c + (c === 1 ? " unit." : " units.") : "Kai says B is not similar to A because its sides grew by different amounts.";
                const ans = add ? "Kai is wrong: the sides were not multiplied by one number" : "Kai is wrong: every side was multiplied by 2";
                const W3 = add ? ["Kai is right: each side grew by the same amount" /* adding is not scaling */, "Kai is right: all rectangles are similar" /* only same-shape rectangles are */, "Kai is wrong: B is bigger, so it can't be similar" /* right verdict, false reason */]
                    : ["Kai is right: the sides grew by different amounts" /* thought similar means adding the same amount */, "Kai is right: B is bigger, so it can't be similar" /* bigger is allowed */, "Kai is wrong: all rectangles are similar" /* right verdict, false reason */];
                return { q: claim + " Is he right? " + tok("graph", { x: [-6, 6], y: [-6, 6], size: 12, poly: [{ pts: A, t: "A" }, { pts: B, t: "B", dash: 1 }] }), a: ans,
                    ch: choices(r, ans, W3),
                    st: ["Similar figures: every side is MULTIPLIED by the same scale factor.", "Divide B's width by A's width, and B's height by A's height. Are they equal?"] };
            }
            return null;
        } },
];
