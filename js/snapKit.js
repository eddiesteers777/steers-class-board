/* ==========================================
   Anchor Board — what they wear in Harbor Gridiron, and the ball (Dec 27 2026). A student's own face and skin in a helmet with a face mask, a jersey with their number, pads, football pants and long socks: amber and navy for
   the student's side, the other side's color (moved if it could be mixed up with ours or the grass, js/kickKit.js) with white pants and a white helmet. Hats and hair stay in the locker room, so nothing pokes through.

   Twenty two players open as fast as a few: a body (js/hoopsBody.js) is only built once for each team and skin color, and whoever shares it has a small picture (face, number) and joints of their own.
   makeWear(T, { home, away }) -> { hue: [home, away], wear(p, { me, px }) -> W, key(p), drop() }
     W: { mesh, uni, tris, set(pose, t, lag, big), face(eyes, mouth), dispose() }
   ballSkin() -> canvas, wrapped the way a globe's map is, its ends at the top and the bottom
========================================== */
import * as Buddy from "./buddy.js?v=2";
import { makeTeam } from "./hoopsBody.js?v=2";
import { pose, skeleton } from "./hoopsMoves.js?v=2";
import { eyeArt, mouthArt } from "./kid3d.js?v=5";
import { makeKits, far, NAVY } from "./kickKit.js?v=1";
import { rgb } from "./shape3d.js?v=2";
const PIC = 256, CELL = 64, PALE = "#F4F7FB", D = Math.PI / 180, bytes = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const bright = (h) => { const [r, g, b] = rgb(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, shade = (h, k) => "#" + bytes(h).map((v) => Math.round(k <= 1 ? v * k : v + (255 - v) * (k - 1)).toString(16).padStart(2, "0")).join("");
/** The colors of a side: jersey, its trim and numbers, pants, helmet and its stripe, the mask, socks and shoes. */
function dress(home, away) {
    const H = home, A = away, hs = far(NAVY, H) > 0.2 ? NAVY : PALE, ink = (c) => (bright(c) < 0.42 ? "#FFFFFF" : NAVY), edge = (c) => (bright(c) < 0.42 ? shade(c, 0.45) : "#FFFFFF");
    return [{ shirt: H, trim: hs, pants: hs, helmet: hs, stripe: H, mask: H, sock: H, shoe: "#1A2236", ink: ink(H), edge: edge(H) }, { shirt: A, trim: "#FFFFFF", pants: PALE, helmet: PALE, stripe: A, mask: shade(A, 0.75), sock: A, shoe: "#1A2236", ink: ink(A), edge: edge(A) }].map((k, i) => (i && bright(A) > 0.7 ? { ...k, trim: "#1B2A4E", pants: "#1B2A4E", helmet: "#1B2A4E", stripe: PALE, mask: PALE, sock: "#1B2A4E" } : k));
}
/** The jersey's picture, 512 by 256: x round the body (0 the back, 256 the front), y from the collar to the hem. */
function jersey(k, no) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d"); g.fillStyle = k.shirt; g.fillRect(0, 0, 512, 256); for (const x of [128, 384]) { g.fillStyle = k.trim; g.fillRect(x - 9, 60, 18, 196); } g.fillStyle = k.trim; for (const x of [0, 256, 512]) { g.beginPath(); g.moveTo(x - 46, 0); g.lineTo(x + 46, 0); g.lineTo(x, 26); g.fill(); }
    const t = String(no == null ? "" : no), put = (x, y, z) => { g.save(); g.translate(x, y); g.scale(t.length > 1 ? 0.84 : 1.05, 1); g.font = "800 " + z + "px 'Bricolage Grotesque','Arial Black',Arial,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = z * 0.14; g.strokeStyle = k.edge; g.strokeText(t, 0, 0); g.fillStyle = k.ink; g.fillText(t, 0, 0); g.restore(); }; if (t) { put(0, 132, 172); put(512, 132, 172); put(256, 130, 128); } return c;
}
/** One small picture a player: the jersey on top, then the eyes and mouths (as js/hoopsBody.js lays them out). */
function picture(o, k, no, px) {
    const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d"); g.scale(px / PIC, px / PIC); g.drawImage(jersey(k, no), 0, 0, PIC, PIC / 2 - 4); const cell = (i, half, draw) => { const x = (i % 4) * CELL, y = PIC / 2 + Math.floor(i / 4) * CELL; g.save(); g.beginPath(); g.rect(x, y, CELL, CELL); g.clip(); g.translate(x + CELL / 2, y + CELL / 2); g.scale(CELL / 2 / half, CELL / 2 / half); draw(); g.restore(); };
    cell(0, 6.6, () => eyeArt(g, o.e, 1, 1)); cell(1, 6.6, () => eyeArt(g, o.e, 1, -1)); cell(2, 6.6, () => eyeArt(g, 0, 0, 1)); cell(3, 6.6, () => eyeArt(g, 1, 1, 1)); cell(4, 5.4, () => mouthArt(g, o.m)); cell(5, 5.4, () => mouthArt(g, 1)); cell(6, 5.4, () => mouthArt(g, 2)); return c;
}
/* ---------- the helmet and the pads: a few triangles, in the head's and the chest's own directions (units of a standing player), put on the body's list ---------- */
const inverse = (m) => { const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, k = 1 / (a * A + b * B + c * C); return [A * k, (c * h - b * i) * k, (b * f - c * e) * k, B * k, (a * i - c * g) * k, (c * d - a * f) * k, C * k, (b * g - a * h) * k, (a * e - b * d) * k]; };
function gear(k, fine) {
    const L = [], sheet = (j, nu, nv, f, col, skip, two, gloss = 1) => { const p = [], n = [], ix = []; for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) { const q = f(a / nu, b / nv); p.push(q.p); n.push(q.n); if (a < nu && b < nv && !(skip && skip((a + 0.5) / nu, (b + 0.5) / nv))) { const s = b * (nu + 1) + a; ix.push(s, s + 1, s + nu + 1, s + 1, s + nu + 2, s + nu + 1); if (two) ix.push(s, s + nu + 1, s + 1, s + 1, s + nu + 1, s + nu + 2); } } L.push({ j, p, n, ix, col: bytes(col), gloss }); };
    const R = 17.6, ball = (az, el, r, ey = 1) => { const c = Math.cos(el * D), n = [Math.sin(az * D) * c, Math.sin(el * D), Math.cos(az * D) * c]; return { p: [n[0] * r * 0.98, n[1] * r * ey + 0.6, n[2] * r * 1.03 - 0.6], n }; };
    /* the shell: all but the face, lower at the jaw */
    const nu = fine ? 24 : 16, nv = fine ? 12 : 8, face = (az, el) => Math.abs(az) < 58 && el < 25; sheet(2, nu, nv, (u, v) => { const az = u * 360 - 180, el = 90 - v * 142, q = ball(az, el, R); if (el < 25 && Math.abs(az) < 75 && Math.abs(az) > 50) q.p[2] += 1.6; return q; }, k.helmet, (u, v) => face(u * 360 - 180, 90 - v * 142));
    const ns = fine ? 12 : 8; for (const [w, up, c] of [[2.6, 0.5, k.stripe]]) sheet(2, 1, ns, (u, v) => { const a = 27 + v * 170, q = ball(0, a, R + up); q.p[0] = (u ? -1 : 1) * w; return q; }, c);
    /* the mask: two bars across below the eyes, one down each side and one in the middle, a chin */
    const bar = (el, a0, a1, r, wide = 1.1, n = fine ? 10 : 6) => sheet(2, n, 1, (u, v) => { const q = ball(a0 + (a1 - a0) * u, el, r); q.p[1] += v ? -wide : wide; return q; }, k.mask, null, true); bar(-30, -62, 62, 21); bar(-50, -58, 58, 20.2, 1.3); for (const a of [-26, 26]) sheet(2, 1, 2, (u, v) => { const q = ball(a, -29 - v * 21, 20.8); q.p[0] += u ? 0.9 : -0.9; return q; }, k.mask, null, true); if (fine) bar(-13, -62, -46, 19.6, 0.9, 2), bar(-13, 46, 62, 19.6, 0.9, 2);
    /* the pads: a cap over each shoulder, moving half with the arm */
    for (const s of [-1, 1]) sheet(s > 0 ? 3 : 6, fine ? 8 : 6, fine ? 4 : 3, (u, v) => { const a = u * 2 * Math.PI, b = v * 1.75, n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; return { p: [s * 13.5 + n[0] * 10.4, -5.5 + n[1] * 8.8, -0.5 + n[2] * 10.2], n }; }, k.shirt, null, false, 0.15); return L;
}
/** Takes the hair off a built body, gives the legs football's colors, and puts the helmet and pads on. */
function suited(T, b, k, skin, fine) {
    const P0 = pose("stand", 0); b.set(P0, 0, [0, 0, 0]); const J = b.uni.uJ.value, sk = skeleton(P0), g = b.mesh.geometry, A = (n) => g.getAttribute(n).array, col = A("aCol"), aj = A("aJ"), pos = A("position"), sc = rgb(skin).map((v) => Math.round(255 * Math.pow(Math.min(1, v), 1 / 2.2))), n = pos.length / 3, bad = new Uint8Array(n), paint = (i, h) => { const c = bytes(h); for (let q = 0; q < 3; q++) col[i * 4 + q] = c[q]; };
    const at = (i) => { const o = [0, 0, 0], w = aj[i * 4 + 2] / 255; for (const [j, f] of [[aj[i * 4], 1 - w], [aj[i * 4 + 1], w]]) for (let r = 0; r < 3; r++) o[r] += f * (J[j * 12 + r * 4] * pos[i * 3] + J[j * 12 + r * 4 + 1] * pos[i * 3 + 1] + J[j * 12 + r * 4 + 2] * pos[i * 3 + 2] + J[j * 12 + r * 4 + 3]); return o; };
    for (let i = 0; i < n; i++) { const j = aj[i * 4], cell = col[i * 4 + 3]; if (j >= 15 || aj[i * 4 + 1] >= 15) bad[i] = 1; else if (j === 2) { const d = Math.abs(col[i * 4] - sc[0]) + Math.abs(col[i * 4 + 1] - sc[1]) + Math.abs(col[i * 4 + 2] - sc[2]); if (!cell && d > 90) bad[i] = 1; } else if (j === 11 || j === 14) paint(i, k.shoe); else if (j === 9 || j === 10 || j === 12 || j === 13) { const y = at(i)[1]; paint(i, y > 27 ? k.pants : y > 24 ? shade(k.sock, 0.7) : y > 7 ? k.sock : k.shoe); } else if (j === 0 && !cell) paint(i, k.pants); }
    const ix = [], I = g.index.array; for (let i = 0; i < I.length; i += 3) if (!bad[I[i]] && !bad[I[i + 1]] && !bad[I[i + 2]]) ix.push(I[i], I[i + 1], I[i + 2]);
    const out = { position: [...pos], normal: [...A("normal")], aCol: [...col], aMat: [...A("aMat")], aJ: [...aj], aUv: [...A("aUv")] }; let base = n;
    for (const s of gear(k, fine)) { const body = s.j === 2 ? 2 : 1, [o, F] = sk[body], q = body * 12, m = [J[q], J[q + 1], J[q + 2], J[q + 4], J[q + 5], J[q + 6], J[q + 8], J[q + 9], J[q + 10]], V = inverse(m), t = [J[q + 3], J[q + 7], J[q + 11]], turn = (v) => [0, 1, 2].map((c) => F[0][c] * v[0] + F[1][c] * v[1] + F[2][c] * v[2]), by = (v) => [V[0] * v[0] + V[1] * v[1] + V[2] * v[2], V[3] * v[0] + V[4] * v[1] + V[5] * v[2], V[6] * v[0] + V[7] * v[1] + V[8] * v[2]];
        const outw = s.p.map((p) => turn(p)), flip = (() => { let sum = 0; for (let i = 0; i < Math.min(s.ix.length, 90); i += 3) { const [a, b_, c] = [s.p[s.ix[i]], s.p[s.ix[i + 1]], s.p[s.ix[i + 2]]], u = b_.map((v, e) => v - a[e]), w = c.map((v, e) => v - a[e]), nn = s.n[s.ix[i]]; sum += (u[1] * w[2] - u[2] * w[1]) * nn[0] + (u[2] * w[0] - u[0] * w[2]) * nn[1] + (u[0] * w[1] - u[1] * w[0]) * nn[2]; } return sum < 0; })();
        s.p.forEach((p, i) => { const w = outw[i].map((v, c) => v + o[c] - t[c]), nn = by(turn(s.n[i])), l = Math.hypot(...nn) || 1; out.position.push(...by(w)); out.normal.push(...nn.map((v) => Math.round((v / l) * 127)), 0); out.aCol.push(...s.col, 0); out.aMat.push(s.gloss === 1 ? 90 : 210, 0, 0, s.gloss === 1 ? 140 : 60); out.aJ.push(body, body, 0, 0); out.aUv.push(0, 0); }); for (let i = 0; i < s.ix.length; i += 3) ix.push(s.ix[i] + base, s.ix[i + (flip ? 2 : 1)] + base, s.ix[i + (flip ? 1 : 2)] + base); base += s.p.length; }
    const G = new T.BufferGeometry(), put = (name, Ty, c, q) => G.setAttribute(name, new T.BufferAttribute(new Ty(out[name]), c, q)); put("position", Float32Array, 3); put("normal", Int8Array, 4, true); put("aCol", Uint8Array, 4); put("aMat", Uint8Array, 4, true); put("aJ", Uint8Array, 4); put("aUv", Float32Array, 2); G.setIndex(new T.BufferAttribute(new Uint16Array(ix), 1)); return { geo: G, tris: ix.length / 3 };
}
export function makeWear(T, { home, away } = {}) {
    const hue = makeKits(home, away).hue, K = dress(...hue), team = makeTeam(T), protos = new Map(), linear = (h) => rgb(h);
    const parse = (p) => Buddy.parse(p.lk);
    function proto(p, me, lump) {
        const o = parse(p), key = [p.team, o.s, me ? 1 : 0, lump].join(); let q = protos.get(key); if (q) return q; const k = K[p.team], lk = Buddy.stringify(Object.assign({}, o, { h: 9, a: 0, g: 0, t: 0, u: 9, b: 1, v: 0, x: 0, f: 0, w: 8 })), kit = { art: jersey(k), shirt: linear(k.shirt), trim: linear(k.trim), shorts: linear(k.pants), hem: linear(k.pants), sock: linear(k.sock), glove: null, long: false };
        const b = team.body(lk, { fine: me ? 0.3 : 0.2, px: 64, lump: me ? 0.7 : lump, kit }), s = suited(T, b, k, Buddy.SKINS[o.s] || Buddy.SKINS[0], me); q = { b, ...s }; protos.set(key, q); return q;
    }
    /** One player's own: the shared body, with a face, a number and joints that are only theirs. */
    function wear(p, { me = false, px = 256, lump = 1.4 } = {}) {
        const q = proto(p, me, lump), src = q.b, tex = new T.CanvasTexture(picture(parse(p), K[p.team], p.no, px)); tex.colorSpace = T.SRGBColorSpace; tex.premultiplyAlpha = true; tex.anisotropy = 2; const J = new Float32Array(src.uni.uJ.value.length), uni = { uJ: { value: J }, uFace: { value: [0, 1, 4, 0] }, uPic: { value: tex }, uGlow: { value: new T.Color(0, 0, 0) }, uRim: src.uni.uRim };
        const m = new T.MeshStandardMaterial(), old = src.mesh.material; m.onBeforeCompile = (s) => { old.onBeforeCompile(s); Object.assign(s.uniforms, uni); }; m.customProgramCacheKey = old.customProgramCacheKey; const mesh = new T.Mesh(q.geo, m); mesh.frustumCulled = false;
        return { mesh, uni, tris: q.tris, set(P, t, lag, big = 1) { src.set(P, t, lag); const a = src.uni.uJ.value; if (big === 1) J.set(a); else for (let i = 0; i < a.length; i++) J[i] = a[i] * big; }, face(eyes, mouth) { const f = uni.uFace.value; f[0] = eyes === "shut" ? 2 : eyes === "glad" ? 3 : 0; f[1] = eyes === "shut" ? 2 : eyes === "glad" ? 3 : 1; f[2] = mouth === "smile" ? 5 : mouth === "oh" ? 6 : 4; }, dispose() { m.dispose(); tex.dispose(); if (mesh.parent) mesh.parent.remove(mesh); } };
    }
    return { hue, wear, key: (p) => { const o = parse(p); return [p.team, o.s, o.e, o.m, p.no].join(); }, get built() { return protos.size; }, drop() { protos.forEach((q) => { q.b.dispose(); q.geo.dispose(); }); protos.clear(); } };
}
/** The ball: brown and a little pebbled, two white bands near the points, white laces on one side. */
export function ballSkin(W = 256, H = 128) {
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.fillStyle = "#9A4B22"; g.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++) { g.fillStyle = i % 2 ? "rgba(50,18,4,.18)" : "rgba(255,190,130,.14)"; g.fillRect((i * 97.3) % W, (i * 45.7) % H, 2, 2); } g.fillStyle = "#FFFFFF"; for (const v of [0.29, 0.71]) g.fillRect(0, H * v - H * 0.03, W, H * 0.06);
    g.fillStyle = "#5C2A12"; for (const u of [0.25, 0.5, 0.75]) g.fillRect(W * u - 1, 0, 2, H); g.fillStyle = "#FFFFFF"; g.fillRect(W * 0.25 - 2, H * 0.36, 4, H * 0.28); for (let i = 0; i < 6; i++) g.fillRect(W * 0.25 - 9, H * (0.38 + i * 0.046), 18, 3); return c;
}
