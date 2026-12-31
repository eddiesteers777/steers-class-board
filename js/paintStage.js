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
import { props, roofs } from "./paintProps.js?v=1";
import { makeCrowd, jog } from "./crowd3d.js?v=3";
import { setFrame, bones as kidBones, HR } from "./kid3d.js?v=5";
import * as Buddy from "./buddy.js?v=2";
import { skins, join, KINDS } from "./coastSkin.js?v=10";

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

/* ---------- the yard ---------- */
function floor() {
    const out = [], nx = 168, nz = 114, wood = [rgb("#D9A066"), rgb("#CF955C"), rgb("#E2AA70"), rgb("#C98E57")];
    const P = new Float32Array((nx + 1) * (nz + 1) * 3), Cc = new Float32Array(P.length), Q = new Float32Array((nx + 1) * (nz + 1) * 4), idx = [];
    /* where the sun doesn't reach the planks: look toward it from four spots round each point */
    const shadow = (x, z) => [[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]].reduce((n, [dx, dz]) => { const ax = x + dx, az = z + dz, h = C.hitWorld(ax, 0.02, az, ax + SUN[0] * 7, 0.02 + SUN[1] * 7, az + SUN[2] * 7); return n + (h && Math.abs(ax + SUN[0] * 7 * h.t) < C.W - 0.02 && Math.abs(az + SUN[2] * 7 * h.t) < C.D - 0.02 ? 0.25 : 0); }, 0);
    const shade = (x, z) => { let m = 1; for (const s of C.SOLIDS) { const d = s.kind === "can" ? Math.hypot(x - s.x, z - s.z) - s.r : Math.hypot(Math.max(0, Math.abs(x - s.x) - s.hw), Math.max(0, Math.abs(z - s.z) - s.hd)); const sd = d + 0; if (sd < 0.9) m = Math.min(m, 0.56 + 0.44 * clamp(sd / 0.9, 0, 1)); } return m; };
    for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k++) {
        const x = -C.W + (2 * C.W * i) / nx, z = -C.D + (2 * C.D * j) / nz, plank = wood[(Math.floor(z + C.D) * 7 + Math.floor((x + C.W + (Math.floor(z + C.D) % 2) * 2) / 4) * 3) % 4];
        let c = plank; const home = Math.abs(x) > C.W - 5; if (C.HOUSES.some((h) => Math.abs(x - h.x) < h.hw && Math.abs(z - h.z) < h.hd)) c = mixC(c, rgb("#6E4527"), 0.4);
        if (home) c = mixC(c, rgb(C.TEAMS[x < 0 ? 0 : 1].c), 0.42);
        const ring = Math.abs(Math.hypot(x, z) - 4.2) < 0.3, line = Math.abs(Math.abs(x) - (C.W - 5)) < 0.3; if (ring || line) c = mixC(c, rgb("#FFF6E8"), 0.7);
        const m = shade(x, z) * (1 - 0.34 * shadow(x, z)), tile = KINDS.wood[1] / 60; Q.set([z / tile, x / tile, KINDS.wood[0], 1], k * 4); P[k * 3] = x; P[k * 3 + 2] = z; Cc[k * 3] = c[0] * m * 0.96; Cc[k * 3 + 1] = c[1] * m * 0.96; Cc[k * 3 + 2] = c[2] * m;
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    out.push({ p: P, n: new Float32Array(P.length), c: Cc, i: new Uint32Array(idx), t: new Float32Array((P.length / 3) * 2), k: Q });
    return out;
}
/** The sea round the pier, and a few things far off (what's on the pier itself is js/paintProps.js). */
function edge() {
    const out = [], sea = rgb("#1E7FA8"), far = rgb("#2AA0BE");
    const W = C.W + 0.2, D = C.D + 0.2;
    out.push(quad([-90, -1.1, -80], [-90, -1.1, 80], [90, -1.1, 80], [90, -1.1, -80], sea));
    for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 30 + (i % 7) * 6, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8; if (Math.abs(x) < W + 2 && Math.abs(z) < D + 2) continue; out.push(quad([x - 1.8, -1.08, z], [x, -1.08, z + 0.18], [x + 1.8, -1.08, z], [x, -1.08, z - 0.18], far)); }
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
/** A paintball marker, pointing down -z, the grip at the middle: hopper of paint on top, air tank behind, ported barrel. In metres. */
function markerShapes(main) {
    const body = rgb("#2B3550"), steel = rgb("#8E99AB"), black = rgb("#141A2B"), balls = main, tube = (a, b, r, c, nu = 12) => G.tube([a, b], r, c, { nu, nv: 3 });
    return [
        box(0, 0.005, -0.03, 0.036, 0.047, 0.17, body, 0.35, 16, 10), box(0, 0.012, -0.03, 0.04, 0.014, 0.13, main, 0.3, 12, 6),
        tube([0, 0.022, -0.19], [0, 0.022, -0.5], 0.019, black), tube([0, 0.022, -0.34], [0, 0.022, -0.5], 0.028, body),
        ...[-0.37, -0.41, -0.45].map((z) => G.ring([0, 0.022, z], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], 0.028, 0.006, main, { nu: 6, nv: 16 })),
        // the hopper: a tall egg on a short neck, a few paintballs showing through its window
        tube([0, 0.04, -0.06], [0, 0.085, -0.045], 0.022, black), G.ell([0, 0.135, -0.015], [0.052, 0.062, 0.105], black, { nu: 18, nv: 12 }),
        ...[[-0.04, 0.125, -0.05], [-0.047, 0.14, -0.012], [-0.043, 0.12, 0.022], [0.04, 0.125, -0.05], [0.047, 0.14, -0.012], [0.043, 0.12, 0.022]].map((q) => G.ell(q, [0.018, 0.018, 0.018], balls, { nu: 8, nv: 6 })),
        G.ell([0, 0.195, -0.015], [0.03, 0.01, 0.05], main, { nu: 12, nv: 6 }),
        // grip and trigger guard, the foregrip, and the tank that drives it
        tube([0, -0.03, 0.06], [0, -0.14, 0.105], 0.027, black), tube([0, -0.04, -0.02], [0, -0.095, -0.012], 0.01, body, 8), tube([0, -0.095, -0.012], [0, -0.1, 0.075], 0.01, body, 8), tube([0, -0.02, -0.14], [0, -0.1, -0.15], 0.022, black),
        tube([0, -0.012, 0.12], [0, -0.03, 0.17], 0.022, steel), tube([0, -0.03, 0.17], [0, -0.075, 0.35], 0.05, steel, 16), G.ell([0, -0.077, 0.358], [0.05, 0.05, 0.03], steel, { nu: 14, nv: 8 }), tube([0, -0.042, 0.215], [0, -0.052, 0.255], 0.053, main, 16),
    ];
}
/** How a character stands with a marker up: both arms forward, elbows bent. */
const AIM = { rSh: [-28, 0, -6], rEl: [-68, 0, 0], lSh: [-58, -18, 2], lEl: [-38, -20, 0] };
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
    const far = new T.Mesh(keepGeo(geoOf(T, edge())), paint); far.frustumCulled = false; scene.add(far);
    /* the pier and what's on it, drawn with the park's materials: plain colors until the pictures arrive, and if they never do */
    const grain = new T.ShaderMaterial({ uniforms: { skin: { value: null }, on: { value: 0 } }, vertexShader: "attribute vec3 color;attribute vec4 k;varying vec3 c;varying vec2 q;flat varying float m;void main(){c=color;q=k.xy;m=k.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: "uniform mediump sampler2DArray skin;uniform float on;varying vec3 c;varying vec2 q;flat varying float m;void main(){vec4 t=texture(skin,vec3(q,floor(m+.5)));vec3 a=c*mix(vec3(1.),clamp(t.r*2.,0.,2.)*(vec3(1.)+vec3(.34,.02,-.4)*(t.g-.502)),on);a*=1.+on*(t.b-.502)*.7;gl_FragColor=vec4(a,1.);\n#include <colorspace_fragment>\n}" }); bin.push(grain);
    const built = join([...floor(), ...props(lit)]), pier = new T.BufferGeometry(); pier.setAttribute("position", new T.BufferAttribute(built.p, 3)); pier.setAttribute("color", new T.BufferAttribute(built.c, 3)); pier.setAttribute("k", new T.BufferAttribute(built.k, 4)); pier.setIndex(new T.BufferAttribute(built.i, 1));
    const yard = new T.Mesh(keepGeo(pier), grain); yard.frustumCulled = false; scene.add(yard);
    const tops = join(roofs(lit)), lid = new T.BufferGeometry(); lid.setAttribute("position", new T.BufferAttribute(tops.p, 3)); lid.setAttribute("color", new T.BufferAttribute(tops.c, 3)); lid.setAttribute("k", new T.BufferAttribute(tops.k, 4)); lid.setIndex(new T.BufferAttribute(tops.i, 1));
    const roof = new T.Mesh(keepGeo(lid), grain); roof.frustumCulled = false; scene.add(roof);
    let gone = false, pictures = null;
    import("./vendor/three.more.min.js?v=1").then((M) => skins(T, M, { lvl: { value: 1 } })).then((S) => { if (gone) return S.end(); pictures = S; grain.uniforms.skin.value = S.map; grain.uniforms.on.value = 1; }).catch((e) => console.warn("Paint Pier: surface pictures not loaded:", e && e.message));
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
    /* players: each one is their own character (js/crowd3d.js makes it from the same look as the hub), in a vest and headband of their team's color, marker up */
    const beans = new Map(), crowd = makeCrowd(T), gear = new Map();
    const sun = new T.DirectionalLight("#FFE3C2", 2.1); sun.position.set(SUN[0] * 60, SUN[1] * 60, SUN[2] * 60); scene.add(sun, new T.HemisphereLight("#D6E4FF", "#A8855E", 1.9));   // only the characters are lit by these
    const iceMat = new T.MeshBasicMaterial({ color: "#BFEFFF", transparent: true, opacity: 0.42, depthWrite: false }), shieldMat = new T.MeshBasicMaterial({ color: "#FFF3B0", transparent: true, opacity: 0.22, depthWrite: false }), shadeMat = new T.MeshBasicMaterial({ color: "#2A1630", transparent: true, opacity: 0.3, depthWrite: false }); bin.push(iceMat, shieldMat, shadeMat);
    const iceGeo = keepGeo(geoOf(T, [box(0, 0.85, -0.1, 0.62, 0.86, 0.66, [1, 1, 1], 0.2, 20, 12)])), bubbleGeo = keepGeo(geoOf(T, [G.ell([0, 0.82, 0], [0.72, 0.95, 0.72], [1, 1, 1], { nu: 18, nv: 12 })])), shadeGeo = keepGeo(geoOf(T, [G.lathe([0, 0, 0], [[0.46, 0], [0, 0]], [1, 1, 1], { nu: 18 })]));
    const REST = kidBones(Buddy.REST), SPINE = REST.chest[1] - REST.pelvis[1], WIDE = Math.abs(REST.l.sh[0]), TALL = REST.head[1] + HR, K = 1.55 / TALL;   // character units to metres
    const gearFor = (hex) => {
        let x = gear.get(hex); if (x) return x; const main = rgb(hex), deep = mixC(main, [0, 0, 0], 0.3);
        x = {
            vest: keepGeo(geoOf(T, [G.ell([0, 0, 0], [WIDE * 1.12, SPINE * 0.62, WIDE * 0.92], main, { e: 0.55, ey: 0.45, nu: 22, nv: 12 }), G.ell([0, SPINE * 0.06, 0], [WIDE * 1.16, SPINE * 0.09, WIDE * 0.96], [1, 0.96, 0.9], { e: 0.55, ey: 0.4, nu: 22, nv: 6 })].map((g) => lit(g, { ao: false })))),
            band: keepGeo(geoOf(T, [lit(G.ring([0, 0, 0], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], HR * 1.09, HR * 0.13, main, { nu: 8, nv: 30 }), { ao: false }), lit(G.ell([0, 0, -HR * 1.12], [HR * 0.2, HR * 0.16, HR * 0.14], deep, { nu: 10, nv: 8 }), { ao: false })])),
            gun: keepGeo(geoOf(T, markerShapes(main).map((g) => lit(g, { ao: false })))),
        };
        gear.set(hex, x); return x;
    };
    const lookFor = (p) => (p.lk && Buddy.validLook(p.lk) ? p.lk : Buddy.seedLook(p.nm || p.id));
    const part = (geo, to) => { const x = new T.Mesh(geo, paint); x.matrixAutoUpdate = false; x.frustumCulled = false; to.add(x); return x; };
    function drop(b) { scene.remove(b.g, b.shade); b.body.dispose(); }
    function beanFor(m, p) {
        const hex = C.colorOf(m, p), look = lookFor(p), key = hex + look; let b = beans.get(p.id);
        if (b && b.key === key) return b; if (b) drop(b);
        const g = new T.Group(), body = crowd.body(look, 0.28), W = gearFor(hex), ice = new T.Mesh(iceGeo, iceMat), bub = new T.Mesh(bubbleGeo, shieldMat), shade = new T.Mesh(shadeGeo, shadeMat);
        body.mesh.scale.setScalar(K); body.mesh.rotation.y = Math.PI;   // a character faces +z, a player at yaw 0 looks down -z
        g.add(body.mesh, ice, bub); scene.add(g, shade);
        b = { key, g, body, vest: part(W.vest, body.mesh), band: part(W.band, body.mesh), gun: part(W.gun, body.mesh), ice, bub, shade, step: 0, x: p.x, z: p.z, flash: 0 }; beans.set(p.id, b); return b;
    }
    const POSE = {}; for (const k in Buddy.REST) POSE[k] = Buddy.REST[k];
    function stand(b, p, run) {
        const P = {}; for (const k in POSE) { const v = POSE[k]; P[k] = Array.isArray(v) ? v.slice() : v; }
        if (run > 0.05 && !p.frozen) jog(P, b.step, run);
        for (const k in AIM) P[k] = AIM[k].slice();
        if (p.low) P.pos = [P.pos[0], P.pos[1] - 13, P.pos[2]];
        const tip = p.frozen ? 0 : clamp(p.pitch, -0.6, 0.6) * 38; P.neck = [(p.low ? -6 : 0) - tip * 0.6, 0, 0]; P.spine = [(p.low ? 14 : 4) - tip * 0.25, P.spine[1] * 0.4, 0]; P.mouth = p.frozen ? 2 : -1;
        const B = b.body.set(P, p.frozen ? 0 : performance.now() / 1000), at = G.at;
        setFrame(b.vest, at(B.pelvis, B.S, 0, SPINE * 0.56, 0), B.S);
        setFrame(b.band, at(B.head, B.N, 0, HR * 0.38, -HR * 0.04), B.N);
        setFrame(b.gun, at(B.chest, B.S, -WIDE * 0.42, -SPINE * 0.3, HR * 1.2), [[-B.S[0][0], -B.S[0][1], -B.S[0][2]], B.S[1], [-B.S[2][0], -B.S[2][1], -B.S[2][2]]], 1 / K);
    }
    function movePlayers(m, me, dt) {
        const seen = new Set();
        for (const p of m.players) {
            seen.add(p.id); const mine = me && p.id === me.id;
            if (mine) { const b = beans.get(p.id); if (b) { b.g.visible = false; b.shade.visible = false; } continue; }
            const b = beanFor(m, p); b.g.visible = true; b.shade.visible = true;
            const moved = Math.hypot(p.x - b.x, p.z - b.z); b.x = p.x; b.z = p.z; b.step += moved * 0.62; const run = clamp(moved / Math.max(dt, 0.001) / 5, 0, 1);
            b.g.position.set(p.x, p.y, p.z); b.g.rotation.y = p.yaw; stand(b, p, run);
            b.ice.visible = p.frozen; b.bub.visible = !p.frozen && (p.shield > 0 || p.busy);
            b.flash = Math.max(0, b.flash - dt); const k = 1 + b.flash * 0.9; b.g.scale.set(k, 1 / Math.sqrt(k), k);
            b.shade.position.set(p.x, C.floorAt(p.x, p.z, p.y) + 0.02, p.z);
        }
        for (const [id, b] of beans) if (!seen.has(id)) { drop(b); beans.delete(id); }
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
    function marker(hex, skinHex) {
        if (vmFor === hex + skinHex) return; vmFor = hex + skinHex; vm.children.slice().forEach((c) => { vm.remove(c); c.geometry.dispose(); });
        const main = rgb(hex), skin = rgb(skinHex), cuff = rgb("#FFF6E8");
        const list = [
            ...markerShapes(main),
            G.ell([0.012, -0.11, 0.11], [0.052, 0.05, 0.062], skin, { nu: 14, nv: 10 }), G.tube([[0.02, -0.14, 0.14], [0.055, -0.18, 0.21]], 0.038, skin, { nu: 12, nv: 4 }), G.tube([[0.05, -0.174, 0.2], [0.062, -0.19, 0.225]], 0.05, cuff, { nu: 12, nv: 3 }), G.tube([[0.06, -0.188, 0.22], [0.14, -0.28, 0.37]], 0.052, main, { nu: 12, nv: 6 }),
            G.ell([-0.022, -0.068, -0.145], [0.045, 0.042, 0.055], skin, { nu: 14, nv: 10 }), G.tube([[-0.035, -0.085, -0.14], [-0.08, -0.13, -0.07]], 0.034, skin, { nu: 12, nv: 4 }), G.tube([[-0.075, -0.125, -0.078], [-0.09, -0.14, -0.055]], 0.046, cuff, { nu: 12, nv: 3 }), G.tube([[-0.088, -0.138, -0.058], [-0.21, -0.26, 0.11]], 0.047, main, { nu: 12, nv: 6 }),
        ].map((g) => lit(g, { ao: false }));
        vm.add(new T.Mesh(geoOf(T, list), paint));
    }
    function hold(me, m, dt, o) {
        marker(C.colorOf(m, me), Buddy.SKINS[Buddy.parse(lookFor(me)).s] || Buddy.SKINS[0]);
        const sp = Math.hypot(me.vx, me.vz); bob += dt * sp * 1.9; kickT = Math.max(0, kickT - dt * 9);
        const rl = me.reload ? Math.sin(Math.min(1, me.reload.t / (C.TUNE.reloadS + me.reload.extra)) * Math.PI) : 0, run = me.sprint ? 1 : 0, still = o.calm ? 0 : clamp(sp / 8, 0, 1);
        const tall = cam.aspect < 1; vm.position.set((tall ? 0.12 : 0.25) + Math.sin(bob) * 0.008 * still - run * 0.05, -0.27 + Math.abs(Math.cos(bob)) * 0.008 * still - rl * 0.07 - (me.low ? 0.015 : 0), -0.6 + kickT * 0.05); vm.scale.setScalar(tall ? 0.68 : 0.84);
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
        roof.visible = true; movePlayers(m, me, dt); moveBalls(m, me, dt); hold(me, m, dt, o); pace(dt);
        const eye = C.eyeOf(me); cam.position.set(me.x, me.frozen ? eye + 0.35 : eye, me.z); cam.rotation.set(me.pitch + me.kp, me.yaw + me.ky, me.frozen ? 0.05 : 0);
        draw();
    }
    /** For the board and the screens before and after: the whole yard from above, turning slowly. */
    let turn = 0.6;
    function overview(m, dt, o = {}) {
        if (canvas.clientWidth !== w || canvas.clientHeight !== h) size();
        movePlayers(m, null, dt); moveBalls(m, null, dt); vm.visible = false; roof.visible = false; turn += dt * (o.spin == null ? 0.06 : o.spin);
        const wide = Math.max(1, 1.45 / cam.aspect), sway = Math.sin(turn) * 0.32, far = (o.close ? 33 : 43) * wide;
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
        dispose() { gone = true; if (pictures) pictures.end(); beans.forEach(drop); beans.clear(); vm.children.forEach((c) => c.geometry.dispose()); bin.forEach((x) => x.dispose()); renderer.dispose(); },
    };
}
