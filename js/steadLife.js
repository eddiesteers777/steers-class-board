/* ==========================================
   Anchor Board — Cloudstead: what the island does by itself (no page, no 3D, no database). Dec 23 2026.
   Dug blocks pop out and lie on the ground until someone walks near. Water runs. Sand falls. Leaves with no trunk let go.
   Flowers need something under them. Bare soil beside turf grows over.

   Nothing a student earned can be lost. What they hold is worked out, never counted by hand:
       held = picked from crates + the island's own - what stands on the island - what is lying about (out) + changed by itself (adj)
   so a block on the ground, in the air or off the edge always comes back, and closing the page puts it all in the bag.

   Water: only its springs are blocks (ID.water) and saved. Running water is worked out from them (flow), so a build stays a
   short text and a picture of it can find its own water again (settle).
   makeLife(a, o) -> { flow, drops, falls, out, adj, now, set, touch, pop, step, ... }   Tested by tools/arena/steadLife.test.mjs.
========================================== */
import { W, H, N, ID, COUNT, BLOCKS, OPAQUE, SOLID, at, inside, boxes, tally } from "./steadBlocks.js?v=2";

const LAYER = W * W, WATER = ID.water, DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]], STEP = [1, -1, W, -W];
export const PLANT = Uint8Array.from(BLOCKS, (b) => (b && b.s === "plant" ? 1 : 0)), LEAF = Uint8Array.from(BLOCKS, (_, i) => ([ID.leaf, ID.leafa, ID.leafb, ID.leafp].includes(i) ? 1 : 0));
const TURF = [ID.turf, ID.turfa, ID.turfb], where = (i) => { const y = Math.floor(i / LAYER), r = i - y * LAYER, z = Math.floor(r / W); return [r - z * W, y, z]; };

/* ---------- how long a block takes to dig, in seconds ---------- */
const HARD = { soil: 0.42, turf: 0.45, turfa: 0.45, turfb: 0.45, snow: 0.35, sand: 0.38, leaf: 0.22, leafa: 0.22, leafb: 0.22, leafp: 0.22, glass: 0.28, glasst: 0.28, glassr: 0.28, glassa: 0.28, lamp: 0.3, log: 0.75, plank: 0.65, dplank: 0.65, plankh: 0.5, plankt: 0.6, post: 0.5, dpost: 0.5, stone: 0.95, field: 0.95, brick: 0.95, slate: 0.95, marble: 0.95, sandst: 0.8, fieldh: 0.75, slateh: 0.75, marbleh: 0.75, fieldt: 0.85, slatet: 0.85, gold: 1.1, crystal: 1.1, sun: 0.7 };
/** What a block is made of, for its sounds and its chips. */
const KIND = { soil: "soft", turf: "soft", turfa: "soft", turfb: "soft", snow: "soft", sand: "sand", leaf: "leaf", leafa: "leaf", leafb: "leaf", leafp: "leaf", glass: "glass", glasst: "glass", glassr: "glass", glassa: "glass", lamp: "glass", crystal: "glass", sun: "glass", log: "wood", plank: "wood", dplank: "wood", plankh: "wood", plankt: "wood", post: "wood", dpost: "wood", water: "water", flowerr: "leaf", flowery: "leaf", flowerb: "leaf", tuft: "leaf", shroom: "leaf" };
const hard = new Float32Array(COUNT).fill(0.6), kind = new Array(COUNT).fill("stone"); for (const [n, id] of Object.entries(ID)) for (let i = 1; i < COUNT; i++) if (BLOCKS[i].k === id) { if (HARD[n] != null) hard[i] = HARD[n]; if (PLANT[i]) hard[i] = 0; if (KIND[n]) kind[i] = KIND[n]; }
for (const n of ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "white", "black"]) kind[ID[n]] = "wool";
/** Seconds to dig it. Plants come up at once. */
export const digTime = (id) => hard[id];
export const madeOf = (id) => kind[id];

/* ---------- running water ----------
   A spring is 8 deep. Beside it 7, then 6, down to 1: seven blocks and no further. It goes down whenever it can, and only
   spreads where something holds it up; on level ground it heads for the nearest drop within four blocks. Two springs beside
   an open place with a floor make a third, so a pool two by two never runs dry. flow: 0 none, 1 to 7 how deep, 8 falling. */
export const FALLS = 8, TICK = 0.25;
export function makeFlow(a, { flow = new Uint8Array(N), wash = null, spring = null } = {}) {
    let soon = new Set(); const y0 = (i) => i < LAYER, side = (i, d) => { const x = i % W, z = Math.floor(i / W) % W, p = x + DIRS[d][0], q = z + DIRS[d][1]; return p < 0 || q < 0 || p >= W || q >= W ? -1 : i + STEP[d]; };
    const open = (i) => a[i] === 0 || (PLANT[a[i]] === 1 && !!wash), deep = (i) => (a[i] === WATER ? 8 : flow[i]), hole = (i) => y0(i) || a[i - LAYER] === WATER || flow[i - LAYER] > 0 || open(i - LAYER);
    const wake = (i) => { if (i >= 0 && i < N && deep(i)) soon.add(i); }, around = (i) => { wake(i); for (let d = 0; d < 4; d++) { const j = side(i, d); if (j >= 0) wake(j); } wake(i + LAYER); wake(i - LAYER); };
    /** How deep the water in a place should be, from what is round it. 9: a new spring. */
    function due(i) {
        let most = 0, springs = 0; for (let d = 0; d < 4; d++) { const j = side(i, d); if (j < 0) continue; if (a[j] === WATER) { springs++; most = 8; } else if (flow[j] > most) most = flow[j]; }
        if (springs > 1 && spring && !y0(i) && (SOLID[a[i - LAYER]] || a[i - LAYER] === WATER)) return 9; if (i + LAYER < N && deep(i + LAYER)) return FALLS; return Math.max(0, most - 1);
    }
    function put(i, v) { if (PLANT[a[i]]) wash(i); if (v === 9) { flow[i] = 0; spring(i); } else flow[i] = v; around(i); }
    /** How many steps from here to a place it can fall, up to four. */
    function slope(i, n, back) { let best = 99; for (let d = 0; d < 4; d++) { if (d === back) continue; const j = side(i, d); if (j < 0 || !open(j)) continue; if (hole(j)) return n; if (n < 4) best = Math.min(best, slope(j, n + 1, d ^ 1)); } return best; }
    function sides(i) {
        const v = deep(i) - 1; if (v < 1) return; let best = 99; const l = [], far = []; for (let d = 0; d < 4; d++) { const j = side(i, d); if (j < 0 || !open(j)) continue; const n = hole(j) ? 0 : slope(j, 1, d ^ 1); l.push(j); far.push(n); best = Math.min(best, n); }
        l.forEach((j, k) => { if (far[k] === best && !flow[j]) { const q = due(j); if (q) put(j, q); } });
    }
    /** One beat (a quarter of a second). True when anything moved. */
    function beat() {
        if (!soon.size) return false; const l = [...soon].sort((p, q) => q - p); soon = new Set(); let moved = false;
        for (const i of l) {
            if (a[i] !== WATER) { if (!flow[i]) continue; if (a[i]) { flow[i] = 0; moved = true; around(i); continue; } const v = due(i); if (v !== flow[i]) { moved = true; if (v === 9) { put(i, 9); } else { flow[i] = v; around(i); if (!v) continue; } } }
            if (y0(i)) continue; const b = i - LAYER; if (open(b) && !flow[b]) { put(b, FALLS); moved = true; let s = 0; for (let d = 0; d < 4; d++) { const j = side(i, d); if (j >= 0 && a[j] === WATER) s++; } if (s < 3) continue; }
            else if (a[i] !== WATER && hole(i)) continue;
            const n = soon.size; sides(i); if (soon.size !== n) moved = true;
        }
        return moved;
    }
    /** Which way it runs here: [x, z], length 0 or 1. */
    function way(i) {
        const v = deep(i); if (!v) return [0, 0]; let x = 0, z = 0; for (let d = 0; d < 4; d++) { const j = side(i, d); if (j < 0) continue; let k = 0; const q = deep(j); if (q) k = v - q; else if (!SOLID[a[j]]) { if (!y0(j) && deep(j - LAYER)) k = v - (deep(j - LAYER) - 8); else k = 0; } x += DIRS[d][0] * k; z += DIRS[d][1] * k; }
        const n = Math.hypot(x, z); return n < 0.01 ? [0, 0] : [x / n, z / n];
    }
    return { flow, wake, around, beat, way, deep, all() { for (let i = 0; i < N; i++) if (deep(i)) soon.add(i); }, get busy() { return soon.size > 0; } };
}
/** The water of a build that is standing still: for a picture, or to begin with. Changes nothing in a. */
export function settle(a) { let any = false; for (let i = 0; i < N && !any; i++) any = a[i] === WATER; const f = makeFlow(a); if (any) { f.all(); for (let k = 0; k < 160 && f.beat(); k++); } return f.flow; }
/** How high the water stands in a place, 0 to 1. */
export const waterTop = (a, flow, i) => { const v = a[i] === WATER ? 8 : flow ? flow[i] : 0; if (!v) return 0; return i + LAYER < N && (a[i + LAYER] === WATER || (flow && flow[i + LAYER])) ? 1 : v === 8 ? 0.875 : v / 9; };

/* ---------- things lying about ---------- */
export const WAIT = 0.5, NEAR = 0.75, SIZE = 0.25, LOST = -6, TREE = 6;   // seconds before one can be picked up, how close two of a kind join, how big one is, where the clouds catch it, how far a leaf can be from its trunk
/** Is this point inside something solid? */
export function solidAt(a, x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); if (!inside(i, j, k)) return false; const id = a[at(i, j, k)]; if (!SOLID[id]) return false; if (OPAQUE[id]) return true; const u = (x - i) * 16, v = (y - j) * 16, w = (z - k) * 16; return boxes(id).some((b) => u > b[0] && u < b[3] && v > b[1] && v < b[4] && w > b[2] && w < b[5]); }
const topUnder = (a, x, y, z) => { const i = Math.floor(x), k = Math.floor(z); if (i < 0 || k < 0 || i >= W || k >= W) return -99; for (let j = Math.min(H - 1, Math.floor(y)); j >= 0; j--) { const id = a[at(i, j, k)]; if (!SOLID[id]) continue; let t = -1; for (const b of boxes(id)) if ((x - i) * 16 > b[0] - 2 && (x - i) * 16 < b[3] + 2 && (z - k) * 16 > b[2] - 2 && (z - k) * 16 < b[5] + 2 && j + b[4] / 16 <= y + 0.01) t = Math.max(t, b[4]); if (t >= 0) return j + t / 16; } return -99; };

/** a: the island (changed in place from here on). own: the island before anyone built on it, to tell a tree's leaves from ones they put up. */
export function makeLife(a, { own = null, adj = null, rnd = Math.random, calm = false } = {}) {
    const now = tally(a), out = new Int32Array(COUNT), more = new Int32Array(COUNT), drops = [], falls = [], fades = new Map(), greens = new Map(), slips = new Map(); let t = 0, beatAt = 0, joinAt = 0, blocks = false, wet = false, said = [];
    if (adj) for (const k of Object.keys(adj)) if (+k > 0 && +k < COUNT) more[k] = adj[k] | 0;
    const kOf = (id) => BLOCKS[id].k;
    /** Change one place, and keep the count right. */
    function set(i, id) { const old = a[i]; if (old === id) return; if (old) now[kOf(old)]--; if (id) now[kOf(id)]++; a[i] = id; if (id) flow.flow[i] = 0; blocks = true; }
    const flow = makeFlow(a, { wash: (i) => pluck(i), spring: (i) => { set(i, WATER); more[WATER]++; blocks = true; } });
    /** A block comes loose: it pops out where it was and lies there. v: the way it is thrown. */
    function pop(x, y, z, id, n = 1, v = null, wait = WAIT) { const k = kOf(id); out[k] += n; const d = { k, n, x, y, z, vx: v ? v[0] : (rnd() - 0.5) * 2.6, vy: v ? v[1] : 2.6 + rnd() * 1.4, vz: v ? v[2] : (rnd() - 0.5) * 2.6, age: 0, wait, spin: rnd() * 6.28, on: false, to: 0 }; drops.push(d); return d; }
    /** Take up a block and let it pop out. */
    function pluck(i, v) { const id = a[i]; if (!id) return null; const [x, y, z] = where(i); set(i, 0); return pop(x + 0.5, y + 0.32, z + 0.5, id, 1, v); }

    /* ---------- what a change does to the places round it ---------- */
    const loose = (i) => a[i] === ID.sand && (i < LAYER || !SOLID[a[i - LAYER]]);
    function touch(list) {
        const trunk = []; for (const i of list) {
            flow.around(i); for (const j of [i, i + LAYER]) if (j < N) { if (loose(j) && !slips.has(j)) slips.set(j, t + 0.1); if (PLANT[a[j]] && (j < LAYER || !SOLID[a[j - LAYER]])) { pluck(j); flow.around(j); } }
            if (!SOLID[a[i]] || LEAF[a[i]]) trunk.push(i); soilBy(i);
        }
        if (trunk.length) leaves(trunk);
    }
    /** The leaves near a change: any of a tree's own that no trunk holds now will let go, one by one. */
    function leaves(l) {
        const near = new Set(), box = TREE; for (const i of l) { const [x, y, z] = where(i); for (let j = Math.max(0, y - box); j <= Math.min(H - 1, y + box); j++) for (let k = Math.max(0, z - box); k <= Math.min(W - 1, z + box); k++) for (let m = Math.max(0, x - box); m <= Math.min(W - 1, x + box); m++) { const q = at(m, j, k); if (LEAF[a[q]] && own && own[q] === a[q]) near.add(q); } if (near.size > 900) break; }
        if (!near.size) return; const far = new Map(); let ring = []; const six = (i) => { const [x, y, z] = where(i), o = []; if (x > 0) o.push(i - 1); if (x < W - 1) o.push(i + 1); if (z > 0) o.push(i - W); if (z < W - 1) o.push(i + W); if (y > 0) o.push(i - LAYER); if (y < H - 1) o.push(i + LAYER); return o; };
        for (let i = 0; i < N; i++) if (a[i] === ID.log) { far.set(i, 0); ring.push(i); }
        for (let n = 1; n <= TREE && ring.length; n++) { const next = []; for (const i of ring) for (const j of six(i)) if (LEAF[a[j]] && !far.has(j)) { far.set(j, n); next.push(j); } ring = next; }
        for (const i of near) if (!far.has(i)) { if (!fades.has(i)) fades.set(i, t + 0.6 + rnd() * 7); } else fades.delete(i);
    }
    /** Bare soil with turf near it and nothing on top grows over after a while. */
    const turfBy = (i) => { const [x, y, z] = where(i); for (let j = y + 1; j >= y - 2; j--) for (let k = z - 1; k <= z + 1; k++) for (let m = x - 1; m <= x + 1; m++) if (inside(m, j, k)) { const id = a[at(m, j, k)]; if (TURF.includes(id) && !(j + 1 < H && OPAQUE[a[at(m, j + 1, k)]])) return id; } return 0; }, bare = (i) => a[i] === ID.soil && (i + LAYER >= N || (!OPAQUE[a[i + LAYER]] && a[i + LAYER] !== WATER && !flow.flow[i + LAYER]));
    function soilBy(i) { const [x, y, z] = where(i); for (let j = y - 1; j <= y + 2; j++) for (let k = z - 1; k <= z + 1; k++) for (let m = x - 1; m <= x + 1; m++) if (inside(m, j, k)) { const q = at(m, j, k); if (a[q] === ID.soil && !greens.has(q) && bare(q) && turfBy(q)) greens.set(q, t + 9 + rnd() * 22); } }

    /* ---------- sand on its way down ---------- */
    function slip(i) { if (!loose(i)) return; const [x, y, z] = where(i); set(i, 0); out[ID.sand]++; falls.push({ id: ID.sand, x, z, y, v: 0 }); touch([i]); }
    function stepFalls(dt) {
        for (let n = falls.length - 1; n >= 0; n--) {
            const f = falls[n]; f.v = Math.min(24, f.v + 18 * dt); let y = f.y - f.v * dt; if (y < LOST) { falls.splice(n, 1); out[f.id]--; said.push(["back", f.id, 1]); continue; }
            for (let j = Math.floor(f.y - 0.001); j >= Math.floor(y) && j >= 0; j--) {
                const i = at(f.x, j, f.z); if (PLANT[a[i]]) { pluck(i); continue; } if (!SOLID[a[i]]) continue; falls.splice(n, 1); const up = j + 1; out[f.id]--;
                if (up < H && OPAQUE[a[i]] && !SOLID[a[at(f.x, up, f.z)]]) { set(at(f.x, up, f.z), f.id); touch([at(f.x, up, f.z)]); said.push(["thud", f.id, f.x + 0.5, up, f.z + 0.5]); } else pop(f.x + 0.5, up + 0.2, f.z + 0.5, f.id); y = null; break;
            }
            if (y != null) f.y = y;
        }
    }

    /* ---------- drops: fall, float, drift, join, and come to whoever is near ---------- */
    function stepDrops(dt, me) {
        for (let n = drops.length - 1; n >= 0; n--) {
            const d = drops[n]; d.age += dt;
            if (d.to) { d.to += dt / 0.16; if (!me || d.to >= 2) { drops.splice(n, 1); out[d.k] -= d.n; said.push(["got", d.k, d.n]); continue; } const u = Math.min(1, dt * 16); d.x += (me.x - d.x) * u; d.y += (me.y + 0.9 - d.y) * u; d.z += (me.z - d.z) * u; continue; }   // on its way into the bag
            const i = Math.floor(d.x), j = Math.floor(d.y + 0.12), k = Math.floor(d.z), here = inside(i, j, k) ? at(i, j, k) : -1, top = here < 0 ? 0 : waterTop(a, flow.flow, here), swim = top > 0 && d.y + 0.1 - j < top;
            if (here >= 0 && solidAt(a, d.x, d.y + 0.12, d.z)) { let moved = false; for (const [x, y, z] of [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) if (!solidAt(a, i + 0.5 + x, j + 0.5 + y, k + 0.5 + z)) { d.x = x ? i + 0.5 + x * 0.66 : d.x; d.y = y ? j + 1.02 : d.y; d.z = z ? k + 0.5 + z * 0.66 : d.z; d.vx = x * 1.2; d.vz = z * 1.2; d.vy = 1; moved = true; break; } if (!moved) d.y += dt * 4; continue; }   // someone put a block on it: it squeezes out
            if (swim) { const [x, z] = flow.way(here), u = Math.min(1, dt * 5); d.vx += (x * 1.6 - d.vx) * u; d.vz += (z * 1.6 - d.vz) * u; const rise = flow.flow[here] === FALLS && top === 1 ? -3 : j + top - 0.16 - d.y > 0.03 ? 1.3 : 0; d.vy += (rise - d.vy) * Math.min(1, dt * 7); }
            else { d.vy = Math.max(-20, d.vy - 16 * dt); const k2 = d.on ? Math.exp(-9 * dt) : Math.exp(-0.5 * dt); d.vx *= k2; d.vz *= k2; }
            for (const [q, v] of [["x", "vx"], ["z", "vz"]]) { const s = d[v] * dt; if (!s) continue; const x = q === "x" ? d.x + s + Math.sign(s) * 0.11 : d.x, z = q === "z" ? d.z + s + Math.sign(s) * 0.11 : d.z; if (solidAt(a, x, d.y + 0.06, z) || solidAt(a, x, d.y + 0.22, z)) d[v] *= -0.2; else d[q] += s; }
            const f = topUnder(a, d.x, d.y + 0.2, d.z), y = d.y + d.vy * dt; if (d.vy <= 0 && f > -90 && y <= f) { d.y = f; d.vy = 0; d.on = true; } else { if (d.vy > 0 && solidAt(a, d.x, y + 0.26, d.z)) d.vy = 0; else d.y = y; d.on = false; }
            if (d.y < LOST) { drops.splice(n, 1); out[d.k] -= d.n; said.push(["back", d.k, d.n]); continue; }
            if (me && d.age > d.wait && Math.abs(d.x - me.x) < 1.42 && Math.abs(d.z - me.z) < 1.42 && d.y + SIZE > me.y - 1.1 && d.y < me.y + 2.2) d.to = 0.001;
        }
        if (t > joinAt) { joinAt = t + 0.4; for (let n = drops.length - 1; n > 0; n--) { const d = drops[n]; if (d.to || d.age < 0.4) continue; for (let m = 0; m < n; m++) { const e = drops[m]; if (e.k !== d.k || e.to || e.age < 0.4 || Math.abs(e.x - d.x) > NEAR || Math.abs(e.z - d.z) > NEAR || Math.abs(e.y - d.y) > 0.5) continue; e.n += d.n; e.wait = Math.max(e.wait - e.age, d.wait - d.age, 0) + e.age; drops.splice(n, 1); break; } } }
    }
    const due = (m) => { const l = []; for (const [i, at0] of m) if (at0 <= t) { m.delete(i); l.push(i); } return l; };
    /** Time goes by. me: { x, y, z } whoever picks things up. Returns { blocks, wet, said }: did blocks change, did only water move, and what to make a sound for. */
    function step(dt, me) {
        t += dt; if (slips.size) due(slips).sort((p, q) => p - q).forEach(slip); if (falls.length) stepFalls(dt);
        if (fades.size) { const l = due(fades).filter((i) => LEAF[a[i]]); if (l.length) { l.forEach((i) => { const [x, y, z] = where(i), id = a[i]; pluck(i, [(rnd() - 0.5) * 1.2, 0.4, (rnd() - 0.5) * 1.2]); said.push(["leaf", id, x + 0.5, y + 0.5, z + 0.5]); }); touch(l); } }
        if (greens.size) for (const i of due(greens)) { const id = bare(i) ? turfBy(i) : 0; if (!id) continue; set(i, id); more[ID.soil]--; more[id]++; soilBy(i); }
        if (t - beatAt >= TICK) { beatAt = t - beatAt > 1 ? t : beatAt + TICK; if (flow.busy && flow.beat()) wet = true; }
        if (drops.length) stepDrops(dt, me); const r = { blocks, wet, said }; blocks = wet = false; said = []; return r;
    }
    /** Everything lying about goes into the bag (time is up, or the page is closing). */
    function gather() { drops.length = 0; falls.length = 0; slips.clear(); out.fill(0); }
    /** One of this kind off the ground and into the bag, for an undo. */
    function recall(k) { let n = drops.findIndex((d) => d.k === k); if (n < 0) return false; const d = drops[n]; out[k]--; if (--d.n < 1) drops.splice(n, 1); return true; }
    if (!calm) { flow.flow.set(settle(a)); flow.all(); }
    return { a, now, out, adj: more, flow, drops, falls, set, touch, pop, pluck, step, gather, recall, spare: (id) => more[id] - out[id], kept: () => { const o = {}; for (let k = 1; k < COUNT; k++) if (more[k]) o[k] = more[k]; return o; }, get waiting() { return { fades: fades.size, greens: greens.size, slips: slips.size, water: flow.busy }; }, get t() { return t; } };
}
