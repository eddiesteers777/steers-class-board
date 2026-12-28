/* ==========================================
   Anchor Board — where Harbor Gridiron is played (Dec 27 2026): the grass with its yard lines, numbers, hash marks and end zones, two goal posts, and Harbor Kickoff's boards, stands, crowd and lamps
   (js/kickPitch.js solids and people) round a longer field. Quick on a student's Chromebook: four things to draw, about five thousand triangles, no lights of its own, and nothing painted bigger than the letters:
   the grass works out its own lines as it is drawn, so they are sharp at any distance and the line of scrimmage and the first down line cost nothing.

   makePitch(T, P, { level, calm, home, away, aniso }) -> { group, step(dt, hype), joy(n), colors(home, away), lines(los, mark), near(on) show the posts behind the student's own end zone, end(), tris }
     P: FIELD of js/snapField.js.  los, mark: x of the line of scrimmage and the first down line, or null
   shell(P) -> { V, Nn, C, K, I, bands } the stands and boards without soccer's things   posts(P, side) -> the same shape   letters() -> canvas   boards(big) -> canvas   paint(g, P, home, away) the lines on a canvas (js/snapSoft.js)
========================================== */
import * as M from "./vendor/three.more.min.js?v=1";
import { solids, people } from "./kickPitch.js?v=1";
import { YD } from "./snapField.js?v=1";
export { people }; const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; }, FONT = "'Bricolage Grotesque','Arial Black',Arial,sans-serif";
const lin = (h) => { const n = parseInt(h.slice(1), 16), f = (c) => Math.pow(c / 255, 2.2); return [f(n >> 16), f((n >> 8) & 255), f(n & 255)]; };
/** How big a painted number is, in yards: each figure's half width and half height, how far from the yard line and from the sideline its middle is. */
export const NUM = { w: 0.95, h: 1.45, off: 1.2, in: 8.2 }, WORD = ["HARBOR", "RIPTIDE"];

/** The numbers 0 to 5 in a row, and the two end zones' words. */
export function letters() {
    const c = canvas(1024, 512), g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 1024, 512); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; for (let i = 0; i < 6; i++) { g.save(); g.translate(i * 128 + 64, 88); g.scale(0.92, 1.12); g.font = "800 168px " + FONT; g.fillText(String(i), 0, 4); g.restore(); }
    WORD.forEach((t, i) => { g.save(); g.translate(512, 256 + i * 168); g.font = "800 150px " + FONT; g.scale(980 / g.measureText(t).width, 1.12); g.fillText(t, 0, 6); g.restore(); }); return c;
}
const WORDS = [["HARBOR GRIDIRON", "#0C1F4D", "#F7B32B"], ["y = mx + b", "#F7B32B", "#0C1F4D"], ["RIPTIDE STADIUM", "#F4F7FB", "#12295F"], ["10 YARDS A TRY", "#0F6E8C", "#FFFFFF"], ["HARBOR HOOPS", "#12295F", "#7FC4F2"], ["CHECK YOUR WORK", "#F4F7FB", "#C8293F"], ["HARBOR KICKOFF", "#C8293F", "#FFFFFF"], ["a² + b² = c²", "#0C1F4D", "#FFFFFF"]];
export function boards(big) { const W = big ? 2048 : 1024, c = canvas(W, W / 8), g = c.getContext("2d"), k = W / 2048; g.scale(k, k); WORDS.forEach(([t, bg, ink], i) => { const x = (i % 4) * 512, y = Math.floor(i / 4) * 128; g.fillStyle = bg; g.fillRect(x, y, 512, 128); g.fillStyle = ink; let z = 74; g.textAlign = "center"; g.textBaseline = "middle"; do { g.font = "800 " + z + "px " + FONT; z -= 3; } while (g.measureText(t).width > 452); g.fillText(t, x + 256, y + 64); }); return c; }

/** js/kickPitch.js builds the bowl; soccer's goals are put under the ground where nobody sees them, and left out with the corner flags. */
export function shell(P) {
    const S = solids({ k: "gridiron", hx: P.hx, hz: P.hz, run: P.run, goal: { hw: 1, h: -90, d: 8, post: 0.2 } }), I = [], flag = (i) => Math.abs(Math.abs(S.V[i * 3]) - P.hx) < 40 && Math.abs(Math.abs(S.V[i * 3 + 2]) - P.hz) < 40 && S.V[i * 3 + 1] < 100, out = (i) => S.V[i * 3 + 1] < -1 || flag(i) || (Math.abs(S.V[i * 3 + 2]) < 3 && S.V[i * 3 + 1] < 3 && Math.abs(Math.abs(S.V[i * 3]) - P.hx) < 20); for (let i = 0; i < S.I.length; i += 3) if (!out(S.I[i]) && !out(S.I[i + 1]) && !out(S.I[i + 2])) I.push(S.I[i], S.I[i + 1], S.I[i + 2]); return { ...S, I };
}
/** The goal posts at one end: a padded foot behind the line, a neck, the bar and two uprights, and an orange marker at each corner of the end zone. */
export function posts(P, side) {
    const V = [], Nn = [], C = [], K = [], I = [], G = P.post, gold = [255, 205, 40], pole = (a, b, r, col, n = 8) => { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), y = d.map((v) => v / l), h = Math.abs(y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x0 = [y[1] * h[2] - y[2] * h[1], y[2] * h[0] - y[0] * h[2], y[0] * h[1] - y[1] * h[0]], q = Math.hypot(...x0), X = x0.map((v) => v / q), Z = [X[1] * y[2] - X[2] * y[1], X[2] * y[0] - X[0] * y[2], X[0] * y[1] - X[1] * y[0]], s = V.length / 3; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 2, m = [0, 1, 2].map((c) => X[c] * Math.cos(t) + Z[c] * Math.sin(t)); for (const e of [a, b]) { V.push(...e.map((v, c) => v + m[c] * r)); Nn.push(...m); C.push(...col); K.push(0, 0, 0); } if (i < n) { const k = s + i * 2; I.push(k, k + 1, k + 3, k, k + 3, k + 2); } } };
    const x = side * P.hx, f = x + side * 95; pole([f, 0, 0], [f, 118, 0], 17, [18, 41, 95], 10); pole([f, 110, 0], [f, G.bar - 22, 0], G.r + 2, gold); pole([f, G.bar - 24, 0], [x, G.bar - 2, 0], G.r + 1, gold); pole([x, G.bar, -G.hw - G.r], [x, G.bar, G.hw + G.r], G.r, gold); for (const z of [-1, 1]) { pole([x, G.bar - 4, z * (G.hw + G.r)], [x, G.top, z * (G.hw + G.r)], G.r, gold); for (const e of [P.gx, P.hx]) pole([side * e, 0, z * (P.hz + 8)], [side * e, 27, z * (P.hz + 8)], 7, [255, 106, 26], 6); } return { V, Nn, C, K, I };
}
/** All the lines, numbers and end zones, on a canvas already set to the field's own units (x to the right, z down). */
export function paint(g, P, home, away) {
    const W = "#F2F6F3", box = (x, z, w, h) => g.fillRect(x - w / 2, z - h / 2, w, h); for (const [s, c] of [[-1, home], [1, away]]) { g.fillStyle = c; g.globalAlpha = 0.8; g.fillRect(s < 0 ? -P.hx : P.gx, -P.hz, P.hx - P.gx, P.hz * 2); g.globalAlpha = 0.95; } g.fillStyle = W;
    const wide = 100; g.fillRect(-P.hx - wide, -P.hz - wide, 2 * (P.hx + wide), wide); g.fillRect(-P.hx - wide, P.hz, 2 * (P.hx + wide), wide); g.fillRect(-P.hx - wide, -P.hz, wide, 2 * P.hz); g.fillRect(P.hx, -P.hz, wide, 2 * P.hz); for (let y = -50; y <= 50; y += 5) box(y * YD, 0, Math.abs(y) === 50 ? 16 : 8, 2 * P.hz); for (let y = -49; y < 50; y++) if (y % 5) for (const z of [-P.hz + 26, -P.hash, P.hash, P.hz - 26]) box(y * YD, z, 7, 34);
    g.textAlign = "center"; g.textBaseline = "middle"; for (let y = -40; y <= 40; y += 10) for (const s of [-1, 1]) { g.save(); g.translate(y * YD, s * (P.hz - NUM.in * YD)); if (s < 0) g.rotate(Math.PI); g.font = "800 " + 3.6 * YD + "px " + FONT; const n = String(50 - Math.abs(y)); g.fillText(n[0], -NUM.off * YD, 0); g.fillText(n[1], NUM.off * YD, 0); g.restore(); }
    WORD.forEach((t, i) => { g.save(); g.translate((i ? 1 : -1) * 55 * YD, 0); g.rotate(Math.PI / 2); g.font = "800 " + 6 * YD + "px " + FONT; g.scale(Math.min(1.5, (40 * YD) / g.measureText(t).width), 1); g.fillText(t, 0, 0); g.restore(); }); g.globalAlpha = 1;
}

const SOLID_V = "attribute vec3 aCol;attribute vec3 aK;varying vec3 vC;varying vec3 vK;varying vec3 vN;void main(){vC=pow(aCol,vec3(2.2));vK=aK;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
/* js/kickPitch.js has this one too: 0 plain, 1 the crowd, 2 the boards, 3 light */
const SOLID_F = `uniform sampler2D uPeople,uBoards;uniform float uT,uJoy,uHype,uRoll;uniform vec3 uHome,uAway;varying vec3 vC;varying vec3 vK;varying vec3 vN;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c;vec2 dx=dFdx(vK.yz),dy=dFdy(vK.yz);
if(vK.x<.5){vec3 n=normalize(vN);c=vC*(.5+.3*n.y+.55*max(0.,dot(n,normalize(vec3(-.45,.8,.3)))));}
else if(vK.x<1.5){vec2 id=floor(vK.yz),f=fract(vK.yz);float h=hash(id),h2=hash(id+17.3),h3=hash(id+41.7);vec3 seat=vC*(.35+.65*f.y);
float j=uJoy*abs(sin(uT*(6.+h*3.)+h*6.28))*.32+uHype*.05*(.5+.5*sin(uT*(1.5+h2*2.)+h*30.));vec2 q=vec2((floor((uJoy>.35?.5+.5*h2:h2*.999)*3.999)+clamp(f.x,.03,.97))*.25,clamp(f.y-j+.02,.015,.985));
vec3 m=textureGrad(uPeople,q,dx*vec2(.25,1.),dy*vec2(.25,1.)).rgb;float aisle=step(abs(mod(id.x,16.)-7.5),.6);
vec3 shirt=h3<.42?uHome:h3<.5?uAway:h3<.62?vec3(.75):mix(vec3(.3),.5+.5*cos(6.28*(h3*7.+vec3(0.,.33,.67))),.55)*.75;vec3 skin=mix(vec3(.82,.53,.36),vec3(.13,.06,.035),h2*h2),hair=mix(vec3(.02,.013,.01),vec3(.32,.17,.06),h*h*h);
vec3 who=seat*(1.-min(1.,m.r+m.g+m.b))+shirt*m.r+skin*m.g+hair*m.b;who=h<.05?seat:who;vec3 far_=mix(vC,mix(uHome*.5+uAway*.14,vec3(.3),.62),.62);float px=max(length(dx),length(dy));c=mix(who,far_,smoothstep(.28,.7,px));c=mix(c,vec3(.16,.18,.24)*(.6+.4*step(.5,fract(f.y*2.))),aisle);c*=.5+.1*uJoy;
c+=vec3(1.4)*uJoy*step(.9965,hash(id+floor(uT*7.)))*smoothstep(.45,.1,length(f-.5));}
else if(vK.x<2.5){float w=vK.y+uRoll,i=floor(w);vec2 q=vec2(fract(w),vK.z*.5+.5*step(1.,mod(i,2.)));c=pow(textureGrad(uBoards,q,dx*vec2(1.,.5),dy*vec2(1.,.5)).rgb,vec3(2.2))*.9;}
else c=vC*vK.y;
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
/* p in units, y in yards. band: how much of this dot a line of half width h at distance d covers, thinner than a dot or not */
const GRASS_F = `uniform sampler2D uL,uG;uniform vec3 uHome,uAway;uniform vec4 uP;uniform vec2 uX,uOn;uniform float uR;varying vec2 p;
float band(float d,float h,float w){return clamp((h-d)/w+.5,0.,1.)*min(1.,2.*h/w);}
float every(float x,float s){return abs(fract(x/s+.5)-.5)*s;}
void main(){vec2 a=abs(p),f=fwidth(p)+.001;float wx=f.x,wz=f.y,gx=uP.x,hx=uP.y,hz=uP.z,hash=uP.w;const float Y=${YD}.;
float s=p.x/(5.*Y),tri=abs(fract(s*.5)*2.-1.)*2.-1.,mow=clamp(tri*5.*Y/max(wx*2.,5.),-1.,1.);float g=texture2D(uG,p*.0105).r-.5,g2=texture2D(uG,p*.00137+.3).r-.5;
vec3 c=mix(vec3(.03,.178,.046),vec3(.05,.25,.062),.5+.5*mow);
float in_=step(a.x,hx)*step(a.y,hz),end_=in_*step(gx,a.x);vec3 T=p.x<0.?uHome:uAway;c=mix(c,T*.62+vec3(.004,.02,.006),end_*.86);
float line=0.,b=band(every(p.x,5.*Y),4.5,wx)*step(a.x,gx+3.);b=max(b,band(abs(a.x-gx),8.5,wx));line=b*step(a.y,hz);
float tick=band(every(p.x,Y),4.,wx)*step(a.x,gx);line=max(line,tick*max(band(abs(a.y-hash),17.,wz),band(abs(a.y-hz+26.),17.,wz)));
float side=max(band(abs(a.y-hz-50.),50.,wz)*step(a.x,hx+100.),band(abs(a.x-hx-50.),50.,wx)*step(a.y,hz+100.));line=max(line,side*.92);
vec2 q=p.y<0.?-p:p;float ten=floor(q.x/(10.*Y)+.5);vec2 n=vec2(q.x/Y-ten*10.,(q.y-hz)/Y+${NUM.in.toFixed(2)});float left=step(n.x,0.),d=left>.5?5.-abs(ten):0.;vec2 e=vec2((n.x+(left*2.-1.)*${NUM.off.toFixed(2)})/${NUM.w.toFixed(2)}*.5+.5,n.y/${NUM.h.toFixed(2)}*.5+.5);
vec2 k=vec2(.125/(2.*${NUM.w.toFixed(2)}*Y),.33/(2.*${NUM.h.toFixed(2)}*Y));if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.&&abs(ten)<4.5)line=max(line,textureGrad(uL,vec2((d+e.x)*.125,1.-e.y*.33),vec2(wx*k.x,0.),vec2(0.,wz*k.y)).r);
vec2 w=vec2(p.y/(46.*Y)+.5,(a.x-gx)*sign(p.x)/(10.*Y));w.y=p.x<0.?w.y+1.:w.y;w.y=(w.y-.5)*1.25+.5;if(end_>.5&&w.x>0.&&w.x<1.&&w.y>0.&&w.y<1.){float o=p.x<0.?.34:.012;line=max(line,textureGrad(uL,vec2(w.x,o+w.y*.32),vec2(wz/(46.*Y),0.),vec2(0.,wx*.4/(10.*Y))).r*.95);}
c=mix(c,vec3(.84,.88,.86),clamp(line,0.,1.));c*=1.+g*.5+g2*.42;
float los=band(abs(p.x-uX.x),5.5,wx)*uOn.x,mk=band(abs(p.x-uX.y),6.5,wx)*uOn.y;float on=step(a.y,hz);c=mix(c,vec3(.05,.24,.95),los*on*.95);c=mix(c,vec3(1.,.62,.03),mk*on*.97);
vec2 h=a-vec2(hx,hz)-uR+160.;float r=length(max(h,0.))+min(max(h.x,h.y),0.)-160.,w1=max(wx,wz);float far_=length(p/vec2(hx,hz));c*=1.12-.12*min(far_*far_,1.6);
vec3 deck=vec3(.012,.022,.052)*(1.+g*.2);deck=mix(deck,vec3(.6,.36,.03),smoothstep(3.,0.,abs(r-34.)-1.5)*.8);c=mix(c,deck,smoothstep(-w1,w1,r));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
/** Blades: grey dots and short strokes that meet at the edges. */
function blades() { const S = 128, c = canvas(S, S), g = c.getContext("2d"); g.fillStyle = "#808080"; g.fillRect(0, 0, S, S); let h = 7; const r = () => (h = (h * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 2200; i++) { const x = r() * S, y = r() * S, l = 2 + r() * 5, a = -0.5 + r(), v = r(); g.strokeStyle = v > 0.5 ? "rgba(255,255,255," + (0.1 + 0.2 * r()) + ")" : "rgba(0,0,0," + (0.1 + 0.22 * r()) + ")"; g.lineWidth = 0.8; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox < -8 || x + ox > S + 8 || y + oy < -8 || y + oy > S + 8) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.sin(a) * l, y + oy - l); g.stroke(); } } return c; }

export function makePitch(T, P, { level = 1, calm = false, home = "#F7B32B", away = "#2563EB", aniso = 4 } = {}) {
    const group = new T.Group(), ends = [], keep = (x) => { ends.push(() => x.dispose()); return x; }, tex = (c, o = {}) => keep(Object.assign(new T.CanvasTexture(c), { anisotropy: aniso }, o)), linear = (h) => new T.Vector3(...lin(h)), hue = { h: linear(home), a: linear(away) }; let tris = 0;
    const mesh = (g, m, order) => { const x = new T.Mesh(keep(g), keep(m)); x.renderOrder = order; x.frustumCulled = false; x.matrixAutoUpdate = false; group.add(x); tris += g.index.count / 3; return x; };
    const far = 6200, gg = new T.BufferGeometry(); gg.setAttribute("position", new T.Float32BufferAttribute([-far, 0, -far, far, 0, -far, far, 0, far, -far, 0, far], 3)); gg.setIndex([0, 2, 1, 0, 3, 2]); const gu = { uL: { value: tex(letters(), { format: M.RGFormat, anisotropy: Math.max(4, aniso) }) }, uG: { value: tex(blades(), { wrapS: M.RepeatWrapping, wrapT: M.RepeatWrapping, anisotropy: 2 }) }, uHome: { value: hue.h }, uAway: { value: hue.a }, uP: { value: new M.Vector4(P.gx, P.hx, P.hz, P.hash) }, uX: { value: new M.Vector2(0, 0) }, uOn: { value: new M.Vector2(0, 0) }, uR: { value: P.run - 60 } };
    mesh(gg, new T.ShaderMaterial({ uniforms: gu, vertexShader: "varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: GRASS_F }), 0);
    const uni = { uPeople: { value: tex(people(), { anisotropy: 2 }) }, uBoards: { value: tex(boards(level < 2)) }, uT: { value: 0 }, uJoy: { value: 0 }, uHype: { value: 0.3 }, uRoll: { value: 0 }, uHome: { value: hue.h }, uAway: { value: hue.a } }, solid = new T.ShaderMaterial({ uniforms: uni, vertexShader: SOLID_V, fragmentShader: SOLID_F });
    const put = ({ V, Nn, C, K, I }) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(V, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(Nn, 3)); g.setAttribute("aCol", new T.BufferAttribute(new Uint8Array(C), 3, true)); g.setAttribute("aK", new T.Float32BufferAttribute(K, 3)); g.setIndex(I); return mesh(g, solid, 1); };
    const S = shell(P), F = posts(P, 1), n0 = S.V.length / 3; put({ V: [...S.V, ...F.V], Nn: [...S.Nn, ...F.Nn], C: [...S.C, ...F.C], K: [...S.K, ...F.K], I: [...S.I, ...F.I.map((i) => i + n0)] }); const own = put(posts(P, -1));
    /* the night over it (js/kickPitch.js) */
    const sp = [], si = [], sv = 5; for (let j = 0; j <= sv; j++) for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, b = -0.12 + (j / sv) * (Math.PI / 2 + 0.12); sp.push(Math.cos(b) * Math.sin(a) * 9000, Math.sin(b) * 9000, Math.cos(b) * Math.cos(a) * 9000); if (i < 14 && j < sv) { const q = j * 15 + i; si.push(q, q + 16, q + 1, q, q + 15, q + 16); } } const sky = new T.BufferGeometry(); sky.setAttribute("position", new T.Float32BufferAttribute(sp, 3)); sky.setIndex(si);
    mesh(sky, new T.ShaderMaterial({ depthWrite: false, side: T.DoubleSide, vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 d;void main(){float y=normalize(d).y;vec3 c=mix(vec3(.055,.09,.2),vec3(.008,.014,.045),smoothstep(0.,.55,y));c+=vec3(.05,.06,.09)*exp(-y*7.);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}" }), -1);
    let t = 0, joy = 0, roll = 0;
    return {
        group, P, get tris() { return tris; }, near(on) { own.visible = on; }, lines(a, b) { gu.uOn.value.set(a == null ? 0 : 1, b == null ? 0 : 1); if (a != null) gu.uX.value.x = a; if (b != null) gu.uX.value.y = b; }, joy(n = 1) { joy = Math.max(joy, n * 1.3); }, colors(a, b) { hue.h.set(...lin(a)); hue.a.set(...lin(b)); },
        step(dt, hype) { t += dt; joy = Math.max(0, joy - dt * 0.28); roll += calm ? 0 : dt * 0.035; uni.uT.value = t % 1000; uni.uJoy.value = calm ? 0 : Math.min(1, joy); uni.uHype.value = calm ? 0 : hype; uni.uRoll.value = roll % 2; },
        end() { ends.forEach((f) => f()); if (group.parent) group.parent.remove(group); },
    };
}
