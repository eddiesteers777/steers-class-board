/* The place around the machines: the night hall's walls, doors, windows, ceiling and carpet, and the sky and city outside the windows.
   makePlaces(T, o) -> { build(), tick(t), end() }. The lights are in hallRig.js, the furniture in hallThings.js. o: { scene, ren, C (colors), mats,
   paint (the picture-sheet material), posterRects, out (the little board by the front door, on that sheet, or null), mirrorAll(meshes, own), calm }.
   How it is lit: there are only a few real lights, so shade() paints the rest onto the points once, when the hall is built: darker where
   walls meet, and a warm wash round every lamp, sign and light strip. Nothing here is worked out again while you walk. */
import * as G from "./shape3d.js?v=2";
import { geo } from "./kid3d.js?v=5";
import { flat, halos, stand } from "./hallKit.js?v=5";
import { STOPS, POSTERS, BAYS, GROUPS, isCab, facing, bayAt, rightWall, signs, X, Z, NZ, EAST, WALL, OPEN_Y, TOP, EYE, RINGS } from "./hallStops.js?v=13";
import { makeDen, FLAME } from "./hallDen.js?v=13";
import { denSkin } from "./denSkin.js?v=12";
import { porch } from "./hallDoors.js?v=12";
import { RIB, HIGH_WINS, HIGH_WIN, VIEW, DEN_WIN, DEN_WINS } from "./hallWins.js?v=10";
const { rgb, tint, light, dark, tube, lathe, ring, place, turned, WORLD, mul, merge, D2R, TAU, mixN, clamp, smooth, sub, dot, cross } = G;

/* ---------- small helpers ---------- */
/** A flat sheet cut into nu x nv pieces so light can fall across it. a: a corner, b: along, d: up, out: the way it faces. */
export const grid = (a, b, d, nu, nv, col, out) => { const e = sub(b, a), f = sub(d, a); return G.surf(nu, nv, (u, v) => [a[0] + e[0] * u + f[0] * v, a[1] + e[1] * u + f[1] * v, a[2] + e[2] * u + f[2] * v], col, { round: false, flip: dot(cross(e, f), out) < 0 }); };
/** The same numbers every time: a tidy kind of chance. */
export const dice = (seed) => { let r = seed; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
/** Where the moon is, in degrees: how far right of straight ahead (hallRig.js puts the main light there too), how high, how big. */
const MOON = { az: 13.5, el: 7.9, r: 0.031 };
/** Paint light onto a shape. walls: [axis, place, how dark, how far] corners to darken. lamps: { a, b (a line of light) or o, R (a ring), c, r (reach), k }. */
export function shade(g, walls, lamps) {
    const L = lamps.map((l) => { const e = l.b ? sub(l.b, l.a) : null; return { a: l.a || l.o, e, ee: e ? dot(e, e) : 0, R: l.R || 0, c: mul(l.c, l.k * 2.8), rr: l.r * l.r, far: l.r * l.r * 30 }; });
    for (let i = 0; i < g.p.length; i += 3) {
        const x = g.p[i], y = g.p[i + 1], z = g.p[i + 2], n = [g.n[i], g.n[i + 1], g.n[i + 2]], q = [x, y, z], w = [0, 0, 0]; let ao = 1;
        for (const [ax, at, s, far] of walls) ao *= 1 - s * (1 - Math.abs(n[ax])) * Math.exp(-Math.abs(q[ax] - at) / far);
        for (const l of L) {
            let a = l.a[0], b = l.a[1], c = l.a[2]; if (l.e) { const u = clamp(((x - a) * l.e[0] + (y - b) * l.e[1] + (z - c) * l.e[2]) / l.ee, 0, 1); a += l.e[0] * u; b += l.e[1] * u; c += l.e[2] * u; } else if (l.R) { const h = Math.hypot(x - a, z - c) || 1; a += ((x - a) / h) * l.R; c += ((z - c) / h) * l.R; }
            a -= x; b -= y; c -= z; const d2 = a * a + b * b + c * c; if (d2 > l.far) continue; const d = Math.sqrt(d2) || 1, f = Math.max(0, ((a * n[0] + b * n[1] + c * n[2]) / d) * 0.72 + 0.28) / (1 + d2 / l.rr); w[0] += l.c[0] * f; w[1] += l.c[1] * f; w[2] += l.c[2] * f;
        }
        for (let k = 0; k < 3; k++) g.c[i + k] = g.c[i + k] * ao * (1 + w[k] * 1.6) + w[k] * 0.16;
    }
    return g;
}

/* ---------- a small picture of clouds that repeats without a seam: the sky and the moon read it ---------- */
function cloudy(T) {
    const S = 256, d = new Uint8Array(S * S * 4), layer = (seed, first, times) => {
        const out = new Float32Array(S * S), I = new Uint16Array(S), K = new Uint16Array(S), U = new Float32Array(S); let amp = 1, sum = 0;
        for (let o = 0, P = first; o < times; o++, P *= 2) {
            const v = Float32Array.from({ length: P * P }, dice(seed + o * 77)); for (let x = 0; x < S; x++) { const f = (x / S) * P; I[x] = Math.floor(f); K[x] = (I[x] + 1) % P; U[x] = smooth(f - I[x]); }
            for (let y = 0; y < S; y++) { const a = I[y] * P, b = K[y] * P, ty = U[y]; for (let x = 0, q = y * S; x < S; x++, q++) { const i = I[x], k = K[x], tx = U[x], lo = v[a + i] + (v[a + k] - v[a + i]) * tx, hi = v[b + i] + (v[b + k] - v[b + i]) * tx; out[q] += amp * (lo + (hi - lo) * ty); } } sum += amp; amp *= 0.52;
        }
        return out.map((q) => q / sum);
    };
    const a = layer(91, 4, 6), b = layer(407, 8, 5); for (let i = 0; i < S * S; i++) { d[i * 4] = clamp((a[i] - 0.2) / 0.6, 0, 1) * 255; d[i * 4 + 1] = clamp((b[i] - 0.2) / 0.6, 0, 1) * 255; d[i * 4 + 2] = Math.pow(1 - Math.abs(2 * b[i] - 1), 5) * 255; d[i * 4 + 3] = 255; }
    const t = new T.DataTexture(d, S, S); t.wrapS = t.wrapT = 1000; t.magFilter = T.LinearFilter; t.minFilter = 1008; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const V3 = (c) => "vec3(" + c.map((x) => x.toFixed(4)).join(",") + ")", HEX = (h) => V3(rgb(h));
const HEAD = "varying vec3 w;uniform float t;uniform sampler2D N;uniform vec3 s;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}\n", TAIL = "\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(h(gl_FragCoord.xy)-.5)/170.;\n}";
/** Stars in a net of cells that closes up all the way round: no seam behind you. */
const STARS = "float stars(vec3 r){float ce=sqrt(max(.05,1.-r.y*r.y));vec2 g=vec2((atan(r.x,-r.z)/6.28319+.5)*230.,r.y*46.),i=floor(g),f=fract(g)-.5;i.x=mod(i.x,230.);float q=h(i),big=step(.955,q);vec2 o=(vec2(h(i+7.),h(i+3.))-.5)*.7;float d=length((f-o)*vec2(1.56*ce,1.25));return step(1.-.36*ce,q)*smoothstep(.075+.05*big,.02,d)*(.35+.65*big+.35*q*q)*(.8+.2*sin(t*(1.+q*2.)+q*40.));}\n";
const NIGHT = (C) => HEAD + STARS + `void main(){vec3 r=normalize(w-cameraPosition);float e=abs(r.y);vec3 a=${V3(C.nv)},b=${V3(C.bl)};
vec3 k=mix(b*1.1,mix(a,b,.42),smoothstep(0.,.2,e));k=mix(k,a*.9,smoothstep(.12,.42,e));k=mix(k,a*.4,smoothstep(.36,.8,e));k+=${HEX("#F2A35B")}*.2*exp(-e*13.)+${HEX("#5B6FE0")}*.1*exp(-e*5.);
vec2 q=r.xz/(e+.17);float n1=texture2D(N,q*.05+vec2(t*.0009,.1)).r,n2=texture2D(N,q*vec2(.13,.17)-vec2(t*.0013,0.)).g,c=smoothstep(.46,.86,n1*.62+n2*.38)*smoothstep(.04,.2,e);
float band=exp(-pow(dot(r,vec3(.52,.36,.775))*3.4,2.));k+=(${HEX("#7F9CF0")}*.05+${HEX("#C79BE8")}*.045*n2)*band*(.3+n1);
k+=stars(r)*(1.-c)*smoothstep(.05,.2,e)*vec3(.92,.95,1.);k=mix(k,mix(b*.62,a*1.5,smoothstep(.05,.5,e)),c*.5);
vec3 z=r-s;float m=length(z)/${MOON.r};k+=vec3(.62,.75,1.)*(.2*exp(-m*.95)+.09*exp(-m*.26))*(.75+.5*c);
if(m<1.03){vec3 rt=normalize(cross(s,vec3(0.,1.,0.)));vec2 u=vec2(dot(z,rt),dot(z,cross(rt,s)))/${MOON.r};float g=texture2D(N,u*.16+.31).r,p=texture2D(N,u*.42+.1).g;vec3 o=mix(vec3(1.,.985,.95),vec3(.5,.58,.74),smoothstep(.42,.72,g)*.62+.16*smoothstep(.5,.7,p))*(1.02-.3*m*m);k=mix(k,o,smoothstep(1.02,.97,m)*(1.-.22*c));}
gl_FragColor=vec4(k,1.);` + TAIL;

/* ---------- a strip of city, painted once, that joins up with itself ---------- */
/** o (the path to the lighthouse uses it, js/coast3d.js, so the city in the hall's far windows is across the bay from outside too): { R, y0, tall, from, to (how
    much of the way round, 0 to 1), rep (how many times the picture goes round) }. */
export function skyline(T, C, far, seed, o = {}) {
    const W = 2048, H = 512, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), rnd = dice(seed), css = (v, a = 1) => "rgba(" + v.map((x) => Math.round(255 * Math.pow(clamp(x, 0, 1), 1 / 2.2))).join(",") + "," + a + ")";
    const wall = far ? tint(C.nv, C.bl, 0.72) : tint(C.nv, C.bl, 0.16), low = far ? tint(C.bl, rgb("#8B6A8E"), 0.24) : tint(C.nv, C.bl, 0.8), glows = ["#F2B33D", "#7FC4FF", "#FF7FB0", "#3FD6C8", "#A98BFF"], line = far ? 277 : 327;   // line: how high the horizon is on the picture
    const tower = (x, w, h, k) => {
        const y = H - h, a = g.createLinearGradient(0, y, 0, H - line + 150), tone = mul(wall, 0.72 + k[0] * 0.6); a.addColorStop(0, css(tone)); a.addColorStop(1, css(low)); g.fillStyle = a;
        const step = k[1] > 0.55 && w > 70 ? 14 + k[2] * 22 : 0; g.fillRect(x, y + step, w, h); if (step) g.fillRect(x + w * 0.16, y, w * 0.68, step + 2);
        g.fillStyle = css(C.nv, far ? 0.16 : 0.34); g.fillRect(x + w * 0.74, y + step, w * 0.26, h);   // the side away from the moon
        g.fillStyle = css(C.lt, far ? 0.16 : 0.3); g.fillRect(x, y + step, 1.6, h); g.fillRect(step ? x + w * 0.16 : x, y, step ? w * 0.68 : w, 1.8);
        const top = k[3]; g.fillStyle = css(tone);
        if (top > 0.8) { g.fillRect(x + w / 2 - 1.4, y - 46, 2.8, 46); g.fillRect(x + w / 2 - 5, y - 18, 10, 18); g.fillStyle = "#FF6B5E"; g.beginPath(); g.arc(x + w / 2, y - 47, far ? 2.2 : 3, 0, TAU); g.fill(); }
        else if (top > 0.62) { g.beginPath(); g.moveTo(x + w * 0.16, y + 1); g.lineTo(x + w * 0.5, y - 24); g.lineTo(x + w * 0.84, y + 1); g.fill(); }
        else if (top > 0.46) { g.fillRect(x + w * 0.2, y - 9, w * 0.24, 10); g.fillRect(x + w * 0.56, y - 15, 3, 16); }
        else if (top > 0.36 && !far) { g.fillStyle = glows[Math.floor(k[4] * 5)]; g.globalAlpha = 0.8; g.fillRect(step ? x + w * 0.16 : x, y + 3, step ? w * 0.68 : w, 2.4); g.globalAlpha = 1; }
        const kind = Math.floor(k[2] * 3), sx = (far ? 8 : 12) + kind * 2, sy = far ? 11 : 16, ww = kind === 1 ? sx - 2 : far ? 3.4 : 5.4, wh = kind === 2 ? sy - 4 : far ? 4.6 : 7.4, r2 = dice(1 + Math.floor(k[4] * 1e6));
        for (let yy = y + step + 9; yy < H - 60; yy += sy) { const lit = r2(); for (let xx = x + 6; xx < x + w - ww - 4; xx += sx) { const q = r2(), b = r2(); if (q > 0.16 + 0.42 * lit * lit) continue; g.globalAlpha = (far ? 0.34 : 0.7) * (0.35 + 0.65 * b) * (xx > x + w * 0.74 ? 0.55 : 1); g.fillStyle = q < 0.035 ? css(C.lt) : b > 0.7 ? "#FFE3A8" : css(C.am); g.fillRect(xx, yy, ww, wh); } }
        g.globalAlpha = 1;
    };
    for (let x = 0; x < W;) {
        const hill = 0.5 + 0.5 * Math.sin((x / W) * TAU * 2 + seed), w = Math.min(W - x, 44 + rnd() * (far ? 58 : 84)), h = line + (far ? 14 : -26) + (0.25 + 0.75 * hill) * rnd() * (far ? 175 : 120) + (rnd() > (far ? 0.86 : 0.9) ? 46 : 0), k = [rnd(), rnd(), rnd(), rnd(), rnd()];
        tower(x, w + 1, Math.min(h, H - 52), k); x += w + (rnd() > 0.7 ? rnd() * (far ? 5 : 26) : 0);
    }
    const a = g.createLinearGradient(0, H - line, 0, H); a.addColorStop(0, css(low, 0)); a.addColorStop(1, css(mul(low, 0.9), far ? 0.95 : 0.9)); g.globalCompositeOperation = "source-atop"; g.fillStyle = a; g.fillRect(0, H - line, W, line);   // mist between the streets
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.wrapS = 1000;
    const R = o.R || (far ? 1150 : 760), y0 = o.y0 != null ? o.y0 : far ? -200 : -170, tall = o.tall || (far ? 543 : 413), a0 = o.from || 0, a1 = o.to == null ? 1 : o.to, q = geo(T, G.surf(64, 1, (u, v) => { const a = (a0 + (a1 - a0) * u) * TAU; return [R * Math.sin(a), y0 + v * tall, -R * Math.cos(a)]; }, [1, 1, 1], { round: false, flip: false })), uv = q.attributes.uv.array; for (let i = 0; i < uv.length; i += 2) uv[i] = uv[i] * (o.rep || 3) + (far ? 0.12 : 0.4);
    const m = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), x = new T.Mesh(q, m); x.frustumCulled = false; x.renderOrder = far ? -4 : -3; return { x, end() { q.dispose(); m.dispose(); t.dispose(); } };
}

export function makePlaces(T, o) {
    const { scene, ren, C, mats, paint, posterRects, out: outRect, mirrorAll, calm, denRects, denPic, low } = o, CABS = STOPS.filter(isCab), navy = tint(C.nv, C.bl, 0.35), steel = tint(C.bl, C.lt, 0.35), warm = light(C.am, 0.3);
    const by = {}, own = [], bulbs = [], lamps = [], art = [], put = (k, g) => (by[k] = by[k] || []).push(g), hold = (p) => { scene.add(p.x); own.push(() => { scene.remove(p.x); p.end(); }); return p; }, bar = (a, b, r, c, k = "glow", nu = 6, caps = false) => put(k, tube([a, b], r, c, { nu, nv: 1, caps }));
    const box = (k, x0, y0, z0, x1, y1, z1, col) => { const f = flat(); f.box(Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1), col); put(k, f.done()); }; let night = null, den = null, skin = null, dressed = null;
    /** The sky: a ball round everything, colored by which way you look. */
    function dome() {
        const g = geo(T, G.surf(32, 16, (u, v) => { const a = u * TAU, e = (v - 0.5) * Math.PI; return [1500 * Math.sin(a) * Math.cos(e), EYE + 1500 * Math.sin(e), -1500 * Math.cos(a) * Math.cos(e)]; }, [1, 1, 1], { round: false, flip: false })), N = cloudy(T), a = MOON.az * D2R, e = MOON.el * D2R, s = new T.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
        const m = new T.ShaderMaterial({ depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 }, N: { value: N }, s: { value: s } }, vertexShader: "varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: NIGHT(C) }), x = new T.Mesh(g, m); x.frustumCulled = false; x.renderOrder = -5; return { x, tick(t) { m.uniforms.t.value = t; }, end() { g.dispose(); m.dispose(); N.dispose(); } };
    }

    /** The view out of the high windows in the left wall: a picture of the harbor, taken from just outside them (tools/hub/hall/viewpic.sh), hung where it
        lines up with the real thing (js/hallWins.js VIEW). Dusk colors until the picture comes; nobody waits for it. */
    function seaView() {
        const c = document.createElement("canvas"); c.width = 1600; c.height = 533; const g = c.getContext("2d"), q = g.createLinearGradient(0, 0, 0, c.height); [[0, "#3B3C84"], [0.5, "#A889B4"], [0.58, "#D9A6A0"], [0.6, "#2B4A8C"], [1, "#16306A"]].forEach(([o, k]) => q.addColorStop(o, k)); g.fillStyle = q; g.fillRect(0, 0, c.width, c.height);
        const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new Image(); m.onload = () => { g.drawImage(m, 0, 0, c.width, c.height); t.needsUpdate = true; }; m.src = new URL("../art/hall/seaview.webp?v=5", import.meta.url).href;
        const { x, y, z, pitch, fov, aspect, d } = VIEW, hh = d * Math.tan((fov * Math.PI) / 360), hw = hh * aspect, f = [-Math.cos(pitch), Math.sin(pitch)], up = [Math.sin(pitch), Math.cos(pitch)], at = (s, k) => [x + f[0] * d + up[0] * hh * k, y + f[1] * d + up[1] * hh * k, z - s * hw];   // looking down -x, so its right is -z
        const b = new T.BufferGeometry(); b.setAttribute("position", new T.Float32BufferAttribute([...at(-1, -1), ...at(1, -1), ...at(-1, 1), ...at(1, 1)], 3)); b.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); b.setIndex([0, 2, 1, 2, 3, 1]);
        const mat = new T.MeshBasicMaterial({ map: t, depthWrite: false, toneMapped: false, side: T.DoubleSide }), mesh = new T.Mesh(b, mat); mesh.frustumCulled = false; mesh.renderOrder = -3; return { x: mesh, end() { m.onload = null; m.removeAttribute("src"); c.width = c.height = 0; b.dispose(); mat.dispose(); t.dispose(); } };   // a picture still on its way holds nothing once the hall is gone
    }
    /** Put it all together, once: a few big shapes, and the light painted onto them. */
    async function build(rest = () => {}) {   // rest: let the page breathe between the heavy steps
        night = hold(dome()); await rest(); const round = { from: 0.9, to: 1.6, rep: 2.1 }; hold(skyline(T, C, 1, 77, { ...round, R: 2300, y0: -470, tall: 1086 })); hold(skyline(T, C, 0, 1234, { ...round, R: 1700, y0: -430, tall: 860 })); hold(seaView()); await rest(); const walls = hall(), twins = [];   // the city is not on the harbor's side: the sea is
        const show = (g, mat, twin) => { const m = new T.Mesh(g, mat); m.frustumCulled = false; scene.add(m); if (twin) twins.push(m); own.push(() => { scene.remove(m); g.dispose(); }); return m; };
        for (const k in by) { await rest(); const s = merge(by[k]); const flatly = k === "glow" || k === "mat"; if (!flatly) shade(s, walls, lamps); show(geo(T, s), mats(k === "mat" ? "glow" : k), k !== "metal" && k !== "mat").receiveShadow = !flatly; }   // mat: the carpet and the lamps' bright undersides, painted and left out of the shine; nobody misses the pipes in it either
        if (art.length) show(geo(T, merge(art)), paint, true); if (den) await denIn(rest); const hl = hold(halos(bulbs.length)); bulbs.forEach((b, i) => hl.put(i, ...b)); hl.done(); ren.shadowMap.needsUpdate = true; mirrorAll(twins, own);
    }

    /** The board game room's own things (js/denSkin.js): four draws, none of them mirrored in the hall's tiles, since its floor covers those. Its pictures come in while they walk about. */
    async function denIn(rest) {
        const at = FLAME(den.hearth), S = (skin = denSkin(T, { win: DEN_WIN, wins: DEN_WINS, lamps: [...den.shine.filter((l) => l.kind === "disc"), ...den.shine.filter((l) => l.kind === "ball" && !l.up)].slice(0, 5).map((l) => [...l.at, mul(l.c, l.r * l.r)]).concat([[at[0], 24, at[2], mul(rgb("#FF9A4A"), 1500)]]) })); own.push(() => S.end()); S.level(low);
        for (const m of [S.solid(merge2(den.solid)), S.pic(merge(den.art), denPic), S.view(), S.fire(at)]) { m.matrixAutoUpdate = false; scene.add(m); own.push(() => scene.remove(m)); await rest(); } dressed = S.dress(() => new Promise((r) => setTimeout(r, 24)), low > 0).catch((e) => console.warn("The board game room's pictures:", e));
    }
    /** Shapes joined, each point keeping what it is made of. */
    const merge2 = (list) => { const g = merge(list), k = new Float32Array(g.p.length); let a = 0; for (const q of list) { k.set(q.k, a); a += q.k.length; } g.k = k; return g; };

    /** A dish lamp over a machine. */
    function dish(x, y, z, c) {
        put("metal", lathe([x, y, z], [[15.4, 0], [16.2, 1], [14.6, 8], [12.6, 16], [11, 21], [4, 23.4]], (u, v) => tint(navy, C.lt, v < 0.3 ? 0.3 : 0.06), { nu: 14 })); put("mat", lathe([x, y, z], [[0, -1.6], [9, -0.9], [14.9, 1.4]], (u, v) => light(c, 0.62 - 0.3 * v), { nu: 14 }));
        bulbs.push([x, y - 3, z, 86, mul(c, 0.24)]); lamps.push({ a: [x, y - 4, z], c, r: 46, k: 0.4 });
    }

    /** The round plate behind the neon logo, over the doors. */
    const plate = () => put("cloth", lathe([0, 224, Z + 1], [[0, 5], [39, 5], [41, 3], [41, -1], [0, -1]], (u, v) => (v < 0.3 ? dark(C.nv, 0.6) : navy), { nu: 32, F: [[1, 0, 0], [0, 0, -1], [0, 1, 0]] }));

    /* ---------- the hall ---------- */
    /** Builds every part, and gives back the corners shade() should darken. */
    function hall() {
        const way = STOPS.some((s) => s.id === "town"), back = dark(C.nv, 0.5), plain = tint(C.nv, C.bl, 0.3), trim = tint(C.nv, C.bl, 0.62), rnd = dice(5); let face = plain, line = C.am;   // face, line: a room's walls and the light along them take its group's color
        /** One wall made of parts. M(u, y, d): u along it, y up, d out into the room. ribs: where the pillars stand. 
            door: half the width of the doorway at u 0 (0 for none); there the wall is plain, and the light line stops short of the logo. way: the doorway is a real hole. */
        const wall = (M, u0, u1, ribs, door = 0, way = false, wins = []) => {
            const O = M(0, 0, 0), out = sub(M(0, 0, 1), O), along = sub(M(1, 0, 0), O), UP = [0, 1, 0], f = flat();
            const sheet = (a, b, y0, y1, d, nu, nv, c) => put("cloth", grid(M(a, y0, d), M(b, y0, d), M(a, y1, d), nu, nv, c, out));
            const slab = (a, b, y0, y1, d, c, n = 1, nv = 1, sides = true) => { sheet(a, b, y0, y1, d, n, nv, c); put("cloth", grid(M(a, y1, 0), M(b, y1, 0), M(a, y1, d), n, 1, light(c, 0.05), UP)); if (y0 > 1) put("cloth", grid(M(a, y0, 0), M(b, y0, 0), M(a, y0, d), n, 1, dark(c, 0.6), [0, -1, 0])); if (sides) { put("cloth", grid(M(a, y0, 0), M(a, y0, d), M(a, y1, 0), 1, nv, dark(c, 0.8), mul(along, -1))); put("cloth", grid(M(b, y0, 0), M(b, y0, d), M(b, y1, 0), 1, nv, dark(c, 0.8), along)); } };
            const panel = (a, b, y0, y1, nu, nv) => { const d = 2.8, q = 2.6, c = mul(face, 0.86 + 0.28 * rnd()), hi = mul(c, 1.05), lo = dark(c, 0.45); sheet(a + q, b - q, y0 + q, y1 - q, d, nu, nv, c); f.quad(M(a, y0, 0.6), M(b, y0, 0.6), M(b - q, y0 + q, d), M(a + q, y0 + q, d), lo, { out }); f.quad(M(a, y1, 0.6), M(b, y1, 0.6), M(b - q, y1 - q, d), M(a + q, y1 - q, d), hi, { out }); f.quad(M(a, y0, 0.6), M(a, y1, 0.6), M(a + q, y1 - q, d), M(a + q, y0 + q, d), hi, { out }); f.quad(M(b, y0, 0.6), M(b, y1, 0.6), M(b - q, y1 - q, d), M(b - q, y0 + q, d), lo, { out }); };
            /** A high window from a to b: a sill, a head, jambs, glazing bars, and nothing in it, so the view is clear. */
            const frame = (a, b) => { const { y0, y1 } = HIGH_WIN, k = Math.max(2, Math.round((b - a) / 40)); slab(a - 3, b + 3, y0 - 5, y0 + 1, 9, trim); slab(a - 3, b + 3, y1 - 1, y1 + 4, 7, trim); for (const u of [a, b]) slab(u - 2.5, u + 2.5, y0, y1, 5, trim, 1, 1); for (let i = 1; i < k; i++) { const u = a + ((b - a) * i) / k; slab(u - 1.3, u + 1.3, y0, y1, 3, trim, 1, 1); } slab(a, b, (y0 + y1) / 2 + 6, (y0 + y1) / 2 + 8.4, 3, trim, 1, 1); };
            const L = u1 - u0, n = Math.round(L / 60), seg = (a, b) => Math.max(1, Math.round((b - a) / 60)); const top0 = wins.length ? HIGH_WIN.y0 : TOP; if (door && way) { sheet(u0, -53, 0, top0, 0, seg(u0, -53), 5, back); sheet(53, u1, 0, top0, 0, seg(53, u1), 5, back); sheet(-53, 53, 155, top0, 0, 3, 2, back); } else sheet(u0, u1, 0, top0, 0, n, 5, back);
            if (wins.length) { let p = u0; for (const [a, b] of wins) { if (a > p) sheet(p, a, HIGH_WIN.y0, HIGH_WIN.y1, 0, seg(p, a), 1, back); p = b; } if (p < u1) sheet(p, u1, HIGH_WIN.y0, HIGH_WIN.y1, 0, seg(p, u1), 1, back); sheet(u0, u1, HIGH_WIN.y1, TOP, 0, n, 1, back); }   /* the high windows are holes, with the view beyond */ const parts = (gap) => (door ? [[u0, -gap], [gap, u1]] : [[u0, u1]]); for (const [a, b] of parts(door)) { slab(a, b, 0, 13, 5, trim, door ? seg(a, b) : n, 1, false); bar(M(a, 14.2, 4.4), M(b, 14.2, 4.4), 0.9, mul(C.lt, 0.85)); lamps.push({ a: M(a, 15, 6), b: M(b, 15, 6), c: C.lt, r: 13, k: 0.5 }); } for (const [a, b] of parts(way ? 84 : 39)) { for (const y of [197, 208.6]) slab(a, b, y, y + 3, 8, trim, door ? seg(a, b) : n, 1, door > 0); bar(M(a, 204.3, 3.4), M(b, 204.3, 3.4), 1.7, line); lamps.push({ a: M(a, 204, 9), b: M(b, 204, 9), c: line, r: 15, k: 0.55 }); } slab(u0, u1, 283, 287, 13, trim, n, 1, false);
            bar(M(u0, 285, 13.4), M(u1, 285, 13.4), 0.7, mul(C.lt, 0.8));
            lamps.push({ a: M(u0, 291, 10), b: M(u1, 291, 10), c: tint(C.lt, C.bl, 0.35), r: 26, k: 1.1 });
            for (const r of ribs) { slab(r - 6, r + 6, 0, 283, 9, face, 1, 7); slab(r - 8, r + 8, 0, 17, 11, trim); slab(r - 8.5, r + 8.5, 270, 283, 12, trim); bar(M(r, 72, 9), M(r, 190, 9), 0.55, tint(C.bl, C.lt, 0.3), "glow", 4); }
            const ends = [u0 + 2, ...ribs, u1 - 2]; for (let i = 0; i + 1 < ends.length; i++) {
                const a = ends[i] + (i ? 7 : 0), b = ends[i + 1] - (i + 2 < ends.length ? 7 : 0), w = b - a, m = (a + b) / 2; if (w < 14) continue; if (door && Math.abs(m) < door) { panel(a, b, 172, 194, 4, 1); if (b - door > 12) { panel(a, -door - 3, 17, 169, 1, 4); panel(door + 3, b, 17, 169, 1, 4); } } const win = wins.find(([p, q]) => m > p && m < q); if (win) frame(win[0], win[1]); else panel(a, b, 214, 281, Math.max(2, Math.round(w / 22)), 4); if (door && Math.abs(m) < door) continue;
                slab(a, b, 60, 64.5, 6, trim, Math.max(1, Math.round(w / 40)), 1, false); const N = Math.floor(w / 9.2); for (let k = 0; k < N; k++) { const u = a + ((k + 0.5) * w) / N, c0 = tint(back, face, 0.35), c1 = tint(face, trim, 0.5), four = [c0, c0, c1, c1]; f.quad(M(u - 2.3, 17, 3.8), M(u + 2.3, 17, 3.8), M(u + 2.3, 60, 3.8), M(u - 2.3, 60, 3.8), four, { out }); for (const s of [1, -1]) f.quad(M(u + s * 2.3, 17, 0), M(u + s * 2.3, 17, 3.8), M(u + s * 2.3, 60, 3.8), M(u + s * 2.3, 60, 0), four.map((q) => dark(q, 0.6)), { out: mul(along, s) }); }
                const P = w > 80 ? 2 : 1; for (let k = 0; k < P; k++) panel(a + (k * w) / P + (k ? 1 : 0), a + ((k + 1) * w) / P - (k < P - 1 ? 1 : 0), 67, 194, 3, 4);
            }
            put("cloth", f.done());
        };
        wall((u, y, d) => [d - X, y, u], -NZ, Z, RIB, 0, false, HIGH_WINS);   // the left one looks over the harbor through its high windows
        bays();
        wall((u, y, d) => [u, y, Z - d], -X, X, [-232, -92, 92, 232], 60, way);   // way: they open, onto the town square (js/hallDoors.js)
        // the Arcade's front door: real doors and their sign, onto the town square; for the teacher, who only has the hall, painted double doors with round windows under the ring anchor
        if (way) porch(stand({ x: 0, z: Z }, 180, { put, signs: [], lit: [] }), C, lamps, "town"); else { plate(); const f = flat(), edge = tint(C.bl, C.lt, 0.22); for (const s of [1, -1]) { f.box(Math.min(s * 53, s * 60), 0, Z - 8, Math.max(s * 53, s * 60), 162, Z, [dark(edge, 0.6), edge]); f.box(Math.min(s, s * 53), 1, Z - 4.6, Math.max(s, s * 53), 155, Z - 1, [dark(C.bl, 0.36), dark(C.bl, 0.95)]); f.box(Math.min(s * 8, s * 46), 80, Z - 5.4, Math.max(s * 8, s * 46), 81.6, Z - 4.4, C.am); f.box(Math.min(s * 5, s * 49), 6, Z - 5.4, Math.max(s * 5, s * 49), 26, Z - 4, [dark(steel, 0.5), steel]); put("metal", tube([[s * 6, 52, Z - 5], [s * 6, 54, Z - 9], [s * 6, 70, Z - 9.4], [s * 6, 92, Z - 9.4], [s * 6, 108, Z - 9], [s * 6, 110, Z - 5]], 1.5, light(steel, 0.35), { nu: 6, nv: 12, caps: false })); const c = [s * 27, 114, Z - 4.8], R = [[1, 0, 0], [0, 0, 1], [0, -1, 0]]; put("metal", ring(c, R, 16, 2, light(steel, 0.2), { nu: 5, nv: 18 })); put("glow", lathe(c, [[15.4, 0], [8, 0], [0, 0]], (u, v, q) => tint(tint(C.nv, C.bl, 0.5), mul(C.lt, 0.62), smooth((q[1] - 104) / 26 + (q[0] - c[0]) / 60)), { nu: 24, F: [[1, 0, 0], [0, 0, 1], [0, 1, 0]] })); lamps.push({ a: [c[0], 114, Z - 12], c: C.lt, r: 13, k: 0.4 }); }
            f.box(-64, 155, Z - 10, 64, 165, Z, edge); f.box(-53, 0, Z - 1.6, 53, 155, Z - 0.6, dark(C.nv, 0.3)); put("cloth", f.done()); bar([-40, 168, Z - 8], [40, 168, Z - 8], 1.5, light(C.am, 0.25), "glow", 6, true); lamps.push({ a: [-40, 168, Z - 16], b: [40, 168, Z - 16], c: C.am, r: 24, k: 0.8 }); }
        /** The right wall, with the openings into the rooms (js/hallStops.js BAYS), and the rooms themselves: each with its own color round the opening, along its walls, over its lamp and round its rug. */
        function bays() {
            const W0 = X + WALL; for (const [lo, hi] of rightWall()) {
                if (hi - lo >= 90) { wall((u, y, d) => [X - d, y, u], lo, hi, hi - lo < 150 ? [] : RIB.filter((z) => z > lo + 30 && z < hi - 30)); continue; }
                const f = flat(); f.box(X, 0, lo, W0, TOP, hi, [dark(face, 0.7), face]); f.box(X - 5, 0, lo, X, 13, hi, trim); put("cloth", f.done());   // the pier between two openings
            }
            for (const b of BAYS) {
                const c = rgb(GROUPS[b.g].c), f = flat(), xm = (W0 + EAST) / 2, zm = (b.z0 + b.z1) / 2, hw = (EAST - W0) / 2, hd = (b.z1 - b.z0) / 2, edge = tint(C.nv, C.bl, 0.75);
                f.box(X, OPEN_Y, b.o0, W0, TOP, b.o1, [tint(C.nv, C.bl, 0.24), tint(C.nv, C.bl, 0.5)]); for (const z of [b.o0, b.o1]) f.box(X - 9, 0, z - 7, W0 + 6, OPEN_Y + 7, z + 7, [tint(C.nv, C.bl, 0.3), edge]); f.box(X - 9, OPEN_Y - 5, b.o0, W0 + 6, OPEN_Y + 7, b.o1, edge); put("cloth", f.done());
                for (const [p, q] of [[[X - 10, 6, b.o0], [X - 10, OPEN_Y, b.o0]], [[X - 10, 6, b.o1], [X - 10, OPEN_Y, b.o1]], [[X - 10, OPEN_Y, b.o0], [X - 10, OPEN_Y, b.o1]]]) { bar(p, q, 2, c); lamps.push({ a: [X - 16, p[1], p[2]], b: [X - 16, q[1], q[2]], c, r: 26, k: 0.9 }); }
                if (b.den) { den = makeDen({ b: { ...b, c: GROUPS[b.g].c }, C, put, bar, lamps, bulbs, R: denRects }); continue; }   // Dec 24: the board game room is made of other things (js/hallDen.js)
                face = tint(plain, c, 0.1); line = c; wall((u, y, d) => [EAST - d, y, u + zm], -hd, hd, [-hd * 0.6, hd * 0.6]); for (const s of [1, -1]) wall((u, y, d) => [u + xm, y, zm - s * (hd - d)], -hw, hw, [-hw / 3, hw / 3]);
                const g = flat(); for (const [z0, z1] of [[b.z0, b.o0], [b.o1, b.z1]]) g.box(W0, 0, z0, W0 + 2, TOP, z1, face); put("cloth", g.done()); face = plain; line = C.am;
                put("cloth", grid([W0, TOP, b.z0], [EAST, TOP, b.z0], [W0, TOP, b.z1], 9, 8, tint(C.nv, C.bl, 0.12), [0, -1, 0]));
                for (const z of [zm - hd / 2.2, zm + hd / 2.2]) { box("cloth", W0 + 30, 296.6, z - 6, EAST - 30, TOP, z + 6, trim); put("glow", grid([W0 + 34, 296.3, z - 3.4], [EAST - 34, 296.3, z - 3.4], [W0 + 34, 296.3, z + 3.4], 1, 1, tint(C.bl, C.lt, 0.72), [0, -1, 0])); lamps.push({ a: [W0 + 34, 290, z], b: [EAST - 34, 290, z], c: tint(C.lt, C.bl, 0.3), r: 24, k: 0.8 }); }
                put("glow", ring([xm, 268, zm], WORLD, 84, 2.6, c, { nu: 5, nv: 48 })); put("glow", ring([xm, 273, zm], WORLD, 56, 2, light(C.lt, 0.2), { nu: 5, nv: 36 })); for (let i = 0; i < 4; i++) { const a = (TAU * (i + 0.5)) / 4; bar([xm + 84 * Math.sin(a), 270, zm + 84 * Math.cos(a)], [xm + 24 * Math.sin(a), TOP, zm + 24 * Math.cos(a)], 0.45, steel, "metal", 4); }
                bulbs.push([xm, 262, zm, 300, mul(c, 0.16)]); lamps.push({ o: [xm, 266, zm], R: 84, c, r: 40, k: 1 });
                const q = flat(), disc = (r0, r1, y, k) => { for (let i = 0; i < 56; i++) { const P = (n, r) => [xm - 20 + r * Math.sin((n / 56) * TAU), y, zm + r * Math.cos((n / 56) * TAU)]; q.quad(P(i, r0), P(i + 1, r0), P(i + 1, r1), P(i, r1), k, { out: [0, 1, 0] }); } }; disc(0, 104, 0.4, tint(C.nv, C.bl, 0.2)); disc(97, 101, 0.5, mul(c, 0.62)); disc(88, 90, 0.5, mul(tint(C.bl, C.lt, 0.3), 0.7)); put("mat", q.done());
            }
        }
        // a line on the floor in each group's color, from the round rug at the way in to where its games are
        {
            const q = flat(), ways = { skill: [[-34, 206], [-60, 120], [-132, 20], [-140, -140], [-140, -300], [-140, -470]] }; for (const b of BAYS) { const z = (b.o0 + b.o1) / 2; ways[b.g] = b.den ? [[48, 204], [96, 214], [170, z - 34], [240, z - 6], [330, z]] : b.g === "adv" ? [[30, 205], [44, 100], [110, z + 52], [240, z + 2], [410, z]] : [[0, 200], [2, 60], [2, -120], [20, z + 131], [120, z + 11], [260, z - 25], [410, z - 27]]; }
            for (const [g, P] of Object.entries(ways)) {
                const at = (t) => { const i = Math.min(P.length - 2, Math.floor(t)), f = t - i, k = (n) => P[G.clamp(n, 0, P.length - 1)]; return [0, 1].map((j) => { const [a, b, d, e] = [k(i - 1)[j], k(i)[j], k(i + 1)[j], k(i + 2)[j]]; return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f); }); };
                const n = (P.length - 1) * 14, pts = Array.from({ length: n + 1 }, (_, i) => at((i * (P.length - 1)) / n)), side = (i, s) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [pts[i][0] - ((b[1] - a[1]) / L) * 3.4 * s, 0.3, pts[i][1] + ((b[0] - a[0]) / L) * 3.4 * s]; }; for (let i = 0; i < n; i++) q.quad(side(i, 1), side(i + 1, 1), side(i + 1, -1), side(i, -1), mul(rgb(GROUPS[g].c), 0.5), { out: [0, 1, 0] });
            } put("mat", q.done());
        }
        // the way in: a runner from the doors to a round rug under the ring lamp, with the ring anchor on it. It is painted, not lit, so it stays the same soft dark from every side
        {
            const f = flat(), UP = { out: [0, 1, 0] }, cz = 316, R = 116, W = 56, z0 = cz + Math.sqrt(R * R - W * W) - 6, z1 = Z - 6, base = tint(C.nv, C.bl, 0.2), am = mul(C.am, 0.62), lt = mul(tint(C.bl, C.lt, 0.3), 0.7), shine = (x, z) => 0.62 + 0.5 * Math.exp(-(x * x + (z - cz) ** 2) / 7000) + 0.45 * Math.exp(-(x * x + (z - Z) ** 2) / 4200);
            const ink = (c) => (p) => mul(c, shine(p[0], p[2])), quad = (a, b, c, d, y, col) => { const q = [a, b, c, d].map(([x, z]) => [x, y, z]); f.quad(...q, q.map(ink(col)), UP); }, turn = (a, r) => [r * Math.sin(a), cz - r * Math.cos(a)], arc = (r0, r1, from, to, y, col) => { const n = Math.max(3, Math.ceil(((to - from) / 360) * 80)); for (let i = 0; i < n; i++) { const a = (from + ((to - from) * i) / n) * D2R, b = (from + ((to - from) * (i + 1)) / n) * D2R; quad(turn(a, r0), turn(b, r0), turn(b, r1), turn(a, r1), y, col); } };
            for (let i = 0; i < 6; i++) { const a = mixN(z0, z1, i / 6), b = mixN(z0, z1, (i + 1) / 6); quad([-W, a], [W, a], [W, b], [-W, b], 0.2, base); for (const s of [1, -1]) for (const [x, w, c] of [[W - 3, 2, am], [W - 8, 0.9, lt]]) quad([s * x - w, a], [s * x + w, a], [s * x + w, b], [s * x - w, b], 0.3, c); }
            for (const [a, b] of [[0, 60], [60, R]]) arc(a, b, 0, 360, 0.4, base); arc(R - 5, R - 1, 0, 360, 0.5, am); arc(R - 11, R - 9.2, 0, 360, 0.5, lt);
            // the anchor in its rings, the right way up when you look at it from the machines
            const pale = mul(C.lt, 0.62); for (const [r0, r1, from, to, c] of [[61, 71, -59, 59, am], [61, 71, 65, 115, lt], [61, 71, 245, 295, lt], [39, 48.5, 66, 120, lt], [39, 48.5, 240, 294, lt], [39, 48.5, -57, 57, pale]]) arc(r0, r1, from, to, 0.5, c); for (const [x, a, b] of [[4.4, -42, 38], [20, 17, 25]]) quad([-x, cz + a], [x, cz + a], [x, cz + b], [-x, cz + b], 0.5, pale); for (let i = 0; i < 18; i++) { const at = (k, r) => [r * Math.sin((k * TAU) / 18), cz + 50 - r * Math.cos((k * TAU) / 18)]; quad(at(i, 7.8), at(i + 1, 7.8), at(i + 1, 14.4), at(i, 14.4), 0.5, am); }
            // a few quiet shapes round the edge: a triangle, a square, a circle and a six-sided one, over and over
            for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * TAU, [x, z] = turn(a, 88), n = [3, 4, 14, 6][i % 4], c = i % 4 === 0 ? am : lt, at = (k, r) => [x + r * Math.sin(a + (k * TAU) / n), z - r * Math.cos(a + (k * TAU) / n)], r1 = [8.6, 7.6, 6.4, 7][i % 4], r0 = r1 - (n === 3 ? 3.4 : 2); for (let k = 0; k < n; k++) quad(at(k, r0), at(k + 1, r0), at(k + 1, r1), at(k, r1), 0.5, c); }
            put("mat", f.done());
        }
        // the north wall: the leaderboard's own panel in the middle, a tall window on each side with the city outside
        const f = flat(), N = -NZ, S = [0, 0, 1];
        put("cloth", grid([-172, 0, N], [172, 0, N], [-172, TOP, N], 14, 12, tint(back, face, 0.5), S)); for (let k = 0; k < 30; k++) { const x = -150 + (k * 300) / 29; f.box(x - 2.4, 14, N, x + 2.4, 76, N + 4, [tint(back, face, 0.35), tint(face, trim, 0.5)]); } f.box(-161, 0, N, 161, 13, N + 6, trim); f.box(-161, 76, N, 161, 80, N + 7, trim);
        for (const s of [1, -1]) { const B = (x0, y0, z0, x1, y1, z1, c) => f.box(Math.min(s * x0, s * x1), y0, z0, Math.max(s * x0, s * x1), y1, z1, c); B(163, 0, N, 176, TOP, N + 10, [tint(C.nv, C.bl, 0.24), tint(C.nv, C.bl, 0.7)]); bar([s * 169.5, 20, N + 10.2], [s * 169.5, 270, N + 10.2], 0.8, mul(C.am, 0.75), "glow", 4); lamps.push({ a: [s * 169, 30, N + 16], b: [s * 169, 262, N + 16], c: C.am, r: 12, k: 0.5 });
            B(176, 0, N - 12, X, 18, N + 3, [face, trim]); B(176, 18, N - 12, X, 21, N + 5, tint(C.bl, C.lt, 0.2)); B(176, 253, N - 12, X, TOP, N + 3, [face, trim]); B(176, 250, N - 12, X, 253, N + 5, trim); B(X - 5, 21, N - 12, X, 250, N + 2, [dark(trim, 0.7), trim]); B(176, 21, N - 12, 180, 250, N, [dark(trim, 0.7), trim]);
            for (const x of [241]) B(x - 2.4, 21, N - 7, x + 2.4, 250, N - 1, [steel, dark(steel, 0.7)]); for (const y of [112, 190]) B(180, y - 1.6, N - 6, X - 5, y + 1.6, N - 1.6, dark(steel, 0.8)); bar([s * 178, 22, N + 3.4], [s * (X - 4), 22, N + 3.4], 0.8, mul(C.lt, 0.8)); bar([s * 178, 251.5, N + 5.4], [s * (X - 4), 251.5, N + 5.4], 0.6, mul(C.lt, 0.7), "glow", 4); lamps.push({ a: [s * 242, 150, N + 6], c: rgb("#6FA0FF"), r: 70, k: 0.55 }); }
        f.box(-163, 276, N, 163, TOP, N + 12, [tint(C.nv, C.bl, 0.6), tint(C.nv, C.bl, 0.3)]); put("cloth", f.done()); lamps.push({ a: [-150, 78, N + 14], b: [150, 78, N + 14], c: C.am, r: 16, k: 0.7 }, { a: [-150, 276, N + 20], b: [150, 276, N + 20], c: C.am, r: 14, k: 0.6 });
        // the ceiling: a beam over every pair of pillars, light strips let in between them, air ducts, and the logo's rings as lamps
        put("cloth", grid([-X, TOP, -NZ], [X, TOP, -NZ], [-X, TOP, Z], 12, 24, tint(C.nv, C.bl, 0.12), [0, -1, 0]));
        for (const z of RIB) { const c = tint(C.nv, C.bl, 0.2); for (const [y, w, d] of [[286, 7, 14], [283.4, 9.5, 2.6]]) { put("cloth", grid([-X, y, z - w], [X, y, z - w], [-X, y, z + w], 14, 1, c, [0, -1, 0])); for (const s of [1, -1]) put("cloth", grid([-X, y, z + s * w], [X, y, z + s * w], [-X, y + d, z + s * w], 14, 1, c, [0, 0, s])); } }
        const gap = [-NZ, ...RIB, Z]; for (let i = 0; i + 1 < gap.length; i++) { const a = gap[i] + 16, b = gap[i + 1] - 16; if (b - a < 80) continue; for (const x of [-122, 122]) { box("cloth", x - 6, 296.6, a, x + 6, TOP, b, trim); put("glow", grid([x - 3.4, 296.3, a + 4], [x + 3.4, 296.3, a + 4], [x - 3.4, 296.3, b - 4], 1, 1, tint(C.bl, C.lt, 0.72), [0, -1, 0])); lamps.push({ a: [x, 290, a + 4], b: [x, 290, b - 4], c: tint(C.lt, C.bl, 0.3), r: 24, k: 0.8 }); } }
        for (const s of [1, -1]) {
            const x = s * 192, tone = (u) => tint(steel, C.lt, 0.08 + 0.1 * Math.cos(TAU * (u - 0.5))); put("metal", tube((k) => [x, 271, mixN(Z + 2, N + 2, k)], 11.4, tone, { nu: 12, nv: 20, caps: false }));
            for (const z of [...RIB, 8 - NZ, 466]) { put("metal", tube((k) => [x, 271, z + mixN(3, -3, k)], (k) => (k < 0.1 || k > 0.9 ? 11.3 : 12.7), (u) => dark(tone(u), 0.72), { nu: 12, nv: 3, caps: false })); if (Math.abs(z) < 440) for (const q of [1, -1]) bar([x + q * 12.6, 271, z], [x + q * 12.6, 286, z], 0.7, steel, "metal", 4); }
            bar([s * 246, 296, -260], [s * 246, 296, 60], 1.2, steel, "metal", 5);
        }
        for (const s of CABS) { dish(s.x, 262, s.z, tint(C.am, rgb(s.c), 0.35)); put("metal", lathe([s.x, 282.4, s.z], [[11.6, 0], [11.6, 17]], navy, { nu: 14 })); }
        for (const z of RINGS) {
            put("glow", ring([0, 268, z], WORLD, 104, 2.3, C.am, { nu: 5, nv: 52 })); put("glow", ring([0, 274, z], WORLD, 68, 2.1, light(C.lt, 0.2), { nu: 5, nv: 40 })); put("metal", ring([0, 271, z], WORLD, 104, 2.6, steel, { nu: 4, nv: 40 })); for (let i = 0; i < 4; i++) { const a = (TAU * (i + 0.5)) / 4, c = Math.cos(a), q = Math.sin(a); bar([104 * q, 272, z + 104 * c], [30 * q, TOP, z + 30 * c], 0.45, steel, "metal", 4); bar([68 * q, 276, z + 68 * c], [30 * q, TOP, z + 30 * c], 0.4, steel, "metal", 4); } put("metal", lathe([0, 296, z], [[0, 0], [34, 0], [36, 5]], steel, { nu: 20 }));
            bulbs.push([0, 262, z, 330, mul(C.am, 0.14)]); lamps.push({ o: [0, 266, z], R: 104, c: C.am, r: 34, k: 0.8 }, { o: [0, 272, z], R: 68, c: C.lt, r: 24, k: 0.35 });
        }
        // light from the signs, and a little of each machine's color on the wall behind it
        for (const [g, x, z] of signs()) if (g === "skill") lamps.push({ a: [15 - X, 234, z - 80], b: [15 - X, 234, z + 80], c: C.am, r: 30, k: 2.4 }); lamps.push({ o: [0, 224, Z - 10], R: 0.01, c: tint(C.lt, C.am, 0.3), r: 34, k: 0.9 });
        for (const s of CABS) lamps.push({ a: bayAt(s.x, s.z) ? [s.x - facing(s.yaw)[0] * 40, 70, s.z - facing(s.yaw)[1] * 40] : [Math.sign(s.x) * (X - 26), 70, s.z], c: rgb(s.c), r: 34, k: 0.55 });
        // beside the front door: what is outside it
        if (outRect) { const K = stand({ x: -114.9, z: Z - 3.4 }, 180, { put, signs: art, lit: [] }), q = flat(), w = 12, y0 = 100, y1 = 144.4, wood = tint(C.am, C.nv, 0.35); q.box(-w - 2, y0 - 2, 0, w + 2, y0, 3, wood); q.box(-w - 2, y1, 0, w + 2, y1 + 2, 3, wood); for (const s of [1, -1]) q.box(Math.min(s * w, s * (w + 2)), y0, 0, Math.max(s * w, s * (w + 2)), y1, 3, wood); K.put("cloth", q); K.pic(outRect, [0, (y0 + y1) / 2, 1.4], 2 * w, y1 - y0, [0.98, 0.98, 0.98]); }
        // posters in frames, each with its own little lamp
        POSTERS.forEach(([yaw, px, pz, ...behind], i) => { if (STOPS.some((q) => behind.includes(q.id)) || (px > X && !bayAt(px - 10, pz))) return;   // one in a room that is not there isn't either

            const F = turned(WORLD, [0, yaw, 0]), O = [px, 0, pz], w = 27, y0 = 104, y1 = 179, q = flat(), p = flat(), wood = tint(C.am, C.nv, 0.35), at = (k, g) => put(k, place(g, O, F));
            q.box(-w - 4, y0 - 4, 0, w + 4, y0, 3.4, wood); q.box(-w - 4, y1, 0, w + 4, y1 + 4, 3.4, wood); q.box(-w - 4, y0, 0, -w, y1, 3.4, wood); q.box(w, y0, 0, w + 4, y1, 3.4, wood); at("cloth", q.done());
            const R = posterRects[i], ym = 146, vm = mixN(R.v0, R.v1, (ym - y0) / (y1 - y0)); p.quad([-w, y0, 1.2], [w, y0, 1.2], [w, ym, 1.2], [-w, ym, 1.2], [[0.5, 0.52, 0.6], [0.5, 0.52, 0.6], [0.86, 0.84, 0.82], [0.86, 0.84, 0.82]], { uv: { u0: R.u0, u1: R.u1, v0: R.v0, v1: vm } }); p.quad([-w, ym, 1.2], [w, ym, 1.2], [w, y1, 1.2], [-w, y1, 1.2], [[0.86, 0.84, 0.82], [0.86, 0.84, 0.82], [1.12, 1.06, 0.95], [1.12, 1.06, 0.95]], { uv: { u0: R.u0, u1: R.u1, v0: vm, v1: R.v1 } }); art.push(place(p.done(), O, F));
            at("metal", tube([[0, y1 + 3, 2], [0, y1 + 10, 6], [0, y1 + 9, 10]], 0.7, C.am, { nu: 4, nv: 4, caps: false })); at("metal", tube([[-12, y1 + 8, 10], [12, y1 + 8, 10]], 2.2, tint(C.am, C.nv, 0.2), { nu: 6, nv: 1 })); at("glow", tube([[-10.5, y1 + 6.4, 9.6], [10.5, y1 + 6.4, 9.6]], 1.1, light(C.am, 0.6), { nu: 4, nv: 1, caps: false })); lamps.push({ a: G.at(O, F, -9, y1 + 2, 10), b: G.at(O, F, 9, y1 + 2, 10), c: warm, r: 20, k: 0.9 });
        });
        return [[0, X, 0.45, 26], [0, -X, 0.45, 26], [2, Z, 0.45, 26], [2, -NZ, 0.35, 26], ...(BAYS.length ? [[0, EAST, 0.45, 26]] : []), [1, 0, 0.5, 22], [1, TOP, 0.35, 16]];
    }

    return { build, tick(t) { night.tick(calm ? 3 : t); if (skin) skin.tick(calm ? 3 : t); }, /** 0 High, 1 Medium, 2 Low: how much the board game room shows of itself. */ level(k) { if (skin) skin.level(k); }, get dressed() { return dressed; }, end() { own.forEach((f) => f()); } };
}
