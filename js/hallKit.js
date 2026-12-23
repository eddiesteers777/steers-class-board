/* Small helpers for the Arcade Hall, on top of js/shape3d.js: flat-sided shapes (flat), a picture sheet for signs (sheet), soft round lights
   (halos), and the floor as a map: where you can walk and a way round what you can't (ground). */
import * as T from "./vendor/three.min.js?v=3";
import * as G from "./shape3d.js?v=2";
import { geo } from "./kid3d.js?v=5";
const { sub, cross, unit, dot } = G;

/** A shape made of flat pieces: { p, n, c, t, i } like js/shape3d.js. */
export function flat() {
    const P = [], N = [], C = [], U = [], I = [];
    const tri = (a, b, c, n, cols) => { const k = P.length / 3; [a, b, c].forEach((v, j) => { P.push(...v); N.push(...n); C.push(...cols[j]); U.push(0, 0); }); I.push(k, k + 1, k + 2); };
    const three = (c) => (Array.isArray(c[0]) ? c : [c, c, c, c]);
    const me = {
        /** Corners seen from the front, going round from the bottom left. out: which way it should face. */
        quad(a, b, c, d, col, { out, uv } = {}) {
            let q = [a, b, c, d], cs = three(col), us = uv ? [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]] : [[0, 0], [1, 0], [1, 1], [0, 1]], n = unit(cross(sub(b, a), sub(d, a)));
            if (out && dot(n, out) < 0) { q = [q[1], q[0], q[3], q[2]]; cs = [cs[1], cs[0], cs[3], cs[2]]; us = [us[1], us[0], us[3], us[2]]; n = G.mul(n, -1); }
            const k = P.length / 3; q.forEach((v, j) => { P.push(...v); N.push(...n); C.push(...cs[j]); U.push(...us[j]); }); I.push(k, k + 1, k + 2, k, k + 2, k + 3); return me;
        },
        /** A box standing on y0. col: one color, or [low, high]. */
        box(x0, y0, z0, x1, y1, z1, col) {
            const lo = Array.isArray(col[0]) ? col[0] : col, hi = Array.isArray(col[0]) ? col[1] : col, s = [lo, lo, hi, hi];
            me.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], s, { out: [0, 0, 1] }).quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], s, { out: [0, 0, -1] });
            me.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], s, { out: [1, 0, 0] }).quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], s, { out: [-1, 0, 0] });
            return me.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hi, { out: [0, 1, 0] }).quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], lo, { out: [0, -1, 0] });
        },
        /** An outline [z, y] stretched from x0 to x1. col(y) -> color. */
        prism(pts, x0, x1, col, edge = col) {
            const A = area(pts), q = A > 0 ? pts : pts.slice().reverse();
            for (let k = 0; k < q.length; k++) { const a = q[k], b = q[(k + 1) % q.length], out = [0, -(b[0] - a[0]), b[1] - a[1]]; me.quad([x0, a[1], a[0]], [x1, a[1], a[0]], [x1, b[1], b[0]], [x0, b[1], b[0]], [edge(a[1]), edge(a[1]), edge(b[1]), edge(b[1])], { out }); }
            for (const [x, dir] of [[x0, -1], [x1, 1]]) ears(q).forEach((t) => { const o = dir < 0 ? t : [t[0], t[2], t[1]]; tri(...o.map((k) => [x, q[k][1], q[k][0]]), [dir, 0, 0], o.map((k) => col(q[k][1]))); });   // its two flat sides
            return me;
        },
        done: () => ({ p: new Float32Array(P), n: new Float32Array(N), c: new Float32Array(C), t: new Float32Array(U), i: new Uint32Array(I) }),
    };
    return me;
}
const area = (p) => p.reduce((s, a, k) => { const b = p[(k + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
function ears(p) {   // cut an outline (going round the left way) into triangles
    const v = p.map((_, k) => k), out = [], cr = (a, b, c) => (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0]); let guard = 0;
    while (v.length > 3 && guard++ < 400) for (let k = 0; k < v.length; k++) {
        const a = v[(k + v.length - 1) % v.length], b = v[k], c = v[(k + 1) % v.length]; if (cr(a, b, c) <= 1e-9) continue;
        if (v.some((d) => d !== a && d !== b && d !== c && cr(a, b, d) >= 0 && cr(b, c, d) >= 0 && cr(c, a, d) >= 0)) continue;
        out.push([a, b, c]); v.splice(k, 1); break;
    }
    out.push(v.slice()); return out;
}

/** One big picture with every sign, poster and piece of side art on it, so they all draw at once. */
export function sheet(S = 2048) {
    const c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"), jobs = []; let x = 4, y = 4, row = 0, tex = null;
    return {
        canvas: c,
        /** Room for a w x h picture; draw(g, w, h) paints it when work() gets to it. Returns where it is. */
        put(w, h, draw) {
            if (x + w + 4 > S) { x = 4; y += row + 8; row = 0; } if (y + h + 4 > S) throw new Error("the picture sheet is full");
            const r = { u0: x / S, u1: (x + w) / S, v1: 1 - y / S, v0: 1 - (y + h) / S, box: [x, y, w, h] }; jobs.push([x, y, w, h, draw]); x += w + 8; row = Math.max(row, h); return r;
        },
        /** Paint what is waiting, for about ms milliseconds. True when all of it is done. */
        work(ms = Infinity) { const t = performance.now(); while (jobs.length && performance.now() - t < ms) { const [a, b, w, h, draw] = jobs.shift(); g.save(); g.beginPath(); g.rect(a, b, w, h); g.clip(); g.translate(a, b); draw(g, w, h); g.restore(); } return !jobs.length; },
        /** Paint a picture that is already there again (r: what put() gave back). It shows once work() has got to it. */
        again(r, draw) { g.clearRect(...r.box); jobs.push([...r.box, draw]); if (tex) tex.needsUpdate = true; },
        tex() { if (!tex) { tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; } return tex; },
        end() { if (tex) tex.dispose(); },
    };
}

/** A smooth walk through a list of places [{ x, z }]: how long it is, and at(k, p) puts p that far along it (k 0 to 1). */
export function stride(P) {
    const n = P.length - 1; let len = 0; for (let i = 1; i <= n; i++) len += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
    const mid = (a, b, c, d, f) => 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
    return { len, at(k, p) { const u = G.clamp(k, 0, 1) * n, i = Math.min(n - 1, Math.floor(u)), a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; p.x = mid(a.x, b.x, c.x, d.x, u - i); p.z = mid(a.z, b.z, c.z, d.z, u - i); } };
}
/**
 * The floor as a map. solids: [x, z, how round] for everything you can't walk through. It stands along a wall, so the middle is always
 * open, unless a 4th value says it stands in the middle (then a path goes round its nearer side). x1, z0, z1: how far the floor goes (x from -x1).
 * me: the room a student takes. safe: a place that is always open.
 * rooms: more than one room, instead of x1, z0 and z1: [{ x0, x1, z0, z1 }, { ..., way: the same four for the opening into it }]. The first is the hall; each other one opens off it.
 * -> open(x, z): could you stand there? stand(x, z): the nearest place you could. slide(p, dx, dz): walk p that far, along the edge of
 * whatever is in the way. way(ax, az, bx, bz) -> { len, at(k, p) }: a smooth path round everything; at() puts p where you are at 0 to 1.
 * clear(ax, az, bx, bz): is there open floor all the way along a straight line (walls only, not what stands on it)?
 */
export function ground(solids, { x1, z0, z1, me, safe = [0, 0], rooms = [{ x0: -x1, x1, z0, z1 }] }) {
    const all = rooms.flatMap((r) => (r.way ? [r, r.way] : [r])), within = (r, x, z, by = 0) => x >= r.x0 - by && x <= r.x1 + by && z >= r.z0 - by && z <= r.z1 + by, near = (r, x, z) => Math.hypot(x - G.clamp(x, r.x0, r.x1), z - G.clamp(z, r.z0, r.z1));
    /** The room (x, z) is in, or the nearest one. */
    const roomAt = (x, z) => { let best = rooms[0], w = near(best, x, z); for (const r of rooms) { const d = near(r, x, z); if (d < w) { w = d; best = r; } } return best; };
    const Q = solids.map(([x, z, r, mid]) => { if (mid) return { x, z, R: r + me, mid: true }; const o = roomAt(x, z), a = x - o.x0, b = o.x1 - x, s = Math.min(a, b), n = z - o.z0, e = o.z1 - z; return { x, z, R: r + me, long: s <= Math.min(n, e), s: s <= Math.min(n, e) ? (a < b ? 1 : -1) : n < e ? 1 : -1, room: o }; }), into = (p, r) => { p.x = G.clamp(p.x, r.x0, r.x1); p.z = G.clamp(p.z, r.z0, r.z1); }, box = (p) => { let best = all[0], w = Infinity; for (const r of all) { const d = near(r, p.x, p.z); if (!d) return; if (d < w) { w = d; best = r; } } into(p, best); };   // long: it stands at one of the long walls. s: which way is away from its wall
    const open = (x, z, slack = 0.3) => { if (!all.some((r) => within(r, x, z, slack))) return false; for (let i = 0; i < Q.length; i++) if (Math.hypot(x - Q[i].x, z - Q[i].z) < Q[i].R - slack) return false; return true; };
    /** Push p straight out of what it is touching. False if there is no room there at all. */
    function out(p) {
        for (let n = 0; n < 6; n++) { let hit = false; box(p); for (let i = 0; i < Q.length; i++) { const q = Q[i], dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d >= q.R - 0.01) continue; hit = true; const k = q.R / Math.max(d, 0.01); p.x = q.x + dx * k; p.z = q.z + dz * k; } if (!hit) return true; }
        return open(p.x, p.z);
    }
    /** Clear of everything by a little, the corners of an opening too: for a path that is being smoothed. */
    const out2 = (p) => { box(p); if (!rooms.some((r) => within(r, p.x, p.z) || (r.way && within(r.way, p.x, p.z) && p.z > r.way.z0 + 7 && p.z < r.way.z1 - 7))) return false; for (let i = 0; i < Q.length; i++) if (Math.hypot(p.x - Q[i].x, p.z - Q[i].z) < Q[i].R + 6) return false; return true; };
    /** Keep p on the open side of everything, room more units away from it. */
    function inner(p, room, n, where) { for (let i = 0; i < Q.length; i++) { const q = Q[i], R = q.R + room; if (q.room && q.room !== where) continue; if (q.mid) { const a = p.x - q.x, b = p.z - q.z, u = b * n.x - a * n.z, o = (a * n.x + b * n.z) * q.s; if (Math.abs(u) < R) { const h = Math.sqrt(R * R - u * u); if (o < h) { p.x += n.x * q.s * (h - o); p.z += n.z * q.s * (h - o); } } continue; } const d = q.long ? p.z - q.z : p.x - q.x; if (Math.abs(d) >= R) continue; const h = Math.sqrt(R * R - d * d); if (q.long) p.x = q.s * Math.max(q.s * p.x, q.s * q.x + h); else p.z = q.s * Math.max(q.s * p.z, q.s * q.z + h); } into(p, where); }
    /** A path inside one room: a rubber band from here to there, pulled tight round the corners. */
    function band(ax, az, bx, bz, where) {
        const n = G.clamp(Math.ceil(Math.hypot(bx - ax, bz - az) / 24), 2, 48), P = Array.from({ length: n + 1 }, (_, i) => ({ x: ax + ((bx - ax) * i) / n, z: az + ((bz - az) * i) / n }));
        const L0 = Math.hypot(bx - ax, bz - az) || 1, N = { x: (bz - az) / L0, z: -(bx - ax) / L0 }; for (const q of Q) if (q.mid) q.s = (ax - q.x) * N.x + (az - q.z) * N.z < 0 ? -1 : 1;   // round the side of it that is nearer
        for (let k = 0; k < 120; k++) { let moved = 0; for (let i = 1; i < n; i++) { const p = P[i], x = p.x, z = p.z; p.x = (x + (P[i - 1].x + P[i + 1].x) / 2) / 2; p.z = (z + (P[i - 1].z + P[i + 1].z) / 2) / 2; inner(p, 9, N, where); moved = Math.max(moved, Math.abs(p.x - x) + Math.abs(p.z - z)); } if (moved < 0.02) break; }
        return P;
    }
    /** The same path with its places evenly apart, so the walk keeps one speed; and none of them touching anything. */
    function even(P) { const a = P[0], b = P[P.length - 1], E = [a]; let left = 14; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], l = Math.hypot(q.x - p.x, q.z - p.z); let u = 0; while (l - u > left) { u += left; left = 14; E.push({ x: G.mixN(p.x, q.x, u / l), z: G.mixN(p.z, q.z, u / l) }); } left -= l - u; } for (let i = 1; i < E.length; i++) out(E[i]); if (left < 7 || E.length < 2) E.push(b); else E[E.length - 1] = b; return stride(E); }
    /** Where a line from a to b would best go through an opening: on its hall side and on its room side. */
    const through = (w, a, b) => { const h = w.x0 + 6, r = w.x1 - 6, at = (x) => G.clamp(G.mixN(a.z, b.z, G.clamp((x - a.x) / (b.x - a.x || 1), 0, 1)), w.z0 + 8, w.z1 - 8), m = (at(h) + at(r)) / 2; return [{ x: h, z: G.mixN(at(h), m, 0.5) }, { x: r, z: G.mixN(at(r), m, 0.5) }]; };
    return {
        open, slide(p, dx, dz) { const n = Math.min(600, Math.max(1, Math.ceil(Math.hypot(dx, dz) / 5))); for (let i = 0; i < n; i++) { const x = p.x, z = p.z; p.x += dx / n; p.z += dz / n; if (!out(p)) { p.x = x; p.z = z; return; } } },
        stand(x, z) { for (let k = 0; k <= 1; k += 0.05) { const p = { x: G.mixN(x, safe[0], k), z: G.mixN(z, safe[1], k) }; box(p); if (out(p)) return p; } return { x: safe[0], z: safe[1] }; },
        way(ax, az, bx, bz) {
            const A = roomAt(ax, az), B = roomAt(bx, bz); if (A === B) return even(band(ax, az, bx, bz, A));
            // out of one room, along the hall, into another: a band for each, joined where it passes the openings, and the joins smoothed
            const a = { x: ax, z: az }, b = { x: bx, z: bz }, out = A.way && through(A.way, B.way ? { x: B.way.x0, z: (B.way.z0 + B.way.z1) / 2 } : b, a), inn = B.way && through(B.way, out ? out[0] : a, b), P = [a]; let was = a;
            const leg = (to, where) => { P.push(...band(was.x, was.z, to.x, to.z, where).slice(1)); was = to; }; if (out) { leg(out[1], A); leg(out[0], A.way); } if (inn) { leg(inn[0], rooms[0]); leg(inn[1], B.way); leg(b, B); } else leg(b, rooms[0]);
            for (let k = 0; k < 14; k++) for (let i = 1; i < P.length - 1; i++) { const p = P[i], x = p.x, z = p.z; p.x = (x * 2 + P[i - 1].x + P[i + 1].x) / 4; p.z = (z * 2 + P[i - 1].z + P[i + 1].z) / 4; if (!out2(p)) { p.x = x; p.z = z; } } return even(P);
        },
        clear(ax, az, bx, bz) { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 12)); for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; if (!all.some((r) => within(r, x, z, 26))) return false; } return true; },
    };
}

const FRAG_END = "\n#include <colorspace_fragment>\n}";
/** Soft round lights that always face you, all in one draw: put(i, x, y, z, size, color). */
export function halos(n) {
    const g = geo(T, G.surf(1, 1, (u, v) => [u - 0.5, v - 0.5, 0], [1, 1, 1], { round: false, flip: false })), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending,
        vertexShader: "varying vec2 p;varying vec3 q;void main(){p=uv*2.-1.;q=instanceColor;vec4 c=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);c.xy+=position.xy*instanceMatrix[0][0];gl_Position=projectionMatrix*c;}",
        fragmentShader: `varying vec2 p;varying vec3 q;void main(){float r=length(p);if(r>1.)discard;float a=pow(1.-r,2.4);gl_FragColor=vec4(q*a,1.);${FRAG_END}` }), x = new T.InstancedMesh(g, m, n), M = new T.Matrix4(), c = new T.Color(); x.frustumCulled = false; x.renderOrder = 7;
    for (let i = 0; i < n; i++) { M.makeScale(0, 0, 0); x.setMatrixAt(i, M); x.setColorAt(i, c.setRGB(0, 0, 0)); }
    return { x, put(i, a, b, d, s, v) { M.set(s, 0, 0, a, 0, s, 0, b, 0, 0, s, d, 0, 0, 0, 1); x.setMatrixAt(i, M); x.setColorAt(i, c.setRGB(v[0], v[1], v[2])); }, done() { x.instanceMatrix.needsUpdate = true; x.instanceColor.needsUpdate = true; }, end() { g.dispose(); m.dispose(); x.dispose(); } };
}

/** One stop's own tools. Everything for it is made at 0 facing +z, then stood in its place. to: { put(kind, shape), signs: [], lit: [] }. */
export function stand(s, yaw, to) {
    const F = G.turned(G.WORLD, [0, yaw, 0]), O = [s.x, s.y || 0, s.z], g = (q) => (q.done ? q.done() : q), rect = (uv, w, h, col) => { const f = flat(); f.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], col, { uv }); return f; }, me = {
        F, O, put: (k, q, o = [0, 0, 0], F2 = G.WORLD) => to.put(k, G.place(G.place(g(q), o, F2), O, F)), sign: (q, o = [0, 0, 0], F2 = G.WORLD) => to.signs.push(G.place(G.place(g(q), o, F2), O, F)), lit: (q, o = [0, 0, 0], F2 = G.WORLD) => to.lit.push(G.place(G.place(g(q), o, F2), O, F)),
        /** A flat picture facing you, its middle at o. */
        pic(uv, o, w, h, col = [1, 1, 1], F2 = G.WORLD) { me.sign(rect(uv, w, h, col), o, F2); },
        glow(uv, o, w, h, F2 = G.WORLD) { me.lit(rect(uv, w, h, [1, 1, 1]), o, F2); },
    }; return me;
}
/** The same shape with only the triangles that can face somewhere a student's eyes can be ([x from, to], [y from, to], [z from, to]). */
export function seen(T, g, eyes) {
    const p = g.attributes.position.array, ix = g.index.array, out = [];
    for (let t = 0; t < ix.length; t += 3) {
        const i = ix[t] * 3, j = ix[t + 1] * 3, k = ix[t + 2] * 3, e = p[j] - p[i], f = p[j + 1] - p[i + 1], h = p[j + 2] - p[i + 2], u = p[k] - p[i], v = p[k + 1] - p[i + 1], w = p[k + 2] - p[i + 2], nx = f * w - h * v, ny = h * u - e * w, nz = e * v - f * u, l = Math.hypot(nx, ny, nz); if (!l) continue;
        if (nx * (eyes[0][nx > 0 ? 1 : 0] - p[i]) + ny * (eyes[1][ny > 0 ? 1 : 0] - p[i + 1]) + nz * (eyes[2][nz > 0 ? 1 : 0] - p[i + 2]) > -l) out.push(ix[t], ix[t + 1], ix[t + 2]);
    }
    const q = new T.BufferGeometry(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(new T.BufferAttribute(new Uint32Array(out), 1)); return q;
}
