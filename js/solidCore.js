/* ==========================================
   Anchor Board — 3D solids: the model only (no DOM, no three.js). Eddie, 2026-12-11, open source pick "3D solids":
   turn a solid on the board and slice it to see the cross section.

   A solid is a triangle mesh built here (cube, rectangular prism, triangular prism, square pyramid, cylinder, cone,
   sphere), centred on the origin with its base at the bottom (y = -h/2). A cut is a plane: parallel to the base,
   perpendicular to it, slanted, or across a corner. The cross section is worked out from the mesh (every triangle the
   plane crosses gives one piece of the outline), then named from its shape alone: a polygon by its sides and angles,
   a curved slice as a circle or an ellipse, or a curved shape with straight sides. js/solidPanel.js draws the same mesh
   with three.js, so the picture and the name always agree.
   The state is S.tools.mt.sol (js/manipCore.js keeps it with the other math tools).
========================================== */

const TAU = Math.PI * 2;
export const SL_SEG = 64;   // segments round a cylinder, cone or sphere (the sphere has half as many bands)

/* The shapes, with sizes in units. Volume is the exact value; text is how the class writes it. */
export const SL_SHAPES = {
    cube: { name: "Cube", poly: true, s: 4 },
    box: { name: "Rectangular prism", poly: true, w: 6, d: 4, h: 5 },
    tri: { name: "Triangular prism", poly: true, a: 6, b: 4, h: 5 },
    pyr: { name: "Square pyramid", poly: true, s: 6, h: 5 },
    cyl: { name: "Cylinder", r: 3, h: 6 },
    cone: { name: "Cone", r: 3, h: 6 },
    sph: { name: "Sphere", r: 3 },
};
export const SL_KEYS = Object.keys(SL_SHAPES);
export const SL_CUTS = { base: "Parallel to the base", side: "Perpendicular to the base", tilt: "Slanted", corner: "Across a corner" };
export const SL_CUT_KEYS = Object.keys(SL_CUTS);
/** The cuts a shape offers: a corner only on a solid with corners. */
export const slCuts = (sh) => sh === "sph" ? ["base", "tilt"] : SL_CUT_KEYS.filter((c) => c !== "corner" || SL_SHAPES[sh].poly);
/** A cut's name on a shape: a sphere has no base, so its flat cut is "straight across". */
export const slCutName = (sh, c) => sh === "sph" && c === "base" ? "Straight across" : SL_CUTS[c];

const int = (v, d) => { const n = Math.round(+v); return Number.isFinite(n) ? n : d; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function solDefault() { return { sh: "cube", cut: "base", t: 50, yaw: -32, pitch: 24, lift: false, name: false, vol: false }; }
export function cleanSol(o) {
    const D = solDefault(); if (!o || typeof o !== "object") return D;
    const sh = SL_KEYS.includes(o.sh) ? o.sh : D.sh;
    return {
        sh, cut: slCuts(sh).includes(o.cut) ? o.cut : "base", t: clamp(int(o.t, 50), 0, 100),
        yaw: ((int(o.yaw, D.yaw) % 360) + 540) % 360 - 180, pitch: clamp(int(o.pitch, D.pitch), -80, 80),
        lift: !!o.lift, name: !!o.name, vol: !!o.vol,
    };
}
export function solShape(S, sh) { if (!SL_KEYS.includes(sh) || S.sh === sh) return false; S.sh = sh; if (!slCuts(sh).includes(S.cut)) S.cut = "base"; S.name = false; return true; }
export function solCut(S, cut) { if (!slCuts(S.sh).includes(cut) || S.cut === cut) return false; S.cut = cut; S.name = false; return true; }

/* ---------- the meshes ---------- */
/** { pos: [x, y, z, ...], idx: [a, b, c, ...] }. Flat faces get their own corners (sharp edges); a curved side shares
    them (smooth). Triangles wind counter-clockwise seen from outside. */
function mesh() { const m = { pos: [], idx: [] }; m.v = (x, y, z) => { m.pos.push(x, y, z); return m.pos.length / 3 - 1; }; m.t = (a, b, c) => { m.idx.push(a, b, c); }; return m; }
/** A flat polygon (corners in order, counter-clockwise seen from outside) as a fan. */
function face(m, pts) { const ids = pts.map((p) => m.v(p[0], p[1], p[2])); for (let i = 1; i < ids.length - 1; i++) m.t(ids[0], ids[i], ids[i + 1]); }
/** A prism over a base polygon in the x-z plane (corners counter-clockwise seen from above). */
function prism(m, base, h) {
    const lo = -h / 2, hi = h / 2, n = base.length;
    face(m, base.map(([x, z]) => [x, lo, z]).reverse());
    face(m, base.map(([x, z]) => [x, hi, z]));
    for (let i = 0; i < n; i++) { const [x0, z0] = base[i], [x1, z1] = base[(i + 1) % n]; face(m, [[x0, lo, z0], [x1, lo, z1], [x1, hi, z1], [x0, hi, z0]]); }
}
function pyramid(m, base, h) {
    const lo = -h / 2, hi = h / 2, n = base.length;
    face(m, base.map(([x, z]) => [x, lo, z]).reverse());
    for (let i = 0; i < n; i++) { const [x0, z0] = base[i], [x1, z1] = base[(i + 1) % n]; face(m, [[x0, lo, z0], [x1, lo, z1], [0, hi, 0]]); }
}
/* counter-clockwise seen from above (+y): with x right and z toward the viewer, that is x then -z */
const rect = (w, d) => [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];
const ring = (r) => Array.from({ length: SL_SEG }, (_, i) => [r * Math.sin((TAU * i) / SL_SEG), r * Math.cos((TAU * i) / SL_SEG)]);
function round(m, rTop, rBot, h) {
    const lo = -h / 2, hi = h / 2, R0 = ring(rBot), R1 = ring(rTop);
    face(m, R0.map(([x, z]) => [x, lo, z]).reverse());
    if (rTop > 0) face(m, R1.map(([x, z]) => [x, hi, z]));
    const a = R0.map(([x, z]) => m.v(x, lo, z));
    const b = rTop > 0 ? R1.map(([x, z]) => m.v(x, hi, z)) : R0.map(() => m.v(0, hi, 0));
    for (let i = 0; i < SL_SEG; i++) { const j = (i + 1) % SL_SEG; m.t(a[i], a[j], b[j]); if (rTop > 0) m.t(a[i], b[j], b[i]); }
}
function ball(m, r) {
    const W = SL_SEG, H = SL_SEG / 2, id = [];
    for (let y = 0; y <= H; y++) { const th = (Math.PI * y) / H, row = []; for (let x = 0; x <= W; x++) { const ph = (TAU * x) / W; row.push(m.v(-r * Math.cos(ph) * Math.sin(th), r * Math.cos(th), r * Math.sin(ph) * Math.sin(th))); } id.push(row); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = id[y][x + 1], b = id[y][x], c = id[y + 1][x], d = id[y + 1][x + 1]; if (y) m.t(a, b, d); if (y < H - 1) m.t(b, c, d); }
}
const MESH = {};
/** The mesh of a shape (made once). */
export function solMesh(sh) {
    if (MESH[sh]) return MESH[sh];
    const S = SL_SHAPES[sh], m = mesh();
    if (sh === "cube") prism(m, rect(S.s, S.s), S.s);
    else if (sh === "box") prism(m, rect(S.w, S.d), S.h);
    else if (sh === "tri") prism(m, [[-S.a / 2, S.b / 2], [S.a / 2, S.b / 2], [-S.a / 2, -S.b / 2]], S.h);   // a right triangle, legs a and b
    else if (sh === "pyr") pyramid(m, rect(S.s, S.s), S.h);
    else if (sh === "cyl") round(m, S.r, S.r, S.h);
    else if (sh === "cone") round(m, 0, S.r, S.h);
    else ball(m, S.r);
    delete m.v; delete m.t;
    return (MESH[sh] = m);
}
/** The shape's height (its sphere's diameter). */
export const solHeight = (sh) => { const S = SL_SHAPES[sh]; return sh === "sph" ? 2 * S.r : sh === "cube" ? S.s : S.h; };

/* ---------- the cut ---------- */
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const TILT = (28 * Math.PI) / 180;
const NORMAL = { base: [0, 1, 0], side: [1, 0, 0], tilt: [-Math.sin(TILT), Math.cos(TILT), 0], corner: norm([1, 1, 1]) };
/** The plane of the cut: n · p = d, with in-plane axes u and v (u stays level where it can) for drawing it flat.
    t (0–100) slides it from just inside one side of the solid to just inside the other. */
export function solPlane(S) {
    const n = NORMAL[S.cut] || NORMAL.base, M = solMesh(S.sh);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < M.pos.length; i += 3) { const k = n[0] * M.pos[i] + n[1] * M.pos[i + 1] + n[2] * M.pos[i + 2]; if (k < lo) lo = k; if (k > hi) hi = k; }
    const f = 0.03 + (0.94 * clamp(S.t, 0, 100)) / 100;
    const d = lo + (hi - lo) * f + 1e-7;   // never exactly through a corner, so every crossing is a clean one
    const up = Math.abs(n[1]) > 0.9 ? [0, 0, -1] : [0, 1, 0];
    const u = norm(cross(up, n)), v = cross(n, u);
    return { n, d, u, v, lo, hi };
}

/** The cross section: its outline in the plane's own 2D axes (counter-clockwise), and in 3D. */
export function solSection(S) {
    const P = solPlane(S), M = solMesh(S.sh), p = M.pos, segs = [];
    const at = (i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]];
    for (let k = 0; k < M.idx.length; k += 3) {
        const v = [at(M.idx[k]), at(M.idx[k + 1]), at(M.idx[k + 2])], s = v.map((q) => dot(P.n, q) - P.d), hit = [];
        for (let e = 0; e < 3; e++) {
            const a = e, b = (e + 1) % 3;
            if ((s[a] < 0) !== (s[b] < 0)) { const f = s[a] / (s[a] - s[b]); hit.push(v[a].map((c, j) => c + (v[b][j] - c) * f)); }
        }
        if (hit.length === 2) segs.push(hit);
    }
    const loop = chain(segs);
    if (loop.length < 3) return { pts: [], p3: [], P };
    let pts = loop.map((q) => [dot(q, P.u), dot(q, P.v)]);
    if (area(pts) < 0) { pts.reverse(); loop.reverse(); }
    return { pts, p3: loop, P };
}
/** Pieces of outline joined end to end into one loop. */
function chain(segs) {
    if (!segs.length) return [];
    const key = (q) => q.map((c) => Math.round(c * 1e5)).join(","), ends = new Map();
    segs.forEach((s, i) => s.forEach((q) => { const k = key(q); if (!ends.has(k)) ends.set(k, []); ends.get(k).push(i); }));
    const used = new Array(segs.length).fill(false), out = [segs[0][0]];
    let cur = segs[0][1]; used[0] = true;
    for (let guard = 0; guard < segs.length; guard++) {
        out.push(cur);
        const next = (ends.get(key(cur)) || []).find((i) => !used[i]);
        if (next == null) break;
        used[next] = true;
        const s = segs[next]; cur = key(s[0]) === key(cur) ? s[1] : s[0];
    }
    if (out.length > 1 && key(out[0]) === key(out[out.length - 1])) out.pop();
    return out;
}
const area = (pts) => { let a = 0; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; a += x0 * y1 - x1 * y0; } return a / 2; };
export const solArea = (pts) => Math.abs(area(pts));

/* ---------- naming the slice ---------- */
const DEG = 180 / Math.PI;
/** Drop points that sit on a straight line between their neighbours (two triangles of one face meet there). */
function simplify(pts) {
    let P = pts.slice(), changed = true;
    while (changed && P.length > 3) {
        changed = false;
        for (let i = 0; i < P.length; i++) {
            const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length];
            if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-4 || turn(a, b, c) < 1) { P.splice(i, 1); changed = true; break; }
        }
    }
    return P;
}
/** How far the outline turns at b, in degrees. */
function turn(a, b, c) {
    const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
    const l = Math.hypot(...u) * Math.hypot(...v); if (!l) return 0;
    return Math.acos(clamp((u[0] * v[0] + u[1] * v[1]) / l, -1, 1)) * DEG;
}
const near = (a, b, tol = 0.015) => Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), 1e-9);
const NUM = ["", "one", "two", "three", "four", "five", "six"];
/** The slice's name ("rectangle"), the kind of name (poly, round or curved), and the broader names that are also true
    (a square is a rectangle) for checking a student's guess. */
export function solName(pts, sh) {
    if (pts.length < 3) return { name: "", kind: "none", also: [] };
    if (sh === "sph") return { name: "circle", kind: "round", also: [] };   // always: the mesh's flat facets only make it look less round
    const P = simplify(pts), n = P.length, turns = P.map((b, i) => turn(P[(i + n - 1) % n], b, P[(i + 1) % n]));
    const corners = turns.filter((t) => t > 20).length;
    if (!corners) {   // smooth all the way round
        const cx = P.reduce((s, q) => s + q[0], 0) / n, cy = P.reduce((s, q) => s + q[1], 0) / n, r = P.map((q) => Math.hypot(q[0] - cx, q[1] - cy));
        const mn = Math.min(...r), mx = Math.max(...r);
        return (mx - mn) / ((mx + mn) / 2) < 0.03 ? { name: "circle", kind: "round", also: [] } : { name: "ellipse", kind: "round", also: ["oval"] };
    }
    if (corners < n) {   // straight sides and a curve
        const straight = P.filter((b, i) => { const c = P[(i + 1) % n]; return turns[i] > 20 && turns[(i + 1) % n] > 20; }).length;
        return { name: "curved shape with " + (NUM[straight] || straight) + " straight side" + (straight === 1 ? "" : "s"), kind: "curved", also: [] };
    }
    const side = P.map((b, i) => Math.hypot(P[(i + 1) % n][0] - b[0], P[(i + 1) % n][1] - b[1]));
    const ang = turns.map((t) => 180 - t);
    const right = (a) => Math.abs(a - 90) < 1.2, eqAll = side.every((s) => near(s, side[0]));
    if (n === 3) {
        const pairs = [[0, 1], [1, 2], [0, 2]].filter(([i, j]) => near(side[i], side[j])).length;
        if (pairs === 3) return { name: "equilateral triangle", kind: "poly", also: ["triangle", "isosceles triangle"] };
        if (ang.some(right)) return { name: pairs ? "right isosceles triangle" : "right triangle", kind: "poly", also: ["triangle", "right triangle"].concat(pairs ? ["isosceles triangle"] : []) };
        return pairs ? { name: "isosceles triangle", kind: "poly", also: ["triangle"] } : { name: "triangle", kind: "poly", also: [] };
    }
    if (n === 4) {
        const dir = (i) => [P[(i + 1) % 4][0] - P[i][0], P[(i + 1) % 4][1] - P[i][1]];
        const par = (i, j) => { const a = dir(i), b = dir(j); return Math.abs(a[0] * b[1] - a[1] * b[0]) <= 0.01 * Math.hypot(...a) * Math.hypot(...b); };
        const p1 = par(0, 2), p2 = par(1, 3), allRight = ang.every(right);
        const Q = ["quadrilateral"];
        if (allRight && eqAll) return { name: "square", kind: "poly", also: ["rectangle", "rhombus", "parallelogram"].concat(Q) };
        if (allRight) return { name: "rectangle", kind: "poly", also: ["parallelogram"].concat(Q) };
        if (p1 && p2) return eqAll ? { name: "rhombus", kind: "poly", also: ["parallelogram"].concat(Q) } : { name: "parallelogram", kind: "poly", also: Q };
        if (p1 || p2) return { name: "trapezoid", kind: "poly", also: Q };
        return { name: "quadrilateral", kind: "poly", also: [] };
    }
    const nm = { 5: "pentagon", 6: "hexagon", 7: "heptagon", 8: "octagon" }[n] || n + "-sided polygon";
    return eqAll && ang.every((a) => Math.abs(a - ang[0]) < 1.2) ? { name: "regular " + nm, kind: "poly", also: [nm, "polygon"] } : { name: nm, kind: "poly", also: ["polygon"] };
}
export const aName = (nm) => (/^[aeiou]/i.test(nm) ? "an " : "a ") + nm;
export const capName = (nm) => nm.charAt(0).toUpperCase() + nm.slice(1);

/** One line on why the slice looks the way it does, when there is a rule worth saying. */
export function solFact(S, name) {
    const sh = S.sh, flat = { cube: 1, box: 1, tri: 1, cyl: 1 }[sh], point = sh === "pyr" || sh === "cone";
    if (sh === "sph") return "Every slice of a sphere is a circle. It's biggest through the center.";
    if (S.cut === "base") {
        if (flat) return "Parallel to the base, every slice is the same shape and size as the base.";
        if (point) return "Parallel to the base, the slice is the same shape as the base, smaller near the top.";
    }
    if (S.cut === "side") {
        if (flat) return "Perpendicular to the base, a prism or cylinder slices into a rectangle.";
        if (sh === "pyr") return name.endsWith("triangle") ? "Straight down through the top point, the slice is a triangle." : "Straight down but missing the top point, the slice is a trapezoid.";
        if (sh === "cone") return name.endsWith("triangle") ? "Straight down through the tip, the slice is a triangle." : "Straight down but missing the tip, one side of the slice is curved.";
    }
    if (S.cut === "tilt" && (sh === "cyl" || sh === "cone")) return name === "ellipse" ? "A slanted slice through the curved side only is an ellipse, a stretched circle." : "When a slanted slice cuts the flat base too, that part of its edge is straight.";
    if (S.cut === "corner") return /triangle/.test(name) ? "Near a corner, the slice cuts 3 faces, so it is a triangle." : /hexagon/.test(name) ? "Through the middle, the slice cuts all 6 faces, so it has 6 sides." : "Each face the slice cuts gives it one side: count the faces it crosses.";
    return "";
}

/** The volume, worked out with the shape's own numbers. */
export function solVolume(sh) {
    const S = SL_SHAPES[sh];
    if (sh === "cube") return { f: "V = s³", w: S.s + "³", v: String(S.s ** 3) };
    if (sh === "box") return { f: "V = lwh", w: S.w + " × " + S.d + " × " + S.h, v: String(S.w * S.d * S.h) };
    if (sh === "tri") { const B = (S.a * S.b) / 2; return { f: "V = Bh", w: "(½ × " + S.a + " × " + S.b + ") × " + S.h + " = " + B + " × " + S.h, v: String(B * S.h) }; }
    if (sh === "pyr") return { f: "V = ⅓Bh", w: "⅓ × " + S.s + " × " + S.s + " × " + S.h, v: String((S.s * S.s * S.h) / 3) };
    if (sh === "cyl") return { f: "V = πr²h", w: "π × " + S.r + "² × " + S.h, v: S.r * S.r * S.h + "π" };
    if (sh === "cone") return { f: "V = ⅓πr²h", w: "⅓ × π × " + S.r + "² × " + S.h, v: (S.r * S.r * S.h) / 3 + "π" };
    return { f: "V = 4/3 πr³", w: "4/3 × π × " + S.r + "³", v: (4 * S.r ** 3) / 3 + "π" };
}
/** What the shape's size labels say. */
export function solSizes(sh) {
    const S = SL_SHAPES[sh];
    if (sh === "cube") return "Each edge " + S.s + " units";
    if (sh === "box") return S.w + " by " + S.d + " by " + S.h + " units";
    if (sh === "tri") return "Base: a right triangle, legs " + S.a + " and " + S.b + ". Height " + S.h;
    if (sh === "pyr") return "Base " + S.s + " by " + S.s + ", height " + S.h + " units";
    if (sh === "sph") return "Radius " + S.r + " units";
    return "Radius " + S.r + ", height " + S.h + " units";
}

/** The slice's name for the minimized chip and the student's check. */
export function solInfo(S) { const sec = solSection(S); return Object.assign({ sec }, solName(sec.pts, S.sh)); }
export function solChip(S) { const i = solInfo(S); return SL_SHAPES[S.sh].name + (S.name && i.name ? ": " + i.name : ", sliced"); }
