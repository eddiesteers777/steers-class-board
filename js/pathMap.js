/* ==========================================
   Anchor Board — the map of My Path (pure: no page, no 3D; tools/hub/path-map.test.mjs).
   Dec 22, 2026. Eddie: "it's literally their path ... each different path they go down is different standards and
   sections ... make it branch off almost like a tree ... there's some concepts that overlap".

   The world is a sea with a lighthouse in the middle. Every standard is an island, and boardwalks lead to it:
     section   a reporting category of the ACAP blueprint (data/acap.js), one big branch
     trail     a smaller branch inside it, so a section of 17 standards isn't one long walk. Trails are only for finding
               your way: scores are always worked out for the whole section, the way the blueprint counts it.
     island    one standard, hung on the island before it
   Overlap: a standard is on the map once. The standards it helps with on other branches (data/stdLinks.js) are its
   "lights": light arcs show them when you stand there, and one lamp counts for every path it belongs to.

   Places are worked out here from the tree, so every page and every test sees the same map. Units: a student is 97 tall.
========================================== */
import { ACAP, ACAP_FOR } from "../data/acap.js?v=1";
import { LINKS } from "../data/stdLinks.js?v=2";

export const HOME_R = 430, ISLE_R = 205, DECK_R = 74, WALK_W = 46;   // the lighthouse's island, an island, a fork in the boardwalk, half a boardwalk
/** The part of the way round that belongs to the ferry's landing (js/coastMap.js): straight ahead of the lighthouse's door, on the side of town, so no branch starts there. (It was the way to the Arcade once.) */
export const ARCADE = (76 * Math.PI) / 180;
/* A trail: its name, what stands on its islands (kind, js/pathIsles.js) and its tree: "1 > 2 > 3" one after another,
   "( )" what branches off the one before. */
const TREES = {
    "7": [
        { cat: "PR", trails: [{ id: "ratio", name: "Rates and percents", kind: "mill", tree: "1 > 2 > 3" }] },
        { cat: "NSO", trails: [{ id: "num", name: "Positive and negative numbers", kind: "crystal", tree: "4 > 5" }] },
        { cat: "AF", trails: [{ id: "eq", name: "Expressions and equations", kind: "scale", tree: "6 (7) > 8 > 9" }] },
        { cat: "DSP", trails: [{ id: "data", name: "Samples and data", kind: "bars", tree: "10 > 11 > 12" }, { id: "luck", name: "Probability", kind: "dice", tree: "13 > 14 (15) > 16" }] },
        { cat: "GM", trails: [{ id: "shape", name: "Drawing and building shapes", kind: "solids", tree: "17 > 18 > 19" }, { id: "size", name: "Angles, area and volume", kind: "rings", tree: "21 > 20 > 22" }] },
    ],
    "8": [
        { cat: "NAF", trails: [{ id: "root", name: "Roots and real numbers", kind: "crystal", tree: "1 (2) > 4" }, { id: "pow", name: "Exponents", kind: "cubes", tree: "3 > 5 > 6" }, { id: "line", name: "Slope and lines", kind: "mill", tree: "7 > 8 > 9 > 10" }, { id: "eq", name: "Equations and systems", kind: "scale", tree: "11 > 12" }, { id: "fun", name: "Functions", kind: "gate", tree: "13 (17) > 14 (15) > 16" }] },
        { cat: "DSP", trails: [{ id: "data", name: "Scatter plots and tables", kind: "bars", tree: "18 (21) > 19 > 20" }] },
        { cat: "GM", trails: [{ id: "move", name: "Transformations", kind: "solids", tree: "22 > 23 > 24" }, { id: "right", name: "Angles and right triangles", kind: "peaks", tree: "25 > 26 (27) > 28" }, { id: "vol", name: "Volume", kind: "rings", tree: "29 > 30" }] },
    ],
};
/** One color a section, each easy to tell from the others at dusk (and never the only way to tell: every branch has its name). */
export const TINTS = { PR: "#FF9B6A", NSO: "#7FC4FF", AF: "#B79BFF", DSP: "#5FE3A1", GM: "#FF8FB8", NAF: "#8FB4FF" };

/** "1 (2) > 4" -> [[1, null], [2, 1], [4, 1]]: each stop and the one it hangs on. */
export function readTree(s) {
    const out = []; let last = null;
    for (const m of String(s).matchAll(/(\()?\s*(\d+)\s*(\))?|>/g)) { if (!m[2]) continue; const n = +m[2]; out.push([n, last]); if (!m[1]) last = n; }
    return out;
}

const cache = new Map();
/**
 * The map of a class ("7th", "8th", "8th-acc"), or null for a class with no ACAP blueprint.
 * { key, isles: [{ code, n, cat, trail, x, z, r, from (index in spots), needs: [codes on this map], lights: [codes on this map] }],
 *   decks: [{ cat, trail?, x, z, r }], cats: [{ id, name, pts, tint, per, trails: [{ id, name, kind, codes }], yaw }],
 *   walks: [{ a: [x, z], b: [x, z], mid: [x, z], cat, codes }], size }
 */
export function mapFor(cls) {
    const key = ACAP_FOR[cls]; if (!key || !TREES[key]) return null;
    if (cache.has(key)) return cache.get(key);
    const bp = ACAP[key], isles = [], decks = [], walks = [], code = (n) => key + "." + n;
    // the tree: home > a fork for each section > its trails > islands. w: how many ends a branch has, so wide branches get room.
    const cats = TREES[key].map((t) => { const c = bp.cats.find((x) => x.id === t.cat); return Object.assign({}, c, { tint: TINTS[t.cat], per: c.pts / (c.to - c.from + 1), trails: t.trails.map((r) => Object.assign({}, r, { stops: readTree(r.tree) })) }); });
    const kids = (r, n) => r.stops.filter((s) => s[1] === n).map((s) => s[0]), ends = (r, n) => { const k = kids(r, n); return k.length ? k.reduce((a, m) => a + ends(r, m), 0) : 1; };
    const wide = (r) => kids(r, null).reduce((a, n) => a + ends(r, n), 0), PAD = 0.5, all = cats.reduce((a, c) => a + c.trails.reduce((q, r) => q + wide(r), 0) + PAD, 0), unit = (Math.PI * 2 - ARCADE) / all, FORK = 850, FIRST = 1440, STEP = 600;
    const at = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];   // a = 0 is straight ahead from the lighthouse's door
    const walk = (p, q, pr, qr, bend, cat, codes) => {   // a boardwalk from the edge of one round place to the edge of the next, a little curved
        const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), m = [mx - (dz / l) * bend, mz + (dx / l) * bend], to = (c, r) => { const ex = m[0] - c[0], ez = m[1] - c[1], e = Math.hypot(ex, ez); return [c[0] + (ex / e) * (r - 16), c[1] + (ez / e) * (r - 16)]; };
        walks.push({ a: to(p, pr), mid: m, b: to(q, qr), cat, codes: codes || [] });
    };
    let turn = ARCADE / 2;   // the first section is the first one to the right of the landing
    cats.forEach((c) => {
        const w = c.trails.reduce((q, r) => q + wide(r), 0), mid = turn + ((w + PAD) / 2) * unit, one = c.trails.length === 1; c.yaw = mid;
        const F = at(mid, FORK); decks.push({ cat: c.id, x: F[0], z: F[1], r: DECK_R }); walk([0, 0], F, HOME_R, DECK_R, 0, c.id, codesOf(c));
        let s = turn + (PAD / 2) * unit;
        c.trails.forEach((r) => {
            const place = (n, from, fr, lo, hi, depth) => {
                const wob = ((n * 7) % 5 - 2) / 2, a = (lo + hi) / 2, p = at(a, FIRST + depth * STEP + wob * 34), k = kids(r, n), me = isles.push({ code: code(n), n, cat: c.id, trail: r.id, kind: r.kind, x: p[0], z: p[1], r: ISLE_R, from: from.code || "" }) - 1;
                walk(from.p, p, fr, ISLE_R, (wob || 1) * 26, c.id, under(r, n).map(code));
                let q = lo; const tot = k.reduce((x, m) => x + ends(r, m), 0); k.forEach((m) => { const e = ((hi - lo) * ends(r, m)) / tot; place(m, { p, code: isles[me].code }, ISLE_R, q, q + e, depth + 1); q += e; });
            };
            const under = (t, n) => [n].concat(kids(t, n).flatMap((m) => under(t, m)));
            kids(r, null).forEach((n) => { const e = ends(r, n) * unit; place(n, { p: F }, DECK_R, s, s + e, one ? 0 : 0); s += e; });
        });
        turn += (w + PAD) * unit;
    });
    const has = new Set(isles.map((i) => i.code)), byCode = new Map(isles.map((i) => [i.code, i]));
    isles.forEach((i) => { i.needs = ((LINKS[i.code] || {}).needs || []).filter((c) => has.has(c)); i.lights = []; i.below = ((LINKS[i.code] || {}).needs || []).filter((c) => !has.has(c)); });
    isles.forEach((i) => i.needs.forEach((c) => byCode.get(c).lights.push(i.code)));
    const out = { key, isles, decks, walks, cats: cats.map((c) => ({ id: c.id, name: c.name, pts: c.pts, per: c.per, tint: c.tint, yaw: c.yaw, codes: codesOf(c), trails: c.trails.map((r) => ({ id: r.id, name: r.name, kind: r.kind, codes: r.stops.map((s) => code(s[0])) })) })), byCode, size: Math.max(...isles.map((i) => Math.hypot(i.x, i.z))) + ISLE_R };
    cache.set(key, out); return out;
    function codesOf(c) { return c.trails.flatMap((r) => r.stops.map((s) => code(s[0]))); }
}

/** A point on a boardwalk, t from 0 to 1. */
export function onWalk(w, t) { const u = 1 - t; return [u * u * w.a[0] + 2 * u * t * w.mid[0] + t * t * w.b[0], u * u * w.a[1] + 2 * u * t * w.mid[1] + t * t * w.b[1]]; }

/**
 * Where you can walk: round places (the lighthouse's island, forks, islands) and the boardwalks between them.
 * solid: [[x, z, r]] things standing on them you walk round.
 * -> slide(p, dx, dz): move p that far and keep it on land; near(x, z): the island you're on, or null; way(a, b): places to walk
 *    through from one spot to another (the tree has one way), as [x, z] points.
 * more: what else there is to stand on (the ferry's landing, js/coastMap.js BACK): { spots: [{ id, x, z, r, up (the id before it, or "home"), line: [[x, z]] from there to here }],
 *    ways: [{ a, mid, b, half }], edge: if given, nobody goes further than this toward -z }.
 */
export function groundOf(map, solid = [[0, 0, 168]], me = 20, more = null) {
    const extra = more ? more.spots : [], rounds = [{ x: 0, z: 0, r: HOME_R, home: true }].concat(map.decks, map.isles, extra), segs = [];
    map.walks.concat(more ? more.ways : []).forEach((w, k) => { for (let i = 0; i < 10; i++) { const a = onWalk(w, i / 10), b = onWalk(w, (i + 1) / 10); segs.push({ a, b, k, half: w.half || WALK_W }); } });
    /** How far (x, z) is off the land (0 on it), and the nearest spot on it. */
    function snap(x, z) {
        let best = Infinity, bx = 0, bz = 0;
        for (const q of rounds) { const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), R = q.r - me; if (d <= R) return { d: 0, x, z }; if (d - R < best) { best = d - R; bx = q.x + (dx / d) * R; bz = q.z + (dz / d) * R; } }
        for (const s of segs) {
            const ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], l2 = ex * ex + ez * ez, t = Math.max(0, Math.min(1, ((x - s.a[0]) * ex + (z - s.a[1]) * ez) / l2)), px = s.a[0] + ex * t, pz = s.a[1] + ez * t, dx = x - px, dz = z - pz, d = Math.hypot(dx, dz), R = s.half - me * 0.6;
            if (d <= R) return { d: 0, x, z }; if (d - R < best) { best = d - R; bx = px + (dx / d) * R; bz = pz + (dz / d) * R; }
        }
        return { d: best, x: bx, z: bz };
    }
    const out = (p, ux = 0, uz = 0, h = 0) => { for (const [x, z, r] of solid) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), R = r + me; if (d < R) { const k = R / Math.max(d, 0.01); p.x = x + dx * k; p.z = z + (d < 0.01 ? R : dz * k); if (h && r < 60) { const nx = (p.x - x) / R, nz = (p.z - z) / R, side = uz * nx - ux * nz; if (Math.abs(side) < 0.35) { const s = (side < 0 ? -1 : 1) * h * 0.4; p.x -= nz * s; p.z += nx * s; } } } } };   // walked straight into: they slip round it
    const node = new Map(); map.isles.forEach((i) => node.set(i.code, i)); map.decks.forEach((d) => node.set("@" + d.cat, d)); node.set("home", rounds[0]); extra.forEach((q) => node.set(q.id, q));
    const up = (id) => { if (id === "home") return ""; const i = node.get(id); if (i.up) return i.up; if (id[0] === "@") return "home"; return i.from || "@" + i.cat; };
    const placeAt = (x, z) => { let b = "home", bd = Infinity; for (const [id, q] of node) { const d = Math.hypot(x - q.x, z - q.z) - q.r; if (d < bd) { bd = d; b = id; } } return b; };
    const walkOf = (kid) => { const q = node.get(kid), p = node.get(up(kid)); let best = null, bd = Infinity; map.walks.forEach((w) => { const d = Math.hypot(w.b[0] - q.x, w.b[1] - q.z) + Math.hypot(w.a[0] - p.x, w.a[1] - p.z); if (d < bd) { bd = d; best = w; } }); return best; };
    /* Across one round place without bumping into anything: a small grid of the free spots on it, the shortest way over it, and
       then only the corners that way needs. */
    const CELL = 14, grids = new Map(), off = (x, z, s) => { const ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((x - s.a[0]) * ex + (z - s.a[1]) * ez) / (ex * ex + ez * ez))); return Math.hypot(x - s.a[0] - ex * t, z - s.a[1] - ez * t); };
    const gridOf = (id) => {
        if (grids.has(id)) return grids.get(id);
        const q = node.get(id), n = Math.ceil((q.r + 40) / CELL), w = n * 2 + 1, free = new Uint8Array(w * w), things = solid.filter(([a, b, r]) => Math.hypot(a - q.x, b - q.z) < q.r + r + 120).map(([a, b, r]) => [a, b, (r + me + 3) ** 2]), strips = segs.filter((s) => off(q.x, q.z, s) < q.r + 120);
        const clear = (x, z) => things.every(([a, b, r2]) => (x - a) ** 2 + (z - b) ** 2 >= r2) && (Math.hypot(x - q.x, z - q.z) <= q.r - me || strips.some((s) => off(x, z, s) <= s.half - me * 0.6));
        for (let i = 0; i < w * w; i++) free[i] = clear(q.x + ((i % w) - n) * CELL, q.z + (Math.floor(i / w) - n) * CELL) ? 1 : 0;
        const g = { q, n, w, free, clear }; grids.set(id, g); return g;
    };
    const sees = (a, b, clear) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 7); for (let i = 1; i < n; i++) if (!clear(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false; return true; };
    function thread(id, a, b) {
        const { q, n, w, free, clear } = gridOf(id); if (sees(a, b, clear)) return [b];
        const spot = (i) => [q.x + ((i % w) - n) * CELL, q.z + (Math.floor(i / w) - n) * CELL], first = (p) => { let k = -1, bd = Infinity; for (let i = 0; i < w * w; i++) { if (!free[i]) continue; const s = spot(i), d = Math.hypot(s[0] - p[0], s[1] - p[1]); if (d < bd) { bd = d; k = i; } } return k; };
        const A = first(a), B = first(b); if (A < 0 || B < 0) return [b];
        const cost = new Float64Array(w * w).fill(Infinity), prev = new Int32Array(w * w).fill(-1), open = new Set([A]), done = new Uint8Array(w * w), goal = spot(B); cost[A] = 0;
        while (open.size) {
            let c = -1, bf = Infinity; for (const i of open) { const s = spot(i), f = cost[i] + Math.hypot(s[0] - goal[0], s[1] - goal[1]); if (f < bf) { bf = f; c = i; } } if (c === B) break; open.delete(c); done[c] = 1; const cx = c % w, cz = Math.floor(c / w);
            for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const nx = cx + dx, nz = cz + dz, k = nz * w + nx; if ((!dx && !dz) || nx < 0 || nz < 0 || nx >= w || nz >= w || !free[k] || done[k] || (dx && dz && (!free[cz * w + nx] || !free[nz * w + cx]))) continue; const g = cost[c] + Math.hypot(dx, dz) * CELL; if (g < cost[k]) { cost[k] = g; prev[k] = c; open.add(k); } }
        }
        if (prev[B] < 0 && A !== B) return [b];
        const l = [b]; for (let k = B; k >= 0; k = prev[k]) l.unshift(spot(k)); l.unshift(a); const pts = []; let i = 0; while (i < l.length - 1) { let j = l.length - 1; while (j > i + 1 && !sees(l[i], l[j], clear)) j--; pts.push(l[j]); i = j; } return pts;
    }
    const across = (kid, down) => { const line = node.get(kid).line; if (line) return down ? line.slice() : line.slice().reverse(); const w = walkOf(kid), l = []; for (let i = 0; i <= 6; i++) l.push(onWalk(w, i / 6)); return down ? l : l.reverse(); };
    return {
        snap, slide(p, dx, dz) { const far = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(far / 6)); for (let i = 0; i < n; i++) { p.x += dx / n; p.z += dz / n; out(p, dx / (far || 1), dz / (far || 1), far / n); const s = snap(p.x, p.z); if (s.d > 0) { p.x = s.x; p.z = s.z; } if (more && p.z < more.edge) p.z = more.edge; } return p; },
        near(x, z) { return map.isles.find((i) => Math.hypot(x - i.x, z - i.z) < i.r) || null; }, placeAt,
        /** The way on foot from (x, z) to a place ("home", "@PR", "8.4"), as points to walk through, round what stands on it. end: the spot to stop at there. */
        way(x, z, to, end) {
            const line = (id) => { const l = []; for (let k = id; k; k = up(k)) l.push(k); return l; }, A = line(placeAt(x, z)), B = line(to), meet = A.find((k) => B.includes(k)), pts = []; let at = [x, z];
            const cross = (k, l) => { pts.push(...thread(k, at, l[0]), ...l); at = l[l.length - 1]; };   // over the place you're on to its boardwalk, and along that
            for (const k of A) { if (k === meet) break; cross(k, across(k, false)); }
            let on = meet; B.slice(0, B.indexOf(meet)).reverse().forEach((k) => { cross(on, across(k, true)); on = k; });
            if (end) pts.push(...thread(to, at, end));
            return pts;
        },
    };
}
