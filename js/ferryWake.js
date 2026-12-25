/* ==========================================
   Anchor Board — what the ferry does to the water, and the water to the ferry (Dec 24 2026, QUEUE 375, Anchor Harbor piece 2). One place for both, so the town, the open
   water and the lighthouse all float it the same way.
   float(sea, q, t, calm) -> q with { y, pitch, roll }: how it rides js/seaWater.js's own swell at q { x, z, yaw, speed } (on the map the sea is on). set(group, q) puts it there.
   makeWake(T, FERRY, level) -> { strip (goes in the group that holds the sea's map), ring (goes in the ferry's group), set(sea, back, k, fast), end }
     strip: the foam it leaves, two arms and a churned middle, lying on the swell. ring: the foam where the hull meets the water. Two draws.
   makeBoat(T, { S, names, level, calm, toLight }) -> the ferry with its wake, floating, for whichever place draws it (await: nothing, it is made at once):
     { group (add it where the sea's map is), sign(material), at(way, part, k, sea, t) (js/rideCourse.js at(): puts it there and gives back that pose), tie(berth, sea, t) (at rest at
       { x, z, yaw }), aboard(mesh) (someone on the foredeck, or null), lamp() -> [x, y, z, size, color] (the lantern on its stem now, for halos), tier(k), end }
     toLight: true where the map is My Path's own, with the lighthouse at 0, 0. calm: no bobbing.
     set: back(d) -> [x, z], where the ferry was d ago (js/rideCourse.js behind()); k: 0 tied up, 1 full speed; fast: how long the foam is.
========================================== */
import { SEA } from "./harborPlan.js?v=13";
import { at as pose, behind, toLight as onLight } from "./rideCourse.js?v=13";
import { makeFerry, FERRY } from "./ferry3d.js?v=13";
import { rgb, mul } from "./shape3d.js?v=2";
export function float(sea, q, t, calm = false) {
    const s = Math.sin(q.yaw), c = Math.cos(q.yaw), L = 110, B = 34, h = (a, b) => sea.lift(q.x + c * a + s * b, q.z - s * a + c * b), bow = h(0, L), stern = h(0, -L), left = h(B, 0), right = h(-B, 0), v = q.speed || 0, k = calm ? 0 : 1;
    q.y = (bow + stern + left + right) / 4 - 2 * v; q.pitch = -0.6 * Math.atan2(bow - stern, 2 * L) - 0.012 * v + k * 0.005 * Math.sin(t * 0.8); q.roll = 0.6 * Math.atan2(left - right, 2 * B) + k * 0.009 * Math.sin(t * 1.1); return q;
}
export function set(group, q) { group.position.set(q.x, q.y, q.z); group.rotation.set(q.pitch, q.yaw, q.roll, "YXZ"); }

const VS = "attribute vec2 sl;varying vec2 v;varying vec3 w;void main(){v=sl;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
    NOISE = "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.5+n(p*2.13+3.1)*.3+n(p*4.7+7.7)*.2;}",
    TOP = "uniform vec3 fc;uniform float k,bow;uniform vec2 off;varying vec2 v;varying vec3 w;" + NOISE,
    STRIP = TOP + "void main(){float s=v.x,l=abs(v.y),a=34.+.34*s,wd=5.+.028*s,arm=exp(-pow((l-a)/wd,2.))*(1.1*exp(-s/650.)+.04),mid=exp(-pow(l/(18.+.05*s),2.))*(.9*exp(-s/420.)+.55*exp(-s/1900.)),fe=smoothstep(a,a*.4,l)*(.5+.5*sin(s*.11-l*.05))*.22*exp(-s/700.);vec2 q=w.xz-off;float b=fb(q*.045),c=fb(q*.11+5.);float m=arm*smoothstep(.36,.8,b*.45+c*.75)*.85+mid*smoothstep(.3,.8,b*.55+c*.65)*(.55+.45*smoothstep(40.,260.,s))+fe*smoothstep(.45,.8,c);m*=smoothstep(0.,26.,s)*k*(1.-smoothstep(.6,1.,s/bow))*(1.-smoothstep(3200.,6400.,length(w-cameraPosition)));gl_FragColor=vec4(fc*(.88+.12*c),clamp(m*1.5,0.,.92));\n#include <colorspace_fragment>\n}",
    RING = TOP + "void main(){float t=v.x,o=v.y;vec2 q=w.xz-off;float f=fb(q*.09)*.6+fb(q*.21+2.)*.4,b=mix(.35,1.,smoothstep(.55,1.,t))*bow+.25;float m=exp(-o*o*4.)*smoothstep(.5,.78,f+.15*b)*b*.8;gl_FragColor=vec4(fc*(.9+.1*f),clamp(m,0.,.9));\n#include <colorspace_fragment>\n}";
export function makeWake(T, FERRY, level = 0) {
    // off: noise far from 0, 0 breaks into stripes on graphics chips with little precision, so it is counted from near the ferry
    const mat = (fs) => new T.ShaderMaterial({ uniforms: { fc: { value: new T.Color(0.78, 0.8, 0.8) }, k: { value: 0 }, bow: { value: 1 }, off: { value: [0, 0] } }, vertexShader: VS, fragmentShader: fs, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const [NA, NX] = [[90, 10], [60, 8], [36, 6]][level], geo = (P, S, I) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("sl", new T.BufferAttribute(S, 2)); g.setIndex(I); return g; }, pos = new Float32Array((NA + 1) * (NX + 1) * 3), sl = new Float32Array((NA + 1) * (NX + 1) * 2), ix = [];
    for (let i = 0; i < NA; i++) for (let j = 0; j < NX; j++) { const a = i * (NX + 1) + j, c = a + NX + 1; ix.push(a, c, a + 1, a + 1, c, c + 1); }
    const strip = new T.Mesh(geo(pos, sl, ix), mat(STRIP)); strip.frustumCulled = false; strip.renderOrder = -4; strip.visible = false;
    const N = [96, 64, 40][level], P = [], S = [], I = [];
    for (let i = 0; i <= N; i++) { const u = i / N, side = u < 0.5 ? 1 : -1, t = u < 0.5 ? u * 2 : 2 - u * 2, at = (q) => [Math.max(1.5, FERRY.width(Math.min(1, Math.max(0, q)), 0) * 0.98), FERRY.Z(Math.min(1, Math.max(0, q)))], a = at(t - 0.01), b = at(t + 0.01), m = at(t), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; for (const o of [0, 1]) { const r = -2 + o * (22 + 16 * t * t * t); P.push(side * (m[0] + (dz / l) * r), 1.4, m[1] - (dx / l) * r - (t < 0.001 ? r : 0) + (t > 0.999 ? r * 0.8 : 0)); S.push(t, o); } }
    for (let i = 0; i < N; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const ring = new T.Mesh(geo(new Float32Array(P), new Float32Array(S), I), mat(RING)); ring.renderOrder = -3; const U = strip.material.uniforms, R = ring.material.uniforms; R.k.value = 1;
    return {
        strip, ring,
        set(sea, back, k = 1, long = 2200) {
            strip.visible = k > 0.02; R.bow.value = 0.15 + 0.85 * k; const here = back(0), o = [Math.round(here[0] / 500) * 500, Math.round(here[1] / 500) * 500]; U.off.value = R.off.value = o; if (!strip.visible) return; U.k.value = Math.min(1, k * 1.3); U.bow.value = long;
            for (let i = 0; i <= NA; i++) {
                const u = i / NA, s = long * (0.35 * u + 0.65 * u * u), p = back(FERRY.L - 6 + s), q = back(FERRY.L - 6 + s + 8), r = back(FERRY.L - 6 + Math.max(0, s - 8)), tx = q[0] - r[0], tz = q[1] - r[1], l = Math.hypot(tx, tz) || 1, half = 64 + 0.38 * s;
                for (let j = 0; j <= NX; j++) { const v = ((j / NX) * 2 - 1) * half, x = p[0] - (tz / l) * v, z = p[1] + (tx / l) * v, a = i * (NX + 1) + j; pos[a * 3] = x; pos[a * 3 + 1] = (s < 1200 ? sea.lift(x, z) : SEA) + 1.2; pos[a * 3 + 2] = z; sl[a * 2] = s; sl[a * 2 + 1] = v; }
            }
            strip.geometry.attributes.position.needsUpdate = strip.geometry.attributes.sl.needsUpdate = true;
        },
        end() { for (const x of [strip, ring]) { x.removeFromParent(); x.geometry.dispose(); x.material.dispose(); } },
    };
}

const GLOW = mul(rgb("#FFC766"), 0.3);
export function makeBoat(T, { S, names, level = 0, calm = false, toLight = false }) {
    const group = new T.Group(), ferry = makeFerry(T, S, { names, level }), wake = makeWake(T, FERRY, level), v = new T.Vector3(), home = (q) => (toLight ? Object.assign(q, onLight(q)) : q); let who = null; group.add(ferry.group, wake.strip); ferry.group.add(wake.ring);
    return {
        group, ferry: ferry.group, sign: ferry.sign, tier: ferry.tier,
        at(way, part, k, sea, t, pace = null) {
            const q = home(pose(way, part, k)), b = behind(way, part, k), [ox, oz] = toLight ? onLight([0, 0, 0]).filter((_, i) => i !== 1) : [0, 0]; if (pace !== null) q.speed *= pace; float(sea, q, t, calm); set(ferry.group, q); ferry.group.updateMatrixWorld(true);
            wake.set(sea, (d) => { const p = b(d); return [p[0] + ox, p[1] + oz]; }, q.astern ? 0 : q.speed, Math.max(80, Math.min(2200, q.s + 200))); return q;
        },
        tie(berth, sea, t) { const q = float(sea, { x: berth.x, z: berth.z, yaw: berth.yaw || 0, speed: 0 }, t, calm); set(ferry.group, q); ferry.group.updateMatrixWorld(true); wake.set(sea, () => [q.x, q.z], 0); return q; },
        aboard(mesh) { if (who) who.removeFromParent(); who = mesh; if (mesh) { mesh.position.set(FERRY.bow[0], FERRY.bow[1] + 0.6, FERRY.bow[2]); mesh.rotation.y = 0; ferry.group.add(mesh); } },
        lamp() { v.set(0, FERRY.sheer(1) + 26, FERRY.L - 2).applyMatrix4(ferry.group.matrixWorld); return [v.x, v.y, v.z, 34, GLOW]; },
        end() { wake.end(); ferry.end(); group.removeFromParent(); },
    };
}
