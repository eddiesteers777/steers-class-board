/* ==========================================
   Anchor Board — Paint Pier in 3D (js/paintCore.js has the rules; js/paintPlay.js plays it). Dec 27 2026.
   A bright paint yard on a pier: inflatable cover, round little players, splats that stay where they land.
   Made to be cheap on a Chromebook: the whole yard is one mesh with its light and shadows painted into it (no lights are
   worked out while playing), splats and paint balls are one draw each, and the picture gets smaller by itself if frames
   run slow. The shapes come from js/shape3d.js; three.js is the site's own small copy.
     makeStage(T, canvas) -> { frame(match, me, dt, o), splat(x, y, z, nx, ny, nz, color), burst(), kick(), overview(match, dt), screen(x, y, z), size(), dispose() }
========================================== */
import * as G from "./shape3d.js?v=2";
import * as C from "./paintCore.js?v=1";

const rgb = G.rgb, SUN = [0.45, 0.82, 0.36], clamp = G.clamp;
const mixC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Paint the light into a shape's own colors: a warm sun, a cool sky, darker near the floor. */
function lit(g, { ao = true, k = 1 } = {}) {
    const c = Float32Array.from(g.c);
    for (let a = 0; a < c.length; a += 3) {
        const nx = g.n[a], ny = g.n[a + 1], nz = g.n[a + 2], sun = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]), sky = 0.5 + 0.5 * ny, low = ao ? 0.72 + 0.28 * clamp(g.p[a + 1] / 0.9, 0, 1) : 1;
        c[a] *= (0.34 + 0.22 * sky + 0.62 * sun) * low * k; c[a + 1] *= (0.34 + 0.26 * sky + 0.56 * sun) * low * k; c[a + 2] *= (0.42 + 0.34 * sky + 0.44 * sun) * low * k;
    }
    return { p: g.p, n: g.n, c, i: g.i, t: g.t };
}
function geoOf(T, list) {
    const g = G.merge(list), b = new T.BufferGeometry();
    b.setAttribute("position", new T.BufferAttribute(g.p, 3)); b.setAttribute("color", new T.BufferAttribute(g.c, 3)); b.setIndex(new T.BufferAttribute(g.i, 1)); return b;
}
/** A flat four-cornered piece. */
function quad(a, b, c, d, col) {
    const p = new Float32Array([...a, ...b, ...c, ...d]), k = new Float32Array([...col, ...col, ...col, ...col]), n = new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]);
    return { p, n, c: k, i: new Uint32Array([0, 1, 2, 0, 2, 3]), t: new Float32Array(8) };
}
const box = (x, y, z, rx, ry, rz, col, e = 0.22, nu = 20, nv = 12) => G.ell([x, y, z], [rx, ry, rz], col, { e, ey: e, nu, nv });
const can = (x, z, rows, col, nu = 20) => G.lathe([x, 0, z], rows, col, { nu });

/* ---------- the yard ---------- */
const PAINTS = { wall: ["#FF7A59", "#FFE3B0"], drum: ["#14C2A8", "#E9FFF8"], snake: ["#F7C531", "#FF9F4A"], cube: ["#8B5CF6", "#E9DDFF"], pin: ["#E8489B", "#FFE0F0"], step: ["#59C83C", "#E4FFD8"], deck: ["#3E7BD6", "#BFD8FF"] };
function cover(s) {
    if (s.look === "light") {   // the little lighthouse in the middle
        const red = rgb("#FF5D5D"), white = rgb("#FFF6E8"), out = [];
        for (let i = 0; i < 5; i++) { const y0 = i * 0.62, y1 = y0 + 0.62, r = s.r - i * 0.09; out.push(G.lathe([0, 0, 0], [[r + 0.01, y0], [r - 0.08, y1]], i % 2 ? white : red, { nu: 24 })); }
        out.push(can(0, 0, [[1.35, 3.1], [1.35, 3.22], [0.6, 3.25], [0.6, 3.6], [0.85, 3.62], [0, 4.15]], (u, v) => (v > 0.35 && v < 0.6 ? rgb("#FFD36B") : rgb("#24345E"))));
        return out;
    }
    const [a, b] = PAINTS[s.look] || PAINTS.wall, A = rgb(a), B = rgb(b);
    if (s.kind === "can") {
        const r = s.r, h = s.h;
        if (s.look === "pin") return [can(s.x, s.z, [[r, 0], [r, 0.3], [r * 0.86, h * 0.45], [r * 0.94, h * 0.72], [r * 0.8, h - 0.15], [r * 0.45, h], [0, h + 0.02]], (u, v) => (v > 0.34 && v < 0.55 ? B : A))];
        return [can(s.x, s.z, [[r, 0], [r, h * 0.3], [r * 0.96, h * 0.34], [r * 0.96, h * 0.62], [r, h * 0.66], [r, h - 0.1], [r * 0.82, h], [0, h]], (u, v) => (v > 0.28 && v < 0.7 ? B : A), 28)];
    }
    const out = [box(s.x, s.h / 2, s.z, s.hw, s.h / 2, s.hd, A)], along = s.hw > s.hd;
    if (s.look === "snake" || s.look === "wall" || s.look === "deck") {   // the seams of an inflatable
        const len = along ? s.hw : s.hd, n = Math.max(2, Math.round(len / 0.8));
        for (let i = 1; i < n; i++) { const t = -len + (2 * len * i) / n; out.push(box(s.x + (along ? t : 0), s.h / 2, s.z + (along ? 0 : t), along ? 0.07 : s.hw + 0.025, s.h / 2 + 0.02, along ? s.hd + 0.025 : 0.07, B, 0.3, 12, 8)); }
    } else out.push(box(s.x, s.h * 0.55, s.z, s.hw + 0.03, s.h * 0.1, s.hd + 0.03, B, 0.2, 20, 4));
    return out;
}
function floor() {
    const out = [], nx = 88, nz = 60, wood = [rgb("#D9A066"), rgb("#CF955C"), rgb("#E2AA70"), rgb("#C98E57")];
    const P = new Float32Array((nx + 1) * (nz + 1) * 3), Cc = new Float32Array(P.length), idx = [];
    const shade = (x, z) => { let m = 1; for (const s of C.SOLIDS) { const d = s.kind === "can" ? Math.hypot(x - s.x, z - s.z) - s.r : Math.hypot(Math.max(0, Math.abs(x - s.x) - s.hw), Math.max(0, Math.abs(z - s.z) - s.hd)); const sd = d + 0; if (sd < 0.9) m = Math.min(m, 0.56 + 0.44 * clamp(sd / 0.9, 0, 1)); } return m; };
    for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k++) {
        const x = -C.W + (2 * C.W * i) / nx, z = -C.D + (2 * C.D * j) / nz, plank = wood[(Math.floor(z + C.D) * 7 + Math.floor((x + C.W + (Math.floor(z + C.D) % 2) * 2) / 4) * 3) % 4];
        let c = plank; const home = Math.abs(x) > C.W - 5;
        if (home) c = mixC(c, rgb(C.TEAMS[x < 0 ? 0 : 1].c), 0.42);
        const ring = Math.abs(Math.hypot(x, z) - 4.2) < 0.3, line = Math.abs(Math.abs(x) - (C.W - 5)) < 0.3; if (ring || line) c = mixC(c, rgb("#FFF6E8"), 0.7);
        const m = shade(x, z); P[k * 3] = x; P[k * 3 + 2] = z; Cc[k * 3] = c[0] * m * 0.96; Cc[k * 3 + 1] = c[1] * m * 0.96; Cc[k * 3 + 2] = c[2] * m;
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    out.push({ p: P, n: new Float32Array(P.length), c: Cc, i: new Uint32Array(idx), t: new Float32Array((P.length / 3) * 2) });
    return out;
}
/** Rails, posts and buoys round the edge, the sea, and a few things far off. */
function edge() {
    const out = [], post = rgb("#7A4B2E"), rail = rgb("#FFF1DA"), sea = rgb("#1E7FA8"), far = rgb("#2AA0BE");
    const W = C.W + 0.2, D = C.D + 0.2;
    out.push(quad([-90, -1.1, -80], [-90, -1.1, 80], [90, -1.1, 80], [90, -1.1, -80], sea));
    for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 30 + (i % 7) * 6, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8; if (Math.abs(x) < W + 2 && Math.abs(z) < D + 2) continue; out.push(quad([x - 1.8, -1.08, z], [x, -1.08, z + 0.18], [x + 1.8, -1.08, z], [x, -1.08, z - 0.18], far)); }
    // the pier's sides
    for (const [x, z, rx, rz] of [[0, D + 0.1, W + 0.2, 0.15], [0, -D - 0.1, W + 0.2, 0.15], [W + 0.1, 0, 0.15, D], [-W - 0.1, 0, 0.15, D]]) out.push(lit(box(x, -0.56, z, rx, 0.56, rz, post, 0.15, 12, 6)));
    const posts = (x0, z0, x1, z1, n) => { for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; out.push(lit(G.lathe([x, 0, z], [[0.14, -0.2], [0.14, 1.05], [0.2, 1.1], [0, 1.28]], post, { nu: 8 }))); } };
    posts(-W, -D, W, -D, 11); posts(-W, D, W, D, 11); posts(-W, -D, -W, D, 8); posts(W, -D, W, D, 8);
    for (const y of [0.55, 0.95]) for (const [a, b] of [[[-W, -D], [W, -D]], [[-W, D], [W, D]], [[-W, -D], [-W, D]], [[W, -D], [W, D]]]) out.push(lit(G.tube([[a[0], y, a[1]], [(a[0] + b[0]) / 2, y - 0.06, (a[1] + b[1]) / 2], [b[0], y, b[1]]], 0.055, rail, { nu: 6, nv: 16 }), { ao: false }));
    for (let i = 0; i < 8; i++) { const sx = i % 2 ? 1 : -1, x = -W + 4 + i * 5.4, z = sx * (D + 0.45); out.push(lit(G.ring([x, 0.2, z], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], 0.34, 0.11, (u) => (Math.floor(u * 4) % 2 ? rgb("#FFF6E8") : rgb("#FF5D5D")), { nu: 8, nv: 16 }), { ao: false })); }
    // islands, a tall lighthouse and clouds far off
    for (const [x, z, r, h] of [[-46, -34, 12, 6], [40, -44, 16, 9], [52, 20, 10, 5], [-38, 46, 14, 6], [6, 58, 9, 4]]) out.push(lit(G.ell([x, -2, z], [r, h, r * 0.8], rgb("#4FA36B"), { nu: 18, nv: 10 }), { ao: false }));
    for (let i = 0; i < 5; i++) out.push(G.lathe([40, 4, -44], [[2.2 - i * 0.22, i * 2.6], [1.98 - i * 0.22, (i + 1) * 2.6]], i % 2 ? rgb("#FFF6E8") : rgb("#FF5D5D"), { nu: 12 }));
    out.push(G.lathe([40, 17, -44], [[1.5, 0], [1.5, 0.2], [0.8, 0.3], [0.8, 1.6], [1.2, 1.7], [0, 2.8]], rgb("#FFD36B"), { nu: 12 }));
    for (let i = 0; i < 9; i++) { const a = i * 0.72, x = Math.cos(a) * 62, z = Math.sin(a) * 62, y = 16 + (i % 3) * 5; for (const [dx, dy, k] of [[0, 0, 1], [3.4, -0.6, 0.7], [-3.2, -0.8, 0.65]]) out.push(G.ell([x + dx, y + dy, z], [4 * k, 2.2 * k, 3 * k], rgb("#FFE9DC"), { nu: 10, nv: 7 })); }
    return out;
}
function dome(T) {
    const g = G.ell([0, 0, 0], [130, 110, 130], (u, v, q) => { const h = clamp(q[1] / 110, 0, 1); return h < 0.18 ? mixC(rgb("#FFC9A3"), rgb("#9FD8F2"), h / 0.18) : mixC(rgb("#9FD8F2"), rgb("#3D63C7"), (h - 0.18) / 0.82); }, { nu: 24, nv: 16 });
    return geoOf(T, [g]);
}

/* ---------- players ---------- */
function beanParts(T, color) {
    const main = rgb(color), deep = mixC(main, [0, 0, 0], 0.35), skin = rgb("#FFF1DC"), dark = rgb("#152347"), glass = rgb("#5FD8FF"), gold = rgb("#FFD36B");
    const body = [
        G.ell([0, 0.86, 0], [0.4, 0.62, 0.36], (u, v) => (v < 0.3 ? deep : main), { nu: 24, nv: 18, e: 0.92 }),
        box(0, 1.16, -0.27, 0.29, 0.2, 0.14, skin, 0.55, 18, 10),
        box(0, 1.18, -0.38, 0.23, 0.1, 0.055, dark, 0.5, 16, 8),
        G.ell([-0.09, 1.21, -0.43], [0.05, 0.03, 0.012], glass, { nu: 8, nv: 6 }),
        box(0, 1.47, 0, 0.3, 0.075, 0.3, deep, 0.6, 16, 8),
        // arms reaching to the marker
        G.tube([[-0.36, 0.95, 0], [-0.3, 0.76, -0.3], [0.04, 0.8, -0.46]], 0.085, main, { nu: 8, nv: 10 }),
        G.tube([[0.36, 0.95, 0], [0.34, 0.74, -0.18], [0.17, 0.8, -0.34]], 0.085, main, { nu: 8, nv: 10 }),
        // the marker: plainly a toy, with its paint hopper on top
        G.tube([[0.14, 0.82, -0.28], [0.14, 0.82, -0.82]], 0.065, dark, { nu: 10, nv: 4 }),
        G.tube([[0.14, 0.82, -0.82], [0.14, 0.82, -0.9]], 0.085, gold, { nu: 10, nv: 3 }),
        G.ell([0.14, 0.98, -0.45], [0.12, 0.11, 0.16], gold, { nu: 12, nv: 9 }),
    ].map((g) => lit(g, { ao: false }));
    return { body: geoOf(T, body), foot: geoOf(T, [lit(box(0, 0.11, -0.04, 0.13, 0.11, 0.2, deep, 0.7, 14, 8), { ao: false })]) };
}
/** A splat: a lumpy blot with a few drops round it, flat, facing +z. */
function splatShape(T) {
    const p = [], c = [], ix = []; let v = 0;
    const blob = (cx, cy, r, n, wob) => { const c0 = v; p.push(cx, cy, 0); c.push(1, 1, 1); v++; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, k = r * (1 + wob[i % wob.length]); p.push(cx + Math.cos(a) * k, cy + Math.sin(a) * k, 0); c.push(0.86, 0.86, 0.86); v++; } for (let i = 0; i < n; i++) ix.push(c0, c0 + 1 + i, c0 + 1 + ((i + 1) % n)); };
    blob(0, 0, 0.2, 18, [0.1, -0.2, 0.45, -0.15, 0.05, -0.25, 0.3, -0.05, -0.2]);
    blob(0.3, 0.12, 0.045, 7, [0]); blob(-0.26, -0.2, 0.06, 7, [0]); blob(-0.1, 0.33, 0.03, 6, [0]); blob(0.2, -0.29, 0.035, 6, [0]);
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(c), 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(ix), 1)); return g;
}
const MAX_SPLATS = 420, MAX_BALLS = 90;

export function makeStage(T, canvas) {
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.toneMapping = T.NoToneMapping;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(62, 16 / 9, 0.08, 320); cam.rotation.order = "YXZ";
    const vmScene = new T.Scene(), vmCam = new T.PerspectiveCamera(55, 16 / 9, 0.01, 10);
    const paint = new T.MeshBasicMaterial({ vertexColors: true }), bin = [paint];
    const keepGeo = (g) => { bin.push(g); return g; };
    const yard = new T.Mesh(keepGeo(geoOf(T, [...floor(), ...C.SOLIDS.flatMap(cover).map((g) => lit(g)), ...edge()])), paint); yard.frustumCulled = false; scene.add(yard);
    const sky = new T.Mesh(keepGeo(dome(T)), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, depthWrite: false })); sky.renderOrder = -1; bin.push(sky.material); scene.add(sky);

    /* paint in the air, and where it landed */
    const flat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); bin.push(flat);
    const marks = new T.InstancedMesh(keepGeo(splatShape(T)), flat, MAX_SPLATS); marks.frustumCulled = false; marks.count = 0; scene.add(marks); let at = 0;
    const shot = new T.MeshBasicMaterial({ vertexColors: true }); bin.push(shot);
    const balls = new T.InstancedMesh(keepGeo(geoOf(T, [lit(G.ell([0, 0, 0], [0.095, 0.095, 0.095], [1, 1, 1], { nu: 10, nv: 8 }), { ao: false, k: 1.25 })])), shot, MAX_BALLS); balls.frustumCulled = false; balls.count = 0; scene.add(balls);
    const bits = new T.InstancedMesh(balls.geometry, shot, 120); bits.frustumCulled = false; bits.count = 0; scene.add(bits); let flying = [];
    const M = new T.Matrix4(), tint = new T.Color(), colorFor = new Map(), col = (hex) => { let c = colorFor.get(hex); if (!c) colorFor.set(hex, (c = new T.Color(hex))); return c; };
    for (let i = 0; i < MAX_SPLATS; i++) marks.setColorAt(i, tint.set("#ffffff")); for (let i = 0; i < MAX_BALLS; i++) balls.setColorAt(i, tint); for (let i = 0; i < 120; i++) bits.setColorAt(i, tint);
    const place = (mesh, i, x, y, z, k) => { M.set(k, 0, 0, x, 0, k, 0, y, 0, 0, k, z, 0, 0, 0, 1); mesh.setMatrixAt(i, M); };
    function splat(x, y, z, nx, ny, nz, hex, size = 1) {
        const n = G.unit([nx, ny, nz]), hint = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let u = G.unit(G.cross(hint, n)), v = G.cross(n, u);
        const a = Math.random() * 6.28, ca = Math.cos(a), sa = Math.sin(a), k = size * (0.85 + Math.random() * 0.5), U = [0, 1, 2].map((i) => (u[i] * ca + v[i] * sa) * k), V = [0, 1, 2].map((i) => (v[i] * ca - u[i] * sa) * k), lift = 0.012 + (at % 9) * 0.0014;
        M.set(U[0], V[0], n[0], x + n[0] * lift, U[1], V[1], n[1], y + n[1] * lift, U[2], V[2], n[2], z + n[2] * lift, 0, 0, 0, 1);
        marks.setMatrixAt(at, M); marks.setColorAt(at, col(hex)); at = (at + 1) % MAX_SPLATS; marks.count = Math.max(marks.count, at || MAX_SPLATS); marks.instanceMatrix.needsUpdate = true; marks.instanceColor.needsUpdate = true;
    }
    function burst(x, y, z, hex, n = 10, speed = 3) { for (let i = 0; i < n && flying.length < 120; i++) { const a = Math.random() * 6.28, b = Math.random() * 1.4 - 0.2, v = speed * (0.4 + Math.random()); flying.push({ x, y, z, vx: Math.cos(a) * Math.cos(b) * v, vy: Math.sin(b) * v + 1.5, vz: Math.sin(a) * Math.cos(b) * v, age: 0, c: col(hex), k: 0.35 + Math.random() * 0.6 }); } }

    /* players */
    const parts = new Map(), beans = new Map(), partsFor = (hex) => { let p = parts.get(hex); if (!p) { parts.set(hex, (p = beanParts(T, hex))); bin.push(p.body, p.foot); } return p; };
    const iceMat = new T.MeshBasicMaterial({ color: "#BFEFFF", transparent: true, opacity: 0.42, depthWrite: false }), shieldMat = new T.MeshBasicMaterial({ color: "#FFF3B0", transparent: true, opacity: 0.22, depthWrite: false }), shadeMat = new T.MeshBasicMaterial({ color: "#2A1630", transparent: true, opacity: 0.3, depthWrite: false }); bin.push(iceMat, shieldMat, shadeMat);
    const iceGeo = keepGeo(geoOf(T, [box(0, 0.85, -0.1, 0.62, 0.86, 0.66, [1, 1, 1], 0.2, 20, 12)])), bubbleGeo = keepGeo(geoOf(T, [G.ell([0, 0.82, 0], [0.72, 0.95, 0.72], [1, 1, 1], { nu: 18, nv: 12 })])), shadeGeo = keepGeo(geoOf(T, [G.lathe([0, 0, 0], [[0.46, 0], [0, 0]], [1, 1, 1], { nu: 18 })]));
    function beanFor(m, p) {
        const hex = C.colorOf(m, p); let b = beans.get(p.id);
        if (b && b.hex === hex) return b; if (b) scene.remove(b.g, b.shade);
        const P = partsFor(hex), g = new T.Group(), tilt = new T.Group(), body = new T.Mesh(P.body, paint), l = new T.Mesh(P.foot, paint), r = new T.Mesh(P.foot, paint), ice = new T.Mesh(iceGeo, iceMat), bub = new T.Mesh(bubbleGeo, shieldMat), shade = new T.Mesh(shadeGeo, shadeMat);
        tilt.add(body); g.add(tilt, l, r, ice, bub); scene.add(g, shade); b = { hex, g, tilt, l, r, ice, bub, shade, step: 0, x: p.x, z: p.z, flash: 0 }; beans.set(p.id, b); return b;
    }
    function movePlayers(m, me, dt) {
        const seen = new Set();
        for (const p of m.players) {
            seen.add(p.id); const b = beanFor(m, p), mine = me && p.id === me.id;
            b.g.visible = !mine; b.shade.visible = !mine;
            const moved = Math.hypot(p.x - b.x, p.z - b.z); b.x = p.x; b.z = p.z; b.step += moved * 3.4; const run = clamp(moved / Math.max(dt, 0.001) / 5, 0, 1);
            b.g.position.set(p.x, p.y, p.z); b.g.rotation.y = p.yaw;
            b.tilt.position.y = (p.low ? -0.3 : 0) + Math.abs(Math.sin(b.step)) * 0.07 * run; b.tilt.scale.set(1, p.low ? 0.82 : 1, 1); b.tilt.rotation.z = Math.sin(b.step) * 0.09 * run; b.tilt.rotation.x = p.frozen ? 0 : clamp(p.pitch * 0.35, -0.35, 0.35);
            b.l.position.set(-0.19, Math.max(0, Math.sin(b.step)) * 0.18 * run, Math.cos(b.step) * 0.2 * run); b.r.position.set(0.19, Math.max(0, -Math.sin(b.step)) * 0.18 * run, -Math.cos(b.step) * 0.2 * run);
            b.ice.visible = p.frozen; b.bub.visible = !p.frozen && (p.shield > 0 || p.busy);
            b.flash = Math.max(0, b.flash - dt); const k = 1 + b.flash * 0.9; b.g.scale.set(k, 1 / Math.sqrt(k), k);
            b.shade.position.set(p.x, C.floorAt(p.x, p.z, p.y) + 0.02, p.z);
        }
        for (const [id, b] of beans) if (!seen.has(id)) { scene.remove(b.g, b.shade); beans.delete(id); }
    }
    function moveBalls(m, me, dt) {
        let n = 0;
        for (const b of m.balls) {
            if (n >= MAX_BALLS) break; const from = C.byId(m, b.by); let x = b.x, y = b.y, z = b.z;
            if (me && b.by === me.id && b.age < 0.14) { const k = 1 - b.age / 0.14, rx = Math.cos(me.yaw), rz = -Math.sin(me.yaw); x += rx * 0.22 * k; z += rz * 0.22 * k; y -= 0.2 * k; }   // leaves from the marker, then flies where the crosshair was
            else if (b.age < 0.03) continue;
            place(balls, n, x, y, z, 1); balls.setColorAt(n, col(from ? C.colorOf(m, from) : "#ffffff")); n++;
        }
        balls.count = n; balls.instanceMatrix.needsUpdate = true; balls.instanceColor.needsUpdate = true;
        let k = 0; flying = flying.filter((f) => { f.age += dt; f.vy -= 14 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; return f.age < 0.55 && f.y > 0; });
        for (const f of flying) { place(bits, k, f.x, f.y, f.z, f.k * (1 - f.age / 0.6)); bits.setColorAt(k, f.c); k++; }
        bits.count = k; bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true;
    }

    /* the marker in the player's own hands */
    const vm = new T.Group(); vmScene.add(vm); let vmFor = "", kickT = 0, bob = 0;
    function marker(hex) {
        if (vmFor === hex) return; vmFor = hex; vm.children.slice().forEach((c) => { vm.remove(c); c.geometry.dispose(); });
        const main = rgb(hex), dark = rgb("#1B2B55"), gold = rgb("#FFD36B"), glove = rgb("#FFF1DC");
        const list = [
            box(0, 0, -0.02, 0.05, 0.062, 0.19, dark, 0.35, 18, 10), box(0, 0.012, -0.05, 0.053, 0.02, 0.15, main, 0.3, 14, 6),
            G.tube([[0, 0.012, -0.18], [0, 0.012, -0.46]], 0.031, dark, { nu: 14, nv: 4 }), G.tube([[0, 0.012, -0.46], [0, 0.012, -0.52]], 0.042, main, { nu: 14, nv: 3 }),
            G.ell([0, 0.108, -0.04], [0.048, 0.046, 0.08], gold, { nu: 18, nv: 12 }), G.tube([[0, 0.05, -0.04], [0, 0.08, -0.04]], 0.022, dark, { nu: 10, nv: 3 }),
            G.tube([[0, -0.04, 0.07], [0, -0.15, 0.12]], 0.035, dark, { nu: 10, nv: 4 }),
            G.ell([0.012, -0.11, 0.11], [0.062, 0.055, 0.07], glove, { nu: 14, nv: 10 }), G.tube([[0.02, -0.14, 0.14], [0.13, -0.27, 0.36]], 0.05, main, { nu: 12, nv: 6 }),
            G.ell([-0.028, -0.062, -0.2], [0.055, 0.045, 0.065], glove, { nu: 14, nv: 10 }), G.tube([[-0.04, -0.09, -0.19], [-0.2, -0.26, 0.1]], 0.046, main, { nu: 12, nv: 6 }),
        ].map((g) => lit(g, { ao: false }));
        vm.add(new T.Mesh(geoOf(T, list), paint));
    }
    function hold(me, m, dt, o) {
        marker(C.colorOf(m, me));
        const sp = Math.hypot(me.vx, me.vz); bob += dt * sp * 1.9; kickT = Math.max(0, kickT - dt * 9);
        const rl = me.reload ? Math.sin(Math.min(1, me.reload.t / (C.TUNE.reloadS + me.reload.extra)) * Math.PI) : 0, run = me.sprint ? 1 : 0, still = o.calm ? 0 : clamp(sp / 8, 0, 1);
        const tall = cam.aspect < 1; vm.position.set((tall ? 0.11 : 0.23) + Math.sin(bob) * 0.008 * still - run * 0.05, -0.215 + Math.abs(Math.cos(bob)) * 0.008 * still - rl * 0.07 - (me.low ? 0.015 : 0), -0.6 + kickT * 0.05); vm.scale.setScalar(tall ? 0.72 : 0.9);
        vm.rotation.set(kickT * 0.09 - rl * 0.5, run * 0.55 + 0.03, rl * 0.45);
        vm.visible = !me.frozen && !me.busy;
    }

    /* drawing, and keeping up */
    let scale = 1, cap = Math.min(1.25, window.devicePixelRatio || 1), sum = 0, count = 0, w = 0, h = 0;
    function size() {
        const W = canvas.clientWidth || 640, H = canvas.clientHeight || 360; w = W; h = H;
        renderer.setPixelRatio(cap * scale); renderer.setSize(W, H, false); cam.aspect = vmCam.aspect = W / H; cam.fov = W < H ? 78 : 62; cam.updateProjectionMatrix(); vmCam.updateProjectionMatrix();
    }
    function pace(dt) {
        sum += dt; if (++count < 45) return; const avg = sum / count; sum = 0; count = 0;
        if (avg > 0.026 && scale > 0.5) { scale = Math.max(0.5, scale - 0.14); size(); } else if (avg < 0.0175 && scale < 1) { scale = Math.min(1, scale + 0.07); size(); }
    }
    const draw = () => { renderer.autoClear = true; renderer.render(scene, cam); if (vm.visible) { renderer.autoClear = false; renderer.clearDepth(); renderer.render(vmScene, vmCam); } };
    function frame(m, me, dt, o = {}) {
        if (canvas.clientWidth !== w || canvas.clientHeight !== h) size();
        movePlayers(m, me, dt); moveBalls(m, me, dt); hold(me, m, dt, o); pace(dt);
        const eye = C.eyeOf(me); cam.position.set(me.x, me.frozen ? eye + 0.35 : eye, me.z); cam.rotation.set(me.pitch + me.kp, me.yaw + me.ky, me.frozen ? 0.05 : 0);
        draw();
    }
    /** For the board and the screens before and after: the whole yard from above, turning slowly. */
    let turn = 0.6;
    function overview(m, dt, o = {}) {
        if (canvas.clientWidth !== w || canvas.clientHeight !== h) size();
        movePlayers(m, null, dt); moveBalls(m, null, dt); vm.visible = false; turn += dt * (o.spin == null ? 0.06 : o.spin);
        const wide = Math.max(1, 1.45 / cam.aspect), sway = Math.sin(turn) * 0.32, far = (o.close ? 26 : 34) * wide;
        cam.position.set(Math.sin(sway) * far * 0.75, far * 0.78, Math.cos(sway) * far * 0.75); cam.rotation.set(-0.81, sway, 0);
        draw();
    }
    const vec = new T.Vector3();
    /** Where a spot in the yard shows on the screen (0 to 1 each way), or null when it is behind. */
    function screen(x, y, z) { vec.set(x, y, z).project(cam); return vec.z > 1 ? null : [(vec.x + 1) / 2, (1 - vec.y) / 2]; }
    return {
        frame, overview, splat, burst, screen, size,
        kick() { kickT = 1; }, flash(id) { const b = beans.get(id); if (b) b.flash = 0.16; }, clear() { marks.count = 0; at = 0; },
        get scale() { return scale; },
        dispose() { vm.children.forEach((c) => c.geometry.dispose()); bin.forEach((x) => x.dispose()); renderer.dispose(); },
    };
}
