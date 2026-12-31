/* ==========================================
   Anchor Board — the light on the way to the lighthouse (Dec 23 2026). Eddie: "way more precise ... more detailed and more high definition". A low morning sun ahead and
   to the right as you walk out, clouds with the sun behind them, real shadows, haze that takes the sky's own color, and one picture grade over all of it. Everything
   out here (js/coastSkin.js surfaces, the water, the plants) is lit with the pieces in this file, so it all belongs to the same morning.

   makeLight(T, M, dawn, how) -> A: every uniform the pieces below read. Put them into a ShaderMaterial with Object.assign({ mine: ... }, A), and never copy one: they change.
     T: js/vendor/three.min.js, M: js/vendor/three.more.min.js. dawn: 0 (first light) to 1 (morning), from how many lamps the student has lit. A.morning(d) changes it later.
     how: { flat (true: the world stands on the lighthouse's own map, not turned onto the hall's: js/path3d.js), box (what its shadows cover), ao (how fine the ground's share of the sky is),
            off (1 as it comes; more for a very big place, whose shadow picture is coarse: how many times further from itself a surface asks for the sun, so it doesn't lie in its own shadow),
            own (true: the ground isn't flat, so what stands round a place is measured from that place's own height: js/kartWorld3d.js) }
   GLSL, in this order in a fragment shader: AIR, then SUN (shadows; needs AIR), then LAMP. End main() with  gl_FragColor=done(color, worldPosition);
     vec3 airAt(vec3 d)              the clear sky in direction d (a unit vector, y up), with the glow round the sun
     vec3 skyAt(vec3 d, float lod)   the same with the clouds and the sun in it. lod 0 sharp, 4 soft (for what the water mirrors)
     vec4 done(vec3 c, vec3 w)       haze for how far w is, then the grade, then ready for the screen. c is plain light, 0 to as bright as you like
     float sunAt(vec3 w, vec3 n)     how much sun reaches w (facing n): 0 in shadow, 1 in the sun, soft at the edge
     float skyOn(vec3 w)             how much sky the ground at w sees: darker beside walls and under bushes
     vec3 lampsAt(vec3 w, vec3 n)    light from the few lamps nearest the student
     lvl: 0 High, 1 Medium, 2 Low (js/outLevel.js). From Medium down done() and sunAt() are shorter by themselves; a shader of your own may ask it too, with an if.
     sunD (toward the sun), sunC, skyC (light from above), lowC (light from below), eye (cameraPosition is three's own)
   Directions and places are the hall's (js/coastMap.js hall()), not the lighthouse's own map: that is where modelMatrix puts things.
   heaven3(T, A) -> { x, end }: the sky itself. bake(ren, scene, world): draws the shadows, once, when everything stands in its place (nothing out here that casts one moves).
   It gives back what it drew; A.use(that) puts it on. more: true keeps the ones before, so the room inside the lighthouse has its own (js/path3d.js).
========================================== */
import * as G from "./shape3d.js?v=2";
const { rgb, mul, lerp, clamp, unit } = G;
export const LAMPS = 4;
/** Toward the sun: 38 degrees to the right of the lighthouse as you come out of the door, 11.5 degrees up (tools/coast/clouds.py lights the clouds from the same height). */
export const SUN2 = (() => { const e = 0.2, a = (-38 * Math.PI) / 180; return unit([Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]); })();   // on the lighthouse's own map
export const SUN = [-SUN2[2], SUN2[1], SUN2[0]];   // and turned onto the hall's
/** What the sun's camera covers: from, to, on the lighthouse's own map. */
const BOX = [[-1130, -60, -2440], [1010, 790, 330]], SHW = 4096, SHH = 2048;

/** A picture, or an error if it can't be had or takes too long (then the hall says the door won't open, and the next try asks again). */
export const picture = (src) => new Promise((ok, no) => { const m = new Image(), late = setTimeout(() => { m.onload = null; no(new Error("the picture took too long: " + src)); }, 15000); m.onload = () => { clearTimeout(late); (m.decode ? m.decode() : Promise.resolve()).then(() => ok(m), () => ok(m)); }; m.onerror = () => { clearTimeout(late); no(new Error("no picture: " + src)); }; m.src = new URL(src, import.meta.url).href; });
/** A picture as a texture. three.min.js has none of its own for this, only for canvases. */
export async function texture(T, M, src, set = {}) { const m = await picture(src), t = new M.Texture(m); Object.assign(t, { magFilter: T.LinearFilter, minFilter: M.LinearMipmapLinearFilter, generateMipmaps: true, wrapS: M.RepeatWrapping, wrapT: M.ClampToEdgeWrapping, needsUpdate: true }, set); return t; }

/** The colors of the light and the sky, from first light (d = 0) to morning (1). */
const hues = (d) => { const at = (a, b) => lerp(a, b, d); return {
    sunC: mul(at([1, 0.56, 0.36], [1, 0.72, 0.46]), 3.3 + 1.2 * d), skyC: at([0.34, 0.42, 0.74], [0.46, 0.60, 0.92]), lowC: at([0.24, 0.19, 0.24], [0.34, 0.27, 0.24]),
    zenC: at([0.055, 0.115, 0.34], [0.085, 0.215, 0.56]), midC: at([0.34, 0.33, 0.56], [0.40, 0.55, 0.82]), horC: at([1.05, 0.50, 0.30], [1.20, 0.78, 0.46]), antC: at([0.44, 0.34, 0.50], [0.62, 0.60, 0.70]), glowC: at([1.5, 0.62, 0.26], [1.7, 0.95, 0.48]),
    cloudC: at([1.75, 0.86, 0.62], [2.05, 1.42, 1.0]), shadeC: at([0.20, 0.19, 0.34], [0.30, 0.33, 0.47]) }; };
/** sun: the way toward the sun, if a place has its own (then its shadows fall that way too). */
export async function makeLight(T, M, dawn, { flat = false, box = BOX, ao = 1024, sun = null, off = 1, own = false } = {}) {
    const d = clamp(dawn, 0, 1), dir = sun ? unit(sun) : flat ? SUN2 : SUN, v3 = (c) => ({ value: new T.Vector3(c[0], c[1], c[2]) }), AOW = ao, AOH = ao, empty = new M.DepthTexture(1, 1); empty.compareFunction = M.LessEqualCompare; empty.needsUpdate = true;
    const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true; const sky = await texture(T, M, "../art/coast/sky.webp?v=1", { anisotropy: 1 });
    const A = {
        sunD: v3(dir), ...Object.fromEntries(Object.entries(hues(d)).map(([k, c]) => [k, v3(c)])), stars: { value: clamp(1 - d * 1.5, 0, 1) },
        skyT: { value: sky }, haze: { value: 6400 }, raw: { value: 0 }, dim: { value: 1 }, lvl: { value: 0 },
        shT: { value: empty }, shM: { value: new T.Matrix4() }, shK: { value: 0 }, shS: { value: new M.Vector2(1 / SHW, 1 / SHH) }, aoT: { value: white }, aoM: { value: new T.Matrix4() },
        lampP: { value: Array.from({ length: LAMPS }, () => new T.Vector3(0, -9999, 0)) }, lampK: { value: new Array(LAMPS).fill(0) },
    };
    let kept = [];
    /**
     * Shadows, and how much sky the ground sees, each drawn once. world: the group on the lighthouse's own map. hide: what casts nothing (the sky, the water, light in the air).
     * how: { box: a smaller place to cover, roof: meshes that are left out when it looks down from above, more: keep what was drawn before,
     *   into(set): hand the new pictures over here and leave the ones in use alone; then around(on) shows only what is to be drawn, once before and once after every few shapes,
     *   so a place can be made ready while they walk about beside it (js/park3d.js). Use it with more: true }
     * Everything is drawn with its own material, so leaves cast the shadow of leaves. A few shapes at a time, with a rest between, since the first drawing also sends each one to the card.
     */
    async function bake(ren, scene, world, hide = [], rest = async () => {}, { box: B = box, roof = [], more = false, into = null, around = () => {} } = {}) {
        if (!more) { kept.forEach((q) => q.dispose()); kept = []; } const was = hide.map((x) => x.visible); hide.forEach((x) => { x.visible = false; }); world.updateMatrixWorld(true); if (!into) { A.shT.value = empty; A.aoT.value = white; A.shK.value = 0; }
        const cam = new T.PerspectiveCamera(), W = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(world.matrixWorld), pts = []; for (const x of [B[0][0], B[1][0]]) for (const y of [B[0][1], B[1][1]]) for (const z of [B[0][2], B[1][2]]) pts.push([x, y, z]);
        const all = [], sets = []; world.traverseVisible((x) => { if (x.isMesh) all.push(x); }); { let set = [], n = 0; for (const x of all) { const p = x.geometry.attributes.position.count; if (set.length && n + p > 24000) { sets.push(set); set = []; n = 0; } set.push(x); n += p; } sets.push(set); }
        const shoot = async (dir, up, pick, w, h, compare, skip = []) => {   // look along dir at all of it, and keep how far away each place is
            cam.position.set(0, 0, 0); cam.up.set(...up); cam.lookAt(-dir[0], -dir[1], -dir[2]); cam.updateMatrixWorld(); const inv = cam.matrixWorld.clone().invert(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; pick.forEach((p) => { const q = W(...p).applyMatrix4(inv); [q.x, q.y, q.z].forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }); });
            cam.projectionMatrix.set(2 / (hi[0] - lo[0]), 0, 0, -(hi[0] + lo[0]) / (hi[0] - lo[0]), 0, 2 / (hi[1] - lo[1]), 0, -(hi[1] + lo[1]) / (hi[1] - lo[1]), 0, 0, -2 / (hi[2] - lo[2] + 40), -(-lo[2] - hi[2]) / (hi[2] - lo[2] + 40) - 0, 0, 0, 0, 1); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
            const dt = new M.DepthTexture(w, h, M.UnsignedIntType); if (compare) { dt.compareFunction = M.LessEqualCompare; dt.magFilter = dt.minFilter = T.LinearFilter; } const rt = new M.WebGLRenderTarget(w, h, { depthTexture: dt, generateMipmaps: false, format: 1028 }); kept.push(rt, dt); rt.isXRRenderTarget = true; rt.texture.colorSpace = ren.outputColorSpace;   // three.js then uses the very programs that draw to the screen, and doesn't make a second set only for this
            for (const set of sets) {
                const auto = ren.shadowMap.autoUpdate, need = ren.shadowMap.needsUpdate, clear = ren.autoClear; all.forEach((x) => { x.visible = false; }); set.forEach((x) => { x.visible = !skip.includes(x); });
                ren.shadowMap.needsUpdate = false; ren.setScissorTest(false); ren.setRenderTarget(rt); if (set === sets[0]) ren.clear(); ren.autoClear = false; around(true); ren.render(scene, cam); around(false); ren.setRenderTarget(null); ren.autoClear = clear; ren.shadowMap.autoUpdate = auto; ren.shadowMap.needsUpdate = need; all.forEach((x) => { x.visible = true; });
                await rest();
            }
            return { dt, m: new T.Matrix4().multiplyMatrices(cam.projectionMatrix, inv), span: hi[2] - lo[2] + 40 };
        };
        const half = into ? Math.round(A.shS.value.x * SHW) : A.lvl.value ? 2 : 1; A.shS.value.set(half / SHW, half / SHH);   // 24 MB less on the card below High, and one channel is plenty for a picture nobody looks at
        const s = await shoot(dir, [0, 1, 0], pts, SHW / half, SHH / half, true), top = own ? pts : pts.map(([x, y, z]) => [x, clamp(y, -60, 420), z]), o = await shoot([0, 1, 0], [1, 0, 0], top, AOW, AOH, false, roof);
        // the ground's share of the sky: for each place, how much stands round it, near and further off
        const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const im = o.m.clone().invert();
        const m = new T.ShaderMaterial({ uniforms: { d: { value: o.dt }, m: { value: o.m }, im: { value: im } }, depthTest: false, depthWrite: false, vertexShader: "varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: `varying vec2 q;uniform sampler2D d;uniform mat4 m,im;
float up(vec2 u){return (im*vec4(u*2.-1.,texture2D(d,u).r*2.-1.,1.)).y;}
void main(){vec3 w=(im*vec4(q*2.-1.,0.,1.)).xyz;float s=0.,n=0.;${own ? "float me=up(q)+3.;" : ""}float j=fract(sin(dot(q,vec2(12.98,78.23)))*43758.54)*6.28;
for(int r=0;r<5;r++){float R=6.+float(r*r)*9.;for(int i=0;i<10;i++){float a=j+float(i)*.628+float(r)*1.3;vec4 p=m*vec4(w.x+cos(a)*R,0.,w.z+sin(a)*R,1.);float h=max(0.,up(p.xy*.5+.5)-${own ? "me" : "1.5"});s+=h/sqrt(h*h+R*R);n+=1.;}}
float o=1.-s/n;gl_FragColor=vec4(o*o,0.,0.,1.);}` });
        const rt = new M.WebGLRenderTarget(AOW, AOH, { depthBuffer: false, generateMipmaps: true, minFilter: M.LinearMipmapLinearFilter }), sc = new T.Scene(), tri = new T.Mesh(g, m); tri.frustumCulled = false; sc.add(tri); kept.push(rt); ren.setRenderTarget(rt); ren.render(sc, cam); ren.setRenderTarget(null); g.dispose(); m.dispose();
        const set = { shT: s.dt, shM: s.m, aoT: rt.texture, aoM: o.m.clone() }; if (into) into(set); else use(set); hide.forEach((x, i) => { x.visible = was[i]; }); return set;
    }
    /** Put on what a bake() drew. */
    function use(q) { A.shT.value = q.shT; A.shM.value.copy(q.shM); A.shK.value = off; A.aoT.value = q.aoT; A.aoM.value.copy(q.aoM); }
    function morning(k) { const m = clamp(k, 0, 1); for (const [n, c] of Object.entries(hues(m))) A[n].value.set(...c); A.stars.value = clamp(1 - m * 1.5, 0, 1); }
    return Object.assign(Object.create({ bake, use, morning, end() { kept.forEach((q) => q.dispose()); empty.dispose(); white.dispose(); sky.dispose(); } }), A);
}

export const AIR = `uniform vec3 sunD,sunC,skyC,lowC,zenC,midC,horC,antC,glowC,cloudC,shadeC;uniform float stars,haze,raw,dim,lvl;uniform sampler2D skyT;
vec3 airAt(vec3 d){float h=max(d.y,0.),m=max(0.,dot(d,sunD)),a=dot(normalize(d.xz+1e-5),normalize(sunD.xz))*.5+.5;
vec3 low=mix(antC,horC,a*a*a);vec3 c=mix(low,midC,smoothstep(0.,.30,h)*(1.-.35*a*a));c=mix(c,zenC,smoothstep(.10,.95,sqrt(h)*1.02));
float g=m*m;g*=g;return c+glowC*(g*g*.16+pow(m,40.)*.34+pow(m,260.)*.9)*(1.-.35*h);}
vec3 skyAt(vec3 d,float lod){vec3 c=airAt(d);float h=max(d.y,.0);vec2 f=normalize(sunD.xz);float u=.5+atan(d.x*f.y-d.z*f.x,dot(d.xz,f))*.1591549;float v=pow(asin(min(h,1.))*.6366198,.6);
v=clamp(v,.004,.996);float l=textureLod(skyT,vec2(u,.5+v*.5),lod).r,o=textureLod(skyT,vec2(u,v*.5),lod).r;o=smoothstep(.03,.97,o);l*=l;float m=max(0.,dot(d,sunD));
vec3 k=shadeC*(.75+.5*h)+cloudC*l*1.55+glowC*pow(m,10.)*l*.8;k=mix(k,c,exp(-h*17.)*.82);
if(stars>0.&&lod<.5){vec3 q=d*190.,i=floor(q);float r=fract(sin(dot(i,vec3(12.9,78.2,37.7)))*43758.5);if(r>.988)c+=vec3(.8,.9,1.)*stars*smoothstep(.12,.7,h)*smoothstep(.42,.05,length(fract(q)-.5))*fract(r*911.);}
c+=vec3(1.,.86,.62)*smoothstep(.99955,.99978,m)*26.*(1.-o);return mix(c,k,o);}
vec3 film(vec3 c){c*=.72;c=mat3(.5972,.0760,.0284,.3546,.9083,.1338,.0482,.0157,.8378)*c;vec3 a=c*(c+.0246)-.0000905,b=c*(.983729*c+.4329)+.238081;c=a/b;c=mat3(1.6047,-.1021,-.0033,-.5311,1.1081,-.0728,-.0737,-.0060,1.0760)*c;return clamp(c,0.,1.);}
vec3 toEye(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(.41666))-.055,step(.0031308,c));}
/** done() for Medium and Low: the same haze color along the horizon, and a film curve of one line. */
vec4 done1(vec3 c,vec3 w){vec3 d=w-cameraPosition;float l=dot(d,d),a=dot(d.xz,sunD.xz)*inversesqrt(max(dot(d.xz,d.xz)*dot(sunD.xz,sunD.xz),1e-6))*.5+.5,f=l/(l+haze*haze*1.25);
c=mix(c,mix(antC,horC,a*a*a)*.94,f)*dim;if(raw>.5)return vec4(sqrt(c/(1.+c)),1.);c*=.5;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return vec4(sqrt(clamp(c,0.,1.)),1.);}
vec4 done(vec3 c,vec3 w){if(lvl>.5)return done1(c,w);vec3 d=w-cameraPosition;float l=length(d);d/=l;float f=1.-exp(-pow(l/haze,1.35));f*=exp(-max(0.,w.y)*.00035);vec3 q=airAt(normalize(vec3(d.x,max(.015,d.y*.6),d.z)));c=mix(c,q*.94,f)*dim;
if(raw>.5)return vec4(sqrt(c/(1.+c)),1.);return vec4(toEye(film(c)),1.);}
/** The other way: a picture drawn with raw = 1 (what the water mirrors) back to plain light. */
vec3 unraw(vec3 c){c=min(c*c,vec3(.985));return c/(1.-c);}
`;
export const SUNNY = `precision highp sampler2DShadow;uniform sampler2DShadow shT;uniform mat4 shM;uniform float shK;uniform vec2 shS;uniform sampler2D aoT;uniform mat4 aoM;
float sunAt(vec3 w,vec3 n){if(shK<.5)return 1.;vec3 q=(shM*vec4(w+(n*(1.2+2.2*(1.-max(0.,dot(n,sunD))))+sunD*1.2)*shK,1.)).xyz*.5+.5;if(min(min(q.x,q.y),min(1.-q.x,1.-q.y))<.002||q.z>1.)return 1.;if(lvl>.5)return texture(shT,q);
float a=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283,s=sin(a),c=cos(a);vec2 e=vec2(c,s)*1.5*shS,g=vec2(-s,c)*1.5*shS;
return (texture(shT,q)+texture(shT,vec3(q.xy+e,q.z))+texture(shT,vec3(q.xy-e,q.z))+texture(shT,vec3(q.xy+g,q.z))+texture(shT,vec3(q.xy-g,q.z)))*.2;}
float skyOn(vec3 w){if(shK<.5)return 1.;return texture2D(aoT,(aoM*vec4(w.x,0.,w.z,1.)).xy*.5+.5).r;}
`;
export const LAMP = `uniform vec3 lampP[${LAMPS}];uniform float lampK[${LAMPS}];
vec3 lampsAt(vec3 w,vec3 n){float s=0.;for(int i=0;i<${LAMPS};i++){vec3 d=lampP[i]-w;float r=dot(d,d);s+=lampK[i]*max(0.,dot(n,d)/sqrt(r)*.8+.2)/(1.+r*.00016);}return vec3(1.,.56,.22)*s*1.5;}
`;

/** The sky, drawn behind everything. */
export function heaven3(T, A) {
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 1, 3, -1, 1, -1, 3, 1], 3));
    const m = new T.ShaderMaterial({ uniforms: Object.assign({ iv: { value: new T.Matrix4() } }, A), depthWrite: false, depthTest: true, vertexShader: "uniform mat4 iv;varying vec3 d;void main(){vec4 a=iv*vec4(position.xy,1.,1.);d=a.xyz/a.w-cameraPosition;gl_Position=vec4(position.xy,1.,1.);}",
        fragmentShader: AIR + "varying vec3 d;void main(){vec3 c=skyAt(normalize(d),0.)*dim;if(raw>.5){gl_FragColor=vec4(sqrt(c/(1.+c)),1.);return;}float n=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));gl_FragColor=vec4(toEye(film(c))+(n-.5)/255.,1.);}" }), x = new T.Mesh(g, m); x.frustumCulled = false; x.renderOrder = -9;
    x.onBeforeRender = (r, s, cam) => { m.uniforms.iv.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); m.uniformsNeedUpdate = true; };
    return { x, end() { g.dispose(); m.dispose(); } };
}
