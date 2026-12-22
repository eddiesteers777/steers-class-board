/* Small helpers on top of js/shape3d.js: flat-sided shapes, a picture sheet for signs, old-TV screens, soft glows. */
import * as T from "./vendor/three.min.js?v=3";
import * as G from "./shape3d.js?v=2";
import { geo } from "./kid3d.js?v=4";
const { sub, cross, unit, dot } = G;

/** A shape made of flat pieces: { p, n, c, t, i } like js/shape3d.js. */
export function flat() {
    const P = [], N = [], C = [], U = [], I = [];
    const tri = (a, b, c, n, cols, uvs) => { const k = P.length / 3; [a, b, c].forEach((v, j) => { P.push(...v); N.push(...n); C.push(...cols[j]); U.push(...(uvs ? uvs[j] : [0, 0])); }); I.push(k, k + 1, k + 2); };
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
            me.side(q, x0, -1, col); return me.side(q, x1, 1, col);
        },
        /** One flat side of that outline at x, facing dir. uv: a place on the picture sheet. */
        side(pts, x, dir, col, uv) {
            const A = area(pts), q = A > 0 ? pts : pts.slice().reverse(), zs = q.map((v) => v[0]), ys = q.map((v) => v[1]), z0 = Math.min(...zs), z1 = Math.max(...zs), y0 = Math.min(...ys), y1 = Math.max(...ys);
            ears(q).forEach((t) => { const o = dir < 0 ? t : [t[0], t[2], t[1]]; tri(...o.map((k) => [x, q[k][1], q[k][0]]), [dir, 0, 0], o.map((k) => col(q[k][1])), uv ? o.map((k) => { const s = (q[k][0] - z0) / (z1 - z0), u = dir > 0 ? 1 - s : s, v = (q[k][1] - y0) / (y1 - y0); return [uv.u0 + (uv.u1 - uv.u0) * u, uv.v0 + (uv.v1 - uv.v0) * v]; }) : null); });
            return me;
        },
        done: () => ({ p: new Float32Array(P), n: new Float32Array(N), c: new Float32Array(C), t: new Float32Array(U), i: new Uint32Array(I) }),
        get size() { return I.length; },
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
    const c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"); let x = 4, y = 4, row = 0, tex = null;
    return {
        canvas: c,
        /** Room for a w x h picture; draw(g, w, h) paints it. Returns where it is. */
        put(w, h, draw) {
            if (x + w + 4 > S) { x = 4; y += row + 8; row = 0; } if (y + h + 4 > S) throw new Error("the picture sheet is full");
            g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore();
            const r = { u0: x / S, u1: (x + w) / S, v1: 1 - y / S, v0: 1 - (y + h) / S, used: (y + h) / S }; x += w + 8; row = Math.max(row, h); return r;
        },
        tex() { if (!tex) { tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; } return tex; },
        end() { if (tex) tex.dispose(); },
    };
}

const FRAG_END = "\n#include <colorspace_fragment>\n}";
/** Soft round lights that always face you, all in one draw: put(i, x, y, z, size, color). */
export function halos(n) {
    const g = geo(T, G.surf(1, 1, (u, v) => [u - 0.5, v - 0.5, 0], [1, 1, 1], { round: false, flip: false })), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending,
        vertexShader: "varying vec2 p;varying vec3 q;void main(){p=uv*2.-1.;q=instanceColor;vec4 c=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);c.xy+=position.xy*instanceMatrix[0][0];gl_Position=projectionMatrix*c;}",
        fragmentShader: `varying vec2 p;varying vec3 q;void main(){float r=length(p);if(r>1.)discard;float a=pow(1.-r,2.4);gl_FragColor=vec4(q*a,1.);${FRAG_END}` }), x = new T.InstancedMesh(g, m, n), M = new T.Matrix4(), c = new T.Color(); x.frustumCulled = false; x.renderOrder = 7;
    for (let i = 0; i < n; i++) { M.makeScale(0, 0, 0); x.setMatrixAt(i, M); x.setColorAt(i, c.setRGB(0, 0, 0)); }
    return { x, put(i, a, b, d, s, v) { M.set(s, 0, 0, a, 0, s, 0, b, 0, 0, s, d, 0, 0, 0, 1); x.setMatrixAt(i, M); x.setColorAt(i, c.setRGB(v[0], v[1], v[2])); }, done() { x.instanceMatrix.needsUpdate = true; x.instanceColor.needsUpdate = true; }, end() { g.dispose(); m.dispose(); } };
}
/** Every mesh of a js/pets3d.js thing as plain shapes at a place, so it costs no extra draws: put(kind, shape). */
export function bake(thing, o, F, k, put) {
    thing.root.updateMatrixWorld(true);
    thing.root.traverse((m) => {
        if (!m.isMesh) return; const a = m.geometry.attributes, e = m.matrixWorld.elements, n = a.position.count, p = new Float32Array(n * 3), q = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { const x = a.position.getX(i), y = a.position.getY(i), z = a.position.getZ(i), nx = a.normal.getX(i), ny = a.normal.getY(i), nz = a.normal.getZ(i); for (let r = 0; r < 3; r++) { p[i * 3 + r] = e[r] * x + e[4 + r] * y + e[8 + r] * z + e[12 + r]; q[i * 3 + r] = e[r] * nx + e[4 + r] * ny + e[8 + r] * nz; } }
        put(m.material.userData.kind || "gloss", G.place({ p, n: q, c: new Float32Array(a.color.array), t: new Float32Array(a.uv.array), i: new Uint32Array(m.geometry.index.array) }, o, F, k));
    });
}
