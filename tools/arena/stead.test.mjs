// Cloudstead's rules, blocks, plans and walking (js/steadCore.js, steadBlocks.js, steadPlans.js, steadWalk.js, steadMesh.js). node tools/arena/stead.test.mjs
import assert from "node:assert/strict"; import fs from "node:fs";
import * as R from "../../js/steadCore.js"; import * as B from "../../js/steadBlocks.js"; import * as P from "../../js/steadPlans.js"; import * as Q from "../../js/steadWalk.js"; import { rnd } from "../../js/arenaCore.js";
let n = 0; const ok = (t) => { n++; console.log("ok " + n + " - " + t); };
const qs = Array.from({ length: 12 }, (_, i) => ({ q: i + "+1", a: String(i + 1), ch: null })), right = (s) => ["a", R.nowQ(s), String(qs[R.nowQ(s)].a)], wrong = (s) => ["a", R.nowQ(s), "999"], sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
{
    const s = R.fresh(12, 77), start = sum(s.gv); assert.equal(s.sc, 0); let got = 0; const seen = [];
    for (let i = 0; i < 16; i++) { const r = R.apply(s, right(s), qs); assert.ok(r.ok); got += r.add; if (r.gift) seen.push(r.gift.r); const c = s.cr[0], o = R.offer(c); assert.deepEqual(o, R.offer(c)); assert.equal(new Set(o).size, 3); assert.equal(R.apply(s, ["c", 3], qs), null); const k = R.apply(s, ["c", i % 3], qs); assert.equal(k.got.reduce((a, x) => a + x[1], 0), r.add); }
    assert.equal(s.sc, got); assert.equal(sum(s.gv), start + got); assert.deepEqual(seen, R.GIFTS.map((g) => g.r)); assert.equal(R.nextGift(s), null); assert.equal(R.stageOf(s), 2); assert.equal(R.apply(s, ["c", 0], qs), null, "no crate, nothing to open");
    const t = R.fresh(12, 5), sc = t.sc; const r = R.apply(t, wrong(t), qs); assert.equal(r.ok, false); assert.equal(t.sc, sc); assert.equal(t.cr.length, 0); assert.equal(R.apply(t, ["p", 4], qs), null); assert.equal(R.apply(t, null, qs), null);
    R.KITS.forEach((k, i) => { for (const tier of [-1, 0, 1, 2, 3]) { const l = R.inside(i, tier); assert.equal(l.reduce((a, x) => a + x[1], 0), tier < 0 ? R.AGAIN : R.SIZE[tier], k.n); l.forEach(([id, c]) => { assert.ok(c > 0 && B.BLOCKS[id] && B.BLOCKS[id].k === id, k.n); }); } });
}
ok("a right answer is a crate, a crate is one of three sets with every block counted, a miss costs nothing, and gifts come in order");
{
    const s = R.fresh(12, 9), t = R.fresh(12, 9), ev = []; const o = { r: 4 }; for (let i = 0; i < 40; i++) { const e = s.cr.length && rnd(o) < 0.6 ? ["c", Math.floor(rnd(o) * 3)] : rnd(o) < 0.75 ? right(s) : wrong(s); assert.ok(R.apply(s, e, qs)); ev.push(e); }
    assert.ok(R.catchUp(t, R.pack(0, ev.slice(0, 25)), qs)); assert.ok(R.catchUp(t, R.pack(20, ev.slice(20)), qs)); assert.deepEqual(t, s); assert.equal(R.catchUp(t, R.pack(60, [["a", 0, "1"]]), qs), false, "a gap waits"); assert.equal(R.catchUp(R.fresh(12, 9), R.pack(0, [["c", 0]]), qs), false, "no crate without an answer");
}
ok("the Remote works out the same score and blocks from the list, twice-sent parts and all, and won't take a crate nobody earned");
{
    assert.deepEqual(P.PLANS.map((p) => p.size), R.PLAN_SIZES); const mk = (sd) => R.fresh(12, sd, { md: "plan" }); assert.deepEqual([mk(8).pn, mk(8).ps], [2, 122]); const s = mk(8); assert.equal(s.bl, R.PLAN_START); assert.equal(R.apply(s, ["p", 17], qs), null, "no more than they have"); assert.equal(R.apply(s, ["p", 16], qs).gain, 16); assert.equal(R.apply(s, ["p", 16], qs), null); let rights = 0, laps = 0;
    while (laps < 2) { const r = R.apply(s, right(s), qs); rights++; assert.ok(r.add <= 23); const p = R.apply(s, ["p", Math.min(s.bl, s.ps)], qs); if (p && p.full) { laps++; assert.equal(s.pd, 0); assert.equal(s.ps, R.PLAN_SIZES[s.pn]); assert.ok(s.bl >= 0); } }
    assert.equal(s.lap, 2); assert.ok(s.sc >= 122 + 192); assert.ok(s.sc <= 16 + rights * 23, "never more than the server allows");
    P.PLANS.forEach((p, i) => { const l = P.planPlaces(i), a = P.planIsland(3); assert.equal(new Set(l.map((x) => x[0])).size, p.size); l.forEach(([at, id]) => { assert.ok(at >= 0 && at < B.N && B.BLOCKS[id], p.n); assert.equal(a[at], 0, p.n + " has room"); }); const me = Q.body(B.MID + 0.5, B.GROUND + 1, B.MID + 8.5); assert.ok(!Q.hits(a, me.x, me.y, me.z)); });
    const l = P.towerList(); assert.ok(l.every(([i], k) => i < P.TW * P.TW * P.TH && (!k || true))); const c = (x) => x.reduce((a, b) => a + (b ? 1 : 0), 0); assert.ok(c(P.towerAt(0)) > 0); assert.ok(c(P.towerAt(0.5)) > c(P.towerAt(0.2))); assert.equal(c(P.towerAt(1)), l.length);
}
ok("a race: plans fit, points are blocks in place, a finished plan brings the next, and the tower goes up");
{
    for (let sd = 1; sd < 40; sd++) for (const st of [0, 1, 2]) { const a = B.island(sd, st).slice(), o = { r: sd }; for (let k = 0; k < 260; k++) a[Math.floor(rnd(o) * B.N)] = Math.floor(rnd(o) * B.COUNT); const t = B.write(a, sd, st), b = B.read(t); assert.ok(b && b.seed === sd && b.stage === st); assert.deepEqual(b.a, a); assert.ok(t.length < 5000); }
    const full = new Uint8Array(B.N), o = { r: 1 }; for (let i = 0; i < B.N; i++) full[i] = 1 + Math.floor(rnd(o) * (B.COUNT - 1)); assert.ok(B.write(full, 1, 2).length <= B.TEXT_MOST * 4); for (const bad of ["", "1", "x.y.z", "2.1.0.", "1.zz.9.a", "1.1.0.!!!!", null, 5, "1.1.0." + "z".repeat(9000)]) { const r = B.read(bad); assert.ok(r === null || r.a.length === B.N, String(bad).slice(0, 20)); if (r) assert.ok(r.a.every((x) => x < B.COUNT)); }
    const a = B.island(5, 0).slice(), i = B.at(B.MID, B.GROUND + 1, B.MID); a[i] = B.ID.brick; const g = B.grow(a, 5, 0, 1); assert.equal(g[i], B.ID.brick, "what they built stays when the island grows"); assert.equal(B.changed(a, 5, 0), 1);
}
ok("a build is one short text that comes back the same, bad text is turned away, and growing the island keeps what they built");
{
    const s = R.fresh(12, 21), first = B.tally(B.island(s.sd, 0)), a = B.island(s.sd, 0).slice(), id = B.ID.plank; assert.equal(R.held(s, id, first, B.tally(a)), 14); for (let k = 0; k < 5; k++) a[B.at(10 + k, 25, 10)] = id; assert.equal(R.held(s, id, first, B.tally(a)), 9); for (let k = 0; k < 5; k++) a[B.at(10 + k, 25, 10)] = 0; assert.equal(R.held(s, id, first, B.tally(a)), 14, "digging it up gives it back");
}
ok("blocks in hand always add up: placed ones leave, dug ones come back");
{
    const a = B.island(12, 0), me = Q.body(B.MID + 0.5, B.GROUND + 1, B.MID + 0.5); Q.free(me, a); for (let i = 0; i < 900; i++) { Q.step(me, a, { wx: Math.sin(i / 40), wz: Math.cos(i / 55), up: 0, jump: i % 50 === 0 }, 1 / 30); assert.ok(Number.isFinite(me.x + me.y + me.z)); assert.ok(!Q.hits(a, me.x, me.y, me.z), "never inside a block"); if (me.y < -7) { me.x = me.z = B.MID + 0.5; me.y = 24; me.vy = 0; } }
    const flat = P.planIsland(3), b = Q.body(B.MID + 0.5, B.GROUND + 1, B.MID + 0.5); flat[B.at(B.MID, B.GROUND + 1, B.MID - 1)] = B.ID.brick; const h = Q.point(flat, [b.x, b.y + Q.EYE, b.z], [0, -0.6, -0.8], 7); assert.deepEqual([h.x, h.y, h.z], [B.MID, B.GROUND + 1, B.MID - 1]); for (let i = 0; i < 60; i++) Q.step(b, flat, { wx: 0, wz: -1, up: 0, jump: false }, 1 / 30); assert.ok(b.z < B.MID, "one block is a step up"); b.z = B.MID + 2; for (const y of [1, 2, 3]) for (let x = 0; x < B.W; x++) flat[B.at(x, B.GROUND + y, B.MID - 5)] = B.ID.brick; for (let i = 0; i < 90; i++) Q.step(b, flat, { wx: 0, wz: -1, up: 0, jump: false }, 1 / 30); assert.ok(b.z > B.MID - 4 && !Q.hits(flat, b.x, b.y, b.z), "a wall stops them");
}
ok("walking never goes through blocks, and pointing finds the first one");
{
    const s = R.carry(R.fresh(11, 99), Object.assign(R.fresh(12, 7), { r: 9, sc: 300, st: 4 })); assert.equal(s.nq, 11); assert.equal(s.sc, 300); assert.equal(s.r, 9); assert.equal(s.st, 0); assert.equal(s.en, 0); assert.equal(s.sd, R.fresh(12, 7).sd); assert.ok(R.apply(s, right(s), qs).ok); assert.equal(R.carry(R.fresh(5, 1), null).sc, 0);
}
ok("in the Arcade, alone, a new visit has new questions and the same island");
for (const f of fs.readdirSync(new URL("../../js/", import.meta.url)).filter((x) => /^stead/.test(x)).map((x) => "js/" + x).concat("css/stead.css")) { const s = fs.readFileSync(new URL("../../" + f, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""); assert.doesNotMatch(s, /steers|calera|shelby|alabama|minecraft|gimkit|roblox|mojang/i, f); assert.doesNotMatch(s, /firestore|setDoc|updateDoc|firebase/i, f); } ok("no person, school or other product is named, and nothing here talks to the database by itself");
