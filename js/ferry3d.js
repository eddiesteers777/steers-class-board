/* ==========================================
   Anchor Board — the ferry (Dec 24 2026, QUEUE 374). INTERIM, replaced by branch harbor-ferry: a light copy of the approved mock-up's ferry and wake
   (tools/hub/world-mock/ride/ferry.js, wake.js), so My Path's side of the harbor can run and be looked at until the real js/ferry3d.js comes.
   ferry() -> a kit (js/townKit.js) with its middle at 0, 0, 0 on the waterline, bow to +z, and: deck { x, y, z } where a passenger stands, gang the side you step aboard on,
   long, and half(t), sheer(t), Z(t): how wide, how high and where the hull is, t 0 at the stern to 1 at the bow.
   makeWake(T, sea, ferry) -> { strip (goes in the world), ring (goes in the boat), set(back, len, k, bow), fade(far), end() }: the foam behind it and round its hull, two draws.
========================================== */
import * as G from "./shape3d.js?v=2";
import { bag, flat, tube, lathe, ell, ring, surf } from "./coastSkin.js?v=2";
import { CEDAR, POST, BRASS, ROPE, lantern } from "./coastWalk.js?v=4";
/** A thin surface seen from both sides (the world's solid material draws front faces only). */
function two(g) {
    const V = g.p.length / 3, cat = (a, b) => { const o = new a.constructor(a.length * 2); o.set(a); o.set(b, a.length); return o; };
    const n2 = g.n.map((x) => -x), i2 = new Uint32Array(g.i.length); for (let k = 0; k < g.i.length; k += 3) { i2[k] = g.i[k] + V; i2[k + 1] = g.i[k + 2] + V; i2[k + 2] = g.i[k + 1] + V; }
    const r = { p: cat(g.p, g.p), n: cat(g.n, n2), c: cat(g.c, g.c), t: cat(g.t, g.t), i: cat(g.i, i2) }; if (g.q) r.q = cat(g.q, g.q); r.round = g.round; if (g.k) r.k = cat(g.k, g.k); if (g.b) r.b = cat(g.b, g.b); return r;
}
const { rgb, light, dark, mul, WORLD, TAU, mixN } = G;
const NAVY = rgb("#16306E"), GOLD = rgb("#E9AE3E"), CREAM = rgb("#F3E9D2"), WHITE = rgb("#EEEAE2"), RED = rgb("#8E2F22"), VARN = light(CEDAR, 0.06);
const spow = (x, e) => (x < 0 ? -Math.pow(-x, e) : Math.pow(x, e));

/** Facing +z, its waterline at y = 0, about 3.5 students long. gang 1: you step aboard on its +x side, or -1 the other: this one is open on both. */
export function ferry() {
    const b = bag(), L = 340, W = 60, z0 = -L / 2, DECK = 16;
    /** t: 0 at the transom, 1 at the stem. */
    const half = (t) => (t <= 0.5 ? W * (0.8 + 0.2 * Math.sin((Math.PI / 2) * (t / 0.5))) : W * Math.pow(Math.max(0, 1 - Math.pow((t - 0.5) / 0.5, 2)), 0.56)) + 0.4;
    const sheer = (t) => 32 + 18 * Math.pow(Math.max(0, (t - 0.5) / 0.5), 2.2) + 5 * Math.pow(Math.max(0, (0.25 - t) / 0.25), 2);
    const keel = (t) => -24 + 30 * Math.pow(Math.max(0, (t - 0.72) / 0.28), 2.2) + 8 * Math.pow(Math.max(0, (0.15 - t) / 0.15), 1.5);
    const Z = (t) => z0 + t * L;
    /** A point on the hull: a from -pi/2 (port gunwale) through 0 (keel) to pi/2 (starboard gunwale). */
    const P = (t, a, k = 1) => { const w = half(t) * k, s = Math.sin(a), c = Math.cos(a); return [w * spow(s, 0.62), sheer(t) - (sheer(t) - keel(t)) * Math.pow(Math.abs(c), 1.25), Z(t)]; };
    const hullCol = (p, strake) => (p[1] < 0.5 ? mul(RED, 0.8) : p[1] < 5.5 ? CREAM : strake);
    // the planks: each one lapped over the one below it
    const n = 7;
    for (const side of [1, -1]) for (let s = 0; s < n; s++) {
        const a0 = (s * Math.PI) / 2 / n, a1 = ((s + 1) * Math.PI) / 2 / n, top = s === n - 1, col = top ? NAVY : s === n - 2 ? mul(VARN, 1.02) : mul(VARN, 0.92 + 0.08 * ((s * 7) % 3) / 2);
        b.put(top ? "paint" : "wood", two(surf(20, 1, (u, v) => { const a = side * mixN(a0, a1, v), q = P(u, a), lap = (1 - v) * 0.9; return [q[0] + side * lap * (half(u) > 4 ? 1 : 0), q[1] - lap * 0.3, q[2]]; }, (u, v, p) => mul(hullCol(p, col), 0.9 + 0.1 * v), { round: false })));
    }
    // the transom: a flat varnished board with a navy band
    b.put("wood", two(surf(14, 5, (u, v) => { const a = -Math.PI / 2 + Math.PI * u, q = P(0, a), c = [0, sheer(0), z0]; return [mixN(c[0], q[0], v), mixN(c[1], q[1], v), z0 - 0.2]; }, (u, v, p) => (p[1] < 0.5 ? mul(RED, 0.8) : p[1] < 5.5 ? CREAM : p[1] > sheer(0) - 7 ? NAVY : VARN), { round: false })));
    // inside: the bulwarks, the deck, the cap rail and the gold rub rail
    for (const side of [1, -1]) {
        b.put("paint", two(surf(20, 1, (u, v) => { const t = 0.004 + u * 0.985, w = Math.max(0.5, half(t) - 3.2); return [side * w, mixN(DECK - 1, sheer(t) - 0.6, v), Z(t)]; }, (u, v) => mul(WHITE, 0.82 + 0.12 * v), { round: false, flip: side < 0 })));
        b.put("wood", tube((t) => { const tt = 0.004 + t * 0.99, w = half(tt) - 1.4; return [side * w, sheer(tt) + 1.2, Z(tt)]; }, [3.4, 2], mul(VARN, 1.08), { nu: 5, nv: 20 }));
        b.put("metal", tube((t) => { const tt = 0.002 + t * 0.994, q = P(tt, side * 1.42); return [q[0] + side * 1.6, q[1], q[2]]; }, 1.5, GOLD, { nu: 4, nv: 20 }));
    }
    b.put("wood", tube([[0, sheer(1) - 1, Z(1) - 6], [0, sheer(1) + 1.5, Z(1) + 1]], 3, mul(VARN, 1.05), { nu: 6, nv: 2 }));   // the stem head
    { const f = flat(); for (let x = -W + 8; x <= W - 8; x += 10.4) { let a = -1, c = -1; for (let i = 0; i <= 200; i++) { const t = i / 200; if (half(t) - 4.5 > Math.abs(x) + 5) { if (a < 0) a = t; c = t; } } if (a < 0) continue; const za = Z(a) + 1, zc = Z(c) - 1; f.beam([x, DECK - 1.2, (za + zc) / 2], WORLD, [4.9, 1.2, (zc - za) / 2], mul(VARN, 0.86 + 0.14 * Math.abs(Math.sin(x * 3.1))), 0.4, { low: false }); } b.put("wood", f); }
    // the awning: white posts, a striped roof in a gentle arch, a scalloped valance and a gold rim
    const R0 = -150, R1 = 34, RY = DECK + 132, hw = (z) => half((z - z0) / L) - 5, roofY = (x, wz) => RY + 11 * Math.cos(((x / wz) * Math.PI) / 2);
    for (const z of [R0 + 6, (R0 + R1) / 2, R1 - 8]) for (const s of [1, -1]) { const x = s * (hw(z) - 3); b.put("paint", tube([[x, DECK, z], [x, RY + 2, z]], 2.6, WHITE, { nu: 8, nv: 2 })); b.put("metal", lathe([x, DECK, z], [[4.6, 0], [4.6, 2], [3, 3.6]], BRASS, { nu: 10 })); }
    { const wz = Math.max(hw(R0), hw(R1)) + 4, stripes = 9; for (let i = 0; i < stripes; i++) { const xa = -wz + (2 * wz * i) / stripes, xb = -wz + (2 * wz * (i + 1)) / stripes, c = i % 2 ? CREAM : NAVY; b.put("paint", two(surf(2, 3, (u, v) => { const x = mixN(xa, xb, u), z = mixN(R0 - 6, R1 + 6, v); return [x, roofY(x, wz), z]; }, c, { round: false, flip: false })), two(surf(2, 3, (u, v) => { const x = mixN(xa, xb, u), z = mixN(R0 - 6, R1 + 6, v); return [x, roofY(x, wz) - 1.2, z]; }, mul(c, 0.8), { round: false, flip: true }))); }
        for (const e of [R0 - 6, R1 + 6]) b.put("paint", two(surf(27, 1, (u, v) => { const x = mixN(-wz, wz, u), sc = 9 + 5 * Math.abs(Math.sin(u * Math.PI * 9)); return [x, roofY(x, wz) - v * sc, e + (e > 0 ? 0.3 : -0.3)]; }, (u) => (Math.floor(u * 9) % 2 ? CREAM : NAVY), { round: false })));
        for (const s of [1, -1]) b.put("paint", two(surf(1, 24, (u, v) => { const z = mixN(R0 - 6, R1 + 6, v), sc = 9 + 5 * Math.abs(Math.sin(v * Math.PI * 12)); return [s * (wz + 0.3), roofY(s * wz, wz) - u * sc, z]; }, mul(NAVY, 0.95), { round: false })));
        for (const k of [1, -1]) b.put("metal", tube([[k * wz, RY - 0.4, R0 - 6], [k * wz, RY - 0.4, R1 + 6]], 1.2, GOLD, { nu: 5, nv: 1 })); for (const e of [R0 - 6, R1 + 6]) b.put("metal", tube((t) => { const x = mixN(-wz, wz, t); return [x, roofY(x, wz) + 0.3, e]; }, 1.2, GOLD, { nu: 4, nv: 10 }));
        b.put("metal", ell([0, RY + 13, (R0 + R1) / 2], [3, 3, 3], BRASS, { nu: 8, nv: 6 })); }
    // benches down both sides under the awning, one across the stern, and one facing forward on the foredeck
    let lamp = null; const bench = (x0, x1, z0b, z1b) => { const f = flat(), sy = DECK + 22; f.beam([(x0 + x1) / 2, sy, (z0b + z1b) / 2], WORLD, [(x1 - x0) / 2, 1.8, (z1b - z0b) / 2], mul(VARN, 1.05), 0.7); for (const [px, pz] of [[x0 + 3, z0b + 3], [x1 - 3, z0b + 3], [x0 + 3, z1b - 3], [x1 - 3, z1b - 3]]) f.beam([px, (DECK + sy) / 2, pz], WORLD, [1.6, (sy - DECK) / 2, 1.6], mul(POST, 0.9), 0); b.put("wood", f); };
    for (const s of [1, -1]) { const x = s * (hw(-40) - 14); bench(Math.min(x - 9, x + 9), Math.max(x - 9, x + 9), -124, 10); }
    bench(-hw(-150) + 6, hw(-150) - 6, -160, -146);
    // the helm: a little white stand with a wooden top and a brass-rimmed wheel, forward on the starboard side
    { const hx = hw(22) - 22, hz = 24, f = flat(); f.box(hx - 10, DECK, hz - 8, hx + 10, DECK + 42, hz + 8, WHITE); f.box(hx - 12, DECK + 42, hz - 10, hx + 12, DECK + 45, hz + 10, mul(VARN, 1.1)); b.put("paint", f); const F = [[1, 0, 0], [0, 0.42, -0.9], [0, 0.9, 0.42]], o = [hx, DECK + 54, hz - 12]; b.put("metal", ring(o, F, 11, 1.3, BRASS, { nu: 4, nv: 18 }), ell(o, [2.4, 2.4, 2.4], BRASS, { nu: 8, nv: 6 })); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8, p = (k) => G.at(o, F, Math.sin(a) * k, 0, Math.cos(a) * k); b.put("wood", tube([p(2), p(14.5)], 0.9, mul(VARN, 1.1), { nu: 4, nv: 1 })); } }
    // the bow: a short brass rail on posts round the foredeck, the lantern on its post, the gold anchor-rings
    for (const s of [1, -1]) { const pts = []; for (let i = 0; i <= 10; i++) { const t = mixN(0.72, 0.985, i / 10), w = half(t) - 2; pts.push([s * w, sheer(t) + 16, Z(t)]); } b.put("metal", tube(pts, 0.9, BRASS, { nu: 4, nv: 10 })); for (let i = 0; i <= 10; i += 2) { const p = pts[i]; b.put("metal", tube([[p[0], p[1] - 16, p[2]], p], 0.8, BRASS, { nu: 4, nv: 1 })); } }
    { const p = [0, sheer(0.97), Z(0.97)]; b.put("metal", tube([p, [p[0], p[1] + 24, p[2]]], 1.6, BRASS, { nu: 6, nv: 1 })); b.put("lamp", { ...lantern(b, lamp = [p[0], p[1] + 60, p[2]], 0.9), c: null }); { const l = b.by.lamp[b.by.lamp.length - 1]; l.c = new Float32Array(l.p.length).map((_, i) => [1, 0.66, 0.3][i % 3]); } }
    for (const s of [1, -1]) { const t = 0.84, q = P(t, s * 1.18), o = [q[0] + s * 2.6, q[1] + 1, q[2]], F = [[0, 1, 0], [s, 0, 0], [0, 0, 1]], R = 9.5, GD = light(GOLD, 0.08);
        b.put("metal", ring(o, F, R, 1.5, GD, { nu: 4, nv: 18 }));
        const A = (x, y) => G.at(o, [[0, 0, 1], [0, 1, 0], [s, 0, 0]], x, y, 0);   // x along the hull (forward), y up
        b.put("metal", tube([A(0, 5.6), A(0, -5.4)], 0.9, GD, { nu: 5, nv: 1 }), tube([A(-3.6, 3), A(3.6, 3)], 0.8, GD, { nu: 5, nv: 1 }), ring(A(0, 7), [[0, 1, 0], [s, 0, 0], [0, 0, 1]], 1.3, 0.55, GD, { nu: 4, nv: 10 }), tube([A(-4.6, -1.8), A(-3.6, -4.6), A(0, -6), A(3.6, -4.6), A(4.6, -1.8)], 0.85, GD, { nu: 5, nv: 10 })); }
    // the stern: a flagstaff with a small navy flag and the gold ring on it, a life ring, fenders on the sides
    { const fx = 0, fz = z0 + 6, fy = sheer(0); b.put("paint", tube([[fx, fy - 4, fz], [fx, fy + 92, fz]], 1.5, WHITE, { nu: 6, nv: 2 })); b.put("metal", ell([fx, fy + 94, fz], [2.6, 2.6, 2.6], BRASS, { nu: 8, nv: 6 }));
        const fw = 40, fh = 26, nu = 14, nv = 9; b.put("paint", two(surf(nu, nv, (u, v) => { const x = -u * fw, y = fy + 64 + v * fh; return [fx + 4.6 * Math.sin(u * 5.2) * u, y - 2 * u * u, fz + x]; }, (u, v) => { const dx = (u - 0.5) * fw, dy = (v - 0.5) * fh, r = Math.hypot(dx, dy); return mul(G.lerp(NAVY, GOLD, Math.max(0, Math.min(1, 1.6 - Math.abs(r - 7.6) * 1.1))), 1); }, { round: false }))); }
    { const o = [0, sheer(0) - 14, z0 - 2.4], F = [[1, 0, 0], [0, 0, -1], [0, 1, 0]]; b.put("paint", ring(o, F, 9, 3, (u) => (Math.floor(u * 8) % 2 ? WHITE : rgb("#C8442E")), { nu: 4, nv: 10 })); }
    for (const s of [1, -1]) for (const t of [0.3, 0.52, 0.7]) { const w = half(t), z = Z(t), y = sheer(t); b.put("rope", tube([[s * (w - 1), y + 2, z], [s * (w + 3), y - 2, z], [s * (w + 4.4), y - 10, z]], 0.45, ROPE, { nu: 4, nv: 4, caps: false })); b.put("paint", ell([s * (w + 5.4), y - 20, z], [4.6, 10, 4.6], WHITE, { nu: 7, nv: 5 })); }
    // cleats and a coil of rope at the bow
    for (const s of [1, -1]) { const t = 0.9, w = half(t) - 6; b.put("metal", tube([[s * w, DECK + 0.5, Z(t) - 5], [s * w, DECK + 3, Z(t)], [s * w, DECK + 0.5, Z(t) + 5]], 1.1, BRASS, { nu: 5, nv: 4 })); }
    b.put("rope", ring([0, DECK + 1.6, Z(0.86)], WORLD, 6, 1.4, ROPE, { nu: 4, nv: 10 }), ring([0, DECK + 3.8, Z(0.86)], WORLD, 4.6, 1.4, dark(ROPE, 0.9), { nu: 4, nv: 8 }));
    return { b, faces: [], flags: [], rooms: [], shines: [[lamp[0], lamp[1] - 20, lamp[2], 60, mul(rgb("#FFC766"), 0.4), 10]], lights: [], solid: [], deck: { x: 0, y: DECK, z: Z(0.8) }, gang: 1, long: L, half, sheer, Z };
}

/* ---------- the wake: a strip of foam on the water along the way it came, and a ring where the hull meets the water. Every corner rides the sea's own swell (js/seaWater.js lift) ---------- */
const VS = "attribute vec2 sl;varying vec2 v;varying vec3 w;void main(){v=sl;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}";
const NOISE = "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.5+n(p*2.13+3.1)*.3+n(p*4.7+7.7)*.2;}";
const COLOR = "uniform vec3 fc;uniform float k,fade;";
const FS = COLOR + "varying vec2 v;varying vec3 w;" + NOISE + "void main(){float s=v.x,l=abs(v.y),a=46.+.34*s,wd=5.+.028*s,arm=exp(-pow((l-a)/wd,2.))*(1.1*exp(-s/650.)+.04),mid=exp(-pow(l/(24.+.05*s),2.))*(.9*exp(-s/420.)+.55*exp(-s/1900.)),fe=smoothstep(a,a*.4,l)*(.5+.5*sin(s*.11-l*.05))*.22*exp(-s/700.);float b=fb(w.xz*.045),c=fb(w.xz*.11+5.);float m=arm*smoothstep(.36,.8,b*.45+c*.75)*.85+mid*smoothstep(.3,.8,b*.55+c*.65)*(.55+.45*smoothstep(40.,260.,s))+fe*smoothstep(.45,.8,c);m*=smoothstep(0.,26.,s)*k*(1.-smoothstep(fade*.55,fade,length(w-cameraPosition)));float al=clamp(m*1.5,0.,.92);gl_FragColor=vec4(fc*(.88+.12*c),al);\n#include <colorspace_fragment>\n}";
const RS = COLOR + "uniform float bow;varying vec2 v;varying vec3 w;" + NOISE + "void main(){float t=v.x,o=v.y,f=fb(w.xz*.09)*.6+fb(w.xz*.21+2.)*.4,b=mix(.35,1.,smoothstep(.55,1.,t))*bow+.25;float m=exp(-o*o*4.)*smoothstep(.5,.78,f+.15*b)*b*.8;gl_FragColor=vec4(fc*(.9+.1*f),clamp(m,0.,.9));\n#include <colorspace_fragment>\n}";

export function makeWake(T, sea, fer) {
    const mat = (fs) => new T.ShaderMaterial({ uniforms: { fc: { value: new T.Color(0.78, 0.8, 0.8) }, k: { value: 1 }, fade: { value: 9000 }, bow: { value: 1 } }, vertexShader: VS, fragmentShader: fs, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const NA = 130, NX = 12, g = new T.BufferGeometry(), pos = new Float32Array((NA + 1) * (NX + 1) * 3), sl = new Float32Array((NA + 1) * (NX + 1) * 2), idx = [];
    for (let i = 0; i < NA; i++) for (let j = 0; j < NX; j++) { const a = i * (NX + 1) + j, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("sl", new T.BufferAttribute(sl, 2)); g.setIndex(idx);
    const strip = new T.Mesh(g, mat(FS)); strip.frustumCulled = false; strip.renderOrder = -4;
    // the ring round the hull, in the ferry's own frame (it is a child of the boat)
    const NR = 72, rg = new T.BufferGeometry(), rp = [], rs = [], ri = [];
    for (let i = 0; i <= NR; i++) { const u = i / NR, side = u < 0.5 ? 1 : -1, t = u < 0.5 ? u * 2 : 2 - u * 2, wl = Math.max(1.5, fer.half(t) * 0.97), z = fer.Z(t), dz = fer.Z(Math.min(1, t + 0.01)) - fer.Z(Math.max(0, t - 0.01)), dx = (fer.half(Math.min(1, t + 0.01)) - fer.half(Math.max(0, t - 0.01))) * 0.97, l = Math.hypot(dx, dz), nx = side * dz / l, nz = -dx / l * 1; for (const o of [0, 1]) { const r = -2 + o * (22 + 16 * Math.pow(t, 3)); rp.push(side * wl + nx * r, 1.4, z + nz * r * (t > 0.95 ? 1 : 1) + (t === 0 ? -r : 0)); rs.push(t, o); } }
    for (let i = 0; i < NR; i++) { const a = i * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    rg.setAttribute("position", new T.Float32BufferAttribute(rp, 3)); rg.setAttribute("sl", new T.Float32BufferAttribute(rs, 2)); rg.setIndex(ri);
    const ring = new T.Mesh(rg, new T.ShaderMaterial({ uniforms: { fc: { value: new T.Color(0.8, 0.82, 0.82) }, k: { value: 1 }, fade: { value: 9000 }, bow: { value: 1 } }, vertexShader: VS, fragmentShader: RS, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); ring.frustumCulled = false; ring.renderOrder = -3;
    return {
        strip, ring,
        /** back(s) -> [x, z] on the way behind the stern, s from 0 (the stern) to len. len: how long the wake is. k: how strong (0 tied up, 1 under way). */
        set(back, len, k = 1, bow = 1) {
            strip.material.uniforms.k.value = k; strip.visible = k > 0.01; ring.material.uniforms.bow.value = bow;
            for (let i = 0; i <= NA; i++) { const s = (len * i) / NA, p = back(s), q = back(Math.min(len, s + 4)), r = back(Math.max(0, s - 4)), tx = q[0] - r[0], tz = q[1] - r[1], tl = Math.hypot(tx, tz) || 1, nx = -tz / tl, nz = tx / tl, half = 46 + 0.34 * s + 30 + 0.04 * s;
                for (let j = 0; j <= NX; j++) { const l = (j / NX * 2 - 1) * half, x = p[0] + nx * l, z = p[1] + nz * l, a = (i * (NX + 1) + j); pos[a * 3] = x; pos[a * 3 + 1] = sea.lift(x, z) + 1.2; pos[a * 3 + 2] = z; sl[a * 2] = s; sl[a * 2 + 1] = l; } }
            g.attributes.position.needsUpdate = true; g.attributes.sl.needsUpdate = true;
        },
        fade(f) { strip.material.uniforms.fade.value = f; ring.material.uniforms.fade.value = f; },
        end() { g.dispose(); rg.dispose(); strip.material.dispose(); ring.material.dispose(); },
    };
}
