/* MADE FROM js/lobby3d.js by the build: same code, a bigger floor, and its pieces exported. */
/* ==========================================
   Anchor Board — the class waiting room in real 3D (Dec 21).

   A rooftop at night: the class walks round on a shiny floor whose tiles light up under their feet, with a glowing gate,
   string lights and the city behind. Colors come from the page's own (css/play.css), so it follows the school's colors.
   The characters are the students' own 3D ones, made light enough for a full class (js/crowd3d.js).

   js/buddyLobby.js still owns the room: who is here, names, walking, saves. It loads this file after the drawn room is up,
   hands it a small set of functions (see open3d), and goes back to the drawing if this device can't keep up.

   Keeping up on a Chromebook: 30 pictures a second at most; when frames run late it drops the reflections and extra
   sharpness, then the shadows, then picture size, and then gives up for good on that device (gone("slow")).
   Stops while the room is scrolled off the screen or the tab is hidden. Reduced motion: no drifting, no leaping camera.
========================================== */
import * as T from "@repo/vendor/three.min.js";
import * as Buddy from "@repo/buddy.js";
import { makeStage } from "@repo/stage3d.js";
import { makeCrowd, jog } from "@repo/crowd3d.js";
import { makeMats, geo } from "@repo/kid3d.js";
import * as G from "@repo/shape3d.js";
const { D2R, TAU, smooth, clamp, mixN, rgb, dark, light, tint, WORLD, turned, frameOf, ell, tube, lathe, ring, surf, merge } = G;

/* The room's 0-100 places (js/buddyLobby.js) in this world: a student stands about 97 tall. */
const KX = 6.4, KZ = 6, wx = (x) => (x - 50) * KX, wz = (y) => (y - 62) * KZ, toX = (x) => x / KX + 50, toY = (z) => z / KZ + 62;
const TILE = 56, COLS = 11, ROWS = 17, FZ = 0;                // the lit floor
const EDGE_X = (COLS * TILE) / 2, BACK = FZ - (ROWS * TILE) / 2, FRONT = FZ + (ROWS * TILE) / 2;
const NEAR = 62;                                              // people standing closer than this ease apart (only how it's drawn)
const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

/* ---------- the sky ---------- */
function sky(C) {
    const m = new T.ShaderMaterial({ depthWrite: false, uniforms: { t: { value: 0 }, a: { value: C.navy }, b: { value: C.blue }, c: { value: C.light }, d: { value: C.amber } },
        vertexShader: "varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec2 p;uniform float t;uniform vec3 a,b,c,d;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){float y=p.y;vec3 k=mix(b*1.2,a*1.05,smoothstep(.22,.6,y));k=mix(k,a*.45,smoothstep(.5,.95,y));
k+=d*.16*exp(-pow((y-.26)*7.,2.))*(.6+.4*sin(p.x*9.));
vec2 g=vec2(p.x*124.,y*24.),i=floor(g),f=fract(g)-.5;float r=h(i);vec2 o=vec2(h(i+7.),h(i+3.))-.5;
float s=step(.72,r)*smoothstep(.12*(.35+r*.65),0.,length(f-o*.6))*(.55+.45*sin(t*(1.+r*2.)+r*40.));k+=s*vec3(.95,.97,1.)*smoothstep(.34,.6,y);
float w=n(vec2(p.x*6.+t*.03,t*.05))*.2;float q=exp(-pow((y-.56-w)*6.5,2.))*(.3+.7*n(vec2(p.x*30.-t*.05,y*2.+t*.08)));k+=mix(c,vec3(.35,1.,.78),.45)*q*.2;
vec2 u=(p-vec2(.612,.735))*vec2(5.14,1.);float e=length(u);k+=vec3(.75,.85,1.)*(.16*exp(-e*11.)+.08*exp(-e*4.));
float mo=smoothstep(.072,.069,e);vec3 mc=mix(vec3(1.),c,.25)*(.88+.12*n(u*42.))-.09*smoothstep(.02,.014,length(u-vec2(.02,.018)))-.07*smoothstep(.014,.01,length(u+vec2(.026,-.008)))-.06*smoothstep(.011,.008,length(u+vec2(-.006,.034)));k=mix(k,mc,mo);
gl_FragColor=vec4(k,1.);
#include <colorspace_fragment>
}` });
    const g = geo(T, surf(1, 1, (u, v) => [(u - 0.5) * 3600, v * 700 - 560, -1500], [1, 1, 1], { round: false, flip: false })), x = new T.Mesh(g, m); x.renderOrder = -5; x.frustumCulled = false;
    return { x, tick(t) { m.uniforms.t.value = t; }, end() { g.dispose(); m.dispose(); } };
}
/** A strip of city: towers with lit windows, painted once. far: 0 near, 1 far. */
function city(C, far, seed) {
    const W = 2048, H = 512, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), css = (v, k, w = 0) => "rgb(" + v.map((x) => Math.round(255 * Math.pow(clamp(x * k + w, 0, 1), 1 / 2.2))).join(",") + ")";
    let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    let x = -20; while (x < W) {
        const w = 60 + rnd() * 110, h = (far ? 150 : 84) + rnd() * rnd() * (far ? 300 : 250), y = H - h, a = g.createLinearGradient(0, y, 0, H), col = far ? C.bl : C.nv;
        a.addColorStop(0, css(col, far ? 0.62 : 0.8, far ? 0.012 : 0.004)); a.addColorStop(1, css(col, far ? 1.15 : 1.5, 0.01)); g.fillStyle = a; g.fillRect(x, y, w, h);
        const top = rnd(); if (top > 0.72) { g.fillRect(x + w * 0.2, y - 18, w * 0.6, 18); g.fillRect(x + w / 2 - 1.5, y - 62, 3, 46); g.fillStyle = "#FF6B5E"; g.beginPath(); g.arc(x + w / 2, y - 63, 3.4, 0, TAU); g.fill(); } else if (top > 0.45) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w / 2, y - 26); g.lineTo(x + w, y); g.fill(); }
        g.fillStyle = css(C.lt, 0.5); g.globalAlpha = far ? 0.12 : 0.25; g.fillRect(x, y, 2, h); g.globalAlpha = 1;
        const sx = far ? 11 : 15, sy = far ? 15 : 20, ww = far ? 4.5 : 7, wh = far ? 7 : 10;
        for (let yy = y + 12; yy < H - 8; yy += sy) { const lit = rnd(); for (let xx = x + 9; xx < x + w - ww - 5; xx += sx) { const q = rnd(); if (q > 0.36 + 0.3 * lit) continue; g.globalAlpha = (far ? 0.4 : 0.72) * (0.45 + 0.55 * rnd()); g.fillStyle = q < 0.05 ? css(C.lt, 1) : css(C.am, 1, 0.06); g.fillRect(xx, yy, ww, wh); } }
        g.globalAlpha = 1; x += w + rnd() * (far ? 6 : 30);
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const z = far ? -1150 : -760, wide = far ? 2500 : 1900, tall = wide / 4.6, m = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), b = geo(T, surf(1, 1, (u, v) => [(u - 0.5) * wide, v * tall - (far ? 330 : 250), z], [1, 1, 1], { round: false, flip: false })), mesh = new T.Mesh(b, m);
    mesh.renderOrder = far ? -4 : -3; mesh.frustumCulled = false; return { x: mesh, end() { b.dispose(); m.dispose(); t.dispose(); } };
}

/* ---------- the floor: tiles that light up ---------- */
function floor(C) {
    const h = TILE / 2, q = 2.6, P = [], N = [], I = [], quad = (a, b, c, d, n) => { const k = P.length / 3; [a, b, c, d].forEach((v) => { P.push(...v); N.push(...n); }); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }, i = h - q;
    quad([-i, 0, i], [i, 0, i], [i, 0, -i], [-i, 0, -i], [0, 1, 0]);
    for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const p = (r, s) => [a * r + b * s * r, r === h ? -1.4 : 0, b * r - a * s * r]; quad(p(h, -1), p(h, 1), p(i, 1), p(i, -1), [a * 0.62, 0.78, b * 0.62]); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array(N), 3)); g.setIndex(I);
    const n = COLS * ROWS, glow = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute("aGlow", glow);
    const m = new T.MeshStandardMaterial({ roughness: 0.24, metalness: 0.1, envMapIntensity: 0.75, transparent: true, opacity: 1 });
    m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aGlow;varying vec3 vG;varying vec3 vL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvG=aGlow;vL=position;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vG;varying vec3 vL;").replace("#include <emissivemap_fragment>", `vec2 lq=abs(vL.xz)/${h.toFixed(1)};float le=max(lq.x,lq.y);totalEmissiveRadiance+=vG*(.30+.95*smoothstep(.72,.97,le)+.25*(1.-length(lq)*.7));`);
    }; m.customProgramCacheKey = () => "tile";
    const x = new T.InstancedMesh(g, m, n); x.receiveShadow = true; x.frustumCulled = false; x.renderOrder = 1; const M = new T.Matrix4(), a = new T.Color(), lit = new Float32Array(n * 4);   // [r, g, b, how much]
    for (let k = 0; k < n; k++) { const c = k % COLS, r = Math.floor(k / COLS); M.makeTranslation((c - (COLS - 1) / 2) * TILE, 0, FZ + (r - (ROWS - 1) / 2) * TILE); x.setMatrixAt(k, M); const v = (c + r) % 2 ? tint(C.nv, C.bl, 0.5) : tint(C.bl, C.lt, 0.07); a.setRGB(v[0], v[1], v[2]); x.setColorAt(k, a); }
    /** The tile under a place, or -1. */
    const at = (px, pz) => { const c = Math.floor(px / TILE + COLS / 2), r = Math.floor((pz - FZ) / TILE + ROWS / 2); return c < 0 || r < 0 || c >= COLS || r >= ROWS ? -1 : r * COLS + c; };
    const spot = (k, v, w) => { if (k < 0) return; const i4 = k * 4; if (w < lit[i4 + 3] * 0.9) return; lit[i4] = v[0]; lit[i4 + 1] = v[1]; lit[i4 + 2] = v[2]; lit[i4 + 3] = w; };
    let waves = [];
    return { x, at, spot, wave(px, pz, v) { waves.push({ px, pz, v, s: 0 }); if (waves.length > 6) waves.shift(); },
        tick(dt, t, still) {
            waves = waves.filter((w) => (w.s += dt) < 0.9); const keep = Math.exp(-3.4 * dt);
            for (let k = 0; k < n; k++) {
                const c = k % COLS, r = Math.floor(k / COLS), i4 = k * 4, i3 = k * 3; lit[i4 + 3] *= keep; let w = lit[i4 + 3], R = lit[i4] * w, Gx = lit[i4 + 1] * w, B = lit[i4 + 2] * w;
                const idle = still ? 0.05 : 0.05 + 0.075 * Math.pow(Math.max(0, Math.sin(t * 0.7 - c * 0.55 - r * 0.8)), 6); R += C.lt[0] * idle; Gx += C.lt[1] * idle; B += C.lt[2] * idle;   // a slow shimmer crosses the floor
                for (const q of waves) { const d = Math.hypot((c - (COLS - 1) / 2) * TILE - q.px, FZ + (r - (ROWS - 1) / 2) * TILE - q.pz), e = Math.exp(-Math.pow((d - q.s * 330) / 34, 2)) * (1 - q.s / 0.9) * 0.55; if (e > 0.01) { R += q.v[0] * e; Gx += q.v[1] * e; B += q.v[2] * e; } }
                glow.array[i3] = R; glow.array[i3 + 1] = Gx; glow.array[i3 + 2] = B;
            }
            glow.needsUpdate = true;
        }, see(on) { m.opacity = on ? 0.87 : 1; }, end() { g.dispose(); m.dispose(); x.dispose && x.dispose(); } };
}

/* ---------- everything that stands still: the roof's edge, the gate, plants, seats, strings of lights ---------- */
function props(C) {
    const by = {}, put = (k, g) => (by[k] = by[k] || []).push(g), navy = tint(C.nv, C.bl, 0.35), steel = tint(C.bl, C.lt, 0.35), wood = rgb("#8A5A3A"), leaf = rgb("#3FA66B"), leaf2 = rgb("#2C7F58"), EX = EDGE_X + 6, ZB = BACK - 8, ZF = FRONT + 8;
    const box = (o, r, col, F) => ell(o, r, col, { nu: 16, nv: 12, F, e: 0.24, ey: 0.24 }), bar = (a, b, r, c) => tube([a, b], r, c, { nu: 8, nv: 1, caps: true });
    // the edge glows in the accent color
    for (const s of [1, -1]) put("glow", bar([s * EX, -1.5, ZB], [s * EX, -1.5, ZF], 1.5, C.am)); put("glow", bar([-EX, -1.5, ZB], [EX, -1.5, ZB], 1.7, C.am));
    // a rail behind
    const RZ = ZB - 12; put("cloth", box([0, -12, RZ - 6], [EX + 60, 14, 22], dark(navy, 0.7)));
    for (let i = -5; i <= 5; i++) { if (Math.abs(i) < 1) continue; const x = i * 74; put("metal", bar([x, 0, RZ], [x, 40, RZ], 1.9, steel)); }
    for (const s of [1, -1]) { put("metal", bar([s * 74, 41, RZ], [s * 372, 41, RZ], 2.5, light(steel, 0.2))); put("glow", bar([s * 74, 37.6, RZ + 0.6], [s * 372, 37.6, RZ + 0.6], 0.8, C.am)); for (const y of [13, 25]) put("metal", bar([s * 74, y, RZ], [s * 372, y, RZ], 0.9, steel)); }
    // the gate: a ring on a stepped base
    const GZ = RZ - 2; put("gloss", lathe([0, -4, GZ], [[0, 0], [74, 0], [74, 7], [62, 8], [62, 15], [0, 15.4]], (u, v) => (v > 0.7 ? light(navy, 0.08) : navy), { nu: 44 }));
    put("glow", ring([0, 3.4, GZ], WORLD, 74.4, 0.8, C.am, { nu: 6, nv: 60 })); put("glow", ring([0, 11.2, GZ], WORLD, 62.4, 0.7, C.lt, { nu: 6, nv: 56 }));
    const RF = [[1, 0, 0], [0, 0, 1], [0, -1, 0]]; put("gloss", ring([0, 78, GZ], RF, 60, 8, (u, v) => tint(navy, C.bl, 0.6 + 0.4 * Math.cos(TAU * v * 12)), { nu: 14, nv: 72 })); put("glow", ring([0, 78, GZ + 4.6], RF, 52.6, 1.3, C.am, { nu: 6, nv: 64 })); put("glow", ring([0, 78, GZ + 6.6], RF, 62, 0.9, C.lt, { nu: 6, nv: 64 }));
    for (let i = 0; i < 12; i++) { const a = (TAU * i) / 12; put("metal", ell([60 * Math.sin(a), 78 + 60 * Math.cos(a), GZ + 5.5], [3, 3, 3], light(C.am, 0.15), { nu: 10, nv: 8 })); }
    // plants in pots
    const ball = (o, r, c, seed) => { const h = G.bumps(G.spread(26).map((d) => d), 0.55, 1); put("felt", ell(o, [r, r * 0.92, r], (u, v, q) => tint(dark(c, 0.55), light(c, 0.12), clamp((q[1] - o[1]) / r * 0.5 + 0.5, 0, 1) * (0.6 + 0.4 * h(G.unit(G.sub(q, o))))), { nu: 20, nv: 14, warp: (d, q) => G.mul(q, 0.93 + 0.13 * h(d)) })); };
    for (const [x, z, k] of [[-196, RZ + 6, 1], [196, RZ + 6, 1], [-EX - 30, -40, 1.12], [EX + 30, -40, 1.12]]) {
        put("gloss", lathe([x, -6, z], [[0, 0], [13 * k, 0], [18 * k, 25 * k], [19.6 * k, 26 * k], [19.6 * k, 29 * k], [16 * k, 29.4 * k], [0, 27 * k]], (u, v) => (v > 0.45 && v < 0.75 ? light(C.am, 0.1) : light(navy, 0.7)), { nu: 26 }));
        put("cloth", tube([[x, 20 * k, z], [x + 2, 40 * k, z], [x, 58 * k, z]], 2.6 * k, wood, { nu: 8, nv: 4 })); ball([x, 72 * k, z], 23 * k, leaf, 1); ball([x - 13 * k, 60 * k, z + 6], 14 * k, leaf2, 2); ball([x + 14 * k, 63 * k, z + 4], 13 * k, leaf, 3);
    }
    // bean bags and a low table at the sides, outside where anyone walks
    const bag = (x, z, c, yaw) => put("felt", ell([x, 13, z], [27, 20, 26], (u, v, q) => tint(dark(c, 0.62), light(c, 0.1), smooth((q[1] + 6) / 36) * (0.85 + 0.15 * Math.cos(TAU * u * 6))), { nu: 28, nv: 18, F: turned(WORLD, [0, yaw, 0]), warp: (d, q) => [q[0], q[1] + 9 * smooth(-d[2]) * smooth(d[1] + 0.4) - 7 * Math.exp(-Math.pow(Math.hypot(d[0], d[2] - 0.25) / 0.45, 2)) * (d[1] > 0 ? 1 : 0), q[2]] }));
    bag(-EX - 40, 60, C.am, 75); bag(EX + 40, 60, rgb("#E4574B"), -75); bag(-EX - 44, 130, tint(C.lt, C.bl, 0.35), 95); bag(EX + 44, 130, rgb("#3FB08A"), -95);
    // tall poles, and lights hung between them and the gate
    const bulbs = [], hang = (a, b, sag, n) => { const f = (t) => [mixN(a[0], b[0], t), mixN(a[1], b[1], t) - sag * 4 * t * (1 - t), mixN(a[2], b[2], t)]; put("cloth", tube(f, 0.55, dark(navy, 0.4), { nu: 5, nv: 18 })); for (let i = 0; i < n; i++) { const p = f((i + 0.5) / n); put("cloth", ell([p[0], p[1] - 2, p[2]], [1.5, 1.9, 1.5], dark(navy, 0.35), { nu: 7, nv: 5 })); bulbs.push([p[0], p[1] - 6, p[2]]); } };
    const PX = EX + 14, top = 214; for (const s of [1, -1]) { put("metal", bar([s * PX, -6, RZ], [s * PX, top + 4, RZ], 3.2, steel)); put("metal", ell([s * PX, top + 6, RZ], [4.6, 4.6, 4.6], C.am, { nu: 12, nv: 9 })); put("gloss", lathe([s * PX, -8, RZ], [[0, 0], [11, 0], [9, 8], [4, 12], [0, 12.4]], navy, { nu: 20 })); hang([s * PX, top, RZ], [0, 146, GZ], 34, 9); hang([s * PX, top, RZ], [s * (PX + 10), 250, FRONT + 160], 46, 9); }
    bulbs.forEach((p) => put("glow", ell(p, [3.1, 3.7, 3.1], light(C.am, 0.62), { nu: 9, nv: 7 })));
    return { by, bulbs, gate: [0, 78, GZ] };
}
const soft = (stops) => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), a = g.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([o, v]) => a.addColorStop(o, v)); g.fillStyle = a; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); };
/** The light inside the gate: a slow whirl in the page's colors. */
function whirl(C, [x, y, z]) {
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 1 }, b: { value: C.blue }, c: { value: C.light }, d: { value: C.amber } }, vertexShader: "varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec2 p;uniform float t,k;uniform vec3 b,c,d;void main(){float r=length(p),a=atan(p.y,p.x);if(r>1.)discard;float s=sin(a*3.+r*9.-t*1.3),q=sin(a*5.-r*14.+t*1.9);float w=smoothstep(.1,1.,s*.5+.5),v=smoothstep(.55,1.,q*.5+.5);
vec3 o=mix(b*1.3,c,w*.55*(1.-r*.4));o+=d*(.55*v*r+1.1*exp(-r*r*9.)*(.75+.25*sin(t*2.)));o+=c*.5*smoothstep(.75,1.,r);gl_FragColor=vec4(o*k,.95);
#include <colorspace_fragment>
}` });
    const g = geo(T, surf(1, 1, (u, v) => [x + (u - 0.5) * 108, y + (v - 0.5) * 108, z + 1], [1, 1, 1], { round: false, flip: false })), q = new T.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 2; return { x: q, tick(t, k) { m.uniforms.t.value = t; m.uniforms.k.value = k; }, end() { g.dispose(); m.dispose(); } };
}
/** Many small flat pieces facing the viewer (glows, confetti, fireflies), in one draw. */
function flecks(n, map, add) {
    const g = geo(T, surf(1, 1, (u, v) => [u - 0.5, v - 0.5, 0], [1, 1, 1], { round: false, flip: false })), m = new T.MeshBasicMaterial({ map: map || null, transparent: true, depthWrite: false, side: T.DoubleSide, blending: add ? T.AdditiveBlending : 1 }), x = new T.InstancedMesh(g, m, n), M = new T.Matrix4(), c = new T.Color(); x.frustumCulled = false; x.renderOrder = 6;
    for (let i = 0; i < n; i++) { M.makeScale(0, 0, 0); x.setMatrixAt(i, M); x.setColorAt(i, c.setRGB(1, 1, 1)); }
    return { x, put(i, px, py, pz, w, h, spin = 0, flip = 1, v) { const a = Math.cos(spin), b = Math.sin(spin); M.set(a * w, -b * h * flip, 0, px, b * w, a * h * flip, 0, py, 0, 0, 1, pz, 0, 0, 0, 1); x.setMatrixAt(i, M); if (v) x.setColorAt(i, c.setRGB(v[0], v[1], v[2])); }, done() { x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; }, end() { g.dispose(); m.dispose(); if (map) map.dispose(); } };
}

/**
 * Put the 3D room in box (it fills it). o: {
 *   colors { navy, blue, light, amber } as hex, meId,
 *   step(dt) -> true while anyone walks,       // moves everybody (js/buddyLobby.js)
 *   people() -> [{ id, x, y, tx, ty, lk, name }],
 *   placed(id, { fx, fy, hx, hy, k, z }),      // where the feet and the top of the head are on the page, how big, how near
 *   gone(why)                                  // "slow", "lost" or "error": show the drawing again
 * }
 * Returns { pick(clientX, clientY) -> { x, y } or null, emote(id, move), say(id), tap(x, y), stop() }.
 */
export function open3d(box, o) {
    const canvas = document.createElement("canvas"); canvas.className = "bl-3d"; canvas.setAttribute("aria-hidden", "true");
    const hex = o.colors, C = { nv: rgb(hex.navy), bl: rgb(hex.blue), lt: rgb(hex.light), am: rgb(hex.amber) }; for (const [k, q] of [["navy", "nv"], ["blue", "bl"], ["light", "lt"], ["amber", "am"]]) C[k] = new T.Color(...C[q]);
    const S = makeStage(T, canvas), ren = S.renderer, scene = S.scene, cam = S.cam, crowd = makeCrowd(T), mats = makeMats(T), still = calm(), ends = [];
    let dead = false, raf = 0, tier = 0, last = 0, lastDraw = 0, seen = true, t = 0, W = 0, H = 0, px = 0, busyTill = performance.now() + 4000;
    const forced = () => { try { return localStorage.getItem("anchor-3d") === "force"; } catch { return false; } };
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (!dead) quit("lost"); });

    // lights: the moon and the strings of bulbs over a class, not one student
    S.key.position.set(-150, 430, 300); S.key.target.position.set(0, 20, 0); S.key.intensity = 2.0; { const c = S.key.shadow.camera; c.left = -400; c.right = 400; c.top = 270; c.bottom = -270; c.near = 60; c.far = 960; } S.key.shadow.mapSize.set(2048, 2048); S.key.shadow.bias = -0.0012; S.key.shadow.normalBias = 1.4; S.key.shadow.radius = 3; S.key.shadow.intensity = 0.7;
    S.back.position.set(260, 220, -320); S.back.intensity = 1.9; S.warm.position.set(-300, 120, -260); S.warm.color.setRGB(...light(C.am, 0.25)); S.warm.intensity = 1.5;

    const add = (p) => { scene.add(p.x); ends.push(p.end); return p; };
    const heaven = add(sky(C)); add(city(C, 1, 77)); add(city(C, 0, 1234)); const tiles = add(floor(C)), P = props(C);
    Object.keys(P.by).forEach((k) => { const g = geo(T, merge(P.by[k])), m = new T.Mesh(g, mats(k)); m.receiveShadow = k !== "glow"; m.frustumCulled = false; scene.add(m); ends.push(() => g.dispose()); });
    const gate = add(whirl(C, P.gate)), halo = add(flecks(P.bulbs.length + 1, soft([[0, "rgba(255,255,255,.75)"], [0.25, "rgba(255,255,255,.28)"], [1, "rgba(255,255,255,0)"]]), true));
    P.bulbs.forEach((p, i) => halo.put(i, p[0], p[1], p[2] + 4, 34, 34, 0, 1, G.mul(light(C.am, 0.2), 0.62))); halo.put(P.bulbs.length, P.gate[0], P.gate[1], P.gate[2] + 9, 250, 250, 0, 1, G.mul(C.lt, 0.24)); halo.done();
    const blobs = add(flecks(40, soft([[0, "rgba(3,8,24,.62)"], [0.55, "rgba(3,8,24,.34)"], [1, "rgba(3,8,24,0)"]]))); blobs.x.renderOrder = 3; blobs.x.rotation.x = -Math.PI / 2; blobs.x.position.y = 0.7;
    const ringG = geo(T, merge([ring([0, 0, 0], WORLD, 25, 1.25, C.am, { nu: 6, nv: 40 }), ...[0, 1, 2, 3].map((i) => { const a = (TAU * i) / 4; return G.plate([31 * Math.sin(a), 0, 31 * Math.cos(a)], frameOf([Math.sin(a), 0, Math.cos(a)], [0, 1, 0]), [[-4, -2.5], [4, -2.5], [0, 3.5]], 1, C.am); })])), mine = new T.Mesh(ringG, mats("glow")); mine.visible = false; scene.add(mine); ends.push(() => ringG.dispose());
    const FLY = 26, BITS = 150, fly = still ? null : add(flecks(FLY, soft([[0, "rgba(255,255,255,1)"], [0.3, "rgba(255,255,255,.4)"], [1, "rgba(255,255,255,0)"]]), true)), paper = add(flecks(BITS)), bits = [];
    const PARTY = [C.am, light(C.lt, 0.3), rgb("#FF6B7A"), rgb("#5FE3A1"), rgb("#8E7BFF"), [1, 1, 1]];

    /* ---------- the people ---------- */
    const who = new Map(), V3 = new T.Vector3(), colorOf = (lk) => { const k = Buddy.parse(lk); return tint(rgb((Buddy.COLORS[k.u] || Buddy.COLORS[0])[0]), [1, 1, 1], 0.06); };
    const mirror = (a) => { if (a.twin) { scene.remove(a.twin); a.twin = null; } if (tier === 0 && who.size <= 18 && a.body) { const m = new T.Mesh(a.body.mesh.geometry, a.body.mesh.material); m.frustumCulled = false; m.renderOrder = 0; a.twin = m; scene.add(m); } };
    let crowdN = 0, tall = 1;   // a full class stands a little smaller, so there is room for everyone
    function wearing(a, lk) {   // one student's body, made (or made again) for a look
        const b = crowd.body(lk, crowdN > 12 || tier > 0 ? 0.28 : 0.4); if (a.body) a.body.dispose(); a.body = b; a.lk = lk; a.col = a.me ? C.am : colorOf(lk); b.mesh.castShadow = tier < 2; scene.add(b.mesh); mirror(a);
    }
    function person(p) {
        let a = who.get(p.id);
        if (!a) { const h = hash(p.id); a = { id: p.id, me: p.id === o.meId, col: C.lt, x: wx(p.x), z: wz(p.y), ox: 0, oz: 0, yaw: ((h % 41) - 20) * D2R, rest: ((h % 41) - 20) * D2R, go: 0, step: (h % 10) / 10, seed: (h % 97) / 7, move: "", mt: 0, born: 0, look: 0, lag: [0, 0, 0], lagV: [0, 0, 0], pv: null }; who.set(p.id, a); }
        return a;
    }
    function drop(a) { if (a.body) a.body.dispose(); if (a.twin) scene.remove(a.twin); who.delete(a.id); }

    /** Everyone's place and pose for this moment. */
    function pose(dt, ts, list) {
        const ids = new Set(), act = []; let made = 0; crowdN = list.length; tall += ((crowdN > 20 ? 0.84 : 1) - tall) * (lastDraw ? 1 - Math.exp(-3 * dt) : 1);
        for (const p of list) { ids.add(p.id); const a = person(p); a.p = p; if (a.lk !== p.lk && (made < 1 || (a.me && !a.body))) { try { wearing(a, p.lk); made++; } catch (e) { console.error(e); quit("error"); return; } if (!a.born) a.born = ts; busyTill = ts + 900; } act.push(a); }
        [...who.values()].forEach((a) => { if (!ids.has(a.id)) { burst(a.x + a.ox, 50, a.z + a.oz, 8, 0.5); drop(a); } });
        // standing on the same spot: ease apart so nobody hides anybody
        for (const a of act) { a.wantX = 0; a.wantZ = 0; a.bx = wx(a.p.x); a.bz = wz(a.p.y); }
        for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) {
            const a = act[i], b = act[j]; let dx = a.bx + a.ox - b.bx - b.ox; const dz = (a.bz + a.oz - b.bz - b.oz) * 0.62, near = act.length > 20 ? 46 : NEAR, d = Math.hypot(dx, dz); if (d > near) continue;
            if (Math.abs(dx) < 1) dx = a.id < b.id ? 1 : -1;
            const k = (near - d) / 2 + 1, w = a.me ? 0.3 : b.me ? 1.7 : 1, sx = Math.sign(dx) * k * (0.45 + 0.55 * Math.min(1, Math.abs(dx) / Math.max(1, d) * 1.6)), sz = Math.sign(dz) * k * 0.35;   // mostly sideways, so nobody hides behind anybody; I stay nearly where I tapped
            a.wantX += sx * w; a.wantZ += sz * w; b.wantX -= sx * (2 - w); b.wantZ -= sz * (2 - w);
        }
        for (const a of act) {
            const e = 1 - Math.exp(-10 * dt); a.ox = clamp(a.ox + (a.wantX ? a.wantX * 0.35 : -a.ox * 0.18) * e, -70, 70); a.oz = clamp(a.oz + (a.wantZ ? a.wantZ * 0.35 : -a.oz * 0.18) * e, -45, 45);
            const nx = clamp(a.bx + a.ox, -EDGE_X + 16, EDGE_X - 16), nz = clamp(a.bz + a.oz, BACK + 12, FRONT - 12), vx = dt ? (nx - a.x) / dt : 0, vz = dt ? (nz - a.z) / dt : 0, far = Math.hypot(wx(a.p.tx) - a.bx, wz(a.p.ty) - a.bz), going = far > 2.5, moved = Math.hypot(nx - a.x, nz - a.z);
            a.x = nx; a.z = nz; a.go += ((going ? 1 : 0) - a.go) * (1 - Math.exp(-11 * dt)); if (a.go < 0.01) a.go = 0; a.step += moved / (82 * tall);
            if (going) { const y = Math.atan2(wx(a.p.tx) - a.bx, wz(a.p.ty) - a.bz); a.face = y; a.rest = clamp(Math.sin(y) * 0.55, -0.5, 0.5); } else a.face = a.rest;
            let dy = a.face - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const turn = dy * (1 - Math.exp(-(going ? 13 : 6) * dt)); a.yaw += turn;
            if (!a.body) continue;
            const m = Buddy.MOVES[a.move], mt = Math.max(0, (ts - a.mt) / 1000), on = !!m && mt <= m.dur; if (m && !on) a.move = "";
            const tt = still ? 1.2 : t + a.seed, q = Buddy.poseAt(on ? a.move : "", mt, tt);
            // heads turn to whoever just waved or spoke
            let want = 0; if (!on && !going && star && star.id !== a.id && ts < star.till) { const b = who.get(star.id); if (b) { const w = Math.atan2(b.x - a.x, b.z - a.z) - a.yaw, u = Math.atan2(Math.sin(w), Math.cos(w)); if (Math.hypot(b.x - a.x, b.z - a.z) < 330) want = clamp(u / D2R, -48, 48); } }
            a.look += (want - a.look) * (1 - Math.exp(-7 * dt)); q.neck = [q.neck[0], q.neck[1] + a.look, q.neck[2]];
            jog(q, a.step, a.go * (on ? 0.35 : 1));
            if (!still && dt) {   // hair, braids and capes trail behind
                const c = Math.cos(a.yaw), s = Math.sin(a.yaw), lx = vx * c - vz * s, lz = vx * s + vz * c, py = a.pv == null ? 0 : (q.pos[1] - a.pv) / dt, w = [clamp(-lx * 0.02 - (turn / dt) * 0.5, -5, 5), clamp(-py * 0.07, -4, 4), clamp(-lz * 0.022, -5, 5)]; a.pv = q.pos[1];
                for (let i = 0; i < 3; i++) { a.lagV[i] += (60 * (w[i] - a.lag[i]) - 9 * a.lagV[i]) * Math.min(dt, 0.04); a.lag[i] = clamp(a.lag[i] + a.lagV[i] * Math.min(dt, 0.04), -7, 7); }
            }
            a.body.set(q, tt, a.lag);
            const age = (ts - a.born) / 520, g = still || age >= 1 ? 1 : 1 + 0.45 * Math.sin(age * Math.PI * 1.4) * (1 - age) - Math.pow(1 - age, 3), sq = q.sq || 0, sx = Math.max(0.01, tall * g * (1 - sq * 0.5)), sy = Math.max(0.01, tall * g * (1 + sq)), M = a.body.mesh;
            M.position.set(a.x, 0, a.z); M.rotation.set(0, a.yaw, 0); M.scale.set(sx, sy, sx);
            if (a.twin) { a.twin.position.set(a.x, 0, a.z); a.twin.rotation.set(0, a.yaw, 0); a.twin.scale.set(sx, -sy, sx); }
            // the floor answers: my tile in the accent color, everyone's in their shirt's; dancing lights the tiles round them
            tiles.spot(tiles.at(a.x, a.z), a.col, a.me ? 0.85 : 0.5);
            if (on && a.move === "dance" && !still) { const k = Math.floor(mt * 5), v = PARTY[(k + a.step * 10 | 0) % PARTY.length]; for (let i = 0; i < 4; i++) { const r = (TAU * (i + (k % 2) / 2)) / 4; tiles.spot(tiles.at(a.x + 56 * Math.sin(r), a.z + 56 * Math.cos(r)), v, 0.75); } }
        }
        act.forEach((a, i) => { if (i < 40) { const lift = a.move === "cheer" ? 0.8 : 1, k = a.body ? tall : 0; blobs.put(i, a.x, -a.z, 0, 52 * lift * k, 34 * lift * k); } }); for (let i = act.length; i < 40; i++) blobs.put(i, 0, 0, 0, 0, 0); blobs.done();
        const me = who.get(o.meId); mine.visible = !!(me && me.body); if (me) { mine.position.set(me.x, 1.4, me.z); mine.rotation.y = still ? 0 : t * 0.8; mine.scale.setScalar(1 + (still ? 0 : 0.05 * Math.sin(t * 3))); }
    }
    let star = null;
    function burst(x, y, z, n, k = 1) { if (still) return; for (let i = 0; i < n; i++) { if (bits.length >= BITS) bits.shift(); const a = Math.random() * TAU, v = (60 + Math.random() * 110) * k; bits.push({ x, y, z, vx: Math.cos(a) * v, vy: (150 + Math.random() * 130) * k, vz: Math.sin(a) * v * 0.6, s: Math.random() * TAU, w: 4 + Math.random() * 5, a: 0, l: 1.3 + Math.random() * 0.8, c: PARTY[(Math.random() * PARTY.length) | 0] }); } busyTill = performance.now() + 2200; }
    function air(dt) {
        for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.a += dt; if (b.a > b.l || b.y < -1) { bits.splice(i, 1); continue; } b.vy -= 330 * dt; const g = Math.exp(-1.7 * dt); b.vx *= g; b.vz *= g; b.vy *= Math.exp(-0.9 * dt); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.s += 7 * dt; }
        for (let i = 0; i < BITS; i++) { const b = bits[i]; if (b) paper.put(i, b.x, b.y, b.z, b.w, b.w * 0.62, b.s, Math.cos(b.s * 2.3), b.c); else paper.put(i, 0, 0, 0, 0, 0); } paper.done();
        if (fly) { for (let i = 0; i < FLY; i++) { const a = i * 2.399, k = 0.5 + 0.5 * Math.sin(t * (0.9 + (i % 5) * 0.2) + i * 1.7); fly.put(i, Math.sin(a + t * 0.05) * (120 + i * 11) + 14 * Math.sin(t * 0.5 + i), 24 + ((i * 37) % 130) + 10 * Math.sin(t * 0.7 + i * 2), -150 + ((i * 71) % 300), 5 + 6 * k, 5 + 6 * k, 0, 1, G.mul(i % 3 ? C.am : C.lt, 0.35 + 0.65 * k)); } fly.done(); }
    }

    /* ---------- the camera: the whole room on a wide screen; on a phone it comes in and follows you ---------- */
    const view = { x: 0, high: 0 };
    function aim(dt, snap) {
        const as = W / H, high = clamp(664 / as, 288, 356), half = (high * as) / 2, pan = Math.max(0, 322 - half), me = who.get(o.meId), mx = me ? me.x : 0;
        const wantX = clamp(mx, -pan, pan) + (pan < 40 ? clamp(mx * 0.06, -16, 16) : 0), e = snap || still ? 1 : 1 - Math.exp(-3.2 * dt); view.x += (wantX - view.x) * e; view.high += (high - view.high) * e;
        const pitch = 20 * D2R, dist = view.high / 2 / Math.tan((cam.fov * D2R) / 2), sway = still ? 0 : 5 * Math.sin(t * 0.17), ty = 54;
        cam.aspect = as; cam.near = 120; cam.far = 3400; cam.position.set(view.x + sway, ty + Math.sin(pitch) * dist, Math.cos(pitch) * dist); cam.lookAt(view.x, ty, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        return Math.abs(wantX - view.x) > 0.6;
    }
    cam.fov = 27;
    function size() {
        const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; const k = Math.min([2, 1.25, 1, 0.75][tier] || 0.75, window.devicePixelRatio || 1, Math.sqrt([15e5, 9e5, 7e5, 5e5][tier] / (w * h)));
        W = w; H = h; if (px !== k || canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { px = k; ren.setSize(Math.round(w * k), Math.round(h * k), false); }
    }
    /** Tell the page where each name goes. */
    function names() {
        who.forEach((a) => { if (!a.body) return; V3.set(a.x, 0, a.z).project(cam); const fx = ((V3.x + 1) / 2) * W, fy = ((1 - V3.y) / 2) * H, z = V3.z; V3.set(a.x, 106 * tall, a.z).project(cam); o.placed(a.id, { fx, fy, hx: ((V3.x + 1) / 2) * W, hy: ((1 - V3.y) / 2) * H, k: (fy - ((1 - V3.y) / 2) * H) / 106, z: Math.round((1 - z) * 1e5) }); });
    }
    function draw(ts, dt, list) {
        size(); if (!W) return; t += dt; pose(dt, ts, list); if (dead) return; const panning = aim(dt, !lastDraw);
        tiles.tick(dt, t, still); heaven.tick(still ? 3 : t); gate.tick(still ? 1 : t, still ? 0.8 : 0.82 + 0.1 * Math.sin(t * 1.4)); air(dt); names();
        ren.setViewport(0, 0, canvas.width, canvas.height); ren.setScissorTest(false); ren.render(scene, cam); if (panning) busyTill = Math.max(busyTill, ts + 100);
    }

    /* ---------- the clock, and keeping up ---------- */
    let bad = 0, n = 0, sum = 0, since = 0, wake = null, strikes = 0, fine = 0;   // strikes: see js/buddy3d.js pace()
    function pace(gap, ts) {
        if (forced()) return; if (!since) since = ts; if (ts - since < 2500 || gap > 3000 || [...who.values()].some((a) => ts - a.born < 1500)) return;   // still loading, or someone just came in
        n++; sum += Math.min(gap, 1000); if (gap > 60) bad++; if (n < 30) return;
        const awful = sum / n > 140, slow = bad > n * 0.55; n = sum = bad = 0; if (!slow) { if (strikes && ++fine >= 3) { fine = 0; strikes--; } return; }
        fine = 0; strikes += awful ? 2 : 1; tier = Math.min(3, tier + (awful ? 2 : 1)); since = ts - 1000; if (strikes >= 4) { quit("slow"); return; }
        settle();
    }
    /** What this step leaves out. */
    function settle() { who.forEach((a) => mirror(a)); tiles.see(tier === 0 && who.size <= 18); under.visible = tier === 0; if (tier >= 1) S.key.shadow.mapSize.set(1024, 1024); if (S.key.shadow.map) { S.key.shadow.map.dispose(); S.key.shadow.map = null; } if (tier >= 2 && ren.shadowMap.enabled) S.setShadows(false); px = 0; }
    let twins = null;
    const underG = geo(T, surf(1, 1, (u, v) => [(u - 0.5) * EDGE_X * 2, -118, FZ - (v - 0.5) * ROWS * TILE], G.dark(C.nv, 0.45), { round: false, flip: false })), under = new T.Mesh(underG, mats("cloth")); under.frustumCulled = false; scene.add(under); ends.push(() => underG.dispose());
    function tick(ts) {
        raf = 0; if (dead) return; const gap = last ? ts - last : 16; last = ts;
        const walking = o.step(Math.min(0.1, gap / 1000)), hidden = document.hidden || !seen || !canvas.isConnected;
        if (!hidden) {
            const list = o.people(), few = list.length <= 18; if (few !== twins) { twins = few; who.forEach(mirror); tiles.see(tier === 0 && few); under.visible = tier === 0 && few; }
            const live = walking || ts < busyTill || bits.length || [...who.values()].some((a) => a.move || a.go > 0) || list.some((p) => { const a = who.get(p.id); return !a || a.lk !== p.lk; }), every = still ? (live ? 31 : 400) : live ? 31 : tier >= 2 ? 95 : 47;
            if (ts - lastDraw >= every - 2) { const dt = lastDraw ? Math.min(0.1, (ts - lastDraw) / 1000) : 0; try { draw(ts, dt, list); } catch (e) { console.error("3D room:", e); quit("error"); return; } lastDraw = ts; if (dead) return; pace(gap, ts); if (dead) return; }
        }
        raf = requestAnimationFrame(tick);
    }
    const io = typeof IntersectionObserver === "function" ? new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; }) : null; if (io) io.observe(box);
    const vis = () => { bad = n = sum = since = 0; last = 0; }; document.addEventListener("visibilitychange", vis);
    function quit(why) { stop(); o.gone(why); }
    function stop() {
        if (dead) return; dead = true; if (raf) cancelAnimationFrame(raf); if (io) io.disconnect(); document.removeEventListener("visibilitychange", vis); [...who.values()].forEach(drop); ends.forEach((f) => { try { f(); } catch { /* already gone */ } });
        try { ren.dispose(); ren.forceContextLoss(); } catch { /* the graphics are gone already */ } canvas.remove();
    }
    // the first picture before it shows, so nothing flashes: me, then the others one a frame
    box.prepend(canvas); size(); settle(); raf = requestAnimationFrame(tick);
    return {
        el: canvas, stop,
        pick(cx, cy) {
            const r = canvas.getBoundingClientRect(); if (!r.width) return null; V3.set(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2, 0.5).unproject(cam).sub(cam.position);
            if (V3.y > -0.001) return { x: toX(clamp(cam.position.x + V3.x * 900, -300, 300)), y: 0 }; const k = -cam.position.y / V3.y; return { x: toX(cam.position.x + V3.x * k), y: toY(cam.position.z + V3.z * k) };
        },
        tap(x, y) { tiles.wave(wx(x), wz(y), C.am); busyTill = performance.now() + 1000; },
        emote(id, m) { const a = who.get(id); if (!a || !Buddy.MOVES[m] || still) return; a.move = m; a.mt = performance.now(); star = { id, till: a.mt + 1900 }; if (m === "cheer") { setTimeout(() => { if (!dead && who.get(id)) burst(a.x, 112, a.z, 26); }, 400); tiles.wave(a.x, a.z, a.col); } },
        say(id) { star = { id, till: performance.now() + 1700 }; busyTill = performance.now() + 1900; },
        info: () => ({ tier, people: who.size, tris: [...who.values()].reduce((s, a) => s + (a.body ? a.body.tris : 0), 0), calls: ren.info.render.calls, drawn: ren.info.render.triangles, px }),
    };
}

export { sky, city, floor, whirl, flecks, soft, TILE, COLS, ROWS };
