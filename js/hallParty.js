/* Confetti: one draw, asleep when there is none. makeParty(T, o) -> { burst([x, y, z], { n, colors, up, wide }), step(dt), busy, end() }. o: { scene, C, calm }.
   Little squares, strips and rings of paper. Each one tumbles, slips sideways on the air like real paper, lies down on the floor and fades. */
import * as G from "./shape3d.js?v=2";
import { STOPS, facing } from "./hallStops.js?v=1";
import { X, Z } from "./hallStops.js?v=1";
const { rgb, clamp } = G, MOST = 90, N = 18, FALL = 400;   // N: numbers kept for each piece

export function makeParty(T, o) {
    const { scene, calm } = o, g = new T.BufferGeometry(), tone = new T.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), kind = new T.InstancedBufferAttribute(new Float32Array(MOST), 1); tone.usage = 35048;
    // one piece: a small sheet with a bend in it, so the light runs across it as it turns
    { const p = [], n = [], u = [], ix = []; for (let j = 0; j < 3; j++) for (const s of [-0.5, 0.5]) { const v = j / 2 - 0.5; p.push(s, 0.32 * (0.25 - 4 * v * v * 0.25), v); n.push(0, 1, v * 0.9); u.push(s + 0.5, j / 2); } for (let j = 0; j < 2; j++) ix.push(j * 2, j * 2 + 2, j * 2 + 3, j * 2, j * 2 + 3, j * 2 + 1); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.setAttribute("tone", tone); g.setAttribute("kind", kind); }
    const m = new T.ShaderMaterial({ transparent: true, side: T.DoubleSide,
        vertexShader: "attribute vec4 tone;attribute float kind;varying vec4 q;varying vec2 p;varying float w;void main(){p=uv*2.-1.;w=kind;vec4 a=instanceMatrix*vec4(position,1.);vec3 n=normalize(mat3(instanceMatrix)*normal),e=normalize(cameraPosition-a.xyz),l=vec3(-.2,.76,.62);float d=dot(n,l)*sign(dot(n,e)),h=abs(dot(n,normalize(l+e)));q=vec4(tone.rgb*(.5+.5*max(d,0.)+.14*max(-d,0.))+vec3(1.,.96,.86)*.5*pow(h,26.),tone.a*smoothstep(12.,34.,distance(a.xyz,cameraPosition)));gl_Position=projectionMatrix*viewMatrix*a;}",
        fragmentShader: "varying vec4 q;varying vec2 p;varying float w;void main(){float a=q.a;if(w>.5){float r=length(p),e=fwidth(r)+.01;a*=(1.-smoothstep(1.-e,1.,r))*smoothstep(.46-e,.46,r);}if(a<.02)discard;gl_FragColor=vec4(q.rgb,a);\n#include <colorspace_fragment>\n}" }); m.forceSinglePass = true;
    const x = new T.InstancedMesh(g, m, MOST), M = x.instanceMatrix.array, D = new Float32Array(MOST * N); x.frustumCulled = false; x.renderOrder = 6; x.instanceMatrix.usage = 35048; x.count = 1; M.fill(0); scene.add(x);
    let live = 0, next = 0, cab = null; x.onAfterRender = () => { if (!live) { x.visible = false; x.count = MOST; } };   // drawn once while empty, so the first burst never waits for the graphics card

    /** One piece, dt seconds later. Paper falls slowly flat and fast on its edge: that is what makes it slip from side to side. */
    function move(i, dt) {
        const k = i * N; let y = D[k + 1]; D[k + 9] += dt;
        if (D[k + 14] > 0) {   // lying on the floor: flatten, slide to a stop, fade
            D[k + 14] += dt; const e = Math.exp(-9 * dt), flat = Math.round(D[k + 6] / Math.PI) * Math.PI; D[k + 6] = flat + (D[k + 6] - flat) * e; D[k + 8] *= e; D[k] += D[k + 3] * dt; D[k + 2] += D[k + 5] * dt; D[k + 3] *= e; D[k + 5] *= e; const left = D[k + 15] - D[k + 14]; if (left <= 0) { D[k + 9] = -1; live--; } return clamp(left / 0.9, 0, 1);
        }
        const a = D[k + 6], ca = Math.cos(a), sa = Math.sin(a), px = -Math.sin(D[k + 7]) * sa, pz = Math.cos(D[k + 7]) * sa, thick = 0.1 + 0.9 * Math.min(1, D[k + 9] / 0.5); let vx = D[k + 3], vy = D[k + 4] - FALL * dt, vz = D[k + 5];
        const f = vx * px + vy * ca + vz * pz, kn = 1 / (1 + (thick * FALL * dt) / D[k + 13]), kt = 1 / (1 + (thick * FALL * dt) / 128); vx = (vx - f * px) * kt + f * kn * px; vy = (vy - f * ca) * kt + f * kn * ca; vz = (vz - f * pz) * kt + f * kn * pz;
        D[k + 6] += D[k + 12] * dt * (0.45 + 0.55 * Math.min(1.6, Math.hypot(vx, vy, vz) / 80)); D[k + 7] += D[k + 16] * dt; let nx = D[k] + vx * dt, nz = D[k + 2] + vz * dt; y += vy * dt;
        if (Math.abs(nx) > X - 6) { nx = clamp(nx, 6 - X, X - 6); vx *= -0.4; } if (Math.abs(nz) > Z - 6) { nz = clamp(nz, 6 - Z, Z - 6); vz *= -0.4; }
        let rest = 0.95 + i * 0.004; if (cab && y < 146) { const dx = nx - cab.x, dz = nz - cab.z, s = cab.b * dx - cab.a * dz, q = cab.a * dx + cab.b * dz; if (Math.abs(s) < cab.w + 3 && q > -36 && q < 38) { if (D[k + 1] >= 142.5 && q < 16) rest = 143; else if (q >= -4) { vx += cab.a * 900 * dt; vz += cab.b * 900 * dt; } else rest = y + 1; } }   // on top of the machine, or off its front
        if (y <= rest) { y = rest; D[k + 14] = 0.001; vx *= 0.35; vz *= 0.35; vy = 0; }
        D[k] = nx; D[k + 1] = y; D[k + 2] = nz; D[k + 3] = vx; D[k + 4] = vy; D[k + 5] = vz; return 1;
    }
    function show(i, a) {   // turn it: round its own long side, which points any way across the floor and leans a little
        const k = i * N, j = i * 16, w = D[k + 10], h = D[k + 11], cf = Math.cos(D[k + 7]), sf = Math.sin(D[k + 7]), ca = Math.cos(D[k + 6]), sa = Math.sin(D[k + 6]), cl = Math.cos(D[k + 8]), sl = Math.sin(D[k + 8]), ux = -sf * sa, uy = ca, uz = cf * sa;
        M[j] = (cf * cl + ux * sl) * w; M[j + 1] = uy * sl * w; M[j + 2] = (sf * cl + uz * sl) * w; M[j + 4] = (ux * cl - cf * sl) * w; M[j + 5] = uy * cl * w; M[j + 6] = (uz * cl - sf * sl) * w; M[j + 8] = -sf * ca * h; M[j + 9] = -sa * h; M[j + 10] = cf * ca * h; M[j + 12] = D[k]; M[j + 13] = D[k + 1]; M[j + 14] = D[k + 2]; M[j + 15] = 1; tone.array[i * 4 + 3] = a;
    }
    const done = () => { x.instanceMatrix.needsUpdate = tone.needsUpdate = true; };
    return {
        burst(at, { n = 80, colors, up = 200, wide = 150 } = {}) {
            if (calm) return; const list = colors && colors.length ? colors : [rgb("#F2B33D"), rgb("#B9D3EE"), [1, 1, 1]], R = Math.random; cab = null; let ax = 0, az = 0; const lift = at[1] < 110 ? 1.7 : 1;   // from low down it goes up higher, so it opens where you are looking
            for (const s of STOPS) if ((s.kind === "cab" || s.kind === "duel") && Math.hypot(s.x - at[0], s.z - at[2]) < 40) { const [a, b] = facing(s.yaw); cab = { x: s.x, z: s.z, a, b, w: (s.wide || 64) / 2 }; ax = a; az = b; }
            for (let c = Math.min(Math.round(n * 1.25), MOST); c > 0; c--) {
                const i = next, k = i * N; next = (next + 1) % MOST; if (!(D[k + 9] >= 0 && D[k + 10])) live++;
                const t = R() * Math.PI * 2, r = Math.sqrt(R()), go = 0.62 + 0.75 * R(), out = wide * (0.25 + 0.95 * r) * go, ring = R() < 0.24, big = 1.02 + 0.55 * R(), q = list[(c + (R() < 0.3 ? 1 : 0)) % list.length];
                D[k] = at[0] + Math.cos(t) * r * 7; D[k + 1] = at[1] + R() * 5; D[k + 2] = at[2] + Math.sin(t) * r * 7; D[k + 3] = Math.cos(t) * out + ax * wide * 0.45; D[k + 4] = up * lift * go * (0.95 - 0.55 * r); D[k + 5] = Math.sin(t) * out + az * wide * 0.45;
                D[k + 6] = R() * 6.28; D[k + 7] = R() * 6.28; D[k + 8] = (R() - 0.5) * 0.9; D[k + 9] = 0; D[k + 10] = (ring ? 4.4 : R() < 0.35 ? 1.9 : 3.3) * big; D[k + 11] = (ring ? 4.4 : D[k + 10] < 2.6 ? 7.4 : 4.6) * big; D[k + 12] = (R() < 0.5 ? -1 : 1) * (5.5 + 8 * R()); D[k + 13] = 27 + 20 * R(); D[k + 14] = 0; D[k + 15] = 2 + 1.3 * R(); D[k + 16] = (R() - 0.5) * 2.4;
                tone.array[i * 4] = q[0]; tone.array[i * 4 + 1] = q[1]; tone.array[i * 4 + 2] = q[2]; kind.array[i] = ring ? 1 : 0; show(i, 1);
            }
            kind.needsUpdate = true; x.count = MOST; x.visible = true; done();
        },
        step(dt) { if (!live) return; const c = Math.max(1, Math.ceil(dt / 0.02)), h = dt / c; for (let i = 0; i < MOST; i++) { if (!(D[i * N + 9] >= 0 && D[i * N + 10])) continue; let a = 1; for (let j = 0; j < c && D[i * N + 9] >= 0; j++) a = move(i, h); if (D[i * N + 9] < 0) { D[i * N + 10] = 0; M.fill(0, i * 16, i * 16 + 16); } else show(i, a); } done(); if (!live) { x.visible = false; cab = null; } },
        get busy() { return live > 0; }, end() { scene.remove(x); g.dispose(); m.dispose(); x.dispose && x.dispose(); },
    };
}
