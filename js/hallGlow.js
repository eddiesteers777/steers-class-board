/* Light that belongs to the things in the hall: what each one throws on the floor and the wall, the glow round its sign and screen, the
   soft shadow it stands on, today's pick in a spotlight, and the class game's gate: the slow swirl in its opening and the light it lets out.
   makeGlow(T, o) -> { step(dt), level(id, k), flash(id, k), at(id | null), gate(on), end() }.
   o: { scene, C, calm, pick, bn (the two squash-and-stretch slots the machines share), open (is a class game open right now) }.
   level: 0 asleep .. 1 awake (eased here). flash: a machine that is just waking starts like a glass tube (two quick stutters, then steady,
   all inside half a second); one that is already awake gives one short surge. at: the stop you are standing at, whose own glow steps back so it
   never washes over its picture. gate: a class game opened (the swirl brightens and its light reaches out over the floor, in about a second, with
   one soft surge) or closed (dim and slow, still clearly a gate). With less motion the swirl stands still and the change is a plain fade.
   How it is drawn: every light is one flat piece in one draw (and once more under the floor, for the shine), every soft shadow is one flat
   piece in another. Shapes are worked out in the picture itself, so there are no hard edges, and nothing is sent again unless it changed.
   hallRig.js leaves how far the lights are down in scene.userData.low. */
import * as G from "./shape3d.js?v=2";
import { geo } from "./kid3d.js?v=5";
import { whirl } from "./lobby3d.js?v=5";
import { STOPS, DRESS, MATH, BAYS, GROUPS, RINGS, facing, isCab, bayAt, rightWall, signs, X, Z, NZ, EAST, WALL } from "./hallStops.js?v=5";
const { rgb, light, mixN, clamp, smooth } = G;
/** Half as wide as a machine is. */
const halfOf = (s) => (s.wide || 64) / 2;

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
/* A soft shadow, k = (a, b, c, how dark): dark and tight against a box a x b with corners c, soft further out. */
const DARK = `varying vec2 p,z;varying vec4 k;uniform vec3 ink;${NOISE}
void main(){vec2 d=abs(p)*z-k.xy;float e=length(max(d,0.))+min(max(d.x,d.y),0.)-k.z,o=clamp(1.-e/(z.x-k.x-k.z),0.,1.),t=clamp(1.-e/9.,0.,1.),a=.62*o*o*o+.38*t*t;
gl_FragColor=vec4(ink,a*k.w+grain()/255.);}`;

export function makeGlow(T, o) {
    const { scene, C, calm, pick, bn: BN } = o, ends = [], n = STOPS.length, now = STOPS.map(() => 0), to = STOPS.map(() => 0), pop = STOPS.map(() => 0), age = STOPS.map(() => 9), wake = STOPS.map(() => false);
    let here = "", dirty = true;
    const seen = (v) => v.map((x) => Math.pow(clamp(x, 0, 1), 1 / 2.2)), AM = seen(C.am), LT = seen(C.lt), SKY = seen(rgb("#7FC4FF")), rich = (v) => { const a = 0.6 * Math.min(...v), b = Math.max(...v); return v.map((x) => ((x - a) / (b - a)) * b); }, HUE = STOPS.map((s) => rich(seen(rgb(s.c))));   // light is mixed the way the eye sees it
    /** Flat pieces, all in one draw. Each one carries its four numbers in aK. */
    function pieces(count, mat) {
        const g = geo(T, G.surf(1, 1, (u, v) => [u - 0.5, v - 0.5, 0], [1, 1, 1], { round: false, flip: false })), k = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4), x = new T.InstancedMesh(g, mat, count), M = new T.Matrix4(), c = new T.Color(0, 0, 0); g.setAttribute("aK", k); x.frustumCulled = false;
        for (let i = 0; i < count; i++) { M.makeScale(0, 0, 0); x.setMatrixAt(i, M); x.setColorAt(i, c); } scene.add(x); ends.push(() => { scene.remove(x); g.dispose(); mat.dispose(); x.dispose(); });
        /** Where piece i is: its middle, its two directions, its two sizes. */
        return { x, k, set(i, m, a, b, w, h) { M.set(a[0] * w, b[0] * h, 0, m[0], a[1] * w, b[1] * h, 0, m[1], a[2] * w, b[2] * h, 1, m[2], 0, 0, 0, 1); x.setMatrixAt(i, M); }, kind(i, a, b, c2, d) { const e = i * 4; k.array[e] = a; k.array[e + 1] = b; k.array[e + 2] = c2; k.array[e + 3] = d; k.needsUpdate = true; } };
    }

    /* ---------- the soft shadows ---------- */
    const up = [0, 1, 0], E1 = [1, 0, 0], E3 = [0, 0, -1], feet = [];   // feet: small things' shadows, added as they come
    /** A shadow: its middle, half sizes a (across) and b, corners r, how far the soft part goes, how dark, which way it is turned. */
    const under = (x, z, yaw, a, b, r, reach, d) => { const [e, f] = facing(yaw); feet.push([[x, 0.4 + feet.length * 0.004, z], [f, 0, -e], [e, 0, f], 2 * (a + r + reach), 2 * (b + r + reach), [a, b, r, d]]); return feet.length - 1; };
    /** The same for part of a stop: x across and z out from its middle. */
    const foot = (s, x, z, a, b, r, reach, d) => { const [e, f] = facing(s.yaw); return under(s.x + f * x + e * z, s.z - e * x + f * z, s.yaw, a, b, r, reach, d); };
    const offAt = STOPS.map(() => -1);   // offAt: the dark pane over each machine's sign, for the moments a tube is out
    STOPS.forEach((s, i) => {
        if (isCab(s)) { const h = halfOf(s); foot(s, 0, -3.3, h - 3, 26, 2, 46, 0.94); const [e, f] = facing(s.yaw); offAt[i] = feet.length; feet.push([[s.x + e * 13.5, 129.2, s.z + f * 13.5], [f, 0, -e], [e * 0.166, 0.986, f * 0.166], 2 * (h - 5), 16, [h - 5, 8, 0, 0]]); }
        else if (s.kind === "board") { foot(s, 0, 32, 50, 16, 6, 46, 0.92); for (const q of [1, -1]) foot(s, q * 124, 0, 11, 11, 2, 16, 0.8); }
        else if (s.kind === "gate") { foot(s, 0, 0, 0, 0, 76, 26, 0.85); foot(s, 60, 50, 0, 0, 9, 12, 0.7); }   // the round steps, and the small sign beside them
        else if (s.kind === "case") foot(s, 0, 7, 67, 19, 1, 42, 0.92);   // it stands 6 out from its spot (js/hallYours.js)
        else if (s.kind === "show") { foot(s, 0, -3, 62, 1, 0, 34, 0.42); for (const q of [1, -1]) foot(s, q * 44, -3, 0, 0, 13, 14, 0.85); }   // the display is up in the air: only its two feet stand in the dark
        else foot(s, 0, 0, 38, 11, 4, 32, 0.92);
    });
    for (const d of DRESS) { if (d.k === "bench") under(d.x, d.z, d.yaw, d.w / 2 - 6, 9, 4, 24, 0.86); else under(d.x, d.z, 0, 0, 0, 11, 22, 0.88); }
    for (const [x, list] of [[-X, [[-NZ, Z]]], [X, rightWall()], ...BAYS.map((b) => [EAST, [[b.z0, b.z1]]])]) for (const [p, q] of list) feet.push([[x, 0.36, (p + q) / 2], [0, 0, 1], E1, q - p + 70, 72, [(q - p) / 2, 6, 0, 0.6]]); for (const [z, a, b] of [[Z, -X, X], [-NZ, -X, X], ...BAYS.flatMap((b) => [[b.z0, X + WALL, EAST], [b.z1, X + WALL, EAST]])]) feet.push([[(a + b) / 2, 0.36, z], E1, E3, b - a + 70, 72, [(b - a) / 2, 6, 0, 0.6]]);   // where the walls meet the floor
    const sm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ink: { value: new T.Vector3(0.006, 0.014, 0.06) }, bn: { value: BN } }, vertexShader: "attribute vec4 aK;varying vec2 p,z;varying vec4 k;" + HOP + "void main(){k=aK;p=position.xy*2.;z=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz))*.5;gl_Position=projectionMatrix*viewMatrix*vec4(hop((instanceMatrix*vec4(position,1.)).xyz,instanceMatrix[3].xyz),1.);}", fragmentShader: DARK, side: T.DoubleSide }), S = pieces(feet.length, sm); S.x.renderOrder = 4;
    feet.forEach(([m, a, b, w, h, k], i) => { S.kind(i, ...k); S.set(i, m, a, b, w, h); });

    /* ---------- the lights: a list of [piece, color, how it is lit] ---------- */
    const L = [], FAN = { z: 54, len: [104, 270], half: [92, 160] }; let R = null, fanAt = -1;   // FAN: the gate's light on the floor, from here, this long and this wide, closed and open
    /** d: { m (middle), a, b (directions), w, h (sizes), k (shape), c (color), v (how bright), or for a machine s (which), up: [asleep, awake, surge], face (it is on the front);
        for the gate open: [no game, a game, surge]; back (with s): it is right round something you read, so it steps back while you stand there } */
    const lay = (d) => { L.push(Object.assign({ v: 1, s: -1, up: null }, d)); return L.length - 1; };
    STOPS.forEach((s, i) => {
        const [e, f] = facing(s.yaw), ax = [f, 0, -e], fw = [e, 0, f], at = (x, y, z) => [s.x + f * x + e * z, y, s.z - e * x + f * z], c = HUE[i], floorFan = (z0, len, half, k, more) => lay(Object.assign({ m: at(0, 0.9 + i * 0.01, z0 + len / 2), a: ax, b: fw, w: half * 2, h: len, k: [-1, ...k], c }, more));
        if (isCab(s)) {
            const h = halfOf(s), k = Math.sign(s.x), tilt = [e * 0.166, 0.986, f * 0.166], scr = [-e * 0.3235, 0.946, -f * 0.3235];
            floorFan(24, 224, 3.25 * h, [0.36, 0.1, 1.55], { s: i, up: [0.4, 0.74, 0.28] });                                                // what the screen and the sign throw on the floor
            lay({ m: at(0, 0.8, -4), a: ax, b: fw, w: 2 * (h + 24), h: 2 * (28 + 24), k: [0, h, 28, 0], c, s: i, up: [0.16, 0.34, 0.2] });     // the edge strips, low down
            if (s.duo) lay({ m: [k * (X - 9.7), 104, 61 - NZ], a: [0, 0, k], b: up, w: 118, h: 208, k: [-1, 0.66, 0.3, 1.5], c, s: i, up: [0.26, 0.52, 0.2] });    // it stands in a corner by a window: the wall beside it, and nothing outside the glass
            else if (bayAt(s.x, s.z)) lay(Object.assign(Math.abs(s.yaw) > 45 ? { m: [EAST - 9.7, 108, s.z], a: [0, 0, 1] } : { m: [s.x, 108, bayAt(s.x, s.z).z0 + 9.7], a: E1 }, { b: up, w: 200, h: 216, k: [-1, 0.62, 0.3, 1.5], c, s: i, up: [0.3, 0.6, 0.2] }));   // the wall behind it, in a room
            else lay({ m: [k * (X - 9.7), 108, s.z - 20], a: [0, 0, k], b: up, w: 200, h: 216, k: [-1, 0.62, 0.3, 1.5], c, s: i, up: [0.3, 0.6, 0.2] });    // the wall behind it
            lay({ m: at(0, 76, -33.4), a: ax, b: up, w: 2 * (h + 40), h: 2 * (66 + 40), k: [0, h - 5, 61, 5], c, s: i, up: [0.2, 0.46, 0.3] });    // light spilling out from behind it
            lay({ m: at(0, 129.1, 15), a: ax, b: tilt, w: 2 * (h - 5.8 + 17), h: 2 * (7.5 + 17), k: [0.3, h - 5.8, 7.5, 0], c, s: i, up: [0.16, 0.36, 0.5], face: 1 });  // round the sign, never on it
            lay({ m: at(0, 97, 4.1), a: ax, b: scr, w: 2 * (h - 7.4 + 15), h: 2 * (17.6 + 15), k: [0, h - 7.4, 17.6, 0], c, s: i, up: [0.1, 0.26, 0.12], face: 1 });      // round the screen
            lay({ m: at(0, 129.2, 13.55), a: ax, b: tilt, w: 2 * (h - 5.8 + 3), h: 2 * (7.5 + 3), k: [1, h - 5.8, 7.5, 0], c, s: i, up: [0, 0, 0.34], face: 1 });
        } else if (s.kind === "board") { floorFan(20, 360, 250, [0.62, 0.1, 1.5], { c: rich(SKY), v: 0.2 }); lay({ m: [0, 177, s.z + 0.6], a: E1, b: up, w: 2 * (161 + 52), h: 2 * (95 + 52), k: [0, 161, 95, 0], c: AM, v: 0.26 }); }
        else if (s.kind === "gate") {
            fanAt = floorFan(FAN.z, 1, 1, [0.5, 0.26, 1.15], { c: light(SKY, 0.34), open: [0.18, 0.92, 0.22] });     // what comes out of the opening: it reaches further when a game is open (fan() below)
            lay({ m: at(0, 12.5, 0), a: ax, b: fw, w: 114, h: 114, k: [-2, 0.12, 0.3, 0], c, open: [0.16, 0.46, 0.24] });                   // and lands on the top step
            lay({ m: at(0, 82, -3), a: ax, b: up, w: 236, h: 236, k: [0, 0, 0, 62], c, s: i, open: [0.2, 0.5, 0.26], back: 1 });             // round the ring
            lay({ m: at(0, 0.8, 0), a: E1, b: E3, w: 208, h: 208, k: [0, 0, 0, 72], c: AM, v: 0.2 });                                       // the amber line round its steps
            lay({ m: [Math.sign(s.x) * (X - 9.7), 88, 63 - NZ], a: up, b: [0, 0, 1], w: 190, h: 122, k: [-1, 0.62, 0.22, 1.6], c, open: [0.16, 0.42, 0.18] });     // the wall beside it (behind it is a window)
        } else if (s.kind === "show") {
            floorFan(4, 138, 104, [0.62, 0.2, 1.7], { v: 0.4 }); lay({ m: [Math.sign(s.x) * (X - 9.7), 106.5, s.z], a: [0, 0, 1], b: up, w: 2 * (65 + 50), h: 2 * (51 + 50), k: [0, 58, 44, 7], c, s: i, v: 0.5, back: 1 });   // what the picture throws down, and on the wall round it
        } else if (s.kind === "case") {
            const tall = 154, w = 71;
            floorFan(17, 148, 116, [0.6, 0.18, 1.7], { v: 0.48 }); lay({ m: [s.x, tall / 2, Z - 9.7], a: E1, b: up, w: 2 * (w + 48), h: 2 * (tall / 2 + 48), k: [0, w - 3, tall / 2 - 3, 3], c, s: i, v: 0.36, back: 1 });   // out from the lit shelves, and on the wall round them
        } else if (s.kind !== "door") { floorFan(10, 130, 74, [0.6, 0.22, 1.7], { c: rich(SKY), v: 0.26 }); lay({ m: at(0, 86, -8), a: ax, b: up, w: 2 * (41 + 34), h: 2 * (85 + 34), k: [0, 35, 78, 6], c: AM, v: 0.2 }); }
    });
    // the hall itself: the neon on the walls, the strips along them, the two ring lamps
    const onWall = (k, y, z, w, h, reach, c, v, inside = 0) => lay({ m: [k * (X - 9.6), y, z], a: [0, 0, k], b: up, w: 2 * (w + reach), h: 2 * (h + reach), k: [inside, w, h, 0], c, v });
    for (const [g, x, z, yaw] of signs()) { const [e, f] = facing(yaw); lay({ m: [x, 230, z], a: [f, 0, -e], b: up, w: 2 * (106 + 40), h: 2 * (27 + 40), k: [0, 106, 27, 4], c: seen(rgb(GROUPS[g].c)), v: 0.2 }); }   // round each group's sign
    for (const b of BAYS) { const c = seen(rgb(GROUPS[b.g].c)), xm = (X + WALL + EAST) / 2, zm = (b.z0 + b.z1) / 2; lay({ m: [xm, 283, zm], a: E1, b: E3, w: 380, h: 380, k: [-2, 0.1, 0.5, 0], c, v: 0.26 }); lay({ m: [xm, 0.12, zm], a: E1, b: E3, w: 400, h: 360, k: [-2, 0.1, 0.4, 0], c, v: 0.2 }); lay({ m: [X - 40, 0.13, (b.o0 + b.o1) / 2], a: [0, 0, 1], b: E1, w: b.o1 - b.o0 + 40, h: 190, k: [-1, 0.7, 0.1, 1.4], c, v: 0.24 }); }   // each room's lamp, on its ceiling and floor, and its light coming out through the opening
    for (const [t, x, y, z, c] of MATH) onWall(Math.sign(x), y, z, t === "\u2212" ? 14 : 12, t === "\u2212" ? 2 : 12, 44, c === "#F2B33D" ? AM : SKY, 0.3, 0.8);
    const coast = STOPS.find((s) => s.id === "coast"), runs = (k, gap) => (k > 0 ? rightWall() : coast ? [[-NZ, coast.z - gap], [coast.z + gap, Z]] : [[-NZ, Z]]).map(([p, q]) => [(p + q) / 2, (q - p) / 2]);   // the strips stop at the doors to the lighthouse
    for (const k of [1, -1]) { for (const [z, h] of runs(k, 84)) onWall(k, 204, z, h, 1, 30, AM, 0.16, 1); for (const [z, h] of runs(k, 60)) { onWall(k, 14.2, z, h, 1, 22, LT, 0.15, 1); lay({ m: [k * (X - 6), 0.7, z], a: [0, 0, 1], b: [1, 0, 0], w: 2 * (h + 44), h: 2 * 44, k: [1, h, 0, 0], c: LT, v: 0.13 }); } }
    if (coast) lay({ m: [64 - X, 0.12, coast.z], a: [0, 0, 1], b: E1, w: 260, h: 128, k: [-1, 0.5, 0.1, 1.4], c: light(AM, 0.2), v: 0.26 });
    const byDoor = [-1, 1].map((k) => STOPS.find((s) => s.yaw === 180 && s.x * k > 0)), low = [-1, 1].flatMap((k, j) => { const s = byDoor[j], a = s && Math.abs(s.x); return (s ? [[60, a - 72], [a + 72, X]] : [[60, X]]).map(([p, q]) => [(k * (p + q)) / 2, (q - p) / 2, 14.2, 22, LT, 0.15]); });   // the low strip stops where the Store or the case stands in front of it
    for (const [x, half, y, r, c, v] of [[0, X, 204, 30, AM, 0.16], ...low]) lay({ m: [x, y, Z - 9.6], a: E1, b: up, w: 2 * (half + r), h: 2 * (1 + r), k: [1, half, 1, 0], c, v });   // the doors are between the two low ones
    for (const z of RINGS) { lay({ m: [0, 283.1, z], a: E1, b: E3, w: 460, h: 460, k: [-2, 0.1, 0.5, 0], c: AM, v: 0.22 }); lay({ m: [0, 0.12, z], a: E1, b: E3, w: 430, h: 430, k: [-2, 0.1, 0.4, 0], c: light(AM, 0.25), v: 0.13 }); }   // on the ceiling over it, and softly on the floor
    if (!STOPS.some((s) => s.id === "ward")) lay({ m: [0, 92, Z - 10.6], a: E1, b: [0, -1, 0], w: byDoor[0] || byDoor[1] ? 182 : 250, h: 150, k: [-1, 0.36, 0.04, 1.3], c: light(AM, 0.2), v: 0.17 }); lay({ m: [0, 0.12, Z - 64], a: E1, b: E3, w: 260, h: 128, k: [-1, 0.5, 0.1, 1.4], c: light(AM, 0.2), v: 0.26 });   // the lamp over the doors: down them, and out across the floor
    // today's pick: soft light in the air from the lamp that hallPlace.js hangs over it, a clean pool on the floor, and a brighter bulb
    const P = STOPS.find((s) => s.id === pick), beam = [];
    if (P) { const warm = light(AM, 0.35), top = 261, tall = 420, [e, f] = facing(P.yaw), b = [-e * 0.2, -0.98, -f * 0.2]; /* it leans back from the lamp, so it goes behind the screen, not through it */ beam.push(lay({ m: [P.x + (b[0] * tall) / 2, top + (b[1] * tall) / 2, P.z + (b[2] * tall) / 2], a: E1, b, w: 176, h: tall, k: [-3, 0.15, 0.05, 1.3], c: rich(warm), v: 0.66 }), lay({ m: [P.x, 1.2, P.z], a: E1, b: E3, w: 226, h: 226, k: [-2, 0.62, 0.72, 0], c: rich(warm), v: 0.4 }), lay({ m: [P.x, top + 1, P.z], a: E1, b: up, w: 70, h: 70, k: [-4, 0, 0, 3], c: warm, v: 0.66 })); }
    const mat = () => new T.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, side: T.DoubleSide, uniforms: { u: { value: 1 }, bn: { value: BN } }, vertexShader: VERT, fragmentShader: FRAG });
    const W = pieces(L.length, mat()); W.x.renderOrder = 3; L.forEach((d, i) => { W.kind(i, ...d.k); W.set(i, d.m, d.a, d.b, d.w, d.h); });   // under the soft shadows: where two things touch it is dark, whatever shines on it
    /** How far the gate's light reaches out over the floor. k: 0 no game .. 1 a game. */
    function fan(k) { const d = L[fanAt], h = mixN(...FAN.len, k); d.w = 2 * mixN(...FAN.half, k); d.h = h; d.m[2] = GS.z + FAN.z + h / 2; W.set(fanAt, d.m, d.a, d.b, d.w, d.h); W.x.instanceMatrix.needsUpdate = true; }
    // the same lights once more, upside down under the shiny floor (it goes when hall3d.js puts the reflections away on a slow computer)
    const twin = scene.children.find((x) => x.isMesh && x.scale.y === -1); if (twin) { const m = mat(); R = new T.InstancedMesh(W.x.geometry, m, L.length); R.instanceMatrix = W.x.instanceMatrix; R.instanceColor = W.x.instanceColor; R.scale.y = -1; R.frustumCulled = false; R.renderOrder = -1; scene.add(R); ends.push(() => { scene.remove(R); m.dispose(); }); }
    // the swirl in the gate's opening, and once more under the floor. on: how open it is, 0 to 1; from, to, k: the change under way; rise: the soft surge as it opens; turn: its own clock
    const GS = STOPS.find((s) => s.kind === "gate"), sw = { on: o.open ? 1 : 0, from: 0, to: o.open ? 1 : 0, k: 1, rise: 0, turn: 1, x: null, twin: null };
    if (GS) { const q = (sw.x = whirl(C, [GS.x, 82, GS.z])); scene.add(q.x); ends.push(() => { scene.remove(q.x); q.end(); }); if (twin) { const t = (sw.twin = new T.Mesh(q.x.geometry, q.x.material)); t.scale.y = -1; t.frustumCulled = false; t.renderOrder = -2; scene.add(t); ends.push(() => scene.remove(t)); } fan(calm ? 1 : sw.on); swirl(0); }
    function swirl(dt) {
        const push = here === GS.id ? scene.userData.low || 0 : 0; if (!calm) sw.turn += dt * (mixN(0.4, 1, sw.on) + 0.5 * sw.rise + 0.7 * push);   // it turns faster as you go through
        if (sw.k < 1 || sw.rise > 0.002) {
            sw.k = Math.min(1, sw.k + dt / (calm ? 0.4 : 1.1)); sw.on = mixN(sw.from, sw.to, smooth(sw.k)); const want = calm || !sw.to || sw.k >= 1 ? 0 : Math.sin(Math.PI * sw.k) ** 2; sw.rise += (want - sw.rise) * (1 - Math.exp(-9 * dt)); if (sw.k >= 1 && sw.rise < 0.002) sw.rise = 0; if (!calm) fan(sw.on + 0.14 * sw.rise); dirty = true; }
        sw.x.tick(sw.turn, mixN(0.4, 0.95, sw.on) + 0.3 * sw.rise + (calm ? 0 : 0.1 * sw.on * Math.sin(sw.turn * 1.4)));
    }

    /* A tube starting: on, out, on, out, a little too bright, steady. [seconds, how lit]. Two dips and no more, for eyes that mind flashing. */
    const TUBE = [[0, 0.3], [0.03, 1.1], [0.08, 1.05], [0.1, 0.08], [0.14, 0.08], [0.16, 0.95], [0.21, 0.9], [0.23, 0.2], [0.27, 0.2], [0.3, 1.45], [0.36, 1.35], [0.5, 1]];
    const tubeAt = (s) => { for (let i = 1; i < TUBE.length; i++) if (s < TUBE[i][0]) { const a = TUBE[i - 1], b = TUBE[i]; return mixN(a[1], b[1], (s - a[0]) / (b[0] - a[0])); } return 1; };
    const lit = STOPS.map(() => 1), hush = STOPS.map(() => 0), burst = STOPS.map(() => 0), col = new T.Color();
    function paint() {
        for (let i = 0; i < n; i++) { const s = age[i], q = pop[i]; lit[i] = 1; burst[i] = 0; if (q > 0) { if (wake[i]) { const v = tubeAt(s); lit[i] = Math.min(1, v); burst[i] = Math.max(0, v - 1) * 2 * q; } else { const e = clamp(1 - s / 0.45, 0, 1); burst[i] = q * e * e; } } if (offAt[i] >= 0) S.k.array[offAt[i] * 4 + 3] = 0.8 * (1 - lit[i]); }
        for (let j = 0; j < L.length; j++) { const d = L[j], i = d.s; let v = d.v; if (d.up) { v = mixN(d.up[0], d.up[1], now[i]) * (d.face ? lit[i] : 0.45 + 0.55 * lit[i]) + d.up[2] * burst[i]; if (d.face && STOPS[i].id === here) v *= 0.45; } else if (d.open) v = mixN(d.open[0], d.open[1], sw.on) + d.open[2] * sw.rise; if (d.back) v *= 1 - 0.5 * hush[i]; W.x.setColorAt(j, col.setRGB(d.c[0] * v, d.c[1] * v, d.c[2] * v)); }
        if (here === pick) for (const j of beam) W.x.setColorAt(j, col.setRGB(L[j].c[0] * L[j].v * 0.3, L[j].c[1] * L[j].v * 0.3, L[j].c[2] * L[j].v * 0.3));
        W.x.instanceColor.needsUpdate = true; S.k.needsUpdate = true; dirty = false;
    }
    const ix = (id) => STOPS.findIndex((s) => s.id === id);
    return {
        level(id, k) { const i = ix(id); if (i >= 0) to[i] = k; },
        flash(id, k = 1) { const i = ix(id); if (i < 0 || calm) return; if (pop[i] > 0 && wake[i] && age[i] < 0.5) return; wake[i] = now[i] < 0.4; pop[i] = k; age[i] = 0; dirty = true; },
        gate(on) { const v = on ? 1 : 0; if (!GS || v === sw.to) return; sw.from = sw.on; sw.to = v; sw.k = 0; },
        at(id) { const v = id || ""; if (v === here) return; here = v; dirty = true; },
        step(dt) {
            const low = scene.userData.low || 0;
            for (let i = 0; i < n; i++) { if (Math.abs(to[i] - now[i]) > 0.002) { now[i] += (to[i] - now[i]) * (calm ? 1 : 1 - Math.exp(-7 * dt)); dirty = true; } if (pop[i] > 0) { age[i] += dt; if (age[i] >= 0.5) pop[i] = 0; dirty = true; } const h = STOPS[i].id === here ? 1 : 0; if (hush[i] !== h) { hush[i] += (h - hush[i]) * (calm ? 1 : 1 - Math.exp(-5 * dt)); if (Math.abs(h - hush[i]) < 0.004) hush[i] = h; dirty = true; } }
            if (GS) swirl(dt);
            W.x.material.uniforms.u.value = 1 - 0.55 * low; if (R) { R.material.uniforms.u.value = 1 - 0.55 * low; R.visible = twin.visible; } if (sw.twin) sw.twin.visible = twin.visible; if (dirty) paint();
        }, end() { ends.forEach((f) => f()); },
    };
}
