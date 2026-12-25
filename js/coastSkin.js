/* ==========================================
   Anchor Board — what things are made of on the way to the lighthouse (Dec 23 2026): wood with a grain, paint that has seen weather, brick, cut stone, sand, turf, rock,
   bark, shingles, metal, rope and canvas. The pictures are our own, made from numbers (tools/coast/skins.py). Every still thing out here is drawn with one material that
   knows them all, so a hundred things in ten materials are still one draw.

   Shapes: the makers below are js/shape3d.js's own (tube, lathe, ell, ring, surf) and flat() from js/hallKit.js, but each point also knows where it is on its
   material, in lengths (a student is 97 tall), so a board's grain runs along the board and a brick is the same size everywhere. makers.place and makers.join keep that.
   bag() -> { put(kind, ...shapes), done() }: kind is a name in KINDS, "lamp" (shines by itself) or "leaf". done() gives back one shape a list, ready for mesh().
   skins(T, M, A, rest, sunny) -> { solid, lamp, paint(map), mesh(T, shape, material), end }. sunny: what says how much sun and sky a place gets, if not js/coastLight.js's own SUNNY (js/parkLight.js).
========================================== */
import * as G from "./shape3d.js?v=2";
import { AIR, SUNNY, LAMP, picture } from "./coastLight.js?v=7";
const { cross, sub, unit, dot, mul, len, WORLD, TAU } = G;
const N = 512;
/** Each surface (land is sand with turf growing over it: for those shapes g.b says how much is sand, 0 to 1): where it is in the picture, how big one tile of it is, how rough (0 a mirror, 1 chalk), how deep its relief looks, how much it shines. */
export const KINDS = { wood: [0, 74, 0.62, 0.62, 0.5], paint: [1, 96, 0.42, 0.2, 0.55], brick: [2, 150, 0.7, 0.8, 0.35], stone: [3, 90, 0.6, 0.55, 0.4], sand: [4, 130, 0.95, 0.62, 0.12], turf: [5, 84, 0.9, 1.4, 0.15], rock: [6, 120, 0.72, 1.15, 0.35], bark: [7, 60, 0.9, 1.7, 0.15], shingle: [8, 150, 0.66, 1.7, 0.4], metal: [9, 70, 0.3, 0.45, 1.6], rope: [10, 12, 0.85, 1.4, 0.2], cloth: [11, 60, 0.9, 0.5, 0.15], land: [4, 130, 0.95, 0.62, 0.12], marble: [3, 130, 0.5, 0.12, 0.5], smooth: [9, 260, 0.38, 0.15, 0.8], glass: [9, 400, 0.05, 0.02, 1.6] };
const NAMES = Object.keys(KINDS);

/* ---------- shapes that know where they are on their material: g.q holds, for each point, how far along and up it is ---------- */
/** For a shape made on a grid (round and along): lengths round it and along it. */
function measured(g, turn = false) {
    const V = g.p.length / 3; let w = 1; while (w < V && g.t[w * 2 + 1] === g.t[1]) w++; const rows = V / w, q = new Float32Array(V * 2), P = (k) => [g.p[k * 3], g.p[k * 3 + 1], g.p[k * 3 + 2]]; let R = 0; const along = new Float32Array(rows);
    for (let j = 0; j < rows; j++) { let c = 0; for (let i = 1; i < w; i++) c += len(sub(P(j * w + i), P(j * w + i - 1))); R = Math.max(R, c); if (j) { let s = 0; for (let i = 0; i < w; i += Math.max(1, w >> 2)) s = Math.max(s, len(sub(P(j * w + i), P((j - 1) * w + i)))); along[j] = along[j - 1] + s; } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 2, a = (R * i) / (w - 1); q[k] = turn ? along[j] : a; q[k + 1] = turn ? a : along[j]; }
    g.q = q; g.round = turn ? 0 : R; return g;
}
const with0 = (fn) => (...a) => measured(fn(...a));
const flatQ = (g) => { const V = g.p.length / 3, q = new Float32Array(V * 2); for (let k = 0; k < V; k++) { const n = [g.n[k * 3], g.n[k * 3 + 1], g.n[k * 3 + 2]], a = Math.abs(n[0]), b = Math.abs(n[1]), c = Math.abs(n[2]), x = g.p[k * 3], y = g.p[k * 3 + 1], z = g.p[k * 3 + 2]; if (b > a && b > c) { q[k * 2] = x; q[k * 2 + 1] = z; } else if (a > c) { q[k * 2] = z; q[k * 2 + 1] = y; } else { q[k * 2] = x; q[k * 2 + 1] = y; } } g.q = q; return g; };
/** Flat pieces: quad, box, board (a plank with worn edges, its grain along it), tri. Every piece has its own place on the material, so no two boards are alike. */
export function flat() {
    const P = [], Nn = [], C = [], Q = [], I = []; let seed = 17; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, four = (c) => (Array.isArray(c[0]) ? c : [c, c, c, c]);
    const me = {
        /** Corners going round. grain: "u" runs from a to b, "v" (as it comes) from a to d. at: [across, along] on the material, or left out: somewhere of its own. n: normals of its own (one for each corner). */
        quad(a, b, c, d, col, { out, grain = "v", at, n: own } = {}) {
            let q = [a, b, c, d], cs = four(col), n = unit(cross(sub(b, a), sub(d, a))); if (len(cross(sub(b, a), sub(d, a))) < 1e-6) n = unit(cross(sub(c, a), sub(d, a))); const w = Math.max(len(sub(b, a)), len(sub(c, d))), h = Math.max(len(sub(d, a)), len(sub(c, b))), o = at || [rnd() * 400, rnd() * 400]; let us = [[0, 0], [w, 0], [w, h], [0, h]], ns = own; if (grain === "u") us = us.map(([x, y]) => [y, x]);
            if (out && dot(n, out) < 0) { q = [q[1], q[0], q[3], q[2]]; cs = [cs[1], cs[0], cs[3], cs[2]]; us = [us[1], us[0], us[3], us[2]]; if (ns) ns = [ns[1], ns[0], ns[3], ns[2]]; n = mul(n, -1); }
            const k = P.length / 3; q.forEach((v, j) => { P.push(...v); Nn.push(...(ns ? ns[j] : n)); C.push(...cs[j]); Q.push(us[j][0] + o[0], us[j][1] + o[1]); }); I.push(k, k + 1, k + 2, k, k + 2, k + 3); return me;
        },
        /** A box standing on y0. col: one color, or [low, high]. */
        box(x0, y0, z0, x1, y1, z1, col, o = {}) {
            const lo = Array.isArray(col[0]) ? col[0] : col, hi = Array.isArray(col[0]) ? col[1] : col, s = [lo, lo, hi, hi], side = { grain: o.grain || "v" };
            me.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], s, { out: [0, 0, 1], ...side }).quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], s, { out: [0, 0, -1], ...side }).quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], s, { out: [1, 0, 0], ...side }).quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], s, { out: [-1, 0, 0], ...side });
            const g2 = { grain: x1 - x0 > z1 - z0 ? "u" : "v" }; me.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hi, { out: [0, 1, 0], ...g2 }); return o.low === false ? me : me.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], lo, { out: [0, -1, 0], ...g2 });
        },
        /** A box in any frame, its edges cut off by e. o: its middle, F: its axes, h: half its size along each. The grain runs along its longest side. ends: false leaves out the two ends of that side. */
        beam(o, F, h, col, e = 0.8, { ends = true, low = true } = {}) {
            if (e && G.points(100, 1) < 35 && h.slice().sort((p, q) => p - q)[1] < 3.2) e = 0;   // on the plainest setting a thin one has plain corners: the cut is narrower than a dot of the screen
            const L = h.indexOf(Math.max(...h)), c0 = Array.isArray(col[0]) ? col[0] : col, c1 = Array.isArray(col[0]) ? col[1] : col, hue = (p) => G.lerp(c0, c1, Math.min(1, Math.max(0, p[1] / h[1] / 2 + 0.5))), W3 = (p) => G.at(o, F, ...p), D3 = (p) => G.at([0, 0, 0], F, ...p), sh = [rnd() * 400, rnd() * 400], face = (pts, n) => me.quad(...pts.map(W3), pts.map(hue), { out: D3(n), at: sh, grain: gr(pts) }), gr = (p) => (Math.abs(p[1][L] - p[0][L]) > Math.abs(p[3][L] - p[0][L]) ? "u" : "v");
            for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const s of [1, -1]) { if (a === L && !ends) continue; if (a === 1 && s < 0 && !low) continue; const m = (u, v) => { const p = [0, 0, 0]; p[a] = s * h[a]; p[b] = u * (h[b] - e); p[c] = v * (h[c] - e); return p; }, n = [0, 0, 0]; n[a] = s; face([m(-1, -1), m(1, -1), m(1, 1), m(-1, 1)], n); } }
            if (e > 0) for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; if (a !== L && !ends) continue; for (const s of [1, -1]) for (const t of [1, -1]) { if (!low && ((b === 1 && s < 0) || (c === 1 && t < 0))) continue; const m = (k, u) => { const p = [0, 0, 0]; p[a] = k * (h[a] - e); p[b] = s * (h[b] - (u ? 0 : e)); p[c] = t * (h[c] - (u ? e : 0)); return p; }, n = [0, 0, 0]; n[b] = s; n[c] = t; face([m(-1, 1), m(1, 1), m(1, 0), m(-1, 0)], n); } }
            if (e >= 0.9) for (let k = low ? 0 : 4; k < 8; k++) { const s = [k & 1 ? 1 : -1, k & 4 ? 1 : -1, k & 2 ? 1 : -1], m = [0, 1, 2].map((a) => [0, 1, 2].map((q) => s[q] * (h[q] - (q === a ? 0 : e)))); face([m[0], m[1], m[2], m[2]], s); }   // the little corners, so nothing shows through a thick timber
            return me;
        },
        done: () => ({ p: new Float32Array(P), n: new Float32Array(Nn), c: new Float32Array(C), t: new Float32Array(Q.length), i: new Uint32Array(I), q: new Float32Array(Q) }),
    };
    return me;
}
export const tube = with0(G.tube), lathe = with0(G.lathe), ell = with0(G.ell), ring = with0(G.ring), surf = with0(G.surf);
/** A surface measured from above, for ground: the same size of turf and sand everywhere, with no seams between pieces. */
export const ground = (...a) => { const g = G.surf(...a), V = g.p.length / 3; g.q = new Float32Array(V * 2); for (let k = 0; k < V; k++) { g.q[k * 2] = g.p[k * 3]; g.q[k * 2 + 1] = g.p[k * 3 + 2]; } return g; };
export const place = (g, o, F = WORLD, k = 1) => { const r = G.place(g, o, F, k); r.q = k === 1 || !g.q ? g.q : g.q.map((x) => x * k); r.round = g.round && g.round * k; r.k = g.k; r.b = g.b; return r; };
export { flatQ };
/** Several shapes as one, each point keeping its material. */
export function join(list) {
    const o = G.merge(list.length > 1 ? list : [list[0], { p: new Float32Array(0), n: new Float32Array(0), c: new Float32Array(0), t: new Float32Array(0), i: new Uint32Array(0) }]), k = new Float32Array((o.p.length / 3) * 4); let a = 0; list.forEach((g) => { k.set(g.k, a); a += g.k.length; }); o.k = k; return o;
}
/** Say what a shape is made of. size: how big a tile is, if not the usual. A round shape gets a whole number of tiles round it, so there is no seam. */
export function made(kind, g, size) {
    const [, S0] = KINDS[kind], n = NAMES.indexOf(kind); if (!g.q) flatQ(g); const s = size || S0, V = g.p.length / 3, k = new Float32Array(V * 4), sx = g.round ? Math.max(1, Math.round(g.round / s)) / g.round : 1 / s;
    for (let i = 0; i < V; i++) { k[i * 4] = g.q[i * 2] * sx; k[i * 4 + 1] = g.q[i * 2 + 1] / s; k[i * 4 + 2] = n; k[i * 4 + 3] = g.b ? g.b[i] : 1; if (kind === "paint") { const a = k[i * 4]; k[i * 4] = k[i * 4 + 1]; k[i * 4 + 1] = a; } } g.k = k; return g;
}
/**
 * A shape that came in one piece and says nothing about what it is made of (js/pathIsles.js): what each point is made of is told by its color, and its picture is laid on
 * from whichever side it faces. The toy colors come down to what the same thing looks like under a real sky.
 */
export function guess(g) {
    const V = g.p.length / 3, k = new Float32Array(V * 4), c = g.c.slice(); g = { ...g, c };
    for (let i = 0; i < V; i++) {
        const r = c[i * 3], q = c[i * 3 + 1], b = c[i * 3 + 2], mx = Math.max(r, q, b), mn = Math.min(r, q, b), sat = (mx - mn) / (mx + 1e-6); let kind = "smooth", f = [1, 1, 1];
        if (q > r * 1.15 && q > b * 1.05) { kind = g.n[i * 3 + 1] > 0.97 && Math.abs(g.p[i * 3 + 1]) < 5 ? "turf" : "bush"; const m = (r + q + b) / 3; f = [(0.55 * r + 0.62 * m) / r, 0.62, (0.4 * b + 0.12 * m) / b]; } else if (r > b * 1.9 && r > q * 1.25 && r < 0.6) { kind = "wood"; f = [0.8, 0.86, 0.95]; } else if (r > b * 1.5 && r > 0.45 && q > 0.3 && q > r * 0.62) kind = "sand"; else if (sat < 0.62 && mx < 0.62 && b >= r) { kind = "rock"; f = [1.15, 0.98, 0.72]; }
        if (kind === "bush") kind = "turf"; k[i * 4] = 1e4 + KINDS[kind][1]; k[i * 4 + 2] = NAMES.indexOf(kind); k[i * 4 + 3] = 1; for (let j = 0; j < 3; j++) c[i * 3 + j] *= f[j];
    }
    g.k = k; return g;
}
/** Shapes sorted by how they are drawn. */
export function bag() { const by = { solid: [], lamp: [] }; return { by, put(kind, ...g) { for (const q of g) { const s = q.done ? q.done() : q; if (kind === "lamp") by.lamp.push(s); else by.solid.push(s.k ? s : made(kind, s)); } return this; }, add(b) { by.solid.push(...b.by.solid); by.lamp.push(...b.by.lamp); }, solid: () => (by.solid.length ? join(by.solid) : null), lamp: () => (by.lamp.length ? G.merge(by.lamp) : null) }; }

/* ---------- the pictures: color and slopes for each surface, in one stack ---------- */
/** r: how light, g: how warm, b and a: which way the surface leans there. */
async function stack(T, M, rest, A) {
    const [a, b] = await Promise.all([picture("../art/coast/skin.webp?v=1"), picture("../art/coast/relief.webp?v=1")]), L = Math.round(a.height / N), out = new Uint8Array(N * N * 4 * L), c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d", { willReadFrequently: true }); g.setTransform(1, 0, 0, -1, 0, N);
    for (let l = 0; l < L; l++) {
        g.drawImage(a, 0, l * N, N, N, 0, 0, N, N); const col = g.getImageData(0, 0, N, N).data; g.drawImage(b, 0, l * N, N, N, 0, 0, N, N);   // the first row of a texture is its bottom, so the pictures go in upside down
        const hh = g.getImageData(0, 0, N, N).data, o = l * N * N * 4;
        for (let y = 0, i = 0; y < N; y++) { const up = ((y + N - 1) % N) * N, dn = ((y + 1) % N) * N, me = y * N; for (let x = 0; x < N; x++, i += 4) { const lf = (x + N - 1) % N, rt = (x + 1) % N, dx = hh[(me + lf) * 4] - hh[(me + rt) * 4] + 0.5 * (hh[(up + lf) * 4] - hh[(up + rt) * 4] + hh[(dn + lf) * 4] - hh[(dn + rt) * 4]), dy = hh[(up + x) * 4] - hh[(dn + x) * 4] + 0.5 * (hh[(up + lf) * 4] - hh[(dn + lf) * 4] + hh[(up + rt) * 4] - hh[(dn + rt) * 4]); out[o + i] = 0.3 * col[i] + 0.59 * col[i + 1] + 0.11 * col[i + 2]; out[o + i + 1] = Math.max(0, Math.min(255, 128 + (col[i] - col[i + 2]) * 1.0)); out[o + i + 2] = Math.max(0, Math.min(255, 128 + dx * 1.1)); out[o + i + 3] = Math.max(0, Math.min(255, 128 + dy * 1.1)); } }
        await rest();
    }
    const t = new M.DataArrayTexture(out, N, N, L); Object.assign(t, { format: T.RGBAFormat, type: M.UnsignedByteType, wrapS: M.RepeatWrapping, wrapT: M.RepeatWrapping, magFilter: T.LinearFilter, minFilter: M.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: SMOOTH[A.lvl.value], needsUpdate: true }); return t;
}

const LOOK = `const int LAND=${NAMES.indexOf("land")},TURF=${NAMES.indexOf("turf")};uniform mediump sampler2DArray skin;const vec4 HOW[${NAMES.length}]=vec4[](${NAMES.map((k) => { const [l, , r, d, s] = KINDS[k]; return `vec4(${l}.,${r.toFixed(3)},${d.toFixed(3)},${s.toFixed(3)})`; }).join(",")});
`;
/**
 * The light on a solid point. a: its own color, n: which way it faces, r: how rough, s: how much it shines, o: how open to the sky it is (0 to 1), e: toward the eye.
 */
const SMOOTH = [8, 2, 1];
export const LIT = `vec3 lit(vec3 a,vec3 n,vec3 g,vec3 e,vec3 w,float r,float s,float o){float sh=dot(g,sunD)>-.15?sunAt(w,g):0.,nl=max(0.,dot(n,sunD));if(n.y>.3&&w.y<40.)o*=mix(1.,skyOn(w),smoothstep(.3,.7,n.y)*smoothstep(40.,14.,w.y));
vec3 f=normalize(vec3(sunD.x,.0,sunD.z));vec3 up=mix(lowC,skyC,n.y*.5+.5)+horC*.20*max(0.,dot(n,f))+antC*.08*max(0.,-dot(n,f));
vec3 c=a*(sunC*nl*sh+(up+lampsAt(w,n))*o);vec3 h=normalize(e+sunD);float q=max(.03,r*r),nh=max(0.,dot(n,h)),d=nh*nh*(q*q-1.)+1.,nv=max(.001,dot(n,e));
float F=.04+.96*pow(1.-max(0.,dot(h,e)),5.);c+=sunC*nl*sh*s*F*min(40.,q*q/(3.1416*d*d))/(4.*mix(max(nl,.05)*nv+.02,1.,q)+.02)*.5;
if(lvl>.5)return c;float fr=.04+.6*pow(1.-nv,5.)*(1.-r*.75);vec3 m=reflect(-e,n);c+=airAt(normalize(vec3(m.x,abs(m.y)+.02,m.z)))*fr*s*o*(1.-r*.55);return c;}
`;
export async function skins(T, M, A, rest = async () => {}, sunny = SUNNY) {
    const map = await stack(T, M, rest, A), ends = [() => map.dispose()], mat = (o) => { const m = new T.ShaderMaterial(o); ends.push(() => m.dispose()); return m; };
    const solid = mat({ uniforms: Object.assign({ skin: { value: map } }, A), vertexShader: "attribute vec3 color;attribute vec4 k;varying vec3 c,w,n;varying vec2 q;varying float o;flat varying float m;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*normal;c=color;q=k.xy;m=k.z;o=k.w;gl_Position=projectionMatrix*viewMatrix*p;}",
        fragmentShader: AIR + sunny + LAMP + LOOK + LIT + `varying vec3 c,w,n;varying vec2 q;varying float o;flat varying float m;
void main(){vec4 H=HOW[int(m+.5)];vec3 cc=c;vec3 g=normalize(n),v=cameraPosition-w,e=normalize(v);vec3 px=dFdx(w),py=dFdy(w);vec2 u=q,dx=dFdx(q),dy=dFdy(q);
if(q.x>9e3){float s=1./(q.x-1e4);vec3 z=abs(g);if(z.y>.62){u=w.zx*s;dx=px.zx*s;dy=py.zx*s;}else if(z.x>z.z){u=w.zy*s;dx=px.zy*s;dy=py.zy*s;}else{u=w.xy*s;dx=px.xy*s;dy=py.xy*s;}}
vec4 t=textureGrad(skin,vec3(u,H.x),dx,dy);vec3 r1=cross(py,g),r2=cross(g,px);vec3 tu=r1*dx.x+r2*dy.x,tv=r1*dx.y+r2*dy.y;float im=inversesqrt(max(max(dot(tu,tu),dot(tv,tv)),1e-20));
float ao=o;if(int(m+.5)==LAND){ao=1.;if(o<.999){vec4 y=textureGrad(skin,vec3(u*1.52,5.),dx*1.52,dy*1.52);float big=textureGrad(skin,vec3(u*.13+.3,3.),dx*.13,dy*.13).r;float z=smoothstep(-.16,.16,o-.5+(t.r-y.r)*.9+(big-.5)*.9);if(o<.001)z=0.;t=mix(y,t,z);H=mix(HOW[TURF],H,z);cc=mix(mix(vec3(.105,.185,.040),vec3(.185,.215,.060),smoothstep(.35,.65,big)),cc,z);}}
if(lvl>1.5){vec3 a=cc*(t.r*2.)*(vec3(1.)+vec3(.34,.02,-.4)*(t.g-.502));if(w.y<-20.&&(H.x==0.||H.x==4.||H.x==6.))a*=1.-.45*smoothstep(-20.,-44.,w.y);float nl=dot(g,sunD);gl_FragColor=done1(a*(sunC*(nl>0.?nl*sunAt(w,g):0.)+mix(lowC,skyC,g.y*.5+.5)*(g.y>.3&&w.y<40.?ao*skyOn(w):ao)+lampK[0]*vec3(.5,.28,.11)/(1.+dot(lampP[0]-w,lampP[0]-w)*.00016)),w);return;}
vec2 b=(t.ba-.502)*2.*H.z;vec3 N=normalize(g+(tu*b.x+tv*b.y)*im*1.35);float dep=1.-dot(b,b)*.35;
vec3 a=cc*(t.r*2.);a*=vec3(1.)+vec3(.34,.02,-.4)*(t.g-.502);float rough=clamp(H.y+(.5-t.r)*.5,.04,1.);
if(H.x==0.||H.x==4.||H.x==6.){float wet=smoothstep(-20.,-44.,w.y);a*=1.-.45*wet;rough=mix(rough,.16,wet);}
gl_FragColor=done(lit(a,N,g,e,w,rough,H.w,ao*clamp(dep,.5,1.)),w);}` });
    const lamp = mat({ uniforms: Object.assign({}, A), vertexShader: "attribute vec3 color;varying vec3 c,w,n;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*normal;c=color;gl_Position=projectionMatrix*viewMatrix*p;}", fragmentShader: AIR + "varying vec3 c,w,n;void main(){vec3 e=normalize(cameraPosition-w);float f=max(0.,dot(normalize(n),e));float l=dot(c,vec3(.4));gl_FragColor=done(c*c*(1.05+1.1*f*f)+vec3(1.,.74,.46)*(.22+1.5*f*f*f*f)*l*l,w);}" });
    /** Painted pictures: signs, and windows with something behind them. glow: how much they shine by themselves. */
    /** The rooms behind the windows: photographs of the real ones, standing a little way back, so they move behind the glass as you walk by. list: see js/coastLand.js building(). */
    const rooms = (pic, list) => {
        const P = [], Nn = [], R = [], B = [], D = [], Ix = []; list.forEach((q, i) => { q.at.forEach((v) => { P.push(...v); Nn.push(...q.n); R.push(...q.pic); B.push(...q.span); D.push(q.deep, q.lit); }); Ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
        const g = new T.BufferGeometry(); for (const [k, a, n] of [["position", P, 3], ["normal", Nn, 3], ["pr", R, 4], ["pb", B, 4], ["pd", D, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); g.setIndex(Ix); ends.push(() => g.dispose());
        return new T.Mesh(g, mat({ side: T.DoubleSide, uniforms: Object.assign({ pic: { value: pic } }, A), vertexShader: "attribute vec4 pr,pb;attribute vec2 pd;varying vec4 r,b;varying vec2 k;varying vec3 w,n,p,o,g;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;p=position;o=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;g=normal;n=mat3(modelMatrix)*normal;r=pr;b=pb;k=pd;gl_Position=projectionMatrix*viewMatrix*q;}",
            fragmentShader: AIR + `uniform sampler2D pic;varying vec4 r,b;varying vec2 k;varying vec3 w,n,p,o,g;void main(){vec3 d=normalize(p-o),h=p+d*(k.x/max(.18,-dot(d,g)));float s=abs(g.z)>.5?h.x:h.z;vec2 u=vec2((s-b.x)/(b.y-b.x),(h.y-b.z)/(b.w-b.z));u.x=abs(mod(u.x+1.,2.)-1.);u.y=clamp(u.y,.004,.996);u.x=clamp(u.x,.003,.997);
vec3 c=texture2D(pic,mix(r.xy,r.zw,u)).rgb;vec3 e=normalize(cameraPosition-w),m=reflect(-e,normalize(n));float f=.05+.75*pow(1.-max(0.,dot(normalize(n),e)),4.);float t=fract((p.x+p.z+p.y*.55)*.0062);float glare=smoothstep(.0,.05,t)*smoothstep(.2,.15,t)+.6*smoothstep(.24,.27,t)*smoothstep(.33,.30,t);
c=c*k.y*vec3(1.12,1.,.86)+vec3(1.,.62,.28)*(k.y-1.)*(.015+.55*dot(c,vec3(.33)));gl_FragColor=done(c+airAt(normalize(vec3(m.x,abs(m.y)+.02,m.z)))*(f+glare*.10),w);}` }));
    };
    const paint = (pic, glow = 1.15) => mat({ uniforms: Object.assign({ pic: { value: pic } }, A), vertexShader: "varying vec3 w,n;varying vec2 q;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*normal;q=uv;gl_Position=projectionMatrix*viewMatrix*p;}", fragmentShader: AIR + `uniform sampler2D pic;varying vec3 w,n;varying vec2 q;void main(){vec3 e=normalize(cameraPosition-w),g=normalize(n);vec3 c=texture2D(pic,q).rgb;float f=.03+.5*pow(1.-max(0.,dot(g,e)),5.);vec3 m=reflect(-e,g);gl_FragColor=done(c*${glow.toFixed(2)}*(1.+c*.7)+airAt(normalize(vec3(m.x,abs(m.y)+.02,m.z)))*f,w);}` });
    /** Cloth in the wind: v of the picture place is how far from its rope a point is (js/coastLand.js, js/coastWalk.js), the sun comes through it. wt is the time. */
    const flag = mat({ side: T.DoubleSide, uniforms: Object.assign({ skin: { value: map }, wt: { value: 0 } }, A), vertexShader: "attribute vec3 color;uniform float wt;varying vec3 c,w,n;varying vec2 q;void main(){vec4 p=modelMatrix*vec4(position,1.);float h=uv.y,a=wt*5.1+dot(p.xz,vec2(.05,.04)),b=wt*8.3+p.x*.09+p.y*.05;vec2 d=vec2(.8,.6);p.xz+=d*(9.*h+(sin(a)*.6+sin(b)*.3)*9.*h);p.y+=sin(wt*6.+p.z*.08)*3.*h;w=p.xyz;n=normalize(mat3(modelMatrix)*normal+vec3(d.x,0.,d.y)*(cos(a)*.35+cos(b)*.25)*h);c=color;q=vec2(uv.x,position.y*.014)*1.3;gl_Position=projectionMatrix*viewMatrix*p;}",
        fragmentShader: AIR + sunny + LAMP + LOOK + LIT + "varying vec3 c,w,n;varying vec2 q;void main(){vec3 e=normalize(cameraPosition-w),g=normalize(n);if(dot(g,e)<0.)g=-g;vec3 a=c*(texture(skin,vec3(q,11.)).r*2.);float back=max(0.,-dot(g,sunD));gl_FragColor=done(lit(a,g,g,e,w,.9,.1,1.)+a*sunC*back*.55*sunAt(w,-g),w);}" });
    const mesh = (g, m) => { const b = new T.BufferGeometry(); b.setAttribute("position", new T.BufferAttribute(g.p, 3)); b.setAttribute("normal", new T.BufferAttribute(g.n, 3)); b.setAttribute("color", new T.BufferAttribute(g.c, 3)); if (g.k) b.setAttribute("k", new T.BufferAttribute(g.k, 4)); if (m.uniforms && (m.uniforms.pic || m.uniforms.wt)) b.setAttribute("uv", new T.BufferAttribute(g.t, 2)); b.setIndex(new T.BufferAttribute(g.i, 1)); b.computeBoundingSphere(); const x = new T.Mesh(b, m); ends.push(() => b.dispose()); return x; };
    return { map, solid, lamp, flag, paint, rooms, mesh, /** A lower level looks the surfaces up less finely at a slant, which is most of what they cost on a slow device. */ tier(k) { if (SMOOTH[k] < map.anisotropy) { map.anisotropy = SMOOTH[k]; map.needsUpdate = true; } }, end() { ends.forEach((f) => f()); } };
}
void TAU;
