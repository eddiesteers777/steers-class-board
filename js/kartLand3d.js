/* ==========================================
   Anchor Board — the ground of kart country as you see it (Dec 26 2026, QUEUE 404): hills, fields, cliffs and beaches, drawn from the very height grid in js/kartMap.js that the karts drive on, so wheels sit on just what
   is drawn. The roads (js/kartRoad3d.js) and the water (js/kartSea3d.js) are put on it here.
     await makeLand(T, M, { A, S, world, rank, calm, rest }) -> { group, still: [meshes that cast the sun's shadow], shines (the lanterns' glow, for js/hallKit.js halos), tick(dt, t, P), tier(k), end(), info() }
     A: js/coastLight.js's light. S: js/coastSkin.js's materials (its stack of pictures is used here too). world: js/kartMap.js open(). rest(): lets the page breathe between two pieces. P: { x, y, z }, the camera.
   How it stays light: all of the land is one list of points and ONE draw. Each picture, a list of triangles is put together from the squares (8 by 8 cells) that are in view, nearest first, each as plain as its distance
   allows: how far a plainer square would be from the true ground is measured beforehand, so flat fields get plain soon and a cliff's edge late. Where a fine square meets a plainer one, its edge takes the
   plainer one's points, so there are no cracks and no skirts. The list lives in one array and is sent only when it changed.
   What the ground is made of is told by four numbers at every point (sand, rock, how dry, how open to the sky) and how far the nearest road is; the soft, ragged edges between them are found dot by dot (EARTH).
   View: { stream, planes, sees, EARTH, EARTH_V } is handed to the roads, so grass at a road's edge is the same grass.
========================================== */
import { SEA, KETTLE, shore, cliff, bumps } from "./kartMap.js?v=1";
import { AIR, SUNNY } from "./coastLight.js?v=7";
import { makeRoads } from "./kartRoad3d.js?v=1";
import { makeSea } from "./kartSea3d.js?v=1";
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, u) => a + (b - a) * u, smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); }, TAU = Math.PI * 2;
const TILE = 8, LEVELS = 4;
/** How far off (as a share of how far away it is) a plainer square may be: about 1.5, 2 and 3 dots of the screen. */
const TOL = [0.0016, 0.003, 0.0072];

/* ---------- a list of triangles put together anew for each view ---------- */
/** cap: the most corners it may ever hold. begin() -> the array to write into; end(n): n corners were written (sent to the card only when they differ from the last time). */
export function stream(T, g, cap) {
    const a = new Uint16Array(cap), ix = new T.BufferAttribute(a, 1); ix.setUsage(35048); g.setIndex(ix); let was = -1, sum = 0;
    return { a, end(n, key) { g.setDrawRange(0, n); if (n === was && key === sum) return; was = n; sum = key; ix.clearUpdateRanges(); ix.addUpdateRange(0, n); ix.needsUpdate = true; }, count: () => Math.max(0, was) };
}
/** The six sides of what a camera sees, as numbers. */
export function planes(cam, W) { const a = cam.projectionMatrix.elements, b = cam.matrixWorldInverse.elements, e = planes.e; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; e[c * 4 + r] = s; } for (let k = 0; k < 6; k++) { const q = k >> 1, m = k & 1 ? -1 : 1; for (let c = 0; c < 4; c++) W[k * 4 + c] = e[c * 4 + 3] + m * e[c * 4 + q]; } return W; }
planes.e = new Float64Array(16);
export const sees = (W, x0, y0, z0, x1, y1, z1) => { for (let k = 0; k < 24; k += 4) if (W[k] * (W[k] > 0 ? x1 : x0) + W[k + 1] * (W[k + 1] > 0 ? y1 : y0) + W[k + 2] * (W[k + 2] > 0 ? z1 : z0) + W[k + 3] < 0) return false; return true; };

/* ---------- soft noise: one small picture for all of the ground and the water ---------- */
/** r, g: soft clouds (two different ones), b: fine clouds, a: lace, for foam. It repeats without a seam. */
async function clouds(T, M, rest) {
    const N = 256, px = new Uint8Array(N * N * 4); let seed = 91; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, F = (oct, from) => { const o = new Float32Array(N * N); let sum = 0; for (let q = 0; q < oct; q++) { const n = from << q, k = Math.pow(0.55, q), v = new Float32Array(n * n).map(() => rnd()); sum += k; for (let j = 0, i = 0; j < N; j++) { const y = (j / N) * n, b = Math.floor(y), t = smooth(y - b), r0 = b * n, r1 = ((b + 1) % n) * n; for (let x0 = 0; x0 < N; x0++, i++) { const x = (x0 / N) * n, a = Math.floor(x), s = smooth(x - a), a1 = (a + 1) % n; o[i] += k * mix(mix(v[r0 + a], v[r0 + a1], s), mix(v[r1 + a], v[r1 + a1], s), t); } } } let lo = 9, hi = -9; for (const v of o) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < o.length; i++) o[i] = (o[i] - lo) / (hi - lo); return o; };
    const list = []; for (const [o, f] of [[4, 4], [4, 5], [3, 20]]) { list.push(F(o, f)); await rest(); }
    const C = 9, P = Float32Array.from({ length: C * C * 2 }, rnd), S = (u) => Math.sin(TAU * u);
    for (let j = 0, i = 0; j < N; j++) { if (j % 32 === 31) await rest(); for (let q = 0; q < N; q++, i++) { const u = q / N, v = j / N, x = (u + 0.03 * S(2 * v + 0.2 * S(u)) + 0.012 * S(5 * u + v)) * C, z = (v + 0.03 * S(2 * u + 0.3) + 0.012 * S(6 * v - 2 * u)) * C, X = Math.floor(x), Z = Math.floor(z); let a = 9, b = 9; for (let r = -1; r < 2; r++) for (let c = -1; c < 2; c++) { const p = ((((Z + r) % C) + C) % C * C + (((X + c) % C) + C) % C) * 2, dx = X + c + P[p] - x, dz = Z + r + P[p + 1] - z, d = dx * dx + dz * dz; if (d < a) { b = a; a = d; } else if (d < b) b = d; } for (let k = 0; k < 3; k++) px[i * 4 + k] = 255 * list[k][i]; px[i * 4 + 3] = 255 * (1 - smooth((Math.sqrt(b) - Math.sqrt(a)) / 0.42)) * (0.7 + 0.3 * list[1][i]); } }
    const t = new T.DataTexture(px, N, N); Object.assign(t, { wrapS: M.RepeatWrapping, wrapT: M.RepeatWrapping, magFilter: T.LinearFilter, minFilter: M.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true }); return t;
}

/* ---------- what ground looks like ---------- */
export const EARTH_V = "attribute vec4 k;varying vec3 w,n;varying vec4 K;";
export const EARTH = AIR + SUNNY + `uniform mediump sampler2DArray skin;uniform sampler2D mess;uniform float wash;varying vec3 w,n;varying vec4 K;
vec2 DX,DY;vec4 M1,M2;float SH;
#define TX(l,u,s) textureGrad(skin,vec3((u)*(s),l),DX*(s),DY*(s))
/** Sun on the ground: the ground's own shape is pushed back when the shadows are drawn, so it needs less of a gap than other things do. */
float sunL(vec3 g){if(shK<.5)return 1.;vec3 q=(shM*vec4(w+g*4.+sunD*3.,1.)).xyz*.5+.5;if(min(min(q.x,q.y),min(1.-q.x,1.-q.y))<.002||q.z>1.)return 1.;if(lvl>1.5)return texture(shT,q);vec2 e=shS*.7;
return (texture(shT,vec3(q.xy+e,q.z))+texture(shT,vec3(q.xy-e,q.z))+texture(shT,vec3(q.xy+vec2(e.x,-e.y),q.z))+texture(shT,vec3(q.xy+vec2(-e.x,e.y),q.z)))*.25;}
/** k: sand, rock, how dry, how open. d: how far from a road's edge. g: which way it faces; N comes back with the small bumps in it, wet: how wet it is. */
vec3 earth(vec3 g,vec4 k,float d,out vec3 N,out float wet){
vec2 p=w.xz;float big=M1.r-.5,mid=M2.g-.5,fin=M2.b-.5;wet=0.;
float ks=k.x+(mid*.9+fin*.5)*step(.004,k.x)*step(k.x,.996),steep=max(k.y+(big+mid)*.5*step(.004,k.y)*step(k.y,.996),smoothstep(.17,.27,1.-g.y+mid*.10+fin*.05));
float kr=smoothstep(.34,.66,steep);vec3 c=vec3(.2);vec2 b=vec2(0.);N=g;
if(kr<.995){float sa=smoothstep(.40,.60,ks);
if(sa<.995){vec4 t=TX(5.,p,.0104);float q=clamp(k.z+big*.75+mid*.45,0.,1.);c=mix(vec3(.066,.178,.026),vec3(.145,.262,.040),smoothstep(.10,.50,q));c=mix(c,vec3(.300,.285,.082),smoothstep(.52,1.,q));
float lit5=t.r*1.7;c*=.22+1.12*lit5*lit5;
vec2 h=abs(p-vec2(200.,5350.))-vec2(1000.,650.);float fm=smoothstep(10.,-10.,max(h.x,h.y));if(fm>0.){float st=sin(p.x*.02513),aa=max(fwidth(p.x)*.02513,.05);st=smoothstep(-aa,aa,st);c=mix(c,mix(vec3(.070,.195,.028),vec3(.135,.285,.046),st)*(.50+.60*lit5),fm*.9);}
b=(t.ba-.502)*1.5;
float e=d+mid*95.+(t.r-.47)*70.,soilA=smoothstep(66.,8.,e),worn=smoothstep(260.,20.,d+mid*170.+fin*50.);c*=1.-.34*worn;c=mix(c,c*vec3(1.35,1.02,.8),worn*.5);
if(soilA>0.){vec4 t4=TX(4.,p.yx,.0085);c=mix(c,vec3(.205,.128,.066)*(t4.r*2.1)*(1.+fin*.5),soilA);b=mix(b,(t4.ab-.502)*1.2,soilA);}}
if(sa>.005){vec4 t=TX(4.,p,.0068);vec3 s=vec3(.62,.455,.255)*(t.r*t.r*3.9)*(1.+big*.22+fin*.12);s=mix(s,s*vec3(.80,.76,.70),smoothstep(90.,0.,d+mid*80.)*.7);wet=smoothstep(SEAY+26.,SEAY+7.,w.y-wash+fin*9.);s*=mix(vec3(1.),vec3(.50,.47,.46),wet);c=mix(c,s,sa);b=mix(b,(t.ba-.502)*1.1*(1.-.6*wet),sa);wet*=sa;}}
N=normalize(g+vec3(b.x,0.,b.y));
if(kr>.005){vec3 a=abs(g);vec4 t;vec3 R;float hy=w.y+big*170.+mid*46.;
if(a.y>.80){t=TX(6.,p,.0040);R=vec3(t.b-.502,0.,t.a-.502);}else{vec2 sd=a.x>a.z?vec2(p.y,w.y):vec2(p.x,w.y);vec2 dx=a.x>a.z?vec2(PX.z,PX.y):PX.xy,dy=a.x>a.z?vec2(PY.z,PY.y):PY.xy;t=textureGrad(skin,vec3(sd*.0042,6.),dx*.0042,dy*.0042);R=a.x>a.z?vec3(0.,t.a-.502,t.b-.502):vec3(t.b-.502,t.a-.502,0.);}
hy+=(t.r-.45)*46.;float s1=sin(hy*.0205),s2=sin(hy*.0071+1.3),s3=sin(hy*.071+s1*1.7);vec3 r=mix(vec3(.225,.170,.125),vec3(.400,.285,.180),smoothstep(-.35,.5,s1));r=mix(r,vec3(.300,.245,.205),smoothstep(.1,.7,s2)*.7);
float flatR=smoothstep(.80,.94,g.y),ledge=(1.-flatR)*smoothstep(.10,.3,1.-g.y);r=mix(r,vec3(.300,.230,.158)*(1.+big*.5),flatR*.85);r*=mix(1.,.62+.38*smoothstep(-.95,-.35,s3),ledge);r*=.34+t.r*t.r*3.1;r=mix(r,vec3(.120,.150,.045)*(t.r*2.),smoothstep(.52,.72,g.y+mid*.35+fin*.2)*(1.-flatR)*.65);
vec3 Nr=normalize(g+R*2.1+vec3(0.,.30*cos(hy*.071+s1*1.7)*ledge,0.));c=mix(c,r,kr);N=normalize(mix(N,Nr,kr));wet*=1.-kr;}
return c;}
/** The sun, the sky, and grass with the sun behind it. */
vec3 shine(vec3 a,vec3 N,vec3 g,vec3 e,float o,float back){float gl=dot(g,sunD),sh=gl>-.06?sunL(g):0.;SH=sh;float nl=max(0.,dot(N,sunD))*smoothstep(-.06,.10,gl);vec3 up=mix(lowC,skyC,N.y*.5+.5)+horC*.2*max(0.,dot(N,normalize(vec3(sunD.x,0.,sunD.z))));
float t=max(0.,-dot(e,sunD));return a*(sunC*sh*(nl+back*(.10+.55*t*t*t))+up*o);}
void ready(){DX=dFdx(w.xz);DY=dFdy(w.xz);PX=dFdx(w);PY=dFdy(w);M1=textureGrad(mess,w.xz*.00041,DX*.00041,DY*.00041);vec2 r=vec2(w.x*.8-w.z*.6,w.x*.6+w.z*.8);vec2 rx=vec2(DX.x*.8-DX.y*.6,DX.x*.6+DX.y*.8),ry=vec2(DY.x*.8-DY.y*.6,DY.x*.6+DY.y*.8);M2=textureGrad(mess,r*.0019,rx*.0019,ry*.0019);}
`.replace("vec2 DX,DY;", "vec2 DX,DY;vec3 PX,PY;").replaceAll("SEAY", "(" + SEA.toFixed(1) + ")");

export async function makeLand(T, M, { A, S, world: W, rank, calm, rest }) {
    const { NX, NZ, CELL, X0, Z0, H } = W, V = NX * NZ, roads = Object.values(W.roads), group = new T.Group(), still = [], ends = [], mess = await clouds(T, M, rest); ends.push(() => mess.dispose());
    const F = { skin: { value: S.map }, mess: { value: mess }, wash: { value: 0 }, pull: { value: 0 } };

    /* ---------- the ground as drawn: the grid itself, only never higher than the road that lies on it ---------- */
    const D = Float32Array.from(H);
    for (const r of roads) { await rest(); for (let turn = 0; turn < 3; turn++) for (let s = 0; s < r.len; s += 24) { const q = W.part(r, s); if (q) continue; const y = r.y(s), b = r.bank(s), c = r.at(s), d = r.dir(s), wide = r.half + (r.link ? 8 : 32); for (let i = -5; i <= 5; i++) {
        const a = (i / 5) * wide, u = (c[0] + d[1] * a - X0) / CELL, v = (c[1] - d[0] * a - Z0) / CELL, p = Math.floor(u), t = Math.floor(v), f = u - p, g = v - t, k = t * NX + p, k1 = f > g ? k + 1 : k + NX, k2 = k + NX + 1, w0 = f > g ? 1 - f : 1 - g, w1 = Math.abs(f - g), w2 = f > g ? g : f, over = D[k] * w0 + D[k1] * w1 + D[k2] * w2 - (y + b * a - 4); if (over <= 0) continue; const z = over / (w0 * w0 + w1 * w1 + w2 * w2); D[k] -= z * w0; D[k1] -= z * w1; D[k2] -= z * w2; } } }
    const at = (x, z) => { const u = clamp((x - X0) / CELL, 0, NX - 1.001), v = clamp((z - Z0) / CELL, 0, NZ - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * NX + i; return f > g ? D[k] * (1 - f) + D[k + 1] * (f - g) + D[k + NX + 1] * g : D[k] * (1 - g) + D[k + NX] * (g - f) + D[k + NX + 1] * f; };

    /* ---------- every point: where, facing where, made of what ---------- */
    const EXTRA = 1400, P = new Float32Array((V + EXTRA) * 3), Nn = new Int16Array((V + EXTRA) * 4), C = new Uint8Array((V + EXTRA) * 4), R = new Int16Array((V + EXTRA) * 2), top = new Float32Array(V).fill(1e9), h = (i, j) => H[clamp(j, 0, NZ - 1) * NX + clamp(i, 0, NX - 1)];
    const DIRS = Array.from({ length: 8 }, (_, q) => [Math.cos((q * TAU) / 8), Math.sin((q * TAU) / 8)]), kinds = (x, z, y) => {   // sand, rock, dry: the look of kindAt() in js/kartMap.js, with soft edges
        const d = shore(x, z), g = Math.hypot((x - 9800) / 1500, (z - 4900) / 2600), beach = smooth((d + 500) / 160) * (1 - smooth((cliff(x, z) - 0.38) / 0.24)) * (1 - smooth((y - 44) / 34)), dune = 1 - smooth((g - 0.84) / 0.16), pond = 1 - smooth((y - SEA - 14) / 34), sand = Math.max(beach, dune, pond), rock = 1 - smooth((Math.hypot(x - KETTLE.x, z - KETTLE.z) - 1380) / 260);
        return [sand, rock, clamp(0.08 + 0.62 * bumps(x / 1900 + 3, z / 1900) + 0.3 * bumps(x / 640, z / 640 + 9) - 0.12 + 0.35 * smooth((d + 1300) / 900) + 0.3 * smooth((y - 420) / 900), 0, 1)]; };
    const put = (k, x, y, z, n, m, open, d) => { P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; for (let q = 0; q < 3; q++) { Nn[k * 4 + q] = Math.round(n[q] * 32767); C[k * 4 + q] = Math.round(m[q] * 255); } C[k * 4 + 3] = Math.round(open * 255); R[k * 2] = clamp(d, -900, 2000); };
    for (let j = 0, k = 0; j < NZ; j++) { if (j % 6 === 5) await rest(); for (let i = 0; i < NX; i++, k++) {
        const x = X0 + i * CELL, z = Z0 + j * CELL, y = H[k]; let nx = h(i - 1, j) - h(i + 1, j), nz = h(i, j - 1) - h(i, j + 1); const l = Math.hypot(nx, 2 * CELL, nz); nx /= l; nz /= l;
        let d = 2000; if (y > SEA - 30) for (const q of W.roadsNear(x, z)) { const p = W.part(q.road, q.s); if (p === 2 && W.mouths.some((m) => m.road === q.road && Math.abs(q.road.gap(m.s, q.s)) < 420)) d = Math.min(d, q.d); if (p) continue; d = Math.min(d, q.d); if (q.d < 0) top[k] = Math.min(top[k], q.road.y(q.s) + q.road.bank(q.s) * q.a); }
        let o = 0; if (y > SEA - 60) for (const [a, b] of DIRS) { let up = 0; for (const r of [1.5, 4, 9]) up = Math.max(up, (h(Math.round(i + a * r), Math.round(j + b * r)) - y) / (r * CELL)); o += up / Math.hypot(1, up); } put(k, x, D[k], z, [nx, (2 * CELL) / l, nz], kinds(x, z, y), 1 - 0.85 * (o / 8), d);
    } }

    /* ---------- squares that are left out, and squares cut the other way ---------- */
    /** 1: no ground there (a tunnel's mouth), 2: cut from its high corner to its low one, because a cliff's edge runs that way. */
    const cell = new Uint8Array(V); const pine = W.roads.pine; for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const k = j * NX + i, x = X0 + (i + 0.5) * CELL, z = Z0 + (j + 0.5) * CELL; if (W.cut(x, z)) { cell[k] = 1; continue; } const a = H[k], b = H[k + 1], c = H[k + NX], e = H[k + NX + 1], hi = Math.max(a, b, c, e), lo = Math.min(a, b, c, e); if (hi - lo > 95 && Math.abs(b - c) < Math.abs(a - e) * 0.7) cell[k] = 2; }
    // the same for squares a tunnel's inside would run into, just behind its mouths
    for (const m of W.mouths) for (let q = 0; q < 450; q += 30) for (let a = -372; a <= 372; a += 31) { const x = m.x - m.dx * q + m.dz * a, z = m.z - m.dz * q - m.dx * a, g = W.ground(x, z); if (g > m.y + 26 && g < m.y + 545) cell[Math.floor((z - Z0) / CELL) * NX + Math.floor((x - X0) / CELL)] = 1; }

    /* ---------- the join between a tunnel's round mouth and the hole in the hill: rock, from the one to the other ---------- */
    let nv = V; const more = []; for (const m of W.mouths) {
        const along = (k) => (P[k * 3] - m.x) * m.dx + (P[k * 3 + 2] - m.z) * m.dz, side = (k) => (P[k * 3] - m.x) * m.dz - (P[k * 3 + 2] - m.z) * m.dx, next = new Map(), i0 = Math.round((m.x - X0) / CELL), j0 = Math.round((m.z - Z0) / CELL);
        for (let j = j0 - 8; j <= j0 + 8; j++) for (let i = i0 - 8; i <= i0 + 8; i++) { const k = j * NX + i; if (cell[k] !== 1) continue; for (const [dk, a, b] of [[-NX, k, k + 1], [1, k + 1, k + NX + 1], [NX, k + NX + 1, k + NX], [-1, k + NX, k]]) if (cell[k + dk] !== 1) next.set(a, b); }
        let loop = []; { const first = next.keys().next().value; for (let k = first, q = 0; q < 200; q++) { loop.push(k); k = next.get(k); if (k === first || k == null) break; } }
        const low = (k) => D[k] < m.y + 40 && along(k) > -60 && Math.abs(side(k)) < 372; { let q = loop.findIndex((k, i) => low(loop[(i + loop.length - 1) % loop.length]) && !low(k)); if (q < 0) q = 0; loop = [...loop.slice(q), ...loop.slice(0, q)].filter((k) => !low(k)); } if (loop.length > 1 && side(loop[0]) < side(loop[loop.length - 1])) loop.reverse();
        const arch = Array.from({ length: 17 }, (_, i) => { const u = i / 16, [a, y] = ARCH(u, m.half - 28); return [m.x + m.dz * a + m.dx * 26, m.y + y, m.z - m.dx * a + m.dz * 26]; }), L = [0]; for (let i = 1; i < loop.length; i++) L.push(L[i - 1] + Math.hypot(...[0, 1, 2].map((q) => P[loop[i] * 3 + q] - P[loop[i - 1] * 3 + q])));
        const COLS = 24, ROWS = 4, rowAt = nv, pt = (u, v) => { const s = u * L[L.length - 1]; let i = 0; while (i < loop.length - 2 && L[i + 1] < s) i++; const f = clamp((s - L[i]) / (L[i + 1] - L[i] || 1), 0, 1), out = [0, 1, 2].map((q) => mix(P[loop[i] * 3 + q], P[(loop[i + 1] || loop[i]) * 3 + q], f)), g = u * 16, gi = Math.min(15, Math.floor(g)), B3 = [0, 1, 2].map((q) => mix(arch[gi][q], arch[gi + 1][q], g - gi)); const bulge = Math.sin(Math.PI * v) * (46 + 40 * (bumps(u * 9 + m.x, v * 5) - 0.5)); return [mix(B3[0], out[0], v) + m.dx * bulge, mix(B3[1], out[1], v) + bulge * 0.5, mix(B3[2], out[2], v) + m.dz * bulge]; };
        // its outer row takes the hole's own points, so nothing shows between them
        const cols = Math.max(COLS, loop.length - 1), us = loop.map((_, i) => L[i] / L[L.length - 1]), all = [...new Set([...us, ...Array.from({ length: cols - loop.length + 1 }, (_, i) => (i + 0.5) / (cols - loop.length + 1))])].sort((a, b) => a - b), Q = all.map((u) => Array.from({ length: ROWS + 1 }, (_, v) => pt(u, v / ROWS))), I = [], n = ROWS + 1;
        for (let a = 0; a < Q.length; a++) for (let v = 0; v <= ROWS; v++) { const p = Q[a][v], q0 = Q[Math.max(0, a - 1)][v], q1 = Q[Math.min(Q.length - 1, a + 1)][v], r0 = Q[a][Math.max(0, v - 1)], r1 = Q[a][Math.min(ROWS, v + 1)], e = [0, 1, 2].map((q) => q1[q] - q0[q]), f = [0, 1, 2].map((q) => r1[q] - r0[q]); let N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...N) || 1, face = N[0] * m.dx + N[2] * m.dz + N[1] * 0.6 < 0 ? -1 : 1; N = N.map((x) => (x * face) / l); put(nv++, ...p, N, [0, 1, 0.5], 0.75, 2000); }
        for (let a = 0; a < Q.length - 1; a++) for (let v = 0; v < ROWS; v++) { const k = rowAt + a * n + v, tri = (x, y, z) => { const A0 = [0, 1, 2].map((q) => P[y * 3 + q] - P[x * 3 + q]), B0 = [0, 1, 2].map((q) => P[z * 3 + q] - P[x * 3 + q]), nn = [A0[1] * B0[2] - A0[2] * B0[1], A0[2] * B0[0] - A0[0] * B0[2], A0[0] * B0[1] - A0[1] * B0[0]]; if (nn[0] * Nn[x * 4] + nn[1] * Nn[x * 4 + 1] + nn[2] * Nn[x * 4 + 2] < 0) I.push(x, z, y); else I.push(x, y, z); }; tri(k, k + n, k + n + 1); tri(k, k + n + 1, k + 1); }
        more.push({ i: I, box: [m.x - 900, m.y - 200, m.z - 900, m.x + 900, m.y + 1300, m.z + 900], x: m.x, z: m.z }); await rest();
    }

    /* ---------- the squares, and how far off each would be drawn more plainly ---------- */
    const TX = Math.ceil((NX - 1) / TILE), TZ = Math.ceil((NZ - 1) / TILE), tiles = []; for (let b = 0; b < TZ; b++) { await rest(); for (let a = 0; a < TX; a++) {
        const i0 = a * TILE, j0 = b * TILE, i1 = Math.min(NX - 1, i0 + TILE), j1 = Math.min(NZ - 1, j0 + TILE); let lo = 1e9, hi = -1e9, odd = false; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const y = D[j * NX + i]; lo = Math.min(lo, y); hi = Math.max(hi, y); if (i < i1 && j < j1 && cell[j * NX + i] === 1) odd = true; }
        const off = [0]; for (let l = 1; l < LEVELS; l++) { const st = 1 << l; let e = off[l - 1]; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const p = Math.min(i1 - 1, i0 + Math.floor((i - i0) / st) * st), q = Math.min(j1 - 1, j0 + Math.floor((j - j0) / st) * st), p1 = Math.min(i1, p + st), q1 = Math.min(j1, q + st), f = (i - p) / (p1 - p), g = (j - q) / (q1 - q), aa = D[q * NX + p], dd = D[q1 * NX + p1], y = f > g ? aa * (1 - f) + D[q * NX + p1] * (f - g) + dd * g : aa * (1 - g) + D[q1 * NX + p] * (g - f) + dd * f, k = j * NX + i; e = Math.max(e, Math.abs(y - D[k]), (y - top[k] + 3) * 2.2); } off.push(e); }
        tiles.push({ i0, j0, i1, j1, x0: X0 + i0 * CELL, x1: X0 + i1 * CELL, z0: Z0 + j0 * CELL, z1: Z0 + j1 * CELL, lo, hi, off, odd, drop: hi < SEA - 95, lod: 0, d: 0 });
    } }

    /* ---------- the picture ---------- */
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P.subarray(0, nv * 3), 3)); g.setAttribute("normal", new T.BufferAttribute(Nn.subarray(0, nv * 4), 4, true)); g.setAttribute("k", new T.BufferAttribute(C.subarray(0, nv * 4), 4, true)); g.setAttribute("r", new T.BufferAttribute(R.subarray(0, nv * 2), 2));
    const st = stream(T, g, V * 6 + 9000), mat = new T.ShaderMaterial({ uniforms: Object.assign({}, F, A), vertexShader: EARTH_V + "attribute vec2 r;varying float d;void main(){w=position;n=normal.xyz;K=k;d=r.x;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
        fragmentShader: EARTH + `varying float d;void main(){ready();vec3 g=normalize(n),e=cameraPosition-w,N;float l=length(e),wet;e/=l;vec3 a=earth(g,K,d,N,wet);if(l>2600.)N=normalize(mix(N,g,smoothstep(2600.,7000.,l)));
vec3 c=shine(a,N,g,e,K.w*mix(.45,1.,skyOn(w)),(1.-K.x)*(1.-smoothstep(.75,.86,1.-g.y)));if(wet>.01&&lvl<1.5){float f=.03+.6*pow(1.-max(0.,dot(g,e)),4.);vec3 m=reflect(-e,g);c+=airAt(normalize(vec3(m.x,abs(m.y)+.03,m.z)))*f*wet*.7;}gl_FragColor=done(c,w);}` });
    const land = new T.Mesh(g, mat); land.name = "land"; land.frustumCulled = false; land.matrixAutoUpdate = false; land.renderOrder = 4; group.add(land); still.push(land); ends.push(() => { g.dispose(); mat.dispose(); });
    for (const m of [mat]) { m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 8; }

    let live = false, q0 = rank; const L = new Float64Array(24), bins = Array.from({ length: 24 }, () => []), snap = (i, i0, i1, st, on) => (on ? i0 + Math.floor((i - i0) / (st * 2)) * st * 2 + (i === i1 ? 0 : 0) : i);
    function emit(o, n, t, l) {
        const a = st.a, s = 1 << l, T0 = tiles, me = t.b * TX + t.a, wC = t.a > 0 && T0[me - 1].lod > l, eC = t.a < TX - 1 && T0[me + 1].lod > l, nC = t.b > 0 && T0[me - TX].lod > l, sC = t.b < TZ - 1 && T0[me + TX].lod > l, { i0, j0, i1, j1 } = t, end = (v, v0, v1) => (v >= v1 ? v1 : v), pick = (i, j) => { let p = i, q = j; if ((i === i0 && wC) || (i === i1 && eC)) q = end(j === j1 ? j1 : snap(j, j0, j1, s, true), j0, j1); if ((j === j0 && nC) || (j === j1 && sC)) p = end(i === i1 ? i1 : snap(i, i0, i1, s, true), i0, i1); return q * NX + p; };
        const edge = wC || eC || nC || sC; for (let j = j0; j < j1; j += s) { const jj = Math.min(j1, j + s); for (let i = i0; i < i1; i += s) { const ii = Math.min(i1, i + s), f = l ? 0 : cell[j * NX + i]; if (f === 1) continue; let p = j * NX + i, q = j * NX + ii, r = jj * NX + i, u = jj * NX + ii; if (edge && (i === i0 || ii === i1 || j === j0 || jj === j1)) { p = pick(i, j); q = pick(ii, j); r = pick(i, jj); u = pick(ii, jj); }
            if (f === 2) { if (p !== r && r !== q && p !== q) { a[n++] = p; a[n++] = r; a[n++] = q; } if (r !== u && u !== q && r !== q) { a[n++] = r; a[n++] = u; a[n++] = q; } } else { if (p !== u && u !== q && p !== q) { a[n++] = p; a[n++] = u; a[n++] = q; } if (p !== r && r !== u && p !== u) { a[n++] = p; a[n++] = r; a[n++] = u; } } } } return n;
    }
    tiles.forEach((t, i) => { t.a = i % TX; t.b = Math.floor(i / TX); });
    function build(cam) {
        let n = 0, key = 0; if (!live) { for (const t of tiles) { t.lod = 0; } for (const t of tiles) if (!t.drop) n = emit(0, n, t, 0); for (const m of more) { st.a.set(m.i, n); n += m.i.length; } st.end(n, -1); return; }
        const e = cam.position, tol = TOL[q0]; planes(cam, L); for (const t of tiles) { t.d = Math.hypot(Math.max(0, t.x0 - e.x, e.x - t.x1), Math.max(0, t.lo - e.y, e.y - t.hi), Math.max(0, t.z0 - e.z, e.z - t.z1)); let l = 0; if (!t.odd) while (l < LEVELS - 1 && t.off[l + 1] < t.d * tol) l++; t.lod = l; }
        for (let i = 0; i < tiles.length; i++) { const t = tiles[i]; if (t.a) t.lod = Math.min(t.lod, tiles[i - 1].lod + 1); if (t.b) t.lod = Math.min(t.lod, tiles[i - TX].lod + 1); } for (let i = tiles.length - 1; i >= 0; i--) { const t = tiles[i]; if (t.a < TX - 1) t.lod = Math.min(t.lod, tiles[i + 1].lod + 1); if (t.b < TZ - 1) t.lod = Math.min(t.lod, tiles[i + TX].lod + 1); }
        for (const b of bins) b.length = 0; for (const t of tiles) if (!t.drop && sees(L, t.x0, t.lo, t.z0, t.x1, t.hi, t.z1)) bins[Math.min(23, Math.floor(t.d / 700))].push(t);
        for (const m of more) if (sees(L, ...m.box)) { st.a.set(m.i, n); n += m.i.length; key += m.x; } for (const b of bins) for (const t of b) { const me = t.b * TX + t.a; key = (key * 31 + me * 4 + t.lod + (t.a ? tiles[me - 1].lod : 0) * 7 + (t.a < TX - 1 ? tiles[me + 1].lod : 0) * 11 + (t.b ? tiles[me - TX].lod : 0) * 13 + (t.b < TZ - 1 ? tiles[me + TX].lod : 0) * 17) % 4294967291; n = emit(0, n, t, t.lod); } st.end(n, key);
    }
    land.onBeforeRender = (r, s, cam) => build(cam); await rest();

    const use = { T, M, A, S, W, F, rank, calm, rest, at, kinds, stream, planes, sees, EARTH, EARTH_V, ARCH, lively: () => live, drawn: { P, V } }, road = await makeRoads(use); for (const x of road.meshes) { group.add(x); still.push(x); } ends.push(road.end); await rest();
    const sea = await makeSea(use); group.add(sea.x); ends.push(sea.end); void pine;
    return {
        group, still, shines: road.shines, at,
        tick(dt, t, P2) { if (!live) { live = true; mat.polygonOffset = false; road.live(); } F.wash.value = 5 + (calm ? 0 : 4 * Math.sin(t * 0.55)); road.tick(dt, t, P2); sea.tick(dt, t, P2); },
        tier(k) { q0 = k; road.tier(k); sea.tier(k); }, end() { ends.forEach((f) => f()); }, info: () => ({ land: Math.round(st.count() / 3), ...road.info(), ...sea.info() }),
    };
}
/** A tunnel's round: u from 0 (left foot) to 1 (right foot) -> [how far to the side, how high]. half: half its width at the foot. */
export function ARCH(u, half) { const wall = 0.2, up = 215, r = half; if (u < wall) return [half + 14 * Math.sin((Math.PI * u) / wall), -24 + (up + 24) * (u / wall)]; if (u > 1 - wall) return [-half - 14 * Math.sin((Math.PI * (1 - u)) / wall), -24 + (up + 24) * ((1 - u) / wall)]; const a = ((u - wall) / (1 - 2 * wall)) * Math.PI; return [r * Math.cos(a), up + 292 * Math.max(0, Math.sin(a)) ** 0.9]; }
