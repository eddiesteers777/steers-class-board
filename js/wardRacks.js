/* ==========================================
   Anchor Board — what stands round the Wardrobe's walls (Dec 22 2026, QUEUE 346): seven racks with the real pieces of the character's wardrobe on them
   (the names are js/buddy.js PARTS, the shapes js/kid3d.js: what is on a rack is what they can put on), and the tools js/wardStore.js uses too.
   makeRacks(T, x) -> { solid: [[x, z, how round]], dress(you), tick(t, dt, at) }. x: js/ward3d.js.

   A piece the student hasn't unlocked is a dark shape with a small brass padlock (js/buddy.js earned, the same rule as the page). When something opens while
   they are here, dress(you) colors that one piece in and takes its padlock away, in the big joined shapes themselves (x.made): no new shapes, no new draws.
   If what they have earned isn't known, everything is shown in color: never a wrong lock.
   Everything is made at 0 facing +z, then stood in its place. The wall is 14 behind a stop at the sides and 16 behind the packs.
========================================== */
import * as G from "./shape3d.js?v=2";
import * as Buddy from "./buddy.js?v=3";
import { makeKid, makeCache, bones, headPt, hairShapes, hats, glasses, shoeShape, backItem, eyeArt, mouthArt } from "./kid3d.js?v=5";
import { flat } from "./hallKit.js?v=5";
import { UP, OUT, sweep, slab, face, edge, along, block } from "./hallShapes.js?v=3";
import { lamplit, pieces, fake, coarse, thin, front, squash } from "./wardShape.js?v=2";
import { makeStore } from "./wardStore.js?v=11";
const { rgb, tint, light, dark, surf, ell, tube, lathe, ring, plate, place, turned, frameOf, WORLD, mul, unit, D2R, TAU, smooth, mixN, clamp } = G;

const FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif', BRASS = rgb("#E0A548"), WOOD = rgb("#7A4A30"), WOOD2 = rgb("#4C2B22"), CREAM = rgb("#FFF3DC"), NIGHT = rgb("#10163A"), HIDE = rgb("#1B2462"), WHITE = [1, 1, 1];
const PLUM = rgb("#241C4E"), PLUM2 = rgb("#3B2F78"), STEEL = rgb("#9FB4CE"), hue = (i) => rgb(Buddy.COLORS[i][0]), needOf = (k, i) => Buddy.PARTS.find((p) => p[0] === k)[2][i][1];
/** No kinds of its own for a few small things: each kind is a draw. */
const KIND = { skin: "cloth", felt: "cloth", hair: "cloth", gem: "gloss", lens: "gloss", visor: "gloss" };

export async function makeRacks(T, x) {
    const { C, stops, ns, sh } = x, solid = [], locks = [], got = (need) => !need || !x.you || !x.you.me || Buddy.earned(need, x.you.me), at = (id) => stops.find((s) => s.id === id), navy = tint(C.nv, C.bl, 0.35);

    /* ---------- pictures and names ---------- */
    const names = {}; { const g = document.createElement("canvas").getContext("2d"); g.font = "800 60px " + FT; for (const s of stops) if (["rack", "store", "easel"].includes(s.kind)) { const w = Math.ceil(g.measureText(s.t).width) + 56; names[s.id] = [w, ns.put(w, 92, neonWords(s.t, s.c))]; } }
    const part = (r, W, H, [a, b, w, h]) => { const u = (r.u1 - r.u0) / W, v = (r.v1 - r.v0) / H; return { u0: r.u0 + a * u, u1: r.u0 + (a + w) * u, v1: r.v1 - b * v, v0: r.v1 - (b + h) * v }; };
    const shirts = [], SW = 312, SH = 240, art = sh.put(SW * 6 + 16, SH, (g) => { g.fillStyle = "#fff"; g.fillRect(SW * 6, 0, 16, SH); shirts.forEach((c, i) => { if (c) g.drawImage(c, 200, 0, 624, 512, i * SW, 0, SW, SH); }); }), WP = part(art, SW * 6 + 16, SH, [SW * 6 + 6, 60, 4, 4]);
    const BIT = { cone: [0, 0, 160, 220], mirror: [168, 0, 220, 220], mood: [396, 0, 440, 88] }, bits = sh.put(840, 220, paintBits), Q = { white: WP }; for (const k in BIT) Q[k] = part(bits, 840, 220, BIT[k]); await x.rest();

    /* ---------- tools ---------- */
    let since = performance.now(); const ease = async () => { if (performance.now() - since > 6) { await x.rest(); since = performance.now(); } };   // let the page breathe, if this has gone on for a while
    const kit = (s) => {
        const K = x.kit(s), W = (o) => G.at(K.O, K.F, ...o), c = rgb(s.c), { put, sign } = K, own = (q, o, F) => { const g = q.done ? q.done() : q; return front(o ? place(g, o, F) : g); }, me = Object.assign(K, { c, put: (k, q, o, F) => put(k, own(q, o, F)), sign: (q, o, F) => sign(own(q, o, F)),
            halo: (o, size, col, k = 1) => x.halos.push([...W(o), size, mul(col, k)]), lamp: (o, r, k, col = rgb("#FFD9A0")) => x.lamps.push({ o: W(o), r, k, c: col }),
            wide: (xs, z, r) => xs.forEach((a) => { const q = W([a, 0, z]); solid.push([q[0], q[2], r]); }),
            /** Its name in neon on a dark plate, held by two brass rods. y: the middle; top, zp: where the rods stand on the piece itself. */
            name(y, z, top, k = 0.225, zp = -10.5) { const [w, uv] = names[s.id], ww = w * k, h = 92 * k; K.put("cloth", slab(ww + 2, h - 1, 2.4, 8, (a, b, q) => mul(PLUM, q > 1.6 ? 0.42 : 0.9), 0.7, 3), [0, y, z - 3]); K.put("metal", edge(ww + 2, h - 1, 8, 0.1, 0, 0.5, mul(BRASS, 0.9), 3, 3), [0, y, z - 1.6]); K.glow(part(uv, w, 92, [3, 3, w - 6, 86]), [0, y, z], ww * (1 - 6 / w), h * (86 / 92)); for (const q of [1, -1]) K.put("metal", tube([[q * ww * 0.32, top - 1.5, zp], [q * ww * 0.32, top + 2, zp], [q * ww * 0.32, y - h / 2 + 3, z - 3]], 0.9, BRASS, { nu: 5, nv: 2, caps: false })); },
            /** A back panel with a brass line round it, lit from above. o: its middle; d: how thick. col: its color. */
            panel(w, h, r, o, d, col, k = 1) { const big = Array.isArray(r) && r[1] > 35 ? 9 : 5; K.put("gloss", sweep(w, h, r, [[0, 0], [0, d - 1], [0, d - 1], [-1, d], [-1, d], [-5, d], [-5, d], [-5.4, d - 2]], (a, b, z, q) => mul(q < 6 ? PLUM2 : PLUM, q < 2 ? 0.6 : 1), { n: big }), o); K.put("metal", edge(w, h, r, -2.6, d + 0.1, 0.75, BRASS, big, 3), o); const rr = Array.isArray(r) ? r.map((q) => Math.max(0.5, q - 5)) : Math.max(0.5, r - 5); K.sign(face(w - 10.6, h - 10.6, rr, Q.cone, mul(col, k), big), [o[0], o[1], o[2] + d - 1.9]); },
            /** A piece of the wardrobe. list: [[kind, shape]], put at o in the frame F, k times as big. need: what opens it. pad: where its padlock hangs (across, up, and how far out if there is nothing of the piece right there). */
            piece(list, o, F, k, need, pad, big = 1, cell = 1.2) {
                const open = got(need), rec = open ? null : { need, parts: [], pads: [] }, joined = {}; let far = -99; for (const [k0, g] of list) { const n = KIND[k0] || k0; (joined[n] = joined[n] || []).push(g); }
                for (const n in joined) { const q = front(thin(place(G.merge(joined[n]), o, F, k), n === "signs" ? cell * 1.5 : cell, n === "signs")); if (!open && pad) for (let i = 0; i < q.p.length; i += 3) if (Math.abs(q.p[i] - pad[0]) < 3.2 && Math.abs(q.p[i + 1] - pad[1]) < 3.2) far = Math.max(far, q.p[i + 2]); if (open) { add2(n, q); continue; } const c2 = new Float32Array(q.c.length), t2 = n === "signs" ? q.t.slice() : q.t; for (let i = 0; i < c2.length; i += 3) { const v = 0.75 + 0.7 * (0.3 * q.c[i] + 0.6 * q.c[i + 1] + 0.1 * q.c[i + 2]); for (let j = 0; j < 3; j++) c2[i + j] = HIDE[j] * v; } if (n === "signs") for (let i = 0; i < t2.length; i += 2) { t2[i] = (WP.u0 + WP.u1) / 2; t2[i + 1] = (WP.v0 + WP.v1) / 2; } rec.parts.push([n, add2(n, { ...q, c: c2, t: t2 }) - 1, q.c, q.t]); }
                if (open) return; locks.push(rec); if (!big) return; const a = pad[0], b = pad[1], z = far > -99 ? far - 0.6 : pad[2], B = (kd, g) => rec.pads.push([kd, add2(kd, place(g, [a, b, z], WORLD, big)) - 1]);
                B("metal", slab(6, 5, 2, 1.2, (u, v) => mul(BRASS, v < 0 ? 0.8 : 1.1), 0.6, 1)); B("metal", tube([[-1.9, 2.2, 1], [-1.9, 4.6, 1], [0, 6.4, 1], [1.9, 4.6, 1], [1.9, 2.2, 1]], 0.62, mul(BRASS, 0.9), { nu: 5, nv: 8, caps: false })); { const f = flat(); f.quad([-0.45, -1.5, 2.1], [0.45, -1.5, 2.1], [0.8, 0.8, 2.1], [-0.8, 0.8, 2.1], mul(NIGHT, 0.5)); B("cloth", f.done()); }
            },
        }), add2 = (n, g) => (n === "signs" ? K.sign(g) : K.put(n, g)); return me;
    };
    const pip = (o, r, c) => lathe(o, [[r, 0], [r * 0.75, r * 0.65], [0, r]], c, { nu: 6, F: OUT }), box = (K, kind, x0, y0, z0, x1, y1, z1, col) => { const f = flat(); block(f, x0, y0, z0, x1, y1, z1, col); K.put(kind, f); };
    const rod = (K, a, b, r = 1.1, c = BRASS, nu = 5) => K.put("metal", tube([a, b], r, c, { nu, nv: 1, caps: false })), knob = (K, o, r = 1.8) => K.put("metal", ell(o, [r, r, r], BRASS, { nu: 7, nv: 5 }));
    /** A piece of furniture's body: a box with a darker foot, a wooden top and drawers with brass pulls. rows: drawers down, cols: across. */
    const chest = (K, w, y1, z0, z1, rows, cols, c = PLUM2) => {
        const f = flat(), sh2 = (a, y) => mul(c, 0.5 + 0.5 * smooth(y / 30)); block(f, -w / 2 + 2, 0, z0, w / 2 - 2, 4, z1 - 3, mul(PLUM, 0.4)); block(f, -w / 2, 4, z0, w / 2, y1 - 3, z1, sh2); K.put("gloss", f); box(K, "gloss", -w / 2 - 1.4, y1 - 3, z0, w / 2 + 1.4, y1, z1 + 1.6, WOOD); K.put("metal", tube([[-w / 2 - 1.4, y1 - 1.5, z1 + 1.8], [w / 2 + 1.4, y1 - 1.5, z1 + 1.8]], 0.5, BRASS, { nu: 5, nv: 1 }));
        const h = (y1 - 9) / rows, u = w / cols; for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const a = -w / 2 + u * (q + 0.5), b = 5.5 + h * (r + 0.5); K.put("gloss", slab(u - 4, h - 2.6, 1.2, 1.4, (m, n, z) => mul(tint(c, C.lt, 0.07), (z > 1 ? 1 : 0.6) * (0.62 + 0.38 * smooth((b + n) / 34))), 0.5, 1), [a, b, z1]); for (const e of cols > 1 ? [0] : [-w * 0.24, w * 0.24]) K.put("metal", tube([[a + e - 4.4, b, z1 + 1], [a + e - 4, b, z1 + 3], [a + e + 4, b, z1 + 3], [a + e + 4.4, b, z1 + 1]], 0.7, BRASS, { nu: 4, nv: 4, caps: false })); }
    };
    /** Folded things in a pile, one color each, the fold toward you. */
    const pile = (K, o, w, d, cols, t = 3.4) => cols.forEach((c, i) => K.put("cloth", sweep(w - (i % 2) * 0.8, d, 2.2, [[-0.4, 0], [0, t * 0.62], [-0.9, t], [null, t]], (a, b, z) => mul(c, 0.55 + 0.5 * (z / t)), { n: 1 }), [o[0] + (i % 2 ? 0.4 : -0.2), o[1] + i * t, o[2]], UP));
    /** A wooden hanger: its hook over the rail at y, its shoulders at y - drop. */
    const hanger = (K, a, y, z, w, drop = 6) => { K.put("metal", tube([[a - 1.8, y + 0.6, z], [a, y + 2.1, z], [a + 1.8, y + 0.4, z], [a + 0.6, y - 2, z], [a, y - drop + 1.6, z]], 0.42, STEEL, { nu: 4, nv: 7, caps: false })); K.put("gloss", tube([[a - w, y - drop - 3.4, z], [a - w * 0.5, y - drop + 0.2, z], [a, y - drop + 1.5, z], [a + w * 0.5, y - drop + 0.2, z], [a + w, y - drop - 3.4, z]], [1, 0.8], WOOD, { nu: 5, nv: 6, caps: false })); };
    const rail = (K, w, y, z, back) => { K.put("metal", tube([[-w, y, z], [w, y, z]], 1.2, BRASS, { nu: 8, nv: 1 })); for (const q of [1, -1]) { knob(K, [q * w, y, z], 2.1); rod(K, [q * (w - 5), y, z], [q * (w - 5), y, back], 0.9); } };

    /* ---------- tops and bottoms: the character's own clothes, made with it standing, arms a little out, then taken off and put on a hanger ---------- */
    const cache = makeCache(), WEAR = [[2, 1], [5, 3], [6, 4], [3, 6], [1, 2], [4, 1]], tops = [], bottoms = [];   // for each kind of top (and bottoms): its color, by js/buddy.js COLORS
    for (let i = 0; i < 6; i++) {
        const was = G.detail(0.34); let kid; try { kid = makeKid(T, fake, { ...Buddy.parse(""), h: 9, t: i, u: WEAR[i][0], b: Math.min(4, i), v: WEAR[Math.min(4, i)][1], f: 0 }, { cache }); } finally { G.detail(was); } await x.rest();
        const slope = i === 1 || i === 4 ? 13 : 24, b = kid.pose({ ...Buddy.REST, lSh: [0, 0, slope], rSh: [0, 0, -slope], lEl: [0, 0, 0], rEl: [0, 0, 0] }), O = [0, -b.chest[1], 0], H = [0, -b.pelvis[1] - 3, 0]; tops[i] = []; bottoms[i] = [];
        for (const [kind, g, m] of pieces(kid.root)) {
            const d = m.userData, own = d.b || (m.parent && m.parent.userData.b) || ""; if (kind === "skin") continue;
            if (d.shirt) { shirts[i] = d.shirt.image; const u0 = art.u0 + (art.u1 - art.u0) * ((i * SW) / (SW * 6 + 16)), du = ((art.u1 - art.u0) * SW) / (SW * 6 + 16); for (let q = 0; q < g.t.length; q += 2) { g.t[q] = u0 + du * clamp((g.t[q] * 1024 - 200) / 624, 0.004, 0.996); g.t[q + 1] = mixN(art.v0, art.v1, clamp(g.t[q + 1], 0.006, 0.994)); } tops[i].push(["signs", g, O]); }
            else if ((d.limb === "lArm" || d.limb === "rArm" || own === "chest") && kind !== "metal") { for (let q = 0; q < g.t.length; q += 2) { g.t[q] = (WP.u0 + WP.u1) / 2; g.t[q + 1] = (WP.v0 + WP.v1) / 2; } tops[i].push(["signs", g, O]); }
            else if (d.limb === "lLeg" || d.limb === "rLeg" || d.limb === "skirt" || own === "pelvis" || own === "lThigh" || own === "rThigh") bottoms[i].push([kind, g, H]);
        }
        kid.dispose(); await x.rest();
    }
    // the tank by itself: with nobody in it, it is only its front and its back
    { const c = hue(WEAR[2][0]), cut = (neck, z) => { const R = [[10.2, -26], [10, -18], [9.5, -11], [9, -9.2], [7.6, -7], [6.7, -4], [6.4, 0], [6.2, 2.2], [3.4, 2.4], [3.2, -1], [2.2, neck + 1.2], [0, neck]]; return surf(24, 12, (u, v) => { const a = (u - 0.5) * 2, s = Math.abs(a), top = s < 0.32 ? mixN(neck, neck + 1.6, Math.pow(s / 0.32, 2)) : s < 0.62 ? 2.2 - 0.4 * Math.abs(s - 0.47) : mixN(-1.6, -9.6, Math.pow((s - 0.62) / 0.38, 0.62)), y = mixN(-26, top, v), w = 9.6 + 0.9 * smooth((-14 - y) / 10); return [a * w * (1 - 0.12 * smooth((y + 9) / 9)), y, z * Math.sqrt(Math.max(0.02, 1 - a * a * 0.96))]; }, (u, v) => (v > 0.93 || v < 0.06 ? dark(c, 0.62) : c), { round: false, flip: z < 0 }); }; const W2 = (g) => { for (let q = 0; q < g.t.length; q += 2) { g.t[q] = (WP.u0 + WP.u1) / 2; g.t[q + 1] = (WP.v0 + WP.v1) / 2; } return g; }, inn = cut(-1.4, -6.5); tops[2] = [["signs", W2(cut(-6, 7)), [0, 0, 0]], ["signs", W2({ ...inn, n: inn.n.map((v) => -v), c: inn.c.map((v) => v * 0.45), i: inn.i.map((v, q, a) => (q % 3 === 1 ? a[q + 1] : q % 3 === 2 ? a[q - 1] : v)) }), [0, 0, 0]]]; }
    const worn = (list, flatter, k = 1) => list.map(([kind, g, o]) => { const q = squash(place(g, o), [1, 1, flatter]); return [kind, kind === "signs" ? lamplit(q, 0, k) : q]; });

    /* ---------- Tops: a rail over a rail, and a chest of drawers with folded tees ---------- */
    {
        const s = at("tops"), K = kit(s), tee = (i, a, y, yaw) => { const F = turned(WORLD, [0, yaw, 0]); hanger(K, a, y, 9, 8.6); K.piece(worn(tops[i], 0.62, 1.12), [a, y - 8.4, 9], F, 0.98, needOf("t", i), [a, y - 24, 14.6], 1, i === 2 ? 1.1 : i === 1 ? 1.35 : 1.7); };
        K.panel(116, 160, [3, 12, 12, 3], [0, 84, -14], 7, tint(K.c, PLUM2, 0.35)); K.put("glow", edge(116, 160, [3, 12, 12, 3], 0.5, 3, 0.7, K.c, 5, 3), [0, 84, -14]); rail(K, 53, 152, 9, -8); rail(K, 53, 105, 9, -8);
        for (const [i, a, y, r] of [[0, -36, 152, 4], [3, 0, 152, -3], [1, 36, 152, -5], [5, -36, 105, 5], [2, 0, 105, 2], [4, 36, 105, -4]]) { tee(i, a, y, r); await ease(); }
        chest(K, 112, 48, -13, 14, 2, 2); pile(K, [-34, 48, 1], 25, 18, [hue(9), hue(1), hue(3)]); pile(K, [0, 48, 1], 25, 18, [hue(4), hue(2)]); pile(K, [34, 48, 1], 25, 18, [hue(5), hue(6), hue(7)]);
        K.lamp([0, 176, 34], 34, 0.62); K.name(182, 0, 164); K.wide([-45, -22, 0, 22, 45], 0, 22); await x.rest();
    }
    /* ---------- Bottoms: a low cabinet of open shelves, with one rail above it under an arch ---------- */
    {
        const s = at("bottoms"), K = kit(s), W = 114, zb = -13, zf = 15, h = 74, f = flat(), hang = (i, a, yaw, wide) => { const y = 149; K.put("metal", tube([[a - 1.6, y + 0.8, 8], [a, y + 2.1, 8], [a + 1.6, y + 0.4, 8], [a, y - 3.4, 8]], 0.42, STEEL, { nu: 4, nv: 5, caps: false })); rod(K, [a - wide, y - 4, 8], [a + wide, y - 4, 8], 0.55, STEEL, 5); for (const q of [1, -1]) box(K, "metal", a + q * wide * 0.8 - 1, y - 7.4, 6.6, a + q * wide * 0.8 + 1, y - 3.4, 10.6, BRASS); K.piece([...worn(bottoms[i], 0.66), ["cloth", lathe([0, 0.4, 0], [[8.2, -1.6], [8.5, -0.8], [8.5, 0.8], [8.2, 1.4], [0, 1.2]], mul(hue(WEAR[i][1]), 0.62), { nu: 16, rz: 0.56 })]], [a, y - 7.4, 8], turned(WORLD, [0, yaw, 0]), 1.06, needOf("b", i), [a, y - 24, 13.6], 1, 2.05); };
        K.panel(W, 160, [3, 40, 40, 3], [0, 84, -14], 7, tint(K.c, PLUM2, 0.4)); K.put("glow", edge(W, 160, [3, 40, 40, 3], 0.5, 3, 0.7, K.c, 9, 3), [0, 84, -14]); rail(K, 53, 149, 8, -8);
        for (const q of [[0, -42, 6, 7], [4, -20, 4, 7.4], [3, 1, 0, 7.4], [1, 22, -4, 7.4], [2, 43, -6, 7]]) { hang(...q); await ease(); }
        block(f, -W / 2 + 2, 0, zb, W / 2 - 2, 4, zf - 3, mul(PLUM, 0.4)); block(f, -W / 2, 4, zb, W / 2, 7, zf, PLUM2); for (let i = 0; i < 5; i++) { const a = -W / 2 + 1.2 + (i * (W - 2.4)) / 4; block(f, a - 1.2, 7, zb + 2, a + 1.2, h - 3, zf - (i % 4 ? 0.8 : 0), (u, y, z) => mul(PLUM2, 0.45 + 0.55 * smooth((z + 10) / 24))); } block(f, -W / 2 + 2, 38.6, zb + 2, W / 2 - 2, 41, zf - 0.8, (u, y, z) => mul(PLUM2, 0.5 + 0.6 * smooth((z + 10) / 24))); K.put("gloss", f);
        box(K, "gloss", -W / 2 - 1.4, h - 3, zb, W / 2 + 1.4, h, zf + 1.4, WOOD); K.put("metal", tube([[-W / 2 - 1.4, h - 1.5, zf + 1.6], [W / 2 + 1.4, h - 1.5, zf + 1.6]], 0.5, BRASS, { nu: 5, nv: 1 })); for (let i = 0; i < 8; i++) { const a = -W / 2 + 1.2 + ((i % 4) + 0.5) * ((W - 2.4) / 4), y = i < 4 ? 7 : 41; K.sign(face(25.6, 31.4, 0.2, Q.cone, mul(tint(K.c, PLUM2, 0.5), 0.8), 1), [a, y + 15.8, zb + 2.2]); K.put("glow", tube([[a - 11.6, y + (i < 4 ? 30.6 : 29), zf - 2.4], [a + 11.6, y + (i < 4 ? 30.6 : 29), zf - 2.4]], 0.45, CREAM, { nu: 4, nv: 1, caps: false })); }
        [[1, 0, 1, 8], [4, 9, 4], [6, 5, 6, 3], [2, 7, 2], [0, 1, 0], [3, 8, 3, 9], [7, 2, 5], [9, 4, 9, 1]].forEach((L, i) => pile(K, [-W / 2 + 1.2 + ((i % 4) + 0.5) * ((W - 2.4) / 4), i < 4 ? 7 : 41, 2], 21, 20, L.map(hue), 4.6)); pile(K, [-34, h, 2], 24, 18, [hue(5), hue(1)], 4.4); pile(K, [34, h, 2], 24, 18, [hue(3), hue(9), hue(2)], 4.4);
        K.lamp([0, 176, 34], 34, 0.62); K.name(182, 0, 163.6); K.wide([-45, -22, 0, 22, 45], 1, 22); await x.rest();
    }
    /* ---------- Shoes: three slanted, lit shelves that step out toward you, and boxes under them ---------- */
    {
        const s = at("shoes"), K = kit(s), W = 112, SHELF = [[36, 10, 20], [74, 3, 15], [112, -4, 10]], tilt = 20, R = turned(WORLD, [tilt, 0, 0]), side = [[-13, 0], [-13, 150], [-6, 152], [2, 146], [12, 96], [22, 40], [24, 0]], f = flat();
        const pair = (i, u, a, y, z, k = 1.5) => { for (const q of [1, -1]) { const list = coarse(0.27, (put) => shoeShape({ ...Buddy.parse(""), f: i, w: u }, q, hue(u), WHITE, (kd, g) => kd !== "skin" && put(kd, g))); K.piece(list, [a + q * 8.8, y + 6.2, z], turned(R, [0, q * 9 - 8, 0]), k, needOf("f", i), [a + 8.8, y + 4, z + 10], q > 0 ? 0.9 : 0, 1.55); } };
        K.panel(W - 6, 152, [3, 10, 10, 3], [0, 80, -14], 6, tint(K.c, PLUM2, 0.4)); for (const q of [1, -1]) { const e = flat(); e.prism(side, q * (W / 2) - (q > 0 ? 3.4 : 0), q * (W / 2) + (q > 0 ? 0 : 3.4), (y) => mul(PLUM2, 0.45 + 0.6 * smooth(y / 70))); K.put("gloss", e); for (let k = 2; k < 6; k++) { const a = side[k], b = side[k + 1]; K.put("glow", tube([[q * W / 2, a[1], a[0]], [q * W / 2, Math.max(1, b[1]), b[0]]], 0.75, K.c, { nu: 5, nv: 1, caps: false })); } }
        for (const [y, z, d] of SHELF) { const o = [0, y, z], w = W - 7; K.put("gloss", slab(w, d * 2 + 4, 1.8, 0.6, (a, b, q) => (q > 1.2 ? mul(tint(CREAM, K.c, 0.3), 0.62) : mul(PLUM2, 0.6)), 0.4, 1), o, turned(UP, [0, 0, 0]).map((v, i) => G.at([0, 0, 0], R, ...v))); const lip = G.at(o, R, 0, 1.2, d + 2.4); K.put("glow", tube([[-w / 2, lip[1], lip[2]], [w / 2, lip[1], lip[2]]], 0.95, tint(K.c, WHITE, 0.25), { nu: 6, nv: 1, caps: false })); K.put("metal", tube([[-w / 2, lip[1] + 1.8, lip[2] + 0.2], [w / 2, lip[1] + 1.8, lip[2] + 0.2]], 0.55, BRASS, { nu: 5, nv: 1, caps: false })); }
        const on = (row, i, u, a) => { const [y, z] = SHELF[row], o = G.at([0, y, z], R, 0, 1.8, -4); pair(i, u, a, o[1], o[2]); }; on(2, 4, 3, 0); await x.rest(); on(1, 0, 4, -23); on(1, 1, 5, 24); await x.rest(); on(0, 2, 2, -24); on(0, 3, 1, 24); await x.rest();
        // boxes: under the lowest shelf, and either side of the top pair
        const crate = (a, y, z, w, h, d, u) => { const c = hue(u); block(f, a - w / 2, y, z - d / 2, a + w / 2, y + h - 3, z + d / 2, mul(c, 0.72)); block(f, a - w / 2 - 0.6, y + h - 3, z - d / 2 - 0.6, a + w / 2 + 0.6, y + h, z + d / 2 + 0.6, c); }; [[-38, 1], [-13, 2], [12, 6], [37, 4]].forEach(([a, u], i) => { crate(a, 0, 6, 23, 10, 24, u); if (i % 3) crate(a + (i === 1 ? 1 : -1.4), 10, 5, 22, 9, 22, [5, 9, 7, 3][i]); }); K.put("cloth", f);
        for (const [y, z] of SHELF) K.lamp([0, y + 26, z + 26], 20, 0.34); K.lamp([0, 170, 34], 30, 0.5); K.name(175, -1, 156); K.wide([-46, -23, 0, 23, 46], 5, 22); await x.rest();
    }
    /* ---------- Glasses: a tall tower lit from behind, one frame on each glass shelf ---------- */
    {
        const s = at("glasses"), K = kit(s), W = 66, y0 = 34, y1 = 164, f = flat(), Y = [42, 67, 92, 117, 142];
        block(f, -57, 0, -13, 57, 5, 17, mul(PLUM, 0.42)); K.put("gloss", f); for (const q of [1, -1]) { const a = q * 46; K.put("gloss", lathe([a, 0, 2], [[11.6, 5], [11.6, 60.6], [11.6, 60.6], [0, 61]], (u, v, p) => mul(PLUM2, 0.5 + 0.5 * smooth(p[1] / 40)), { nu: 14 })); K.put("metal", ring([a, 58, 2], WORLD, 11.8, 0.6, BRASS, { nu: 4, nv: 14 })); K.put("metal", ring([a, 8, 2], WORLD, 11.8, 0.6, BRASS, { nu: 4, nv: 14 })); }
        chest(K, W + 4, y0, -13, 15, 1, 1); K.put("gloss", sweep(W, y1 - y0, [2, 14, 14, 2], [[0, 0], [0, 21], [0, 21], [-1, 22], [-1, 22], [-3.6, 22], [-3.6, 22], [-3.8, 6]], (a, b, z, q) => mul(q < 6 ? PLUM2 : tint(K.c, PLUM2, 0.4), q > 6 ? 0.7 : q < 2 ? 0.6 : 1), { n: 4 }), [0, (y0 + y1) / 2, -13]); K.put("metal", edge(W, y1 - y0, [2, 14, 14, 2], -2, 9.2, 0.7, BRASS, 4, 3), [0, (y0 + y1) / 2, 0]); K.put("glow", edge(W, y1 - y0, [2, 14, 14, 2], 0.5, 5, 0.8, K.c, 4, 3), [0, (y0 + y1) / 2, 0]);
        K.sign(face(W - 7.4, y1 - y0 - 7.4, [0.5, 10, 10, 0.5], Q.cone, mul(tint(K.c, WHITE, 0.42), 1.1), 4), [0, (y0 + y1) / 2, -8]);
        const sit = [5, 4, 2, 1, 3]; for (let i = 0; i < 5; i++) { const g = sit[i]; const y = Y[4 - i] - 4; box(K, "gloss", -W / 2 + 3.8, y - 6.6, -8, W / 2 - 3.8, y - 5.2, 8.4, tint(K.c, WHITE, 0.55)); K.put("glow", tube([[-W / 2 + 3.8, y - 5.9, 8.6], [W / 2 - 3.8, y - 5.9, 8.6]], 0.5, tint(K.c, WHITE, 0.5), { nu: 4, nv: 1, caps: false })); K.put("gloss", lathe([0, y - 5.2, 0], [[4.4, 0], [3.4, 3], [2.4, 6.2], [0, 7.4]], tint(PLUM2, C.lt, 0.35), { nu: 10 })); const list = coarse(g === 4 ? 0.25 : 0.34, (put) => glasses({ ...Buddy.parse(""), g }, put)); K.piece(list, [0, y + 4.4, -13.6], turned(WORLD, [4, 0, 0]), 1.08, needOf("g", g), [0, y - 3.4, 8.4], 0.72, g === 4 ? 1.3 : g === 3 ? 1.4 : 1.2); await ease(); }
        // on the two posts: a little round mirror, and two cases
        K.put("metal", lathe([-46, 61, 2], [[6, 0], [5.6, 1], [1, 1.8], [0.9, 13]], BRASS, { nu: 14 })); { const F = turned(OUT, [0, 0, 0]), o = [-46, 84, 2]; K.put("metal", lathe(o, [[10.6, -1.2], [11.4, 0], [11.4, 1], [10.2, 1.6], [9.8, 0.9]], BRASS, { nu: 18, F })); K.sign(face(19.8, 19.8, 9.9, Q.mirror, WHITE, 6), [-46, 84, 3.1]); } [[61, 5, 8], [66.4, 1, -14]].forEach(([y, u, r]) => K.put("gloss", ell([46, y + 2.7, 2], [9, 2.7, 4.4], (a, b) => mul(hue(u), b > 0.46 && b < 0.54 ? 0.4 : 1), { nu: 14, nv: 8, e: 0.6, ey: 0.7, F: turned(WORLD, [0, r, 0]) })));
        K.lamp([0, 174, 32], 30, 0.45); K.lamp([0, 100, 40], 26, 0.3, CREAM); K.name(181, 4, 164, 0.225, -2); K.wide([-46, -23, 0, 23, 46], 1, 20); await x.rest();
    }
    /* ---------- Hats: an arch of bulbs, pegs and stands at different heights, and hat boxes ---------- */
    {
        const s = at("hats"), K = kit(s), W = 114, H = 162, r = [3, 56, 56, 3], o = [0, 85, -14], hat = (a, k, make) => [coarse(a === 4 ? 0.36 : a === 6 ? 0.36 : 0.27, (put, hang) => hats({ ...Buddy.parse(""), h: 9, a, k }, put, hang)).map(([kd, g]) => [kd, place(g, [0, -14, 0])]), make], shape = (a, k) => hat(a, k)[0];
        K.panel(W, H, r, o, 7, tint(K.c, PLUM2, 0.45), 0.95); along(W, H, r, -2.6, 12.4, 12).forEach(([a, b], i) => { if (85 + b < 44) return; K.put("glow", pip([a, 85 + b, -6.8], 1.9, i % 2 ? light(C.am, 0.42) : CREAM)); K.halo([a, 85 + b, -4], 7.5, i % 2 ? C.am : CREAM, 0.4); });
        // a round step with a wooden top, flat against the wall
        const half = (rad, y0, y1, c, top) => K.put("gloss", lathe([0, 0, -13], [[rad, y0], [rad, y1 - 1], [rad, y1 - 1], [rad - 1, y1], [rad - 1, y1], [0, y1]], (u, v, p) => (v > 0.7 ? top : mul(c, 0.5 + 0.5 * smooth(p[1] / 24))), { nu: 26, rz: 0.62 })); half(57, 0, 14, PLUM2, WOOD); half(44, 14, 26, PLUM2, WOOD); K.put("metal", surfRing(57.2, 11, 0.62, BRASS)); K.put("metal", surfRing(44.2, 23, 0.62, BRASS));
        const peg = (a, y, z) => { K.put("metal", lathe([a, y, -7.4], [[4.6, 0], [4.6, 1], [1.4, 1.8], [1.2, z + 2], [3, z + 3], [3, z + 4.4], [0, z + 5]], BRASS, { nu: 9, F: OUT })); }, post = (a, y0, y, z) => { K.put("metal", lathe([a, y0, z], [[6.6, 0], [6.4, 0.9], [1.3, 2], [1.1, y - y0 - 7]], BRASS, { nu: 9 })); K.put("cloth", ell([a, y - 4, z], [9, 7.6, 9], tint(PLUM2, C.lt, 0.3), { nu: 10, nv: 5 })); };
        const put = (a, k, px, py, pz, sc, rx, ry, need, pad) => K.piece(shape(a, k), [px, py, pz], turned(turned(WORLD, [0, ry, 0]), [rx, 0, 0]), sc, need, pad, 1, a === 6 ? 0.45 : a === 4 ? 0.8 : a === 2 ? 1.95 : 1.55); const N = (i) => needOf("a", i);
        peg(-32, 126, 3); put(1, 1, -32, 126, 3, 0.66, 26, 14, N(1)); peg(32, 126, 3); put(3, 4, 32, 126, 3, 0.6, 30, -10, N(3)); await ease(); peg(0, 146, 3); put(6, 2, 0, 146, 5, 0.72, 16, 0, N(6), [0, 136, 19]); await ease();
        post(0, 26, 101, 0); put(5, 2, 0, 104, 0, 0.72, 4, 0, N(5), [0, 96, 8.4]); await ease(); post(-34, 26, 80, 2); put(2, 7, -34, 84, 2, 0.7, 6, 8, N(2)); await ease(); post(34, 26, 80, 2); put(7, 2, 34, 82, 2, 0.68, 14, -18, N(7), [34, 70.4, 10.3]); await ease(); post(0, 26, 58, 8); put(4, 6, 0, 56, 8, 0.72, 10, 0, N(4));
        // two hat boxes
        const hatbox = (a, y, z, rad, h, c, c2) => { K.put("cloth", lathe([a, y, z], [[rad, 0], [rad, h - 4], [rad, h - 4], [rad + 0.8, h - 4], [rad + 0.8, h], [rad + 0.8, h], [0, h]], (u, v) => mul(c, v < 0.1 ? 0.6 : 1), { nu: 14 })); K.put("cloth", surfRing(rad + 1, y + h - 2, 0.8, c2, a, z, 1)); }; hatbox(-33, 14, 14, 10, 14, hue(1), hue(9)); hatbox(34, 14, 14, 9.4, 12, hue(6), hue(9));
        K.lamp([0, 172, 36], 36, 0.6); K.name(184, 0, 164.6); K.wide([-44, -22, 0, 22, 44], 0, 22); await x.rest();
    }
    /* ---------- Hair and face: a dressing table, a round mirror with bulbs, and styling heads ---------- */
    {
        const s = at("hair"), K = kit(s), W = 114, y1 = 60, HC = [0, 2, 1, 4, 3, 0, 1, 5, 2], form = tint(rgb("#DDD6EA"), PLUM2, 0.12);
        K.panel(W, 160, [3, 30, 30, 3], [0, 84, -14], 7, tint(K.c, PLUM2, 0.42)); K.put("glow", edge(W, 160, [3, 30, 30, 3], 0.5, 3, 0.7, K.c, 5, 3), [0, 84, -14]);
        // the table: three drawers, and turned legs with room for a stool
        const f = flat(); block(f, -W / 2, y1 - 16, -13, W / 2, y1 - 3, 15, (a, y) => mul(PLUM2, 0.7 + 0.3 * smooth((y - 44) / 10))); K.put("gloss", f); box(K, "gloss", -W / 2 - 1.4, y1 - 3, -13, W / 2 + 1.4, y1, 16.6, WOOD); K.put("metal", tube([[-W / 2 - 1.4, y1 - 1.5, 16.8], [W / 2 + 1.4, y1 - 1.5, 16.8]], 0.5, BRASS, { nu: 5, nv: 1 })); for (const a of [-38, 0, 38]) { K.put("gloss", slab(35, 10, 1.2, 1.4, (u, v, z) => mul(tint(PLUM2, C.lt, 0.08), z > 1 ? 1 : 0.6), 0.5, 1), [a, y1 - 9.6, 15]); knob(K, [a, y1 - 9.6, 17.4], 1.7); } for (const a of [-1, 1]) for (const z of [-9, 11]) K.put("gloss", lathe([a * 52, 0, z], [[1.6, 0], [2, 5], [2.9, 34], [2.4, 37], [3.4, 40], [3.4, 45]], WOOD2, { nu: 8 }));
        K.put("cloth", lathe([0, 0, 18], [[11, 16], [13.4, 18.4], [13.6, 23], [12, 26], [7, 27.4], [0, 27.8]], (u, v) => mul(K.c, 0.42 + 0.5 * v), { nu: 14, soft: 2 })); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; rod(K, [8 * Math.sin(a), 17, 18 + 8 * Math.cos(a)], [12 * Math.sin(a), 0, 18 + 12 * Math.cos(a)], 0.9); } K.put("metal", ring([0, 17, 18], WORLD, 12, 0.7, BRASS, { nu: 4, nv: 14 }));
        // the mirror
        const m = [0, 124, -7], mr = 20; K.put("gloss", lathe(m, [[mr + 6, 0], [mr + 6, 3], [mr + 6, 3], [mr + 5, 4], [mr + 5, 4], [mr + 0.6, 4], [mr + 0.6, 4], [mr, 2]], PLUM2, { nu: 24, F: OUT })); K.put("metal", ring([0, 124, -3.4], OUT, mr + 6, 0.8, BRASS, { nu: 4, nv: 24 })); K.sign(face(mr * 2 + 0.6, mr * 2 + 0.6, mr + 0.3, Q.mirror, WHITE, 9), [0, 124, -4.8]); for (let i = 0; i < 14; i++) { const a = ((i + 0.5) / 14) * TAU, q = [(mr + 3) * Math.sin(a), 124 + (mr + 3) * Math.cos(a), -3]; K.put("glow", pip(q, 1.8, CREAM)); K.halo([q[0], q[1], 0], 9, CREAM, 0.36); }
        for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.36, q = [(mr - 6) * Math.sin(a), 124 - (mr - 6) * Math.cos(a), -4.5 + i * 0.05], uv = { u0: mixN(Q.mood.u0, Q.mood.u1, i / 5), u1: mixN(Q.mood.u0, Q.mood.u1, (i + 1) / 5), v0: Q.mood.v0, v1: Q.mood.v1 }; K.sign(face(8.4, 8.4, 4.2, uv, WHITE, 4), q); }
        // shelves, and the heads
        const shelf = (a, y, w = 30) => { box(K, "gloss", a - w / 2, y - 2.4, -8, a + w / 2, y, 11, WOOD); K.put("glow", tube([[a - w / 2 + 1, y - 2.6, 10], [a + w / 2 - 1, y - 2.6, 10]], 0.5, CREAM, { nu: 4, nv: 1, caps: false })); for (const q of [1, -1]) rod(K, [a + q * (w / 2 - 4), y - 2, 8], [a + q * (w / 2 - 4), y - 9, -7], 0.7); }; for (const q of [1, -1]) { shelf(q * 40, 92); shelf(q * 40, 126); }
        const head = (i, a, y, z, k, yaw) => { const F = turned(WORLD, [0, yaw, 0]), o = [a, y + 24 * k, z]; K.put("cloth", ell(o, [1, 1, 1], form, { nu: 10, nv: 6, F, warp: (d) => mul(headPt(unit(d), -0.5), k) })); K.put("cloth", lathe([a, y, z], [[8.6, 0], [8.6, 1.4], [5, 2.6], [4.4, 7]].map(([u, v]) => [u * k, v * k]), (u, v) => mul(form, 0.6 + 0.2 * v), { nu: 9 })); let L = coarse(0.17, (put, hang) => hairShapes({ ...Buddy.parse(""), h: i, c: HC[i], k: [1, 1, 1, 1, 2, 1, 6, 1, 1][i] }, put, hang)); if (i === 2) L = L.filter(([, g]) => { let z2 = 0; for (let q = 2; q < g.p.length; q += 3) z2 += g.p[q]; return z2 / (g.p.length / 3) > -9; }); K.piece(L, o, F, k, null, null, 1, i === 2 ? 2.4 : 2.05); };   // the curls behind can't be seen
        const TALL = [[4, -40, 126, 0, 0.56, 12], [6, 40, 126, 0, 0.5, -12], [2, -40, 92, 0, 0.56, 14], [7, 40, 92, 0, 0.56, -14]]; for (const q of TALL) { head(...q); await x.rest(); } for (const q of [[3, -43, 60, 2, 0.6, 16], [0, -20, 60, 5, 0.54, 8], [1, 21, 60, 4, 0.52, -8], [8, 44, 60, 2, 0.56, -16]]) { head(...q); await x.rest(); }
        // a cup of brushes and a comb
        K.put("gloss", lathe([0, y1, 6], [[4, 0], [4.6, 9], [4.6, 9], [3.8, 9], [3.6, 2]], (u, v) => mul(K.c, v > 0.6 ? 0.35 : 0.85), { nu: 14 })); [[-1.8, -14, 1], [1.6, 12, 2], [0.2, 2, 5]].forEach(([a, r, u], i) => { const F = turned(WORLD, [4, 0, -r]), p = [a, y1 + 3, 6], q = (y) => G.at(p, F, 0, y, 0); K.put("gloss", tube([q(0), q(13)], 0.8, i ? WOOD : CREAM, { nu: 6, nv: 1 })); K.put("cloth", ell(q(17), [2.6, 4.4, 1.5], (m2, v) => (v > 0.3 ? hue(u) : mul(hue(u), 0.6)), { nu: 10, nv: 7, F })); });
        K.lamp([0, 172, 34], 32, 0.55); K.lamp([0, 122, 26], 22, 0.3, CREAM); K.name(182, 0, 163.6); K.wide([-44, -22, 0, 22, 44], 0, 22); const w = G.at(K.O, K.F, 0, 0, 18); solid.push([w[0], w[2], 14]); await x.rest();
    }
    /* ---------- Capes and packs: a trophy wall, and a travel trunk ---------- */
    {
        const s = at("packs"), K = kit(s), W = 116, r = [6, 58, 58, 6], back = turned(WORLD, [0, 180, 0]), plaque = (a, y, w, h, q) => { K.put("gloss", sweep(w, h, q, [[0, 0], [0, 2], [0, 2], [-1.2, 3], [-1.2, 3], [null, 3]], (u, v, z) => mul(z > 2.5 ? WOOD : WOOD2, 0.75 + 0.35 * smooth((v + h / 2) / h)), { n: 4 }), [a, y, -8]); K.put("metal", edge(w, h, q, -2.4, 3.1, 0.55, BRASS, 4, 3), [a, y, -8]); };
        K.panel(W, 162, r, [0, 85, -16], 7, tint(K.c, PLUM2, 0.35)); K.put("glow", edge(W, 162, r, 0.5, 3, 0.7, K.c, 9, 3), [0, 85, -16]);
        const back3 = (i, u) => { const list = [], root = new T.Group(), chest = new T.Group(); root.add(chest); const was = G.detail(0.25); let pose; try { const mesh = (g, m, to) => { const q = new T.Mesh(new T.BufferGeometry(), m); q.geometry.setAttribute("position", new T.BufferAttribute(g.p, 3)); q.geometry.setAttribute("normal", new T.BufferAttribute(g.n, 3)); q.geometry.setAttribute("color", new T.BufferAttribute(g.c, 3)); q.geometry.setAttribute("uv", new T.BufferAttribute(g.t, 2)); q.geometry.setIndex(new T.BufferAttribute(g.i, 1)); to.add(q); return q; }; pose = backItem(T, { ...Buddy.parse(""), x: i, u }, { mesh, mat: fake, own: [], root, chest, chestPut: (k, g) => list.push([k, g]) }); } finally { G.detail(was); } if (i > 1) { const b = bones(Buddy.REST), C0 = [0, -b.chest[1], 0]; pose(b, 0.52, [0, 0, 0]); for (const [k, g, m] of pieces(root)) if (k !== "glow") list.push([k, m.userData.limb ? place(g, C0) : g]); } return list; };
        plaque(0, 133, 74, 40, 19); K.piece(back3(4, 0), [0, 138, -9], back, 1.24, needOf("x", 4), [0, 122, 3], 1, 2.1); await x.rest();
        plaque(-38, 78, 32, 46, 14); K.piece(back3(1, 5), [-38, 91.6, -13], back, 1.16, needOf("x", 1), [-38, 70, 12], 1, 1.5); plaque(38, 78, 32, 46, 14); K.piece(back3(3, 0), [38, 94.6, -14], back, 1.16, needOf("x", 3), [38, 74, 8]); await x.rest();
        plaque(0, 80, 40, 50, 18); K.piece(back3(2, 0), [0, 100, -12], back, 1.06, needOf("x", 2), [0, 78, 10], 1, 2.7); await x.rest();
        // the trunk
        K.put("gloss", sweep(74, 27, 2, [[0, 0], [0, 26], [0, 26], [-1, 27], [-1, 27], [null, 27]], (a, b, z) => mul(WOOD, z > 26 ? 1 : 0.8), { n: 1 }), [0, 14.5, -12]); { const e = flat(), P = [[-12, 28]]; for (let i = 0; i <= 6; i++) { const q = (Math.PI / 2) * (i / 6); P.push([-12 + 27 * Math.sin(q), 28 + 9 * Math.cos(q)]); } e.prism(P, -37, 37, (y) => mul(WOOD, 0.8 + 0.3 * smooth((y - 27) / 10))); K.put("gloss", e.done()); } for (const a of [-26, 26]) { box(K, "metal", a - 2.6, 1, 14.6, a + 2.6, 28, 16, mul(BRASS, 0.85)); K.put("metal", surf(1, 6, (u, v) => { const b = Math.PI * (v * 0.5); return [a + (u - 0.5) * 5.2, 28 + 9.8 * Math.sin(b), -12 + 28 * Math.cos(b)]; }, mul(BRASS, 0.85), { round: false, flip: false })); } K.put("metal", slab(9, 9, 1.8, 2, BRASS, 0.6, 2), [0, 26, 15]); box(K, "cloth", -0.9, 22.6, 16.9, 0.9, 27, 17, mul(NIGHT, 0.6)); for (const a of [-37, 37]) for (const y of [4, 25]) K.put("metal", ell([a - Math.sign(a) * 1.4, y, 13.6], [3.2, 3.2, 3.2], mul(BRASS, 0.9), { nu: 8, nv: 6, e: 0.6 }));
        K.lamp([0, 176, 34], 36, 0.62); K.lamp([0, 100, 40], 24, 0.25, CREAM); K.name(182, -2, 153, 0.225, -12.5); K.wide([-46, -23, 0, 23, 46], -1, 20); await x.rest();
    }
    cache.clear();

    /* ---------- where each piece meets the floor: soft and dark (one shape that only darkens). And the one light of its own: it comes up round the rack you are near ---------- */
    const soft = (rows, n, at3) => { const p = [], c = [], ix = []; rows.forEach(([grow, v], j) => { for (let i = 0; i < n; i++) { const q = at3(i / n, grow); p.push(...q); c.push(v, v, v); if (j) { const a = (j - 1) * n + i, b = (j - 1) * n + ((i + 1) % n); ix.push(a, b, a + n, b, b + n, a + n); } } }); return { p, c, ix }; };
    const own = (list, how) => { const g = new T.BufferGeometry(), p = [], c = [], ix = []; for (const q of list) { const n = p.length / 3; p.push(...q.p); c.push(...q.c); ix.push(...q.ix.map((v) => v + n)); } g.setAttribute("position", new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(c), 3)); g.setIndex(ix); const m = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: 2, ...how }), o = new T.Mesh(g, m); o.frustumCulled = false; x.scene.add(o); x.ends.push(() => { g.dispose(); m.dispose(); }); return o; };
    /** A rounded box seen from above: k of the way round it, grown outward by `grow`. */
    const loop = (w, z0, z1, k, grow) => { const a = k * TAU, X = Math.sin(a), Z = Math.cos(a), e = 0.32, hx = w / 2, hz = (z1 - z0) / 2; return [Math.sign(X) * Math.pow(Math.abs(X), e) * Math.max(0, hx + grow), Math.sign(Z) * Math.pow(Math.abs(Z), e) * Math.max(0, hz + grow) + (z0 + z1) / 2]; };
    const FOOT = { hair: [110, -14, 16, 0.72], hats: [112, -14, 24], glasses: [116, -14, 17], tops: [114, -14, 15], bottoms: [116, -14, 15], shoes: [112, -14, 22], packs: [80, -16, 18], store: [182, -38, 18], style: [70, -14, 6, 0.8] }, under = [];
    for (const s of stops) if (FOOT[s.id]) { const [w, z0, z1, d = 0.5] = FOOT[s.id], a = s.yaw * D2R, S1 = Math.sin(a), C1 = Math.cos(a); under.push(soft([[-400, d], [3, mixN(d, 1, 0.45)], [9, mixN(d, 1, 0.8)], [18, 1]], 24, (k, grow) => { const [X, Z] = loop(w, z0, z1, k, grow); return [s.x + X * C1 + Z * S1, 0.45, s.z - X * S1 + Z * C1]; })); }
    // (three.js by number, the names are not in our small copy of it: custom, add, zero, source color: what is there, times this)
    own(under, { blending: 5, blendEquation: 100, blendSrc: 200, blendDst: 202 }).renderOrder = 1;
    const wash = own([soft([[-200, 0.2], [-24, 0.16], [0, 0.05], [22, 0]], 28, (k, grow) => { const [X, Z] = loop(96, 6, 64, k, grow); return [X, 0.9, Z]; }), soft([[-200, 0.3], [-4, 0.3], [4, 0.17], [12, 0.06], [24, 0]], 40, (k, grow) => { const [X, Y] = loop(116, 8, 164, k, grow); return [X, Y, -12.6]; })], { blending: T.AdditiveBlending }), DEEP = { store: -24.6, style: -6.6 }, near = { id: "", k: 0 }; wash.renderOrder = 6; wash.visible = false;
    await x.rest();
    const tools = { kit, box, rod, knob, chest, pile, solid, part, Q, at, BRASS, WOOD, WOOD2, CREAM, NIGHT, PLUM, PLUM2, STEEL, WHITE, FT, navy, hue }, store = await makeStore(T, x, tools);

    /* ---------- something new: color it in where it stands ---------- */
    const open = (L) => {
        const put = (n, i, f) => { const m = x.made[n], a = m.at[i], A = m.g.attributes; f(A, a, m.own); };
        for (const [n, i, c, t] of L.parts) put(n, i, (A, a, own) => { const m = c.length, v = own ? x.tone({ p: A.position.array.slice(a * 3, a * 3 + m), n: A.normal.array.slice(a * 3, a * 3 + m), c: c.slice() }).c : c; A.color.array.set(v, a * 3); A.color.needsUpdate = true; if (n === "signs") { A.uv.array.set(t, a * 2); A.uv.needsUpdate = true; } });
        for (const [n, i] of L.pads) put(n, i, (A, a) => { const P = A.position.array, to = x.made[n].at[i + 1] || P.length / 3; for (let q = a + 1; q < to; q++) for (let j = 0; j < 3; j++) P[q * 3 + j] = P[a * 3 + j]; A.position.needsUpdate = true; });
    };
    function dress(you) {
        if (!you) return; if (you.me) for (let i = locks.length - 1; i >= 0; i--) if (Buddy.earned(locks[i].need, you.me)) open(locks.splice(i, 1)[0]); store.dress(you);
    }
    return { solid, dress, tick(t, dt, a) {
        // the rack you are near lights up behind; with less motion it is simply on
        const want = a && a.here && !a.trying ? a.dock || a.near || "" : "", s = want && FOOT[want] ? at(want) : null; if (s && near.id !== want && near.k < 0.02) { near.id = want; near.k = 0; { const d = DEEP[want] || 0; wash.position.set(s.x + d * Math.sin(s.yaw * D2R), 0, s.z + d * Math.cos(s.yaw * D2R)); } wash.rotation.y = s.yaw * D2R; wash.scale.set({ store: 1.24, style: 0.74 }[want] || 1, want === "style" ? 0.9 : 1, 1); }
        const to = s && near.id === want ? 1 : 0; near.k = x.calm ? to : to > near.k ? Math.min(1, near.k + dt * 3.2) : Math.max(0, near.k - dt * 5); wash.visible = near.k > 0.01; if (wash.visible) wash.material.color.set(at(near.id).c).multiplyScalar(smooth(near.k)); store.tick(t, dt, a);
    }, end() { if (store.end) store.end(); } };

    /** A flat brass band round a half-round step (or a whole one, round = 1). */
    function surfRing(rad, y, r, c, a = 0, z = -13, round = 0.62) { return tube((t) => { const q = t * TAU; return [a + rad * Math.sin(q), y, z + rad * round * Math.cos(q)]; }, r, c, { nu: 4, nv: 18, loop: true, hint: [0, 1, 0] }); }
}

/** Neon words: a soft spill, a colored tube, a hot middle (the hall's own look, sized for a narrower sign). */
function neonWords(t, c) {
    const mix = (a, b, k) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), u = p(a), w = p(b); return "#" + u.map((v, i) => Math.round(v + (w[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
    return (g, w, h) => {
        g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.font = "800 60px " + FT; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = g.lineCap = "round"; const m = g.measureText("H"), y = h / 2 + m.actualBoundingBoxAscent / 2 - 2;
        g.shadowColor = c; for (const [b, a, l] of [[22, 0.5, 5], [10, 0.7, 5]]) { g.shadowBlur = b; g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = l; g.strokeText(t, w / 2, y); } g.shadowBlur = 0; g.globalAlpha = 1; g.strokeStyle = c; g.lineWidth = 5; g.strokeText(t, w / 2, y); g.fillStyle = mix(c, "#FFFFFF", 0.7); g.fillText(t, w / 2, y); g.fillStyle = "#FFFFFF"; g.globalAlpha = 0.5; g.fillText(t, w / 2, y);
    };
}
/** The small pictures: a lamp's light on a back panel (gray, so each rack tints it), a mirror, and five faces from the character's own eyes and smiles. */
function paintBits(g) {
    const on = (a, b, w, h, f) => { g.save(); g.beginPath(); g.rect(a, b, w, h); g.clip(); g.translate(a, b); f(w, h); g.restore(); };
    on(0, 0, 162, 220, (w, h) => { let q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#B9B2C4"); q.addColorStop(0.55, "#8C84A0"); q.addColorStop(1, "#5A5272"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter"; for (const [r, a] of [[1, 0.16], [0.7, 0.14], [0.42, 0.12]]) { q = g.createRadialGradient(w / 2, 0, 0, w / 2, 20, h * r); q.addColorStop(0, "rgba(255,226,180," + a * 1.6 + ")"); q.addColorStop(1, "rgba(255,226,180,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h); } });
    on(168, 0, 220, 220, (w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, "#DCE8FF"); q.addColorStop(0.35, "#8FA8DC"); q.addColorStop(0.7, "#5A5FA8"); q.addColorStop(1, "#3E3678"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.28)"; for (const [a, b] of [[20, 26], [58, 10]]) { g.beginPath(); g.moveTo(a + 70, -4); g.lineTo(a + 70 + b, -4); g.lineTo(a + b - 60, h + 4); g.lineTo(a - 60, h + 4); g.fill(); } });
    [["#7FC4FF", 0, 0], ["#F2B33D", 1, 1], ["#46D08A", 2, 0], ["#FF9CC2", 5, 3], ["#B9A2FF", 3, 4]].forEach(([c, e, m], i) => on(396 + i * 88, 0, 88, 88, () => { g.fillStyle = c; g.fillRect(-2, -2, 92, 92); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 6; g.beginPath(); g.arc(44, 44, 40, 0, TAU); g.stroke(); for (const s of [1, -1]) { g.save(); g.translate(44 + s * 17, 38); g.scale(2.3, 2.3); eyeArt(g, e, 1, s); g.restore(); } g.save(); g.translate(44, 62); g.scale(2.2, 2.2); mouthArt(g, m); g.restore(); }));
}
