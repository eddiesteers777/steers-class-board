/* ==========================================
   Anchor Board — draws Harbor Kickoff (Dec 26 2026): the pitch (js/kickPitch.js), the players (js/hoopsBody.js in kits from js/kickKit.js, bent by js/kickAnim.js), the ball, the marks on the grass and the camera
   (js/kickCam.js). It is told what to draw by a game from js/kickCore.js and knows no rules.

   It has to open on every student's Chromebook, so the work goes into the game and not the lights: two lights, no mirrors, no beams, no real shadows, nothing downloaded. It starts the way js/hoopsScene.js does: tiny
   pictures, one part at a time, each waiting for the one before (S.warm); plain first, sharper only after seconds of quick pictures, softer after a second or so of slow ones; and never more than two pictures on the
   way to the graphics chip.

   openKick(canvas, { rest, level, step, best, sharp, calm, force, home, away, w, h, lost, slow }) -> S
     await S.warm(G, view) before the first draw   S.cast(G) the players of a game, and its pitch   S.draw(G, dt, view) -> drawn?   S.happened(e) every event of the game   S.size(w, h)   S.project([x, y, z]) -> [px, py, in front]
     S.way(sx, sy) -> [x, z]   S.keep(ms) how long since the last picture   S.idle() after a pause   S.hit(n) a shake   S.cut() no gliding there   S.colors(home, away)   S.info()   S.end()
     level: 0 to 2, how fine the pictures are.  step: where to begin in STEPS.  best: the best step it may earn.  force: never give up or change (previews and tests).  lost(): the browser took the graphics away.
     slow(): too slow even at the last step.  view: { cam (js/kickCam.js), hype: 0..1 how loud the crowd is }
========================================== */
import * as T from "./vendor/three.min.js?v=3";
import * as M from "./vendor/three.more.min.js?v=1";
import { makeTeam } from "./hoopsBody.js?v=2";
import { makePace } from "./hoopsKit.js?v=1";
import { makeAnim, lift as offGround } from "./kickAnim.js?v=1";
import { makeKits, ballSkin } from "./kickKit.js?v=1";
import { makePitch } from "./kickPitch.js?v=1";
import { makeLens } from "./kickCam.js?v=1";
import { BALL, GRAV, TALL } from "./kickField.js?v=1";
const damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** What it gives up, or earns back: at most this many dots a pixel. */
export const STEPS = [{ sharp: 1.5 }, { sharp: 1.25 }, { sharp: 1 }, { sharp: 0.8 }, { sharp: 0.6 }, { sharp: 0.42 }], LAST = STEPS.length - 1;
/* how finely people are made: the student's own player, everyone in a small game, everyone in a big one. lump: js/hoopsBody.js */
const FINE = { me: { fine: 0.4, px: 512, lump: 0 }, few: { fine: 0.2, px: 256, lump: 0.9 }, many: { fine: 0.2, px: 256, lump: 1.4 } };

/* ---------- a ball that is never lost ---------- */
/** EDGE: how far the dark ring round the ball reaches, of its own size. SEEN: how much of the picture's height half the ball is at least, in play (its real size would be 0.6% on the big pitch), and never under 5 dots on a small screen. */
export const EDGE = 1.26, SEEN = 0.01, inPlay = (cam) => !cam || cam === "play" || cam === "walk" || cam === "intro";
/** How many times its real size the ball is drawn: far off, with how wide a lens, on a picture how high. */
export const ballSize = (far, fov, cam, high, tele = 1) => { const plain = clamp((far * tele) / 1500, 1, 1.35); return inPlay(cam) ? clamp((far * Math.tan((fov / 2) * 0.017453) * 2 * Math.max(SEEN, 5 / high)) / BALL, plain, 2.2) : plain; };

/* ---------- small pictures for marks: 4 across, 2 down ---------- */
export const CELLS = 128, MARK = { shadow: 0, ring: 1, land: 2, dot: 3, arrow: 4, glow: 5, sight: 6, wedge: 7 };
export function marks() {
    const c = document.createElement("canvas"); c.width = CELLS * 4; c.height = CELLS * 2; const g = c.getContext("2d"), cell = (i, f) => { g.save(); g.translate((i % 4) * CELLS + 64, Math.floor(i / 4) * CELLS + 64); g.beginPath(); g.rect(-64, -64, 128, 128); g.clip(); g.strokeStyle = g.fillStyle = "#fff"; g.lineCap = "round"; f(); g.restore(); }, glow = (r, stops) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([a, b]) => q.addColorStop(a, "rgba(255,255,255," + b + ")")); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); };
    /* under a player on a floodlit night: one soft patch, and four pale shadows, away from the four lamps */
    cell(MARK.shadow, () => { for (let i = 0; i < 4; i++) { g.save(); g.rotate(Math.PI / 4 + (i * Math.PI) / 2 + (i % 2 ? 0.16 : -0.16)); const q = g.createLinearGradient(0, 0, 60, 0); q.addColorStop(0, "rgba(255,255,255,.5)"); q.addColorStop(0.6, "rgba(255,255,255,.26)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(34, -10, 58, -7); g.lineTo(58, 7); g.quadraticCurveTo(34, 10, 0, 5); g.fill(); g.restore(); } glow(21, [[0, 1], [0.45, 0.72], [1, 0]]); });
    cell(MARK.ring, () => { g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.stroke(); g.globalAlpha = 0.28; g.lineWidth = 13; g.beginPath(); g.arc(0, 0, 42, 0, 7); g.stroke(); });
    cell(MARK.land, () => { g.lineWidth = 7; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, 52, i * 1.571 + 0.25, i * 1.571 + 1.32); g.stroke(); } g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); });
    cell(MARK.dot, () => { g.beginPath(); g.moveTo(-26, 26); g.lineTo(0, -18); g.lineTo(26, 26); g.lineTo(0, 10); g.fill(); });
    cell(MARK.arrow, () => { g.lineJoin = "round"; g.beginPath(); g.moveTo(-42, -34); g.lineTo(42, -34); g.lineTo(0, 40); g.closePath(); g.fillStyle = "#0B1A44"; g.strokeStyle = "#0B1A44"; g.lineWidth = 22; g.stroke(); g.fillStyle = "#fff"; g.strokeStyle = "#fff"; g.lineWidth = 6; g.fill(); g.stroke(); });
    cell(MARK.glow, () => glow(62, [[0, 1], [0.35, 0.5], [1, 0]])); cell(MARK.sight, () => { g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.stroke(); for (let i = 0; i < 4; i++) { g.save(); g.rotate((i * Math.PI) / 2); g.beginPath(); g.moveTo(30, 0); g.lineTo(57, 0); g.stroke(); g.restore(); } g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); });
    cell(MARK.wedge, () => { g.beginPath(); g.moveTo(-15, 12); g.lineTo(0, -14); g.lineTo(15, 12); g.closePath(); g.fill(); }); return c;
}
function globe(r, U, V) { const p = [], n = [], t = [], ix = []; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const a = (i / U) * Math.PI * 2, b = (j / V) * Math.PI, x = Math.sin(b) * Math.cos(a), y = Math.cos(b), z = Math.sin(b) * Math.sin(a); p.push(x * r, y * r, z * r); n.push(x, y, z); t.push(i / U, 1 - j / V); if (i < U && j < V) { const k = j * (U + 1) + i; ix.push(k, k + 1, k + U + 1, k + 1, k + U + 2, k + U + 1); } } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(t, 2)); g.setIndex(ix); return g; }

export async function openKick(canvas, o = {}) {
    const rest = o.rest || (() => new Promise((r) => setTimeout(r, 0))), ends = []; let dead = false, W = 2, H = 2, dpr = 1, lost = false; const level = o.level == null ? 1 : o.level;
    const ren = new T.WebGLRenderer({ canvas, antialias: level < 2, alpha: false, powerPreference: level < 2 ? "high-performance" : "default" }); ren.setClearColor("#070E22", 1); ren.toneMapping = T.NeutralToneMapping; ren.toneMappingExposure = 1; const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 24, 12000), kids = new Map();
    const onLost = (e) => { e.preventDefault(); lost = true; if (o.lost && !dead) o.lost(); }; canvas.addEventListener("webglcontextlost", onLost); ends.push(() => canvas.removeEventListener("webglcontextlost", onLost));
    const end = () => { if (dead) return; dead = true; kids.forEach((k) => k.drop()); ends.reverse().forEach((f) => { try { f(); } catch (e) { /* already gone */ } }); try { ren.dispose(); ren.forceContextLoss(); } catch (e) { /* ok */ } };
    try {
        const aniso = Math.min(level > 1 ? 4 : 8, ren.capabilities.getMaxAnisotropy()), hemi = new T.HemisphereLight("#E2ECFF", "#5C8A58", 2), key = new T.DirectionalLight("#FFF7E8", 2.7); key.position.set(-420, 900, 760); scene.add(hemi, key); await rest();
        let kits = makeKits(o.home, o.away), G0 = null, pitch = null; const mine = makeTeam(T), crew = makeTeam(T), pitches = new Map(); ends.push(() => pitches.forEach((p) => p.end()));
        /** The right pitch for a game. Each is made once and kept. */
        function ground(P) { let p = pitches.get(P.k); if (!p) { p = makePitch(T, P, { level, calm: !!o.calm, home: kits.hue[0], away: kits.hue[1], aniso }); pitches.set(P.k, p); scene.add(p.group); } pitches.forEach((q) => { q.group.visible = q === p; }); pitch = p; }

        /* ---------- the marks on the grass, all in one: shadows, rings, where a high ball comes down, where a pass would go ---------- */
        const mt = new T.CanvasTexture(marks()); mt.anisotropy = 4; ends.push(() => mt.dispose()); const DYN = 35048, NM = 72, dp = new Float32Array(NM * 12), du = new Float32Array(NM * 8), dc = new Float32Array(NM * 16), quads = (n) => { const a = []; for (let i = 0; i < n; i++) a.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); return a; }, dg = new T.BufferGeometry(); [["position", dp, 3], ["uv", du, 2], ["aC", dc, 4]].forEach(([n, x, k]) => { const q = new T.BufferAttribute(x, k); q.setUsage(DYN); dg.setAttribute(n, q); }); dg.setIndex(quads(NM));
        const dm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uM: { value: mt } }, vertexShader: "attribute vec4 aC;varying vec2 v;varying vec4 c;void main(){v=uv;c=aC;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}", fragmentShader: "uniform sampler2D uM;varying vec2 v;varying vec4 c;void main(){float a=texture2D(uM,v).a*c.a;if(a<.004)discard;gl_FragColor=vec4(c.rgb,a);\n#include <colorspace_fragment>\n}" }), decals = new T.Mesh(dg, dm); decals.frustumCulled = false; decals.renderOrder = 3; scene.add(decals); ends.push(() => { dg.dispose(); dm.dispose(); }); let nm = 0;
        const QX = [-1, 1, 1, -1], QY = [-1, -1, 1, 1], col = new T.Color(), rgbOf = (h) => { col.set(h); return [col.r, col.g, col.b]; }, WHITE = [1, 1, 1], BLACK = [0.004, 0.016, 0.012], AMBER = rgbOf("#FFC44D"), HOT = rgbOf("#FF8A1E");
        /** One mark on the grass: which picture, where, how big, turned to (0: its top toward -z), color, how strong. */
        const mark = (cell, x, z, r, rot, c, a, y = 0.8, r2 = r) => { if (nm >= NM || a <= 0.004) return; const n = nm++ * 4, s = Math.sin(rot), k = Math.cos(rot), cx = cell % 4, cy = cell >> 2; for (let i = 0; i < 4; i++) { const j = n + i, qx = QX[i] * r, qz = -QY[i] * r2; dp[j * 3] = x + qx * k + qz * s; dp[j * 3 + 1] = y; dp[j * 3 + 2] = z - qx * s + qz * k; du[j * 2] = (cx + (QX[i] > 0 ? 0.996 : 0.004)) * 0.25; du[j * 2 + 1] = 1 - (cy + (QY[i] > 0 ? 0.004 : 0.996)) * 0.5; dc[j * 4] = c[0]; dc[j * 4 + 1] = c[1]; dc[j * 4 + 2] = c[2]; dc[j * 4 + 3] = a; } };
        /* ---------- what faces the camera, all in one: the arrow over the student's player, the streak behind a hard shot, a penalty's aim ---------- */
        const NF = 24, fp = new Float32Array(NF * 12), fq = new Float32Array(NF * 12), fc = new Float32Array(NF * 16), fg = new T.BufferGeometry(); [["position", fp, 3], ["aQ", fq, 3], ["aC", fc, 4]].forEach(([n, a, k]) => { const b = new T.BufferAttribute(a, k); b.setUsage(DYN); fg.setAttribute(n, b); }); fg.setIndex(quads(NF));
        const fm = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: M.CustomBlending, blendSrc: M.OneFactor, blendDst: M.OneMinusSrcAlphaFactor, uniforms: { uM: { value: mt } }, vertexShader: "attribute vec3 aQ;attribute vec4 aC;varying vec2 v;varying vec4 c;varying float s;vec2 cellAt(float c,vec2 e){return vec2((mod(c,4.)+.004+e.x*.992)*.25,1.-(floor(c/4.)+1.-(.004+e.y*.992))*.5);}void main(){float cell=floor(aQ.z),i=floor(fract(aQ.z)*8.+.5);vec2 e=vec2(i==1.||i==2.?1.:0.,i>1.5?1.:0.);float k=mod(cell,32.);if(cell>31.5)e.y=.5;v=cellAt(mod(k,16.),e);s=step(15.5,k);c=aC;vec4 p=viewMatrix*vec4(position,1.);p.xy+=aQ.xy;gl_Position=projectionMatrix*p;if(k==4.)gl_Position.z=-.999*gl_Position.w;}", fragmentShader: "uniform sampler2D uM;varying vec2 v;varying vec4 c;varying float s;void main(){vec4 t=texture2D(uM,v);float a=t.a*c.a;vec3 k=mix(t.rgb*c.rgb,c.rgb,s);gl_FragColor=vec4(k*a,a*(1.-s));\n#include <colorspace_fragment>\n}" }), fx = new T.Mesh(fg, fm); fx.frustumCulled = false; fx.renderOrder = 9; scene.add(fx); ends.push(() => { fg.dispose(); fm.dispose(); }); let nf = 0;
        const bill = (cell, x, y, z, w, h, c, a, add) => { if (nf >= NF || a <= 0.01) return; const n = nf++; for (let i = 0; i < 4; i++) { const k = n * 4 + i; fp[k * 3] = x; fp[k * 3 + 1] = y; fp[k * 3 + 2] = z; fq[k * 3] = QX[i] * w; fq[k * 3 + 1] = QY[i] * h; fq[k * 3 + 2] = cell + (add ? 16 : 0) + i / 8; fc[k * 4] = c[0]; fc[k * 4 + 1] = c[1]; fc[k * 4 + 2] = c[2]; fc[k * 4 + 3] = a; } };
        const dirV = new T.Vector3();
        /** A piece of streak from a to b, wa and wb wide: flat to the camera, soft at its sides. */
        const strip = (a, b, wa, wb, c, aa, ab, add) => { if (nf >= NF) return; dirV.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).transformDirection(cam.matrixWorldInverse); const l = Math.hypot(dirV.x, dirV.y) || 1, px = -dirV.y / l, py = dirV.x / l, n = nf++; for (let i = 0; i < 4; i++) { const k = n * 4 + i, e = i > 1 ? b : a, w = (i > 1 ? wb : wa) * QX[i]; fp[k * 3] = e[0]; fp[k * 3 + 1] = e[1]; fp[k * 3 + 2] = e[2]; fq[k * 3] = px * w; fq[k * 3 + 1] = py * w; fq[k * 3 + 2] = MARK.glow + 32 + (add ? 16 : 0) + i / 8; fc[k * 4] = c[0]; fc[k * 4 + 1] = c[1]; fc[k * 4 + 2] = c[2]; fc[k * 4 + 3] = i > 1 ? ab : aa; } };
        /* ---------- the ball ---------- */
        const pic = new T.CanvasTexture(ballSkin(256, 128)); pic.colorSpace = T.SRGBColorSpace; pic.anisotropy = 2; pic.wrapS = M.RepeatWrapping; const bg = globe(BALL, 16, 10), bm = new T.MeshStandardMaterial({ map: pic, roughness: 0.45, emissive: "#FFFFFF", emissiveMap: pic, emissiveIntensity: 0.16 }), ball = new T.Mesh(bg, bm), axis = new T.Vector3(); ball.frustumCulled = false; scene.add(ball); ends.push(() => { pic.dispose(); bg.dispose(); bm.dispose(); });
        /* so it is never lost: a dark ring round it, against white lines and white shirts, that nothing hides, and where a player is in front of it the same ball seen faintly through them */
        const gm = new T.MeshBasicMaterial({ map: pic, transparent: true, opacity: 0.8, depthWrite: false, depthFunc: 6 }), ghost = new T.Mesh(bg, gm), rg = new T.BufferGeometry(), rm = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uP: { value: ball.position }, uR: { value: BALL } }, vertexShader: "uniform vec3 uP;uniform float uR;varying vec2 v;void main(){v=position.xy*1.4;vec4 p=viewMatrix*vec4(uP,1.);p.xy+=v*uR;gl_Position=projectionMatrix*p;}", fragmentShader: "varying vec2 v;void main(){float d=length(v),w=fwidth(d)*.7,a=smoothstep(.98-w,.98+w,d)*(1.-smoothstep(" + EDGE + "-w," + EDGE + "+w,d));if(a<.01)discard;gl_FragColor=vec4(.0033,.0103,.0578,a*.92);\n#include <colorspace_fragment>\n}" }), ring = new T.Mesh(rg, rm);   // depthFunc 6, three's own number: drawn only where something nearer is
        rg.setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); rg.setIndex([0, 1, 2, 0, 2, 3]); ghost.renderOrder = 7; ring.renderOrder = 8; ball.add(ghost); scene.add(ring); ghost.frustumCulled = ring.frustumCulled = false; ends.push(() => { gm.dispose(); rm.dispose(); rg.dispose(); });
        const NT = 14, trail = Array.from({ length: NT }, () => [0, -99, 0, 0]); let ti = 0, tw = 0, streak = 0, held = 0; const bo = [0, 0, 0], spot = [0, 0, 0];   // bo: how far the ball is drawn from where the game has it (in a keeper's hands)

        /* ---------- the players ---------- */
        /** Is somebody standing between the camera and the player it is there for? They are left out of that picture. */
        const inWay = (p, h, ex, ez) => { const dx = h.x - ex, dz = h.z - ez, l = Math.hypot(dx, dz) || 1, a = ((p.x - ex) * dx + (p.z - ez) * dz) / l; return a > -40 && a < l - 60 && Math.abs((p.x - ex) * dz - (p.z - ez) * dx) / l < 34 + a * 0.12; };
        let queue = []; const NONE = { mesh: null };
        function make(q) { const me = q.big, f = me ? FINE.me : G0.players.length > 12 ? FINE.many : FINE.few, b = (me ? mine : crew).body(q.w.look, { fine: f.fine, px: level > 1 && !me ? 128 : f.px, lump: f.lump, kit: q.w.kit() }); b.mesh.castShadow = false; b.mesh.visible = false; scene.add(b.mesh); q.k.b = b; }
        /** The players of this game and its pitch. A look that is already here isn't made again; the rest are made a few at a time as pictures are drawn. */
        function cast(G) {
            G0 = G; ground(G.pitch); const spare = [...kids.values()]; kids.clear(); queue = []; const many = G.players.length > 12, start_ = G.players[0]; G.players.forEach((p) => { const w = kits.of(p), big = p === start_, key_ = w.key + (big ? "!" : many ? "m" : "f"); let i = spare.findIndex((k) => k.key === key_ && k.b.mesh), k = i >= 0 ? spare.splice(i, 1)[0] : null; if (!k) { k = { key: key_, b: NONE, anim: null, wait: 0, slot: 0, drop() { if (this.b.mesh) { scene.remove(this.b.mesh); this.b.dispose(); } } }; queue.push({ k, w, big }); } k.p = p; k.anim = makeAnim(); k.wait = 0; k.slot = kids.size; kids.set(p.id, k); }); spare.forEach((k) => k.drop());
        }

        const lens = makeLens({ calm: o.calm }), v3 = new T.Vector3(), aim = (G, dt, v) => { const e = lens.aim(G, dt, v, W, H); cam.position.set(...e.eye); cam.lookAt(...e.at); if (cam.fov !== e.fov) { cam.fov = e.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); }, now = { ball: null, near: false, dead: false };
        let hype = 0.2, frame = 0, clock = 0, ms = 0;
        function draw(G, dt, v) {
            if (dead || lost) return false; if (waiting() > 1) { aim(G, dt, v); owed += dt; return false; } if (G0 !== G) cast(G); for (let i = 0; i < 2 && queue.length; i++) make(queue.shift()); const t = performance.now(); pose(G, dt + owed, v, dt); owed = 0; paint(); ms += (performance.now() - t - ms) * 0.05; sent.push(fence()); return true;
        }
        let owed = 0;
        /** Everything put where it is now, and nothing drawn. */
        function pose(G, dt, v, camDt = dt) {
            aim(G, camDt, v); frame++; clock += dt; hype = damp(hype, v.hype == null ? 0.25 : v.hype, 3, dt); nm = nf = 0; const me = G.me, b = G.ball, ex = cam.position.x, ey = cam.position.y, ez = cam.position.z, tele = cam.fov < 33 ? 1 : 0.6; const hero = v.cam === "goal" ? lens.who() || b.by || me : null; now.dead = G.state === "over" || G.state === "goal";
            /* where a pass would go, thin, under everything */
            const A = G.aim; if (A && G.state === "live") { const dx = A.x - b.x, dz = A.z - b.z, d = Math.hypot(dx, dz), n = Math.min(7, Math.floor((d - 50) / 62)), r = Math.atan2(-dx, -dz); for (let i = 0; i < n; i++) { const u = (i + 1) / (n + 1); mark(MARK.dot, b.x + dx * u, b.z + dz * u, 17, r, WHITE, 0.85 - u * 0.3, 0.9); } mark(MARK.land, A.x, A.z, A.to ? 32 : 26, clock * 0.8, WHITE, 0.6, 0.9); }
            kids.forEach((k) => {
                const p = k.p, B = k.b; if (!B.mesh) return; v3.set(p.x, 60, p.z).project(cam); const on = !(hero && p !== hero && inWay(p, hero, ex, ez)) && v3.z < 1 && Math.abs(v3.x) < 1 + 150 / Math.max(80, W * 0.09) && Math.abs(v3.y) < 1.34, d = Math.hypot(p.x - ex, 60 - ey, p.z - ez) * tele; k.wait += dt; k.on = on; B.mesh.visible = on;
                const each = p === me || p === b.by || p.act ? 1 : !on ? 3 : d > 1900 ? 2 : 1; if (each === 1 || (frame + k.slot) % each === 0 || !p.pose || k.new_ == null) { now.ball = b; now.near = on && (p === me || d < 1700); p.pose = k.anim.step(p, Math.min(0.12, k.wait), now); k.wait = 0; k.new_ = 1; if (on) { const c = Math.cos(p.face), s = Math.sin(p.face); B.set(p.pose, clock + k.slot * 3, [((p.vx * c - p.vz * s) / 100) * 0.55, 0, ((p.vx * s + p.vz * c) / 100) * 0.7]); } }
                if (!on) return; const m = B.mesh; m.position.set(p.x, offGround(p), p.z); m.rotation.y = p.face; m.updateMatrixWorld(); const act = p.act && p.act.k, blink = !act && ((clock * 0.31 + k.slot * 0.37) % 1) < 0.035; B.face(act === "cheer" ? "glad" : blink ? "shut" : "", act === "cheer" ? "smile" : act === "shot" || act === "dive" || act === "slide" || act === "fall" || act === "head" ? "oh" : "");
                const hot = G.fire && G.fire[p.team] > 0 ? 0.42 + 0.16 * Math.sin(clock * 9 + k.slot) : 0; B.uni.uGlow.value.setRGB(hot, hot * 0.4, hot * 0.05); const c = Math.cos(p.face), s = Math.sin(p.face), hx = p.x + p.pose[0] * c + p.pose[2] * s, hz = p.z - p.pose[0] * s + p.pose[2] * c, lift = offGround(p) + Math.max(0, p.pose[1] - 66), low = clamp((52 - p.pose[1]) / 36, 0, 1);
                mark(MARK.shadow, hx, hz, 96 - Math.min(24, lift * 0.3), 0, BLACK, 0.74 - Math.min(0.4, lift * 0.006), 0.7); if (low > 0) { const up = p.pose; mark(MARK.glow, hx + (up[9] * c + up[11] * s) * 14, hz + (-up[9] * s + up[11] * c) * 14, 46, Math.atan2(up[9] * c + up[11] * s, -up[9] * s + up[11] * c), BLACK, 0.5 * low, 0.75, 60); }
                if (hot) mark(MARK.glow, hx, hz, 52, 0, HOT, 0.34 + 0.1 * Math.sin(clock * 11 + k.slot * 2), 0.78);
                if (p === me && v.cam !== "goal" && v.cam !== "show") { mark(MARK.ring, p.x, p.z, 31, 0, AMBER, 0.95, 0.95); mark(MARK.wedge, p.x + s * 38, p.z + c * 38, 42, p.face + Math.PI, AMBER, 0.95, 0.95); if (v.cam !== "pens") { const y = offGround(p) + Math.min(TALL + 8, p.pose[1] + 62) + 26 + Math.sin(clock * 4) * 2.5, q = clamp(Math.hypot(p.x - ex, y - ey, p.z - ez) * Math.tan((cam.fov / 2) * 0.01745) * 0.021, 7, 26); const hd = k.anim.at(p, 2); bill(MARK.arrow, hd[0], y, hd[2], q, q * 0.9, AMBER, 1); } }
                else if (p === G.next && v.cam === "play") mark(MARK.ring, p.x, p.z, 27, 0, WHITE, 0.34, 0.92);
            });
            /* the ball: where the game has it, or in the hands that hold it */
            const h = b.held && b.by && b.by.hands ? [...kids.values()].find((k) => k.p === b.by) : null; if (h && h.b.mesh) { const q = h.anim.hands(b.by); held = Math.min(1, held + dt * 9); for (let i = 0; i < 3; i++) spot[i] = q[i] - (i ? (i > 1 ? b.z : b.y) : b.x); spot[0] += Math.sin(b.by.face) * 4; spot[2] += Math.cos(b.by.face) * 4; } else held = Math.max(0, held - dt * 9); for (let i = 0; i < 3; i++) bo[i] = spot[i] * held; const x = b.x + bo[0], y = Math.max(BALL, b.y + bo[1]), z = b.z + bo[2], sp = Math.hypot(b.vx, b.vz), all = Math.hypot(sp, b.vy || 0); ball.position.set(x, y, z);
            let big = 1; if (!b.held) { if (sp > 5) axis.set(b.vz / sp, 0, -b.vx / sp); ball.rotateOnWorldAxis(axis, dt * Math.min(15, sp / BALL) * (b.y > 30 && b.spin ? -1 : 1)); } { big = ballSize(Math.hypot(x - ex, y - ey, z - ez), cam.fov, v.cam, H, tele); ball.scale.setScalar(big); ball.position.y += BALL * (big - 1); rm.uniforms.uR.value = BALL * big; ghost.visible = ring.visible = inPlay(v.cam); }
            mark(MARK.glow, x + y * 0.04, z + y * 0.02, (15 + y * 0.03) * Math.max(1, big * 0.85), 0, BLACK, clamp(0.85 - y * 0.0022, 0.2, 0.85), 0.72); if (!b.by && !b.held && (b.y > 70 || (b.vy || 0) > 160)) { const a = GRAV / 2, q = b.vy || 0, t = (q + Math.sqrt(q * q + 4 * a * Math.max(0, b.y - BALL))) / (2 * a); if (t > 0.22 && t < 4) { const lx = b.x + b.vx * t, lz = b.z + b.vz * t; mark(MARK.land, lx, lz, 24 + 24 * Math.min(1.2, t), -clock * 1.5, AMBER, clamp((t - 0.2) * 3, 0, 0.9), 0.96); } }
            /* a streak behind a hard shot, or a ball on fire */
            const hard = b.hot || (!b.by && all > 980); streak = damp(streak, hard ? 1 : 0, hard ? 30 : 7, dt); tw += dt; if (tw > 0.012) { tw = 0; ti = (ti + 1) % NT; const q = trail[ti]; q[0] = x; q[1] = y; q[2] = z; q[3] = streak; } { let from = [x, y, z, streak]; for (let i = 0; i < NT; i++) { const q = trail[(ti - i + NT) % NT], a = (1 - i / NT) * from[3], e = (1 - (i + 1) / NT) * q[3]; if (q[3] < 0.03) break; if (Math.hypot(q[0] - from[0], q[1] - from[1], q[2] - from[2]) < 200) strip(from, q, BALL * 1.25 * a, BALL * 1.25 * e, b.hot ? HOT : WHITE, a * (b.hot ? 0.95 : 0.8), e * (b.hot ? 0.95 : 0.8)); from = q; } } if (b.hot) { bill(MARK.glow, x, y, z, 24, 24, HOT, 0.8); bill(MARK.glow, x, y, z, 15, 15, AMBER, 0.7); }
            const S_ = G.pens; if (S_ && S_.aim && (S_.phase === "aim" || S_.phase === "run")) bill(MARK.sight, G.pitch.hx - 6, S_.aim.y, S_.aim.z, 19, 19, S_.turn ? WHITE : AMBER, 0.95);
            fg.setDrawRange(0, nf * 6); fg.attributes.position.needsUpdate = fg.attributes.aQ.needsUpdate = fg.attributes.aC.needsUpdate = true; fx.visible = nf > 0; dg.setDrawRange(0, nm * 6); dg.attributes.position.needsUpdate = dg.attributes.uv.needsUpdate = dg.attributes.aC.needsUpdate = true; pitch.step(dt, hype);
        }
        const paint = () => ren.render(scene, cam);
        /** What happened in the game, for what the picture does about it. */
        function happened(e) {
            const b = G0 && G0.ball; if (!b || !pitch) return; if (e.k === "net") pitch.net(b.x >= 0 ? 1 : -1, b.y, b.z, Math.hypot(b.vx, b.vz, b.vy || 0) / 1100 || 0.6); else if (e.k === "goal") { lens.star(e.p || null); pitch.joy(e.team ? 0.45 : 1); lens.hit(e.team ? 0.25 : 0.55); } else if (e.k === "post") { lens.hit(0.35); pitch.joy(0.2); } else if (e.k === "save") pitch.joy(0.25); else if (e.k === "end" && e.team === 0) pitch.joy(1); else if (e.k === "pen" && e.ok) pitch.joy(e.team ? 0.4 : 0.9);
        }
        /* ---------- never more than the chip can carry: a mark after each picture says when it is done, and there are never more than two on the way ---------- */
        const gl = ren.getContext(), sent = [], fence = () => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return f; }, done = (f) => !f || gl.isContextLost() || gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED;
        function waiting() { while (sent.length && done(sent[0])) gl.deleteSync(sent.shift()); return sent.length; }
        const settle = async (most = 20000) => { const f = fence(), t = performance.now(); while (!done(f)) { if (performance.now() - t > most) throw new Error("too slow"); await new Promise((r) => setTimeout(r, 4)); } gl.deleteSync(f); await rest(); if (dead || lost || gl.isContextLost()) throw new Error("lost"); return performance.now() - t; };
        let step = clamp(o.step == null ? 2 : o.step, 0, LAST), best = o.best == null ? 2 : o.best, told = false; const pace = makePace(), fine = o.sharp || 1;   // best: the best step this device may earn. fine: the screen's own dots a pixel
        const put = () => { dpr = Math.min(STEPS[step].sharp, Math.max(1, fine)); ren.setPixelRatio(dpr); ren.setSize(W, H, false); };
        /** Told how long since the last picture, in ms, each time one was drawn. */
        function keep(m) { if (o.force) return; const d = pace.tick(m); if (!d) return; if (d > 0) { if (step >= LAST) { if (!told && o.slow) { told = true; o.slow(); } return; } step = Math.min(LAST, step + d); best = Math.max(best, step); put(); } else if (step > best) { step--; put(); } }
        /** The gentle start: programs made ready off to the side, then one part at a time in a picture the size of a stamp, then the whole of it, softer until it is quick enough. */
        async function warm(G, v) {
            cast(G); while (queue.length) { make(queue.shift()); await rest(); if (dead || lost) throw new Error("lost"); } pose(G, 0.016, v); const all = [], w = W, h = H; ren.setPixelRatio(1); ren.setSize(Math.max(64, Math.round(w / 9)), Math.max(48, Math.round(h / 9)), false);
            if (ren.compileAsync) await Promise.race([ren.compileAsync(scene, cam), new Promise((r) => setTimeout(r, 25000))]); if (dead || lost) throw new Error("lost");
            scene.traverse((x) => { if (x.isMesh) { all.push([x, x.visible, x.frustumCulled]); x.visible = false; x.frustumCulled = false; } });
            try { for (const e of all) { e[0].visible = true; ren.render(scene, cam); await settle(); e[0].visible = false; } } finally { all.forEach(([x, a, b]) => { x.visible = a; x.frustumCulled = b; }); }
            put(); if (o.force) return; for (let i = 0; i <= LAST; i++) { paint(); await settle(); paint(); const m = await settle(); if (m < 40 || step >= LAST) { if (m > 260) throw new Error("too slow"); break; } step = Math.min(LAST, step + (m > 120 ? 2 : 1)); best = Math.max(best, step); put(); }
        }
        function size(w, h) { W = Math.max(2, w); H = Math.max(2, h); cam.aspect = W / H; cam.updateProjectionMatrix(); ren.setPixelRatio(dpr); ren.setSize(W, H, false); }
        size(o.w || canvas.clientWidth || 800, o.h || canvas.clientHeight || 500);
        return { kind: "3d", lens, cast, follow: aim, draw, size, warm, keep, idle: pace.clear, end, cam, happened, hit: lens.hit, cut: lens.cut, way: lens.way,
            colors(a, b) { const k = makeKits(a, b); if (k.hue.join() === kits.hue.join()) return; kits = k; pitches.forEach((p) => p.colors(...k.hue)); if (G0) cast(G0); },
            /** Tests: one picture from anywhere. */
            look(e, a, fov = 30) { cam.position.set(...e); cam.lookAt(...a); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); kids.forEach((k) => { if (k.b.mesh) k.b.mesh.visible = true; }); paint(); },
            project([x, y, z]) { v3.set(x, y, z).project(cam); return [(v3.x * 0.5 + 0.5) * W, (0.5 - v3.y * 0.5) * H, v3.z < 1]; }, info: () => ({ tris: ren.info.render.triangles, calls: ren.info.render.calls, dpr, level, step, best, ms: Math.round(ms * 100) / 100, people: [...kids.values()].map((k) => (k.b.mesh ? k.b.tris : 0)), pitch: pitch ? pitch.tris : 0 }) };
    } catch (e) { end(); throw e; }
}
