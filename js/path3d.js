/* ==========================================
   Anchor Board — My Path in 3D (Dec 22, 2026): the lighthouse room and the sea of islands round it, walked with the
   student's own character. The map is js/pathMap.js, the shapes js/pathIsles.js and js/pathRoom.js, the page round it js/pathPage.js.

   Everything here runs on the student's device. It never saves: walking, looking round and sailing cost nothing.
   The sky, the sea, the light and the lighthouse's beam are shared with the path outside the Arcade hall (js/coast3d.js).
   Made for school Chromebooks: one flat light, no shadows, few draws (each island is one or two), and it draws smaller or
   less often by itself when a device can't keep up.
========================================== */
import * as T from "./vendor/three.min.js?v=3";
import * as G from "./shape3d.js?v=2";
import * as Buddy from "./buddy.js?v=2";
import { geo } from "./kid3d.js?v=5";
import { makeStage } from "./stage3d.js?v=2";
import { makeCrowd, jog } from "./crowd3d.js?v=3";
import { halos, sheet } from "./hallKit.js?v=4";
import { mapFor, groundOf, onWalk, HOME_R, WALK_W } from "./pathMap.js?v=1";
import * as I from "./pathIsles.js?v=3";
import { makeRoom } from "./pathRoom.js?v=3";
const { rgb, tint, light, dark, clamp, mixN, smooth, TAU, merge } = G;

const SPEED = 360, RUN = 560, EYE = 92, SHARP = [1.25, 1, 0.75, 0.6];
const calmNow = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** One flat sheet of two triangles, 2 wide, lying down (lie) or standing. */
const sheet2 = (lie) => { const g = new T.BufferGeometry(), P = lie ? [-1, 0, 1, 1, 0, 1, -1, 0, -1, 1, 0, -1] : [-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]; g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; };

/* ---------- light, worked out once a corner instead of once a dot: what keeps a school Chromebook smooth ---------- */
export const LAMPS = 5;
/** What every surface out here shares: the sun, the sky, the haze far away, and the few lit lamps nearest the student. */
export const air = () => ({ sunD: { value: new T.Vector3(0, 1, 0) }, sunC: { value: new T.Color() }, skyC: { value: new T.Color() }, lowC: { value: new T.Color() }, fogC: { value: new T.Color() }, fogA: { value: 1500 }, fogB: { value: 6200 }, lampP: { value: Array.from({ length: LAMPS }, () => new T.Vector3(0, -9999, 0)) }, lampK: { value: new Array(LAMPS).fill(0) } });
const PLACED = "vec4 P=vec4(position,1.);vec3 N=normal;\n#ifdef USE_INSTANCING\nP=instanceMatrix*P;N=mat3(instanceMatrix)*N;\n#endif\nvec4 w=modelMatrix*P;vec4 e=viewMatrix*w;gl_Position=projectionMatrix*e;", HAZE = "f=clamp((-e.z-fogA)/(fogB-fogA),0.,1.);f=f*f*(3.-2.*f);";
/** Matte ground, wood, stone and leaves. */
export const lands = (A) => new T.ShaderMaterial({ uniforms: A, vertexShader: `attribute vec3 color;uniform vec3 sunD,sunC,skyC,lowC;uniform vec3 lampP[${LAMPS}];uniform float lampK[${LAMPS}];uniform float fogA,fogB;varying vec3 c;varying float f;
void main(){${PLACED}vec3 n=normalize(mat3(modelMatrix)*N);vec3 l=mix(lowC,skyC,n.y*.5+.5)+sunC*max(0.,dot(n,sunD));
for(int i=0;i<${LAMPS};i++){vec3 d=lampP[i]-w.xyz;float r=length(d);l+=vec3(1.,.62,.26)*lampK[i]*(.35+.65*max(0.,dot(n,d/r)))/(1.+r*r*.00009);}
c=color*l;${HAZE}}`, fragmentShader: "varying vec3 c;varying float f;uniform vec3 fogC;void main(){gl_FragColor=vec4(mix(c,fogC,f),1.);\n#include <colorspace_fragment>\n}" });
/** Things that shine by themselves. */
export const glowing = (A) => new T.ShaderMaterial({ uniforms: A, vertexShader: `attribute vec3 color;uniform float fogA,fogB;varying vec3 c;varying float f;void main(){${PLACED.replace("N=mat3(instanceMatrix)*N;", "")}c=color;${HAZE}f*=.7;}`, fragmentShader: "varying vec3 c;varying float f;uniform vec3 fogC;void main(){gl_FragColor=vec4(mix(c,fogC,f),1.);\n#include <colorspace_fragment>\n}" });
/** Painted signs. */
export const painted = (A, map) => new T.ShaderMaterial({ uniforms: Object.assign({ pic: { value: map } }, A), vertexShader: `uniform float fogA,fogB;varying vec2 q;varying float f;void main(){${PLACED}q=uv;${HAZE}}`, fragmentShader: "varying vec2 q;varying float f;uniform vec3 fogC;uniform sampler2D pic;void main(){gl_FragColor=vec4(mix(texture2D(pic,q).rgb,fogC,f),1.);\n#include <colorspace_fragment>\n}" });

/* ---------- the sky and the sea ---------- */
/** The sky over the water: night at the start, the first light of morning as the student gets ready. dawn: 0 to 1. */
export function heaven(R = 9000) {
    const n = 40, m = 18, P = [], C = [], Ix = [], els = Array.from({ length: m + 1 }, (_, j) => -0.06 + Math.pow(j / m, 1.5) * 1.06);
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = (TAU * i) / n, y = els[j], r = Math.sqrt(Math.max(0, 1 - y * y)); P.push(Math.sin(a) * r * R, y * R, -Math.cos(a) * r * R); C.push(0, 0, 0); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; Ix.push(a, b, c, b, d, c); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); const col = new T.Float32BufferAttribute(C, 3); g.setAttribute("color", col); g.setIndex(Ix);
    const mat = new T.MeshBasicMaterial({ vertexColors: true, depthWrite: false, side: T.DoubleSide }), x = new T.Mesh(g, mat); x.frustumCulled = false; x.renderOrder = -9;
    const S = [], Q = [], K = []; let k = 7; const rnd = () => { k = (k * 16807) % 2147483647; return k / 2147483647; };   // stars: small diamonds on the inside of the sky
    for (let i = 0; i < 420; i++) { const a = rnd() * TAU, y = 0.05 + 0.95 * rnd(), r = Math.sqrt(1 - y * y), b = 0.35 + 0.65 * Math.pow(rnd(), 2.5), d = [Math.sin(a) * r, y, -Math.cos(a) * r], F = G.frameOf(d, [0, 1, 0.01]), s = (5 + 11 * Math.pow(rnd(), 3)) * (R / 9000), o0 = S.length / 3, p = G.mul(d, R * 0.98); [[s, 0], [0, s], [-s, 0], [0, -s]].forEach(([e, h]) => { S.push(p[0] + F[0][0] * e + F[2][0] * h, p[1] + F[0][1] * e + F[2][1] * h, p[2] + F[0][2] * e + F[2][2] * h); Q.push(b, b, b); }); K.push(o0, o0 + 1, o0 + 2, o0, o0 + 2, o0 + 3); }
    const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.Float32BufferAttribute(S, 3)); sg.setAttribute("color", new T.Float32BufferAttribute(Q, 3)); sg.setIndex(K);
    const sm = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }), stars = new T.Mesh(sg, sm); stars.frustumCulled = false; stars.renderOrder = -8; x.add(stars);
    const NIGHT = ["#2F4F93", "#1E3A7C", "#142A62", "#0C1C48", "#081538"].map(rgb), DAWN = ["#FFC58A", "#F59C86", "#A985C9", "#5E7FCB", "#2F5AAE"].map(rgb), at = (l, y) => { const u = clamp(y, 0, 1) * (l.length - 1), i = Math.min(l.length - 2, Math.floor(u)); return G.lerp(l[i], l[i + 1], u - i); };
    let edge = NIGHT[0];
    return { x, set(d) {   // morning comes up from straight ahead, the way the first path goes
        const a = col.array; for (let j = 0, q = 0; j <= m; j++) for (let i = 0; i <= n; i++, q += 3) { const y = Math.sqrt(clamp(els[j], 0, 1)), front = 0.5 + 0.5 * Math.cos((TAU * i) / n), w = clamp(0.12 + d * (0.55 + 0.75 * front), 0, 1) * (1 - 0.25 * y), c = G.lerp(at(NIGHT, y), at(DAWN, y), w); a[q] = c[0]; a[q + 1] = c[1]; a[q + 2] = c[2]; }
        col.needsUpdate = true; sm.opacity = clamp(1.05 - d * 0.95, 0.1, 1); edge = G.lerp(NIGHT[0], G.lerp(DAWN[0], DAWN[2], 0.45), clamp(0.1 + d * 0.62, 0, 1)); return edge;
    }, end() { g.dispose(); mat.dispose(); sg.dispose(); sm.dispose(); } };
}
/** The water: one big sheet with slow bright lines on it, the color of the sky far away. */
export function water(A) {
    const g = sheet2(true);
    const u = { t: { value: 0 }, far: { value: new T.Color() }, near: { value: new T.Color(...rgb("#0E2A5E")) }, glint: { value: new T.Color(...rgb("#8FB9F2")) }, eye: { value: new T.Vector3() }, fogA: A.fogA, fogB: A.fogB };
    const m = new T.ShaderMaterial({ uniforms: u, vertexShader: "varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}",
        fragmentShader: `varying vec3 w;uniform float t,fogA,fogB;uniform vec3 far,near,glint,eye;void main(){vec2 p=w.xz;float d=distance(w,eye);
float a=sin(p.x*.011+sin(p.y*.008+t*.35)*1.7+t*.4),b=sin(p.y*.017-sin(p.x*.013-t*.3)*1.5+t*.5);
float l=smoothstep(.86,1.,a*b)+.6*smoothstep(.9,1.,sin(p.x*.031+p.y*.023+t*.8)*sin(p.y*.037-t*.6));
float f=smoothstep(fogA*.2,fogB*.84,d);vec3 c=mix(near*(1.+.16*a*b),far*.82,f);c+=glint*l*.2*(1.-f);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
    const x = new T.Mesh(g, m); x.position.y = I.SEA; x.scale.set(9000, 1, 9000); x.renderOrder = -5; x.frustumCulled = false;
    return { x, u, end() { g.dispose(); m.dispose(); } };
}

/** Soft round lights lying on the water and the sand, n of them: set(i, x, z, how wide, color), then done(). */
export function pools(n) {
    const g = sheet2(true), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: "varying vec2 p;varying vec3 q;void main(){p=uv*2.-1.;q=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;varying vec3 q;void main(){float r=length(p);if(r>1.)discard;gl_FragColor=vec4(q*pow(1.-r,1.8),1.);\n#include <colorspace_fragment>\n}" });
    const x = new T.InstancedMesh(g, m, n); x.frustumCulled = false; x.renderOrder = -4; const M = new T.Matrix4(), c = new T.Color();
    return { x, set(i, px, pz, s, col) { M.makeScale(s, 1, s); M.setPosition(px, I.SEA + 2, pz); x.setMatrixAt(i, M); x.setColorAt(i, c.setRGB(...col)); }, done() { x.instanceMatrix.needsUpdate = true; x.instanceColor.needsUpdate = true; }, end() { g.dispose(); m.dispose(); x.dispose(); } };
}
/** The lighthouse's beam: two long soft wedges from its light room. Turn x round; m.uniforms.k is how bright. */
export function ray() {
    const g = new T.BufferGeometry(), L = 2600, P = [], U = [], w = 330; for (const s of [1, -1]) for (const up of [0, 1]) { const a = up ? [0, 1] : [1, 0]; P.push(0, 0, 0, s * L, a[1] * w, a[0] * w, s * L, -a[1] * w, -a[0] * w); U.push(0, 0.5, 1, 0, 1, 1); } g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
    const m = new T.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: "varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;uniform float k;void main(){float e=1.-abs(p.y-.5)*2./max(p.x,.02);if(e<0.)discard;gl_FragColor=vec4(vec3(1.,.8,.45)*k*e*pow(1.-p.x,1.5),1.);\n#include <colorspace_fragment>\n}" }), x = new T.Mesh(g, m); x.position.y = 676; x.frustumCulled = false; x.renderOrder = 6;
    return { x, m, end() { g.dispose(); m.dispose(); } };
}

/**
 * Open My Path in box (it fills it). o: {
 *   cls, look, name,
 *   isles: { [code]: { st: "none" | "notyet" | "developing" | "secure", lamps: 0-3 } },   // js/pathCore3.js worked these out
 *   ready: 0-1, cats: { [id]: 0-1 }, next: code or "",
 *   where: "room" | "world" (where to start), calm,
 *   on: { spot(spot|null), use(spot), label(list, map?), moved(where), home(near the lighthouse?), gone(why) }
 *       // spot: { kind: "isle", code } | { kind: "home" } | { kind: "door", cat } | { kind: "core" }: what the student is standing at
 *   manual: true for a test, which then calls frame(ms)
 * }
 * Returns { go(where, to), sail(code), walkTo(code), lit(code, { st, lamps }), setReady(v, cats), over(on), play(move), key(k, down), stop(), ... }
 */
export function openPath(box, o) {
    const canvas = document.createElement("canvas"); canvas.className = "mp-3d"; canvas.setAttribute("aria-hidden", "true");
    const S = makeStage(T, canvas, { shadows: false }), { renderer: ren, scene, cam } = S, ends = [], still = o.calm != null ? o.calm : calmNow(), map = mapFor(o.cls), on = o.on || {};
    const state = (c) => Object.assign({ st: "none", lamps: 0 }, (o.isles || {})[c]);
    let dead = false, raf = 0, tier = 0, last = 0, t = 0, W = 0, H = 0, ready = clamp(+o.ready || 0, 0, 1), where = "", hidden = false;
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); quit("lost"); });
    cam.fov = 50; scene.environmentIntensity = 0.5;

    const world = new T.Group(), room = new T.Group(); scene.add(world, room);
    const A = air(), matL = lands(A), matG = glowing(A); ends.push(() => { matL.dispose(); matG.dispose(); });
    const add = (g, m, to, cull = true) => { const b = geo(T, g), x = new T.Mesh(b, m); b.computeBoundingSphere(); x.frustumCulled = cull; x.matrixAutoUpdate = false; to.add(x); return x; };

    /* ---------- the world ---------- */
    const sky = heaven(), sea = water(A); world.add(sky.x, sea.x); ends.push(sky.end, sea.end);
    const sun = S.key, fill = S.scene.children.find((x) => x.isHemisphereLight);
    const isles = new Map(), solid = [], glows = [], mills = [];
    const walksAt = (q) => map.walks.flatMap((w) => [[w.a, w.mid], [w.b, w.mid]].filter(([e]) => Math.hypot(e[0] - q.x, e[1] - q.z) < q.r + 6).map(([e]) => Math.atan2(e[0] - q.x, e[1] - q.z)));
    function build(i) {   // make (or make again) one island for how it is going now
        const s = state(i.code), was = isles.get(i.code), cat = map.cats.find((c) => c.id === i.cat), walks = was ? was.walks : (() => { const l = walksAt(i), f = l.sort(() => 0); const parent = map.walks.find((w) => Math.hypot(w.b[0] - i.x, w.b[1] - i.z) < i.r + 6), a = Math.atan2(parent.b[0] - i.x, parent.b[1] - i.z); return [a, ...f.filter((x) => Math.abs(angle(x - a)) > 0.05)]; })();
        const q = I.isle({ r: i.r, kind: i.kind, st: s.st, lamps: s.lamps, tint: cat.tint, seed: map.key + i.code, walks });
        if (was) { [was.land, was.glow].forEach((x) => { if (x) { world.remove(x); x.geometry.dispose(); } }); }
        const put = (g, m) => { if (!g) return null; const x = add(g, m, world); x.matrixAutoUpdate = true; x.position.set(i.x, 0, i.z); return x; };
        isles.set(i.code, { i, s, walks, q, tint: rgb(cat.tint), land: put(q.land, matL), glow: put(q.glow, matG), pop: was ? 0 : 9 });
    }
    map.isles.forEach(build);
    const lampShare = () => map.isles.reduce((n, i) => n + state(i.code).lamps, 0) / (map.isles.length * 3);
    const lit = (w) => w.codes.some((c) => state(c).lamps > 0 || state(c).st === "secure" || state(c).st === "developing");
    let paths = null;
    function boards() {
        if (paths) paths.forEach((x) => { world.remove(x); x.geometry.dispose(); });
        const land = [], glow = [];
        map.walks.forEach((w) => { const long = Math.hypot(w.a[0] - w.mid[0], w.a[1] - w.mid[1]) + Math.hypot(w.b[0] - w.mid[0], w.b[1] - w.mid[1]), c = map.cats.find((x) => x.id === w.cat), q = I.boardwalk((k) => onWalk(w, k), long, WALK_W, lit(w), c.tint); land.push(...q.land); glow.push(...q.glow); });
        map.decks.forEach((d) => { const q = I.deck(d.r, map.cats.find((x) => x.id === d.cat).tint); [["land", land], ["glow", glow]].forEach(([k, l]) => q[k].forEach((g) => l.push(G.place(g, [d.x, 0, d.z])))); });
        paths = [add(merge(land), matL, world, false), add(merge(glow), matG, world, false)];
    }
    boards();
    const share = () => map.cats.map((c) => ({ id: c.id, yaw: c.yaw, tint: c.tint, lit: clamp(((o.cats || {})[c.id]) || 0, 0, 1) }));
    let home = null, homeX = [];
    function tower() { homeX.forEach((x) => { world.remove(x); x.geometry.dispose(); }); home = I.lighthouse(HOME_R, share()); homeX = [add(home.land, matL, world), add(home.glow, matG, world)]; }
    tower();
    // the names over each path out, painted once on one picture
    const names = sheet(1024), signs = map.cats.map((c) => ({ c, uv: names.put(500, 154, (g, w, h) => { g.fillStyle = "#0B2150"; g.fillRect(0, 0, w, h); g.fillStyle = c.tint; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h); g.fillStyle = "#F4F7FB"; g.textAlign = "center"; g.textBaseline = "middle"; const ws = c.name.split(" "), lines = c.name.length > 22 ? [ws.slice(0, Math.ceil(ws.length / 2)).join(" "), ws.slice(Math.ceil(ws.length / 2)).join(" ")] : [c.name]; let px = lines.length > 1 ? 46 : 52; do { g.font = "700 " + px + "px 'Bricolage Grotesque','Instrument Sans',system-ui,sans-serif"; px -= 2; } while (px > 20 && lines.some((l) => g.measureText(l).width > w - 60)); lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (px + 10))); }) })); names.work();
    const signM = painted(A, names.tex()), gates = [];
    const gateLamps = []; signs.forEach(({ c, uv }) => {   // over the boardwalk, a little way out, so you walk under it
        const w = map.walks.find((q) => q.cat === c.id && Math.hypot(...q.a) < HOME_R + 30), at = 210 / (Math.hypot(w.a[0] - w.mid[0], w.a[1] - w.mid[1]) + Math.hypot(w.b[0] - w.mid[0], w.b[1] - w.mid[1])), p = onWalk(w, at), q = onWalk(w, at + 0.01), a = Math.atan2(q[0] - p[0], q[1] - p[1]);
        const g = I.gate(uv, WALK_W, c.tint), box3 = new T.Group(), F = G.turned(G.WORLD, [0, a / G.D2R, 0]); box3.position.set(p[0], 0, p[1]); world.add(box3); [[merge(g.land), matL], [merge(g.glow), matG], [g.face, signM]].forEach(([q2, m]) => add(G.place(q2, [0, 0, 0], F), m, box3)); gates.push({ x: p[0], z: p[1], nx: Math.sin(a), nz: Math.cos(a), g: box3, k: 1 });
        g.lamps.forEach(([x, y, z]) => gateLamps.push([p[0] + Math.cos(a) * x + Math.sin(a) * z, y, p[1] - Math.sin(a) * x + Math.cos(a) * z, rgb(c.tint), gates.length - 1])); });
    ends.push(() => { names.end(); signM.dispose(); });
    solid.push(...home.solid); map.isles.forEach((i) => isles.get(i.code).q.solid.forEach(([x, z, r]) => solid.push([i.x + x, i.z + z, r])));
    const land = groundOf(map, solid, 18);
    // windmills turn; lamps, bowls and the lighthouse shine
    { const by = map.isles.filter((i) => isles.get(i.code).q.mill); if (by.length) { const g = geo(T, I.sails("#7FC4FF")), x = new T.InstancedMesh(g, matL, by.length); x.frustumCulled = false; world.add(x); mills.push({ x, by }); ends.push(() => { g.dispose(); x.dispose(); }); } }
    const N = map.isles.length * 4 + map.cats.length * 3 + 70, shine = halos(N); world.add(shine.x); ends.push(shine.end);
    const pl = pools(map.isles.length + 1); world.add(pl.x); ends.push(pl.end);   // soft light on the water and the sand round a lit island
    const pool = () => { [{ x: 0, z: 0, k: 0.25 + 0.75 * ready, tint: rgb("#F2B33D"), r: HOME_R }, ...[...isles.values()].map((q) => ({ x: q.i.x, z: q.i.z, r: q.i.r, k: q.s.lamps / 3 * 0.8 + (q.s.st === "secure" ? 0.35 : q.s.st === "developing" ? 0.12 : 0), tint: q.tint }))].forEach((q, i) => pl.set(i, q.x, q.z, q.r * 2.1, G.mul(q.tint, q.k * 0.5))); pl.done(); };
    const beam = ray(); world.add(beam.x); ends.push(beam.end);   // longer the more is ready
    // light arcs: what the island you stand on helps with, on whatever branch it is
    const arcs = (() => { const n = 64, m = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: "attribute vec3 color;varying vec2 p;varying vec3 q;void main(){p=uv;q=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;varying vec3 q;uniform float t,k;void main(){float e=1.-abs(p.x-.5)*2.,d=.35+.65*smoothstep(.55,1.,sin(p.y*26.-t*4.));gl_FragColor=vec4(q*k*e*d*mix(.35,1.,smoothstep(.04,.34,p.y))*smoothstep(0.,.04,p.y)*smoothstep(1.,.96,p.y),1.);\n#include <colorspace_fragment>\n}" }); let x = null, code = "", up = 0;
        const make = (c) => { if (x) { world.remove(x); x.geometry.dispose(); x = null; } const a = isles.get(c); if (!a) return; const to = a.i.lights.map((k) => isles.get(k)).filter(Boolean); if (!to.length) return; const P = [], U = [], C = [], Ix = []; to.forEach((b) => { const dx = b.i.x - a.i.x, dz = b.i.z - a.i.z, l = Math.hypot(dx, dz), hgt = 190 + l * 0.16, sx = (-dz / l) * 9, sz = (dx / l) * 9, o0 = P.length / 3; for (let i = 0; i <= n; i++) { const u = i / n, y = 116 + (hgt) * 4 * u * (1 - u), px = a.i.x + dx * u, pz = a.i.z + dz * u; P.push(px - sx, y, pz - sz, px + sx, y, pz + sz); U.push(0, u, 1, u); const col = G.lerp(a.tint, b.tint, u); C.push(...col, ...col); if (i < n) { const k = o0 + i * 2; Ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } }); const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setIndex(Ix); x = new T.Mesh(g, m); x.frustumCulled = false; x.renderOrder = 5; world.add(x); };
        ends.push(() => { if (x) x.geometry.dispose(); m.dispose(); });
        return (dt, c) => { if (c !== code) { up = Math.max(0, up - dt * 4); if (up <= 0) { code = c; make(c); } } else up = Math.min(1, up + dt * 1.6); m.uniforms.t.value = still ? 0 : t; m.uniforms.k.value = up * 1.25; }; })();

    /* ---------- the room inside the lighthouse ---------- */
    const lobby = makeRoom({ T, map, add: (g, m, cull) => add(g, m, room, cull), matL, matG, shares: share, ready: () => ready, state, halos, isleOf: (c) => { const q = isles.get(c); return [q.land, q.glow]; }, still }); lobby.meshes.forEach((x) => room.add(x)); lobby.refresh(); ends.push(lobby.end);

    /* ---------- the student ---------- */
    const crowd = makeCrowd(T), kid = { x: 0, z: 0, yaw: Math.PI, go: 0, step: 0, y: 0, move: "", mt: 0, body: null, lag: [0, 0, 0], lagV: [0, 0, 0], vx: 0, vz: 0 };
    function wear(lk) { if (kid.body) kid.body.dispose(); kid.body = crowd.body(lk, 0.4); kid.body.mesh.castShadow = kid.body.mesh.receiveShadow = false; scene.add(kid.body.mesh); }
    wear(o.look); ends.push(() => { if (kid.body) kid.body.dispose(); });
    const shade = (() => { const g = sheet2(true), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;void main(){float r=length(p);if(r>1.)discard;gl_FragColor=vec4(.01,.03,.1,.5*pow(1.-r,.8));}" }), x = new T.Mesh(g, m); x.renderOrder = 1; x.scale.set(30, 1, 24); scene.add(x); ends.push(() => { g.dispose(); m.dispose(); }); return x; })();

    /* ---------- the camera: behind the student, turned by dragging; or far above, for the map ---------- */
    const eye = { yaw: Math.PI, pitch: 0.13, dist: 350, x: 0, y: 200, z: 300, lx: 0, ly: 90, lz: 0, set: false }, fly = { on: false, k: 0, x: 0, z: 0 };
    const keys = new Set(); let carried = 0, atHome = null, side = 0, sideTo = 0, tallTo = 0, tall0 = 0, flash = 0, route = null, spot = null, spotKey = "", drag = null, dragged = 0;
    const solidRoom = lobby.ground;
    const slide = (p, dx, dz) => (where === "room" ? solidRoom.slide(p, dx, dz) : land.slide(p, dx, dz));
    const say = (n, ...a) => { try { if (on[n]) on[n](...a); } catch (e) { console.error(e); } };

    function lookFor() {   // what is the student standing at?
        let s = null;
        if (where === "room") s = lobby.near(kid.x, kid.z);
        else { const i = land.near(kid.x, kid.z); if (i) s = Math.hypot(kid.x - i.x, kid.z - i.z) < 128 ? { kind: "isle", code: i.code, at: true } : { kind: "isle", code: i.code }; else if (Math.hypot(kid.x, kid.z + 210) < 92) s = { kind: "home" }; }
        const k = s ? s.kind + (s.code || s.cat || "") + (s.at ? "!" : "") : ""; if (k !== spotKey) { spotKey = k; spot = s; say("spot", s); }
        const yard = where === "world" && Math.hypot(kid.x, kid.z) < HOME_R - 46; if (yard !== atHome) { atHome = yard; say("home", yard); }
    }
    function walk(dt) {
        let fx = 0, fz = 0; if (!fly.on) { if (keys.has("up")) fz -= 1; if (keys.has("down")) fz += 1; if (keys.has("left")) fx -= 1; if (keys.has("right")) fx += 1; }
        const by = fx || fz; if (by) route = null;
        let sp = where === "room" ? 270 : keys.has("run") ? RUN : SPEED, dx = 0, dz = 0;
        if (by) { const c = Math.cos(eye.yaw), s = Math.sin(eye.yaw), l = Math.hypot(fx, fz); dx = (fx * c + fz * s) / l; dz = (-fx * s + fz * c) / l; }   // eye.yaw: the way from the student to the camera
        else if (route) { const p = route.pts[route.i]; if (!p) { const r = route; route = null; if (r.then) r.then(); } else { const ax = p[0] - kid.x, az = p[1] - kid.z, l = Math.hypot(ax, az); if (l < 26 || (route.i === route.pts.length - 1 && l < 8)) route.i++; else { dx = ax / l; dz = az / l; } sp = route.fast ? RUN : sp; } }
        const ox = kid.x, oz = kid.z; if (dx || dz) slide(kid, dx * sp * dt, dz * sp * dt);
        const mx = kid.x - ox, mz = kid.z - oz, went = Math.hypot(mx, mz), going = went > sp * dt * 0.12; if (route && !by && (dx || dz) && !going) { route.stuck = (route.stuck || 0) + dt; if (route.stuck > 0.5) { route.i++; route.stuck = 0; } }
        kid.go += ((going ? 1 : 0) - kid.go) * (1 - Math.exp(-11 * dt)); if (kid.go < 0.01) kid.go = 0; kid.step += went / 92; kid.vx = dt ? mx / dt : 0; kid.vz = dt ? mz / dt : 0;
        if (dx || dz) { const want = Math.atan2(dx, dz); const d = angle(want - kid.yaw); kid.yaw += d * (1 - Math.exp(-12 * dt)); kid.turn = d; }
        // the camera swings round behind on a walk, slowly, unless they are turning it themselves
        if ((dx || dz) && !drag && !still) { const back = Math.atan2(-dx, -dz), d = angle(back - eye.yaw), side = by && !fz ? 0.35 : by && fz > 0 ? 0 : route ? 1.5 : 0.9; eye.yaw += d * (1 - Math.exp(-side * dt)); }
    }
    function pose(ts, dt) {
        const m = Buddy.MOVES[kid.move], mt = Math.max(0, (ts - kid.mt) / 1000), act = !!m && mt <= m.dur; if (m && !act) kid.move = "";
        const tt = still ? 1.2 : t, q = Buddy.poseAt(act ? kid.move : "", mt, tt); jog(q, kid.step, kid.go * (act ? 0.35 : 1));
        if (!still && dt) { const c = Math.cos(kid.yaw), s = Math.sin(kid.yaw), lx = kid.vx * c - kid.vz * s, lz = kid.vx * s + kid.vz * c, w = [clamp(-lx * 0.02, -5, 5), 0, clamp(-lz * 0.018, -5, 5)]; for (let i = 0; i < 3; i++) { kid.lagV[i] += (60 * (w[i] - kid.lag[i]) - 9 * kid.lagV[i]) * Math.min(dt, 0.04); kid.lag[i] = clamp(kid.lag[i] + kid.lagV[i] * Math.min(dt, 0.04), -7, 7); } }
        kid.body.set(q, tt, kid.lag); const x = kid.body.mesh; x.position.set(kid.x, 0, kid.z); x.rotation.set(0, kid.yaw, 0); shade.position.set(kid.x, 1.6, kid.z);
    }
    const whole = (() => { const xs = map.isles.map((i) => i.x).concat(0), zs = map.isles.map((i) => i.z).concat(0), a = Math.min(...xs) - 330, b = Math.max(...xs) + 330, c = Math.min(...zs) - 330, d = Math.max(...zs) + 330; return { x: (a + b) / 2, z: (c + d) / 2, hx: (b - a) / 2, hz: (d - c) / 2 }; })();
    function look(dt) {
        fly.k += ((fly.on ? 1 : 0) - fly.k) * (still || !dt ? 1 : 1 - Math.exp(-3.2 * dt)); if (Math.abs((fly.on ? 1 : 0) - fly.k) < 0.002) fly.k = fly.on ? 1 : 0;
        const inside = where === "room", p = eye.pitch, sx = Math.sin(eye.yaw), sz = Math.cos(eye.yaw); let d = Math.min(eye.dist, inside ? 420 : 9e9) * Math.cos(p);
        // never through the lighthouse, and never through the room's wall: come closer instead, and look from a little higher
        const full = d, bb = kid.x * sx + kid.z * sz, r2 = kid.x * kid.x + kid.z * kid.z;
        if (inside) { const Rr = lobby.R - 40, q = bb * bb - r2 + Rr * Rr; d = Math.min(d, -bb + Math.sqrt(Math.max(0, q))); } else { const q = bb * bb - r2 + 192 * 192; if (q > 0) { const u = -bb - Math.sqrt(q); if (u > 0) d = Math.min(d, u); } }
        d = Math.max(d, 70); const wx = kid.x + sx * d, wz = kid.z + sz * d, wy = EYE + (inside ? 40 : 26) + Math.sin(p) * eye.dist + (full - d) * (inside ? 0.2 : 0.3);
        const e = !eye.set || !dt ? 1 : 1 - Math.exp(-9 * dt); eye.x += (wx - eye.x) * e; eye.y += (wy - eye.y) * e; eye.z += (wz - eye.z) * e; const ex = 1 - (1 - e) * (1 - e); eye.lx += (kid.x - Math.sin(eye.yaw) * 60 - eye.lx) * ex; eye.lz += (kid.z - Math.cos(eye.yaw) * 60 - eye.lz) * ex; eye.ly += ((inside ? 168 : 108) - eye.ly) * ex; eye.set = true;
        const k = smooth(fly.k), tn = Math.tan((cam.fov * Math.PI) / 360), tall = Math.max(whole.hz * 1.03, (whole.hx / (W / H)) * 1.02) / tn * (H < 700 ? 1.1 : 1.05), fx = whole.x, fy = tall, fz = whole.z + tall * 0.2;
        cam.position.set(mixN(eye.x, fx, k), Math.pow(eye.y, 1 - k) * Math.pow(fy, k), mixN(eye.z, fz, k)); cam.up.set(0, 1, 0); cam.lookAt(mixN(eye.lx, fx, k), mixN(eye.ly, 0, k), mixN(eye.lz, whole.z - tall * 0.03, k));
        const far = 12000 + 6000 * k; if (cam.near !== (inside ? 8 : 14) || cam.far !== far) { cam.near = inside ? 8 : 14; cam.far = far; cam.updateProjectionMatrix(); } A.fogA.value = 1500 + 9000 * k; A.fogB.value = 6200 + 16000 * k;
    }
    /** Room for a panel: the picture slides over (share of the width) or up (share of the height), so the student stays in sight beside it. */
    function shift(dt) {
        const e = still || !dt ? 1 : 1 - Math.exp(-7 * dt), a = side, b = tall0; side += (sideTo - side) * e; tall0 += (tallTo - tall0) * e; if (Math.abs(sideTo - side) < 0.001) side = sideTo; if (Math.abs(tallTo - tall0) < 0.001) tall0 = tallTo;
        if (a === side && b === tall0 && !shift.again) return; shift.again = false; if (side || tall0) cam.setViewOffset(W, H, W * side, H * tall0, W, H); else cam.clearViewOffset();
    }
    const sparks = [];   // little lights that fly: from an answer to the lamp
    function shineAll(ts) {
        let i = 0; const put = (x, y, z, s, c) => { if (i < N) shine.put(i++, x, y, z, s, c); }, AM = rgb("#FFC766");
        put(0, 676, 0, 420 + 420 * ready + 900 * flash, G.mul(AM, 0.35 + 0.5 * ready + 0.4 * flash)); home.bowls.forEach((b, k) => put(b[0], b[1], b[2], 60 + 100 * b[3], G.mul(rgb(map.cats[k].tint), 0.2 + 0.25 * b[3]))); gateLamps.forEach((l) => { const k = gates[l[4]].k; put(l[0], l[1], l[2], 60 * k, G.mul(l[3], 0.4 * k)); });
        isles.forEach((q) => { const near = Math.hypot(q.i.x - kid.x, q.i.z - kid.z); q.q.lamps.forEach((l, k) => { if (l[3]) put(q.i.x + l[0], l[1], q.i.z + l[2], (near > 1500 ? 150 : 96) * (still ? 1 : 1 + 0.05 * Math.sin(t * 5 + k * 2 + q.i.n)), G.mul(AM, 0.62)); }); });
        if (o.next && isles.has(o.next)) { const n = isles.get(o.next).i, k = still ? 0.8 : 0.65 + 0.35 * Math.sin(t * 2.4); for (let j = 0; j < 7; j++) put(n.x, 190 + j * 34, n.z, 74 - j * 7, G.mul(rgb("#FFE3A8"), k * (0.5 - j * 0.055))); }   // a pillar of light over the suggested one
        for (let j = 0; j < Math.min(5, carried); j++) { const a = (still ? 0 : t * 1.6) + (TAU * j) / Math.min(5, carried); put(kid.x + Math.sin(a) * 34, 92 + 5 * Math.sin(t * 3 + j), kid.z + Math.cos(a) * 34, 46, G.mul(rgb("#FFD98A"), 0.85)); }   // the lights they are carrying
        for (let j = sparks.length - 1; j >= 0; j--) { const s = sparks[j], u = (ts - s.at) / s.ms; if (u >= 1) { sparks.splice(j, 1); if (s.then) s.then(); continue; } if (u < 0) continue; const e = smooth(u); put(mixN(s.a[0], s.b[0], e), mixN(s.a[1], s.b[1], e) + Math.sin(Math.PI * u) * s.up, mixN(s.a[2], s.b[2], e), s.size * (0.7 + 0.5 * Math.sin(Math.PI * u)), s.c); }
        while (i < N) shine.put(i++, 0, 0, 0, 0, [0, 0, 0]); shine.done();
    }
    const V = new T.Vector3();
    /** Is the lighthouse between the picture and this island? */
    const behind = (i) => { const cx = cam.position.x, cz = cam.position.z, dx = i.x - cx, dz = i.z - cz, u = clamp(-(cx * dx + cz * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(cx + dx * u, cz + dz * u) < 165; };
    function labels() {   // where the names of islands belong on the page (the page draws them, so they stay sharp and readable)
        if (!on.label) return; const l = [];
        if (where === "world") isles.forEach((q) => { const d = Math.hypot(q.i.x - cam.position.x, cam.position.y, q.i.z - cam.position.z); if (fly.k < 0.5 && ((d > 2300 && q.i.code !== o.next) || behind(q.i))) return; V.set(q.i.x, fly.k > 0.5 ? 60 : 176, q.i.z).project(cam); if (V.z > 1 || Math.abs(V.x) > 1.04 || Math.abs(V.y) > 1.04) return; l.push({ code: q.i.code, x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H, d, st: q.s.st, lamps: q.s.lamps, tint: map.cats.find((c) => c.id === q.i.cat).tint, up: fly.k > 0.5 }); });
        else l.push(...lobby.labels(cam, V, W, H));
        l.sort((a, b) => a.d - b.d); say("label", l, fly.k > 0.5);
    }
    /** The lit lamps nearest the student throw real light on what is round them. */
    function lampsNear() {
        const l = where === "room" ? [[0, 210, 0, 0.3 + 0.5 * ready]] : [...home.bowls.map((b) => [b[0], 74, b[2], 0.25 + 0.7 * b[3]]), ...[...isles.values()].filter((q) => q.s.lamps).map((q) => [q.i.x, 104, q.i.z, 0.45 + 0.3 * q.s.lamps])].map((q) => [...q, Math.hypot(q[0] - kid.x, q[2] - kid.z)]).sort((a, b) => a[4] - b[4]);
        for (let i = 0; i < LAMPS; i++) { const q = l[i]; if (q) { A.lampP.value[i].set(q[0], q[1], q[2]); A.lampK.value[i] = q[3]; } else A.lampK.value[i] = 0; }
    }
    function weather() {   // the light of the sky, the sea and the fog for how ready the student is
        const edge = sky.set(ready); A.fogC.value.setRGB(...edge); sea.u.far.value.setRGB(...edge); sea.u.near.value.setRGB(...G.lerp(rgb("#0D2658"), rgb("#28599C"), 0.15 + ready * 0.7));
        pool();
    }
    weather();
    function scenery() {
        const inside = where === "room"; world.visible = !inside; room.visible = inside; (inside ? room : world).add(sky.x, sea.x);   // through the archways it is the same sky and sea
        // the student's character is lit by the stage's own lights, everything else by A: the same sun for both
        const L = inside ? { d: [-120, 420, 260], sun: rgb("#FFE3B8"), k: 0.62, sky: G.mul(rgb("#C9D8FF"), 0.62), low: G.mul(rgb("#8A7BB8"), 0.5) } : { d: [-300, 330, -220], sun: G.lerp(rgb("#C3D4FF"), rgb("#FFC890"), clamp(0.35 + ready, 0, 1)), k: 0.75 + 0.55 * ready, sky: G.mul(G.lerp(rgb("#9FBDF8"), rgb("#D9DCF5"), ready), 0.62 + 0.25 * ready), low: G.mul(G.lerp(rgb("#4F68AE"), rgb("#A98BB0"), ready), 0.5) };
        A.sunD.value.set(...G.unit(L.d)); A.sunC.value.setRGB(...G.mul(L.sun, L.k)); A.skyC.value.setRGB(...L.sky); A.lowC.value.setRGB(...L.low);
        sun.position.set(...L.d); sun.color.setRGB(...L.sun); sun.intensity = 1.9 * L.k + 0.5; fill.intensity = inside ? 1.5 : 1.35 + 0.5 * ready; fill.color.setRGB(...rgb("#C9D8FF")); fill.groundColor.setRGB(...rgb("#5A5C90")); S.back.intensity = 1; S.back.position.set(240, 200, 260); S.warm.intensity = 0.7;
        ren.setClearColor(A.fogC.value, 1); lampsNear();
    }

    /* ---------- time ---------- */
    let slow = 0, drawn = 0, sum = 0, warm = 0;
    function size() { const r = box.getBoundingClientRect(), w = Math.max(2, Math.round(r.width)), h = Math.max(2, Math.round(r.height)); W = w; H = h; const px = Math.min(SHARP[Math.min(tier, 3)], (window.devicePixelRatio || 1) * (tier ? 1 : 1.0001)); ren.setPixelRatio(1); ren.setSize(Math.round(w * px), Math.round(h * px), false); cam.aspect = w / h; cam.fov = w < h ? 62 : 50; cam.updateProjectionMatrix(); ren.setViewport(0, 0, Math.round(w * px), Math.round(h * px)); ren.setScissorTest(false); shift.again = true; }
    function frame(ts, step) {
        if (dead) return; const dt = step != null ? step : last ? Math.min(0.06, (ts - last) / 1000) : 0; last = ts; t += dt;
        walk(dt); pose(ts, dt); look(dt); shift(dt); lookFor();
        sea.u.t.value = still ? 0 : t; sea.u.eye.value.copy(cam.position); sky.x.position.set(cam.position.x, 0, cam.position.z);
        if (where === "room") lobby.tick(t, dt, cam); else {
            // a gateway folds away while it stands between the student and the picture
            gates.forEach((q) => { const c1 = (cam.position.x - q.x) * q.nx + (cam.position.z - q.z) * q.nz, k1 = (kid.x - q.x) * q.nx + (kid.z - q.z) * q.nz, by = Math.hypot(kid.x - q.x, kid.z - q.z), far = Math.hypot(cam.position.x - q.x, cam.position.z - q.z), off = !fly.on && ((c1 * k1 < 0 && by < 480) || far < 190); q.k = still || !dt ? (off ? 0 : 1) : clamp(q.k + (off ? -dt : dt) / 0.18, 0, 1); q.g.visible = q.k > 0.02; if (q.g.visible) q.g.scale.set(1, q.k, 1); }); beam.x.rotation.y = still ? 0.5 : t * 0.22; flash = Math.max(0, flash - dt / 2.2); beam.m.uniforms.k.value = 0.1 + 0.3 * ready * (1 - 0.35 * ready) + 0.14 * lampShare() + 0.6 * flash; shineAll(ts); arcs(dt, spot && spot.kind === "isle" && !fly.on ? spot.code : "");
            mills.forEach(({ x, by }) => { const A = new T.Matrix4(), B = new T.Matrix4(); by.forEach((i, k) => { const m = isles.get(i.code).q.mill, s = isles.get(i.code).s; A.makeRotationY(m[3]); B.makeRotationZ((still ? 0.4 : t * (0.35 + 0.25 * s.lamps)) + k); A.multiply(B); A.setPosition(i.x + m[0], m[1], i.z + m[2]); x.setMatrixAt(k, A); }); x.instanceMatrix.needsUpdate = true; });
            isles.forEach((q) => { if (q.pop < 1) { q.pop = Math.min(1, q.pop + dt / 0.7); const e = still ? 1 : 1 + 0.12 * Math.sin(q.pop * Math.PI * 2.2) * (1 - q.pop); [q.land, q.glow].forEach((x) => x && x.scale.set(1, e, 1)); } });
        }
        if (drawn % 20 === 0) lampsNear(); labels(); ren.render(scene, cam); drawn++;
        if (!o.manual && dt > 0) { warm++; if (warm > 30) { sum += dt; slow += dt > 0.045 ? 1 : 0; if (warm % 60 === 0) { if (slow > 34) { if (tier < 3) { tier++; size(); } else if (sum / 60 > 0.12) { quit("slow"); return; } } slow = 0; sum = 0; } } }
    }
    const loop = (ts) => { if (dead) return; raf = requestAnimationFrame(loop); if (hidden || document.hidden) { last = 0; return; } frame(ts); };

    /* ---------- where they are ---------- */
    function stand(w, to) {
        where = w; route = null; keys.clear(); eye.set = false; spotKey = "-";
        if (w === "room") { Object.assign(kid, lobby.start, { go: 0 }); eye.yaw = lobby.start.yaw + Math.PI; eye.pitch = 0.07; }
        else { const c = map.cats.find((x) => x.id === to) || map.cats.find((x) => x.codes.includes(to || o.next)) || map.cats[0], i = to && isles.get(to); if (i) { const a = i.walks[0]; kid.x = i.i.x + Math.sin(a) * 150; kid.z = i.i.z + Math.cos(a) * 150; kid.yaw = a + Math.PI; } else { kid.x = Math.sin(c.yaw) * 480; kid.z = -Math.cos(c.yaw) * 480; kid.yaw = Math.atan2(Math.sin(c.yaw), -Math.cos(c.yaw)); } eye.yaw = kid.yaw + Math.PI; eye.pitch = 0.13; land.slide(kid, 0, 0); }
        fly.on = false; fly.k = 0; scenery(); say("moved", w);
    }
    size(); box.append(canvas); stand(o.where || "room", o.to);
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => { size(); if (o.manual) frame(last, 0); }) : null; if (ro) ro.observe(box);

    /* ---------- dragging to look round, and tapping to walk ---------- */
    const down = (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId, yaw: eye.yaw, pitch: eye.pitch }; dragged = 0; try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ } };
    const move = (e) => { if (!drag || e.pointerId !== drag.id || fly.on) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; dragged = Math.max(dragged, Math.hypot(dx, dy)); if (dragged > 6) { eye.yaw = drag.yaw - dx * 0.0052; eye.pitch = clamp(drag.pitch + dy * 0.0035, 0.02, 0.95); } };
    const up = (e) => { if (!drag || e.pointerId !== drag.id) return; drag = null; if (dragged <= 6) tap(e.clientX, e.clientY); };
    const hit = new T.Vector3(), aim = new T.Vector3();
    function tap(px, py) {
        const r = box.getBoundingClientRect(); aim.set(((px - r.left) / r.width) * 2 - 1, 1 - ((py - r.top) / r.height) * 2, 0.5).unproject(cam).sub(cam.position).normalize(); if (aim.y > -0.01 && where !== "room") return;
        hit.copy(aim).multiplyScalar(aim.y < -0.01 ? -cam.position.y / aim.y : 4000).add(cam.position); const ray = { o: cam.position, v: aim };
        if (where === "room") { const s = lobby.tap(ray, hit); if (s) { route = { pts: [s], i: 0 }; } return; }
        if (fly.on) { let b = null, bd = 420; map.isles.forEach((i) => { const d = Math.hypot(i.x - hit.x, i.z - hit.z); if (d < bd) { bd = d; b = i; } }); if (b) say("use", { kind: "map", code: b.code }); return; }
        const s = land.snap(hit.x, hit.z); if (s.d > 260 || Math.hypot(hit.x - kid.x, hit.z - kid.z) > 2200) return; const to = land.placeAt(s.x, s.z); route = { pts: land.way(kid.x, kid.z, to, [s.x, s.z]), i: 0 };
    }
    canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", () => { drag = null; });
    const wheel = (e) => { e.preventDefault(); eye.dist = clamp(eye.dist * (1 + clamp(e.deltaY, -60, 60) * 0.003), 210, 620); }; canvas.addEventListener("wheel", wheel, { passive: false });

    function quit(why) { if (dead) return; stop(); say("gone", why); }
    function stop() { if (dead) return; dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); ends.forEach((f) => { try { f(); } catch { /* going away */ } }); scene.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); ren.dispose(); try { ren.forceContextLoss(); } catch { /* fine */ } canvas.remove(); }
    if (!o.manual) raf = requestAnimationFrame(loop);

    const stopAt = (c) => { const i = isles.get(c), a = i.walks[0]; return [i.i.x + Math.sin(a) * 92, i.i.z + Math.cos(a) * 92]; };
    return {
        canvas, get where() { return where; }, get spot() { return spot; }, get tier() { return tier; }, map, frame, stop, wear,
        go(w, to) { if (!dead) stand(w, to); },
        /** Walk there on foot, the whole way. */
        walkTo(c, then) { if (where !== "world") return; if (c === "home") { route = { pts: land.way(kid.x, kid.z, "home", [0, -290]), i: 0, fast: true, then }; return; } if (!isles.has(c)) return; route = { pts: land.way(kid.x, kid.z, c, stopAt(c)), i: 0, fast: true, then }; },
        sail(c) { if (!isles.has(c)) return; stand("world", c); },
        /** Something changed on an island: a lamp was lit, or class data moved it on. */
        lit(c, s) { o.isles = Object.assign({}, o.isles, { [c]: Object.assign(state(c), s) }); const q = isles.get(c); if (!q) return; build(q.i); boards(); pool(); },
        setReady(v, cats) { ready = clamp(v, 0, 1); if (cats) o.cats = cats; weather(); scenery(); tower(); lobby.refresh(); },
        next(c) { o.next = c; },
        over(v) { fly.on = !!v && where === "world"; route = null; }, get flying() { return fly.on; },
        play(m) { kid.move = m; kid.mt = last || performance.now(); },
        key(k, d) { if (d) keys.add(k); else keys.delete(k); }, letGo() { keys.clear(); drag = null; },
        /** A spark from the student to a lamp on this island; then() when it gets there. */
        spark(c, lamp, then) { const q = isles.get(c); if (!q) return; const l = q.q.lamps[lamp]; sparks.push({ a: [kid.x, 110, kid.z], b: [q.i.x + l[0], l[1], q.i.z + l[2]], at: last || performance.now(), ms: still ? 1 : 700, up: 60, size: 70, c: G.mul(rgb("#FFD98A"), 0.95), then }); },
        /** Turn to the lamp of the island they are on. */
        face(c) { const q = isles.get(c); if (q) { const a = Math.atan2(q.i.x - kid.x, q.i.z - kid.z); kid.yaw = a; } },
        /** The lights they carried go up into the lighthouse, one after another; then() when the last is in. */
        bring(n, then) { const at = last || performance.now(); for (let i = 0; i < n; i++) sparks.push({ a: [kid.x + 14 * Math.sin(i * 2.4), 120, kid.z + 14 * Math.cos(i * 2.4)], b: [0, 676, 0], at: at + (still ? 0 : i * 260), ms: still ? 1 : 1500, up: 120, size: 90, c: G.mul(rgb("#FFD98A"), 0.95), then: () => { flash = 1; if (i === n - 1 && then) then(); } }); },
        carry(n) { carried = n; },
        /** Room for a panel at the side (a share of the width) or at the bottom (of the height). */
        room(w, h) { sideTo = w || 0; tallTo = h || 0; },
        pause(v) { hidden = !!v; }, turn(a) { eye.yaw += a; },
        /** For tests: where things are, and how much is drawn. */
        debug: { kid, eye, cam, scene, info: () => ({ calls: ren.info.render.calls, tris: ren.info.render.triangles, tier, drawn, mem: ren.info.memory.geometries }), land, isles, put(x, z, yaw) { kid.x = x; kid.z = z; if (yaw != null) { kid.yaw = yaw; eye.yaw = yaw + Math.PI; } eye.set = false; }, routeOf: () => route },
    };
}
