/* ==========================================
   Anchor Board — Cloudstead drawn in 3D (three.js, js/vendor/three.min.js, MIT). Dec 23 2026.
   Used by the student's page, the board and the teacher's small pictures. Kept light for a school Chromebook: one island is
   two draws and about 6,000 triangles, no lights or shadows are worked out while it runs (js/steadMesh.js did that when a block
   changed), and the picture gets smaller by itself when frames come slowly.
   makeView(T, canvas, atlas) -> { scene, cam, world(dims), day(t), ... , render(dt) }
========================================== */
import { PX, PER, TILES } from "./steadTiles.js?v=1";
import { makeLight, mesh, waterMesh } from "./steadMesh.js?v=2";
import { ell, tube, lathe, merge, rgb, light as paler, TAU } from "./shape3d.js?v=2";
import { ID, W as WIDE, H as TALL } from "./steadBlocks.js?v=2";
import { settle } from "./steadLife.js?v=2";

/* ---------- the pictures, with room round each one so far-off blocks never pick up their neighbor's color ---------- */
const PADN = 16, CELL = PX + PADN * 2, COLS = 8, AW = COLS * CELL, AH = Math.ceil(TILES.length / COLS) * CELL, SPOT = Object.fromEntries(TILES.map((n, i) => [n, [(i % COLS) * CELL + PADN, Math.floor(i / COLS) * CELL + PADN]]));
export const tiles = { px: PX, at: (n) => SPOT[n] };
let sheet = null;
export function loadTiles(site) {
    if (!sheet) sheet = new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { sheet = null; no(new Error("tiles")); }; im.src = (site || "") + "art/stead/tiles.webp?v=1"; });
    return sheet;
}
const from = (i) => [(i % PER) * PX, Math.floor(i / PER) * PX];
/** One block's picture for a button. */
export function icon(im, name, size) { const c = document.createElement("canvas"); c.width = c.height = size; const [x, y] = from(TILES.indexOf(name)); c.getContext("2d").drawImage(im, x, y, PX, PX, 0, 0, size, size); return c; }
/** A small block seen from a corner, for buttons: its top and two sides. */
export function blockIcon(im, b, size) {
    const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d"), s = size / 32; g.scale(s, s); const pic = (n) => from(TILES.indexOf(n));
    if (b.s === "plant") { const [x, y] = pic(b.t[1]); g.drawImage(im, x, y, PX, PX, 2, 1, 28, 28); return c; }
    const face = (n, m, dark, crop = 0) => { const [x, y] = pic(n); g.save(); g.transform(...m); g.drawImage(im, x, y + PX * crop, PX, PX * (1 - crop), 0, crop, 1, 1 - crop); if (dark) { g.globalAlpha = dark; g.fillStyle = "#0A1B40"; g.fillRect(0, crop, 1, 1 - crop); } g.restore(); };
    const box = (x, y, w, h, crop) => { /* w: half its width, h: how tall, from the middle of its floor */ face(b.t[0], [w, w / 2, -w, w / 2, x, y - h - w / 2], 0); face(b.t[1], [w, w / 2, 0, h / (1 - crop), x - w, y - h - (h * crop) / (1 - crop)], 0.12, crop); face(b.t[1], [w, -w / 2, 0, h / (1 - crop), x, y - h + w / 2 - (h * crop) / (1 - crop)], 0.34, crop); };
    if (b.s === "slab") box(16, 25, 14, 7.5, 0.5); else if (b.s === "lamp") box(16, 25, 8, 14, 0); else if (b.s === "post") { box(8, 24, 3, 17, 0); box(16, 28, 3, 17, 0); box(24, 24, 3, 17, 0); } else if (b.s === "stair") { box(16, 23.5, 14, 7.5, 0.5); box(20, 14, 8.500, 7, 0.5); } else box(16, 23.5, 14, 15, 0);
    return c;
}
function atlas(T, im) {
    const c = document.createElement("canvas"); c.width = AW; c.height = AH; const g = c.getContext("2d", { willReadFrequently: false });
    TILES.forEach((n, i) => {
        const [sx, sy] = from(i), [x, y] = SPOT[n], P = PADN; for (const [a, b, w, h, X, Y, WW, HH] of [[0, 0, PX, 1, x, y - P, PX, P], [0, PX - 1, PX, 1, x, y + PX, PX, P], [0, 0, 1, PX, x - P, y, P, PX], [PX - 1, 0, 1, PX, x + PX, y, P, PX], [0, 0, 1, 1, x - P, y - P, P, P], [PX - 1, 0, 1, 1, x + PX, y - P, P, P], [0, PX - 1, 1, 1, x - P, y + PX, P, P], [PX - 1, PX - 1, 1, 1, x + PX, y + PX, P, P]]) g.drawImage(im, sx + a, sy + b, w, h, X, Y, WW, HH);
        g.drawImage(im, sx, sy, PX, PX, x, y, PX, PX);
    });
    const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; t.premultiplyAlpha = true; return t;   // so a flower's edge never picks up the color of what isn't there
}

/* ---------- the time of day: 0 morning, 0.5 afternoon, 0.8 sunset, 1 night ---------- */
const DAY = [
    [0.00, { top: "#3E8FE0", mid: "#9ED2F5", low: "#FFE9CF", sun: [0.62, 0.56, 0.45], sky: [0.50, 0.56, 0.64], floor: [0.20, 0.21, 0.26], cl: "#FFFFFF", cs: "#B9CFEA", night: 0, h: 0.42 }],
    [0.45, { top: "#2C7FDC", mid: "#8CCBF6", low: "#E6F3FC", sun: [0.66, 0.60, 0.48], sky: [0.50, 0.56, 0.64], floor: [0.20, 0.21, 0.26], cl: "#FFFFFF", cs: "#AFC8E8", night: 0, h: 0.8 }],
    [0.74, { top: "#3B63B8", mid: "#F2A87C", low: "#FFD79A", sun: [0.78, 0.47, 0.24], sky: [0.42, 0.40, 0.52], floor: [0.19, 0.17, 0.25], cl: "#FFDFC2", cs: "#B98AAE", night: 0.1, h: 0.2 }],
    [0.88, { top: "#1B2A66", mid: "#7A4F92", low: "#F08A6A", sun: [0.30, 0.19, 0.20], sky: [0.27, 0.27, 0.42], floor: [0.13, 0.13, 0.21], cl: "#C79ABF", cs: "#5B4A86", night: 0.6, h: 0.05 }],
    [1.00, { top: "#0A1440", mid: "#1D2E70", low: "#40508F", sun: [0.13, 0.17, 0.27], sky: [0.17, 0.21, 0.34], floor: [0.10, 0.11, 0.19], cl: "#6F80B8", cs: "#2B3670", night: 1, h: 0.55 }],
];
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }, blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const DAYS = DAY.map(([t, d]) => [t, Object.assign({}, d, { top: hex(d.top), mid: hex(d.mid), low: hex(d.low), cl: hex(d.cl), cs: hex(d.cs) })]);
function dayAt(t) { let i = 0; while (i < DAYS.length - 2 && t > DAYS[i + 1][0]) i++; const [a, A] = DAYS[i], [b, B] = DAYS[i + 1], k = Math.max(0, Math.min(1, (t - a) / (b - a))), o = {}; for (const q in A) o[q] = Array.isArray(A[q]) ? blend(A[q], B[q], k) : A[q] + (B[q] - A[q]) * k; return o; }

/** What is in their hand is always in front: its depth is squeezed into the nearest sliver. */
export const CLOSE = "gl_Position.z=(gl_Position.z+gl_Position.w)*.02-gl_Position.w;";
export function makeView(T, canvas, im, { sharp = 1.5, small = false, clouds = true } = {}) {
    const ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" }); ren.toneMapping = T.NoToneMapping; ren.outputColorSpace = T.LinearSRGBColorSpace; ren.shadowMap.enabled = false; ren.setPixelRatio(1);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(68, 1, 0.08, 420), map = atlas(T, im), zero = () => ({ value: new T.Vector3() });
    const U = { uMap: { value: map }, uSun: zero(), uSky: zero(), uFloor: zero(), uFog: zero(), uFar: { value: 0.0022 }, uT: { value: 0 }, uSize: { value: [AW, AH] }, uTop: zero(), uMid: zero(), uLow: zero(), uCl: zero(), uCs: zero(), uDir: zero(), uNight: { value: 0 } };
    const block = (clear) => new T.ShaderMaterial({
        uniforms: Object.assign({}, U, { uGone: { value: 1 } }), transparent: clear, depthWrite: !clear,
        vertexShader: "attribute vec2 tuv;attribute vec4 lit;varying vec2 vUv;varying vec4 vL;varying float vD;varying vec3 vP;uniform vec2 uSize;void main(){vUv=tuv/uSize;vL=lit;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}",
        fragmentShader: "uniform sampler2D uMap;uniform vec3 uSun,uSky,uFloor,uFog;uniform float uFar,uT,uGone;varying vec2 vUv;varying vec4 vL;varying float vD;varying vec3 vP;void main(){vec4 t=texture2D(uMap,vUv);" + (clear ? "t.rgb/=max(t.a,.004);" : "if(t.a<.5)discard;t.rgb/=t.a;") +
            "vec3 d=uSun*vL.x+uSky*vL.y+uFloor;float g=vL.z*vL.z;d+=vec3(1.18,.86,.52)*g*(1.-.62*clamp(dot(d,vec3(.34)),0.,1.));d*=vL.w;vec3 c=t.rgb*d;" + (clear ? "c+=.05*max(0.,sin(vP.x*3.+uT*1.3)*sin(vP.z*3.4-uT)*sin(vP.y*2.6+uT*5.))*uSky;" : "") + "float f=1.-exp(-vD*vD*uFar*uFar);gl_FragColor=vec4(mix(c,uFog,f),t.a*uGone);}",
    });
    const solidM = block(false), clearM = block(true);
    /** Water: the same light, with streaks that run the way it runs. */
    const waterM = new T.ShaderMaterial({
        uniforms: U, transparent: true, depthWrite: false,
        vertexShader: "attribute vec2 tuv;attribute vec4 lit;attribute vec4 run;varying vec2 vUv;varying vec4 vL;varying vec4 vR;varying float vD;varying vec3 vP;uniform vec2 uSize;void main(){vUv=tuv/uSize;vL=lit;vR=run;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}",
        fragmentShader: "uniform sampler2D uMap;uniform vec3 uSun,uSky,uFloor,uFog;uniform float uFar,uT;varying vec2 vUv;varying vec4 vL;varying vec4 vR;varying float vD;varying vec3 vP;void main(){vec4 t=texture2D(uMap,vUv);t.rgb/=max(t.a,.004);vec3 d=uSun*vL.x+uSky*vL.y+uFloor;float g=vL.z*vL.z;d+=vec3(1.18,.86,.52)*g*(1.-.62*clamp(dot(d,vec3(.34)),0.,1.));d*=vL.w;vec3 c=t.rgb*vec3(.6,.8,1.)*d;" +
            "float k=clamp(length(vR.xyz),0.,1.),fall=step(.5,-vR.y);vec2 e=fall>.5?vec2(0.,-1.):normalize(vR.xz+vec2(1e-4));vec2 p=fall>.5?vec2(vP.x+vP.z,vP.y):vP.xz;float q=dot(p,e),r=dot(p,vec2(-e.y,e.x)),s=q*(fall>.5?1.7:2.6)-uT*(fall>.5?7.:3.6);float m=sin(r*9.+sin(s*.7)*.9)*sin(s+sin(r*5.)*1.7),still=max(0.,sin(vP.x*3.+uT*1.3)*sin(vP.z*3.4-uT));float w=mix(still*.35,smoothstep(.25,.9,m)*(fall>.5?1.:.75),k);c+=w*mix(.1,.24,k)*(uSky+uSun*vL.x*.6);" +
            "float f=1.-exp(-vD*vD*uFar*uFar);gl_FragColor=vec4(mix(c,uFog,f),min(1.,t.a*(1.06+w*.4))*clamp(vR.w,0.,1.));}",
    });
    /** A see-through world: the blocks of a plan that still have to be built. */
    const ghostly = (o) => { const g = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: solidM.vertexShader, fragmentShader: "uniform sampler2D uMap;uniform float uT;varying vec2 vUv;varying vec4 vL;varying vec3 vP;void main(){vec4 t=texture2D(uMap,vUv);if(t.a<.1)discard;t.rgb/=t.a;vec3 e=abs(fract(vP)-.5);float m=max(max(min(e.x,e.y),min(e.y,e.z)),min(e.x,e.z));float k=smoothstep(.44,.49,m);gl_FragColor=vec4(mix(t.rgb*.75+vec3(.16,.24,.32),vec3(.86,.95,1.),k),.36+.34*k+.05*sin(uT*2.6));}" }); o.group.children.forEach((c) => { c.material = g; c.renderOrder = 6; }); };
    /* ---------- sky ---------- */
    const dome = new T.BufferGeometry(); dome.setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 1, 3, -1, 1, -1, 3, 1]), 3)); const sky = new T.Mesh(dome, new T.ShaderMaterial({
        uniforms: Object.assign({ uInv: { value: new T.Matrix4() } }, U), depthTest: false, depthWrite: false,
        vertexShader: "varying vec3 vR;uniform mat4 uInv;void main(){vec4 p=uInv*vec4(position.xy,1.,1.);vR=p.xyz/p.w;gl_Position=vec4(position.xy,.9999,1.);}",
        fragmentShader: "varying vec3 vR;uniform vec3 uTop,uMid,uLow,uDir;uniform float uNight,uT;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}void main(){vec3 r=normalize(vR);float y=r.y;vec3 c=y>0.?mix(uMid,uTop,pow(min(1.,y*1.5),.65)):mix(uMid,uTop*.82+vec3(.02,.06,.07),smoothstep(0.,.9,-y*1.5));c=mix(c,uLow,exp(-abs(y)*8.)*.8);float s=max(0.,dot(r,uDir));c+=(1.-uNight*.8)*(vec3(1.,.82,.5)*pow(s,14.)*.32)+mix(vec3(1.,.95,.8),vec3(.86,.9,1.),uNight)*smoothstep(.9982,.9989,s);if(uNight>.2&&y>0.){vec3 q=r*70.,i=floor(q);float k=h(i);vec3 o=fract(q)-.5;c+=step(.965,k)*smoothstep(.3,.0,length(o))*(uNight-.2)*(.6+.4*sin(uT*2.+k*90.));}gl_FragColor=vec4(c,1.);}",
    })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
    /* ---------- soft round things: clouds, the balloon, the animals ---------- */
    const toy = (cloud, close) => new T.ShaderMaterial({
        uniforms: Object.assign({ uK: { value: 1 } }, U), vertexShader: "attribute vec3 color;varying vec3 vC,vN;varying float vD;void main(){vC=pow(color,vec3(.4545));vN=normalize(mat3(modelMatrix)*normal);vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;" + (close ? CLOSE : "") + "}",
        fragmentShader: "varying vec3 vC,vN;varying float vD;uniform vec3 uSun,uSky,uFloor,uFog,uCl,uCs,uDir;uniform float uFar,uK;void main(){vec3 n=normalize(vN);float s=max(0.,dot(n,uDir)*.6+.4);" + (cloud ? "vec3 c=mix(uCs,uCl,smoothstep(-.7,.75,n.y*.8+s*.35));" : "vec3 c=vC*(uSun*s*.95+uSky*(.78+.22*n.y)+uFloor)*uK;") + "float f=1.-exp(-vD*vD*uFar*uFar" + (cloud ? "*.7" : "") + ");gl_FragColor=vec4(mix(c,uFog,f),1.);}",
    });
    const toyM = toy(false), cloudM = toy(true), handM = toy(false, true), geoOf = (g) => { const b = new T.BufferGeometry(); b.setAttribute("position", new T.BufferAttribute(g.p, 3)); b.setAttribute("normal", new T.BufferAttribute(g.n, 3)); b.setAttribute("color", new T.BufferAttribute(g.c, 3)); b.setIndex(new T.BufferAttribute(g.i, 1)); return b; };
    const toyOf = (g, close) => new T.Mesh(geoOf(g), close ? handM : toyM), puffs = [];
    if (clouds) {
        let r = 77; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, ring = (n, near, far, lo, hi, big) => { const l = []; for (let i = 0; i < n; i++) { const q = (TAU * (i + rnd() * 0.7)) / n, d = near + rnd() * (far - near), y = lo + rnd() * (hi - lo), x = Math.cos(q) * d, z = Math.sin(q) * d, k = big * (0.7 + rnd() * 0.7), m = 4 + Math.floor(rnd() * 3); for (let j = 0; j < m; j++) { const u = (j - (m - 1) / 2) / m, s = k * (1 - Math.abs(u) * 1.1) * (0.8 + rnd() * 0.35); l.push(ell([x - Math.sin(q) * u * k * 4.2, y + s * 0.22 + rnd() * k * 0.15, z + Math.cos(q) * u * k * 4.2], [s, s * 0.72, s], [1, 1, 1], { nu: 9, nv: 5, warp: (dd, p) => [p[0], Math.max(p[1], -s * 0.2), p[2]] })); } } return merge(l); };
        for (const [n, a, b, c, d, e, sp] of small ? [[12, 60, 120, -34, -20, 11, 0.004]] : [[13, 74, 150, 6, 46, 6.5, 0.0035], [17, 44, 130, -36, -20, 13, -0.002]]) { const m = new T.Mesh(geoOf(ring(n, a, b, c, d, e)), cloudM); m.frustumCulled = false; m.userData.sp = sp; scene.add(m); puffs.push(m); }
    }
    /* ---------- a block world in the scene ---------- */
    /** dims: { w, h }. Its corner is at group.position. set(a, flow) works out the light and the faces (2 to 6 milliseconds); wet(a, flow) only the water's.
        flow: running water, from js/steadLife.js. Left out, an island finds its own. */
    function world(dims) {
        const L = makeLight(dims), group = new T.Group(), parts = [solidM, clearM, waterM].map((m, i) => { const g = new T.BufferGeometry(), o = new T.Mesh(g, m); o.scale.set(1 / 16, 1 / 16, 1 / 16); o.frustumCulled = false; o.renderOrder = [0, 5.2, 5][i]; o.visible = false; group.add(o); return o; }); let made = null, water = null;
        const lay = (o, d) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(d.pos, 3)); g.setAttribute("tuv", new T.BufferAttribute(d.uv, 2)); g.setAttribute("lit", new T.BufferAttribute(d.lit, 4, true)); if (d.run) g.setAttribute("run", new T.BufferAttribute(d.run, 4, true)); g.setIndex(new T.BufferAttribute(d.idx, 1)); o.geometry.dispose(); o.geometry = g; o.visible = d.m > 0; };
        const wet = (a, flow) => { water = waterMesh(a, flow, dims, L, tiles); lay(parts[2], water); };
        scene.add(group);
        return { group, light: L, wet, get faces() { return made ? (made.solid.m + made.clear.m + water.m) / 6 : 0; }, set(a, flow) { L.run(a); made = mesh(a, dims, L, tiles, [0, 0, dims.w, dims.w]); lay(parts[0], made.solid); lay(parts[1], made.clear); wet(a, flow || (dims.w === WIDE && dims.h === TALL ? settle(a) : null)); }, show(on) { group.visible = on; }, stop() { parts.forEach((o) => o.geometry.dispose()); scene.remove(group); } };
    }
    /* ---------- bits that fly off blocks ---------- */
    const MOST = 140, cube = new T.BufferGeometry(); { const p = [], n = [], c = [], q = [], k = 0.5; [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach((d) => { const u = [d[1], d[2], d[0]], v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], b = p.length / 3; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => { for (let e = 0; e < 3; e++) { p.push((d[e] + u[e] * i + v[e] * j) * k); n.push(d[e]); c.push(1); } }); q.push(b, b + 1, b + 2, b, b + 2, b + 3); }); cube.setAttribute("position", new T.Float32BufferAttribute(p, 3)); cube.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); cube.setIndex(q); }
    const bitM = new T.ShaderMaterial({ uniforms: U, vertexShader: "varying vec3 vC;uniform vec3 uSun,uSky,uFloor;void main(){vec3 l=uSun*.7+uSky+uFloor;vC=instanceColor*mix(l,vec3(1.),step(1.01,instanceColor.r+instanceColor.g+instanceColor.b-1.9))*(.8+.2*normal.y);gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}" }), bitsMesh = new T.InstancedMesh(cube, bitM, MOST); bitsMesh.setColorAt(0, new T.Color(1, 1, 1)); bitsMesh.count = 0; bitsMesh.frustumCulled = false; scene.add(bitsMesh);
    const bits = [], mat = new T.Matrix4(), col = new T.Color(), means = new Map();
    /** The usual color of a picture, for its crumbs. */
    const shade = (name) => { if (!means.has(name)) { const c = document.createElement("canvas"); c.width = c.height = 4; const g = c.getContext("2d", { willReadFrequently: true }), [x, y] = from(TILES.indexOf(name)); g.drawImage(im, x, y, PX, PX, 0, 0, 4, 4); const d = g.getImageData(0, 0, 4, 4).data, l = []; for (let i = 0; i < 16; i++) if (d[i * 4 + 3] > 100) l.push([d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255]); means.set(name, l.length ? l : [[0.5, 0.7, 0.4]]); } const l = means.get(name); return l[Math.floor(Math.random() * l.length)]; };
    function burst(x, y, z, n, colors, { up = 3, out = 2, size = 0.12, life = 0.7, fall = 12 } = {}) { for (let i = 0; i < n && bits.length < MOST; i++) { const q = Math.random() * TAU, o = Math.random() * out; bits.push({ x: x + (Math.random() - 0.5) * 0.7, y: y + (Math.random() - 0.5) * 0.7, z: z + (Math.random() - 0.5) * 0.7, vx: Math.cos(q) * o, vy: up * (0.4 + Math.random()), vz: Math.sin(q) * o, s: size * (0.6 + Math.random() * 0.8), a: 0, l: life * (0.7 + Math.random() * 0.6), c: typeof colors === "function" ? colors() : colors[i % colors.length], f: fall }); } }
    function stepBits(dt) {
        let k = 0; for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.a += dt; if (b.a >= b.l) { bits.splice(i, 1); continue; } b.vy -= b.f * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; }
        for (const b of bits) { const s = b.s * Math.min(1, (b.l - b.a) / 0.25); mat.set(s, 0, 0, b.x, 0, s, 0, b.y, 0, 0, s, b.z, 0, 0, 0, 1); bitsMesh.setMatrixAt(k, mat); bitsMesh.setColorAt(k++, col.setRGB(...b.c, T.LinearSRGBColorSpace)); } bitsMesh.count = k; if (k) { bitsMesh.instanceMatrix.needsUpdate = true; bitsMesh.instanceColor.needsUpdate = true; }
    }

    /* ---------- the light, the size, a frame ---------- */
    let t = 0, w = 0, h = 0, scale = Math.min(sharp, window.devicePixelRatio || 1), tier = 0, slow = 0, fast = 0, d0 = null;
    function day(k) { d0 = dayAt(k); const put = (u, a) => u.value.set(a[0], a[1], a[2]); put(U.uSun, d0.sun); put(U.uSky, d0.sky); put(U.uFloor, d0.floor); put(U.uFog, blend(d0.mid, d0.low, 0.45)); put(U.uTop, d0.top); put(U.uMid, d0.mid); put(U.uLow, d0.low); put(U.uCl, d0.cl); put(U.uCs, d0.cs); U.uNight.value = d0.night; const n = Math.hypot(0.55, d0.h, 0.36); U.uDir.value.set(0.55 / n, d0.h / n, 0.36 / n); }
    function fit() { const cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw || !ch) return false; const k = scale * [1, 0.8, 0.62, 0.5][tier], W2 = Math.max(2, Math.round(cw * k)), H2 = Math.max(2, Math.round(ch * k)); if (W2 !== w || H2 !== h) { w = W2; h = H2; ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } return true; }
    /** Frames that keep coming slowly make the picture a step smaller; from the third step the far clouds go too. Never back up in the same game, so it doesn't flicker. */
    function pace(dt) { if (dt <= 0 || dt > 0.4) return; if (dt > 1 / 27) slow += dt; else slow = Math.max(0, slow - dt * 0.7); if (slow > 2.2 && tier < 3) { slow = 0; tier++; if (tier > 1 && puffs[0]) puffs[0].visible = false; } }
    function render(dt) {
        t += dt; U.uT.value = t; if (!fit()) return; stepBits(dt); puffs.forEach((p) => { p.rotation.y += dt * p.userData.sp; });
        cam.updateMatrixWorld(); sky.material.uniforms.uInv.value.copy(cam.matrixWorld).setPosition(0, 0, 0).multiply(cam.projectionMatrixInverse); ren.render(scene, cam);
    }
    day(0.2);
    return { T, ren, scene, cam, U, world, ghostly, day, burst, shade, render, fit, pace, toyOf, toyM, handM, im, puffs, get tier() { return tier; }, setTier(n) { tier = n; }, get t() { return t; }, get now() { return d0; }, info: () => ({ calls: ren.info.render.calls, tris: ren.info.render.triangles, w, h, tier }), stop() { ren.dispose(); map.dispose(); const x = ren.getContext().getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } };
}

/* ---------- a crate of blocks under a balloon ---------- */
const TIERS = [["#8FB7E8", "#F4F7FB"], ["#F2B33D", "#FFF1CF"], ["#EF6A5A", "#FFE3D6"], ["#8A5BD6", "#F1E2FF"], ["#2FB3AE", "#FFE08A"]];
export function crateToy(V, tier) {
    const [a, b] = TIERS[Math.max(0, Math.min(4, tier))].map(rgb), wood = rgb("#D39A5C"), band = rgb("#7A4A2B"), rope = rgb("#E8D3A8"), g = new V.T.Group(), l = [];
    l.push(ell([0, 0.42, 0], [0.42, 0.42, 0.42], wood, { nu: 20, nv: 12, e: 0.14 })); for (const x of [-0.36, 0.36]) for (const z of [-0.36, 0.36]) l.push(ell([x, 0.42, z], [0.085, 0.445, 0.085], band, { nu: 8, nv: 8, e: 0.2 })); for (const y of [0.06, 0.78]) { l.push(ell([0, y, 0], [0.455, 0.075, 0.455], band, { nu: 20, nv: 6, e: 0.12 })); }
    for (const s of [0, 1, 2, 3]) { const q = (s * TAU) / 4, o = [Math.sin(q) * 0.43, 0.42, Math.cos(q) * 0.43]; l.push(ell(o, [0.12, 0.12, 0.12], a, { nu: 10, nv: 8 })); }
    const balloon = [lathe([0, 1.55, 0], [[0.07, 0], [0.16, 0.05], [0.42, 0.42], [0.62, 0.86], [0.66, 1.1], [0.58, 1.38], [0.36, 1.6], [0.12, 1.68], [0, 1.69]], (u) => (Math.floor(u * 8 + 0.001) % 2 ? a : b), { nu: 24, soft: 2 })]; for (const x of [-1, 1]) for (const z of [-1, 1]) balloon.push(tube([[x * 0.36, 0.82, z * 0.36], [x * 0.2, 1.25, z * 0.2], [x * 0.08, 1.62, z * 0.08]], 0.014, rope, { nu: 5, nv: 4 }));
    const box = V.toyOf(merge(l)), air = V.toyOf(merge(balloon)); g.add(box, air); g.userData = { box, air }; V.scene.add(g); return g;
}
/* ---------- small round animals that come to live on an island ---------- */
export const PETS = [["Mossback", "#6FB55A", "#4C8A4B"], ["Puffling", "#F6F1E6", "#F2935F"], ["Emberfox", "#F0893E", "#FFF3E0"]];
export function petToy(V, k) {
    const [, c1, c2] = PETS[k % PETS.length], a = rgb(c1), b = rgb(c2), ink = rgb("#1B2440"), wh = [1, 1, 1], l = [], eye = (x, y, z, r) => { for (const s of [-1, 1]) { l.push(ell([x * s, y, z], [r, r * 1.15, r * 0.6], ink, { nu: 8, nv: 6 })); l.push(ell([x * s + r * 0.3, y + r * 0.45, z + r * 0.45], [r * 0.34, r * 0.34, r * 0.3], wh, { nu: 6, nv: 5 })); } }, feet = (x, z0, z1, c, r = 0.075) => { for (const s of [-1, 1]) for (const z of [z0, z1]) l.push(ell([x * s, 0.07, z], [r, 0.08, r * 1.1], c, { nu: 8, nv: 6 })); };
    if (k % 3 === 0) { l.push(ell([0, 0.2, 0], [0.3, 0.13, 0.36], rgb("#D9C08A"), { nu: 14, nv: 8 }), ell([0, 0.27, -0.02], [0.32, 0.27, 0.36], (u, v) => (v > 0.5 && (Math.floor(u * 7) + Math.floor(v * 9)) % 2 ? a : b), { nu: 21, nv: 12, warp: (d, p) => [p[0], Math.max(p[1], -0.02), p[2]] }), ell([0, 0.27, 0.42], [0.14, 0.13, 0.15], rgb("#E8D49C"), { nu: 12, nv: 9 })); eye(0.07, 0.31, 0.53, 0.032); feet(0.22, 0.22, -0.22, rgb("#C9AE78")); l.push(ell([0.06, 0.55, -0.05], [0.05, 0.06, 0.05], rgb("#F083B2"), { nu: 7, nv: 5 })); }
    else if (k % 3 === 1) { l.push(ell([0, 0.32, 0], [0.24, 0.27, 0.23], a, { nu: 14, nv: 11 }), ell([0, 0.34, 0.21], [0.05, 0.045, 0.09], b, { nu: 8, nv: 6 })); for (const s of [-1, 1]) { l.push(ell([0.23 * s, 0.3, -0.02], [0.05, 0.14, 0.12], paler(rgb("#9FB7D9"), 0.2), { nu: 9, nv: 7 })); l.push(ell([0.09 * s, 0.05, 0.04], [0.06, 0.045, 0.1], b, { nu: 8, nv: 5 })); } l.push(ell([0, 0.62, -0.02], [0.03, 0.08, 0.03], b, { nu: 6, nv: 5 })); eye(0.1, 0.42, 0.185, 0.033); }
    else { l.push(ell([0, 0.27, -0.04], [0.17, 0.17, 0.28], a, { nu: 14, nv: 10 }), ell([0, 0.41, 0.24], [0.18, 0.16, 0.17], a, { nu: 14, nv: 10 }), ell([0, 0.36, 0.38], [0.085, 0.065, 0.1], b, { nu: 10, nv: 7 }), ell([0, 0.385, 0.475], [0.028, 0.024, 0.02], ink, { nu: 6, nv: 5 }), ell([0, 0.36, -0.42], [0.1, 0.12, 0.2], a, { nu: 10, nv: 8 }), ell([0, 0.41, -0.57], [0.075, 0.085, 0.1], b, { nu: 9, nv: 7 })); for (const s of [-1, 1]) l.push(ell([0.105 * s, 0.57, 0.2], [0.055, 0.1, 0.035], a, { nu: 8, nv: 6 })); eye(0.08, 0.44, 0.385, 0.03); feet(0.1, 0.14, -0.2, rgb("#5A3822"), 0.055); }
    const g = V.toyOf(merge(l)); V.scene.add(g); return g;
}
export { ID };
