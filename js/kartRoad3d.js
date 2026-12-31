/* ==========================================
   Anchor Board — the roads of kart country as you see them (Dec 26 2026, QUEUE 404): asphalt with a worn racing line, edge lines and curbs on the bends, dirt with two ruts, the wooden bridge over the inlet, the
   tunnel through the Kettle, and the two ends of the leap. js/kartLand3d.js puts them on the hills.
     await makeRoads(use) -> { meshes, shines (the lanterns' glow), live() (the shadows are drawn: from now on only what is in view), tick(dt, t, P), tier(k), info(), end() }
     use: what js/kartLand3d.js hands over: { T, M, A, S, W, F (uniforms), rank, rest, at(x, z) (the ground as drawn), kinds, stream, planes, sees, EARTH, EARTH_V, ARCH }
   All eight roads are one list of points and one draw. A cut across a road has four points: its two edges (as far out as js/kartMap.js surface() still counts as road) and two more that go down into the ground, colored like
   the ground there. Everything else (lines, curbs, ruts, planks, the start line) is worked out dot by dot from two numbers every point carries: how far along the road it is and how far left of its middle.
   Where a link meets a loop the loop is what a kart stands on (surface()), so the link dips under the loop's edge there and the loop leaves its line and curbs out.
   The bridge and the leap are shapes like all others (js/fairSkin.js), with plainer versions for far off. The tunnel is lit by its lanterns alone, worked out once, point by point.
========================================== */
import { LOOPS } from "./kartMap.js?v=1";
import * as G from "./shape3d.js?v=2";
import { made } from "./coastSkin.js?v=10";
import { flat, lodJoin, LOOSE } from "./fairSkin.js?v=7";
import { dice, worn, CEDAR, IRON, CREAM, WARM } from "./townKit.js?v=9";
const { mul, unit, cross, sub, lerp, WORLD } = G, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, u) => a + (b - a) * u, smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
/** The round of cut stones at a mouth, as portal() in js/kartWildParts.js draws it; g: so much outside it. */
const MOUTH = (u, half, high, g) => { const spring = high - half * 0.86, h = half + g; if (u < 0.24) return [h, mix(-60, spring, u / 0.24)]; if (u > 0.76) return [-h, mix(-60, spring, (1 - u) / 0.24)]; const a = ((u - 0.24) / 0.52) * Math.PI; return [h * Math.cos(a), spring + (high + g - spring) * Math.sin(a)]; };
const OUT = 34, FOOT = 44, PIECE = 16, LEVELS = 5, TOL = [0.0014, 0.0024, 0.0055], [ASPHALT, DIRT, WOOD, DECK] = [0, 1, 2, 3];
const LAMP_EVERY = 640, LAMP_UP = 296, LAMP_IN = 66;

export async function makeRoads({ T, M, A, S, W, F, rank, rest, at, kinds, stream, planes, sees, EARTH, EARTH_V, ARCH }) {
    const roads = Object.values(W.roads), ends = [], meshes = [], shines = [], { harbor, pine, kettle } = W.roads, [t0, t1] = pine.tubes[0], [b0, b1] = harbor.decks[0], [g0, g1] = kettle.gaps[0];

    /* ---------- the tunnel's lanterns, and the light they give ---------- */
    const lamps = []; { const n = Math.round((t1 - t0) / LAMP_EVERY); for (let i = 0; i <= n; i++) { const s = t0 + 130 + ((t1 - t0 - 260) * i) / n; for (const q of [1, -1]) lamps.push({ s, p: pine.place(s, q * (pine.half - LAMP_IN), LAMP_UP) }); } }
    const lit = (p, n, s) => { let o = 0; for (const l of lamps) { if (Math.abs(l.s - s) > 1300) continue; const x = l.p[0] - p[0], y = l.p[1] - p[1], z = l.p[2] - p[2], r = Math.hypot(x, y, z) + 1; o += (Math.max(0, (n[0] * x + n[1] * y + n[2] * z) / r) * 0.8 + 0.2) / (1 + (r * r) / 26000); } return o; };
    /** How much of the sky is left at s in the tunnel: 1 outside, next to nothing within. */
    const day = (r, s) => { if (r !== pine) return 1; const d = Math.min(s - t0, t1 - s); return d < -260 ? 1 : d < 0 ? mix(0.5, 1, smooth(-d / 260)) : 0.02 + 0.48 * Math.exp(-d / 330); };

    /* ---------- where the roads meet, where the curbs go, where everybody drives ---------- */
    const meets = Object.fromEntries(roads.map((r) => [r.id, []])); for (const r of roads) if (r.link) r.link.forEach((id, e) => { const q = W.roads[id], l = []; for (const a of [-r.half, r.half]) { let s = e ? r.len : 0; for (let i = 0; i < 60; i++) { const p = r.place(s, a), h = q.near(p[0], p[2]); if (h.d > 6 || i === 59) { l.push(h); break; } s += e ? -20 : 20; } } const m = q.near(...((p) => [p[0], p[2]])(r.place(e ? r.len - q.half - 60 : q.half + 60, 0))); meets[id].push({ s0: Math.min(m.s, l[0].s, l[1].s), s1: Math.max(m.s, l[0].s, l[1].s), side: Math.sign(m.a), dirt: r.kind === "dirt" }); });
    /** 1 where another road comes in on that side. low: what an asphalt one counts for, as it brings no dirt. */
    const opened = (r, s, side, low = 1) => { let o = 0; for (const m of meets[r.id]) if (m.side === side) o = Math.max(o, (m.dirt ? 1 : low) * (1 - smooth(Math.max(r.gap(s, m.s0), r.gap(m.s1, s)) / 90))); return o; };
    const lines = {}, curbs = {}; for (const id of LOOPS) {
        const r = W.roads[id], n = r.n, o = new Float32Array(n), most = r.half - 96, ix = (i) => ((i % n) + n) % n, K = 9; for (let turn = 0; turn < 140; turn++) for (let i = 0; i < n; i++) { const a = ix(i - K), b = ix(i + K), x = (r.X[a] + r.TZ[a] * o[a] + r.X[b] + r.TZ[b] * o[b]) / 2 - r.X[i], z = (r.Z[a] - r.TX[a] * o[a] + r.Z[b] - r.TX[b] * o[b]) / 2 - r.Z[i]; o[i] = clamp(mix(o[i], x * r.TZ[i] - z * r.TX[i], 0.8), -most, most); }
        lines[id] = (s) => { const v = r.wrap(s) / r.step, i = Math.floor(v); return mix(o[ix(i)], o[ix(i + 1)], v - i); }; await rest();
        const c = [new Uint8Array(n), new Uint8Array(n)]; if (r.kind === "asphalt") { const k = (i) => r.curv(ix(i) * r.step), bend = (i) => (k(i) > 1 / 3000 ? 1 : k(i) < -1 / 3000 ? -1 : 0); for (let i = 0; i < n; i++) { const q = bend(i); if (!q) continue; for (let j = -3; j <= 3; j++) c[q > 0 ? 0 : 1][ix(i + j)] = 1; if (!bend(i + 1) || bend(i + 1) !== q) for (let j = -6; j <= 12; j++) if (Math.abs(k(i)) > 1e-5) c[q > 0 ? 1 : 0][ix(i + j)] = 1; } }
        for (const L of c) for (let i = 0; i < n; i++) if (L[i] && !L[ix(i - 1)]) { let m = 0; while (m < n && L[ix(i + m)]) m++; if (m < 11) for (let j = 0; j < m; j++) L[ix(i + j)] = 0; }   // no crumbs
        curbs[id] = (s, side) => { if (W.part(r, s) || r === kettle && Math.min(Math.abs(r.gap(s, g0)), Math.abs(r.gap(s, g1))) < 640) return 0; const L = c[side > 0 ? 0 : 1], v = r.wrap(s) / r.step, i = Math.floor(v); return mix(L[ix(i)], L[ix(i + 1)], v - i) * (1 - opened(r, s, side)); };
    }

    /* ---------- the points: cuts across every road, in runs of one kind ---------- */
    const P = [], Nn = [], K = [], U = [], E = [], Z = [], pieces = []; let nv = 0;
    const kindOf = (r, s) => (W.part(r, s) === 1 ? WOOD : r === kettle && ((s > g0 - 560 && s <= g0) || (s >= g1 && s < g1 + 330)) ? DECK : r.kind === "dirt" ? DIRT : ASPHALT);
    for (const r of roads) {
        const marks = new Set([0, r.len]); if (r === harbor) [b0, b1].forEach((s) => marks.add(s)); if (r === kettle) [g0 - 560, g0, g1, g1 + 330].forEach((s) => marks.add(s)); if (r.closed) marks.add(r.len / 2); const fixed = [...marks].sort((a, b) => a - b);
        for (let m = 0; m < fixed.length - 1; m++) {
            const s0 = fixed[m], s1 = fixed[m + 1], mid = (s0 + s1) / 2; if (r === kettle && mid > g0 && mid < g1) continue; const kind = kindOf(r, mid), cuts = [s0]; for (let i = Math.ceil((s0 + 12) / r.step); i * r.step < s1 - 12; i++) cuts.push(i * r.step); cuts.push(s1);
            const e = kind === WOOD ? r.half + 10 : kind === DECK ? r.half + OUT : r.link ? r.half + 8 : r.half + OUT, base = nv;
            // a link's sides end where they run into a loop, a little under its edge
            const inLoop = (x, z) => r.link.reduce((m, id) => Math.min(m, W.roads[id].near(x, z).d), 1e9), side = (s, o) => { if (!r.link) return o; let p = r.place(s, o); if (inLoop(p[0], p[2]) >= 4) return o; p = r.place(s, -o); if (inLoop(p[0], p[2]) < 4) return o; let u = 0, v = 1; for (let i = 0; i < 9; i++) { const m = (u + v) / 2; p = r.place(s, o * (1 - 2 * m)); if (inLoop(p[0], p[2]) < 4) u = m; else v = m; } return o * (1 - 2 * v); };
            if (r.link) { const hid = (s) => [-1, 1].every((a) => { const p = r.place(s, a * e); return inLoop(p[0], p[2]) < -20; }); while (hid(cuts[0])) cuts.shift(); while (hid(cuts[cuts.length - 1])) cuts.pop(); }
            for (const s of cuts) {
                const back = r.closed && mid > r.len / 2 ? s - r.len : r.link ? s + 2000 : s, d = r.dir(s >= r.len && r.closed ? r.len - 1e-6 : s), up = (r.y(r.closed ? s : Math.min(r.len, s + 25)) - 0, (r.y(s + 25) - r.y(s - 25)) / 50), b = r.bank(s), nor = unit([-(d[0] * up + d[1] * b), 1, -(d[1] * up - d[0] * b)]), open = day(r, s), line = lines[r.id] ? lines[r.id](s) : 0;
                for (const a of [-1, 0, 1, 2]) {
                    const sd = a < 1 ? 1 : -1, far = a === -1 || a === 2, off = side(s, sd * e) + (far ? sd * (kind >= WOOD ? 0.5 : FOOT) : 0), p = r.place(s, off); let y = p[1];
                    if (r.link) for (const id of r.link) { const q = W.roads[id], h = q.near(p[0], p[2]), into = h.d < OUT + 2; if (into) y = q.y(h.s) + q.bank(h.s) * clamp(h.a, -q.half - OUT, q.half + OUT) - 1.6 - 0.22 * clamp(4 - h.d, 0, 60); }
                    if (far) y = kind >= WOOD ? y - 24 : W.part(r, s) === 2 ? y - 30 : Math.min(at(p[0], p[2]) - 5, y + 60);
                    const k = kinds(p[0], p[2], y); P.push(p[0], y, p[2]); Nn.push(...nor.map((v) => Math.round(v * 32767)), 0); K.push(Math.round(k[0] * 255), Math.round(k[1] * (open > 0.9 ? 255 : 0)), Math.round(k[2] * 255), 242); U.push(off, back, r.half, line);
                    E.push(...[1, -1].map((q) => Math.round(255 * (r.closed && kind === ASPHALT ? curbs[r.id](s, q) : 0))), ...[1, -1].map((q) => Math.round(255 * opened(r, s, q, 0.5)))); Z.push(kind + (r.link ? 10 : 0), open, r === pine && open < 0.99 ? lit(p, nor, s) : 0); nv++;
                }
            } await rest();
            for (let i = 0; i < cuts.length - 1; i += PIECE) { const n = Math.min(PIECE, cuts.length - 1 - i), q = { base: base + i * 4, n, box: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], off: [0] }; for (let k = q.base; k < q.base + (n + 1) * 4; k++) for (let c = 0; c < 3; c++) { q.box[c] = Math.min(q.box[c], P[k * 3 + c]); q.box[c + 3] = Math.max(q.box[c + 3], P[k * 3 + c]); }
                for (let l = 1; l < LEVELS; l++) { const st = 1 << l; let off = q.off[l - 1]; for (let j = 0; j <= n; j++) { const j0 = Math.floor(j / st) * st, j1 = Math.min(n, j0 + st), f = j1 > j0 ? (j - j0) / (j1 - j0) : 0; for (const c of [1, 2]) { const p = (q.base + j * 4 + c) * 3, u = (q.base + j0 * 4 + c) * 3, v = (q.base + j1 * 4 + c) * 3; off = Math.max(off, Math.hypot((P[u] + (P[v] - P[u]) * f - P[p]) * 0.6, (P[u + 1] + (P[v + 1] - P[u + 1]) * f - P[p + 1]) * 1.3, (P[u + 2] + (P[v + 2] - P[u + 2]) * f - P[p + 2]) * 0.6)); } } q.off.push(off); } pieces.push(q); }
        }
    }
    const g = new T.BufferGeometry(), set = (k, a, n, norm) => g.setAttribute(k, new T.BufferAttribute(a, n, !!norm)); set("position", new Float32Array(P), 3); set("normal", new Int16Array(Nn), 4, true); set("k", new Uint8Array(K), 4, true); set("u", new Float32Array(U), 4); set("e", new Uint8Array(E), 4, true); set("z", new Float32Array(Z), 3);
    const st = stream(T, g, pieces.reduce((n, q) => n + q.n * 18, 0) + 24);
    const mat = new T.ShaderMaterial({ uniforms: Object.assign({}, F, A), vertexShader: EARTH_V + `attribute vec4 u,e;attribute vec3 z;uniform float pull;varying vec2 q;varying vec2 h;varying vec4 E;varying vec2 Z;flat varying float kd;
void main(){w=position;n=normal.xyz;K=k;q=u.xy;h=u.zw;E=e;kd=mod(z.x,10.);Z=z.yz;mat4 m=projectionMatrix*viewMatrix;gl_Position=m*vec4(w,1.);if(pull>0.){vec4 o=m*vec4(mix(w,cameraPosition,pull*(z.x>9.?.4:1.)),1.);gl_Position.z=o.z/o.w*gl_Position.w;}}`,   // pull: drawn as if a little nearer, so a plainer hill far off never shows through a road; a link less so than a loop, which lies over it where they meet
        fragmentShader: EARTH + `varying vec2 q;varying vec2 h;varying vec4 E;varying vec2 Z;flat varying float kd;
vec3 check(vec3 a,float s,float A,float D,float f){float far=max(fwidth(A),.6)/43.,b=smoothstep(66.,64.,abs(s))*smoothstep(-56.,-58.,D);vec2 c=vec2(A,s)/43.;c=abs(fract(c*.5)-.5)*2.-.5;c=clamp(c/(far*1.4+.02),-.5,.5);float k=.5-2.*c.x*c.y;return mix(a,mix(vec3(.028),vec3(.70,.65,.54),k)*(.86+f*.3),b*.96);}
void main(){ready();float A_=q.x,s=q.y,D=abs(A_)-h.x,big=M1.r-.5,mid=M2.g-.5,fin=M2.b-.5,wet=0.,gloss=0.;bool L=A_>0.;float curb=L?E.x:E.y,op0=L?E.z:E.w,op=min(1.,op0*2.),dust=smoothstep(.5,1.,op0);vec3 g=normalize(n),e=cameraPosition-w,N=g,a;float l=length(e);e/=l;
float rl=A_-h.y,aa=fwidth(A_);vec2 gx=vec2(dFdx(A_),dFdy(A_)),sx=vec2(dFdx(s),dFdy(s));if(abs(sx.x)+abs(sx.y)>900.)sx=vec2(0.);vec3 left=cross(PY,g)*gx.x+cross(g,PX)*gx.y;left/=max(length(left),1e-6);left*=sign(dot(cross(PX,PY),g));float over=0.;
if(kd<.5){vec4 t=TX(3.,w.xz,.0152),t2=TX(3.,w.zx,.00135);a=vec3(.074,.076,.088)*(.35+t.r*1.45)*(1.+big*.45+mid*.25)*(.62+t2.r*.80);float m=exp(-rl*rl/8800.)*(.8+mid*.8),two=exp(-pow((abs(rl)-34.)/15.,2.));a*=1.-.30*m-.16*two*(.5+M2.b);a=mix(a,a*vec3(1.4,1.22,1.),smoothstep(-190.,-30.,D+mid*90.)*.55);gloss=.5+.5*m;
N=normalize(g+(vec3(t.b,0.,t.a)-vec3(.502,0.,.502))*.55);
float ln=smoothstep(8.+aa*.7,8.-aa*.7,abs(D+61.))*min(1.,9./(aa+.01))*(1.-op);a=mix(a,vec3(.66,.61,.50)*(.8+t.r*.4),ln*(.80+.5*fin));a=check(a,s,A_,D,fin);
if(dust>.01){float dirt=dust*smoothstep(-260.,0.,D+mid*170.+fin*50.)*.85;a=mix(a,vec3(.235,.145,.075)*(.5+t.r),dirt);gloss*=1.-dirt;}
float x=(D-34.+84.*curb)/84.;if(curb>.03&&x>0.){float f=s/108.,sa=(abs(sx.x)+abs(sx.y))/108.+.004,p=clamp((abs(fract(f*.5)-.5)*2.-.5)/(sa*2.),-.5,.5)+.5,sm=abs(fract(f)-.5)*2.;a=mix(vec3(.50,.062,.036),vec3(.70,.62,.49),p)*(.80+.42*t.r)*(1.+fin*.25);a*=1.-.55*smoothstep(1.-sa*2.-.035,1.-sa*.5,sm)*smoothstep(.12,.02,sa);a*=1.-.25*exp(-rl*rl/30000.)-.22*smoothstep(.12,.0,x);
N=normalize(N+left*(L?1.:-1.)*(-.42*smoothstep(.26,.0,x)+.34*smoothstep(.72,1.,x)));gloss=.35;}
over=mix(D-9.-fin*30.-mid*12.,D-OUTER,smoothstep(.02,.12,curb));over=smoothstep(-4.-aa,4.+aa,over);if(op>.0&&dust<.01)over*=1.-op*step(D,OUTER);
}else if(kd<1.5){vec4 t=TX(4.,w.zx,.0079),t3=TX(3.,w.xz,.0118);a=vec3(.285,.168,.082)*(t.r*1.55+t3.r*.42)*(1.+big*.35+mid*.45);float link=step(1000.,s)*step(h.x,250.),r1=A_-h.y+mid*22.,k1=exp(-pow((abs(r1)-47.)/19.,2.)),r2=A_-h.y*.45+58.*sin(s*.0019+1.),k2=exp(-pow((abs(r2)-49.)/15.,2.))*(1.-link);
a*=1.-.40*k1-.20*k2*(.6+M2.b*.7);float loose=smoothstep(-150.,-30.,D+mid*70.);a=mix(a,a*vec3(1.22,1.20,1.16),loose);a*=1.+smoothstep(26.,.0,abs(r1))*.12;
N=normalize(g+vec3(t.a-.502,0.,t.b-.502)*(1.1+loose)+left*(clamp((abs(r1)-47.)/19.,-1.,1.)*k1*sign(r1))*.42);a=check(a,s,A_,D+8.,fin);
over=smoothstep(-13.,13.,D+14.-fin*56.-mid*52.)*(1.-dust*.8);over=max(over,link*smoothstep(20.,8.,abs(A_)+fin*26.+mid*10.)*.8);if(Z.x<.6)over=0.;
}else{float f=s/29.,id=floor(f),r=fract(sin(id*12.9898)*43758.5),j=(r-.5)*320.,r5=fract(r*17.+step(j,A_)*.37),ff=fract(f),sa=(abs(sx.x)+abs(sx.y))/29.;vec4 t=textureGrad(skin,vec3(s*.0125,A_*.0105+r5*7.,0.),vec2(sx.x*.0125,gx.x*.0105),vec2(sx.y*.0125,gx.y*.0105));
a=mix(vec3(.205,.128,.070),vec3(.330,.225,.135),r5)*(t.r*2.05)*(vec3(1.)+vec3(.3,.02,-.35)*(t.g-.5));float near=smoothstep(.5,.12,sa);a*=mix(.80,mix(.24,1.,smoothstep(.0,.075+sa,ff)*smoothstep(1.,.925-sa,ff)),near);a*=1.-.5*near*smoothstep(2.4,1.2,abs(A_-j));a*=1.-.55*near*smoothstep(3.2,1.8,length(vec2(abs(fract(A_/148.)-.5)*148.-5.,(abs(ff-.5)-.24)*29.)));
a*=1.-.22*exp(-rl*rl/12000.);N=normalize(g+left*(t.b-.502)*.6);gloss=.25;if(kd>2.5){float v=s+abs(A_)*.85,k=fract(v/190.);k=smoothstep(.02,.05,k)*smoothstep(.46,.43,k)*smoothstep(-30.,-34.,D);a=mix(a,vec3(.72,.52,.13)*(.55+t.r*.9),k*(.72+fin*.6)*near);}if(D>OUTER+.02)a*=.4;}
if(over>0.){vec3 N2,b=earth(g,K,D-dust*60.,N2,wet);a=mix(a,b,over);N=normalize(mix(N,N2,over));gloss*=1.-over;}
if(l>2600.)N=normalize(mix(N,g,smoothstep(2600.,7000.,l)));float o=K.w*Z.x*(Z.x>.95?mix(.45,1.,skyOn(w)):1.);vec3 c=shine(a,N,g,e,o,over*.6)+a*vec3(2.5,1.66,.96)*Z.y;
if(lvl<1.5&&gloss>.02){float nv=max(.02,dot(N,e)),fr=.025+.34*pow(1.-nv,4.);vec3 m=reflect(-e,N),H=normalize(e+sunD);float nh=max(0.,dot(N,H)),k=nh*nh*(.13-1.)+1.;c+=(airAt(normalize(vec3(m.x,abs(m.y)+.03,m.z)))*fr*o+sunC*SH*max(0.,dot(N,sunD))*min(.13/(k*k),6.)*fr*.55)*gloss;}
gl_FragColor=done(c,w);}`.replaceAll("OUTER", OUT.toFixed(1)) });
    mat.polygonOffset = true; mat.polygonOffsetFactor = 2; mat.polygonOffsetUnits = 8; const road = new T.Mesh(g, mat); road.name = "road"; road.frustumCulled = false; road.matrixAutoUpdate = false; road.renderOrder = 3; meshes.push(road); ends.push(() => { g.dispose(); mat.dispose(); });
    let on = false, tier = rank; const L = new Float64Array(24);
    road.onBeforeRender = (_r, _s, cam) => {
        const a = st.a, e = cam.position; let n = 0, key = 0; if (on) planes(cam, L);
        for (let i = 0; i < pieces.length; i++) { const q = pieces[i], b = q.box; let l = 0; if (on) { if (!sees(L, ...b)) continue; const d = Math.hypot(Math.max(0, b[0] - e.x, e.x - b[3]), Math.max(0, b[1] - e.y, e.y - b[4]), Math.max(0, b[2] - e.z, e.z - b[5])) * TOL[tier]; while (l < LEVELS - 1 && q.off[l + 1] < d) l++; } key = (key * 31 + i * 5 + l) % 4294967291; const m = 1 << l;
            for (let j = 0; j < q.n; j += m) { const u = q.base + j * 4, v = q.base + Math.min(q.n, j + m) * 4; for (let c = 0; c < 3; c++) { a[n++] = u + c; a[n++] = v + c + 1; a[n++] = v + c; a[n++] = u + c; a[n++] = u + c + 1; a[n++] = v + c + 1; } } }
        st.end(n, key);
    }; await rest();

    /* ---------- timber: the bridge and the two ends of the leap ---------- */
    const works = [], build = (shapes, name) => { const j = lodJoin(shapes, LOOSE[rank]), x = S.mesh(j, S.solid), b = j.box; x.name = name; x.matrixAutoUpdate = false; x.geometry.setDrawRange(...j.runs[0]); meshes.push(x); works.push({ x, runs: j.runs, b }); };
    const plain = () => { const was = G.detail([0.7, 0.5, 0.36][rank]); try { return flat(); } finally { G.detail(was); } }, beam = (f, p, q, w, h, col, e = 0.8, ends2 = true) => { const z = unit(sub(q, p)), x = unit(cross([0, 1, 0], Math.abs(z[1]) > 0.98 ? [1, 0, 0] : z)); f.beam(lerp(p, q, 0.5), [x, cross(z, x), z], [w, h, Math.hypot(...sub(q, p)) / 2], col, e, { ends: ends2 }); }, rnd = dice(77), old = () => mul(worn(rnd), 0.9);
    {
        const f = plain(), r = harbor, len = b1 - b0, n = Math.round(len / 122), s = (i) => b0 + (len * i) / n, edge = r.half - 2; for (let i = 0; i <= n; i++) for (const q of [1, -1]) { beam(f, r.place(s(i), q * edge, -26), r.place(s(i), q * edge, 74), 6.5, 6.5, old(), 0.7); f.beam(r.place(s(i), q * edge, 76), WORLD, [8.5, 2.6, 8.5], CREAM, 1); }
        for (const q of [1, -1]) for (let i = 0; i < n; i++) { for (const [u, w, h, c] of [[63, 3.2, 6.5, mul(CREAM, 0.95)], [35, 2.4, 5, old()], [8, 5, 7, old()]]) beam(f, r.place(s(i), q * (edge - 8), u), r.place(s(i + 1), q * (edge - 8), u), w, h, c, 0, false); }
        build([made("wood", f.done())], "bridge rails"); await rest();
        const u = plain(), m = Math.round(len / 244), z = (i) => b0 + 40 + ((len - 80) * i) / m; for (const a of [-300, -100, 100, 300]) for (let i = 0; i < m; i++) beam(u, r.place(z(i), a, -26), r.place(z(i + 1), a, -26), 8, 14, mul(old(), 0.7), 0);
        for (let i = 0; i <= m; i++) { beam(u, r.place(z(i), -332, -50), r.place(z(i), 332, -50), 12, 11, old(), 1); const feet = [-300, -100, 100, 300].map((a) => { const top = r.place(z(i), a, -40), b = r.place(z(i), a * 1.06, 0), y = W.ground(b[0], b[2]) - 30; if (y > top[1] - 6) return null; const foot = [b[0], y, b[2]]; u.beam(lerp(top, foot, 0.5), [unit(sub(r.place(z(i), 10), r.place(z(i), 0))), [0, 1, 0], unit(cross(unit(sub(r.place(z(i), 10), r.place(z(i), 0))), [0, 1, 0]))], [11, (top[1] - y) / 2, 11], [mul(old(), 0.5), old()], 2.6, { low: false }); return [top, foot]; });
            for (let k = 0; k < 3; k++) if (feet[k] && feet[k + 1] && feet[k][0][1] - feet[k][1][1] > 70 && i > 0 && i < m) { const wet = Math.max(feet[k][1][1] + 20, -48); beam(u, feet[k][0], [feet[k + 1][1][0], wet, feet[k + 1][1][2]], 3.4, 7, mul(old(), 0.9), 0); beam(u, feet[k + 1][0], [feet[k][1][0], wet, feet[k][1][2]], 3.4, 7, mul(old(), 0.9), 0); } }
        build([made("wood", u.done())], "bridge piles"); await rest();
    }
    {
        const r = kettle, one = (at0, out, y1, f) => { const wide = r.half + OUT, S0 = at0; // a header beam, posts and struts down to the rock, and boards that end where they broke
            beam(f, r.place(S0 - out * 5, -wide, -16), r.place(S0 - out * 5, wide, -16), 8, 15, old(), 1.5); beam(f, r.place(S0 - out * 130, -wide, -20), r.place(S0 - out * 130, wide, -20), 8, 13, old(), 1);
            for (let k = 0; k <= 5; k++) { const a = -wide + 14 + ((2 * wide - 28) * k) / 5, top = r.place(S0 - out * 6, a, -26), low = r.place(S0 + out * 4, a, 0), y = W.ground(low[0], low[2]) - 24; if (y < top[1] - 8) beam(f, [low[0], y, low[2]], top, 9, 9, old(), 1.6); const e = r.place(S0 + out * y1, a * 1.02, 0), gy = W.ground(e[0], e[2]) - 20; if (y1 && gy < top[1] - 60) beam(f, [e[0], gy, e[2]], r.place(S0 - out * 8, a, -30), 8, 9, old(), 1.4); } };
        const f = plain(); one(g0, 1, 74, f); one(g1, -1, 0, f); for (let a = -r.half - 26, k = 0; a < r.half + 30; k++) { const w = 9 + 5 * rnd(), l = k % 4 === 3 ? 6 : 14 + 62 * rnd() ** 1.6, p = r.place(g0 - 30, a + w, -4.6), d = r.dir(g0), up = (r.y(g0) - r.y(g0 - 40)) / 40, q = [p[0] + d[0] * (30 + l), p[1] + (30 + l) * up - l * 0.09 * rnd(), p[2] + d[1] * (30 + l)]; beam(f, p, q, w - 1, 2.4, old(), 0.6); a += 2 * w; }
        for (const [s0, s1] of [[g0 - 560, g0 - 4], [g1 + 4, g1 + 330]]) for (const q of [1, -1]) { const m = Math.round((s1 - s0) / 110); for (let i = 0; i < m; i++) beam(f, r.place(mix(s0, s1, i / m), q * (r.half + 26), 7), r.place(mix(s0, s1, (i + 1) / m), q * (r.half + 26), 7), 6, 7, mul(CREAM, i % 2 ? 0.95 : 0.9), 1); }
        build([made("wood", f.done())], "leap"); await rest();
    }

    /* ---------- the tunnel: rock, ribs of timber, lanterns ---------- */
    {
        const r = pine, B = { p: [], n: [], c: [], k: [], i: [] }, AIRY = [0.42, 0.52, 0.78], NU = rank > 1 ? 14 : 20, cutsAt = (() => { const l = [-111, 40, 105, 175, 250], n = Math.round((t1 - t0 - 500) / (rank > 1 ? 150 : 106)); return [...l.map((v) => t0 + v), ...Array.from({ length: n - 1 }, (_, i) => t0 + 250 + ((t1 - t0 - 500) * (i + 1)) / n), ...l.reverse().map((v) => t1 - v)]; })(), rows = cutsAt.length - 1, half = r.half + 40 - 28, at3 = (s, u, off) => { let [a, y] = ARCH(u, half), k = 1 + off / 300; const f = 1 - smooth((Math.min(s - t0, t1 - s) - 60) / 190); if (f > 0) { const [a2, y2] = MOUTH(u, r.half + 44, 460, off); a = mix(a * k, a2, f); y = mix(y > 200 ? 200 + (y - 200) * k : y, y2, f); k = 1; } const p = r.place(s, 0), d = r.dir(s), b = r.bank(s); return [p[0] + d[1] * a * k, r.y(s) + b * a + (y > 200 ? 200 + (y - 200) * k : y), p[2] - d[0] * a * k]; };
        const point = (p, n, c, k, s, ao = 1) => { const o = day(r, s), l = lit(p, n, s) * ao, sky = o < 0.03 ? 0 : (o - 0.02) * 0.85; B.p.push(...p); B.n.push(...n); B.c.push(...[0, 1, 2].map((q) => c[q] * (0.012 + sky * AIRY[q] + l * [1.62, 1.02, 0.52][q]))); B.k.push(...k); };
        const ground = (s, u) => { const e = 1e-3; void e; return [0.34, 0.255, 0.18].map((v) => v * (0.8 + 0.4 * Math.sin(s * 0.004 + u * 3) ** 2)); }, bump = (s, u) => 8 + 30 * (0.5 + 0.28 * Math.sin(s * 0.021 + u * 14) + 0.22 * Math.sin(s * 0.047 - u * 23 + 2)) * smooth(Math.sin(Math.PI * u) * 3);
        const ring = (j) => Array.from({ length: NU + 1 }, (_, i) => { const s = cutsAt[j], u = i / NU, e = Math.min(s - t0, t1 - s); return at3(s, u, e < 60 ? 12 : 12 + (bump(s, u) - 12) * smooth((e - 60) / 190)); }); let prev = ring(0), now = prev, next = ring(1), around = 0;
        for (let j = 0; j <= rows; j++) { const s = cutsAt[j]; around = 0; for (let i = 0; i <= NU; i++) { const p = now[i], e = sub(next[i], prev[i]), f = sub(now[Math.min(NU, i + 1)], now[Math.max(0, i - 1)]); let n = unit(cross(e, f)); const c = r.place(clamp(s, 0, r.len), 0, 180), inw = sub(c, p); if (n[0] * inw[0] + n[1] * inw[1] + n[2] * inw[2] < 0) n = mul(n, -1); if (i) around += Math.hypot(...sub(p, now[i - 1])); point(p, n, ground(s, i / NU), [s / 250, around / 250, 6], s); }
            prev = now; now = next; next = ring(Math.min(rows, j + 2)); if (j % 8 === 7) await rest(); }
        const W1 = NU + 1, face = (x, y, z) => { const a = sub(B.p.slice(y * 3, y * 3 + 3), B.p.slice(x * 3, x * 3 + 3)), b = sub(B.p.slice(z * 3, z * 3 + 3), B.p.slice(x * 3, x * 3 + 3)), n = cross(a, b), m = B.n.slice(x * 3, x * 3 + 3); if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) B.i.push(x, z, y); else B.i.push(x, y, z); };
        for (let j = 0; j < rows; j++) { for (let i = 0; i < NU; i++) { const k = j * W1 + i; face(k, k + W1, k + W1 + 1); face(k, k + W1 + 1, k + 1); } if (j % 16 === 15) await rest(); }
        for (const [s, q] of [[cutsAt[0], -1], [cutsAt[rows], 1]]) for (const f of [1, -1]) { const o = B.p.length / 3, d = r.dir(s); for (let i = 0; i <= NU; i++) for (const g of [3, 46]) point(at3(s, i / NU, g), [d[0] * q * f, 0, d[1] * q * f], [0.15, 0.13, 0.11], [i * 0.24, g / 230, 6], s); for (let i = 0; i < NU; i++) { const k = o + i * 2; face(k, k + 2, k + 3); face(k, k + 3, k + 1); } }   // mortar between the round's cut stones (portal() in js/kartWildParts.js)
        const rib = plain(), sAt = [], nr = Math.round((t1 - t0 - 200) / (LAMP_EVERY / 2)), wood = (p, q, w, h, s) => { const v0 = rib.done().p.length / 3; beam(rib, p, q, w, h, mul(CEDAR, 0.62 + 0.3 * rnd()), 0); sAt.push([v0, s]); };
        for (let i = 0; i <= nr; i++) { if (rank > 1 && i % 2) continue; const s = t0 + 100 + ((t1 - t0 - 200) * i) / nr, P5 = [[half - 8, -14], [half - 4, 236], [half * 0.63, 432], [-half * 0.63, 432], [-half + 4, 236], [-half + 8, -14]].map(([a, y]) => r.place(s, a, y)); wood(P5[0], P5[1], 11, 13, s); wood(P5[4], P5[5], 11, 13, s); { wood(P5[1], P5[2], 10, 11, s); wood(P5[3], P5[4], 10, 11, s); } wood(r.place(s, half * 0.72, 440), r.place(s, -half * 0.72, 440), 12, 13, s); await rest(); }
        for (const q of [1, -1]) for (let i = 0; i < nr; i += rank > 1 ? 2 : 1) { const s = (j) => t0 + 100 + ((t1 - t0 - 200) * j) / nr; wood(r.place(s(i), q * (half - 12), 62), r.place(s(Math.min(nr, i + (rank > 1 ? 2 : 1))), q * (half - 12), 62), 3.5, 9, s(i + 0.5)); }
        { const q = made("wood", rib.done()), o = B.p.length / 3; let z = 0; for (let v = 0; v < q.p.length / 3; v++) { while (z < sAt.length - 1 && sAt[z + 1][0] <= v) z++; const p = [q.p[v * 3], q.p[v * 3 + 1], q.p[v * 3 + 2]], near = r.near(p[0], p[2], sAt[z][1]); point(p, [q.n[v * 3], q.n[v * 3 + 1], q.n[v * 3 + 2]], [q.c[v * 3], q.c[v * 3 + 1], q.c[v * 3 + 2]], [q.k[v * 4], q.k[v * 4 + 1], 0], near.s); } for (const v of q.i) B.i.push(v + o); } await rest();
        const glass = plain(), iron = plain(); for (const l of lamps) { const [x, y, z] = l.p, d = r.dir(l.s), F3 = [[d[1], 0, -d[0]], [0, 1, 0], [d[0], 0, d[1]]], q = Math.sign((x - r.at(l.s)[0]) * d[1] - (z - r.at(l.s)[1]) * d[0]) || 1; glass.beam([x, y, z], F3, [9, 13, 9], WARM, 1.5); iron.beam([x, y + 16, z], F3, [11.5, 3, 11.5], IRON, 0); if (rank < 2) iron.beam([x, y - 15, z], F3, [10.5, 2, 10.5], IRON, 0); iron.beam(G.at([x, y + 34, z], F3, q * 26, 0, 0), F3, [30, 2.4, 2.4], IRON, 0); if (rank < 1) iron.beam([x, y + 26, z], F3, [1.4, 9, 1.4], IRON, 0); shines.push([x, y, z, 190, mul(WARM, 0.5), 20]); }
        { const q = made("metal", iron.done()), o = B.p.length / 3; for (let v = 0; v < q.p.length / 3; v++) { const p = [q.p[v * 3], q.p[v * 3 + 1], q.p[v * 3 + 2]]; point(p, [q.n[v * 3], q.n[v * 3 + 1], q.n[v * 3 + 2]], [0.06, 0.055, 0.05], [q.k[v * 4], q.k[v * 4 + 1], 9], r.near(p[0], p[2]).s, 0.5); } for (const v of q.i) B.i.push(v + o); }
        const bg = new T.BufferGeometry(); for (const [k, a, n] of [["position", B.p, 3], ["color", B.c, 3], ["k", B.k, 3]]) bg.setAttribute(k, new T.BufferAttribute(new Float32Array(a), n)); bg.setIndex(new T.BufferAttribute(new Uint16Array(B.i), 1)); bg.computeBoundingSphere();
        const bm = new T.ShaderMaterial({ uniforms: Object.assign({ skin: F.skin }, A), vertexShader: "attribute vec3 color,k;varying vec3 c,w;varying vec2 q;flat varying float m;void main(){w=position;c=color;q=k.xy;m=k.z;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}", fragmentShader: AIR_OF(EARTH) + "uniform mediump sampler2DArray skin;varying vec3 c,w;varying vec2 q;flat varying float m;void main(){vec4 t=texture(skin,vec3(q,m));float r=m>5.5&&m<6.5?.30+t.r*t.r*3.2:t.r*2.;gl_FragColor=done(c*r*(1.+(t.a-.502)*2.2)*(vec3(1.)+vec3(.3,.02,-.35)*(t.g-.5)),w);}" });
        const x = new T.Mesh(bg, bm); x.name = "tunnel"; x.matrixAutoUpdate = false; meshes.push(x); ends.push(() => { bg.dispose(); bm.dispose(); }); const y = S.mesh(glass.done(), S.lamp); y.name = "lanterns"; y.matrixAutoUpdate = false; meshes.push(y); works.tunnel = [x, y]; await rest();
    }

    /* ---------- what is worth drawing from here ---------- */
    const box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let s = t0; s <= t1; s += 200) { const p = pine.at(s); box[0] = Math.min(box[0], p[0] - 330); box[2] = Math.min(box[2], p[1] - 330); box[3] = Math.max(box[3], p[0] + 330); box[5] = Math.max(box[5], p[1] + 330); }
    const NEAR = [[1500, 3800, 9000], [1100, 2800, 7000], [700, 2000, 5000]]; let mine = false;
    function tick(dt, t, P2) {
        for (const q of works) { const b = q.b, d = Math.hypot(Math.max(0, b[0] - P2.x, P2.x - b[3]), Math.max(0, b[1] - P2.y, P2.y - b[4]), Math.max(0, b[2] - P2.z, P2.z - b[5])), l = d < NEAR[tier][0] ? 0 : d < NEAR[tier][1] ? 1 : d < NEAR[tier][2] ? 2 : 3; q.x.geometry.setDrawRange(...q.runs[l]); q.x.visible = q.runs[l][1] > 0 && d < 16000; }
        // the tunnel's inside: only from in it, or from before one of its mouths, looking in
        const inside = P2.x > box[0] && P2.x < box[3] && P2.z > box[2] && P2.z < box[5] && P2.y < 760, seen = inside || W.mouths.some((m) => { const x = P2.x - m.x, z = P2.z - m.z; return x * m.dx + z * m.dz > -200 && Math.hypot(x, z) < 6500; }); for (const x of works.tunnel) x.visible = seen;
        // the four lanterns nearest the camera light whatever drives by (js/coastLight.js lampsAt)
        if (inside) { let i0 = 0, best = 1e18; for (let i = 0; i < lamps.length - 3; i += 2) { const a = lamps[i].p, b = lamps[i + 2].p, d = (a[0] + b[0] - 2 * P2.x) ** 2 + (a[2] + b[2] - 2 * P2.z) ** 2; if (d < best) { best = d; i0 = i; } } for (let i = 0; i < 4; i++) { const p = lamps[i0 + i].p; A.lampP.value[i].set(p[0], p[1], p[2]); A.lampK.value[i] = 1.9; } mine = true; } else if (mine) { mine = false; for (let i = 0; i < 4; i++) A.lampK.value[i] = 0; }
    }
    return { meshes, shines, tick, live() { on = true; mat.polygonOffset = false; F.pull.value = 0.01; }, tier(k) { tier = k; }, info: () => ({ road: Math.round(st.count() / 3), works: works.map((q) => Math.round(q.x.geometry.drawRange.count / 3)) }), end() { ends.forEach((f) => f()); } };
}
/** The part of the ground's shader that every shape needs: the air and the picture's last step. */
const AIR_OF = (s) => s.slice(0, s.indexOf("precision highp sampler2DShadow"));
