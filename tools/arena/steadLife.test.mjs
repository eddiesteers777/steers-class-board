// What Cloudstead's island does by itself: water, drops, sand, leaves, soil (js/steadLife.js). node tools/arena/steadLife.test.mjs
import assert from "node:assert/strict"; import fs from "node:fs";
import * as B from "../../js/steadBlocks.js"; import * as Y from "../../js/steadLife.js"; import * as R from "../../js/steadCore.js"; import { rnd } from "../../js/arenaCore.js";
let n = 0; const ok = (t) => { n++; console.log("ok " + n + " - " + t); }, { at, ID, N, W, H } = B, seq = (s) => { const o = { r: s }; return () => rnd(o); };
const slab = (y = 5, id = ID.stone) => { const a = new Uint8Array(N); for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) a[at(x, y, z)] = id; return a; }, run = (l, s, me) => { const said = []; for (let i = 0; i < s * 30; i++) said.push(...l.step(1 / 30, me).said); return said; }, wet = (f) => f.reduce((c, v) => c + (v ? 1 : 0), 0);
/* everything there is of a kind: standing, lying about, in the air, and in the bag */
const total = (l, gv, first) => { const c = B.tally(l.a), o = []; assert.deepEqual([...l.now], [...c], "the running count is the real count"); const out = new Int32Array(B.COUNT); l.drops.forEach((d) => { out[d.k] += d.n; }); l.falls.forEach((f) => { out[f.id]++; }); assert.deepEqual([...l.out], [...out], "what is lying about is what is counted as lying about"); for (let k = 1; k < B.COUNT; k++) { const h = R.held({ gv }, k, first, l.now) + l.spare(k); assert.ok(h >= 0, B.BLOCKS[k].n + " " + h); o.push(h); } return o; };
{
    const a = slab(), l = Y.makeLife(a, { rnd: seq(1) }), i = at(14, 6, 14); l.set(i, ID.water); l.touch([i]); const grew = []; for (let k = 0; k < 14; k++) { run(l, 0.25); grew.push(wet(l.flow.flow)); }
    assert.equal(l.flow.flow[at(15, 6, 14)], 7); assert.equal(l.flow.flow[at(21, 6, 14)], 1, "seven blocks out"); assert.equal(l.flow.flow[at(22, 6, 14)], 0, "and no further"); assert.equal(wet(l.flow.flow), 2 * 7 * 8, "a diamond"); assert.ok(grew[1] < grew[3] && grew[3] < grew[6], "one ring at a time"); assert.equal(l.flow.busy, false, "then it is still");
    l.set(i, 0); l.touch([i]); run(l, 1); assert.ok(wet(l.flow.flow) > 0, "it doesn't vanish at once"); run(l, 9); assert.equal(wet(l.flow.flow), 0, "no spring: it dries up"); assert.equal(l.now[ID.water], 0);
}
ok("water runs seven blocks on level ground, a ring at a time, and dries up when its spring is gone");
{
    const a = slab(); a[at(17, 5, 14)] = 0; const l = Y.makeLife(a, { rnd: seq(2) }), i = at(14, 6, 14); l.set(i, ID.water); l.touch([i]); run(l, 8); const f = l.flow.flow;
    assert.equal(f[at(15, 6, 14)], 7); assert.equal(f[at(16, 6, 14)], 6); assert.equal(f[at(13, 6, 14)], 0, "not away from the hole"); assert.equal(f[at(14, 6, 13)], 0); assert.equal(f[at(17, 6, 14)], 5); for (let y = 0; y < 6; y++) assert.equal(f[at(17, y, 14)], Y.FALLS, "down to the bottom of the sky"); assert.equal(f[at(18, 6, 14)], 0, "over the hole it only falls");
    const b = slab(), m = Y.makeLife(b, { rnd: seq(3) }); b[at(20, 5, 14)] = 0; const j = at(14, 6, 14); m.set(j, ID.water); m.touch([j]); run(m, 8); assert.ok(m.flow.flow[at(13, 6, 14)] > 0, "a hole six away is too far to know about");
    const c = slab(), w = Y.makeLife(c, { rnd: seq(4) }); for (let x = 12; x < 17; x++) for (let z = 12; z < 17; z++) if (x === 12 || x === 16 || z === 12 || z === 16) c[at(x, 6, z)] = ID.post; w.set(j, ID.water); w.touch([j]); run(w, 8); assert.equal(wet(w.flow.flow), 8, "a fence keeps it in"); const g = at(16, 6, 14); w.set(g, 0); w.touch([g]); run(w, 8); assert.ok(wet(w.flow.flow) > 9, "open the gate and out it goes");
}
ok("it heads for the nearest drop within four blocks, falls off the edge, and a wall holds it");
{
    const a = slab(); for (const [x, z] of [[14, 14], [15, 15]]) a[at(x, 6, z)] = ID.water; for (let x = 13; x < 17; x++) for (let z = 13; z < 17; z++) if (x === 13 || x === 16 || z === 13 || z === 16) a[at(x, 6, z)] = ID.stone; const l = Y.makeLife(a, { rnd: seq(5) }), first = B.tally(a); run(l, 2);
    assert.equal(l.now[ID.water], 4, "two springs corner to corner fill a pool of four"); assert.ok(total(l, {}, first).every((h) => h === 0), "and nobody was given any for it"); const i = at(14, 6, 14); l.set(i, 0); l.touch([i]); assert.equal(R.held({ gv: {} }, ID.water, first, l.now) + l.spare(ID.water), 1, "one bucket out"); run(l, 2); assert.equal(l.now[ID.water], 4, "and the pool is full again"); assert.equal(R.held({ gv: {} }, ID.water, first, l.now) + l.spare(ID.water), 1);
    const again = Y.makeLife(a, { adj: JSON.parse(JSON.stringify(l.kept())) }); assert.equal(R.held({ gv: {} }, ID.water, first, again.now) + again.spare(ID.water), 1, "still one after a reload");
}
ok("a pool two by two never runs dry, and the count stays right, after a reload too");
{
    const a = slab(), l = Y.makeLife(a, { rnd: seq(6) }), first = B.tally(a); const s = [6, 7, 8, 9].map((y) => at(10, y + 3, 10)); a[at(10, 8, 10)] = ID.plank; l.now[ID.plank]++; s.forEach((i) => l.set(i, ID.sand)); l.touch(s); run(l, 1); assert.equal(l.falls.length, 0, "it stands on the plank"); assert.equal(a[at(10, 12, 10)], ID.sand);
    l.pluck(at(10, 8, 10)); l.touch([at(10, 8, 10)]); run(l, 0.35); assert.ok(l.falls.length > 0, "then it falls"); total(l, { [ID.sand]: 4, [ID.plank]: 1 }, first); run(l, 3); for (let y = 6; y < 10; y++) assert.equal(a[at(10, y, 10)] === ID.sand || l.drops.some((d) => d.k === ID.sand), true); assert.equal(a[at(10, 6, 10)], ID.sand); assert.equal(l.falls.length, 0); total(l, { [ID.sand]: 4, [ID.plank]: 1 }, first);
    const b = slab(5, 0); b[at(3, 9, 3)] = ID.plank; const m = Y.makeLife(b, { rnd: seq(7) }), f2 = B.tally(b); m.set(at(3, 10, 3), ID.sand); m.pluck(at(3, 9, 3)); m.touch([at(3, 9, 3)]); const said = run(m, 5); assert.equal(said.filter((x) => x[0] === "back").length, 2, "off the edge: the clouds send both back"); const h = total(m, { [ID.sand]: 1 }, f2); assert.equal(h[ID.sand - 1], 1); assert.equal(h[ID.plank - 1], 1);
}
ok("sand falls when nothing holds it, piles up again below, and anything lost off the edge comes back");
{
    const a = slab(); a.set(slab(4).subarray(4 * W * W, 5 * W * W), 4 * W * W); const first = B.tally(a), l = Y.makeLife(a, { rnd: seq(8) }), i = at(14, 5, 14); const d = l.pluck(i); l.touch([i]); assert.equal(d.k, ID.stone); assert.equal(R.held({ gv: {} }, ID.stone, first, l.now) + l.spare(ID.stone), 0, "not in the bag yet"); const me = { x: 14.5, y: 6, z: 14.5 }; let r = run(l, 0.4, me); assert.equal(r.length, 0, "half a second first"); r = run(l, 1, me); assert.deepEqual(r, [["got", ID.stone, 1]]); assert.equal(l.drops.length, 0); assert.equal(total(l, {}, first)[ID.stone - 1], 1);
    const far = l.pop(20.5, 7, 20.5, ID.brick, 3); run(l, 60, me); assert.ok(l.drops.includes(far), "it never disappears"); assert.ok(Math.abs(far.y - 6) < 0.01, "it lies on the ground"); assert.ok(!Y.solidAt(a, far.x, far.y + 0.1, far.z));
    l.pop(far.x + 0.3, 6.1, far.z, ID.brick, 2, [0, 0, 0]); l.pop(far.x, 6.1, far.z, ID.plank, 1, [0, 0, 0]); run(l, 2); const b = l.drops.filter((x) => x.k === ID.brick); assert.equal(b.length, 1, "two of a kind join"); assert.equal(b[0].n, 5); assert.equal(l.drops.length, 2, "two kinds don't"); assert.ok(l.recall(ID.brick)); assert.equal(b[0].n, 4); l.gather(); assert.equal(l.drops.length, 0); assert.ok(l.out.every((x) => x === 0));
}
ok("a drop waits half a second, comes to whoever is near, joins its own kind, and never disappears");
{
    const a = slab(); for (let z = 13; z < 16; z++) for (let x = 0; x < W; x++) if (z !== 14) a[at(x, 6, z)] = ID.stone; const l = Y.makeLife(a, { rnd: seq(9) }), i = at(6, 6, 14); l.set(i, ID.water); l.set(at(5, 6, 14), ID.stone); l.touch([i, at(5, 6, 14)]); run(l, 5); const w = l.flow.way(at(8, 6, 14)); assert.ok(w[0] > 0.99 && Math.abs(w[1]) < 0.01, "it runs away from its spring"); const d = l.pop(7.5, 6.5, 14.5, ID.plank, 1, [0, 0, 0]); run(l, 1.5); assert.ok(d.x > 8.6, "and carries what floats in it: " + d.x); assert.ok(d.y > 6.2, "on top of the water: " + d.y);
    const t = slab(), f = at(10, 6, 10), first = B.tally(t); t[f] = ID.flowerr; const m = Y.makeLife(t, { rnd: seq(10) }), s = at(8, 6, 10); m.set(s, ID.water); m.touch([s]); run(m, 3); assert.equal(t[f], 0, "flowers are washed out"); assert.ok(m.drops.some((x) => x.k === ID.flowerr)); void first;
    const u = slab(), g = at(9, 5, 9), k = at(9, 6, 9); u[k] = ID.tuft; const q = Y.makeLife(u, { rnd: seq(11) }); q.pluck(g); q.touch([g]); assert.equal(u[k], 0, "nothing under them: they come loose"); assert.equal(q.drops.length, 2);
}
ok("water carries drops along and washes out flowers, and flowers come loose with the ground under them");
{
    for (const sd of [4, 5, 6, 7, 9, 12, 22]) {
        const a = B.island(sd, 1).slice(), own = B.island(sd, 1), first = B.tally(a), l = Y.makeLife(a, { own, rnd: seq(sd) }), logs = []; for (let i = 0; i < N; i++) if (a[i] === ID.log) logs.push(i); assert.ok(logs.length > 3); const leaf = (x) => x.reduce((c, v) => c + Y.LEAF[v], 0), had = leaf(a), mine = at(14, 28, 14); l.set(mine, ID.leaf); logs.forEach((i) => l.pluck(i)); l.touch(logs); run(l, 1); assert.ok(leaf(a) > had / 3, "not all at once"); run(l, 10); assert.equal(leaf(a), 1, "every leaf of a felled tree lets go"); assert.equal(a[mine], ID.leaf, "one they put up stays"); const h = total(l, { [ID.leaf]: 1 }, first); assert.ok(h.every((x) => x >= 0)); assert.ok(l.drops.length < 170, "they gather in piles: " + l.drops.length);
    }
    const a = B.island(4, 0).slice(), l = Y.makeLife(a, { own: B.island(4, 0), rnd: seq(3) }); let i = N - 1; while (!Y.LEAF[a[i]]) i--; l.pluck(i); l.touch([i]); assert.equal(l.waiting.fades, 0, "take one leaf and the rest hold on");
}
ok("cut the trunk and the tree's own leaves let go one by one; leaves they put up never do");
{
    const a = slab(5, ID.turf), first = B.tally(a), l = Y.makeLife(a, { rnd: seq(12) }), i = at(14, 5, 14), j = at(20, 5, 20); l.set(i, ID.soil); l.set(j, ID.soil); l.set(j + W * W, ID.brick); l.touch([i, j, j + W * W]); run(l, 5); assert.equal(a[i], ID.soil); run(l, 30); assert.equal(a[i], ID.turf, "turf grows over"); assert.equal(a[j], ID.soil, "not under a block"); total(l, { [ID.soil]: 2, [ID.brick]: 1 }, first); const h = total(l, { [ID.soil]: 2, [ID.brick]: 1 }, first); assert.equal(h[ID.turf - 1], 2, "what they swapped out is still theirs"); assert.equal(h[ID.soil - 1], 0);
}
ok("bare soil beside turf grows over, not under a block, and nobody loses one for it");
{   // every island, at every size: the stream runs off the edge, the pond stays, and it settles
    let most = 0; for (let sd = 1; sd < 60; sd++) for (const st of [0, 1, 2]) { const a = B.island(sd, st), t = performance.now(), f = Y.settle(a); most = Math.max(most, performance.now() - t); let low = 0; for (let i = 0; i < W * W; i++) if (f[i]) low++; if (st < 2) assert.ok(low >= 1, "island " + sd + " size " + st + " has its waterfall"); assert.ok(wet(f) < 120, sd + "." + st + ": " + wet(f)); const m = Y.makeLife(a.slice(), { own: a, rnd: seq(sd) }); run(m, 3); assert.deepEqual([...m.a], [...a], "left alone, nothing changes"); assert.deepEqual([...m.flow.flow], [...f]); }
    console.log("   finding an island's water: at most " + most.toFixed(1) + " ms");
}
ok("on every island the stream falls off the edge, and left alone nothing changes");
{   // a long, clumsy game: the count is right after every single thing, and nothing is ever inside a block or lost
    let worst = 0; for (let sd = 1; sd <= 14; sd++) {
        const r = seq(sd * 77), a = B.island(sd, 0).slice(), own = B.island(sd, 0), first = B.tally(a), gv = {}; for (let k = 1; k < B.COUNT; k++) if (B.BLOCKS[k].k === k) gv[k] = 6; const l = Y.makeLife(a, { own, rnd: r }), me = { x: 14.5, y: 11, z: 14.5 };
        for (let g = 0; g < 500; g++) {
            const x = 4 + Math.floor(r() * 20), z = 4 + Math.floor(r() * 20), y = 5 + Math.floor(r() * 12), i = at(x, y, z); if (r() < 0.5) { if (a[i]) { if (a[i] === ID.water) l.set(i, 0); else l.pluck(i); l.touch([i]); } } else { const ks = [ID.sand, ID.sand, ID.water, ID.water, ID.plank, ID.flowerr, ID.leaf, ID.soil, ID.post, ID.plankh, ID.log], k = ks[Math.floor(r() * ks.length)]; if (!a[i] && R.held({ gv }, k, first, l.now) + l.spare(k) > 0) { l.set(i, k); l.touch([i]); } }
            me.x = 14.5 + Math.sin(g / 9) * 6; me.z = 14.5 + Math.cos(g / 7) * 6; for (let q = 0; q < 6; q++) l.step(1 / 30, me); total(l, gv, first); for (const d of l.drops) assert.ok(Number.isFinite(d.x + d.y + d.z) && d.n > 0);
        }
        const text = B.write(a, sd, 0), back = B.read(text); assert.deepEqual(back.a, a); for (let i = 0; i < N; i++) assert.ok(!(l.flow.flow[i] && a[i]), "running water is never inside a block"); run(l, 40); const still = Y.settle(a); let off = 0; for (let i = 0; i < N; i++) if (!still[i] !== !l.flow.flow[i]) off++; worst = Math.max(worst, off / Math.max(1, wet(l.flow.flow))); l.gather(); total(l, gv, first);
    }
    console.log("   after 500 clumsy changes a picture's water differs in at most " + Math.round(worst * 100) + "% of places"); assert.ok(worst < 0.5);   // water that was already running keeps running when a new hole opens, so it can lie a little differently
}
ok("a long, clumsy game: every count is right after every single thing, and a build still comes back from its text");
{ assert.equal(Y.digTime(ID.flowerr), 0); assert.ok(Y.digTime(ID.soil) < Y.digTime(ID.plank) && Y.digTime(ID.plank) < Y.digTime(ID.stone)); for (let i = 1; i < B.COUNT; i++) { assert.ok(Y.digTime(i) >= 0 && Y.digTime(i) <= 1.2, B.BLOCKS[i].n); assert.ok(Y.madeOf(i)); assert.equal(Y.digTime(i), Y.digTime(B.BLOCKS[i].k)); } const s = fs.readFileSync(new URL("../../js/steadLife.js", import.meta.url), "utf8"); assert.doesNotMatch(s, /minecraft|mojang|firebase|firestore|document\.|window\./i); }
ok("soil digs faster than wood, wood faster than stone; no page, no database, no other product's name");
