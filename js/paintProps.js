/* ==========================================
   Paint Pier — what's on the pier: a stone and painted lighthouse, barrels, crates, sandbags, buoys, cargo boxes, stone steps and stacked timber, with posts,
   rope, lamps and flags round the edge. Made of the same materials as the park and the town (js/coastSkin.js: wood grain, paint, stone, canvas, rope, metal),
   each piece filling the same space it blocks (js/paintCore.js SOLIDS), so what you see is what stops paint.

   props(lit) -> [shapes], each one saying what it is made of. lit: the yard's own painted light (js/paintStage.js).
========================================== */
import { flat, lathe, ell, ring, tube, made, KINDS } from "./coastSkin.js?v=10";
import * as G from "./shape3d.js?v=2";
import * as C from "./paintCore.js?v=1";

const rgb = G.rgb, W = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], UNIT = 60;   // the park's materials are measured 60 to the metre
const COL = {
    plank: ["#B9763F", "#C98A4B", "#A8683A"].map(rgb), dark: rgb("#6E4527"), stone: rgb("#D8CFC0"), stone2: rgb("#B9B0A2"), iron: rgb("#3A4763"), brass: rgb("#E3AE4E"),
    rope: rgb("#E2C48C"), sack: ["#DCC08D", "#CDAF7C", "#E6CD9C"].map(rgb), red: rgb("#E4483F"), white: rgb("#F7F0E2"), navy: rgb("#25365E"), glow: rgb("#FFE08A"),
    teal: rgb("#14A892"), coral: rgb("#EE6A48"), gold: rgb("#F2B82E"), violet: rgb("#7C55D6"), pink: rgb("#D93F86"), blue: rgb("#3A6FC4"), green: rgb("#48A83A"),
};

/* ---------- the pieces ---------- */
/** A wooden crate filling the box: plank sides, a frame of heavier boards round every face, and a brace across each side. */
function crate(put, x, y, z, hx, hy, hz, paint) {
    const body = flat(), frame = flat(), t = 0.07, face = paint || COL.plank[0];
    body.box(x - hx + 0.03, y + 0.02, z - hz + 0.03, x + hx - 0.03, y + 2 * hy - 0.02, z + hz - 0.03, face, { grain: "u" });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) frame.beam([x + sx * (hx - t), y + hy, z + sz * (hz - t)], W, [t, hy, t], COL.plank[2], 0.02);
    for (const sy of [t, 2 * hy - t]) { for (const s of [-1, 1]) { frame.beam([x, y + sy, z + s * (hz - t)], W, [hx - 2 * t, t, t + 0.004], COL.plank[1], 0.02); frame.beam([x + s * (hx - t), y + sy, z], W, [t + 0.004, t, hz - 2 * t], COL.plank[1], 0.02); } }
    const lean = (run, rise) => { const l = Math.hypot(run, rise); return { l: l / 2, c: run / l, s: rise / l }; };
    for (const s of [-1, 1]) {
        const a = lean(2 * hx - 4 * t, 2 * hy - 4 * t), b = lean(2 * hz - 4 * t, 2 * hy - 4 * t);
        frame.beam([x, y + hy, z + s * (hz - 0.035)], [[a.c * s, a.s, 0], [-a.s * s, a.c, 0], [0, 0, s]], [a.l, 0.06, 0.03], COL.plank[1], 0.01);
        frame.beam([x + s * (hx - 0.035), y + hy, z], [[0, b.s, -b.c * s], [0, b.c, b.s * s], [s, 0, 0]], [b.l, 0.06, 0.03], COL.plank[1], 0.01);
    }
    put("wood", body, frame);
}
/** A barrel: bellied staves, two iron hoops, a lid, and a band of paint round its middle. */
function barrel(put, x, z, r, h, band) {
    const belly = (y) => r * (0.95 + 0.05 * Math.sin(Math.PI * Math.max(0, Math.min(1, y / h))));
    const rows = [0, 0.08, 0.2, 0.34, 0.5, 0.66, 0.8, 0.92, 1].map((k) => [belly(k * h), k * h]);
    put("wood", lathe([x, 0, z], rows, COL.plank[0], { nu: 28 }), lathe([x, 0, z], [[belly(h) - 0.04, h - 0.04], [0, h - 0.02]], COL.plank[1], { nu: 28 }));
    put("metal", ...[0.1, 0.24, 0.76, 0.9].map((k) => lathe([x, 0, z], [[belly(h * (k - 0.03)) + 0.022, h * (k - 0.03)], [belly(h * (k + 0.03)) + 0.022, h * (k + 0.03)]], COL.iron, { nu: 28 })));
    put("paint", lathe([x, 0, z], [0.38, 0.5, 0.62].map((k) => [belly(h * k) + 0.012, h * k]), band, { nu: 28 }));
}
/** A wall of sandbags, three courses, the joints of one course over the middles of the next. */
function sandbags(put, s) {
    const along = s.hw > s.hd, len = (along ? s.hw : s.hd) * 2, deep = along ? s.hd : s.hw, rows = 3, rh = s.h / rows, bags = [];
    for (let j = 0; j < rows; j++) {
        const n = Math.max(2, Math.round(len / 0.75)), w = len / n, cuts = [-len / 2];
        for (let i = 1; i <= n; i++) cuts.push(-len / 2 + i * w - (j % 2 && i < n ? w / 2 : 0));
        if (j % 2) cuts.splice(cuts.length - 1, 0, len / 2 - w / 2);
        cuts.sort((a, b) => a - b);
        for (let i = 0; i + 1 < cuts.length; i++) {
            const a = cuts[i], b = cuts[i + 1]; if (b - a < 0.1) continue; const m = (a + b) / 2, half = (b - a) / 2 + 0.02, c = COL.sack[(i + j * 2) % 3];
            bags.push(ell([s.x + (along ? m : 0), j * rh + rh / 2, s.z + (along ? 0 : m)], [along ? half : deep, rh / 2 + 0.035, along ? deep : half], c, { e: 0.42, ey: 0.62, nu: 16, nv: 10 }));
        }
    }
    put("cloth", ...bags);
}
/** A channel buoy that fills its post: painted steel in two colors, a rope round it and a brass cap. */
function buoy(put, s) {
    const { x, z, r, h } = s;
    put("paint", lathe([x, 0, z], [[r, 0.02], [r, h * 0.36]], COL.pink, { nu: 28 }), lathe([x, 0, z], [[r * 0.98, h * 0.36], [r * 0.98, h * 0.62]], COL.white, { nu: 28 }), lathe([x, 0, z], [[r * 0.97, h * 0.62], [r * 0.95, h * 0.88], [r * 0.8, h * 0.98], [r * 0.2, h]], COL.pink, { nu: 28 }));
    put("metal", lathe([x, 0, z], [[r + 0.03, 0], [r + 0.03, 0.14]], COL.iron, { nu: 28 }), lathe([x, 0, z], [[r * 0.26, h * 0.99], [r * 0.2, h + 0.06], [0, h + 0.08]], COL.brass, { nu: 16 }));
    put("rope", ring([x, h * 0.36, z], W, r + 0.02, 0.05, COL.rope, { nu: 8, nv: 36 }), ring([x, h * 0.62, z], W, r + 0.01, 0.045, COL.rope, { nu: 8, nv: 36 }));
}
/** A shipping box: painted corrugated sides, steel posts and rails, doors barred at one end. */
function cargo(put, s) {
    const { x, z, hw, hd, h } = s, ribs = flat(), steel = flat(), paint = x < 0 ? COL.coral : COL.blue;
    ribs.box(x - hw + 0.06, 0.08, z - hd + 0.06, x + hw - 0.06, h - 0.08, z + hd - 0.06, paint);
    for (let i = 0, n = Math.round((hd * 2) / 0.28); i < n; i++) { const t = -hd + 0.2 + (i * (2 * hd - 0.4)) / (n - 1); for (const sx of [-1, 1]) ribs.beam([x + sx * (hw - 0.04), h / 2, z + t], W, [0.035, h / 2 - 0.1, 0.06], paint, 0.02); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) steel.beam([x + sx * (hw - 0.06), h / 2, z + sz * (hd - 0.06)], W, [0.065, h / 2, 0.065], COL.iron, 0.015);
    for (const y of [0.06, h - 0.06]) for (const sx of [-1, 1]) { steel.beam([x + sx * (hw - 0.05), y, z], W, [0.055, 0.055, hd - 0.1], COL.iron, 0.012); steel.beam([x, y, z + sx * (hd - 0.05)], W, [hw - 0.1, 0.055, 0.055], COL.iron, 0.012); }
    for (const sz of [-1, 1]) for (const t of [-0.22, 0.22]) steel.beam([x + t, h / 2, z + sz * (hd - 0.035)], W, [0.022, h / 2 - 0.14, 0.022], COL.stone, 0);
    put("paint", ribs); put("metal", steel);
}
/** A house wall: painted boards on a stone footing, trimmed posts at its ends, a cap, and windows along the long ones (drawn only: nothing to shoot through). */
const SIDING = [rgb("#4FA79A"), rgb("#E79A55")];
function house(put, s) {
    const { x, z, hw, hd, h } = s, along = hw > hd, len = along ? hw : hd, deep = along ? hd : hw, lift = along ? 0 : 0.012, core = flat(), boards = flat(), trim = flat(), base = flat(), glass = flat(), c = SIDING[s.c || 0];
    const at = (t, y, out = 0) => (along ? [x + t, y, z + out] : [x + out, y, z + t]), size = (l, y, d) => (along ? [l, y, d] : [d, y, l]);
    core.beam(at(0, h / 2), W, size(len - 0.012, h / 2 - 0.03, deep - 0.025 - lift), c, 0);
    for (let y = 0.62; y < h - 0.2; y += 0.36) boards.beam(at(0, y), W, size(len - 0.02, 0.152, deep - lift / 2), c, 0.022);
    base.beam(at(0, 0.22), W, size(len + 0.015, 0.22, deep + 0.015 - lift), COL.stone, 0.04);
    trim.beam(at(0, h - 0.07 + lift), W, size(len + 0.05, 0.08, deep + 0.05 - lift), COL.white, 0.02);
    for (const e of [-1, 1]) trim.beam(at(e * (len - 0.09), h / 2 + 0.14), W, size(0.1, h / 2 - 0.22, deep + 0.03 - lift), COL.white, 0.02);
    for (let i = 0, n = Math.floor((len * 2) / 2.6); len > 1.7 && i < n; i++) {
        const t = -len + ((i + 0.5) * 2 * len) / n;
        for (const side of [-1, 1]) {
            glass.beam(at(t, 1.78, side * (deep - 0.008)), W, size(0.46, 0.5, 0.012), COL.navy, 0);
            for (const dy of [-0.54, 0, 0.54]) trim.beam(at(t, 1.78 + dy, side * (deep + 0.006)), W, size(0.54, 0.04, 0.012), COL.white, 0);
            for (const dx of [-0.5, 0, 0.5]) trim.beam(at(t + dx, 1.78, side * (deep + 0.006)), W, size(0.035, 0.54, 0.012), COL.white, 0);
        }
    }
    put("paint", core, boards); put("wood", trim); put("stone", base); put("glass", glass);
}
/** The roofs, kept apart so the view from above can lift them off. Paint never meets them: the walls are higher than anyone's head. */
export function roofs(lit) {
    const out = [], put = (kind, g) => { const s = g.done(), painted = lit(s, { ao: false, k: 1.06 }); painted.q = s.q; out.push(made(kind, painted, KINDS[kind][1] / UNIT)); };
    for (const h of C.HOUSES) {
        const tiles = flat(), ends = flat(), beams = flat(), x0 = h.x - h.hw - 0.3, x1 = h.x + h.hw + 0.3, z0 = h.z - h.hd - 0.3, z1 = h.z + h.hd + 0.3, low = 3.24, high = 4.9, c = h.c ? COL.red : COL.navy, under = COL.plank[2];
        for (const [edge, s] of [[z0, -1], [z1, 1]]) { tiles.quad([x0, low, edge], [x1, low, edge], [x1, high, h.z], [x0, high, h.z], c, { out: [0, 1, s] }); tiles.quad([x0, low - 0.04, edge], [x1, low - 0.04, edge], [x1, high - 0.04, h.z], [x0, high - 0.04, h.z], under, { out: [0, -1, -s] }); }
        for (const [edge, s] of [[x0 + 0.3, -1], [x1 - 0.3, 1]]) for (const o of [s, -s]) ends.quad([edge, low, z0 + 0.3], [edge, low, z1 - 0.3], [edge, high - 0.2, h.z], [edge, high - 0.2, h.z], SIDING[h.c], { out: [o, 0, 0] });
        beams.beam([h.x, high, h.z], W, [h.hw + 0.34, 0.09, 0.11], COL.white, 0.03);
        for (const edge of [z0, z1]) beams.beam([h.x, low, edge], W, [h.hw + 0.34, 0.06, 0.06], COL.white, 0.02);
        put("shingle", tiles); put("paint", ends); put("wood", beams);
    }
    return out;
}
/** Two cut stones and a plank top: the step up. */
function steps(put, s) {
    const { x, z, hw, hd, h } = s, rock = flat(), top = flat();
    rock.beam([x, (h - 0.12) / 2, z], W, [hw - 0.02, (h - 0.12) / 2, hd - 0.02], COL.stone, 0.06);
    for (let i = 0, n = 6; i < n; i++) top.beam([x - hw + ((i + 0.5) * 2 * hw) / n, h - 0.06, z], W, [hw / n - 0.012, 0.06, hd], COL.plank[i % 3], 0.018);
    put("stone", rock); put("wood", top);
}
/** Timber stacked in the middle of each end: courses of long planks with end posts, a canvas over part of the top. */
function timber(put, s) {
    const { x, z, hw, hd, h } = s, wood = flat(), posts = flat(), n = 4, rh = h / n, rows = 4;
    for (let j = 0; j < n; j++) for (let i = 0; i < rows; i++) { const d = (2 * hd) / rows, zz = z - hd + (i + 0.5) * d, in0 = ((i * 3 + j * 5) % 4) * 0.035; wood.beam([x + (j % 2 ? in0 : -in0) / 2, j * rh + rh / 2, zz], W, [hw - in0, rh / 2 - 0.012, d / 2 - 0.012], COL.plank[(i + j) % 3], 0.02); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) posts.beam([x + sx * hw * 0.62, h / 2, z + sz * (hd + 0.01)], W, [0.07, h / 2 + 0.02, 0.05], COL.dark, 0.015);
    put("wood", wood, posts);
    put("cloth", ell([x - hw * 0.25, h, z], [hw * 0.42, 0.075, hd + 0.05], COL.teal, { e: 0.3, ey: 0.5, nu: 24, nv: 8 }));
}
/** The little lighthouse: a stone foot, painted bands, a rail, a lamp room and a tiled cap. */
function lighthouse(put, s) {
    const r = s.r, door = flat();
    put("stone", lathe([0, 0, 0], [[r + 0.04, 0], [r + 0.02, 0.5], [r - 0.06, 0.56]], COL.stone, { nu: 32 }));
    for (let i = 0; i < 4; i++) { const y0 = 0.56 + i * 0.6, a = r - 0.02 - i * 0.04; put("paint", lathe([0, 0, 0], [[a, y0], [a - 0.04, y0 + 0.6]], i % 2 ? COL.white : COL.red, { nu: 32 })); }
    put("stone", lathe([0, 0, 0], [[r - 0.18, 2.96], [r - 0.02, 3.06], [r - 0.02, 3.14], [0.5, 3.18]], COL.stone2, { nu: 32 }));
    put("metal", ring([0, 3.46, 0], W, r - 0.12, 0.025, COL.iron, { nu: 6, nv: 36 }), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, px = Math.sin(a) * (r - 0.12), pz = Math.cos(a) * (r - 0.12); return tube([[px, 3.14, pz], [px, 3.47, pz]], 0.022, COL.iron, { nu: 6, nv: 3 }); }));
    put("glass", lathe([0, 0, 0], [[0.52, 3.18], [0.52, 3.66]], COL.glow, { nu: 16 }));
    put("metal", ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return tube([[Math.sin(a) * 0.535, 3.18, Math.cos(a) * 0.535], [Math.sin(a) * 0.535, 3.66, Math.cos(a) * 0.535]], 0.022, COL.navy, { nu: 6, nv: 3 }); }));
    put("shingle", lathe([0, 0, 0], [[0.78, 3.64], [0.74, 3.72], [0.4, 4.0], [0.06, 4.18]], COL.navy, { nu: 24 }));
    put("metal", ell([0, 4.24, 0], [0.09, 0.11, 0.09], COL.brass, { nu: 10, nv: 8 }));
    for (const sx of [-1, 1]) { door.beam([sx * (r - 0.03), 0.62, 0], W, [0.06, 0.56, 0.34], COL.dark, 0.03); door.beam([sx * (r + 0.02), 1.22, 0], W, [0.06, 0.06, 0.42], COL.stone, 0.015); }
    put("wood", door);
}
function cover(put, s, i) {
    if (s.look === "light") return lighthouse(put, s);
    if (s.look === "house") return house(put, s);
    if (s.look === "drum") return barrel(put, s.x, s.z, s.r, s.h, s.x < 0 ? COL.teal : COL.gold);
    if (s.look === "pin") return buoy(put, s);
    if (s.look === "snake") return sandbags(put, s);
    if (s.look === "wall") return cargo(put, s);
    if (s.look === "step") return steps(put, s);
    if (s.look === "deck") return timber(put, s);
    crate(put, s.x, 0, s.z, s.hw, s.h / 4, s.hd); crate(put, s.x, s.h / 2, s.z, s.hw, s.h / 4, s.hd, i % 2 ? COL.violet : COL.green);
}
/** Round the edge: timber posts with two ropes, lamps at the corners and halfway, a line of little flags between them, and stores set down outside the rail. */
function edge(put) {
    const w = C.W, d = C.D, posts = flat(), ropes = [], caps = [], rim = flat(), flags = flat(), tones = [COL.coral, COL.gold, COL.teal, COL.violet, COL.white];
    for (const [x, z, hx, hz] of [[0, d + 0.14, w + 0.3, 0.16], [0, -d - 0.14, w + 0.3, 0.16], [w + 0.14, 0, 0.16, d], [-w - 0.14, 0, 0.16, d]]) rim.beam([x, -0.14, z], W, [hx, 0.2, hz], COL.dark, 0.04);
    const run = (x0, z0, x1, z1, n) => {
        for (let i = 0; i <= n; i++) {
            const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n;
            posts.beam([x, 0.55, z], W, [0.11, 0.62, 0.11], COL.plank[2], 0.035); caps.push(ell([x, 1.2, z], [0.13, 0.07, 0.13], COL.brass, { nu: 10, nv: 6 }));
            if (i === n) continue; const nx = x0 + ((x1 - x0) * (i + 1)) / n, nz = z0 + ((z1 - z0) * (i + 1)) / n;
            for (const y of [0.55, 0.98]) ropes.push(tube([[x, y, z], [(x + nx) / 2, y - 0.14, (z + nz) / 2], [nx, y, nz]], 0.045, COL.rope, { nu: 6, nv: 10 }));
        }
    };
    const out = 0.2;
    run(-w - out, -d - out, w + out, -d - out, 14); run(-w - out, d + out, w + out, d + out, 14); run(-w - out, -d - out, -w - out, d + out, 9); run(w + out, -d - out, w + out, d + out, 9);
    const lamps = [];
    for (const x of [-w - 0.55, 0, w + 0.55]) for (const z of [-d - 0.55, d + 0.55]) {
        lamps.push(tube([[x, -0.4, z], [x, 3.7, z]], 0.085, COL.navy, { nu: 8, nv: 3 }), lathe([x, 3.7, z], [[0.24, 0], [0.26, 0.05], [0.14, 0.1]], COL.navy, { nu: 12 }), lathe([x, 4.14, z], [[0.3, 0], [0.04, 0.22]], COL.navy, { nu: 12 }));
        put("glass", lathe([x, 3.8, z], [[0.13, 0], [0.2, 0.16], [0.13, 0.34]], COL.glow, { nu: 12 }));
    }
    let k = 0;
    for (const [a, b] of [[[-w - 0.55, -d - 0.55], [0, -d - 0.55]], [[0, -d - 0.55], [w + 0.55, -d - 0.55]], [[-w - 0.55, d + 0.55], [0, d + 0.55]], [[0, d + 0.55], [w + 0.55, d + 0.55]], [[-w - 0.55, -d - 0.55], [-w - 0.55, d + 0.55]], [[w + 0.55, -d - 0.55], [w + 0.55, d + 0.55]]]) {
        const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.75), at = (t) => [a[0] + (b[0] - a[0]) * t, 3.62 - Math.sin(Math.PI * t) * 0.75, a[1] + (b[1] - a[1]) * t];
        ropes.push(tube([at(0), at(0.25), at(0.5), at(0.75), at(1)], 0.018, COL.rope, { nu: 5, nv: 20 }));
        for (let i = 1; i < n; i++, k++) { const p = at((i - 0.32) / n), q = at((i + 0.32) / n), m = at(i / n), c = tones[k % tones.length], low = [m[0], m[1] - 0.46, m[2]]; flags.quad(p, q, low, low, c).quad(q, p, low, low, c); }
    }
    put("wood", posts, rim); put("metal", ...caps, ...lamps); put("rope", ...ropes); put("cloth", flags);
    for (const [x, z, what] of [[-14, -d - 1.2, 0], [-12.6, -d - 1.35, 1], [6, -d - 1.2, 1], [15, d + 1.25, 0], [13.5, d + 1.2, 1], [-5, d + 1.3, 0], [w + 1.3, -5, 1], [-w - 1.3, 4, 0]]) {
        const deck = flat(); deck.beam([x, -0.5, z], W, [0.9, 0.08, 0.8], COL.plank[1], 0.02); put("wood", deck);
        if (what) barrel(put, x, z, 0.42, 0.9, COL.teal); else crate(put, x, -0.42, z, 0.5, 0.45, 0.5);
    }
}
export function props(lit) {
    const out = [], put = (kind, ...shapes) => { for (const s of shapes) { const g = s.done ? s.done() : s, painted = lit(g, { ao: kind !== "glass", k: kind === "glass" ? 1.5 : 1.06 }); painted.q = g.q; painted.round = g.round; out.push(made(kind, painted, KINDS[kind][1] / UNIT)); } };
    C.SOLIDS.forEach((s, i) => cover(put, s, i));
    edge(put);
    return out;
}
