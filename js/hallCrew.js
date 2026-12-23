/* The student's own two in the hall: their character on the Make it yours podium, and the pet that keeps them company and leads them to what
   is due. A student with no pet is led by a small floating lantern in Anchor Board's own colors (it is not for sale in the Store).
   makeCrew(T, x) -> { dress(you), play(name), step(dt, t, P, aspect, hide, lead, sit), hit(p, d), shine(on), busy, info(), end() }.
   x: { scene, calm, C, me ({ x, y, z, yaw }: where the character stands, or null: no podium), home ({ x, z }: where the pet waits when the hall
   opens), land (js/hallKit.js ground) }.
   dress: you.look (js/buddy.js), you.pet (js/pets3d.js; "" or one with no 3D shape: the lantern), you.sign (a few words, or ""). Only what
   changed is made again. The teacher is never dressed, so nothing is drawn.
   step: once before each picture. P: the camera. hide: put the pet away. lead: { on, k, len, at(k, out) }: it goes ahead on that path and ends
   at sit. sit: { x, z } where it waits beside a stop, or null. Otherwise it stays ahead of the student and to the left, on the open floor.
   hit: how far along a ray (p, unit d) a tap means the pet, or Infinity. info: { id ("light": the lantern), x, z, hidden, sign }, or null.
   Eight draws at most, whatever the pet: a pet is one shape whose parts move on the graphics chip (like js/crowd3d.js), then its reflection, the
   character and its reflection, the soft shadows, and the sign; you.hd and you.hn (a crown, a balloon...) are one more shape and its reflection. */
import * as Buddy from "./buddy.js?v=2";
import * as G from "./shape3d.js?v=2";
import { geo, KINDS, setFrame } from "./kid3d.js?v=5";
import { makeCrowd } from "./crowd3d.js?v=3";
import { makeThing, has3d } from "./pets3d.js?v=4";
const { D2R, TAU, WORLD, rgb, tint, mul, light, lathe, ell, ring, tube, turned, merge, smooth, clamp, mixN } = G;

/** big: how much bigger than in the Store. ahead: how far in front of you it keeps. lead: the same while it shows the way (any nearer and the bottom of the picture cuts it off). seat: how high it sits beside a stop, up where you are looking. parts: room for the moving parts of a pet, so most share one shader. */
const BIG = 1.3, AHEAD = 228, LEAD = 195, SEAT = 63, PARTS = 12, FLY = new Set(["pe-bot", "pe-ghost", "pe-dragon", "light"]);
/** Good places to keep you company, best first: how far to the side (1 is the edge of the view, + is left), and how far off. The last few, past 1, are beside and behind you however narrow the view is, for when you face a wall. */
const FIRST = [[-0.24, 300], [0.34, 320]];   // where it waits when you walk in: out ahead and to the right, clear of the tips at the bottom left
const SPOTS = [[0.5, AHEAD], [0.56, 188], [-0.56, 212], [0.42, 164], [-0.42, 164], [0.36, 154], [-0.36, 154], [0.62, 158], [-0.62, 160], [0.78, 132], [-0.78, 132], [1.5, 96], [-1.5, 96], [2.4, 96], [-2.4, 96], [3.6, 92], [-3.6, 92]];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- a pet as one shape: every point knows which part it belongs to and how it shines ---------- */
const fake = (kind) => ({ userData: { kind }, dispose() {} });   // only the kind of surface is wanted, not a material
/** list: [matrix, [[kind (js/kid3d.js KINDS, or one of its own), shape], ...]] for each part. */
export function gather(T, list) {
    const N = [], M = [], all = []; list.forEach(([, shapes], i) => shapes.forEach(([kind, g]) => {
        const k = kind.rim ? kind : KINDS[kind] || KINDS.cloth, how = [255 * (k.basic ? 1 : k.roughness), 255 * (k.metalness || 0), k.basic ? 255 : 255 * (k.emit || 0), 255 * (k.rim || 0)].map(Math.round); all.push(g);
        for (let a = 0; a < g.p.length; a += 3) { N.push(i); M.push(...how); }
    })); const g = geo(T, merge(all)); g.setAttribute("aN", new T.BufferAttribute(new Float32Array(N), 1)); g.setAttribute("aM", new T.BufferAttribute(new Uint8Array(M), 4, true)); return g;
}
export function coat(T, at) {
    const m = new T.MeshStandardMaterial({ vertexColors: true }); m.customProgramCacheKey = () => "hall-pet" + at.length; m.onBeforeCompile = (s) => {
        s.uniforms.uG = { value: at };
        s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute float aN;attribute vec4 aM;uniform mat4 uG[${at.length}];varying vec4 vM;`).replace("#include <beginnormal_vertex>", "mat4 gm=uG[int(aN+.5)];vM=aM;vec3 objectNormal=mat3(gm)*normal;").replace("#include <begin_vertex>", "vec3 transformed=(gm*vec4(position,1.)).xyz;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vM;").replace("#include <roughnessmap_fragment>", "float roughnessFactor=max(.06,vM.x);").replace("#include <metalnessmap_fragment>", "float metalnessFactor=vM.y;")
            .replace("#include <opaque_fragment>", "float fc=saturate(dot(normalize(vViewPosition),normal)),rf=pow(1.-fc,2.6);\noutgoingLight+=vec3(.62,.78,1.)*(.35+.65*diffuseColor.rgb)*rf*vM.w*(.55+.45*normal.y);outgoingLight=mix(outgoingLight+diffuseColor.rgb*vM.z*.6,diffuseColor.rgb*(.8+.3*fc),step(.9,vM.z));\n#include <opaque_fragment>");
    }; return m;
}
/** Something from the Store, taken apart: [[where a part is now, its shapes], ...], and the clock that moves the parts. */
export function apart(T, id) { const th = makeThing(T, fake, id), list = th.root.children.map((g) => [g.matrix, g.children.map((m) => { const b = m.geometry, a = (n) => b.getAttribute(n).array; return [m.material.userData.kind, { p: a("position"), n: a("normal"), c: a("color"), t: a("uv"), i: b.index.array }]; })]); th.tick(0.6);; return { list, tick: th.tick, moves: th.moves, top: 0 }; }
/** How far a hat or hair stands over the head, so a crown or a halo floats clear of it: the same numbers as js/buddy3d.js LIFT. */
export const LIFT = (o) => ({ 1: 3, 2: 13, 3: 9, 5: 6, 6: 14, 7: 9 }[o.a] || (o.a === 0 || o.a === 4 ? { 1: 9, 2: 5, 4: 5 }[o.h] || 2 : 2));
/** An arm up to hold what is in the hand, as on their page (js/kid3d.js "hold"). */
export function holding(q) { const w = clamp(1 - Math.abs(q.rSh[2] + 4) / 60, 0, 1); q = Object.assign({}, q); q.rSh = [q.rSh[0] - 26 * w, q.rSh[1], q.rSh[2] - 16 * w]; q.rEl = [q.rEl[0] - 58 * w, q.rEl[1], q.rEl[2]]; return q; }
/** Put what they wear on their head or hold where it goes on a body standing like b (js/kid3d.js bones). q: { id, held, at }. hop: LIFT of their look. Where: as in js/buddy3d.js. */
export function onThem(q, b, hop, t) {
    if (q.held) { const k = b.r, up = q.id === "ex-balloon"; setFrame(q.at, [0, 1, 2].map((n) => k.wr[n] - k.W[1][n] * 4.4 + k.W[2][n] * 0.8), up ? WORLD : turned(WORLD, [0, 0, 6]), up ? 0.92 : 0.98); }
    else { const N = b.N, d = 26 + hop + 1.4 * Math.sin(t * 2.2); setFrame(q.at, [0, 1, 2].map((n) => b.head[n] + N[1][n] * d), turned(N, [q.id === "ex-halo" ? 8 : 4, t * 24, 0]), 0.94); }
}
/** Soft shadows and soft light, in one draw: flat(i, ...) one lying on a floor, up(i, ...) one standing in the air, shade(i, color, how strong) for one that is light and not shadow. n: how many. x: the mesh. */
export function softs(T, scene, n) {
    const white = new T.Color(), M = new T.Matrix4(), g = geo(T, G.surf(1, 1, (u, v) => [u - 0.5, v - 0.5, 0], [1, 1, 1], { round: false, flip: false })), k = new T.InstancedBufferAttribute(new Float32Array(n), 1), m = new T.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, side: T.DoubleSide,
        vertexShader: "attribute float aK;varying vec2 p;varying vec3 q;varying float k;void main(){p=position.xy*2.;q=instanceColor;k=aK;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}",
        fragmentShader: "varying vec2 p;varying vec3 q;varying float k;void main(){float s=1.-length(p);if(s<=0.)discard;float d=k*s*s*(3.-2.*s),g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;gl_FragColor=vec4(q*s*s*s+vec3(.006,.014,.06)*d+g/200.*s,d);}" });
    g.setAttribute("aK", k); const s = new T.InstancedMesh(g, m, n); s.frustumCulled = false; s.renderOrder = 5; M.makeScale(0, 0, 0); for (let i = 0; i < n; i++) { s.setMatrixAt(i, M); s.setColorAt(i, white.setRGB(0, 0, 0)); } scene.add(s);
    /** Flat on the floor at a, y, b; w across, d deep; k how dark. */
    return { x: s, flat(i, a, y, b, w, d, dark) { M.set(w, 0, 0, a, 0, 0, 1, y, 0, -d, 0, b, 0, 0, 0, 1); s.setMatrixAt(i, M); k.array[i] = dark; k.needsUpdate = true; s.instanceMatrix.needsUpdate = true; },
        /** Standing in the air, turned to yaw. */
        up(i, a, y, b, w, yaw) { const c = Math.cos(yaw) * w, q = Math.sin(yaw) * w; M.set(c, 0, 0, a, 0, w, 0, y, -q, 0, 1, b, 0, 0, 0, 1); s.setMatrixAt(i, M); s.instanceMatrix.needsUpdate = true; },
        shade(i, c, v) { s.setColorAt(i, white.setRGB(c[0] * v, c[1] * v, c[2] * v)); s.instanceColor.needsUpdate = true; }, end() { scene.remove(s); g.dispose(); m.dispose(); s.dispose(); } };
}
/** The helper for a student with no pet: a ship's lantern, adrift. Same shape of answer as makeThing, already taken apart. */
function lantern(T, C) {
    const navy = tint(C.nv, C.bl, 0.62), deep = tint(C.nv, C.bl, 0.2), gold = light(C.am, 0.12), brass = { roughness: 0.3, rim: 0.45, emit: 0.7 }, hot = rgb("#FFF0C2"), body = [], core = [], hoop = [], put = (k, g, to = body) => to.push([k, g]);
    put("gloss", lathe([0, 0, 0], [[0, 0], [2.6, 0.1], [4.8, 0.9], [6, 2.2], [6.2, 3.4], [5.4, 4.2], [0, 4.4]], (u, v) => tint(deep, navy, smooth(v * 1.4)), { nu: 24 })); put(brass, ring([0, 3.6, 0], WORLD, 6, 0.55, gold, { nu: 8, nv: 32 }));
    put("gloss", lathe([0, 0, 0], [[5, 14], [6.4, 14.2], [6.7, 15], [5.6, 16.6], [3.2, 18], [2, 18.8], [1.7, 19.8], [0, 20.2]], (u, v) => tint(navy, light(C.bl, 0.18), smooth(v)), { nu: 24 })); put(brass, ring([0, 14.7, 0], WORLD, 6.5, 0.55, gold, { nu: 8, nv: 32 }));
    for (let i = 0; i < 4; i++) { const a = (TAU * (i + 0.5)) / 4, s = Math.sin(a), c = Math.cos(a); put("gloss", tube([[s * 5.5, 3.8, c * 5.5], [s * 6.5, 9, c * 6.5], [s * 5.8, 14.6, c * 5.8]], 0.55, navy, { nu: 7, nv: 8 })); }
    put("glow", ell([0, 9.2, 0], [4.7, 5.1, 4.7], (u, v) => tint(hot, C.am, smooth(Math.abs(v - 0.46) * 2.1)), { nu: 22, nv: 16 }), core); put("glow", ell([0, -1.7, 0], [1.1, 1.5, 1.1], C.am, { nu: 10, nv: 8 }));
    put(brass, ring([0, 2.6, 0], turned(WORLD, [90, 0, 0]), 2.7, 0.55, gold, { nu: 8, nv: 24 }), hoop);
    const at = [new T.Matrix4(), new T.Matrix4(), new T.Matrix4()]; at[2].makeRotationZ(0).setPosition(0, 19.6, 0);
    return { list: [[at[0], body], [at[1], core], [at[2], hoop]], top: 25, tick(t) { const k = 1 + 0.035 * Math.sin(t * 2.6), a = 0.24 * Math.sin(t * 1.9), c = Math.cos(a), s = Math.sin(a); at[1].set(k, 0, 0, 0, 0, k, 0, 9.2 * (1 - k), 0, 0, k, 0, 0, 0, 0, 1); at[2].set(c, -s, 0, 0, s, c, 0, 19.6, 0, 0, 1, 0, 0, 0, 0, 1); } };
}
/** Where a pet on foot sits beside a stop: a little stool that comes up out of the floor. */
function stool(C) {
    const navy = tint(C.nv, C.bl, 0.35), H = SEAT; return [["gloss", lathe([0, 0, 0], [[10, 0], [10, 1.4], [8.6, 2.4], [3, 3.4], [2, 5]], navy, { nu: 24 })], ["metal", lathe([0, 0, 0], [[1.7, 3], [1.7, H - 6]], (u, v) => mul(rgb("#9FB4CE"), 0.4 + 0.6 * v), { nu: 12 })],
        ["gloss", lathe([0, 0, 0], [[2, H - 8], [9, H - 6.4], [12.4, H - 5], [12.8, H - 2.6]], navy, { nu: 28 })], ["cloth", lathe([0, 0, 0], [[12.6, H - 3], [12.9, H - 1.6], [11.8, H - 0.3], [9, H], [0, H]], tint(C.bl, C.lt, 0.16), { nu: 28 })], ["glow", ring([0, H - 3.2, 0], WORLD, 12.8, 0.65, C.am, { nu: 6, nv: 36 })]];
}

export function makeCrew(T, x) {
    const { scene, calm, C, me, land } = x; let shiny = true, now = 0;
    const mirror = (m) => { const q = new T.Mesh(m.geometry, m.material); q.scale.y = -1; q.frustumCulled = false; q.renderOrder = -1; q.visible = false; scene.add(q); return q; };

    /* ---------- soft shadows (0 the pet's, 1 the character's) and the lantern's light (2 on the floor, 3 in the air), in one draw ---------- */
    let soft = null;

    /* ---------- the character ---------- */
    let crowd = null, kid = null, look = null, worn = null; const act = { m: "", at: 0, next: 6, n: 0, turn: 0, wait: 1, seen: false, met: false };
    function dressKid(v) {
        if (kid) { scene.remove(kid.twin); kid.b.dispose(); } crowd = crowd || makeCrowd(T); const b = crowd.body(v, 0.4), m = b.mesh, how = m.material, was = how.onBeforeCompile; m.castShadow = false; m.position.set(me.x, me.y, me.z); m.rotation.y = me.yaw * D2R; scene.add(m);   // the hall's shadows are drawn once, so a cast one would stay behind when it moves
        how.onBeforeCompile = (s) => { was(s); s.fragmentShader = s.fragmentShader.replace("outgoingLight*=uFade;", "outgoingLight=mix(outgoingLight*vec3(1.42,1.17,.85),diffuseColor.rgb*1.05,.4)*uFade;"); }; how.customProgramCacheKey = () => "crowd-warm"; b.uni.uGlow.value.setRGB(0.2, 0.14, 0.07);   // lit by the arch's warm bulbs, not the blue night: this is them, in their own colors
        const twin = mirror(m); twin.position.set(me.x, -me.y, me.z); twin.rotation.y = me.yaw * D2R; twin.visible = shiny; kid = { b, twin }; soft.flat(1, me.x, me.y + 0.7, me.z, 46, 40, 0.8);
    }
    /** What they wear on their head (hd: a crown, a halo) and hold (hn: a balloon, a trophy), as one more shape. Where: as in js/buddy3d.js. */
    function wear(hd, hn) {
        if (worn) worn.end(); worn = null; const L = [hd, hn].map((id) => (/^ex-/.test(id || "") && has3d(id) ? id : "")); if (!kid || !(L[0] || L[1])) return;
        const was = G.detail(0.55), Q = []; try { L.forEach((id, k) => { if (id) Q.push(Object.assign(apart(T, id), { id, held: k === 1, at: { matrix: new T.Matrix4() } })); }); } finally { G.detail(was); }
        const warm = (kind) => { const k = KINDS[kind] || KINDS.cloth; return k.basic ? kind : { roughness: k.roughness, metalness: 0.4 * (k.metalness || 0), emit: (k.emit || 0) + 0.5, rim: (k.rim || 0) + 0.1 }; };   // lit by the arch's bulbs, like the rest of them
        const list = Q.flatMap((q) => q.list.map(([w, parts]) => [w, parts.map(([kind, shape]) => [warm(kind), shape])])), at = list.map(() => new T.Matrix4()), g = gather(T, list), m = coat(T, at), mesh = new T.Mesh(g, m), root = new T.Matrix4().makeRotationY(me.yaw * D2R).setPosition(me.x, me.y, me.z), M2 = new T.Matrix4(); mesh.frustumCulled = false; scene.add(mesh); const twin = mirror(mesh); twin.visible = shiny; const hop = LIFT(kid.b.look);
        worn = { twin, held: !!L[1], set(b, t) { let i = 0; for (const q of Q) {
            onThem(q, b, hop, t); q.tick(t); M2.multiplyMatrices(root, q.at.matrix); for (const [part] of q.list) at[i++].multiplyMatrices(M2, part);
        } }, end() { scene.remove(mesh); scene.remove(twin); g.dispose(); m.dispose(); } };
    }
    /** Stand like this, with all they wear. */
    const pose = (q, t) => {
        if (worn && worn.held) q = holding(q);
        const b = kid.b.set(q, t); if (worn) worn.set(b, t);
    };
    const play = (name) => { if (calm || !kid || !Buddy.MOVES[name] || (act.m === name && now - act.at < 1)) return; act.m = name; act.at = now; act.next = now + 11; };
    /** Alive: it breathes, looks at you as you pass, waves when you come close, and does a small move now and then. Nobody looking: it rests. */
    function stepKid(dt, t, P) {
        const dx = P.x - me.x, dz = P.z - me.z, d = Math.hypot(dx, dz), front = wrap(Math.atan2(dx, dz) - me.yaw * D2R), m = Buddy.MOVES[act.m], mt = t - act.at, on = !!m && mt <= m.dur; if (m && !on) act.m = "";
        act.seen = d < 90 || dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw) > 0.3 * d; if (d > 300) act.met = false; else if (!act.met && d < 215 && act.seen && Math.abs(front) < 1.2) { act.met = true; if (!on) play("wave"); }
        if (!act.m && t > act.next) { if (act.seen && d < 460) play(["hop", "wave", "dance", "hop", "cheer"][act.n++ % 5]); act.next = t + 11; }
        const want = act.m || d > 460 ? 0 : clamp(front / D2R, -52, 52) * smooth((2.4 - Math.abs(front)) / 0.7) * 0.8; act.turn += (want - act.turn) * (1 - Math.exp(-4.5 * dt)); act.wait += dt; if (!act.seen || act.wait < (act.m || d < 260 ? 0.015 : 0.08)) return; act.wait = 0;
        const q = Buddy.poseAt(act.m, t - act.at, t); q.neck[1] += act.turn; pose(q, t);
    }

    /* ---------- the pet: what it is made of ---------- */
    let pet = null; const place = new T.Group(); place.rotation.order = "YXZ";
    function makePet(id) {
        if (pet) pet.end(); const was = G.detail(0.8); let q; try {
            if (id === "light") q = lantern(T, C); else { q = apart(T, id); for (const [m, shapes] of q.list) for (const [, g] of shapes) for (let a = 1; a < g.p.length; a += 3) q.top = Math.max(q.top, g.p[a] + m.elements[13]); }
        } finally { G.detail(was); }
        const fly = FLY.has(id), n = q.list.length, at = Array.from({ length: Math.max(PARTS, n + 1) }, () => new T.Matrix4()), g = gather(T, fly ? q.list : [...q.list, [null, stool(C)]]), m = coat(T, at), mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; scene.add(mesh); const twin = mirror(mesh);
        pet = { id, mesh, twin, fly, top: q.top * BIG, sway: !!(q.moves && q.moves.sway), hops: !!(q.moves && q.moves.hop), tick: q.tick, /** Move every part to where the pet is now; st: how far up the stool is, at a, b. */
            set(st, a, b) { place.updateMatrix(); for (let i = 0; i < n; i++) at[i].multiplyMatrices(place.matrix, q.list[i][0]); if (!fly) at[n].set(st > 0 ? 1 : 0, 0, 0, a, 0, st, 0, 0, 0, 0, st > 0 ? 1 : 0, b, 0, 0, 0, 1); },
            end() { scene.remove(mesh); scene.remove(twin); g.dispose(); m.dispose(); } };
        pet.tick(0.6); const lit = id === "light"; soft.shade(2, [1, 0.72, 0.28], lit ? 0.34 : 0); soft.shade(3, [1, 0.74, 0.32], lit ? 0.42 : 0); for (const i of [2, 3]) soft.flat(i, 0, 0, 0, 0, 0, 0);
    }

    /* ---------- its sign: painted once, and again only when the words change ---------- */
    let sign = null, words = ""; const TALL = 15;
    function letter(v) {
        words = v; if (!v) { if (sign) sign.mesh.visible = false; return; }
        if (!sign) { const c = document.createElement("canvas"), tex = new T.CanvasTexture(c), g = geo(T, G.surf(1, 1, (u, w) => [u - 0.5, w - 0.5, 0], [1, 1, 1], { round: false, flip: false })), m = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }), mesh = new T.Mesh(g, m); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.rotation.order = "YXZ"; mesh.visible = false; scene.add(mesh); sign = { c, tex, mesh, wide: 1, end() { scene.remove(mesh); g.dispose(); m.dispose(); tex.dispose(); } }; }
        const H = 96, g = sign.c.getContext("2d"), font = '700 56px "Instrument Sans", system-ui, sans-serif'; g.font = font; let s = v; while (g.measureText(s).width > 520 && s.length > 4) s = s.slice(0, -2).trimEnd() + "\u2026"; const W = Math.ceil(g.measureText(s).width) + 68;
        sign.tex.dispose(); sign.c.width = W; sign.c.height = H; sign.wide = W / H; g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.beginPath(); g.roundRect(5, 5, W - 10, H - 10, 26); g.fillStyle = "#0A1C48"; g.fill(); g.lineWidth = 6; g.strokeStyle = "#F2B33D"; g.stroke(); g.fillStyle = "#FFF8E8"; g.fillText(s, W / 2, H / 2 + 3); sign.tex.needsUpdate = true;
    }

    /* ---------- the pet: where it goes ---------- */
    const A = { x: x.home.x, z: x.home.z, y: 0, vx: 0, vz: 0, yaw: 0, tilt: 0, gx: 0, gz: 0, run: false, warp: false, late: 0, think: 0, stuck: 0, ph: 0, up: 0, st: 0, sx: 0, sz: 0, pop: 1, idle: 4, wait: 0, far: 200 }, L = { x: 0, z: 0, vx: 0, vz: 0, on: false }, S = { x: 0, z: 0, yaw: 0 }, O = { x: 0, z: 0 }; let away = false, led = false, moving = false;   // L: the student a moment ago. S: where they were when it last settled down
    const halfOf = (aspect) => Math.atan(Math.tan((aspect < 0.8 ? 39 : 33) * D2R) * aspect);
    /** Is it somewhere you can see it, out of the middle of your view, not too near and not too far? */
    function fine(P, half) { const a = wrap(Math.atan2(P.x - A.x, P.z - A.z) - P.yaw) / half, d = Math.hypot(P.x - A.x, P.z - A.z); return d > 172 && d < 300 && ((a > 0.2 && a < 0.84) || (a < -0.3 && a > -0.84)); }
    let met = false;   // false until it has first been seen
    /** The best open place near you, into A.gx, A.gz. */
    function pick(P, half, spots = SPOTS) { for (let i = 0; i < spots.length; i++) { const u = spots[i][0], a = P.yaw + u * (Math.abs(u) > 1 ? 0.8 : half), d = spots[i][1], a1 = P.x + L.vx * 0.2 - Math.sin(a) * d, b = P.z + L.vz * 0.2 - Math.cos(a) * d; if (land.open(a1, b)) { A.gx = a1; A.gz = b; return true; } } return false; }
    const settle = (P) => { A.run = false; A.late = A.stuck = 0; S.x = P.x; S.z = P.z; S.yaw = P.yaw; }, put = () => { A.x = A.gx; A.z = A.gz; A.vx = A.vz = 0; };
    /** Head for the goal: gain is how eagerly, fx and fz how fast the goal itself is moving. */
    function chase(dt, gain, fx, fz, free) {
        let vx = fx + (A.gx - A.x) * gain, vz = fz + (A.gz - A.z) * gain; const v = Math.hypot(vx, vz), top = 660; if (v > top) { vx *= top / v; vz *= top / v; } const e = 1 - Math.exp(-11 * dt); A.vx += (vx - A.vx) * e; A.vz += (vz - A.vz) * e; const px = A.x, pz = A.z;
        if (!free && land.open(A.x, A.z)) land.slide(A, A.vx * dt, A.vz * dt); else { A.x += A.vx * dt; A.z += A.vz * dt; } return Math.hypot(A.x - px, A.z - pz) / Math.max(dt, 0.001);
    }
    function stepPet(dt, t, P, aspect, hide, lead, sit) {
        const half = halfOf(aspect), sx = P.x - L.x, sz = P.z - L.z, jumped = L.on && Math.hypot(sx, sz) > 90, first = !L.on, e10 = 1 - Math.exp(-10 * dt); L.x = P.x; L.z = P.z; L.on = true;
        if (first || jumped || dt <= 0) L.vx = L.vz = 0; else { L.vx += (sx / dt - L.vx) * e10; L.vz += (sz / dt - L.vz) * e10; } const pace = Math.hypot(L.vx, L.vz), going = !!(lead && lead.on && lead.at && sit); let gone = false;

        /* where to */
        if (hide) { away = true; A.run = false; if (A.pop <= 0) A.up = 0; }
        else if (going || sit) {
            if (going) { const len = Math.max(LEAD, lead.len), e = smooth(lead.k) + LEAD / len; lead.at(Math.min(1, e), O); const near = smooth(clamp(((e - 1) * len) / LEAD, 0, 1)); A.gx = mixN(O.x, sit.x, near); A.gz = mixN(O.z, sit.z, near); if (!led) A.idle = 0; } else { A.gx = sit.x; A.gz = sit.z; }
            if (away || calm || (!going && Math.hypot(A.gx - A.x, A.gz - A.z) > 260)) { if (away || calm) put(); else A.warp = true; } else chase(dt, going ? 7 : 5, 0, 0, true);
            A.sx = sit.x; A.sz = sit.z; away = false; A.run = false; S.x = 1e9;   // it looks for a new place as soon as you walk off
        } else {
            if (away || !met || jumped) { const way = met ? SPOTS : FIRST; met = true; if (pick(P, half, way) || pick(P, half)) { if (away || first || calm) put(); else A.warp = true; } settle(P); away = false; }
            const stale = Math.hypot(P.x - S.x, P.z - S.z) > 30 || Math.abs(wrap(P.yaw - S.yaw)) > 0.25, d = Math.hypot(A.x - P.x, A.z - P.z);
            if (calm) { if (stale && !fine(P, half)) { A.late += dt; if (A.late > 0.5 && (pace < 6 || d > 420) && pick(P, half)) { put(); settle(P); } } else A.late = 0; }   // less motion: it is simply there, once you have stopped
            else {
                if (!A.run) { if (stale && !fine(P, half)) { A.late += dt; if (A.late > (pace > 20 ? 0.08 : 0.3)) { A.run = true; A.think = 0; } } else A.late = 0; }
                if (A.run) {
                    A.think -= dt; A.gx += L.vx * dt; A.gz += L.vz * dt; if (A.think <= 0) { A.think = 0.12; if (!pick(P, half)) settle(P); } const v = chase(dt, 3.3, L.vx, L.vz), left = Math.hypot(A.gx - A.x, A.gz - A.z); A.stuck = left > 34 && v < 24 ? A.stuck + dt : 0;
                    if (d < 84 && d > 1) { const q = (Math.min(84 - d, 520 * dt)) / d; land.slide(A, (A.x - P.x) * q, (A.z - P.z) * q); }   // round you, not through you
                    if (d > 520 || A.stuck > 0.7) { A.warp = true; A.stuck = 0; } if (left < 7 && pace < 8) settle(P);
                } else { const k = Math.exp(-9 * dt); A.vx *= k; A.vz *= k; if (Math.hypot(A.vx, A.vz) > 2 && land.open(A.x, A.z)) land.slide(A, A.vx * dt, A.vz * dt); }
            }
        }
        led = going; if (hide || A.warp) gone = true; if (calm) { A.pop = gone && !A.warp ? 0 : 1; if (A.warp) { put(); A.warp = false; } } else { A.pop = clamp(A.pop + (gone ? -dt / 0.16 : dt / 0.34), 0, 1); if (A.warp && A.pop <= 0) { if (sit || pick(P, half)) put(); A.warp = false; } }

        /* how it moves: a pet on foot hops along and jumps up on its stool; one that flies glides and leans */
        const speed = calm ? 0 : Math.hypot(A.vx, A.vz), far = Math.hypot(A.x - P.x, A.z - P.z), close = Math.hypot(A.x - A.sx, A.z - A.sz), seated = !hide && !!sit && close < (pet.fly ? 70 : 34), rise = !hide && !!sit && !pet.fly && close < 170, ease = (v, on, s) => (calm ? (on ? 1 : 0) : clamp(v + (on ? dt : -dt) / s, 0, 1));
        A.up = ease(A.up, seated, 0.4); A.st = ease(A.st, rise || (A.up > 0.35 && !hide), 0.3); A.far = far; const up = smooth(A.up), run = clamp(speed / 70, 0, 1); A.ph = run > 0.02 ? A.ph + dt * Math.PI * (1.7 + speed / 150) : 0;
        A.idle -= calm ? 0 : dt; if (A.idle < -0.9) A.idle = (pet.hops ? 4 : 7) + 3 * Math.abs(Math.sin(t)); const little = A.idle < 0 && run < 0.3 ? Math.abs(Math.sin((A.idle / 0.9) * TAU)) * (1 + A.idle) : 0;   // two small hops now and then: I'm here
        let q = 0, y; if (pet.fly) y = 15 + (calm ? 0 : 2.6 * Math.sin(t * 2.1)) + (SEAT - 13) * up + 5 * little; else { const h = Math.abs(Math.sin(A.ph)) * run; y = h * Math.min(13, 5 + speed * 0.035) + 8 * little + SEAT * up + 15 * Math.sin(Math.PI * A.up); q = 0.09 * run * (2 * h - 1) + (little > 0 ? 0.05 * (2 * little - 1) : 0); } A.y = y;
        const want = speed > 42 && !(sit && !going) ? Math.atan2(A.vx, A.vz) : Math.atan2(P.x - A.x, P.z - A.z) + (calm ? 0 : 0.16 * Math.sin(t * 0.9)); if (calm || first || A.pop === 0) A.yaw = want; else A.yaw += wrap(want - A.yaw) * (1 - Math.exp(-9 * dt)); A.tilt += (Math.min(pet.fly ? 0.32 : 0.12, speed / 900) - A.tilt) * (calm ? 1 : 1 - Math.exp(-8 * dt));
        const k = BIG * (A.pop >= 1 ? 1 : 1.16 * Math.sin(A.pop * 2.1)), show = A.pop > 0; place.position.set(A.x, y, A.z); place.rotation.set(A.tilt, A.yaw, pet.sway ? 0.14 * Math.sin(A.ph) * run : 0); place.scale.set(k * (1 - q * 0.6), k * (1 + q), k * (1 - q * 0.6));
        A.wait += dt; if (!calm && show && A.wait > 0.03) { A.wait = 0; pet.tick(t); } if (show || A.st > 0) pet.set(A.st, A.sx, A.sz); pet.mesh.visible = show || A.st > 0; pet.twin.visible = pet.mesh.visible && shiny;
        const over = up > 0.5 && !pet.fly ? 0 : clamp(1 - y / 150, 0.3, 1); soft.flat(0, A.x, 1.1, A.z, (over ? 46 * over : 44) * A.pop, (over ? 42 * over : 44) * A.pop, 0.92 * (over || 1)); if (pet.id === "light") { soft.flat(2, A.x, 1.2, A.z, 120 * A.pop, 120 * A.pop, 0); soft.up(3, A.x, y + 9.2 * BIG, A.z, 74 * A.pop, Math.atan2(P.x - A.x, P.z - A.z)); }
        if (sign) { const m = sign.mesh, s = clamp(far / AHEAD, 0.6, 1.5) * TALL * A.pop * (1 - up); m.visible = !!words && show && s > 0.5; if (m.visible) { const h = y + pet.top * (1 + q) + 4 + s / 2; m.position.set(A.x, h, A.z); m.rotation.set(-Math.atan2(P.y - h, far), Math.atan2(P.x - A.x, P.z - A.z), 0); m.scale.set(s * sign.wide, s, 1); } }
        moving = going || A.run || speed > 14 || (A.pop > 0 && A.pop < 1) || (A.up > 0 && A.up < 1) || (A.st > 0 && A.st < 1);
    }

    return {
        dress(you) {
            if (!you) return; if (!soft) soft = softs(T, scene, 4); const id = /^pe-/.test(you.pet || "") && has3d(you.pet) ? you.pet : "light"; if (!pet || pet.id !== id) { const again = !!pet; makePet(id); if (again && !calm) A.pop = 0; }
            const s = String(you.sign || "").trim(); if (s !== words) letter(s); const on = [you.look || "", you.hd || "", you.hn || ""]; if (me && (!kid || on.join("|") !== look)) { const again = !!kid; look = on.join("|"); dressKid(on[0]); wear(on[1], on[2]); pose(Buddy.poseAt("", 0, 1.2), 1.2); if (again) play("cheer"); }
        },
        play,
        step(dt, t, P, aspect, hide, lead, sit) { if (!pet) return; now = t; stepPet(dt, t, P, aspect, hide, lead, sit); if (kid && !calm) stepKid(dt, t, P); },
        hit(p, d) {   // its body, and the sign over it: as wide as a finger from where you stand
            if (!pet || away || A.pop < 0.4) return Infinity; const r = clamp(A.far * 0.1, 19, 42); let best = Infinity;
            for (let i = 0; i < 2; i++) { if (i && !(sign && sign.mesh.visible)) break; const y = i ? sign.mesh.position.y : A.y + pet.top * 0.5, a = A.x - p.x, b = y - p.y, c = A.z - p.z, k = a * d.x + b * d.y + c * d.z; if (k > 0 && k < best && Math.hypot(a - d.x * k, b - d.y * k, c - d.z * k) < r) best = k; } return best;
        },
        shine(on) { shiny = !!on; if (pet) pet.twin.visible = shiny && pet.mesh.visible; if (kid) kid.twin.visible = shiny; if (worn) worn.twin.visible = shiny; },
        get busy() { return !!pet && !calm && (moving || (!!act.m && act.seen)); },
        info: () => (pet ? { id: pet.id, x: A.x, z: A.z, hidden: away || A.pop <= 0, sign: words } : null),
        end() { if (pet) pet.end(); if (worn) worn.end(); if (kid) { scene.remove(kid.twin); kid.b.dispose(); } if (sign) sign.end(); if (soft) soft.end(); pet = kid = worn = sign = soft = crowd = null; },
    };
}
