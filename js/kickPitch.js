/* ==========================================
   Anchor Board — where Harbor Kickoff is played (Dec 26 2026): the grass, the lines, two goals with nets that give, the boards, and a full stand all the way round. Made to be quick on a student's Chromebook: four
   things to draw (grass, nets, everything solid, sky), about five thousand triangles, no lights of its own, no shadows, no picture bigger than the lines. The lines are painted for one quarter of the pitch
   and used four times, so they are sharp where the ball is. The crowd is one small picture of four people, colored seat by seat as it is drawn.

   makePitch(T, P, { level, calm, home, away, aniso }) -> { group, step(dt, hype), net(side, y, z, hard), joy(n), colors(home, away), end(), stand: how far past the lines the first row is }
     P: a PITCH of js/kickField.js. level: 0 best, 1, 2 plainest (smaller pictures). net: the ball hit the net at that goal (side -1 or 1). joy: the crowd jumps, 0..1
========================================== */
import * as M from "./vendor/three.more.min.js?v=1";
const LINE = 8.5; export const SEAT = 32, ROW = 42;
const lin = (h) => { const n = parseInt(h.slice(1), 16), f = (c) => Math.pow(c / 255, 2.2); return [f(n >> 16), f((n >> 8) & 255), f(n & 255)]; };
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; };

/** One quarter of the pitch, from the middle out. Red: the lines. Green: how worn the grass is. */
function lines(P, wide) {
    const pad = 60, X = P.hx + pad, Z = P.hz + pad, k = wide / X, c = canvas(wide, Z * k), g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.scale(k, k); const blot = (x, z, rx, rz, a) => { g.save(); g.translate(x, z); g.scale(rx, rz); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, "rgba(0,255,0," + a + ")"); q.addColorStop(0.45, "rgba(0,255,0," + a * 0.55 + ")"); q.addColorStop(1, "rgba(0,255,0,0)"); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
    blot(P.hx - 40, 0, 170, P.goal.hw * 1.15, 0.85); blot(P.hx - P.spot, 0, 60, 46, 0.7); blot(0, 0, 150, 120, 0.4); if (P.k === "five") blot(P.hx - 200, 0, 420, 380, 0.3); else blot(P.hx - 330, 0, 520, 420, 0.3);
    markings(g, P, "#F00"); return { c, X, Z };
}
/** The lines of the quarter with x and z above 0. */
export function markings(g, P, ink) {
    g.globalCompositeOperation = "lighter"; g.strokeStyle = g.fillStyle = ink; g.lineWidth = LINE; g.lineCap = "butt"; const line = (...a) => { g.beginPath(); a.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); }, arc = (x, z, r, a, b) => { g.beginPath(); g.arc(x, z, r, a, b); g.stroke(); }, dot = (x, z, r) => { g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); }, H = LINE / 2;
    line([0, 0], [0, P.hz]);   // half of its width is in this quarter, and half in the next
    g.globalCompositeOperation = "lighten"; arc(0, 0, P.circle, 0, Math.PI / 2); dot(0, 0, 13);
    if (P.r) { g.beginPath(); g.moveTo(0, P.hz - H); g.lineTo(P.hx - P.r, P.hz - H); g.arc(P.hx - P.r, P.hz - P.r, P.r - H, Math.PI / 2, 0, true); g.lineTo(P.hx - H, 0); g.stroke(); } else line([0, P.hz - H], [P.hx - H, P.hz - H], [P.hx - H, 0]);
    if (P.box) { line([P.hx, P.box.z - H], [P.hx - P.box.x + H, P.box.z - H], [P.hx - P.box.x + H, 0]); line([P.hx, P.six.z - H], [P.hx - P.six.x + H, P.six.z - H], [P.hx - P.six.x + H, 0]); const a = Math.acos((P.box.x - P.spot) / P.arc); arc(P.hx - P.spot, 0, P.arc - H, Math.PI - a, Math.PI); arc(P.hx, P.hz, P.corner, Math.PI, Math.PI * 1.5); dot(P.hx - P.spot, 0, 10); }
    else { g.beginPath(); g.moveTo(P.hx, P.goal.hw + P.area - H); g.arc(P.hx, P.goal.hw, P.area - H, Math.PI / 2, Math.PI); g.lineTo(P.hx - P.area + H, 0); g.stroke(); dot(P.hx - P.spot, 0, 9); }
}
/** Blades: grey dots and short strokes that meet at the edges. */
function blades() { const S = 128, c = canvas(S, S), g = c.getContext("2d"); g.fillStyle = "#808080"; g.fillRect(0, 0, S, S); let h = 7; const r = () => (h = (h * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 2600; i++) { const x = r() * S, y = r() * S, l = 2 + r() * 5, a = -0.5 + r(), v = r(); g.strokeStyle = v > 0.5 ? "rgba(255,255,255," + (0.1 + 0.2 * r()) + ")" : "rgba(0,0,0," + (0.1 + 0.22 * r()) + ")"; g.lineWidth = 0.8; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox < -8 || x + ox > S + 8 || y + oy < -8 || y + oy > S + 8) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.sin(a) * l, y + oy - l); g.stroke(); } } return c; }
/** Four people in their seats. Red: shirt. Green: skin. Blue: hair. */
export function people() {
    const c = canvas(256, 64), g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 4; i++) { g.save(); g.translate(i * 64 + 32, 64); g.beginPath(); g.rect(-32, -64, 64, 64); g.clip(); const up = i === 1 || i === 3; g.lineCap = "round";
        g.strokeStyle = "#F00"; g.lineWidth = 9; if (up) { for (const s of [1, -1]) { if (i === 3 && s < 0) continue; g.beginPath(); g.moveTo(s * 13, -20); g.lineTo(s * 20, -36); g.stroke(); g.strokeStyle = "#0F0"; g.lineWidth = 6; g.beginPath(); g.moveTo(s * 20, -38); g.lineTo(s * 17, -50); g.stroke(); g.strokeStyle = "#F00"; g.lineWidth = 9; } }
        g.fillStyle = "#F00"; g.beginPath(); g.moveTo(-19, 2); g.lineTo(-18, -17); g.quadraticCurveTo(-16, -26, 0, -26); g.quadraticCurveTo(16, -26, 18, -17); g.lineTo(19, 2); g.fill(); g.fillStyle = "#A00"; g.fillRect(-3, -24, 6, 26); g.fillStyle = "#0F0"; g.beginPath(); g.ellipse(0, -35, 10, 11.5, 0, 0, 7); g.fill(); g.fillStyle = "#00F"; g.beginPath(); g.ellipse(0, -40, 11, i === 2 ? 12 : 8.5, 0, Math.PI, 0); g.fill(); if (i === 2) { g.fillRect(-11, -40, 5, 18); g.fillRect(6, -40, 5, 18); } g.restore(); } return c;
}
const WORDS = [["HARBOR KICKOFF", "#0C1F4D", "#F7B32B"], ["y = mx + b", "#F7B32B", "#0C1F4D"], ["FULL TIDE STADIUM", "#F4F7FB", "#12295F"], ["SLOPE COVE", "#0F6E8C", "#FFFFFF"], ["HARBOR HOOPS", "#12295F", "#7FC4F2"], ["CHECK YOUR WORK", "#F4F7FB", "#C8293F"], ["RATIO REEF", "#C8293F", "#FFFFFF"], ["a² + b² = c²", "#0C1F4D", "#FFFFFF"]];
/** The boards' words, eight of them in two rows. */
export function boards(big) { const W = big ? 2048 : 1024, c = canvas(W, W / 8), g = c.getContext("2d"), k = W / 2048; g.scale(k, k); WORDS.forEach(([t, bg, ink], i) => { const x = (i % 4) * 512, y = Math.floor(i / 4) * 128; g.fillStyle = bg; g.fillRect(x, y, 512, 128); g.fillStyle = ink; g.globalAlpha = 0.9; g.fillRect(x, y + 114, 512, 5); g.globalAlpha = 1; let z = 74; g.textAlign = "center"; g.textBaseline = "middle"; do { g.font = "800 " + z + "px 'Bricolage Grotesque','Arial Black',Arial,sans-serif"; z -= 3; } while (g.measureText(t).width > 452); g.fillText(t, x + 256, y + 62); }); return c; }

/** Corners made round: points along a rounded box, each with the way out and how far round it is. */
function ring(hx, hz, r, n, mid) {
    const out = []; let u = 0; const put = (x, z, nx, nz) => { if (out.length) { const p = out[out.length - 1]; u += Math.hypot(x + nx * mid - p.x - p.nx * mid, z + nz * mid - p.z - p.nz * mid); } out.push({ x, z, nx, nz, u }); };
    const side = (x0, z0, x1, z1, nx, nz, k) => { for (let i = 0; i <= k; i++) put(x0 + ((x1 - x0) * i) / k, z0 + ((z1 - z0) * i) / k, nx, nz); }, turn = (cx, cz, a) => { for (let i = 1; i < n; i++) { const b = a + (i / n) * (Math.PI / 2); put(cx + Math.cos(b) * r, cz + Math.sin(b) * r, Math.cos(b), Math.sin(b)); } };
    side(hx, -(hz - r), hx, hz - r, 1, 0, 2); turn(hx - r, hz - r, 0); side(hx - r, hz, -(hx - r), hz, 0, 1, 3); turn(-(hx - r), hz - r, Math.PI / 2); side(-hx, hz - r, -hx, -(hz - r), -1, 0, 2); turn(-(hx - r), -(hz - r), Math.PI); side(-(hx - r), -hz, hx - r, -hz, 0, -1, 3); turn(hx - r, -(hz - r), Math.PI * 1.5); put(hx, -(hz - r), 1, 0); return out;
}

const SOLID_V = `attribute vec3 aCol;attribute vec3 aK;varying vec3 vC;varying vec3 vK;varying vec3 vN;varying float vH;void main(){vC=pow(aCol,vec3(2.2));vK=aK;vN=normal;vH=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const SOLID_F = `uniform sampler2D uPeople,uBoards;uniform float uT,uJoy,uHype,uRoll;uniform vec3 uHome,uAway;varying vec3 vC;varying vec3 vK;varying vec3 vN;varying float vH;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c;vec2 dx=dFdx(vK.yz),dy=dFdy(vK.yz);
if(vK.x<.5){vec3 n=normalize(vN);c=vC*(.5+.3*n.y+.55*max(0.,dot(n,normalize(vec3(.3,.8,.55)))));}
else if(vK.x<1.5){vec2 id=floor(vK.yz),f=fract(vK.yz);float h=hash(id),h2=hash(id+17.3),h3=hash(id+41.7);vec3 seat=vC*(.35+.65*f.y);
float j=uJoy*abs(sin(uT*(6.+h*3.)+h*6.28))*.32+uHype*.05*(.5+.5*sin(uT*(1.5+h2*2.)+h*30.));vec2 q=vec2((floor((uJoy>.35?.5+.5*h2:h2*.999)*3.999)+clamp(f.x,.03,.97))*.25,clamp(f.y-j+.02,.015,.985));
vec3 m=textureGrad(uPeople,q,dx*vec2(.25,1.),dy*vec2(.25,1.)).rgb;float aisle=step(abs(mod(id.x,16.)-7.5),.6);
vec3 shirt=h3<.36?uHome:h3<.5?uAway:h3<.62?vec3(.75):mix(vec3(.3),.5+.5*cos(6.28*(h3*7.+vec3(0.,.33,.67))),.55)*.75;vec3 skin=mix(vec3(.82,.53,.36),vec3(.13,.06,.035),h2*h2),hair=mix(vec3(.02,.013,.01),vec3(.32,.17,.06),h*h*h);
vec3 who=seat*(1.-min(1.,m.r+m.g+m.b))+shirt*m.r+skin*m.g+hair*m.b;who=h<.05?seat:who;vec3 far_=mix(vC,mix(uHome*.5+uAway*.14,vec3(.3),.62),.62);float px=max(length(dx),length(dy));c=mix(who,far_,smoothstep(.28,.7,px));c=mix(c,vec3(.16,.18,.24)*(.6+.4*step(.5,fract(f.y*2.))),aisle);c*=.5+.1*uJoy;
c+=vec3(1.4)*uJoy*step(.9965,hash(id+floor(uT*7.)))*smoothstep(.45,.1,length(f-.5));}
else if(vK.x<2.5){float w=vK.y+uRoll,i=floor(w);vec2 q=vec2(fract(w),vK.z*.5+.5*step(1.,mod(i,2.)));c=pow(textureGrad(uBoards,q,dx*vec2(1.,.5),dy*vec2(1.,.5)).rgb,vec3(2.2))*.9;}
else c=vC*vK.y;
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

/** Everything solid round a pitch, as one list of triangles: goals, boards, stands, lamps, dugouts, flags. K: what a corner is (0 plain, 1 seats, 2 boards, 3 light) and its place there. bands: the first corner of
    each four sided piece of the boards and stands. first: how far past the lines the first row is. No graphics needed (js/kickSoft.js uses it too). */
export function solids(P) {
    const five = P.k === "five", V = [], Nn = [], C = [], K = [], I = [], bands = []; const vert = (p, n, c, k) => { V.push(...p); Nn.push(...n); C.push(...c); K.push(...k); return V.length / 3 - 1; }, hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
    const quad = (a, b, c, d, n, col, ks) => { const i = [a, b, c, d].map((p, j) => vert(p, n, col, ks ? ks[j] : [0, 0, 0])); I.push(i[0], i[1], i[2], i[0], i[2], i[3]); };
    const box = (x, y, z, w, h, d, col, k) => { for (const [a, b, c] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [-1, 1]) { const D = [w / 2, h / 2, d / 2], O = [x, y, z], n = [0, 0, 0]; n[a] = s; const at = (u, v) => { const t = [0, 0, 0]; t[a] = O[a] + s * D[a]; t[b] = O[b] + u * D[b]; t[c] = O[c] + v * D[c]; return t; }; const q = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)]; if (s < 0) q.reverse(); quad(...q, n, col, k && [k, k, k, k]); } };
    /** A round pole from a to b. */
    const pole = (a, b, r, col, n = 7) => { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), y = d.map((v) => v / l), h = Math.abs(y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = [y[1] * h[2] - y[2] * h[1], y[2] * h[0] - y[0] * h[2], y[0] * h[1] - y[1] * h[0]], xl = Math.hypot(...x), X = x.map((v) => v / xl), Z = [X[1] * y[2] - X[2] * y[1], X[2] * y[0] - X[0] * y[2], X[0] * y[1] - X[1] * y[0]], s = V.length / 3; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 2, m = [0, 1, 2].map((c) => X[c] * Math.cos(t) + Z[c] * Math.sin(t)); vert(a.map((v, c) => v + m[c] * r), m, col, [0, 0, 0]); vert(b.map((v, c) => v + m[c] * r), m, col, [0, 0, 0]); if (i < n) { const k = s + i * 2; I.push(k, k + 1, k + 3, k, k + 3, k + 2); } } };
    const white = [250, 252, 255], G = P.goal; for (const s of [-1, 1]) { const x = s * (P.hx + G.post * 0.4), r = G.post + 0.6, top = G.h + r; for (const z of [-1, 1]) { const w = z * (G.hw + r); pole([x, 0, w], [x, top, w], r, white, 8); pole([x + s * G.d, 0, w], [x + s * G.d * 0.72, top * 0.97, w], 1.7, [170, 178, 192], 5); pole([x, top, w], [x + s * G.d * 0.72, top * 0.97, w], 1.5, [170, 178, 192], 5); } pole([x, top, -G.hw - r * 2], [x, top, G.hw + r * 2], r, white, 8); pole([x + s * G.d, 1.6, -G.hw - r], [x + s * G.d, 1.6, G.hw + r], 1.7, [170, 178, 192], 5); }
    /** A band all the way round: [d0, y0] to [d1, y1] out from the ring, seen from the pitch. kind 1: seats. 2: boards. 3: light. */
    const band = (R, d0, y0, d1, y1, kind, col, o = {}) => { const l = Math.hypot(d1 - d0, y1 - y0) || 1, ny = (d1 - d0) / l, nd = -(y1 - y0) / l; for (let i = 0; i < R.length - 1; i++) { const a = R[i], b = R[i + 1]; if (Math.hypot(a.x - b.x, a.z - b.z) < 0.01 && a.nx === b.nx) continue; const s = V.length / 3; bands.push(s); for (const [p, d, y, v] of [[a, d0, y0, 0], [b, d0, y0, 0], [b, d1, y1, 1], [a, d1, y1, 1]]) { const u = kind === 1 ? p.u / SEAT : kind === 2 ? p.u / o.wide : 0; vert([p.x + p.nx * d, y, p.z + p.nz * d], [p.nx * nd, ny, p.nz * nd], col, [kind, kind === 3 ? o.glow || 1 : u, kind === 1 ? (o.row || 0) + (v * l) / ROW : v]); } I.push(s, s + 1, s + 3, s + 1, s + 2, s + 3); } };
    const corner = five ? P.r : 160, R0 = ring(P.hx, P.hz, corner, 6, 0), first = five ? 170 : P.run, dark = hex("#0B1530"), seat = hex("#16306B"), AM = hex("#F7B32B"), wide = (at) => { const u = R0[R0.length - 1].u; return u / Math.max(2, Math.round(u / at / 2) * 2); };
    /** The same ring with a gap at each goal, w either side of its middle. */
    const gaps = (R, w) => { const out = [[]], hx = P.hx - 1, shut = (p) => Math.abs(p.x) > hx && Math.abs(p.z) < w; R.forEach((a, i) => { const b = R[i + 1]; if (!shut(a)) out[out.length - 1].push(a); if (!b || shut(a) === shut(b)) return; const z = Math.sign((shut(a) ? b : a).z) * w, p = { ...a, z, u: a.u + ((b.u - a.u) * (z - a.z)) / (b.z - a.z) }; if (shut(a)) out.push([p]); else out[out.length - 1].push(p); }); return out; };
    if (five) { const h = P.boards, w = G.hw + 13; gaps(R0, w).forEach((R) => { band(R, 7, 0, 7, h, 2, white, { wide: wide(h * 16) }); band(R, 7, h, 15, h + 1, 3, AM, { glow: 0.95 }); }); for (const s of [-1, 1]) for (const z of [-1, 1]) box(s * (P.hx + 12), (h + 1) / 2, z * (w + 1), 12, h + 1, 5, hex("#F7B32B")); } else { const B = ring(P.hx + 170, P.hz + 170, 120, 6, 0); band(B, 0, 0, 0, 58, 2, white, { wide: B[B.length - 1].u / (Math.max(2, Math.round(B[B.length - 1].u / 928 / 2) * 2)) }); band(B, 0, 58, 7, 59, 3, hex("#C9D3E6"), { glow: 0.5 }); }
    const k = five ? 1 : 1.25, D = (d) => first + d * k, R1 = ring(P.hx, P.hz, corner, 6, D(320)); band(R1, D(0), 0, D(0), 62, 0, hex("#13235A")); band(R1, D(0), 62, D(0) + 5, 66, 3, hex("#7FAEDD"), { glow: 0.5 }); band(R1, D(5), 60, D(360), 262 * k, 1, seat); band(R1, D(360), 262 * k, D(360), 304 * k, 0, dark); band(R1, D(360), 304 * k, D(360), 313 * k, 3, AM, { glow: 0.8 }); band(R1, D(360), 313 * k, D(360), 340 * k, 0, hex("#13235A")); band(R1, D(360), 340 * k, D(720), 640 * k, 1, seat, { row: 40 }); band(R1, D(720), 640 * k, D(720), 790 * k, 0, hex("#0A1228")); band(R1, D(720), 790 * k, D(430), 860 * k, 0, hex("#22345F")); band(R1, D(430), 850 * k, D(430), 880 * k, 3, hex("#CFE4FF"), { glow: 0.9 });
    /* four lamps over the corners, two dugouts across the pitch, and a flag at each corner of the big pitch */
    const lx = P.hx + D(300), lz = P.hz + D(260), ly = 1120 * k; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { pole([sx * lx, 640 * k, sz * lz], [sx * lx, ly, sz * lz], 9, [120, 132, 158], 6); const f = Math.atan2(-sx * lx, -sz * lz), c = Math.cos(f), s = Math.sin(f), pt = (u, v, o) => [sx * lx + u * c + o * s, ly + v, sz * lz - u * s + o * c]; quad(pt(-130, -64, 4), pt(130, -64, 4), pt(130, 64, 16), pt(-130, 64, 16), [s, 0, c], [40, 50, 74], null); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const u = -106 + i * 42.4, v = -42 + j * 42; quad(pt(u - 16, v - 15, 14), pt(u + 16, v - 15, 14), pt(u + 16, v + 15, 20), pt(u - 16, v + 15, 20), [s, 0, c], [236, 245, 255], Array(4).fill([3, 1.5, 0])); } }
    if (!five) { for (const s of [-1, 1]) { const x = s * 520, z = -(P.hz + 235); box(x, 46, z - 24, 330, 92, 6, hex("#1B2F68")); box(x, 92, z, 330, 5, 58, hex("#CFE0F5")); for (let i = 0; i < 7; i++) box(x - 138 + i * 46, 18, z - 6, 30, 34, 26, i % 2 ? hex("#F7B32B") : hex("#24407F")); } for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * P.hx, z = sz * P.hz; pole([x, 0, z], [x, 92, z], 1.6, [246, 248, 252], 5); const a = [x, 92, z], b = [x, 66, z], c = [x - sx * 30, 80, z]; for (const n of [1, -1]) { const i = [a, b, c].map((p) => vert(p, [0, 0.4, n], hex("#F7B32B"), [0, 0, 0])); I.push(...(n * sx < 0 ? i : [i[0], i[2], i[1]])); } } }
    return { V, Nn, C, K, I, bands, first };
}

export function makePitch(T, P, { level = 1, calm = false, home = "#F7B32B", away = "#2563EB", aniso = 4 } = {}) {
    const group = new T.Group(), ends = [], five = P.k === "five", keep = (x) => { ends.push(() => x.dispose()); return x; }, tex = (c, o = {}) => keep(Object.assign(new T.CanvasTexture(c), { anisotropy: aniso }, o)), linear = (h) => new T.Vector3(...lin(h));
    const mesh = (g, m, order) => { const x = new T.Mesh(keep(g), keep(m)); x.renderOrder = order; x.frustumCulled = false; x.matrixAutoUpdate = false; group.add(x); return x; };

    /* ---------- the grass, all of it one square ---------- */
    const L = lines(P, level > 1 ? 1024 : five ? 1400 : 2048), map = tex(L.c, { format: M.RGFormat, flipY: false, anisotropy: Math.max(aniso, level > 1 ? 4 : 8) }), grain = tex(blades(), { wrapS: M.RepeatWrapping, wrapT: M.RepeatWrapping, anisotropy: 2 });
    const far = 5200, gg = new T.BufferGeometry(); gg.setAttribute("position", new T.Float32BufferAttribute([-far, 0, -far, far, 0, -far, far, 0, far, -far, 0, far], 3)); gg.setIndex([0, 2, 1, 0, 3, 2]); const run = five ? 0 : P.run - 60;
    mesh(gg, new T.ShaderMaterial({ uniforms: { uL: { value: map }, uG: { value: grain }, uE: { value: new M.Vector2(L.X, L.Z) }, uH: { value: new T.Vector3(P.hx + run, P.hz + run, five ? P.r : 160) }, uS: { value: five ? 220 : 330 }, uMouth: { value: five ? new M.Vector2(P.goal.hw + 10, P.goal.d + 9) : new M.Vector2(0, 0) } }, vertexShader: "varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `uniform sampler2D uL,uG;uniform vec2 uE,uMouth;uniform vec3 uH;uniform float uS;varying vec2 p;
void main(){vec2 a=abs(p),q=a-uH.xy+uH.z;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-uH.z,w=fwidth(p.x)+.001;vec3 c;d=min(d,max(a.y-uMouth.x,a.x-uH.x-uMouth.y));
float s=p.x/uS+.5,tri=abs(fract(s*.5)*2.-1.)*2.-1.,mow=clamp(tri*uS/max(w*2.,5.),-1.,1.);float s2=p.y/uS,t2=abs(fract(s2*.5)*2.-1.)*2.-1.,mow2=clamp(t2*uS/max(fwidth(p.y)*2.,5.),-1.,1.);
float g=texture2D(uG,p*.0105).r-.5,g2=texture2D(uG,p*.00137+.3).r-.5;vec3 m=texture2D(uL,a/uE).rgb;float in_=step(a.x,uE.x-2.)*step(a.y,uE.y-2.);
vec3 lush=vec3(.052,.262,.066),deep=vec3(.032,.186,.05);c=mix(deep,lush,.5+.42*mow+.08*mow2);c*=1.+g*.62+g2*.5;c=mix(c,vec3(.095,.215,.055)*(1.+g),clamp(m.g*in_*(.6+g2*1.6),0.,.46));
c=mix(c,vec3(.86,.9,.88)*(1.+g*.22),smoothstep(.12,.62,m.r)*in_);float far_=length(p/vec2(uH.x,uH.y));c*=1.14-.27*far_*far_*.6;
vec3 deck=vec3(.012,.022,.052)*(1.+g*.2);deck=mix(deck,vec3(.6,.36,.03),smoothstep(3.,0.,abs(d-34.)-1.5)*.8);c=mix(c,deck,smoothstep(-w,w,d));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }), 0);

    /* ---------- everything solid ---------- */
    const { V, Nn, C, K, I, first } = solids(P), G = P.goal;
    const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.Float32BufferAttribute(V, 3)); sg.setAttribute("normal", new T.Float32BufferAttribute(Nn, 3)); sg.setAttribute("aCol", new T.BufferAttribute(new Uint8Array(C), 3, true)); sg.setAttribute("aK", new T.Float32BufferAttribute(K, 3)); sg.setIndex(I);
    const uni = { uPeople: { value: tex(people(), { anisotropy: 2 }) }, uBoards: { value: tex(boards(level < 2)) }, uT: { value: 0 }, uJoy: { value: 0 }, uHype: { value: 0.3 }, uRoll: { value: 0 }, uHome: { value: linear(home) }, uAway: { value: linear(away) } }; mesh(sg, new T.ShaderMaterial({ uniforms: uni, vertexShader: SOLID_V, fragmentShader: SOLID_F }), 1);

    /* ---------- the nets: back, roof and sides of both goals, and a push from the ball that swings and dies away ---------- */
    const np = [], nu = [], ns = [], ni = []; const sheet = (f, a, b, su, sv, side) => { const s = np.length / 3; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { np.push(...f(i / a, j / b)); nu.push((i / a) * su, (j / b) * sv); ns.push(side); if (i < a && j < b) { const q = s + j * (a + 1) + i; ni.push(q, q + 1, q + a + 2, q, q + a + 2, q + a + 1); } } };
    const hole = 13; for (const s of [-1, 1]) { const x0 = s * (P.hx + 2), dx = s * G.d, h = G.h + 2, w = G.hw + 2, slant = (v) => x0 + dx * (1 - 0.28 * v); sheet((u, v) => [slant(v), v * h * 0.97, -w + 2 * w * u], 14, 7, (2 * w) / hole, h / hole, s); sheet((u, v) => [x0 + dx * 0.72 * v, h * (1 - 0.03 * v), -w + 2 * w * u], 14, 3, (2 * w) / hole, (G.d * 0.72) / hole, s); for (const z of [-1, 1]) sheet((u, v) => [x0 + (slant(v) - x0) * u, h * v * (1 - 0.03 * u), z * w], 4, 6, G.d / hole, h / hole, s); }
    const nc = canvas(64, 64), ng = nc.getContext("2d"); ng.strokeStyle = "#fff"; ng.lineWidth = 7.5; ng.strokeRect(0, 0, 64, 64); const nt = tex(nc, { wrapS: M.RepeatWrapping, wrapT: M.RepeatWrapping, anisotropy: aniso }), ng_ = new T.BufferGeometry(); ng_.setAttribute("position", new T.Float32BufferAttribute(np, 3)); ng_.setAttribute("uv", new T.Float32BufferAttribute(nu, 2)); ng_.setAttribute("aS", new T.Float32BufferAttribute(ns, 1)); ng_.setIndex(ni); const nun = { uN: { value: nt }, uA: { value: new M.Vector4(0, 0, 0, 0) }, uB: { value: new M.Vector4(0, 0, 0, 0) }, uX: { value: P.hx }, uD: { value: G.d } };
    mesh(ng_, new T.ShaderMaterial({ uniforms: nun, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: "attribute float aS;uniform vec4 uA,uB;uniform float uX,uD;varying vec2 v;void main(){v=uv;vec3 p=position;vec4 h=aS>0.?uA:uB;float deep=clamp((abs(p.x)-uX)/uD,0.,1.),q=length(vec2(p.y-h.x,(p.z-h.y)*.8));p.x+=aS*(h.z*exp(-q*q/4200.)*deep+h.w*sin(p.z*.06+p.y*.05)*deep);p.y-=abs(h.z)*.12*exp(-q*q/6000.)*step(uX+uD*.3,abs(p.x))*step(20.,p.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}", fragmentShader: "uniform sampler2D uN;varying vec2 v;void main(){float a=texture2D(uN,v).a;gl_FragColor=vec4(vec3(.82,.87,.95),a*.62);\n#include <colorspace_fragment>\n}" }), 6);

    /* ---------- the night over it ---------- */
    const sp = [], si = [], sv = 5; for (let j = 0; j <= sv; j++) for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, b = -0.12 + (j / sv) * (Math.PI / 2 + 0.12); sp.push(Math.cos(b) * Math.sin(a) * 9000, Math.sin(b) * 9000, Math.cos(b) * Math.cos(a) * 9000); if (i < 14 && j < sv) { const q = j * 15 + i; si.push(q, q + 16, q + 1, q, q + 15, q + 16); } } const sky = new T.BufferGeometry(); sky.setAttribute("position", new T.Float32BufferAttribute(sp, 3)); sky.setIndex(si);
    mesh(sky, new T.ShaderMaterial({ depthWrite: false, side: T.DoubleSide, vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 d;void main(){float y=normalize(d).y;vec3 c=mix(vec3(.055,.09,.2),vec3(.008,.014,.045),smoothstep(0.,.55,y));c+=vec3(.05,.06,.09)*exp(-y*7.);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}" }), -1);

    let t = 0, joy = 0, roll = 0; const hit = { 1: [0, 0], "-1": [0, 0] };   // hit: how hard the net was pushed, and how long ago
    return {
        group, P, stand: first,
        step(dt, hype) { t += dt; joy = Math.max(0, joy - dt * 0.28); roll += calm ? 0 : dt * 0.035; uni.uT.value = t % 1000; uni.uJoy.value = calm ? 0 : Math.min(1, joy); uni.uHype.value = calm ? 0 : hype; uni.uRoll.value = roll % 2; for (const [s, u] of [[1, nun.uA.value], [-1, nun.uB.value]]) { const h = hit[s]; if (h[0] <= 0) continue; h[1] += dt; const a = h[0] * Math.exp(-h[1] * 2.3); if (a < 0.6) { h[0] = 0; u.z = u.w = 0; continue; } u.z = a * Math.cos(Math.max(0, h[1] - 0.07) * 11) * Math.min(1, h[1] / 0.07); u.w = a * 0.08 * Math.sin(h[1] * 14); } },
        net(s, y, z, hard = 1) { const u = s > 0 ? nun.uA.value : nun.uB.value; u.x = y; u.y = z; hit[s > 0 ? 1 : -1] = [58 * Math.max(0.35, Math.min(1, hard)), 0]; }, joy(n = 1) { joy = Math.max(joy, n * 1.3); }, colors(a, b) { uni.uHome.value.set(...lin(a)); uni.uAway.value.set(...lin(b)); }, get tris() { return (sg.index.count + ng_.index.count + sky.index.count) / 3 + 2; },
        end() { ends.forEach((f) => f()); if (group.parent) group.parent.remove(group); },
    };
}
