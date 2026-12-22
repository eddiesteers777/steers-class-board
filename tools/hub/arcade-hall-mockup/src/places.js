/* The place around the machines: three looks (night hall, rooftop, pier at sunset), their sky, walls and ceiling.
   makePlaces(T, o) -> { build(look), tick(t), look, end() }. The lights are in rig.js. o: { scene, ren, C (colors), mats, paint (the picture-sheet
   material), posterRects, tiles (the floor, .x is its mesh), under, mirrorAll(meshes, own), calm, tier() }.
   How it is lit: there are only a few real lights, so shade() paints the rest onto the points once, when a look is built: darker where
   walls meet, and a warm wash round every lamp, sign and light strip. Nothing here is worked out again while you walk. */
import * as G from "@repo/shape3d.js";
import { geo } from "@repo/kid3d.js";
import { flat, halos } from "./kit.js";
import { STOPS } from "./stations.js";
import { X, Z, TOP, EYE } from "./size.js";
const { rgb, tint, light, dark, ell, tube, lathe, ring, place, turned, WORLD, mul, merge, D2R, TAU, mixN, clamp, smooth, sub, dot, cross } = G;

/* ---------- small helpers ---------- */
/** A flat sheet cut into nu x nv pieces so light can fall across it. a: a corner, b: along, d: up, out: the way it faces. */
const grid = (a, b, d, nu, nv, col, out) => { const e = sub(b, a), f = sub(d, a); return G.surf(nu, nv, (u, v) => [a[0] + e[0] * u + f[0] * v, a[1] + e[1] * u + f[1] * v, a[2] + e[2] * u + f[2] * v], col, { round: false, flip: dot(cross(e, f), out) < 0 }); };
/** The same numbers every time: a tidy kind of chance. */
const dice = (seed) => { let r = seed; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
/** Where the sun and the moon are: how far right of straight ahead, how high (degrees) -> a direction. */
const toward = (az, el) => [Math.sin(az * D2R) * Math.cos(el * D2R), Math.sin(el * D2R), -Math.cos(az * D2R) * Math.cos(el * D2R)];
/** Paint light onto a shape. walls: [axis, place, how dark, how far] corners to darken. lamps: { a, b (a line of light) or o, R (a ring), c, r (reach), k }. */
function shade(g, walls, lamps, gain = 1) {
    const L = lamps.map((l) => { const e = l.b ? sub(l.b, l.a) : null; return { a: l.a || l.o, e, ee: e ? dot(e, e) : 0, R: l.R || 0, c: mul(l.c, l.k * gain), rr: l.r * l.r, far: l.r * l.r * 30 }; });
    for (let i = 0; i < g.p.length; i += 3) {
        const x = g.p[i], y = g.p[i + 1], z = g.p[i + 2], n = [g.n[i], g.n[i + 1], g.n[i + 2]], q = [x, y, z], w = [0, 0, 0]; let ao = 1;
        for (const [ax, at, s, far] of walls) ao *= 1 - s * (1 - Math.abs(n[ax])) * Math.exp(-Math.abs(q[ax] - at) / far);
        for (const l of L) {
            let a = l.a[0], b = l.a[1], c = l.a[2]; if (l.e) { const u = clamp(((x - a) * l.e[0] + (y - b) * l.e[1] + (z - c) * l.e[2]) / l.ee, 0, 1); a += l.e[0] * u; b += l.e[1] * u; c += l.e[2] * u; } else if (l.R) { const h = Math.hypot(x - a, z - c) || 1; a += ((x - a) / h) * l.R; c += ((z - c) / h) * l.R; }
            a -= x; b -= y; c -= z; const d2 = a * a + b * b + c * c; if (d2 > l.far) continue; const d = Math.sqrt(d2) || 1, f = Math.max(0, ((a * n[0] + b * n[1] + c * n[2]) / d) * 0.72 + 0.28) / (1 + d2 / l.rr); w[0] += l.c[0] * f; w[1] += l.c[1] * f; w[2] += l.c[2] * f;
        }
        for (let k = 0; k < 3; k++) g.c[i + k] = g.c[i + k] * ao * (1 + w[k] * 1.6) + w[k] * 0.16;
    }
    return g;
}

/* ---------- a small picture of clouds that repeats without a seam: the skies, the sea and the moon all read it ---------- */
function cloudy(T) {
    const S = 256, d = new Uint8Array(S * S * 4), layer = (seed, first, times) => {
        const out = new Float32Array(S * S), I = new Uint16Array(S), K = new Uint16Array(S), U = new Float32Array(S); let amp = 1, sum = 0;
        for (let o = 0, P = first; o < times; o++, P *= 2) {
            const v = Float32Array.from({ length: P * P }, dice(seed + o * 77)); for (let x = 0; x < S; x++) { const f = (x / S) * P; I[x] = Math.floor(f); K[x] = (I[x] + 1) % P; U[x] = smooth(f - I[x]); }
            for (let y = 0; y < S; y++) { const a = I[y] * P, b = K[y] * P, ty = U[y]; for (let x = 0, q = y * S; x < S; x++, q++) { const i = I[x], k = K[x], tx = U[x], lo = v[a + i] + (v[a + k] - v[a + i]) * tx, hi = v[b + i] + (v[b + k] - v[b + i]) * tx; out[q] += amp * (lo + (hi - lo) * ty); } } sum += amp; amp *= 0.52;
        }
        return out.map((q) => q / sum);
    };
    const a = layer(91, 4, 6), b = layer(407, 8, 5); for (let i = 0; i < S * S; i++) { d[i * 4] = clamp((a[i] - 0.2) / 0.6, 0, 1) * 255; d[i * 4 + 1] = clamp((b[i] - 0.2) / 0.6, 0, 1) * 255; d[i * 4 + 2] = Math.pow(1 - Math.abs(2 * b[i] - 1), 5) * 255; d[i * 4 + 3] = 255; }
    const t = new T.DataTexture(d, S, S); t.wrapS = t.wrapT = 1000; t.magFilter = T.LinearFilter; t.minFilter = 1008; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const V3 = (c) => "vec3(" + c.map((x) => x.toFixed(4)).join(",") + ")", HEX = (h) => V3(rgb(h));
const HEAD = "varying vec3 w;uniform float t;uniform sampler2D N;uniform vec3 s;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}\n", TAIL = "\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(h(gl_FragCoord.xy)-.5)/170.;\n}";
/** Stars in a net of cells that closes up all the way round: no seam behind you. */
const STARS = "float stars(vec3 r){float ce=sqrt(max(.05,1.-r.y*r.y));vec2 g=vec2((atan(r.x,-r.z)/6.28319+.5)*230.,r.y*46.),i=floor(g),f=fract(g)-.5;i.x=mod(i.x,230.);float q=h(i),big=step(.955,q);vec2 o=(vec2(h(i+7.),h(i+3.))-.5)*.7;float d=length((f-o)*vec2(1.56*ce,1.25));return step(1.-.36*ce,q)*smoothstep(.075+.05*big,.02,d)*(.35+.65*big+.35*q*q)*(.8+.2*sin(t*(1.+q*2.)+q*40.));}\n";
const NIGHT = (C, R) => HEAD + STARS + `void main(){vec3 r=normalize(w-cameraPosition);float e=abs(r.y);vec3 a=${V3(C.nv)},b=${V3(C.bl)};
vec3 k=mix(b*1.1,mix(a,b,.42),smoothstep(0.,.2,e));k=mix(k,a*.9,smoothstep(.12,.42,e));k=mix(k,a*.4,smoothstep(.36,.8,e));k+=${HEX("#F2A35B")}*.2*exp(-e*13.)+${HEX("#5B6FE0")}*.1*exp(-e*5.);
vec2 q=r.xz/(e+.17);float n1=texture2D(N,q*.05+vec2(t*.0009,.1)).r,n2=texture2D(N,q*vec2(.13,.17)-vec2(t*.0013,0.)).g,c=smoothstep(.46,.86,n1*.62+n2*.38)*smoothstep(.04,.2,e);
float band=exp(-pow(dot(r,vec3(.52,.36,.775))*3.4,2.));k+=(${HEX("#7F9CF0")}*.05+${HEX("#C79BE8")}*.045*n2)*band*(.3+n1);
k+=stars(r)*(1.-c)*smoothstep(.05,.2,e)*vec3(.92,.95,1.);k=mix(k,mix(b*.62,a*1.5,smoothstep(.05,.5,e)),c*.5);
vec3 z=r-s;float m=length(z)/${R};k+=vec3(.62,.75,1.)*(.2*exp(-m*.95)+.09*exp(-m*.26))*(.75+.5*c);
if(m<1.03){vec3 rt=normalize(cross(s,vec3(0.,1.,0.)));vec2 u=vec2(dot(z,rt),dot(z,cross(rt,s)))/${R};float g=texture2D(N,u*.16+.31).r,p=texture2D(N,u*.42+.1).g;vec3 o=mix(vec3(1.,.985,.95),vec3(.5,.58,.74),smoothstep(.42,.72,g)*.62+.16*smoothstep(.5,.7,p))*(1.02-.3*m*m);k=mix(k,o,smoothstep(1.02,.97,m)*(1.-.22*c));}
gl_FragColor=vec4(k,1.);` + TAIL;
/* The sunset sky and the sea under it are one picture, so there is no edge where they meet: the water is worked out from the way you
   look, all the way to the horizon. */
const DUSK = HEAD + STARS + `
vec3 air(float e,float a){vec3 H=mix(${HEX("#B98BB4")},${HEX("#FFB45E")},a*a),M=mix(${HEX("#8C6CAE")},${HEX("#EE7A5C")},a),V=mix(${HEX("#474A92")},${HEX("#8A4583")},a);vec3 k=mix(H,M,smoothstep(0.,.15,e));k=mix(k,V,smoothstep(.09,.34,e));return mix(k,${HEX("#1C2358")},smoothstep(.26,.78,e));}
void main(){vec3 r=normalize(w-cameraPosition);vec2 q=normalize(r.xz+1e-5),sq=normalize(s.xz);float az=dot(q,sq),a=smoothstep(-.35,1.,az);vec3 k;
float shore=(.006+.034*pow(texture2D(N,q*.31+.2).r,1.6))*(1.-smoothstep(.55,.9,az));vec3 hill=mix(${HEX("#4A3F78")},${HEX("#8A4F78")},a)*.8;
if(r.y>0.){float e=r.y,mu=max(0.,dot(r,s));k=air(e,a);
k+=stars(r)*smoothstep(.3,.62,e)*(1.-a*.7)*.8;
k+=${HEX("#FF9A4C")}*(.42*pow(mu,70.)+.15*pow(mu,9.));float m=length(r-s)/.043;
vec2 p=r.xz/(e+.13);p=vec2(dot(p,vec2(-sq.y,sq.x)),dot(p,sq));vec2 u=p*vec2(.045,.115)+vec2(t*.0012,0.);float c1=texture2D(N,u).r,c2=texture2D(N,u*2.7+.37).g,c=c1*.68+c2*.32,c3=texture2D(N,u+vec2(0.,.022)).r*.68+c2*.32;
float cov=smoothstep(.5,.72,c)*smoothstep(.02,.12,e)*smoothstep(.95,.45,e),lit=clamp((c-c3)*5.+.42,0.,1.);vec3 cd=mix(${HEX("#43397A")},${HEX("#6E3A6E")},a),cl=mix(${HEX("#D08BB2")},${HEX("#FFA868")},a);k=mix(k,mix(cd,cl,lit*(.3+.7*smoothstep(.95,.5,c))),cov*.86);
float bar=texture2D(N,vec2(q.x*.42+q.y*.23+t*.0006,e*3.6)).r*.75+texture2D(N,vec2(q.x*1.9-q.y*.7,e*11.)).g*.25,b2=smoothstep(.53,.68,bar)*smoothstep(.012,.04,e)*smoothstep(.27,.13,e);k=mix(k,mix(cd*1.05,cl,smoothstep(.72,.55,bar)*.85),b2*.8);
k=mix(k,air(0.,a),.4*exp(-e*42.));k+=${HEX("#FFB866")}*.42*exp(-max(0.,m-1.)*1.5)*(1.-.5*b2);k=mix(k,mix(${HEX("#FF7A2E")},vec3(1.,.83,.36),smoothstep(-1.05,.35,(r.y-s.y)/.043)),smoothstep(1.03,.965,m)*(1.-.6*smoothstep(.62,1.,b2)));
k=mix(k,mix(hill,air(0.,a),.2),smoothstep(shore,shore-.0022,e));
}else{float up=cameraPosition.y+44.,d=up/max(1e-4,-r.y);vec2 p=cameraPosition.xz+r.xz*d;float near=exp(-d*.0011);
vec2 g1=texture2D(N,p*.0021+vec2(t*.004,t*.0028)).rg,g2=texture2D(N,p*vec2(.0083,.0107)-vec2(t*.006,-t*.004)).rg;float n=(g1.x+g2.y)-1.,rip=(g2.x-.5)*near;
float e=clamp(-r.y+n*.16*near+.02,0.,1.),fr=mix(.3,1.,pow(1.+r.y,7.));k=mix(${HEX("#16244F")},air(e,a)*vec3(.62,.58,.74),fr*.88);k*=1.+rip*.55;
float gl=smoothstep(.44,.72,g1.y*.4+g2.x*.6),ax=acos(clamp(az,-1.,1.)),path=exp(-pow(ax/(.055+.13*near),2.));k+=${HEX("#FFB45C")}*path*(.24+1.5*gl*mix(1.,.55,near))*(1.-.35*near);float cr=texture2D(N,p*vec2(.0046,.0088)+vec2(t*.0045,-t*.003)).b*texture2D(N,p*vec2(.0071,.0061)-vec2(t*.003,t*.0052)).b;k+=air(.12,a)*smoothstep(.12,.75,cr)*.34*near;
k=mix(k,mix(hill,air(0.,a),.45),(1.-smoothstep(0.,shore*.7+.0005,-r.y))*step(.004,shore)*.75);k=mix(k,air(0.,a),.42*exp(r.y*110.));}
gl_FragColor=vec4(k,1.);` + TAIL;

/* ---------- a strip of city, painted once, that joins up with itself ---------- */
function skyline(T, C, far, seed) {
    const W = 2048, H = 512, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), rnd = dice(seed), css = (v, a = 1) => "rgba(" + v.map((x) => Math.round(255 * Math.pow(clamp(x, 0, 1), 1 / 2.2))).join(",") + "," + a + ")";
    const wall = far ? tint(C.nv, C.bl, 0.72) : tint(C.nv, C.bl, 0.16), low = far ? tint(C.bl, rgb("#8B6A8E"), 0.24) : tint(C.nv, C.bl, 0.8), glows = ["#F2B33D", "#7FC4FF", "#FF7FB0", "#3FD6C8", "#A98BFF"], line = far ? 277 : 327;   // line: how high the horizon is on the picture
    const tower = (x, w, h, k) => {
        const y = H - h, a = g.createLinearGradient(0, y, 0, H - line + 150), tone = mul(wall, 0.72 + k[0] * 0.6); a.addColorStop(0, css(tone)); a.addColorStop(1, css(low)); g.fillStyle = a;
        const step = k[1] > 0.55 && w > 70 ? 14 + k[2] * 22 : 0; g.fillRect(x, y + step, w, h); if (step) g.fillRect(x + w * 0.16, y, w * 0.68, step + 2);
        g.fillStyle = css(C.nv, far ? 0.16 : 0.34); g.fillRect(x + w * 0.74, y + step, w * 0.26, h);   // the side away from the moon
        g.fillStyle = css(C.lt, far ? 0.16 : 0.3); g.fillRect(x, y + step, 1.6, h); g.fillRect(step ? x + w * 0.16 : x, y, step ? w * 0.68 : w, 1.8);
        const top = k[3]; g.fillStyle = css(tone);
        if (top > 0.8) { g.fillRect(x + w / 2 - 1.4, y - 46, 2.8, 46); g.fillRect(x + w / 2 - 5, y - 18, 10, 18); g.fillStyle = "#FF6B5E"; g.beginPath(); g.arc(x + w / 2, y - 47, far ? 2.2 : 3, 0, TAU); g.fill(); }
        else if (top > 0.62) { g.beginPath(); g.moveTo(x + w * 0.16, y + 1); g.lineTo(x + w * 0.5, y - 24); g.lineTo(x + w * 0.84, y + 1); g.fill(); }
        else if (top > 0.46) { g.fillRect(x + w * 0.2, y - 9, w * 0.24, 10); g.fillRect(x + w * 0.56, y - 15, 3, 16); }
        else if (top > 0.36 && !far) { g.fillStyle = glows[Math.floor(k[4] * 5)]; g.globalAlpha = 0.8; g.fillRect(step ? x + w * 0.16 : x, y + 3, step ? w * 0.68 : w, 2.4); g.globalAlpha = 1; }
        const kind = Math.floor(k[2] * 3), sx = (far ? 8 : 12) + kind * 2, sy = far ? 11 : 16, ww = kind === 1 ? sx - 2 : far ? 3.4 : 5.4, wh = kind === 2 ? sy - 4 : far ? 4.6 : 7.4, r2 = dice(1 + Math.floor(k[4] * 1e6));
        for (let yy = y + step + 9; yy < H - 60; yy += sy) { const lit = r2(); for (let xx = x + 6; xx < x + w - ww - 4; xx += sx) { const q = r2(), b = r2(); if (q > 0.16 + 0.42 * lit * lit) continue; g.globalAlpha = (far ? 0.34 : 0.7) * (0.35 + 0.65 * b) * (xx > x + w * 0.74 ? 0.55 : 1); g.fillStyle = q < 0.035 ? css(C.lt) : b > 0.7 ? "#FFE3A8" : css(C.am); g.fillRect(xx, yy, ww, wh); } }
        g.globalAlpha = 1;
    };
    for (let x = 0; x < W;) {
        const hill = 0.5 + 0.5 * Math.sin((x / W) * TAU * 2 + seed), w = Math.min(W - x, 44 + rnd() * (far ? 58 : 84)), h = line + (far ? 14 : -26) + (0.25 + 0.75 * hill) * rnd() * (far ? 175 : 120) + (rnd() > (far ? 0.86 : 0.9) ? 46 : 0), k = [rnd(), rnd(), rnd(), rnd(), rnd()];
        tower(x, w + 1, Math.min(h, H - 52), k); x += w + (rnd() > 0.7 ? rnd() * (far ? 5 : 26) : 0);
    }
    const a = g.createLinearGradient(0, H - line, 0, H); a.addColorStop(0, css(low, 0)); a.addColorStop(1, css(mul(low, 0.9), far ? 0.95 : 0.9)); g.globalCompositeOperation = "source-atop"; g.fillStyle = a; g.fillRect(0, H - line, W, line);   // mist between the streets
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.wrapS = 1000;
    const R = far ? 1150 : 760, y0 = far ? -200 : -170, tall = far ? 543 : 413, q = geo(T, G.surf(64, 1, (u, v) => [R * Math.sin(u * TAU), y0 + v * tall, -R * Math.cos(u * TAU)], [1, 1, 1], { round: false, flip: false })), uv = q.attributes.uv.array; for (let i = 0; i < uv.length; i += 2) uv[i] = uv[i] * 3 + (far ? 0.12 : 0.4);
    const m = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), x = new T.Mesh(q, m); x.frustumCulled = false; x.renderOrder = far ? -4 : -3; return { x, end() { q.dispose(); m.dispose(); t.dispose(); } };
}

export function makePlaces(T, o) {
    const { scene, ren, C, mats, paint, posterRects, tiles, under, mirrorAll, calm } = o, CABS = STOPS.filter((s) => s.kind === "cab"), ALL = STOPS.filter((s) => s.kind === "cab" || s.kind === "duel"), ME = STOPS.find((s) => s.id === "me");
    const navy = tint(C.nv, C.bl, 0.35), steel = tint(C.bl, C.lt, 0.35), warm = light(C.am, 0.3), SIGN = [-134, 234];   // SIGN: the middle of the two big neon signs (z, y)
    let shell = null, noise = null;
    /** The whole sky (and the sea): a ball round everything, colored by which way you look. */
    function dome(frag, s) { const g = geo(T, G.surf(32, 16, (u, v) => { const a = u * TAU, e = (v - 0.5) * Math.PI; return [1500 * Math.sin(a) * Math.cos(e), EYE + 1500 * Math.sin(e), -1500 * Math.cos(a) * Math.cos(e)]; }, [1, 1, 1], { round: false, flip: false })), m = new T.ShaderMaterial({ depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 }, N: { value: (noise = noise || cloudy(T)) }, s: { value: new T.Vector3(...s) } }, vertexShader: "varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: frag }), x = new T.Mesh(g, m); x.frustumCulled = false; x.renderOrder = -5; return { x, tick(t) { m.uniforms.t.value = t; }, end() { g.dispose(); m.dispose(); } }; }

    function build(look) {
        if (shell) shell.end(); const by = {}, own = [], bulbs = [], lamps = [], art = [], put = (k, g) => (by[k] = by[k] || []).push(g), hold = (p) => { scene.add(p.x); own.push(() => { scene.remove(p.x); p.end(); }); return p; }, bar = (a, b, r, c, k = "glow", nu = 6, caps = false) => put(k, tube([a, b], r, c, { nu, nv: 1, caps }));
        const box = (k, x0, y0, z0, x1, y1, z1, col) => { const f = flat(); f.box(Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1), col); put(k, f.done()); };
        const kit = { look, put, bar, box, lamps, bulbs, art }, sky = hold(dome(look === "pier" ? DUSK : NIGHT(C, look === "roof" ? "0.046" : "0.031"), look === "pier" ? toward(-15.5, 6.6) : look === "roof" ? toward(15.6, 14.4) : toward(13.5, 7.9)));
        if (look !== "pier") { hold(skyline(T, C, 1, 77)); hold(skyline(T, C, 0, 1234)); }
        const walls = look === "hall" ? hall(kit) : look === "roof" ? roof(kit) : pier(kit);
        const meshes = [], twins = []; Object.keys(by).forEach((k) => {
            const s = merge(by[k]); if (k !== "glow") shade(s, walls, lamps, look === "hall" ? 2.8 : 1.5); const g = geo(T, s), m = new T.Mesh(g, mats(k === "base" ? "cloth" : k)); m.receiveShadow = k !== "glow"; m.castShadow = look !== "hall" && k !== "glow" && k !== "base"; m.frustumCulled = false; scene.add(m); meshes.push(m); if (k !== "base" && (look !== "hall" || k !== "metal")) twins.push(m); own.push(() => { scene.remove(m); g.dispose(); });
        });
        if (art.length) { const g = geo(T, merge(art)), m = new T.Mesh(g, paint); m.frustumCulled = false; scene.add(m); twins.push(m); own.push(() => { scene.remove(m); g.dispose(); }); }
        const hl = hold(halos(Math.max(1, bulbs.length))); bulbs.forEach((b, i) => hl.put(i, ...b)); hl.done();
        const open = look === "pier"; tiles.x.visible = !open; under.visible = !open && o.tier() === 0;
        ren.shadowMap.needsUpdate = true; if (!open) mirrorAll(twins, own); scene.children.forEach((q) => { if (q.scale.y === -1) q.visible = !open && o.tier() === 0; });   // the deck is wood: nothing shines in it, so nothing is drawn twice
        shell = { look, tick(ts) { sky.tick(calm ? 3 : ts); }, end() { own.forEach((f) => f()); } };
    }

    /** A dish lamp over a machine. */
    function dish({ put, bulbs, lamps }, x, y, z, c, metal, k = 1) {
        put("metal", lathe([x, y, z], [[15.4, 0], [16.2, 1], [14.6, 8], [12.6, 16], [11, 21], [4, 23.4]], (u, v) => tint(metal, C.lt, v < 0.3 ? 0.3 : 0.06), { nu: 14 })); put("glow", lathe([x, y, z], [[0, -1.6], [9, -0.9], [14.9, 1.4]], (u, v) => light(c, 0.62 - 0.3 * v), { nu: 14 }));
        bulbs.push([x, y - 3, z, 86, mul(c, 0.3 * k)]); lamps.push({ a: [x, y - 4, z], c, r: 46, k: 0.5 * k });
    }

    /** The round plate behind the neon logo, over the stats case. */
    const plate = (put) => put("cloth", lathe([0, 224, Z + 1], [[0, 5], [39, 5], [41, 3], [41, -1], [0, -1]], (u, v) => (v < 0.3 ? dark(C.nv, 0.6) : navy), { nu: 32, F: [[1, 0, 0], [0, 0, -1], [0, 1, 0]] }));

    /* ---------- the night hall ---------- */
    function hall({ put, bar, box, lamps, bulbs, art }) {
        const RIB = [-384, -248, -112, 24, 160, 296, 432], back = dark(C.nv, 0.5), face = tint(C.nv, C.bl, 0.3), trim = tint(C.nv, C.bl, 0.62), rnd = dice(5);
        /** One wall made of parts. M(u, y, d): u along it, y up, d out into the room. ribs: where the pillars stand. free(u): is this stretch below the light line plain wall? cut: leave the light line out this far each side of the middle, for the logo. */
        const wall = (M, u0, u1, ribs, free = () => true, cut = 0) => {
            const O = M(0, 0, 0), out = sub(M(0, 0, 1), O), along = sub(M(1, 0, 0), O), UP = [0, 1, 0], f = flat();
            const sheet = (a, b, y0, y1, d, nu, nv, c) => put("cloth", grid(M(a, y0, d), M(b, y0, d), M(a, y1, d), nu, nv, c, out));
            const slab = (a, b, y0, y1, d, c, n = 1, nv = 1, sides = true) => { sheet(a, b, y0, y1, d, n, nv, c); put("cloth", grid(M(a, y1, 0), M(b, y1, 0), M(a, y1, d), n, 1, light(c, 0.05), UP)); if (y0 > 1) put("cloth", grid(M(a, y0, 0), M(b, y0, 0), M(a, y0, d), n, 1, dark(c, 0.6), [0, -1, 0])); if (sides) { put("cloth", grid(M(a, y0, 0), M(a, y0, d), M(a, y1, 0), 1, nv, dark(c, 0.8), mul(along, -1))); put("cloth", grid(M(b, y0, 0), M(b, y0, d), M(b, y1, 0), 1, nv, dark(c, 0.8), along)); } };
            const panel = (a, b, y0, y1, nu, nv) => { const d = 2.8, q = 2.6, c = mul(face, 0.86 + 0.28 * rnd()), hi = mul(c, 1.05), lo = dark(c, 0.45); sheet(a + q, b - q, y0 + q, y1 - q, d, nu, nv, c); f.quad(M(a, y0, 0.6), M(b, y0, 0.6), M(b - q, y0 + q, d), M(a + q, y0 + q, d), lo, { out }); f.quad(M(a, y1, 0.6), M(b, y1, 0.6), M(b - q, y1 - q, d), M(a + q, y1 - q, d), hi, { out }); f.quad(M(a, y0, 0.6), M(a, y1, 0.6), M(a + q, y1 - q, d), M(a + q, y0 + q, d), hi, { out }); f.quad(M(b, y0, 0.6), M(b, y1, 0.6), M(b - q, y1 - q, d), M(b - q, y0 + q, d), lo, { out }); };
            const L = u1 - u0, n = Math.round(L / 60); sheet(u0, u1, 0, TOP, 0, n, 7, back); slab(u0, u1, 0, 13, 5, trim, n, 1, false); for (const [a, b] of cut ? [[u0, -cut], [cut, u1]] : [[u0, u1]]) { for (const y of [197, 208.6]) slab(a, b, y, y + 3, 8, trim, cut ? n >> 1 : n, 1, cut > 0); bar(M(a, 204.3, 3.4), M(b, 204.3, 3.4), 1.7, C.am); lamps.push({ a: M(a, 204, 9), b: M(b, 204, 9), c: C.am, r: 15, k: 0.55 }); } slab(u0, u1, 283, 287, 13, trim, n, 1, false);
            bar(M(u0, 14.2, 4.4), M(u1, 14.2, 4.4), 0.9, mul(C.lt, 0.85)); bar(M(u0, 285, 13.4), M(u1, 285, 13.4), 0.7, mul(C.lt, 0.8));
            lamps.push({ a: M(u0, 15, 6), b: M(u1, 15, 6), c: C.lt, r: 13, k: 0.5 }, { a: M(u0, 291, 10), b: M(u1, 291, 10), c: tint(C.lt, C.bl, 0.35), r: 26, k: 1.1 });
            for (const r of ribs) { slab(r - 6, r + 6, 0, 283, 9, face, 1, 7); slab(r - 8, r + 8, 0, 17, 11, trim); slab(r - 8.5, r + 8.5, 270, 283, 12, trim); bar(M(r, 72, 9), M(r, 190, 9), 0.55, tint(C.bl, C.lt, 0.3), "glow", 4); }
            const ends = [u0 + 2, ...ribs, u1 - 2]; for (let i = 0; i + 1 < ends.length; i++) {
                const a = ends[i] + (i ? 7 : 0), b = ends[i + 1] - (i + 2 < ends.length ? 7 : 0), w = b - a, m = (a + b) / 2; if (w < 14) continue; if (!free(m)) panel(a, b, 172, 194, 4, 1); panel(a, b, 214, 281, Math.max(2, Math.round(w / 22)), 4); if (!free(m)) continue;
                slab(a, b, 60, 64.5, 6, trim, Math.max(1, Math.round(w / 40)), 1, false); const N = Math.floor(w / 9.2); for (let k = 0; k < N; k++) { const u = a + ((k + 0.5) * w) / N, c0 = tint(back, face, 0.35), c1 = tint(face, trim, 0.5), four = [c0, c0, c1, c1]; f.quad(M(u - 2.3, 17, 3.8), M(u + 2.3, 17, 3.8), M(u + 2.3, 60, 3.8), M(u - 2.3, 60, 3.8), four, { out }); for (const s of [1, -1]) f.quad(M(u + s * 2.3, 17, 0), M(u + s * 2.3, 17, 3.8), M(u + s * 2.3, 60, 3.8), M(u + s * 2.3, 60, 0), four.map((q) => dark(q, 0.6)), { out: mul(along, s) }); }
                const P = w > 80 ? 2 : 1; for (let k = 0; k < P; k++) panel(a + (k * w) / P + (k ? 1 : 0), a + ((k + 1) * w) / P - (k < P - 1 ? 1 : 0), 67, 194, 3, 4);
            }
            put("cloth", f.done());
        };
        for (const s of [1, -1]) wall((u, y, d) => [s * (X - d), y, u], -Z, Z, RIB);
        wall((u, y, d) => [u, y, Z - d], -X, X, [-232, -92, 92, 232], (m) => m < 92 || m > 232, 39); plate(put);
        // the way in: double doors with round windows
        { const f = flat(), D0 = 162, edge = tint(C.bl, C.lt, 0.22); for (const s of [1, -1]) { f.box(Math.min(D0 + s * 53, D0 + s * 60), 0, Z - 8, Math.max(D0 + s * 53, D0 + s * 60), 162, Z, [dark(edge, 0.6), edge]); f.box(Math.min(D0 + s, D0 + s * 53), 1, Z - 4.6, Math.max(D0 + s, D0 + s * 53), 155, Z - 1, [dark(C.bl, 0.36), dark(C.bl, 0.95)]); f.box(Math.min(D0 + s * 8, D0 + s * 46), 80, Z - 5.4, Math.max(D0 + s * 8, D0 + s * 46), 81.6, Z - 4.4, C.am); f.box(Math.min(D0 + s * 5, D0 + s * 49), 6, Z - 5.4, Math.max(D0 + s * 5, D0 + s * 49), 26, Z - 4, [dark(steel, 0.5), steel]); put("metal", tube([[D0 + s * 6, 52, Z - 5], [D0 + s * 6, 54, Z - 9], [D0 + s * 6, 70, Z - 9.4], [D0 + s * 6, 92, Z - 9.4], [D0 + s * 6, 108, Z - 9], [D0 + s * 6, 110, Z - 5]], 1.5, light(steel, 0.35), { nu: 6, nv: 12, caps: false })); const c = [D0 + s * 27, 114, Z - 4.8], R = [[1, 0, 0], [0, 0, 1], [0, -1, 0]]; put("metal", ring(c, R, 16, 2, light(steel, 0.2), { nu: 5, nv: 18 })); put("glow", lathe(c, [[15.4, 0], [8, 0], [0, 0]], (u, v, q) => tint(tint(C.nv, C.bl, 0.5), mul(C.lt, 0.62), smooth((q[1] - 104) / 26 + (q[0] - c[0]) / 60)), { nu: 24, F: [[1, 0, 0], [0, 0, 1], [0, 1, 0]] })); lamps.push({ a: [c[0], 114, Z - 12], c: C.lt, r: 13, k: 0.4 }); }
            f.box(D0 - 64, 155, Z - 10, D0 + 64, 165, Z, edge); f.box(D0 - 53, 0, Z - 1.6, D0 + 53, 155, Z - 0.6, dark(C.nv, 0.3)); put("cloth", f.done()); bar([D0 - 40, 168, Z - 8], [D0 + 40, 168, Z - 8], 1.5, light(C.am, 0.25), "glow", 6, true); lamps.push({ a: [D0 - 40, 168, Z - 16], b: [D0 + 40, 168, Z - 16], c: C.am, r: 24, k: 0.8 }); }
        // the north wall: the leaderboard's own panel in the middle, a tall window on each side with the city outside
        const f = flat(), N = -Z, S = [0, 0, 1];
        put("cloth", grid([-172, 0, N], [172, 0, N], [-172, TOP, N], 14, 12, tint(back, face, 0.5), S)); for (let k = 0; k < 30; k++) { const x = -150 + (k * 300) / 29; f.box(x - 2.4, 14, N, x + 2.4, 76, N + 4, [tint(back, face, 0.35), tint(face, trim, 0.5)]); } f.box(-161, 0, N, 161, 13, N + 6, trim); f.box(-161, 76, N, 161, 80, N + 7, trim);
        for (const s of [1, -1]) { const B = (x0, y0, z0, x1, y1, z1, c) => f.box(Math.min(s * x0, s * x1), y0, z0, Math.max(s * x0, s * x1), y1, z1, c); B(163, 0, N, 176, TOP, N + 10, [tint(C.nv, C.bl, 0.24), tint(C.nv, C.bl, 0.7)]); bar([s * 169.5, 20, N + 10.2], [s * 169.5, 270, N + 10.2], 0.8, mul(C.am, 0.75), "glow", 4); lamps.push({ a: [s * 169, 30, N + 16], b: [s * 169, 262, N + 16], c: C.am, r: 12, k: 0.5 });
            B(176, 0, N - 12, X, 18, N + 3, [face, trim]); B(176, 18, N - 12, X, 21, N + 5, tint(C.bl, C.lt, 0.2)); B(176, 253, N - 12, X, TOP, N + 3, [face, trim]); B(176, 250, N - 12, X, 253, N + 5, trim); B(X - 5, 21, N - 12, X, 250, N + 2, [dark(trim, 0.7), trim]); B(176, 21, N - 12, 180, 250, N, [dark(trim, 0.7), trim]);
            for (const x of [241]) B(x - 2.4, 21, N - 7, x + 2.4, 250, N - 1, [steel, dark(steel, 0.7)]); for (const y of [112, 190]) B(180, y - 1.6, N - 6, X - 5, y + 1.6, N - 1.6, dark(steel, 0.8)); bar([s * 178, 22, N + 3.4], [s * (X - 4), 22, N + 3.4], 0.8, mul(C.lt, 0.8)); bar([s * 178, 251.5, N + 5.4], [s * (X - 4), 251.5, N + 5.4], 0.6, mul(C.lt, 0.7), "glow", 4); lamps.push({ a: [s * 242, 150, N + 6], c: rgb("#6FA0FF"), r: 70, k: 0.55 }); }
        f.box(-163, 276, N, 163, TOP, N + 12, [tint(C.nv, C.bl, 0.6), tint(C.nv, C.bl, 0.3)]); put("cloth", f.done()); lamps.push({ a: [-150, 78, N + 14], b: [150, 78, N + 14], c: C.am, r: 16, k: 0.7 }, { a: [-150, 276, N + 20], b: [150, 276, N + 20], c: C.am, r: 14, k: 0.6 });
        // the ceiling: a beam over every pair of pillars, light strips let in between them, air ducts, and the logo's rings as lamps
        put("cloth", grid([-X, TOP, -Z], [X, TOP, -Z], [-X, TOP, Z], 12, 20, tint(C.nv, C.bl, 0.12), [0, -1, 0]));
        for (const z of RIB) { const c = tint(C.nv, C.bl, 0.2); for (const [y, w, d] of [[286, 7, 14], [283.4, 9.5, 2.6]]) { put("cloth", grid([-X, y, z - w], [X, y, z - w], [-X, y, z + w], 14, 1, c, [0, -1, 0])); for (const s of [1, -1]) put("cloth", grid([-X, y, z + s * w], [X, y, z + s * w], [-X, y + d, z + s * w], 14, 1, c, [0, 0, s])); } }
        const gap = [-476, ...RIB, 476]; for (let i = 0; i + 1 < gap.length; i++) { const a = gap[i] + 16, b = gap[i + 1] - 16; if (b - a < 80) continue; for (const x of [-122, 122]) { box("cloth", x - 6, 296.6, a, x + 6, TOP, b, trim); put("glow", grid([x - 3.4, 296.3, a + 4], [x + 3.4, 296.3, a + 4], [x - 3.4, 296.3, b - 4], 1, 1, tint(C.bl, C.lt, 0.72), [0, -1, 0])); lamps.push({ a: [x, 290, a + 4], b: [x, 290, b - 4], c: tint(C.lt, C.bl, 0.3), r: 24, k: 0.8 }); } }
        for (const s of [1, -1]) {
            const x = s * 192, tone = (u) => tint(steel, C.lt, 0.08 + 0.1 * Math.cos(TAU * (u - 0.5))); put("metal", tube((k) => [x, 271, mixN(Z + 2, N + 2, k)], 11.4, tone, { nu: 12, nv: 20, caps: false }));
            for (const z of [...RIB, -468, 466]) { put("metal", tube((k) => [x, 271, z + mixN(3, -3, k)], (k) => (k < 0.1 || k > 0.9 ? 11.3 : 12.7), (u) => dark(tone(u), 0.72), { nu: 12, nv: 3, caps: false })); if (Math.abs(z) < 440) for (const q of [1, -1]) bar([x + q * 12.6, 271, z], [x + q * 12.6, 286, z], 0.7, steel, "metal", 4); }
            bar([s * 246, 296, -260], [s * 246, 296, 60], 1.2, steel, "metal", 5);
        }
        for (const s of ALL) { const x = s.kind === "duel" ? 222 : s.x, z = s.kind === "duel" ? -384 : s.z; dish({ put, bulbs, lamps }, x, 262, z, tint(C.am, rgb(s.c), 0.35), navy, 0.8); put("metal", lathe([x, 282.4, z], [[11.6, 0], [11.6, 17]], navy, { nu: 14 })); }
        for (const z of [-180, 316]) {
            put("glow", ring([0, 268, z], WORLD, 104, 2.3, C.am, { nu: 5, nv: 52 })); put("glow", ring([0, 274, z], WORLD, 68, 2.1, light(C.lt, 0.2), { nu: 5, nv: 40 })); put("metal", ring([0, 271, z], WORLD, 104, 2.6, steel, { nu: 4, nv: 40 })); for (let i = 0; i < 4; i++) { const a = (TAU * (i + 0.5)) / 4, c = Math.cos(a), q = Math.sin(a); bar([104 * q, 272, z + 104 * c], [30 * q, TOP, z + 30 * c], 0.45, steel, "metal", 4); bar([68 * q, 276, z + 68 * c], [30 * q, TOP, z + 30 * c], 0.4, steel, "metal", 4); } put("metal", lathe([0, 296, z], [[0, 0], [34, 0], [36, 5]], steel, { nu: 20 }));
            bulbs.push([0, 262, z, 330, mul(C.am, 0.14)]); lamps.push({ o: [0, 266, z], R: 104, c: C.am, r: 34, k: 0.8 }, { o: [0, 272, z], R: 68, c: C.lt, r: 24, k: 0.35 });
        }
        // light from the signs, and a little of each machine's color on the wall behind it
        const [sz, sy] = SIGN; lamps.push({ a: [-X + 15, sy, sz - 80], b: [-X + 15, sy, sz + 80], c: C.am, r: 30, k: 3.4 }, { a: [X - 15, sy, sz - 80], b: [X - 15, sy, sz + 80], c: rgb("#7FC4FF"), r: 30, k: 3 }, { a: [X - 15, 182, ME.z - 56], b: [X - 15, 182, ME.z + 56], c: rgb("#A98BFF"), r: 26, k: 2.8 }, { o: [0, 224, Z - 10], R: 0.01, c: tint(C.lt, C.am, 0.3), r: 34, k: 0.9 });
        for (const s of CABS) lamps.push({ a: [Math.sign(s.x) * (X - 26), 70, s.z], c: rgb(s.c), r: 34, k: 0.55 });
        // posters in frames, each with its own little lamp
        const L90 = turned(WORLD, [0, 90, 0]), R90 = turned(WORLD, [0, -90, 0]); [[-1, -44], [-1, -180], [1, -44], [1, -180]].forEach(([s, z], i) => {
            if (!posterRects[i]) return; const F = s < 0 ? L90 : R90, O = [s * (X - 3.4), 0, z], w = 27, y0 = 104, y1 = 179, q = flat(), p = flat(), wood = tint(C.am, C.nv, 0.35), at = (k, g) => put(k, place(g, O, F));
            q.box(-w - 4, y0 - 4, 0, w + 4, y0, 3.4, wood); q.box(-w - 4, y1, 0, w + 4, y1 + 4, 3.4, wood); q.box(-w - 4, y0, 0, -w, y1, 3.4, wood); q.box(w, y0, 0, w + 4, y1, 3.4, wood); at("cloth", q.done());
            const R = posterRects[i], ym = 146, vm = mixN(R.v0, R.v1, (ym - y0) / (y1 - y0)); p.quad([-w, y0, 1.2], [w, y0, 1.2], [w, ym, 1.2], [-w, ym, 1.2], [[0.5, 0.52, 0.6], [0.5, 0.52, 0.6], [0.86, 0.84, 0.82], [0.86, 0.84, 0.82]], { uv: { u0: R.u0, u1: R.u1, v0: R.v0, v1: vm } }); p.quad([-w, ym, 1.2], [w, ym, 1.2], [w, y1, 1.2], [-w, y1, 1.2], [[0.86, 0.84, 0.82], [0.86, 0.84, 0.82], [1.12, 1.06, 0.95], [1.12, 1.06, 0.95]], { uv: { u0: R.u0, u1: R.u1, v0: vm, v1: R.v1 } }); art.push(place(p.done(), O, F));
            at("metal", tube([[0, y1 + 3, 2], [0, y1 + 10, 6], [0, y1 + 9, 10]], 0.7, C.am, { nu: 5, nv: 5 })); at("metal", tube([[-12, y1 + 8, 10], [12, y1 + 8, 10]], 2.2, tint(C.am, C.nv, 0.2), { nu: 7, nv: 1 })); at("glow", tube([[-10.5, y1 + 6.4, 9.6], [10.5, y1 + 6.4, 9.6]], 1.1, light(C.am, 0.6), { nu: 5, nv: 1 })); lamps.push({ a: G.at(O, F, -9, y1 + 2, 10), b: G.at(O, F, 9, y1 + 2, 10), c: warm, r: 20, k: 0.9 });
        });
        return [[0, X, 0.45, 26], [0, -X, 0.45, 26], [2, Z, 0.45, 26], [2, -Z, 0.35, 26], [1, 0, 0.5, 22], [1, TOP, 0.35, 16]];
    }

    /* ---------- what the rooftop and the pier share: lamp posts behind the machines, strings of lights, boards behind the neon ---------- */
    const RX = X + 44, RZ = Z + 44, PX = X + 11, POST = [-248, -112, 24, 190, 410];
    function outside(kit, post, kind) {
        const { look, put, bar, box, lamps, bulbs } = kit, bulbC = look === "pier" ? mul(C.am, 0.3) : mul(light(C.am, 0.2), 0.42);
        const hang = (a, b, sag, n) => { const q = (k) => [mixN(a[0], b[0], k), mixN(a[1], b[1], k) - sag * 4 * k * (1 - k), mixN(a[2], b[2], k)]; put("cloth", tube(q, 0.5, dark(C.nv, 0.5), { nu: 4, nv: 11, caps: false })); for (let i = 0; i < n; i++) { const p = q((i + 0.5) / n); put("cloth", tube([[p[0], p[1] + 0.4, p[2]], [p[0], p[1] - 3, p[2]]], 1.3, dark(C.nv, 0.7), { nu: 5, nv: 1, caps: false })); put("glow", ell([p[0], p[1] - 6, p[2]], [2.8, 3.5, 2.8], light(C.am, 0.55), { nu: 6, nv: 4 })); bulbs.push([p[0], p[1] - 6, p[2], 30, bulbC]); } };
        for (const z of POST) {
            const cab = z < 100, top = cab ? 268 : z > 400 ? 304 : 262; for (const s of [1, -1]) {
                bar([s * PX, 0, z], [s * PX, top, z], 3.1, post, kind, 8); put(kind, lathe([s * PX, 0, z], [[7.4, 0], [7.4, 3], [5, 9], [3.2, 11]], dark(post, 0.8), { nu: 10 })); put("metal", ell([s * PX, top + 3, z], [4.4, 4.4, 4.4], C.am, { nu: 8, nv: 6 }));
                if (cab) { put(kind, tube([[s * PX, 240, z], [s * (PX - 10), 282, z], [s * 272, 302, z], [s * 250, 304, z], [s * 246, 292, z]], 1.7, post, { nu: 6, nv: 11, caps: false })); dish(kit, s * 246, 270, z, tint(C.am, [1, 1, 1], 0.12), kind === "metal" ? navy : dark(post, 0.7), 0.8); }
            }
            if (!cab || z === 24) hang([-PX, top - 4, z], [PX, top - 4, z], z > 400 ? 16 : 26, 13);
        }
        for (const s of [1, -1]) for (let i = 0; i + 1 < POST.length; i++) { const a = POST[i], b = POST[i + 1]; if (i > 1) hang([s * PX, i === 2 ? 264 : 258, a], [s * PX, i === 3 ? 298 : 258, b], 20, 5); }
        const [sz, sy] = SIGN; for (const s of [1, -1]) { for (const y of [sy - 15, sy + 15]) { bar([s * (PX - 3), y, -248], [s * (PX - 3), y, 24], 1.5, post, kind); for (const q of [-70, 70]) bar([s * (PX - 3), y, sz + q], [s * (X - 7), y, sz + q], 1.6, post, kind); } lamps.push({ a: [s * (X - 15), sy, sz - 80], b: [s * (X - 15), sy, sz + 80], c: s < 0 ? C.am : rgb("#7FC4FF"), r: 26, k: 1.2 }); }
        // the logo gets a disc on two posts to hang on
        lamps.push({ a: [X - 15, 182, ME.z - 56], b: [X - 15, 182, ME.z + 56], c: rgb("#A98BFF"), r: 22, k: 1.2 });
        for (const s of [1, -1]) { bar([s * 26, 0, Z + 18], [s * 26, 232, Z + 18], 2.4, post, kind); bar([s * 26, 232, Z + 18], [s * 26, 232, Z + 1], 1.6, post, kind); } plate(put);
    }

    /* ---------- the rooftop ---------- */
    function roof(kit) {
        const { put, bar, box, lamps, bulbs } = kit, wallC = tint(C.nv, C.bl, 0.5), cap = tint(C.bl, C.lt, 0.24), slab = tint(C.nv, C.bl, 0.4), rnd = dice(31); outside(kit, steel, "metal");
        // paving between the lit floor and the edge of the roof
        { const f = flat(), W = 44, tile = (x, z) => { const c = mul(slab, 0.8 + 0.4 * rnd()); f.quad([x + 0.8, -0.8, z + W - 0.8], [x + W - 0.8, -0.8, z + W - 0.8], [x + W - 0.8, -0.8, z + 0.8], [x + 0.8, -0.8, z + 0.8], c, { out: [0, 1, 0] }); }; for (let z = -RZ; z < RZ - 1; z += W * (RZ * 2 / (W * 24)) || W) { if (z + W > RZ + 1) break; tile(-RX, z); tile(X, z); } for (let i = 0; i < 14; i++) { tile(-X + i * W, -RZ); tile(-X + i * W, Z); } for (const s of [1, -1]) { f.quad([s * X, -1.8, RZ], [s * RX, -1.8, RZ], [s * RX, -1.8, -RZ], [s * X, -1.8, -RZ], dark(C.nv, 0.4), { out: [0, 1, 0] }); f.quad([-X, -1.8, s * RZ], [X, -1.8, s * RZ], [X, -1.8, s * Z], [-X, -1.8, s * Z], dark(C.nv, 0.4), { out: [0, 1, 0] }); } put("base", f.done()); }
        for (const s of [1, -1]) { box("cloth", s * X, 0, -Z - 3, s * (X + 3), 2, Z + 3, cap); box("cloth", -X, 0, s * Z, X, 2, s * (Z + 3), cap); bar([s * (X + 1.4), 2.5, -Z], [s * (X + 1.4), 2.5, Z], 0.8, C.am, "glow", 5); bar([-X, 2.5, s * (Z + 1.4)], [X, 2.5, s * (Z + 1.4)], 0.8, C.am, "glow", 5); }
        // the low wall with its cap, a strip of light under the cap, and a rail on top
        const side = (a, b, out) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(L / 60), o2 = (p, d, y) => [p[0] - out[0] * d, y, p[2] - out[2] * d], In = mul(out, -1); put("cloth", grid(o2(a, 5, 0), o2(b, 5, 0), o2(a, 5, 21), n, 2, wallC, In)); put("cloth", grid(o2(a, 8, 21), o2(b, 8, 21), o2(a, 8, 25), n, 1, cap, In)); put("cloth", grid(o2(a, 8, 25), o2(b, 8, 25), o2(a, -8, 25), n, 1, cap, [0, 1, 0])); put("cloth", grid(o2(a, 5, 21), o2(b, 5, 21), o2(a, 8, 21), n, 1, dark(cap, 0.4), [0, -1, 0]));
            bar(o2(a, 5.8, 19.6), o2(b, 5.8, 19.6), 0.8, C.am, "glow", 5); lamps.push({ a: o2(a, 9, 17), b: o2(b, 9, 17), c: C.am, r: 11, k: 0.7 }); bar(o2(a, 0, 45), o2(b, 0, 45), 2, light(steel, 0.12), "metal", 6); bar(o2(a, 0, 35), o2(b, 0, 35), 0.9, steel, "metal", 5); const m = Math.round(L / 88); for (let i = 0; i <= m; i++) { const p = o2(G.lerp(a, b, i / m), 0, 25); bar(p, [p[0], 45, p[2]], 1.5, steel, "metal", 6); } };
        side([-RX, 0, -RZ], [RX, 0, -RZ], [0, 0, -1]); side([-RX, 0, RZ], [RX, 0, RZ], [0, 0, 1]); side([-RX, 0, -RZ], [-RX, 0, RZ], [-1, 0, 0]); side([RX, 0, -RZ], [RX, 0, RZ], [1, 0, 0]);
        // green things in long boxes, in the gaps between the machines
        const leaf = [rgb("#2F8F63"), rgb("#57B77B"), rgb("#2C7F58"), rgb("#8CC46A")], grass = (x, y, z, h, c) => { const f = flat(); for (let i = 0; i < 11; i++) { const a = i * 2.4 + rnd(), l = h * (0.62 + rnd() * 0.5), lean = (0.16 + 0.5 * (i / 11)) * l, w = 2.1, q = [Math.sin(a), Math.cos(a)], P = (k, s) => [x + q[0] * (1.5 + lean * k * k) + q[1] * w * s, y + l * (k - 0.22 * k * k * (i / 11)), z + q[1] * (1.5 + lean * k * k) - q[0] * w * s], c0 = dark(c, 0.22), c1 = dark(c, 0.8), c2 = light(c, 0.12); for (const d of [1, -1]) { const out = [q[0] * d, 0.5, q[1] * d]; f.quad(P(0, -0.8), P(0, 0.8), P(0.55, 1), P(0.55, -1), [c0, c0, c1, c1], { out }); f.quad(P(0.55, -1), P(0.55, 1), P(1, 0.08), P(1, -0.08), [c1, c1, c2, c2], { out }); } } put("cloth", f.done()); };
        for (const [s, z] of [[-1, -316], [-1, -180], [-1, -44], [-1, 84], [1, -316], [1, -180], [1, -44], [1, 84], [1, 322]]) { const x = s * (X + 27); box("cloth", x - 9, 0, z - 24, x + 9, 19, z + 24, [dark(C.nv, 0.8), tint(C.nv, C.bl, 0.8)]); box("cloth", x - 10.4, 19, z - 25.4, x + 10.4, 21.4, z + 25.4, cap); [-16, -5, 6, 17].forEach((q, i) => grass(x + (i % 2 ? 2.5 : -2.5), 20, z + q, 25 + rnd() * 12, leaf[(i + (z > 0 ? 1 : 0)) % 4])); }
        // vents and a cooling unit
        for (const [x, z] of [[-X - 24, 452], [-X - 24, 416], [70, -RZ + 18], [-70, -RZ + 18]]) { put("metal", lathe([x, 0, z], [[7, 0], [7, 24], [6, 25], [12, 27], [13, 33], [9, 40], [0, 43]], (u, v) => tint(steel, C.lt, 0.06 + 0.16 * (0.5 + 0.5 * Math.cos(TAU * u * 9)) * (v > 0.5 ? 1 : 0)), { nu: 18 })); }
        { const x = X + 25, z = 440; box("cloth", x - 14, 3, z - 24, x + 14, 44, z + 24, [tint(C.bl, C.lt, 0.1), tint(C.bl, C.lt, 0.34)]); for (const q of [-10, -2, 6, 14, 22, 30]) box("cloth", x - 14.8, 12 + q * 0.8, z - 20, x - 13.8, 14.6 + q * 0.8, z + 20, dark(C.nv, 0.8)); put("metal", ring([x, 45, z], WORLD, 11, 1.2, light(steel, 0.2), { nu: 5, nv: 20 })); }
        // the roofs next door, with their own windows, tanks and masts; a real distance away, so they slide past each other as you walk
        const win = flat(), shut = flat(), house = (x0, x1, z0, z1, top, k) => {
            const lo = tint(C.nv, C.bl, 0.75), hi = mul(tint(C.nv, C.bl, 0.2 + 0.2 * k), 0.8), B = (a, b, c, d, y0, y1) => shut.box(a, y0, c, b, y1, d, y1 > top ? [hi, light(hi, 0.02)] : [lo, hi]); B(x0, x1, z0, z1, -330, top); B(x0 - 3, x1 + 3, z0 - 3, z1 + 3, top, top + 7);
            const lit = (a, e, out) => { const L = Math.hypot(e[0], e[2]), n = Math.floor(L / 21); for (let y = top - 22; y > -210; y -= 24) { const row = rnd(); for (let i = 0; i < n; i++) { if (rnd() > 0.16 + 0.4 * row) continue; const u0 = (i + 0.24) / n, u1 = (i + 0.76) / n, p = (u, h) => [a[0] + e[0] * u + out[0] * 0.8, h, a[2] + e[2] * u + out[2] * 0.8], c = mul(rnd() > 0.8 ? light(C.lt, 0.2) : light(C.am, 0.12), 0.9 + 1.5 * rnd()); win.quad(p(u0, y), p(u1, y), p(u1, y + 13), p(u0, y + 13), c, { out }); } } };
            const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (z1 < 0) lit([x0, 0, z1], [x1 - x0, 0, 0], [0, 0, 1]); if (z0 > 0) lit([x0, 0, z0], [x1 - x0, 0, 0], [0, 0, -1]); if (x1 < 0) lit([x1, 0, z0], [0, 0, z1 - z0], [1, 0, 0]); if (x0 > 0) lit([x0, 0, z0], [0, 0, z1 - z0], [-1, 0, 0]); return [cx, top + 7, cz];
        };
        const NW = house(-410, -190, -790, -640, 70, 0.6), NE = house(230, 430, -800, -640, 64, 0.2); house(-60, 130, -900, -780, -8, 0.8); house(560, 700, -330, -120, 96, 0.4); house(520, 700, 40, 260, 12, 0.9); house(-720, -560, -240, 0, 70, 0.3); house(-700, -530, 130, 360, 6, 0.7); const SO = house(-120, 120, 720, 880, 34, 0.5); house(260, 420, 680, 860, 104, 0.2); house(-460, -260, 690, 830, 78, 0.8); put("base", shut.done()); put("base", win.done());
        { const [x, y, z] = [NW[0] + 4, NW[1], NW[2] + 14], wood = rgb("#7A5238"), up = y + 62; for (const a of [1, -1]) for (const b of [1, -1]) put("base", tube([[x + a * 27, y, z + b * 27], [x + a * 23, up, z + b * 23]], 2.6, steel, { nu: 5, nv: 1 })); for (const b of [1, -1]) { put("base", tube([[x - 27, y + 2, z + 27 * b], [x + 23, up, z + 23 * b]], 1.1, steel, { nu: 4, nv: 1 })); put("base", tube([[x + 27, y + 2, z + 27 * b], [x - 23, up, z + 23 * b]], 1.1, steel, { nu: 4, nv: 1 })); } put("base", lathe([x, up, z], [[0, 0], [37, 0], [37, 4], [34, 4.4], [34, 26], [34.8, 26.4], [34.8, 28.4], [34, 29], [34, 52], [34.8, 52.4], [34.8, 54.4], [34, 55], [34, 74], [40, 74], [22, 88], [0, 97]], (u, v, p) => (p[1] > up + 73 ? tint(wood, C.nv, 0.7) : mul(tint(wood, C.nv, 0.45), 0.8 + 0.4 * ((Math.floor(u * 24) * 7) % 5) / 5 + 0.5 * Math.max(0, Math.cos(TAU * (u - 0.62))))), { nu: 24 })); }
        { const [x, y, z] = NE, red = rgb("#FF6B5E"); for (const a of [0, 1, 2]) { const q = (TAU * a) / 3; put("base", tube([[x + 11 * Math.sin(q), y, z + 11 * Math.cos(q)], [x, y + 128, z]], 1.4, steel, { nu: 4, nv: 1 })); } for (let k = 1; k < 6; k++) put("base", ring([x, y + k * 20, z], WORLD, 11 * (1 - (k * 20) / 128), 0.8, steel, { nu: 4, nv: 3 })); put("glow", ell([x, y + 131, z], [3, 3, 3], red, { nu: 8, nv: 6 })); bulbs.push([x, y + 131, z, 46, mul(red, 0.6)]); box("base", x - 70, y, z - 20, x - 30, y + 26, z + 26, tint(C.nv, C.bl, 0.7)); }
        box("base", SO[0] - 60, SO[1], SO[2] - 40, SO[0] - 10, SO[1] + 24, SO[2] + 10, tint(C.nv, C.bl, 0.7));
        // the streets a long way down
        { const f = flat(), y = -330; f.quad([-1100, y, 1100], [1100, y, 1100], [1100, y, -1100], [-1100, y, -1100], tint(C.nv, C.bl, 0.5), { out: [0, 1, 0] }); for (const v of [-520, -440, 470, 610, 960, -1000]) for (const k of [0, 1]) { const a = k ? [v - 9, -1100, v + 9, 1100] : [-1100, v - 9, 1100, v + 9]; f.quad([a[0], y + 1 + k, a[3]], [a[2], y + 1 + k, a[3]], [a[2], y + 1 + k, a[1]], [a[0], y + 1 + k, a[1]], mul(C.am, 0.55), { out: [0, 1, 0] }); } put("base", f.done()); }
        return [[1, 0, 0.4, 12]];
    }

    /* ---------- the pier at sunset ---------- */
    function pier(kit) {
        const { put, lamps, bulbs } = kit, wood = rgb("#8A5D3E"), old = rgb("#6E4A3A"), dusk = rgb("#5B3A52"), rope = rgb("#C9A777"), rnd = dice(17); outside(kit, dark(old, 0.85), "cloth");
        // the deck: rows of boards, two or three to a row, each its own color, with nails where they cross the beams underneath
        { const f = flat(), HI = RX + 12, D = 17, n = Math.round((RZ + 8) * 2 / D), w = ((RZ + 8) * 2) / n, UP = [0, 1, 0]; f.quad([-HI, -2.6, RZ + 8], [HI, -2.6, RZ + 8], [HI, -2.6, -RZ - 8], [-HI, -2.6, -RZ - 8], rgb("#1E1220"), { out: UP });
            for (let r = 0; r < n; r++) {
                const z0 = -RZ - 8 + r * w + 0.55, z1 = z0 + w - 1.1, at = [-216, 30, 168, -90, 252, -20, -150, 104][(r * 3) % 8] + rnd() * 26, cut = [-HI + rnd() * 5, at, HI - rnd() * 5]; if (at > 40) cut.splice(1, 0, at - 250 - rnd() * 40); else if (at < -100) cut.splice(2, 0, at + 270 + rnd() * 40); const xs = cut.filter((x, i) => i === 0 || i === cut.length - 1 || (x > -HI + 40 && x < HI - 40));
                for (let i = 0; i + 1 < xs.length; i++) { const a = xs[i] + 0.5, b = xs[i + 1] - 0.5, c = mul(tint(wood, rnd() > 0.6 ? dusk : old, rnd() * 0.6), 0.82 + rnd() * 0.36), e = mul(c, 0.9 + rnd() * 0.2), y = -rnd() * 0.35, q = 0.9;
                    f.quad([a, y, z1 - q], [b, y, z1 - q], [b, y, z0 + q], [a, y, z0 + q], [c, e, mul(e, 1.05), mul(c, 1.05)], { out: UP }); f.quad([a, y - 1.6, z0], [b, y - 1.6, z0], [b, y, z0 + q], [a, y, z0 + q], light(c, 0.13), { out: [0, 0.7, -0.7] }); f.quad([a, y - 1.6, z1], [b, y - 1.6, z1], [b, y, z1 - q], [a, y, z1 - q], dark(c, 0.55), { out: [0, 0.7, 0.7] });
                    for (const x of [a + 5, b - 5]) for (const z of [z0 + 4.4, z1 - 4.4]) f.quad([x - 0.55, y + 0.12, z + 0.55], [x + 0.55, y + 0.12, z + 0.55], [x + 0.55, y + 0.12, z - 0.55], [x - 0.55, y + 0.12, z - 0.55], rgb("#4A2C24"), { out: UP }); }
            }
            for (const s of [1, -1]) { f.box(s > 0 ? HI - 4 : -HI, -16, -RZ - 8, s > 0 ? HI : -HI + 4, -1.8, RZ + 8, [dark(old, 0.4), old]); f.box(-HI, -16, s > 0 ? RZ + 4 : -RZ - 8, HI, -1.8, s > 0 ? RZ + 8 : -RZ - 4, [dark(old, 0.4), old]); } put("cloth", f.done()); }
        // thick posts in the water, with two ropes hanging between them
        const pile = (x, z, top = 50) => { put("cloth", lathe([x, -44, z], [[7.4, 0], [7.4, 44], [6.6, 50], [6.6, 44 + top - 4], [5.4, 44 + top], [0, 44 + top + 1]], (u, v) => mul(tint(old, dusk, 0.25 + 0.2 * Math.cos(TAU * u * 5)), v > 0.7 ? 1.25 : 0.55 + 0.6 * v), { nu: 16 })); for (const y of [38, 21]) put("cloth", ring([x, y, z], WORLD, 7, 1.7, rope, { nu: 6, nv: 18 })); };
        const line = (a, b, n) => { let was = null; for (let i = 0; i <= n; i++) { const p = [mixN(a[0], b[0], i / n), 0, mixN(a[1], b[1], i / n)]; if (i || a[2]) { pile(p[0], p[2], i % 3 === 1 ? 58 : 50); if (i % 3 === 1) { put("glow", lathe([p[0], 58.6, p[2]], [[3, 0], [4, 1.6], [4, 8], [2.6, 9.6]], (u, v) => light(C.am, 0.3 + 0.4 * v), { nu: 12 })); put("metal", lathe([p[0], 58, p[2]], [[5.6, 0], [5.6, 1], [3.2, 1.4]], dark(C.nv, 0.9), { nu: 12 })); put("metal", lathe([p[0], 67.6, p[2]], [[5.8, 0], [5, 1.2], [1.4, 4], [1, 5.6], [0, 6]], dark(C.nv, 0.9), { nu: 12 })); for (const a of [0, 1, 2, 3]) put("metal", tube([[p[0] + 4.6 * Math.sin((a * TAU) / 4), 58.4, p[2] + 4.6 * Math.cos((a * TAU) / 4)], [p[0] + 4.6 * Math.sin((a * TAU) / 4), 68, p[2] + 4.6 * Math.cos((a * TAU) / 4)]], 0.35, dark(C.nv, 0.9), { nu: 4, nv: 1, caps: false })); bulbs.push([p[0], 63, p[2], 44, mul(C.am, 0.34)]); lamps.push({ a: [p[0], 63, p[2]], c: C.am, r: 16, k: 0.7 }); } } if (was) for (const y of [38, 21]) put("cloth", tube((k) => [mixN(was[0], p[0], k), y - 7 * 4 * k * (1 - k), mixN(was[2], p[2], k)], 1.5, (u, k) => mul(rope, 0.75 + 0.25 * Math.cos(TAU * (k * 14 + u))), { nu: 6, nv: 12, caps: false })); was = p; } };
        line([-RX, -RZ, 1], [RX, -RZ], 6); line([RX, -RZ], [RX, RZ], 10); line([RX, RZ], [-RX, RZ], 6); line([-RX, RZ], [-RX, -RZ + 104], 9); for (const y of [38, 21]) put("cloth", tube((k) => [-RX, y - 28 * k * (1 - k), mixN(-RZ + 104, -RZ, k)], 1.5, rope, { nu: 5, nv: 8, caps: false }));

        // barrels, crates and life rings, out past the machines
        const barrel = (x, z, k = 1) => put("cloth", lathe([x, 0, z], [[9 * k, 0], [11.4 * k, 12 * k], [11.9 * k, 12.4 * k], [11.9 * k, 14.6 * k], [11.6 * k, 15 * k], [11.6 * k, 25 * k], [11.9 * k, 25.4 * k], [11.9 * k, 27.6 * k], [11.4 * k, 28 * k], [9 * k, 38 * k], [8 * k, 38 * k], [8 * k, 36.6 * k], [0, 36.6 * k]], (u, v) => { const j = Math.round(v * 12); return j === 2 || j === 3 || j === 6 || j === 7 ? rgb("#3C3550") : mul(wood, (0.75 + 0.35 * ((Math.floor(u * 14) * 5) % 4) / 4) * (0.6 + 0.6 * v)); }, { nu: 20 })), crate = (x, z, s, y = 0, turn = 0) => { const f = flat(), c = tint(wood, rope, 0.3), F = turned(WORLD, [0, turn, 0]); f.box(-s, 0, -s, s, s * 2, s, [dark(c, 0.4), dark(c, 0.62)]); for (const a of [1, -1]) { for (const h of [0, s * 2 - 4.5]) { f.box(-s - 1, h, a > 0 ? s : -s - 1, s + 1, h + 4.5, a > 0 ? s + 1 : -s, [dark(c, 0.8), c]); f.box(a > 0 ? s : -s - 1, h, -s, a > 0 ? s + 1 : -s, h + 4.5, s, [dark(c, 0.8), c]); } } put("cloth", place(f.done(), [x, y, z], F)); };
        for (const [s, z] of [[-1, -180], [1, -44], [-1, 84], [1, 300]]) { const x = s * (X + 24); barrel(x, z - 13); barrel(x + s * 2, z + 13, 0.86); } for (const [s, z] of [[-1, -44], [1, -180], [1, 84], [-1, 440], [1, 452]]) { const x = s * (X + 25); crate(x, z, 12, 0, 8); crate(x + s * 2, z + 1, 8.5, 24, -14); }
        for (const [s, z] of [[-1, 410], [1, 410], [1, -330], [-1, -330]]) { const F = [[0, 1, 0], [s, 0, 0], [0, 0, 1]], x = s * (Math.abs(z) > 400 ? PX - 5 : RX - 7); put("cloth", ring([x, Math.abs(z) > 400 ? 86 : 32, z], F, 12, 3.6, (u, k) => (Math.floor(k * 8 + 0.5) % 2 ? rgb("#F4EDE2") : rgb("#E2703A")), { nu: 8, nv: 24 })); }
        // far out on the water: a lighthouse on its rock, a few sails, and the long walk back to the shore
        const air = rgb("#C77A86"), far = (c, k = 0.45) => tint(c, air, k);
        { const x = 374, z = -1290, day = (u) => 0.62 + 0.38 * Math.cos(TAU * (u + 0.2)); put("glow", ell([x, -44, z], [120, 66, 60], (u, v, p) => mul(tint(rgb("#3D2C58"), air, 0.12 + 0.42 * clamp((20 - p[1]) / 64, 0, 1)), 0.8 + 0.3 * Math.cos(TAU * (u + 0.2)) + 0.12 * Math.sin(u * 40 + v * 23)), { nu: 26, nv: 10, warp: (d, q) => { const k = 0.93 + 0.05 * Math.sin(d[0] * 7 + 1) + 0.03 * Math.sin(d[1] * 11 + d[0] * 9); return [q[0] * k, Math.max(0, q[1] * k), q[2] * k]; } })); put("glow", ring([x, -43.4, z], WORLD, 116, 1.3, tint(air, [1, 1, 1], 0.3), { nu: 4, nv: 40, rz: 0.5 }));
            put("glow", lathe([x, 6, z], [[23, 0], [20, 62], [20, 62], [17.6, 122], [17.6, 122], [15.6, 180], [15.6, 180], [14, 232], [20, 234], [20, 240], [11, 240]], (u, v) => { const j = Math.round(v * 10); return mul(far(j === 2 || j === 3 || j === 6 || j === 7 ? rgb("#8C3B4E") : j > 7 ? rgb("#3B2F55") : rgb("#F6E2D0"), 0.3), day(u)); }, { nu: 14 })); put("glow", lathe([x, 246, z], [[10, 0], [10, 26]], light(C.am, 0.6), { nu: 10 })); put("glow", lathe([x, 272, z], [[15, 0], [10, 12], [2, 18], [0, 24]], far(rgb("#6A2F45"), 0.2), { nu: 12 })); bulbs.push([x, 260, z, 170, mul(light(C.am, 0.25), 0.6)], [x, 260, z, 70, mul(light(C.am, 0.6), 0.6)]); }
        const f = flat(), sail = (x, z, k, turn) => { const q = flat(), hull = far(rgb("#2C2A55"), 0.25), white = far(rgb("#FFF0DE"), 0.3), pink = far(rgb("#E9A08C"), 0.3); for (const d of [1, -1]) { const out = [0, 0, d]; q.quad([-22, 0, 0], [20, 0, 0], [30, 10, 0], [-26, 10, 0], hull, { out }); q.quad([2, 14, 0], [30, 14, 0], [3, 92, 0], [2, 92, 0], [white, pink, white, white], { out }); q.quad([-24, 16, 0], [-2, 14, 0], [-1, 80, 0], [-2, 80, 0], [pink, white, white, white], { out }); q.quad([-0.6, 10, 0], [0.8, 10, 0], [0.8, 98, 0], [-0.6, 98, 0], hull, { out }); } put("glow", place(q.done(), [x, -44, z], turned(WORLD, [0, turn, 0]), k)); };
        sail(-620, -640, 1.05, 24); sail(-880, -60, 1.15, 78); sail(930, -240, 1.2, -70); sail(720, 330, 0.95, -110); sail(-1010, 330, 1, 100);
        f.box(-64, -9, RZ + 8, 64, -2, 1420, [dark(old, 0.4), old]); for (let z = 640; z < 1400; z += 110) for (const s of [1, -1]) { f.box(s * 62 - 4, -44, z - 4, s * 62 + 4, 34, z + 4, [dark(old, 0.4), old]); if (z % 220 === 200) { f.box(s * 62 - 1.6, 34, z - 1.6, s * 62 + 1.6, 96, z + 1.6, dark(old, 0.7)); put("glow", ell([s * 62, 99, z], [4, 5, 4], light(C.am, 0.5), { nu: 6, nv: 4 })); bulbs.push([s * 62, 99, z, 60, mul(C.am, 0.4)]); } } put("cloth", f.done());
        return [[1, 0, 0.4, 12]];
    }

    return { build, tick(t) { if (shell) shell.tick(t); }, get look() { return shell && shell.look; }, end() { if (shell) shell.end(); if (noise) noise.dispose(); } };
}
