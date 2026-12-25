/* ==========================================
   Anchor Board — Cloudstead drawn in 3D (three.js, js/vendor/three.min.js, MIT). Dec 23 2026.
   Used by the student's page, the board and the teacher's small pictures. Kept light for a school Chromebook: one island is
   two draws and about 9,000 triangles, and the picture gets smaller by itself when frames come slowly.
   Dec 24 2026, the look: painted, not realistic. The sun's shadows are drawn once, when a block changes (one picture of the island
   seen from the sun, kept until the next change), so a frame only looks them up. Shade is blue and sunlight is warm; bright colors
   ease off before white (soft); a block's outer edges catch the light; leaves, flowers and grass move in the wind; water mirrors
   the sky and foams at its banks; lanterns have a halo; the clouds and the islands far off are blocks too.
   makeView(T, canvas, atlas) -> { scene, cam, world(dims, { bare }), sunOn(world), day(t), ... , render(dt) }
========================================== */
import { PX, PER, TILES } from "./steadTiles.js?v=1";
import { makeLight, mesh, waterMesh } from "./steadMesh.js?v=2";
import { ell, tube, lathe, merge, rgb, light as paler, TAU } from "./shape3d.js?v=2";
import { ID, W as WIDE, H as TALL } from "./steadBlocks.js?v=2";
import { settle } from "./steadLife.js?v=2";

/* ---------- the pictures, with room round each one so far-off blocks never pick up their neighbor's color ---------- */
const PADN = 16, CELL = PX + PADN * 2, COLS = 8, AW = COLS * CELL, AH = Math.ceil(TILES.length / COLS) * CELL, SPOT = Object.fromEntries(TILES.map((n, i) => [n, [(i % COLS) * CELL + PADN, Math.floor(i / COLS) * CELL + PADN]]));
export const tiles = { px: PX, at: (n) => SPOT[n] };
let sheet = null;
export function loadTiles(site) {
    if (!sheet) sheet = new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { sheet = null; no(new Error("tiles")); }; im.src = (site || "") + "art/stead/tiles.webp?v=2"; });
    return sheet;
}
const from = (i) => [(i % PER) * PX, Math.floor(i / PER) * PX];
/** One block's picture for a button. */
export function icon(im, name, size) { const c = document.createElement("canvas"); c.width = c.height = size; const [x, y] = from(TILES.indexOf(name)); c.getContext("2d").drawImage(im, x, y, PX, PX, 0, 0, size, size); return c; }
/** A small block seen from a corner, for buttons: its top and two sides. */
export function blockIcon(im, b, size) {
    const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d"), s = size / 32; g.scale(s, s); const pic = (n) => from(TILES.indexOf(n));
    if (b.s === "plant") { const [x, y] = pic(b.t[1]); g.drawImage(im, x, y, PX, PX, 2, 1, 28, 28); return c; }
    const face = (n, m, dark, crop = 0) => { const [x, y] = pic(n); g.save(); g.transform(...m); g.drawImage(im, x, y + PX * crop, PX, PX * (1 - crop), 0, crop, 1, 1 - crop); if (dark) { g.globalAlpha = dark; g.fillStyle = "#0A1B40"; g.fillRect(0, crop, 1, 1 - crop); } g.restore(); };
    const box = (x, y, w, h, crop) => { /* w: half its width, h: how tall, from the middle of its floor */ face(b.t[0], [w, w / 2, -w, w / 2, x, y - h - w / 2], 0); face(b.t[1], [w, w / 2, 0, h / (1 - crop), x - w, y - h - (h * crop) / (1 - crop)], 0.12, crop); face(b.t[1], [w, -w / 2, 0, h / (1 - crop), x, y - h + w / 2 - (h * crop) / (1 - crop)], 0.34, crop); };
    if (b.s === "slab") box(16, 25, 14, 7.5, 0.5); else if (b.s === "lamp") box(16, 25, 8, 14, 0); else if (b.s === "post") { box(8, 24, 3, 17, 0); box(16, 28, 3, 17, 0); box(24, 24, 3, 17, 0); } else if (b.s === "stair") { box(16, 23.5, 14, 7.5, 0.5); box(20, 14, 8.500, 7, 0.5); } else box(16, 23.5, 14, 15, 0);
    return c;
}
function atlas(T, im) {
    const c = document.createElement("canvas"); c.width = AW; c.height = AH; const g = c.getContext("2d", { willReadFrequently: false });
    TILES.forEach((n, i) => {
        const [sx, sy] = from(i), [x, y] = SPOT[n], P = PADN; for (const [a, b, w, h, X, Y, WW, HH] of [[0, 0, PX, 1, x, y - P, PX, P], [0, PX - 1, PX, 1, x, y + PX, PX, P], [0, 0, 1, PX, x - P, y, P, PX], [PX - 1, 0, 1, PX, x + PX, y, P, PX], [0, 0, 1, 1, x - P, y - P, P, P], [PX - 1, 0, 1, 1, x + PX, y - P, P, P], [0, PX - 1, 1, 1, x - P, y + PX, P, P], [PX - 1, PX - 1, 1, 1, x + PX, y + PX, P, P]]) g.drawImage(im, sx + a, sy + b, w, h, X, Y, WW, HH);
        g.drawImage(im, sx, sy, PX, PX, x, y, PX, PX);
    });
    const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; t.premultiplyAlpha = true; return t;   // so a flower's edge never picks up the color of what isn't there
}

/* ---------- the time of day: 0 morning, 0.5 afternoon, 0.8 sunset, 1 night ---------- */
/* sun, sky: how bright it is, for the things js/steadPlay.js lights itself. S, A, F: sunlight, the sky's light in the shade, and the least there is */
const DAY = [
    [0.00, { top: "#2F80E4", mid: "#8FCBF7", low: "#FFE7C6", sun: [0.62, 0.56, 0.45], sky: [0.50, 0.56, 0.64], S: [1.06, 0.90, 0.68], A: [0.40, 0.50, 0.68], F: [0.12, 0.13, 0.18], cl: "#FFFDF6", cs: "#A9C6EC", night: 0, h: 0.42 }],
    [0.45, { top: "#1F74DE", mid: "#7CC5F8", low: "#E3F4FF", sun: [0.66, 0.60, 0.48], sky: [0.50, 0.56, 0.64], S: [1.06, 0.96, 0.76], A: [0.41, 0.51, 0.69], F: [0.13, 0.14, 0.19], cl: "#FFFFFF", cs: "#A3C4EE", night: 0, h: 0.8 }],
    [0.74, { top: "#3A5DB6", mid: "#F3A06F", low: "#FFD58F", sun: [0.78, 0.47, 0.24], sky: [0.42, 0.40, 0.52], S: [1.16, 0.64, 0.30], A: [0.37, 0.36, 0.54], F: [0.13, 0.11, 0.18], cl: "#FFE0BE", cs: "#B984AC", night: 0.1, h: 0.2 }],
    [0.88, { top: "#1B2A66", mid: "#7A4F92", low: "#F08A6A", sun: [0.30, 0.19, 0.20], sky: [0.27, 0.27, 0.42], S: [0.52, 0.27, 0.28], A: [0.27, 0.27, 0.47], F: [0.10, 0.10, 0.18], cl: "#C79ABF", cs: "#5B4A86", night: 0.6, h: 0.05 }],
    [1.00, { top: "#0A1440", mid: "#1D2E70", low: "#40508F", sun: [0.13, 0.17, 0.27], sky: [0.17, 0.21, 0.34], S: [0.22, 0.30, 0.50], A: [0.16, 0.21, 0.40], F: [0.07, 0.08, 0.16], cl: "#6F80B8", cs: "#2B3670", night: 1, h: 0.55 }],
];
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }, blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const DAYS = DAY.map(([t, d]) => [t, Object.assign({}, d, { top: hex(d.top), mid: hex(d.mid), low: hex(d.low), cl: hex(d.cl), cs: hex(d.cs) })]);
function dayAt(t) { let i = 0; while (i < DAYS.length - 2 && t > DAYS[i + 1][0]) i++; const [a, A] = DAYS[i], [b, B] = DAYS[i + 1], k = Math.max(0, Math.min(1, (t - a) / (b - a))), o = {}; for (const q in A) o[q] = Array.isArray(A[q]) ? blend(A[q], B[q], k) : A[q] + (B[q] - A[q]) * k; return o; }

/** What is in their hand is always in front: its depth is squeezed into the nearest sliver. */
export const CLOSE = "gl_Position.z=(gl_Position.z+gl_Position.w)*.02-gl_Position.w;";
/** The light every block, thing and creature here is drawn with. lit(picture, how much it faces the sun, sun, sky, lantern, tone). */
const EASE = "vec3 soft(vec3 c){vec3 x=max(c-.7,0.);return min(c,.7)+x/(1.+x*3.);}", REST = "uniform vec3 uSun,uSky,uFloor;vec3 rest(float n,float k,float g){vec3 d=uSky*k*(.55+.45*k)+uFloor;g*=g;return d+vec3(1.3,.8,.38)*g*(1.-.6*clamp(dot(d+uSun*n,vec3(.34)),0.,1.));}";
export const LIT = REST + EASE + "vec3 lit(vec3 t,float n,float s,float k,float g,float o){return soft(t*(uSun*n*s+rest(n*s,k,g))*o);}";
/** Is this place in the sun? p: where it is in the picture seen from the sun. a: the softer guess, for places outside that picture. */
const SHADE = "uniform highp sampler2DShadow uSh;uniform vec3 uShP;float shade(vec3 p,float a){vec2 e=abs(p.xy-.5);float m=max(e.x,e.y);if(uShP.x<.5||m>.5||p.z>1.)return a;float d=uShP.y,s=texture(uSh,p);if(uShP.z>.5)s=(s*2.+texture(uSh,p+vec3(d,d*.4,0.))+texture(uSh,p+vec3(-d*.4,d,0.))+texture(uSh,p+vec3(-d,-d*.4,0.))+texture(uSh,p+vec3(d*.4,-d,0.)))/6.;return mix(s,a,smoothstep(.46,.5,m));}";
export function makeView(T, canvas, im, { sharp = 1.5, small = false, clouds = true } = {}) {
    const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" }); ren.toneMapping = T.NoToneMapping; ren.outputColorSpace = T.LinearSRGBColorSpace; ren.shadowMap.enabled = true; ren.shadowMap.autoUpdate = false; ren.shadowMap.type = T.PCFShadowMap; ren.setPixelRatio(1);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(68, 1, 0.08, 420), map = atlas(T, im), zero = () => ({ value: new T.Vector3() });
    const U = { uMap: { value: map }, uSun: zero(), uSky: zero(), uFloor: zero(), uFog: zero(), uFar: { value: 0.0022 }, uT: { value: 0 }, uSize: { value: [AW, AH] }, uTop: zero(), uMid: zero(), uLow: zero(), uCl: zero(), uCs: zero(), uDir: zero(), uNight: { value: 0 }, uSh: { value: null }, uShM: { value: new T.Matrix4() }, uShP: { value: new T.Vector3(0, 0, 1) }, uWind: { value: still ? 0 : 1 }, uPlain: { value: 0 } };
    /* which way each kind of face looks, and how much of the sun it takes (6: a flower or a leaf, 7: short grass) */
    const FACE = "const vec3 NN[8]=vec3[8](vec3(1.,0.,0.),vec3(-1.,0.,0.),vec3(0.,1.,0.),vec3(0.,-1.,0.),vec3(0.,0.,1.),vec3(0.,0.,-1.),vec3(0.,1.,0.),vec3(0.,1.,0.));const float NL[8]=float[8](.66,0.,.90,0.,.45,0.,.72,.86);", WAVE = "float a=ext.w/255.*uWind;w.xz+=a*vec2(sin(uT*1.7+w.x*.8+w.z*.5+w.y*.6)+.4*sin(uT*3.9+w.z*2.1),cos(uT*1.4+w.z*.9+w.x*.4)*.7)*.16;";
    const block = (clear) => new T.ShaderMaterial({
        uniforms: Object.assign({}, U, { uGone: { value: 1 } }), transparent: clear, depthWrite: !clear,
        // all that changes slowly over a face is worked out at its corners: vA, the light without the sun, with the far haze beside it
        vertexShader: FACE + REST + "attribute vec2 tuv;attribute vec4 lit,ext;varying vec4 vU,vA,vS;varying vec3 vP;flat varying vec4 vE,vK;flat varying float vN;uniform vec2 uSize;uniform mat4 uShM;uniform float uFar;void main(){int f=int(ext.x+.5);float c=mod(ext.z,4.),k=floor(ext.z/4.);vU=vec4(tuv/uSize,mod(c,2.),step(1.5,c));vE=vec4(mod(ext.y,2.),mod(floor(ext.y/2.),2.),mod(floor(ext.y/4.),2.)*step(.5,abs(NN[f].y)),floor(ext.y/8.));vK=vec4(NN[f],k);vN=NL[f]*lit.w;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vS=vec4((uShM*vec4(w.xyz+NN[f]*.045,1.)).xyz,lit.x);vec4 m=viewMatrix*w;vA=vec4(rest(NL[f]*lit.x,lit.y,lit.z)*lit.w,1.-exp(-m.z*m.z*uFar*uFar));gl_Position=projectionMatrix*m;}",
        fragmentShader: "uniform vec3 uSun,uSky;" + EASE + SHADE + "uniform sampler2D uMap;uniform vec3 uFog,uDir,uMid,uTop;uniform float uT,uGone;varying vec4 vU,vA,vS;varying vec3 vP;flat varying vec4 vE,vK;flat varying float vN;void main(){vec4 t=texture2D(uMap,vU.xy);" + (clear ? "t.rgb/=max(t.a,.004);" : "") +
            "float s=0.;if(vN>0.){s=shade(vS.xyz,vS.w);if(vK.w==2.)s=.34+.66*s;}vec2 q=fwidth(vU.zw);float px=max(q.x,q.y);vec4 e=vE*(1.-smoothstep(.02,.055+px*.5,vec4(vU.z,1.-vU.z,vU.w,1.-vU.w)));e.xy=max(e.xy,e.zw);vec3 c=soft(t.rgb*(vA.rgb+uSun*(vN*s))*(1.+max(e.x,e.y)*(.1+.22*s)*(1.-smoothstep(.05,.3,px))));" +
            (clear ? "vec3 v=normalize(cameraPosition-vP),rr=reflect(-v,vK.xyz);float fr=pow(1.-abs(dot(v,vK.xyz)),3.);c=mix(c,mix(uMid,uTop,clamp(rr.y,0.,1.)),fr*.6);t.a=clamp(t.a+fr*.35,0.,1.);c+=uSun*s*pow(max(0.,dot(rr,uDir)),60.)*.8;c+=.03*max(0.,sin(vP.x*3.+uT*1.3)*sin(vP.z*3.4-uT)*sin(vP.y*2.6+uT*5.))*uSky;"
                : "if(vK.w==1.&&s>0.){float h=max(0.,dot(vK.xyz,normalize(normalize(cameraPosition-vP)+uDir)));h*=h;h*=h;h*=h;h*=h;c+=uSun*s*(h*h*h*.3);}else if(vK.w==3.)c=mix(c,t.rgb*1.06,.75);") + "gl_FragColor=vec4(mix(c,uFog,vA.w),t.a*uGone);}",
    });
    const solidM = block(false), clearM = block(true);
    /** Flowers, loose leaves and grass: the only pictures with holes, so they are kept apart and drawn after the blocks, where most of a tree's inside is already hidden. Leaves let some sun through, so their shade is lighter. */
    const cardM = new T.ShaderMaterial({ uniforms: U, vertexShader: FACE + REST + "attribute vec2 tuv;attribute vec4 lit,ext;varying vec2 vUv;varying vec4 vA,vS;flat varying float vN;uniform vec2 uSize;uniform mat4 uShM;uniform float uT,uWind,uFar,uPlain;void main(){int f=int(ext.x+.5);if(uPlain>.5&&ext.y>.5){gl_Position=vec4(2.,2.,2.,1.);return;}vUv=tuv/uSize;vN=NL[f]*lit.w;vec4 w=modelMatrix*vec4(position,1.);" + WAVE + "vS=vec4((uShM*vec4(w.xyz+vec3(.14,.26,.09),1.)).xyz,lit.x);vec4 m=viewMatrix*w;vA=vec4(rest(NL[f]*lit.x,lit.y,lit.z)*lit.w,1.-exp(-m.z*m.z*uFar*uFar));gl_Position=projectionMatrix*m;}", fragmentShader: "uniform vec3 uSun;" + EASE + SHADE + "uniform sampler2D uMap;uniform vec3 uFog;varying vec2 vUv;varying vec4 vA,vS;flat varying float vN;void main(){vec4 t=texture2D(uMap,vUv);if(t.a<.5)discard;gl_FragColor=vec4(mix(soft(t.rgb/t.a*(vA.rgb+uSun*(vN*(.34+.66*shade(vS.xyz,vS.w))))),uFog,vA.w),1.);}" });
    /** The island as the sun sees it: only how far off each place is. Short grass throws no shadow. */
    const castM = new T.ShaderMaterial({ uniforms: U, vertexShader: "attribute vec2 tuv;attribute vec4 ext;varying vec2 vUv;uniform vec2 uSize;void main(){vUv=tuv/uSize;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);if(ext.x>6.5)gl_Position=vec4(2.,2.,2.,1.);}", fragmentShader: "uniform sampler2D uMap;varying vec2 vUv;void main(){if(texture2D(uMap,vUv).a<.5)discard;gl_FragColor=vec4(1.);}" }); solidM.shadowSide = cardM.shadowSide = castM.shadowSide = 0;
    /** Water: it mirrors the sky, more so from the side, glints toward the sun, foams along its banks, and has streaks that run the way it runs. */
    const waterM = new T.ShaderMaterial({
        uniforms: U, transparent: true, depthWrite: false,
        vertexShader: "attribute vec2 tuv;attribute vec4 lit;attribute vec4 run;attribute float shore;varying vec2 vUv;varying vec4 vL;varying vec4 vR;varying float vD,vB;varying vec3 vP,vS;uniform vec2 uSize;uniform mat4 uShM;void main(){vUv=tuv/uSize;vL=lit;vR=run;vB=shore;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vS=(uShM*vec4(w.xyz+vec3(0.,.04,0.),1.)).xyz;vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}",
        fragmentShader: LIT + SHADE + "uniform sampler2D uMap;uniform vec3 uFog,uDir,uMid,uTop,uLow;uniform float uFar,uT;varying vec2 vUv;varying vec4 vL;varying vec4 vR;varying float vD,vB;varying vec3 vP,vS;void main(){vec4 t=texture2D(uMap,vUv);t.rgb/=max(t.a,.004);float sh=shade(vS,vL.x);" +
            "float k=clamp(length(vR.xyz),0.,1.),fall=step(.5,-vR.y);vec2 e=fall>.5?vec2(0.,-1.):normalize(vR.xz+vec2(1e-4));vec2 p=fall>.5?vec2(vP.x+vP.z,vP.y):vP.xz;float q=dot(p,e),r=dot(p,vec2(-e.y,e.x)),s=q*(fall>.5?1.7:2.6)-uT*(fall>.5?7.:3.6);float m=sin(r*9.+sin(s*.7)*.9)*sin(s+sin(r*5.)*1.7),still=max(0.,sin(vP.x*3.+uT*1.3)*sin(vP.z*3.4-uT));float w=mix(still*.25,smoothstep(.25,.9,m)*(fall>.5?1.:.75),k);" +
            "vec3 c=lit(t.rgb*vec3(.34,.72,.98),.8,sh,vL.y,vL.z,vL.w);vec3 v=normalize(cameraPosition-vP),n=normalize(vec3(.09*sin(vP.x*2.7+uT*1.1)+.06*sin(vP.z*5.3-uT*1.7+vP.x*2.),1.,.09*sin(vP.z*3.1-uT*.9)+.06*sin(vP.x*4.7+uT*1.5)));float fr=0.;if(fall<.5&&v.y>0.){fr=.1+.75*pow(1.-max(0.,dot(v,n)),3.);vec3 rr=reflect(-v,n);c=mix(c,mix(mix(uLow,uMid,smoothstep(0.,.25,rr.y)),uTop,smoothstep(.2,1.,rr.y))*(.35+.65*vL.y),fr);c+=uSun*sh*pow(max(0.,dot(rr,uDir)),90.)*.9;}" +
            "c+=w*mix(.12,.3,k)*(uSky+uSun*sh*.6);float foam=fall>.5?0.:smoothstep(.70,.80,vB+.07*sin(vP.x*7.+uT*1.6)*sin(vP.z*6.-uT*1.2));c=mix(c,soft(vec3(.95)*(uSun*sh*.7+uSky*vL.y+uFloor)),foam*.75);" +
            "float f=1.-exp(-vD*vD*uFar*uFar);gl_FragColor=vec4(mix(c,uFog,f),min(1.,t.a*(1.04+w*.4)+fr*.35+foam*.3)*clamp(vR.w,0.,1.));}",
    });
    /** A see-through world: the blocks of a plan that still have to be built. */
    const ghostly = (o) => { const g = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: solidM.vertexShader, fragmentShader: "uniform sampler2D uMap;uniform float uT;varying vec4 vU;varying vec3 vP;void main(){vec4 t=texture2D(uMap,vU.xy);if(t.a<.1)discard;t.rgb/=t.a;vec3 e=abs(fract(vP)-.5);float m=max(max(min(e.x,e.y),min(e.y,e.z)),min(e.x,e.z));float k=smoothstep(.44,.49,m);gl_FragColor=vec4(mix(t.rgb*.75+vec3(.16,.24,.32),vec3(.86,.95,1.),k),.36+.34*k+.05*sin(uT*2.6));}" }); o.group.children.slice().forEach((c) => { if (c.userData.halo) { c.parent.remove(c); return; } c.material = g; c.renderOrder = 6; c.castShadow = false; }); o.ghost = true; };
    /* ---------- sky ---------- */
    const dome = new T.BufferGeometry(); dome.setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 1, 3, -1, 1, -1, 3, 1]), 3)); const sky = new T.Mesh(dome, new T.ShaderMaterial({
        uniforms: Object.assign({ uInv: { value: new T.Matrix4() } }, U), depthTest: false, depthWrite: false,
        vertexShader: "varying vec3 vR;uniform mat4 uInv;void main(){vec4 p=uInv*vec4(position.xy,1.,1.);vR=p.xyz/p.w;gl_Position=vec4(position.xy,.9999,1.);}",
        fragmentShader: "varying vec3 vR;uniform vec3 uTop,uMid,uLow,uDir;uniform float uNight,uT;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}void main(){vec3 r=normalize(vR);float y=r.y;vec3 c=y>0.?mix(uMid,uTop,pow(min(1.,y*1.5),.65)):mix(uMid,uTop*.82+vec3(.02,.06,.07),smoothstep(0.,.9,-y*1.5));c=mix(c,uLow,exp(-abs(y)*7.)*.85);float s=max(0.,dot(r,uDir));c+=(1.-uNight*.8)*(vec3(1.,.78,.42)*(pow(s,10.)*.26+pow(s,90.)*.3))+mix(vec3(1.,.95,.8),vec3(.86,.9,1.),uNight)*(smoothstep(.9972,.9980,s)+.25*smoothstep(.990,.9965,s));if(uNight>.2&&y>0.){vec3 q=r*70.,i=floor(q);float k=h(i);vec3 o=fract(q)-.5;c+=step(.965,k)*smoothstep(.3,.0,length(o))*(uNight-.2)*(.6+.4*sin(uT*2.+k*90.));}gl_FragColor=vec4(c,1.);}",
    })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
    /* ---------- soft round things: the balloon, the animals. And clouds and far islands, in blocks ---------- */
    const toy = (kind, close) => new T.ShaderMaterial({
        uniforms: Object.assign({ uK: { value: 1 } }, U), vertexShader: "attribute vec3 color;varying vec3 vC,vN;varying float vD;void main(){vC=pow(color,vec3(.4545));vN=normalize(mat3(modelMatrix)*normal);vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;" + (close ? CLOSE : "") + "}",
        fragmentShader: LIT + "varying vec3 vC,vN;varying float vD;uniform vec3 uFog,uCl,uCs,uDir;uniform float uFar,uK;void main(){vec3 n=normalize(vN);" + (kind === "cloud" ? "float s=n.y>.5?1.:n.y<-.5?-.15:.42+.36*dot(n.xz,normalize(uDir.xz));vec3 c=mix(uCs,uCl,s);" : "float s=max(0.,dot(n,uDir)*.6+.4);vec3 c=soft(vC*(uSun*s*.86+uSky*(.78+.22*n.y)+uFloor)*uK);") + "float f=1.-exp(-vD*vD*uFar*uFar" + (kind === "cloud" ? "*.8" : kind === "far" ? "*6." : "") + ");gl_FragColor=vec4(mix(c,uFog,f),1.);}",
    });
    const toyM = toy(""), cloudM = toy("cloud"), farM = toy("far"), handM = toy("", true), geoOf = (g) => { const b = new T.BufferGeometry(); b.setAttribute("position", new T.BufferAttribute(g.p, 3)); b.setAttribute("normal", new T.BufferAttribute(g.n, 3)); b.setAttribute("color", new T.BufferAttribute(g.c, 3)); b.setIndex(new T.BufferAttribute(g.i, 1)); return b; };
    const toyOf = (g, close) => new T.Mesh(geoOf(g), close ? handM : toyM), puffs = [];
    if (clouds) {
        let r = 77; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
        /** Blocks this big, from how high and how low each column goes: only the faces that show, and long runs as one. at: [x, y, z]. */
        const cubes = (out, nx, nz, hi, lo, [ox, oy, oz], [sx, sy, sz], color) => {
            const face = (n, a, b, c, d, k) => { const i = out.p.length / 3, m = [0, 1, 2].map((q) => (a[q] + c[q]) / 2), lap = (v, q) => v[q] + Math.sign(v[q] - m[q]) * 0.012; for (const v of [a, b, c, d]) { out.p.push(ox + lap(v, 0) * sx, oy + lap(v, 1) * sy, oz + lap(v, 2) * sz); out.n.push(...n); out.c.push(...k); } out.i.push(i, i + 1, i + 2, i, i + 2, i + 3); }, H1 = (i, j) => (i < 0 || j < 0 || i >= nx || j >= nz ? null : hi[j * nx + i]), L1 = (i, j) => lo[j * nx + i];
            for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
                const h = H1(i, j); if (h == null) continue; const l = L1(i, j);
                if (H1(i - 1, j) !== h) { let e = i; while (H1(e + 1, j) === h) e++; face([0, 1, 0], [i, h, j + 1], [e + 1, h, j + 1], [e + 1, h, j], [i, h, j], color(h, i, j, true)); }
                if (i === 0 || H1(i - 1, j) == null || L1(i - 1, j) !== l) { let e = i; while (H1(e + 1, j) != null && L1(e + 1, j) === l) e++; face([0, -1, 0], [i, l, j], [e + 1, l, j], [e + 1, l, j + 1], [i, l, j + 1], color(l, i, j)); }
                for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const h2 = H1(i + dx, j + dz), l2 = h2 == null ? null : L1(i + dx, j + dz); for (const [y0, y1] of h2 == null ? [[l, h]] : [[Math.max(l, h2), h], [l, Math.min(h, l2)]]) if (y1 > y0) { const a = dx > 0 ? [i + 1, j + 1, i + 1, j] : dx < 0 ? [i, j, i, j + 1] : dz > 0 ? [i, j + 1, i + 1, j + 1] : [i + 1, j, i, j]; face([dx, 0, dz], [a[0], y0, a[1]], [a[2], y0, a[3]], [a[2], y1, a[3]], [a[0], y1, a[1]], color(y1, i, j, false)); } }
            }
        }, bag = () => ({ p: [], n: [], c: [], i: [] }), pack = (g) => ({ p: Float32Array.from(g.p), n: Float32Array.from(g.n), c: Float32Array.from(g.c), i: Uint32Array.from(g.i) });
        const ring = (n, near, far, lo, hi, big) => { const g = bag(); for (let i = 0; i < n; i++) { const q = (TAU * (i + rnd() * 0.7)) / n, d = near + rnd() * (far - near), k = big * (0.7 + rnd() * 0.7), fine = big > 9 ? 1.7 : 1, nx = Math.round((9 + rnd() * 6) * fine), nz = Math.round((6 + rnd() * 4) * fine), s = (k * 3.6) / nx, up = new Array(nx * nz).fill(null), dn = new Array(nx * nz).fill(0), bl = [0, 1, 2, 3].map((_, j) => [nx * (0.24 + 0.17 * j + (rnd() - 0.5) * 0.1), nz * (0.36 + rnd() * 0.28), nx * (0.2 + rnd() * 0.1), nz * (0.3 + rnd() * 0.14)]);
            for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { let f = 0; for (const [bx, bz, rx, rz] of bl) f = Math.max(f, 1 - ((x + 0.5 - bx) / rx) ** 2 - ((z + 0.5 - bz) / rz) ** 2); if (f > 0) { up[z * nx + x] = Math.ceil((f > 0.62 ? 3 : f > 0.28 ? 2 : 1) * fine); dn[z * nx + x] = f > 0.3 ? -Math.round(fine) : 0; } }
            cubes(g, nx, nz, up, dn, [Math.cos(q) * d - (nx * s) / 2, lo + rnd() * (hi - lo), Math.sin(q) * d - (nz * s) / 2], [s, s * 0.62, s], () => [1, 1, 1]); } return pack(g); };
        for (const [n, a, b, c, d, e, sp] of small ? [[12, 60, 120, -34, -20, 11, 0.004]] : [[13, 74, 150, 6, 46, 6.5, 0.0035], [17, 44, 130, -36, -20, 13, -0.002]]) { const m = new T.Mesh(geoOf(ring(n, a, b, c, d, e)), cloudM); m.frustumCulled = false; m.userData.sp = sp; scene.add(m); puffs.push(m); }
        if (!small) {   // other islands, a long way off
            const g = bag(), grass = rgb("#6FBF52"), soil = rgb("#8F6243"), rock = rgb("#8E96A8"), leaf = [rgb("#4FA84B"), rgb("#E08A3A"), rgb("#EFA0C2")], wood = rgb("#7A4F33");
            for (let i = 0; i < 7; i++) {
                const q = (TAU * (i + 0.2 + rnd() * 0.5)) / 7, d = 175 + rnd() * 90, N1 = 15, s = 3.2 + rnd() * 2.2, up = new Array(N1 * N1).fill(null), dn = new Array(N1 * N1).fill(0), R = 5 + rnd() * 2, a1 = rnd() * 6, o = [Math.cos(q) * d - (N1 * s) / 2, -26 + rnd() * 46, Math.sin(q) * d - (N1 * s) / 2], tops = [];
                for (let z = 0; z < N1; z++) for (let x = 0; x < N1; x++) { const dx = x + 0.5 - N1 / 2, dz = z + 0.5 - N1 / 2, e = Math.hypot(dx, dz), rim = R + Math.sin(Math.atan2(dz, dx) * 3 + a1) * 0.9; if (e > rim) continue; const u = 1 - e / rim; up[z * N1 + x] = Math.round(1.4 * Math.max(0, Math.sin(dx * 0.7 + a1) + Math.cos(dz * 0.6 + a1 * 2))); dn[z * N1 + x] = -Math.round(1 + 7 * u ** 0.8 * (0.75 + 0.25 * Math.sin(dx * 2.1 + dz * 1.7))); if (u > 0.25 && rnd() < 0.09) tops.push([x, z, up[z * N1 + x]]); }
                cubes(g, N1, N1, up, dn, o, [s, s, s], (h, x, z, top) => (top ? grass : h > -1 ? soil : rock)); const lf = leaf[i % 3]; for (const [x, z, h] of tops.slice(0, 5)) { cubes(g, 1, 1, [2], [0], [o[0] + (x + 0.35) * s, o[1] + h * s, o[2] + (z + 0.35) * s], [s * 0.3, s, s * 0.3], () => wood); cubes(g, 3, 3, [2, 2, 2, 2, 3, 2, 2, 2, 2], [0, 0, 0, 0, 0, 0, 0, 0, 0], [o[0] + (x - 0.6) * s, o[1] + (h + 1.4) * s, o[2] + (z - 0.6) * s], [s * 0.73, s * 0.73, s * 0.73], () => lf); }
            }
            const m = new T.Mesh(geoOf(pack(g)), farM); m.frustumCulled = false; scene.add(m); puffs.push(m); m.userData.sp = 0;
        }
    }
    /* ---------- the picture seen from the sun ---------- */
    const REACH = 21, sunL = new T.DirectionalLight("#FFFFFF", 0); { const c = sunL.shadow.camera; c.left = c.bottom = -REACH; c.right = c.top = REACH; c.near = 10; c.far = 90; sunL.castShadow = true; sunL.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); sunL.shadow.autoUpdate = false; scene.add(sunL, sunL.target); U.uShM.value = sunL.shadow.matrix; U.uShP.value.y = (small ? 0.9 : 1.1) / sunL.shadow.mapSize.x; }
    let sunny = null, stale = false; const SUN = [0.55, 1, 0.36], from0 = new T.Vector3();
    /** Whose shadows are drawn: one island at a time (the board moves this to the island it looks at). The others keep the softer light in their corners. */
    function sunOn(w) { if (sunny === w) return; if (sunny) sunny.casts(false); sunny = w; if (w) w.casts(!w.ghost); stale = true; }
    function aimSun() { if (!sunny) { U.uShP.value.x = 0; return; } sunny.group.updateWorldMatrix(true, false); from0.set(sunny.dims.w / 2, sunny.dims.h * 0.42, sunny.dims.w / 2).applyMatrix4(sunny.group.matrixWorld); sunL.target.position.copy(from0); sunL.position.set(from0.x + SUN[0] * 44, from0.y + SUN[1] * 44, from0.z + SUN[2] * 44); sunL.updateMatrixWorld(); sunL.target.updateMatrixWorld(); sunL.shadow.needsUpdate = true; ren.shadowMap.needsUpdate = true; }
    /* ---------- a halo round each thing that glows ---------- */
    const haloM = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: "attribute vec4 q;varying vec2 vQ;varying float vH;void main(){vQ=q.xy;vH=q.z;vec4 m=modelViewMatrix*vec4(position,1.);m.xy+=q.xy*q.w;m.z+=.55;gl_Position=projectionMatrix*m;}", fragmentShader: "uniform float uNight,uT;varying vec2 vQ;varying float vH;void main(){float r=length(vQ);if(r>1.)discard;float a=(1.-r)*(1.-r);gl_FragColor=vec4((vH>.5?vec3(.62,.45,1.):vec3(1.,.72,.32))*a*(.2+.42*uNight),1.);}" });
    const haloOf = (a, { w: ww, h: hh }) => { const p = [], q = [], x = []; let n = 0; for (let i = 0; i < a.length && n < 90; i++) { const id = a[i]; if (id !== ID.lamp && id !== ID.sun && id !== ID.crystal) continue; const y = Math.floor(i / (ww * ww)), r = i - y * ww * ww, X = (r % ww) + 0.5, Z = Math.floor(r / ww) + 0.5; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(X * 16, (y + (id === ID.lamp ? 0.38 : 0.5)) * 16, Z * 16); q.push(u, v, id === ID.crystal ? 1 : 0, id === ID.lamp ? 1.15 : 1.6); } x.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3); n++; } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("q", new T.Float32BufferAttribute(q, 4)); g.setIndex(x); return [g, n]; };
    /* ---------- a round shadow under something that moves ---------- */
    const spotG = new T.BufferGeometry(), spotM = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: "varying vec2 vQ;void main(){vQ=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 vQ;void main(){float r=dot(vQ,vQ);if(r>1.)discard;gl_FragColor=vec4(.03,.06,.16,.42*(1.-r)*(1.-r*.4));}" }); spotG.setAttribute("position", new T.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 3)); spotG.setIndex([0, 1, 2, 0, 2, 3]);
    const spot = () => { const o = new T.Mesh(spotG, spotM); o.frustumCulled = false; o.renderOrder = 1; o.visible = false; scene.add(o); return { o, /** y: the ground there; up: how far above it they are. */ put(x, y, z, r, up = 0) { const k = Math.max(0, 1 - up / 5); o.visible = k > 0.02 && y > 0; o.position.set(x, y + 0.02, z); o.scale.set(r * (0.6 + 0.4 * k), 1, r * (0.6 + 0.4 * k)); }, hide() { o.visible = false; } }; };
    /* ---------- a block world in the scene ---------- */
    /** dims: { w, h }. Its corner is at group.position. set(a, flow) works out the light and the faces (2 to 6 milliseconds); wet(a, flow) only the water's.
        flow: running water, from js/steadLife.js. Left out, an island finds its own. bare: no short grass. */
    function world(dims, { bare = false } = {}) {
        const L = makeLight(dims), group = new T.Group(), parts = [solidM, clearM, waterM, cardM].map((m, i) => { const g = new T.BufferGeometry(), o = new T.Mesh(g, m); o.scale.set(1 / 16, 1 / 16, 1 / 16); o.frustumCulled = false; o.renderOrder = [0, 5.2, 5, 1][i]; o.visible = false; group.add(o); return o; }), halo = new T.Mesh(new T.BufferGeometry(), haloM); halo.scale.set(1 / 16, 1 / 16, 1 / 16); halo.frustumCulled = false; halo.renderOrder = 5.4; halo.visible = false; halo.userData.halo = 1; group.add(halo); parts[0].customDepthMaterial = parts[3].customDepthMaterial = castM; let made = null, water = null;
        const lay = (o, d) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(d.pos, 3)); g.setAttribute("tuv", new T.BufferAttribute(d.uv, 2)); g.setAttribute("lit", new T.BufferAttribute(d.lit, 4, true)); if (d.ext) g.setAttribute("ext", new T.BufferAttribute(d.ext, 4)); if (d.shore) g.setAttribute("shore", new T.BufferAttribute(d.shore, 1, true)); if (d.run) g.setAttribute("run", new T.BufferAttribute(d.run, 4, true)); g.setIndex(new T.BufferAttribute(d.idx, 1)); o.geometry.dispose(); o.geometry = g; o.visible = d.m > 0; };
        const wet = (a, flow) => { water = waterMesh(a, flow, dims, L, tiles); lay(parts[2], water); };
        scene.add(group);
        const me = { group, light: L, dims, casts(on) { parts[0].castShadow = parts[3].castShadow = on; }, wet, get faces() { return made ? (made.solid.m + made.clear.m + made.cards.m + water.m) / 6 : 0; }, set(a, flow) { L.run(a); made = mesh(a, dims, L, tiles, [0, 0, dims.w, dims.w], bare); lay(parts[0], made.solid); lay(parts[1], made.clear); lay(parts[3], made.cards); wet(a, flow || (dims.w === WIDE && dims.h === TALL ? settle(a) : null)); const [g, n] = haloOf(a, dims); halo.geometry.dispose(); halo.geometry = g; halo.visible = n > 0; if (sunny === me) stale = true; }, show(on) { group.visible = on; }, stop() { if (sunny === me) sunOn(null); parts.forEach((o) => o.geometry.dispose()); halo.geometry.dispose(); scene.remove(group); } };
        if (!sunny) sunOn(me); return me;
    }
    /* ---------- bits that fly off blocks ---------- */
    const MOST = 140, cube = new T.BufferGeometry(); { const p = [], n = [], c = [], q = [], k = 0.5; [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach((d) => { const u = [d[1], d[2], d[0]], v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], b = p.length / 3; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => { for (let e = 0; e < 3; e++) { p.push((d[e] + u[e] * i + v[e] * j) * k); n.push(d[e]); c.push(1); } }); q.push(b, b + 1, b + 2, b, b + 2, b + 3); }); cube.setAttribute("position", new T.Float32BufferAttribute(p, 3)); cube.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); cube.setIndex(q); }
    const bitM = new T.ShaderMaterial({ uniforms: U, vertexShader: "varying vec3 vC;uniform vec3 uSun,uSky,uFloor;void main(){vec3 l=uSun*.55+uSky+uFloor;vC=instanceColor*mix(l,vec3(1.),step(1.01,instanceColor.r+instanceColor.g+instanceColor.b-1.9))*(.8+.2*normal.y);gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}" }), bitsMesh = new T.InstancedMesh(cube, bitM, MOST); bitsMesh.setColorAt(0, new T.Color(1, 1, 1)); bitsMesh.count = 0; bitsMesh.frustumCulled = false; scene.add(bitsMesh);
    const bits = [], mat = new T.Matrix4(), col = new T.Color(), means = new Map();
    /** The usual color of a picture, for its crumbs. */
    const shade = (name) => { if (!means.has(name)) { const c = document.createElement("canvas"); c.width = c.height = 4; const g = c.getContext("2d", { willReadFrequently: true }), [x, y] = from(TILES.indexOf(name)); g.drawImage(im, x, y, PX, PX, 0, 0, 4, 4); const d = g.getImageData(0, 0, 4, 4).data, l = []; for (let i = 0; i < 16; i++) if (d[i * 4 + 3] > 100) l.push([d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255]); means.set(name, l.length ? l : [[0.5, 0.7, 0.4]]); } const l = means.get(name); return l[Math.floor(Math.random() * l.length)]; };
    function burst(x, y, z, n, colors, { up = 3, out = 2, size = 0.12, life = 0.7, fall = 12 } = {}) { for (let i = 0; i < n && bits.length < MOST; i++) { const q = Math.random() * TAU, o = Math.random() * out; bits.push({ x: x + (Math.random() - 0.5) * 0.7, y: y + (Math.random() - 0.5) * 0.7, z: z + (Math.random() - 0.5) * 0.7, vx: Math.cos(q) * o, vy: up * (0.4 + Math.random()), vz: Math.sin(q) * o, s: size * (0.6 + Math.random() * 0.8), a: 0, l: life * (0.7 + Math.random() * 0.6), c: typeof colors === "function" ? colors() : colors[i % colors.length], f: fall }); } }
    function stepBits(dt) {
        let k = 0; for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.a += dt; if (b.a >= b.l) { bits.splice(i, 1); continue; } b.vy -= b.f * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; }
        for (const b of bits) { const s = b.s * Math.min(1, (b.l - b.a) / 0.25); mat.set(s, 0, 0, b.x, 0, s, 0, b.y, 0, 0, s, b.z, 0, 0, 0, 1); bitsMesh.setMatrixAt(k, mat); bitsMesh.setColorAt(k++, col.setRGB(...b.c, T.LinearSRGBColorSpace)); } bitsMesh.count = k; if (k) { bitsMesh.instanceMatrix.needsUpdate = true; bitsMesh.instanceColor.needsUpdate = true; }
    }

    /* ---------- the light, the size, a frame ---------- */
    let t = 0, w = 0, h = 0, scale = Math.min(sharp, window.devicePixelRatio || 1), tier = 0, slow = 0, fast = 0, d0 = null;
    function day(k) { d0 = dayAt(k); const put = (u, a) => u.value.set(a[0], a[1], a[2]); put(U.uSun, d0.S); put(U.uSky, d0.A); put(U.uFloor, d0.F); put(U.uFog, blend(d0.mid, d0.low, 0.45)); put(U.uTop, d0.top); put(U.uMid, d0.mid); put(U.uLow, d0.low); put(U.uCl, d0.cl); put(U.uCs, d0.cs); U.uNight.value = d0.night; const n = Math.hypot(0.55, d0.h, 0.36); U.uDir.value.set(0.55 / n, d0.h / n, 0.36 / n); }
    function fit() { const cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw || !ch) return false; const k = scale * [1, 1, 0.8, 0.62, 0.5][tier], W2 = Math.max(2, Math.round(cw * k)), H2 = Math.max(2, Math.round(ch * k)); if (W2 !== w || H2 !== h) { w = W2; h = H2; ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } return true; }
    /** Frames that keep coming slowly first take away the loose leaves and the soft edge of shadows, then make the picture a step smaller at a time; from the fourth step the far clouds go too. Never back up in the same game, so it doesn't flicker. */
    /* a device that was slow last time starts a step lighter, for two weeks */
    const KEPT = "anchor-stead-3d"; if (!small) try { const k = JSON.parse(localStorage.getItem(KEPT)); if (k && Date.now() - k.at < 12096e5 && k.t > 0) setTier(Math.min(2, k.t)); } catch (e) { /* no storage */ }
    function setTier(n) { tier = n; U.uShP.value.z = n ? 0 : 1; U.uPlain.value = n ? 1 : 0; if (puffs[0]) puffs[0].visible = n < 3; }
    function pace(dt) { if (dt <= 0 || dt > 0.4) return; if (dt > 1 / 27) slow += dt; else slow = Math.max(0, slow - dt * 0.7); if (slow > 2.2 && tier < 4) { slow = 0; setTier(tier + 1); try { if (!small) localStorage.setItem(KEPT, JSON.stringify({ t: tier, at: Date.now() })); } catch (e) { /* no storage */ } } }
    function render(dt) {
        t += dt; U.uT.value = t; if (!fit()) return; stepBits(dt); puffs.forEach((p) => { p.rotation.y += dt * p.userData.sp; });
        cam.updateMatrixWorld(); sky.material.uniforms.uInv.value.copy(cam.matrixWorld).setPosition(0, 0, 0).multiply(cam.projectionMatrixInverse);
        if (stale) { stale = false; aimSun(); } ren.render(scene, cam); if (sunny && !U.uShP.value.x && sunL.shadow.map) { U.uSh.value = sunL.shadow.map.depthTexture; U.uShP.value.x = 1; ren.render(scene, cam); }   // the very first frame makes that picture, then uses it
    }
    day(0.2);
    return { T, ren, scene, cam, U, world, sunOn, spot, ghostly, day, burst, shade, render, fit, pace, toyOf, toyM, handM, im, puffs, get tier() { return tier; }, setTier, get t() { return t; }, get now() { return d0; }, info: () => ({ calls: ren.info.render.calls, tris: ren.info.render.triangles, w, h, tier }), stop() { if (sunL.shadow.map) sunL.shadow.map.dispose(); ren.dispose(); map.dispose(); const x = ren.getContext().getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } };
}

/* ---------- a crate of blocks under a balloon ---------- */
const TIERS = [["#8FB7E8", "#F4F7FB"], ["#F2B33D", "#FFF1CF"], ["#EF6A5A", "#FFE3D6"], ["#8A5BD6", "#F1E2FF"], ["#2FB3AE", "#FFE08A"]];
export function crateToy(V, tier) {
    const [a, b] = TIERS[Math.max(0, Math.min(4, tier))].map(rgb), wood = rgb("#D39A5C"), band = rgb("#7A4A2B"), rope = rgb("#E8D3A8"), g = new V.T.Group(), l = [];
    l.push(ell([0, 0.42, 0], [0.42, 0.42, 0.42], wood, { nu: 20, nv: 12, e: 0.14 })); for (const x of [-0.36, 0.36]) for (const z of [-0.36, 0.36]) l.push(ell([x, 0.42, z], [0.085, 0.445, 0.085], band, { nu: 8, nv: 8, e: 0.2 })); for (const y of [0.06, 0.78]) { l.push(ell([0, y, 0], [0.455, 0.075, 0.455], band, { nu: 20, nv: 6, e: 0.12 })); }
    for (const s of [0, 1, 2, 3]) { const q = (s * TAU) / 4, o = [Math.sin(q) * 0.43, 0.42, Math.cos(q) * 0.43]; l.push(ell(o, [0.12, 0.12, 0.12], a, { nu: 10, nv: 8 })); }
    const balloon = [lathe([0, 1.55, 0], [[0.07, 0], [0.16, 0.05], [0.42, 0.42], [0.62, 0.86], [0.66, 1.1], [0.58, 1.38], [0.36, 1.6], [0.12, 1.68], [0, 1.69]], (u) => (Math.floor(u * 8 + 0.001) % 2 ? a : b), { nu: 24, soft: 2 })]; for (const x of [-1, 1]) for (const z of [-1, 1]) balloon.push(tube([[x * 0.36, 0.82, z * 0.36], [x * 0.2, 1.25, z * 0.2], [x * 0.08, 1.62, z * 0.08]], 0.014, rope, { nu: 5, nv: 4 }));
    const box = V.toyOf(merge(l)), air = V.toyOf(merge(balloon)); g.add(box, air); g.userData = { box, air }; V.scene.add(g); return g;
}
/* ---------- small round animals that come to live on an island ---------- */
export const PETS = [["Mossback", "#6FB55A", "#4C8A4B"], ["Puffling", "#F6F1E6", "#F2935F"], ["Emberfox", "#F0893E", "#FFF3E0"]];
export function petToy(V, k) {
    const [, c1, c2] = PETS[k % PETS.length], a = rgb(c1), b = rgb(c2), ink = rgb("#1B2440"), wh = [1, 1, 1], l = [], eye = (x, y, z, r) => { for (const s of [-1, 1]) { l.push(ell([x * s, y, z], [r, r * 1.15, r * 0.6], ink, { nu: 8, nv: 6 })); l.push(ell([x * s + r * 0.3, y + r * 0.45, z + r * 0.45], [r * 0.34, r * 0.34, r * 0.3], wh, { nu: 6, nv: 5 })); } }, feet = (x, z0, z1, c, r = 0.075) => { for (const s of [-1, 1]) for (const z of [z0, z1]) l.push(ell([x * s, 0.07, z], [r, 0.08, r * 1.1], c, { nu: 8, nv: 6 })); };
    if (k % 3 === 0) { l.push(ell([0, 0.2, 0], [0.3, 0.13, 0.36], rgb("#D9C08A"), { nu: 14, nv: 8 }), ell([0, 0.27, -0.02], [0.32, 0.27, 0.36], (u, v) => (v > 0.5 && (Math.floor(u * 7) + Math.floor(v * 9)) % 2 ? a : b), { nu: 21, nv: 12, warp: (d, p) => [p[0], Math.max(p[1], -0.02), p[2]] }), ell([0, 0.27, 0.42], [0.14, 0.13, 0.15], rgb("#E8D49C"), { nu: 12, nv: 9 })); eye(0.07, 0.31, 0.53, 0.032); feet(0.22, 0.22, -0.22, rgb("#C9AE78")); l.push(ell([0.06, 0.55, -0.05], [0.05, 0.06, 0.05], rgb("#F083B2"), { nu: 7, nv: 5 })); }
    else if (k % 3 === 1) { l.push(ell([0, 0.32, 0], [0.24, 0.27, 0.23], a, { nu: 14, nv: 11 }), ell([0, 0.34, 0.21], [0.05, 0.045, 0.09], b, { nu: 8, nv: 6 })); for (const s of [-1, 1]) { l.push(ell([0.23 * s, 0.3, -0.02], [0.05, 0.14, 0.12], paler(rgb("#9FB7D9"), 0.2), { nu: 9, nv: 7 })); l.push(ell([0.09 * s, 0.05, 0.04], [0.06, 0.045, 0.1], b, { nu: 8, nv: 5 })); } l.push(ell([0, 0.62, -0.02], [0.03, 0.08, 0.03], b, { nu: 6, nv: 5 })); eye(0.1, 0.42, 0.185, 0.033); }
    else { l.push(ell([0, 0.27, -0.04], [0.17, 0.17, 0.28], a, { nu: 14, nv: 10 }), ell([0, 0.41, 0.24], [0.18, 0.16, 0.17], a, { nu: 14, nv: 10 }), ell([0, 0.36, 0.38], [0.085, 0.065, 0.1], b, { nu: 10, nv: 7 }), ell([0, 0.385, 0.475], [0.028, 0.024, 0.02], ink, { nu: 6, nv: 5 }), ell([0, 0.36, -0.42], [0.1, 0.12, 0.2], a, { nu: 10, nv: 8 }), ell([0, 0.41, -0.57], [0.075, 0.085, 0.1], b, { nu: 9, nv: 7 })); for (const s of [-1, 1]) l.push(ell([0.105 * s, 0.57, 0.2], [0.055, 0.1, 0.035], a, { nu: 8, nv: 6 })); eye(0.08, 0.44, 0.385, 0.03); feet(0.1, 0.14, -0.2, rgb("#5A3822"), 0.055); }
    const g = V.toyOf(merge(l)); V.scene.add(g); return g;
}
export { ID };
