/* ==========================================
   Anchor Board — the Arcade's own island (Dec 23 2026, QUEUE 355). Eddie: "when you look back at the arcade, it's not floating above water ... maybe when you're
   looking back at the arcade, you can almost maybe see an extra building that would be the wardrobe. Like, make it make sense". So the hall stands on land, as the
   building it is inside: as long and as tall, its high windows where the hall's are (the lighthouse is seen through them from inside, js/hallView.js), its two tall
   windows at the far end where the leaderboard's are, and the Wardrobe beside it, lower and set back, behind the hall's double doors, where it really is.
   A beach goes round it with the surf coming in, palms and round trees move in the wind, and a paved square in front of the door leads to the landing.

   Shapes only, on the lighthouse's own map (js/coastMap.js): js/coast3d.js draws them, with My Path's own light (js/path3d.js), so it is all one place.
   island(seed) -> { land, trees, flags, glow, solid, lights, shines }. building(K, o) adds the two buildings. windy(T, A, how): the material that bends
   trees and flags in the wind (GPU Gems 3, ch. 16, "Vegetation Procedural Animation and Shading in Crysis": a bend that grows with height, a few slow waves added
   together for gusts, a quick small flutter at the tips). surf(T, A): the foam where the water meets the beach.
========================================== */
import * as G from "./shape3d.js?v=2";
import { flat } from "./hallKit.js?v=4";
import { portal, HALF, HIGH } from "./hallDoors.js?v=3";
import { slab, bulb } from "./hallShapes.js?v=3";
import { landD, heightAt, ISLE, PLAZA, PIER, HALLBOX, WARDBOX, LONG, BY } from "./coastMap.js?v=5";
import { SEA } from "./pathIsles.js?v=3";
import { stop } from "./hallStops.js?v=5";
import { RIB, HIGH_WINS, HIGH_WIN } from "./hallWins.js?v=1";
import { LAMPS } from "./path3d.js?v=3";
const { rgb, tint, light, dark, mul, tube, lathe, ell, ring, surf, place, turned, WORLD, TAU, D2R, smooth, clamp, mixN, lerp } = G;
const SAND = rgb("#E2C79A"), WET = rgb("#B09372"), GRASS = rgb("#4FA35B"), LUSH = rgb("#3E9E62"), ROCK = rgb("#6E7FA8"), STONE = rgb("#8D9CC0"), WOOD = rgb("#9A6B45"), GOLD = rgb("#F2B33D"), CREAM = rgb("#FFF1CF"), WARM = rgb("#FFC766"), LEAF = rgb("#4DB36E"), LEAF2 = rgb("#2F8D63"), PALM = rgb("#3FA66A"), PLUM = rgb("#A98BFF"), NAVY = rgb("#16306E");
/** The same numbers every time. */
const dice = (s) => { let r = s; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
/** The hall's pillars outside, where its ribs are inside, and its high windows, where they are inside (js/hallStops.js RIB, HIGH_WINS), on this map: x along the front. */
const RIBS = RIB.map((z) => z - stop("coast").z), PANES = HIGH_WINS.map(([a, b]) => [a - stop("coast").z, b - stop("coast").z]), PANE_Y = [HIGH_WIN.y0, HIGH_WIN.y1];

/* ---------- wind ---------- */
const PLACED = "vec3 N=normal;vec4 w=modelMatrix*P;vec4 e=viewMatrix*w;gl_Position=projectionMatrix*e;", HAZE = "f=clamp((-e.z-fogA)/(fogB-fogA),0.,1.);f=f*f*(3.-2.*f);";
/**
 * Matte, lit like My Path's ground (js/path3d.js lands), but bent by the wind. how: "tree" (the higher, the more it bends) or "flag" (the further from its rope, the more:
 * the picture place's v says how far). u.wt is the time (left at 0 with less motion), u.wd the way the wind blows on this map.
 */
export function windy(T, A, how) {
    const u = Object.assign({ wt: { value: 0 }, wd: { value: [0.8, 0.6] } }, A), flag = how === "flag";
    const bend = flag
        ? "float h=uv.y;float s=sin(wt*5.1+dot(P.xz,vec2(.05,.04)))*.6+sin(wt*8.3+P.x*.09)*.3;P.xz+=wd*(10.*h+s*9.*h);P.y+=sin(wt*6.+P.z*.08)*3.*h;"
        : "float h=max(0.,P.y-6.)/150.;float b=h*h;float ph=dot(P.xz,vec2(.0041,.0033));float s=sin(wt*.9+ph)*.5+sin(wt*1.9+ph*1.7)*.25+sin(wt*.31+ph*.5)*.55;float fl=sin(wt*6.5+dot(P.xyz,vec3(.11,.13,.09)))*h;P.xz+=wd*(s*b*15.+b*6.)+vec2(fl*1.6,fl*1.1);";
    return new T.ShaderMaterial({ uniforms: u, side: flag ? T.DoubleSide : 0, vertexShader: `attribute vec3 color;uniform vec3 sunD,sunC,skyC,lowC;uniform vec3 lampP[${LAMPS}];uniform float lampK[${LAMPS}];uniform float fogA,fogB,wt;uniform vec2 wd;varying vec3 c;varying float f;
void main(){vec4 P=vec4(position,1.);${bend}${PLACED}vec3 n=normalize(mat3(modelMatrix)*N);${flag ? "n*=gl_FrontFacing?1.:1.;" : ""}vec3 l=mix(lowC,skyC,n.y*.5+.5)+sunC*max(${flag ? ".35" : "0."},dot(n,sunD));
for(int i=0;i<${LAMPS};i++){vec3 d=lampP[i]-w.xyz;float r=length(d);l+=vec3(1.,.62,.26)*lampK[i]*(.35+.65*max(0.,dot(n,d/r)))/(1.+r*r*.00009);}
c=color*l;${HAZE}}`.replace("n*=gl_FrontFacing?1.:1.;", ""), fragmentShader: "varying vec3 c;varying float f;uniform vec3 fogC;void main(){gl_FragColor=vec4(mix(c,fogC,f),1.);\n#include <colorspace_fragment>\n}" });
}

/* ---------- the surf ---------- */
/** Foam on the water round the island: a line where it meets the beach, and lines that roll in to it. One sheet just over the water, which the beach hides. */
export function surfOf(T, A) {
    const x0 = ISLE.x - ISLE.hx - 260, x1 = ISLE.x + ISLE.hx + 260, z0 = ISLE.z - ISLE.hz - 260, z1 = -1050, nu = 52, nv = 34, P = [], D = [], Ix = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const x = mixN(x0, x1, i / nu), z = mixN(z0, z1, j / nv); P.push(x, SEA + 0.8, z); D.push(landD(x, z)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if ([a, b, c, d].every((k) => D[k] > 170 || D[k] < -30)) continue; Ix.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("d", new T.Float32BufferAttribute(D, 1)); g.setIndex(Ix);
    const m = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, fogA: A.fogA, fogB: A.fogB, fogC: A.fogC }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
        vertexShader: "attribute float d;varying float q;varying vec2 p;varying float f;uniform float fogA,fogB;void main(){q=d;p=position.xz;vec4 e=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*e;f=clamp((-e.z-fogA)/(fogB-fogA),0.,1.);}",
        fragmentShader: `varying float q;varying vec2 p;varying float f;uniform float t;
float h(vec2 i){return fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 x){vec2 i=floor(x),u=fract(x);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),u.x),u.y);}
void main(){float big=ns(p*.013+vec2(t*.05,0.)),fine=ns(p*.075+vec2(0.,t*.22))*.65+ns(p*.19-vec2(t*.3,0.))*.35;
float reach=22.+9.*sin(t*.8+big*6.);float wash=smoothstep(4.,12.,q)*smoothstep(reach+12.,reach-10.,q)*(.35+.65*smoothstep(.3,.62,fine));
float r=q*.0145+t*.15+big*.9,w=fract(r),far=1.-smoothstep(.12,.45,fwidth(r));
float crest=smoothstep(0.,.05,w)*pow(1.-w,5.)*smoothstep(150.,55.,q)*smoothstep(16.,34.,q)*smoothstep(.3,.6,big+.12)*far;
float roll=crest*(.25+.75*smoothstep(.42-.3*(1.-w),.72,fine));
float a=(wash*.7+roll*.8)*(1.-f);if(a<.01)discard;gl_FragColor=vec4(vec3(.82,.92,1.)*a,1.);
#include <colorspace_fragment>
}` }), x = new T.Mesh(g, m); x.frustumCulled = false; x.renderOrder = -3;
    return { x, tick(t) { m.uniforms.t.value = t; }, end() { g.dispose(); m.dispose(); } };
}

/* ---------- plants ---------- */
/** A palm: a leaning ringed trunk and drooping fronds. */
function palm(x, z, h, lean, rnd) {
    const out = [], top = [x + Math.sin(lean) * h * 0.22, h, z + Math.cos(lean) * h * 0.22], path = [[x, -4, z], [x + (top[0] - x) * 0.25, h * 0.4, z + (top[2] - z) * 0.25], [x + (top[0] - x) * 0.7, h * 0.78, z + (top[2] - z) * 0.7], top];
    out.push(tube(path, (t) => h * (0.06 - 0.025 * t), (u, v) => dark(tint(WOOD, SAND, 0.35), 0.7 + 0.3 * Math.abs(Math.sin(v * 22))), { nu: 6, nv: 6, caps: false }));
    const n = 7, a0 = rnd() * TAU;
    for (let i = 0; i < n; i++) {
        const a = a0 + (i * TAU) / n + rnd() * 0.3, L = h * (0.5 + rnd() * 0.12), droop = 0.55 + rnd() * 0.25, c = tint(PALM, LEAF2, rnd() * 0.5), dx = Math.sin(a), dz = Math.cos(a);
        const at = (u, v) => { const s = u * L, y = top[1] + 6 + s * 0.42 - (s * s * droop) / L, w = (v - 0.5) * L * 0.36 * Math.sin(Math.PI * Math.min(1, u * 1.15)); return [top[0] + dx * s + dz * w, y - Math.abs(v - 0.5) * 6, top[2] + dz * s - dx * w]; }, col = (u, v) => tint(dark(c, 0.6), light(c, 0.12), u * 0.6 + 0.4 * (1 - Math.abs(v - 0.5) * 2));
        out.push(surf(4, 1, at, col, { round: false, flip: false, keep: "all" }), surf(4, 1, at, col, { round: false, flip: true, keep: "all" }));
    }
    out.push(ell([top[0], top[1] + 2, top[2]], [7, 6, 7], dark(WOOD, 0.6), { nu: 8, nv: 5 }));
    for (let i = 0; i < 3; i++) { const a = a0 + i * 2.1; out.push(ell([top[0] + 6 * Math.sin(a), top[1] - 6, top[2] + 6 * Math.cos(a)], [4.4, 4.4, 4.4], dark(rgb("#7A5530"), 0.8), { nu: 7, nv: 5 })); }
    return out;
}
/** A round toy tree, its leaves shaded from below (js/pathIsles.js's own kind). */
function round(x, z, h, c) {
    const r = h * 0.33, ball = (y, k, q, ox = 0, oz = 0) => ell([x + ox, y, z + oz], [r * k, r * k * 0.92, r * k], (u, v) => tint(dark(q, 0.5), light(q, 0.1), smooth(v)), { nu: 8, nv: 5 });
    return [tube([[x, -2, z], [x + 1, h * 0.3, z], [x, h * 0.55, z]], (t) => h * (0.05 - 0.02 * t), dark(WOOD, 0.8), { nu: 6, nv: 3, caps: false }), ball(h * 0.62, 1, c), ball(h * 0.9, 0.68, light(c, 0.05)), ball(h * 0.66, 0.6, dark(c, 0.92), r * 0.7, -r * 0.2)];
}
const pine = (x, z, h, c = LEAF2) => [tube([[x, -2, z], [x, h * 0.3, z]], h * 0.045, dark(WOOD, 0.75), { nu: 6, nv: 1, caps: false }), ...[0, 1, 2].map((i) => lathe([x, h * (0.18 + 0.24 * i), z], [[h * (0.27 - 0.06 * i), 0], [h * (0.2 - 0.05 * i), h * 0.06], [0, h * 0.36]], (u, v) => tint(dark(c, 0.5), light(c, 0.12 + 0.05 * i), v), { nu: 10 }))];
/** A beach rock: a lump with dents, dark and wet at the foot, pale on top. */
const rock = (x, y, z, r, rnd) => { const a = rnd() * TAU, k = 0.7 + 0.4 * rnd(), c = tint(STONE, SAND, 0.12 + 0.3 * rnd()), dent = (d) => 1 + 0.13 * Math.sin(d[0] * 4.1 + a * 3) + 0.12 * Math.sin(d[2] * 5.3 + a * 7) + 0.08 * Math.sin(d[1] * 6 + d[0] * 3 + a); return ell([x, y + r * 0.3, z], [r, r * 0.74, r * k], (u, v, p) => mul(tint(dark(c, 0.42), light(c, 0.1), smooth(v * 1.15 - 0.1)), 0.93 + 0.12 * Math.sin(p[0] * 0.5 + p[2] * 0.7)), { nu: 9, nv: 6, F: turned(WORLD, [8, a / D2R, 6]), warp: (d, q) => { const m = dent(d); return [q[0] * m, d[1] > 0.7 ? q[1] * 0.9 : q[1] * m, q[2] * m]; } }); };
/** A clipped bush: a few round heads pushed together, dark underneath, light where the sky gets to it. */
const bush = (x, y, z, r, rnd) => { const a0 = rnd() * TAU, c = tint(rgb("#46C468"), LEAF2, 0.55 * rnd()); return [0, 1, 2].map((i) => { const a = a0 + i * 2.2, q = i ? 0.68 + 0.12 * rnd() : 1, o = i ? r * 0.78 : 0; return ell([x + o * Math.sin(a), y + r * 0.62 * q, z + o * Math.cos(a)], [r * q, r * 0.86 * q, r * q], (u, v, p) => mul(tint(dark(c, 0.45), c, smooth(v)), 0.96 + 0.16 * Math.abs(Math.sin(p[0] * 0.9 + p[1] * 0.7) * Math.sin(p[2] * 0.8 + p[1]))), { nu: 7, nv: 5 }); }); };
const tuft = (x, y, z, rnd, c) => [0, 1, 2].map((i) => { const a = rnd() * TAU, h = 12 + rnd() * 9; return tube([[x + 3 * Math.sin(i * 2.1), y - 1, z + 3 * Math.cos(i * 2.1)], [x + 6 * Math.sin(a), y + h, z + 6 * Math.cos(a)]], (t) => 1.8 * (1 - t) + 0.3, dark(c, 0.9), { nu: 4, nv: 1, caps: false }); });
const FLOWERS = ["#FF8FB8", "#FFD166", "#B79BFF", "#FF9B6A", "#FFFFFF"].map(rgb);
const bloom = (x, z, c, rnd) => { const h = 12 + rnd() * 8; return [tube([[x, -1, z], [x + 1.5, h, z]], 0.8, LEAF2, { nu: 4, nv: 1, caps: false }), ell([x + 1.5, h + 1.5, z], [4.6, 2.6, 4.6], c, { nu: 6, nv: 4 }), ell([x + 1.5, h + 3.4, z], [1.8, 1.5, 1.8], GOLD, { nu: 4, nv: 3 })]; };

/** Inside one of the buildings, or too close to it (pad). */
const under = (x, z, pad) => [HALLBOX, WARDBOX].some(([X, Z]) => x > X[0] - pad && x < X[1] + pad && z > Z[0] - pad && z < Z[1] + pad);
/** On the square, or the way from it to the landing. */
const onSquare = (x, z, pad) => Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 30 + pad || Math.hypot(x - PIER.x, z - PIER.z) < PIER.r + pad;

/* ---------- the island ---------- */
/** How far either side of the door the island can be seen through it from inside the hall. Beyond that, and behind the hall's front, island() hands the shapes back on their own (side). */
export const SIDE = 240;
/** bare: the ground without its plants, for when js/outsidePlants.js grows real ones on the same spots. Everything else falls just where it did. */
export function island(seed = 11, bare = false) {
    const keep = (g) => (bare ? [] : g), rnd = dice(seed), land = [], trees = [], glow = [], flags = [], solid = [], lights = [], shines = [], x0 = ISLE.x - ISLE.hx - 150, x1 = ISLE.x + ISLE.hx + 150, z0 = ISLE.z - ISLE.hz - 150, z1 = -1120;
    // the ground: grass on top, a beach round it, wet sand at the water, rock under it
    const piece = (a, b, nu, za = z0, zb = z1, nv = 46) => surf(nu, nv, (u, v) => { const x = mixN(a, b, u), z = mixN(za, zb, v), d = landD(x, z), y = Math.max(-150, heightAt(d)) + (d < -120 ? 1.6 * Math.sin(x * 0.03) * Math.sin(z * 0.027) : 0); return [x, Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 10 ? Math.min(y, -5) : y, z]; },
        (u, v, p) => { const d = landD(p[0], p[2]), n = 0.92 + 0.1 * Math.sin(p[0] * 0.071 + p[2] * 0.05) * Math.sin(p[2] * 0.09 - p[0] * 0.02); const top = tint(GRASS, LUSH, 0.5 + 0.5 * Math.sin(p[0] * 0.013 + p[2] * 0.011)); return mul(d < -130 ? top : d < -96 ? lerp(top, SAND, smooth((d + 130) / 34)) : d < 2 ? SAND : d < 22 ? lerp(SAND, WET, smooth((d - 2) / 20)) : d < 60 ? lerp(WET, dark(ROCK, 0.6), smooth((d - 22) / 38)) : dark(ROCK, 0.5), n); }, { round: false, flip: true });
    land.push(piece(x0, -SIDE, 26), piece(-SIDE, SIDE, 18, z0, -LONG - 30, 33), piece(-SIDE, SIDE, 18, -LONG - 30, z1, 13), piece(SIDE, x1, 24));   // in pieces, so the two ends and the back can rest while the hall looks out through the door
    // the square in front of the door: rings of paving stones, a compass of gold in the middle, and a low wall of planters round it with a way out to the landing
    {
        const P = PLAZA, R = P.r + 10, stone = tint(STONE, CREAM, 0.42), grout = tint(dark(stone, 0.55), LUSH, 0.45), f = flat(), polar = (a, r, y) => [P.x + r * Math.sin(a), y, P.z + r * Math.cos(a)];
        land.push(lathe([P.x, 0, P.z], [[R, -26], [R, -0.6], [0, -0.6]], grout, { nu: 48 }));
        for (let r = 40, k = 0; r < R - 4; r += 30, k++) {   // rows of paving stones, each its own shade, with moss in the joints between them; none under the hall
            const n = Math.round((TAU * (r + 15)) / 40), r1 = Math.min(R - 1, r + 28.4), pad = 0.8 / (r + 15);
            for (let i = 0; i < n; i++) { const a0 = ((i + (k % 2) / 2) * TAU) / n + pad, a1 = ((i + 1 + (k % 2) / 2) * TAU) / n - pad; if (P.z + r1 * Math.cos((a0 + a1) / 2) < -LONG + 2) continue; const c = mul(tint(stone, rnd() > 0.7 ? SAND : STONE, 0.35 * rnd()), 0.84 + 0.26 * rnd()); f.quad(polar(a0, r, 0.6), polar(a1, r, 0.6), polar(a1, r1, 0.6), polar(a0, r1, 0.6), [mul(c, 0.94), mul(c, 0.94), c, c], { out: [0, 1, 0] }); }
        }
        // set in the stones outside the door: a gold compass on a round of navy, pointing out along the way
        const cz = -LONG + 80, star = flat(); land.push(f.done(), lathe([0, 0, cz], [[0, 1.3], [58, 1.3], [58, 0]].reverse(), tint(NAVY, STONE, 0.18), { nu: 40 }), ring([0, 1.4, cz], WORLD, 58, 1.8, GOLD, { nu: 5, nv: 40 }));
        for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8, l = i % 2 ? 30 : 52, p = (b, d) => [d * Math.sin(b), 2, cz + d * Math.cos(b)], tip = p(a, l), mid = [0, 2, cz]; for (const q of [1, -1]) star.quad(mid, p(a + (q * TAU) / 16, 11), tip, tip, q > 0 ? light(GOLD, 0.18) : dark(GOLD, 0.62), { out: [0, 1, 0] }); } land.push(star.done());
        // a low wall round the square, planted along the top, with a stone post at each side of the way out
        const toPier = Math.atan2(PIER.x - P.x, PIER.z - P.z), gap = 0.36, wallR = P.r + 22, low = tint(STONE, CREAM, 0.2), N = 36, wall = flat(), top = light(low, 0.16), soil = dark(LUSH, 0.7);
        for (let i = 0; i < N; i++) {
            const a0 = toPier + gap + ((TAU - 2 * gap) * i) / N, a1 = toPier + gap + ((TAU - 2 * gap) * (i + 1)) / N, m = (a0 + a1) / 2, [ax, , az] = polar(m, wallR, 0); if (az < -LONG + 8) continue;
            const face = (r, y0, y1, c0, c1, k) => wall.quad(polar(a0, r, y0), polar(a1, r, y0), polar(a1, r, y1), polar(a0, r, y1), [c0, c0, c1, c1], { out: [k * Math.sin(m), 0, k * Math.cos(m)] }), flatOn = (r0, r1, y, c) => wall.quad(polar(a0, r0, y), polar(a1, r0, y), polar(a1, r1, y), polar(a0, r1, y), c, { out: [0, 1, 0] });
            face(wallR - 12, -6, 15, dark(low, 0.55), low, -1); face(wallR + 12, -26, 15, dark(low, 0.45), dark(low, 0.85), 1);
            for (const s of [1, -1]) { const e = wallR + s * 13.5, q = wallR + s * 7; face(e, 14.5, 19, dark(top, 0.8), top, s); flatOn(Math.min(e, q), Math.max(e, q), 19, top); } flatOn(wallR - 7, wallR + 7, 18, soil);
            if (i % 3 === 0) land.push(...keep(bush(ax, 17, az, 12.5, rnd))); else land.push(...keep([-0.3, 0.3].flatMap((q) => { const [bx, , bz] = polar(m + q * (a1 - a0), wallR + 4 * (rnd() - 0.5), 0); return bloom(bx, bz, FLOWERS[Math.floor(rnd() * 5)], rnd).map((g) => place(g, [0, 17, 0])); }).slice(0, i % 3 === 1 ? 6 : 3)));
        }
        for (const s of [1, -1]) { const [x, , z] = polar(toPier + s * (gap - 0.02), wallR, 0); wall.box(x - 16, -30, z - 16, x + 16, 30, z + 16, [dark(low, 0.55), low]); wall.box(x - 19, 30, z - 19, x + 19, 35, z + 19, [dark(top, 0.8), top]); land.push(lathe([x, 35, z], [[8, 0], [8, 2], [4, 4], [4, 6]], dark(low, 0.75), { nu: 12 }), ell([x, 49, z], [9, 9, 9], (u, v) => tint(dark(low, 0.6), top, smooth(v)), { nu: 14, nv: 9 })); solid.push([x, z, 20]); }
        land.push(wall.done());
        // lamp posts on the square, two on each side of the way out
        for (const a of [-1.2, -0.55, 0.55, 1.2].map((k) => toPier + k)) { const x = P.x + (P.r - 26) * Math.sin(a), z = P.z + (P.r - 26) * Math.cos(a); if (z < -LONG + 40) continue; land.push(tube([[x, 0, z], [x, 128, z]], (t) => 4.6 - 1.6 * t, rgb("#243A6E"), { nu: 8, nv: 2 }), lathe([x, 0, z], [[12, 0], [12, 6], [7, 12], [5, 20]], rgb("#243A6E"), { nu: 14 }), lathe([x, 126, z], [[0, 0], [10, 2], [11, 5], [9, 6], [0, 6]], GOLD, { nu: 14 }), lathe([x, 148, z], [[0, 0.5], [12, 0], [10, 4], [2, 11], [0, 15]], GOLD, { nu: 14 })); glow.push(ell([x, 139, z], [8, 11, 8], light(GOLD, 0.5), { nu: 14, nv: 9 })); shines.push([x, 139, z, 90, mul(WARM, 0.5), 17]); lights.push([x, 139, z, 0.55]); solid.push([x, z, 9]); }
    }
    // rocks along the beach, more where the waves come in
    for (let i = 0, k = 0; i < 46 && k < 900; k++) { const x = mixN(x0, x1, rnd()), z = mixN(z0, z1, rnd()), d = landD(x, z); if (d < -40 || d > 34 || onSquare(x, z, 40)) continue; const r = 9 + rnd() * 16 + (d > 10 ? 6 : 0); land.push(rock(x, heightAt(d) - r * 0.2, z, r, rnd)); i++; }
    // trees: palms near the beach, round trees and pines further in; never on the square, the way to the landing or a building
    const planted = [], free = (x, z, r) => planted.every(([a, b, q]) => Math.hypot(x - a, z - b) > q + r);
    const plant = (n, lo, hi, pad, make) => { for (let i = 0, k = 0; i < n && k < 1500; k++) { const x = mixN(x0, x1, rnd()), z = mixN(z0, z1, rnd()), d = landD(x, z); if (d < lo || d > hi || under(x, z, pad) || onSquare(x, z, pad) || !free(x, z, pad) || (pad > 20 && x > 150 && x < 640 && z > -LONG - 90)) continue; make(x, z, d); i++; } };
    plant(20, -190, -88, 36, (x, z) => { const h = 150 + rnd() * 60; trees.push(...keep(palm(x, z, h, Math.atan2(x - ISLE.x, z - ISLE.z) + (rnd() - 0.5), rnd))); planted.push([x, z, 34]); solid.push([x, z, 10]); });
    plant(26, -600, -150, 40, (x, z) => { const h = 90 + rnd() * 60; trees.push(...keep(rnd() > 0.62 ? pine(x, z, h * 1.2) : round(x, z, h, rnd() > 0.5 ? LEAF : LEAF2))); planted.push([x, z, 40]); solid.push([x, z, 14]); });
    plant(40, -600, -100, 6, (x, z) => land.push(...keep(tuft(x, 0, z, rnd, LEAF))));
    plant(60, -600, -110, 8, (x, z) => land.push(...keep(bloom(x, z, FLOWERS[Math.floor(rnd() * FLOWERS.length)], rnd))));
    // a flagpole on each side of the door, flying the hall's colors, clear of the Wardrobe's sign and of the picture in the hall's windows (js/hallWins.js VIEW)
    for (const s of [1, -1]) { const x = s > 0 ? 146 : -352, z = -LONG + 34; land.push(tube([[x, 0, z], [x, 260, z]], (t) => 3.6 - 1.4 * t, rgb("#F4F7FB"), { nu: 7, nv: 1 }), ell([x, 263, z], [5, 5, 5], GOLD, { nu: 8, nv: 6 }), lathe([x, 0, z], [[16, 0], [16, 8], [8, 12]], STONE, { nu: 10 })); solid.push([x, z, 10]); const f = flat(), NV = rgb("#0E2A66"), BAND = [[250, 232, s > 0 ? NV : GOLD], [232, 214, s > 0 ? GOLD : NV], [214, 196, s > 0 ? NV : GOLD]]; for (let i = 0; i < 6; i++) for (const [y0, y1, c] of BAND) { const u0 = i / 6, u1 = (i + 1) / 6, at = (u, y) => [x + 4 + u * 92, y, z]; f.quad(at(u0, y1), at(u1, y1), at(u1, y0), at(u0, y0), tint(c, CREAM, 0.06), { out: [0, 0, 1], uv: { u0: 0, u1: 0, v0: u0, v1: u1 } }); } const g = f.done(); for (let i = 0; i < g.t.length; i += 2) { g.t[i + 1] = (g.p[(i / 2) * 3] - x - 4) / 92; } flags.push(g); }   // three stripes, navy and gold
    const mid = (g) => { let t = 0, d = 0; for (let i = 0; i < g.p.length; i += 3) { t += g.p[i]; d += g.p[i + 2]; } const n = g.p.length / 3; return Math.abs(t / n) > SIDE || d / n < -LONG; }, split = (a) => [a.filter((g) => !mid(g)), a.filter(mid)];
    const [l0, l1] = split(land), [t0, t1] = split(trees);
    return { land: l0, trees: t0, side: { land: l1, trees: t1 }, flags, glow, solid, lights, shines };
}

/* ---------- the buildings ---------- */
/**
 * The hall and the Wardrobe from outside. K: js/hallKit.js stand() at the hall's door (0, 0, -LONG), facing the water: x along the front, z out from it (into the hall is -z).
 * o: { C (the hall's colors), uv: { sign, ward, shop } (on the picture sheet), shines, lights, solid } -> nothing: it all goes into K.
 */
export function building(K0, o) {
    const K = Object.assign({}, K0, { put: (k, ...q) => (q.length > 1 && q.every((s) => s && (s.p || s.done)) ? q.forEach((s) => K0.put(k, s)) : K0.put(k, ...q)) });   // several shapes at once, or one with a place to go
    const { C } = o, f = flat(), wall = tint(C.nv, C.bl, 0.55), deep = tint(C.nv, C.bl, 0.2), trim = tint(C.bl, C.lt, 0.35), H = 322, X0 = HALLBOX[0][0] - 16, X1 = HALLBOX[0][1] + 16, back = HALLBOX[1][0] + LONG - 16, rnd = dice(5);
    const boards = (x0, x1, y0, y1, c, at, out, skip) => { for (let y = y0; y < y1; y += 17.47) { const yy = Math.min(y1, y + 17.47); let a = x0; const cuts = skip ? skip(y, yy) : []; for (const [s0, s1] of [...cuts, [x1, x1]]) { if (s0 > a) { const k = 0.86 + 0.28 * rnd(), q = mul(c, k); f.quad(at(a, y), at(s0, y), at(s0, yy), at(a, yy), [dark(q, 0.62), dark(q, 0.62), q, q], { out }); } a = Math.max(a, s1); } } };
    // the front, facing the water: the doorway and the high windows are left open
    boards(X0, X1, 0, H, wall, (x, y) => [x, y, 0], [0, 0, 1], (y0, y1) => [...(y0 < HIGH ? [[-HALF, HALF]] : []), ...(y1 > PANE_Y[0] && y0 < PANE_Y[1] ? PANES : [])].sort((p, q) => p[0] - q[0]));
    // the far end, where the leaderboard is inside: its two tall windows (js/hallPlace.js, the north wall)
    const tall = [[180, 303], [-303, -180]].map(([a, b]) => [-324 - b, -324 - a]);   // hall x to this map's z, from the door's wall
    boards(back, 0, 0, H, dark(wall, 0.92), (z, y) => [X0, y, z], [-1, 0, 0], (y0, y1) => (y1 > 21 && y0 < 250 ? tall.slice().sort((p, q) => p[0] - q[0]) : []));
    boards(back, 0, 0, H, dark(wall, 0.85), (z, y) => [X1, y, z], [1, 0, 0]);
    boards(X0, X1, 0, H, dark(wall, 0.8), (x, y) => [x, y, back], [0, 0, -1]);
    // windows: warm light from inside, frames and bars
    const glass = (pts, out, y0, y1) => K.put("glow", (() => { const g = flat(); g.quad(...pts, [tint(rgb("#FFB25E"), rgb("#FFE6B0"), 0.2), tint(rgb("#FFB25E"), rgb("#FFE6B0"), 0.2), rgb("#FFE9BC"), rgb("#FFE9BC")], { out }); return g.done(); })());
    for (const [a, b] of PANES) { const [y0, y1] = PANE_Y; glass([[a, y0, -6], [b, y0, -6], [b, y1, -6], [a, y1, -6]], [0, 0, 1]); f.box(a - 5, y0 - 7, -6, b + 5, y0, 7, [deep, trim]); f.box(a - 5, y1, -6, b + 5, y1 + 6, 6, trim); for (const x of [a, b]) f.box(x - 5, y0, -6, x, y1, 5, dark(trim, 0.8)); const n = Math.max(2, Math.round((b - a) / 44)); for (let i = 1; i < n; i++) { const x = a + ((b - a) * i) / n; f.box(x - 1.6, y0, -6, x + 1.6, y1, -2, dark(deep, 0.6)); } f.box(a, mixN(y0, y1, 0.5) - 1.4, -6, b, mixN(y0, y1, 0.5) + 1.4, -2, dark(deep, 0.6)); o.shines.push([(a + b) / 2, (y0 + y1) / 2, 14 - LONG, Math.min(150, b - a), mul(WARM, 0.12)]); }
    for (const [a, b] of tall) { const lo = Math.min(a, b), hi = Math.max(a, b); glass([[X0 - 0.01 + 6, 21, lo], [X0 + 6, 21, hi], [X0 + 6, 250, hi], [X0 + 6, 250, lo]], [-1, 0, 0]); f.box(X0 - 7, 14, lo - 6, X0 + 6, 21, hi + 6, [deep, trim]); f.box(X0 - 6, 250, lo - 6, X0 + 6, 257, hi + 6, trim); for (const z of [lo, hi, (lo + hi) / 2]) f.box(X0 - 5, 21, z - 2.4, X0 + 6, 250, z + 2.4, dark(trim, 0.8)); for (const y of [112, 190]) f.box(X0 - 4, y - 1.6, lo, X0 + 6, y + 1.6, hi, dark(deep, 0.6)); o.shines.push([X0 - 20, 140, (lo + hi) / 2 - LONG, 150, mul(WARM, 0.12)]); }
    // pillars where the ribs are, a skirting along the bottom, a gold line under the windows, the cornice and the roof with its edge
    for (const x of [X0, ...RIBS, X1]) f.box(x - 9, 0, 0, x + 9, H, 6, [dark(trim, 0.5), dark(trim, 0.9)]);
    for (const [a, b] of [[X0 - 10, -HALF - 15], [HALF + 15, X1 + 10]]) f.box(a, -60, -2, b, 12, 9, [dark(deep, 0.4), deep]); f.box(-HALF - 15, -20, -2, HALF + 15, 1.2, 22, [dark(STONE, 0.5), tint(STONE, CREAM, 0.5)]); f.box(X0 - 12, 0, back - 10, X0, 12, 8, deep); f.box(X0 - 14, H, back - 14, X1 + 14, H + 14, 14, [deep, trim]); f.box(X0, H + 14, back, X1, H + 18, 0, dark(deep, 0.6)); f.box(X0 - 8, H + 14, -2, X1 + 8, H + 30, 8, dark(wall, 0.9)); f.box(X0 - 8, H + 14, back - 8, X0 + 2, H + 30, 0, dark(wall, 0.9)); f.box(X1 - 2, H + 14, back - 8, X1 + 8, H + 30, 0, dark(wall, 0.9)); f.box(X0, H + 14, back - 8, X1, H + 30, back + 2, dark(wall, 0.85));
    K.put("glow", tube([[X0 - 12, 205, 8], [X1 + 12, 205, 8]], 1.4, GOLD, { nu: 5, nv: 1 }), [0, 0, 0]);
    // on the roof: boxes for the air, and pipes, as on any big building
    for (const [x, z, w, d, h] of [[-640, -420, 90, 70, 46], [-260, -500, 120, 80, 38], [-480, -180, 60, 60, 30], [40, -300, 70, 90, 40]]) { f.box(x - w / 2, H + 18, z - d / 2, x + w / 2, H + 18 + h, z + d / 2, [dark(STONE, 0.5), dark(STONE, 0.8)]); f.box(x - w / 2 + 6, H + 18 + h, z - d / 2 + 6, x + w / 2 - 6, H + 22 + h, z + d / 2 - 6, dark(STONE, 0.4)); }
    // the doorway: the same frame as before, the striped awning over it, a lamp on each side
    portal(K, "land", HALF, HIGH, [[0, 0], [0, 7], [3, 9], [12, 9], [15, 6], [15, 0]], (x, y) => mul(GOLD, 0.45 + 0.5 * smooth(y / 120)));
    { const n = 12, w = 2 * (HALF + 26); for (let i = 0; i < n; i++) { const a = -w / 2 + (w * i) / n, b = a + w / n, c = i % 2 ? CREAM : rgb("#E0632F"), P = [[HIGH + 54, 3], [HIGH + 34, 30], [HIGH + 17, 52], [HIGH + 6, 52]]; for (let k = 0; k < 3; k++) { const g = flat(), [y0, z0] = P[k], [y1, z1] = P[k + 1], q = mul(c, k === 2 ? 0.75 : 0.95); g.quad([a, y1, z1], [b, y1, z1], [b, y0, z0], [a, y0, z0], q, { out: [0, z1 - z0 || 0.01, y0 - y1] }); g.quad([a, y1, z1], [b, y1, z1], [b, y0, z0], [a, y0, z0], mul(c, 0.34), { out: [0, -(z1 - z0) || -0.01, -(y0 - y1)] }); K.put("land", g.done()); } } }
    for (const s of [1, -1]) { const x = s * (HALF + 34); K.put("land", tube([[x, 92, 2], [x, 96, 12], [x, 92, 18]], 1.4, GOLD, { nu: 5, nv: 4 }), lathe([x, 86, 18], [[7, 0], [5, 4], [0, 6]], GOLD, { nu: 10 })); K.put("glow", ell([x, 79, 18], [5.4, 7.4, 5.4], light(GOLD, 0.45), { nu: 10, nv: 7 })); o.shines.push([x, 79, 20 - LONG, 62, mul(WARM, 0.42), 10]); }
    o.lights.push([0, 128, 46 - LONG, 0.8]);
    // the name in lights on the roof, over the middle of the hall
    { const mx = (X0 + X1) / 2 - 40, y = H + 112; f.box(mx - 172, H + 18, -40, mx + 172, y + 66, -6, [dark(wall, 0.6), wall]); f.box(mx - 180, y + 66, -46, mx + 180, y + 76, -2, trim); for (const s of [1, -1]) f.box(mx + s * 150 - 6, H + 18, -60, mx + s * 150 + 6, y - 40, -40, dark(STONE, 0.6)); K.pic(o.uv.sign, [mx, y + 6, -4], 316, 79); K.put("land", slab(328, 92, 4, 8, mul(deep, 0.7), 0.8, 3), [mx, y + 6, -9]); for (let i = 0; i < 26; i++) for (const s of [1, -1]) K.put("glow", bulb([mx - 160 + (320 * i) / 25, y + 6 + s * 50, -2], 3, i % 2 ? WARM : CREAM)); for (let i = 1; i < 8; i++) for (const s of [1, -1]) K.put("glow", bulb([mx + s * 168, y - 44 + (100 * i) / 8, -2], 3, i % 2 ? WARM : CREAM)); o.shines.push([mx, y + 6, 30 - LONG, 460, mul(GOLD, 0.16)]); o.lights.push([mx, y, 60 - LONG, 0.7]); }
    K.put("land", f.done());

    // ---------- the Wardrobe: lower, set back, a roof that slopes, and its own sign and shop window ----------
    {
        const g = flat(), W0 = WARDBOX[0][0], W1 = WARDBOX[0][1] + 16, wz0 = WARDBOX[1][1] + LONG + 16, wz1 = WARDBOX[1][0] + LONG - 16, Hw = 262, lilac = tint(rgb("#4A3698"), C.nv, 0.35), plum = rgb("#2C1C52"), slate = tint(rgb("#5B4B8A"), C.nv, 0.3), cream = tint(CREAM, PLUM, 0.12);
        const bw = (x0, x1, y0, y1, c, at, out, skip) => { for (let y = y0; y < y1; y += 15) { const yy = Math.min(y1, y + 15); let a = x0; for (const [s0, s1] of [...(skip ? skip(y, yy) : []), [x1, x1]]) { if (s0 > a) { const q = mul(c, 0.88 + 0.24 * rnd()); g.quad(at(a, y), at(s0, y), at(s0, yy), at(a, yy), [dark(q, 0.62), dark(q, 0.62), q, q], { out }); } a = Math.max(a, s1); } } };
        const mid = (W0 + W1) / 2 + 8, wins = [[mid - 206, mid - 42], [mid + 42, mid + 206]];
        bw(W0 + 16, W1, 0, Hw, lilac, (x, y) => [x, y, wz0], [0, 0, 1], (y0, y1) => (y0 < 170 && y1 > 24 ? wins : []));
        bw(wz1, wz0, 0, Hw, dark(lilac, 0.85), (z, y) => [W1, y, z], [1, 0, 0], (y0, y1) => (y0 < 150 && y1 > 90 ? [[wz1 + 120, wz1 + 190], [wz0 - 190, wz0 - 120]] : []));
        bw(W0 + 16, W1, 0, Hw, dark(lilac, 0.78), (x, y) => [x, y, wz1], [0, 0, -1]);
        // a hipped roof of slate, cream trim and a gold ridge
        const e = 26, r0 = [W0 + 8 - e, Hw, wz0 + e], r1 = [W1 + e, Hw, wz0 + e], r2 = [W1 + e, Hw, wz1 - e], r3 = [W0 + 8 - e, Hw, wz1 - e], top = 360, ra = [W0 + 150, top, (wz0 + wz1) / 2], rb = [W1 - 120, top, (wz0 + wz1) / 2];
        g.quad(r0, r1, rb, ra, [slate, slate, light(slate, 0.16), light(slate, 0.16)], { out: [0, 1, 1] }); g.quad(r2, r3, ra, rb, [dark(slate, 0.7), dark(slate, 0.7), slate, slate], { out: [0, 1, -1] }); g.quad(r1, r2, rb, rb, [dark(slate, 0.85), dark(slate, 0.85), slate, slate], { out: [1, 1, 0] }); g.quad(r3, r0, ra, ra, [dark(slate, 0.85), dark(slate, 0.85), slate, slate], { out: [-1, 1, 0] });
        for (let i = 1; i < 6; i++) { const k = i / 6, a = lerp(r0, ra, k), b = lerp(r1, rb, k); K.put("land", tube([[a[0], a[1] + 0.8, a[2] + 0.6], [b[0], b[1] + 0.8, b[2] + 0.6]], 0.9, dark(slate, 0.6), { nu: 4, nv: 1, caps: false })); }
        g.box(W0 + 8 - e, Hw - 8, wz1 - e, W1 + e, Hw, wz0 + e, [dark(cream, 0.7), cream]); K.put("land", tube([ra, rb], 3.4, GOLD, { nu: 6, nv: 1 }));
        // a little round tower window on the roof, lit, and a weather vane with a coat hanger on it
        { const dx = mid, dz = (wz0 + wz1) / 2 + 60, y = Hw + 40; K.put("land", lathe([dx, Hw - 4, dz + 60], [[34, 0], [34, 54], [30, 58], [0, 94]], (u, v) => (v > 0.6 ? slate : lilac), { nu: 16 })); K.put("glow", place(ell([0, 0, 0], [15, 15, 3], light(GOLD, 0.3), { nu: 12, nv: 8 }), [dx, y + 6, dz + 94])); K.put("land", place(ring([0, 0, 0], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], 17, 2.6, GOLD, { nu: 5, nv: 22 }), [dx, y + 6, dz + 95]), tube([[dx, Hw + 90, dz + 60], [dx, Hw + 140, dz + 60]], 1.4, GOLD, { nu: 5, nv: 1 }), tube([[dx - 18, Hw + 126, dz + 60], [dx, Hw + 138, dz + 60], [dx + 18, Hw + 126, dz + 60], [dx - 18, Hw + 126, dz + 60]], 1.2, GOLD, { nu: 4, nv: 8, caps: false })); }
        // trim at the corners, a step under the shop window, the window with what is inside it
        for (const x of [W0 + 16, W1]) g.box(x - 7, 0, wz0 - 6, x + 7, Hw, wz0 + 6, [plum, cream]); g.box(W1 - 6, 0, wz1 - 6, W1 + 7, Hw, wz1 + 6, [plum, cream]); g.box(W0 + 10, -40, wz0 - 2, W1 + 8, 10, wz0 + 8, [dark(plum, 0.6), plum]);
        for (const [wi, win] of wins.entries()) { const mw = (win[0] + win[1]) / 2;   // one either side of the middle, the second the other way round
        K.pic(wi ? { ...o.uv.shop, u0: o.uv.shop.u1, u1: o.uv.shop.u0 } : o.uv.shop, [mw, 97, wz0 - 4], win[1] - win[0], 146); g.box(win[0] - 8, 18, wz0 - 6, win[1] + 8, 26, wz0 + 12, [dark(cream, 0.7), cream]); g.box(win[0] - 8, 170, wz0 - 6, win[1] + 8, 177, wz0 + 6, cream); for (const x of win) g.box(x - 8, 24, wz0 - 6, x, 170, wz0 + 6, cream); for (const x of [mw - 27, mw + 27]) g.box(x - 2, 24, wz0 - 5, x + 2, 170, wz0 - 1, dark(plum, 0.7));
        K.put("glow", tube([[win[0], 26.5, wz0 + 8], [win[1], 26.5, wz0 + 8]], 0.9, light(PLUM, 0.4), { nu: 4, nv: 1 })); o.shines.push([mw, 100, wz0 + 20 - LONG, 210, mul(tint(WARM, PLUM, 0.4), 0.2)]); 
        // an awning over it over the window: lilac and cream
        { const n = 10, w = win[1] - win[0] + 36; for (let i = 0; i < n; i++) { const a = win[0] - 18 + (w * i) / n, b = a + w / n, c = i % 2 ? cream : light(PLUM, 0.05), P = [[214, 3], [196, 28], [182, 44], [176, 44]]; for (let k = 0; k < 3; k++) { const q = flat(), [y0, z0] = P[k], [y1, z1] = P[k + 1]; q.quad([a, y1, wz0 + z1], [b, y1, wz0 + z1], [b, y0, wz0 + z0], [a, y0, wz0 + z0], mul(c, k === 2 ? 0.75 : 0.95), { out: [0, z1 - z0 || 0.01, y0 - y1] }); q.quad([a, y1, wz0 + z1], [b, y1, wz0 + z1], [b, y0, wz0 + z0], [a, y0, wz0 + z0], mul(c, 0.34), { out: [0, -(z1 - z0) || -0.01, -(y0 - y1)] }); K.put("land", q.done()); } } }
        }
        o.lights.push([mid, 100, wz0 + 60 - LONG, 0.7]);
        // between them a tall mirror in a gold frame, a lamp each side of it and a bush at its foot
        { const z = wz0 + 3; g.box(mid - 23, 20, wz0 - 2, mid + 23, 150, z, [dark(GOLD, 0.6), GOLD]); g.quad([mid - 18, 25, z + 0.6], [mid + 18, 25, z + 0.6], [mid + 18, 145, z + 0.6], [mid - 18, 145, z + 0.6], [rgb("#5A6FB0"), rgb("#7E8FD0"), rgb("#E9C4DA"), rgb("#B7A6E6")], { out: [0, 0, 1] }); { const g = bush(mid, 0, wz0 + 24, 13, rnd); if (!o.bare) K.put("land", ...g); } }
        // its name, on a board with bulbs round it
        { const y = 232, w = 250; g.box(mid - w / 2 - 6, y - 28, wz0 - 4, mid + w / 2 + 6, y + 28, wz0 + 5, [dark(plum, 0.7), plum]); K.pic(o.uv.ward, [mid, y, wz0 + 6], w, 52); for (let i = 0; i < 18; i++) for (const s of [1, -1]) K.put("glow", bulb([mid - w / 2 + (w * i) / 17, y + s * 30, wz0 + 6], 2.6, i % 2 ? light(PLUM, 0.55) : CREAM)); o.shines.push([mid, y, wz0 + 24 - LONG, 260, mul(PLUM, 0.2)]); }
        // two round windows at its far end
        for (const z of [wz1 + 155, wz0 - 155]) { K.put("glow", place(ell([0, 0, 0], [3, 30, 30], light(GOLD, 0.25), { nu: 12, nv: 10 }), [W1 + 2, 120, z])); K.put("land", place(ring([0, 0, 0], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], 33, 4, cream, { nu: 6, nv: 26 }), [W1 + 3, 120, z])); o.shines.push([W1 + 20, 120, z - LONG, 90, mul(WARM, 0.16)]); }
        K.put("land", g.done());
    }
}
