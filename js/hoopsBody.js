/* ==========================================
   Anchor Board — the students' own characters, grown up into ball players (Dec 26 2026, Harbor Hoops).
   The same look string, hair, clothes, hats, shoes and back items as everywhere else (js/kid3d.js), gathered into one light mesh the way js/crowd3d.js does it, but on a taller, longer
   skeleton: legs, arms and body stretched and the head made smaller, about 120 units tall against a hoop at 183 (60 units to a meter). It bends by js/hoopsMoves.js poses, which are
   recorded from real players. Nothing here knows about the page or the network.

   A uniform over the look's own clothes (Harbor Kickoff, Dec 26, js/kickKit.js) is `kit`: { art: a picture for the shirt, 1024 by 512 as js/kid3d.js draws it, shirt, trim, shorts, hem, sock, glove: linear colors, long: sleeves to
   the wrist }. `lump`: points closer than this are made one (units of the 100-tall kid), for players who are small on the screen. Harbor Hoops uses neither.

   makeTeam(T).body(look, { fine, px, no, kit, lump }) -> { mesh, set(pose, t), at(name) -> [x, y, z] a joint's place in the world after set, look, tris, dispose() }
========================================== */
import * as Buddy from "./buddy.js?v=2";
import * as G from "./shape3d.js?v=2";
import { makeKid, makeCache, KINDS, eyeArt, mouthArt } from "./kid3d.js?v=5";
import { skeleton } from "./hoopsMoves.js?v=1";
const { smooth, clamp, unit, at, turned, frameOf, rgb } = G;

const JOINTS = 20, CORE = ["pelvis", "chest", "head", "lArm", "lFore", "lHand", "rArm", "rFore", "rHand", "lThigh", "lShin", "lFoot", "rThigh", "rShin", "rFoot"], NO = Object.fromEntries(CORE.map((k, i) => [k, i]));
/* how much each joint's part is stretched: across, along, front to back */
const GROW = { pelvis: [1.24, 1.6, 1.16], chest: [1.3, 1.6, 1.2], head: [0.72, 0.72, 0.72], lArm: [1.22, 1.7, 1.22], lFore: [1.16, 1.67, 1.16], lHand: [1.24, 1.3, 1.24], rArm: [1.22, 1.7, 1.22], rFore: [1.16, 1.67, 1.16], rHand: [1.24, 1.3, 1.24], lThigh: [1.2, 1.9, 1.2], lShin: [1.16, 1.82, 1.16], lFoot: [1.12, 1.12, 1.2], rThigh: [1.2, 1.9, 1.2], rShin: [1.16, 1.82, 1.16], rFoot: [1.12, 1.12, 1.2] };
const STAND = Object.assign({}, Buddy.REST, { lSh: [0, 0, 14], rSh: [0, 0, -14], lEl: [0, 0, 0], rEl: [0, 0, 0], blink: 0, mouth: -1, eyes: -1, brow: 0, worried: 0 });
const inBind = (b) => [[b.pelvis, b.R], [b.chest, b.S], [b.head, b.N], [b.l.sh, b.l.U], [b.l.el, b.l.W], [b.l.wr, b.l.W], [b.r.sh, b.r.U], [b.r.el, b.r.W], [b.r.wr, b.r.W], [b.l.hp, b.l.T], [b.l.kn, b.l.L], [b.l.an, b.l.F], [b.r.hp, b.r.T], [b.r.kn, b.r.L], [b.r.an, b.r.F]];
const srgb = (c) => Math.round(255 * Math.pow(clamp(c, 0, 1), 1 / 2.2));

/* ---------- one small picture per character: the shirt on top, then eyes and mouths (as js/crowd3d.js) ---------- */
const PIC = 256, CELL = 64, cellAt = (i) => [(i % 4) * CELL, PIC / 2 + Math.floor(i / 4) * CELL];
/** A jersey's own number, over the 7 that every jersey is drawn with (js/kid3d.js): a clean strip of the shirt, then the number the same way. */
function numbered(shirt, no) {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d", { willReadFrequently: true }), p = shirt.width / 1024; g.drawImage(shirt, 0, 0, 1024, 512); const at = (x, y) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3), ink = "rgb(" + at(256 - 18, 240).join() + ")", hem = at(400, 300), dark = "rgb(" + hem.map((v) => Math.round(v * 0.5)).join() + ")";
    for (const [x, w] of [[512 - 92, 184], [0, 92], [1024 - 92, 92]]) g.drawImage(shirt, 330 * p, 120 * p, 40 * p, 270 * p, x, 120, w, 270);
    const t = String(no), k = t.length > 1 ? 0.8 : 1; for (const [x, y, z] of [[512, 262, 200], [0, 240, 230], [1024, 240, 230]]) { g.save(); g.translate(x, y); g.scale(k * 0.86, 1); g.font = "800 " + z + "px 'Bricolage Grotesque','Arial Black',Arial,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = z * 0.1; g.strokeStyle = dark; g.strokeText(t, 0, 0); g.fillStyle = ink; g.fillText(t, 0, 0); g.restore(); } return c;
}
function picture(o, shirt, px, no) {
    if (shirt && no != null && o.t === 3) shirt = numbered(shirt, no);
    const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d"); g.scale(px / PIC, px / PIC); if (shirt) g.drawImage(shirt, 0, 0, PIC, PIC / 2 - 4);
    const cell = (i, half, draw) => { const [x, y] = cellAt(i); g.save(); g.beginPath(); g.rect(x, y, CELL, CELL); g.clip(); g.translate(x + CELL / 2, y + CELL / 2); g.scale(CELL / 2 / half, CELL / 2 / half); draw(); g.restore(); };
    cell(0, 6.6, () => eyeArt(g, o.e, 1, 1)); cell(1, 6.6, () => eyeArt(g, o.e, 1, -1)); cell(2, 6.6, () => eyeArt(g, 0, 0, 1)); cell(3, 6.6, () => eyeArt(g, 1, 1, 1)); cell(4, 5.4, () => mouthArt(g, o.m)); cell(5, 5.4, () => mouthArt(g, 1)); cell(6, 5.4, () => mouthArt(g, 2)); return c;
}
const fake = (kind, extra) => ({ userData: { kind, two: !!(extra && extra.two) }, dispose() {} });
/** What a uniform makes of one point: its color, or null to leave it. row: which ring of a sleeve or leg it is on (0 is the far end). s: how far down the limb. */
function worn(k, d, kind, own, row, s) {
    const L = d.limb || "", sh = (c, v) => [c[0] * v, c[1] * v, c[2] * v];
    if (L.endsWith("Arm")) return kind === "cloth" ? (k.long ? sh(k.shirt, row < 2 ? 0.8 : 1) : row < 2 ? sh(k.shirt, 0.4) : row < 4 ? k.trim : k.shirt) : k.long && s > 0.3 && s < 2.1 ? k.shirt : null;
    if (L.endsWith("Leg")) return kind === "cloth" ? (row < 2 ? sh(k.shorts, 0.4) : row < 5 ? k.hem : k.shorts) : s > 1.02 ? k.sock : null;
    if (d.b === "pelvis") return k.shorts; if (own === NO.chest && kind === "cloth") return k.trim; if ((own === NO.lHand || own === NO.rHand) && k.glove) return k.glove; return null;
}
/** Points in the same small box, on the same bones and near the same color, made one, and the triangles that fold up with them dropped. The face and the shirt's picture are left alone. */
function lumped(P, N, C, M, J, U, I, size) {
    const at_ = new Map(), to = new Int32Array(P.length / 3), sum = [], out = [[], [], [], [], [], []]; let n = 0;
    for (let i = 0; i < to.length; i++) { const a = i * 3, b = i * 4, own = C[b + 3] > 0.5, key = own ? "o" + i : [Math.floor(P[a] / size), Math.floor(P[a + 1] / size), Math.floor(P[a + 2] / size), J[b], J[b + 1], C[b] >> 6, C[b + 1] >> 6, C[b + 2] >> 6].join(); let q = at_.get(key); if (q == null) { at_.set(key, (q = n++)); sum.push([0, 0, 0, 0, 0, 0, 0]); out[2].push(C[b], C[b + 1], C[b + 2], C[b + 3]); out[3].push(M[b], M[b + 1], M[b + 2], M[b + 3]); out[4].push(J[b], J[b + 1], J[b + 2], J[b + 3]); out[5].push(U[i * 2], U[i * 2 + 1]); } to[i] = q; const s = sum[q]; for (let c = 0; c < 3; c++) { s[c] += P[a + c]; s[3 + c] += N[b + c]; } s[6]++; }
    sum.forEach((s) => { out[0].push(s[0] / s[6], s[1] / s[6], s[2] / s[6]); const l = Math.hypot(s[3], s[4], s[5]) || 1; out[1].push(Math.round((s[3] / l) * 127), Math.round((s[4] / l) * 127), Math.round((s[5] / l) * 127), 0); });
    const ix = [], seen = new Set(); for (let i = 0; i < I.length; i += 3) { const a = to[I[i]], b = to[I[i + 1]], c = to[I[i + 2]]; if (a === b || b === c || a === c) continue; const m = Math.min(a, b, c), k = a === m ? a * 4294967 + b * 65536 + c : b === m ? b * 4294967 + c * 65536 + a : c * 4294967 + a * 65536 + b; if (seen.has(k)) continue; seen.add(k); ix.push(a, b, c); } return [...out, ix, n];
}
function gather(T, look, cache, fine, px, no, kit, lump) {
    const was = G.detail(fine), o = Buddy.parse(look); let kid; try { kid = makeKid(T, fake, look, { cache }); } finally { G.detail(was); }
    const b0 = kid.pose(STAND, 0, [0, 0, 0]); kid.root.updateMatrixWorld(true);
    const bind = inBind(b0), extra = []; let P = [], N = [], C = [], M = [], J = [], U = [], I = [], shirt = null, count = 0;
    const joint = (x) => { for (let q = x; q; q = q.parent) { const d = q.userData; if (d.b) return NO[d.b === "lFore" ? "lHand" : d.b === "rFore" ? "rHand" : d.b];
        if (d.hang || d.fire || d.wing) { let i = extra.findIndex((e) => e.q === q); if (i < 0 && CORE.length + extra.length < JOINTS) { const m = q.matrixWorld.elements, k = Math.hypot(m[0], m[1], m[2]); extra.push({ q, hang: d.hang, fire: d.fire, wing: d.wing }); bind.push([[m[12], m[13], m[14]], [0, 1, 2].map((c) => [m[c * 4] / k, m[c * 4 + 1] / k, m[c * 4 + 2] / k]), k]); i = extra.length - 1; } return i < 0 ? joint(q.parent) : CORE.length + i; } } return 0; };
    kid.root.traverse((x) => {
        if (!x.geometry) return; const d = x.userData, md = x.material.userData || {}, kind = d.face ? "face" : md.kind || "cloth", K = KINDS[kind] || KINDS.cloth; if (kind === "glass") return;
        const g = x.geometry, p = g.getAttribute("position").array, n = g.getAttribute("normal").array, c = g.getAttribute("color").array, t = g.getAttribute("uv").array, ix = g.index.array, e = x.matrixWorld.elements, V = p.length / 3, base = count, own = d.limb ? 0 : joint(x), W = d.rows ? V / d.rows.length : 1;
        const skinC = d.face ? rgb(Buddy.SKINS[o.s] || Buddy.SKINS[0]) : null, m4 = [Math.round(255 * (d.face ? 0.3 : K.roughness == null ? 1 : K.roughness)), Math.round(255 * (K.metalness || 0)), K.basic ? 255 : Math.round(255 * (K.emit || 0)), Math.round(255 * (d.face ? 0.1 : K.rim || 0))], cell = d.face ? d.face : d.shirt ? 4 : kind === "visor" ? 5 : 0; if (d.shirt) shirt = kit && kit.art ? kit.art : d.shirt.image; const hand = kit && kit.glove && !d.limb && (own === NO.lHand || own === NO.rHand) ? bind[own][0] : null;
        for (let i = 0; i < V; i++) {
            const a = i * 3, X = p[a], Y = p[a + 1], Z = p[a + 2], q = [e[0] * X + e[4] * Y + e[8] * Z + e[12], e[1] * X + e[5] * Y + e[9] * Z + e[13], e[2] * X + e[6] * Y + e[10] * Z + e[14]]; let v = [e[0] * n[a] + e[4] * n[a + 1] + e[8] * n[a + 2], e[1] * n[a] + e[5] * n[a + 1] + e[9] * n[a + 2], e[2] * n[a] + e[6] * n[a + 1] + e[10] * n[a + 2]]; v = unit(v);
            let j0 = own, j1 = own, w = 0; const row = Math.floor(i / W); let s = d.limb ? d.rows[row] : 0;
            if (kit && d.limb) { if (d.limb.endsWith("Leg") && kind !== "cloth") { if (s === 1.2) { s = 1.05; q[1] += 0.15 * 15.4; } if (s > 1.02) { q[0] += v[0] * 0.45; q[2] += v[2] * 0.45; } } }   // a sock starts just under the knee, and stands off the leg
            if (kit && d.shirt && d.limb === "body" && s < 0.4) { const u = 2.1 * smooth((0.4 - s) / 0.4); q[0] += v[0] * u; q[2] += v[2] * u; }   // the shirt hangs loose over the shorts
            if (hand) for (let c = 0; c < 3; c++) q[c] = hand[c] + (q[c] - hand[c]) * (c === 1 ? 1.14 : 1.42);   // a keeper's gloves are bigger than hands
            if (d.limb) {
                if (d.limb === "body") { j0 = 0; j1 = 1; w = smooth(s * 1.15); } else if (d.limb === "skirt") { j0 = 0; j1 = q[0] > 0 ? NO.lThigh : NO.rThigh; w = 0.55 * smooth(-s * 1.1) * smooth(Math.abs(q[0]) / 5); } else if (d.limb === "cape") { j0 = 1; j1 = 0; w = 0.75 * smooth(s * 1.3); }
                else if (d.limb.endsWith("Arm")) { j0 = NO[d.limb]; j1 = j0 + 1; w = smooth((s - 0.66) / 0.68); if (s < 0.14) { j1 = 1; w = 0.35 * smooth((0.14 - s) / 0.2); } } else { j0 = NO[d.limb[0] + "Thigh"]; j1 = j0 + 1; w = smooth((s - 0.6) / 0.8); if (s < 0.12) { j1 = 0; w = 0.4 * smooth((0.12 - s) / 0.17); } } }
            P.push(...q); N.push(Math.round(v[0] * 127), Math.round(v[1] * 127), Math.round(v[2] * 127), 0); const cc = skinC || (kit && !d.shirt && worn(kit, d, kind, own, row, s)) || [c[a], c[a + 1], c[a + 2]]; C.push(srgb(cc[0]), srgb(cc[1]), srgb(cc[2]), cell); M.push(...m4); J.push(j0, j1, Math.round(w * 255), 0); U.push(clamp(t[i * 2], 0, 1), clamp(t[i * 2 + 1], 0, 1));
        }
        for (let i = 0; i < ix.length; i++) I.push(ix[i] + base); count += V; if (md.two) for (let i = 0; i < ix.length; i += 3) I.push(ix[i] + base, ix[i + 2] + base, ix[i + 1] + base);
    });
    if (lump) [P, N, C, M, J, U, I, count] = lumped(P, N, C, M, J, U, I, lump);
    const geo = new T.BufferGeometry(), A = (n, a, k, q) => geo.setAttribute(n, new T.BufferAttribute(a, k, q));
    A("position", new Float32Array(P), 3); A("normal", new Int8Array(N), 4, true); A("aCol", new Uint8Array(C), 4); A("aMat", new Uint8Array(M), 4, true); A("aJ", new Uint8Array(J), 4); A("aUv", new Float32Array(U), 2); geo.setIndex(new T.BufferAttribute(count < 65536 ? new Uint16Array(I) : new Uint32Array(I), 1));
    const pic = picture(o, shirt, px, kit ? null : no); kid.dispose(); return { geo, pic, bind, extra: extra.map(({ hang, fire, wing }) => ({ hang, fire, wing })), tris: I.length / 3, look: o };
}

/* ---------- the graphics program: joints, one picture, how each surface shines, and a rim of the arena's light ---------- */
const HEAD = `attribute vec4 aCol;attribute vec4 aMat;attribute vec4 aJ;attribute vec2 aUv;uniform vec4 uJ[${JOINTS * 3}];uniform vec4 uFace;varying vec3 vCol;varying vec4 vMat;varying vec3 vPic;varying float vUp;
mat4 jointOf(float i){int k=int(i+0.5)*3;vec4 a=uJ[k],b=uJ[k+1],c=uJ[k+2];return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
mat4 bend(){float w=aJ.z/255.;return jointOf(aJ.x)*(1.-w)+jointOf(aJ.y)*w;}`;
function dress(T, m, uni) {
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uni);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + HEAD).replace("#include <beginnormal_vertex>", "mat4 bm=bend();vec3 objectNormal=normalize(mat3(bm)*normal);")
            .replace("#include <begin_vertex>", `vec3 transformed=(bm*vec4(position,1.)).xyz;vUp=transformed.y;vCol=pow(aCol.rgb/255.,vec3(2.2));vMat=aMat;float c=floor(aCol.a+.5);
vPic=vec3(aUv.x,.516+aUv.y*.484,c);if(c>.5&&c<3.5){float q=c<1.5?uFace.x:c<2.5?uFace.y:uFace.z;vec2 o=vec2(mod(q,4.),floor(q/4.));vec2 e=.03+.94*aUv;vPic.xy=vec2((o.x+e.x)*.25,1.-(.5+(o.y+1.-e.y)*.25));}`);
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uPic;uniform vec3 uGlow;uniform vec3 uRim;varying vec3 vCol;varying vec4 vMat;varying vec3 vPic;varying float vUp;")
            .replace("#include <map_fragment>", `float cl=floor(vPic.z+.5);diffuseColor.rgb=vCol;
if(cl>4.5){if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5)discard;}else if(cl>.5){vec4 px=texture2D(uPic,vPic.xy);if(cl<3.5&&px.a<.06)discard;diffuseColor.rgb=diffuseColor.rgb*(1.-px.a)+px.rgb;}`)
            .replace("#include <roughnessmap_fragment>", "float roughnessFactor=max(.06,vMat.x);").replace("#include <metalnessmap_fragment>", "float metalnessFactor=vMat.y;")
            .replace("#include <opaque_fragment>", `float rf=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.4);
outgoingLight+=uRim*(.3+.7*diffuseColor.rgb)*rf*(.35+.65*vMat.w)*(.55+.45*normal.y)+uGlow*rf*1.6;outgoingLight*=mix(.7,1.,smoothstep(0.,34.,vUp));outgoingLight=mix(outgoingLight+diffuseColor.rgb*vMat.z*.6,diffuseColor.rgb*1.15,step(.9,vMat.z));
#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => "hooper"; return m;
}
function shadowOf(T, uni) { const m = new T.MeshDepthMaterial(); m.onBeforeCompile = (s) => { s.uniforms.uJ = uni.uJ; s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute vec4 aJ;uniform vec4 uJ[${JOINTS * 3}];\n` + HEAD.slice(HEAD.indexOf("mat4 jointOf"))).replace("#include <begin_vertex>", "vec3 transformed=(bend()*vec4(position,1.)).xyz;"); }; m.customProgramCacheKey = () => "hooper-shadow"; return m; }

export function makeTeam(T) {
    const cache = makeCache();
    function body(look, { fine = 0.4, px = PIC, no, kit = null, lump = 0 } = {}) {
        const g = gather(T, look, cache, fine, px, no, kit, lump), tex = new T.CanvasTexture(g.pic); tex.colorSpace = T.SRGBColorSpace; tex.premultiplyAlpha = true; tex.anisotropy = 2;
        const J = new Float32Array(JOINTS * 12); for (let i = 0; i < JOINTS; i++) J[i * 12] = J[i * 12 + 5] = J[i * 12 + 10] = 1; const uni = { uJ: { value: J }, uFace: { value: [0, 1, 4, 0] }, uPic: { value: tex }, uGlow: { value: new T.Color(0, 0, 0) }, uRim: { value: new T.Color(0.62, 0.78, 1) } };
        const mat = dress(T, new T.MeshStandardMaterial(), uni), sh = shadowOf(T, uni), mesh = new T.Mesh(g.geo, mat); mesh.frustumCulled = false; mesh.castShadow = true; mesh.customDepthMaterial = sh; let now = null, swing = [0, 0, 0];
        const put = (i, o, F, s) => { const [bo, B] = g.bind[i]; let a = i * 12; for (let r = 0; r < 3; r++) { const u = F[0][r] * s[0], v = F[1][r] * s[1], w = F[2][r] * s[2], x = u * B[0][0] + v * B[1][0] + w * B[2][0], y = u * B[0][1] + v * B[1][1] + w * B[2][1], z = u * B[0][2] + v * B[1][2] + w * B[2][2]; J[a++] = x; J[a++] = y; J[a++] = z; J[a++] = o[r] - (x * bo[0] + y * bo[1] + z * bo[2]); } };
        /** Bend it. lag: how hard loose hair is blown, the way they are not going, in their own directions. */
        function set(P, t = 0, lag = [0, 0, 0]) {
            const js = now = skeleton(P); for (let i = 0; i < js.length; i++) put(i, js[i][0], js[i][1], GROW[CORE[i]]); swing = swing.map((v, i) => v + (lag[i] - v) * 0.2);
            g.extra.forEach((x, i) => { let o, F, k = 1; const [hc, hf] = js[2], [cc, cf] = js[1];
                if (x.hang) { const h = x.hang.k, p = x.hang.o; o = at(hc, hf, p[0] * 0.72, p[1] * 0.72, p[2] * 0.72); F = turned(hf, [clamp(-swing[2] * 9, -50, 50) * h, 0, (swing[0] * 9 + Math.sin(t * 1.7 + p[0]) * 1.2) * h]); k = 0.72; } else if (x.wing) { const s = x.wing, a = 14 + 13 * Math.sin(t * 3.2); o = at(cc, cf, s * 4, -6, -10); F = turned(cf, [6, s * a, s * 3]); k = 1.2; }
                else if (x.fire.o) { k = 1 + 0.2 * Math.sin(t * 27 + x.fire.sx); const p = x.fire.o; o = at(cc, cf, p[0] * 1.3, p[1] * 1.6, p[2] * 1.2); F = [[1, 0, 0], [0, -1, 0], [0, 0, -1]]; } else { k = 0.9 + 0.3 * Math.sin(t * 31 + x.fire.sx); const f = js[NO[x.fire.on]]; o = at(f[0], f[1], 0, -1.6, -7); F = frameOf([0, -0.05, -1], [0, 1, 0]); }
                const s = k / (g.bind[CORE.length + i][2] || 1); put(CORE.length + i, o, F, [s, s, s]); });
        }
        /** eyes: "", "shut", "glad"; mouth: "", "smile", "oh" */
        const face = (eyes = "", mouth = "") => { const f = uni.uFace.value; f[0] = eyes === "shut" ? 2 : eyes === "glad" ? 3 : 0; f[1] = eyes === "shut" ? 2 : eyes === "glad" ? 3 : 1; f[2] = mouth === "smile" ? 5 : mouth === "oh" ? 6 : 4; }, w = new T.Vector3();
        return { mesh, set, face, uni, tris: g.tris, look: g.look, at(n, out = 0) { const [o, F] = now[NO[n]]; w.set(o[0] - F[1][0] * out, o[1] - F[1][1] * out, o[2] - F[1][2] * out).applyMatrix4(mesh.matrixWorld); return [w.x, w.y, w.z]; }, joint: (n) => now[NO[n]], dispose() { g.geo.dispose(); mat.dispose(); sh.dispose(); tex.dispose(); if (mesh.parent) mesh.parent.remove(mesh); } };
    }
    return { body };
}
