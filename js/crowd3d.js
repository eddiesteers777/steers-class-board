/* ==========================================
   Anchor Board — a whole class of 3D characters at once (Dec 21).

   The Student hub's character (js/kid3d.js) is one student up close: about 50,000 triangles in 40 pieces, worked out again
   on the computer every frame. A waiting room can hold a class of 30, so this makes the same character from the same look
   string as ONE light mesh (6,000 to 11,000 triangles) that bends on the graphics chip: every point follows one or two joints,
   and a frame only sends those 20 joints. Same hair, clothes, hats, shoes and back items, so a look needs nothing new.

   makeCrowd(T).body(look) -> { mesh, set(P, t, lag), face(eyes, mouth), dispose() }. No page and no network in here.
   Generic for any teacher.
========================================== */
import * as Buddy from "./buddy.js?v=2";
import * as G from "./shape3d.js?v=2";
import { makeKid, makeCache, bones, KINDS, eyeArt, mouthArt } from "./kid3d.js?v=5";
const { D2R, TAU, smooth, clamp, add, sub, mul, dot, at, WORLD, turned, frameOf, blendF, rgb } = G;

const JOINTS = 20;
const CORE = ["pelvis", "chest", "head", "lArm", "lFore", "rArm", "rFore", "lThigh", "lShin", "lFoot", "rThigh", "rShin", "rFoot"], NO = Object.fromEntries(CORE.map((k, i) => [k, i]));
/** Standing up straight, arms down: how the mesh is made, before any joint bends it. */
const STAND = Object.assign({}, Buddy.REST, { lSh: [0, 0, 14], rSh: [0, 0, -14], lEl: [0, 0, 0], rEl: [0, 0, 0], blink: 0, mouth: -1, eyes: -1, brow: 0, worried: 0 });
/** Where each joint is: [place, frame], in CORE's order. */
const joints = (b) => [[b.pelvis, b.R], [b.chest, b.S], [b.head, b.N], [b.l.sh, b.l.U], [b.l.el, b.l.W], [b.r.sh, b.r.U], [b.r.el, b.r.W], [b.l.hp, b.l.T], [b.l.kn, b.l.L], [b.l.an, b.l.F], [b.r.hp, b.r.T], [b.r.kn, b.r.L], [b.r.an, b.r.F]];
const frameIn = ([o, F], p, H) => [at(o, F, p[0], p[1], p[2]), H.map((v) => at([0, 0, 0], F, v[0], v[1], v[2]))];
const Z3 = [0, 0, 0], srgb = (c) => Math.round(255 * Math.pow(clamp(c, 0, 1), 1 / 2.2));

/* ---------- one small picture per character: the shirt on top, then eyes and mouths ---------- */
const PIC = 256, CELL = 64;                     // cells 0-3: left eye, right eye, eyes shut, happy eyes; 4-6: their mouth, a big smile, an "oh"
const cellAt = (i) => [(i % 4) * CELL, PIC / 2 + Math.floor(i / 4) * CELL];
function picture(o, shirt, px = PIC) {
    const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d"); g.scale(px / PIC, px / PIC);
    if (shirt) g.drawImage(shirt, 0, 0, PIC, PIC / 2 - 4);   // a little gap, so the shirt never bleeds into the eyes below it
    const cell = (i, half, draw) => { const [x, y] = cellAt(i); g.save(); g.beginPath(); g.rect(x, y, CELL, CELL); g.clip(); g.translate(x + CELL / 2, y + CELL / 2); g.scale(CELL / 2 / half, CELL / 2 / half); draw(); g.restore(); };
    cell(0, 6.6, () => eyeArt(g, o.e, 1, 1)); cell(1, 6.6, () => eyeArt(g, o.e, 1, -1)); cell(2, 6.6, () => eyeArt(g, 0, 0, 1)); cell(3, 6.6, () => eyeArt(g, 1, 1, 1));
    cell(4, 5.4, () => mouthArt(g, o.m)); cell(5, 5.4, () => mouthArt(g, 1)); cell(6, 5.4, () => mouthArt(g, 2));
    return c;
}

/* ---------- a kid built the usual way (js/kid3d.js, coarser), gathered into one mesh ---------- */
const fake = (kind, extra) => ({ userData: { kind, two: !!(extra && extra.two) }, dispose() {} });   // only the kind of surface is wanted, not a material
function gather(T, look, cache, fine, px) {
    const was = G.detail(fine), o = Buddy.parse(look); let kid;
    try { kid = makeKid(T, fake, look, { cache }); } finally { G.detail(was); }
    const b0 = kid.pose(STAND, 0, Z3); kid.root.updateMatrixWorld(true);
    const bind = joints(b0), extra = [], P = [], N = [], C = [], M = [], J = [], U = [], I = []; let shirt = null, count = 0;
    const joint = (x) => {   // which joint this piece follows on its own
        for (let q = x; q; q = q.parent) {
            const d = q.userData; if (d.b) return NO[d.b];
            if (d.hang || d.fire || d.wing) {
                let i = extra.findIndex((e) => e.q === q);
                if (i < 0 && CORE.length + extra.length < JOINTS) { const m = q.matrixWorld.elements, k = Math.hypot(m[0], m[1], m[2]); extra.push({ q, hang: d.hang, fire: d.fire, wing: d.wing }); bind.push([[m[12], m[13], m[14]], [0, 1, 2].map((c) => [m[c * 4] / k, m[c * 4 + 1] / k, m[c * 4 + 2] / k]), k]); i = extra.length - 1; }
                return i < 0 ? joint(q.parent) : CORE.length + i;
            }
        }
        return 0;
    };
    kid.root.traverse((x) => {
        if (!x.geometry) return;
        const d = x.userData, md = x.material.userData || {}, kind = d.face ? "face" : md.kind || "cloth", K = KINDS[kind] || KINDS.cloth; if (kind === "glass") return;   // clear lenses: the frame is enough at this size
        const g = x.geometry, p = g.getAttribute("position").array, n = g.getAttribute("normal").array, c = g.getAttribute("color").array, t = g.getAttribute("uv").array, ix = g.index.array, e = x.matrixWorld.elements, V = p.length / 3, base = count, own = d.limb ? 0 : joint(x), W = d.rows ? V / d.rows.length : 1;
        const skinC = d.face ? rgb(Buddy.SKINS[o.s] || Buddy.SKINS[0]) : null, m4 = [Math.round(255 * (d.face ? 0.3 : K.roughness == null ? 1 : K.roughness)), Math.round(255 * (K.metalness || 0)), K.basic ? 255 : Math.round(255 * (K.emit || 0)), Math.round(255 * (d.face ? 0.1 : K.rim || 0))], cell = d.face ? d.face : d.shirt ? 4 : kind === "visor" ? 5 : 0;
        if (d.shirt) shirt = d.shirt.image;
        for (let i = 0; i < V; i++) {
            const a = i * 3, X = p[a], Y = p[a + 1], Z = p[a + 2], q = [e[0] * X + e[4] * Y + e[8] * Z + e[12], e[1] * X + e[5] * Y + e[9] * Z + e[13], e[2] * X + e[6] * Y + e[10] * Z + e[14]];
            let nx = e[0] * n[a] + e[4] * n[a + 1] + e[8] * n[a + 2], ny = e[1] * n[a] + e[5] * n[a + 1] + e[9] * n[a + 2], nz = e[2] * n[a] + e[6] * n[a + 1] + e[10] * n[a + 2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
            let j0 = own, j1 = own, w = 0;
            if (d.limb) {
                const s = d.rows[Math.floor(i / W)];
                if (d.limb === "body") { j0 = 0; j1 = 1; w = smooth(s * 1.15); }
                else if (d.limb === "skirt") { j0 = 0; j1 = q[0] > 0 ? 7 : 10; w = 0.55 * smooth(-s * 1.1) * smooth(Math.abs(q[0]) / 5); }
                else if (d.limb === "cape") { j0 = 1; j1 = NO.pelvis; w = 0.75 * smooth(s * 1.3); }
                else if (d.limb.endsWith("Arm")) { j0 = NO[d.limb]; j1 = j0 + 1; w = smooth((s - 0.66) / 0.68); }
                else { j0 = NO[d.limb[0] + "Thigh"]; j1 = j0 + 1; w = smooth((s - 0.6) / 0.8); if (s < 0.12) { j1 = 0; w = 0.4 * smooth((0.12 - s) / 0.17); } }
            }
            P.push(q[0], q[1], q[2]); N.push(Math.round(nx * 127), Math.round(ny * 127), Math.round(nz * 127), 0); const cc = skinC || [c[a], c[a + 1], c[a + 2]]; C.push(srgb(cc[0]), srgb(cc[1]), srgb(cc[2]), cell); M.push(m4[0], m4[1], m4[2], m4[3]); J.push(j0, j1, Math.round(w * 255), 0);
            const u = t[i * 2], v = t[i * 2 + 1]; U.push(clamp(u, 0, 1), clamp(v, 0, 1));
        }
        for (let i = 0; i < ix.length; i++) I.push(ix[i] + base); count += V;
        if (md.two) for (let i = 0; i < ix.length; i += 3) I.push(ix[i] + base, ix[i + 2] + base, ix[i + 1] + base);
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute("normal", new T.BufferAttribute(new Int8Array(N), 4, true)); geo.setAttribute("aCol", new T.BufferAttribute(new Uint8Array(C), 4)); geo.setAttribute("aMat", new T.BufferAttribute(new Uint8Array(M), 4, true));
    geo.setAttribute("aJ", new T.BufferAttribute(new Uint8Array(J), 4)); geo.setAttribute("aUv", new T.BufferAttribute(new Float32Array(U), 2)); geo.setIndex(new T.BufferAttribute(count < 65536 ? new Uint16Array(I) : new Uint32Array(I), 1));
    const pic = picture(o, shirt, px); kid.dispose();
    return { geo, pic, bind, extra: extra.map(({ hang, fire, wing }) => ({ hang, fire, wing })), tris: I.length / 3, look: o };
}

/* ---------- the graphics program: joints, one picture, and how each surface shines, in one pass ---------- */
const HEAD = `attribute vec4 aCol;attribute vec4 aMat;attribute vec4 aJ;attribute vec2 aUv;uniform vec4 uJ[${JOINTS * 3}];uniform vec4 uFace;varying vec3 vCol;varying vec4 vMat;varying vec3 vPic;
mat4 jointOf(float i){int k=int(i+0.5)*3;vec4 a=uJ[k],b=uJ[k+1],c=uJ[k+2];return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
mat4 bend(){float w=aJ.z/255.;return jointOf(aJ.x)*(1.-w)+jointOf(aJ.y)*w;}`;
function dress(T, m, uni) {
    m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, uni);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + HEAD)
            .replace("#include <beginnormal_vertex>", "mat4 bm=bend();vec3 objectNormal=mat3(bm)*normal;")
            .replace("#include <begin_vertex>", `vec3 transformed=(bm*vec4(position,1.)).xyz;vCol=pow(aCol.rgb/255.,vec3(2.2));vMat=aMat;float c=floor(aCol.a+.5);
vPic=vec3(aUv.x,.516+aUv.y*.484,c);if(c>.5&&c<3.5){float q=c<1.5?uFace.x:c<2.5?uFace.y:uFace.z;vec2 o=vec2(mod(q,4.),floor(q/4.));vec2 e=.03+.94*aUv;vPic.xy=vec2((o.x+e.x)*.25,1.-(.5+(o.y+1.-e.y)*.25));}`);
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uPic;uniform float uFade;uniform vec3 uGlow;varying vec3 vCol;varying vec4 vMat;varying vec3 vPic;")
            .replace("#include <map_fragment>", `float cl=floor(vPic.z+.5);diffuseColor.rgb=vCol;
if(cl>4.5){if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5)discard;}else if(cl>.5){vec4 px=texture2D(uPic,vPic.xy);if(cl<3.5&&px.a<.06)discard;diffuseColor.rgb=diffuseColor.rgb*(1.-px.a)+px.rgb;}`)
            .replace("#include <roughnessmap_fragment>", "float roughnessFactor=max(.06,vMat.x);").replace("#include <metalnessmap_fragment>", "float metalnessFactor=vMat.y;")
            .replace("#include <opaque_fragment>", `float rf=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.6);
outgoingLight+=vec3(.62,.78,1.)*(.35+.65*diffuseColor.rgb)*rf*vMat.w*(.6+.4*normal.y)+uGlow*rf;outgoingLight=mix(outgoingLight+diffuseColor.rgb*vMat.z*.6,diffuseColor.rgb*1.15,step(.9,vMat.z));outgoingLight*=uFade;
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => "crowd"; return m;
}
function shadowOf(T, uni) {
    const m = new T.MeshDepthMaterial();
    m.onBeforeCompile = (s) => { s.uniforms.uJ = uni.uJ; s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute vec4 aJ;uniform vec4 uJ[${JOINTS * 3}];\n` + HEAD.slice(HEAD.indexOf("mat4 jointOf"))).replace("#include <begin_vertex>", "vec3 transformed=(bend()*vec4(position,1.)).xyz;"); };
    m.customProgramCacheKey = () => "crowd-shadow"; return m;
}

export function makeCrowd(T) {
    const cache = makeCache(), small = makeCache(), white = new T.Color(0, 0, 0);
    /** One character. fine: how finely it's made (0.4 close up, 0.28 in a full room). px: how big its small picture is (256; 512 for a face seen up close). Its joints are set by set(); where it stands is mesh.position / rotation, up to the page. */
    function body(look, fine = 0.4, px = PIC) {
        const g = gather(T, look, fine === 0.4 ? cache : small, fine, px), tex = new T.CanvasTexture(g.pic); tex.colorSpace = T.SRGBColorSpace; tex.premultiplyAlpha = true; tex.anisotropy = 2;
        const J = new Float32Array(JOINTS * 12); for (let i = 0; i < JOINTS; i++) J[i * 12] = J[i * 12 + 5] = J[i * 12 + 10] = 1;
        const uni = { uJ: { value: J }, uFace: { value: [0, 1, 4, 0] }, uPic: { value: tex }, uFade: { value: 1 }, uGlow: { value: white.clone() } };
        const mat = dress(T, new T.MeshStandardMaterial(), uni), sh = shadowOf(T, uni), mesh = new T.Mesh(g.geo, mat); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = sh;
        const put = (i, o, F, k = 1) => {   // from how it was made to where it is now
            const [bo, B, bk = 1] = g.bind[i], q = k / bk; let a = i * 12;
            for (let r = 0; r < 3; r++) {
                const x = (F[0][r] * B[0][0] + F[1][r] * B[1][0] + F[2][r] * B[2][0]) * q, y = (F[0][r] * B[0][1] + F[1][r] * B[1][1] + F[2][r] * B[2][1]) * q, z = (F[0][r] * B[0][2] + F[1][r] * B[1][2] + F[2][r] * B[2][2]) * q;
                J[a++] = x; J[a++] = y; J[a++] = z; J[a++] = o[r] - (x * bo[0] + y * bo[1] + z * bo[2]);
            }
        };
        function set(P, t = 0, lag = Z3) {
            const b = bones(P), js = joints(b); for (let i = 0; i < js.length; i++) put(i, js[i][0], js[i][1]);
            g.extra.forEach((x, i) => {
                let f, k = 1;
                if (x.hang) { const N = b.N, L = [dot(lag, N[0]), dot(lag, N[1]), dot(lag, N[2])], sway = Math.sin(t * 1.7 + x.hang.o[0]) * 1.2, h = x.hang.k; f = frameIn(js[2], x.hang.o, turned(WORLD, [(-L[2] * 2.2 - P.neck[0] * 0.5) * h, 0, (L[0] * 2.2 + sway - P.neck[2] * 0.6) * h])); }
                else if (x.wing) { const s = x.wing, a = 14 + 13 * Math.sin(t * 3.2); f = frameIn(js[1], [s * 3, -4, -8.2], turned(WORLD, [6, s * a, s * (3 + 3 * Math.sin(t * 3.2 - 0.7))])); }
                else if (x.fire.o) { k = 0.8 + 0.18 * Math.sin(t * 27 + x.fire.sx) + 0.1 * Math.sin(t * 47); f = frameIn(js[1], x.fire.o, [[1, 0, 0], [0, -1, 0], [0, 0, -1]]); }
                else { k = 0.75 + 0.3 * Math.sin(t * 31 + x.fire.sx) + 0.15 * Math.sin(t * 53); f = frameIn(js[x.fire.on[0] === "l" ? 9 : 12], [0, -1.6, -6.4], frameOf([0, -0.05, -1], [0, 1, 0])); }
                put(CORE.length + i, f[0], f[1], k);
            });
            face(P); return b;
        }
        /** Eyes and mouth for this moment, by swapping which small picture shows. */
        function face(P) {
            const f = uni.uFace.value, shut = (P.blink || 0) > 0.55, glad = P.eyes === 1; f[0] = shut ? 2 : glad ? 3 : 0; f[1] = shut ? 2 : glad ? 3 : 1; f[2] = P.mouth === 1 ? 5 : P.mouth === 2 ? 6 : 4;
        }
        return { mesh, set, uni, tris: g.tris, look: g.look, lk: look, dispose() { g.geo.dispose(); mat.dispose(); sh.dispose(); tex.dispose(); if (mesh.parent) mesh.parent.remove(mesh); } };
    }
    return { body, tidy() { [cache, small].forEach((c) => { if (c.size > 160) c.trim(80); }); } };
}

/* ---------- walking: a light jog, made from how far they have gone ---------- */
const beat = (p) => { const u = ((p % 1) + 1) % 1; return u < 0.5 ? [14 - 56 * u, 0, u > 0.42 ? (u - 0.42) * 260 : u < 0.08 ? -10 + u * 125 : 0] : [-14 + 28 * smooth((u - 0.5) * 2), 9.5 * Math.sin((u - 0.5) * TAU), 24 * (1 - (u - 0.5) * 3)]; };   // [how far forward, how high, toe down]: half the time on the floor, half swinging
/** Bend a standing pose into a jog: p counts steps (1 a full left and right), w 0 to 1 how much. */
export function jog(P, p, w) {
    if (w <= 0) return P;
    const L = beat(p), R = beat(p + 0.5), s = Math.cos(p * TAU), up = Math.abs(Math.sin(p * TAU)), K = 1 - w, mix = (k, v) => { const a = P[k]; P[k] = Array.isArray(a) ? a.map((x, i) => x * K + v[i] * w) : a * K + v * w; };
    mix("lFt", [4.2, 4.2 + L[1], L[0]]); mix("rFt", [-4.2, 4.2 + R[1], R[0]]); mix("lToe", L[2]); mix("rToe", R[2]);
    mix("pos", [0, 1.9 * up - 1.4, 0]); mix("root", [4, -7 * s, 0]); mix("spine", [7, 14 * s, 0]); mix("neck", [-8, -7 * s, 0]);
    mix("lSh", [34 * s, 0, 12]); mix("rSh", [-34 * s, 0, -12]); mix("lEl", [-62 + 14 * s, 0, 0]); mix("rEl", [-62 - 14 * s, 0, 0]);
    return P;
}
