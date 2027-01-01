/* ==========================================
   Anchor Board — the student character in real 3D: the model (js/buddy3d.js shows it).

   The same looks as the drawing (js/buddy.js): the same look string, pieces, colors and moves, so anything a student
   already picked comes over by itself. Here each piece is a solid shape: a body whose arms, legs and clothes bend with
   the joints, hair with real thickness, shoes, hats, glasses and back items. makeKid() builds one from a look;
   kid.pose() sets it for one moment of a move (js/buddy.js poseAt). Made from formulas (js/shape3d.js), no downloads.
   Generic for any teacher: no names, school or logo on the clothes.
========================================== */
import * as Buddy from "./buddy.js?v=2";
import * as G from "./shape3d.js?v=2";
const { D2R, TAU, smooth, mixN, clamp, add, sub, mul, dot, cross, len, unit, lerp, at, WORLD, turned, frameOf, blendF, rgb, dark, light, tint, surf, ell, tube, lathe, ring, plate, place, merge } = G;

/* ---------- the skeleton: the drawing's joints, with room for round arms and legs ---------- */
const B = { hip: 37.3, spine: 20.6, neck: 2.8, head: 17.4, shX: 10.4, shY: -3.6, upper: 11.2, fore: 10.2, hipX: 5.1, hipY: -2.4, thigh: 15.8, shin: 15.4 };
export const HR = 20;
export function bones(p) {
    const R = turned(WORLD, p.root), S = turned(R, p.spine), O = [0, 0, 0];
    const pelvis = [p.pos[0], B.hip + p.pos[1], p.pos[2]], chest = at(pelvis, S, 0, B.spine, 0), N = turned(S, p.neck), neckTop = at(chest, N, 0, B.neck, 0), head = at(neckTop, N, 0, B.head, 0.8);
    const o = { pelvis, chest, neckTop, head, R, S, N, l: {}, r: {} }, fwd = R[2];
    for (const [s, sx] of [["l", 1], ["r", -1]]) {
        const k = o[s], sa = p[s + "Sh"], out = 11 * Math.max(0, 1 - Math.abs(sa[2]) / 90);   // arms hang a little wider than in the drawing: a solid body needs the room
        k.sh = at(chest, S, sx * B.shX, B.shY + p.shr, -0.3);
        k.U = turned(S, [sa[0], sa[1], sa[2] + sx * out]); k.el = at(k.sh, k.U, 0, -B.upper, 0);
        const e = p[s + "El"], high = smooth((Math.abs(sa[2]) - 70) / 30);   // a raised hand keeps clear of a rounder head and thicker hair
        k.W = turned(k.U, [e[0], e[1], e[2] * (1 - 0.42 * high)]); k.wr = at(k.el, k.W, 0, -B.fore, 0);
        const hp = at(pelvis, R, sx * B.hipX, B.hipY, 0), T = add(p[s + "Ft"], [sx * 1.1, 0.45, 0]), v = sub(T, hp), u = unit(v), d = Math.min(Math.max(len(v), 4), B.thigh + B.shin - 0.05);
        const a = (B.thigh * B.thigh - B.shin * B.shin + d * d) / (2 * d), h = Math.sqrt(Math.max(0, B.thigh * B.thigh - a * a));
        let f = sub(fwd, mul(u, dot(fwd, u))); f = len(f) < 1e-3 ? [0, 0, 1] : unit(f);
        k.hp = hp; k.kn = add(hp, add(mul(u, a), mul(f, h))); k.an = add(hp, mul(u, d));
        k.T = frameOf(sub(k.hp, k.kn), fwd); k.L = frameOf(sub(k.kn, k.an), fwd);
        k.F = turned(turned(WORLD, [0, Math.atan2(fwd[0], fwd[2]) / D2R + sx * 9, 0]), [p[s + "Toe"], 0, 0]);
    }
    return o;
}
/** Along a limb A-B-C with its middle joint rounded off: s 0..2 -> [center, X, Z]. */
function limb(A, M, C, F0, F1, s, w = 0.34) {
    let c, d;
    if (s <= 1 - w) { c = lerp(A, M, s); d = sub(A, M); } else if (s >= 1 + w) { c = lerp(M, C, s - 1); d = sub(M, C); }
    else { const t = (s - 1 + w) / (2 * w), a = lerp(A, M, 1 - w), b = lerp(M, C, w); c = lerp(lerp(a, M, t), lerp(M, b, t), t); d = lerp(sub(A, M), sub(M, C), t); }
    const Y = unit(d), z = lerp(F0[2], F1[2], smooth((s - 1 + w) / (2 * w)));
    let Z = sub(z, mul(Y, dot(z, Y))); Z = len(Z) < 1e-3 ? F0[2] : unit(Z);
    return [c, cross(Y, Z), Z];
}

/* ---------- the head's shape: a soft egg with cheeks and a small chin ---------- */
export function headPt(d, lift = 0) {
    const y = d[1], cheek = Math.exp(-Math.pow((y + 0.3) / 0.36, 2)), chin = smooth((-y - 0.45) / 0.55), r = HR + lift;
    return [d[0] * r * (1.03 + 0.045 * cheek - 0.05 * chin), y * r * (y < 0 ? 0.94 : 0.985), d[2] * r * (d[2] > 0 ? 0.97 + 0.03 * cheek : 0.99)];
}
/** A place on the face, lx to the kid's left and ly up from the middle: [point, frame (right, up, out)]. */
export function onFace(lx, ly, lift = 0) {
    const g = (x, y) => headPt(unit([x, y, Math.sqrt(Math.max(1, HR * HR - x * x - y * y))]), lift), p = g(lx, ly), X = unit(sub(g(lx + 0.4, ly), g(lx - 0.4, ly))), U = sub(g(lx, ly + 0.4), g(lx, ly - 0.4));
    const Z = unit(cross(X, U)); return [p, [X, cross(Z, X), Z]];
}

/* ---------- face pictures: eyes and mouths painted big, then wrapped on the head ---------- */
const INK = "#1B2238";
const inkL = rgb(INK);
export function eyeArt(g, type, open, sx) {   // units: the head's own; +x is the viewer's right
    const lid = "#141A2C";
    g.lineCap = "round"; g.lineJoin = "round";
    if (type === 1 || (type === 5 && sx < 0)) { g.strokeStyle = lid; g.lineWidth = 1.45; g.beginPath(); g.moveTo(-3.5, 1.1); g.quadraticCurveTo(0, -4, 3.5, 1.1); g.stroke(); return; }
    if (open < 0.2) { g.strokeStyle = lid; g.lineWidth = 1.35; g.beginPath(); g.moveTo(-3.4, 0.4); g.quadraticCurveTo(0, 2.5, 3.4, 0.4); g.stroke(); return; }
    const big = type === 2, w = big ? 3.7 : type === 4 ? 3.1 : 3.35, h = (big ? 4.7 : type === 4 ? 3.7 : 4.35) * open;
    g.save();
    g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, TAU);
    if (type === 3) { g.save(); g.beginPath(); g.rect(-6, -0.7, 12, 9); g.clip(); g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, TAU); }
    g.fillStyle = INK; g.fill(); g.clip();
    // the iris: a warm glow from below, like a lit glass bead
    let a = g.createRadialGradient(0, h * 0.62, 0.2, 0, h * 0.35, w * 1.25); a.addColorStop(0, "#C98A55"); a.addColorStop(0.45, "#7A4A2E"); a.addColorStop(1, "rgba(27,34,56,0)");
    g.fillStyle = a; g.fillRect(-6, -7, 12, 14);
    g.fillStyle = "#0B1020"; g.beginPath(); g.ellipse(0, -0.15 * h, w * 0.5, h * 0.5, 0, 0, TAU); g.fill();
    a = g.createLinearGradient(0, -h, 0, h * 0.1); a.addColorStop(0, "rgba(8,12,26,.95)"); a.addColorStop(1, "rgba(8,12,26,0)"); g.fillStyle = a; g.fillRect(-6, -7, 12, 14);
    if (type === 3) { g.restore(); }
    g.restore();
    // the shine
    g.fillStyle = "#fff"; const hy = type === 3 ? 1.0 : -h * 0.38;
    g.beginPath(); g.ellipse(1.15, hy, big ? 1.35 : 1.15, (big ? 1.6 : 1.35) * Math.min(1, open + 0.1) * (type === 3 ? 0.62 : 1), 0.2, 0, TAU); g.fill();
    if (type !== 3) { g.globalAlpha = 0.9; g.beginPath(); g.ellipse(-1.15, h * 0.42, big ? 0.75 : 0.58, big ? 0.75 : 0.58, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
    if (big) { g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 0.34 : 1.15, q = (i * Math.PI) / 4; g.lineTo(-1.35 + r * Math.sin(q), -h * 0.42 - r * Math.cos(q)); } g.closePath(); g.fill(); }
    // the upper lid
    g.strokeStyle = lid; g.lineWidth = type === 3 ? 1.5 : 1.15; g.beginPath();
    if (type === 3) { g.moveTo(-w - 0.5, -0.5); g.quadraticCurveTo(0, -1.3, w + 0.5, -0.5); }
    else if (type === 4) { g.lineWidth = 1.5; g.moveTo(sx * (w + 0.4), -h * 0.92); g.lineTo(-sx * (w + 0.2), -h * 0.42); }   // leaning in toward the nose
    else { g.ellipse(0, 0.1, w, h, 0, Math.PI * 1.12, Math.PI * 1.88); }
    g.stroke();
}
export function mouthArt(g, k) {
    g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#3A1F26";
    const line = (f) => { g.lineWidth = 1.05; g.beginPath(); f(); g.stroke(); };
    const tongue = (x, y, rx, ry) => { g.fillStyle = "#F0708A"; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
    if (k === 0) line(() => { g.moveTo(-3.2, -0.5); g.quadraticCurveTo(0, 2.9, 3.2, -0.5); });
    else if (k === 1) {
        g.save(); g.beginPath(); g.moveTo(-4, -1.2); g.quadraticCurveTo(0, -0.5, 4, -1.2); g.bezierCurveTo(3.7, 4.6, -3.7, 4.6, -4, -1.2); g.closePath(); g.fillStyle = "#4A1626"; g.fill(); g.clip();
        g.fillStyle = "#fff"; g.beginPath(); g.moveTo(-4, -1.6); g.lineTo(4, -1.6); g.lineTo(3.6, 0.45); g.quadraticCurveTo(0, 1, -3.6, 0.45); g.fill(); tongue(0, 3.4, 2.3, 1.5); g.restore();
        g.strokeStyle = "#3A1F26"; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-4, -1.2); g.quadraticCurveTo(0, -0.5, 4, -1.2); g.bezierCurveTo(3.7, 4.6, -3.7, 4.6, -4, -1.2); g.stroke();
    } else if (k === 2) { g.save(); g.fillStyle = "#4A1626"; g.beginPath(); g.ellipse(0, 0.7, 1.75, 2.2, 0, 0, TAU); g.fill(); g.clip(); tongue(0, 2.5, 1.4, 1); g.restore(); }
    else if (k === 3) line(() => { g.moveTo(-2.6, 0.9); g.quadraticCurveTo(0.9, 2.3, 3.2, -0.9); });
    else { line(() => { g.moveTo(-3.3, -0.5); g.quadraticCurveTo(0, 2.6, 3.3, -0.5); }); g.fillStyle = "#F0708A"; g.beginPath(); g.moveTo(0.2, 1.15); g.bezierCurveTo(0.2, 4.6, 3, 4.2, 2.8, 0.4); g.closePath(); g.fill(); g.strokeStyle = "#C44A66"; g.lineWidth = 0.35; g.beginPath(); g.moveTo(1.55, 1.2); g.lineTo(1.65, 2.6); g.stroke(); }
}

/* ---------- hair: where it grows (the same edges as the drawing), then its own thickness and locks ---------- */
const HAIR = [
    { n: [0, 1, -0.5], th: [[0, 78], [56, 82], [70, 88], [79, 100], [87, 100], [94, 82], [118, 88], [150, 100], [180, 106]], lift: 3, k: 26, gr: 0.5, fringe: 1 },
    { n: [0, 1, -0.55], th: [[0, 78], [58, 82], [74, 90], [86, 96], [94, 82], [130, 92], [180, 102]], lift: 2.2, k: 22, gr: 0.4, spikes: 1, zig: 7 },
    { n: [0, 1, -0.45], th: [[0, 80], [70, 88], [96, 90], [180, 108]], lift: 1.6, curls: 1 },
    { n: [0, 1, -0.3], th: [[0, 66], [16, 82], [45, 94], [78, 116], [120, 100], [180, 84]], lift: 2.6, k: 30, gr: 0.42, long: 1, noEars: 1, part: 1 },
    { n: [0, 1, -0.5], th: [[0, 74], [60, 82], [94, 82], [140, 94], [180, 100]], lift: 1.8, k: 34, gr: 0.32, buns: 1 },
    { n: [0, 1, -0.55], th: [[0, 82], [60, 86], [80, 92], [94, 84], [180, 103]], lift: 0.55, buzz: 1 },
    { n: [0, 1, -0.35], th: [[0, 70], [14, 82], [60, 86], [94, 84], [180, 100]], lift: 1.7, k: 34, gr: 0.3, puffs: 1, part: 1 },
    { n: [0, 1, -0.55], th: [[0, 78], [58, 82], [74, 90], [86, 96], [94, 82], [130, 92], [180, 102]], lift: 2.6, k: 24, gr: 0.4, swoop: 1 },
    { n: [0, 1, -0.45], th: [[0, 70], [14, 84], [60, 88], [94, 86], [180, 102]], lift: 1.8, k: 34, gr: 0.32, braids: 1, part: 1 },
    null,
];
const table = (rows) => (x) => { for (let i = 1; i < rows.length; i++) if (x <= rows[i][0]) { const [x0, y0] = rows[i - 1], [x1, y1] = rows[i]; return y0 + (y1 - y0) * smooth((x - x0) / (x1 - x0)); } return rows[rows.length - 1][1]; };
/** Round an axis on the head: phi (0 the front, + the kid's left) and the angle a from the axis -> direction. */
function around(n) { const n0 = unit(n), f0 = unit(sub([0, 0, 1], mul(n0, n0[2]))), g0 = cross(n0, f0); return (phi, a) => add(mul(n0, Math.cos(a)), mul(add(mul(f0, Math.cos(phi)), mul(g0, Math.sin(phi))), Math.sin(a))); }
/** A shell on the head from an axis out to an edge: hair, a cap, a beanie. out(phi, s) -> how far off the head. */
function shell(n, th, out, col, { nu = 72, nv = 22, turn = 0.9 } = {}) {
    const D = around(n); nv = G.points(nv, 7);
    return surf(nu, nv + 4, (u, v) => {
        const phi = TAU * (u - 0.5), row = Math.round(v * (nv + 4)), s = Math.min(1, row / nv), a = th(phi) * s, over = row - nv;
        const l = out(phi, s);
        if (over <= 0) return headPt(D(phi, a), l * (s > turn ? 0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - Math.pow((s - turn) / (1 - turn), 2))) : 1));
        return headPt(D(phi, a - over * 0.022), l * [0.28, 0, -0.5, -0.9][over - 1]);   // the edge rolls under
    }, col, { flip: true, keep: "rows" });
}
const ALONG = (e) => (d) => { let phi = Math.atan2(d[0], d[2]); return e(phi); };
/** A lock of hair: a flat, pointed tube that lies on the head. */
function lock(pts, w, d, col, { tip = 0.02, root = 0.62, nu = 10, nv = 14, ctr = [0, 0, 0] } = {}) {
    const f = G.curve(pts);
    return tube(pts, (t) => { const k = (t < 0.25 ? mixN(root, 1, smooth(t / 0.25)) : 1) * mixN(1, tip, Math.pow(t, 2.2)); return [w * k, d * k]; }, col, { nu, nv, hint: (t) => unit(sub(f(t), ctr)) });
}
const HAT_LINE = { 1: [[0, 1, -0.12], 0.2], 2: [[0, 1, -0.18], 0.08], 3: [[0, 1, -0.08], 0.28], 7: [[0, 1, -0.1], 0.4] };

/** The bare head: skin, ears and nose, in the head's own frame. put(kind, shape). */
function headSkin(o, put) {
    const skin = rgb(Buddy.SKINS[o.s] || Buddy.SKINS[0]), st = HAIR[o.h], lum = (skin[0] + skin[1] + skin[2]) / 3, flush = tint(skin, rgb("#B24A52"), 0.22 + 0.16 * lum), warm = tint(skin, rgb("#D2553F"), 0.22);
    put("skin", ell([0, 0, 0], [1, 1, 1], (u, v, q) => {
        const x = Math.abs(q[0]), y = q[1], bl = q[2] > 0 ? Math.exp(-(Math.pow((x - 12) / 3.4, 2) + Math.pow((y + 7) / 2.5, 2))) : 0;
        return tint(tint(skin, flush, (0.34 + 0.2 * lum) * bl), warm, 0.35 * smooth((-y - 12) / 8));
    }, { nu: 48, nv: 36, warp: (d) => headPt(unit(d)) }));
    if (!(st && st.noEars)) for (const sx of [1, -1]) {
        const F = turned(WORLD, [0, sx * -16, sx * -6]), c = [sx * 20.1, -2.2, -1.2];
        put("skin", ell(c, [2.1, 4.3, 3.3], skin, { nu: 16, nv: 12, F, warp: (d, q) => { const dent = Math.exp(-(Math.pow(d[1] / 0.55, 2) + Math.pow((d[2] - 0.1) / 0.55, 2))) * (d[0] * sx > 0 ? 1 : 0); return [q[0] - sx * dent * 1.6, q[1], q[2]]; } }));
        put("skin", ell(add(c, [sx * 0.55, -0.1, 0.2]), [0.7, 2.5, 1.8], tint(skin, warm, 0.7), { nu: 10, nv: 8, F }));
    }
    const [np, nF] = onFace(0, -4.7, -0.4); put("skin", ell(np, [1.75, 1.35, 1.5], tint(skin, warm, 0.4), { nu: 14, nv: 10, F: nF }));
}
/** Hair. hang: pieces that swing on their own ({ kind, g, o: where from, k: how freely }). */
function hairShapes(o, put, hang) {
    const skin = rgb(Buddy.SKINS[o.s] || Buddy.SKINS[0]), hc = rgb((Buddy.HAIR_COLORS[o.c] || Buddy.HAIR_COLORS[0])[0]), hat = rgb((Buddy.COLORS[o.k] || Buddy.COLORS[0])[0]);
    const st = HAIR[o.h], line = HAT_LINE[o.a];
    const under = (d) => line && dot(unit(d), unit(line[0])) > line[1] - 0.1;
    if (st) {
        const base = st.buzz ? tint(hc, skin, 0.3) : hc, deep = dark(base, 0.42), hi = tint(base, [1, 0.96, 0.9], base[0] + base[1] + base[2] < 0.35 ? 0.16 : 0.3);
        const thT = table(line && st.long ? [[0, 66], [16, 82], [45, 94], [74, 112], [90, 84], [110, 62], [180, 60]] : st.th), n0 = unit(st.n);
        const th = (phi) => { const d = Math.abs(phi / D2R); let t = thT(d); if (st.fringe && d < 64) t += 5 * Math.abs(Math.sin(((phi / D2R + 64) * Math.PI * 5) / 128)); if (st.zig && d < 62) { const q = ((phi / D2R + 62) * st.zig) / 124; t += 10 * (1 - Math.abs(2 * (q - Math.floor(q)) - 1)) - 2; } return t * D2R; };
        const lift = line ? Math.min(st.lift, 0.9) : st.lift, k = st.k || 0, gr = line ? 0 : st.gr || 0, calm = (s) => (st.long ? 1 - smooth((s - 0.4) * 3.5) : 1);   // long hair: the cap's strands fade out where the back curtain takes over
        // light catches hair in a band, and the grooves stay darker
        const shine = (q) => Math.exp(-Math.pow((dot(unit(q), unit([-0.3, 0.86, 0.42])) - 0.8) / 0.075, 2));
        const strand = (phi, s) => (k ? Math.pow(Math.abs(Math.sin(phi * k / 2 + Math.sin(phi * 3) * 1.6)), 0.7) : 1);
        const hcol = (u, v, q) => { const phi = TAU * (u - 0.5), g = strand(phi, v), s = Math.min(1, v * 1.15); let c = tint(base, deep, (k ? 0.45 * calm(v) * (1 - g) * smooth(s * 2) : 0) + (st.long ? 0 : 0.2) * smooth((s - 0.8) / 0.2)); return line || st.buzz ? c : tint(c, hi, 0.42 * shine(q) * (0.5 + 0.5 * g)); };
        if (st.curls && !line) {
            put("hair", shell(st.n, th, () => 1.2, deep, { nu: 40, nv: 12 }));
            const D = around(st.n), n0 = unit(st.n), ball = (d, r, l) => { const F = frameOf(d, [0, 1, 0.1]); const c = headPt(d, l); put("hair", surf(11, 5, (u, v) => { const a = TAU * u, b = mixN(-0.55, Math.PI / 2, v); return at(c, F, r * Math.cos(b) * Math.sin(a), r * 0.86 * Math.sin(b), r * Math.cos(b) * Math.cos(a)); }, (u, v, q) => tint(tint(base, deep, 0.75 * (1 - smooth(v * 1.7))), hi, 0.55 * shine(q) * smooth(v * 2 - 0.6)), { flip: false })); };
            const edge = (phi) => th(phi) - 0.1 - 0.24 * Math.exp(-Math.pow((Math.abs(phi) / D2R - 62) / 22, 2));
            G.spread(104).forEach((d, i) => { const phi = Math.atan2(dot(d, unit(cross(n0, unit(sub([0, 0, 1], mul(n0, n0[2])))))), dot(d, unit(sub([0, 0, 1], mul(n0, n0[2]))))), a = Math.acos(clamp(dot(d, n0), -1, 1)); if (a < edge(phi) - 0.05) ball(d, 4.5 + 0.5 * Math.sin(i * 2.4), 1.6 + 0.6 * Math.sin(i * 1.7)); });
            for (let i = 0; i < 26; i++) { const phi = (TAU * i) / 26 - Math.PI; ball(D(phi, edge(phi)), 3.7 + 0.45 * Math.sin(i * 2.9), 1.5); }
        } else put(st.buzz ? "felt" : "hair", shell(st.n, th, (phi, s) => {
            let l = lift * (st.buzz ? 1 : 0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, s * 1.1)));
            if (gr) l -= gr * calm(s) * (1 - strand(phi, s)) * smooth(s * 2.4);
            if (st.part && !line) { const d = Math.abs(phi); l -= 1.1 * Math.exp(-Math.pow(d / 0.045, 2)) * smooth((s - 0.12) * 3); }
            return l;
        }, hcol, { nu: st.buzz ? 48 : 104, nv: st.buzz ? 14 : 18 }));
        const L = (x, y, z, l) => headPt(unit([x, y, z]), l);
        const lc = (c = base) => (u, v) => tint(tint(c, deep, 0.35 * (1 - smooth(v * 3))), hi, 0.28 * Math.exp(-Math.pow((v - 0.35) / 0.16, 2)) * (Math.cos(TAU * (u - 0.5)) > 0 ? 1 : 0));
        if (st.fringe && !line) {   // short: a few soft locks at the front and a tuft at the crown
            for (const [x, dx, w] of [[-0.5, -0.12, 3.3], [-0.2, -0.1, 3.6], [0.14, -0.08, 3.6], [0.46, 0.02, 3.3]]) put("hair", lock([L(x * 0.5, 0.95, 0.25, 1.6), L(x * 0.95, 0.74, 0.62, 3.1), L(x * 1.15 + dx, 0.48, 0.84, 2.6), L(x * 1.22 + dx * 1.8, 0.22, 0.96, 0.35)], w, 1.35, lc(), { tip: 0.02 }));
            put("hair", lock([L(0.05, 0.9, -0.4, 1.5), L(0.08, 1, -0.2, 4.4), add(L(0.18, 1.02, 0.02, 4.6), [1.4, 2.1, 0])], 1.8, 1.15, lc(), { tip: 0.03 }));
        }
        if (st.spikes && !line) {
            const sp = [[0, 0.9, 0.46, 10, 5], [-0.4, 0.84, 0.36, 9.4, 4.8], [0.4, 0.84, 0.36, 9.4, 4.8], [-0.72, 0.66, 0.16, 8, 4.5], [0.72, 0.66, 0.16, 8, 4.5], [0, 1, 0, 10.5, 5.2], [-0.4, 0.92, -0.16, 9.6, 5], [0.4, 0.92, -0.16, 9.6, 5], [0, 0.82, -0.55, 9, 5], [-0.55, 0.62, -0.55, 8, 4.6], [0.55, 0.62, -0.55, 8, 4.6], [0, 0.42, -0.9, 7, 4.6], [-0.9, 0.3, -0.2, 5.6, 3.8], [0.9, 0.3, -0.2, 5.6, 3.8], [-0.26, 0.62, 0.74, 7.6, 4.2], [0.26, 0.62, 0.74, 7.6, 4.2], [-0.58, 0.5, 0.62, 6.4, 3.8], [0.58, 0.5, 0.62, 6.4, 3.8]];
            sp.forEach(([x, y, z, l, w]) => { const d = unit([x, y, z]), a = headPt(d, 0.6), e = add(headPt(d, l), [x * 1.2, 1.2, z > 0.5 ? 2.2 : -1.4]), m = add(lerp(a, e, 0.5), mul(d, 0.8)); put("hair", tube([a, m, e], (t) => w * (0.98 * (1 - t) + 0.55 * Math.exp(-t / 0.1) + 0.035), (u, v) => tint(tint(base, deep, 0.5 * (1 - smooth(v * 2))), hi, 0.5 * smooth((v - 0.45) * 2)), { nu: 12, nv: 8 })); });
        }
        if (st.swoop && !line) {
            const tb = [[-180, 56], [-70, 58], [-20, 72], [12, 90], [38, 100], [56, 107], [70, 100], [92, 66], [180, 56]], A = table(tb);
            put("hair", shell([0, 1, -0.3], (phi) => (A(phi / D2R) + 3 * Math.abs(Math.sin(phi * 4.5))) * D2R, (phi, s) => 4.6 - 0.5 * (1 - Math.pow(Math.abs(Math.sin(phi * 9 + s * 2.2)), 0.7)) * smooth(s * 2) + 1.4 * smooth(s * 1.4) * Math.exp(-Math.pow((phi / D2R - 10) / 60, 2)),
                (u, v, q) => { const g = Math.pow(Math.abs(Math.sin(TAU * (u - 0.5) * 9 + v * 2.2)), 0.7); return tint(tint(base, deep, 0.4 * (1 - g) * smooth(v * 2)), hi, 0.7 * shine(q)); }, { nu: 90, nv: 16 }));
        }
        if (st.buns) for (const sx of [1, -1]) {
            const d = unit([sx * 0.62, 0.74, -0.22]); if (under(d)) continue;
            const c = headPt(d, line ? 4 : 5.6), F = frameOf(d, [0, 0, 1]);
            put("hair", ell(c, [7.6, 6.9, 7.6], (u, v, q) => { const w = Math.sin(TAU * u * 2 + v * 11); return tint(tint(base, deep, 0.28 * (1 - w) * 0.6), hi, 0.5 * shine(sub(q, mul(d, 6)))); }, { nu: 32, nv: 22, F, warp: (d2, q) => { const w = 1 + 0.045 * Math.sin(TAU * (Math.atan2(d2[0], d2[2]) / TAU) * 2 + (Math.asin(clamp(d2[1], -1, 1)) / Math.PI + 0.5) * 11); return mul(q, w); } }));
            put("cloth", ring(headPt(d, 1), F, 4.6, 1.15, hat, { nu: 8, nv: 24 }));
        }
        if (st.puffs) for (const sx of [1, -1]) {
            const c = [sx * 22.5, 9.5, -4], ctr = G.spread(70), h = G.bumps(ctr, 0.3, 1);
            put("hair", ell(c, [9.2, 9.2, 9.2], (u, v, q) => { const b = h(unit(sub(q, c))); return tint(tint(base, deep, 0.55 * (1 - b)), hi, 0.22 * b * smooth((q[1] - c[1]) / 9)); }, { nu: 40, nv: 28, warp: (d, q) => mul(q, 1 + 0.13 * h(d)) }));
            put("cloth", ring([sx * 18.4, 7.6, -3], frameOf([sx, 0.3, 0], [0, 0, 1]), 4, 1.3, hat, { nu: 8, nv: 22 }));
        }
        if (st.long) {
            // the back curtain and two front locks, each swinging from the head
            const g = [];
            const sheet = (inn) => (u, v) => {
                const a = (u - 0.5) * 206 * D2R, y = mixN(11, -34, v), low = smooth((2 - y) / 34), R = (y > 0 ? Math.sqrt(520 - y * y) : 22.8) - 1.9 * smooth((y - 3) / 8), gx = 1 + 0.02 * Math.cos(a * 15) * smooth((v - 0.22) * 3), out = inn ? 2.4 * smooth(v * 5) : 0, tip = v > 0.94 ? Math.pow((v - 0.94) / 0.06, 2) : 0;
                return [mixN(R * 1.07, 18.6, low) * gx * Math.sin(a) * (1 - out / 22), y + (v > 0.9 ? 1.45 * Math.cos(a * 15) * (v - 0.9) * 10 : 0), -(mixN(R * 1.03, 14.5, low) * gx - out - 1.6 * tip * (inn ? -0.4 : 1)) * Math.cos(a)];
            };
            const scol = (k) => (u, v) => { const gx = Math.cos((u - 0.5) * 206 * D2R * 15); return dark(tint(base, deep, 0.32 * (1 - gx) * 0.6 * smooth((v - 0.22) * 3) + 0.14 * v), k); };
            g.push(surf(64, 18, sheet(false), scol(1), { round: false, flip: true }), surf(30, 10, sheet(true), scol(0.5), { round: false, flip: false }));
            const tuck = line ? 0.12 : 0.55, dy = o.a === 2 ? 4.2 : o.a === 3 ? 2 : 0;   // under a hat the locks start thin, below its edge
            for (const sx of [1, -1]) {
                g.push(tube([line ? [sx * 14.4, 5 - dy, 10.6] : [sx * 13.6, 11.5, 11.8], [sx * (line ? 17.6 : 18.4), 2.6 - dy, 8.8], [sx * 19.4, -7 - dy * 0.4, 6.4], [sx * 17.8, -18, 7.4], [sx * 16.2, -27, 8.6]], (t) => { const k = (t < 0.24 ? mixN(tuck, 1, smooth(t / 0.24)) : 1) * mixN(1, 0.12, Math.pow(t, 4)); return [4.4 * k, 3.1 * k]; }, lc(), { nu: 12, nv: 22, hint: [sx * 0.8, 0, 0.6] }));
                g.push(tube([line ? [sx * 16, 3 - dy, 5.4] : [sx * 15.6, 9, 5.5], [sx * (line ? 19.4 : 20.2), 0.4 - dy, 2.6], [sx * 20.4, -10 - dy * 0.4, 0], [sx * 19, -22, 0], [sx * 17.4, -31, 0.6]], (t) => { const k = (t < 0.24 ? mixN(tuck, 1, smooth(t / 0.24)) : 1) * mixN(1, 0.14, Math.pow(t, 4)); return [5 * k, 3.2 * k]; }, lc(), { nu: 12, nv: 22, hint: [sx, 0, 0.3] }));
            }
            if (!line) for (const sx of [1, -1]) put("hair", lock([L(sx * 0.05, 0.96, 0.25, 1), L(sx * 0.3, 0.8, 0.6, 3.1), L(sx * 0.68, 0.47, 0.66, 3.3), L(sx * 0.93, 0.06, 0.5, 2.8), L(sx * 0.98, -0.4, 0.4, 2.4)], 4.4, 1.55, lc(), { tip: 0.04, nv: 20 }));
            if (!line) for (let i = 0; i < 7; i++) { const a = -1.25 + i * (2.5 / 6), x = Math.sin(a) * 14.2, z = -17.4 - 0.8 * Math.cos(a); g.push(lock([[x * 0.9, -28, z + 0.4], [x, -36, z], [x * 0.98, -46 - (i % 2) * 1.6, z - 0.2]], 2.55, 1.15, (u, v) => tint(lc()(u, v), deep, 0.18 * v), { tip: 0.02, nu: 7, nv: 8 })); }
            hang.push({ kind: "hair", g: merge(g), o: [0, 4, -6], k: 1 });
        }
        if (st.braids) for (const sx of [1, -1]) {
            const g = [], top = [sx * 14.8, -6, -10.5], N = 7;
            for (let i = 0; i < N; i++) {
                const t = i / (N - 1), c = [top[0] + sx * 1.6 * Math.sin(t * 2.4), top[1] - 3.2 - 21 * t, top[2] + 9 * t], r = mixN(3.7, 2.7, t);
                for (const q of [1, -1]) g.push(ell(add(c, [q * r * 0.42, 0, (i % 2 ? 1 : -1) * q * 0.5]), [r * 0.74, r * 0.95, r * 0.82], (u, v) => tint(deep, base, 0.35 + 0.65 * smooth(v * 1.5)), { nu: 12, nv: 9, F: turned(WORLD, [0, 0, q * 32]) }));
            }
            const e = [top[0] + sx * 1.6 * Math.sin(2.4), top[1] - 27, top[2] + 9.4];
            const tie = ell(add(e, [0, 0.2, 0]), [2.7, 1.5, 2.7], hat, { nu: 14, nv: 8 });
            g.push(lathe(add(e, [0, -6.4, 0]), [[0, 0], [1.5, 0.4], [2.7, 2], [2.5, 4], [1.6, 6], [0, 6.4]], (u, v) => tint(base, hi, 0.3 * v), { nu: 16, soft: 2, wav: (a) => 1 + 0.07 * Math.cos(a * 7) }));
            hang.push({ kind: "hair", g: merge(g), o: top, k: 1.1 }, { kind: "cloth", g: tie, o: top, k: 1.1 });
        }
    }
}
const spow = (x, e) => (x < 0 ? -Math.pow(-x, e) : Math.pow(x, e));

function hats(o, put, hang) {
    const hat = rgb((Buddy.COLORS[o.k] || Buddy.COLORS[0])[0]), deep = dark(hat, 0.55), pale = light(hat, 0.4), plane = (n, d) => { const n0 = unit(n), f0 = unit(sub([0, 0, 1], mul(n0, n0[2]))); return () => Math.acos(clamp(d, -1, 1)); };
    if (o.a === 1) {   // cap: six panels, a button and a curved brim
        const n = [0, 1, -0.14], th = plane(n, 0.2), D = around(n);
        put("cloth", shell(n, th, (phi, s) => 3.1 + 0.9 * Math.sin(Math.PI * Math.min(1, s)) - 0.4 * Math.exp(-Math.pow(Math.sin(phi * 3) / 0.07, 2)) * smooth(s * 6), (u, v) => { const phi = TAU * (u - 0.5); return tint(hat, deep, 0.55 * Math.exp(-Math.pow(Math.sin(phi * 3) / 0.09, 2)) + 0.35 * smooth((v - 0.84) / 0.06)); }, { nu: 96, nv: 18, turn: 0.97 }));
        put("cloth", ell(headPt(unit(n), 4.1), [1.7, 1.1, 1.7], deep, { nu: 12, nv: 8 }));
        const brim = (top) => (u, v) => { const a = (u - 0.5) * 2, phi = a * 78 * D2R, b = headPt(D(phi, th()), 3 - v * 0.4), w = 13.5 * Math.pow(Math.max(0, Math.cos(a * Math.PI / 2)), 0.6) * v, h = unit([b[0] * 0.75, 0, b[2]]); return [b[0] + h[0] * w, b[1] - 0.4 - 0.12 * w - 3.2 * a * a * v + (top ? 0.5 : -0.35) * (1 - Math.pow(v, 8)), b[2] + h[2] * w]; };
        put("cloth", tube((t) => brim(true)(t, 1), [0.5, 0.42], tint(hat, deep, 0.45), { nu: 7, nv: 40, hint: [0, 1, 0] }));
        put("cloth", surf(32, 10, brim(true), (u, v) => tint(hat, deep, 0.15), { round: false, flip: true }));
        put("cloth", surf(32, 10, brim(false), dark(hat, 0.3), { round: false, flip: false }));
    } else if (o.a === 2) {   // beanie: knit ribs, a rolled cuff and a fluffy pom-pom
        const n = [0, 1, -0.2], th = plane(n, 0.1), rib = (phi) => 0.46 * Math.abs(Math.cos(phi * 16));
        put("felt", shell(n, th, (phi, s) => 2.5 + 0.9 * Math.sin(Math.PI * Math.min(1, s * 0.8)) + rib(phi) * smooth(s * 4), (u) => tint(hat, deep, 0.5 * (1 - Math.abs(Math.cos(TAU * (u - 0.5) * 16)))), { nu: 128, nv: 12 }));
        const D = around(n);
        put("felt", surf(128, 10, (u, v) => { const phi = TAU * (u - 0.5), b = TAU * v, a = th() + 0.02 - 0.155 * (0.5 + 0.5 * Math.cos(b)) + 0.09; return headPt(D(phi, a), 3 + 1.35 * Math.sin(b) + rib(phi) * 1.1); }, (u) => tint(tint(hat, deep, 0.15), deep, 0.55 * (1 - Math.abs(Math.cos(TAU * (u - 0.5) * 16)))), { flip: null }));
        const c = headPt(unit([0, 1, -0.12]), 7.2), h = G.bumps(G.spread(64), 0.33, 1);
        put("felt", ell(c, [5, 5, 5], (u, v, q) => tint(dark(pale, 0.7), light(pale, 0.35), h(unit(sub(q, c)))), { nu: 28, nv: 18, warp: (d, q) => mul(q, 0.94 + 0.16 * h(d)) }));
    } else if (o.a === 3) {   // bucket hat
        const F = turned(WORLD, [-4, 0, 0]);
        const st = (v) => (Math.abs(v - 0.68) < 0.02 || Math.abs(v - 0.8) < 0.02 || Math.abs(v - 0.9) < 0.02 ? 0.45 : 0);
        put("cloth", lathe([0, 2.6, -0.6], [[0, 24.4], [8, 24.1], [14, 22.6], [17.6, 19.6], [20.2, 14], [21.9, 8.6], [22.8, 7.2], [25.6, 5], [28.3, 2.8], [30, 1.2], [29.8, 0.4], [28, 1.6], [25, 3.8], [22.4, 6], [21, 8]].reverse(), (u, v) => { const w = 1 - v; return tint(hat, deep, 0.1 + st(w) + (w > 0.68 ? 0.5 : 0)); }, { nu: 48, F, rz: 0.97, soft: 2 }));
        put("cloth", ring([0, 11.4, -0.6], F, 22.3, 0.95, dark(hat, 0.4), { nv: 48, nu: 8, rz: 0.97 }));
    } else if (o.a === 4) {   // headband
        /* Dec 22: the band shows its own color, with a thin light edge, and sits outside thick hair (it was nearly all white,
           and gone under Short and Swoop hair) */
        const n = [0, 1, -0.42], D = around(n), H = HAIR[o.h] || {}, out = H.swoop ? 5.5 : H.fringe ? 4 : H.curls || H.spikes ? 4.4 : !H.th || H.buzz ? 1.4 : 2.6;
        put("cloth", surf(72, 14, (u, v) => { const b = TAU * v, a = Math.acos(0.35) + 0.125 * Math.cos(b); return headPt(D(TAU * (u - 0.5), a), out + 0.95 * Math.sin(b)); }, (u, v) => (Math.abs(Math.cos(TAU * v)) > 0.86 ? light(hat, 0.75) : hat)));
    } else if (o.a === 5) {   // headphones
        put("gloss", tube((t) => { const a = Math.PI * (1 - t); return [Math.cos(a) * 24.6, Math.sin(a) * 25.4 - 1.5, -1.5]; }, [2.5, 1.35], rgb("#28324E"), { nu: 12, nv: 40, hint: (t) => { const a = Math.PI * (1 - t); return [Math.cos(a), Math.sin(a), 0]; } }));
        put("cloth", tube((t) => { const a = Math.PI * (0.72 - 0.44 * t); return [Math.cos(a) * 23.6, Math.sin(a) * 24.2 - 1.5, -1.5]; }, [2.9, 1.2], hat, { nu: 12, nv: 20, hint: (t) => { const a = Math.PI * (0.72 - 0.44 * t); return [Math.cos(a), Math.sin(a), 0]; } }));
        for (const sx of [1, -1]) {
            const F = frameOf([sx, 0.02, 0], [0, 0, 1]), c = [sx * 20.2, -2, -1.2];
            put("cloth", lathe(c, [[0, -1], [6.4, -0.6], [7.6, 0.6], [7.4, 1.9], [6, 2.4]], dark(rgb("#28324E"), 0.8), { F, soft: 3 }));
            put("gloss", lathe(c, [[6, 2], [7, 2.4], [7.1, 4.2], [6.2, 5.6], [4.4, 6.1], [4.2, 5.7], [0, 5.9]], (u, v) => (v > 0.72 ? light(hat, 0.35) : hat), { F, soft: 3 }));
            put("glow", ring(at(c, F, 0, 6, 0), F, 4.3, 0.42, light(hat, 0.5), { nu: 8, nv: 26 }));
        }
    } else if (o.a === 6) {   // crown
        const gold = rgb("#F3B62B"), dk = rgb("#B97A10"), N = 5, top = (a) => 22.6 + 7.6 * Math.pow(Math.abs(Math.cos(a * N / 2)), 1.6), F = turned(WORLD, [-5, 0, 0]);
        put("metal", surf(100, 12, (u, v) => { const a = TAU * (u - 0.5), k = v < 0.5 ? v * 2 : 2 - 2 * v, y = mixN(14.2, top(a), k), out = v < 0.5 ? 0.55 : -0.55, r = 15.6 + 1.9 * k + out * (1 - Math.pow(k, 10)); return at([0, 0, -1], F, r * Math.sin(a), y, r * Math.cos(a)); }, (u, v) => (v < 0.5 ? tint(gold, rgb("#FFE28A"), v * 1.6) : dk), { flip: false }));
        put("metal", ring([0, 14.8, -1], F, 16.1, 1.35, gold, { nv: 48 })); put("felt", ell([0, 15, -1], [15, 7, 15], rgb("#8E1F3D"), { nu: 28, nv: 12 }));
        for (let i = 0; i < N; i++) {
            const a = (TAU * i) / N; put("metal", ell(at([0, 0, -1], F, 17.6 * Math.sin(a), 31, 17.6 * Math.cos(a)), [1.8, 1.8, 1.8], gold, { nu: 12, nv: 9 }));
            const gc = rgb(["#E0344F", "#2F9BE8", "#2FB574", "#8D5CE6", "#2F9BE8"][i]), f = frameOf([0, 1, 0], [Math.sin(a), 0, Math.cos(a)]);
            put("gem", ell(at([0, 0, -1], F, 17.1 * Math.sin(a), 19.4, 17.1 * Math.cos(a)), [1.9, 2.4, 1], gc, { nu: 8, nv: 4, F: f }));
        }
    } else if (o.a === 7) {   // grad cap
        const c = rgb("#232C4A"), F = turned(WORLD, [-7, 0, 0]);
        put("felt", shell([0, 1, -0.12], plane([0, 1, -0.12], 0.34), () => 2.2, c, { nu: 40, nv: 12 }));
        const o1 = at([0, 0, -1], F, 0, HR + 3.6, 0), Fb = turned(F, [0, 45, 0]);
        put("felt", ell(o1, [17.5, 0.95, 17.5], (u, v) => (v > 0.5 ? light(c, 0.06) : dark(c, 0.6)), { nu: 32, nv: 8, F: Fb, e: 0.12, ey: 0.4 }));
        put("cloth", ell(at(o1, F, 0, 1.1, 0), [1.6, 0.9, 1.6], hat, { nu: 12, nv: 8 }));
        const e = at(o1, F, 14.6, 0.9, 11.4);
        put("cloth", tube([at(o1, F, 0, 1.3, 0), at(o1, F, 8, 1.35, 6), e], 0.5, hat, { nu: 6, nv: 8 }));
        hang.push({ kind: "cloth", o: e, k: 2.2, g: merge([tube([e, add(e, [0.5, -5, 0.5])], 0.5, hat, { nu: 6, nv: 4 }), ell(add(e, [0.5, -5.4, 0.5]), [1.3, 1.1, 1.3], deep, { nu: 10, nv: 6 }), lathe(add(e, [0.5, -12.6, 0.5]), [[0, 0], [1.9, 0.1], [1.7, 3], [1, 6.6], [0, 7]], hat, { nu: 14, soft: 2, wav: (a) => 1 + 0.1 * Math.cos(a * 7) })]) });
    }
}
function starPts(r, k, n = 5) { const p = []; for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n, q = i % 2 ? r * k : r; p.push([q * Math.sin(a), q * Math.cos(a)]); } return p; }
/** A closed outline with its corners rounded: every point swept through a small curve. */
function roundPts(pts, k = 0.28, m = 4) { const n = pts.length, o = []; for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], p = [mixN(b[0], a[0], k), mixN(b[1], a[1], k)], q = [mixN(b[0], c[0], k), mixN(b[1], c[1], k)]; for (let j = 0; j <= m; j++) { const t = j / m, s = 1 - t; o.push([s * s * p[0] + 2 * s * t * b[0] + t * t * q[0], s * s * p[1] + 2 * s * t * b[1] + t * t * q[1]]); } } return o; }

function glasses(o, put) {
    if (!o.g) return;
    const ink = rgb("#1D2540"), arms = (c, r = 0.62) => { for (const sx of [1, -1]) put("gloss", tube([onFace(sx * 13.2, -0.6, 2)[0], [sx * 21.6, 0.2, 5], [sx * 22, -0.2, -2], [sx * 21.2, -2.4, -5]], r, c, { nu: 8, nv: 14 })); };
    const spot = (sx) => { const [p, F] = onFace(sx * 7.4, -1.7, 2.4), Z = unit([F[2][0] * 0.55, F[2][1] * 0.4, F[2][2]]); return [p, frameOf([0, 1, 0], Z).map((v, i, A) => v)]; };
    const rim = (sx, pts, r, c, kind = "gloss") => { const [p, F] = spot(sx), f = G.curve([...pts, pts[0]].map(([x, y]) => at(p, F, x, y, 0))); put(kind, tube(f, r, c, { nu: 8, nv: 40, loop: true, hint: F[2] })); return [p, F]; };
    const circle = (r, k = 1) => Array.from({ length: 20 }, (_, i) => { const a = (TAU * i) / 20; return [r * spow(Math.sin(a), k), r * spow(Math.cos(a), k)]; });
    const bridge = (c, r = 0.65) => put("gloss", tube([onFace(-3.1, -0.9, 2.6)[0], onFace(0, 0, 3)[0], onFace(3.1, -0.9, 2.6)[0]], r, c, { nu: 8, nv: 8 }));
    if (o.g === 1) { const sq = circle(1, 0.7).map(([x, y]) => [x * 5.7, y * 4.5 - (y < 0 ? 0 : 0.2)]); for (const sx of [1, -1]) { const [p, F] = rim(sx, sq, 0.75, ink); put("lens", plate(p, F, sq, 0.7, (u, v, q) => tint(rgb("#0D1226"), rgb("#3C5590"), smooth((p[1] + 5 - q[1]) / 9) * 0.8), { bevel: 0.2 })); } bridge(ink, 0.9); arms(ink, 0.8); }
    else if (o.g === 2) { const c = circle(5.4); for (const sx of [1, -1]) { const [p, F] = rim(sx, c, 0.55, rgb("#C9962C"), "metal"); put("glass", plate(p, F, c, 0.3, rgb("#EAF5FF"))); } bridge(rgb("#C9962C"), 0.5); arms(rgb("#C9962C"), 0.45); }
    else if (o.g === 3) {
        const band = (lift, y0, y1) => (u, v) => { const lx = (u - 0.5) * 2, a = lx * 74 * D2R, h = 1 - 0.28 * Math.pow(Math.abs(lx), 3), y = mixN(y0 * h, y1 * h, v) - 1.4, d = unit([Math.sin(a), y / HR, Math.cos(a)]); return headPt(d, lift); };
        put("visor", surf(36, 8, band(3.4, -5.2, 5.4), (u, v) => tint(rgb("#2B6DE0"), rgb("#6FE9FF"), v), { round: false, flip: false }));
        const edge = (v) => tube((t) => band(3.4, -5.2, 5.4)(t, v), 0.7, ink, { nu: 8, nv: 36 }); put("gloss", edge(0)); put("gloss", edge(1));
        for (const sx of [1, -1]) put("gloss", tube([band(3.4, -5.2, 5.4)(sx > 0 ? 1 : 0, 0), band(3.4, -5.2, 5.4)(sx > 0 ? 1 : 0, 1)], 0.8, ink, { nu: 8, nv: 6 })); arms(ink, 1);
    } else if (o.g === 4) { const s = roundPts(starPts(7, 0.52), 0.2); for (const sx of [1, -1]) { const [p, F] = spot(sx); put("gloss", plate(p, F, s, 1.7, rgb("#F5B52E"), { bevel: 0.16 })); put("lens", plate(at(p, F, 0, 0, 0.55), F, s.map(([x, y]) => [x * 0.72, y * 0.72]), 1.2, (u, v, q) => tint(rgb("#A84A14"), rgb("#FFE08A"), smooth((q[1] - p[1] + 4) / 8)), { bevel: 0.15 })); } bridge(rgb("#F5B52E"), 0.8); arms(rgb("#F5B52E"), 0.75); }
    else if (o.g === 5) {
        const c = circle(5.6); for (const sx of [1, -1]) { const [p, F] = spot(sx); put("gloss", place(lathe([0, 0, 0], [[4.6, 1.3], [5.4, 2.1], [6.5, 1.5], [6.9, -0.6], [6.7, -3]].reverse(), rgb("#6B4A32"), { soft: 3, nu: 28 }), p, [F[0], F[2], mul(F[1], -1)])); put("metal", ring(at(p, F, 0, 0, 1.4), [F[0], F[2], mul(F[1], -1)], 5.2, 0.6, rgb("#D9A53A"), { nv: 30, nu: 8 })); put("glass", plate(at(p, F, 0, 0, 1.2), F, c, 0.6, rgb("#A9E4F5"))); }
        bridge(rgb("#6B4A32"), 1.1);
        const D = around([0, 1, 0]); put("cloth", surf(64, 8, (u, v) => { const b = TAU * v; return headPt(D(mixN(52, 308, u) * D2R, Math.PI / 2 + 0.06 + 0.085 * Math.cos(b)), 1.2 + 0.7 * Math.sin(b)); }, dark(rgb("#4A3626"), 0.8), { round: false, flip: null }));
    }
}
export { starPts, roundPts, hairShapes, hats, glasses, shirtArt, shoeShape, backItem };   // the pieces by themselves too: the Wardrobe's racks (js/wardRacks.js)

/* ==========================================
   The body, clothes and putting it together (this part needs three.js, handed in as T).
========================================== */
/** What each kind of surface is like: skin is soft, cloth is matte, shoes and frames shine, metal reflects. */
export const KINDS = {
    skin: { roughness: 0.62, rim: 0.34, rimC: "#FFD9C0" }, hair: { roughness: 0.46, rim: 0.4 }, cloth: { roughness: 0.82, rim: 0.3 }, felt: { roughness: 1, rim: 0.42 },
    gloss: { roughness: 0.28, rim: 0.2 }, metal: { roughness: 0.3, metalness: 0.55, rim: 0.35, env: 2.4 }, gem: { roughness: 0.08, metalness: 0.1, rim: 0.7, env: 1.6, flat: true, emit: 0.18 },
    glow: { basic: true }, glass: { roughness: 0.05, clear: 0.26, rim: 0.7, env: 1.6 }, visor: { roughness: 0.08, clear: 0.62, rim: 0.6, env: 1.5 }, lens: { roughness: 0.08, rim: 0.25, env: 1.4 },
};
export function makeMats(T) {
    const mats = {};
    return (kind, extra = {}) => {
        const key = kind + JSON.stringify(Object.assign({}, extra, { map: extra.map ? extra.map.uuid : "" }));
        if (mats[key]) return mats[key];
        const k = KINDS[kind] || KINDS.cloth, side = extra.two ? { side: T.DoubleSide } : {}, map = extra.map ? { map: extra.map } : {};
        let m;
        if (k.basic) m = new T.MeshBasicMaterial(Object.assign({ vertexColors: true, toneMapped: false }, side, map));
        else {
            m = new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: k.roughness, metalness: k.metalness || 0, envMapIntensity: k.env || 1 }, side, map));
            if (k.clear) { m.transparent = true; m.opacity = k.clear; m.depthWrite = false; }
            const rc = new T.Color(k.rimC || "#CFE4FF");
            m.onBeforeCompile = (s) => {   // light round the edges, stronger from above: what makes a game character pop off the page
                s.uniforms.uRim = { value: k.rim }; s.uniforms.uRimC = { value: rc }; s.uniforms.uEmit = { value: k.emit || 0 };
                s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uRim;uniform vec3 uRimC;uniform float uEmit;")
                    .replace("#include <opaque_fragment>", "float rf=pow(1.0-saturate(dot(normalize(vViewPosition),normal)),2.6);\noutgoingLight+=uRimC*(0.35+0.65*diffuseColor.rgb)*rf*uRim*(0.55+0.45*normal.y)+diffuseColor.rgb*uEmit;\n#include <opaque_fragment>");
            };
            m.customProgramCacheKey = () => "kid";
        }
        if (extra.decal) { m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
        m.userData.kind = kind; m.userData.two = !!extra.two;
        return (mats[key] = m);
    };
}
/** Shapes and pictures kept for the next look (the least used go first). */
export function makeCache(max = 90) {
    const m = new Map();
    return {
        get(k, make, drop) { let e = m.get(k); if (e) m.delete(k); else { e = { v: make(), drop }; } m.set(k, e); return e.v; },
        /** Drop the oldest past the limit. Call only when no character being shown could still use them. */
        trim(keep = max) { while (m.size > keep) { const k = m.keys().next().value, e = m.get(k); m.delete(k); e.drop && e.drop(e.v); } },
        clear() { this.trim(0); }, get size() { return m.size; },
    };
}
/** A finished shape as a three.js geometry. */
export function geo(T, g) {
    const b = new T.BufferGeometry();
    b.setAttribute("position", new T.BufferAttribute(g.p, 3)); b.setAttribute("normal", new T.BufferAttribute(g.n, 3)); b.setAttribute("color", new T.BufferAttribute(g.c, 3)); b.setAttribute("uv", new T.BufferAttribute(g.t, 2));
    b.setIndex(new T.BufferAttribute(g.i, 1)); return b;
}
export const setFrame = (obj, o, F, k = 1) => { obj.matrix.set(F[0][0] * k, F[1][0] * k, F[2][0] * k, o[0], F[0][1] * k, F[1][1] * k, F[2][1] * k, o[1], F[0][2] * k, F[1][2] * k, F[2][2] * k, o[2], 0, 0, 0, 1); obj.matrixWorldNeedsUpdate = true; };

/** A tube that bends every frame: rows of rings, their colors fixed, their places worked out by ring(i). */
class Bendy {
    constructor(T, mat, nu, rows, color) {
        this.nu = nu = G.points(nu, nu >= 90 ? 48 : 8); this.rows = rows; const W = nu + 1, n = W * rows;
        this.p = new Float32Array(n * 3); this.nr = new Float32Array(n * 3); const c = new Float32Array(n * 3), t = new Float32Array(n * 2), ix = [];
        this.sin = []; this.cos = [];
        for (let i = 0; i < W; i++) { const a = TAU * (i / nu - 0.5); this.sin.push(Math.sin(a)); this.cos.push(Math.cos(a)); }
        for (let j = 0; j < rows; j++) for (let i = 0; i < W; i++) { const k = j * W + i, q = color(i / nu, j); c[k * 3] = q[0]; c[k * 3 + 1] = q[1]; c[k * 3 + 2] = q[2]; t[k * 2] = i / nu; t[k * 2 + 1] = j / (rows - 1); if (j < rows - 1 && i < nu) { const a = k, b = k + 1, d = k + W, e = d + 1; ix.push(a, b, d, b, e, d); } }
        const g = (this.g = new T.BufferGeometry()); this.pa = new T.BufferAttribute(this.p, 3); this.na = new T.BufferAttribute(this.nr, 3);
        g.setAttribute("position", this.pa); g.setAttribute("normal", this.na); g.setAttribute("color", new T.BufferAttribute(c, 3)); g.setAttribute("uv", new T.BufferAttribute(t, 2)); g.setIndex(ix);
        this.mesh = new T.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
    }
    /** ringAt(j) -> { c, X, Z, w, d, e, f } : center, side and front axes, half widths, squareness, extra(i) -> how much further out. Rows go from the bottom up. */
    /** fix(p, k, j): optional, nudges point k (row j) before the shading is worked out, so a layer can stay inside or outside another. */
    set(ringAt, fix) {
        const { nu, rows, p, nr, sin, cos } = this, W = nu + 1;
        for (let j = 0; j < rows; j++) {
            const r = ringAt(j), e = r.e || 1;
            for (let i = 0; i < W; i++) {
                let s = sin[i], c = cos[i]; if (e !== 1) { s = spow(s, e); c = spow(c, e); }
                const f = r.f ? r.f(i / nu) : 1, x = s * r.w * f, z = c * r.d * f, k = (j * W + i) * 3;
                p[k] = r.c[0] + r.X[0] * x + r.Z[0] * z; p[k + 1] = r.c[1] + r.X[1] * x + r.Z[1] * z; p[k + 2] = r.c[2] + r.X[2] * x + r.Z[2] * z;
                if (fix) fix(p, k, j);
            }
        }
        for (let j = 0; j < rows; j++) for (let i = 0; i < W; i++) {
            const k = (j * W + i) * 3, l = (j * W + (i > 0 ? i - 1 : nu - 1)) * 3, r = (j * W + (i < nu ? i + 1 : 1)) * 3, d = j > 0 ? k - W * 3 : k, u = j < rows - 1 ? k + W * 3 : k;
            const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[u] - p[d], by = p[u + 1] - p[d + 1], bz = p[u + 2] - p[d + 2];
            let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const m = Math.hypot(x, y, z) || 1; nr[k] = x / m; nr[k + 1] = y / m; nr[k + 2] = z / m;
        }
        this.pa.needsUpdate = this.na.needsUpdate = true;
    }
}

/* ---------- the shirt's picture: prints, seams and pockets, wrapped round the torso ---------- */
const css = (hex, k = 1, to = 0) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(clamp(k <= 1 ? v * k + 255 * to * (1 - k) : v + (255 - v) * (k - 1), 0, 255)); return "rgb(" + f(n >> 16) + "," + f((n >> 8) & 255) + "," + f(n & 255) + ")"; };
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
function texture(T, c) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
const INKS = (i) => (i === 9 ? "#1B2238" : "#FBFCFF");
/** x: round the body (0 the back, 512 the front), y: 0 the collar, 512 the hem. */
function shirtArt(o) {
    const c = canvas(1024, 512), g = c.getContext("2d"), hex = (Buddy.COLORS[o.u] || Buddy.COLORS[0])[0], sk = Buddy.SKINS[o.s] || Buddy.SKINS[0];
    g.fillStyle = hex; g.fillRect(0, 0, 1024, 512);
    const deep = css(hex, 0.62), seam = css(hex, 0.74), pale = css(hex, 1.55), F = 512, both = (f) => { for (const s of [1, -1]) { g.save(); g.translate(F, 0); g.scale(s, 1); f(); g.restore(); } };
    g.lineCap = "round"; g.lineJoin = "round";
    // soft folds, so cloth reads as cloth
    for (let i = 0; i < 9; i++) { const x = 60 + i * 113 + (i % 3) * 21, a = g.createRadialGradient(x, 440, 4, x, 440, 70); a.addColorStop(0, "rgba(0,0,0,.10)"); a.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = a; g.save(); g.translate(x, 400); g.scale(0.35, 1.5); g.translate(-x, -440); g.fillRect(x - 80, 340, 160, 200); g.restore(); }
    const word = (t, x, y, size, back) => { g.save(); g.translate(x, y); g.font = "800 " + size + "px 'Bricolage Grotesque','Arial Black',Arial,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; if (back) g.scale(1, 1); g.lineWidth = size * 0.1; g.strokeStyle = deep; g.strokeText(t, 0, 0); g.fillStyle = INKS(o.u); g.fillText(t, 0, 0); g.restore(); };
    if (o.t === 0) { g.strokeStyle = seam; g.lineWidth = 3; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(0, 470); g.lineTo(1024, 470); g.stroke(); g.setLineDash([]); }
    if (o.t === 1) {   // hoodie: a big front pocket, cuffs of ribbing at the hem
        both(() => { g.beginPath(); g.moveTo(0, 292); g.lineTo(76, 292); g.quadraticCurveTo(96, 340, 126, 372); g.lineTo(126, 446); g.lineTo(0, 446); g.closePath(); g.fillStyle = css(hex, 0.9); g.fill(); g.strokeStyle = deep; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 292); g.lineTo(76, 292); g.quadraticCurveTo(96, 340, 126, 372); g.lineTo(126, 446); g.lineTo(0, 446); g.stroke(); g.lineWidth = 9; g.strokeStyle = css(hex, 0.48); g.beginPath(); g.moveTo(80, 300); g.quadraticCurveTo(98, 342, 124, 370); g.stroke(); });
        g.fillStyle = css(hex, 0.86); g.fillRect(0, 462, 1024, 50); g.strokeStyle = css(hex, 0.68); g.lineWidth = 4; for (let x = 0; x < 1024; x += 14) { g.beginPath(); g.moveTo(x, 466); g.lineTo(x, 512); g.stroke(); }
    }
    if (o.t === 2) {   // tank: skin above, with two straps
        g.fillStyle = sk; g.beginPath(); g.rect(0, 0, 1024, 118); g.fill();
        g.fillStyle = hex; g.beginPath(); g.moveTo(0, 150); g.lineTo(0, 92); g.lineTo(60, 60); g.lineTo(72, 0); g.lineTo(150, 0); g.quadraticCurveTo(168, 100, 256, 178); g.lineTo(256, 512); g.lineTo(0, 512); g.fill();
        g.beginPath(); g.moveTo(1024, 150); g.lineTo(1024, 92); g.lineTo(964, 60); g.lineTo(952, 0); g.lineTo(874, 0); g.quadraticCurveTo(856, 100, 768, 178); g.lineTo(768, 512); g.lineTo(1024, 512); g.fill();
        both(() => { g.fillStyle = sk; g.beginPath(); g.rect(0, 0, 262, 190); g.fill(); g.fillStyle = hex; g.beginPath(); g.moveTo(0, 118); g.quadraticCurveTo(58, 112, 74, 0); g.lineTo(150, 0); g.quadraticCurveTo(168, 110, 262, 182); g.lineTo(262, 512); g.lineTo(0, 512); g.closePath(); g.fill(); g.strokeStyle = deep; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 118); g.quadraticCurveTo(58, 112, 74, 0); g.moveTo(150, 0); g.quadraticCurveTo(168, 110, 262, 182); g.stroke(); });
    }
    if (o.t === 3) {   // jersey: a big number front and back, with side stripes
        const w = INKS(o.u); for (const x of [256, 768]) { g.fillStyle = w; g.fillRect(x - 22, 0, 44, 512); g.fillStyle = css(hex, 0.7); g.fillRect(x - 8, 0, 16, 512); }
        g.fillStyle = w; g.fillRect(0, 478, 1024, 10); word("7", F, 262, 200); word("7", 0, 240, 230); word("7", 1024, 240, 230);
    }
    if (o.t === 4) {   // jacket: a zipper over a white tee, pockets and a chest stripe
        g.fillStyle = "#F4F7FB"; g.beginPath(); g.moveTo(F - 66, 0); g.lineTo(F + 66, 0); g.lineTo(F, 176); g.fill();
        both(() => { g.strokeStyle = deep; g.lineWidth = 7; g.beginPath(); g.moveTo(66, 0); g.lineTo(0, 176); g.stroke(); g.fillStyle = css(hex, 0.8); g.beginPath(); g.moveTo(66, 0); g.lineTo(126, 0); g.lineTo(60, 140); g.lineTo(0, 178); g.fill(); g.strokeStyle = deep; g.lineWidth = 8; g.beginPath(); g.moveTo(82, 384); g.lineTo(148, 330); g.stroke(); });
        g.strokeStyle = "#D7DEEA"; g.lineWidth = 9; g.beginPath(); g.moveTo(F, 180); g.lineTo(F, 512); g.stroke(); g.strokeStyle = "#7F8BA3"; g.lineWidth = 9; g.setLineDash([4, 7]); g.lineCap = "butt"; g.beginPath(); g.moveTo(F, 180); g.lineTo(F, 512); g.stroke(); g.setLineDash([]);
        g.fillStyle = css(hex, 0.8); g.fillRect(0, 468, 1024, 44); g.fillStyle = pale; g.fillRect(0, 226, F - 60, 14); g.fillRect(F + 60, 226, 1024, 14);
    }
    if (o.t === 5) word("π", F, 238, 230);
    return c;
}

const LEGLEN = { 0: 1.86, 1: 0.62, 2: 1.84, 4: 0.86 };
/**
 * Build a student. o: the parsed look (js/buddy.js parse). mat: from makeMats. extra: { hd, hn } Store extras to wear.
 * Returns { root, pose(P, t, lag), blink..., dispose() }.
 */
export function makeKid(T, mat, look, { hold = false, cache = makeCache() } = {}) {
    const o = typeof look === "string" ? Buddy.parse(look) : look, root = new T.Group(), own = [], tick = [];
    root.matrixAutoUpdate = true;
    const skin = rgb(Buddy.SKINS[o.s] || Buddy.SKINS[0]), shirt = rgb((Buddy.COLORS[o.u] || Buddy.COLORS[0])[0]), pants = rgb((Buddy.COLORS[o.v] || Buddy.COLORS[0])[0]), shoe = rgb((Buddy.COLORS[o.w] || Buddy.COLORS[0])[0]);
    const mesh = (g, m, parent, shadow = true) => { const b = geo(T, g), x = new T.Mesh(b, m); own.push(b); x.castShadow = shadow; x.receiveShadow = shadow; x.frustumCulled = false; parent.add(x); return x; };
    const part = (b) => { const g = new T.Group(); g.matrixAutoUpdate = false; g.userData.b = b; root.add(g); return g; };   // b: the joint it follows (js/crowd3d.js)
    const tag = (x, d) => Object.assign(x.userData, d);
    /** A piece of the outfit, kept between looks: only what changed is worked out again. key: everything it depends on. */
    const slot = (key, parent, make) => {
        const it = cache.get(key, () => { const by = {}, hang = []; make((k, g) => { (by[k] = by[k] || []).push(g); }, hang); return { geos: Object.keys(by).map((k) => [k, geo(T, merge(by[k]))]), hang: hang.map((h) => ({ kind: h.kind, o: h.o, k: h.k, geo: geo(T, place(h.g, mul(h.o, -1))) })) }; }, (v) => { v.geos.forEach((x) => x[1].dispose()); v.hang.forEach((x) => x.geo.dispose()); });
        const show = (b, k, to) => { const x = new T.Mesh(b, mat(k)), solid = !KINDS[k].clear && !KINDS[k].basic; x.castShadow = x.receiveShadow = solid; x.frustumCulled = false; if (KINDS[k].clear) x.renderOrder = 5; to.add(x); return x; };
        it.geos.forEach(([k, b]) => show(b, k, parent));
        return it.hang.map((h) => { const g = new T.Group(); g.matrixAutoUpdate = false; g.userData.hang = { o: h.o, k: h.k }; parent.add(g); show(h.geo, h.kind, g); return { g, h }; });
    };

    /* the head */
    const head = part("head"), noEars = HAIR[o.h] && HAIR[o.h].noEars ? 1 : 0, lineK = HAT_LINE[o.a] ? o.a : 0;
    slot("skin" + o.s + noEars, head, (put) => headSkin(o, put));
    const hangs = [...slot(["hair", o.h, o.c, lineK, o.s, o.k].join(), head, (put, hang) => hairShapes(o, put, hang)), ...slot("hat" + o.a + "," + o.k + (o.a === 4 ? "," + o.h : ""), head, (put, hang) => hats(o, put, hang))];
    slot("glasses" + o.g, head, (put) => glasses(o, put));
    const browC = HAIR[o.h] ? tint(rgb((Buddy.HAIR_COLORS[o.c] || Buddy.HAIR_COLORS[0])[0]), inkL, 0.25) : dark(skin, 0.3);
    // brows
    const brows = [1, -1].map((sx) => { const g = new T.Group(); g.matrixAutoUpdate = false; head.add(g); mesh(tube([[-3, -0.35, -0.25], [-1.1, 0.5, 0.1], [1.2, 0.5, 0.1], [3, -0.35, -0.25]], (t) => { const k = 0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.76 * t)); return [0.42 * k + 0.1, 0.82 * k]; }, browC, { nu: 8, nv: 12, hint: [0, 1, 0] }), mat("hair"), g, false); return { sx, g }; });
    // eyes and mouth: pictures on small curved patches just off the skin
    const face = [];
    const patch = (cx, cy, half, m) => { const x = mesh(surf(14, 14, (u, v) => onFace(cx + (u - 0.5) * 2 * half, cy + (v - 0.5) * 2 * half, 0.13)[0], [1, 1, 1], { round: false, flip: false }), m, head, false); x.receiveShadow = true; x.renderOrder = 2; return x; };
    const art = (key, half, draw) => cache.get("art" + key, () => { const c = canvas(256, 256), g = c.getContext("2d"); g.translate(128, 128); g.scale(128 / half, 128 / half); draw(g); return texture(T, c); }, (t) => t.dispose());
    const eyeMat = [1, -1].map(() => { const m = new T.MeshStandardMaterial({ roughness: 0.22, envMapIntensity: 1.1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); own.push(m); return m; });
    const mouthMat = new T.MeshStandardMaterial({ roughness: 0.6, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); own.push(mouthMat);
    [1, -1].forEach((sx, i) => { const x = patch(sx * 7.5, -1.9, 6.6, eyeMat[i]); tag(x, { face: i + 1 }); face.push(x); }); tag(patch(0, -9.6, 5.4, mouthMat), { face: 3 });
    const eyeTex = (type, open, sx) => { const q = open > 0.8 ? 1 : open > 0.45 ? 0.62 : open > 0.2 ? 0.34 : 0; return art("e" + type + q + sx, 6.6, (g) => eyeArt(g, type, q, sx)); };

    /* the torso, hips and neck */
    const tex = cache.get(["shirt", o.t, o.u, o.t === 2 ? o.s : ""].join(), () => texture(T, shirtArt(o)), (t) => t.dispose());
    const bare = o.t === 2, long = o.t === 1 || o.t === 4, bulk = o.t === 1 ? 1.07 : o.t === 4 ? 1.05 : 1, white = [1, 1, 1];
    // [along the back (0 hips, 1 shoulders), half width, half depth, how far forward]
    const TOR = [[-0.2, 8.6, 6.4], [-0.255, 9.4, 7], [-0.262, 10.4, 8.05], [-0.23, 10.7, 8.3], [-0.1, 10.45, 8.05], [0.08, 9.75, 7.6, 0.2], [0.26, 9.4, 7.45, 0.3], [0.44, 9.5, 7.45, 0.35], [0.6, 9.85, 7.4, 0.3], [0.74, 10.2, 7.1, 0.1], [0.86, 10.15, 6.6], [0.95, 9.2, 5.9], [1.02, 7.6, 5.2], [1.08, 5.9, 4.7], [1.13, 4.7, 4.3], [1.15, 4.2, 4], [1.12, 3.6, 3.5]];
    const vOf = TOR.map((r) => 1 - clamp((r[0] + 0.262) / 1.41, 0, 1));
    const torso = new Bendy(T, mat("cloth", { map: tex }), 40, TOR.length, () => white); own.push(torso.g); root.add(torso.mesh); tag(torso.mesh, { shirt: tex, rows: TOR.map((r) => r[0]), limb: "body" });
    { const uv = torso.g.getAttribute("uv"); for (let j = 0; j < TOR.length; j++) for (let i = 0, n = torso.nu; i <= n; i++) uv.setXY(j * (n + 1) + i, i / n, 1 - vOf[j]); }
    const hipsC = o.b === 3 ? null : pants, HIP = [[-8.6, 0.1, 0.1], [-8.2, 4.6, 3.8], [-7, 7.6, 6.2], [-4.6, 9.3, 7.4], [-1, 9.5, 7.5], [3, 8.8, 7]];
    const hips = hipsC && new Bendy(T, mat("cloth"), 28, HIP.length, () => pants); if (hips) { own.push(hips.g); root.add(hips.mesh); tag(hips.mesh, { b: "pelvis" }); }
    const chest = part("chest");
    slot(["chest", o.t, o.u, o.s].join(), chest, (put) => { const cb = { put };
    cb.put("skin", lathe([0, 1.5, 0], [[3.7, -2], [3.6, 2], [3.8, 6]], dark(skin, 0.86), { nu: 18 }));
    if (!bare && o.t !== 4) { if (o.t !== 1) cb.put("cloth", ring([0, 3.1, 0], turned(WORLD, [4, 0, 0]), 4.55, 0.95, o.t === 3 ? rgb(INKS(o.u)) : dark(shirt, 0.62), { nv: 30, nu: 8, rz: 0.95 })); }
    if (o.t === 1) {   // the hood, resting on the shoulders, and its strings
        cb.put("cloth", surf(48, 14, (u, v) => { const a = TAU * (u - 0.5), b = TAU * v, bk = 0.5 - 0.5 * Math.cos(a), R = 6.6 + 1.6 * bk, r = 1.85 + 2.3 * bk; return [(R + r * Math.cos(b)) * Math.sin(a) * 1.08, 1.6 + 2.6 * bk + r * 0.92 * Math.sin(b) - 1.6 * (1 - bk), (R * 0.86 + r * Math.cos(b)) * Math.cos(a) + 0.5 - 1.2 * bk]; }, (u, v) => tint(shirt, dark(shirt, 0.45), 0.5 + 0.5 * Math.cos(TAU * v + Math.PI)), {}));
        for (const sx of [1, -1]) { cb.put("cloth", tube([[sx * 2.2, 0.4, 8.2], [sx * 2.7, -2.4, 8.9], [sx * 2.5, -6.6, 8.75]], 0.42, light(shirt, 0.75), { nu: 7, nv: 10 })); cb.put("metal", ell([sx * 2.5, -7, 8.75], [0.55, 0.9, 0.55], rgb("#DCE4F0"), { nu: 8, nv: 6 })); }
    }
    if (o.t === 4) {   // the jacket's stand-up collar
        cb.put("cloth", surf(44, 8, (u, v) => { const a = mixN(0.42, TAU - 0.42, u), k = v < 0.5 ? v * 2 : 2 - 2 * v, w = v < 0.5 ? 0.55 : -0.35, r = 5.4 + 0.9 * k + w, lo = 0.7 - 2.2 * Math.pow(Math.max(0, Math.cos(a)), 2); return [r * 1.06 * Math.sin(a), lo + 4.4 * k, r * Math.cos(a) + 0.2]; }, (u, v) => dark(shirt, v < 0.5 ? 0.8 : 0.5), { round: false, flip: null }));
        cb.put("metal", ell([0, -7.9, 8], [0.7, 1.2, 0.5], rgb("#E4EAF4"), { nu: 8, nv: 6 }));
    }

    });

    /* arms and hands */
    const ARM0 = [[2.4, 1], [2.2, 1.9], [2.02, 2.36], [1.86, 2.5], [1.6, 2.85], [1.3, 3.1], [1, 3.05], [0.7, 3.2], [0.35, 3.45], [0.05, 3.7], [-0.12, 3.6], [-0.3, 2.6], [-0.38, 0.1]], ARM = bare ? ARM0 : long ? ARM0.slice(0, 6) : ARM0.slice(0, 9);
    const trim = o.t === 3 ? rgb(INKS(o.u)) : null;
    const SLV = bare ? null : long
        ? [[1.7, 2.6, 0.5], [1.86, 2.9, 0.5], [1.89, 3.35, 0.74], [1.84, 3.7, 0.74], [1.68, 3.75, 0.74], [1.64, 3.55, 0.6], [1.6, 4.05, 1], [1.4, 4.35, 1], [1.12, 4.3, 1], [1, 4.05, 1], [0.86, 4.25, 1], [0.6, 4.4, 1], [0.3, 4.6, 1], [0.05, 4.5, 1], [-0.1, 4, 1], [-0.24, 3.1, 1], [-0.34, 1.8, 1], [-0.4, 0.1, 1]]
        : [[0.38, 3.6, 0.45], [0.56, 4.1, 0.5], [0.6, 4.75, 0.8], [0.57, 5, 0.8], [0.5, 5, 0.8], [0.46, 4.95, 1], [0.34, 4.95, 1], [0.16, 4.9, 1], [0.04, 4.6, 1], [-0.1, 4, 1], [-0.24, 3.1, 1], [-0.34, 1.8, 1], [-0.4, 0.1, 1]];
    const arms = ["l", "r"].map((s) => {
        const sx = s === "l" ? 1 : -1, a = new Bendy(T, mat("skin"), 18, ARM.length, () => skin); own.push(a.g); root.add(a.mesh); tag(a.mesh, { limb: s + "Arm", rows: ARM.map((r) => r[0]) });
        const sl = SLV && new Bendy(T, mat("cloth"), 24, SLV.length, (u, j) => (trim && j >= 2 && j <= 5 ? trim : dark(shirt, SLV[j][2]))); if (sl) { own.push(sl.g); root.add(sl.mesh); tag(sl.mesh, { limb: s + "Arm", rows: SLV.map((r) => r[0]) }); }
        const h = part(s + "Fore"); slot("hand" + sx + "," + o.s, h, (put) => handShape(sx, skin, put));
        return { s, sx, a, sl, h };
    });

    /* legs, bottoms and shoes */
    const LEG = [[2.02, 2.9], [1.8, 2.95], [1.5, 3.5], [1.2, 3.75], [1, 3.8], [0.75, 4.1], [0.4, 4.7], [0.1, 5]];
    const end = LEGLEN[o.b], cuffC = dark(pants, 0.62), PNT = o.b === 3 ? null
        : o.f === 2 && (o.b === 0 || o.b === 2) ? [[1.68, 3, 0.5], [1.6, 3.7, 1], [1.5, 4.5, 1], [1.4, 4.75, 1], [1.2, 4.75, 1], [1, 4.75, 1], [0.8, 4.95, 1], [0.5, 5.2, 1], [0.15, 5.05, 1], [-0.05, 4.7, 1]]   // tucked into boots
        : o.b === 0 ? [[1.7, 4.2, 0.35], [1.9, 4.5, 0.35], [1.93, 4.95, 0.7], [1.9, 5.4, 0.7], [1.76, 5.4, 0.7], [1.72, 5.05, 0.5], [1.68, 4.95, 1], [1.6, 5, 1], [1.4, 4.65, 1], [1.15, 4.7, 1], [1, 4.75, 1], [0.8, 4.95, 1], [0.5, 5.2, 1], [0.15, 5.05, 1], [-0.05, 4.7, 1]]
        : o.b === 2 ? [[1.7, 3, 0.4], [1.86, 3.2, 0.4], [1.88, 3.55, 0.7], [1.8, 3.75, 0.7], [1.7, 3.7, 0.7], [1.66, 4, 0.8], [1.58, 4.75, 1], [1.4, 5, 1], [1.15, 4.95, 1], [1, 4.85, 1], [0.8, 5.05, 1], [0.5, 5.2, 1], [0.15, 5.05, 1], [-0.05, 4.7, 1]]
        : [[end - 0.2, 4.6, 0.4], [end - 0.02, 5.2, 0.4], [end, 5.75, 0.72], [end - 0.03, 6, 0.72], [end - 0.1, 5.95, 0.72], [end - 0.12, 5.9, 1], [end - 0.25, 5.8, 1], [0.32, 5.5, 1], [0.15, 5.2, 1], [-0.05, 4.7, 1]];
    const pcol = (u, j) => { const k = PNT[j][2]; if (o.b === 2 && k === 1 && Math.abs(Math.abs(u - 0.5) - 0.25) < 0.045) return rgb("#F6F8FB"); if (o.b === 0 && k === 1 && Math.abs(Math.abs(u - 0.5) - 0.25) < 0.02) return dark(pants, 0.68); return k === 0.7 && o.b === 0 ? light(pants, 0.22) : dark(pants, k); };
    const legs = ["l", "r"].map((s) => {
        const sx = s === "l" ? 1 : -1, showLeg = o.b === 1 || o.b === 3 || o.b === 4, a = showLeg ? new Bendy(T, mat("skin"), 18, LEG.length, () => skin) : null; if (a) { own.push(a.g); root.add(a.mesh); tag(a.mesh, { limb: s + "Leg", rows: LEG.map((r) => r[0]) }); }
        const pn = PNT && new Bendy(T, mat("cloth"), 40, PNT.length, pcol); if (pn) { own.push(pn.g); root.add(pn.mesh); tag(pn.mesh, { limb: s + "Leg", rows: PNT.map((r) => r[0]) }); }
        const sockOn = showLeg && o.f !== 3, SOCK = [[1.98, 3.28], [1.78, 3.52], [1.52, 4.05], [1.28, 4.38], [1.14, 4.62]], cuff = dark(pants, 0.55);
        const sock = sockOn ? new Bendy(T, mat("cloth"), 14, SOCK.length, (u, j) => (j >= SOCK.length - 2 ? cuff : rgb("#F7F8FB"))) : null; if (sock) { own.push(sock.g); root.add(sock.mesh); tag(sock.mesh, { limb: s + "Leg", rows: SOCK.map((r) => r[0]) }); }
        const f = part(s + "Foot"), flames = o.f === 4; slot(["shoe", sx, o.f, o.w, o.f === 3 ? o.s : ""].join(), f, (put) => shoeShape(o, sx, shoe, skin, put));
        const fl = flames ? [new T.Group()] : []; if (fl.length) { fl[0].matrixAutoUpdate = false; fl[0].userData.fire = { on: s + "Foot", sx }; f.add(fl[0]); mesh(flameShape(2.4, 9), mat("glow"), fl[0], false); }
        let pocket = null; if (o.b === 4) { pocket = part(s + "Thigh"); mesh(merge([ell([sx * 5.8, -7, 0.4], [1.2, 3.1, 3.2], dark(pants, 0.82), { nu: 16, nv: 12, e: 0.5 }), ell([sx * 6, -4.7, 0.4], [1.35, 0.95, 3.5], dark(pants, 0.66), { nu: 14, nv: 8, e: 0.5 })]), mat("cloth"), pocket); }
        return { s, sx, a, pn, sock, sockRows: SOCK, f, fl, pocket };
    });
    const SK = [[-0.62, 12.4], [-1.02, 14.6], [-1.06, 15.4], [-1.03, 15.9], [-0.94, 15.6], [-0.7, 14.4], [-0.4, 12.4], [-0.1, 10.6], [0.18, 9.4]];
    const skirt = o.b === 3 ? new Bendy(T, mat("cloth"), 96, SK.length, (u, j) => dark(pants, (j < 2 ? 0.35 : 1) * (0.62 + 0.38 * Math.pow(0.5 + 0.5 * Math.cos(TAU * u * 16), 0.6)))) : null; if (skirt) { own.push(skirt.g); root.add(skirt.mesh); tag(skirt.mesh, { limb: "skirt", rows: SK.map((r) => r[0]) }); }

    /* the back */
    let bk = null; slot(["back", o.x, o.x === 1 ? o.u : ""].join(), chest, (put) => backItem(T, o, { mesh, mat, own, root, chestPut: put, chest, shapes: true }));
    bk = backItem(T, o, { mesh, mat, own, root, chestPut: () => {}, chest });

    /* Dec 22 (Eddie: clothes glitch into the character, standing or moving). Each piece is its own tube on its own joint, so
       a twist, a bend or the idle sway used to push one through another: shorts through the shirt's hem, a forearm into the
       chest. Now the shirt's rings are kept each frame (TR) and the layers keep their order against them: what's worn under
       the shirt stays just inside it, arms and sleeves stay just outside it, and a hand that would go into the chest moves
       the arm out instead. The same idea games use (a body that clothes can't pass, and arms that keep clear of it). */
    const E = 0.88, LO = 2, HI = TOR.length - 2;   // the shirt's roundness; rows 0-1 are the hem's fold and the last the neck's
    const TR = TOR.map(() => ({ c: [0, 0, 0], X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], w: 1, d: 1 }));
    const ringFor = (j, pelvis, up, R, S) => { const r = TOR[j], F = blendF(R, S, smooth(r[0] * 1.8 + 0.15)), c = add(pelvis, mul(up, r[0])); return { c: at(c, F, 0, 0, r[3] || 0), X: F[0], Y: F[1], Z: F[2], w: r[1] * bulk, d: r[2] * bulk, e: E }; };
    /** Where q is against the shirt: x, z across it, the shirt's ring there, and rho (1 on the shirt, under 1 inside). null above or below it. */
    const HS = { x: 0, z: 0, X: [0, 0, 0], Z: [0, 0, 0], w: 0, d: 0, rho: 0 };   // reused: this runs for thousands of points a frame
    function vsShirt(q) {
        // which two rings it's between, by each ring's own plane (the hem follows the hips, the chest the spine, so they tilt apart)
        const q0 = q[0], q1 = q[1], q2 = q[2], side = (j) => { const a = TR[j]; return (q0 - a.c[0]) * a.Y[0] + (q1 - a.c[1]) * a.Y[1] + (q2 - a.c[2]) * a.Y[2]; };
        const lo = side(LO); let j = LO, t = 0;
        if (lo < 0) { if (lo < -2.5) return null; }   // a little below the hem still counts, so nothing pokes out right under it
        else { let d0 = lo, d1 = side(j + 1); while (d1 >= 0 && j < HI - 1) { j++; d0 = d1; d1 = side(j + 1); } if (d1 >= 0) return null; t = d0 / (d0 - d1); }
        const a = TR[j], b = TR[j + 1], u = 1 - t, X = HS.X, Z = HS.Z;
        let xl = 0, zl = 0, x = 0, z = 0;
        for (let i = 0; i < 3; i++) { X[i] = a.X[i] * u + b.X[i] * t; Z[i] = a.Z[i] * u + b.Z[i] * t; xl += X[i] * X[i]; zl += Z[i] * Z[i]; }
        xl = Math.sqrt(xl) || 1; zl = Math.sqrt(zl) || 1;
        for (let i = 0; i < 3; i++) { X[i] /= xl; Z[i] /= zl; const o = q[i] - (a.c[i] * u + b.c[i] * t); x += o * X[i]; z += o * Z[i]; }
        const w = a.w * u + b.w * t, d = a.d * u + b.d * t;
        const sx = Math.abs(x) / w, sz = Math.abs(z) / d, big = Math.max(sx, sz);
        HS.x = x; HS.z = z; HS.w = w; HS.d = d; HS.rho = big > 1.6 ? big : Math.pow(Math.pow(sx, 2 / E) + Math.pow(sz, 2 / E), E / 2);   // well clear: no one needs the exact number
        return HS;
    }
    const nudge = (p, k, h, to) => { const f = to / h.rho - 1; for (let i = 0; i < 3; i++) p[k + i] += f * (h.x * h.X[i] + h.z * h.Z[i]); };
    /** Keep points under the shirt, m units in. soft: how far out (as rho) things are left alone, with a smooth squeeze in between
        that never changes the order of the points (so nothing folds or tears); a knee raised in front stays where it is. */
    const inside = (m, rows, soft = 0) => (p, k, j) => {
        if (rows && !rows(j)) return; const h = vsShirt([p[k], p[k + 1], p[k + 2]]); if (!h) return;
        const lim = 1 - m / Math.min(h.w, h.d); if (h.rho <= lim) return;
        if (!soft) return nudge(p, k, h, lim);
        if (h.rho >= soft) return; const u = (h.rho - lim) / (soft - lim); nudge(p, k, h, lim + (soft - lim) * u * u * (2 - u));
    };
    /** Keep points out of the shirt, m units clear. */
    const outside = (m, rows) => (p, k, j) => {
        if (rows && !rows(j)) return; const h = vsShirt([p[k], p[k + 1], p[k + 2]]); if (!h || h.rho < 0.05) return;
        const lim = 1 + m / Math.min(h.w, h.d); if (h.rho < lim) nudge(p, k, h, lim);
    };
    const fixHips = inside(0.65), fixArm = outside(0.2, (j) => ARM[j][0] >= 0.5), fixSleeve = SLV && outside(0.45, (j) => SLV[j][0] >= 0.5);
    const skirtIn = inside(0.3, (j) => j >= 6), fixPants = PNT && inside(0.6, (j) => PNT[j][0] <= 0.62, 1.4), fixLeg = inside(1.1, (j) => LEG[j][0] <= 0.62, 1.4);
    const handIn = (k) => { const h = vsShirt(at(k.wr, k.W, 0, -2.8, 0.2)); return h && h.rho < 1 + 3 / Math.min(h.w, h.d); };

    /* Long hair and braids fall onto the body. They used to be one stiff piece turned with the head, so every look round (the
       idle sway too) swept the curtain through the shoulders and arms, and a bow pushed it into the back. Now the top keeps to
       the head, the ends keep to the body's turn, and the hair is pushed off the shoulders, arms and back (the way game hair
       collides with a few round shapes on the body). Done to a copy of the hair's points, per character. */
    const ARMR = SLV ? Math.max(...SLV.map((r) => r[1])) + 0.6 : 4.4;
    const offArm = (q, A, Bp, r) => { const ab = sub(Bp, A), t = clamp(dot(sub(q, A), ab) / (dot(ab, ab) || 1), 0, 1), c = add(A, mul(ab, t)), v = sub(q, c), l = len(v); return l < r && l > 1e-4 ? add(c, mul(v, r / l)) : q; };
    /** A thigh coming forward (a crouch, a kneel) lifts what's over it: the skirt lies on the thigh, and the shirt lies on both. */
    let cur = null;
    const THIGH = o.b === 3 ? 5.7 : Math.max(5.2, ...(PNT || []).filter((r) => r[0] <= 0.45).map((r) => r[1])), T0 = o.b === 3 ? 0.3 : 0.12;
    const offThighs = (p, k, r) => { let q = [p[k], p[k + 1], p[k + 2]]; for (const s of ["l", "r"]) { const a = cur[s]; q = offArm(q, lerp(a.hp, a.kn, T0), a.kn, r); } p[k] = q[0]; p[k + 1] = q[1]; p[k + 2] = q[2]; };
    const fixSkirt = (p, k, j) => { skirtIn(p, k, j); offThighs(p, k, THIGH); };
    const drape = (p, k, j) => { if (TOR[j][0] < 0.3) offThighs(p, k, THIGH + 0.6); };
    /** Which way each lock goes round an arm: the front ones in front of it, the rest behind or outside it. So a lock never ends up on both sides. */
    function locks(m) {
        const p = m.userData.base, ix = m.geometry.index.array, n = p.length / 3, up = Int32Array.from({ length: n }, (_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
        for (let i = 0; i < ix.length; i += 3) { const a = find(ix[i]); up[find(ix[i + 1])] = a; up[find(ix[i + 2])] = a; }
        const c = {}; for (let i = 0; i < n; i++) { const e = c[find(i)] || (c[find(i)] = { x: 0, y: 0, z: 0, n: 0 }); e.x += p[i * 3]; e.y += p[i * 3 + 1]; e.z += p[i * 3 + 2]; e.n++; }
        Object.values(c).forEach((e) => { e.x /= e.n; e.y /= e.n; e.z /= e.n; });
        return Array.from({ length: n }, (_, i) => c[find(i)]);
    }
    /** The way one lock goes round one length of arm (D: down the arm, IN: toward the middle of the body). One answer for the whole lock, and it turns smoothly as the arm swings. */
    function roundArm(c, D, IN, front) {
        const S = TA.S; let n = S[2];
        if (!front) { n = sub(c, TA.o); n = unit(sub(n, mul(S[1], dot(n, S[1])))); const m = smooth((dot(D, n) - 0.4) / 0.35); if (m > 0) n = lerp(n, mul(S[2], -1), m); }   // an arm held out: behind it, not round its end
        const k = smooth((Math.abs(dot(D, n)) - 0.55) / 0.35); if (k > 0) n = lerp(sub(n, mul(D, dot(n, D))), IN, k);   // an arm pointing right at the lock: inside it
        n = sub(n, mul(D, dot(n, D))); return mul(n, 1 / Math.max(len(n), 0.05));
    }
    /** Moves q out past a length of arm along n, smoothly and without changing the order of the points along the way. */
    function pastArm(q, A, D, L, r, n) {
        const ax = q[0] - A[0], ay = q[1] - A[1], az = q[2] - A[2], t = clamp(ax * D[0] + ay * D[1] + az * D[2], 0, L), vx = ax - D[0] * t, vy = ay - D[1] * t, vz = az - D[2] * t, d2 = vx * vx + vy * vy + vz * vz;
        if (d2 > 9 * r * r) return;
        const h = vx * n[0] + vy * n[1] + vz * n[2], w = Math.sqrt(Math.max(0, d2 - h * h)); if (w > 2 * r) return;
        const e = w < 0.8 * r ? Math.sqrt(r * r - w * w) : 0.6 * r - 1.33 * (w - 0.8 * r), x = (h - e) / 1.2; if (x > 6) return;
        const f = e + 1.2 * Math.log(1 + Math.exp(x)) - h; q[0] += n[0] * f; q[1] += n[1] * f; q[2] += n[2] * f;
    }
    let beat = 0; const TA = { o: [0, 0, 0], S: WORLD }, stiff = o.h === 8, FORER = (long ? 4.5 : 3.4) + 0.6;
    function hairFall(g, h, b, swing, t) {
        const m = g.children[0]; if (!m) return;
        if (!m.userData.base) { const gg = m.geometry.clone(); own.push(gg); m.geometry = gg; m.userData.base = Float32Array.from(gg.getAttribute("position").array); m.userData.nb = Float32Array.from(gg.getAttribute("normal").array); }
        setFrame(g, h.o, WORLD);   // points are kept from where it hangs, like the stiff pieces (js/crowd3d.js counts on that)
        TA.o = b.pelvis; TA.S = b.S;
        const lk = m.userData.lk || (m.userData.lk = locks(m)), { N, S } = b, toHead = (F) => F.map((v) => [dot(v, N[0]), dot(v, N[1]), dot(v, N[2])]);
        const Fh = turned(WORLD, swing), Fb = turned(toHead(S), [swing[0] * 0.6, 0, swing[2] * 0.6]);
        const pa = m.geometry.getAttribute("position"), na = m.geometry.getAttribute("normal"), P0 = m.userData.base, N0 = m.userData.nb, p = pa.array, nr = na.array, o = h.o;
        const toRoot = (x) => add(b.head, add(add(mul(N[0], x[0]), mul(N[1], x[1])), mul(N[2], x[2]))), back = (q) => { const v = sub(q, b.head); return [dot(v, N[0]), dot(v, N[1]), dot(v, N[2])]; };
        const Wt = m.userData.w || (m.userData.w = Float32Array.from({ length: p.length / 3 }, (_, i) => 0.85 * smooth((-6 - (P0[i * 3 + 1] + o[1])) / 22)));
        const rot = (F, x, y, z, w, out) => { const u = 1 - w; for (let c = 0; c < 3; c++) out[c] = u * (F.h[0][c] * x + F.h[1][c] * y + F.h[2][c] * z) + w * (F.b[0][c] * x + F.b[1][c] * y + F.b[2][c] * z); return out; };
        const now = ++beat, SEG = []; for (const [s, sx] of [["l", -1], ["r", 1]]) for (const [A, B, r] of [[b[s].sh, b[s].el, ARMR], [b[s].el, b[s].wr, FORER]]) { const u = sub(B, A), L = len(u); SEG.push({ A, D: mul(u, 1 / L), L, r, IN: mul(S[0], sx) }); }
        // what the arms push aside eases over in a few frames, so a lock never snaps from one side to the other; a still or a jump in time goes straight there
        const off = m.userData.off || (m.userData.off = new Float32Array(p.length)), dt = t - (m.userData.t == null ? t : m.userData.t), ease = dt > 0 && dt < 0.25 ? 1 - Math.exp(-14 * dt) : 1, most = ease < 1 ? 130 * dt : 1e9; m.userData.t = t;
        const FF = { h: Fh, b: Fb }, v = [0, 0, 0], nv = [0, 0, 0];
        for (let i = 0, n = 0; i < p.length; i += 3, n++) {
            const w = Wt[n]; rot(FF, P0[i], P0[i + 1], P0[i + 2], w, v);
            let hp = [o[0] + v[0], o[1] + v[1], o[2] + v[2]];
            if (w > 0.02) {   // the top stays on the head; lower down, keep it off the body
                const e = lk[n], bead = stiff ? 3 : 0; let q0 = toRoot(hp), q = q0;
                if (stiff) { if (e.f === now) { p[i] = hp[0] - o[0] + e.d[0]; p[i + 1] = hp[1] - o[1] + e.d[1]; p[i + 2] = hp[2] - o[2] + e.d[2]; q = null; } else { rot(FF, e.x, e.y, e.z, w, v); q0 = q = toRoot([o[0] + v[0], o[1] + v[1], o[2] + v[2]]); } }   // a braid's beads move whole
                if (q) {
                    const hs = vsShirt(q); if (hs) { const lim = 1 + (1 + bead) / Math.min(hs.w, hs.d); if (hs.rho < lim) { const f = lim / Math.max(hs.rho, 0.05) - 1; q = [q[0] + f * (hs.X[0] * hs.x + hs.Z[0] * hs.z), q[1] + f * (hs.X[1] * hs.x + hs.Z[1] * hs.z), q[2] + f * (hs.X[2] * hs.x + hs.Z[2] * hs.z)]; } }
                    if (e.s !== now) { e.s = now; const c = rot(FF, e.x, e.y, e.z, 0.6, [0, 0, 0]), at = toRoot([o[0] + c[0], o[1] + c[1], o[2] + c[2]]); e.n = SEG.map((a) => roundArm(at, a.D, a.IN, !stiff && e.z + o[2] > 4)); }
                    const a0 = q[0], a1 = q[1], a2 = q[2]; q = [a0, a1, a2]; for (let k = 0; k < 4; k++) pastArm(q, SEG[k].A, SEG[k].D, SEG[k].L, SEG[k].r + bead, e.n[k]);
                    let x = q[0] - a0 - off[i], y = q[1] - a1 - off[i + 1], z = q[2] - a2 - off[i + 2]; const go = Math.min(ease, most / (Math.hypot(x, y, z) || 1));
                    off[i] += x * go; off[i + 1] += y * go; off[i + 2] += z * go; q = [a0 + off[i], a1 + off[i + 1], a2 + off[i + 2]];
                    const g1 = back(q), g0 = back(q0), k = smooth(w / 0.12), d = [(g1[0] - g0[0]) * k, (g1[1] - g0[1]) * k, (g1[2] - g0[2]) * k];
                    if (stiff) { e.f = now; e.d = d; }
                    hp = [hp[0] + d[0], hp[1] + d[1], hp[2] + d[2]];
                } else hp = [p[i] + o[0], p[i + 1] + o[1], p[i + 2] + o[2]];
            }
            p[i] = hp[0] - o[0]; p[i + 1] = hp[1] - o[1]; p[i + 2] = hp[2] - o[2];
            rot(FF, N0[i], N0[i + 1], N0[i + 2], w, nv); const l = Math.hypot(nv[0], nv[1], nv[2]) || 1;
            nr[i] = nv[0] / l; nr[i + 1] = nv[1] / l; nr[i + 2] = nv[2] / l;
        }
        pa.needsUpdate = na.needsUpdate = true;
    }

    const Z3 = [0, 0, 0];
    function pose(P, t = 0, lag = Z3) {
        if (hold) { P = Object.assign({}, P); const w = clamp(1 - Math.abs(P.rSh[2] + 4) / 60, 0, 1); P.rSh = add(P.rSh, [-26 * w, 0, -16 * w]); P.rEl = add(P.rEl, [-58 * w, 0, 0]); }
        let b = bones(P);
        const { pelvis, chest: ch, S, R, N } = b, up = sub(ch, pelvis);
        for (let j = 0; j < TOR.length; j++) Object.assign(TR[j], ringFor(j, pelvis, up, R, S));
        // a hand that would end up inside the chest swings the arm forward and out until it's clear
        for (const [s, sx] of [["l", 1], ["r", -1]]) {
            let n = 0; while (n < 6 && handIn(b[s])) { if (!n) P = Object.assign({}, P); n++; P[s + "Sh"] = add(P[s + "Sh"], [-6, 0, sx * 6]); b = bones(P); }
        }
        cur = b; setFrame(head, b.head, N); setFrame(chest, ch, S);
        // squash and stretch
        const q = P.sq || 0; root.scale.set(1 - q * 0.5, 1 + q, 1 - q * 0.5);
        torso.set((j) => TR[j], drape);
        if (hips) hips.set((j) => ({ c: at(pelvis, R, 0, HIP[j][0], 0), X: R[0], Z: R[2], w: HIP[j][1], d: HIP[j][2], e: 0.92 }), fixHips);
        for (const a of arms) {
            const k = b[a.s]; const put = (tb) => (j) => { const r = tb[j], [c, X, Z] = limb(k.sh, k.el, k.wr, k.U, k.W, r[0]); return { c, X, Z, w: r[1], d: r[1] }; };
            a.a.set(put(ARM), fixArm); if (a.sl) a.sl.set(put(SLV), fixSleeve); setFrame(a.h, k.wr, k.W);
        }
        for (const l of legs) {
            const k = b[l.s]; const put = (tb) => (j) => { const r = tb[j], [c, X, Z] = limb(k.hp, k.kn, k.an, k.T, k.L, r[0], 0.4); return { c, X, Z, w: r[1], d: r[1] }; };
            if (l.a) l.a.set(put(LEG), skirt ? null : fixLeg); if (l.pn) l.pn.set(put(PNT), fixPants); if (l.sock) l.sock.set((j) => { const r = l.sockRows[j], [c, X, Z] = limb(k.hp, k.kn, k.an, k.T, k.L, r[0], 0.4); return { c, X, Z, w: r[1], d: r[1] }; }); setFrame(l.f, k.an, k.F); if (l.pocket) setFrame(l.pocket, k.hp, k.T);
            l.fl.forEach((g) => setFrame(g, [0, -1.6, -6.4], frameOf([0, -0.05, -1], [0, 1, 0]), 0.75 + 0.3 * Math.sin(t * 31 + l.sx) + 0.15 * Math.sin(t * 53)));
        }
        if (skirt) skirt.set((j) => { const r = SK[j], down = smooth(-r[0]), c = add(at(pelvis, R, 0, r[0] * 12.4, 0), mul(lag, 0.6 * down)); return { c, X: R[0], Z: R[2], w: r[1], d: r[1] * 0.82, f: (u) => 1 + 0.055 * down * Math.cos(TAU * u * 16) + 0.02 * down * Math.sin(TAU * u * 3 + t * 2) }; }, fixSkirt);
        // hair, tassels: swing from where they hang
        for (const { g, h } of hangs) {
            const L = [dot(lag, N[0]), dot(lag, N[1]), dot(lag, N[2])], sway = Math.sin(t * 1.7 + h.o[0]) * 1.2, swing = [(-L[2] * 2.2 - P.neck[0] * 0.5) * h.k, 0, (L[0] * 2.2 + sway - P.neck[2] * 0.6) * h.k];
            if (h.k < 2) hairFall(g, h, b, swing, t);   // and the ties on braids; a cap's tassel just swings
            else setFrame(g, h.o, turned(WORLD, swing));
        }
        for (const w of brows) { const [p, F] = onFace(w.sx * 7.4, 5.5 + 1.5 * (P.brow || 0), 0.35), z = (P.worried ? -14 : (P.eyes >= 0 ? P.eyes : o.e) === 4 ? 14 : 0) * w.sx; setFrame(w.g, p, turned(F, [0, 0, z - w.sx * 3])); }
        const et = P.eyes >= 0 ? P.eyes : o.e, op = 1 - (P.blink || 0);
        [1, -1].forEach((sx, i) => { const m = eyeTex(et, op, sx); if (eyeMat[i].map !== m) { const first = !eyeMat[i].map; eyeMat[i].map = m; if (first) eyeMat[i].needsUpdate = true; }  });
        const mm = art("m" + (P.mouth >= 0 ? P.mouth : o.m), 5.4, (g) => mouthArt(g, P.mouth >= 0 ? P.mouth : o.m)); if (mouthMat.map !== mm) { const first = !mouthMat.map; mouthMat.map = mm; if (first) mouthMat.needsUpdate = true; }
        if (bk) bk(b, t, lag, P);
        return b;
    }
    return { root, pose, look: o, dispose() { own.forEach((x) => x.dispose()); root.removeFromParent && root.removeFromParent(); if (root.parent) root.parent.remove(root); } };
}

/* ---------- hands, shoes, back items ---------- */
/** A hand: a wrist, a palm, four fingers and a thumb, hanging a little curled (wrist at 0, down the arm is -y, front is z). */
function handShape(sx, skin, put) {
    const inw = -sx, warm = tint(skin, rgb("#D2553F"), 0.16);
    put("skin", lathe([0, -0.15, 0.05], [[1.5, -1.15], [1.66, 0.04], [1.52, 1.0]], skin, { nu: 12 }));
    put("skin", ell([0, -2.65, 0.04], [2.62, 2.95, 1.38], skin, { nu: 14, nv: 10, e: 0.78 }));
    [[sx * 1.72, 2.28, 0.56], [sx * 0.58, 2.68, 0.62], [sx * -0.56, 2.82, 0.63], [sx * -1.64, 2.38, 0.57]].forEach(([x, l, r]) => {
        put("skin", tube([[x, -4.05, 0.1], [x + inw * 0.08, -4.25 - l * 0.42, 0.38], [x + inw * 0.16, -4.3 - l, 0.62]], (t) => r * (1.04 - 0.26 * t), (u, v) => tint(skin, warm, 0.1 + 0.38 * v), { nu: 7, nv: 6 }));
    });
    put("skin", tube([[inw * 1.7, -1.85, 0.32], [inw * 2.15, -2.7, 0.85], [inw * 2.28, -3.85, 1.15]], (t) => 0.9 - 0.16 * t, (u, v) => tint(skin, warm, v), { nu: 7, nv: 6 }));
}
/** The outline of a sole: how wide it is at z (heel -5, toes 11). */
const soleW = (z, k = 1) => { const u = clamp((z + 5.2) / 16.4, 0, 1), c = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 3.4))); return k * c * (4 + 0.95 * smooth((u - 0.25) / 0.4)); };
function shoeShape(o, sx, shoe, skin, put) {
    const F = o.f, boot = F === 2, up = boot ? rgb("#8A5A34") : shoe, pale = rgb("#FBFAF5"), sole = boot ? rgb("#3E2A1C") : F === 4 ? rgb("#2B3350") : pale, bot = -4.15, th = boot ? 2.1 : F === 3 ? 1.9 : 2.3, zAt = (v) => mixN(-5.2, 11.2, 0.5 - 0.5 * Math.cos(Math.PI * v));
    // the sole: a rounded slab
    put(F === 3 ? "cloth" : "gloss", surf(16, 30, (u, v) => { const z = zAt(v), a = TAU * (u - 0.5), w = soleW(z, F === 3 ? 1.04 : 1.07), lift = 0.9 * Math.pow(smooth((z - 6) / 6), 2); return [w * spow(Math.sin(a), 0.55), bot + th / 2 + lift + (th / 2) * spow(Math.cos(a), 0.45), z]; }, (u, v, q) => (F !== 3 && q[1] < bot + 0.55 ? dark(sole, 0.45) : F === 0 && Math.abs(q[1] - bot - 1.35) < 0.3 ? shoe : F === 3 ? dark(shoe, 0.55) : sole), { flip: null }));
    const base = bot + th - 0.35;
    if (F === 3) {   // slides: a wide strap over bare toes
        put("skin", surf(16, 24, (u, v) => { const z = mixN(-4.6, 9.2, 0.5 - 0.5 * Math.cos(Math.PI * v)), a = TAU * (u - 0.5), end = Math.pow(Math.sin(Math.PI * v), 0.6), w = mixN(3.1, 4.1, smooth((z + 1) / 7)) * end, h = mixN(4.6, 1.9, smooth((z + 1) / 8)); return [w * Math.sin(a), base + 0.4 + h * 0.5 + h * 0.62 * end * Math.cos(a), z]; }, skin, { flip: null }));
        for (let i = 0; i < 5; i++) { const x = sx * (-2.9 + i * 1.45); put("skin", ell([x, base + 1.3, 9 - Math.pow(i / 4, 2) * 2], [i ? 0.85 : 1.15, i ? 0.9 : 1.1, 1.35], tint(skin, rgb("#D2553F"), 0.12), { nu: 9, nv: 7 })); }
        put("gloss", surf(30, 10, (u, v) => { const a = mixN(-1.72, 1.72, u), b = TAU * v, z = 4.4 + 2.5 * spow(Math.sin(b), 0.6), r = 1 + 0.07 * spow(Math.cos(b), 0.6); return [soleW(z, 1.02) * r * Math.sin(a), base + 0.2 + 4.1 * r * Math.cos(a), z]; }, (u, v) => (Math.abs(u - 0.5) < 0.09 ? light(shoe, 0.7) : shoe), { round: false, flip: null }));
        put("skin", ell([0, base + 1.7, -2.1], [2.9, 2.1, 2.9], skin, { nu: 16, nv: 12 })); put("skin", lathe([0, -3, -0.4], [[3, 0], [2.9, 3], [2.8, 5]], skin, { nu: 16 }));
        return false;
    }
    // the upper: a rounded dome from the heel up to the ankle and down over the toes
    const H = (z) => mixN(boot ? 8.6 : 7.4, boot ? 4.6 : 3.9, smooth((z + 0.5) / 7.5));
    put(boot ? "cloth" : F === 4 ? "gloss" : "cloth", surf(22, 34, (u, v) => { const z = zAt(v) * 0.94 + 0.12, a = Math.PI * (u - 0.5), w = soleW(zAt(v), 0.97); const k = clamp(w / 4.4, 0, 1); return [w * spow(Math.sin(a), 0.75), base + H(z) * Math.pow(k, 0.45) * spow(Math.max(0, Math.cos(a)), 0.72), z]; },
        (u, v, q) => { const toe = q[2] > 6.6; if (F === 1 && toe) return pale; if (F === 0 && toe && q[1] < base + 1.3) return dark(up, 0.72); if (F === 4) { const s = Math.sin(q[2] * 0.9 + q[1] * 0.7); return s > 0.55 && q[2] < 6 ? rgb("#FFC24A") : up; } if (boot && q[2] > 7) return dark(up, 0.75); return up; }, { round: false, flip: null }));
    const ankle = boot ? 7.4 : F === 1 ? 5.6 : 2.9;
    put("cloth", lathe([0, -0.6, -0.5], [[4.5, -1], [4.55, 0.4], [4.3, ankle * 0.55], [4.25, ankle - 0.5], [4.45, ankle], [4.1, ankle + 0.45], [3.5, ankle], [3.3, ankle - 1.4]], (u, v) => (v > 0.62 ? dark(up, 0.62) : up), { nu: 26, soft: 3, rz: 1.06 }));
    if (boot) put("felt", ring([0, 6.7, -0.5], WORLD, 4.3, 1.15, rgb("#EAD9BE"), { nu: 8, nv: 28, rz: 1.05 }));
    // tongue, laces and a side stripe
    put("cloth", ell([0, base + 6.1 + (F === 1 || boot ? 1.5 : 0), 3.7], [2.1, 2.5, 0.95], dark(up, 0.82), { nu: 16, nv: 12, F: turned(WORLD, [-36, 0, 0]) }));
    const lc = boot ? shoe : F === 4 ? rgb("#FFE3A0") : pale; for (let i = 0; i < 3; i++) { const z = 3.6 + i * 1.35, y = base + H(z) * 0.99 + 0.22; put("cloth", tube([[-2.05, y - 0.75, z - 0.1], [-0.9, y, z + 0.2], [0.9, y, z + 0.2], [2.05, y - 0.75, z - 0.1]], 0.44, lc, { nu: 7, nv: 8 })); }
    if (F === 0) for (const q of [1, -1]) put("gloss", tube([[q * 4.35, base + 0.7, 5], [q * 4.42, base + 1.3, 1.8], [q * 4.05, base + 3.3, -1.6]], (t) => [0.22, 0.75 * (1 - 0.35 * t)], INKW(shoe), { nu: 8, nv: 10, hint: [q, 0, 0] }));
    if (F === 1) for (const q of [1, -1]) { const S = [[0, 0, -1], [0, 1, 0], [1, 0, 0]].map((v) => mul(v, 1)), st = frameOf([0, 1, 0], [q, 0, 0]); put("gloss", ell([q * 4.45, 2.1, -0.5], [1.75, 1.75, 0.35], pale, { nu: 16, nv: 8, F: st })); put("gloss", plate([q * 4.8, 2.1, -0.5], st, [[0, 1.15], [0.8, 0], [0, -1.15], [-0.8, 0]], 0.3, up)); }
    if (F === 4) for (const q of [1, -1]) { put("metal", plate([q * 4.4, 0.2, -3.4], frameOf([0, 1, 0], [q, 0, 0]), roundPts(q > 0 ? [[-1.4, -1.8], [1.6, -1.8], [4.6, 2.4], [2.2, 1.9]].map(([x, y]) => [x, y]) : [[1.4, -1.8], [-1.6, -1.8], [-4.6, 2.4], [-2.2, 1.9]], 0.2), 0.8, rgb("#D5DEEE"))); put("metal", lathe([q * 2, -1.6, -5.4], [[0.9, 0], [1.5, 1.4], [1.2, 1.4], [0.6, 0.2]], rgb("#8F9BB3"), { F: frameOf([0, 0, -1], [0, 1, 0]), nu: 14 })); }
    return F === 4;
}
const INKW = (c) => (c[0] + c[1] + c[2] > 2.2 ? rgb("#8EA2C2") : rgb("#FBFAF5"));
/** A flame, base at 0 and pointing up y: a bright core inside an orange coat. */
function flameShape(r, h) { return merge([lathe([0, 0, 0], [[0, -0.2], [r, 0.8], [r * 0.92, h * 0.25], [r * 0.45, h * 0.68], [0, h]], (u, v) => tint(rgb("#FFB02E"), rgb("#FF4D1C"), v), { nu: 14, soft: 3 }), lathe([0, 0, 0], [[0, 0.2], [r * 1.02, 0.5], [r * 0.5, h * 0.16], [0, h * 0.3]], rgb("#FFF3C0"), { nu: 14, soft: 2 })]); }

/** The back item. shapes: only its fixed shapes (they are kept between looks); otherwise its moving parts, as (bones, t, lag) => {}. */
function backItem(T, o, { mesh, mat, own, root, chestPut, chest, shapes }) {
    if (o.x === 1) {   // backpack
        const c = rgb((Buddy.COLORS[(o.u + 2) % 10] || Buddy.COLORS[0])[0]), dk = dark(c, 0.55), pale = rgb("#F4F1E6");
        chestPut("cloth", ell([0, -9.6, -12], [8.6, 10.2, 5], (u, v) => (Math.abs(v - 0.66) < 0.02 ? dk : c), { nu: 32, nv: 28, e: 0.62, ey: 0.62 }));
        chestPut("cloth", ell([0, -13.6, -16.4], [6.4, 4.9, 2.6], (u, v) => (v > 0.7 ? dark(c, 0.62) : dark(c, 0.84)), { nu: 26, nv: 18, e: 0.6, ey: 0.6 }));
        chestPut("metal", tube([[-3.4, -11, -18.6], [0, -10.8, -19], [3.4, -11, -18.6]], 0.32, rgb("#E8EDF6"), { nu: 6, nv: 10 })); chestPut("metal", ell([3.6, -12.1, -18.7], [0.5, 1.1, 0.4], rgb("#F2C14E"), { nu: 8, nv: 6 }));
        chestPut("cloth", ring([0, 1.2, -11.6], frameOf([0, 0, 1], [0, 1, 0]), 2.5, 0.65, dk, { nu: 8, nv: 22 }));
        chestPut("gloss", ell([0, -5.4, -16.6], [2.3, 2.3, 0.6], pale, { nu: 18, nv: 8 }));
        for (const sx of [1, -1]) chestPut("cloth", tube([[sx * 6.1, -3, -8.2], [sx * 6.5, 1.8, -5.4], [sx * 6.6, 3, -0.6], [sx * 6.5, 0.8, 4.6], [sx * 6.7, -4.4, 7.9], [sx * 7.2, -10.5, 7.9], [sx * 8.8, -15.6, 4], [sx * 8, -17, -6.4]], [1.55, 0.7], (u, v) => (Math.abs(v - 0.62) < 0.035 ? pale : dk), { nu: 10, nv: 40, hint: (t) => { const a = mixN(-1.3, 2.9, t); return t > 0.8 ? [sx, 0, 0.3] : [sx * 0.15, Math.cos(a), Math.sin(a) + 0.2]; } }));
        return null;
    }
    if (o.x === 2) {   // cape: a sheet that hangs from the shoulders and follows the body
        const NU = 20, NV = 14, red = rgb("#D93A44"), inn = rgb("#7E1530"), W = NU + 1, n = W * (NV + 1);
        const build = (col, s) => { const g = new T.BufferGeometry(), p = new T.BufferAttribute(new Float32Array(n * 3), 3), nr = new T.BufferAttribute(new Float32Array(n * 3), 3), c = new Float32Array(n * 3), ix = []; for (let j = 0; j <= NV; j++) for (let i = 0; i < W; i++) { const k = j * W + i, f = 0.5 + 0.5 * Math.cos((i / NU) * TAU * 4), q = dark(col, 0.72 + 0.28 * f * 1); const e = j === NV || i === 0 || i === NU ? rgb("#F2B33D") : q; c[k * 3] = e[0]; c[k * 3 + 1] = e[1]; c[k * 3 + 2] = e[2]; if (j < NV && i < NU) { const a = k, b = k + 1, d = k + W, x = d + 1; if (s > 0) ix.push(a, b, d, b, x, d); else ix.push(a, d, b, b, d, x); } } g.setAttribute("position", p); g.setAttribute("normal", nr); g.setAttribute("color", new T.BufferAttribute(c, 3)); g.setAttribute("uv", new T.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(ix); own.push(g); const m = new T.Mesh(g, mat("cloth")); m.frustumCulled = false; m.castShadow = s > 0; m.receiveShadow = true; m.userData.limb = "cape"; m.userData.rows = Array.from({ length: NV + 1 }, (_, j) => j / NV); root.add(m); return { p, nr, s }; };
        for (const sx of [1, -1]) { chestPut("metal", ell([sx * 6.4, 0.9, 5.2], [1.75, 1.75, 1.1], rgb("#F3B62B"), { nu: 16, nv: 10, F: turned(WORLD, [-20, sx * 24, 0]) })); chestPut("cloth", tube([[sx * 6.6, 1.2, 5], [sx * 8.2, 2.2, 1], [sx * 7.8, 2, -4], [sx * 6, 1.6, -7]], [1.3, 0.8], red, { nu: 8, nv: 14, hint: [0, 1, 0] })); }
        chestPut("metal", tube([[-6, 0.5, 5.8], [0, -1.6, 8.1], [6, 0.5, 5.8]], 0.38, rgb("#F3B62B"), { nu: 6, nv: 16 }));
        if (shapes) return null;
        const out = build(red, 1), ins = build(inn, -1), P = new Array(n);
        return (b, t, lag) => {
            const { chest: ch, pelvis: pl, S, R } = b;
            for (let j = 0; j <= NV; j++) {
                const v = j / NV, F = blendF(S, R, smooth(v * 1.6)), c0 = lerp(at(ch, S, 0, 1.8, -6.6), at(pl, R, 0, -25.5, -13.2), v), wd = mixN(8.6, 17.5, Math.pow(v, 0.8));
                for (let i = 0; i < W; i++) {
                    const a = i / NU - 0.5, f = Math.cos(a * TAU * 4 + 0.3) * (0.35 + 1.25 * v), wv = Math.sin(t * 2.3 + v * 4 + a * 5) * 0.9 * v * v, bow = -Math.cos(a * Math.PI) * 3.2 * Math.sin(v * Math.PI * 0.55) + Math.abs(a) * 4.4 * (1 - v);
                    P[j * W + i] = add(at(c0, F, -a * 2 * wd, 0.4 * Math.cos(a * TAU * 4) * v, f + wv + bow), mul(lag, 2 * v * v));
                }
            }
            for (let j = 0; j <= NV; j++) for (let i = 0; i < W; i++) {
                const k = j * W + i, l = P[i ? k - 1 : k], r = P[i < NU ? k + 1 : k], u = P[j ? k - W : k], d = P[j < NV ? k + W : k], nn = unit(cross(sub(r, l), sub(d, u)));
                for (const q of [out, ins]) { const s = q.s, x = P[k]; q.p.setXYZ(k, x[0] + nn[0] * 0.22 * s, x[1] + nn[1] * 0.22 * s, x[2] + nn[2] * 0.22 * s); q.nr.setXYZ(k, nn[0] * s, nn[1] * s, nn[2] * s); }
            }
            out.p.needsUpdate = out.nr.needsUpdate = ins.p.needsUpdate = ins.nr.needsUpdate = true;
        };
    }
    if (o.x === 3) {   // rocket pack
        const steel = rgb("#DDE6F4"), red = rgb("#E4483F"), dk = rgb("#3B4766"), fl = [];
        for (const sx of [1, -1]) {
            const c = [sx * 5, -16.5, -12.2];
            chestPut("gloss", lathe(c, [[0, 0], [3.4, 0.3], [4.3, 1.6], [4.4, 11], [4.1, 13.2]], (u, v) => (v > 0.55 && v < 0.66 ? rgb("#F2B33D") : steel), { nu: 26, soft: 3 }));
            chestPut("gloss", lathe(add(c, [0, 13, 0]), [[4.15, 0], [3.8, 2.2], [2.3, 4.6], [0.8, 5.9], [0, 6.1]], red, { nu: 26, soft: 3 }));
            chestPut("metal", lathe(add(c, [0, -3.6, 0]), [[3.9, 0], [3.7, 0.1], [2.2, 3.7], [1.6, 3.8], [3.2, 0.2], [3.9, 0]].reverse(), dk, { nu: 24 }));
            chestPut("gloss", plate(add(c, [sx * 4.6, 2.4, 0]), WORLD, roundPts(sx > 0 ? [[-0.8, -3], [4, -5], [3.6, -1], [-0.8, 4]] : [[0.8, 4], [-3.6, -1], [-4, -5], [0.8, -3]], 0.2), 1, red));
            if (!shapes) { const g = new T.Group(); g.matrixAutoUpdate = false; g.userData.fire = { on: "chest", sx, o: add(c, [0, -2.6, 0]) }; chest.add(g); mesh(flameShape(2.9, 11), mat("glow"), g, false); fl.push([g, add(c, [0, -2.6, 0]), sx]); }
            chestPut("cloth", tube([[sx * 5.6, -3, -8.2], [sx * 6.2, 2, -5], [sx * 6.3, 3, -0.4], [sx * 6.3, 0.6, 4.8], [sx * 6.5, -5, 8], [sx * 7, -11, 7.9], [sx * 8.8, -15, 3.6], [sx * 7.6, -15.6, -6]], [1.3, 0.62], dk, { nu: 8, nv: 36, hint: (t) => { const a = mixN(-1.3, 2.9, t); return t > 0.8 ? [sx, 0, 0.3] : [sx * 0.15, Math.cos(a), Math.sin(a) + 0.2]; } }));
        }
        chestPut("metal", ell([0, -9, -10.6], [4, 4.6, 2], dk, { nu: 18, nv: 14, e: 0.5, ey: 0.5 }));
        return (b, t) => fl.forEach(([g, c, sx]) => { const k = 0.8 + 0.18 * Math.sin(t * 27 + sx) + 0.1 * Math.sin(t * 47); setFrame(g, c, [[1, 0, 0], [0, -k, 0], [0, 0, -1]]); });
    }
    if (o.x === 4) {   // wings: rows of feathers from a curved bone
        if (shapes) return null;
        const pearl = rgb("#EEF4FF"), blue = rgb("#8FB4E8"), gold = rgb("#F2B33D"), ws = [];
        for (const sx of [1, -1]) {
            const g = new T.Group(); g.matrixAutoUpdate = false; g.userData.wing = sx; chest.add(g); const sh = [], bone = G.curve([[0, 0, 0], [sx * 7, 6.4, -1.2], [sx * 15, 9.4, -2.4], [sx * 22.5, 8, -3]]);
            const feathers = (n, l0, l1, w, z, c0, c1, a0, a1) => { for (let i = 0; i < n; i++) { const t = (i + 0.6) / n, p = bone(t), l = mixN(l0, l1, Math.sin(t * 2.2)), a = mixN(a0, a1, t) * D2R, d = [sx * Math.sin(a), -Math.cos(a), 0], q = add(p, [0, 0, z + i * 0.05]); sh.push(tube([q, add(add(q, mul(d, l * 0.55)), [sx * 0.6, 0, -0.5]), add(q, mul(d, l))], (v) => { const k = Math.sin(Math.PI * Math.min(0.94, 0.16 + v * 0.8)); return [w * k, 0.5 * k + 0.1]; }, (u, v) => tint(c0, c1, smooth((v - 0.35) * 1.5)), { nu: 7, nv: 6, hint: [0, 0, -1] })); } };
            feathers(9, 12, 18.5, 2.3, 0.3, pearl, blue, -8, 62); feathers(8, 8, 12, 2.1, -0.6, light(pearl, 0.3), pearl, -4, 56); feathers(7, 4.5, 6.6, 1.9, -1.4, [1, 1, 1], light(pearl, 0.4), 0, 48);
            sh.push(tube((t) => add(bone(t), [0, 0.3, -1]), (t) => 1.7 - 0.7 * t, [1, 1, 1], { nu: 12, nv: 20 }));
            mesh(merge(sh), mat("cloth", { two: true }), g); mesh(ell([sx * 0.4, 0.2, -1.4], [1.9, 1.9, 1.5], gold, { nu: 14, nv: 10 }), mat("metal"), g); ws.push([g, sx]);
        }
        return (b, t) => ws.forEach(([g, sx]) => { const f = 14 + 13 * Math.sin(t * 3.2); setFrame(g, [sx * 3, -4, -8.2], turned(WORLD, [6, sx * f, sx * (3 + 3 * Math.sin(t * 3.2 - 0.7))])); });
    }
    return null;
}
