/* ==========================================
   Anchor Board — 3D solids: the model only (no DOM, no three.js). Eddie, 2026-12-11, open source pick "3D solids";
   made over Dec 22 ("redo the 3D solids"): one solid, three things to do with it.

   Slice    cut it with a plane and name the cross section (7.G.3)
   Unfold   open it into its net, faces hinged like paper, and add up the surface area (7.G.6)
   Fill     fill it with layers one unit tall (V = Bh), or pour a pyramid, cone or sphere into the prism or cylinder
            it fits, to see where 1/3 and 2/3 come from (7.G.6, 8.G.9)

   A solid is a list of flat faces and edges built here from its sizes (S.z), centred on the origin with its base at
   the bottom (y = -h/2). solScene() turns the state into faces, edge lines and size labels in 3D; js/solidDraw.js draws
   those with three.js, or by itself on a screen with no 3D graphics, so the picture always agrees with the math.
   The cross section is worked out from the same faces, then named from its shape alone.
   The state is S.tools.mt.sol (js/manipCore.js keeps it with the other math tools).
========================================== */

const TAU = Math.PI * 2;
export const SL_SEG = 64;   // flat strips round a cylinder, cone or sphere (the sphere has half as many bands)

/* The shapes and their sizes in units: [key, label, least, most, to start with]. */
export const SL_SHAPES = {
    cube: { name: "Cube", poly: true, z: [["s", "Edge", 1, 10, 4]] },
    box: { name: "Rectangular prism", poly: true, z: [["w", "Length", 1, 12, 6], ["d", "Width", 1, 12, 4], ["h", "Height", 1, 12, 5]] },
    tri: { name: "Triangular prism", poly: true, z: [["a", "Leg a", 1, 12, 3], ["b", "Leg b", 1, 12, 4], ["h", "Height", 1, 12, 6]] },
    pyr: { name: "Square pyramid", poly: true, z: [["s", "Base edge", 1, 16, 6], ["h", "Height", 1, 15, 4]] },
    cyl: { name: "Cylinder", z: [["r", "Radius", 1, 10, 3], ["h", "Height", 1, 12, 5]] },
    cone: { name: "Cone", z: [["r", "Radius", 1, 10, 3], ["h", "Height", 1, 15, 4]] },
    sph: { name: "Sphere", z: [["r", "Radius", 1, 12, 6]] },
};
export const SL_KEYS = Object.keys(SL_SHAPES);
export const SL_VIEWS = { cut: "Slice", net: "Unfold", fill: "Fill" };
export const SL_VIEW_KEYS = Object.keys(SL_VIEWS);
export const SL_CUTS = { base: "Parallel to the base", side: "Perpendicular to the base", tilt: "Slanted", corner: "Across a corner" };
export const SL_CUT_KEYS = Object.keys(SL_CUTS);
/** The cuts a shape offers: a corner only on a solid with corners. */
export const slCuts = (sh) => sh === "sph" ? ["base", "tilt"] : SL_CUT_KEYS.filter((c) => c !== "corner" || SL_SHAPES[sh].poly);
/** A cut's name on a shape: a sphere has no base, so its flat cut is "straight across". */
export const slCutName = (sh, c) => sh === "sph" && c === "base" ? "Straight across" : SL_CUTS[c];

const int = (v, d) => { const n = Math.round(+v); return Number.isFinite(n) ? n : d; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };
const TURN = { yaw: -32, pitch: 24 };   // how it stands to start with

const sizes0 = (sh) => SL_SHAPES[sh].z.map((d) => d[4]);
export function solDefault() { return { v: "cut", sh: "cube", z: sizes0("cube"), cut: "base", t: 50, f: 0, n: 0, s: 0, yaw: TURN.yaw, pitch: TURN.pitch, lift: false, name: false }; }
export function cleanSol(o) {
    const D = solDefault(); if (!o || typeof o !== "object") return D;
    const sh = SL_KEYS.includes(o.sh) ? o.sh : D.sh, z = Array.isArray(o.z) ? o.z : [];
    const S = {
        v: SL_VIEWS[o.v] ? o.v : "cut", sh, z: SL_SHAPES[sh].z.map(([, , lo, hi, d], i) => clamp(int(z[i], d), lo, hi)),
        cut: slCuts(sh).includes(o.cut) ? o.cut : "base", t: clamp(int(o.t, 50), 0, 100), f: clamp(int(o.f, 0), 0, 100), n: 0, s: 0,
        yaw: ((int(o.yaw, D.yaw) % 360) + 540) % 360 - 180, pitch: clamp(int(o.pitch, D.pitch), -90, 90), lift: !!o.lift, name: !!o.name,
    };
    S.n = clamp(int(o.n, 0), 0, solMax(S)); S.s = S.v === "cut" ? 0 : clamp(int(o.s, 0), 0, solSteps(S).length);
    return S;
}
/** The sizes by name: { r, h } and what follows from them (c: a triangle's long side, l: the slant height). */
export function solDims(S) {
    const o = {}; SL_SHAPES[S.sh].z.forEach(([k], i) => { o[k] = S.z[i]; });
    if (S.sh === "cube") { o.w = o.d = o.h = o.s; }
    if (S.sh === "tri") o.c = Math.hypot(o.a, o.b);
    if (S.sh === "pyr") o.l = Math.hypot(o.h, o.s / 2);
    if (S.sh === "cone") o.l = Math.hypot(o.h, o.r);
    if (S.sh === "sph") o.h = 2 * o.r;
    return o;
}
const fresh = (S) => { S.f = 0; S.n = 0; S.s = 0; S.name = false; S.yaw = TURN.yaw; S.pitch = TURN.pitch; return true; };
export function solShape(S, sh) { if (!SL_KEYS.includes(sh) || S.sh === sh) return false; S.sh = sh; S.z = sizes0(sh); if (!slCuts(sh).includes(S.cut)) S.cut = "base"; return fresh(S); }
export function solView(S, v) { if (!SL_VIEWS[v] || S.v === v) return false; S.v = v; return fresh(S); }
export function solCut(S, cut) { if (!slCuts(S.sh).includes(cut) || S.cut === cut) return false; S.cut = cut; S.name = false; return true; }
export function solSize(S, i, d) { const q = SL_SHAPES[S.sh].z[i]; if (!q) return false; const n = clamp(S.z[i] + d, q[2], q[3]); if (n === S.z[i]) return false; S.z[i] = n; S.s = 0; S.n = Math.min(S.n, solMax(S)); S.name = false; if (S.v === "net") Object.assign(S, solTurn(S)); return true; }
/* Sizes that come out clean: whole long sides and slant heights. */
const LEGS = [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]], PYR = [[6, 4], [8, 3], [10, 12], [12, 8], [16, 6], [16, 15]], CONE = [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [8, 15]];
/** New sizes for the same shape (never the ones it has). */
export function solNew(S, rnd = Math.random) {
    const pick = (a) => a[Math.floor(rnd() * a.length)], ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), was = S.z.join();
    for (let i = 0; i < 40 && (i === 0 || S.z.join() === was); i++) {
        S.z = S.sh === "cube" ? [ri(2, 10)] : S.sh === "box" ? [ri(3, 10), ri(2, 8), ri(2, 9)] : S.sh === "tri" ? [...pick(LEGS), ri(4, 12)] : S.sh === "pyr" ? [...pick(PYR)] : S.sh === "cyl" ? [ri(2, 8), ri(3, 12)] : S.sh === "cone" ? [...pick(CONE)] : [pick([3, 6, 9, 12])];
    }
    return fresh(S);
}
export const solReset = (S) => { const a = S.v === "net" ? solTurn(S) : TURN; if (S.yaw === a.yaw && S.pitch === a.pitch) return false; S.yaw = a.yaw; S.pitch = a.pitch; return true; };

/* ---------- vectors ---------- */
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp = (a, b, f) => a.map((c, j) => c + (b[j] - c) * f);
const mid = (pts) => [0, 1, 2].map((j) => pts.reduce((s, q) => s + q[j], 0) / pts.length);

/* ---------- the solid ---------- */
/* { faces: [{ p: corners counter-clockwise seen from outside, n: a normal per corner on a curved side, g: which kind of
   face (a, b or c: the same letter is the same size) }], lines: [[corner, corner, ...]] } */
const rect = (w, d) => [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];   // seen from above, x right and z toward the viewer: counter-clockwise from the front left
const ring = (r) => Array.from({ length: SL_SEG }, (_, i) => { const a = (TAU * (i - 0.5)) / SL_SEG; return [r * Math.sin(a), r * Math.cos(a)]; });
const baseOf = (sh, o) => sh === "cyl" || sh === "cone" ? ring(o.r) : sh === "tri" ? [[-o.a / 2, o.b / 2], [o.a / 2, o.b / 2], [-o.a / 2, -o.b / 2]] : sh === "pyr" ? rect(o.s, o.s) : rect(o.w, o.d);
function prism(base, h, round, two) {
    const lo = -h / 2, hi = h / 2, n = base.length, faces = [], lines = [];
    const up = (y) => base.map(([x, z]) => [x, y, z]), out = ([x, z]) => norm([x, 0, z]);
    faces.push({ p: up(lo).reverse(), g: "c" }, { p: up(hi), g: "c" });
    base.forEach(([x0, z0], i) => {
        const [x1, z1] = base[(i + 1) % n], f = { p: [[x0, lo, z0], [x1, lo, z1], [x1, hi, z1], [x0, hi, z0]], g: two && i % 2 ? "b" : "a" };
        if (round) { const a = out(base[i]), b = out(base[(i + 1) % n]); f.n = [a, b, b, a]; } else lines.push([[x0, lo, z0], [x0, hi, z0]]);
        faces.push(f);
    });
    const close = (l) => l.concat([l[0]]); lines.push(close(up(lo)), close(up(hi)));
    return { faces, lines };
}
function pointed(base, h, round) {
    const lo = -h / 2, hi = h / 2, n = base.length, faces = [], lines = [], lowr = base.map(([x, z]) => [x, lo, z]), tip = [0, hi, 0];
    faces.push({ p: lowr.slice().reverse(), g: "c" });
    base.forEach(([x0, z0], i) => {
        const j = (i + 1) % n, f = { p: [lowr[i], lowr[j], tip], g: "a" };
        if (round) { const r = Math.hypot(x0, z0), nn = ([x, z]) => norm([x / r * h, r, z / r * h]), a = nn(base[i]), b = nn(base[j]); f.n = [a, b, norm([a[0] + b[0], a[1] + b[1], a[2] + b[2]])]; } else lines.push([lowr[i], tip]);
        faces.push(f);
    });
    lines.push(lowr.concat([lowr[0]]));
    return { faces, lines };
}
function ball(r) {
    const W = SL_SEG, H = SL_SEG / 2, at = (x, y) => { const th = (Math.PI * y) / H, ph = (TAU * x) / W; return [Math.sin(ph) * Math.sin(th), Math.cos(th), Math.cos(ph) * Math.sin(th)]; }, faces = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = y === 0 ? [at(x, 0), at(x, 1), at(x + 1, 1)] : y === H - 1 ? [at(x, y), at(x, H), at(x + 1, y)] : [at(x, y), at(x, y + 1), at(x + 1, y + 1), at(x + 1, y)]; faces.push({ p: q.map((v) => v.map((c) => c * r)), n: q, g: "a" }); }
    return { faces, lines: [] };
}
const MADE = new Map();
/** The solid at its sizes (made once each). */
export function solSolid(S) {
    const key = S.sh + S.z.join(); if (MADE.has(key)) return MADE.get(key);
    const o = solDims(S), b = S.sh === "sph" ? null : baseOf(S.sh, o);
    const m = S.sh === "sph" ? ball(o.r) : S.sh === "pyr" || S.sh === "cone" ? pointed(b, o.h, S.sh === "cone") : prism(b, o.h, S.sh === "cyl", S.sh === "box");
    m.reach = 0; m.faces.forEach((f) => f.p.forEach((q) => { m.reach = Math.max(m.reach, Math.hypot(q[0], q[1], q[2])); }));
    if (MADE.size > 24) MADE.clear();
    MADE.set(key, m); return m;
}

/* ---------- the cut ---------- */
const TILT = (28 * Math.PI) / 180;
const NORMAL = { base: [0, 1, 0], side: [1, 0, 0], tilt: [-Math.sin(TILT), Math.cos(TILT), 0], corner: norm([1, 1, 1]) };
/** Which way the cut faces. Across a corner of a box, it runs through the middle of the box whatever its sizes, so the slice is a hexagon there. */
const facing = (S) => { if (S.cut === "corner" && S.sh === "box") { const o = solDims(S); return norm([1 / o.w, 1 / o.h, 1 / o.d]); } return NORMAL[S.cut] || NORMAL.base; };
/** The plane of the cut: n · p = d, with in-plane axes u and v (u stays level where it can) for drawing it flat.
    t (0–100) slides it from just inside one side of the solid to just inside the other. */
export function solPlane(S) {
    const n = facing(S), M = solSolid(S);
    let lo = Infinity, hi = -Infinity;
    M.faces.forEach((f) => f.p.forEach((q) => { const k = dot(n, q); if (k < lo) lo = k; if (k > hi) hi = k; }));
    const f = 0.03 + (0.94 * clamp(S.t, 0, 100)) / 100;
    const d = lo + (hi - lo) * f + 1e-7;   // never exactly through a corner, so every crossing is a clean one
    const up = Math.abs(n[1]) > 0.9 ? [0, 0, -1] : [0, 1, 0];
    const u = norm(cross(up, n)), v = cross(n, u);
    return { n, d, u, v, lo, hi };
}

/** The cross section: its outline in the plane's own 2D axes (counter-clockwise), and in 3D. */
export function solSection(S) {
    const P = solPlane(S), segs = [];
    solSolid(S).faces.forEach((F) => {
        const s = F.p.map((q) => dot(P.n, q) - P.d), hit = [], m = F.p.length;
        for (let a = 0; a < m; a++) { const b = (a + 1) % m; if ((s[a] < 0) !== (s[b] < 0)) hit.push(lerp(F.p[a], F.p[b], s[a] / (s[a] - s[b]))); }
        if (hit.length === 2) segs.push(hit);
    });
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
    if (S.cut === "corner") return /triangle/.test(name) ? "Near a corner, the slice cuts 3 faces, so it is a triangle." : /hexagon/.test(name) && (sh === "cube" || sh === "box") ? "Through the middle, the slice cuts all 6 faces, so it has 6 sides." : "Each face the slice cuts gives it one side: count the faces it crosses.";
    return "";
}


/* ---------- the numbers ---------- */
const r2 = (x) => Math.round(x * 100) / 100;
const whole = (x) => Math.abs(x - Math.round(x)) < 1e-9;
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** A multiple of π, n over 3 when it doesn't come out whole: "18π", "(32/3)π", "17.49π". */
export function piText(x) {
    if (whole(x)) return Math.round(x) === 1 ? "π" : Math.round(x) + "π";
    if (whole(x * 3)) { const n = Math.round(x * 3), g = gcd(n, 3); return "(" + n / g + "/" + 3 / g + ")π"; }
    return r2(x) + "π";
}
/** A length that may not be whole, to the hundredth, as the class would write and use it. */
const rt = (x) => ({ v: whole(x) ? Math.round(x) : r2(x), eq: whole(x) ? " = " : " ≈ " });

/** The surface area or the volume: { v (as a number, exact), alt (with 3.14 for π), text }. The side of a shape that
    isn't whole is rounded to the hundredth first, the way the steps show it. */
export function solAnswer(S) {
    const o = solDims(S), sa = S.v !== "fill", k = S.sh, P = (x, ap) => ({ v: Math.PI * x, alt: r2(3.14 * x), text: piText(x), pi: true, ap: !!ap }), N = (x, ap) => ({ v: x, alt: x, text: String(r2(x)), ap: !!ap });
    if (sa) {
        if (k === "cube") return N(6 * o.s * o.s);
        if (k === "box") return N(2 * (o.w * o.h + o.d * o.h + o.w * o.d));
        if (k === "tri") return N(o.a * o.b + (o.a + o.b + rt(o.c).v) * o.h, !whole(o.c));
        if (k === "pyr") return N(o.s * o.s + 2 * o.s * rt(o.l).v, !whole(o.l));
        if (k === "cyl") return P(2 * o.r * o.r + 2 * o.r * o.h);
        if (k === "cone") return P(o.r * o.r + r2(o.r * rt(o.l).v), !whole(o.l));
        return P(4 * o.r * o.r);
    }
    if (k === "cube") return N(o.s ** 3);
    if (k === "box") return N(o.w * o.d * o.h);
    if (k === "tri") return N((o.a * o.b * o.h) / 2);
    if (k === "pyr") return N((o.s * o.s * o.h) / 3, !whole((o.s * o.s * o.h) / 3));
    if (k === "cyl") return P(o.r * o.r * o.h);
    if (k === "cone") return P((o.r * o.r * o.h) / 3);
    return P((4 * o.r ** 3) / 3);
}
const u2 = " units²", u3 = " units³";
const say = (A, u) => (A.ap ? "≈ " : "= ") + A.text + u + ".";
/** A second line under an answer in terms of π. */
const about = (A, u) => (A.pi ? "With 3.14 for π, that's about " + A.alt + u + "." : "");
/** The steps the class reveals one at a time: [{ t: the sentence, g: which faces it is about }]. The last one is the answer. */
export function solSteps(S) { const L = stepsOf(S), A = solAnswer(S); L[L.length - 1].more = about(A, S.v === "net" ? u2 : u3); return L; }
function stepsOf(S) {
    const o = solDims(S), k = S.sh, A = solAnswer(S);
    if (S.v === "net") {
        if (k === "cube") return [{ t: "One face: " + o.s + " × " + o.s + " = " + o.s * o.s + ".", g: "a" }, { t: "6 equal faces: 6 × " + o.s * o.s + " " + say(A, u2), g: "all" }];
        if (k === "box") {
            const f = o.w * o.h, d = o.d * o.h, b = o.w * o.d;
            return [{ t: "Top and bottom: 2 × (" + o.w + " × " + o.d + ") = " + 2 * b + ".", g: "c" }, { t: "Front and back: 2 × (" + o.w + " × " + o.h + ") = " + 2 * f + ".", g: "a" }, { t: "Left and right: 2 × (" + o.d + " × " + o.h + ") = " + 2 * d + ".", g: "b" }, { t: "Surface area: " + 2 * b + " + " + 2 * f + " + " + 2 * d + " " + say(A, u2), g: "all" }];
        }
        if (k === "tri") {
            const c = rt(o.c), P = r2(o.a + o.b + c.v), L = r2(P * o.h);
            return [{ t: "Triangles: 2 × (½ × " + o.a + " × " + o.b + ") = " + o.a * o.b + ".", g: "c" }, { t: "The triangle's long side: √(" + o.a + "² + " + o.b + "²)" + c.eq + c.v + ".", g: "x" }, { t: "Rectangles: (" + o.a + " + " + o.b + " + " + c.v + ") × " + o.h + c.eq + L + ".", g: "a" }, { t: "Surface area: " + o.a * o.b + " + " + L + " " + say(A, u2), g: "all" }];
        }
        if (k === "pyr") {
            const l = rt(o.l), T = r2(2 * o.s * l.v);
            return [{ t: "Base: " + o.s + " × " + o.s + " = " + o.s * o.s + ".", g: "c" }, { t: "Slant height: √(" + o.h + "² + " + o.s / 2 + "²)" + l.eq + l.v + ".", g: "x" }, { t: "Triangles: 4 × (½ × " + o.s + " × " + l.v + ")" + l.eq + T + ".", g: "a" }, { t: "Surface area: " + o.s * o.s + " + " + T + " " + say(A, u2), g: "all" }];
        }
        if (k === "cyl") return [{ t: "Circles: 2 × π × " + o.r + "² = " + piText(2 * o.r * o.r) + ".", g: "c" }, { t: "The rectangle is as wide as the circle is round: 2 × π × " + o.r + " = " + piText(2 * o.r) + ".", g: "x" }, { t: "Rectangle: " + piText(2 * o.r) + " × " + o.h + " = " + piText(2 * o.r * o.h) + ".", g: "a" }, { t: "Surface area: " + piText(2 * o.r * o.r) + " + " + piText(2 * o.r * o.h) + " " + say(A, u2), g: "all" }];
        if (k === "cone") {
            const l = rt(o.l), L = r2(o.r * l.v);
            return [{ t: "Base: π × " + o.r + "² = " + piText(o.r * o.r) + ".", g: "c" }, { t: "Slant height: √(" + o.h + "² + " + o.r + "²)" + l.eq + l.v + ".", g: "x" }, { t: "Curved side: π × " + o.r + " × " + l.v + l.eq + piText(L) + ".", g: "a" }, { t: "Surface area: " + piText(o.r * o.r) + " + " + piText(L) + " " + say(A, u2), g: "all" }];
        }
        return [{ t: "A circle as wide as the sphere: π × " + o.r + "² = " + piText(o.r * o.r) + ".", g: "x" }, { t: "The peel covers 4 of those circles: 4 × " + piText(o.r * o.r) + " " + say(A, u2), g: "all" }];
    }
    if (k === "cube" || k === "box") return [{ t: "One layer: " + o.w + " × " + o.d + " = " + o.w * o.d + " cubes." }, { t: o.h + (o.h === 1 ? " layer: " : " layers: ") + o.h + " × " + o.w * o.d + " " + say(A, u3) }];
    if (k === "tri") { const B = (o.a * o.b) / 2; return [{ t: "The base: B = ½ × " + o.a + " × " + o.b + " = " + B + "." }, { t: o.h + (o.h === 1 ? " layer" : " layers") + ", 1 unit tall each: V = Bh = " + B + " × " + o.h + " " + say(A, u3) }]; }
    if (k === "cyl") { const B = o.r * o.r; return [{ t: "The base: B = π × " + o.r + "² = " + piText(B) + "." }, { t: o.h + (o.h === 1 ? " layer" : " layers") + ", 1 unit tall each: V = Bh = " + piText(B) + " × " + o.h + " " + say(A, u3) }]; }
    if (k === "pyr") { const B = o.s * o.s; return [{ t: "The prism with the same base and height: " + B + " × " + o.h + " = " + B * o.h + "." }, { t: "3 pyramids fill it, so V = " + B * o.h + " ÷ 3 " + say(A, u3) }]; }
    if (k === "cone") { const B = o.r * o.r; return [{ t: "The cylinder with the same base and height: " + piText(B) + " × " + o.h + " = " + piText(B * o.h) + "." }, { t: "3 cones fill it, so V = " + piText(B * o.h) + " ÷ 3 " + say(A, u3) }]; }
    const C = 2 * o.r ** 3;
    return [{ t: "The cylinder that just fits around it: π × " + o.r + "² × " + 2 * o.r + " = " + piText(C) + "." }, { t: "The sphere fills 2/3 of it: V = 2/3 × " + piText(C) + " " + say(A, u3) }];
}
/** The question for the view that's up. */
export function solQ(S) {
    const nm = SL_SHAPES[S.sh].name.toLowerCase();
    if (S.v === "cut") return "Slice the " + nm + " " + slCutName(S.sh, S.cut).toLowerCase() + ". What shape is the slice?";
    return S.v === "net" ? (S.sh === "sph" ? "Peel the sphere. What is its surface area?" : "Unfold the " + nm + ". What is its surface area?") : "Fill the " + nm + ". What is its volume?";
}
/** What the shape's sizes are, in a line. */
export function solSizes(S) {
    const o = solDims(S), u = " unit", s = (n) => n + u + (n === 1 ? "" : "s");
    if (S.sh === "cube") return "Each edge " + s(o.s);
    if (S.sh === "box") return o.w + " by " + o.d + " by " + s(o.h);
    if (S.sh === "tri") return "Right triangle base, legs " + o.a + " and " + o.b + ". Height " + o.h;
    if (S.sh === "pyr") return "Base " + o.s + " by " + o.s + ", height " + o.h;
    return S.sh === "sph" ? "Radius " + s(o.r) : "Radius " + o.r + ", height " + o.h;
}
/** How many fills there are: layers one unit tall, or pours into the prism or cylinder it fits (the sphere's one pour fills 2/3). */
export const solMax = (S) => (S.sh === "pyr" || S.sh === "cone" ? 3 : S.sh === "sph" ? 1 : solDims(S).h);
const pours = (S) => S.sh === "pyr" || S.sh === "cone" || S.sh === "sph";
/** What's in it so far, for the line under the picture. */
export function solFilled(S) {
    const o = solDims(S), n = S.n;
    if (S.sh === "sph") return n ? "One sphere fills 2/3 of the cylinder that fits around it." : "Pour the sphere into the cylinder that fits around it.";
    if (pours(S)) { const a = S.sh === "pyr" ? ["pyramid", "prism"] : ["cone", "cylinder"]; return n ? n + " " + a[0] + (n === 1 ? "" : "s") + " fill" + (n === 1 ? "s " : " ") + (n === 3 ? "the whole " : n + "/3 of the ") + a[1] + "." : "Same base, same height. How many " + a[0] + "s fill the " + a[1] + "?"; }
    if (!n) return "Fill it with layers 1 unit tall.";
    const L = n + (n === 1 ? " layer" : " layers");
    if (S.sh === "cube" || S.sh === "box") return L + " of " + o.w * o.d + (o.w * o.d === 1 ? " cube: " : " cubes: ") + n * o.w * o.d + " so far.";
    return L + ", each as big as the base.";
}
/** The minimized chip. */
export function solInfo(S) { const sec = solSection(S); return Object.assign({ sec }, solName(sec.pts, S.sh)); }
export function solChip(S) {
    const nm = SL_SHAPES[S.sh].name; if (S.v !== "cut") { const A = solAnswer(S), done = solDone(S); return nm + ", " + (S.v === "net" ? "SA" : "V") + (done && A.ap ? " ≈ " : " = ") + (done ? A.text : "?"); }
    const i = solInfo(S); return nm + (S.name && i.name ? ": " + i.name : ", sliced");
}
/** Is the answer on the board? */
export const solDone = (S) => (S.v === "cut" ? S.name : S.s >= solSteps(S).length);

/* ---------- the picture ---------- */
/* solScene(S) -> { objs: [{ at: [x, y] (moved over on the screen), polys, lines, labels, floor }], fit, flat }
   polys  { p, n?, c: which color (a, b, c, cut), o: how solid (1, or less for glass) }, corners counter-clockwise from outside
   lines  { p, c: "ink" or "cut", o, w: how thick (1 is an edge) }
   labels { p, from: the label sits away from here, t, k: "dim", "area" or "ask" (or left, above, below: beside the picture), o }
   S may hold in-between values (t, f, n, lift as numbers), so every move is drawn from the same model. */
const D90 = Math.PI / 2;

/** Cut faces and lines with the plane n·p = d: what's below it and what's above it. */
export function solSplit(M, n, d) {
    const lo = { faces: [], lines: [] }, hi = { faces: [], lines: [] };
    M.faces.forEach((F) => {
        const s = F.p.map((q) => dot(n, q) - d), up = s.some((x) => x >= 0), dn = s.some((x) => x < 0);
        if (!up) { lo.faces.push(F); return; } if (!dn) { hi.faces.push(F); return; }
        const A = { p: [], g: F.g }, B = { p: [], g: F.g }; if (F.n) { A.n = []; B.n = []; }
        const put = (X, q, m) => { X.p.push(q); if (F.n) X.n.push(m); };
        F.p.forEach((q, i) => {
            const j = (i + 1) % F.p.length, m = F.n && F.n[i]; put(s[i] < 0 ? A : B, q, m);
            if ((s[i] < 0) !== (s[j] < 0)) { const f = s[i] / (s[i] - s[j]), c = lerp(q, F.p[j], f), cn = F.n && lerp(m, F.n[j], f); put(A, c, cn); put(B, c, cn); }
        });
        lo.faces.push(A); hi.faces.push(B);
    });
    M.lines.forEach((L) => {
        let on = null, side = 0;
        for (let i = 0; i < L.length - 1; i++) {
            const a = dot(n, L[i]) - d, b = dot(n, L[i + 1]) - d, X = a < 0 ? lo : hi;
            if (!on || side !== (a < 0)) { on = [L[i]]; X.lines.push(on); side = a < 0; }
            if ((a < 0) === (b < 0)) on.push(L[i + 1]);
            else { const c = lerp(L[i], L[i + 1], a / (a - b)); on.push(c); on = [c, L[i + 1]]; (b < 0 ? lo : hi).lines.push(on); side = b < 0; }
        }
    });
    return { lo, hi };
}
const moved = (q, v) => [q[0] + v[0], q[1] + v[1], q[2] + v[2]];
const shift = (F, v) => Object.assign({}, F, { p: F.p.map((q) => moved(q, v)) });

function sceneCut(S) {
    const M = solSolid(S), sec = solSection(S), P = sec.P, { lo, hi } = solSplit(M, P.n, P.d), lift = +S.lift, up = P.n.map((c) => c * lift * M.reach * 0.62);
    const polys = [], lines = [], o = mix(0.2, 1, lift);
    lo.faces.forEach((F) => polys.push({ p: F.p, n: F.n, c: "a", o: 1 }));
    lo.lines.forEach((L) => lines.push({ p: L, c: "ink", o: 0.95, w: 1 }));
    if (sec.p3.length > 2) {
        const cap = sec.p3, loop = cap.concat([cap[0]]);
        polys.push({ p: cap, c: "cut", o: 1, cap: 1 }); lines.push({ p: loop, c: "cut", o: 1, w: 1.5 });
        if (lift > 0.02) { polys.push({ p: cap.map((q) => moved(q, up)).reverse(), c: "cut", o: 1, cap: 1 }); lines.push({ p: loop.map((q) => moved(q, up)), c: "cut", o: 1, w: 1.5 }); }
    }
    hi.faces.forEach((F) => { const G = shift(F, up); polys.push({ p: G.p, n: G.n, c: "a", o: o > 0.97 ? 1 : o }); });
    hi.lines.forEach((L) => lines.push({ p: L.map((q) => moved(q, up)), c: "ink", o: mix(0.55, 0.95, lift), w: mix(0.7, 1, lift) }));
    const mid2 = up.map((c) => c / 2);
    return { objs: [{ at: [0, 0], polys, lines, labels: [], floor: { y: -solDims(S).h / 2, r: M.reach } }], fit: { R: M.reach * (1 + 0.36 * lift), c: mid2 }, flat: 0 };
}

/** How the net opens: the bases first, then the sides. f runs 0 (folded) to 1 (flat). */
const opened = (f) => ({ b: ease(f / 0.6), w: ease((f - 0.22) / 0.78) });
/** The way to look at the flat net straight on, blended in as it opens: { yaw, pitch }. */
export function solTurn(S) {
    const o = solDims(S), e = ease(S.f / 100), to = S.sh === "pyr" ? 90 : S.sh === "cone" ? (Math.atan2(o.r, o.h) * 180) / Math.PI : 0;
    return { yaw: Math.round(mix(TURN.yaw, 0, e)), pitch: Math.round(mix(TURN.pitch, to, e)) };
}
/** The net, part way open: faces { p, n?, g, base? } and lines. Every face keeps its true size and shape the whole way. */
export function solNet(S) {
    const o = solDims(S), f = clamp(S.f / 100, 0, 1), k = S.sh, op = opened(f), faces = [], lines = [];
    const close = (l) => l.concat([l[0]]);
    if (k === "sph") return peel(o.r, f);
    const base = baseOf(k, o), n = base.length, lo = -o.h / 2, hi = o.h / 2, round = k === "cyl" || k === "cone";
    if (k === "pyr") {
        faces.push({ p: base.map(([x, z]) => [x, lo, z]), g: "c" }); lines.push(close(faces[0].p));
        const psi = Math.PI - Math.atan2(o.h, o.s / 2);   // the side leans in: from lying flat (0) round to this
        const a = mix(psi, 0, ease(f)), out = Math.cos(a) * o.l, y = Math.sin(a) * o.l;
        base.forEach(([x0, z0], i) => { const [x1, z1] = base[(i + 1) % n], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, m = norm([mx, 0, mz]), tip = [mx + m[0] * out, lo + y, mz + m[2] * out]; faces.push({ p: [[x0, lo, z0], [x1, lo, z1], tip], g: "a" }); lines.push([[x0, lo, z0], tip, [x1, lo, z1]]); });
        return { faces, lines };
    }
    if (k === "cone") {
        /* paper rolled as a cone stays paper: at every stage it is part of a wider, flatter cone with the same slant */
        const l = o.l, rho = mix(o.r, l, op.w), H = Math.sqrt(Math.max(0, l * l - rho * rho)), g0 = [0, -o.h / l, o.r / l], n0 = [0, o.r / l, o.h / l], gl = [0, -H / l, rho / l], nl = [0, rho / l, H / l], tip = [0, hi, 0];
        const at = (i) => { const a = (((i - 0.5) / SL_SEG) * TAU * o.r) / rho, q = [rho * Math.sin(a), -H, rho * Math.cos(a)], g = dot(q, gl), m = dot(q, nl); return [q[0], tip[1] + g * g0[1] + m * n0[1], tip[2] + g * g0[2] + m * n0[2]]; };
        const nr = (i) => { const a = (((i - 0.5) / SL_SEG) * TAU * o.r) / rho, q = [(H / l) * Math.sin(a), rho / l, (H / l) * Math.cos(a)], g = dot(q, gl), m = dot(q, nl); return [q[0], g * g0[1] + m * n0[1], g * g0[2] + m * n0[2]]; };
        const half = SL_SEG / 2, arc = []; for (let i = -half + 1; i <= half + 1; i++) arc.push(at(i));
        for (let i = -half + 1; i <= half; i++) { const a = nr(i), b = nr(i + 1); faces.push({ p: [at(i), at(i + 1), tip], n: [a, b, norm(moved(a, b))], g: "a" }); }
        lines.push([tip, ...arc, tip]);
        const th = mix(Math.PI, TAU - Math.atan2(o.h, o.r), op.b), w = [0, Math.sin(th), Math.cos(th)], disc = base.map(([x, z]) => [x, lo + w[1] * (o.r - z), o.r + w[2] * (o.r - z)]);
        faces.push({ p: disc, g: "c", base: 1 }); lines.push(close(disc));
        return { faces, lines };
    }
    /* a prism or a cylinder: the sides stay in one strip, the bases hang from the front one */
    const len = base.map(([x, z], i) => { const q = base[(i + 1) % n]; return Math.hypot(q[0] - x, q[1] - z); }), dir = base.map(([x, z], i) => { const q = base[(i + 1) % n]; return Math.atan2(-(q[1] - z), q[0] - x); });
    const turn = (i) => { let d = dir[(i + n) % n] - dir[(i + n - 1) % n]; while (d < 0) d += TAU; return d; }, right = Math.floor(n / 2), zf = base[0][1], wall = [];
    const put = (i, a, b, h) => { wall[i] = { a, b, h }; };
    put(0, base[0], base[1 % n], 0);
    for (let i = 1, p = base[1 % n], h = 0; i <= right; i++) { h += turn(i) * (1 - op.w); const q = [p[0] + len[i] * Math.cos(h), p[1] - len[i] * Math.sin(h)]; put(i, p, q, h); p = q; }
    for (let i = n - 1, p = base[0], h = 0; i > right; i--) { h -= turn(i + 1) * (1 - op.w); const q = [p[0] - len[i] * Math.cos(h), p[1] + len[i] * Math.sin(h)]; put(i, q, p, h); p = q; }
    const V = ([x, z], y) => [x, y, z];
    wall.forEach((w, i) => {
        const F = { p: [V(w.a, lo), V(w.b, lo), V(w.b, hi), V(w.a, hi)], g: k === "box" && i % 2 ? "b" : "a", wall: i };
        if (round) { const half = (turn(i) * (1 - op.w)) / 2, nn = (h) => [Math.sin(h), 0, Math.cos(h)], a = nn(w.h - half), b = nn(w.h + half); F.n = [a, b, b, a]; } else lines.push(close(F.p));
        faces.push(F);
    });
    if (round) { const l = wall[right + 1], r = wall[right], walk = []; for (let j = right + 1; j < n; j++) walk.push(wall[j].a); for (let j = 0; j <= right; j++) walk.push(wall[j].a); walk.push(r.b); lines.push([...walk.map((q) => V(q, lo)), ...walk.slice().reverse().map((q) => V(q, hi)), V(l.a, lo)]); }
    const be = op.b * D90;
    [[lo, -1], [hi, 1]].forEach(([y, sg]) => { const p = base.map(([x, z]) => { const q = zf - z; return [x, y + sg * q * Math.sin(be), zf - q * Math.cos(be)]; }); faces.push({ p: sg < 0 ? p.slice().reverse() : p, g: "c", base: sg }); lines.push(close(p)); });
    return { faces, lines };
}
export const SL_GORES = 12;
/** A sphere's skin cut into 12 strips from pole to pole and rolled out flat. The strips keep the sphere's area. */
function peel(r, f) {
    const e = ease(f), kap = (1 - e) / r, faces = [], lines = [], bend = (k, u) => (k < 1e-6 ? [u, 0] : [Math.sin(k * u) / k, (1 - Math.cos(k * u)) / k]), step = TAU / SL_GORES, NX = 4, NY = 18;
    const at = (g, x, y) => {
        const lam = (g - SL_GORES / 2 + 0.5) * step, phi = Math.PI * (y / NY - 0.5), w = r * Math.cos(phi) * step * (x / NX - 0.5), [cx, cz] = bend(kap, r * lam), a = kap * r * lam, T = [Math.cos(a), 0, -Math.sin(a)], N = [Math.sin(a), 0, Math.cos(a)];
        const [up, back] = bend(kap, r * phi), [side, in2] = bend(Math.cos(phi) > 1e-6 ? (1 - e) / (r * Math.cos(phi)) : 0, w);
        return [cx + T[0] * side - N[0] * (back + in2), up, r - cz + T[2] * side - N[2] * (back + in2)];
    };
    for (let g = 0; g < SL_GORES; g++) {
        const G = []; for (let y = 0; y <= NY; y++) { const row = []; for (let x = 0; x <= NX; x++) row.push(at(g, x, y)); G.push(row); }
        for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
            const p = [G[y][x], G[y][x + 1], G[y + 1][x + 1], G[y + 1][x]], q = y === 0 ? [p[0], p[2], p[3]] : y === NY - 1 ? [p[0], p[1], p[2]] : p, flat = e > 0.999 ? [0, 0, 1] : null;
            /* the skin's normal: the sphere's own while it is whole, blended to facing front */
            const nn = (X, Y) => { if (flat) return flat; const u = [G[Y][Math.min(NX, X + 1)], G[Y][Math.max(0, X - 1)]], v = [G[Math.min(NY, Y + 1)][X], G[Math.max(0, Y - 1)][X]], c = cross(moved(u[0], u[1].map((z) => -z)), moved(v[0], v[1].map((z) => -z))); return Math.hypot(c[0], c[1], c[2]) < 1e-6 ? norm([0, Y ? 1 : -1, 0]) : norm(c); };
            const ns = [nn(x, y), nn(x + 1, y), nn(x + 1, y + 1), nn(x, y + 1)];
            faces.push({ p: q, n: y === 0 ? [ns[0], ns[2], ns[3]] : y === NY - 1 ? [ns[0], ns[1], ns[2]] : ns, g: "a" });
        }
        lines.push([...G.map((row) => row[0]), ...G.slice().reverse().map((row) => row[NX])]);
    }
    return { faces, lines };
}

/** A size on the folded solid: the front edges, each label just outside its edge. */
function standLabels(S, o) {
    const d = solDims(S), x = [], lo = -d.h / 2, hi = d.h / 2, k = S.sh, put = (p, from, t) => x.push({ p, from, t: String(t), k: "dim", o });
    if (k === "cube" || k === "box") { put([0, lo, d.d / 2], [0, 0, 0], d.w); put([d.w / 2, lo, 0], [0, 0, 0], d.d); put([-d.w / 2, 0, d.d / 2], [d.w / 2, 0, 0], d.h); }
    if (k === "tri") { put([0, lo, d.b / 2], [0, 0, 0], d.a); put([-d.a / 2, hi, 0], [0, 0, 0], d.b); put([d.a / 2, 0, d.b / 2], [-d.a / 2, 0, 0], d.h); }
    const by = (kind, t) => x.push({ t, k: kind, o });   // round or pointed: beside the picture, wherever it is turned
    if (k === "pyr") { put([0, lo, d.s / 2], [0, 0, 0], d.s); put([d.s / 2, lo, 0], [0, 0, 0], d.s); by("left", "h = " + d.h); }
    if (k === "cyl") { by("above", "r = " + d.r); by("left", "h = " + d.h); }
    if (k === "cone") { by("below", "r = " + d.r); by("left", "h = " + d.h); }
    if (k === "sph") by("below", "r = " + d.r);
    return x;
}
/** The sizes along the flat net's outside edges, and each face's area once its step is up. */
function netLabels(S, net, o) {
    const d = solDims(S), x = [], k = S.sh, n = S.s, st = solSteps(S), lit = (g) => st.slice(0, n).some((q) => q.g === g || q.g === "all"), put = (p, from, t, kind) => x.push({ p, from, t: String(t), k: kind || "dim", o });
    const F = net.faces, W = (i) => F.find((q) => q.wall === i), top = (q) => mid([q.p[2], q.p[3]]), c = (q) => mid(q.p), ct = F.find((q) => q.base === 1), cb = F.find((q) => q.base === -1);
    const area = (q, t) => put(c(q), c(q), t, "area");
    if (k === "cube" || k === "box") {
        [1, 2, 3].forEach((i) => put(top(W(i)), c(W(i)), i === 2 ? d.w : d.d)); put(mid([W(3).p[0], W(3).p[3]]), c(W(3)), d.h);
        put(mid([ct.p[2], ct.p[3]]), c(ct), d.w); put(mid([cb.p[0], cb.p[3]]), c(cb), d.d);
        const all = k === "cube" && n >= st.length;
        F.forEach((q) => { const g = q.g; if (k === "cube" ? all || (n && q.wall === 0) : lit(g)) area(q, k === "cube" ? d.s * d.s : g === "c" ? d.w * d.d : g === "a" ? d.w * d.h : d.d * d.h); });
    }
    if (k === "tri") {
        const l = rt(d.c), long = n >= 2;
        put(top(W(1)), c(W(1)), long ? l.v : "?", long ? "dim" : "ask"); put(top(W(2)), c(W(2)), d.b); put(mid([W(2).p[0], W(2).p[3]]), c(W(2)), d.h);
        put(mid([cb.p[0], cb.p[2]]), c(cb), d.b); put(mid([W(0).p[2], W(0).p[3]]), moved(mid([W(0).p[2], W(0).p[3]]), [0, 1, 0]), d.a);
        if (lit("c")) [ct, cb].forEach((q) => area(q, (d.a * d.b) / 2)); if (n >= 3) [[0, d.a], [1, l.v], [2, d.b]].forEach(([i, w]) => area(W(i), r2(w * d.h)));
    }
    if (k === "pyr") {
        const l = rt(d.l), t = F[1], tip = t.p[2], m = mid([t.p[0], t.p[1]]);
        { const e = lerp(t.p[0], t.p[1], 0.22); put(e, moved(e, [0, 0, 1]), d.s); }
        x.push({ p: mid([m, tip]), from: moved(mid([m, tip]), [1, 0, 0]), t: n >= 2 ? String(l.v) : "?", k: n >= 2 ? "dim" : "ask", o, line: [m, tip] });
        if (lit("c")) area(F[0], d.s * d.s); if (n >= 3) F.slice(2).forEach((q) => area(q, r2((d.s * l.v) / 2)));
    }
    if (k === "cyl") {
        const L = W(Math.floor(SL_SEG / 2) + 1), Z = W(Math.floor(SL_SEG / 2)), all = mid([L.p[3], Z.p[2]]), m = c(W(0)), q = [L.p[3][0] * 0.5 + W(0).p[3][0] * 0.5, L.p[3][1], L.p[3][2]];
        put(q, moved(q, [0, -1, 0]), n >= 2 ? piText(2 * d.r) : "?", n >= 2 ? "dim" : "ask"); put(mid([L.p[0], L.p[3]]), all, d.h);
        const C = mid([mid(ct.p.slice(0, 32)), mid(ct.p.slice(32))]); x.push({ p: moved(C, [d.r / 2, 0, 0]), from: moved(C, [d.r / 2, -1, 0]), t: String(d.r), k: "dim", o, line: [C, moved(C, [d.r, 0, 0])] });
        if (lit("c")) { put(moved(C, [0, -d.r * 0.42, 0]), C, piText(d.r * d.r), "area"); area(cb, piText(d.r * d.r)); } if (n >= 3) put(m, m, piText(2 * d.r * d.h), "area");
    }
    if (k === "cone") {
        const l = rt(d.l), i = SL_SEG, tip = F[0].p[2], end = F[i - 1].p[1], cc = c(ct || F[i]), r1 = moved(cc, [d.r, 0, 0]), low = mid([F[i / 2 - 1].p[0], F[i / 2 - 1].p[1]]), m = lerp(tip, low, 0.62);
        put(mid([tip, end]), m, n >= 2 ? l.v : "?", n >= 2 ? "dim" : "ask"); x.push({ p: moved(cc, [d.r / 2, 0, 0]), from: moved(mid([cc, r1]), lerp(cc, low, -1).map((v, j) => cc[j] - v)), t: String(d.r), k: "dim", o, line: [cc, r1] });
        if (lit("c")) { const q = lerp(cc, low, -0.42); put(q, q, piText(d.r * d.r), "area"); } if (n >= 3) put(m, m, piText(r2(d.r * l.v)), "area");
    }
    if (k === "sph") { const q = [0, 0, d.r]; if (n >= 2) put(q, q, piText(4 * d.r * d.r), "area"); }
    return x;
}
function sceneNet(S) {
    const net = solNet(S), f = clamp(S.f / 100, 0, 1), n = S.s, st = solSteps(S), g = n && n <= st.length ? st[n - 1].g : "all", polys = [], lines = [];
    const on = (F) => g === "all" || g === "x" || g === F.g;
    net.faces.forEach((F, i) => polys.push({ p: F.p, n: F.n, c: S.sh === "cube" ? "a" : F.g, o: 1, dim: S.sh === "cube" && n === 1 ? F.wall !== 0 : !on(F) }));
    net.lines.forEach((L) => lines.push({ p: L, c: "ink", o: S.sh === "sph" ? clamp(f * 6, 0.15, 0.9) : 0.95, w: 1 }));
    const labels = f < 0.3 ? standLabels(S, 1 - f / 0.3) : f > 0.86 ? netLabels(S, net, (f - 0.86) / 0.14) : [];
    labels.forEach((l) => { if (l.line) lines.push({ p: l.line, c: "cut", o: l.o, w: 1.1, over: 1 }); });
    return { objs: [{ at: [0, 0], polys, lines, labels, floor: f < 0.5 ? { y: -solDims(S).h / 2, r: solSolid(S).reach, o: 1 - 2 * f } : null }], fit: { R: solSolid(S).reach, c: [0, 0, 0] }, flat: ease(f / 0.75) };
}

/** Water in a pointed shape or a ball: how high it stands (0 to 1) when it holds v (0 to 1) of what fits. */
export function solLevel(sh, v) {
    if (v <= 0) return 0; if (v >= 1) return 1;
    if (sh === "sph") { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (m * m * (3 - 2 * m) < v) a = m; else b = m; } return (a + b) / 2; }
    return 1 - Math.cbrt(1 - v);
}
const glass = (M, polys, lines, o = 0.13) => { M.faces.forEach((F) => polys.push({ p: F.p, n: F.n, c: "ink", o, glass: 1 })); M.lines.forEach((L) => lines.push({ p: L, c: "ink", o: 0.8, w: 0.9 })); };
function sceneFill(S) {
    const o = solDims(S), M = solSolid(S), lo = -o.h / 2, n = clamp(+S.n, 0, solMax(S));
    if (!pours(S)) {
        const polys = [], lines = [], k = Math.floor(n + 1e-6), part = n - k, base = baseOf(S.sh, o), cubes = S.sh === "cube" || S.sh === "box";
        const layer = (i, y, top) => {
            const c = top ? "c" : "a", e = 0.025;
            if (cubes) {   // only the cubes a student could see, each a little apart from the next
                const X = (q) => -o.w / 2 + q, Z = (q) => o.d / 2 - q, g = 0.035, y0 = y + g, y1 = y + 1 - g;
                for (let a = 0; a < o.w; a++) { polys.push({ p: [[X(a + g), y0, Z(e)], [X(a + 1 - g), y0, Z(e)], [X(a + 1 - g), y1, Z(e)], [X(a + g), y1, Z(e)]], c, o: 1 }, { p: [[X(a + 1 - g), y0, Z(o.d - e)], [X(a + g), y0, Z(o.d - e)], [X(a + g), y1, Z(o.d - e)], [X(a + 1 - g), y1, Z(o.d - e)]], c, o: 1 }); }
                for (let b = 0; b < o.d; b++) { polys.push({ p: [[X(o.w - e), y0, Z(b + g)], [X(o.w - e), y0, Z(b + 1 - g)], [X(o.w - e), y1, Z(b + 1 - g)], [X(o.w - e), y1, Z(b + g)]], c, o: 1 }, { p: [[X(e), y0, Z(b + 1 - g)], [X(e), y0, Z(b + g)], [X(e), y1, Z(b + g)], [X(e), y1, Z(b + 1 - g)]], c, o: 1 }); }
                if (top) for (let a = 0; a < o.w; a++) for (let b = 0; b < o.d; b++) polys.push({ p: [[X(a + g), y + 1 - e, Z(b + g)], [X(a + 1 - g), y + 1 - e, Z(b + g)], [X(a + 1 - g), y + 1 - e, Z(b + 1 - g)], [X(a + g), y + 1 - e, Z(b + 1 - g)]], c, o: 1 });
                const q = 0.06, core = prism(rect(o.w - 2 * q, o.d - 2 * q), 1 - 0.12); core.faces.forEach((F) => polys.push({ p: F.p.map((v) => [v[0], v[1] + y + 0.5, v[2]]), c: "deep", o: 1 }));
            } else {
                const s = 1 - 2 * e / Math.max(1, S.sh === "cyl" ? o.r : Math.min(o.a, o.b) / 3), slab = prism(base.map(([x, z]) => [x * s, z * s]), 0.93, S.sh === "cyl");
                slab.faces.forEach((F) => polys.push({ p: F.p.map((v) => [v[0], v[1] + y + 0.5, v[2]]), n: F.n, c, o: 1 }));
                slab.lines.forEach((L) => lines.push({ p: L.map((v) => [v[0], v[1] + y + 0.5, v[2]]), c: "ink", o: 0.5, w: 0.5 }));
            }
        };
        for (let i = 0; i < k; i++) layer(i, lo + i, part < 0.02 && i === k - 1);
        if (part > 0.02) layer(k, lo + k + (1 - ease(part)) * (o.h - k + 0.6), true);
        glass(M, polys, lines);
        return { objs: [{ at: [0, 0], polys, lines, labels: standLabels(S, 1), floor: { y: lo, r: M.reach } }], fit: { R: M.reach * 1.02, c: [0, 0, 0] }, flat: 0 };
    }
    /* pour it into the prism or cylinder that it fits */
    const sph = S.sh === "sph", can = sph || S.sh === "cone" ? { sh: "cyl", z: [o.r, o.h] } : { sh: "box", z: [o.s, o.s, o.h] }, B = solSolid(can), k = Math.min(solMax(S), Math.floor(n + 1e-6)), part = n - k, full = solMax(S);
    const left = { polys: [], lines: [], labels: standLabels(S, 1) }, right = { polys: [], lines: [], labels: [] };
    const have = part > 0.001 ? 1 - part : k >= full ? 0 : 1, y = lo + solLevel(S.sh, have) * o.h, up = [0, 1, 0];
    const pool = (X, m, at, c) => { const cut = solSplit(m, up, at); cut.lo.faces.forEach((F) => X.polys.push({ p: F.p.map((v) => v.map((q, j) => q * (j === 1 ? 1 : 0.985))), n: F.n, c, o: 1 })); };
    const lid = (X, m, at, c) => { const segs = []; m.faces.forEach((F) => { const s = F.p.map((q) => q[1] - at), hit = []; F.p.forEach((q, i) => { const j = (i + 1) % F.p.length; if ((s[i] < 0) !== (s[j] < 0)) hit.push(lerp(q, F.p[j], s[i] / (s[i] - s[j]))); }); if (hit.length === 2) segs.push(hit); }); const l = chain(segs); if (l.length > 2) { const u = l.map((q) => [q[0] * 0.985, at, q[2] * 0.985]); const a = area(u.map((q) => [q[0], -q[2]])); if (a < 0) u.reverse(); X.polys.push({ p: u, c: c + "2", o: 1 }); X.lines.push({ p: u.concat([u[0]]), c: "ink", o: 0.75, w: 0.7 }); } };
    if (have > 0.002) { pool(left, M, have >= 1 ? o.h : y, "a"); if (have < 1) lid(left, M, y, "a"); }
    glass(M, left.polys, left.lines);
    const share = (sph ? 2 / 3 : 1 / 3) * n, ry = lo + share * o.h - 1e-4;
    if (share > 0.002) { pool(right, B, ry, "a"); lid(right, B, ry, "a"); }
    glass(B, right.polys, right.lines);
    const ringAt = (q) => { const b = baseOf(can.sh, solDims(can)).map(([x, z]) => [x * 1.002, lo + o.h * q, z * 1.002]); right.lines.push({ p: b.concat([b[0]]), c: "ink", o: 0.4, w: 0.5 }); };
    ringAt(1 / 3); ringAt(2 / 3);
    const w = Math.max(M.reach, B.reach), gap = w * 0.96; left.at = [-gap, 0]; right.at = [gap, 0]; left.floor = { y: lo, r: M.reach }; right.floor = { y: lo, r: B.reach };
    return { objs: [left, right], fit: { R: w, c: [0, 0, 0], wide: gap + w * 0.98 }, flat: 0 };
}
/** Everything to draw, from the state. */
export const solScene = (S) => (S.v === "net" ? sceneNet(S) : S.v === "fill" ? sceneFill(S) : sceneCut(S));
