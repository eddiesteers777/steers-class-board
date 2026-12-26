/* ==========================================
   Anchor Board — the students' own characters, grown up into ball players (Dec 26 2026, Harbor Hoops).
   The same look string, hair, clothes, hats, shoes and back items as everywhere else (js/kid3d.js), gathered into one light mesh the way js/crowd3d.js does it, but on a taller, longer
   skeleton: legs, arms and body stretched and the head made smaller, about 120 units tall against a hoop at 183 (60 units to a meter). It bends by js/hoopsMoves.js poses, which are
   recorded from real players. Nothing here knows about the page or the network.

   makeTeam(T).body(look, { fine, px }) -> { mesh, set(pose, t), at(name) -> [x, y, z] a joint's place in the world after set, look, tris, dispose() }
========================================== */
import * as Buddy from "./buddy.js?v=2";
import * as G from "./shape3d.js?v=2";
import { makeKid, makeCache, bones, KINDS, eyeArt, mouthArt } from "./kid3d.js?v=5";
const { smooth, clamp, add, sub, mul, dot, cross, unit, at, WORLD, turned, frameOf, rgb } = G;

export const SIZE = { spine: 34, neck: 4, head: 12.6, shX: 14.6, shY: -4.4, upper: 19, fore: 17, hipX: 6.6, hipY: -3, thigh: 30, shin: 28, sole: 4.6 };
const JOINTS = 20, CORE = ["pelvis", "chest", "head", "lArm", "lFore", "lHand", "rArm", "rFore", "rHand", "lThigh", "lShin", "lFoot", "rThigh", "rShin", "rFoot"], NO = Object.fromEntries(CORE.map((k, i) => [k, i]));
/* how much each joint's part is stretched: across, along, front to back */
const GROW = { pelvis: [1.24, 1.6, 1.16], chest: [1.3, 1.6, 1.2], head: [0.72, 0.72, 0.72], lArm: [1.22, 1.7, 1.22], lFore: [1.16, 1.67, 1.16], lHand: [1.24, 1.3, 1.24], rArm: [1.22, 1.7, 1.22], rFore: [1.16, 1.67, 1.16], rHand: [1.24, 1.3, 1.24], lThigh: [1.2, 1.9, 1.2], lShin: [1.16, 1.82, 1.16], lFoot: [1.12, 1.12, 1.2], rThigh: [1.2, 1.9, 1.2], rShin: [1.16, 1.82, 1.16], rFoot: [1.12, 1.12, 1.2] };
const STAND = Object.assign({}, Buddy.REST, { lSh: [0, 0, 14], rSh: [0, 0, -14], lEl: [0, 0, 0], rEl: [0, 0, 0], blink: 0, mouth: -1, eyes: -1, brow: 0, worried: 0 });
const inBind = (b) => [[b.pelvis, b.R], [b.chest, b.S], [b.head, b.N], [b.l.sh, b.l.U], [b.l.el, b.l.W], [b.l.wr, b.l.W], [b.r.sh, b.r.U], [b.r.el, b.r.W], [b.r.wr, b.r.W], [b.l.hp, b.l.T], [b.l.kn, b.l.L], [b.l.an, b.l.F], [b.r.hp, b.r.T], [b.r.kn, b.r.L], [b.r.an, b.r.F]];
const srgb = (c) => Math.round(255 * Math.pow(clamp(c, 0, 1), 1 / 2.2));

/* ---------- the skeleton a pose stands for: 57 numbers, js/hoopsMoves.js ---------- */
const D = (P, i) => [P[3 + i * 3], P[4 + i * 3], P[5 + i * 3]];
const frame = (up, fwd) => { const Y = unit(up); let Z = sub(fwd, mul(Y, dot(fwd, Y))); Z = unit(Z); return [cross(Y, Z), Y, Z]; };
/** Turn frame F the shortest way so its up is Y. */
function bent(F, Y) { const a = F[1], c = clamp(dot(a, Y), -1, 1), x = cross(a, Y), s2 = dot(x, x); if (s2 < 1e-8) return c > 0 ? F : [mul(F[0], -1), Y, F[2]]; const k = (1 - c) / s2; return F.map((v) => add(add(mul(v, c), cross(x, v)), mul(x, dot(x, v) * k))); }
export function skeleton(P) {
    const S = SIZE, R = frame(D(P, 0), D(P, 1)), C = frame(D(P, 2), D(P, 3)), N = frame(D(P, 4), D(P, 5)), pelvis = [P[0], P[1], P[2]], chest = add(add(pelvis, mul(R[1], S.spine * 0.42)), mul(C[1], S.spine * 0.58)), head = add(add(chest, mul(C[1], S.neck)), mul(N[1], S.head)), out = [[pelvis, R], [chest, C], [head, N]];
    for (const [i, sx] of [[6, 1], [9, -1]]) { const u = unit(D(P, i)), f = unit(D(P, i + 1)), h = unit(D(P, i + 2)), sh = at(chest, C, sx * S.shX, S.shY, -0.3); let Z = sub(f, mul(u, dot(f, u))); const b = Math.hypot(...Z), keep = sub(C[2], mul(u, dot(C[2], u))); Z = add(mul(Z, 1.6), mul(keep, 0.35 * (1 - Math.min(1, b)))); const U = frame(mul(u, -1), G.len(Z) < 1e-3 ? C[2] : Z), W = bent(U, mul(f, -1)), el = add(sh, mul(u, S.upper)), wr = add(el, mul(f, S.fore)); out.push([sh, U], [el, W], [wr, bent(W, mul(h, -1))]); }
    for (const [i, sx] of [[12, 1], [15, -1]]) { const t = unit(D(P, i)), s = unit(D(P, i + 1)), f = unit(D(P, i + 2)), hp = at(pelvis, R, sx * S.hipX, S.hipY, 0), side = add(mul(t, 1), mul(s, -1)); let Z = sub(side, mul(t, dot(side, t))); Z = add(mul(Z, 2), mul(R[2], 0.5)); const Tn = frame(mul(t, -1), Z), kn = add(hp, mul(t, S.thigh)), L = bent(Tn, mul(s, -1)), an = add(kn, mul(s, S.shin)), F0 = [0, 0, 0], y = unit(add([0, 1, 0], mul(L[1], 0.15))); void F0; let X = cross(y, f); X = unit(X); out.push([hp, Tn], [kn, L], [an, [X, cross(f, X), f]]); }
    return out;
}

/* ---------- one small picture per character: the shirt on top, then eyes and mouths (as js/crowd3d.js) ---------- */
const PIC = 256, CELL = 64, cellAt = (i) => [(i % 4) * CELL, PIC / 2 + Math.floor(i / 4) * CELL];
function picture(o, shirt, px) {
    const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d"); g.scale(px / PIC, px / PIC); if (shirt) g.drawImage(shirt, 0, 0, PIC, PIC / 2 - 4);
    const cell = (i, half, draw) => { const [x, y] = cellAt(i); g.save(); g.beginPath(); g.rect(x, y, CELL, CELL); g.clip(); g.translate(x + CELL / 2, y + CELL / 2); g.scale(CELL / 2 / half, CELL / 2 / half); draw(); g.restore(); };
    cell(0, 6.6, () => eyeArt(g, o.e, 1, 1)); cell(1, 6.6, () => eyeArt(g, o.e, 1, -1)); cell(2, 6.6, () => eyeArt(g, 0, 0, 1)); cell(3, 6.6, () => eyeArt(g, 1, 1, 1)); cell(4, 5.4, () => mouthArt(g, o.m)); cell(5, 5.4, () => mouthArt(g, 1)); cell(6, 5.4, () => mouthArt(g, 2)); return c;
}
const fake = (kind, extra) => ({ userData: { kind, two: !!(extra && extra.two) }, dispose() {} });
function gather(T, look, cache, fine, px) {
    const was = G.detail(fine), o = Buddy.parse(look); let kid; try { kid = makeKid(T, fake, look, { cache }); } finally { G.detail(was); }
    const b0 = kid.pose(STAND, 0, [0, 0, 0]); kid.root.updateMatrixWorld(true);
    const bind = inBind(b0), extra = [], P = [], N = [], C = [], M = [], J = [], U = [], I = []; let shirt = null, count = 0;
    const joint = (x) => { for (let q = x; q; q = q.parent) { const d = q.userData; if (d.b) return NO[d.b === "lFore" ? "lHand" : d.b === "rFore" ? "rHand" : d.b];
        if (d.hang || d.fire || d.wing) { let i = extra.findIndex((e) => e.q === q); if (i < 0 && CORE.length + extra.length < JOINTS) { const m = q.matrixWorld.elements, k = Math.hypot(m[0], m[1], m[2]); extra.push({ q, hang: d.hang, fire: d.fire, wing: d.wing }); bind.push([[m[12], m[13], m[14]], [0, 1, 2].map((c) => [m[c * 4] / k, m[c * 4 + 1] / k, m[c * 4 + 2] / k]), k]); i = extra.length - 1; } return i < 0 ? joint(q.parent) : CORE.length + i; } } return 0; };
    kid.root.traverse((x) => {
        if (!x.geometry) return; const d = x.userData, md = x.material.userData || {}, kind = d.face ? "face" : md.kind || "cloth", K = KINDS[kind] || KINDS.cloth; if (kind === "glass") return;
        const g = x.geometry, p = g.getAttribute("position").array, n = g.getAttribute("normal").array, c = g.getAttribute("color").array, t = g.getAttribute("uv").array, ix = g.index.array, e = x.matrixWorld.elements, V = p.length / 3, base = count, own = d.limb ? 0 : joint(x), W = d.rows ? V / d.rows.length : 1;
        const skinC = d.face ? rgb(Buddy.SKINS[o.s] || Buddy.SKINS[0]) : null, m4 = [Math.round(255 * (d.face ? 0.3 : K.roughness == null ? 1 : K.roughness)), Math.round(255 * (K.metalness || 0)), K.basic ? 255 : Math.round(255 * (K.emit || 0)), Math.round(255 * (d.face ? 0.1 : K.rim || 0))], cell = d.face ? d.face : d.shirt ? 4 : kind === "visor" ? 5 : 0; if (d.shirt) shirt = d.shirt.image;
        for (let i = 0; i < V; i++) {
            const a = i * 3, X = p[a], Y = p[a + 1], Z = p[a + 2], q = [e[0] * X + e[4] * Y + e[8] * Z + e[12], e[1] * X + e[5] * Y + e[9] * Z + e[13], e[2] * X + e[6] * Y + e[10] * Z + e[14]]; let v = [e[0] * n[a] + e[4] * n[a + 1] + e[8] * n[a + 2], e[1] * n[a] + e[5] * n[a + 1] + e[9] * n[a + 2], e[2] * n[a] + e[6] * n[a + 1] + e[10] * n[a + 2]]; v = unit(v);
            let j0 = own, j1 = own, w = 0;
            if (d.limb) { const s = d.rows[Math.floor(i / W)];
                if (d.limb === "body") { j0 = 0; j1 = 1; w = smooth(s * 1.15); } else if (d.limb === "skirt") { j0 = 0; j1 = q[0] > 0 ? NO.lThigh : NO.rThigh; w = 0.55 * smooth(-s * 1.1) * smooth(Math.abs(q[0]) / 5); } else if (d.limb === "cape") { j0 = 1; j1 = 0; w = 0.75 * smooth(s * 1.3); }
                else if (d.limb.endsWith("Arm")) { j0 = NO[d.limb]; j1 = j0 + 1; w = smooth((s - 0.66) / 0.68); if (s < 0.14) { j1 = 1; w = 0.35 * smooth((0.14 - s) / 0.2); } } else { j0 = NO[d.limb[0] + "Thigh"]; j1 = j0 + 1; w = smooth((s - 0.6) / 0.8); if (s < 0.12) { j1 = 0; w = 0.4 * smooth((0.12 - s) / 0.17); } } }
            P.push(...q); N.push(Math.round(v[0] * 127), Math.round(v[1] * 127), Math.round(v[2] * 127), 0); const cc = skinC || [c[a], c[a + 1], c[a + 2]]; C.push(srgb(cc[0]), srgb(cc[1]), srgb(cc[2]), cell); M.push(...m4); J.push(j0, j1, Math.round(w * 255), 0); U.push(clamp(t[i * 2], 0, 1), clamp(t[i * 2 + 1], 0, 1));
        }
        for (let i = 0; i < ix.length; i++) I.push(ix[i] + base); count += V; if (md.two) for (let i = 0; i < ix.length; i += 3) I.push(ix[i] + base, ix[i + 2] + base, ix[i + 1] + base);
    });
    const geo = new T.BufferGeometry(), A = (n, a, k, q) => geo.setAttribute(n, new T.BufferAttribute(a, k, q));
    A("position", new Float32Array(P), 3); A("normal", new Int8Array(N), 4, true); A("aCol", new Uint8Array(C), 4); A("aMat", new Uint8Array(M), 4, true); A("aJ", new Uint8Array(J), 4); A("aUv", new Float32Array(U), 2); geo.setIndex(new T.BufferAttribute(count < 65536 ? new Uint16Array(I) : new Uint32Array(I), 1));
    const pic = picture(o, shirt, px); kid.dispose(); return { geo, pic, bind, extra: extra.map(({ hang, fire, wing }) => ({ hang, fire, wing })), tris: I.length / 3, look: o };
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
    function body(look, { fine = 0.4, px = PIC } = {}) {
        const g = gather(T, look, cache, fine, px), tex = new T.CanvasTexture(g.pic); tex.colorSpace = T.SRGBColorSpace; tex.premultiplyAlpha = true; tex.anisotropy = 2;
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
