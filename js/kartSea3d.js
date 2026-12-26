/* ==========================================
   Anchor Board — the water round kart country and in its lagoon (Dec 26 2026, QUEUE 404): turquoise over the sand, blue further out, small waves that catch the light, foam that rolls in to every shore, and a horizon
   that melts into the sky. The look of js/seaWater.js, for a sea forty times as big and a camera that is always moving, at a fraction of the cost: one flat sheet, two to four pictures looked up for each dot.
     await makeSea(use) -> { x (named "sea": it casts no shadow), tick(dt, t, P), tier(k), info(), end() }      use: what js/kartLand3d.js hands over
   How it works: the height grid is cut at the water's height once, and a small picture keeps, for every place, how deep it is and how far the nearest shore is. Depth gives the color (light dies in water, red first) and how
   much of the sand shows through; the distance gives the lines of foam. The sheet goes with the camera and the waves are drawn on it, so there is nothing to follow the shape of a swell with: from a kart nobody sees it.
========================================== */
import { SEA, LAGOON } from "./kartMap.js?v=1";
import { AIR, SUNNY } from "./coastLight.js?v=7";
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), TAU = Math.PI * 2, REACH = 900;
const F32 = new Float32Array(1), I32 = new Int32Array(F32.buffer), half = (v) => { F32[0] = v; const x = I32[0], e = ((x >> 23) & 255) - 112, s = (x >> 16) & 0x8000; return e <= 0 ? s : e > 30 ? s | 0x7bff : s | (e << 10) | ((x >> 13) & 1023); };
/** Small waves that tile: r, g: which way the water leans, b: how high it is, a: slow soft patches. */
async function ripples(T, M, rest) {
    const N = 256, px = new Uint8Array(N * N * 4), S = new Float32Array(N).map((_, i) => Math.sin((TAU * i) / N)), W = [], m = N - 1, H = [0, 1, 2, 3].map(() => new Float32Array(N * N)), top = [1e-6, 1e-6, 1e-6, 1e-6]; let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) { const k = 2 + 21 * Math.pow(i / 25, 1.4), a = (rnd() - 0.5) * 2.6 + (i % 5 === 4 ? Math.PI / 2 : 0), x = Math.round(k * Math.cos(a)), z = Math.round(k * Math.sin(a)), l = Math.hypot(x, z) || 1; W.push([x, z, Math.pow(l, -1.45) * (0.7 + 0.6 * rnd()), Math.floor(rnd() * N)]); } const Q = [[1, 2, 1], [2, -1, 0.8], [-3, 1, 0.5], [1, -3, 0.5]];
    for (let j = 0, o = 0; j < N; j++) { if (j % 24 === 23) await rest(); for (let i = 0; i < N; i++, o++) { let sx = 0, sz = 0, h = 0, p = 0; for (const [x, z, a, f] of W) { const n = (x * i + z * j + f) & m, c = S[(n + 64) & m] * a; sx += c * x; sz += c * z; h += S[n] * a; } for (const [x, z, a] of Q) p += S[(x * i + z * j) & m] * a; H[0][o] = sx; H[1][o] = sz; H[2][o] = h; H[3][o] = p; for (let k = 0; k < 4; k++) top[k] = Math.max(top[k], Math.abs(H[k][o])); } }
    top[0] = top[1] = Math.max(top[0], top[1]); for (let o = 0; o < N * N; o++) for (let k = 0; k < 4; k++) px[o * 4 + k] = 127.5 + (127 * H[k][o]) / top[k];
    const t = new T.DataTexture(px, N, N); Object.assign(t, { wrapS: M.RepeatWrapping, wrapT: M.RepeatWrapping, magFilter: T.LinearFilter, minFilter: M.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true }); return t;
}
/** For every place: how deep the water is, how far it is to the shore (under 0 on land), and whether waves come in there (0 in the lagoon). */
async function depths(T, M, W, rest) {
    const { NX, NZ, CELL, X0, Z0, H } = W, w = 512, h = Math.round((w * (NZ - 1)) / (NX - 1)), sx = ((NX - 1) * CELL) / w, sz = ((NZ - 1) * CELL) / h, far = new Float32Array(w * h).fill(REACH), L = [];
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const k = j * NX + i; for (const t of [[k, k + NX + 1, k + 1], [k, k + NX, k + NX + 1]]) { const s = []; for (let q = 0; q < 3; q++) { const a = t[q], b = t[(q + 1) % 3], A = H[a] - SEA, B = H[b] - SEA; if (A > 0 === B > 0) continue; const u = A / (A - B); s.push(X0 + ((a % NX) + ((b % NX) - (a % NX)) * u) * CELL, Z0 + (Math.floor(a / NX) + (Math.floor(b / NX) - Math.floor(a / NX)) * u) * CELL); } if (s.length === 4) L.push(s); } } await rest();
    for (let q = 0; q < L.length; q++) { if (q % 60 === 59) await rest(); const [ax, az, bx, bz] = L[q], ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1e-9, i0 = Math.max(0, Math.floor((Math.min(ax, bx) - REACH - X0) / sx)), i1 = Math.min(w - 1, Math.ceil((Math.max(ax, bx) + REACH - X0) / sx)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - REACH - Z0) / sz)), j1 = Math.min(h - 1, Math.ceil((Math.max(az, bz) + REACH - Z0) / sz));
        for (let j = j0; j <= j1; j++) { const z = Z0 + (j + 0.5) * sz - az; for (let i = i0; i <= i1; i++) { const x = X0 + (i + 0.5) * sx - ax, k = clamp((x * ex + z * ez) / l2, 0, 1), dx = x - ex * k, dz = z - ez * k, d = dx * dx + dz * dz, o = j * w + i; if (d < far[o] * far[o]) far[o] = Math.sqrt(d); } } }
    const px = new Uint16Array(w * h * 4); for (let j = 0, o = 0; j < h; j++) { if (j % 64 === 63) await rest(); for (let i = 0; i < w; i++, o++) { const y = SEA - W.ground(X0 + (i + 0.5) * sx, Z0 + (j + 0.5) * sz); px[o * 4] = half(y); px[o * 4 + 1] = half(y > 0 ? far[o] : -far[o]); px[o * 4 + 2] = half(Math.abs(X0 + i * sx - LAGOON.x) < 1700 && Math.abs(Z0 + j * sz - LAGOON.z) < 1400 ? 0 : 1); } }
    const t = new T.DataTexture(px, w, h, T.RGBAFormat, T.HalfFloatType); Object.assign(t, { magFilter: T.LinearFilter, minFilter: T.LinearFilter, generateMipmaps: false, needsUpdate: true }); return { t, box: [X0, Z0, w * sx, h * sz], lines: L.length };
}

export async function makeSea({ T, M, A, W, F, rank, calm, rest }) {
    const rip = await ripples(T, M, rest), D = await depths(T, M, W, rest), P = [], I = [], SL = 40, R = [0, 260, 900, 2600, 7000, 17000, 36000, 59000];
    R.forEach((r, j) => { for (let i = 0; i < SL; i++) P.push(Math.cos((TAU * i) / SL) * r, 0, Math.sin((TAU * i) / SL) * r); if (j) for (let i = 0; i < SL; i++) { const a = (j - 1) * SL + i, b = (j - 1) * SL + ((i + 1) % SL), c = a + SL, d = b + SL; if (j > 1) I.push(a, b, d); I.push(a, d, c); } });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); const U = { rip: { value: rip }, dep: { value: D.t }, box: { value: new M.Vector4(...D.box) }, tm: { value: 0 }, o1: { value: new M.Vector2() }, o2: { value: new M.Vector2() }, mess: F.mess, wash: F.wash };
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: M.CustomBlending, blendSrc: M.OneFactor, blendDst: M.OneMinusSrcAlphaFactor, uniforms: Object.assign({}, U, A),
        vertexShader: `uniform float wash;varying vec3 w;void main(){w=vec3(position.x+cameraPosition.x,${(SEA + 9).toFixed(1)},position.z+cameraPosition.z);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
        fragmentShader: AIR + SUNNY + `uniform sampler2D rip,dep,mess;uniform vec4 box;uniform float tm,wash;uniform vec2 o1,o2;varying vec3 w;
void main(){vec2 p=w.xz;vec3 V=cameraPosition-w;float dist=length(V);V/=dist;vec2 u=(p-box.xy)/box.zw,out2=max(abs(u-.5)-.5,0.)*box.zw;vec3 S=texture2D(dep,clamp(u,.002,.998)).rgb;float away=smoothstep(0.,500.,max(out2.x,out2.y)),dp=mix(S.r,300.,away)+9.,d=mix(S.g,900.,away);
if(dp<wash-2.){discard;}float deepk=dp-wash+4.;
vec4 r1=texture2D(rip,p*.00151+o1),r2=texture2D(rip,vec2(p.x*.82-p.y*.57,p.x*.57+p.y*.82)*.0047+o2);vec2 g=(r1.rg-.5)*.42+vec2(r2.r*.82+r2.g*.57-.695,r2.g*.82-r2.r*.57-.125)*.34;
if(lvl<.5)g+=(texture2D(rip,p*.0131-o2*1.6).rg-.5)*.20*smoothstep(1600.,200.,dist);
g*=(.30+.70*smoothstep(20.,260.,dp))*mix(1.,.34,smoothstep(700.,9000.,dist));
/* waves that roll in, along the shore's own line */
float lag=r1.a*1.3+M_(p),ph=d*.0062+tm*.085+lag,k=fract(ph),roll=smoothstep(620.,150.,d)*smoothstep(8.,60.,dp)*S.b;
vec3 N=normalize(vec3(-g.x,1.,-g.y));float nv=max(dot(N,V),.03),rough=.0014+.02*smoothstep(200.,5200.,dist),fr=(.02+.98*pow(1.-nv,5.)/(1.+22.*rough))*mix(1.,.62,smoothstep(500.,6000.,dist));
vec3 m=reflect(-V,N);m.y=abs(m.y)+.03+rough*3.;m=normalize(m);vec3 sky=lvl<.5?min(skyAt(m,2.+rough*120.),vec3(4.)):airAt(m);
vec3 amb=skyC*.60+lowC*.2+sunC*max(sunD.y,0.)*.62,body=mix(vec3(.012,.085,.150),vec3(.045,.330,.345),exp(-dp*.0105));body=mix(body,vec3(.34,.68,.56),exp(-dp*.022));
body*=1.+(r1.a-.5)*.35+(r1.b-.5)*.30;float thru=clamp((r2.b-.42)*1.6,0.,1.)*pow(max(0.,dot(V,vec3(-sunD.x,0.,-sunD.z))),2.)*smoothstep(3000.,300.,dist);
float sh=sunAt(w,vec3(0.,1.,0.));body*=.62+.38*sh;vec3 c=body*amb+vec3(.05,.34,.30)*sunC*thru*.12*sh;
/* light nets on a shallow floor */
if(lvl<1.5&&dp<120.){float ca=texture2D(mess,p*.0061+g*.10+o1*2.).a*texture2D(mess,p*.0047-g*.08-o1*1.6+.4).a;c+=sunC*vec3(.30,.42,.32)*ca*exp(-dp*.030)*smoothstep(4.,26.,dp)*sh*smoothstep(3200.,600.,dist);}
vec3 H=normalize(V+sunD);float nh=max(dot(N,H),0.),a2=.0022+rough*.8,q=nh*nh*(a2-1.)+1.;vec3 add=sunC*min(a2/(q*q)*.012,7.)*sh;
c=c*(1.-fr)+sky*fr+add;
/* foam: thick where the water runs up the sand, thinning lines behind it, a few white caps far out */
float am=0.,foam=0.;if(d<760.||lvl<1.5){float l2=texture2D(mess,p*.0019-o1*.5).b,lace=texture2D(mess,p*.0068+o1*.8+(l2-.5)*.09).a;lace=mix(lace,texture2D(mess,vec2(p.y,-p.x)*.0117-o1).a,.42);float edge=smoothstep(mix(13.,34.,S.b),3.,deepk+(l2-.5)*26.*S.b),line=pow(1.-k,2.2)*smoothstep(0.,.06,k)*roll*(.22+.85*l2),cap=smoothstep(.80,1.,r1.b*.62+r2.b*.46)*.5*smoothstep(5200.,900.,dist)*smoothstep(90.,240.,dp)*S.b;
am=clamp(max(max(edge*1.1,line),cap),0.,1.);foam=smoothstep(1.-am,1.5-am,lace*.88+.12*l2)*smoothstep(0.,.1,am)*.86;foam=mix(foam,am*.62,smoothstep(700.,2600.,dist));}
c=mix(c,(amb*1.0+sunC*.36*sh)*.93,foam);
float al=max(1.-exp(-deepk*.050),foam);al=mix(al,1.,smoothstep(3000.,9000.,dist))*smoothstep(-2.,4.,deepk);
vec4 o=done(c,w);
/* far out the sea is the sky's own color, so there is no line where it ends */
float f=smoothstep(3500.,24000.,dist);if(f>0.){vec3 z=skyAt(normalize(vec3(-V.x,.004,-V.z)),2.)*dim;o.rgb=mix(o.rgb,raw>.5?sqrt(z/(1.+z)):toEye(film(z)),1.-(1.-f)*(1.-f));}
gl_FragColor=vec4(o.rgb*al,al);}`.replace("M_(p)", "(texture2D(mess,p*.0009).r-.5)*.9") });
    const x = new T.Mesh(g, mat); x.name = "sea"; x.frustumCulled = false; x.matrixAutoUpdate = false; x.renderOrder = 6; const wrap = (v) => v - Math.floor(v);
    return { x, tick(dt, t) { const s = calm ? 7.3 : t; U.tm.value = s % 6000; U.o1.value.set(wrap(s * -0.0034), wrap(s * 0.0021)); U.o2.value.set(wrap(s * 0.0102), wrap(s * -0.0086)); }, tier() {}, info: () => ({ sea: I.length / 3, shore: D.lines }), end() { g.dispose(); mat.dispose(); rip.dispose(); D.t.dispose(); } };
}
