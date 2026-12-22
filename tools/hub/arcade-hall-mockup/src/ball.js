/* A soccer ball to kick round the hall, and a goal to find. makeBall(T, o) -> { at: {x, y, z}, r, kick(dx, dz, power), step(dt, me),
   ray(p, d) -> distance or 0, reset(x, z) (no numbers: back to START), moving, goals, end() }. o: { scene, mats, C, calm, solids: [[x, z, r, stopId | ""]], put(kind, shape),
   mirror(mesh) (once: its reflection), on: { hit(stopId | "", speed, x, z), wall(speed), goal(x, y, z), bounce(speed), kick(power) } }. me: { x, z, vx, vz } or null when nobody is walking.
   Also send(x, y, z, vx, vy, vz): put it somewhere, already moving (tests).
   The ball and the net are one mesh, so the pair costs one draw and its reflection one more. The graphics chip turns the ball, squashes it
   and lets the net give and ripple; the sums in here only move one point about, in small steps. */
import * as G from "@repo/shape3d.js";
import { geo } from "@repo/kid3d.js";
import { flat } from "./kit.js";
import { STOPS, stop } from "./stations.js";
import { X, Z } from "./size.js";
const { rgb, tint, mul, unit, lerp, cross, dot, tube, lathe, ell, turned, WORLD, TAU, D2R, clamp, smooth } = G;
export const START = { x: 46, z: 236 }, GOAL = { x: -190, z: 432, yaw: 180, w: 104, h: 62, d: 34 };

const R = 12, STEP = 1 / 240, PULL = 640, FAST = 880;       // its size, the longest small step, gravity, top speed
const DRY = 46, AIR = 0.52;                                  // what slows a rolling ball: a steady drag, and more the faster it goes
const FEET = 18, POST = 2.8, NX = GOAL.w / 2 + POST, RAIL = 14, BACK = GOAL.d + 1;   // a student's feet; the posts; the net's sides, its top edge and its foot (measured in from the goal line)
const WX = X - 8 - R, WZ0 = -Z + 3 + R, WZ1 = Z - 6 - R;     // where the walls stop it
const OUT = unit([0, BACK - RAIL, GOAL.h + POST - 1.2]), BACKD = OUT[2] * BACK + OUT[1] * 1.2;   // the way the sloped back of the net faces, and how far off it is

/* ---------- how it looks ---------- */
/** One leather panel: rings of points from its middle to its seam, rounded over at the edge. rows: [how far out, height, tilt, color]. */
function panel(out, c, corners, rows) {
    const n = corners.length, m = 2, rim = [], N = n * m; for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) rim.push(unit(lerp(corners[k], corners[(k + 1) % n], j / m)));
    const first = out.p.length / 3, add = (d, h, tilt, away, col) => { const v = unit([d[0] + away[0] * tilt, d[1] + away[1] * tilt, d[2] + away[2] * tilt]); out.p.push(d[0] * h, d[1] * h, d[2] * h); out.n.push(...v); out.c.push(...col); };
    add(c, R, 0, c, rows[0][3]); rows.slice(1).forEach(([f, h, tilt, col]) => rim.forEach((b) => { const d = unit(lerp(c, b, f)); add(d, R * h, tilt, unit(G.sub(b, mul(c, dot(b, c)))), col); }));
    for (let k = 0; k < N; k++) out.i.push(first, first + 1 + k, first + 1 + ((k + 1) % N));
    for (let r = 2; r < rows.length; r++) { if (rows[r][0] === rows[r - 1][0]) continue; const a = first + 1 + (r - 2) * N, b = a + N; for (let k = 0; k < N; k++) { const q = (k + 1) % N; out.i.push(a + k, b + k, b + q, a + k, b + q, a + q); } }
}
/** The classic ball: 12 five-sided patches on an icosahedron's corners and 20 white six-sided ones between them. */
function leather(C) {
    const g = (1 + Math.sqrt(5)) / 2, V = []; for (const a of [1, -1]) for (const b of [g, -g]) V.push(unit([0, a, b]), unit([a, b, 0]), unit([b, 0, a]));
    const out = { p: [], n: [], c: [], i: [] }, near = (a, b) => a !== b && dot(V[a], V[b]) > 0.4, round = (c, pts) => { const x = unit(G.sub(pts[0], mul(c, dot(pts[0], c)))), y = cross(c, x); return pts.sort((p, q) => Math.atan2(dot(p, y), dot(p, x)) - Math.atan2(dot(q, y), dot(q, x))); };
    const white = rgb("#F7F9FD"), navy = tint(C.nv, C.bl, 0.16), seam = mul(C.nv, 0.42), cut = (a, b) => unit(lerp(V[a], V[b], 1 / 3));
    const HEX = [[0, 1, 0, white], [0.55, 1, 0, white], [0.86, 0.998, 0.1, mul(white, 0.94)], [0.945, 0.986, 0.42, mul(white, 0.7)], [1, 0.958, 0.85, seam]];
    const PEN = [[0, 1, 0, navy], [0.6, 1, 0, navy], [0.6, 1, 0, C.am], [0.71, 1, 0.02, C.am], [0.71, 1, 0.02, navy], [0.93, 0.988, 0.4, mul(navy, 0.8)], [1, 0.958, 0.85, mul(seam, 0.7)]];
    for (let a = 0; a < 12; a++) { const nb = V.map((_, b) => b).filter((b) => near(a, b)); panel(out, V[a], round(V[a], nb.map((b) => cut(a, b))), PEN); for (const b of nb) for (const c of nb) if (a < b && b < c && near(b, c)) panel(out, unit(G.add(G.add(V[a], V[b]), V[c])), round(unit(G.add(G.add(V[a], V[b]), V[c])), [cut(a, b), cut(b, a), cut(b, c), cut(c, b), cut(c, a), cut(a, c)]), HEX); }
    return out;
}
/** A honeycomb over a flat outline (going round the left way), cut off cleanly where the frame is: strands [a0, b0, a1, b1]. */
function honey(poly, wide) {
    const out = [], s = wide / Math.sqrt(3), as = poly.map((p) => p[0]), bs = poly.map((p) => p[1]), a0 = Math.min(...as), a1 = Math.max(...as), b0 = Math.min(...bs), b1 = Math.max(...bs), mid = (a0 + a1) / 2, I = Math.ceil((a1 - a0) / wide / 2) + 1;
    for (let j = -1; b0 + (j - 1) * 1.5 * s < b1; j++) for (let i = -I; i <= I; i++) for (let k = 0; k < 3; k++) {
        const ca = mid + (i + (j & 1) / 2) * wide, cb = b0 + j * 1.5 * s + s * 0.4, A = (q) => [ca + s * Math.cos((q * 60 + 30) * D2R), cb + s * Math.sin((q * 60 + 30) * D2R)], p = A(k), q = A(k + 1); let lo = 0, hi = 1;
        for (let e = 0; e < poly.length; e++) { const u = poly[e], v = poly[(e + 1) % poly.length], nx = u[1] - v[1], ny = v[0] - u[0], f = (w) => (w[0] - u[0]) * nx + (w[1] - u[1]) * ny, fp = f(p), fq = f(q); if (fp < 0 && fq < 0) { lo = 2; break; } if (fp < 0) lo = Math.max(lo, fp / (fp - fq)); else if (fq < 0) hi = Math.min(hi, fp / (fp - fq)); }
        if (hi - lo > 0.04) out.push([p[0] + (q[0] - p[0]) * lo, p[1] + (q[1] - p[1]) * lo, p[0] + (q[0] - p[0]) * hi, p[1] + (q[1] - p[1]) * hi]);
    }
    return out;
}
/** The net: thin strands with a little sag between the bars. Each point knows which way its sheet faces and how free it is to move. */
function net(out) {
    const cell = 6.1, slope = Math.hypot(BACK - RAIL, GOAL.h), top = GOAL.h + POST, free = (d, w) => smooth(clamp(d / w, 0, 1));
    const strand = (A, B) => { const k = out.p.length / 3, t = unit(G.sub(B.p, A.p)); for (const [e, s] of [[A, -1], [A, 1], [B, -1], [B, 1]]) { const v = 0.6 + 0.4 * clamp(e.p[1] / top, 0, 1); out.p.push(...e.p); out.n.push(...t); out.c.push(0.86 * v, 0.91 * v, v); out.t.push(s, 0.36); out.a.push(...e.out, e.w); } out.i.push(k, k + 1, k + 3, k, k + 3, k + 2); };
    // over the bar, back to the rail and down the slope, all in one sheet
    const over = (a, b) => { const up = b < RAIL, l = up ? b : b - RAIL, L = up ? RAIL : slope, k = l / L, w = free(NX - Math.abs(a), 11) * free(Math.min(l, L - l), up ? 7 : 13) * (up ? 0.6 : 1), o = up ? [0, 1, 0] : OUT, sag = (up ? 1.3 : 2.6) * w - (up ? 0 : 0.7 * w * Math.sin(a * 0.31 + 0.6)), z = up ? b : RAIL + (BACK - RAIL) * k, y = up ? top : top - (top - 1.2) * k; return { p: [GOAL.x + a, y - o[1] * sag, GOAL.z + z - o[2] * sag], out: o, w }; };
    honey([[-NX, 0], [NX, 0], [NX, RAIL + slope], [-NX, RAIL + slope]], cell).forEach(([a, b, c, d]) => strand(over(a, b), over(c, d)));
    // the two sides
    const poly = [[0, 1], [BACK, 1], [RAIL, top], [0, top]]; for (const s of [1, -1]) { const side = (a, b) => { const back = (BACKD - OUT[2] * a - OUT[1] * b), w = free(Math.min(a, b, top - b, back), 9); return { p: [GOAL.x + s * (NX - 1.7 * w), b, GOAL.z + a], out: [s, 0, 0], w }; }; honey(poly, cell).forEach(([a, b, c, d]) => strand(side(a, b), side(c, d))); }
}
/** Posts, bars, the mat in front and its lines: they never move, so they join the hall's still shapes. */
function frame(C, put) {
    const g = GOAL, y = g.h + POST, white = [1.32, 1.35, 1.42], pipe = tint(C.bl, C.lt, 0.55), at = (x, h, z) => [g.x + x, h, g.z + z], bend = 4.2, half = NX;
    // both posts and the bar are one pipe, rounded at the corners
    const path = [[-half, -1]]; for (let k = 0; k <= 6; k++) { const a = (k / 6) * (Math.PI / 2); path.push([-half + bend * (1 - Math.cos(a)), y - bend + bend * Math.sin(a)]); } path.slice().reverse().forEach(([x, h]) => path.push([-x, h]));
    const n = path.length - 1, on = (t) => { const f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), a = path[i], b = path[i + 1]; return at(a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i), 0); };
    put("gloss", tube(on, POST, white, { nu: 14, nv: n, caps: false }));
    for (const s of [1, -1]) {
        put("metal", tube([at(s * (half - 1.4), y - 1.4, 0), at(s * half, y, RAIL)], 1.5, pipe, { nu: 8, nv: 1, caps: false })); put("metal", tube([at(s * half, y, RAIL), at(s * half, 1.4, BACK)], 1.5, pipe, { nu: 8, nv: 1, caps: false })); put("metal", tube([at(s * half, 1.4, 0), at(s * half, 1.4, BACK)], 1.4, pipe, { nu: 8, nv: 1, caps: false }));
        for (const [h, z, r] of [[y, RAIL, 1.9], [1.4, BACK, 1.9]]) put("metal", ell(at(s * half, h, z), [r, r, r], pipe, { nu: 10, nv: 7 }));
        put("gloss", lathe(at(s * half, 0, 0), [[5.6, 0], [5.6, 1.6], [3.7, 3], [3.7, 11], [POST, 11.8]], (u, v) => mul(C.am, 1.15 + 0.45 * v), { nu: 18 }));   // a padded amber foot on each post
    }
    put("metal", tube([at(-half, y, RAIL), at(half, y, RAIL)], 1.3, pipe, { nu: 8, nv: 1, caps: false })); put("metal", tube([at(-half, 1.4, BACK), at(half, 1.4, BACK)], 1.4, pipe, { nu: 8, nv: 1, caps: false }));
    // the mat: mown stripes in our blues, with the goal line, the box and the spot
    const f = flat(), x0 = g.x - half - 20, x1 = g.x + half + 20, z0 = g.z - 74, z1 = g.z + BACK + 3, two = [tint(C.nv, C.bl, 0.62), tint(C.bl, C.lt, 0.1)], S = 8, edge = mul(C.am, 1.1), rows = [[z1, 0.42], [g.z, 0.82], [g.z - 30, 1], [z0, 1.06]];   // shaded under the net
    for (let k = 0; k < S; k++) { const a = x0 + ((x1 - x0) * k) / S, b = x0 + ((x1 - x0) * (k + 1)) / S; for (let j = 0; j < 3; j++) { const [p, u] = rows[j], [q, v] = rows[j + 1], lo = mul(two[k % 2], u), hi = mul(two[k % 2], v); f.quad([a, 0.5, p], [b, 0.5, p], [b, 0.5, q], [a, 0.5, q], [lo, lo, hi, hi], { out: [0, 1, 0] }); } }
    f.box(x0 - 1.8, 0, z0 - 1.8, x1 + 1.8, 0.6, z0, edge); for (const [a, b] of [[x0 - 1.8, x0], [x1, x1 + 1.8]]) f.box(a, 0, z0, b, 0.6, z1, edge);
    const line = (a, b, c, d, col = white) => f.quad([a, 0.7, d], [c, 0.7, d], [c, 0.7, b], [a, 0.7, b], col, { out: [0, 1, 0] }), w = 1.1, bx = half + 11, bz = g.z - 46;
    line(x0 + 4, g.z - w, x1 - 4, g.z + w); line(g.x - bx - w, bz - w, g.x + bx + w, bz + w); for (const s of [1, -1]) line(g.x + s * bx - w, bz + w, g.x + s * bx + w, g.z - w); put("cloth", f.done());
    put("cloth", lathe([g.x, 0.5, g.z - 62], [[2.7, 0], [2.7, 0.25], [0, 0.25]], white, { nu: 14 }));
}

/* ---------- what it bounces off ---------- */
/** The real footprint of each kind of stop near the floor: a box [half width, back, front], or a circle [radius]. Change these if the furniture changes size. */
const CAB = (s) => [(s.wide || 64) / 2 + 1, -32, 26], FOOT = { cab: CAB, duel: CAB, store: () => [72, -34, 31], case: () => [71, -34, 21], board: () => [53, -14, 54], gate: () => [72], podium: () => [45] };
const LEGS = [44, -4, 3.6], ARCH = [49, -50, -28];           // the wall boards stand on two posts (how far apart, how far back, radius); the podium has an arch behind it
function bodies(solids) {
    const out = [], seen = {}, box = (s, id, [w, a, b]) => out.push({ x: s.x, z: s.z, id, r: 0, box: w, a, b, c: Math.cos(s.yaw * D2R), s: Math.sin(s.yaw * D2R), reach: Math.hypot(w, Math.max(-a, b)) }), disc = (x, z, r, id) => out.push({ x, z, id, r, box: 0, a: 0, b: 0, c: 1, s: 0, reach: r });
    for (const [x, z, r, id = ""] of solids) {   // anything that isn't one of the stops stays the round thing the hall says it is
        const s = (id && stop(id)) || (r > 28 && STOPS.find((q) => FOOT[q.kind] && Math.hypot(q.x - x, q.z - z) < 58)), f = s && FOOT[s.kind] && FOOT[s.kind](s); if (!f) { disc(x, z, r, id); continue; }
        if (seen[s.id]) continue; seen[s.id] = 1; if (f.length > 1) box(s, id, f); else disc(s.x, s.z, f[0], id); if (s.kind === "podium") box(s, "", ARCH);
    }
    for (const s of STOPS) if (s.kind === "wall") for (const q of [LEGS[0], -LEGS[0]]) { const p = G.at([s.x, 0, s.z], turned(WORLD, [0, s.yaw, 0]), q, 0, LEGS[1]); disc(p[0], p[2], LEGS[2], ""); }
    return out;
}

export function makeBall(T, o) {
    const { scene, C, calm, solids = [], on = {} } = o, call = (k, ...a) => { if (on[k]) on[k](...a); }, things = bodies(solids), ends = [], CC = { nv: rgb("#081B45"), bl: rgb("#173F86"), lt: rgb("#B9D3EE"), am: rgb("#F2B33D") };
    if (o.put) frame(CC, o.put);

    /* ---------- one mesh: the ball, then the net ---------- */
    const U = { bm: { value: new T.Matrix4() }, nh: { value: new Float32Array(4) }, nw: { value: new Float32Array(3) } };   // where and how the ball is; where the net was hit and how hard; the ripple's time, the goal flash, and whether the ball is in the goal
    const L = leather(CC), n0 = L.p.length / 3; L.t = new Array(n0 * 2).fill(0); L.a = []; for (let i = 0; i < n0; i++) L.a.push(0, 0, 0, -1); net(L);
    const g = geo(T, { p: new Float32Array(L.p), n: new Float32Array(L.n), c: new Float32Array(L.c), t: new Float32Array(L.t), i: new Uint32Array(L.i) }); g.setAttribute("aN", new T.BufferAttribute(new Float32Array(L.a), 4));
    const m = o.mats("gloss", { ball: 1 }), was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
        if (was) was.call(m, s, r); Object.assign(s.uniforms, U);
        s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
attribute vec4 aN;uniform mat4 bm;uniform vec4 nh;uniform vec3 nw;varying float vN;
// where a point of the net goes: round the ball (from inside the goal, or from outside), and up and down with the ripple
vec3 pull(vec3 p){vec3 d=p-bm[3].xyz;float s=dot(d,aN.xyz),f=R1*exp(-max(0.,dot(d,d)-s*s)/300.),k=nw.z>0.?max(0.,f-s):s<0.?-max(0.,f+s):0.,q=distance(p,nh.xyz);return p+aN.xyz*aN.w*(k+nh.w*exp(-q*.022)*cos(q*.16-nw.x));}`.replace("R1", (R + 1.2).toFixed(1)))
            .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
vec3 bp=position;vN=0.;if(aN.w<0.){objectNormal=normalize(mat3(bm)*objectNormal);bp=(bm*vec4(position,1.)).xyz;vColor.rgb*=.62+.38*smoothstep(-1.,.3,objectNormal.y);}
else{vN=1.;bp=pull(position);vec3 bt=pull(position+normal*.5)-bp,bv=vec3(cameraPosition.x,cameraPosition.y*modelMatrix[1][1],cameraPosition.z)-bp;bp+=normalize(cross(bt,bv))*uv.x*max(uv.y,length(bv)*.00085);objectNormal=normalize(normalize(bv)+vec3(0.,.8,0.));}`)
            .replace("#include <begin_vertex>", "vec3 transformed=bp;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 nw;varying float vN;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.9,1.15,.3),vN*nw.y);").replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.9,vN);");
    }; m.customProgramCacheKey = () => "hall-ball";
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = false; scene.add(mesh); ends.push(() => { scene.remove(mesh); g.dispose(); m.dispose(); }); if (o.mirror) o.mirror(mesh);

    /* ---------- where it is and how it moves ---------- */
    let x = START.x, y = R, z = START.z, vx = 0, vy = 0, vz = 0, wx = 0, wy = 0, wz = 0, qx = 0, qy = 0, qz = 0, qw = 1;   // place, speed, spin, which way up
    let down = true, rest = true, still = 0, tries = 0, inNet = false, paid = -1, size = 1;                                     // on the floor; asleep; how long; times it has been freed; in the goal; seconds since a goal
    let tapped = 0, through = 0, squeezed = 0, quiet = 0, jam = 0;                                                                    // short waits: between taps, rolling past your feet, being squeezed, between knocks, wedged tight
    let sqA = 0, sqT = 9, sx = 0, sy = 1, sz = 0, rip = 0, ripT = 9, flash = 0, px = 0, pz = 0;                               // the squash, the ripple, the goal flash; where your feet are
    const at = { x, y, z };

    /** Bounce off something facing (nx, ny, nz). e: how lively; mu: how grippy (that is what turns the ball and bends its path). Returns how hard it hit. */
    function bounce(nx, ny, nz, e, mu) {
        const vn = vx * nx + vy * ny + vz * nz; if (vn >= 0) return 0; const j = -(vn < -26 ? 1 + e : 1) * vn; grip(nx, ny, nz, vn, mu * j); vx += j * nx; vy += j * ny; vz += j * nz; return -vn;
    }
    /** Rub against a surface: the part touching it is slowed, by at most `most`, and the ball turns to match. */
    function grip(nx, ny, nz, vn, most) {
        const ax = vx - vn * nx - R * (wy * nz - wz * ny), ay = (vy - vn * ny - R * (wz * nx - wx * nz)) * (ny ? 1 : 0.3), az = vz - vn * nz - R * (wx * ny - wy * nx), s = Math.sqrt(ax * ax + ay * ay + az * az); if (s < 1e-4) return;
        const j = Math.min(0.4 * s, most), dx = ax / s, dy = ay / s, dz = az / s, k = (1.5 * j) / R; vx -= j * dx; vy -= j * dy; vz -= j * dz; wx += k * (ny * dz - nz * dy); wy += k * (nz * dx - nx * dz); wz += k * (nx * dy - ny * dx);
    }
    const squash = (nx, ny, nz, a) => { if (calm || a < 0.035 || a < sqA * Math.exp(-13 * sqT)) return; sqA = Math.min(0.24, a); sqT = 0; sx = nx; sy = ny; sz = nz; };
    /** Tell the hall about a knock, not more than a few a second. */
    function knock(v, nx, nz, id, wall) { squash(nx, 0, nz, v / 2100); if (v < 24 || quiet > 0) return; quiet = 0.07; if (wall) call("wall", v); else call("hit", id, v, x, z); }

    function solidsNow() {
        let moved = false;
        for (let i = 0; i < things.length; i++) {
            const b = things[i], dx = x - b.x, dz = z - b.z, far = b.reach + R; if (dx > far || dx < -far || dz > far || dz < -far) continue; let nx, nz, deep;
            if (b.box) {   // turn into the box's own directions, find its nearest point, and turn back
                const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, cx = clamp(lx, -b.box, b.box), cz = clamp(lz, b.a, b.b); let ex = lx - cx, ez = lz - cz, d = Math.sqrt(ex * ex + ez * ez); if (d >= R) continue;
                if (d > 1e-6) { ex /= d; ez /= d; deep = R - d; } else { const r = b.box - lx, l = b.box + lx, f = b.b - lz, k = lz - b.a, q = Math.min(r, l, f, k); ex = q === r ? 1 : q === l ? -1 : 0; ez = ex ? 0 : q === f ? 1 : -1; deep = q + R; }
                nx = ex * b.c + ez * b.s; nz = -ex * b.s + ez * b.c;
            } else { const d = Math.sqrt(dx * dx + dz * dz); if (d >= b.r + R) continue; nx = d > 1e-6 ? dx / d : 1; nz = d > 1e-6 ? dz / d : 0; deep = b.r + R - d; }
            x += nx * deep; z += nz * deep; moved = moved || deep > 0.01; const v = bounce(nx, 0, nz, 0.62, 0.3); if (v) knock(v, nx, nz, b.id, false);
        } return moved;
    }
    function wallsNow() {
        const side = y > 44 && x < 0 && (Math.abs(z - 178) < 72 || Math.abs(z - 326) < 72) ? 277 : WX; let v;   // the wall boards stick out up high
        if (x > WX) { x = WX; v = bounce(-1, 0, 0, 0.66, 0.3); if (v) knock(v, -1, 0, "", true); } else if (x < -side) { x = -side; v = bounce(1, 0, 0, 0.66, 0.3); if (v) knock(v, 1, 0, "", true); }
        if (z > WZ1) { z = WZ1; v = bounce(0, 0, -1, 0.66, 0.3); if (v) knock(v, 0, -1, "", true); } else if (z < WZ0) { z = WZ0; v = bounce(0, 0, 1, 0.66, 0.3); if (v) knock(v, 0, 1, "", true); }
        if (y > 284) { y = 284; if (vy > 0) vy = -vy * 0.4; }
    }
    /** A round bar from its nearest point (cx, cy, cz). */
    function bar(cx, cy, cz, r) { const dx = x - cx, dy = y - cy, dz = z - cz, d2 = dx * dx + dy * dy + dz * dz, D = R + r; if (d2 >= D * D || d2 < 1e-9) return; const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, nz = dz / d; x += nx * (D - d); y += ny * (D - d); z += nz * (D - d); const v = bounce(nx, ny, nz, 0.7, 0.25); if (v) { knock(v, nx, nz, "", true); if (v > 60) shake(v * 0.35, cx, cy, cz + 6); } }
    function shake(v, a, b, c) { if (calm || v < 30) return; const q = Math.min(7, v / 62); if (q < rip * Math.exp(-3.2 * ripT)) return; rip = q; ripT = 0; U.nh.value[0] = a; U.nh.value[1] = b; U.nh.value[2] = c; }
    /** The net gives, holds the ball, and eases it back. (nx, ny, nz) points back into the goal; deep: how far the ball has pushed it. */
    function give(nx, ny, nz, deep, h) { if (deep <= 0) return; const vn = vx * nx + vy * ny + vz * nz, k = vn * (1 - Math.exp(-30 * h)); if (vn < -45) shake(-vn, x - nx * R, y - ny * R, z - nz * R); vx += nx * (210 * deep * h - k); vy += ny * (210 * deep * h - k); vz += nz * (210 * deep * h - k); if (deep > 10) { const q = deep - 10, v2 = vx * nx + vy * ny + vz * nz; x += nx * q; y += ny * q; z += nz * q; if (v2 < 0) { vx -= v2 * nx; vy -= v2 * ny; vz -= v2 * nz; } } const s = Math.exp(-5 * h); vx *= s; vz *= s; wx *= s; wy *= s; wz *= s; }
    function goalNow(h) {
        const lx = x - GOAL.x, lz = z - GOAL.z; if ((lz < -R - POST && paid < 0) || lx > NX + R + POST || lx < -NX - R - POST) { inNet = false; return; } const top = GOAL.h + POST;
        bar(GOAL.x + NX, Math.min(y, top), GOAL.z, POST); bar(GOAL.x - NX, Math.min(y, top), GOAL.z, POST); bar(GOAL.x + clamp(x - GOAL.x, -NX, NX), top, GOAL.z, POST);
        const ax = x - GOAL.x, az = z - GOAL.z; if (az < 0 && (paid < 0 || paid > 1.5)) { inNet = false; return; } if (!inNet && y < top && Math.abs(ax) < NX - 2) { if (az < 14) inNet = true; }
        if (inNet) {
            give(-1, 0, 0, ax + R - NX, h); give(1, 0, 0, R - NX - ax, h); give(0, -OUT[1], -OUT[2], OUT[2] * az + OUT[1] * y + R - BACKD, h); if (az < RAIL) give(0, -1, 0, y + R - top, h);
            if (paid < 0 && az > 8) { paid = 0; api.goals++; flash = calm ? 0.5 : 1; shake(420, x, y, z + R); call("goal", x, y, z); }
            if (paid >= 0) { const s = Math.exp(-3.4 * h); vx *= s; vz *= s; if (az < 17 && vz < 0) vz *= Math.exp(-26 * h); }   // caught: it stays in there until it is handed back
        } else if (y > top) { const ny = 0.94, nz = -0.342, d = (y - top - 2) * ny - az * 0.342 * 0.2; if (d < R && Math.abs(ax) < NX + 4) { y += (R - d) * ny; bounce(0, ny, nz, 0.3, 0.1); } }   // on top of the net: it slides off the front
        else {   // the outside of the net: soft, and it doesn't let go of much
            const cx = clamp(ax, -NX, NX), cz = clamp(az, 0, BACK), ex = ax - cx, ez = az - cz, d = Math.sqrt(ex * ex + ez * ez); if (d >= R) return; let nx = ax < 0 ? -1 : 1, nz = 0, deep = NX + R - Math.abs(ax); if (d > 1e-6) { nx = ex / d; nz = ez / d; deep = R - d; }
            x += nx * deep; z += nz * deep; const v = bounce(nx, 0, nz, 0.25, 0.2); if (v) { knock(v, nx, nz, "", true); shake(v * 0.6, x - nx * R, y, z - nz * R); }
        }
    }
    /** Your feet: walk into it and it goes on ahead of you; stand still and it bumps softly off your shoes. */
    function feetNow(h, me) {
        const dx = x - px, dz = z - pz, D = R + FEET, d = Math.sqrt(dx * dx + dz * dz); if (d >= D || y > 70 || through > 0) return; const walk = Math.sqrt(me.vx * me.vx + me.vz * me.vz), hx = walk > 1 ? me.vx / walk : 0, hz = walk > 1 ? me.vz / walk : 0;
        let nx = d > 0.5 ? dx / d : hx || 0, nz = d > 0.5 ? dz / d : hz || 1; const into = me.vx * nx + me.vz * nz;
        if (into > 34 && tapped <= 0) {   // a tap: mostly the way you are walking, so it stays in front of you
            const k = clamp((into / walk) * 1.15 - 0.35, 0, 0.72), ux = nx * (1 - k) + hx * k, uz = nz * (1 - k) + hz * k, l = Math.sqrt(ux * ux + uz * uz) || 1, v = Math.min(640, (walk * 1.55 + 98) * (0.45 + (0.55 * into) / walk)); go(ux / l, uz / l, Math.max(v, vx * ux / l + vz * uz / l), calm ? 0 : v * 0.13); tapped = 0.3; call("kick", clamp(v / 640, 0.15, 0.85));
        } else { const vn = (vx - me.vx) * nx + (vz - me.vz) * nz; if (vn < 0) { const j = -vn * (vn < -60 ? 1.32 : 1); vx += nx * j; vz += nz * j; if (vn < -90 && quiet <= 0) { quiet = 0.1; call("bounce", -vn * 0.7); } } }
        const out = Math.min(D - d, 700 * h); x += nx * out; z += nz * out; wake();
    }
    const wake = () => { rest = false; still = 0; };
    /** Send it off along the floor, already turning. */
    function go(ux, uz, v, lift) { vx = ux * v; vz = uz * v; if (y < R + 16 && vy < lift) { vy = lift; if (lift > 30) down = false; } wx = (vz / R) * 0.9; wz = (-vx / R) * 0.9; wy *= 0.3; squash(ux, 0, uz, v / 3600); wake(); tries = 0; }

    /* ---------- never stuck ---------- */
    /** Could a student stand here? (The hall's own rule for walking.) */
    function stand(a, b) { if (Math.abs(a) > X - 34 || b < 40 - Z || b > Z - 30 || (Math.abs(a - GOAL.x) < GOAL.w / 2 + 20 && b > GOAL.z - 18)) return false; for (let i = 0; i < solids.length; i++) { const s = solids[i], p = a - s[0], q = b - s[1], r = s[2] + 16; if (p * p + q * q < r * r) return false; } return true; }
    /** From how many of the 16 sides could you kick a ball lying here? */
    function sides(a, b) { let n = 0; for (let i = 0; i < 16; i++) if (stand(a + 34 * Math.cos((i * TAU) / 16), b + 34 * Math.sin((i * TAU) / 16))) n++; return n; }
    /** Would the ball fit here? */
    function fits(a, b) {
        if (Math.abs(a) > WX || b < WZ0 || b > WZ1) return false; if (Math.abs(a - GOAL.x) < NX + R + 1 && b > GOAL.z - 14 && !(Math.abs(a - GOAL.x) < NX - R - 1 && Math.abs(x - GOAL.x) < NX)) return false;
        for (let i = 0; i < things.length; i++) { const t = things[i], dx = a - t.x, dz = b - t.z; let d; if (t.box) { const lx = dx * t.c - dz * t.s, lz = dx * t.s + dz * t.c, ex = lx - clamp(lx, -t.box, t.box), ez = lz - clamp(lz, t.a, t.b); d = Math.sqrt(ex * ex + ez * ez); } else d = Math.sqrt(dx * dx + dz * dz) - t.r; if (d < R - 0.2) return false; } return true;
    }
    /** How fast it has to start to roll this far. */
    function speedFor(d) { let v = 20; while (v < 700 && v / AIR - (DRY / (AIR * AIR)) * Math.log(1 + (AIR * v) / DRY) < d) v += 6; return v; }
    /** Roll out to the nearest open floor. */
    function free(quick) {
        let best = sides(x, z) * 20 + 10, bx = 0, bz = 0, bd = 0; for (let i = 0; i < 32; i++) {
            const a = (i * TAU) / 32, ux = Math.cos(a), uz = Math.sin(a); for (let d = 6; d < 200 && fits(x + ux * d, z + uz * d); d += 6) { if (d < 24) continue; const w = Math.min(14, sides(x + ux * d, z + uz * d)) * 20 - d * 0.4; if (w > best) { best = w; bx = ux; bz = uz; bd = d; } }
        }
        if (!bd || tries > 3) { lift(START.x, START.z); return; } tries++; const t = tries; through = quick ? 0.7 : 0.35; go(bx, bz, quick ? Math.max(230, speedFor(bd + 24)) : speedFor(bd + 4), 0); tries = t;
    }
    /** Pick it up and set it down again on open floor. */
    function lift(a, b) { if (paid >= 1.5) return; paid = 1.5; still = 0; home[0] = a; home[1] = b; } const home = [START.x, START.z];
    function settle(a, b, h) { x = a; z = b; y = h; vx = vy = vz = wx = wy = wz = 0; down = h <= R; inNet = false; paid = -1; tries = 0; through = tapped = squeezed = 0; sqA = 0; wake(); }

    /* ---------- one small step ---------- */
    function small(h, me) {
        const v0 = Math.sqrt(vx * vx + vy * vy + vz * vz); if (v0 > FAST) { const k = FAST / v0; vx *= k; vy *= k; vz *= k; }
        if (!down) vy -= PULL * h; x += vx * h; y += vy * h; z += vz * h;
        if (y <= R) { y = R; if (!down) { const v = -vy; if (v > 34) { bounce(0, 1, 0, 0.56, 0.42); squash(0, 1, 0, v / 2600); if (v > 50) call("bounce", v); } else { vy = 0; down = true; } } } else if (down && y > R + 0.01) down = false;
        if (down) { vy = 0; grip(0, 1, 0, 0, 0.6 * PULL * h); const v = Math.sqrt(vx * vx + vz * vz), k = v > 0 ? Math.max(0, 1 - ((DRY + AIR * v) * h) / v) : 0; vx *= k; vz *= k; wx *= k; wz *= k; wy *= Math.exp(-1.7 * h); }
        else { const k = 1 - 0.12 * h; vx *= k; vz *= k; }
        if (me) feetNow(h, me); goalNow(h); let i = 0; do wallsNow(); while (solidsNow() && ++i < 12); wallsNow();   // a gap too narrow for it pushes it back out
        if (i < 12) jam = 0; else if ((jam += h) > 0.7) { jam = 0; lift(START.x, START.z); }
        // squeezed between you and a wall: after a moment it slips past your feet
        if (me && through <= 0) { const dx = x - px, dz = z - pz; if (dx * dx + dz * dz < (R + FEET - 3) * (R + FEET - 3)) { squeezed += h; if (squeezed > 0.16) { squeezed = 0; free(true); } } else squeezed = Math.max(0, squeezed - 2 * h); }
        const s = 0.5 * h, a = qx, b = qy, c = qz, d = qw; qx += s * (wx * d + wy * c - wz * b); qy += s * (wy * d + wz * a - wx * c); qz += s * (wz * d + wx * b - wy * a); qw -= s * (wx * a + wy * b + wz * c);
    }
    /** Hand the ball's turn, squash and size to the graphics chip. */
    function show() {
        const l = 1 / Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw); qx *= l; qy *= l; qz *= l; qw *= l; const a = sqT < 0.7 ? sqA * Math.exp(-11 * sqT) * Math.cos(30 * sqT) : 0, p = size * (1 + a * 0.5), k = size * (1 - a) - p, e = U.bm.value.elements;
        const m0 = 1 - 2 * (qy * qy + qz * qz), m1 = 2 * (qx * qy + qz * qw), m2 = 2 * (qx * qz - qy * qw), m4 = 2 * (qx * qy - qz * qw), m5 = 1 - 2 * (qx * qx + qz * qz), m6 = 2 * (qy * qz + qx * qw), m8 = 2 * (qx * qz + qy * qw), m9 = 2 * (qy * qz - qx * qw), m10 = 1 - 2 * (qx * qx + qy * qy);
        const A = k * (sx * m0 + sy * m1 + sz * m2), B = k * (sx * m4 + sy * m5 + sz * m6), D = k * (sx * m8 + sy * m9 + sz * m10); e[0] = p * m0 + sx * A; e[1] = p * m1 + sy * A; e[2] = p * m2 + sz * A; e[4] = p * m4 + sx * B; e[5] = p * m5 + sy * B; e[6] = p * m6 + sz * B; e[8] = p * m8 + sx * D; e[9] = p * m9 + sy * D; e[10] = p * m10 + sz * D;
        const q = R * size * a; e[12] = x - sx * q; e[13] = y - sy * q - R * (1 - size); e[14] = z - sz * q; at.x = x; at.y = y; at.z = z; U.nh.value[3] = ripT < 2 ? rip * Math.exp(-3.2 * ripT) : 0; U.nw.value[0] = ripT * 15; U.nw.value[1] = flash * flash; U.nw.value[2] = inNet ? 1 : 0;
    }

    const api = {
        at, r: R, goals: 0, get moving() { return !rest || paid >= 0 || ripT < 1.4 || flash > 0 || sqT < 0.6; },
        kick(dx, dz, power = 1) { if (paid >= 0) return; const l = Math.hypot(dx, dz); if (!(l > 1e-6)) return; const p = clamp(power, 0.1, 1.4), v = 190 + 390 * p; through = 0.3; go(dx / l, dz / l, v, (calm ? 0.25 : 1) * (40 + 112 * p)); call("kick", clamp(0.3 + 0.7 * p, 0, 1)); },
        step(dt, me) {
            if (!(dt > 0)) return; dt = Math.min(dt, 0.25); sqT += dt; ripT += dt; tapped -= dt; through -= dt; quiet -= dt; if (flash > 0) flash = Math.max(0, flash - dt * 1.5);
            if (paid >= 0) { paid += dt; const t = paid - 1.5; if (t > 0) { size = calm ? 1 : clamp(1 - t / 0.22, 0, 1); if (t > 0.24) { let a = home[0], b = home[1]; if (me) for (let i = 0; i < 9 && Math.hypot(a - me.x, b - me.z) < 74; i++) { a = home[0] - 40 * i; b = home[1] - 26 * i; } home[0] = START.x; home[1] = START.z; settle(a, b, calm ? R : R + 24); size = calm ? 1 : 0.02; } } }
            else if (size < 1) size = Math.min(1, size + dt * 4.5);
            if (rest) { const v = me ? Math.hypot(me.vx, me.vz) : 0, near = me && Math.hypot(x - me.x, z - me.z) < R + FEET + v * dt - (v > 1 ? 0 : 0.5); if (near && through <= 0) wake(); else { still += dt; if (paid < 0 && still > (tries ? 0.5 : 3)) { if (sides(x, z) < 8) free(false); else still = -1e9; } show(); return; } }
            const n = Math.max(1, Math.ceil(dt / STEP - 1e-6)), h = dt / n; for (let i = 1; i <= n; i++) { if (me) { const k = dt * (1 - i / n); px = me.x - me.vx * k; pz = me.z - me.vz * k; } small(h, paid < 1.5 ? me : null); }
            if (down && vx * vx + vz * vz < 9 && Math.abs(wy) < 1.2 && !squeezed) { rest = true; still = 0; vx = vz = wx = wy = wz = 0; } show();
        },
        /** For taps: how far along the ray the ball is, or 0. Easier to hit the further away it is. */
        ray(p, d) { if (size < 0.5) return 0; const a = x - p[0], b = y - p[1], c = z - p[2], q = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1, k = (a * d[0] + b * d[1] + c * d[2]) / q; if (k <= 0) return 0; const e = a - d[0] * k, f = b - d[1] * k, g2 = c - d[2] * k, r = Math.max(R * 1.35, Math.hypot(a, b, c) * 0.036); return e * e + f * f + g2 * g2 < r * r ? k : 0; },
        reset(a, b) { settle(Number.isFinite(a) ? a : START.x, Number.isFinite(b) ? b : START.z, R); size = 1; show(); },
        send(a, b, c, d = 0, e = 0, f = 0) { settle(a, c, Math.max(R, b)); size = 1; vx = d; vy = e; vz = f; down = y <= R && !(e > 0); show(); }, end() { ends.forEach((f) => f()); },
    };
    // a patch looks at you from the start
    qx = 0.2; qy = -0.12; qz = 0.1; show(); return api;
}
