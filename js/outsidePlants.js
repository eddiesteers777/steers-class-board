/* ==========================================
   Anchor Board — the plants outside the Arcade (Dec 23 2026): grass with real blades, leafy trees, palms, shrubs and flowers, all of them moving in the wind.
   One piece on its own. It knows nothing about the island, the hall or the lighthouse: whoever builds the scene says what stands where, and hands in the light.

   const plants = await createPlants(T, { spots, lawn, air, quality, calm })      T: js/vendor/three.min.js
     spots    [{ kind: "palm" | "tree" | "oval" | "shrub" | "flower", x, y, z, h (how tall; a shrub: how wide from its middle), turn (radians), hue (0..1), door }]
              where today's plants stand: js/outsidePlantSpots.js. door: it can be seen from inside the hall through the open door. on: { near }, shared by the plants of one
              place: they are only drawn while near is true (js/pathWorld.js; call again() after it changes). on.shows(x, z): and of those, only the ones it says yes to (js/town3d.js).
     lawn     { boxes: [[x0, z0, x1, z1]], thick(x, z) -> 0..1 (0: no grass here), floor(x, z) -> how high the ground is, soil: [r, g, b] (the ground's own color, linear) }
     air      the scene's own light, shared, never copied: { sunD, sunC, skyC, lowC, fogC, fogA, fogB, lampP, lampK } (js/path3d.js air()). Or leave it out and hand in
     look     { AIR, SUNNY } (js/coastLight.js's own two pieces, when air is its makeLight()): the plants then stand in that sky's light, lie in its shadows, and have its haze and
              its picture grade, and none of the next three is needed.
     lamps    sun (a DirectionalLight), sky (a HemisphereLight) and fog ({ color, near, far } or { color, density }): they are read again every update.
     shadows  true: the plants take and cast the shadows of the scene's own DirectionalLight (three.js shadow maps).
     quality  "high" | "medium" | "low".     calm: less motion was asked for, so nothing sways.
   plants.group            add it where the spots are measured from (its own turn and place are followed)
   plants.update(t, eye)   once a frame. t: seconds. eye: { x, z, yaw } on the same map as the spots, yaw as atan2(dx, dz) of the way they look (left out: all round)
   plants.through(on)      only the trees that show through the hall's open door (2 draws): for the frames drawn from inside the hall
   plants.setQuality(q)    plants.setCalm(on)    plants.info() -> { draws, tris, blades }    plants.dispose()

   How: every kind is one shape drawn many times in one go (InstancedMesh), leaves and bark on one picture (art/hall/plants.webp, drawn by tools/hub/plants/draw.py), so a
   whole island of plants is six to eight draws. The leaves are cut out by the picture's alpha, softened by the canvas's own antialiasing (alpha to coverage). Ideas, not code, from: GPU Gems 3
   ch. 16 (main bend, branch bend, flutter); published talks on drawing grass (single blades near by, gusts that roll over the field);
   round normals for leaf cards, and "Anti-aliased Alpha Test" by Ben Golus (cut-outs that keep their thickness far away). Every line and picture here is our own.
========================================== */
const TAU = Math.PI * 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, t) => a + (b - a) * t, ease = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };
const dice = (s) => { let r = s % 2147483647 || 7; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
/** Where each picture sits, in dots of the 2048 x 1024 sheet: the same list as in tools/hub/plants/draw.py. */
const W = 2048, H = 1024, CELLS = { frond: [0, 0, 1024, 256], frond2: [0, 256, 1024, 256], leaves: [1024, 0, 512, 512], leaves2: [1536, 0, 512, 512], shrub: [0, 512, 512, 512], flower: [512, 512, 256, 256], grass: [1024, 512, 512, 256], grass2: [1024, 768, 512, 256], bark: [1536, 512, 256, 482], palmbark: [1792, 512, 256, 482] };
const cell = (n, pad = 5) => { const [x, y, w, h] = CELLS[n]; return { u0: (x + pad) / W, u1: (x + w - pad) / W, v0: 1 - (y + h - pad) / H, v1: 1 - (y + pad) / H }; }, WHITE = [1792 / W, 1 - 1011 / H], BLOOMS = [[0, 0], [256 / W, 0], [0, -256 / H], [256 / W, -256 / H]];

/** How much of everything. cards: leaf pictures in a crown. near: how far single blades of grass go (under: how much nearer the pictures of tufts start, to fill in between fewer blades). far: how far grass goes at all. gap: how far apart tufts stand (blades, cards). */
export const LEVELS = {
    high: { pic: "plants", soft: true, tree: 150, oval: 130, shrub: 40, core: [6, 3], fronds: 24, joints: 7, nuts: 5, trunk: [10, 8], limbs: 5, blades: 9, bend: 3, near: 430, far: 1500, gap: [9.5, 28], most: [1700, 2200], undergrowth: 1, foot: true },
    medium: { pic: "plants-s", soft: true, tree: 92, oval: 80, shrub: 26, core: [6, 3], fronds: 18, joints: 5, nuts: 3, trunk: [7, 5], limbs: 4, blades: 6, bend: 2, near: 260, far: 1200, gap: [11.5, 33], most: [1300, 1700], under: 0.3, undergrowth: 0.6, foot: true },
    low: { pic: "plants-s", soft: false, tree: 46, oval: 40, shrub: 13, core: [6, 3], fronds: 12, joints: 3, nuts: 0, trunk: [5, 3], limbs: 0, blades: 0, bend: 0, near: 0, far: 800, gap: [0, 38], most: [0, 1000], undergrowth: 0, foot: true },
};

/* ---------- shapes. Every corner has a place, a normal, a picture place, and aux: [how open to the sky (under 0: bark), how loose (0 at the stem, 1 at a tip), when it flutters, how high up the plant (0..1)] ---------- */
const V = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit: (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix: (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)] };
function shape() {
    const P = [], N = [], U = [], A = [], I = [];
    const me = {
        dot(p, n, u, a) { P.push(...p); N.push(...n); U.push(...u); A.push(...a); return P.length / 3 - 1; }, tri(...i) { I.push(...i); },
        /** A round stem along pts, r(t) thick. high(p): how far up the plant a point is. */
        stem(pts, r, nu, c, high, turns = 1, loose = 0) {
            const n = pts.length; let last = null, run = 0;
            pts.forEach((p, i) => {
                const d = V.unit(V.add(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)], -1)), x = V.unit(V.cross(Math.abs(d[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], d)), z = V.cross(d, x), R = r(i / (n - 1)), row = []; if (i) run += Math.hypot(...V.add(p, pts[i - 1], -1));
                for (let k = 0; k <= nu; k++) { const a = (TAU * k) / nu, q = V.add([x[0] * Math.cos(a), x[1] * Math.cos(a), x[2] * Math.cos(a)], z, Math.sin(a)); row.push([V.add(p, q, R), q, k / nu, run]); }
                if (last) { const lo = last, m = (i - 1) % 2, v = (t) => mix(c.v0, c.v1, clamp(t * turns, 0, 1)), at = (k, up) => { const q = (up ? row : lo)[k], f = up ? i / (n - 1) : (i - 1) / (n - 1); return me.dot(q[0], q[1], [mix(c.u0, c.u1, q[2]), v(!!up !== !!m ? 1 : 0)], [-mix(0.6, 1, f), loose * f, 0, high(q[0])]); }; for (let k = 0; k < nu; k++) { const a = at(k, 0), b = at(k + 1, 0), d2 = at(k + 1, 1), e = at(k, 1); me.tri(a, d2, b, a, e, d2); } }   // the picture runs up one length of stem and back down the next, so it never shows a seam
                last = row;
            });
        },
        /** One picture of leaves on a flat card: middle o, facing n, w x h, turned by spin. hold: which edge is held (0 middle, 1 bottom). */
        card(o, n, w, h, spin, c, a, soft) {
            const x0 = V.unit(V.cross(Math.abs(n[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], n)), y0 = V.cross(n, x0), cs = Math.cos(spin), sn = Math.sin(spin), x = V.add([x0[0] * cs, x0[1] * cs, x0[2] * cs], y0, sn), y = V.add([y0[0] * cs, y0[1] * cs, y0[2] * cs], x0, -sn);
            const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const p = V.add(V.add(o, x, (i * w) / 2), y, (j * h) / 2); return me.dot(p, soft(p), [i < 0 ? c.u0 : c.u1, j < 0 ? c.v0 : c.v1], a(p, i, j)); }); me.tri(k[0], k[1], k[2], k[0], k[2], k[3]);
        },
        /** A lump, for the dark inside of a crown, so nobody sees through it. */
        lump(o, r, nu, nv, c, ao, high) { const g = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = (TAU * i) / nu, b = Math.PI * (j / nv - 0.5), d = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)], p = [o[0] + d[0] * r[0], o[1] + d[1] * r[1], o[2] + d[2] * r[2]]; g.push(me.dot(p, d, [mix(c.u0, c.u1, 0.24 + 0.5 * Math.abs(((2 * i) / nu) % 2 - 1)), mix(c.v0, c.v1, 0.2 + 0.24 * (j / nv))], [ao * mix(0.55, 1, j / nv), 0.2, a, high(p)])); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; if (j) me.tri(g[a], g[a + 1], g[b + 1]); if (j < nv - 1) me.tri(g[a], g[b + 1], g[b]); } },
        geo(T) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setAttribute("aux", new T.Float32BufferAttribute(A, 4)); g.setIndex(I); g.userData.tris = I.length / 3; return g; },
    };
    return me;
}
/** Points spread evenly over a ball. */
const spread = (n, seed) => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996 + seed; return [r * Math.sin(a), y, r * Math.cos(a)]; });
/** A crown: cards of leaves laid over a few round heads, thickest outside, their normals turned out from the crown so light rolls over all of it as one. */
function crown(s, heads, many, c, rnd, o) {
    const mid = o.mid, top = o.top, whole = heads.reduce((n, q) => n + q[3] * q[3], 0), high = (p) => clamp(p[1] / top, 0, 1), lo = Math.min(...heads.map((q) => q[1] - q[3] * q[4])), hi = Math.max(...heads.map((q) => q[1] + q[3] * q[4]));
    if (o.core) for (const [x, y, z, r, flat] of heads) s.lump([x, y - r * 0.06, z], [r * 0.7, r * 0.66 * flat, r * 0.7], ...o.core, o.inside, o.dark, high);   // all of them before the first leaf: what is behind them is then never painted
    for (const [x, y, z, r, flat] of heads) {
        const n = Math.max(5, Math.round((many * r * r) / whole));
        for (const d of spread(Math.round(n * 1.35), rnd() * 9)) {
            const e = r * (0.7 + 0.3 * rnd()), p = [x + d[0] * e, y + d[1] * e * flat, z + d[2] * e]; if (d[1] < -0.72 || heads.some((q) => q[3] !== r && Math.hypot(p[0] - q[0], (p[1] - q[1]) / q[4], p[2] - q[2]) < q[3] * 0.62)) continue;   // nothing deep inside another head
            const face = V.unit([d[0] + (rnd() - 0.5) * 0.7, d[1] * 0.85 + 0.12 + (rnd() - 0.5) * 0.7, d[2] + (rnd() - 0.5) * 0.7]), size = o.size * (0.8 + 0.45 * rnd()), ph = rnd() * TAU, k = ease((p[1] - lo) / (hi - lo));
            s.card(p, face, size, size, rnd() * TAU, c, (q, i, j) => [mix(0.5, 1, k) * mix(0.72, 1, clamp(Math.hypot(q[0] - x, q[1] - y, q[2] - z) / r, 0, 1)), 0.55 + 0.25 * i * j, ph, high(q)], (q) => V.unit(V.add(V.unit([q[0] - x, (q[1] - y) / flat + r * 0.12, q[2] - z]), V.unit([q[0] - mid[0], q[1] - mid[1], q[2] - mid[2]]), 0.7)));
        }
    }
}
const high200 = (h) => (p) => clamp(p[1] / h, 0, 1);
const MAKE = {
    /** A coconut palm, 200 tall: a trunk that swells at the foot and curves, fronds in three rings (young ones up, old ones hanging), nuts. It leans toward +z. */
    palm(T, L) {
        const s = shape(), rnd = dice(41), H1 = 186, hi = high200(200), c = cell("palmbark", 1), way = (t) => [0, -8 + (H1 + 8) * t, 40 * t * t * (1.25 - 0.25 * t)], n = L.trunk[1]; s.stem(Array.from({ length: n + 1 }, (_, i) => way(i / n)), (t) => 4.6 + 2 * (1 - t) + 5 * Math.pow(1 - t, 9) + (t > 0.93 ? 1.4 : 0), L.trunk[0], c, hi, 1);
        const top = way(1), f1 = cell("frond", 3), f2 = cell("frond2", 3), all = L.fronds;
        for (let i = 0; i < all; i++) {
            const q = i / (all - 1), a = i * 2.39996 + rnd() * 0.25, old = q > 0.72, up = mix(1.2, -0.5, Math.pow(q, 0.85)) + (rnd() - 0.5) * 0.16, len = mix(84, 112, Math.sin(Math.PI * Math.min(1, q * 1.15))) * (0.92 + 0.16 * rnd()), wide = len * (old ? 0.4 : 0.46), c2 = old || rnd() < 0.12 ? f2 : f1, dx = Math.sin(a), dz = Math.cos(a), J = L.joints, ph = rnd() * TAU, fall = mix(1.5, 1.05, q) + 0.25 * rnd(), side = (rnd() - 0.5) * 0.3; let row = null, p = V.add(top, [dx * 3, 2 - q * 5, dz * 3]), ang = up;
            for (let j = 0; j <= J; j++) {
                const t = j / J, d = [dx * Math.cos(ang), Math.sin(ang), dz * Math.cos(ang)], x = V.unit([dz + dx * side * t, 0, -dx + dz * side * t]), nrm = V.unit(V.cross(d, x)), nn = nrm[1] < 0 ? [-nrm[0], -nrm[1], -nrm[2]] : nrm, sag = mix(0.34, 0.8, t) * (old ? 1.25 : 1), w = wide / 2, u = mix(c2.u0, c2.u1, t), ao = mix(0.5, 1, clamp(t * 1.8, 0, 1)) * mix(1, 0.62, q), hh = hi(p), edge = (k) => V.add(V.add(p, x, k * w * Math.cos(sag)), nn, -w * Math.sin(sag)), soft = (k) => V.unit([nn[0] * 0.8 + x[0] * k * 0.55 + dx * 0.25, nn[1] * 0.8 + 0.25, nn[2] * 0.8 + x[2] * k * 0.55 + dz * 0.25]);
                const r = [s.dot(edge(1), soft(1), [u, c2.v1], [ao, t, ph, hh]), s.dot(p, soft(0), [u, (c2.v0 + c2.v1) / 2], [ao * 0.92, t, ph, hh]), s.dot(edge(-1), soft(-1), [u, c2.v0], [ao, t, ph + 0.5, hh])];
                if (row) for (const k of [0, 1]) s.tri(row[k], row[k + 1], r[k + 1], row[k], r[k + 1], r[k]); row = r; const st = len / J; p = V.add(p, d, st); ang -= (fall / J) * (0.55 + 0.9 * t);
            }
        }
        for (let i = 0; i < L.nuts; i++) { const a = i * 1.35 + 0.4, o = V.add(top, [7.5 * Math.sin(a), -5 - (i % 2) * 5, 7.5 * Math.cos(a)]); nut(s, o, 5.2, c, hi(o)); }
        return s.geo(T);
    },
    /** A broad leafy tree, 120 tall: a flared trunk, limbs, a wide crown of round heads. */
    tree(T, L) {
        const s = shape(), rnd = dice(77), hi = high200(120), c = cell("bark", 1), heads = [[0, 92, 0, 27, 0.86], [25, 78, 9, 24, 0.82], [-20, 80, 19, 23, 0.84], [-23, 74, -14, 23, 0.8], [12, 76, -26, 23, 0.82], [3, 73, 28, 19, 0.8], [33, 66, -13, 16, 0.8]], fork = [1, 36, 0], n = L.trunk[1];
        s.stem(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [2.5 * Math.sin(t * 2.6), -7 + (L.limbs ? 53 : 78) * t, 1.5 * Math.sin(t * 3 + 1) - 1.2]; }), (t) => 5 - 1.6 * t + 5.5 * Math.pow(1 - t, 5), L.trunk[0], c, hi, 1);
        for (let i = 0; i < L.limbs; i++) { const q = heads[i + 1] || heads[0], to = [q[0] * 0.8, q[1] - 2, q[2] * 0.8]; s.stem([fork, V.add(V.mix(fork, to, 0.5), [0, 3, 0]), to], (t) => 2.9 - 2 * t, Math.max(4, L.trunk[0] - 4), c, hi, 1, 0.1); }
        crown(s, heads, L.tree, cell("leaves", 8), rnd, { mid: [0, 66, 0], top: 120, size: 260 / Math.sqrt(L.tree), core: L.core, inside: cell("shrub", 8), dark: 0.42 }); return s.geo(T);
    },
    /** A taller, narrower tree, 140 tall. */
    oval(T, L) {
        const s = shape(), rnd = dice(131), hi = high200(140), c = cell("bark", 1), heads = [[1, 121, 0, 16, 1.15], [-4, 107, 5, 20, 1.05], [7, 95, -5, 22.5, 1], [-9, 84, -5, 22.5, 1], [7, 74, 10, 22.5, 0.95], [-6, 62, 8, 20.5, 0.85], [7, 60, -9, 20, 0.85]], n = L.trunk[1];
        s.stem(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [2 * Math.sin(t * 3), -7 + 77 * t, 1.6 * Math.sin(t * 2.4 + 2) - 1.4]; }), (t) => 4.3 - 2.2 * t + 4 * Math.pow(1 - t, 6), L.trunk[0], c, hi, 1);
        crown(s, heads, L.oval, cell("leaves2", 8), rnd, { mid: [0, 78, 0], top: 140, size: 245 / Math.sqrt(L.oval), core: L.core, inside: cell("leaves2", 8), dark: 0.4 }); return s.geo(T);
    },
    /** A round shrub, 20 from its middle to its edge. */
    shrub(T, L) {
        const s = shape(), rnd = dice(19), heads = [[0, 13, 0, 13, 0.95], [10, 9, 4, 10.5, 0.9], [-8, 9.5, 7, 10.5, 0.9], [-3, 8.5, -10, 10.2, 0.9]]; crown(s, heads, L.shrub, cell("shrub", 8), rnd, { mid: [0, 2, 0], top: 60, size: 84 / Math.sqrt(L.shrub), core: [5, 3], inside: cell("shrub", 8), dark: 0.42 }); return s.geo(T);
    },
    /** A clump of flowers, 20 tall: the same picture on two crossed cards. Which flower: the instance's own `cell`. */
    flower(T) { const s = shape(), c = cell("flower", 6); for (const a of [0.3, 0.3 + Math.PI / 2]) s.card([0, 9.4, 0], [Math.sin(a), 0, Math.cos(a)], 20, 20, 0, c, (p, i, j) => [j < 0 ? 0.6 : 1, j < 0 ? 0 : 0.55, a, j < 0 ? 0 : 0.42], () => V.unit([Math.sin(a) * 0.3, 1, Math.cos(a) * 0.3])); return s.geo(T); },
    /** A tuft of single blades of grass, about 17 tall and 14 across. Each blade is a narrow bent strip that comes to a point. */
    blades(T, L) {
        const s = shape(), rnd = dice(5), J = L.bend; for (let i = 0; i < L.blades; i++) {
            const a = i * 2.39996, d = 8 * Math.sqrt((i + 0.4) / L.blades), o = [d * Math.sin(a), -1.5, d * Math.cos(a)], f = rnd() * TAU, h = 12 + 8 * rnd(), w = 0.56 + 0.36 * rnd(), lean = 2 + 6 * rnd(), x = [Math.cos(f), 0, -Math.sin(f)], out = [Math.sin(f), 0, Math.cos(f)], ph = rnd() * TAU; let row = null;
            for (let j = 0; j <= J; j++) { const t = j / J, p = V.add(V.add(o, [0, 1, 0], h * t * (1 - 0.12 * t)), out, lean * t * t), ww = w * (1 - 0.35 * t), nn = (k) => V.unit([x[0] * k * 0.55 + out[0] * 0.2, 1, x[2] * k * 0.55 + out[2] * 0.2]), au = [mix(0.5, 1, t), t, ph, t]; if (j === J) { const k = s.dot(p, nn(0), WHITE, au); s.tri(row[0], row[1], k); } else { const r = [s.dot(V.add(p, x, -ww), nn(-1), WHITE, au), s.dot(V.add(p, x, ww), nn(1), WHITE, au)]; if (row) s.tri(row[0], row[1], r[1], row[0], r[1], r[0]); row = r; } }
        }
        return s.geo(T);
    },
    /** Grass further off: a picture of a whole tuft on two crossed cards, 44 wide and 20 tall. */
    turf(T) { const s = shape(); [["grass", 0], ["grass2", Math.PI / 2 + 0.2]].forEach(([n, a]) => { const c = cell(n, 12); s.card([0, 8.6, 0], [Math.sin(a), 0, Math.cos(a)], 44, 21, 0, c, (p, i, j) => [j < 0 ? 0.55 : 1, j < 0 ? 0 : 0.8, a + i, j < 0 ? 0 : 1], () => [0, 1, 0]); }); return s.geo(T); },
    /** The soft dark patch on the ground under a plant. */
    foot(T) { const s = shape(), k = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, z]) => s.dot([x, 0, z], [0, 1, 0], [x, z], [1, 0, 0, 0])); s.tri(k[0], k[1], k[2], k[0], k[2], k[3]); return s.geo(T); },
};
function nut(s, o, r, c, h) { const g = []; for (let j = 0; j <= 3; j++) for (let i = 0; i <= 5; i++) { const a = (TAU * i) / 5, b = Math.PI * (j / 3 - 0.5), d = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]; g.push(s.dot(V.add(o, [d[0] * r, d[1] * r * 1.15, d[2] * r]), d, [mix(c.u0, c.u1, 0.1 + 0.05 * i), mix(c.v0, c.v1, 0.56 + 0.02 * j)], [-0.75, 0, 0, h])); } for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const a = j * 6 + i, b = a + 6; if (j) s.tri(g[a], g[a + 1], g[b + 1]); if (j < 2) s.tri(g[a], g[b + 1], g[b]); } }

/* ---------- how they are drawn ---------- */
const LAMPS = 5, SHADOW_LIGHTS = "ambientLightColor lightProbe sunLights sunLightShadows sunShadowMatrix sunShadowCascade directionalLights directionalLightShadows directionalShadowMatrix spotLights spotLightShadows spotLightMap spotLightMatrix rectAreaLights ltc_1 ltc_2 pointLights pointLightShadows pointShadowMatrix hemisphereLights probesSH probesMin probesMax probesResolution".split(" ");
/* The wind, on the plants' own map. wt: time (left at 0 with less motion, when everything stands with a slight set to it). how: x: how far the top of the plant goes, y: how far loose
   ends go, z: 1 for grass (each blade goes by where it stands, so gusts roll across the lawn; everything else moves as one plant). */
const WIND = `uniform float wt;uniform vec2 wd;uniform vec3 how;attribute vec4 aux;attribute vec2 cell;
float gustAt(vec2 p){float a=dot(p,wd);return .5+.5*sin(a*.011-wt*1.15+sin(dot(p,vec2(.004,-.0062))+wt*.23)*1.8);}
vec3 blown(vec3 p,vec3 root,float sc,out float g){vec2 q=mix(root.xz,p.xz,how.z);g=gustAt(q);float ph=dot(q,vec2(.031,.043)),h=aux.w,b=h*h;float s=.4*g+.32*sin(wt*.9+ph)+.16*sin(wt*1.9+ph*1.7);
vec2 push=wd*(.25+s)*b*how.x*sc;p.xz+=push;p.y-=dot(push,push)*.012/max(sc,.01)*how.z;
float f=sin(wt*(2.3+how.z)+aux.z+ph)*.6+sin(wt*5.1+aux.z*2.3+ph)*.4,l=aux.y*aux.y*how.y*sc*(.45+.75*g);p+=vec3(wd.x*f*.5-wd.y*f*.35,f,wd.y*f*.5+wd.x*f*.35)*l;return p;}`;
const VERT = `uniform vec3 sunD,sunC,skyC,lowC;uniform vec3 lampP[${LAMPS}];uniform float lampK[${LAMPS}];uniform float fogA,fogB,fogD;uniform vec3 soil;
${WIND}
varying vec2 q;varying vec3 amb,sun,hue;varying float f,near;varying vec3 eyed;
#include <common>
#include <shadowmap_pars_vertex>
void main(){vec3 root=instanceMatrix[3].xyz;float sc=length(instanceMatrix[1].xyz),g;vec3 p=blown((instanceMatrix*vec4(position,1.)).xyz,root,sc,g);
vec4 worldPosition=modelMatrix*vec4(p,1.);vec4 mvPosition=viewMatrix*worldPosition;eyed=mvPosition.xyz;gl_Position=projectionMatrix*mvPosition;
vec3 n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal),v=normalize(worldPosition.xyz-cameraPosition);float ao=abs(aux.x),leaf=step(0.,aux.x),d=dot(n,sunD);
amb=mix(lowC,skyC,n.y*.5+.5)*ao;for(int i=0;i<${LAMPS};i++){vec3 k=lampP[i]-worldPosition.xyz;float r=length(k);amb+=vec3(1.,.62,.26)*lampK[i]*(.4+.6*max(0.,dot(n,k/r)))*ao/(1.+r*r*.00009);}
// the sun: leaves let some of it through, most of all when you look at them against it
float t=max(0.,dot(v,sunD));sun=sunC*mix(1.,ao,.75)*(mix(max(0.,d),clamp(d*.7+.3,0.,1.),leaf)+leaf*t*t*t*.55*ao);
hue=vec3(1.);
#ifdef USE_INSTANCING_COLOR
hue=mix(vec3(1.),instanceColor,leaf);
#endif
#ifdef BLADE
hue=mix(soil,instanceColor,smoothstep(0.,.75,aux.w))*(1.+.35*g*aux.w);
#endif
#ifdef TURF
hue=mix(soil/vec3(.05,.12,.03)*.55,hue,smoothstep(-.2,.8,aux.w))*(1.+.25*g*aux.w);
#endif
q=uv+cell;float z=-mvPosition.z;near=projectionMatrix[3][3]>.5?2.:mix(1.,clamp((z-12.)/34.,0.,1.),leaf);f=clamp((z-fogA)/(fogB-fogA),0.,1.);f=f*f*(3.-2.*f);f=max(f,1.-exp(-z*z*fogD*fogD));
#ifdef USE_SHADOWMAP
vec3 transformedNormal=normalize(mat3(viewMatrix)*n);
#include <shadowmap_vertex>
#endif
}`;
const CUT = `uniform sampler2D pic;uniform vec2 dots;varying vec2 q;
/* The picture's cut-out, kept as thick far away as it is up close: smaller copies of a picture blur its edges, so their alpha is lifted again. */
float cutOut(float a){vec2 e=q*dots;vec2 x=dFdx(e),y=dFdy(e);float l=max(0.,.5*log2(max(dot(x,x),dot(y,y))));return a*(1.+l*.27);}`;
const FRAG = `${CUT}
uniform vec3 fogC;varying vec3 amb,sun,hue;varying float f,near;varying vec3 eyed;
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main(){vec4 c=texture2D(pic,q);float a=cutOut(c.a)*min(near,1.);   // leaves right in front of the eyes thin out, so nobody is lost inside a crown. near 2: a flat camera, drawing a shadow map, where every leaf counts
#ifdef CROWN
vec3 e=cross(dFdx(eyed),dFdy(eyed));if(near<1.5)a*=smoothstep(.04,.26,abs(dot(normalize(e),normalize(eyed))));   // a card seen from its edge would be a streak: leave it out
#endif
#ifdef SOFT
a=(a-.5)/max(fwidth(a),.0001)+.5;if(a<.02)discard;a=min(a,1.);
#else
if(a<.5)discard;a=1.;
#endif
float s=1.;
#ifdef USE_SHADOWMAP
s=getShadowMask();
#endif
#ifdef CROWN
s=mix(.5,1.,s);   // leaves in the shade of their own crown still glow: light comes through
#endif
gl_FragColor=vec4(mix(c.rgb*hue*(amb+sun*s),fogC,f),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const PLAIN = FRAG.replace(/#include <(common|packing|lights_pars_begin|shadowmap_pars_fragment|shadowmask_pars_fragment)>\n/g, "");
/** The same two in the outside's own light (js/coastLight.js): n lamps, its shadows, its haze and its picture grade. */
const lookVert = (n) => VERT.replace(/#include <(common|shadowmap_pars_vertex)>\n/g, "").replaceAll(`[${LAMPS}]`, `[${n}]`).replaceAll(`i<${LAMPS}`, `i<${n}`).replace("varying vec2 q;", "varying vec2 q;varying vec3 at;").replace("vec4 mvPosition", "at=worldPosition.xyz;vec4 mvPosition");
const lookFrag = ({ AIR, SUNNY }) => PLAIN.replace("uniform vec3 fogC;", `${AIR}${SUNNY}varying vec3 at;`).replace("float s=1.;", "float s=sunAt(at,vec3(0.,1.,0.));").replace(/gl_FragColor=[^]*<colorspace_fragment>\n/, "gl_FragColor=vec4(done(c.rgb*hue*(amb+sun*s),at).rgb,a);\n");
/** The color of a leaf's neighbor: a small change from plant to plant, on top of the picture. hue 0..1: from yellower to bluer green. */
const shadeOf = (hue, k) => [mix(1.16, 0.78, hue) * k, mix(1.04, 0.96, hue) * k, mix(0.8, 1.12, hue) * k];

export async function createPlants(T, o = {}) {
    const group = new T.Group(), air = o.air || null, val = (x) => ({ value: x }), base = air || { sunD: val(new T.Vector3(0.4, 0.6, -0.55)), sunC: val(new T.Color(1, 0.86, 0.66)), skyC: val(new T.Color(0.55, 0.62, 0.85)), lowC: val(new T.Color(0.18, 0.2, 0.28)), fogC: val(new T.Color(0.3, 0.35, 0.55)), fogA: val(1700), fogB: val(6400), lampP: val(Array.from({ length: LAMPS }, () => new T.Vector3(0, -9999, 0))), lampK: val(new Array(LAMPS).fill(0)) };
    const lawn = o.lawn || null, wind = o.wind || [0.8, 0.6], ln = Math.hypot(...wind) || 1, U = Object.assign({ fogA: val(1e8), fogB: val(2e8) }, base, { fogD: val(0), wt: val(0), wd: val([wind[0] / ln, wind[1] / ln]), pic: val(null), dots: val([W, H]), soil: val((lawn && lawn.soil) || [0.05, 0.12, 0.045]) }), pics = {};
    let calm = !!o.calm, level = "", L = null, live = [], grass = null, door = false, dead = false, asked = 0; group.name = "outside plants";

    /** One picture sheet, fetched once each. */
    const picture = (name) => (pics[name] = pics[name] || new Promise((done, fail) => { const m = new Image(), late = setTimeout(() => { m.onload = null; m.onerror(); }, 15000); m.onload = () => { clearTimeout(late); const t = new T.CanvasTexture(m); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.anisotropy = name === "plants" ? 4 : 1; t.needsUpdate = true; done(t); }; m.onerror = () => { clearTimeout(late); delete pics[name]; fail(new Error("the plants' picture didn't come")); }; m.src = (o.art || new URL("../art/hall/", import.meta.url).href) + name + ".webp?v=1"; }));
    const own = {}; if (o.shadows) for (const k of SHADOW_LIGHTS) own[k] = val(k === "ltc_1" || k === "ltc_2" || k === "ambientLightColor" || k === "lightProbe" ? null : []);
    const skin = (how, extra = {}, side = T.DoubleSide) => {
        const m = new T.ShaderMaterial({ uniforms: Object.assign({}, U, own, { how: val(how) }), defines: Object.assign(L.soft ? { SOFT: 1 } : {}, extra), vertexShader: o.look ? lookVert(base.lampP.value.length) : o.shadows ? VERT : VERT.replace(/#include <(common|shadowmap_pars_vertex)>\n/g, ""), fragmentShader: o.look ? lookFrag(o.look) : o.shadows ? FRAG : PLAIN, side, lights: !!o.shadows });
        if (L.soft) Object.assign(m, { alphaToCoverage: true, blending: 5, blendEquation: 100, blendSrc: 201, blendDst: 200, blendSrcAlpha: 200, blendDstAlpha: 201 });   // the canvas keeps its own alpha, so the page never shows through the edge of a leaf
        return m;
    };
    const depth = (how) => new T.ShaderMaterial({ uniforms: { wt: U.wt, wd: U.wd, pic: U.pic, dots: U.dots, how: val(how) }, vertexShader: `${WIND}\nvarying vec2 q;void main(){float g;vec3 p=blown((instanceMatrix*vec4(position,1.)).xyz,instanceMatrix[3].xyz,length(instanceMatrix[1].xyz),g);q=uv+cell;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}`, fragmentShader: `${CUT}\nvoid main(){if(cutOut(texture2D(pic,q).a)<.5)discard;gl_FragColor=vec4(1.);}`, side: T.DoubleSide });
    const M = new T.Matrix4(), put = (x, i, px, py, pz, turn, sx, sy = sx) => { const c = Math.cos(turn), s = Math.sin(turn), a = x.instanceMatrix.array, k = i * 16; a[k] = c * sx; a[k + 1] = 0; a[k + 2] = -s * sx; a[k + 3] = 0; a[k + 4] = 0; a[k + 5] = sy; a[k + 6] = 0; a[k + 7] = 0; a[k + 8] = s * sx; a[k + 9] = 0; a[k + 10] = c * sx; a[k + 11] = 0; a[k + 12] = px; a[k + 13] = py; a[k + 14] = pz; a[k + 15] = 1; };
    void M;
    function many(name, geo, mat, n, list, how) {
        const x = new T.InstancedMesh(geo, mat, n); x.frustumCulled = false; x.name = name; x.count = list ? list.length : 0; if (o.shadows) { x.receiveShadow = true; if (how) { x.castShadow = true; x.customDepthMaterial = depth(how); } }
        group.add(x); live.push({ x, geo, mat, door: list && (name === "tree" || name === "oval" || name === "palm") ? list.filter((q) => q.door).length : 0, all: x.count }); return live[live.length - 1];
    }
    const NOM = { palm: 200, tree: 120, oval: 140, shrub: 20, flower: 20 }, HOW = { palm: [22, 7, 0], tree: [9, 2.6, 0], oval: [12, 2.4, 0], shrub: [7, 1.5, 0], flower: [16, 2, 0] };

    function clear() { for (const q of live) { group.remove(q.x); q.geo.dispose(); q.mat.dispose(); if (q.x.customDepthMaterial) q.x.customDepthMaterial.dispose(); q.x.dispose(); } live = []; grass = null; }
    /** Make everything for this level. */
    async function setQuality(q) {
        const name = LEVELS[q] ? q : "medium"; if (name === level || dead) return; const mine = ++asked, tex = await picture(LEVELS[name].pic); if (dead || mine !== asked) return;
        clear(); level = name; L = LEVELS[name]; U.pic.value = tex; U.dots.value = [tex.image.width, tex.image.height];
        const rnd = dice(907), spots = (o.spots || []).slice(), feet = [];
        // shrubs and flowers at the feet of the trees, where there is grass to stand in
        if (L.undergrowth && lawn) for (const s of o.spots || []) if (s.kind === "tree" || s.kind === "oval" || s.kind === "palm") for (let i = 0; i < 4; i++) { const a = rnd() * TAU, r = 16 + 26 * rnd(), x = s.x + r * Math.sin(a), z = s.z + r * Math.cos(a), k = rnd(), sh = rnd(); if (k > L.undergrowth * 0.8 || lawn.thick(x, z) < 0.5) continue; spots.push(sh < 0.5 ? { kind: "shrub", x, y: lawn.floor(x, z), z, h: 9 + 9 * rnd(), turn: rnd() * TAU, hue: rnd(), door: s.door } : { kind: "flower", x, y: lawn.floor(x, z), z, h: 13 + 8 * rnd(), turn: rnd() * TAU, hue: rnd(), door: s.door }); }
        for (const kind of ["palm", "tree", "oval", "shrub", "flower"]) {
            const list = spots.filter((s) => s.kind === kind).sort((a, b) => (b.door ? 1 : 0) - (a.door ? 1 : 0)); if (!list.length) continue;   // the ones seen through the door first, so through() only has to draw fewer
            const geo = MAKE[kind](T, L), entry = many(kind, geo, skin(HOW[kind], kind === "tree" || kind === "oval" || kind === "shrub" ? { CROWN: 1 } : {}), list.length, list, kind === "flower" ? null : HOW[kind]), x = entry.x, c = new T.Color(), w = new Float32Array(list.length * 2);
            list.forEach((s, i) => { const k = s.h / NOM[kind], hue = s.hue == null ? 0.5 : s.hue; put(x, i, s.x, s.y || 0, s.z, s.turn || 0, k); c.setRGB(...(kind === "flower" ? [1, 1, 1] : shadeOf(hue, 0.9 + 0.2 * ((s.x * 0.37 + s.z * 0.11) % 1 + 1) % 1))); x.setColorAt(i, c); if (kind === "flower") { const b = BLOOMS[Math.floor(hue * 3.999)]; w[i * 2] = b[0]; w[i * 2 + 1] = b[1]; } else if (!(s.y > 1)) feet.push([s.x, s.y || 0, s.z, { palm: 30, tree: 62, oval: 46, shrub: 30 }[kind] * k, kind === "palm" ? 0.45 : 0.6, s.door]); });
            if (kind === "flower") geo.setAttribute("cell", new T.InstancedBufferAttribute(w, 2));
            else Object.assign(entry, { list, wide: list.map((s) => s.h * (kind === "shrub" ? 1.3 : 0.6)), mat0: x.instanceMatrix.array.slice(), col0: x.instanceColor.array.slice(), shown: x.count });
        }
        if (L.foot && feet.length && o.foot !== false) {   // the dark under each plant
            feet.sort((a, b) => (b[5] ? 1 : 0) - (a[5] ? 1 : 0)); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: 5, blendEquation: 100, blendSrc: 200, blendDst: 202, blendSrcAlpha: 200, blendDstAlpha: 201, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: "varying vec2 p;varying float k;void main(){p=uv;k=instanceColor.r;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;varying float k;void main(){float r=length(p);if(r>1.)discard;r=1.-r;gl_FragColor=vec4(vec3(1.-k*r*r*(3.-2.*r)),1.);}" }), x = many("foot", MAKE.foot(T), m, feet.length, feet.map((q) => ({ door: q[5] }))).x, c = new T.Color(); x.renderOrder = -2; x.castShadow = x.receiveShadow = false; feet.forEach((q, i) => { put(x, i, q[0], q[1] + 0.7, q[2], 0, q[3], 1); x.setColorAt(i, c.setRGB(q[4] * (o.shadows ? 0.55 : 1), 0, 0)); });
        }
        if (lawn) grass = makeGrass(); see(); at0 = null;
    }

    /* ---------- grass: where every tuft could stand is worked out once; which ones are drawn, and how, goes by where the student is ---------- */
    function sow(gap, seed) {   // tufts by squares of 120: { x, z (the middle), a: [x, y, z, turn, size, shade] ... }
        const rnd = dice(seed), S = 120, by = new Map(); if (!gap) return [];
        for (const [x0, z0, x1, z1] of lawn.boxes) for (let z = z0; z < z1; z += gap) for (let x = x0; x < x1; x += gap) { const px = x + rnd() * gap, pz = z + rnd() * gap, r1 = rnd(), r2 = rnd(), r3 = rnd(), k = lawn.thick(px, pz); if (k <= 0 || r1 > k) continue; const key = Math.floor(px / S) + "," + Math.floor(pz / S); let q = by.get(key); if (!q) by.set(key, (q = { x: (Math.floor(px / S) + 0.5) * S, z: (Math.floor(pz / S) + 0.5) * S, a: [] })); q.a.push(px, lawn.floor(px, pz), pz, r2 * TAU, (0.72 + 0.5 * r3) * mix(0.55, 1, k), 0.5 + 0.5 * Math.sin(px * 0.011 + pz * 0.017) * Math.sin(pz * 0.013 - px * 0.007)); }
        return [...by.values()];
    }
    function makeGrass() {
        const g = { blades: null, turf: null, A: sow(L.near ? L.gap[0] : 0, 3301), B: sow(L.gap[1], 771) };
        if (L.near) { g.blades = many("blades", MAKE.blades(T, L), skin([9, 1.2, 1], { BLADE: 1 }), L.most[0], null).x; g.blades.setColorAt(0, new T.Color()); } g.turf = many("turf", MAKE.turf(T), skin([9, 1.4, 1], { TURF: 1 }), L.most[1], null).x; g.turf.setColorAt(0, new T.Color()); return g;
    }
    let at0 = null; const near = [];
    function pick(eye) {   // the squares in view, nearest first, until there is no more room
        const sees = (q, far) => { const d = inView(q.x - eye.x, q.z - eye.z, eye, 85); return d > far + 85 ? -1 : d; };
        const fill = (x, list, lo, hi, tone) => { if (!x) return; near.length = 0; for (const q of list) { const d = sees(q, hi); if (d >= 0 && d > lo - 85) near.push([d, q]); } near.sort((a, b) => a[0] - b[0]); let n = 0; const c = x.instanceColor.array, room = x.instanceMatrix.count;
            for (const [, q] of near) { for (let i = 0; i < q.a.length && n < room; i += 6) { const a = q.a, d = Math.hypot(a[i] - eye.x, a[i + 2] - eye.z), k = ease((hi - d) / (hi * 0.22)) * (lo ? ease((d - lo * 0.62) / (lo * 0.3)) : 1); if (k < 0.06) continue; put(x, n, a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4] * mix(0.7, 1, k), a[i + 4] * k); const t = tone(a[i + 5]); c[n * 3] = t[0]; c[n * 3 + 1] = t[1]; c[n * 3 + 2] = t[2]; n++; } if (n >= room) break; }
            x.count = n; x.instanceMatrix.needsUpdate = true; x.instanceColor.needsUpdate = true; };
        fill(grass.blades, grass.A, 0, L.near, (s) => [mix(0.12, 0.25, s), mix(0.33, 0.42, s), mix(0.06, 0.085, s)]); fill(grass.turf, grass.B, L.near * (L.under || 1), L.far, (s) => [mix(1.15, 1.5, s), mix(1.3, 1.42, s), 1]);
    }
    /** Trees, palms and shrubs: only the ones in view, nearest first, so what they hide is never painted twice. (With shadows, all of them: one behind you can still throw its shadow in front.) */
    function arrange(eye) {
        for (const q of live) {
            if (!q.list) continue; const A = q.x.instanceMatrix.array, B = q.x.instanceColor.array, order = []; q.list.forEach((s, i) => { if (s.on && (!s.on.near || (s.on.shows && !s.on.shows(s.x, s.z)))) return; const d = eye ? inView(s.x - eye.x, s.z - eye.z, eye, o.shadows ? 1e9 : q.wide[i]) : i; if (d >= 0) order.push([d, i]); }); if (eye) order.sort((a, b) => a[0] - b[0]);
            order.forEach(([, i], n) => { for (let k = 0; k < 16; k++) A[n * 16 + k] = q.mat0[i * 16 + k]; for (let k = 0; k < 3; k++) B[n * 3 + k] = q.col0[i * 3 + k]; }); q.shown = order.length; q.x.instanceMatrix.needsUpdate = q.x.instanceColor.needsUpdate = true;
        }
        see();
    }
    /** How far away something is, or -1 when it is behind them or well off to the side. wide: how big it is. */
    function inView(dx, dz, eye, wide) { const d = Math.hypot(dx, dz); return eye.yaw != null && d > 90 + wide && (dx * Math.sin(eye.yaw) + dz * Math.cos(eye.yaw)) / d < 0.34 ? -1 : d; }
    /** Which of them are drawn: all, or only what shows through the hall's door. */
    function see() { for (const q of live) { if (grass && (q.x === grass.blades || q.x === grass.turf)) { q.x.visible = !door; continue; } q.x.count = door ? q.door : q.list ? q.shown : q.all; q.x.visible = q.x.count > 0; } }

    const e3 = new T.Vector3(), t3 = new T.Vector3();
    const api = {
        group, setQuality, get quality() { return level; }, setCalm(on) { calm = !!on; }, through(on) { if (door !== !!on) { door = !!on; at0 = null; arrange(null); } },
        again() { at0 = null; },
        update(t, eye) {
            if (dead || !L) return; U.wt.value = calm ? 0 : t % 3600;
            const s = o.lamps; if (!air && s) { if (s.sun) { e3.setFromMatrixPosition(s.sun.matrixWorld); t3.setFromMatrixPosition(s.sun.target.matrixWorld); base.sunD.value.subVectors(e3, t3).normalize(); base.sunC.value.copy(s.sun.color).multiplyScalar(s.sun.intensity * 0.32); } if (s.sky) { base.skyC.value.copy(s.sky.color).multiplyScalar(s.sky.intensity * 0.32); base.lowC.value.copy(s.sky.groundColor).multiplyScalar(s.sky.intensity * 0.32); } if (s.fog) { base.fogC.value.copy(s.fog.color); if (s.fog.density) { U.fogD.value = s.fog.density; base.fogA.value = 1e8; base.fogB.value = 2e8; } else { base.fogA.value = s.fog.near; base.fogB.value = s.fog.far; } } }   // 0.32: three's own lights are divided by pi when they reach a matte surface
            if (!door && eye) { const turn = at0 && eye.yaw != null && at0.yaw != null ? Math.abs(Math.atan2(Math.sin(eye.yaw - at0.yaw), Math.cos(eye.yaw - at0.yaw))) : 0; if (!at0 || (eye.yaw == null) !== (at0.yaw == null) || turn > 0.2 || Math.hypot(eye.x - at0.x, eye.z - at0.z) > 26) { at0 = { x: eye.x, z: eye.z, yaw: eye.yaw }; arrange(eye); if (grass) pick(eye); } }
        },
        info() { let draws = 0, tris = 0; const by = {}; for (const q of live) if (q.x.visible && q.x.count) { draws++; const n = q.x.count * q.geo.userData.tris; tris += n; by[q.x.name] = [q.x.count, n]; } return { quality: level, draws, tris, by, blades: grass && grass.blades ? grass.blades.count * (L.blades || 0) : 0 }; },
        dispose() { if (dead) return; dead = true; clear(); for (const p of Object.values(pics)) p.then((t) => t.dispose(), () => { /* it never came */ }); if (group.parent) group.parent.remove(group); },
    };
    await setQuality(o.quality || "medium"); return api;
}
