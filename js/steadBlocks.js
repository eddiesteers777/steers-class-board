/* ==========================================
   Anchor Board — Cloudstead's blocks and islands (no page, no database, no 3D). Dec 23 2026.
   A block world is one Uint8Array: which block is in each place. This file has the list of blocks, how an island looks before
   anyone has touched it (made from one number, so it never has to be sent), and the short text a build is saved as: only the
   places that differ from that island. A usual build is 300 to 2,000 characters.
   Theme, names, pictures and islands are Anchor Board's own. Tested by tools/arena/stead.test.mjs.
========================================== */
export const W = 28, H = 30, N = W * W * H;                // an island's space: 28 by 28, 30 high
export const at = (x, y, z) => (y * W + z) * W + x;
export const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && z < W && y < H;

/* ---------- the blocks ----------
   t: pictures [top, side, bottom] (js/steadTiles.js). s: shape ("" a full block; slab, stair, post, lamp, plant, water).
   k: the block it counts as in a student's bag (stairs turn four ways). g: glows this bright. c: see-through. */
const L = [null], add = (n, t, o) => { const [a, b, c] = Array.isArray(t) ? t : [t, t, t]; L.push(Object.assign({ n, t: [a, b, c || a], s: "", g: 0, c: 0 }, o)); return L.length - 1; };
export const ID = {
    turf: add("Turf", ["turf", "turfs", "soil"]), turfa: add("Autumn turf", ["turfa", "turfas", "soil"]), turfb: add("Blossom turf", ["turfb", "turfbs", "soil"]), snow: add("Snow", ["snow", "snows", "soil"]), soil: add("Soil", "soil"), stone: add("Stone", "stone"), sand: add("Sand", "sand"),
    field: add("Fieldstone", "field"), brick: add("Brick", "brick"), sandst: add("Sandstone", "sandst"), slate: add("Blue slate", "slate"), marble: add("Marble", "marble"), plank: add("Planks", "plank"), dplank: add("Dark planks", "dplank"), log: add("Log", ["rings", "bark"]),
    leaf: add("Leaves", "leaf"), leafa: add("Autumn leaves", "leafa"), leafb: add("Blossom", "leafb"), leafp: add("Pine", "leafp"),
    red: add("Red", "red"), orange: add("Orange", "orange"), yellow: add("Yellow", "yellow"), green: add("Green", "green"), teal: add("Teal", "teal"), blue: add("Blue", "blue"), purple: add("Purple", "purple"), pink: add("Pink", "pink"), white: add("White", "white"), black: add("Night", "black"),
    gold: add("Gold", "gold"), glass: add("Glass", "glass", { c: 1 }), glasst: add("Sea glass", "glasst", { c: 1 }), glassr: add("Rose glass", "glassr", { c: 1 }), glassa: add("Amber glass", "glassa", { c: 1 }), sun: add("Sunstone", "sun", { g: 14 }), crystal: add("Crystal", "crystal", { g: 8 }), lamp: add("Lantern", ["lampt", "lamp"], { s: "lamp", g: 13 }), water: add("Water", "water", { s: "water", c: 1 }),
    flowerr: add("Red flowers", "flowerr", { s: "plant" }), flowery: add("White flowers", "flowery", { s: "plant" }), flowerb: add("Blue flowers", "flowerb", { s: "plant" }), tuft: add("Tall grass", "tuft", { s: "plant" }), shroom: add("Mushrooms", "shroom", { s: "plant" }),
    plankh: add("Plank slab", "plank", { s: "slab" }), fieldh: add("Stone slab", "field", { s: "slab" }), slateh: add("Slate slab", "slate", { s: "slab" }), marbleh: add("Marble slab", "marble", { s: "slab" }),
};
for (const [k, n, t] of [["plankt", "Plank stairs", "plank"], ["fieldt", "Stone stairs", "field"], ["slatet", "Slate stairs", "slate"]]) { ID[k] = L.length; for (let r = 0; r < 4; r++) add(n, t, { s: "stair", r }); }
ID.post = add("Fence", "plank", { s: "post" }); ID.dpost = add("Dark fence", "dplank", { s: "post" });
L.forEach((b, i) => { if (b) { b.k = b.s === "stair" ? i - b.r : i; b.o = !b.s && !b.c ? 1 : 0; b.w = b.s === "plant" || b.s === "water" ? 0 : 1; } });   // o: hides what's behind it. w: something to stand on
export const BLOCKS = L, COUNT = L.length;                 // 62 with the empty one: each fits one character
export const OPAQUE = Uint8Array.from(L, (b) => (b ? b.o : 0)), SOLID = Uint8Array.from(L, (b) => (b ? b.w : 0));

/** The boxes a block fills, in sixteenths: what you bump into, stand on and point at. */
const FULL = [[0, 0, 0, 16, 16, 16]], STAIR = [[0, 8, 8, 16, 16, 16], [8, 8, 0, 16, 16, 16], [0, 8, 0, 16, 16, 8], [0, 8, 0, 8, 16, 16]];
export function boxes(id, near) {
    const b = L[id]; if (!b) return [];
    if (b.s === "slab") return [[0, 0, 0, 16, 8, 16]]; if (b.s === "stair") return [[0, 0, 0, 16, 8, 16], STAIR[b.r]]; if (b.s === "lamp") return [[4, 0, 4, 12, 11, 12]]; if (b.s === "plant") return [[3, 0, 3, 13, 12, 13]]; if (b.s === "water") return [[0, 0, 0, 16, 14, 16]];
    if (b.s === "post") { const o = [[6, 0, 6, 10, 16, 10]]; if (near) { if (near[0]) o.push([0, 5, 7, 6, 8, 9], [0, 11, 7, 6, 14, 9]); if (near[1]) o.push([10, 5, 7, 16, 8, 9], [10, 11, 7, 16, 14, 9]); if (near[2]) o.push([7, 5, 0, 9, 8, 6], [7, 11, 0, 9, 14, 6]); if (near[3]) o.push([7, 5, 10, 9, 8, 16], [7, 11, 10, 9, 14, 16]); } return o; }
    return FULL;
}
/** Does a fence reach out to this neighbor? */
export const joins = (id) => !!id && (OPAQUE[id] === 1 || L[id].s === "post");

/* ---------- an island before anyone builds on it ---------- */
const mulberry = (a) => () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (s, x, z) => { let h = (s ^ Math.imul(x + 101, 374761393) ^ Math.imul(z + 57, 668265263)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const soft = (t) => t * t * (3 - 2 * t);
const bumpy = (s, x, z) => { const i = Math.floor(x), j = Math.floor(z), u = soft(x - i), v = soft(z - j), a = hash(s, i, j), b = hash(s, i + 1, j), c = hash(s, i, j + 1), d = hash(s, i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
export const RADIUS = [8.6, 10.8, 13.2], STAGES = RADIUS.length, GROUND = 10, MID = W / 2;
/** Four kinds of land, picked by the island's number: meadow, autumn wood, blossom, snowy pines. */
export const LANDS = [{ n: "Meadow", top: "turf", leaf: "leaf" }, { n: "Autumn", top: "turfa", leaf: "leafa" }, { n: "Blossom", top: "turfb", leaf: "leafb" }, { n: "Snow", top: "snow", leaf: "leafp" }];
export const landOf = (seed) => LANDS[(seed >>> 0) % 4];
const made = new Map();
/** The island with this number, at this size (0, 1 or 2). The same everywhere, and never changed: copy it before building. */
export function island(seed, stage) {
    seed >>>= 0; stage = Math.max(0, Math.min(STAGES - 1, stage | 0)); const key = seed + "." + stage; if (made.has(key)) return made.get(key);
    const a = new Uint8Array(N), R = RADIUS[stage], land = landOf(seed), top = ID[land.top], hgt = new Int8Array(W * W).fill(-1), rnd = mulberry(seed);
    const far = (x, z) => Math.hypot(x + 0.5 - MID, z + 0.5 - MID), lift = (x, z) => { const d = far(x, z); return GROUND + Math.round(Math.max(0, bumpy(seed + 9, x / 5.5, z / 5.5) * 5.2 - 2.4) * Math.min(1, Math.max(0, (d - 3.2) / 4))); };   // flat in the middle, where they start
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
        const d = far(x, z), rim = R + 1.7 * (bumpy(seed + 3, x / 3.2, z / 3.2) - 0.5); if (d > rim) continue;
        const y1 = lift(x, z), k = 1 - d / (R + 1), deep = Math.round(1 + 9.2 * Math.pow(k, 0.75) * (0.72 + 0.5 * bumpy(seed + 5, x / 2.4, z / 2.4))), y0 = Math.max(0, GROUND - deep); hgt[z * W + x] = y1;
        for (let y = y0; y <= y1; y++) a[at(x, y, z)] = y === y1 ? top : y > y1 - 3 ? ID.soil : ID.stone;
    }
    // a pond, and a stream that runs off the edge (the same place at every size: only its end moves out)
    const turn = rnd() * Math.PI * 2, cx = MID + Math.cos(turn) * 5.4, cz = MID + Math.sin(turn) * 5.4;
    const wet = (x, z) => { const px = x + 0.5 - cx, pz = z + 0.5 - cz, along = px * Math.cos(turn) + pz * Math.sin(turn), across = Math.abs(-px * Math.sin(turn) + pz * Math.cos(turn)); return Math.hypot(px, pz) < 2.1 || (along > 0 && across < 0.72); };
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) { const g = hgt[z * W + x]; if (g < 0 || !wet(x, z)) continue; for (let y = GROUND; y <= g; y++) a[at(x, y, z)] = 0; a[at(x, GROUND, z)] = ID.water; if (!a[at(x, GROUND - 1, z)]) a[at(x, GROUND - 1, z)] = ID.soil; else a[at(x, GROUND - 1, z)] = ID.sand; hgt[z * W + x] = -2; }
    let ex = MID, ez = MID, e = 0; while (e++ < 60) { const nx = ex + Math.cos(turn) * 0.5, nz = ez + Math.sin(turn) * 0.5, i = Math.floor(nx), j = Math.floor(nz); if (!inside(i, 0, j) || (hgt[j * W + i] === -1 && Math.hypot(nx - MID, nz - MID) > 6)) break; ex = nx; ez = nz; }
    { const i = Math.floor(ex + Math.cos(turn) * 0.9), j = Math.floor(ez + Math.sin(turn) * 0.9); if (inside(i, 0, j) && hgt[j * W + i] === -1) for (let y = GROUND; y >= 1; y--) if (!a[at(i, y, j)]) a[at(i, y, j)] = ID.water; }
    // trees: each has its own place, and stands once the island is wide enough to hold it
    const tr = mulberry(seed + 77), log = ID.log, leaf = ID[land.leaf], tall = land.leaf === "leafp"; const put = [];
    for (let i = 0; i < 22; i++) {
        const q = tr() * Math.PI * 2, d = 5 + tr() * 7, x = Math.floor(MID + Math.cos(q) * d), z = Math.floor(MID + Math.sin(q) * d), h = 3 + Math.floor(tr() * 2) + (tall ? 1 : 0), first = d < 7; if (put.filter((p) => p.first === first).length >= (first ? 2 : 4) || put.some((p) => Math.hypot(p.x - x, p.z - z) < 4.6)) continue;
        if (d > R - 2 || !inside(x, 0, z)) { put.push({ x, z, first }); continue; } const g = hgt[z * W + x]; if (g < 0 || wet(x + 1, z) || wet(x - 1, z) || wet(x, z + 1) || wet(x, z - 1)) continue; put.push({ x, z, first });
        const y = g + h; for (let j = g + 1; j <= y; j++) a[at(x, j, z)] = log; a[at(x, g, z)] = ID.soil;
        for (let dy = tall ? -2 : -1; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const r = tall ? [2.3, 1.5, 2.1, 1.2, 0.5][dy + 2] : [2.1, 2.45, 1.9, 1.1][dy + 1]; if (Math.hypot(dx, dz) > r || !inside(x + dx, y + dy, z + dz)) continue; const p = at(x + dx, y + dy, z + dz); if (!a[p]) a[p] = leaf; }
    }
    const gr = [ID.tuft, ID.tuft, ID.tuft, ID.flowerr, ID.flowery, ID.flowerb, ID.shroom];
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) { const g = hgt[z * W + x], q = hash(seed + 21, x, z); if (g < 0 || q > (land.top === "snow" ? 0.05 : 0.15) || far(x, z) < 2.4) continue; const p = at(x, g + 1, z); if (!a[p] && a[at(x, g, z)] === top) a[p] = gr[Math.floor(hash(seed + 22, x, z) * gr.length)]; }
    if (made.size > 40) made.clear(); made.set(key, a); return a;
}
/** The island grows: new land fills only places that are still empty, so nothing they built or dug changes. */
export function grow(a, seed, from, to) { const o = island(seed, from), n = island(seed, to), b = a.slice(); for (let i = 0; i < N; i++) if (n[i] !== o[i] && !b[i] && n[i]) b[i] = n[i]; return b; }

/* ---------- a build as text ---------- */
const A64 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_", BACK = Object.fromEntries([...A64].map((c, i) => [c, i]));
const num = (n) => { let s = ""; do { const d = n % 32; n = Math.floor(n / 32); s += A64[n ? d + 32 : d]; } while (n); return s; };
export const TEXT_MOST = 24000;
/** One run after another: how many places to skip, the block, how many of it. */
export function write(a, seed, stage) {
    const base = island(seed, stage); let s = "", skip = 0;
    for (let i = 0; i < N;) { if (a[i] === base[i]) { skip++; i++; continue; } const id = a[i]; let n = 1; while (i + n < N && a[i + n] === id && a[i + n] !== base[i + n]) n++; s += num(skip) + A64[id] + num(n); skip = 0; i += n; }
    return "1." + (seed >>> 0).toString(36) + "." + stage + "." + s;
}
/** The build in a text, or null when it isn't one. */
export function read(text) {
    const m = typeof text === "string" && text.length <= TEXT_MOST ? /^1\.([0-9a-z]{1,7})\.([0-2])\.([0-9A-Za-z_-]*)$/.exec(text) : null; if (!m) return null;
    const seed = parseInt(m[1], 36), stage = +m[2], s = m[3]; if (!(seed <= 0xFFFFFFFF)) return null; const a = island(seed, stage).slice(); let p = 0, i = 0, bad = false;
    const take = () => { let n = 0, k = 1; for (let q = 0; q < 4; q++) { const d = BACK[s[p++]]; if (d === undefined) { bad = true; return 0; } n += (d & 31) * k; if (d < 32) return n; k *= 32; } bad = true; return 0; };
    while (p < s.length && !bad) { i += take(); const id = BACK[s[p++]], n = take(); if (bad || id === undefined || id >= COUNT || n < 1 || i + n > N) return null; a.fill(id, i, i + n); i += n; }
    return bad ? null : { a, seed, stage };
}
/** How many blocks they have changed. */
export function changed(a, seed, stage) { const b = island(seed, stage); let n = 0; for (let i = 0; i < N; i++) if (a[i] !== b[i]) n++; return n; }
/** How many of each kind are in a world (turned stairs count as one kind). */
export function tally(a) { const n = new Int32Array(COUNT); for (let i = 0; i < N; i++) if (a[i]) n[L[a[i]].k]++; return n; }
