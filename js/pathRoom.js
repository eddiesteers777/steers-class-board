/* ==========================================
   Anchor Board — the room inside My Path's lighthouse (js/path3d.js opens it): where a student lands first.

   Everything in it is that student's own: the great lamp in the middle is how ready they are, there is an archway out for
   each section of the ACAP blueprint, and round every archway is one bulb a standard, dark until class data says something
   and brighter the better it is going. Through each archway you see that path's own islands.
   No names, no numbers in here: the page (js/pathPage.js) writes those, so they stay sharp and can be read aloud.
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat } from "./hallKit.js?v=3";
import { boardwalk, STATES } from "./pathIsles.js?v=2";
const { TAU, D2R, smooth, mixN, clamp, rgb, tint, dark, light, lathe, tube, ring, ell, surf, place, turned, WORLD, merge } = G;

const R = 540, TOP = 430, AW = 0.168, SPRING = 128, RISE = 92;   // the room, how far round half an archway goes, and its shape
const HANG = 268;   // how high the lamp hangs
const NAVY = rgb("#16306E"), DEEP = rgb("#0B2150"), PALE = rgb("#F4F7FB"), GOLD = rgb("#F2B33D"), STONE = rgb("#8D9CC0"), WOOD = rgb("#8A6248"), GLASS = rgb("#CFE2FF");
const arch = (s) => SPRING + RISE * Math.sqrt(Math.max(0, 1 - s * s));   // how high the opening is, s from -1 to 1 across it
const polar = (a, r, y) => [Math.sin(a) * r, y, -Math.cos(a) * r];

export function makeRoom({ T, map, add, matL, matG, shares, ready, state, halos, isleOf, still }) {
    const n = map.cats.length, gap = n > 3 ? 0.545 : 0.72, cats = map.cats.map((c, i) => ({ c, a: (i - (n - 1) / 2) * gap, tint: rgb(c.tint) })), land = [], glow = [], ends = [];
    const put = (l, ...g) => l.push(...g), box = (x, y, z, w, h, d, col, F) => { const f = flat(); f.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, Array.isArray(col[0]) ? col : [dark(col, 0.72), col]); return place(f.done(), [x, y, z], F); };

    /* the floor: a compass laid in stone, its long points on the archways */
    put(land, surf(72, 14, (u, v) => polar(TAU * (u - 0.5), R * Math.pow(v, 0.8) * 1.02, 0), (u, v) => { const r = Math.pow(v, 0.8), a = TAU * (u - 0.5), k = (Math.floor(u * 24) + Math.floor(v * 7)) % 2; return r > 0.96 ? dark(DEEP, 0.8) : r > 0.9 ? tint(NAVY, GOLD, 0.35) : tint(tint(NAVY, STONE, 0.22 + 0.06 * k), DEEP, 0.25 * r + 0.05 * Math.sin(a * 6)); }, { flip: false }));
    const star = (a, long, wide, c1, c2, y) => { const f = flat(), p = polar(a, long, y), q = polar(a, 0, y), l = polar(a - 0.5, wide, y), r = polar(a + 0.5, wide, y); const tri = (A, B, C, col) => f.quad(A, B, C, C, col, { out: [0, 1, 0] }); tri(q, p, l, c1); tri(q, r, p, c2); return f.done(); };
    for (let i = 0; i < 8; i++) put(land, star((TAU * (i + 0.5)) / 8, 235, 62, tint(STONE, PALE, 0.25), tint(STONE, NAVY, 0.35), 0.6));
    for (let i = 0; i < 8; i++) put(land, star((TAU * i) / 8, i % 2 ? 300 : 372, 84, tint(GOLD, PALE, 0.2), dark(GOLD, 0.62), 1));
    put(glow, ring([0, 0.9, 0], WORLD, 392, 1.6, tint(GOLD, PALE, 0.1), { nu: 4, nv: 96 }));

    /* the wall: panels, an opening for each archway, and a gold band over them */
    const wallC = (y) => tint(tint(DEEP, NAVY, 0.8), STONE, 0.16 * smooth(y / TOP));
    const isDoor = (a) => cats.some((q) => Math.abs(a - q.a) < AW + 1e-4), cuts = [-Math.PI, ...cats.flatMap((q) => [q.a - AW, q.a + AW]), Math.PI];
    for (let i = 0; i + 1 < cuts.length; i++) {
        const a0 = cuts[i], a1 = cuts[i + 1], mid = (a0 + a1) / 2, door = isDoor(mid) && a1 - a0 < AW * 2.01, nu = door ? 18 : Math.max(4, Math.round((a1 - a0) / 0.11));
        put(land, surf(nu, 5, (u, v) => { const a = mixN(a0, a1, u), lo = door ? arch(u * 2 - 1) : 0; return polar(a, R, mixN(lo, TOP, v)); }, (u, v, q) => wallC(q[1]), { round: false, flip: false }));
        if (!door) for (let k = Math.max(1, Math.round((a1 - a0) / 0.3)), j = 0; j <= k; j++) { const a = mixN(a0, a1, j / k), e = j === 0 || j === k ? 0.012 * (j ? -1 : 1) : 0, p = polar(a + e, R - 7, 0); put(land, box(p[0], 0, p[2], 17, TOP - 26, 15, [dark(NAVY, 0.7), light(NAVY, 0.1)], turned(WORLD, [0, -a / D2R, 0])), box(p[0], 0, p[2], 25, 15, 21, tint(GOLD, WOOD, 0.35), turned(WORLD, [0, -a / D2R, 0])), box(p[0], TOP - 42, p[2], 25, 13, 21, GOLD, turned(WORLD, [0, -a / D2R, 0]))); }
    }
    put(land, surf(80, 3, (u, v) => polar(TAU * (u - 0.5), R - [0, 14, 14, 0][Math.round(v * 3)], TOP + [-24, -20, 4, 8][Math.round(v * 3)]), tint(GOLD, WOOD, 0.12), { flip: false, keep: "rows" }));
    // the ceiling: a dark dome with gold ribs, open in the middle to the lamp above
    put(land, surf(64, 8, (u, v) => { const b = v * 1.28; return polar(TAU * (u - 0.5), R * Math.cos(b), TOP + 250 * Math.sin(b)); }, (u, v) => tint(NAVY, DEEP, 0.35 + 0.6 * v), { flip: false }));
    for (let i = 0; i < 12; i++) { const a = (TAU * (i + 0.5)) / 12; put(land, tube((t) => { const b = t * 1.28; return polar(a, (R - 6) * Math.cos(b), TOP + 246 * Math.sin(b)); }, 4.6, GOLD, { nu: 5, nv: 12, caps: false })); }
    { const ks = [...Array(64)].map((_, i) => { const q = Math.sin(i * 127.1) * 43758.5, w = Math.sin(i * 311.7) * 24634.6; return [q - Math.floor(q), w - Math.floor(w)]; }); ks.forEach(([p, q], i) => { const b = 0.16 + q * 0.95, a = p * TAU; put(glow, ell(polar(a, (R - 9) * Math.cos(b), TOP + 243 * Math.sin(b)), [1.7 + (i % 3), 1.7 + (i % 3), 1.7 + (i % 3)], G.mul(GLASS, 0.35 + 0.5 * q), { nu: 5, nv: 4 })); }); }
    put(glow, ring([0, TOP + 240, 0], WORLD, R * Math.cos(1.28) + 3, 4, tint(GOLD, PALE, 0.35), { nu: 5, nv: 40 }));

    /* the archways: a gold frame, a path out, and a glass tube beside it that fills as the path gets ready */
    const bulbs = [], tubes = [];
    cats.forEach((q) => {
        const P = (s, r, y) => polar(q.a + s * AW, r, y);
        for (const [r, w, c] of [[R - 6, 7.5, GOLD], [R + 8, 9, dark(GOLD, 0.6)]]) put(land, tube([P(-1, r, 0), P(-1, r, 60), P(-1, r, SPRING * 0.8)], w, c, { nu: 7, nv: 2, caps: false }), tube([P(1, r, 0), P(1, r, 60), P(1, r, SPRING * 0.8)], w, c, { nu: 7, nv: 2, caps: false }), tube((t) => { const b = Math.PI * (1 - t), s = Math.cos(b); return P(s, r, SPRING * 0.8 + (RISE + SPRING * 0.2) * Math.sin(b)); }, w, c, { nu: 7, nv: 22, caps: false }));
        put(glow, tube((t) => { const b = Math.PI * (1 - t); return P(Math.cos(b) * 0.9, R - 1, SPRING * 0.8 + (RISE + SPRING * 0.2) * 0.93 * Math.sin(b)); }, 1.6, q.tint, { nu: 4, nv: 20, caps: false }));
        const far = 1180, w = boardwalk((t) => { const p = polar(q.a, mixN(R - 24, far, t), 0); return [p[0], p[2]]; }, far - R + 24, 44, true, q.c.tint); put(land, ...w.land); put(glow, ...w.glow);
        // one bulb a standard, over the frame, in the order of the path
        const m = q.c.codes.length, reach = Math.min(1, 0.45 + m * 0.055); q.c.codes.forEach((code, i) => { const t = m > 1 ? i / (m - 1) : 0.5, b = Math.PI * (0.5 + (0.5 - t) * reach), k = 1.27; bulbs.push({ code, p: P(Math.cos(b) * k, R - 12, SPRING * 0.8 + (RISE + SPRING * 0.2) * Math.sin(b) + 25), tint: q.tint }); });
        const s = polar(q.a + AW + 0.082, R - 30, 0); put(land, lathe([s[0], 0, s[2]], [[21, 0], [21, 10], [15, 14], [15, 20], [0, 20]], GOLD, { nu: 16 }), lathe([s[0], 184, s[2]], [[14, 0], [17, 3], [17, 9], [7, 15], [0, 20]], GOLD, { nu: 16 })); tubes.push({ q, x: s[0], z: s[2] });
    });

    /* the great lamp, hung from the open top of the dome so the whole floor under it is clear: you walk into your own light */
    put(land, lathe([0, HANG + 118, 0], [[60, 0], [66, 5], [62, 14], [40, 36], [16, 48], [9, 60], [9, 74], [0, 76]], (u, v) => (v < 0.2 || v > 0.75 ? GOLD : light(NAVY, 0.12)), { nu: 36 }), lathe([0, HANG - 13, 0], [[0, -20], [7, -18], [10, -10], [30, -4], [58, 2], [62, 8], [58, 13], [0, 13]], (u, v) => (v < 0.3 || v > 0.6 ? GOLD : light(NAVY, 0.14)), { nu: 36 }));
    for (let i = 0; i < 6; i++) { const p = polar((TAU * i) / 6 + 0.3, 59, 0); put(land, tube([[p[0], HANG - 4, p[2]], [p[0], HANG + 120, p[2]]], 2.6, GOLD, { nu: 6, nv: 1, caps: false })); }
    for (let i = 0; i < 3; i++) { const a = (TAU * i) / 3 + 0.4, p = polar(a, R * Math.cos(1.28), TOP + 238), q = polar(a, 46, HANG + 140); put(land, tube([q, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 10, (p[2] + q[2]) / 2], p], 2.8, GOLD, { nu: 6, nv: 6, caps: false })); }
    /* where its light lands: a dial in the floor */
    put(land, lathe([0, 0, 0], [[128, 0], [128, 3], [104, 3.6], [102, 2.4], [0, 2.4]], (u, v) => (v < 0.6 ? tint(NAVY, STONE, 0.3) : tint(DEEP, NAVY, 0.5)), { nu: 60 }));
    for (let i = 0; i < 8; i++) put(land, star((TAU * i) / 8, i % 2 ? 62 : 96, 20, tint(GOLD, PALE, 0.2), dark(GOLD, 0.62), 2.9));
    /* the way back to the hall, behind where you start */
    { const F = turned(WORLD, [0, 180, 0]), z = R - 16; put(land, place(merge([box(0, 0, 0, 128, 178, 16, [dark(WOOD, 0.6), WOOD]), box(-70, 0, 4, 14, 186, 22, GOLD), box(70, 0, 4, 14, 186, 22, GOLD), box(0, 180, 4, 156, 14, 22, GOLD), ell([42, 84, 14], [5, 5, 5], GOLD, { nu: 8, nv: 6 })]), [0, 0, z], F)); }
    // lanterns on stands along the wall
    for (const a of [Math.PI - 0.62, Math.PI + 0.62, ...(n < 5 ? [1.75, -1.75] : [2.02, -2.02])]) { const p = polar(a, R - 62, 0); put(land, lathe([p[0], 0, p[2]], [[17, 0], [13, 5], [4, 9], [3, 96], [9, 100], [0, 101]], GOLD, { nu: 12 }), lathe([p[0], 126, p[2]], [[13, 0], [9, 8], [0, 13]], GOLD, { nu: 10 })); put(glow, ell([p[0], 114, p[2]], [10, 13, 10], tint(GOLD, PALE, 0.5), { nu: 10, nv: 7 })); }

    const meshes = [add(merge(land), matL, false), add(merge(glow), matG, false)];
    const shine = halos(bulbs.length + tubes.length * 2 + 12); meshes.push(shine.x); ends.push(shine.end);

    const cone = (() => {   // the light coming down: brightest up by the lamp, nothing at the floor's edge
        const g = new T.BufferGeometry(), m = 40, P = [], U = [], Ix = []; for (let i = 0; i <= m; i++) { const a = (TAU * i) / m; P.push(...polar(a, 30, HANG - 14), ...polar(a, 124, 3)); U.push(0, 1); if (i < m) { const k = i * 2; Ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
        g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("v", new T.Float32BufferAttribute(U, 1)); g.setIndex(Ix);
        const mt = new T.ShaderMaterial({ uniforms: { k: { value: 0.2 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: "attribute float v;varying float q;varying vec3 w,n;void main(){q=v;w=position;n=normalize(vec3(position.x,40.,position.z));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying float q;varying vec3 w,n;uniform float k;void main(){vec3 e=normalize(cameraPosition-w);float f=pow(abs(dot(normalize(n),e)),1.6);gl_FragColor=vec4(vec3(1.,.8,.46)*k*f*pow(1.-q,1.3),1.);\n#include <colorspace_fragment>\n}" }), x = new T.Mesh(g, mt); x.frustumCulled = false; x.renderOrder = 4; ends.push(() => { g.dispose(); mt.dispose(); }); return x;
    })(); meshes.push(cone);

    /* what changes with the student: the bulbs, how full the tubes are, the lamp and its gauge */
    let own = [], extra = [];
    function refresh() {
        own.forEach((x) => { x.parent && x.parent.remove(x); x.geometry.dispose(); }); extra.forEach((x) => x.parent && x.parent.remove(x)); extra = [];
        const L = [], K = [], share = new Map(shares().map((s) => [s.id, s.lit])), r = ready();
        bulbs.forEach((b) => { const g = STATES.indexOf(state(b.code).st); K.push(ell(b.p, [7.5, 7.5, 7.5], g <= 0 ? tint(DEEP, STONE, 0.22) : g === 1 ? dark(b.tint, 0.3) : g === 2 ? dark(b.tint, 0.62) : tint(b.tint, PALE, 0.55), { nu: 9, nv: 7 })); L.push(ell([b.p[0], b.p[1], b.p[2]], [4.5, 4.5, 4.5], GOLD, { nu: 6, nv: 4 })); });
        tubes.forEach((s) => { const v = share.get(s.q.c.id) || 0, h = 164 * v, full = [s.x, 20, s.z]; if (h > 1) K.push(lathe(full, [[11, 0], [11, Math.max(0, h - 3)], [8, h], [0, h]], (u, v) => tint(dark(s.q.tint, 0.55), tint(s.q.tint, PALE, 0.35), v), { nu: 14 })); L.push(lathe([s.x, 20 + h, s.z], [[11.5, 0], [11.5, 164 - h]], tint(DEEP, STONE, 0.42), { nu: 14 })); for (const t of [0.25, 0.5, 0.75]) L.push(ring([s.x, 20 + 164 * t, s.z], WORLD, 12.6, 1.2, dark(GOLD, 0.9), { nu: 4, nv: 18 })); });
        // the lamp: a stack of lens rings round a light that grows, and a gauge round it
        const cy = HANG + 56; K.push(ell([0, cy, 0], [15 + 22 * r, 20 + 30 * r, 15 + 22 * r], tint(GOLD, PALE, 0.35 + 0.4 * r), { nu: 20, nv: 14 })); for (let i = 0; i < 7; i++) { const y = HANG + 8 + i * 16, on = i / 7 < r; (on ? K : L).push(ring([0, y, 0], WORLD, 50 - 0.9 * Math.pow(i - 3, 2), 3, on ? tint(GOLD, GLASS, 0.55) : tint(NAVY, GLASS, 0.5), { nu: 6, nv: 40 })); }
        L.push(ring([0, 4, 0], WORLD, 116, 5, tint(DEEP, STONE, 0.3), { nu: 7, nv: 90 })); if (r > 0.005) K.push(ring([0, 4.6, 0], WORLD, 116, 6, tint(GOLD, PALE, 0.2), { nu: 7, nv: 90, from: 180, to: 180 + Math.min(359.9, 360 * r) }));
        cone.material.uniforms.k.value = 0.07 + 0.12 * r;
        own = [add(merge(L), matL, false), add(merge(K), matG, false)];
        // through every archway, that path's own islands
        cats.forEach((q) => { q.c.trails.flatMap((t) => t.codes.slice(0, q.c.trails.length > 2 ? 1 : 2).map((code, k) => [code, k, t])).slice(0, 4).forEach(([code, k], j, l) => { const side = (j - (l.length - 1) / 2) * (l.length > 1 ? 250 : 0), p = polar(q.a, 1290 + k * 330 + (j % 2) * 130, 0), src = isleOf(code); src.forEach((m) => { if (!m) return; const x = m.clone(); x.matrixAutoUpdate = true; x.scale.set(1, 1, 1); x.position.set(p[0] + Math.cos(q.a) * side, 0, p[2] + Math.sin(q.a) * side); x.rotation.y = 0; meshes[0].parent.add(x); extra.push(x); }); }); });
        let i = 0; const H = (x, y, z, s, c) => shine.put(i++, x, y, z, s, c);
        bulbs.forEach((b) => { const g = STATES.indexOf(state(b.code).st); H(b.p[0] * 0.945, b.p[1], b.p[2] * 0.945, g < 2 ? 0 : g === 2 ? 34 : 52, G.mul(b.tint, g === 3 ? 0.6 : 0.3)); });
        tubes.forEach((s) => { const v = share.get(s.q.c.id) || 0; H(s.x, 24 + 164 * v, s.z, 40 + 60 * v, G.mul(s.q.tint, v ? 0.5 : 0)); H(s.x, 30 + 80 * v, s.z, 110 * v, G.mul(s.q.tint, 0.22)); });
H(0, cy, 0, 230 + 260 * r, G.mul(rgb("#FFC766"), 0.3 + 0.35 * r)); H(0, cy, 0, 100 + 110 * r, G.mul(rgb("#FFE2A8"), 0.35 + 0.3 * r)); shine.done();
    }

    /* ---------- walking round in it ---------- */
    const solid = [...tubes.map((s) => [s.x, s.z, 24])], ME = 20;
    const ground = { slide(p, dx, dz) { const k = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 6)); for (let i = 0; i < k; i++) { p.x += dx / k; p.z += dz / k; for (const [x, z, r] of solid) { const ex = p.x - x, ez = p.z - z, d = Math.hypot(ex, ez), q = r + ME; if (d < q) { p.x = x + (ex / (d || 1)) * q; p.z = z + (ez / (d || 1)) * q; } } const d = Math.hypot(p.x, p.z); if (d > R - 44) { p.x *= (R - 44) / d; p.z *= (R - 44) / d; } } return p; } };
    const doors = cats.map((q) => { const p = polar(q.a, R - 70, 0); return { kind: "door", cat: q.c.id, x: p[0], z: p[2] }; });
    return {
        R, meshes, ground, refresh, start: { x: 0, z: 122, yaw: Math.PI }, doors,
        near(x, z) { const d = doors.find((q) => Math.hypot(q.x - x, q.z - z) < 92); if (d) return { kind: "door", cat: d.cat }; if (z > R - 120 && Math.abs(x) < 80) return { kind: "out" }; return Math.hypot(x, z) < 150 ? { kind: "core" } : null; },
        tap(ray, hit) { const { o, v } = ray; for (const d of doors) { const t = ((d.x - o.x) * v.x + (100 - o.y) * v.y + (d.z - o.z) * v.z); if (t > 0 && Math.hypot(o.x + v.x * t - d.x, (o.y + v.y * t - 100) * 0.8, o.z + v.z * t - d.z) < 110) return [d.x, d.z]; } const r = Math.hypot(hit.x, hit.z); return r > R - 40 ? null : [hit.x, hit.z]; },
        labels(cam, V, W, H) { const l = []; const see = (p, o) => { V.set(...p).project(cam); if (V.z < 1 && Math.abs(V.x) < 1.1 && Math.abs(V.y) < 1.1) l.push(Object.assign(o, { x: ((V.x + 1) / 2) * W, y: ((1 - V.y) / 2) * H, d: Math.hypot(p[0] - cam.position.x, p[2] - cam.position.z) })); }; cats.forEach((q) => see(polar(q.a, R - 14, SPRING + RISE + 58), { cat: q.c.id, tint: q.c.tint })); see([0, HANG + 52, 0], { core: true }); return l; },
        tick(t) { void t; void still; }, end() { ends.forEach((f) => f()); },
    };
}
