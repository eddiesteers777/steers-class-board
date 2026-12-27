/* ==========================================
   Anchor Board — what the board game room is made of, and its light (Dec 24 2026, QUEUE 383). Eddie: "I want to elevate the graphics of the board game room ... Bring it to
   the higher quality graphics that are outside." So it is made the way the town is (js/coastSkin.js): real surfaces with a grain and a relief, one material that knows them
   all, the same film curve at the end. Its light is worked out ahead of time, with every bounce, by tools/hub/den/light.mjs: soft shadows under the chairs, the lamps' pools
   on the tables, the evening sky from the windows. The page only looks it up, so it costs a student's Chromebook next to nothing.

   KINDS      each surface: [which tile of art/hall/denskin.webp, how big a tile is, how rough (0 a mirror, 1 chalk), how deep its relief looks, how much it shines]
   made(kind, shape)        says what a shape is made of (its shapes come from js/coastSkin.js's makers, which know how a grain runs)
   charts(), chart(shape)     the big flat places (floor, walls, ceiling, table tops) have their light in a picture, art/hall/denlight.webp; chart() finds each point's place on it.
                            Everything else has a color of light for each of its points, in art/hall/denpoints.png, in the order js/hallDen.js makes them.
   denSkin(T, o) -> { solid(shape), pic(shape, map), view(shape), fire(hearth), level(k), tick(t), end }: meshes. o: { lamps: [[x, y, z, color]], win, wins (js/hallWins.js), dice }
     The pictures come in after the room stands; until then, and if they never come, it is lit plainly. level: 0 all of it, 1 no relief and no reflections, 2 only color and light.
========================================== */
import * as M from "./vendor/three.more.min.js?v=1";
import { picture } from "./coastLight.js?v=8";
import { flatQ } from "./coastSkin.js?v=10";
import { X, WALL, EAST, TOP, TABLE_Y, STOPS } from "./hallStops.js?v=13";
import { VIEW, LINES, parkShape } from "./denView.js?v=12";
const HERE = (f) => "../art/hall/" + f;
export const KINDS = { wood: [0, 78, 0.40, 0.5, 0.9], floor: [0, 96, 0.30, 0.5, 1], brick: [1, 64, 0.92, 1.3, 0.2], leather: [2, 40, 0.42, 0.9, 0.9], wool: [3, 27, 1, 1.1, 0.02], stone: [4, 90, 0.55, 1, 0.5], paper: [5, 104, 0.7, 0.45, 0.25], lacquer: [6, 60, 0.2, 0.12, 1.2], clay: [1, 40, 0.85, 0.4, 0.25], leaf: [6, 30, 0.42, 0.2, 0.6], velvet: [3, 9, 0.95, 0.35, 0.05], iron: [1, 40, 0.5, 0.5, 0.8] };
const NAMES = Object.keys(KINDS);
export function made(kind, g) {
    const [, s] = KINDS[kind], n = NAMES.indexOf(kind), V = g.p.length / 3, k = new Float32Array(V * 3); if (!g.q) flatQ(g); const sx = g.round ? Math.max(1, Math.round(g.round / s)) / g.round : 1 / s;
    for (let i = 0; i < V; i++) { k[i * 3] = g.q[i * 2] * sx; k[i * 3 + 1] = g.q[i * 2 + 1] / s; k[i * 3 + 2] = n; } g.k = k; return g;
}

/* ---------- where the light's picture is taken: [axis it faces along, which way, where, u from, u to, v from, v to, how far off it counts, x, y, w, h on the picture] ---------- */
export const SHEET = 512;
let known = null; export const charts = () => known || (known = (() => {
    const x0 = X + WALL, x1 = EAST, z0 = 112, z1 = 460, at = (id) => STOPS.find((s) => s.id === id), Y = TABLE_Y, long = at("chess") && at("checkers"), out = [];
    const add = (...a) => out.push(a); add(1, 1, 0, x0, x1, z0, z1, 1.5, 0, 0, 276, 222); add(0, -1, x1, z0, z1, 0, TOP, 5.4, 278, 0, 174, 150); add(1, -1, TOP - 6, x0, x1, z0, z1, 1, 278, 152, 108, 68); add(2, 1, z0, x0, x1, 0, TOP, 5.4, 0, 224, 216, 148); add(2, -1, z1, x0, x1, 0, TOP, 5.4, 218, 224, 216, 148); add(0, 1, x0 + 2, z0, z1, 0, TOP, 5.4, 0, 374, 174, 136);
    if (long) { const z = (at("chess").z + at("checkers").z) / 2, x = at("chess").x; add(1, 1, Y, x - 29, x + 29, z - 90, z + 90, 0.7, 176, 374, 64, 136); for (const [id, a] of [["chess", 388], ["checkers", 450]]) { const s = at(id); add(1, 1, Y + 1.6, s.x - 21, s.x + 21, s.z - 21, s.z + 21, 0.6, a, 152, 60, 60); } }
    if (at("four")) { const s = at("four"); add(1, 1, Y, s.x - 38, s.x + 38, s.z - 27, s.z + 27, 0.7, 436, 224, 76, 54); } if (at("eights")) { const s = at("eights"); add(1, 1, Y - 0.3, s.x - 37, s.x + 37, s.z - 37, s.z + 37, 1.1, 436, 280, 74, 74); }
    return out;
})());   // asked for once the room is laid out (js/hallStops.js layout)
/** The two axes along a chart. */
export const across = (ax) => (ax === 1 ? [0, 2] : ax === 0 ? [2, 1] : [0, 1]);
/** For each point, where its light is on the picture (0 to 1), or −1: it has its own. A piece is all one or all the other. */
export function chart(g) {
    const V = g.p.length / 3, m = new Float32Array(V * 2).fill(-1), all = charts(); for (let i = 0; i < V; i++) for (const [ax, s, d, u0, u1, v0, v1, far, x, y, w, h] of all) {
        const [a, b] = across(ax), u = g.p[i * 3 + a], v = g.p[i * 3 + b], o = (g.p[i * 3 + ax] - d) * s; if (g.n[i * 3 + ax] * s < 0.985 || o < -0.7 || o > far || u < u0 - 2.6 || u > u1 + 2.6 || v < v0 - 2.6 || v > v1 + 2.6) continue;
        m[i * 2] = (x + 0.5 + ((w - 1) * Math.min(1, Math.max(0, (u - u0) / (u1 - u0))))) / SHEET; m[i * 2 + 1] = (y + 0.5 + ((h - 1) * Math.min(1, Math.max(0, (v - v0) / (v1 - v0))))) / SHEET; break;
    }
    for (let r = 0; r < 2; r++) for (let t = 0; t < g.i.length; t += 3) { const q = [g.i[t], g.i[t + 1], g.i[t + 2]]; if (q.some((k) => m[k * 2] < 0)) for (const k of q) m[k * 2] = m[k * 2 + 1] = -1; } g.m = m; return g;
}

/* ---------- the shaders ---------- */
const F = (v) => Number(v).toFixed(4), LAMPS = 5;
const LOOK = `uniform float lvl,fl,has;uniform vec3 P[${LAMPS}],K[${LAMPS}];uniform sampler2D glow;varying vec3 c,w,n;varying vec4 e;varying vec2 m;
vec3 film(vec3 c){c*=1.08;c=mat3(.5972,.0760,.0284,.3546,.9083,.1338,.0482,.0157,.8378)*c;vec3 a=c*(c+.0246)-.0000905,b=c*(.983729*c+.4329)+.238081;c=a/b;c=mat3(1.6047,-.1021,-.0033,-.5311,1.1081,-.0728,-.0737,-.0060,1.0760)*c;return clamp(c,0.,1.);}
vec3 toEye(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(.41666))-.055,step(.0031308,c));}
const vec3 FIRE=vec3(1.,.40,.11);
/** All the light that falls here. */
vec3 light(vec3 g){if(has<.5){vec3 s=vec3(.16,.13,.11)*(.8+.4*g.y);for(int i=0;i<${LAMPS};i++){vec3 d=P[i]-w;float r=dot(d,d);s+=K[i]*max(0.,dot(g,d)/sqrt(r)*.8+.2)/(r+900.);}return s;}
if(m.x<0.){vec4 q=e*e*4.;return q.rgb+FIRE*q.a*fl;}vec3 a=texture2D(glow,vec2(m.x,m.y*.5)).rgb;float b=texture2D(glow,vec2(m.x,m.y*.5+.5)).g;return a*a*4.+FIRE*b*b*4.*fl;}
/** What shines on it: the lamps, one by one. */
vec3 sparks(vec3 N,vec3 v,float r,float s){float q=max(.004,r*r*r*r),nv=max(.05,dot(N,v));vec3 o=vec3(0.);for(int i=0;i<${LAMPS};i++){vec3 d=P[i]-w;float R=dot(d,d);d*=inversesqrt(R);vec3 h=normalize(d+v);float nh=max(0.,dot(N,h)),nl=max(0.,dot(N,d)),t=nh*nh*(q-1.)+1.,k=.04+.96*pow(1.-max(0.,dot(h,v)),5.);o+=K[i]*nl*k*min(30.,q/(3.1416*t*t))/(4.*mix(max(nl,.1)*nv,1.,r)+.03)/(R+900.);}return o*s;}
`;
const VERT = (more, set) => `attribute vec3 color;attribute vec4 e4;attribute vec2 m2;varying vec3 c,w,n;varying vec4 e;varying vec2 m;${more}void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normal;c=color;e=e4;m=m2;${set}gl_Position=projectionMatrix*viewMatrix*p;}`;
/** The evening outside, mirrored in what is polished: where a look at the window wall lands on the picture of the park (js/denView.js spread, rise). */
const PARK = `uniform sampler2D park;float ramp(float x,vec4 a,vec4 b){return x<a.y?mix(b.x,b.y,clamp((x-a.x)/(a.y-a.x),0.,1.)):x<a.z?mix(b.y,b.z,(x-a.y)/(a.z-a.y)):mix(b.z,b.w,clamp((x-a.z)/(a.w-a.z),0.,1.));}
vec2 way(vec3 d){return vec2(ramp(degrees(atan(d.z,max(d.x,.001))),vec4(${LINES[0]}),vec4(${LINES[1]})),ramp(degrees(asin(clamp(d.y,-1.,1.))),vec4(${LINES[2]}),vec4(${LINES[3]})));}
`;
const PANES = (win, wins) => PARK + `vec3 outside(vec3 d,float lod){vec3 s=textureLod(park,way(d),lod).rgb;return s*s*1.25;}
/** How much of a window the look from p along d goes through, softly for what is rough. */
float pane(vec3 p,vec3 d,float r){if(d.x<.02)return 0.;float t=(${F(EAST)}-p.x)/d.x;vec2 h=p.zy+d.zy*t;float s=1.5+t*r*.55,o=0.;${wins.map(([a, b]) => `o+=smoothstep(${F(a)}-s,${F(a)}+s,h.x)*smoothstep(${F(b)}+s,${F(b)}-s,h.x);`).join("")}return o*smoothstep(${F(win.y0)}-s,${F(win.y0)}+s,h.y)*smoothstep(${F(win.y1)}+s,${F(win.y1)}-s,h.y);}
`;
const HOW = `const vec4 HOW[${NAMES.length}]=vec4[](${NAMES.map((k) => { const [l, , r, d, s] = KINDS[k]; return `vec4(${l}.,${F(r)},${F(d)},${F(s)})`; }).join(",")});`;
const SOLID = (win, wins) => `precision mediump sampler2DArray;uniform sampler2DArray skin;` + LOOK + PANES(win, wins) + HOW + `varying vec2 q;flat varying float k;
void main(){vec4 H=HOW[int(k+.5)];vec3 g=normalize(n),v=normalize(cameraPosition-w);vec4 t=texture(skin,vec3(q,H.x));vec3 a=c*(t.r*2.),L=light(g);
if(lvl>1.5){gl_FragColor=vec4(toEye(film(a*L)),1.);return;}float r=clamp(H.y+(.5-t.r)*.7,.08,1.);vec3 N=g;
if(lvl<.5){vec3 px=dFdx(w),py=dFdy(w),r1=cross(py,g),r2=cross(g,px);vec2 dx=dFdx(q),dy=dFdy(q);vec3 tu=r1*dx.x+r2*dy.x,tv=r1*dx.y+r2*dy.y;float im=inversesqrt(max(max(dot(tu,tu),dot(tv,tv)),1e-20));vec2 b=(t.ba-.502)*2.*H.z;N=normalize(g+(tu*b.x+tv*b.y)*im*1.3);
vec3 D=vec3(0.);for(int i=0;i<${LAMPS};i++){vec3 d=P[i]-w;float R=dot(d,d);D+=d*K[i].r*max(0.,dot(g,d)*inversesqrt(R)+.15)/(R*sqrt(R)+4000.);}D+=vec3(1.,.15,0.)*max(0.,g.x+.2)*.35;D=normalize(D+g*.02);L*=clamp((dot(N,D)*.62+.42)/(dot(g,D)*.62+.42),.35,1.75);L*=1.-dot(b,b)*.22;}
float y=dot(L,vec3(.3,.5,.2)),o=clamp(y*1.7,0.,1.),nv=max(0.,dot(N,v));vec3 s=sparks(N,v,r,H.w)*o;
if(lvl<.5){float f=(.04+.96*pow(1.-nv,5.)*(1.-r)*(1.-r*.5))*H.w;vec3 R=reflect(-v,normalize(mix(g,N,.55)));float z=pane(w,R,r);s+=(z>.001?outside(R,1.5+r*6.)*z*1.1:vec3(0.))*f*mix(.35,1.,o)+(L*.35+vec3(.05,.032,.02))*f*(1.-z);}
gl_FragColor=vec4(toEye(film(a*L+s)),1.);}`;
const PIC = `uniform sampler2D pic;` + LOOK + `varying vec2 q;void main(){vec3 g=normalize(n),v=normalize(cameraPosition-w),a=texture2D(pic,q).rgb*c,L=light(g)*.9+vec3(.17,.155,.135),s=lvl>1.5?vec3(0.):sparks(g,v,.32,.7)*clamp(dot(L,vec3(.6)),0.,1.);gl_FragColor=vec4(toEye(film(a*L+s)),1.);}`;

/* ---------- the room's materials ---------- */
export function denSkin(T, o) {
    const ends = [], one = (v) => new T.DataTexture(new Uint8Array(v), 1, 1), gone = { v: false }, keep = (x) => { ends.push(() => x.dispose()); x.needsUpdate = true; return x; }, V3 = (a) => new T.Vector3(...a), late = [];
    const blank = keep(Object.assign(new M.DataArrayTexture(new Uint8Array([128, 128, 128, 128]), 1, 1, 1), { format: T.RGBAFormat })), dark = keep(one([90, 90, 120, 255])), lamps = Array.from({ length: LAMPS }, (_, i) => o.lamps[i] || [0, -9999, 0, [0, 0, 0]]);
    const U = { skin: { value: blank }, glow: { value: dark }, park: { value: dark }, lvl: { value: 0 }, fl: { value: 1 }, has: { value: 0 }, P: { value: lamps.map((l) => V3(l)) }, K: { value: lamps.map((l) => V3(l[3])) } }, mat = (x) => { const m = new T.ShaderMaterial(x); ends.push(() => m.dispose()); return m; };
    const shape = (g, more) => { const b = new T.BufferGeometry(); b.setAttribute("position", new T.BufferAttribute(g.p, 3)); b.setAttribute("normal", new T.BufferAttribute(g.n, 3)); b.setAttribute("color", new T.BufferAttribute(g.c, 3)); chart(g); b.setAttribute("m2", new T.BufferAttribute(g.m, 2)); const e = new Uint8Array((g.p.length / 3) * 4).fill(90); b.setAttribute("e4", new T.BufferAttribute(e, 4, true)); for (const [n, a, k] of more) b.setAttribute(n, new T.BufferAttribute(a, k)); b.setIndex(new T.BufferAttribute(g.i, 1)); b.computeBoundingSphere(); ends.push(() => b.dispose()); late.push([b, g]); return b; };
    const me = {
        solid: (g) => new T.Mesh(shape(g, [["k3", g.k, 3]]), mat({ uniforms: U, vertexShader: VERT("attribute vec3 k3;varying vec2 q;flat varying float k;", "q=k3.xy;k=k3.z;"), fragmentShader: SOLID(o.win, o.wins) })),
        pic: (g, map) => new T.Mesh(shape(g, [["uv", g.t, 2]]), mat({ uniforms: Object.assign({ pic: { value: map } }, U), vertexShader: VERT("varying vec2 q;", "q=uv;"), fragmentShader: PIC })),
        /** The park, seen only through the panes, with the lamps faintly in the glass. */
        view() {
            const s = parkShape(), b = new T.BufferGeometry(); b.setAttribute("position", new T.BufferAttribute(s.p, 3)); b.setIndex(new T.BufferAttribute(s.i, 1)); ends.push(() => b.dispose()); const y = o.win;
            const x = new T.Mesh(b, mat({ uniforms: U, side: T.DoubleSide, transparent: true, blending: M.NoBlending, vertexShader: "varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}", fragmentShader: PARK + `uniform float lvl;uniform vec3 P[${LAMPS}],K[${LAMPS}];varying vec3 w;void main(){vec3 d=normalize(w-cameraPosition);float t=(${F(EAST)}-cameraPosition.x)/d.x;vec2 h=cameraPosition.zy+d.zy*t;if(t<0.||d.x<=0.||h.x<${F(o.wins[0][0] - 6)}||h.x>${F(o.wins[o.wins.length - 1][1] + 6)}||h.y<${F(y.y0 - 8)}||h.y>${F(y.y1 + 8)})discard;
vec3 c=texture2D(park,way(normalize(w-vec3(${F(VIEW.x)},${F(VIEW.y)},${F(VIEW.z)})))).rgb;if(lvl<.5){vec3 p=cameraPosition+d*t,r=vec3(-d.x,d.yz);float f=.05+.6*pow(1.-d.x,4.),s=0.;for(int i=0;i<4;i++){vec3 l=normalize(P[i]+vec3(0.,7.,0.)-p);float a=dot(l,r);s+=smoothstep(.9972,.9990,a)*.35+pow(max(a,0.),420.)*.12;}c+=vec3(1.,.72,.42)*s*f*3.;}gl_FragColor=vec4(c,1.);}` })); x.frustumCulled = false; x.renderOrder = -2; return x;   // after the night sky of the hall, before the glows
        },
        /** One flame that is never twice the same, always turned to you. */
        fire(at) {
            const b = new T.BufferGeometry(); b.setAttribute("position", new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); b.setIndex([0, 1, 2, 0, 2, 3]); ends.push(() => b.dispose()); const u = { t: { value: 0 }, o: { value: V3(at) } }; me.flame = u;
            const x = new T.Mesh(b, mat({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: "uniform vec3 o;varying vec2 q;void main(){q=position.xy;vec3 d=cameraPosition-o;d.y=0.;d=normalize(d);vec3 r=vec3(d.z,0.,-d.x);vec3 p=o+r*position.x*21.+vec3(0.,position.y*44.,0.)+d*4.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",
                fragmentShader: "uniform float t;varying vec2 q;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}void main(){float y=q.y;vec2 p=vec2(q.x*2.4,y*2.6-t*1.7);float n=N(p)*.55+N(p*2.1+vec2(3.7,-t*1.1))*.3+N(p*4.3-vec2(0.,t*1.6))*.15;float x=q.x+(n-.5)*y*1.1+.06*sin(t*2.3+y*4.);float tongues=.62+.20*sin(q.x*7.+1.3)+.14*sin(q.x*13.+t*1.4)+.34*(n-.5);float e=(1.-x*x*1.25)*tongues*1.22-y;float a=smoothstep(0.,.42,e)*smoothstep(0.,.08,y+.03);vec3 c=mix(vec3(1.,.20,.02),vec3(1.,.55,.12),smoothstep(.06,.34,e));c=mix(c,vec3(1.,.90,.55),smoothstep(.34,.74,e));gl_FragColor=vec4(c*a*(.55+.6*smoothstep(.1,.6,e)),1.);}" })); x.frustumCulled = false; x.renderOrder = 6; return x;
        },
        level(k) { U.lvl.value = k; }, tick(t) { U.fl.value = 1 + 0.10 * Math.sin(t * 7.1) * Math.sin(t * 2.3 + 1) + 0.06 * Math.sin(t * 13.7); if (me.flame) me.flame.t.value = t; },
        end() { gone.v = true; ends.forEach((f) => f()); },
        /** The pictures, one after the other, with a breath in between. Nobody waits for them. low: a slow device, so half as fine. */
        async dress(rest = async () => {}, low = false) {
            const map = (img, more) => keep(Object.assign(new M.Texture(img), { magFilter: T.LinearFilter, minFilter: T.LinearFilter, generateMipmaps: false }, more)), get = async (f) => { try { return await picture(HERE(f)); } catch (e) { return null; } };
            const [a, b, d, p] = await Promise.all(["denlight.webp?v=1", "denpoints.png?v=1", "denview.webp?v=1", "denskin.webp?v=1"].map(get)); if (gone.v) return; await rest();
            if (d) { let img = d; if (low) { img = document.createElement("canvas"); img.width = d.width / 2; img.height = d.height / 2; img.getContext("2d").drawImage(d, 0, 0, img.width, img.height); } U.park.value = map(img, { minFilter: M.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: low ? 1 : 4 }); } await rest(); if (gone.v) return;
            if (a && b) {
                const c = document.createElement("canvas"); c.width = b.width; c.height = b.height; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(b, 0, 0); const q = g.getImageData(0, 0, b.width, b.height).data, n = late.reduce((s, [, g2]) => s + g2.p.length / 3, 0), half = b.height / 2, row = b.width; let i = 0;
                if (n <= row * half && q[(row * half - 1) * 4] + q[(row * half - 1) * 4 + 1] * 256 === n % 65536) { for (const [s, g2] of late) { const e = s.attributes.e4.array; for (let j = 0; j < g2.p.length / 3; j++, i++) { for (let k = 0; k < 3; k++) e[j * 4 + k] = q[i * 4 + k]; e[j * 4 + 3] = q[(i + row * half) * 4]; } s.attributes.e4.needsUpdate = true; } U.glow.value = map(a, { flipY: false }); U.has.value = 1; }
                else console.warn("The board game room has changed since its light was made (tools/hub/den/light.mjs)", n);   // it is lit plainly then
            } await rest(); if (gone.v || !p) return;
            const S = low ? 256 : 512, L = NAMES.reduce((s, k) => Math.max(s, KINDS[k][0] + 1), 0), out = new Uint8Array(S * S * 4 * L), c = document.createElement("canvas"); c.width = S * 2; c.height = S; const g = c.getContext("2d", { willReadFrequently: true }); g.setTransform(1, 0, 0, -1, 0, S);
            for (let l = 0; l < L; l++) { g.drawImage(p, 0, l * 512, 1024, 512, 0, 0, S * 2, S); const q = g.getImageData(0, 0, S * 2, S).data, z = l * S * S * 4, H = (x, y) => q[(((y + S) % S) * S * 2 + S + ((x + S) % S)) * 4], s = (low ? 0.55 : 1) * 1.1; for (let y = 0, i = z; y < S; y++) for (let x = 0; x < S; x++, i += 4) { out[i] = out[i + 1] = q[(y * S * 2 + x) * 4]; const lf = x ? x - 1 : S - 1, rt = x + 1 < S ? x + 1 : 0; out[i + 2] = Math.max(0, Math.min(255, 128 + (H(lf, y) - H(rt, y)) * s * 1.6)); out[i + 3] = Math.max(0, Math.min(255, 128 + (H(x, y - 1) - H(x, y + 1)) * s * 1.6)); } await rest(); if (gone.v) return; }
            U.skin.value = keep(Object.assign(new M.DataArrayTexture(out, S, S, L), { format: T.RGBAFormat, type: M.UnsignedByteType, wrapS: M.RepeatWrapping, wrapT: M.RepeatWrapping, magFilter: T.LinearFilter, minFilter: M.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: low ? 1 : 4 }));
        },
    }; return me;
}
