/* Mock-up only (Dec 23 2026): top-down guide-map pictures of the Student hub, today and as proposed (../layout.js, ../SPEC.md).
   map.html?view=today|new|journey|7th. Reads the site's real map modules (js/pathMap.js, js/coastMap.js) read-only, so islands and boardwalks are where they really are.
   The maps are turned a quarter: the way to the lighthouse (+z, south) runs left to right, so the whole trip reads like a sentence. */
import * as L from "../layout.js";
import { mapFor, HOME_R, DECK_R, WALK_W } from "/js/pathMap.js?v=2";
import * as C from "/js/coastMap.js?v=8";

const VIEW = new URLSearchParams(location.search).get("view") || "new";
const W = 1600, H = 900;
const NAVY = "#081B45", AMBER = "#F2B33D", LB = "#B9D3EE", SAND = "#F2DDAE", SAND2 = "#E4C388", GRASS = "#7DB85A", GRASS2 = "#62A048", WOOD = "#B58C62", WOODD = "#7B5C42", STONE = "#EFE8D8", STONED = "#D3C8B1", CREAM = "#FFF7E6", PURPLE = "#8A63D2", CORAL = "#FF8A6B";
const r1 = (n) => Math.round(n * 10) / 10;
const rnd = (s) => { let r = (s * 9301 + 49297) % 2147483647 || 1; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const shade = (h, k) => "#" + hex(h).map((c) => Math.max(0, Math.min(255, Math.round(k > 1 ? c + (255 - c) * (k - 1) : c * k))).toString(16).padStart(2, "0")).join("");
const smoothstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A smooth closed (or open) curve through points. */
function smooth(P, closed = true, k = 1 / 6) {
    const n = P.length, g = (i) => P[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
    let d = `M${r1(P[0][0])},${r1(P[0][1])}`;
    for (let i = 0; i < (closed ? n : n - 1); i++) { const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2); d += `C${r1(p1[0] + (p2[0] - p0[0]) * k)},${r1(p1[1] + (p2[1] - p0[1]) * k)} ${r1(p2[0] - (p3[0] - p1[0]) * k)},${r1(p2[1] - (p3[1] - p1[1]) * k)} ${r1(p2[0])},${r1(p2[1])}`; }
    return d + (closed ? "Z" : "");
}
/** Where sdf(x, z) crosses 0, along rays from (cx, cz): a closed outline. */
function contour(sdf, cx, cz, n = 120, maxR = 4000) {
    const P = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let lo = 0, hi = maxR; for (let k = 0; k < 28; k++) { const m = (lo + hi) / 2; if (sdf(cx + c * m, cz + s * m) < 0) lo = m; else hi = m; } P.push([cx + c * lo, cz + s * lo]); }
    return smooth(P);
}
const blob = (cx, cz, r, seed = 1, amp = 0.06, n = 28) => { const P = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, w = Math.sin(3 * a + seed) + 0.6 * Math.sin(5 * a + seed * 2.1) + 0.35 * Math.sin(8 * a + seed * 0.7); P.push([cx + Math.cos(a) * r * (1 + (amp * w) / 1.95), cz + Math.sin(a) * r * (1 + (amp * w) / 1.95)]); } return smooth(P); };
const rbox = (cx, cz, hx, hz, r) => (x, z) => { const qx = Math.abs(x - cx) - (hx - r), qz = Math.abs(z - cz) - (hz - r); return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r; };
const wob = (x, z) => 15 * Math.sin(x * 0.0093 + z * 0.006) + 8 * Math.sin(x * 0.023 - z * 0.017 + 1.3);

/** A map turned a quarter: world (x, z) -> screen (OX + s z, OY - s x). g() wraps world-unit shapes. */
const proj = (s, OX, OY) => ({ s, OX, OY, p: (x, z) => [OX + s * z, OY - s * x], g: (inner, extra = "") => `<g transform="matrix(0 ${-s} ${s} 0 ${r1(OX)} ${r1(OY)})" ${extra}>${inner}</g>` });

/* ---------- text: measured with the real fonts ---------- */
const cv = document.createElement("canvas").getContext("2d");
const FONT = { h: '"Bricolage Grotesque", Inter, sans-serif', i: '"Instrument Sans", Inter, sans-serif' };
const tw = (t, size, w = 700, f = "i") => { cv.font = `${w} ${size}px ${FONT[f]}`; return cv.measureText(t).width; };
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const text = (x, y, t, { size = 14, w = 600, f = "i", fill = NAVY, anchor = "start", extra = "" } = {}) => `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" font-weight="${w}" fill="${fill}" text-anchor="${anchor}" ${f === "h" ? 'class="h"' : ""} ${extra}>${esc(t)}</text>`;
function wrap(t, size, maxW, w = 500, f = "i") { const out = []; let line = ""; for (const word of t.split(" ")) { const tryL = line ? line + " " + word : word; if (tw(tryL, size, w, f) > maxW && line) { out.push(line); line = word; } else line = tryL; } if (line) out.push(line); return out; }
/** A pill label centred on x, y. */
function pill(x, y, t, { size = 15, w = 700, f = "h", bg = NAVY, fg = "#fff", pad = 10, dot = null, stroke = null, sub = null, op = 1 } = {}) {
    const tW = tw(t, size, w, f), sW = sub ? tw(sub, size * 0.72, 600, "i") : 0, inner = Math.max(tW, sW) + (dot ? size * 0.95 : 0), h = size * 1.75 + (sub ? size * 0.95 : 0), bw = inner + pad * 2, x0 = x - bw / 2, y0 = y - h / 2;
    let s = `<g filter="url(#lsh)" opacity="${op}"><rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(bw)}" height="${r1(h)}" rx="${r1(Math.min(h / 2, size * 0.9))}" fill="${bg}" ${stroke ? `stroke="${stroke}" stroke-width="1.5"` : ""}/></g>`;
    const tx = x0 + pad + (dot ? size * 0.95 : 0), ty = y0 + size * 1.22;
    if (dot) s += `<circle cx="${r1(x0 + pad + size * 0.36)}" cy="${r1(ty - size * 0.34)}" r="${r1(size * 0.3)}" fill="${dot}"/>`;
    s += text(tx, ty, t, { size, w, f, fill: fg });
    if (sub) s += text(tx, ty + size * 0.98, sub, { size: size * 0.72, w: 600, f: "i", fill: fg, extra: 'opacity=".78"' });
    return s;
}
/** A note with a leader line to a spot, an amber "!" in front. */
function callout(px, py, lx, ly, t, { warn = true, maxW = 230, size = 14, side = "l" } = {}) {
    const lines = wrap(t, size, maxW, 650), lw = Math.max(...lines.map((q) => tw(q, size, 650))), bw = lw + 22 + (warn ? 26 : 0), bh = lines.length * size * 1.3 + 16, x0 = side === "l" ? lx : side === "r" ? lx - bw : lx - bw / 2, y0 = ly - bh / 2;
    const ax = Math.max(x0, Math.min(x0 + bw, px)), ay = Math.max(y0, Math.min(y0 + bh, py));
    let s = `<path d="M${r1(px)},${r1(py)} L${r1(ax === px && ay === py ? lx : ax)},${r1(ay === py && ax === px ? ly : ay)}" stroke="${NAVY}" stroke-width="5" stroke-linecap="round" opacity=".35"/><path d="M${r1(px)},${r1(py)} L${r1(ax)},${r1(ay)}" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
    s += `<circle cx="${r1(px)}" cy="${r1(py)}" r="7" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="${r1(px)}" cy="${r1(py)}" r="3" fill="${warn ? AMBER : "#fff"}"/>`;
    s += `<g filter="url(#lsh)"><rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(bw)}" height="${r1(bh)}" rx="10" fill="#fff"/></g>`;
    if (warn) s += `<circle cx="${r1(x0 + 20)}" cy="${r1(y0 + 8 + size * 0.85)}" r="10" fill="${AMBER}"/>` + text(x0 + 20, y0 + 8 + size * 0.85 + 5, "!", { size: 15, w: 800, f: "h", anchor: "middle" });
    lines.forEach((q, i) => (s += text(x0 + 11 + (warn ? 26 : 0), y0 + 8 + size * 1.02 + i * size * 1.3, q, { size, w: 650 })));
    return s;
}
const badge = (x, y, n, { r = 15, size = 16, bg = AMBER, fg = NAVY } = {}) => `<g filter="url(#lsh)"><circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${bg}" stroke="#fff" stroke-width="2.5"/></g>` + text(x, y + size * 0.36, n, { size, w: 800, f: "h", fill: fg, anchor: "middle" });

/* ---------- shared defs ---------- */
const DEFS = `<defs>
<linearGradient id="sea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2FA3B9"/><stop offset=".45" stop-color="#17789C"/><stop offset="1" stop-color="#0C4C79"/></linearGradient>
<radialGradient id="sun" cx=".12" cy=".05" r=".9"><stop offset="0" stop-color="#FFD58A" stop-opacity=".30"/><stop offset=".55" stop-color="#FFB86B" stop-opacity=".06"/><stop offset="1" stop-color="#FFB86B" stop-opacity="0"/></radialGradient>
<radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#05203F" stop-opacity="0"/><stop offset="1" stop-color="#05203F" stop-opacity=".38"/></radialGradient>
<pattern id="waves" width="54" height="30" patternUnits="userSpaceOnUse"><path d="M4 16q6-6 12 0M30 5q6-6 12 0" stroke="#fff" stroke-opacity=".13" fill="none" stroke-width="1.5" stroke-linecap="round"/></pattern>
<radialGradient id="glow"><stop offset="0" stop-color="#FFD27A" stop-opacity=".95"/><stop offset=".4" stop-color="#FFC45E" stop-opacity=".35"/><stop offset="1" stop-color="#FFC45E" stop-opacity="0"/></radialGradient>
<radialGradient id="grassg" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#8CC566"/><stop offset="1" stop-color="#5F9E46"/></radialGradient>
<linearGradient id="beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFE6A3" stop-opacity=".85"/><stop offset="1" stop-color="#FFE6A3" stop-opacity="0"/></linearGradient>
<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="5" dy="6" stdDeviation="3.5" flood-color="#06203A" flood-opacity=".42"/></filter>
<filter id="shs" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="2.2" dy="2.8" stdDeviation="1.4" flood-color="#0B2A1A" flood-opacity=".45"/></filter>
<filter id="lsh" x="-20%" y="-30%" width="140%" height="170%"><feDropShadow dx="0" dy="2.5" stdDeviation="3" flood-color="#03122E" flood-opacity=".35"/></filter>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="soft2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
</defs>`;
const seaBg = () => `<rect width="${W}" height="${H}" fill="url(#sea)"/><rect width="${W}" height="${H}" fill="url(#waves)"/>`;
const finish = () => `<rect width="${W}" height="${H}" fill="url(#sun)" pointer-events="none"/><rect width="${W}" height="${H}" fill="url(#vig)" pointer-events="none"/>`;

/* ---------- things seen from above, in world units ---------- */
/** A hip roof over [x0, x1] x [z0, z1]; light comes from the screen's top-left, which is +x and -z. */
function roof(x0, x1, z0, z1, col, { trim = null, ridge = true } = {}) {
    const hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, cx = x0 + hx, cz = z0 + hz, q = (pts, c) => `<path d="M${pts.map((p) => r1(p[0]) + "," + r1(p[1])).join("L")}Z" fill="${c}"/>`;
    let a, b; if (hx > hz) { a = [x0 + hz, cz]; b = [x1 - hz, cz]; } else { a = [cx, z0 + hx]; b = [cx, z1 - hx]; }
    let s = "";
    if (hx > hz) s += q([[x1, z0], [x1, z1], b], shade(col, 1.18)) + q([[x0, z0], [x0, z1], a], shade(col, 0.74)) + q([[x0, z0], [x1, z0], b, a], shade(col, 1.04)) + q([[x0, z1], [x1, z1], b, a], shade(col, 0.86));
    else s += q([[x1, z0], [x1, z1], b, a], shade(col, 1.18)) + q([[x0, z0], [x0, z1], b, a], shade(col, 0.74)) + q([[x0, z0], [x1, z0], a], shade(col, 1.04)) + q([[x0, z1], [x1, z1], b], shade(col, 0.86));
    if (ridge) s += `<path d="M${r1(a[0])},${r1(a[1])}L${r1(b[0])},${r1(b[1])}" stroke="${shade(col, 1.35)}" stroke-width="${r1(Math.min(hx, hz) * 0.05)}" stroke-linecap="round"/>`;
    if (trim) s += `<rect x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" fill="none" stroke="${trim}" stroke-width="${r1(Math.min(hx, hz) * 0.06)}"/>`;
    return s;
}
const palm = (x, z, r = 70, seed = 1) => { const R = rnd(seed); let s = `<g filter="url(#shs)">`; const n = 7; for (let i = 0; i < n; i++) { const a = (i / n) * 360 + R() * 30; s += `<ellipse cx="${r1(x + r * 0.5)}" cy="${z}" rx="${r1(r * 0.55)}" ry="${r1(r * 0.17)}" fill="${i % 2 ? "#4E9440" : "#5FAB4C"}" transform="rotate(${r1(a)} ${x} ${z})"/>`; } return s + `<circle cx="${x}" cy="${z}" r="${r1(r * 0.16)}" fill="#7A5A33"/></g>`; };
const tree = (x, z, r = 60, seed = 1) => `<g filter="url(#shs)"><circle cx="${x}" cy="${z}" r="${r}" fill="#4F9A45"/><circle cx="${r1(x + r * 0.25)}" cy="${r1(z - r * 0.25)}" r="${r1(r * 0.62)}" fill="#6BB55A"/><circle cx="${r1(x + r * 0.38)}" cy="${r1(z - r * 0.38)}" r="${r1(r * 0.25)}" fill="#89C96F" opacity=".8"/></g>`;
const lamp = (x, z, k = 1) => `<circle cx="${x}" cy="${z}" r="${70 * k}" fill="url(#glow)" opacity=".75"/><circle cx="${x}" cy="${z}" r="${11 * k}" fill="#2B2F3A"/><circle cx="${x}" cy="${z}" r="${6 * k}" fill="#FFE3A0"/>`;
/** The ferry in its own units: u across, v along, bow toward +v. About 110 wide and 290 long. */
function ferry({ sign = null } = {}) {
    let s = `<path d="M-50,-128 C-58,-60 -60,20 -50,70 C-38,118 -14,150 0,160 C14,150 38,118 50,70 C60,20 58,-60 50,-128 Z" fill="${WOODD}"/>`;
    s += `<path d="M-42,-120 C-50,-60 -51,20 -42,66 C-32,110 -12,138 0,147 C12,138 32,110 42,66 C51,20 50,-60 42,-120 Z" fill="#C79A6B"/>`;
    for (let v = -110; v < 120; v += 18) s += `<path d="M-46,${v}L46,${v}" stroke="#A97F55" stroke-width="2.4" opacity=".7"/>`;
    s += `<path d="M-50,-128 L50,-128" stroke="${NAVY}" stroke-width="9" stroke-linecap="round"/>`;
    s += `<path d="M-50,-126 C-58,-60 -60,20 -50,70 C-38,118 -14,150 0,160 C14,150 38,118 50,70 C60,20 58,-60 50,-126" fill="none" stroke="${NAVY}" stroke-width="7"/>`;
    s += `<rect x="-36" y="-92" width="72" height="118" rx="12" fill="#FBF7EF" stroke="#D8D0C0" stroke-width="3"/><rect x="-36" y="-92" width="72" height="16" rx="6" fill="${NAVY}"/><path d="M-30,-40 L30,-40" stroke="${AMBER}" stroke-width="5"/>`;
    s += `<circle cx="0" cy="104" r="15" fill="none" stroke="${AMBER}" stroke-width="5"/><circle cx="0" cy="132" r="7" fill="#FFE3A0"/><circle cx="0" cy="132" r="22" fill="url(#glow)"/>`;
    s += `<path d="M0,-128 L0,-168 L26,-158 L0,-148" fill="${AMBER}" stroke="${NAVY}" stroke-width="3"/>`;
    if (sign) s += sign;
    return s;
}
/** Planks across a straight strip from (x, za) to (x, zb), half w wide. */
const planksZ = (x0, x1, z0, z1, gap = 22) => { let s = `<rect x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" fill="${WOOD}" stroke="${WOODD}" stroke-width="7"/>`; for (let z = z0 + gap; z < z1; z += gap) s += `<path d="M${x0 + 4},${z}L${x1 - 4},${z}" stroke="${WOODD}" stroke-width="2.2" opacity=".45"/>`; return s; };
const planksX = (x0, x1, z0, z1, gap = 22) => { let s = `<rect x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" fill="${WOOD}" stroke="${WOODD}" stroke-width="7"/>`; for (let x = x0 + gap; x < x1; x += gap) s += `<path d="M${x},${z0 + 4}L${x},${z1 - 4}" stroke="${WOODD}" stroke-width="2.2" opacity=".45"/>`; return s; };

/* ---------- the town (layout.js), in town units ---------- */
const TI = L.TOWN_ISLE, townSdf = rbox((TI.x[0] + TI.x[1]) / 2, (TI.z[0] + TI.z[1]) / 2, (TI.x[1] - TI.x[0]) / 2, (TI.z[1] - TI.z[0]) / 2, TI.r), TCX = (TI.x[0] + TI.x[1]) / 2, TCZ = (TI.z[0] + TI.z[1]) / 2;
function townGround() {
    const land = (d) => contour((x, z) => townSdf(x, z) + wob(x, z) - d, TCX, TCZ, 140);
    let s = `<g filter="url(#soft)" opacity=".85"><path d="${land(260)}" fill="#5FD0CF" opacity=".55"/><path d="${land(130)}" fill="#86E0D6" opacity=".7"/><rect x="-75" y="880" width="150" height="380" fill="#7FDCD2" opacity=".5"/></g>`;
    s += `<path d="${land(70)}" fill="#E8CF9C"/><path d="${land(40)}" fill="${SAND}"/><path d="${land(-70)}" fill="url(#grassg)"/>`;
    const R = rnd(7); for (let i = 0; i < 26; i++) { const x = TI.x[0] + 200 + R() * (TI.x[1] - TI.x[0] - 400), z = TI.z[0] + 200 + R() * (TI.z[1] - TI.z[0] - 400); s += `<ellipse cx="${r1(x)}" cy="${r1(z)}" rx="${r1(90 + R() * 160)}" ry="${r1(60 + R() * 110)}" fill="#558F3F" opacity=".16"/>`; }
    return s;
}
/** Paving, the square and the walks between doors. */
function townPaving() {
    const S = L.SQUARE, st = (x0, x1, z0, z1) => `<rect x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" fill="${STONE}" stroke="${STONED}" stroke-width="6"/>`;
    let s = st(-170, 170, -20, 160) + st(-640, -260, 360, 480) + st(260, 640, 360, 480) + st(-100, 100, 680, 820);
    s += `<circle cx="${S.x}" cy="${S.z}" r="${S.r + 26}" fill="${STONED}"/><circle cx="${S.x}" cy="${S.z}" r="${S.r}" fill="${STONE}"/>`;
    // the compass rose in the paving
    s += `<circle cx="${S.x}" cy="${S.z}" r="${S.r * 0.66}" fill="none" stroke="${shade(LB, 0.85)}" stroke-width="16"/><circle cx="${S.x}" cy="${S.z}" r="${S.r * 0.6}" fill="none" stroke="${AMBER}" stroke-width="6" opacity=".9"/>`;
    const pt = (a, r) => [S.x + Math.sin(a) * r, S.z - Math.cos(a) * r];
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, big = i % 2 === 0, R = big ? S.r * 0.56 : S.r * 0.36, w = big ? 0.2 : 0.26, p = pt(a, R), l = pt(a - w, S.r * 0.12), r = pt(a + w, S.r * 0.12), c = [S.x, S.z]; s += `<path d="M${p}L${l}L${c}Z" fill="${big ? NAVY : shade(LB, 0.9)}"/><path d="M${p}L${r}L${c}Z" fill="${big ? AMBER : "#fff"}"/>`; }
    s += `<circle cx="${S.x}" cy="${S.z}" r="28" fill="${CREAM}" stroke="${NAVY}" stroke-width="6"/>`;
    // flower beds and benches round the edge
    for (const a of [0.78, 2.36, 3.93, 5.5]) { const p = pt(a, S.r + 105); s += `<ellipse cx="${r1(p[0])}" cy="${r1(p[1])}" rx="78" ry="78" fill="#4E8F3C"/>`; const R = rnd(Math.round(a * 10)); for (let k = 0; k < 14; k++) { const q = [p[0] + (R() - 0.5) * 110, p[1] + (R() - 0.5) * 110]; s += `<circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="${r1(9 + R() * 7)}" fill="${["#FF8FB8", "#FFD166", "#FF7A6B", "#fff"][k % 4]}"/>`; } }
    for (const a of [0.42, 1.15, 1.99, 2.72, 3.56, 4.29, 5.13, 5.86]) { const p = pt(a, S.r - 58), deg = (a * 180) / Math.PI; s += `<rect x="${r1(p[0] - 38)}" y="${r1(p[1] - 10)}" width="76" height="20" rx="4" fill="${WOODD}" transform="rotate(${r1(-deg)} ${r1(p[0])} ${r1(p[1])})"/>`; }
    return s;
}
function townLamps() { const S = L.SQUARE; let s = ""; for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * Math.PI) / 4; s += lamp(S.x + Math.sin(a) * (S.r + 6), S.z - Math.cos(a) * (S.r + 6)); } for (let x = -1300; x <= 1000; x += 260) s += lamp(x, 806, 0.8); for (const x of [-260, 260]) s += lamp(x, 470, 0.8); s += lamp(-70, 900, 0.8) + lamp(70, 900, 0.8); return s; }
function townHarbor({ closed = false } = {}) {
    const P = L.PROMENADE, D = L.DOCK, K = D.kiosk, B = L.BERTH;
    let s = `<g>${planksX(P.x[0], P.x[1], P.z[0], P.z[1], 24)}<path d="M${P.x[0]},${P.z[1] - 2}L${P.x[1]},${P.z[1] - 2}" stroke="#3A2C22" stroke-width="5"/>`;
    for (let x = P.x[0] + 40; x < P.x[1]; x += 52) s += `<circle cx="${x}" cy="${P.z[1] - 2}" r="6" fill="#3A2C22"/>`;
    // bunting along the promenade
    let bunt = ""; for (let x = P.x[0] + 30, k = 0; x < P.x[1] - 60; x += 46, k++) bunt += `<path d="M${x},${P.z[0] + 14}l23,0l-11.5,24z" fill="${[AMBER, LB, CORAL, "#fff"][k % 4]}"/>`; s += `<path d="M${P.x[0] + 20},${P.z[0] + 14}L${P.x[1] - 20},${P.z[0] + 14}" stroke="#fff" stroke-width="2" opacity=".8"/>` + bunt;
    // the dock, its kiosk deck and pilings
    s += `<g filter="url(#sh)">${planksZ(-D.w / 2, D.w / 2, D.from.z - 10, D.to.z, 22)}${planksZ(-175, -D.w / 2 + 4, 935, 1030, 22)}`;
    for (let z = 920; z <= D.to.z; z += 80) s += `<circle cx="${-D.w / 2 - 4}" cy="${z}" r="10" fill="#4A3628"/><circle cx="${D.w / 2 + 4}" cy="${z}" r="10" fill="#4A3628"/>`;
    s += `</g>`;
    // the gateway arch over the dock, the ticket kiosk
    s += `<g filter="url(#sh)"><rect x="-86" y="${D.gate.z - 12}" width="172" height="24" rx="8" fill="${NAVY}"/><rect x="-86" y="${D.gate.z - 4}" width="172" height="8" fill="${AMBER}"/><circle cx="-86" cy="${D.gate.z}" r="15" fill="${NAVY}"/><circle cx="86" cy="${D.gate.z}" r="15" fill="${NAVY}"/></g>`;
    s += `<g filter="url(#sh)">${roof(K.x - 46, K.x + 46, K.z - 36, K.z + 36, "#1E3A78", { trim: CREAM })}<rect x="${K.x + 46}" y="${K.z - 30}" width="10" height="60" fill="${AMBER}"/></g>`;
    s += `<g transform="translate(${B.x},${B.z})" filter="url(#sh)">${ferry({ sign: closed ? `<rect x="-40" y="-20" width="80" height="34" rx="5" fill="${NAVY}" stroke="${AMBER}" stroke-width="3"/>` : "" })}</g>`;
    if (closed) s += `<path d="M${B.x - 50},${B.z - 90} L${D.w / 2},${B.z - 120} M${B.x - 50},${B.z + 60} L${D.w / 2},${B.z + 90}" stroke="#E8D7B5" stroke-width="5"/>`;
    return s + `</g>`;
}
function townBuildings({ shut = {}, live = false } = {}) {
    const Lb = L.LOBBY, A = L.ARCADE, Wd = L.WARDROBE, T = Lb.tower;
    let s = `<g filter="url(#sh)">`;
    // Main Lobby: a grand harbor hall, navy roof with white trim, a portico on the front, the clock tower behind
    s += roof(Lb.x[0], Lb.x[1], Lb.z[0], -150, "#1E3A7A", { trim: CREAM });
    s += roof(-300, 300, -260, 0, "#24468C", { trim: CREAM });
    s += `<rect x="-215" y="0" width="430" height="92" fill="${CREAM}" stroke="#D9CDB4" stroke-width="5"/>`;
    for (let x = -190; x <= 190; x += 76) s += `<circle cx="${x}" cy="84" r="12" fill="#fff" stroke="#CFC3A8" stroke-width="3"/>`;
    s += `<rect x="-70" y="-6" width="140" height="14" fill="${shut.lobby ? NAVY : AMBER}"/>`;
    for (let z = -620; z <= -240; z += 95) for (const x of [-250, 250]) s += `<rect x="${x - 40}" y="${z}" width="80" height="46" rx="6" fill="#FFD27A" opacity=".85"/>`;
    s += `<rect x="${T.x - 110}" y="${T.z - 110}" width="220" height="220" fill="${CREAM}"/>` + roof(T.x - 96, T.x + 96, T.z - 96, T.z + 96, "#D9A034", { trim: "#fff" });
    for (const [x, z] of [[T.x, T.z - 110], [T.x, T.z + 110], [T.x - 110, T.z], [T.x + 110, T.z]]) s += `<circle cx="${x}" cy="${z}" r="22" fill="#fff" stroke="${NAVY}" stroke-width="5"/>`;
    // Arcade: its own hall on the west side, one front door on the square
    s += roof(A.x[0], A.x[1], A.z[0], A.z[1], "#22355E", { trim: "#E9EEF7" });
    for (const x of [-1340, -1040]) for (const z of [250, 590]) s += `<rect x="${x - 60}" y="${z - 40}" width="120" height="80" rx="8" fill="#9FD3FF" opacity=".75"/>`;
    s += `<rect x="${A.x[1] - 26}" y="${A.door.z - 150}" width="12" height="300" fill="#FF5FA2" opacity=".85"/><rect x="${A.x[1] - 14}" y="${A.door.z - 95}" width="90" height="190" fill="${NAVY}" stroke="${AMBER}" stroke-width="6"/>`;
    // Wardrobe: a purple shop front on the east side, striped awning over its window
    s += roof(Wd.x[0], Wd.x[1], Wd.z[0], Wd.z[1], "#6E4FC0", { trim: "#F3ECFF" }) + `<circle cx="${Wd.x[0] + 330}" cy="${(Wd.z[0] + Wd.z[1]) / 2}" r="62" fill="#E7DBFF" opacity=".8"/>`;
    for (let z = Wd.z[0] + 40, k = 0; z < Wd.z[1] - 40; z += 34, k++) s += `<rect x="${Wd.x[0] - 70}" y="${z}" width="70" height="34" fill="${k % 2 ? "#fff" : "#9B7BE8"}"/>`;
    s += `<rect x="${Wd.x[0] - 70}" y="${Wd.z[0] + 40}" width="70" height="${Math.floor((Wd.z[1] - Wd.z[0] - 80) / 34) * 34}" fill="none" stroke="#5B3FA6" stroke-width="5"/>`;
    s += `</g>`;
    // warm light spilling out of the doors
    s += `<circle cx="0" cy="110" r="180" fill="url(#glow)" opacity=".55"/><circle cx="${A.door.x + 80}" cy="${A.door.z}" r="130" fill="url(#glow)" opacity=".45"/><circle cx="${Wd.door.x - 90}" cy="${Wd.door.z}" r="120" fill="url(#glow)" opacity=".4"/>`;
    // flags by the lobby steps
    for (const [x, c] of [[-300, AMBER], [300, LB]]) s += `<circle cx="${x}" cy="60" r="10" fill="#555"/><path d="M${x},60 l0,-70 l40,18 z" fill="${c}" stroke="${NAVY}" stroke-width="3"/>`;
    // the notice kiosk on the square
    s += `<g filter="url(#shs)"><circle cx="200" cy="250" r="34" fill="${AMBER}" stroke="${NAVY}" stroke-width="8"/></g>`;
    return s;
}
function townTrees() {
    const R = rnd(31), boxes = [[L.LOBBY.x[0] - 60, L.LOBBY.x[1] + 60, L.LOBBY.z[0] - 60, 200], [L.ARCADE.x[0] - 60, L.ARCADE.x[1] + 120, L.ARCADE.z[0] - 60, L.ARCADE.z[1] + 60], [L.WARDROBE.x[0] - 140, L.WARDROBE.x[1] + 60, L.WARDROBE.z[0] - 60, L.WARDROBE.z[1] + 60], [-700, 700, 330, 510], [-140, 140, 640, 2000], [-2000, 2000, 760, 2000]];
    const ok = (x, z) => townSdf(x, z) < -150 && !boxes.some(([a, b, c, d]) => x > a && x < b && z > c && z < d) && Math.hypot(x - L.SQUARE.x, z - L.SQUARE.z) > L.SQUARE.r + 120;
    const spots = []; for (let i = 0; i < 900 && spots.length < 46; i++) { const x = TI.x[0] + R() * (TI.x[1] - TI.x[0]), z = TI.z[0] + R() * (TI.z[1] - TI.z[0]); if (ok(x, z) && spots.every((q) => Math.hypot(q[0] - x, q[1] - z) > 150)) spots.push([x, z]); }
    // a row of palms along the promenade
    for (let x = -1250; x <= 950; x += 260) if (Math.abs(x) > 220) spots.push([x + 60, 740, 1]);
    return spots.map(([x, z, p], i) => (p || i % 3 !== 0 ? palm(r1(x), r1(z), 64 + (i % 4) * 8, i + 3) : tree(r1(x), r1(z), 58 + (i % 3) * 10))).join("");
}

/* ---------- My Path's sea: islands and boardwalks, in My Path's own units (js/pathMap.js) ---------- */
function archipelago(m, { drop = new Set() } = {}) {
    const isles = m.isles.filter((i) => !drop.has(i.code)), keep = (w) => !isles.length || ![w.a, w.b].some((p) => m.isles.some((i) => drop.has(i.code) && Math.hypot(p[0] - i.x, p[1] - i.z) < i.r + 10)), walks = m.walks.filter(keep);
    const wd = (w) => `M${r1(w.a[0])},${r1(w.a[1])}Q${r1(w.mid[0])},${r1(w.mid[1])} ${r1(w.b[0])},${r1(w.b[1])}`;
    let s = `<g filter="url(#soft)" opacity=".8">`; s += `<circle cx="0" cy="0" r="${HOME_R + 190}" fill="#7EDBD3" opacity=".6"/>`; isles.forEach((i) => (s += `<circle cx="${r1(i.x)}" cy="${r1(i.z)}" r="${i.r + 120}" fill="#77D6CF" opacity=".55"/>`)); walks.forEach((w) => (s += `<path d="${wd(w)}" stroke="#77D6CF" stroke-opacity=".45" stroke-width="${WALK_W * 2 + 90}" fill="none"/>`)); s += `</g>`;
    walks.forEach((w) => (s += `<path d="${wd(w)}" stroke="#4A3628" stroke-width="${WALK_W * 2 + 16}" fill="none" opacity=".55"/><path d="${wd(w)}" stroke="${WOOD}" stroke-width="${WALK_W * 2}" fill="none"/><path d="${wd(w)}" stroke="${WOODD}" stroke-width="${WALK_W * 2 - 14}" stroke-dasharray="4 18" fill="none" opacity=".4"/>`));
    m.decks.forEach((d) => (s += `<circle cx="${r1(d.x)}" cy="${r1(d.z)}" r="${DECK_R + 8}" fill="#4A3628" opacity=".6"/><circle cx="${r1(d.x)}" cy="${r1(d.z)}" r="${DECK_R}" fill="${WOOD}"/><circle cx="${r1(d.x)}" cy="${r1(d.z)}" r="${DECK_R * 0.45}" fill="${m.cats.find((c) => c.id === d.cat).tint}"/>`));
    isles.forEach((i, k) => { const t = m.cats.find((c) => c.id === i.cat).tint; s += `<path d="${blob(i.x, i.z, i.r, k + 1, 0.07)}" fill="${SAND}" stroke="#E2C78F" stroke-width="10"/><path d="${blob(i.x, i.z, i.r * 0.7, k + 4, 0.1)}" fill="url(#grassg)" stroke="${t}" stroke-width="16"/>`; s += palm(r1(i.x - i.r * 0.38), r1(i.z + i.r * 0.12), 52, k) + palm(r1(i.x + i.r * 0.2), r1(i.z - i.r * 0.42), 44, k + 9); });
    // the lighthouse's own island, the lighthouse, its keeper's house and its landing toward the town
    s += `<path d="${blob(0, 0, HOME_R, 3, 0.05)}" fill="${SAND}" stroke="#E2C78F" stroke-width="12"/><path d="${blob(0, 0, HOME_R - 95, 7, 0.07)}" fill="url(#grassg)"/><circle cx="0" cy="0" r="215" fill="none" stroke="${STONE}" stroke-width="44"/>`;
    s += palm(-250, 150, 66, 2) + palm(240, 210, 60, 5) + palm(-150, 270, 56, 8) + tree(270, -40, 52);
    return s;
}
/** The lighthouse itself (drawn last so its beam lies over everything), and the landing pier toward -z. */
function lighthouse({ landing = "town", beamA = -1.95 } = {}) {
    let s = "";
    if (landing === "town") s += `<g filter="url(#sh)">${planksZ(-52, 52, -585, -HOME_R + 30, 22)}${planksZ(-150, 150, -660, -580, 22)}</g><g filter="url(#sh)"><rect x="-80" y="-560" width="160" height="22" rx="8" fill="${NAVY}"/><rect x="-80" y="-553" width="160" height="8" fill="${AMBER}"/></g>`;
    const len = 1700, a = beamA, sp = 0.2, p1 = [Math.cos(a - sp) * len, Math.sin(a - sp) * len], p2 = [Math.cos(a + sp) * len, Math.sin(a + sp) * len];
    s += `<path d="M0,0 L${r1(p1[0])},${r1(p1[1])} A${len},${len} 0 0 1 ${r1(p2[0])},${r1(p2[1])} Z" fill="#FFE6A3" opacity=".26" filter="url(#soft2)"/>`;
    s += `<g filter="url(#sh)">${roof(120, 260, 120, 250, "#B6463A", { trim: CREAM })}<circle cx="0" cy="0" r="98" fill="#F8F4EA" stroke="#D8CDB8" stroke-width="8"/><circle cx="0" cy="0" r="74" fill="#C0392B"/><circle cx="0" cy="0" r="56" fill="${NAVY}"/><circle cx="0" cy="0" r="40" fill="#FFE29A"/></g><circle cx="0" cy="0" r="200" fill="url(#glow)" opacity=".8"/>`;
    return s;
}
/** Section names round the archipelago: out past each section's islands, kept in a box. */
function sectionLabels(m, P, box, { size = 13, avoid = [] } = {}) {
    let s = ""; const rects = avoid.slice(), circ = m.isles.map((i) => [...P.p(i.x, i.z), i.r * P.s + 5]).concat(m.decks.map((d) => [...P.p(d.x, d.z), d.r * P.s + 4]), [[...P.p(0, 0), HOME_R * P.s]]);
    const segs = m.walks.map((w) => [P.p(...w.a), P.p(...w.mid), P.p(...w.b)]);
    const hitWalk = (r) => segs.some(([a, c, b]) => { for (let t = 0; t <= 1; t += 0.1) { const u = 1 - t, x = u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]; if (x > r[0] - 3 && x < r[2] + 3 && y > r[1] - 3 && y < r[3] + 3) return true; } return false; });
    const free = (r) => r[0] >= box[0] && r[2] <= box[2] && r[1] >= box[1] && r[3] <= box[3] && !rects.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]) && !circ.some(([x, y, rr]) => { const nx = Math.max(r[0], Math.min(r[2], x)), ny = Math.max(r[1], Math.min(r[3], y)); return Math.hypot(nx - x, ny - y) < rr; });
    for (const c of m.cats) {
        const mine = m.isles.filter((i) => i.cat === c.id), cx = mine.reduce((a, i) => a + i.x, 0) / mine.length, cz = mine.reduce((a, i) => a + i.z, 0) / mine.length, base = Math.atan2(cx, -cz), far = Math.max(...mine.map((i) => Math.hypot(i.x, i.z)));
        const short = { NAF: "Numbers, Algebra & Functions", DSP: "Data & Probability", GM: "Geometry & Measurement", PR: "Proportional Reasoning", NSO: "Number Systems", AF: "Algebra & Functions" }[c.id] || c.name;
        const w = tw(short, size, 700, "h") + 18 + size * 0.95, h = size * 1.75;
        let best = null, fallback = null;
        for (let R = far * 0.55; R < far + 1400 && !best; R += 90) for (const da of [0, 0.12, -0.12, 0.25, -0.25, 0.4, -0.4]) { const a = base + da, [x, y] = P.p(Math.sin(a) * R, -Math.cos(a) * R), r = [x - w / 2, y - h / 2, x + w / 2, y + h / 2]; if (free(r)) { if (!hitWalk(r)) { best = [x, y, r]; break; } if (!fallback) fallback = [x, y, r]; } }
        const pick = best || fallback; if (!pick) continue; rects.push(pick[2].map((v, k) => v + (k < 2 ? -6 : 6)));
        s += pill(pick[0], pick[1], short, { size, bg: "#fff", fg: NAVY, dot: c.tint, pad: 9 });
    }
    return s;
}
const isleBadges = (m, P, { r = 9, size = 10.5, drop = new Set() } = {}) => m.isles.filter((i) => !drop.has(i.code)).map((i) => { const [x, y] = P.p(i.x, i.z), t = m.cats.find((c) => c.id === i.cat).tint; return `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="#fff" stroke="${t}" stroke-width="3"/>` + text(x, y + size * 0.36, i.n, { size, w: 800, f: "h", anchor: "middle" }); }).join("");

/* ---------- pieces of the page ---------- */
function compass(cx, cy, r = 44) {
    // turned like the map: north (toward -z) points left
    let s = `<g transform="translate(${cx},${cy}) rotate(-90)" filter="url(#lsh)"><circle r="${r}" fill="${CREAM}" opacity=".95"/><circle r="${r - 6}" fill="none" stroke="${NAVY}" stroke-width="1.5"/>`;
    for (let i = 0; i < 8; i++) { const big = i % 2 === 0, R = big ? r - 8 : r * 0.55, w = big ? 7 : 5; s += `<g transform="rotate(${i * 45})"><path d="M0,${-R} L${-w},0 L0,0Z" fill="${big ? NAVY : LB}"/><path d="M0,${-R} L${w},0 L0,0Z" fill="${i === 0 ? AMBER : big ? "#2D4A8A" : "#fff"}"/></g>`; }
    s += `</g>`;
    s += text(cx - r - 12, cy + 5, "N", { size: 15, w: 800, f: "h", fill: "#fff", anchor: "middle" });
    return s;
}
function titleCard(x, y, t, sub, { w = 430 } = {}) {
    return `<g filter="url(#lsh)"><rect x="${x}" y="${y}" width="${w}" height="74" rx="16" fill="${NAVY}" opacity=".96"/></g><image href="/favicon.svg" x="${x + 12}" y="${y + 11}" width="52" height="52"/>` + text(x + 76, y + 34, t, { size: 24, w: 800, f: "h", fill: "#fff" }) + text(x + 76, y + 57, sub, { size: 13.5, w: 600, fill: LB });
}
/** Footstep dots along a screen-space polyline, with an arrowhead at the end. */
function steps(pts, { col = "#fff", gap = 11, r = 2.6, arrow = true } = {}) {
    let s = "", carry = 0;
    for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay); for (let d = carry; d < l; d += gap) { const t = d / l; s += `<circle cx="${r1(ax + (bx - ax) * t)}" cy="${r1(ay + (by - ay) * t)}" r="${r}" fill="${col}"/>`; } carry = (gap - ((l - carry) % gap)) % gap; }
    if (arrow) { const [ax, ay] = pts[pts.length - 2], [bx, by] = pts[pts.length - 1], a = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI; s += `<path d="M0,-6.5 L11,0 L0,6.5 Z" fill="${col}" transform="translate(${r1(bx)},${r1(by)}) rotate(${r1(a)})"/>`; }
    return `<g filter="url(#lsh)">${s}</g>`;
}
const person = (x, y, c) => `<g filter="url(#lsh)"><circle cx="${r1(x)}" cy="${r1(y)}" r="5.6" fill="${c}" stroke="#fff" stroke-width="2"/></g>`;
/** Catmull-Rom through world points, n samples. */
function curve(P, n = 240) { const out = [], g = (i) => P[Math.max(0, Math.min(P.length - 1, i))]; for (let k = 0; k <= n; k++) { const u = (k / n) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(u)), t = u - i, p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2), f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t); out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); } return out; }

/* =================== the new world (views new, 7th, journey) =================== */
function newWorld(cls, o) {
    const T = proj(o.s1, o.OX, o.OY), A = proj(o.s2, o.LX, o.LY), m = mapFor(cls);
    const Z1 = 1450, Z2 = L.LIGHT_Z - 1500, both = (x, z) => { const t = smoothstep(Z1, Z2, z), a = T.p(x, z), b = A.p(x, z - L.LIGHT_Z); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    const route = curve([[L.BERTH.x, L.BERTH.z + 150], ...L.ROUTE.slice(1)]).map(([x, z]) => both(x, z));
    const townR = T.p(0, 1380)[0], archL = A.p(0, -1500)[0], xb = (townR + archL) / 2;
    let s = seaBg();
    // the open-water break: deeper water, two wavy cut lines, "not to scale"
    const wv = (x0) => { let d = `M${x0},-10`; for (let y = -10; y < H + 20; y += 36) d += ` q${y % 72 ? -9 : 9},18 0,36`; return d; };
    s += `<rect x="${r1(xb - 46)}" y="0" width="92" height="${H}" fill="#0A3F68" opacity=".35"/><path d="${wv(r1(xb - 46))}" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" fill="none"/><path d="${wv(r1(xb + 46))}" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" fill="none"/>`;
    s += T.g(townGround() + townPaving() + townTrees());
    s += A.g(archipelago(m));
    // the ferry's way
    const rd = "M" + route.map((p) => r1(p[0]) + "," + r1(p[1])).join("L");
    s += `<path d="${rd}" stroke="#fff" stroke-opacity=".35" stroke-width="9" fill="none" stroke-linecap="round"/><path d="${rd}" stroke="${AMBER}" stroke-width="4" stroke-dasharray="2 11" stroke-linecap="round" fill="none"/>`;
    for (const t of [0.3, 0.62, 0.9]) { const i = Math.round(t * (route.length - 1)), a = route[i - 1], b = route[i + 1], ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; s += `<path d="M-7,-8 L9,0 L-7,8 Z" fill="${AMBER}" stroke="${NAVY}" stroke-width="1.5" transform="translate(${r1(route[i][0])},${r1(route[i][1])}) rotate(${r1(ang)})"/>`; }
    s += T.g(townHarbor({ closed: o.ferryClosed }) + townBuildings(o) + townLamps());
    s += A.g(lighthouse({}));
    // the ferry halfway, with its wake
    { const i = Math.round(0.47 * (route.length - 1)), a = route[i - 2], b = route[i + 2], ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI - 90, k = o.s1 * 0.9; s += `<g transform="translate(${r1(route[i][0])},${r1(route[i][1])}) rotate(${r1(ang)}) scale(${r1(k * 100) / 100})"><path d="M-40,-130 Q-90,-330 -190,-620 M40,-130 Q90,-330 190,-620" stroke="#fff" stroke-opacity=".5" stroke-width="22" stroke-linecap="round" fill="none" filter="url(#soft2)"/><path d="M-20,-150 L0,-560 L20,-150Z" fill="#fff" opacity=".25" filter="url(#soft2)"/><g filter="url(#sh)">${ferry()}</g></g>`; o.midFerry = route[i]; }
    s += finish();
    o.T = T; o.A = A; o.m = m; o.route = route; o.xb = xb; o.both = both;
    return s;
}
/** Labels and walking dots on the new world. */
function newLabels(o, { journey = false } = {}) {
    const { T, A, m } = o; let s = "";
    const P = (x, z) => T.p(x, z);
    if (!journey) {
        // start inside, out the doors, anywhere
        s += `<circle cx="${P(130, -300)[0]}" cy="${P(130, -300)[1]}" r="13" fill="none" stroke="${AMBER}" stroke-width="3"/>` + person(...P(130, -300), AMBER);
        s += steps([P(110, -270), P(0, -60), P(0, 250)]);
        s += steps([P(-60, 330), P(-300, 420), P(-540, 420)]) + steps([P(60, 330), P(300, 420), P(540, 420)]) + steps([P(0, 560), P(0, 880), P(0, 1130)]);
        s += person(...P(-380, 410), LB) + person(...P(330, 430), CORAL) + person(...P(30, 990), "#5FE3A1") + person(...P(-20, 690), "#FF8FB8") + person(...P(120, 470), "#fff");
    }
    const lob = journey ? P(-640, -330) : P(-240, -270), sq = P(0, 420), arc = P((L.ARCADE.x[0] + L.ARCADE.x[1]) / 2, (L.ARCADE.z[0] + L.ARCADE.z[1]) / 2), wd = P((L.WARDROBE.x[0] + L.WARDROBE.x[1]) / 2, (L.WARDROBE.z[0] + L.WARDROBE.z[1]) / 2), k = journey ? 0.85 : 1;
    s += pill(lob[0] - 4, lob[1] + 4, "Main Lobby", { size: 19 * k, sub: journey ? null : "you start inside", bg: NAVY, dot: AMBER });
    { const q = P(0, -560), z = journey ? 22 : 34; s += `<image href="/favicon.svg" x="${r1(q[0] - z / 2)}" y="${r1(q[1] - z / 2)}" width="${z}" height="${z}"/>`; }
    s += pill(sq[0], sq[1] - 4, "Town Square", { size: 15 * k, bg: "#fff", fg: NAVY });
    s += pill(arc[0], arc[1], "Arcade", { size: 18 * k, bg: NAVY, dot: "#FF5FA2", sub: journey ? null : "door on the square" });
    s += pill(wd[0], wd[1], "Wardrobe", { size: 18 * k, bg: "#5B3FA6", dot: "#C8B4FF", sub: journey ? null : "door on the square" });
    const hb = P(-260, 1060), fk = P(L.BERTH.x + 220, L.BERTH.z);
    s += pill(hb[0] - 14, hb[1] + 40, "Harbor", { size: 15 * k, bg: "#fff", fg: NAVY });
    s += pill(fk[0] + 60, fk[1] - 28, "Ferry to My Path", { size: 15 * k, bg: AMBER, fg: NAVY, sub: journey ? null : o.ferryClosed ? "Not running today" : "about a 10 s ride" });
    const lh = A.p(-HOME_R - 260, -HOME_R - 330);
    s += pill(lh[0] - 30, lh[1], "Lighthouse", { size: 18 * k, sub: (o.cls === "7th" ? "7th grade" : "8th grade") + " My Path", bg: NAVY, dot: "#FFE29A" });
    s += isleBadges(m, A, journey ? { r: 7.5, size: 9 } : {});
    if (!journey) s += sectionLabels(m, A, [o.xb + 60, 100, W - 10, H - 10], { avoid: [[lh[0] - 110, lh[1] - 26, lh[0] + 60, lh[1] + 26]] });
    return s;
}

/* =================== views =================== */
function viewNew(cls) {
    const o = { cls, s1: 0.25, OX: 0, OY: 0, s2: cls === "7th" ? 0.13 : 0.118, LX: 0, LY: 0 };
    o.OX = 74 + 950 * o.s1; o.OY = 100 + 1300 * o.s1;   // town: z -950 near the left, x 1300 near the top
    const m = mapFor(cls), xs = m.isles.map((i) => i.x), zs = m.isles.map((i) => i.z), top = Math.max(...xs) + 205, bot = Math.min(...xs) - 205, right = Math.max(...zs) + 205;
    o.LX = W - 40 - right * o.s2; o.LY = (128 + H - 18) / 2 + ((top + bot) / 2) * o.s2;
    let s = newWorld(cls, o);
    s += newLabels(o);
    s += titleCard(o.xb - 255, 22, "Anchor Harbor: the new hub", cls === "7th" ? "Same town, with the 7th grade My Path out at the lighthouse." : "One town, one front door. Everything leaves from the lobby.", { w: 510 });
    s += pill(o.xb, 236, "Open water", { size: 14, bg: "#fff", fg: NAVY, sub: "not to scale: the ride is ~10 s" });
    s += compass(o.xb, H - 70);
    return s;
}
function viewToday() {
    const s0 = 0.122, OX = 610 + 2400 * s0, OY = 476, P = proj(s0, OX, OY), m = mapFor("8th"), ar = C.around("8th"), drop = new Set(m.isles.filter((i) => !ar.isles.find((j) => j.code === i.code)).map((i) => i.code));
    let s = seaBg();
    const landP = (d) => contour((x, z) => C.landD(x, z) - d, C.ISLE.x, C.ISLE.z, 150, 2200);
    const Pz = C.PLAZA, [hx, hz] = C.HALLBOX, [wx, wz] = C.WARDBOX;
    const island = () => { let w = `<g filter="url(#soft)" opacity=".85"><path d="${landP(240)}" fill="#5FD0CF" opacity=".55"/><path d="${landP(110)}" fill="#86E0D6" opacity=".7"/></g><path d="${landP(40)}" fill="#E8CF9C"/><path d="${landP(10)}" fill="${SAND}"/><path d="${landP(-90)}" fill="url(#grassg)"/>`; w += `<circle cx="${Pz.x}" cy="${Pz.z}" r="${Pz.r + 22}" fill="${STONED}"/><circle cx="${Pz.x}" cy="${Pz.z}" r="${Pz.r}" fill="${STONE}"/><circle cx="${Pz.x}" cy="${Pz.z}" r="${Pz.r * 0.6}" fill="none" stroke="${AMBER}" stroke-width="8"/>`; return w; };
    const wk = C.WALKS[0], wdp = `M${r1(wk.a[0])},${r1(wk.a[1])}Q${r1(wk.mid[0])},${r1(wk.mid[1])} ${r1(wk.b[0])},${r1(wk.b[1])}`;
    const boardwalk = () => { let w = `<g filter="url(#soft)" opacity=".7"><path d="${wdp}" stroke="#77D6CF" stroke-width="250" fill="none"/></g><path d="${wdp}" stroke="#4A3628" stroke-width="${C.WALK2 * 2 + 18}" fill="none" opacity=".6"/><path d="${wdp}" stroke="${WOOD}" stroke-width="${C.WALK2 * 2}" fill="none"/><path d="${wdp}" stroke="${WOODD}" stroke-width="${C.WALK2 * 2 - 16}" stroke-dasharray="4 18" fill="none" opacity=".4"/>`; for (const d of [C.PIER, C.REST]) w += `<circle cx="${d.x}" cy="${d.z}" r="${d.r + 9}" fill="#4A3628" opacity=".6"/><circle cx="${d.x}" cy="${d.z}" r="${d.r}" fill="${WOOD}"/>`; w += `<path d="M${C.PIER.x},${C.PIER.z}L${C.PIER.x * 0.5},${C.PIER.z - 90}L0,-1470" stroke="${WOOD}" stroke-width="110" fill="none" stroke-linecap="round"/>`; C.LANTERNS.forEach((q) => (w += lamp(r1(q.x), r1(q.z), 0.9))); return w; };
    const halls = () => `<g filter="url(#sh)">${roof(hx[0], hx[1], hz[0], hz[1], "#22355E", { trim: "#E9EEF7" })}${roof(wx[0], wx[1], wz[0], wz[1], "#6E4FC0", { trim: "#F3ECFF" })}</g>`;
    let w = island() + archipelago(m, { drop }) + boardwalk() + halls();
    const R = rnd(5); for (let i = 0; i < 20; i++) { const x = C.ISLE.x - 900 + R() * 1800, z = C.ISLE.z - 450 + R() * 900; if (C.landD(x, z) < -140 && !(x > hx[0] - 50 && x < wx[1] + 50 && z > hz[0] - 50 && z < hz[1] + 50) && Math.hypot(x - Pz.x, z - Pz.z) > Pz.r + 60) w += palm(r1(x), r1(z), 62, i); }
    w += lighthouse({ landing: "none", beamA: 2.4 });
    s += P.g(w) + finish();

    // ---- the lobby today: a room floating on its own, with no outside (turned so its curved wall of doors faces the world) ----
    const cx = 175, cy = 470, RX = 165, RY = 175, rot = (x, y) => [cx - (y - cy), cy + (x - cx)];
    s += `<ellipse cx="${cx + 70}" cy="${cy + 205}" rx="120" ry="16" fill="#04192F" opacity=".4" filter="url(#soft2)"/>`;
    const room = `M${cx - RX},${cy + 60} L${cx - RX},${cy} A${RX},${RY} 0 0 1 ${cx + RX},${cy} L${cx + RX},${cy + 60} Z`, T90 = `transform="rotate(90 ${cx} ${cy})"`;
    s += `<g filter="url(#lsh)"><path d="${room}" fill="#203A70" ${T90}/></g><path d="${room}" fill="none" stroke="${LB}" stroke-width="2.5" stroke-dasharray="8 7" ${T90}/>`;
    s += `<path d="M${cx - RX + 14},${cy + 4} A${RX - 14},${RY - 14} 0 0 1 ${cx + RX - 14},${cy + 4}" fill="none" stroke="#DCE6F4" stroke-width="10" ${T90}/>`;
    for (let k = 0; k < 7; k++) { const a = rot(cx, cy + 56), b = rot(cx + Math.cos(Math.PI * (k / 6)) * (RX - 24), cy + 2 - Math.sin(Math.PI * (k / 6)) * (RY - 24)); s += `<path d="M${r1(a[0])},${r1(a[1])} L${r1(b[0])},${r1(b[1])}" stroke="#2C4C88" stroke-width="1.5"/>`; }
    const onArc = (deg, inset = 14) => { const a = (deg * Math.PI) / 180; return rot(cx + Math.cos(a) * (RX - inset), cy + 4 - Math.sin(a) * (RY - inset)); };
    const doorMark = (deg, c) => { const [x, y] = onArc(deg); return `<rect x="-17" y="-9" width="34" height="18" rx="4" fill="${c}" stroke="#fff" stroke-width="2.5" transform="translate(${r1(x)},${r1(y)}) rotate(${r1(180 - deg)})"/>`; };
    { const [x, y] = onArc(68); s += `<rect x="${r1(x - 8)}" y="${r1(y - 46)}" width="16" height="92" rx="3" fill="#fff"/>`; const t = onArc(68, 52); s += text(t[0] - 4, t[1] + 4, "week's board", { size: 12, w: 650, fill: LB, anchor: "end" }); }
    const DOORS = [[152, "Wardrobe", "#A98BFF"], [118, "My Path", "#3FD6C8"], [22, "Arcade", "#7FC4FF"]];
    DOORS.forEach(([d, t, c]) => { s += doorMark(d, c); const q = onArc(d, 44); s += text(q[0] - 2, q[1] + 4, t, { size: 12.5, w: 700, fill: "#fff", anchor: "end" }); });
    s += person(cx - 30, cy, AMBER) + text(cx - 30, cy + 22, "you", { size: 12, w: 700, fill: AMBER, anchor: "middle" });
    s += pill(cx + 40, cy - RX - 40, "Main Lobby (today)", { size: 17, bg: NAVY, dot: AMBER, sub: "tap a door and you jump" });
    // tap-jumps from its doors into the world
    const hallC = P.p((hx[0] + hx[1]) / 2 - 120, (hz[0] + hz[1]) / 2 - 60), wardC = P.p((wx[0] + wx[1]) / 2, (wz[0] + wz[1]) / 2 - 60), lhC = P.p(200, -300);
    const jump = (a, b, bend, lbl) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + bend; return `<path d="M${r1(a[0])},${r1(a[1])} Q${r1(mx)},${r1(my)} ${r1(b[0])},${r1(b[1])}" stroke="${LB}" stroke-width="2.5" stroke-dasharray="3 7" fill="none" stroke-linecap="round"/><circle cx="${r1(b[0])}" cy="${r1(b[1])}" r="5" fill="${LB}"/>` + text(mx * 0.5 + (a[0] + b[0]) / 4, my * 0.5 + (a[1] + b[1]) / 4 - 8, lbl, { size: 12.5, w: 700, fill: LB, anchor: "middle" }); };
    const o0 = onArc(152, -6), o1 = onArc(118, -6), o2 = onArc(22, -6);
    s += jump(o0, wardC, -40, "tap") + jump(o1, lhC, -330, "tap") + jump(o2, hallC, 50, "tap");
    s += callout(cx - 2, cy + RX + 8, 40, cy + RX + 82, "Lobby has no outside: it floats, nothing in the world connects to it", { maxW: 300 });

    // ---- labels in the world ----
    const arcL = P.p((hx[0] + hx[1]) / 2 - 230, (hz[0] + hz[1]) / 2);
    s += pill(arcL[0], arcL[1], "Arcade", { size: 15, bg: NAVY, dot: "#FF5FA2" });
    const wardL = P.p(wx[1] + 125, (wz[0] + wz[1]) / 2);
    s += pill(wardL[0], wardL[1], "Wardrobe", { size: 14, bg: "#5B3FA6", dot: "#C8B4FF" });
    const bw = P.p(C.REST.x - 330, C.REST.z - 250);
    s += pill(bw[0], bw[1], "Boardwalk", { size: 13, bg: "#fff", fg: NAVY, sub: "lookout halfway" });
    const lhL = P.p(-HOME_R - 140, 160);
    s += pill(lhL[0], lhL[1], "Lighthouse", { size: 16, bg: NAVY, dot: "#FFE29A", sub: "door into My Path" });
    s += isleBadges(m, P, { drop });
    const mp = P.p(2350, 1250); s += pill(mp[0] + 40, mp[1] - 6, "My Path islands", { size: 13, bg: "#fff", fg: NAVY, sub: "8th grade, round the lighthouse" });

    // ---- inset: inside the Arcade today (same map, closer) ----
    const ix = 1318, iy = 104, iw = 262, ih = 450, k = 0.215, ccx = ix + iw / 2 - 18, I = proj(k, ccx - k * ((hz[0] + hz[1]) / 2 + 40), iy + 70 + k * wx[1] + 0);
    s += `<g filter="url(#lsh)"><rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="16" fill="#fff"/></g>` + text(ix + 18, iy + 32, "Inside the Arcade today", { size: 16.5, w: 800, f: "h" }) + text(ix + 18, iy + 52, "A closer look at the same island", { size: 12.5, w: 500, fill: "#4A5880" });
    s += `<clipPath id="ic"><rect x="${ix + 10}" y="${iy + 62}" width="${iw - 20}" height="${ih - 72}" rx="10"/></clipPath>`;
    let q = `<rect x="-3000" y="-4000" width="6000" height="6000" fill="#2A92AE"/>` + island() + boardwalk();
    q += `<g filter="url(#sh)"><rect x="${hx[0]}" y="${hz[0]}" width="${hx[1] - hx[0]}" height="${hz[1] - hz[0]}" fill="#F4EEE2" stroke="#22355E" stroke-width="26"/><rect x="${wx[0]}" y="${wz[0]}" width="${wx[1] - wx[0]}" height="${wz[1] - wz[0]}" fill="#EEE6FB" stroke="#6E4FC0" stroke-width="26"/></g>`;
    for (let x = hx[0] + 120; x < hx[1] - 160; x += 120) for (const z of [hz[0] + 90, hz[0] + 210]) q += `<rect x="${x}" y="${z}" width="70" height="60" rx="8" fill="#22355E" opacity=".55"/>`;
    q += `<rect x="${(wx[0] + wx[1]) / 2 - 60}" y="${(wz[0] + wz[1]) / 2 - 60}" width="120" height="120" rx="60" fill="#A98BFF" opacity=".6"/>`;
    q += `<rect x="96" y="-1900" width="44" height="150" fill="#A98BFF" stroke="#fff" stroke-width="8"/><rect x="-80" y="-1522" width="160" height="40" fill="#3FD6C8" stroke="#fff" stroke-width="8"/>`;
    s += `<g clip-path="url(#ic)">${I.g(q)}</g>`;
    const iA = I.p((hx[0] + hx[1]) / 2 - 150, -1700), iW = I.p(118, -1825), iL = I.p(0, -1500), iWr = I.p((wx[0] + wx[1]) / 2, (wz[0] + wz[1]) / 2);
    s += text(iA[0] - 6, iA[1] + 60, "Arcade hall", { size: 13, w: 800, fill: "#22355E", anchor: "middle" }) + text(iWr[0], iWr[1] + 34, "Wardrobe", { size: 12.5, w: 700, fill: "#5B3FA6", anchor: "middle" });
    s += person(...I.p(-430, -1640), AMBER) + text(I.p(-430, -1640)[0] - 30, I.p(-430, -1640)[1] + 22, "you land here", { size: 11.5, w: 700, fill: NAVY, anchor: "middle" });
    for (const [p, n] of [[iW, "1"], [iL, "2"]]) s += `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="15" fill="none" stroke="${AMBER}" stroke-width="3"/>` + badge(p[0] + (n === "1" ? -26 : 0), p[1] + (n === "1" ? 0 : -28), n, { r: 11, size: 13 });
    const rc = P.p(-100, -1800); s += `<circle cx="${r1(rc[0])}" cy="${r1(rc[1])}" r="92" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="5 5" opacity=".85"/>`;
    const note = (y, n, t) => { const lines = wrap(t, 14, 220, 650); let q = `<g filter="url(#lsh)"><rect x="${ix}" y="${y}" width="${iw}" height="${lines.length * 18 + 22}" rx="12" fill="#fff"/></g>` + badge(ix + 22, y + 21, n, { r: 11, size: 13 }); lines.forEach((l, i) => (q += text(ix + 42, y + 26 + i * 18, l, { size: 14, w: 650 }))); return q; };
    s += note(iy + ih + 14, "1", "Wardrobe door is inside the Arcade");
    s += note(iy + ih + 72, "2", "Lighthouse door is inside the Arcade too, then a long walk out");
    s += titleCard(28, 22, "The Student hub today", "From above, 8th grade. Three places, no one front door.", { w: 470 });
    s += compass(1540, 850, 36);
    return s;
}
function viewJourney() {
    const o = { cls: "8th", s1: 0.185, s2: 0.08, live: true, shut: {} };
    o.OX = 30 + 950 * o.s1; o.OY = 26 + 1300 * o.s1;
    const m = mapFor("8th"), xs = m.isles.map((i) => i.x), zs = m.isles.map((i) => i.z), top = Math.max(...xs) + 205, bot = Math.min(...xs) - 205, right = Math.max(...zs) + 205;
    o.LX = 1158 - right * o.s2; o.LY = (16 + 612) / 2 + ((top + bot) / 2) * o.s2;
    let s = newWorld("8th", o);
    const T = o.T, A = o.A;
    // the banner over the lobby doors
    const bn = T.p(0, 40); s += `<g filter="url(#lsh)"><rect x="${r1(bn[0] + 2)}" y="${r1(bn[1] - 46)}" width="22" height="92" rx="5" fill="${AMBER}"/></g><rect x="${r1(bn[0] - 4)}" y="${r1(bn[1] - 52)}" width="34" height="104" rx="8" fill="url(#glow)" opacity=".7"/>`;
    // the trip, numbered
    const P = T.p, back = o.route.map(([x, y]) => [x + 14, y + 16]).reverse();
    s += steps([P(0, -300), P(0, -40), P(0, 250)]) + steps([P(-60, 330), P(-300, 420), P(-540, 420)]) + steps([P(60, 330), P(300, 420), P(540, 420)]) + steps([P(0, 560), P(0, 880), P(0, 1100)]);
    s += newLabels(o, { journey: true });
    s += `<path d="M${back.map((p) => r1(p[0]) + "," + r1(p[1])).join("L")}" stroke="${LB}" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" fill="none" opacity=".9"/>`;
    const lhd = A.p(0, -720), mf = o.midFerry, bk = back[Math.round(back.length * 0.45)];
    const B = [["1", P(160, -330)], ["2", P(-130, 150)], ["3a", P(-560, 610)], ["3b", P(560, 610)], ["3c", P(-300, -440)], ["4", P(-120, 1180)], ["5", [mf[0], mf[1] - 34]], ["6", [lhd[0] - 6, lhd[1] - 34]], ["7", [bk[0] + 6, bk[1] + 26]]];
    B.forEach(([n, [x, y]]) => (s += badge(x, y, n, { r: n.length > 1 ? 16 : 14, size: n.length > 1 ? 13 : 15 })));
    // My work desk marker inside the lobby
    const dk = P(-330, -230); s += `<rect x="${r1(dk[0] - 9)}" y="${r1(dk[1] - 5)}" width="18" height="10" rx="2" fill="${CREAM}" stroke="${NAVY}" stroke-width="1.5"/>`;
    s += titleCard(1185, 18, "A student's trip", "Sign in, walk out, go anywhere, ferry to My Path.", { w: W - 1185 - 22 });
    s += pill(o.xb, 120, "Open water", { size: 12.5, bg: "#fff", fg: NAVY, sub: "not to scale" });
    s += compass(o.xb, 560, 34);
    // the storyboard strip
    const cards = [
        ["1", "Sign in", "You're inside the Main Lobby: this week's board, answer the week question."],
        ["2", "Out the front doors", "Step out onto the Town Square. Doors all round it."],
        ["3", "Pick a place", "3a Arcade (west) · 3b Wardrobe (east) · 3c My work: the lobby's desk."],
        ["4", "Down to the harbor", "Through the gate, past the ticket kiosk, board the ferry."],
        ["5", "Ride across", "About 10 s over open water. Skip it any time."],
        ["6", "Land at the lighthouse", "Walk up the landing and in: My Path and its islands."],
        ["7", "Ferry back", "Back to the harbor, then the lobby or anywhere in town."],
    ];
    const y0 = 646, ch = 232, gap = 12, cw = (W - 60 - gap * 6) / 7;
    s += `<rect x="0" y="${y0 - 16}" width="${W}" height="${H - y0 + 16}" fill="${NAVY}" opacity=".93"/>`;
    cards.forEach(([n, t, d], i) => {
        const x = 30 + i * (cw + gap);
        s += `<rect x="${r1(x)}" y="${y0}" width="${r1(cw)}" height="${ch}" rx="14" fill="${CREAM}"/>` + badge(x + 28, y0 + 30, n, { r: 16, size: 17 });
        if (i < 6) s += `<path d="M${r1(x + cw + 1)},${y0 + 30} l9,0" stroke="${AMBER}" stroke-width="3"/><path d="M${r1(x + cw + 6)},${y0 + 24} l6,6 l-6,6" stroke="${AMBER}" stroke-width="3" fill="none"/>`;
        wrap(t, 17, cw - 64, 800, "h").forEach((q, k) => (s += text(x + 52, y0 + 27 + k * 19, q, { size: 17, w: 800, f: "h" })));
        const lines = i === 2 ? ["3a  Arcade (west)", "3b  Wardrobe (east)", "3c  My work: the", "      lobby's desk"] : wrap(d, 14.5, cw - 30, 500);
        lines.forEach((q, k) => (s += text(x + 16, y0 + 84 + k * 20, q, { size: 14.5, w: i === 2 ? 650 : 500, fill: "#1E2C4F" })));
        s += cardIcon(i, x + cw / 2, y0 + ch - 44);
    });
    // teacher control legend
    const lx = 1185, ly = 108, lw = W - lx - 22;
    s += `<g filter="url(#lsh)"><rect x="${lx}" y="${ly}" width="${lw}" height="500" rx="16" fill="#fff" opacity=".97"/></g>` + text(lx + 20, ly + 34, "You stay in charge", { size: 20, w: 800, f: "h" }) + text(lx + 20, ly + 56, "Plain, physical signs in the world:", { size: 13.5, w: 500, fill: "#41507A" });
    const items = [
        ["closed", "Closed by your teacher", "Doors shut, a navy \u201CClosed for now\u201D board hangs on them."],
        ["ferry", "Ferry: Not running today", "The ferry stays tied up at the dock. The lighthouse waits."],
        ["live", "\u201CJoin live notes\u201D banner", "Glows over the lobby doors while live notes are on."],
    ];
    items.forEach(([k, t, d], i) => { const y = ly + 88 + i * 135; s += legendIcon(k, lx + 54, y + 40); s += text(lx + 106, y + 22, t, { size: 15.5, w: 800, f: "h" }); wrap(d, 13.5, lw - 124, 500).forEach((q, j) => (s += text(lx + 106, y + 44 + j * 18, q, { size: 13.5, w: 500, fill: "#33406A" }))); });
    return s;
}
function legendIcon(k, x, y) {
    if (k === "closed") return `<rect x="${x - 30}" y="${y - 38}" width="60" height="78" rx="6" fill="#2A3D6E"/><rect x="${x - 26}" y="${y - 34}" width="25" height="70" fill="#7FC4FF" opacity=".55"/><rect x="${x + 1}" y="${y - 34}" width="25" height="70" fill="#7FC4FF" opacity=".55"/><path d="M${x - 16},${y - 18} L${x},${y - 32} L${x + 16},${y - 18}" stroke="#C9973F" stroke-width="2" fill="none"/><rect x="${x - 34}" y="${y - 18}" width="68" height="30" rx="4" fill="${NAVY}" stroke="${AMBER}" stroke-width="2"/>` + text(x, y - 5, "Closed", { size: 10.5, w: 800, f: "h", fill: "#fff", anchor: "middle" }) + text(x, y + 7, "for now", { size: 9, w: 700, fill: AMBER, anchor: "middle" });
    if (k === "ferry") return `<g transform="translate(${x},${y + 4}) rotate(-90) scale(.24)">${ferry()}</g><rect x="${x - 38}" y="${y + 18}" width="76" height="24" rx="4" fill="${NAVY}" stroke="${AMBER}" stroke-width="2"/>` + text(x, y + 34, "Not running", { size: 10, w: 800, f: "h", fill: "#fff", anchor: "middle" }) + `<path d="M${x - 38},${y - 4} q-8,10 -2,22" stroke="#C9A877" stroke-width="3" fill="none"/>`;
    return `<rect x="${x - 40}" y="${y - 30}" width="80" height="34" rx="6" fill="url(#glow)" opacity=".9"/><rect x="${x - 36}" y="${y - 26}" width="72" height="26" rx="5" fill="${AMBER}"/>` + text(x, y - 9, "Join live notes", { size: 9.5, w: 800, f: "h", anchor: "middle" }) + `<rect x="${x - 30}" y="${y + 8}" width="60" height="32" rx="3" fill="${CREAM}" stroke="#CFC3A8" stroke-width="2"/><rect x="${x - 12}" y="${y + 12}" width="24" height="28" fill="${NAVY}"/>`;
}
function cardIcon(i, x, y) {
    const c = (inner) => `<g transform="translate(${r1(x)},${r1(y)})">${inner}</g>`;
    switch (i) {
        case 0: return c(`<rect x="-46" y="-26" width="92" height="52" rx="8" fill="${NAVY}"/><rect x="-36" y="-17" width="72" height="34" rx="4" fill="#fff"/><path d="M-26,-6h52M-26,4h36" stroke="${LB}" stroke-width="5" stroke-linecap="round"/>`);
        case 1: return c(`<rect x="-44" y="-28" width="88" height="40" rx="6" fill="${CREAM}" stroke="#CFC3A8" stroke-width="2"/><rect x="-14" y="-24" width="28" height="36" fill="${NAVY}"/><rect x="-60" y="16" width="120" height="12" rx="6" fill="${STONED}"/><circle cx="0" cy="20" r="5" fill="${AMBER}"/>`);
        case 2: return c(`<rect x="-62" y="-22" width="36" height="44" rx="5" fill="#22355E"/><rect x="-18" y="-22" width="36" height="44" rx="5" fill="#6E4FC0"/><rect x="26" y="-22" width="36" height="44" rx="5" fill="${CREAM}" stroke="#CFC3A8" stroke-width="2"/>` + text(-44, 6, "a", { size: 16, w: 800, f: "h", fill: "#fff", anchor: "middle" }) + text(0, 6, "b", { size: 16, w: 800, f: "h", fill: "#fff", anchor: "middle" }) + text(44, 6, "c", { size: 16, w: 800, f: "h", anchor: "middle" }));
        case 3: return c(`<rect x="-64" y="-8" width="128" height="16" fill="${WOOD}"/><rect x="-28" y="-30" width="10" height="44" fill="${NAVY}"/><rect x="18" y="-30" width="10" height="44" fill="${NAVY}"/><rect x="-32" y="-34" width="64" height="10" rx="3" fill="${AMBER}"/>`);
        case 4: return c(`<path d="M-66,14 q11,-9 22,0 t22,0 t22,0 t22,0 t22,0 t22,0" stroke="#5FB6CC" stroke-width="4" fill="none"/><g transform="rotate(-90) scale(.2)">${ferry()}</g>`);
        case 5: return c(`<circle r="22" fill="#F8F4EA" stroke="#D8CDB8" stroke-width="3"/><circle r="15" fill="#C0392B"/><circle r="9" fill="#FFE29A"/><path d="M14,-6 L66,-24 L66,12 Z" fill="#FFE6A3" opacity=".7"/>`);
        default: return c(`<g transform="rotate(90) scale(.2)">${ferry()}</g><path d="M40,0 h-80 m0,0 l10,-8 m-10,8 l10,8" stroke="${AMBER}" stroke-width="3" fill="none" transform="translate(0,26)"/>`);
    }
}

await document.fonts.load('800 20px "Bricolage Grotesque"'); await document.fonts.load('600 14px "Instrument Sans"'); await document.fonts.load('400 14px "Instrument Sans"');
const body = VIEW === "today" ? viewToday() : VIEW === "journey" ? viewJourney() : viewNew(VIEW === "7th" ? "7th" : "8th");
document.getElementById("out").innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${DEFS}${body}</svg>`;
document.body.classList.add("ready");
