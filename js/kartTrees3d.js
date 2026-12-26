/* ==========================================
   Anchor Board — the woods, the trees and everything that grows in kart country (Dec 26 2026, QUEUE 404). Where the trees stand is said by the areas (js/kartThings.js put.tree; most of them by js/kartWoods.js), so a kart
   and a picture always agree; here they are drawn. The tall grass, ferns and flowers beside the roads are only for looks and are sown here.
     makeTrees(T, M, { A, S, world, dressed, rank, calm, rest }) -> { group, tick(dt, t, P) (P: { x, y, z: the camera, look: which way it looks }), tier(k), end(), info() }
     kinds of tree: "pine" (h: how tall), "tree" (broad), "oval" (narrow), "palm", "shrub" (h: how wide from its middle), "flower" (h: how tall)

   How: every kind is one shape drawn many times in one go. Each has three ways to be drawn, and going from one to the next can't be seen:
     near     every bough. As it gets further off half of its boughs shrink away and the others grow to fill their places (vertex shader, by distance), until it is just the same as
     mid      only the boughs that stay. This is also what casts the baked shadow.
     far      one upright card with a picture of that very tree on it, seen from the side you see it from (eight sides, drawn into one picture once, when the first frame is drawn): two triangles each, so a wood of
              a thousand trees costs less than one signpost.
   The land is divided into squares (TILE); a few times a second only the trees in squares in view are sorted into those three. Light: the baked sun shadow is read once for each corner, a crown's width toward the
   sun, so a tree stands in the shade of the mountain or of its neighbors but not in its own. The boughs and leaves are cut out of one sheet: art/hall/plants.webp (js/outsidePlants.js's own) with fir boughs and ferns,
   drawn here, under it.
========================================== */
import { AIR } from "./coastLight.js?v=8";
import { ROADS } from "./kartMap.js?v=1";
import { JUMPS } from "./kartFun.js?v=1";
const TAU = Math.PI * 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, t) => a + (b - a) * t, ease = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };
const dice = (s) => { let r = s % 2147483647 || 7; return () => (r = (r * 16807) % 2147483647) / 2147483647; }, V = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit: (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
/** By level: how far the near ones go, how far the mid ones, how far grass and flowers go, how far shrubs, how many of the grass are drawn, how far the dark on the ground under a tree. */
const HOW = [{ near: 1700, mid: 3400, grass: 2300, shrub: 4200, much: 1, foot: 4200 }, { near: 1000, mid: 2300, grass: 1600, shrub: 3000, much: 0.72, foot: 3000 }, { near: 0, mid: 1350, grass: 1000, shrub: 1900, much: 0.4, foot: 1500 }], TILE = 1250;

/* ---------- the sheet: 2048 x 2048 (half that below High). The upper half is js/outsidePlants.js's; the lower half is drawn here ---------- */
const SHEET = 2048, CELLS = { frond: [0, 0, 1024, 256], frond2: [0, 256, 1024, 256], leaves: [1024, 0, 512, 512], leaves2: [1536, 0, 512, 512], shrub: [0, 512, 512, 512], pink: [512, 512, 256, 256], gold: [768, 512, 256, 256], violet: [512, 768, 256, 256], white: [768, 768, 256, 256], grass: [1024, 512, 512, 256], grass2: [1024, 768, 512, 256], bark: [1536, 512, 256, 482], palmbark: [1792, 512, 256, 482], fir: [0, 1024, 512, 256], fir2: [512, 1024, 512, 256], top: [1024, 1024, 256, 256], deep: [1280, 1024, 256, 256], fern: [0, 1280, 512, 256], broom: [512, 1280, 256, 256], heather: [768, 1280, 256, 256] };
const cell = (n, pad = 5) => { const [x, y, w, h] = CELLS[n]; return { u0: (x + pad) / SHEET, u1: (x + w - pad) / SHEET, v0: 1 - (y + h - pad) / SHEET, v1: 1 - (y + pad) / SHEET }; };
/** A fir bough lying along +x from (0, 0): L long, twigs to both sides, needles on each, dark first and light last. */
function bough(g, L, wide, rnd, tone = 0) {
    const col = (k) => `hsl(${mix(158, 86, k) + tone},${mix(30, 38, k)}%,${mix(8, 37, k * k * 0.75 + k * 0.25)}%)`, twig = (x0, y0, ang, len, k0) => { const n = Math.max(6, Math.round(len / 4.2)), c = Math.cos(ang), s = Math.sin(ang); for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + c * len * u, y = y0 + s * len * u, l = mix(17, 9, u) * (0.75 + 0.5 * rnd()); for (const e of [1, -1]) { const a = ang + e * mix(0.85, 0.42, u) + (rnd() - 0.5) * 0.4; g.strokeStyle = col(clamp(k0 + 0.5 * u * u + (rnd() - 0.5) * 0.34, 0, 1)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } } };
    g.lineCap = "round"; for (const [pass, w, k0] of [[0, 5.6, 0.0], [1, 3.2, 0.22], [2, 2.5, 0.42]]) { g.lineWidth = w; const n = 17; for (let i = 0; i < n; i++) { const u = (i + 0.33 * pass) / n, x = L * (0.01 + 0.88 * u), len = wide * (u < 0.24 ? mix(0.6, 1, u / 0.24) : mix(1, 0.17, (u - 0.24) / 0.76)) * (0.8 + 0.36 * rnd()) * [1.03, 0.94, 0.8][pass]; for (const e of [1, -1]) twig(x, e * 2, e * (mix(0.98, 0.6, u) + 0.16 * (rnd() - 0.5)), len, k0 + 0.12 * u); } twig(0, 0, 0, L * 0.95, k0 + 0.08); }
}
function paintSheet(img, S) {
    const c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"), k = S / SHEET; g.drawImage(img, 0, 0, S, S / 2); g.scale(k, k); const into = (n, f) => { const [x, y, w, h] = CELLS[n]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); }, rnd = dice(4711);
    into("fir", (w, h) => { g.translate(6, h / 2); bough(g, w - 26, h * 0.52, rnd); }); into("fir2", (w, h) => { g.translate(6, h / 2); bough(g, w - 34, h * 0.5, rnd, 9); });
    into("top", (w, h) => { g.translate(w / 2, h); g.rotate(-Math.PI / 2); g.scale(0.5, 0.5); bough(g, h * 2 - 24, h * 0.46, rnd); });   // the leader at the very top
    into("deep", (w, h) => { g.fillStyle = "#132418"; g.fillRect(0, 0, w, h); g.lineWidth = 4; for (let i = 0; i < 900; i++) { const x = rnd() * w, y = rnd() * h, a = Math.PI * (0.25 + 0.5 * rnd()); g.strokeStyle = `hsl(${120 + rnd() * 30},38%,${7 + 14 * rnd()}%)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22); g.stroke(); } });   // the shade inside a pine
    // a clump of ferns from the side: fronds fanned out from one foot
    into("fern", (w, h) => { const [fx, fy, fw, fh] = CELLS.frond.map((q) => q * k); for (const [n, len, l0] of [[9, 0.94, 0.55], [8, 0.8, 0.95]]) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, a = -Math.PI * mix(0.05, 0.95, u) + (rnd() - 0.5) * 0.12, L = h * len * mix(1.0, 0.86, Math.sin(Math.PI * u)) * (0.86 + 0.2 * rnd()); g.save(); g.translate(w / 2 + Math.cos(a) * 6, h + 2); g.rotate(a); g.filter = "none"; g.scale(1, 1); g.globalAlpha = 1; g.drawImage(c, fx, fy, fw, fh, 0, -L * 0.17, L * 1.02, L * 0.34); g.globalCompositeOperation = "source-atop"; g.fillStyle = l0 < 0.7 ? "rgba(14,34,14,.0)" : "rgba(150,170,60,.10)"; g.restore(); } });
    // broom: thin green stems with yellow flowers; heather: the same in violet
    for (const [n, a, b, green] of [["broom", "#E9B92E", "#FBE07A", "#3E6B2C"], ["heather", "#A05CB4", "#D9A2E4", "#47603A"]]) into(n, (w, h) => { for (let i = 0; i < 46; i++) { const x0 = w / 2 + (rnd() - 0.5) * w * 0.34, x1 = w / 2 + (x0 - w / 2) * 2.3 + (rnd() - 0.5) * 30, y1 = h * mix(0.1, 0.5, Math.abs(x1 - w / 2) / (w / 2)) + rnd() * 34, at = (t) => [mix(x0, x1, t * t), mix(h, y1, t)]; g.strokeStyle = green; g.lineWidth = 4.5; g.beginPath(); g.moveTo(...at(0)); for (let t = 0.2; t <= 1.01; t += 0.2) g.lineTo(...at(t)); g.stroke(); for (let t = 0.4 + 0.2 * rnd(); t < 1; t += 0.075) { const [x, y] = at(t); g.fillStyle = rnd() < 0.5 ? a : b; g.beginPath(); g.arc(x + (rnd() - 0.5) * 10, y + (rnd() - 0.5) * 6, 4.5 + 3 * rnd(), 0, TAU); g.fill(); } } });
    return c;
}

/* ---------- shapes. Each corner: anchor (what it hangs on), off (from there to the corner; w: 1 a bough that stays, 0 one that shrinks away), normal, uv, aux [how open to the sky (under 0: bark), how loose, when it flutters, how high up 0 to 1] ---------- */
function shape() {
    const P = [], O = [], N = [], U = [], X = [], I = [], me = {
        dot(p, o, stay, n, u, a) { P.push(...p); O.push(...o, stay); N.push(...n); U.push(...u); X.push(...a); return P.length / 3 - 1; }, tri(...i) { I.push(...i); },
        /** A stem along pts, r(t) thick. */
        stem(pts, r, nu, c, high, stay = 1) { const n = pts.length; let last = null; pts.forEach((p, i) => { const d = V.unit(V.add(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)], -1)), x = V.unit(V.cross(Math.abs(d[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], d)), z = V.cross(d, x), R = r(i / (n - 1)), row = []; for (let k = 0; k <= nu; k++) { const a = (TAU * k) / nu, q = [0, 1, 2].map((j) => x[j] * Math.cos(a) + z[j] * Math.sin(a)); row.push(me.dot(p, q.map((v) => v * R), stay, q, [mix(c.u0, c.u1, k / nu), mix(c.v0, c.v1, i % 2)], [-mix(0.55, 1, i / (n - 1)), 0, 0, high(p)])); } if (last) for (let k = 0; k < nu; k++) me.tri(last[k], row[k + 1], last[k + 1], last[k], row[k], row[k + 1]); last = row; }); },
        /** A flat picture hung on o: corners off it (going round), its normals, light and looseness by corner. */
        card(o, corners, stay, ns, us, ax) { const k = corners.map((q, i) => me.dot(o, q, stay, ns[i], us[i], ax[i])); me.tri(k[0], k[1], k[2], k[0], k[2], k[3]); },
        /** A lump: the dark inside of a crown, so nobody sees through it. */
        lump(o, r, nu, nv, c, ao, high, stay = 1) { const g = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = (TAU * i) / nu, b = Math.PI * (j / nv - 0.5), d = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]; g.push(me.dot(o, [d[0] * r[0], d[1] * r[1], d[2] * r[2]], stay + 0.25, d, [mix(c.u0, c.u1, 0.2 + 0.3 * [0, 1, 2, 1][i % 4]), mix(c.v0, c.v1, 0.2 + 0.6 * (j / nv))], [ao * mix(0.55, 1, j / nv), 0.1, a, high(V.add(o, d.map((q, x) => q * r[x])))])); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; if (j) me.tri(g[a], g[a + 1], g[b + 1]); if (j < nv - 1) me.tri(g[a], g[b + 1], g[b]); } },
        get: () => ({ P, O, N, U, X, I }),
    }; return me;
}
/** The same shape with only what stays. */
function plainer({ P, O, N, U, X, I }) { const to = new Map(), q = { P: [], O: [], N: [], U: [], X: [], I: [] }; for (let t = 0; t < I.length; t += 3) { if (O[I[t] * 4 + 3] < 0.5) continue; for (let j = 0; j < 3; j++) { const v = I[t + j]; let k = to.get(v); if (k === undefined) { to.set(v, (k = to.size)); q.P.push(...P.slice(v * 3, v * 3 + 3)); q.O.push(...O.slice(v * 4, v * 4 + 4)); q.N.push(...N.slice(v * 3, v * 3 + 3)); q.U.push(...U.slice(v * 2, v * 2 + 2)); q.X.push(...X.slice(v * 4, v * 4 + 4)); } q.I.push(k); } } return q; }
const spread = (n, seed) => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996 + seed; return [r * Math.sin(a), y, r * Math.cos(a)]; });
/** How tall each is made, how much room it takes from its middle at that height (for its picture), how much the wind moves its top and its loose ends, how much its boughs grow when half of them are gone, how wide the dark under it. */
const KIND = { pine: { h: 100, w: 27, sway: 1.5, loose: 1.0, grow: 0.42, foot: 25 }, tree: { h: 100, w: 48, sway: 1.6, loose: 1.5, grow: 0.36, foot: 44 }, oval: { h: 100, w: 32, sway: 2, loose: 1.4, grow: 0.36, foot: 30 }, palm: { h: 100, w: 50, sway: 3, loose: 3, grow: 0.12, foot: 22 }, shrub: { h: 20, w: 20, sway: 0.7, loose: 0.8, grow: 0, foot: 24 } }, ORDER = ["pine", "tree", "oval", "palm"];
const MAKE = {
    /** A pine, 100 tall: a bare foot, tiers of drooping boughs, each a card with a fold along it, a dark inside. */
    pine(L) {
        const s = shape(), rnd = dice(53), hi = (p) => clamp(p[1] / 100, 0, 1), F = [cell("fir", 3), cell("fir2", 3)], T0 = cell("top", 4), D = cell("deep", 20), B = cell("bark", 2), R = (y) => 25 * Math.pow(1 - (y - 12) / 90, 0.86) * (y < 22 ? mix(0.72, 1, (y - 12) / 10) : 1) + 1.2, tiers = L.tiers; s.stem([[0, -7, 0], [0, 6, 0], [0, 52, 0]], (t) => mix(2.5, 1.2, t) + (t < 0.1 ? 0.9 : 0), L.stem, B, hi);
        for (const [y0, y1, r0] of [[13, 56, 0.46], [42, 88, 0.36]]) { const n = 5, a0 = y0; for (let i = 0; i < n; i++) { const p = (j) => { const a = a0 + (TAU * j) / n, r = R(y0) * r0; return [Math.sin(a) * r, 0, Math.cos(a) * r]; }, q = p(i), e = p(i + 1), m = V.unit(V.add(q, e)), nn = (d) => V.unit([d[0], 6, d[2]]); const k = [s.dot([0, y0, 0], q, 1.25, nn(q), [D.u0, D.v0], [0.3, 0, 0, hi([0, y0, 0])]), s.dot([0, y0, 0], e, 1.25, nn(e), [D.u1, D.v0], [0.3, 0, 0, hi([0, y0, 0])]), s.dot([0, y1, 0], [0, 0, 0], 1.25, nn(m), [(D.u0 + D.u1) / 2, D.v1], [0.62, 0, 0, hi([0, y1, 0])])]; s.tri(...k); } }
        let turn = 0; for (let i = 0; i < tiers; i++) {
            const u = i / (tiers - 1), y = mix(17, 91, Math.pow(u, 0.94)), r = R(y), n = Math.max(3, Math.round(mix(L.boughs, 4.4, Math.pow(u, 1.3)))), droop = mix(0.5, -0.16, u); turn += 1.05;
            for (let b = 0; b < n; b++) {
                const a = turn + (TAU * b) / n + (rnd() - 0.5) * 0.34, len = r * (0.94 + 0.3 * rnd()), wide = Math.min(len * 0.86, (TAU * r) / n * 1.02) * 0.5, d = droop + (rnd() - 0.5) * 0.14, out = [Math.sin(a) * Math.cos(d), -Math.sin(d), Math.cos(a) * Math.cos(d)], side = [Math.cos(a), 0, -Math.sin(a)], up = V.unit(V.cross(out, side)), U1 = up[1] < 0 ? up.map((q) => -q) : up, stay = (b + i) % 2 === 0 || n < 4 ? 1 : 0, c = F[(b + i) % 2], o = [0, y + (rnd() - 0.5) * 3, 0], ph = rnd() * TAU, fold = 0.3 * wide, dark = mix(0.72, 1, u);
                const at = (t, k) => { const drop = -0.16 * len * t * t; return [0, 1, 2].map((q) => out[q] * len * t + side[q] * wide * k * (t < 0.5 ? 0.92 : 1) - U1[q] * fold * Math.abs(k) + (q === 1 ? drop : 0)); }, nn = (k) => V.unit([out[0] * 0.75 + side[0] * k * 0.45, 0.62 + 0.25 * u, out[2] * 0.75 + side[2] * k * 0.45]), ax = (t) => [mix(0.4, 1, t) * dark, t * 0.8, ph, hi(o)];
                if (L.fold) for (const k of [1, -1]) s.card(o, k > 0 ? [at(0.03, 0), at(1, 0), at(1, 1), at(0.03, 1)] : [at(0.03, -1), at(1, -1), at(1, 0), at(0.03, 0)], stay, k > 0 ? [nn(0), nn(0), nn(1), nn(1)] : [nn(-1), nn(-1), nn(0), nn(0)], k > 0 ? [[c.u0, (c.v0 + c.v1) / 2], [c.u1, (c.v0 + c.v1) / 2], [c.u1, c.v1], [c.u0, c.v1]] : [[c.u0, c.v0], [c.u1, c.v0], [c.u1, (c.v0 + c.v1) / 2], [c.u0, (c.v0 + c.v1) / 2]], [ax(0.03), ax(1), ax(1), ax(0.03)]);
                else s.card(o, [at(0.03, -1), at(1, -1), at(1, 1), at(0.03, 1)], stay, [nn(-1), nn(-1), nn(1), nn(1)], [[c.u0, c.v0], [c.u1, c.v0], [c.u1, c.v1], [c.u0, c.v1]], [ax(0.03), ax(1), ax(1), ax(0.03)]);
            }
        }
        for (const a of [0.4, 0.4 + Math.PI / 2]) { const w = 5.2, x = [Math.cos(a), 0, -Math.sin(a)], o = [0, 84, 0], n0 = V.unit([Math.sin(a) * 0.4, 0.8, Math.cos(a) * 0.4]), c = [[-w, 0], [w, 0], [w, 18], [-w, 18]].map(([k, y]) => [x[0] * k, y, x[2] * k]); s.card(o, c, 1.25, [n0, n0, n0, n0], [[T0.u0, T0.v0], [T0.u1, T0.v0], [T0.u1, T0.v1], [T0.u0, T0.v1]], [0.7, 0.7, 1, 1].map((q) => [q, 0.3, a, 0.95])); }
        return s.get();
    },
    crown(s, heads, many, c, rnd, o) {
        const mid = o.mid, whole = heads.reduce((n, q) => n + q[3] * q[3], 0), hi = (p) => clamp(p[1] / 100, 0, 1), lo = Math.min(...heads.map((q) => q[1] - q[3] * q[4])), top = Math.max(...heads.map((q) => q[1] + q[3] * q[4]));
        heads.forEach(([x, y, z, r, f]) => s.lump([x, y - r * 0.05, z], [r * 0.76, r * 0.72 * f, r * 0.76], 5, 3, c, 0.5, hi));
        let n1 = 0; for (const [x, y, z, r, f] of heads) for (const d of spread(Math.max(4, Math.round((many * r * r) / whole)), rnd() * 9)) {
            const e = r * (0.72 + 0.26 * rnd()), p = [x + d[0] * e, y + d[1] * e * f, z + d[2] * e]; if (d[1] < -0.78 || heads.some((q) => q[3] !== r && Math.hypot(p[0] - q[0], (p[1] - q[1]) / q[4], p[2] - q[2]) < q[3] * 0.6)) continue;
            const face = V.unit([d[0] + (rnd() - 0.5) * 0.6, d[1] * 0.85 + 0.14 + (rnd() - 0.5) * 0.6, d[2] + (rnd() - 0.5) * 0.6]), h = (o.size * (0.82 + 0.4 * rnd())) / 2, spin = rnd() * TAU, ph = rnd() * TAU, x0 = V.unit(V.cross(Math.abs(face[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], face)), y0 = V.cross(face, x0), stay = n1++ % 2 ? 0 : 1, k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const a = i * Math.cos(spin) - j * Math.sin(spin), b = i * Math.sin(spin) + j * Math.cos(spin); return [0, 1, 2].map((q) => (x0[q] * a + y0[q] * b) * h); });
            const at = k.map((q) => V.add(p, q)); s.card(p, k, stay, at.map((q) => V.unit(V.add(V.unit([q[0] - x, (q[1] - y) / f + r * 0.12, q[2] - z]), V.unit([q[0] - mid[0], q[1] - mid[1], q[2] - mid[2]]), 0.7))), [[c.u0, c.v0], [c.u1, c.v0], [c.u1, c.v1], [c.u0, c.v1]], at.map((q, i) => [mix(0.5, 1, ease((p[1] - lo) / (top - lo))) * mix(0.74, 1, clamp(Math.hypot(q[0] - x, q[1] - y, q[2] - z) / r, 0, 1)), 0.6 + 0.3 * (i % 2), ph, hi(q)]));
        }
    },
    /** A broad leafy tree, 100 tall. */
    tree(L) { const s = shape(), rnd = dice(77), B = cell("bark", 2), hi = (p) => clamp(p[1] / 100, 0, 1), heads = [[0, 76, 0, 24, 0.86], [22, 62, 8, 21, 0.84], [-20, 64, 15, 20.5, 0.84], [-17, 60, -18, 20.5, 0.82], [14, 61, -21, 19.5, 0.84]]; s.stem([[0, -8, 0], [0.5, 5, 0], [1.2, 34, 0], [0.4, 62, 0]], (t) => 4.1 - 1.7 * t + (t < 0.2 ? 2.4 : 0), L.stem, B, hi); if (L.limbs) for (const i of [1, 2, 4]) { const q = heads[i]; s.stem([[1, 30, 0], [q[0] * 0.75, q[1] - 6, q[2] * 0.75]], (t) => 2.2 - 1.4 * t, 4, B, hi, 0.25); } MAKE.crown(s, heads, L.tree, cell("leaves", 8), rnd, { mid: [0, 52, 0], size: 226 / Math.sqrt(L.tree) }); return s.get(); },
    /** A taller, narrower one. */
    oval(L) { const s = shape(), rnd = dice(131), B = cell("bark", 2), hi = (p) => clamp(p[1] / 100, 0, 1), heads = [[0, 84, 0, 14, 1.12], [4, 68, -3, 17.5, 1], [-6, 55, 4, 17, 0.95], [6, 45, 6, 15.5, 0.9]]; s.stem([[0, -8, 0], [0.3, 5, 0], [-0.6, 40, 0]], (t) => 3 - 1.1 * t + (t < 0.2 ? 1.4 : 0), L.stem, B, hi); MAKE.crown(s, heads, L.oval, cell("leaves2", 8), rnd, { mid: [0, 52, 0], size: 196 / Math.sqrt(L.oval) }); return s.get(); },
    /** A coconut palm: a curved trunk, fronds in two rings. */
    palm(L) {
        const s = shape(), rnd = dice(41), hi = (p) => clamp(p[1] / 100, 0, 1), C = cell("palmbark", 2), way = (t) => [0, -5 + 93 * t, 15 * t * t * (1.25 - 0.25 * t)]; s.stem([0, 0.08, 0.4, 0.72, 1].map(way), (t) => 2.1 + 1.0 * (1 - t) + 2.4 * Math.pow(1 - t, 8) + (t > 0.9 ? 0.9 : 0), L.stem, C, hi); const top = way(1), f1 = cell("frond", 3), f2 = cell("frond2", 3), all = L.fronds;
        for (let i = 0; i < all; i++) {
            const stay = i % 3 === 2 ? 0 : 1, q = i / (all - 1), a = i * 2.39996 + rnd() * 0.25, old = q > 0.76, up = mix(1.1, -0.42, Math.pow(q, 0.85)) + (rnd() - 0.5) * 0.16, len = mix(41, 53, Math.sin(Math.PI * Math.min(1, q * 1.15))) * (0.92 + 0.16 * rnd()), wide = len * 0.44, c = old ? f2 : f1, dx = Math.sin(a), dz = Math.cos(a), J = 3, ph = rnd() * TAU, fall = mix(1.5, 1.05, q) + 0.25 * rnd(); let row = null, p = [0, -q * 2.4, 0], ang = up;
            for (let j = 0; j <= J; j++) {
                const t = j / J, d = [dx * Math.cos(ang), Math.sin(ang), dz * Math.cos(ang)], x = [dz, 0, -dx], nr = V.unit(V.cross(d, x)), nn = nr[1] < 0 ? nr.map((v) => -v) : nr, sag = mix(0.34, 0.8, t) * (old ? 1.25 : 1), w = wide / 2, u = mix(c.u0, c.u1, t), ao = mix(0.5, 1, clamp(t * 1.8, 0, 1)) * mix(1, 0.62, q), edge = (k) => V.add(V.add(p, x, k * w * Math.cos(sag)), nn, -w * Math.sin(sag)), soft = (k) => V.unit([nn[0] * 0.8 + x[0] * k * 0.55 + dx * 0.25, nn[1] * 0.8 + 0.25, nn[2] * 0.8 + x[2] * k * 0.55 + dz * 0.25]);
                const r = [s.dot(top, edge(1), stay, soft(1), [u, c.v1], [ao, t, ph, 0.93]), s.dot(top, p, stay, soft(0), [u, (c.v0 + c.v1) / 2], [ao * 0.92, t, ph, 0.93]), s.dot(top, edge(-1), stay, soft(-1), [u, c.v0], [ao, t, ph + 0.5, 0.93])]; if (row) for (const k of [0, 1]) s.tri(row[k], row[k + 1], r[k + 1], row[k], r[k + 1], r[k]); row = r; p = V.add(p, d, len / J); ang -= (fall / J) * (0.55 + 0.9 * t);
            }
        }
        for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; s.lump(V.add(top, [4 * Math.sin(a), -3.4, 4 * Math.cos(a)]), [2.7, 3, 2.7], 4, 2, { u0: C.u0, u1: C.u1, v0: C.v0, v1: C.v0 + 0.02 }, 0.7, hi, -0.25); }
        return s.get();
    },
    /** A round shrub, 20 from its middle to its edge. */
    shrub(L) { const s = shape(), rnd = dice(19), c = cell("shrub", 8), heads = [[0, 12, 0, 13.5, 0.95], [10, 8, 4, 10.5, 0.9], [-8, 8.5, 6, 11, 0.9]], hi = (p) => clamp(p[1] / 60, 0, 1); heads.forEach(([x, y, z, r, f]) => s.lump([x, y - 1, z], [r * 0.8, r * 0.78 * f, r * 0.8], 5, 2, c, 0.46, hi)); let n = 0; for (const [x, y, z, r, f] of heads) for (const d of spread(Math.round((L.shrub * r * r) / 400), rnd() * 9)) { if (d[1] < -0.5) continue; const p = [x + d[0] * r * 0.84, y + d[1] * r * 0.8 * f, z + d[2] * r * 0.84], face = V.unit([d[0] + (rnd() - 0.5) * 0.5, d[1] + 0.2, d[2] + (rnd() - 0.5) * 0.5]), h = (72 / Math.sqrt(L.shrub)) * (0.5 + 0.2 * rnd()), x0 = V.unit(V.cross(Math.abs(face[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], face)), y0 = V.cross(face, x0), ph = rnd() * TAU, k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [0, 1, 2].map((q) => (x0[q] * i + y0[q] * j) * h)), at = k.map((q) => V.add(p, q)); s.card(p, k, 1.25, at.map((q) => V.unit([q[0], q[1] + 4, q[2]])), [[c.u0, c.v0], [c.u1, c.v0], [c.u1, c.v1], [c.u0, c.v1]], at.map((q) => [clamp(0.45 + q[1] / 34, 0.4, 1), 0.5, ph, hi(q)])); n++; } void n; return s.get(); },
};
/** How finely each is made: High, Medium, Low. */
const FINE = [{ tiers: 11, boughs: 8, fold: true, stem: 7, tree: 62, oval: 48, limbs: true, fronds: 19, shrub: 24 }, { tiers: 9, boughs: 7, fold: true, stem: 6, tree: 48, oval: 38, limbs: false, fronds: 16, shrub: 17 }, { tiers: 8, boughs: 6, fold: false, stem: 4, tree: 34, oval: 28, limbs: false, fronds: 12, shrub: 10 }];

/* ---------- how they are drawn ---------- */
const HEAD = `uniform vec3 sunD,sunC,skyC,lowC;uniform highp sampler2DShadow shT;uniform mat4 shM;uniform float shK,wt;attribute vec4 iA,iB;
float sunV(vec3 w){if(shK<.5)return 1.;vec3 q=(shM*vec4(w,1.)).xyz*.5+.5;if(min(min(q.x,q.y),min(1.-q.x,1.-q.y))<.002||q.z>1.)return 1.;return texture(shT,q);}
vec3 shade(float h,float r){return mix(vec3(1.13,1.05,.72),vec3(.82,.95,1.06),h)*(.84+.3*r);}
vec3 lightOn(vec3 n,vec3 w,float ao,float leaf,float s){float d=dot(n,sunD),t=max(0.,dot(normalize(w-cameraPosition),sunD));return mix(lowC,skyC,n.y*.5+.5)*ao*1.35+sunC*s*mix(1.,ao,.75)*(mix(max(0.,d),clamp(d*.72+.28,0.,1.),leaf)+leaf*t*t*t*.5*ao);}
`;
/** iA: where it stands and how big; iB: cosine and sine of its turn, how wide for its height, and its own number 0 to 1. how: sway, loose, grow, its crown's radius (all at the size it is made). d01: from where to where half its boughs go. */
const VERT = HEAD + `uniform vec4 how;uniform vec2 d01;attribute vec4 off,aux;varying vec2 q;varying vec3 li,w;
#ifdef EDGE
varying float lf;
#endif
void main(){float m=smoothstep(d01.x,d01.y,distance(cameraPosition.xz,iA.xz)),g=off.w>1.1?1.:off.w>.5?1.+m*how.z:off.w>-.1?1.-m:1.;vec3 p=position+off.xyz*g,n=normal;p.xz*=iB.z;
p=vec3(p.x*iB.x+p.z*iB.y,p.y,p.z*iB.x-p.x*iB.y);n=vec3(n.x*iB.x+n.z*iB.y,n.y,n.z*iB.x-n.x*iB.y);
float ph=dot(iA.xz,vec2(.0031,.0043)),b=aux.w*aux.w,gust=.5+.5*sin(dot(iA.xz,vec2(.0011,.0008))-wt*.9+sin(iA.z*.0009+wt*.21)*1.7),s=.45*gust+.3*sin(wt*.8+ph*3.)+.14*sin(wt*1.7+ph*5.);p.xz+=vec2(.8,.6)*(.3+s)*b*how.x;
float f=sin(wt*2.1+aux.z+ph)*.6+sin(wt*4.3+aux.z*2.3+ph)*.4;p+=vec3(f*.3,f,f*.25)*aux.y*aux.y*how.y*(.35+.65*gust);
w=iA.xyz+p*iA.w;float leaf=step(0.,aux.x);vec3 u=vec3(1.);if(leaf>.5)u=shade(iB.w,fract(iB.w*7.31));li=lightOn(n,w,abs(aux.x),leaf,sunV(w+sunD*how.w*iA.w*1.15+vec3(0.,6.,0.)))*u;q=uv;
#ifdef EDGE
lf=leaf;
#endif
gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const CUT = `uniform sampler2D pic;uniform float dots;varying vec2 q;
vec4 leafAt(float up){vec4 t=texture2D(pic,q);vec2 x=dFdx(q)*dots,y=dFdy(q)*dots;float l=max(0.,.5*log2(max(dot(x,x),dot(y,y))));vec3 c=t.rgb/max(t.a,.02);return vec4(c*c,t.a*(1.+l*up));}
#ifdef SOFT
#define CLIP(a) a=(a-.45)/max(fwidth(a),.0001)+.5;if(a<.03)discard;a=min(a,1.);
#else
#define CLIP(a) if(a<.45)discard;a=1.;
#endif
`;
/** EDGE: a leafy card seen from its side would be a long streak, so it fades before it gets there (not bark, and not boughs and fronds, which lie flat). */
const FRAG = AIR + CUT + `varying vec3 li,w;
#ifdef EDGE
varying float lf;
#endif
void main(){vec4 c=leafAt(.27);float a=c.a;
#ifdef EDGE
if(lf>.5)a*=smoothstep(.1,.34,abs(dot(normalize(cross(dFdx(w),dFdy(w))),normalize(cameraPosition-w))));
#endif
CLIP(a)gl_FragColor=vec4(done(c.rgb*li,w).rgb,a);}`;
/** One tree's picture from one side, into the sheet of far trees: 8 sides across, the kinds down. How bright it is by itself and how open to the sky, in one; the light comes when it is drawn. */
const SIDES = 8, SNAP_V = `attribute vec4 off,aux;attribute float iS;uniform vec4 how;uniform vec3 size;varying vec2 q;varying float ao;void main(){float g=off.w>1.1?1.:off.w>.5?1.+how.z:off.w>-.1?0.:1.,a=iS*${(TAU / SIDES).toFixed(6)};vec3 p=position+off.xyz*g;float c=cos(a),s=sin(a),x=p.x*c-p.z*s,z=p.x*s+p.z*c;q=uv;ao=abs(aux.x);
gl_Position=vec4(((clamp(x/size.x,-.98,.98)*.5+.5+iS)/${SIDES}.)*2.-1.,((clamp(p.y/size.y,0.,1.)+size.z)/${ORDER.length}.)*2.-1.,-z/400.,1.);}`, SNAP_F = CUT + "varying float ao;void main(){vec4 c=leafAt(.12);if(c.a<.4)discard;gl_FragColor=vec4(sqrt(c.rgb*ao),1.);}";
/** Far trees: one card each that turns to face you. iB: its turn, its kind, how wide, its own number. */
const FAR_V = HEAD + `uniform vec3 sizes[${ORDER.length}];varying vec2 q,e;varying vec3 w,amb,hue,rt,to;varying float s;flat varying float row;
void main(){vec3 z=sizes[int(iB.y+.5)];vec2 d=normalize(cameraPosition.xz-iA.xz);to=vec3(d.x,0.,d.y);rt=vec3(d.y,0.,-d.x);w=iA.xyz+(rt*position.x*z.x*iB.z+vec3(0.,uv.y*z.y,0.))*iA.w;float side=floor(mod((atan(d.x,d.y)-iB.x)*${(SIDES / TAU).toFixed(6)}+.5,${SIDES}.));q=vec2((uv.x*.98+.01+side)/${SIDES}.,(uv.y*.995+iB.y)/${ORDER.length}.);e=vec2(position.x,uv.y);
s=sunV(iA.xyz+vec3(0.,z.y*iA.w*.62,0.)+sunD*z.x*iA.w*1.2);hue=shade(iB.w,fract(iB.w*7.31));row=iB.y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const FAR_F = AIR + CUT + `uniform vec3 _;varying vec2 e;varying vec3 w,amb,hue,rt,to;varying float s;flat varying float row;void main(){vec4 c=leafAt(.2);float a=c.a;CLIP(a)
vec3 n=normalize(rt*e.x*1.1+to*sqrt(max(0.,1.-e.x*e.x))*.8+vec3(0.,row<.5?.62:mix(-.1,1.1,e.y),0.));float d=dot(n,sunD),t=max(0.,dot(normalize(w-cameraPosition),sunD));vec3 l=mix(lowC,skyC,n.y*.5+.5)*1.35+sunC*s*(clamp(d*.72+.28,0.,1.)+t*t*t*.42);gl_FragColor=vec4(done(c.rgb*l*hue,w).rgb,a);}`;
/** Grass, ferns and flowers: two crossed pictures. iB: turn, which picture, how wide for its height, its own number. They grow out of the ground as you come near (d01: gone at, whole at). */
const TUFTS = ["grass", "grass2", "fern", "broom", "heather", "pink", "gold", "violet", "white"], WIDE = [2, 2, 2, 1, 1, 1, 1, 1, 1];
const TUFT_V = HEAD + `uniform vec2 d01;uniform vec4 cells[${TUFTS.length}];varying vec2 q;varying vec3 li,w;void main(){float k=smoothstep(d01.x,d01.y,distance(cameraPosition.xz,iA.xz)),c=cos(iB.x),s=sin(iB.x);vec4 z=cells[int(iB.y+.5)];vec3 p=position;p.x*=iB.z;p.z*=iB.z;p=vec3(p.x*c+p.z*s,p.y*k,p.z*c-p.x*s);
float ph=dot(iA.xz,vec2(.011,.017)),g=.5+.5*sin(dot(iA.xz,vec2(.0032,.0024))-wt*1.3+sin(iA.z*.002+wt*.3)*1.6);p.xz+=vec2(.8,.6)*(.08+.16*g+.05*sin(wt*2.6+ph))*uv.y*uv.y;w=iA.xyz+p*iA.w;q=mix(z.xy,z.zw,uv);
float su=sunV(w+vec3(0.,26.,0.)+sunD*30.);li=lightOn(vec3(0.,1.,0.),w,mix(.5,1.,uv.y),1.,su)*mix(vec3(1.),shade(iB.w,fract(iB.w*7.31))*1.12,iB.y<2.5?1.:.3);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
/** The dark on the ground under a crown, and the needles that lie there. iB: how the ground leans (x, z), how dark, pine or not. Pulled a little toward the eye, so a crease in the ground never cuts it. */
const FOOT_V = "uniform vec2 d01;attribute vec4 iA,iB;varying vec2 e;varying float k,b;void main(){e=position.xz;vec3 w=iA.xyz+vec3(e.x*iA.w,4.-(iB.x*e.x+iB.y*e.y)*iA.w,e.y*iA.w);k=iB.z*smoothstep(d01.x,d01.y,distance(cameraPosition.xz,iA.xz));b=iB.w;vec3 v=normalize(cameraPosition-w);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);vec4 n=projectionMatrix*viewMatrix*vec4(w+v*16.,1.);gl_Position.z=n.z/n.w*gl_Position.w;}";
const FOOT_F = "varying vec2 e;varying float k,b;void main(){float r=1.-dot(e,e);if(r<=0.)discard;float a=k*r*r*(3.-2.*r);gl_FragColor=vec4(mix(vec3(.015,.02,.012),vec3(.10,.058,.03),b)*a,a);}";

export async function makeTrees(T, M, { A, world: W, dressed, rank, calm, rest }) {
    const group = new T.Group(), ends = [], meshes = [], val = (x) => ({ value: x }); group.name = "trees"; let level = rank, dead = false; const L = FINE[rank], S = rank ? 1024 : 2048;
    /* ---------- the pictures ---------- */
    const img = await new Promise((ok, no) => { const m = new Image(), late = setTimeout(() => no(new Error("the plants' picture didn't come")), 15000); m.onload = () => { clearTimeout(late); ok(m); }; m.onerror = () => { clearTimeout(late); no(new Error("the plants' picture didn't come")); }; m.src = new URL("../art/hall/" + (rank ? "plants-s" : "plants") + ".webp?v=1", import.meta.url).href; }); await rest();
    const pic = new T.CanvasTexture(paintSheet(img, S)); Object.assign(pic, { premultiplyAlpha: true, generateMipmaps: true, minFilter: M.LinearMipmapLinearFilter, anisotropy: rank ? 1 : 4, needsUpdate: true }); ends.push(() => pic.dispose()); await rest();
    const far = new M.WebGLRenderTarget(SIDES * (rank ? 128 : 192), ORDER.length * (rank ? 256 : 384), { generateMipmaps: true, minFilter: M.LinearMipmapLinearFilter }); ends.push(() => far.dispose());
    const U = { wt: val(0) }, soft = rank < 2, skin = (vs, fs, u, more = {}, edge = false) => { const m = new T.ShaderMaterial({ uniforms: Object.assign(u, U, A), defines: { ...(soft ? { SOFT: 1 } : {}), ...(edge ? { EDGE: 1 } : {}) }, vertexShader: vs, fragmentShader: fs, side: T.DoubleSide, ...more }); if (soft && !more.transparent) Object.assign(m, { alphaToCoverage: true, blending: 0 }); ends.push(() => m.dispose()); return m; };
    /** A shape that is drawn n times: where and how in iA and iB, filled in while driving. */
    function many(name, at, index, mat, n) { const g = new T.BufferGeometry(); for (const [k, [a, w]] of Object.entries(at)) g.setAttribute(k, new T.Float32BufferAttribute(a, w)); g.setIndex(index); const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), b = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.usage = b.usage = 35048; g.setAttribute("iA", a); g.setAttribute("iB", b); g.isInstancedBufferGeometry = true; g.instanceCount = 0; const x = new T.Mesh(g, mat); x.name = "trees " + name; x.frustumCulled = false; x.matrixAutoUpdate = false; x.visible = false; group.add(x); ends.push(() => g.dispose()); const q = { x, g, a, b, n: 0, most: n, tris: index.length / 3 }; meshes.push(q); return q; }
    const wear = (q) => ({ position: [q.P, 3], off: [q.O, 4], normal: [q.N, 3], uv: [q.U, 2], aux: [q.X, 4] }), show = (q) => { const n = Math.min(q.n, q.most); q.g.instanceCount = n; q.x.visible = n > 0; if (n) for (const a of [q.a, q.b]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }, put = (q, a, o, more) => { if (q.n >= q.most) return; const i = q.n++ * 4, x = q.a.array, y = q.b.array; for (let j = 0; j < 4; j++) { x[i + j] = a[o + j]; y[i + j] = a[o + 4 + j]; } if (more) { y[i] = a[o + 8]; y[i + 1] = more; } };

    /* ---------- where everything stands: numbers in a row for each tree, sorted by squares: x y z size, cos sin wide own, turn, radius ---------- */
    const kinds = {}, tiles = new Map(), own = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); }, tileOf = (x, z) => { const i = Math.floor(x / TILE), j = Math.floor(z / TILE), id = i * 4096 + j; let q = tiles.get(id); if (!q) tiles.set(id, (q = { x: (i + 0.5) * TILE, z: (j + 0.5) * TILE, by: {} })); return q; };
    const NUM = 10, sort = (list, kind) => { const l = list.map((q) => [tileOf(q[0], q[2]), q]); l.sort((a, b) => a[0].x - b[0].x || a[0].z - b[0].z); const D = new Float32Array(l.length * NUM); l.forEach(([t, q], i) => { D.set(q, i * NUM); const r = t.by[kind] || (t.by[kind] = [i, i]); r[1] = i + 1; }); return D; };
    const tufts = []; { const by = {}; for (const t of dressed.trees) { if (t.kind === "flower") { tufts.push([t.x, t.y - 1, t.z, t.h, 0, TUFTS.indexOf(["pink", "gold", "violet", "white"][Math.floor(own(t.z, t.x) * 3.999)]), 1, own(t.x, t.z)]); continue; } const K = KIND[t.kind]; if (!K) continue; const k = t.h / K.h, e = own(t.x, t.z), c = t.kind === "palm" ? 1 : 0.86 + 0.34 * own(t.z, t.x); (by[t.kind] = by[t.kind] || []).push([t.x, t.y, t.z, k, Math.cos(t.turn), Math.sin(t.turn), c, e, t.turn, K.w * k]); } for (const [k, l] of Object.entries(by)) kinds[k] = sort(l, k); } await rest();
    /* ---------- the shapes ---------- */
    const shapes = {}, near = {}, mid = {}; for (const k of [...ORDER, "shrub"]) { if (!kinds[k]) continue; const K = KIND[k], leafy = k !== "pine" && k !== "palm", q = MAKE[k](L), p = k === "shrub" ? q : plainer(q), n = kinds[k].length / NUM, u = () => ({ pic: val(pic), dots: val(S), how: val(new M.Vector4(K.sway, K.loose, K.grow, K.w * 0.8)) }); shapes[k] = p; mid[k] = many(k + " mid", wear(p), p.I, skin(VERT, FRAG, { ...u(), d01: val(new M.Vector2(-2, -1)) }, {}, leafy), n); if (k !== "shrub" && HOW[rank].near) { const d = HOW[rank].near; near[k] = many(k, wear(q), q.I, skin(VERT, FRAG, { ...u(), d01: val(new M.Vector2(d * 0.5, d * 0.92)) }, {}, leafy), Math.min(n, 400)); } await rest(); }
    const farAll = ORDER.reduce((n, k) => n + (kinds[k] ? kinds[k].length / NUM : 0), 0), quad = { position: [[-1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0], 3], uv: [[0, 0, 1, 0, 1, 1, 0, 1], 2] }, sizes = ORDER.map((k) => new T.Vector3(KIND[k].w, k === "palm" ? 124 : 104, 0));
    const cards = many("far", quad, [0, 1, 2, 0, 2, 3], skin(FAR_V, FAR_F, { pic: val(far.texture), dots: val(far.width), sizes: val(sizes) }), Math.max(1, farAll));
    const feet = many("shade", { position: [[-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 3] }, [0, 1, 2, 0, 2, 3], skin(FOOT_V, FOOT_F, { d01: val(new M.Vector2(HOW[rank].foot, HOW[rank].foot * 0.6)) }, { transparent: true, depthWrite: false, blending: 5, blendEquation: 100, blendSrc: 201, blendDst: 205 }), 700); feet.x.renderOrder = 1;
    /* ---------- grass, ferns and flowers beside the roads, and ferns under the pines ---------- */
    {
        const rnd = dice(90210), on = {}, up = JUMPS.filter((j) => j.ramp).map((j) => j.keep[0]), runUp = (x, z) => up.some(([a, b, c, d]) => { const dx = c - a, dz = d - b, l = dx * dx + dz * dz, t = clamp(((x - a) * dx + (z - b) * dz) / l, 0, 1); return Math.hypot(x - a - dx * t, z - b - dz * t) < 200; }), add = (x, z, k, h, wide = 1) => { const y = W.ground(x, z); if (y < -20 || runUp(x, z) || W.solids.hit(x, z, y + 20, 12)) return; const g = W.kindAt(x, z, y, 1); if (g !== "grass" && !(g === "sand" && k < 2)) return; if (W.surface(x, z, y + 40, on).y > y + 6) return; tufts.push([x, y - 2, z, h, 0, k, wide, rnd()]); };
        for (const r of Object.values(ROADS)) { let n = 0; for (let s = 0; s < r.len; s += 46) { if (n++ % 60 === 59) await rest(); if (W.part(r, s)) continue; for (const e of [1, -1]) { const p0 = r.place(s, e * (r.half + 90)), wood = p0[0] < -4500 || p0[2] < -5200, field = 0.5 + 0.5 * Math.sin(p0[0] * 0.0021 + 1.7) * Math.sin(p0[2] * 0.0017 + 0.4); for (let i = 0; i < 2; i++) { if (rnd() > 0.35 + 0.65 * field) continue; const d = 44 + 330 * rnd() * rnd(), p = r.place(s + 46 * rnd(), e * (r.half + d)), l = W.roadsNear(p[0], p[2]); if (l.length && l[0].d < 40) continue; if (Math.hypot(p[0] + 300, p[2] - 8500) < 1500 && Math.abs(p[2] - 8500) < 800) continue; const v = rnd(), bed = Math.sin(p[0] * 0.0043 + p[2] * 0.0031) > 0.55; add(p[0], p[2], wood && v < 0.3 ? 2 : v < 0.62 ? 0 : v < 0.8 ? 1 : bed ? (wood ? 4 : 3) : v < 0.9 ? 1 : 5 + Math.floor(rnd() * 3.99), 34 + 26 * rnd()); } } } }
        const P = kinds.pine; if (P) for (let i = 0, n = 0; i < P.length; i += NUM) { if (n++ % 200 === 199) await rest(); const l = W.roadsNear(P[i], P[i + 2]); if (!l.length || l[0].d > 700) continue; for (let j = 0; j < 2; j++) { const a = rnd() * TAU, d = 60 + 150 * rnd(), x = P[i] + Math.sin(a) * d, z = P[i + 2] + Math.cos(a) * d, m = W.roadsNear(x, z); if (m.length && m[0].d < 50) continue; add(x, z, rnd() < 0.7 ? 2 : 4, 38 + 26 * rnd()); } }
    }
    for (const q of tufts) { if (!q[4]) q[4] = 0.1 + own(q[0], q[2]) * TAU; q[8] = own(q[2], q[0]); q[9] = 0; } kinds.tuft = sort(tufts, "tuft"); const cross = { position: [[], 3], uv: [[], 2] }, ci = []; for (const a of [0, Math.PI / 2]) { const k = cross.position[0].length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { cross.position[0].push((u - 0.5) * Math.cos(a), v, (u - 0.5) * Math.sin(a)); cross.uv[0].push(u, v); } ci.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    for (let i = 0; i < kinds.tuft.length; i += NUM) kinds.tuft[i + 6] *= WIDE[kinds.tuft[i + 5]] * 1.05;
    const grass = many("grass", cross, ci, skin(TUFT_V, FRAG, { pic: val(pic), dots: val(S), cells: val(TUFTS.map((n) => { const c = cell(n, 6); return new M.Vector4(c.u0, c.v0, c.u1, c.v1); })), d01: val(new M.Vector2(HOW[rank].grass, HOW[rank].grass * 0.72)) }), [2600, 1600, 700][rank]); await rest();
    /* ---------- the pictures of the far ones: drawn once, by the first frame that is drawn at all ---------- */
    let snapped = false; function snap(ren) {
        snapped = true; const sc = new T.Scene(), cam = new T.PerspectiveCamera(), bits = [], iS = new T.InstancedBufferAttribute(new Float32Array(SIDES).map((_, i) => i), 1); ORDER.forEach((k, row) => { const p = shapes[k]; if (!p) return; const K = KIND[k], g = new T.BufferGeometry(); for (const [n, [a, w]] of Object.entries(wear(p))) g.setAttribute(n, new T.Float32BufferAttribute(a, w)); g.setAttribute("iS", iS); g.setIndex(p.I); g.isInstancedBufferGeometry = true; g.instanceCount = SIDES; const m = new T.ShaderMaterial({ uniforms: { pic: val(pic), dots: val(S), how: val(new M.Vector4(0, 0, K.grow, 0)), size: val(new T.Vector3(K.w, sizes[row].y, row)) }, vertexShader: SNAP_V, fragmentShader: SNAP_F, side: T.DoubleSide }), x = new T.Mesh(g, m); x.frustumCulled = false; sc.add(x); bits.push(g, m); });
        const to = ren.getRenderTarget(), auto = ren.autoClear, info = ren.info.autoReset; ren.info.autoReset = false; ren.setRenderTarget(far); ren.autoClear = false; ren.clear(); ren.render(sc, cam); ren.setRenderTarget(to); ren.autoClear = auto; ren.info.autoReset = info; bits.forEach((q) => q.dispose());
    }
    for (const q of meshes) q.x.onBeforeRender = (ren) => { if (!snapped && !dead) snap(ren); };
    // for the baked shadow: every tree, as its middle version
    for (const k of [...ORDER, "shrub"]) if (kinds[k]) { mid[k].n = 0; for (let i = 0; i < kinds[k].length; i += NUM) put(mid[k], kinds[k], i); show(mid[k]); }

    /* ---------- which are drawn, and how: worked out again when the camera has gone a little way or turned a little ---------- */
    let at = null, warm = 6, sown = 0; const slopes = new Map(), slope = (i, D) => { let s = slopes.get(i); if (!s) { const x = D[i], z = D[i + 2], e = 60; slopes.set(i, (s = [(W.ground(x - e, z) - W.ground(x + e, z)) / (2 * e), (W.ground(x, z - e) - W.ground(x, z + e)) / (2 * e)])); } return s; }, one = new Float32Array(8);
    function arrange(P) {
        const h = HOW[level], hw = Math.min(h.near, near.pine || near.tree || near.palm ? h.near : 0), sx = Math.sin(P.look), sz = Math.cos(P.look), high = Math.max(0, P.y - W.ground(P.x, P.z)), round = 500 + high * 1.3; for (const q of meshes) q.n = 0; sown = 0;
        for (const t of tiles.values()) {
            const dx = t.x - P.x, dz = t.z - P.z, d = Math.hypot(dx, dz), R = TILE * 0.71 + 260, along = dx * sx + dz * sz, out = d > R + round && along < d * 0.5 - R; if (out) continue;   // 60 degrees to each side, and the square's own width
            for (let kn = 0; kn < 4; kn++) {
                const k = ORDER[kn], r = t.by[k]; if (!r) continue; const D = kinds[k], N = near[k], Q = mid[k];
                for (let i = r[0] * NUM; i < r[1] * NUM; i += NUM) { const ex = D[i] - P.x, ez = D[i + 2] - P.z, e = Math.hypot(ex, ez), w = D[i + 9]; if (e > round + w && ex * sx + ez * sz < e * 0.52 - w) continue; if (N && e < hw && N.n < N.most) put(N, D, i); else if (e < h.mid) put(Q, D, i); else put(cards, D, i, kn + 1e-4); if (e < h.foot) { const s = slope(i, D), K = KIND[k]; one[0] = D[i]; one[1] = D[i + 1]; one[2] = D[i + 2]; one[3] = K.foot * D[i + 3] * (kn ? 1 : 1.15); one[4] = s[0]; one[5] = s[1]; one[6] = kn === 3 ? 0.4 : kn ? 0.55 : 0.62; one[7] = kn ? 0 : 1; put(feet, one, 0); } }
            }
            const b = t.by.shrub; if (b && d < h.shrub + R) for (let D = kinds.shrub, i = b[0] * NUM; i < b[1] * NUM; i += NUM) { const e = Math.hypot(D[i] - P.x, D[i + 2] - P.z); if (e < h.shrub) { put(mid.shrub, D, i); const o = (mid.shrub.n - 1) * 4 + 3; mid.shrub.a.array[o] *= ease((h.shrub - e) / (h.shrub * 0.2)); } }
            const g = t.by.tuft; if (g && d < h.grass + R) for (let D = kinds.tuft, i = g[0] * NUM; i < g[1] * NUM; i += NUM) { if (D[i + 8] > h.much) continue; const ex = D[i] - P.x, ez = D[i + 2] - P.z, e = ex * ex + ez * ez; if (e > h.grass * h.grass || (e > 90000 && ex * sx + ez * sz < Math.sqrt(e) * 0.5)) continue; put(grass, D, i); }
        }
        if (warm > 0) { warm--; for (const q of meshes) if (!q.n) { q.a.array[1] = -9999; q.n = 1; } }   // the first few times each is drawn at least once, so nothing has to be made ready while driving
        for (const q of meshes) show(q);
    }
    return {
        group, tick(dt, t, P) { if (dead) return; U.wt.value = calm ? 0 : t % 3600; const turn = at ? Math.abs(Math.atan2(Math.sin(P.look - at.look), Math.cos(P.look - at.look))) : 9; if (warm > 0 || turn > 0.07 || Math.hypot(P.x - at.x, P.z - at.z) > 80 || Math.abs(P.y - at.y) > 200) { at = { x: P.x, y: P.y, z: P.z, look: P.look }; arrange(P); } },
        tier(k) { if (k === level) return; level = k; for (const [n, q] of Object.entries(near)) { void n; q.x.material.uniforms.d01.value.set(HOW[k].near * 0.5, HOW[k].near * 0.92 + 1); } grass.x.material.uniforms.d01.value.set(HOW[k].grass, HOW[k].grass * 0.72); feet.x.material.uniforms.d01.value.set(HOW[k].foot, HOW[k].foot * 0.6); at = null; },
        end() { dead = true; ends.forEach((f) => f()); }, info: () => ({ trees: farAll, tufts: tufts.length, each: Object.fromEntries(meshes.map((q) => [q.x.name.slice(6), q.tris])), now: Object.fromEntries(meshes.filter((q) => q.x.visible).map((q) => [q.x.name.slice(6), [q.g.instanceCount, q.g.instanceCount * q.tris]])), tris: meshes.reduce((n, q) => n + (q.x.visible ? q.g.instanceCount * q.tris : 0), 0), draws: meshes.filter((q) => q.x.visible).length }),
    };
}
