/* ==========================================
   Anchor Board — what is alive out on the path to the lighthouse (Dec 23 2026, QUEUE 355). Eddie: "make it more fun. Make it more immersive". Gulls that circle
   the lighthouse and glide over the boardwalk, a fish that jumps now and then where a student can see it, and two buoys that rock on the swell with a light and a bell.
   Cheap on purpose: the gulls are one draw (their wings beat in the shader), the fish one, the buoys one; nothing here saves, fetches or reads the page.
   makeLife(T, A, o) -> { group, tick(dt, t, P, look) (P on the lighthouse's map; look: the way the view faces), splashes() (for the sound: how many fish came down
   this moment, and where), end() }. o: { calm, water(x, z) (true: open water there), pool(i, x, z, size, color) and two pool slots for the splashes }.
========================================== */
import * as G from "./shape3d.js?v=2";
import { geo } from "./kid3d.js?v=5";
import { flat } from "./hallKit.js?v=4";
import { SEA } from "./pathIsles.js?v=3";
const { rgb, tint, light, dark, mul, lathe, ell, ring, tube, merge, place, turned, WORLD, TAU, clamp } = G;

/** A gull: a body and two wings of two parts each, facing +z. The picture place's u says how far out along a wing a point is (0 on the body), for the beat. */
function gull() {
    const f = flat(), W = rgb("#F4F7FB"), Gy = rgb("#B9C3D9"), D = rgb("#3A4560"), B = rgb("#F2B33D"), q = (a, b, c, d, col, ua, ub) => { f.quad(a, b, c, d, col, { out: [0, 1, 0], uv: { u0: ua, u1: ub, v0: 0, v1: 0 } }); f.quad(a, b, c, d, dark(col, 0.7), { out: [0, -1, 0], uv: { u0: ua, u1: ub, v0: 0, v1: 0 } }); };
    for (const s of [1, -1]) { q([s * 3, 0, 6], [s * 15, 0.6, 4], [s * 15, 0.6, -6], [s * 3, 0, -4], W, 0, 0.5); q([s * 15, 0.6, 4], [s * 30, 1.6, -2], [s * 31, 1.6, -9], [s * 15, 0.6, -6], [Gy, D, D, Gy], 0.5, 1); }
    const g = f.done(); for (let i = 0; i < g.t.length; i += 2) g.t[i] = Math.abs(g.p[(i / 2) * 3]) / 31;
    const body = ell([0, 0, 0], [3.4, 3, 12], (u, v) => tint(Gy, W, v), { nu: 8, nv: 5 }), head = ell([0, 1.6, 11], [2.8, 2.6, 3.4], W, { nu: 7, nv: 5 }), beak = lathe([0, 1.2, 14], [[1, 0], [0, 4]], B, { nu: 5, F: turned(WORLD, [90, 0, 0]) });
    return merge([g, body, head, beak]);
}
/** A fish: a body, a tail and a fin, facing +z. */
const fish = () => merge([ell([0, 0, 0], [3.2, 5.6, 13], (u, v) => tint(rgb("#3D6FAF"), rgb("#DCE6F8"), 1 - v), { nu: 10, nv: 7 }), place(lathe([0, 0, 0], [[0.2, 0], [6, 9]], rgb("#5A8FD0"), { nu: 6, rx: 0.25 }), [0, 0, -11], turned(WORLD, [-90, 0, 0])), ell([0, 4.6, 1], [0.8, 3, 4], rgb("#5A8FD0"), { nu: 5, nv: 4 }), ell([1.8, 1.4, 8], [1, 1, 1], rgb("#0B2150"), { nu: 5, nv: 4 }), ell([-1.8, 1.4, 8], [1, 1, 1], rgb("#0B2150"), { nu: 5, nv: 4 })]);
/** A buoy: a red and white float, a cage on top with a bell, and a lamp. */
const buoy = () => { const R = rgb("#D8492F"), Wt = rgb("#F4F7FB"), Gd = rgb("#F2B33D"), out = [lathe([0, 0, 0], [[0, -16], [20, -14], [24, -4], [22, 4], [16, 10], [8, 14], [0, 15]], (u, v) => (v > 0.42 && v < 0.7 ? Wt : R), { nu: 16 })]; for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4; out.push(tube([[12 * Math.sin(a), 12, 12 * Math.cos(a)], [5 * Math.sin(a), 52, 5 * Math.cos(a)]], 1.2, dark(Wt, 0.8), { nu: 4, nv: 1 })); } out.push(lathe([0, 36, 0], [[7, 0], [6, 6], [3, 11], [0, 12]], Gd, { nu: 10 }), ell([0, 58, 0], [4, 5, 4], light(Gd, 0.5), { nu: 8, nv: 6 }), ring([0, 12, 0], WORLD, 14, 1.4, Gd, { nu: 5, nv: 20 })); return merge(out); };

const SHADE = (T, A, extra = "") => new T.ShaderMaterial({ uniforms: Object.assign({ t: { value: 0 } }, A), side: T.DoubleSide,
    vertexShader: `attribute vec3 color;uniform float t,fogA,fogB;uniform vec3 sunD,sunC,skyC,lowC;varying vec3 c;varying float f;void main(){vec4 P=vec4(position,1.);${extra}vec4 w=modelMatrix*instanceMatrix*P;vec4 e=viewMatrix*w;gl_Position=projectionMatrix*e;vec3 n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);c=color*(mix(lowC,skyC,n.y*.5+.5)*1.1+sunC*max(0.,dot(n,sunD))*.8);f=clamp((-e.z-fogA)/(fogB-fogA),0.,1.);f=f*f*(3.-2.*f);}`,
    fragmentShader: "varying vec3 c;varying float f;uniform vec3 fogC;void main(){gl_FragColor=vec4(mix(c,fogC,f),1.);\n#include <colorspace_fragment>\n}" });

export function makeLife(T, A, o) {
    const group = new T.Group(), ends = [], M = new T.Matrix4(), R = new T.Matrix4(), S = new T.Vector3();
    const inst = (g, m, n) => { const b = geo(T, g), x = new T.InstancedMesh(b, m, n); x.frustumCulled = false; group.add(x); ends.push(() => { b.dispose(); m.dispose(); x.dispose(); }); return x; };
    const put = (x, i, px, py, pz, yaw, pitch, roll, k = 1) => { M.makeRotationY(yaw).multiply(R.makeRotationX(pitch)).multiply(R.makeRotationZ(roll)).scale(S.set(k, k, k)).setPosition(px, py, pz); x.setMatrixAt(i, M); };   // turned the way three.js turns "YXZ"
    // the gulls: a beat when they climb, a long glide, a lean into the turn
    const FLOCK = [[0, 0, 470, 640, 0.16, 0], [0, 0, 380, 560, -0.2, 2.1], [0, 0, 540, 720, 0.13, 4.2], [70, -820, 250, 300, 0.24, 1], [-40, -700, 330, 360, -0.19, 3.3]];
    const gulls = inst(gull(), SHADE(T, A, "float ph=instanceMatrix[3].x*.013+instanceMatrix[3].z*.007;float beat=sin(t*9.+ph*7.)*(.25+.75*smoothstep(.2,.7,sin(t*.37+ph*3.)));P.y+=uv.x*uv.x*beat*16.;P.x*=1.-uv.x*abs(beat)*.08;"), FLOCK.length);
    // the fish, and the two buoys either side of the boardwalk
    const fishM = inst(fish(), SHADE(T, A), 1), BUOYS = [[300, -1000, 0.4], [-170, -620, 2.2]], buoys = inst(buoy(), SHADE(T, A), BUOYS.length);
    const leap = { at: 5 + 4 * Math.random(), k: -1, x: 0, z: 0, yaw: 0, splash: [], fell: 0 };
    let landed = [];
    function tick(dt, t, P, look) {
        const tt = o.calm ? 0 : t;
        FLOCK.forEach(([cx, cz, r, h, w, ph], i) => { const a = ph + tt * w, x = cx + r * Math.sin(a), z = cz + r * Math.cos(a), yaw = a + (w > 0 ? Math.PI / 2 : -Math.PI / 2); put(gulls, i, x, h + 24 * Math.sin(tt * 0.4 + ph), z, yaw, 0, (w > 0 ? -1 : 1) * 0.32, 1.15); });
        gulls.instanceMatrix.needsUpdate = true; gulls.material.uniforms.t.value = tt;
        BUOYS.forEach(([x, z, ph], i) => put(buoys, i, x, SEA + 2 + 3 * Math.sin(tt * 1.1 + ph), z, ph, 0.08 * Math.sin(tt * 0.9 + ph), 0.1 * Math.sin(tt * 1.3 + ph * 2), 1.3)); buoys.instanceMatrix.needsUpdate = true;
        // the fish: now and then, out in front of the student, where there is open water
        landed = [];
        if (!o.calm) {
            if (leap.k < 0) { leap.at -= dt; if (leap.at <= 0) { for (let n = 0; n < 12; n++) { const d = 200 + Math.random() * 260, s = (Math.random() - 0.5) * 1.6, x = P.x + Math.sin(look + s) * d, z = P.z + Math.cos(look + s) * d; if (o.water(x, z)) { Object.assign(leap, { k: 0, x, z, yaw: Math.random() * TAU }); o.pool(0, x, z, 40, [0.5, 0.6, 0.7]); landed.push([x, z, 0.6]); break; } } leap.at = 4 + Math.random() * 6; } }
            else { leap.k += dt / 1.15; const u = Math.min(1, leap.k), go = 70 * u, x = leap.x + Math.sin(leap.yaw) * go, z = leap.z + Math.cos(leap.yaw) * go, y = SEA + 4 * u * (1 - u) * 62 - 6; put(fishM, 0, x, y, z, leap.yaw, -(1 - 2 * u) * 1.1, 0.4 * Math.sin(u * 9), 1.05); if (leap.k >= 1) { leap.k = -1; leap.fell = 0; o.pool(1, x, z, 10, [0.7, 0.8, 0.95]); leap.splash = [x, z]; landed.push([x, z, 1]); } }
            if (leap.splash.length) { leap.fell += dt; const k = leap.fell / 0.9; if (k >= 1) { o.pool(1, 0, 0, 0.01, [0, 0, 0]); o.pool(0, 0, 0, 0.01, [0, 0, 0]); leap.splash = []; } else o.pool(1, leap.splash[0], leap.splash[1], 20 + 70 * k, mul([0.7, 0.8, 0.95], 0.5 * (1 - k))); }
        }
        if (leap.k < 0) put(fishM, 0, 0, -9999, 0, 0, 0, 0, 0.0001); fishM.instanceMatrix.needsUpdate = true;
    }
    return { group, tick, splashes: () => landed, buoys: BUOYS.map(([x, z]) => [x, z]), end() { ends.forEach((f) => f()); } };
}
void clamp;
