/* ==========================================
   Anchor Board — what the main lobby is made of, and its light (Dec 24 2026, QUEUE 385). Eddie: "I want the main lobby area that they start in to be walkable and to get
   grander and better graphics and detailed". Made the way the board game room is (js/denSkin.js): real surfaces with a grain and a relief, one material that knows them all, and
   light worked out ahead of time, every bounce of it, by tools/hub/harbor/lobby/light.mjs. The page only looks it up, so all of the room's still things are one draw.

   KINDS      each surface: [which tile of art/harbor/lobbyskin.webp, how big a tile is, how rough (0 a mirror, 1 chalk), how deep its relief looks, how much it shines, is it metal]
   made(kind, shape)      says what a shape is made of (shapes from js/coastSkin.js's makers know how a grain runs)
   FLOOR      where the floor's light is in art/harbor/lobbylight.webp: { x, z (its middle), w, d }. Every other point has its own, in art/harbor/lobbypoints.png, in the order js/lobbyShell.js
              makes them: what is always there, then the ferry's door, then the plain wall a class without My Path has instead.
   lobbySkin(T, o) -> { solid(shape), floor(shape), part(mesh, triangles, two), level(k), dress(rest, low), lit, end }. o: { lamps: [[x, y, z, color]] (up to six, for the shine), path }
     part: some of the same points as a draw of its own; two: as the floor mirrors it. level: 0 all of it, 1 no relief and no mirrored room, 2 only color and light. Until dress() is done, or if its pictures never come, it is
     lit plainly.
========================================== */
import * as M from "./vendor/three.more.min.js?v=1";
import { picture } from "./coastLight.js?v=5";
import { flatQ } from "./coastSkin.js?v=7";
const HERE = (f) => "../art/harbor/" + f;
export const KINDS = { marble: [0, 190, 0.16, 0.05, 1.1, 0], stone: [1, 120, 0.55, 0.5, 0.45, 0], wood: [2, 84, 0.36, 0.5, 1, 0], leather: [3, 44, 0.40, 0.9, 0.9, 0], wool: [4, 27, 1, 1.1, 0.02, 0], brass: [5, 60, 0.26, 0.12, 1, 1], paint: [6, 90, 0.34, 0.12, 0.8, 0], damask: [7, 118, 0.62, 0.5, 0.35, 0], leaf: [6, 30, 0.42, 0.2, 0.7, 0], velvet: [4, 9, 0.95, 0.35, 0.05, 0] };
const NAMES = Object.keys(KINDS), LAYERS = 8;
export const FLOOR = { x: 0, z: -78, w: 1030, d: 826 };
export function made(kind, g) {
    const [, s] = KINDS[kind], n = NAMES.indexOf(kind), V = g.p.length / 3, k = new Float32Array(V * 3); if (!g.q) flatQ(g); const sx = g.round ? Math.max(1, Math.round(g.round / s)) / g.round : 1 / s;
    for (let i = 0; i < V; i++) { k[i * 3] = g.q[i * 2] * sx; k[i * 3 + 1] = g.q[i * 2 + 1] / s; k[i * 3 + 2] = n; } g.k = k; return g;
}

/* ---------- the shaders ---------- */
const F = (v) => Number(v).toFixed(4), LAMPS = 6;
const VERT = `attribute vec3 color,k3;attribute vec4 e4;varying vec3 c,w,n;varying vec4 e;varying vec2 q;flat varying float k;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normal;c=color;e=e4;q=k3.xy;k=k3.z;gl_Position=projectionMatrix*viewMatrix*p;}`;
const LOOK = `precision mediump sampler2DArray;uniform sampler2DArray skin;uniform sampler2D glow;uniform float lvl,has;uniform vec3 P[${LAMPS}],K[${LAMPS}];varying vec3 c,w,n;varying vec4 e;varying vec2 q;flat varying float k;
const vec4 HOW[${NAMES.length}]=vec4[](${NAMES.map((x) => { const [l, , r, d, s] = KINDS[x]; return `vec4(${l}.,${F(r)},${F(d)},${F(s)})`; }).join(",")});
vec3 film(vec3 c){c*=1.08;c=mat3(.5972,.0760,.0284,.3546,.9083,.1338,.0482,.0157,.8378)*c;vec3 a=c*(c+.0246)-.0000905,b=c*(.983729*c+.4329)+.238081;c=a/b;c=mat3(1.6047,-.1021,-.0033,-.5311,1.1081,-.0728,-.0737,-.0060,1.0760)*c;return clamp(c,0.,1.);}
vec3 toEye(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(.41666))-.055,step(.0031308,c));}
vec3 plainly(vec3 g){vec3 s=vec3(.34,.33,.36)*(.8+.35*g.y);for(int i=0;i<${LAMPS};i++){vec3 d=P[i]-w;float r=dot(d,d);s+=K[i]*max(0.,dot(g,d)/sqrt(r)*.8+.2)/(r+900.);}return s;}
vec3 sparks(vec3 N,vec3 v,float r,float s){float z=max(.004,r*r*r*r),nv=max(.05,dot(N,v));vec3 o=vec3(0.);for(int i=0;i<${LAMPS};i++){vec3 d=P[i]-w;float R=dot(d,d);d*=inversesqrt(R);vec3 h=normalize(d+v);float nh=max(0.,dot(N,h)),nl=max(0.,dot(N,d)),t=nh*nh*(z-1.)+1.,f=.04+.96*pow(1.-max(0.,dot(h,v)),5.);o+=K[i]*nl*f*min(30.,z/(3.1416*t*t))/(4.*mix(max(nl,.1)*nv,1.,r)+.03)/(R+900.);}return o*s;}
/** The room as something shiny sees it, softly: the blue dome with its gold light, the evening in the glass at the front, warm walls, the pale floor. */
vec3 room(vec3 d,float r){float s=.10+r*.5,u=d.y;vec3 o=mix(vec3(.34,.29,.24),vec3(.27,.25,.27),smoothstep(-.4-s,.1+s,u));float f=smoothstep(.15-s,.55+s,-d.z),b=smoothstep(.02-s,.10+s,u)*smoothstep(.52+s,.34-s,u);o=mix(o,vec3(.62,.78,1.10),f*b*.85);
o=mix(o,vec3(1.20,.78,.36),smoothstep(.36-s,.5+s,u)*smoothstep(.72+s,.55-s,u)*.8);return mix(o,vec3(.13,.21,.46),smoothstep(.62-s,.82+s,u)*.85);}
`;
const SOLID = LOOK + `uniform float two;void main(){int K0=int(k+.5);vec4 H=HOW[K0];vec3 g=normalize(n),v=normalize(cameraPosition-w);vec4 t=texture(skin,vec3(q,H.x));vec3 a=c*(t.r*2.),L=has<.5?plainly(g):e.rgb*e.rgb*4.;float metal=K0==${NAMES.indexOf("brass")}?1.:0.;
if(lvl>1.5||two>.5){vec3 o=a*L;if(metal>.5)o=a*(L*.75+.16);gl_FragColor=vec4(toEye(film(o)),1.);return;}
float r=clamp(H.y+(.5-t.r)*.7*(1.-metal*.6),.06,1.);vec3 N=g;
if(lvl<.5&&H.z>.06){vec3 px=dFdx(w),py=dFdy(w),r1=cross(py,g),r2=cross(g,px);vec2 dx=dFdx(q),dy=dFdy(q);vec3 tu=r1*dx.x+r2*dy.x,tv=r1*dx.y+r2*dy.y;float im=inversesqrt(max(max(dot(tu,tu),dot(tv,tv)),1e-20));vec2 b=(t.ba-.502)*2.*H.z;N=normalize(g+(tu*b.x+tv*b.y)*im*1.3);
vec3 D=normalize(vec3(-w.x*.2,340.-w.y,-60.-w.z)*.004+g*.15);L*=clamp((dot(N,D)*.62+.42)/(dot(g,D)*.62+.42),.4,1.6);L*=1.-dot(b,b)*.2;}
float y=dot(L,vec3(.3,.5,.2)),o=clamp(y*1.5,0.,1.),nv=max(0.,dot(N,v));vec3 s=sparks(N,v,r,H.w)*mix(.35,1.,o);
if(metal>.5){vec3 R=reflect(-v,N);gl_FragColor=vec4(toEye(film(a*(room(R,r)*(.55+.9*o)*1.5+L*.30)+s*a*14.)),1.);return;}
if(lvl<.5){float f=(.04+.96*pow(1.-nv,5.)*(1.-r)*(1.-r*.5))*H.w;s+=room(reflect(-v,normalize(mix(g,N,.55))),r)*f*mix(.4,1.1,o);}
gl_FragColor=vec4(toEye(film(a*L+s)),1.);}`;
/** The floor: polished stone. What it mirrors is drawn under it, upside down, and shows through more the flatter you look. */
const FLOORS = LOOK + `uniform float shine;void main(){int K0=int(k+.5);vec4 H=HOW[K0];vec3 g=vec3(0.,1.,0.),v=normalize(cameraPosition-w);vec4 t=texture(skin,vec3(q,H.x));vec3 a=c*(t.r*2.);vec2 m=(w.xz-vec2(${F(FLOOR.x - FLOOR.w / 2)},${F(FLOOR.z - FLOOR.d / 2)}))/vec2(${F(FLOOR.w)},${F(FLOOR.d)});vec3 L=texture2D(glow,m).rgb;L=has<.5?plainly(g):L*L*4.;
float metal=K0==${NAMES.indexOf("brass")}?1.:0.,nv=max(0.,v.y),f=.05+.95*pow(1.-nv,4.);vec3 o=metal>.5?a*(L*.6+.3):a*L;if(lvl<1.5)o+=sparks(g,v,.2,1.)*mix(vec3(1.),a*9.,metal);if(shine<.5)o+=vec3(.27,.30,.40)*f*.45;gl_FragColor=vec4(toEye(film(o)),1.-shine*clamp(f*.62,.07,.52));}`;

export function lobbySkin(T, o) {
    const ends = [], one = (v) => new T.DataTexture(new Uint8Array(v), 1, 1), keep = (x) => { ends.push(() => x.dispose()); x.needsUpdate = true; return x; }, V3 = (a) => new T.Vector3(...a), late = []; let gone = false;
    const blank = keep(Object.assign(new M.DataArrayTexture(new Uint8Array([128, 128, 128, 128]), 1, 1, 1), { format: T.RGBAFormat })), dark = keep(one([90, 90, 120, 255])), lamps = Array.from({ length: LAMPS }, (_, i) => o.lamps[i] || [0, -9999, 0, [0, 0, 0]]);
    const U = { skin: { value: blank }, glow: { value: dark }, lvl: { value: 0 }, has: { value: 0 }, shine: { value: 1 }, P: { value: lamps.map((l) => V3(l)) }, K: { value: lamps.map((l) => V3(l[3])) } }, mat = (x) => { const m = new T.ShaderMaterial(x); ends.push(() => m.dispose()); return m; };
    const shape = (g, own) => { const b = new T.BufferGeometry(); b.setAttribute("position", new T.BufferAttribute(g.p, 3)); b.setAttribute("normal", new T.BufferAttribute(g.n, 3)); b.setAttribute("color", new T.BufferAttribute(g.c, 3)); b.setAttribute("k3", new T.BufferAttribute(g.k, 3)); if (own) { b.setAttribute("e4", new T.BufferAttribute(new Uint8Array((g.p.length / 3) * 4).fill(90), 4, true)); late.push([b, g]); } b.setIndex(new T.BufferAttribute(g.i, 1)); ends.push(() => b.dispose()); return b; };
    const flat = mat({ uniforms: Object.assign({ two: { value: 1 } }, U), vertexShader: VERT, fragmentShader: SOLID }), full = mat({ uniforms: Object.assign({ two: { value: 0 } }, U), vertexShader: VERT, fragmentShader: SOLID });
    const me = {
        lit: false, solid: (g) => new T.Mesh(shape(g, true), full), floor: (g) => new T.Mesh(shape(g, false), mat({ uniforms: U, vertexShader: VERT.replace("attribute vec4 e4;", "").replace("e=e4;", ""), fragmentShader: FLOORS, transparent: true })), /** The same points again with triangles of its own. two: as the floor mirrors it. */ part(m, index, two) { const a = m.geometry, b = new T.BufferGeometry(); for (const k in a.attributes) b.setAttribute(k, a.attributes[k]); b.setIndex(new T.BufferAttribute(index, 1)); ends.push(() => b.dispose()); return new T.Mesh(b, two ? flat : full); },
        level(k) { U.lvl.value = k; }, shine(on) { U.shine.value = on ? 1 : 0; }, end() { gone = true; ends.forEach((f) => f()); },
        /** The pictures. counts: how many points [what is always there, the ferry's door, the plain wall] have. low: a slow device, so half as fine. */
        async dress(counts, rest = async () => {}, low = false) {
            const map = (img, more) => keep(Object.assign(new M.Texture(img), { magFilter: T.LinearFilter, minFilter: T.LinearFilter, generateMipmaps: false }, more)), get = async (f) => { try { return await picture(HERE(f)); } catch (e) { return null; } };
            const [a, b, p] = await Promise.all(["lobbylight.webp?v=1", "lobbypoints.png?v=1", "lobbyskin.webp?v=1"].map(get)); if (gone) return; await rest();
            if (a && b) {
                const c = document.createElement("canvas"); c.width = b.width; c.height = b.height; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(b, 0, 0); const q = g.getImageData(0, 0, b.width, b.height).data, end = q.length - 12, num = (i) => q[end + i * 4] + q[end + i * 4 + 1] * 256 + q[end + i * 4 + 2] * 65536;
                if (counts.every((n, i) => !n || num(i) === n)) { let at = 0; for (const [s, g2] of late) { const e = s.attributes.e4.array, V = g2.p.length / 3; for (let j = 0; j < V; j++) { const i = (at < counts[0] || o.path !== false ? at : at + counts[1]) * 4; e[j * 4] = q[i]; e[j * 4 + 1] = q[i + 1]; e[j * 4 + 2] = q[i + 2]; at++; } s.attributes.e4.needsUpdate = true; } U.glow.value = map(a, { flipY: false }); U.has.value = 1; me.lit = true; }
                else console.warn("The main lobby has changed since its light was made (tools/hub/harbor/lobby/light.mjs)", counts);   // it is lit plainly then
            } await rest(); if (gone || !p) return;
            const S = low ? 256 : 512, L = LAYERS, out = new Uint8Array(S * S * 4 * L), c = document.createElement("canvas"); c.width = S * 2; c.height = S; const g = c.getContext("2d", { willReadFrequently: true }); g.setTransform(1, 0, 0, -1, 0, S);
            for (let l = 0; l < L; l++) { g.drawImage(p, 0, l * 512, 1024, 512, 0, 0, S * 2, S); const q = g.getImageData(0, 0, S * 2, S).data, z = l * S * S * 4, H = (x, y) => q[(((y + S) % S) * S * 2 + S + ((x + S) % S)) * 4], s = (low ? 0.55 : 1) * 1.1; for (let y = 0, i = z; y < S; y++) for (let x = 0; x < S; x++, i += 4) { out[i] = out[i + 1] = q[(y * S * 2 + x) * 4]; const lf = x ? x - 1 : S - 1, rt = x + 1 < S ? x + 1 : 0; out[i + 2] = Math.max(0, Math.min(255, 128 + (H(lf, y) - H(rt, y)) * s * 1.6)); out[i + 3] = Math.max(0, Math.min(255, 128 + (H(x, y - 1) - H(x, y + 1)) * s * 1.6)); } await rest(); if (gone) return; }
            U.skin.value = keep(Object.assign(new M.DataArrayTexture(out, S, S, L), { format: T.RGBAFormat, type: M.UnsignedByteType, wrapS: M.RepeatWrapping, wrapT: M.RepeatWrapping, magFilter: T.LinearFilter, minFilter: M.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: low ? 1 : 4 }));
        },
    }; return me;
}
