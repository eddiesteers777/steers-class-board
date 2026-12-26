/* ==========================================
   Anchor Board — what they wear in Harbor Kickoff, and the ball (Dec 26 2026). Amber shirts and navy shorts for the student's team; the other side's color is handed in and moved if it could be
   mixed up with ours or with the grass; each keeper gets a color nobody else has, long sleeves and gloves. A student keeps their own face, hair, hat, glasses and shoe color. Pure pictures: canvases and numbers.

   makeKits(home, away) -> { of(p) -> { key, look, kit(no) }, hue: [home, away] }     p: a player of js/kickCore.js; kit(): js/hoopsBody.js body({ kit })
   ballSkin() -> canvas     far(a, b) how different two colors look, 0..1
========================================== */
import * as Buddy from "./buddy.js?v=2";
import { rgb } from "./shape3d.js?v=2";
export const HOME = "#F7B32B", NAVY = "#12295F", GRASS = "#2F8A3C";
const lab = (h) => { const [r, g, b] = rgb(h), l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
export const far = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot((p[0] - q[0]) * 0.8, (p[1] - q[1]) * 1.6, (p[2] - q[2]) * 1.6); };
const shade = (h, k) => { const n = parseInt(h.slice(1), 16), f = (v) => Math.round(k <= 1 ? v * k : v + (255 - v) * (k - 1)).toString(16).padStart(2, "0"); return "#" + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); }, lightOn = (h) => lab(h)[0] < 0.68;
/* what stands in when a color is too close to another's */
const SPARE = ["#D7263D", "#2563EB", "#F4F7FB", "#7C3AED", "#0EA5B7", "#1F2937"], GLOVE = ["#F4F7FB", "#FF5D73"], KEEP = ["#1FC8DB", "#F0509F", "#8B5CF6", "#FF6B35"];
const HEX = /^#[0-9a-f]{6}$/i, apart = (c, list, least) => list.every((x) => far(c, x) > least);

/** The shirt's picture. Drawn on the 1024 by 512 js/kid3d.js uses, at half that: x round the body (0 the back, 512 the front), y from the collar to the hem. */
function shirtPic({ shirt, trim, ink, edge, cut }, no) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d"); g.scale(0.5, 0.5); g.fillStyle = shirt; g.fillRect(0, 0, 1024, 512); const each = (f) => { for (const x of [0, 512, 1024]) { g.save(); g.translate(x, 0); f(); g.restore(); } };
    if (cut === "wave") { g.fillStyle = shade(shirt, 0.9); for (let k = 0; k < 6; k++) { g.beginPath(); for (let x = 0; x <= 1024; x += 16) g.lineTo(x, 60 + k * 84 + Math.sin((x / 1024) * Math.PI * 8 + k) * 14); for (let x = 1024; x >= 0; x -= 16) g.lineTo(x, 88 + k * 84 + Math.sin((x / 1024) * Math.PI * 8 + k) * 14); g.fill(); } }
    else if (cut === "bars") { g.fillStyle = shade(shirt, 0.84); for (let x = 16; x < 1024; x += 64) g.fillRect(x, 0, 32, 512); } else if (cut === "zig") { g.strokeStyle = shade(shirt, 0.8); g.lineWidth = 20; for (let k = 0; k < 7; k++) { g.beginPath(); for (let i = 0; i <= 16; i++) g.lineTo(i * 64, 40 + k * 76 + (i % 2) * 40); g.stroke(); } }
    for (const x of [256, 768]) { g.fillStyle = trim; g.fillRect(x - 24, 0, 48, 512); g.fillStyle = shade(trim, 1.25); g.fillRect(x - 5, 0, 10, 512); } g.fillStyle = trim; g.fillRect(0, 484, 1024, 28); each(() => { g.beginPath(); g.moveTo(-86, 0); g.lineTo(86, 0); g.lineTo(0, 64); g.fill(); });
    const t = String(no == null ? "" : no), put = (x, y, z) => { g.save(); g.translate(x, y); g.scale(t.length > 1 ? 0.74 : 0.94, 1); g.font = "800 " + z + "px 'Bricolage Grotesque','Arial Black',Arial,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = z * 0.13; g.strokeStyle = edge; g.strokeText(t, 0, 0); g.fillStyle = ink; g.fillText(t, 0, 0); g.restore(); };
    if (t) { put(0, 256, 300); put(1024, 256, 300); put(512, 236, 176); }
    const a = g.createLinearGradient(0, 0, 0, 512); a.addColorStop(0, "rgba(255,255,255,.10)"); a.addColorStop(0.4, "rgba(255,255,255,0)"); a.addColorStop(1, "rgba(0,0,0,.16)"); g.fillStyle = a; g.fillRect(0, 0, 1024, 512); return c;
}
export function makeKits(home, away) {
    const H = HEX.test(home || "") ? home : HOME; let A = HEX.test(away || "") ? away : "#2563EB"; if (!apart(A, [H], 0.2) || !apart(A, [GRASS], 0.17)) A = SPARE.filter((c) => apart(c, [H], 0.2) && apart(c, [GRASS], 0.17)).sort((a, b) => far(a, A) - far(b, A))[0] || SPARE[0];
    const pick = (not) => KEEP.map((c) => [Math.min(...not.map((x) => far(c, x))), c]).sort((a, b) => b[0] - a[0])[0][1], kh = pick([H, A, GRASS]), ka = pick([H, A, GRASS, kh]), hs = H.toUpperCase() === HOME ? NAVY : far(NAVY, H) > 0.2 ? NAVY : "#F4F7FB", as = lightOn(A) ? "#F4F7FB" : "#1B2A4E";
    const out = (shirt, shorts, cut, gloves) => { const ink = lightOn(shirt) ? "#FFFFFF" : NAVY, l = { shirt: rgb(shirt), trim: rgb(shorts), shorts: rgb(shorts), hem: rgb(shirt), sock: rgb(shirt), glove: gloves ? rgb(gloves) : null, long: !!gloves }; return (no) => Object.assign({ art: shirtPic({ shirt, trim: shorts, ink, edge: lightOn(shirt) ? shade(shirt, 0.45) : "#FFFFFF", cut }, no) }, l); };
    const K = [[out(H, hs, "wave"), out(kh, shade(kh, 0.32), "zig", GLOVE[0])], [out(A, as, "bars"), out(ka, shade(ka, 0.32), "zig", GLOVE[1])]];
    /** Their own look with the team's clothes on: plain short sleeves, shorts, laced boots in their own shoe color, nothing on the back. */
    const suit = (lk) => { const o = Buddy.parse(lk); return Buddy.stringify(Object.assign(o, { t: 0, u: 9, b: 1, v: 0, x: 0, f: 0 })); };
    return { hue: [H, A], of: (p) => ({ key: [p.lk, p.team, p.gk ? 1 : 0, p.no, H, A].join(), look: suit(p.lk), kit: () => K[p.team][p.gk ? 1 : 0](p.no) }) };
}

/** The match ball: white, with navy five sided patches, amber hearts and thin seams, wrapped the way a globe's map is. */
export function ballSkin(W = 256, H = 128) {
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), im = g.createImageData(W, H), f = (1 + Math.sqrt(5)) / 2, V = [], S = [], n3 = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
    for (const a of [-1, 1]) for (const b of [-1, 1]) { V.push(n3([0, a, b * f]), n3([a, b * f, 0]), n3([b * f, 0, a])); for (const d of [-1, 1]) S.push(n3([a, b, d])); S.push(n3([0, a / f, b * f]), n3([a / f, b * f, 0]), n3([b * f, 0, a / f])); }   // V: the 12 patches. S: the middles of the 20 white ones
    const rot = (x, y, z) => { const p = 0.55, q = 0.36, a = x * Math.cos(p) - y * Math.sin(p), b = x * Math.sin(p) + y * Math.cos(p); return [a, b * Math.cos(q) - z * Math.sin(q), b * Math.sin(q) + z * Math.cos(q)]; };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const a = (i / W) * Math.PI * 2, b = ((j + 0.5) / H) * Math.PI, d = rot(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)); let best = -1, near = null; for (const v of V) { const q = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; if (q > best) { best = q; near = v; } }
        /* a five sided patch: how far out along the way to the nearest of its five edges */
        let e = -1, h1 = -1, h2 = -1; for (const s of S) { const q = s[0] * d[0] + s[1] * d[1] + s[2] * d[2]; if (q > h1) { h2 = h1; h1 = q; } else if (q > h2) h2 = q; } for (const v of V) if (v !== near) { const q = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; if (q > e) e = q; }
        const out = Math.acos(Math.min(1, best)), side = (best - e) * 0.9, k = (j * W + i) * 4, seam = h1 - h2 < 0.022 && out > 0.36, patch = out < 0.36 && side > 0.36 - 0.02, C = out < 0.13 ? [247, 179, 43] : patch || out < 0.3 ? [20, 34, 84] : seam ? [168, 178, 196] : [250, 251, 255]; im.data[k] = C[0]; im.data[k + 1] = C[1]; im.data[k + 2] = C[2]; im.data[k + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
}
