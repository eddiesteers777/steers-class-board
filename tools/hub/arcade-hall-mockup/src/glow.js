/* Light that belongs to the things in the hall: what each one throws on the floor and the wall, the glow round its sign and screen, the
   soft shadow it stands on, and today's pick in a spotlight. makeGlow(T, o) -> { step(dt), level(id, k), flash(id, k), at(id | null), dots, end() }.
   o: { scene, C, calm, pick, gate, bn (the two squash-and-stretch slots the machines share, if there are any) }.
   level: 0 asleep .. 1 awake (eased here). flash: a machine that is just waking starts like a glass tube (two quick stutters, then steady,
   all inside half a second); one that is already awake gives one short surge. at: the stop you are standing at, whose own glow steps back so it
   never washes over its picture. dots: the soft-shadow set; the pet, the ball and the student use the spare places from STOPS.length on
   (put(i, x, -z, 0, w, h), then done()).
   How it is drawn: every light is one flat piece in one draw (and once more under the floor, for the shine), every soft shadow is one flat
   piece in another. Shapes are worked out in the picture itself, so there are no hard edges, and nothing is sent again unless it changed.
   rig.js leaves the look's name in scene.userData.look and how far the lights are down in scene.userData.low. */
import * as G from "@repo/shape3d.js";
import { geo } from "@repo/kid3d.js";
import { STOPS, stop, facing } from "./stations.js";
import { X, Z } from "./size.js";
const { rgb, light, mixN, clamp } = G, SPARE = 4, REST = 28;

/* What a light looks like, k = (shape, a, b, c), in hall units where it matters:
   0 or more  the glow round a box a x b (half sizes) with corners c, as far as the piece reaches; the number is how much light is ON the box
   -1 a fan: starts a wide (0..1), is brightest at b (0..1 of its length), fades with power c. The pool in front of a screen, the wash up a wall
   -2 a round pool: even out to a (0..1), then a soft edge. b: how bright the edge is next to the middle
   -3 a fan standing in the air that always turns to you (the spotlight's beam, from the top down)     -4 a round glow facing you */
const HOP = "uniform vec4 bn[2];vec3 hop(vec3 v,vec3 o){for(int i=0;i<2;i++){vec2 b=o.xz-bn[i].xy;if(dot(b,b)<bn[i].z){v.y*=1.+bn[i].w;v.xz=bn[i].xy+(v.xz-bn[i].xy)*(1.-bn[i].w*.6);}}return v;}";   // the light on a machine hops with it
const VERT = `attribute vec4 aK;varying vec2 p,z;varying vec3 q;varying vec4 k;${HOP}
void main(){k=aK;q=instanceColor;p=position.xy*2.;vec3 a=instanceMatrix[0].xyz,b=instanceMatrix[1].xyz,o=instanceMatrix[3].xyz;z=vec2(length(a),length(b))*.5;
if(k.x<-3.5){a=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*z.x*2.;b=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*z.y*2.;}else if(k.x<-2.5){vec2 d=normalize(cameraPosition.xz-o.xz);a=vec3(d.y,0.,-d.x)*z.x*2.;}
gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(hop(o+a*position.x+b*position.y,o),1.);}`;
const NOISE = "float grain(){return fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;}";   // hides the steps in a long soft fade
const FRAG = `varying vec2 p,z;varying vec3 q;varying vec4 k;uniform float u;${NOISE}
void main(){float a,c=.3;
if(k.x>-.5||k.x<-3.5){vec2 d=abs(p)*z-k.yz;float e=length(max(d,0.))+min(max(d.x,d.y),0.)-k.w,o=clamp(1.-e/(z.x-k.y-k.w),0.,1.);a=o*o*o;if(k.x>-.5)a=mix(k.x,a,smoothstep(-1.2,1.2,e));}
else if(k.x<-1.5&&k.x>-2.5){float r=length(p);a=(1.-smoothstep(k.y,1.,r))*mix(1.,k.z,r*r);c=1.1;}
else{float v=p.y*.5+.5,x=abs(p.x)/mix(k.y,1.,v);if(k.x<-2.){x=max(0.,1.-x*x);a=x*sqrt(x);c=.3;}else{a=1.-smoothstep(mix(.6,0.,v),1.,x);c=1.;}a*=smoothstep(0.,k.z,v)*pow(1.-v,k.w);}
a*=u;if(a<.002)discard;vec3 l=q*a;gl_FragColor=vec4(l+grain()/170.,min(1.,c*max(l.r,max(l.g,l.b))));}`;
/* A soft shadow, k = (a, b, c, how dark): dark and tight against a box a x b with corners c, soft further out. c under 0: just round. */
const DARK = `varying vec2 p,z;varying vec4 k;uniform vec3 ink;${NOISE}
void main(){float a;if(k.z<0.){a=smoothstep(0.,.95,1.-length(p));a*=.45+.4*a;}else{vec2 d=abs(p)*z-k.xy;float e=length(max(d,0.))+min(max(d.x,d.y),0.)-k.z,o=clamp(1.-e/(z.x-k.x-k.z),0.,1.),t=clamp(1.-e/9.,0.,1.);a=.62*o*o*o+.38*t*t;}
gl_FragColor=vec4(ink,a*k.w+grain()/255.);}`;

export function makeGlow(T, o) {
    const { scene, C, calm, pick, gate } = o, BN = o.bn || new Float32Array(8), ends = [], n = STOPS.length, isCab = STOPS.map((s) => s.kind === "cab" || s.kind === "duel"), now = STOPS.map(() => 0), to = STOPS.map(() => 0), pop = STOPS.map(() => 0), age = STOPS.map(() => 9), wake = STOPS.map(() => false);
    let here = "", dirty = true, look = "";
    const seen = (v) => v.map((x) => Math.pow(clamp(x, 0, 1), 1 / 2.2)), AM = seen(C.am), LT = seen(C.lt), SKY = seen(rgb("#7FC4FF")), VIO = seen(rgb("#A98BFF")), rich = (v) => { const a = 0.6 * Math.min(...v), b = Math.max(...v); return v.map((x) => ((x - a) / (b - a)) * b); }, HUE = STOPS.map((s) => rich(seen(rgb(s.c))));   // light is mixed the way the eye sees it
    /** Flat pieces, all in one draw. attr: the name of the four numbers each one carries. */
    function pieces(count, mat, name) {
        const g = geo(T, G.surf(1, 1, (u, v) => [u - 0.5, v - 0.5, 0], [1, 1, 1], { round: false, flip: false })), k = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4), x = new T.InstancedMesh(g, mat, count), M = new T.Matrix4(), c = new T.Color(0, 0, 0); g.setAttribute(name, k); x.frustumCulled = false;
        for (let i = 0; i < count; i++) { M.makeScale(0, 0, 0); x.setMatrixAt(i, M); x.setColorAt(i, c); } scene.add(x); ends.push(() => { scene.remove(x); g.dispose(); mat.dispose(); x.dispose(); });
        /** Where piece i is: its middle, its two directions, its two sizes. */
        return { x, k, set(i, m, a, b, w, h) { M.set(a[0] * w, b[0] * h, 0, m[0], a[1] * w, b[1] * h, 0, m[1], a[2] * w, b[2] * h, 1, m[2], 0, 0, 0, 1); x.setMatrixAt(i, M); }, kind(i, a, b, c2, d) { const e = i * 4; k.array[e] = a; k.array[e + 1] = b; k.array[e + 2] = c2; k.array[e + 3] = d; k.needsUpdate = true; } };
    }

    /* ---------- the soft shadows ---------- */
    const inkOf = { hall: [0.006, 0.014, 0.06], roof: [0.006, 0.016, 0.07], pier: [0.09, 0.022, 0.06] }, ink = new T.Vector3(), up = [0, 1, 0], N = n + SPARE + REST;
    const sm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ink: { value: ink }, bn: { value: BN } }, vertexShader: "attribute vec4 aK;varying vec2 p,z;varying vec4 k;" + HOP + "void main(){k=aK;p=position.xy*2.;z=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz))*.5;gl_Position=projectionMatrix*viewMatrix*vec4(hop((instanceMatrix*vec4(position,1.)).xyz,instanceMatrix[3].xyz),1.);}", fragmentShader: DARK, side: T.DoubleSide }), S = pieces(N, sm, "aK"); S.x.renderOrder = 4;
    const E1 = [1, 0, 0], E3 = [0, 0, -1], dots = { x: S.x, put(i, x, mz, y, w, h, spin = 0) { const a = Math.cos(spin), b = Math.sin(spin); S.set(i, [x, 0.5 + (y || 0), -mz], spin ? [a, 0, -b] : E1, spin ? [-b, 0, -a] : E3, w, h); }, done() { S.x.instanceMatrix.needsUpdate = true; } };
    for (let i = 0; i < SPARE; i++) S.kind(n + i, 0, 0, -1, 1);
    /** The shadow a thing stands in. m: its middle on the floor, a, b: half sizes, r: corners, reach: how far the soft part goes, d: how dark. */
    const under = (i, s, off, a, b, r, reach, d) => { const [e, f] = facing(s.yaw); S.kind(i, a, b, r, d); S.set(i, [s.x + e * off, 0.4 + i * 0.004, s.z + f * off], [f, 0, -e], [e, 0, f], 2 * (a + r + reach), 2 * (b + r + reach)); };
    /** A small foot: x across and z out from the stop, a half size (0 is round), corners r. */
    const foot = (s, x, z, a, r, reach, d) => { const [e, f] = facing(s.yaw), k = more++, w = 2 * (a + r + reach); S.kind(k, a, a, r, d); S.set(k, [s.x + f * x + e * z, 0.5, s.z - e * x + f * z], [f, 0, -e], [e, 0, f], w, w); };
    let more = n + SPARE; const offAt = STOPS.map(() => -1);   // offAt: the dark pane over each sign, for the moments a tube is out
    STOPS.forEach((s, i) => {
        if (isCab[i]) { const h = (s.wide || 64) / 2; under(i, s, -3.3, h - 3, 26, 2, 46, 0.94); offAt[i] = more++; }
        else if (s.kind === "gate") { under(i, s, 0, 0, 0, 76, 40, 0.85); foot(s, 60, 50, 0, 9, 12, 0.7); } else if (s.kind === "podium") under(i, s, 0, 0, 0, 46, 40, 0.85);
        else if (s.kind === "store") under(i, s, -3, 71, 33, 1, 42, 0.92); else if (s.kind === "case") under(i, s, -1, 69, 20, 1, 42, 0.92);
        else if (s.kind === "board") { under(i, s, 32, 50, 16, 6, 46, 0.92); for (const q of [1, -1]) foot(s, q * 124, 0, 11, 2, 16, 0.8); }
        else { under(i, s, -3, 62, 1, 0, 34, 0.42); for (const q of [1, -1]) foot(s, q * 44, -3, 0, 13, 14, 0.85); }
    });
    const walls = [more++, more++, more++, more++]; walls.forEach((i) => S.kind(i, 480, 6, 0, 0.6));   // where the hall's walls meet the floor

    /* ---------- the lights: a list of [piece, color, how it is lit] ---------- */
    const L = []; let W = null, R = null;
    /** d: { m (middle), a, b (directions), w, h (sizes), k (shape), c (color), v (how bright), s (its stop), up: [asleep, awake, surge], look } */
    const lay = (d) => { L.push(Object.assign({ v: 1, s: -1, up: null, look: "" }, d)); return L.length - 1; };
    STOPS.forEach((s, i) => {
        const [e, f] = facing(s.yaw), ax = [f, 0, -e], fw = [e, 0, f], at = (x, y, z) => [s.x + f * x + e * z, y, s.z - e * x + f * z], c = HUE[i], floorFan = (z0, len, half, k, more2) => lay(Object.assign({ m: at(0, 0.9 + i * 0.01, z0 + len / 2), a: ax, b: fw, w: half * 2, h: len, k: [-1, ...k], c, s: i }, more2));
        if (isCab[i]) {
            const h = (s.wide || 64) / 2, q = h / 32, tilt = [e * 0.166, 0.986, f * 0.166], scr = [-e * 0.3235, 0.946, -f * 0.3235];
            floorFan(24, 224, 104 * q, [0.36, 0.1, 1.55], { up: [0.4, 0.74, 0.28] });                                                    // what the screen and the sign throw on the floor
            lay({ m: at(0, 0.8, -4), a: ax, b: fw, w: 2 * (h + 24), h: 2 * (28 + 24), k: [0, h, 28, 0], c, s: i, up: [0.16, 0.34, 0.2] });     // the edge strips, low down
            if (s.kind === "cab") { const k = Math.sign(s.x); lay({ m: [k * (X - 9.7), 108, s.z - 20], a: [0, 0, k], b: up, w: 200, h: 216, k: [-1, 0.62, 0.3, 1.5], c, s: i, up: [0.3, 0.6, 0.2], look: "hall" }); }
            else lay({ m: [X - 9.7, 100, s.z - 4], a: [0, 0, 1], b: up, w: 150, h: 200, k: [-1, 0.62, 0.3, 1.5], c, s: i, up: [0.22, 0.46, 0.2], look: "hall" });
            lay({ m: at(0, 76, -33.4), a: ax, b: up, w: 2 * (h + 40), h: 2 * (66 + 40), k: [0, h - 5, 61, 5], c, s: i, up: [0.2, 0.46, 0.3] });    // light spilling out from behind it
            lay({ m: at(0, 129.1, 15), a: ax, b: tilt, w: 2 * (h - 5.8 + 17), h: 2 * (7.5 + 17), k: [0.3, h - 5.8, 7.5, 0], c, s: i, up: [0.16, 0.36, 0.5], face: 1 });  // round the sign, never on it
            lay({ m: at(0, 97, 4.1), a: ax, b: scr, w: 2 * (h - 7.4 + 15), h: 2 * (17.6 + 15), k: [0, h - 7.4, 17.6, 0], c, s: i, up: [0.1, 0.26, 0.12], face: 1 });      // round the screen
            lay({ m: at(0, 129.2, 13.55), a: ax, b: tilt, w: 2 * (h - 5.8 + 3), h: 2 * (7.5 + 3), k: [1, h - 5.8, 7.5, 0], c, s: i, up: [0, 0, 0.34], face: 1 }); S.kind(offAt[i], h - 5, 8, 0, 0); S.set(offAt[i], at(0, 129.2, 13.5), ax, tilt, 2 * (h - 5), 2 * 8);
        } else if (s.kind === "gate") { floorFan(56, 190, 130, [0.5, 0.2, 1.8], { v: 0.42 }); lay({ m: [gate[0], gate[1], gate[2] - 3], a: E1, b: up, w: 2 * 118, h: 2 * 118, k: [0, 0, 0, 62], c: SKY, v: 0.5 }); lay({ m: [gate[0], 0.8, gate[2]], a: E1, b: E3, w: 2 * 104, h: 2 * 104, k: [0, 0, 0, 72], c: AM, v: 0.2 }); }
        else if (s.kind === "board") { floorFan(20, 360, 250, [0.62, 0.1, 1.5], { c: rich(SKY), v: 0.2 }); lay({ m: [0, 177, s.z + 0.6], a: E1, b: up, w: 2 * (161 + 52), h: 2 * (95 + 52), k: [0, 161, 95, 0], c: AM, v: 0.26 }); }
        else if (s.kind === "podium") { lay({ m: [s.x, 0.95, s.z], a: E1, b: E3, w: 2 * 118, h: 2 * 118, k: [0, 0, 0, 46], c, v: 0.46 }); }
        else floorFan(s.kind === "wall" ? 8 : 30, s.kind === "wall" ? 140 : 120, s.kind === "wall" ? 92 : 112, [0.66, 0.25, 1.7], { v: s.kind === "wall" ? 0.24 : 0.3 });
    });
    // the hall itself: neon on the wall behind the words, the strips along the walls, the two ring lamps
    const onWall = (k, y, z, w, h, reach, c, v, inside = 0) => lay({ m: [k * (X - 9.6), y, z], a: [0, 0, k], b: up, w: 2 * (w + reach), h: 2 * (h + reach), k: [inside, w, h, 0], c, v, look: "hall" });
    onWall(-1, 234, -134, 100, 20, 46, AM, 0.24, 1); onWall(1, 234, -134, 100, 20, 46, SKY, 0.24, 1); onWall(1, 182, stop("me").z, 62, 12, 46, VIO, 0.2, 1);
    for (const k of [1, -1]) { onWall(k, 204, 0, Z, 1, 30, AM, 0.16, 1); onWall(k, 14.2, 0, Z, 1, 22, LT, 0.15, 1); lay({ m: [k * (X - 6), 0.7, 0], a: [0, 0, 1], b: [1, 0, 0], w: 2 * (Z + 44), h: 2 * 44, k: [1, Z, 0, 0], c: LT, v: 0.13, look: "hall" }); }
    for (const [x, half, y, r, c, v] of [[0, X, 204, 30, AM, 0.16], [-103, 205, 14.2, 22, LT, 0.15], [265, 43, 14.2, 22, LT, 0.15]]) lay({ m: [x, y, Z - 9.6], a: E1, b: up, w: 2 * (half + r), h: 2 * (1 + r), k: [1, half, 1, 0], c, v, look: "hall" });   // the door is between the two low ones
    for (const z of [-180, 316]) { lay({ m: [0, 283.1, z], a: E1, b: E3, w: 460, h: 460, k: [-2, 0.1, 0.5, 0], c: AM, v: 0.22, look: "hall" }); }
    for (const z of [24, 190, 410]) lay({ m: [0, 0.75, z], a: E1, b: E3, w: 720, h: 230, k: [-2, 0.1, 0.4, 0], c: light(AM, 0.2), v: 0.11, look: "out" });   // the strings of lights
    // today's pick: soft light in the air from the lamp that places.js hangs over it, a clean pool on the floor, and a brighter bulb
    const P = stop(pick), beam = [];
    if (P) { const warm = light(AM, 0.35), top = 261, tall = 420, z = P.kind === "duel" ? P.z + 34 : P.z; beam.push(lay({ m: [P.x, top - tall / 2, z], a: E1, b: [0, -1, 0], w: 176, h: tall, k: [-3, 0.15, 0.05, 1.3], c: rich(warm), v: 0.66 }), lay({ m: [P.x, 1.2, z], a: E1, b: E3, w: 226, h: 226, k: [-2, 0.62, 0.72, 0], c: rich(warm), v: 0.4 }), lay({ m: [P.x, top + 1, z], a: E1, b: up, w: 70, h: 70, k: [-4, 0, 0, 3], c: warm, v: 0.66 })); }
    const mat = () => new T.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, side: T.DoubleSide, uniforms: { u: { value: 1 }, bn: { value: BN } }, vertexShader: VERT, fragmentShader: FRAG });
    W = pieces(L.length, mat(), "aK"); W.x.renderOrder = 3;   // under the soft shadows: where two things touch it is dark, whatever shines on it
    // the same lights once more, upside down under the shiny floor (it goes when hall.js puts the reflections away on a slow computer)
    const twin = scene.children.find((x) => x.isMesh && x.scale.y === -1); if (twin) { const m = mat(); R = new T.InstancedMesh(W.x.geometry, m, L.length); R.instanceMatrix = W.x.instanceMatrix; R.instanceColor = W.x.instanceColor; R.scale.y = -1; R.frustumCulled = false; R.renderOrder = -1; scene.add(R); ends.push(() => { scene.remove(R); m.dispose(); }); }

    /** Put every piece where this look needs it (a piece that belongs to another look is made nothing). */
    function lookTo(name) {
        look = name; const hall = name === "hall"; ink.set(...(inkOf[name] || inkOf.hall)); L.forEach((d, i) => { const on = !d.look || (d.look === "hall") === hall; W.kind(i, ...d.k); W.set(i, d.m, d.a, d.b, on ? d.w : 0, on ? d.h : 0); }); W.x.instanceMatrix.needsUpdate = true;
        walls.forEach((i, j) => { const side = j < 2, k = j % 2 ? 1 : -1, r = 30; if (!hall) S.set(i, [0, 0, 0], E1, E3, 0, 0); else S.set(i, side ? [k * X, 0.36, 0] : [0, 0.36, k * Z], side ? [0, 0, 1] : E1, side ? E1 : E3, 2 * (480 + r), 2 * (6 + r)); }); S.x.instanceMatrix.needsUpdate = true; dirty = true;
    }
    /* A tube starting: on, out, on, out, a little too bright, steady. [seconds, how lit]. Two dips and no more, for eyes that mind flashing. */
    const TUBE = [[0, 0.3], [0.03, 1.1], [0.08, 1.05], [0.1, 0.08], [0.14, 0.08], [0.16, 0.95], [0.21, 0.9], [0.23, 0.2], [0.27, 0.2], [0.3, 1.45], [0.36, 1.35], [0.5, 1]];
    const tubeAt = (s) => { for (let i = 1; i < TUBE.length; i++) if (s < TUBE[i][0]) { const a = TUBE[i - 1], b = TUBE[i]; return mixN(a[1], b[1], (s - a[0]) / (b[0] - a[0])); } return 1; };
    const lit = STOPS.map(() => 1), burst = STOPS.map(() => 0), col = new T.Color();
    function paint() {
        for (let i = 0; i < n; i++) { const s = age[i], q = pop[i]; lit[i] = 1; burst[i] = 0; if (q > 0) { if (wake[i]) { const v = tubeAt(s); lit[i] = Math.min(1, v); burst[i] = Math.max(0, v - 1) * 2 * q; } else { const e = clamp(1 - s / 0.45, 0, 1); burst[i] = q * e * e; } } if (offAt[i] >= 0) S.k.array[offAt[i] * 4 + 3] = 0.8 * (1 - lit[i]); }
        for (let j = 0; j < L.length; j++) { const d = L[j], i = d.s; let v = d.v; if (d.up) { v = mixN(d.up[0], d.up[1], now[i]) * (d.face ? lit[i] : 0.45 + 0.55 * lit[i]) + d.up[2] * burst[i]; if (d.face && STOPS[i].id === here) v *= 0.45; } else if (look === "pier" && i >= 0) v *= 0.55; W.x.setColorAt(j, col.setRGB(d.c[0] * v, d.c[1] * v, d.c[2] * v)); }
        if (here === pick) for (const j of beam) W.x.setColorAt(j, col.setRGB(L[j].c[0] * L[j].v * 0.3, L[j].c[1] * L[j].v * 0.3, L[j].c[2] * L[j].v * 0.3));
        W.x.instanceColor.needsUpdate = true; S.k.needsUpdate = true; dirty = false;
    }
    const ix = (id) => STOPS.findIndex((s) => s.id === id);
    return {
        dots, level(id, k) { const i = ix(id); if (i >= 0) to[i] = k; },
        flash(id, k = 1) { const i = ix(id); if (i < 0 || calm) return; if (pop[i] > 0 && wake[i] && age[i] < 0.5) return; wake[i] = now[i] < 0.4; pop[i] = k; age[i] = 0; dirty = true; },
        at(id) { const v = id || ""; if (v === here) return; here = v; dirty = true; },
        step(dt) {
            const name = scene.userData.look || "hall", low = scene.userData.low || 0; if (name !== look) lookTo(name);
            for (let i = 0; i < n; i++) { if (Math.abs(to[i] - now[i]) > 0.002) { now[i] += (to[i] - now[i]) * (calm ? 1 : 1 - Math.exp(-7 * dt)); dirty = true; } if (pop[i] > 0) { age[i] += dt; if (age[i] >= 0.5) pop[i] = 0; dirty = true; } }
            W.x.material.uniforms.u.value = 1 - 0.55 * low; if (R) { R.material.uniforms.u.value = 1 - 0.55 * low; R.visible = twin.visible; } if (dirty) paint();
        }, end() { ends.forEach((f) => f()); },
    };
}
