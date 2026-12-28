/* ==========================================
   Anchor Board — the sea, round My Path's lighthouse and round the town (Dec 23 2026, part of the high-definition outside). Real waves that lift the surface, small ones that
   catch the light, the sky, the lighthouse, the buildings, the boardwalk and the lamps mirrored in it, the sun's path across it, clear shallow water over the
   sand, and foam that breaks along every shore and rings every post and rock.

   await makeSea(T, A, o) -> { x (put it in the group that holds the lighthouse's own map), tick(dt, t, P, at), tier(k), end(), lift(x, z), tilt(x, z), info() }
     T: js/vendor/three.min.js as it is, nothing added to it. A: the light everyone shares (js/path3d.js air(): sunD, sunC, skyC, lowC, fogC, fogA, fogB, lampP, lampK).
     Nothing here has a sun or a haze of its own: change A and the water follows on the next picture.
     o: { y (how high the water lies), shapes: [shape] or [[shape, x, z]] (js/shape3d.js shapes: the land, the posts, the boards; the water finds for itself
          where they stand in it), sky: { low, high, glow, cloud } (uniforms or [r, g, b], linear: the sky at its edge, overhead, round the sun, and its clouds),
          towers: [{ x, z, top, r0, r1, wall, band, bands: [[from, to]], lamp }], blocks: [{ x: [a, b], z: [a, b], top, wall, glass, panes: [from, to], every }]
          (what is worth seeing upside down in it), deck: [r, g, b], calm (true: the water stands still), tier,
          close: [x from, z from, x to, z to] (where the boardwalk and its posts are: the water is looked at closely there; found from the shapes if left out),
          across (how many dots wide the picture of the shores is, 288 if left out: more for a shore that reaches far to one side), down (how many tall, 288 if left out), rest (lets the page breathe between the steps of getting it ready), air: { AIR, SUNNY } (js/coastLight.js's own two pieces, when A is its makeLight(): then the water mirrors that sky with its clouds, lies in those shadows,
          and has that haze and that picture grade, and o.sky is not needed) }
   tier(k): 0 high, 1 medium, 2 low. One draw at every level. at: { here: false } while it is only seen through a doorway: fewer triangles, the same look.
   lift(x, z): how high the water is there right now, so a boat or a buoy can ride it. tilt: [x, z] slope.

   In the new light: const sea = await makeSea(T, A, { y: SEA, shapes, calm, rest, air: { AIR, SUNNY } }); world.add(sea.x); each picture sea.tick(dt, calm ? 0 : t, P, at);
     and bake(ren, scene, world, [..., sea.x]), so the water casts no shadow. js/coast3d.js shows all of it with the light as it was.
   What it replaces: js/path3d.js water() out here, js/coastLand.js surfOf(), and most of the soft light pools on the water (lamps are mirrored in it now).
   What it costs in view: high 4,600 triangles, medium 1,800, low 660; always one draw. The time goes on dots, not triangles: high looks up about 25 dots of its
   pictures for each dot of water, medium 8, low 4, so a school Chromebook should start on medium.

   How it works, and where the ideas come from (all of the code and both pictures are made here; nothing is copied, and no picture is loaded):
   - Waves: four long swells move the corners of the sheet, each in a small circle, so crests are sharper than troughs (Gerstner waves: GPU Gems 1, ch. 1).
     The sheet goes round the eye, fine near it and coarse far off, and only the slices in view are drawn (the idea of a clipmap: GPU Gems 2, ch. 2).
   - Small waves: one tiling picture of slopes made from 40 waves, laid down three times at different sizes and speeds.
   - Light: deep color, shallow color, more mirror at a low angle (Schlick), light through the crests that face the sun,
     and less mirror far off where the small waves blur together (Bruneton and others, 2010).
   - Mirror images without drawing the world twice: the tower and the buildings are worked out as simple solids, the boardwalk as a flat sheet looked up where
     the mirrored line of sight meets it.
   - Foam: how far each spot is from a shore or a post, worked out once from the shapes themselves (a distance field), eats away a picture of foam cells.
========================================== */

const TAU = Math.PI * 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
/** The long swells: [length, height, heading, a head start]. The shader and lift() both read this one list. */
const SWELL = [[560, 2.5, -0.35, 0], [345, 1.6, 0.42, 1.7], [214, 1.05, -0.95, 4.1], [131, 0.62, 1.15, 2.6]].map(([l, a, d, p]) => ({ l, a, x: Math.cos(d), z: Math.sin(d), p, k: TAU / l, w: Math.sqrt((TAU / l) * 210) }));
const REACH = 240, NEAR = 40;   // how far out from a shore, and from a post, the water knows about it

/* ---------- finding the shores: cut every shape at the water's height ---------- */
/** Where the shapes cross height y, as lines with the land on one side: [ax, az, bx, bz, ...]. */
export function waterline(shapes, y) {
    const out = [];
    for (const q of shapes) {
        const [g, ox, oz] = Array.isArray(q) ? q : [q, 0, 0], p = g.p, ix = g.i;
        for (let t = 0; t < ix.length; t += 3) {
            const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, A = p[a + 1] > y, B = p[b + 1] > y, C = p[c + 1] > y; if (A === B && B === C) continue;
            const s = []; for (const [i, j, I, J] of [[a, b, A, B], [b, c, B, C], [c, a, C, A]]) if (I !== J) { const k = (y - p[i + 1]) / (p[j + 1] - p[i + 1]); s.push(p[i] + (p[j] - p[i]) * k + ox, p[i + 2] + (p[j + 2] - p[i + 2]) * k + oz); }
            const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], nx = uy * vz - uz * vy, nz = ux * vy - uy * vx;   // the way its face looks says which side is dry
            if ((s[2] - s[0]) * nz - (s[3] - s[1]) * nx < 0) out.push(s[2], s[3], s[0], s[1]); else out.push(s[0], s[1], s[2], s[3]);
        }
    }
    return out;
}
/** The lines sorted into whole outlines: the big ones are shores, the small ones are posts and rocks. */
function sortOut(L, big = 90) {
    const n = L.length / 4, up = new Int32Array(n).map((_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, ends = new Map();
    for (let i = 0; i < n; i++) for (const e of [0, 2]) { const k = Math.round(L[i * 4 + e] * 5) + "," + Math.round(L[i * 4 + e + 1] * 5), j = ends.get(k); if (j == null) ends.set(k, i); else up[top(i)] = top(j); }
    const box = new Map(); for (let i = 0; i < n; i++) { const r = top(i), b = box.get(r) || [1e9, 1e9, -1e9, -1e9]; for (const e of [0, 2]) { const x = L[i * 4 + e], z = L[i * 4 + e + 1]; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z); } box.set(r, b); }
    const shore = [], small = []; for (let i = 0; i < n; i++) { const b = box.get(top(i)); (Math.max(b[2] - b[0], b[3] - b[1]) > big ? shore : small).push(L[i * 4], L[i * 4 + 1], L[i * 4 + 2], L[i * 4 + 3]); }
    return { shore, small };
}
/** How far every spot of a grid is from the nearest line, up to reach: under 0 on the dry side when signed. */
function field(L, [x0, z0, x1, z1], nx, nz, reach, signed) {
    const D = new Float32Array(nx * nz).fill(reach), sx = (x1 - x0) / nx, sz = (z1 - z0) / nz, px = (i) => x0 + (i + 0.5) * sx, pz = (j) => z0 + (j + 0.5) * sz, wind = signed ? new Int16Array((nx + 1) * nz) : null;
    for (let s = 0; s < L.length; s += 4) {
        const ax = L[s], az = L[s + 1], bx = L[s + 2], bz = L[s + 3], ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1e-9;
        const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - x0) / sx)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + reach - x0) / sx)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - reach - z0) / sz)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + reach - z0) / sz));
        for (let j = j0; j <= j1; j++) { const z = pz(j); for (let i = i0; i <= i1; i++) { const x = px(i), k = clamp(((x - ax) * ex + (z - az) * ez) / l2, 0, 1), dx = x - ax - ex * k, dz = z - az - ez * k, d = dx * dx + dz * dz, o = j * nx + i; if (d < D[o] * D[o]) D[o] = Math.sqrt(d); } }
        if (signed && az !== bz) { const up = bz > az ? 1 : -1, lo = Math.min(az, bz), hi = Math.max(az, bz); for (let j = Math.max(0, Math.ceil((lo - z0) / sz - 0.5)); j < nz && pz(j) < hi; j++) { if (pz(j) < lo) continue; const x = ax + (ex * (pz(j) - az)) / ez, i = clamp(Math.ceil((x - x0) / sx - 0.5), 0, nx); wind[j * (nx + 1) + i] += up; } }
    }
    if (signed) for (let j = 0; j < nz; j++) { let w = 0, all = 0; for (let i = 0; i <= nx; i++) all += wind[j * (nx + 1) + i]; if (all) continue; for (let i = 0; i < nx; i++) { w += wind[j * (nx + 1) + i]; if (w) D[j * nx + i] *= -1; } }
    return D;
}
/** What hangs low over the water (boards, decks), seen from above: 1 where there is some. Shapes whose corners lie between lo and hi. */
function overhead(shapes, lo, hi, [x0, z0, x1, z1], nx, nz) {
    const M = new Float32Array(nx * nz), sx = nx / (x1 - x0), sz = nz / (z1 - z0);
    for (const q of shapes) {
        const [g, ox, oz] = Array.isArray(q) ? q : [q, 0, 0], p = g.p, ix = g.i;
        for (let t = 0; t < ix.length; t += 3) {
            const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, y0 = Math.min(p[a + 1], p[b + 1], p[c + 1]), y1 = Math.max(p[a + 1], p[b + 1], p[c + 1]); if (y0 < lo || y1 > hi) continue;
            const ax = (p[a] + ox - x0) * sx, az = (p[a + 2] + oz - z0) * sz, bx = (p[b] + ox - x0) * sx, bz = (p[b + 2] + oz - z0) * sz, cx = (p[c] + ox - x0) * sx, cz = (p[c + 2] + oz - z0) * sz, k = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(k) < 1e-6) continue;
            const i0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 0.5)), i1 = Math.min(nx - 1, Math.ceil(Math.max(ax, bx, cx))), j0 = Math.max(0, Math.floor(Math.min(az, bz, cz) - 0.5)), j1 = Math.min(nz - 1, Math.ceil(Math.max(az, bz, cz)));
            for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = i + 0.5, z = j + 0.5, u = ((bx - x) * (cz - z) - (cx - x) * (bz - z)) / k, v = ((cx - x) * (az - z) - (ax - x) * (cz - z)) / k; if (u >= -0.02 && v >= -0.02 && u + v <= 1.02) M[j * nx + i] = 1; }
        }
    }
    return M;
}
const blur = (M, nx, nz, r) => { for (const [w, h, at] of [[nx, nz, (i, j) => j * nx + i], [nz, nx, (i, j) => i * nx + j]]) for (let j = 0; j < h; j++) { const row = new Float32Array(w); let s = 0; for (let i = -r; i < w; i++) { if (i + r < w) s += M[at(i + r, j)]; if (i - r - 1 >= 0) s -= M[at(i - r - 1, j)]; if (i >= 0) row[i] = s / (2 * r + 1); } for (let i = 0; i < w; i++) M[at(i, j)] = row[i]; } return M; };

/* ---------- the two pictures ---------- */
const dice = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** Small waves that tile: r, g: the slope (128 is flat), b: the height, a: slow soft patches. -> { px, k (what a full step of slope is worth) } */
async function ripples(N, rest) {
    const rnd = dice(41), S = new Float32Array(N).map((_, i) => Math.sin((TAU * i) / N)), W = [], M = N - 1;
    for (let i = 0; i < 40; i++) { const k = 2 + 24 * Math.pow(i / 39, 1.5), a = (rnd() - 0.5) * 2.5 + (i % 5 === 4 ? Math.PI / 2 : 0), x = Math.round(k * Math.cos(a)), z = Math.round(k * Math.sin(a)), l = Math.hypot(x, z) || 1; if (x || z) W.push([x, z, Math.pow(l, -1.5) * (0.7 + 0.6 * rnd()), Math.floor(rnd() * N)]); }
    const P = Array.from({ length: 9 }, (_, i) => [Math.round((rnd() - 0.5) * 8), Math.round((rnd() - 0.5) * 8), 1 / (1 + i * 0.35), Math.floor(rnd() * N)]), q = N >> 2, H = [0, 1, 2, 3].map(() => new Float32Array(N * N)), top = [0, 0, 0, 0];
    for (let j = 0, o = 0; j < N; j++, j % 24 || (await rest())) for (let i = 0; i < N; i++, o++) {
        let sx = 0, sz = 0, h = 0, p = 0; for (const [x, z, a, f] of W) { const n = (x * i + z * j + f) & M, c = S[(n + q) & M] * a; sx += c * x; sz += c * z; h += S[n] * a; } for (const [x, z, a, f] of P) p += S[(x * i + z * j + f) & M] * a;
        [sx, sz, h, p].forEach((v, k) => { H[k][o] = v; top[k] = Math.max(top[k], Math.abs(v)); });
    }
    top[0] = top[1] = Math.max(top[0], top[1]); const px = new Uint8Array(N * N * 4); for (let o = 0; o < N * N; o++) for (let k = 0; k < 4; k++) px[o * 4 + k] = 127.5 + (127 * H[k][o]) / top[k]; return px;
}
/** Foam that tiles: r: the lace that is left as foam thins (1 where the last of it goes), g: small bubbles. */
async function suds(N, rest) {
    const cells = (C, seed) => { const rnd = dice(seed), P = new Float32Array(C * C * 2).map(() => rnd()); return (x, z) => { const X = Math.floor(x), Z = Math.floor(z); let a = 9, b = 9; for (let j = -1; j < 2; j++) { const row = ((Z + j + C) % C) * C; for (let i = -1; i < 2; i++) { const p = (row + ((X + i + C) % C)) * 2, dx = X + i + P[p] - x, dz = Z + j + P[p + 1] - z, d = dx * dx + dz * dz; if (d < a) { b = a; a = d; } else if (d < b) b = d; } } return Math.sqrt(b) - Math.sqrt(a); }; };
    const A = cells(7, 77), B = cells(15, 19), C = cells(34, 5), px = new Uint8Array(N * N * 4), s = (u) => Math.sin(TAU * u);
    for (let j = 0, o = 0; j < N; j++, j % 24 || (await rest())) for (let i = 0; i < N; i++, o += 4) {
        const u = i / N, v = j / N, x = u + 0.022 * s(3 * v + s(2 * u) * 0.2) + 0.01 * s(7 * v + 2 * u), z = v + 0.022 * s(3 * u + 0.3) + 0.01 * s(8 * u - 3 * v), a = 1 - smooth(0, 0.42, A(x * 7, z * 7)), b = 1 - smooth(0, 0.5, B(x * 15, z * 15)), c = 1 - smooth(0.05, 0.6, C(x * 34, z * 34)), patch = 0.5 + 0.25 * s(u * 2 + 0.6 * s(v)) + 0.25 * s(v * 3 + 0.5 * s(u * 2));
        px[o] = 255 * clamp(Math.max(a, 0.72 * b) * (0.62 + 0.38 * patch) + 0.16 * c - 0.04, 0, 1); px[o + 1] = 255 * c; px[o + 2] = 255 * patch; px[o + 3] = 255;
    }
    return px;
}
const F32 = new Float32Array(1), I32 = new Int32Array(F32.buffer), half = (v) => { F32[0] = v; const x = I32[0], e = ((x >> 23) & 255) - 112, s = (x >> 16) & 0x8000; return e <= 0 ? s : e > 30 ? s | 0x7bff : s | (e << 10) | ((x >> 13) & 1023); };

/* ---------- the sheet ---------- */
/** Rings round the eye, wider the further out. The outer ones come first, so the near water is drawn over the far. Twice round in the index, so any run of slices is one draw. */
function sheetOf(T, slices, per, rings) {
    const n = slices * per, P = [], Ix = [], first = 14, last = 9400, grow = Math.pow(last / first, 1 / (rings - 1)), W = [];
    for (let j = 0; j <= rings; j++) { const r = j ? first * Math.pow(grow, j - 1) : 0, gap = Math.max(r * (grow - 1), (r * TAU) / n); for (let i = 0; i < n; i++) { const a = (TAU * i) / n; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); W.push(gap); } }
    for (let turn = 0; turn < 2; turn++) for (let s = 0; s < slices; s++) for (let j = rings - 1; j >= 0; j--) for (let k = 0; k < per; k++) { const i = s * per + k, a = j * n + i, b = j * n + ((i + 1) % n), c = a + n, d = b + n; Ix.push(a, d, c); if (j) Ix.push(a, b, d); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("gap", new T.Float32BufferAttribute(W, 1)); g.setIndex(Ix); g.userData.run = Ix.length / 2 / slices; g.userData.slices = slices; return g;
}

/* ---------- the shader ---------- */
const N3 = (x) => Number(x).toFixed(5);
const vert = (air) => `attribute float gap;uniform vec3 eye;uniform float tm${air ? ",haze" : ",fogA,fogB"};uniform vec4 sB;uniform sampler2D sT;varying vec3 q;varying vec3 wv;varying float f;${air ? "varying vec3 at;" : ""}
void main(){vec2 p=eye.xz+position.xz;float d=texture2D(sT,(p-sB.xy)*sB.zw).r,k=.12+.88*smoothstep(0.,170.,d);vec3 P=vec3(p.x,0.,p.y);wv=vec3(0.);float a,s,c;
${SWELL.map((w) => `a=k*${N3(w.a)}*(1.-smoothstep(${N3(w.l * 0.2)},${N3(w.l * 0.42)},gap));s=${N3(w.k)}*dot(p,vec2(${N3(w.x)},${N3(w.z)}))-tm*${N3(w.w)}+${N3(w.p)};c=cos(s);s=sin(s);P.y+=a*s;P.xz-=vec2(${N3(w.x)},${N3(w.z)})*a*c*-.8;wv.xy+=vec2(${N3(w.x)},${N3(w.z)})*(a*c*${N3(w.k)});`).join("\n")}
wv.z=P.y;q=P;vec4 e=modelViewMatrix*vec4(P,1.);gl_Position=projectionMatrix*e;${air ? "at=(modelMatrix*vec4(P,1.)).xyz;f=1.-exp(-pow(length(e.xyz)/haze,1.35));" : "f=clamp((-e.z-fogA)/(fogB-fogA),0.,1.);f=f*f*(3.-2.*f);"}}`;
const frag = (tier, o) => `${["#define HI\n#define MID\n", "#define MID\n", ""][tier]}
varying vec3 q;varying vec3 wv;varying float f;uniform vec3 eye,sunL,deep,shal,deck;uniform float tm,over;uniform vec2 o1,o2,o3,o4;uniform vec4 sB,nB;uniform sampler2D sT,nT,rT,fT;uniform vec3 lampL[${o.lamps}];uniform float lampK[${o.lamps}];
float sat(float x){return clamp(x,0.,1.);}
${o.air ? `varying vec3 at;uniform vec4 turn;${o.air.AIR}${tier ? "" : o.air.SUNNY}
vec3 out3(vec3 v){return vec3(v.x*turn.x+v.z*turn.z,v.y,v.x*turn.y+v.z*turn.w);}
vec3 skyIn(vec3 r,float rough){${tier ? "return airAt(out3(r));" : "return min(skyAt(out3(r),1.+rough*160.),vec3(5.));"}}
vec3 ending(vec3 c){return done(c,at).rgb;}` : `uniform vec3 sunC,skyC,lowC,fogC,low,high,glow,cloud;
vec3 skyIn(vec3 r,float rough){float y=max(r.y,0.);vec3 c=mix(low,high,1.-pow(1.-min(y,1.),2.6));
#ifdef HI
float k=texture2D(rT,r.xz/(y+.22)*.055+.3).a;c=mix(c,cloud,smoothstep(.5,.86,k)*.5*smoothstep(.02,.2,y));
#endif
float s=max(dot(r,sunL),0.),s2=s*s;s2*=s2;return c+glow*(s2*.16+s2*s2*s2*.5);}
vec3 ending(vec3 c){gl_FragColor=vec4(mix(c,fogC,f),1.);
#include <colorspace_fragment>
return gl_FragColor.rgb;}`}
#ifdef MID
${(o.towers || []).slice(0, 2).map((w, i) => `void tower${i}(vec2 p,vec3 r,inout vec3 c){vec2 g=vec2(${N3(w.x)},${N3(w.z)})-p;float h=length(r.xz)+1e-4,s=dot(g,r.xz)/h;if(s<0.)return;float off=abs(g.x*r.z-g.y*r.x)/h,sl=r.y/h,y=sl*max(0.,s-${N3(w.r0 * 0.8)})-${N3(-o.y)},u=y/${N3(w.top)},R=mix(${N3(w.r0)},${N3(w.r1)},sat(u));
float a=smoothstep(R+7.,R-7.,off)*smoothstep(${N3(w.top + 30)},${N3(w.top - 20)},y);vec3 b=mix(WALL${i},BAND${i},${(w.bands || []).map(([a, b]) => `smoothstep(${N3(a - 8)},${N3(a + 8)},y)*smoothstep(${N3(b + 8)},${N3(b - 8)},y)`).join("+") || "0."});b*=mix(lowC,skyC,.5)+sunC*(.25+.35*sat(dot(normalize(vec2(-g.y,g.x)),sunL.xz)*sign(g.x*r.z-g.y*r.x)*-off/R+dot(-normalize(g),sunL.xz)));
float l=smoothstep(${N3(w.lampY - 34)},${N3(w.lampY - 18)},y)*smoothstep(${N3(w.lampY + 40)},${N3(w.lampY + 24)},y);b=mix(b,LAMP${i},l);c=mix(c,b,a);}`.replaceAll("WALL" + i, vec(w.wall)).replaceAll("BAND" + i, vec(w.band)).replaceAll("LAMP" + i, vec(w.lamp || w.wall))).join("\n")}
#endif
#ifdef HI
${(o.blocks || []).slice(0, 3).map((w, i) => `void block${i}(vec2 p,vec3 r,inout vec3 c){vec2 k=1./(r.xz+sign(r.xz)*1e-4),a=(vec2(${N3(w.x[0])},${N3(w.z[0])})-p)*k,b=(vec2(${N3(w.x[1])},${N3(w.z[1])})-p)*k,lo=min(a,b),hi=max(a,b);float n=max(lo.x,lo.y),m=min(hi.x,hi.y);if(m<n||n<0.)return;vec2 h=p+r.xz*n;float y=r.y*n-${N3(-o.y)},s=lo.x>lo.y?h.y:h.x,g=${w.panes ? `smoothstep(${N3(w.panes[0] - 8)},${N3(w.panes[0] + 8)},y)*smoothstep(${N3(w.panes[1] + 8)},${N3(w.panes[1] - 8)},y)*smoothstep(.12,.2,abs(fract(s/${N3(w.every || 120)})-.5))` : "0."};
vec3 e=mix(${vec(w.wall)}*(mix(lowC,skyC,.4)+sunC*(lo.x>lo.y?abs(sunL.x):abs(sunL.z))*.5),${vec(w.glass || [1, 0.7, 0.35])},g);c=mix(c,e,smoothstep(${N3(w.top + 14)},${N3(w.top - 14)},y));}`).join("\n")}
#endif
void main(){vec2 p=q.xz;vec3 V=eye-q;float dist=length(V);V/=dist;vec4 S=texture2D(sT,(p-sB.xy)*sB.zw);float d=S.r,calm=.35+.65*smoothstep(0.,120.,d);
vec4 r1=texture2D(rT,p*${N3(1 / 690)}+o1);vec2 g=(r1.rg-.5)*.5;
#ifdef MID
vec4 r2=texture2D(rT,vec2(p.x*.82-p.y*.57,p.x*.57+p.y*.82)*${N3(1 / 236)}+o2);g+=vec2(r2.r*.82+r2.g*.57-.695,r2.g*.82-r2.r*.57-.125)*.36;
#else
vec4 r2=r1;
#endif
#ifdef HI
g+=(texture2D(rT,p*${N3(1 / 83)}+o3).rg-.5)*.24*smoothstep(1000.,140.,dist);
#endif
g=(g*calm+wv.xy)*mix(1.,.55,smoothstep(300.,2600.,dist));
vec4 near=vec4(1.,0.,.5,.5);vec2 nu=(p-nB.xy)*nB.zw;if(nu.x>0.&&nu.x<1.&&nu.y>0.&&nu.y<1.)near=texture2D(nT,nu);float dp=near.r*${N3(NEAR)};
#ifdef MID
g+=(near.ba-.5)*cos(dp*.62-tm*3.4)*exp(-dp*.11)*.42;
#endif
/* the waves that roll in to a shore, along its own line */
float lag=r1.a*1.6,ph=d*.0165+tm*.105+lag*.55,w=fract(ph),roll=smoothstep(150.,40.,d)*smoothstep(6.,24.,d);g+=S.gb*roll*.34*(smoothstep(0.,.14,w)*smoothstep(.42,.14,w)*2.-.35);
vec3 N=normalize(vec3(-g.x,1.,-g.y));float nv=dot(N,V);if(nv<.03){N=normalize(N+V*(.03-nv));nv=.03;}
float rough=.0009+.016*smoothstep(150.,3600.,dist),F=.02+.98*pow(1.-nv,5.)/(1.+34.*rough*sqrt(rough)*8.);F*=mix(1.,.72,smoothstep(700.,5200.,dist));
vec3 R=reflect(-V,N);R.y=abs(R.y)+.02+rough*1.6;R=normalize(R);vec3 m=skyIn(R,rough);
#ifdef MID
/* solid things are seen in a calmer mirror than the sky: only the bigger waves bend them */
vec3 K=reflect(-V,normalize(mix(N,vec3(0.,1.,0.),.45)));K.y=abs(K.y)+.012;K=normalize(K);
#endif
/* light in the water: deep far down, clear over sand (never past 80 out, where the ground's own shape may end), green where the sun comes through a crest */
float dn=max(d,0.)*.62,clear=exp(-dn*.03)*smoothstep(80.,40.,d);vec3 amb=skyC*.62+lowC*.2+sunC*max(sunL.y,0.)*.55,body=mix(deep,shal,exp(-dn*.021))*amb;
float thru=sat(wv.z*.09+.34+(r2.b-.5)*.8)*pow(sat(dot(V,vec3(-sunL.x,0.,-sunL.z))),3.);body+=shal*sunC*thru*.32+shal*amb*sat(wv.z*.05+(r1.b-.5)*.5)*.22;
/* what stands in it, upside down */
#ifdef HI
{float rh=length(K.xz)+1e-4;vec2 u=K.xz/rh;float s=max(d,10.)+16.;for(int i=0;i<2;i++){float e=texture2D(sT,(p+u*s-sB.xy)*sB.zw).r;if(e<0.)break;s+=max(e,14.);}float e=texture2D(sT,(p+u*s-sB.xy)*sB.zw).r,h=K.y/rh*s-${N3(-o.y)},z=26.+58.*texture2D(rT,(p+u*s)*.0021).a;m=mix(m,mix(mix(${vec(o.rock)},${vec(o.sand)},smoothstep(-26.,-8.,h)),${vec(o.leaf)},smoothstep(-6.,14.,h))*(mix(lowC,skyC,.45)+sunC*.35),smoothstep(6.,-10.,e)*smoothstep(z+12.,z-12.,h)*.88);}
${(o.blocks || []).slice(0, 3).map((_, i) => `block${i}(p,K,m);`).join("")}
#endif
#ifdef MID
${(o.towers || []).slice(0, 2).map((_, i) => `tower${i}(p,K,m);`).join("")}
#endif
float shade=0.;
${o.air && !tier ? "shade=1.-sunAt(at,vec3(0.,1.,0.));" : ""}
#ifdef MID
{vec2 b=(p+R.xz/max(R.y,.08)*over-nB.xy)*nB.zw;if(b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.)m=mix(m,deck*(lowC*.9+skyC*.25),texture2D(nT,b).g*.94);
b=(p+sunL.xz/max(sunL.y,.12)*over-nB.xy)*nB.zw;if(b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.)shade=max(shade,texture2D(nT,b).g);}
#endif
shade=max(shade,near.g*.35);body*=1.-.18*shade;
/* the sun on it */
vec3 H=normalize(V+sunL);float nh=max(dot(N,H),0.),a2=.0011+rough*.55,k=nh*nh*(a2-1.)+1.,sp=a2/(k*k)*.045*pow(1.-max(dot(V,H),0.),2.)+a2/(k*k)*.0022;vec3 add=sunC*min(sp,14.)*(1.-shade)*step(0.,sunL.y);
#ifdef MID
for(int i=0;i<${o.lamps};i++){vec3 l=lampL[i]-q;float r=length(l);l/=r;vec3 h=normalize(l+V);float n=max(dot(N,h),0.);add+=vec3(1.,.62,.26)*lampK[i]*(pow(n,420.)*2.6+pow(n,60.)*.16)/(1.+r*r*.000012);}
#endif
/* foam: a thinning lace, thick where the water meets the sand, in lines that roll in, and round every post */
vec4 l1=texture2D(fT,p*${N3(1 / 128)}+o4);float lace=l1.r;
#ifdef HI
lace=max(lace*.92,texture2D(fT,p*${N3(1 / 71)}-o4*1.7+.37).r*.86);
#endif
float wash=9.+7.*sin(tm*.62+r1.a*7.),edge=smoothstep(wash+12.,wash-5.,d)*smoothstep(-26.,-4.,d),line=pow(1.-w,2.6)*smoothstep(0.,.05,w)*roll*(.55+.75*r2.a),ring=smoothstep(7.+3.*sin(tm*1.7+p.x*.05+p.y*.07)+5.*r2.a,0.,dp)*.8,cap=smoothstep(.74,.98,r1.b*.6+r2.b*.4+wv.z*.02)*.4*smoothstep(1500.,300.,dist)*calm;
float am=sat(max(max(edge*1.05,line*.95),max(ring,cap))),foam=smoothstep(1.-am,1.-am+.34,lace)*smoothstep(0.,.12,am);foam=mix(foam,am*.55,smoothstep(500.,1500.,dist));foam*=1.-.35*shade;
vec3 white=(amb*1.05+sunC*max(sunL.y,.1)*.35)*(.8+.2*l1.g);
#ifdef HI
float ca=texture2D(fT,p*.0125+g*.12+o4*.6).r*texture2D(fT,p*.0096-g*.1-o4*.8+.5).r;body+=(sunC*.5+skyC*.12)*shal*ca*ca*3.2*exp(-dn*.045)*(1.-shade);
#endif
float see=clear*(1.-F)*(1.-foam)*(1.-f);vec3 c=body*(1.-F)*(1.-clear)+shal*amb*clear*(1.-F)*.22+m*F+add*(1.-foam);c=mix(c,white,foam);float al=1.-see;c/=max(al,.02);al=mix(al,1.,f);al*=smoothstep(-9.,1.5,d);
gl_FragColor=vec4(ending(c)*al,al);}`;
const vec = (c) => `vec3(${c.map(N3).join()})`;

export async function makeSea(T, A, o) {
    const rest = o.rest || (async () => {}), shapes = o.shapes || [], { shore, small } = sortOut(waterline(shapes, o.y)), over = -8 - o.y, tex = [], calm = !!o.calm; await rest();
    /* where the shores are */
    let B = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < shore.length; i += 2) { B[0] = Math.min(B[0], shore[i]); B[1] = Math.min(B[1], shore[i + 1]); B[2] = Math.max(B[2], shore[i]); B[3] = Math.max(B[3], shore[i + 1]); } if (!shore.length) B = [-1, -1, 1, 1]; B = [B[0] - REACH - 60, B[1] - REACH - 60, B[2] + REACH + 60, B[3] + REACH + 60];
    const NX = o.across || 288, NS = o.down || 288, D = field(shore, B, NX, NS, REACH, true), hx = (B[2] - B[0]) / NX, hz = (B[3] - B[1]) / NS; await rest();
    const look = (x, z) => { const u = clamp((x - B[0]) / hx - 0.5, 0, NX - 1.001), v = clamp((z - B[1]) / hz - 0.5, 0, NS - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * NX + i; return (D[q] * (1 - a) + D[q + 1] * a) * (1 - b) + (D[q + NX] * (1 - a) + D[q + NX + 1] * a) * b; };
    { const px = new Uint16Array(NX * NS * 4); for (let j = 0, q = 0; j < NS; j++) for (let i = 0; i < NX; i++, q++) { const gx = (D[j * NX + Math.min(NX - 1, i + 1)] - D[j * NX + Math.max(0, i - 1)]) / (2 * hx), gz = (D[Math.min(NS - 1, j + 1) * NX + i] - D[Math.max(0, j - 1) * NX + i]) / (2 * hz); px[q * 4] = half(D[q]); px[q * 4 + 1] = half(gx); px[q * 4 + 2] = half(gz); px[q * 4 + 3] = half(1); }
        const t = new T.DataTexture(px, NX, NS, T.RGBAFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; tex.push(t); await rest(); }
    /* the boards over it and the posts in it, close up */
    let C = o.close ? o.close.slice() : [1e9, 1e9, -1e9, -1e9]; const lowOver = [o.y + 14, 6]; if (!o.close) for (const s of shapes) { const [g, ox, oz] = Array.isArray(s) ? s : [s, 0, 0], p = g.p; if (!g.i.length) continue; for (let i = 0; i < p.length; i += 9) if (p[i + 1] > lowOver[0] && p[i + 1] < lowOver[1]) { const x = p[i] + ox, z = p[i + 2] + oz; if (x > B[0] && x < B[2] && z > B[1] && z < B[3] && look(x, z) > 26) { C[0] = Math.min(C[0], x); C[1] = Math.min(C[1], z); C[2] = Math.max(C[2], x); C[3] = Math.max(C[3], z); } } }
    if (C[0] > C[2]) C = [0, 0, 1, 1]; C = [C[0] - 60, C[1] - 60, C[2] + 60, C[3] + 60]; await rest();
    { const step = Math.max(1.6, (C[2] - C[0]) / 1024, (C[3] - C[1]) / 1024), nx = Math.max(4, Math.round((C[2] - C[0]) / step)), nz = Math.max(4, Math.round((C[3] - C[1]) / step)), E = field(small, C, nx, nz, NEAR, false); await rest(); const M0 = overhead(shapes, lowOver[0], lowOver[1], C, nx, nz); await rest(); const M1 = blur(M0, nx, nz, 1); await rest(); const M = blur(M1, nx, nz, 1), px = new Uint8Array(nx * nz * 4), sx = (C[2] - C[0]) / nx, sz = (C[3] - C[1]) / nz;
        for (let j = 0, q = 0; j < nz; j++) for (let i = 0; i < nx; i++, q++) { const gx = (E[j * nx + Math.min(nx - 1, i + 1)] - E[j * nx + Math.max(0, i - 1)]) / (2 * step), gz = (E[Math.min(nz - 1, j + 1) * nx + i] - E[Math.max(0, j - 1) * nx + i]) / (2 * step); px[q * 4] = (255 * E[q]) / NEAR; px[q * 4 + 1] = 255 * M[q] * (look(C[0] + (i + 0.5) * sx, C[1] + (j + 0.5) * sz) > -30 ? 1 : 0); px[q * 4 + 2] = 127.5 + 127 * clamp(gx, -1, 1); px[q * 4 + 3] = 127.5 + 127 * clamp(gz, -1, 1); }
        const t = new T.DataTexture(px, nx, nz, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; tex.push(t); await rest(); }
    for (const px of [await ripples(256, rest), await suds(256, rest)]) { const t = new T.DataTexture(px, 256, 256, T.RGBAFormat); t.wrapS = t.wrapT = 1000; t.magFilter = T.LinearFilter; t.minFilter = 1008; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; tex.push(t); }   // 1000: it tiles; 1008: smaller copies for far away

    const val = (v, d) => (v && v.value ? v : { value: new T.Color(...(v || d)) }), sky = o.sky || {}, u = {
        ...A, turn: { value: [1, 0, 0, 1] }, sunL: { value: new T.Vector3(0, 1, 0) }, lampL: { value: A.lampP.value.map(() => new T.Vector3()) }, eye: { value: new T.Vector3() },
        low: sky.low ? val(sky.low) : A.fogC || val(null, [0, 0, 0]), high: val(sky.high, [0.03, 0.07, 0.2]), glow: val(sky.glow, [0.9, 0.5, 0.25]), cloud: val(sky.cloud, [0.4, 0.3, 0.42]), deep: val(o.deep, o.air ? [0.02, 0.21, 0.28] : [0.006, 0.042, 0.09]), shal: val(o.shallow, [0.06, 0.4, 0.38]), deck: val(o.deck, [0.2, 0.1, 0.05]),
        tm: { value: 0 }, over: { value: over }, o1: { value: [0, 0] }, o2: { value: [0, 0] }, o3: { value: [0, 0] }, o4: { value: [0, 0] }, sB: { value: [B[0], B[1], 1 / (B[2] - B[0]), 1 / (B[3] - B[1])] }, nB: { value: [C[0], C[1], 1 / (C[2] - C[0]), 1 / (C[3] - C[1])] }, sT: { value: tex[0] }, nT: { value: tex[1] }, rT: { value: tex[2] }, fT: { value: tex[3] } };
    const art = Object.assign({ sand: [0.55, 0.4, 0.25], leaf: [0.05, 0.22, 0.1], rock: [0.07, 0.09, 0.17], lamps: A.lampP.value.length }, o); art.towers = (o.towers || []).map((w) => Object.assign({ lampY: w.top - 40 }, w));
    const mats = [], mat = (k) => mats[k] || (mats[k] = new T.ShaderMaterial({ uniforms: u, vertexShader: vert(!!o.air), fragmentShader: frag(k, art), transparent: true, premultipliedAlpha: true, depthWrite: false }));
    const SHEETS = [[24, 5, 58], [24, 3, 38], [18, 2, 24]], geos = [], geoOf = (k) => geos[k] || (geos[k] = sheetOf(T, ...SHEETS[k]));
    let level = clamp(o.tier || 0, 0, 2), lean = 0, now = 0;
    const x = new T.Mesh(geoOf(level), mat(level)); x.position.y = o.y; x.frustumCulled = false; x.renderOrder = -5;
    const inv = new T.Matrix4(), v = new T.Vector3(), corner = [0, 1, 2, 3].map(() => new T.Vector3());
    /** Just before it is drawn: where the eye, the sun and the lamps are on the water's own map, and which slices of the sheet the picture can hold. */
    x.onBeforeRender = (ren, scene, cam) => {
        inv.copy(x.matrixWorld).invert(); u.eye.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv); u.sunL.value.copy(A.sunD.value).transformDirection(inv); { const e = x.matrixWorld.elements, v4 = u.turn.value; v4[0] = e[0]; v4[1] = e[2]; v4[2] = e[8]; v4[3] = e[10]; } A.lampP.value.forEach((p, i) => u.lampL.value[i].copy(p).applyMatrix4(inv));
        const g = x.geometry, { slices, run } = g.userData; let from = 0, many = slices, a0 = 0, lo = 0, hi = 0, wide = false;
        v.set(0, 0, -1).transformDirection(cam.matrixWorld).transformDirection(inv); const pitch = v.y; a0 = Math.atan2(v.z, v.x);
        corner.forEach((c, i) => { c.set(i & 1 ? 1 : -1, i & 2 ? 1 : -1, 0.5).applyMatrix4(cam.projectionMatrixInverse); const y0 = c.y / -c.z; if (Math.atan(y0) + Math.asin(pitch) < -1.36) wide = true; c.transformDirection(cam.matrixWorld).transformDirection(inv); const a = Math.atan2(c.z, c.x) - a0, b = Math.atan2(Math.sin(a), Math.cos(a)); lo = Math.min(lo, b); hi = Math.max(hi, b); });
        if (!wide && hi - lo < 4.6) { const s = TAU / slices, a = Math.floor((a0 + lo - 0.05) / s), b = Math.ceil((a0 + hi + 0.05) / s); many = Math.min(slices, b - a); from = ((a % slices) + slices) % slices; }
        g.setDrawRange(from * run, many * run); x.material.uniformsNeedUpdate = true;
    };
    const wrap = (a, k, s) => { u[a].value[0] = (now * k) % 1; u[a].value[1] = (now * s) % 1; }, set = () => { const g = geoOf(Math.min(2, level + lean)); if (x.geometry !== g) x.geometry = g; const m = mat(level); if (x.material !== m) x.material = m; };
    const at = (px, pz) => { const k = 0.12 + 0.88 * smooth(0, 170, look(px, pz)); let y = 0, sx = 0, sz = 0; for (const w of SWELL) { const s = w.k * (px * w.x + pz * w.z) - now * w.w + w.p; y += k * w.a * Math.sin(s); const c = k * w.a * w.k * Math.cos(s); sx += c * w.x; sz += c * w.z; } return [y, sx, sz]; };
    return {
        x, u,
        /** t: the seconds on the clock. */
        tick(dt, t, P, see) { now = calm ? 7.3 : t; u.tm.value = now % 6000; wrap("o1", -0.011, 0.006); wrap("o2", 0.024, -0.02); wrap("o3", -0.05, -0.062); wrap("o4", 0.008, 0.011); const l = see && see.here === false ? 1 : 0; if (l !== lean) { lean = l; set(); } },
        /** 0 high, 1 medium, 2 low. */
        tier(k) { level = clamp(k | 0, 0, 2); set(); },
        lift: (px, pz) => o.y + at(px, pz)[0], tilt: (px, pz) => at(px, pz).slice(1), shore: look,
        info: () => ({ tier: level, triangles: x.geometry.drawRange.count === Infinity ? 0 : x.geometry.drawRange.count / 3, shores: shore.length / 4, posts: small.length / 4, close: C.map(Math.round), pictures: tex.length }),
        end() { geos.forEach((g) => g && g.dispose()); mats.forEach((m) => m && m.dispose()); tex.forEach((t) => t.dispose()); },
    };
}
