// The student game's modes: rules (js/modeCore.js, js/islandMap.js). Run: node tools/board/modes.test.mjs
import assert from "node:assert/strict";
import * as M from "../../js/modeCore.js";
let n = 0; const t = (name, f) => { f(); n++; console.log("ok", name); };
const seq = (l) => { let i = 0; return () => l[i++ % l.length]; }, die = (d) => (d - 0.5) / 6;
const P = (k, tm = 0) => ({ c: 0, tm, gs: M.newPlayer(k) }), NOW = 1e12;

t("the map: lanes go both ways, every land can be reached, every harbor starts apart", () => {
    M.LANDS.forEach((l, i) => l.nb.forEach((j) => assert(M.LANDS[j].nb.includes(i), l.nm)));
    const seen = new Set([0]), q = [0]; while (q.length) M.LANDS[q.pop()].nb.forEach((j) => { if (!seen.has(j)) { seen.add(j); q.push(j); } });
    assert.equal(seen.size, 24); assert.equal(new Set(M.HARBORS.map((h) => h.nb[0])).size, 8); M.ISLES.forEach((_, g) => assert.equal(M.LANDS.filter((l) => l.g === g).length, 4));
    assert.equal(new Set(M.LANDS.map((l) => l.nm)).size, 24);
});
t("dice: highest against highest, a tie goes to the defender", () => {
    assert.deepEqual(M.battle(3, 2, seq([6, 5, 1, 4, 3].map(die))), { a: 3, d: 0, won: true, dice: "651-43", rounds: 1 });
    assert.deepEqual(M.battle(1, 1, seq([4, 4].map(die))), { a: 0, d: 1, won: false, dice: "4-4", rounds: 1 });
});
t("the odds shown match thousands of real battles", () => {
    assert(Math.abs(M.odds(1, 1) - 15 / 36) < 1e-9);
    for (const [a, d] of [[1, 2], [3, 2], [5, 4], [8, 8], [12, 6]]) { let w = 0; const N = 40000; for (let i = 0; i < N; i++) if (M.battle(a, d).won) w++; assert(Math.abs(w / N - M.odds(a, d)) < 0.012, a + " v " + d); }
});
t("grab: earn, claim, guard, attack, whole island, and what isn't allowed", () => {
    const G = M.newState("grab", { now: NOW, tn: 2 }), p = P("grab", 0), o = { t: 0, tn: 2, now: NOW }, h = M.HARBORS[0].nb;
    assert.equal(G.o[h[0]], 0); assert.equal(G.n[h[0]], 3);
    assert.equal(M.act("grab", G, p, "a", { ...o, arg: h[1] + ":1" }).ok, 0, "no troops yet");
    assert.equal(M.right("grab", G, p, { plus: 20, st: 3, lv: 1, t: 0 }).tr, 4); assert.equal(p.c, 20);
    assert.equal(M.right("grab", G, p, { plus: 5, half: 1, t: 0 }).tr, 2);
    const far = M.LANDS.findIndex((_, i) => G.o[i] < 0 && !M.reach(G, 0).includes(i)); assert.match(M.act("grab", G, p, "a", { ...o, arg: far + ":3" }).why, /too far/); assert.equal(p.gs.tr, 6);
    let r = M.act("grab", G, p, "a", { ...o, arg: h[0] + ":99" }); assert.equal(r.k, "add"); assert.equal(r.n, 5); assert.equal(G.n[h[0]], M.LAND_MAX); assert.equal(p.gs.tr, 1);
    assert.match(M.act("grab", G, p, "a", { ...o, arg: h[0] + ":1" }).why, /full/);
    p.gs.tr = 5; r = M.act("grab", G, p, "a", { ...o, arg: h[1] + ":5", rand: seq([6, 6, 6, 1, 1].map(die)) }); assert.equal(r.k, "win"); assert.equal(G.o[h[1]], 0); assert.equal(G.n[h[1]], 5); assert.equal(p.gs.tr, 0); assert.equal(r.pts, 5);
    // finish the island
    const g = M.LANDS[h[0]].g, isle = M.LANDS.map((l, i) => (l.g === g ? i : -1)).filter((i) => i >= 0), rest = isle.filter((i) => G.o[i] !== 0); rest.slice(1).forEach((i) => { G.o[i] = 0; });
    p.gs.tr = 5; r = M.act("grab", G, p, "a", { ...o, arg: rest[0] + ":5", rand: seq([6, 6, 6, 1, 1].map(die)) }); assert.equal(r.isle, g); assert.equal(M.landScore(G, 0), 4 + 2);
    assert.equal(M.troopsFor(G, 0, { st: 1, lv: 1 }).n, 4, "a whole island pays 1 more");
    // the other team takes one back; a truce stops that
    const q = P("grab", 1); q.gs.tr = 9; const edge = isle.find((i) => M.LANDS[i].nb.some((j) => M.LANDS[j].g !== g)), out = M.LANDS[edge].nb.find((j) => M.LANDS[j].g !== g); G.o[out] = 1;
    assert.match(M.act("grab", G, q, "a", { t: 1, tn: 2, now: NOW, lock: 1, arg: edge + ":9" }).why, /Truce/); assert.equal(q.gs.tr, 9);
    r = M.act("grab", G, q, "a", { t: 1, tn: 2, now: NOW, arg: edge + ":9", rand: seq([6, 6, 6, 1, 1].map(die)) }); assert.equal(r.k, "win"); assert.match(r.feed, /broke up/); assert.equal(p.c > 0, true);
    // junk from a device never breaks it
    for (const arg of ["", "x", "99:1", "-1:3", "3:-5", "3:NaN", null]) { const b = JSON.stringify([G.o, G.n]); M.act("grab", G, P("grab", 0), "a", { ...o, arg }); assert.equal(JSON.stringify([G.o, G.n]), b); }
});
t("grab: a late team gets its harbor; the last team is found; the map survives the trip to a device", () => {
    const G = M.newState("grab", { now: NOW, tn: 2 }); M.act("grab", G, P("grab"), "a", { t: 0, tn: 4, arg: "0:1" }); assert.equal(G.tn, 4); assert.equal(G.o[M.HARBORS[3].nb[0]], 3);
    G.o[M.HARBORS[3].nb[0]] = 0; assert.equal(M.lastTeam(G), 3); const b = M.readMap(JSON.parse(JSON.stringify(M.shared("grab", G)))); assert.deepEqual(b.o, G.o); assert.deepEqual(b.n, G.n);
    assert(M.reach(G, 3).length >= 2, "a team with no land can still attack from its harbor");
});
t("kraken: hits, shield, the ship going under, a win, and the next one", () => {
    const G = M.newState("kraken", { now: NOW, n: 10 }), p = P("kraken"), q = P("kraken"), players = { p, q }, o = { now: NOW, n: 10, players };
    assert.equal(G.mx, 140); assert.equal(M.act("kraken", G, p, "f", o).ok, 0); M.right("kraken", G, p, { plus: 10, st: 1, lv: 1, n: 10, now: NOW });
    assert.match(M.act("kraken", G, p, "r", o).why, /perfect/); assert.equal(p.gs.mv, 1); assert.equal(M.act("kraken", G, p, "f", o).v, 10); assert.equal(G.hp, 130); assert.equal(p.c, 13);
    assert.equal(M.tick("kraken", G, { now: NOW, n: 10 }), null); const nx = G.nx; M.tick("kraken", G, { now: nx, n: 10 }); assert(G.hull < 100); assert(G.nx > nx);
    G.hull = 3; G.sh = 0; G.dm = 20; const r = M.tick("kraken", G, { now: G.nx, n: 10 }); assert.match(r.feed, /went under/); assert.equal(G.hull, 100); assert.equal(G.hp, G.mx, "a sunk ship heals the Kraken all the way"); assert.equal(G.sunk, 1); assert.equal(M.crewLead(G), -1);
    G.hull = 40; p.gs.mv = 1; p.gs.pw = 1; assert.equal(M.act("kraken", G, p, "f", o).v, 5, "a badly hurt ship fires at half"); G.hull = 100;
    G.hp = 4; p.gs.mv = 1; p.gs.pw = 1; const was = q.c, k = M.act("kraken", G, p, "f", o); assert.equal(k.kill, 1); assert.equal(G.lv, 2); assert.equal(G.kd, 1); assert.equal(M.crewLead(G), 0); assert.equal(q.c, was + 10); assert(G.hp === G.mx && G.mx > 0);
});
t("kraken: a hit goes by the answers since the last one, so a class that slows down gets a gentler Kraken", () => {
    const G = M.newState("kraken", { now: NOW, n: 10 }), p = P("kraken"), hit = () => M.tick("kraken", G, { now: G.nx, n: 10 }); for (let i = 0; i < 9; i++) M.right("kraken", G, p, { plus: 10, st: 1, n: 10, now: NOW });
    hit(); assert.equal(G.rs, 0, "the count starts again after a hit"); const busy = G.dm; G.hull = 100; hit(); G.hull = 100; hit(); assert.equal(G.big, 0); assert(G.dm < busy / 2, G.dm + " after no answers, " + busy + " after nine");
});
t("reef: the first right answer buys something, shells, prices, kinds, and spending never lowers the score", () => {
    const p = P("reef"); M.right("reef", {}, p, { plus: 10 }); assert.equal(p.gs.w, 10); assert.match(M.act("reef", {}, p, "b", { arg: "1" }).why, /15 more/);
    const c = p.c; assert.equal(M.act("reef", {}, p, "b", { arg: "0" }).ok, 1); assert.equal(p.c, c); assert.equal(p.gs.w, 0); assert.equal(M.priceOf(p.gs, 0), 15);
    assert.equal(M.right("reef", {}, p, { plus: 10 }).pay, 2); p.gs.w = 1e6; [1, 2].forEach((i) => M.act("reef", {}, p, "b", { arg: i })); const r = M.act("reef", {}, p, "b", { arg: 3 }); assert.equal(r.bonus, 10); assert.equal(r.pay, Math.round(14 * 1.1));
    for (let i = 0; i < 9; i++) M.act("reef", {}, p, "b", { arg: 7 }); assert.equal(p.gs.it[7], M.COPY_MAX); assert.equal(M.act("reef", {}, p, "b", { arg: "zz" }).ok, 0);
});
t("effort: every third real try earns something in each mode; a fix after a real try pays in full", () => {
    for (const k of ["grab", "kraken", "reef", "dive"]) { const p = P(k); assert.equal(M.effort(k, {}, p), ""); assert.equal(M.effort(k, {}, p), ""); assert(M.effort(k, {}, p)); assert.equal(p.gs.ef, 3); assert((p.gs.tr || 0) + (p.gs.mv || 0) + (p.gs.w || 0) + (p.gs.air || 0) > 0); }
    const d = P("dive"); d.gs.air = 1; d.gs.ef = 2; M.effort("dive", {}, d); assert.equal(d.c, 10, "already has a tank: points instead");
    const G = M.newState("grab", { now: NOW, tn: 2 }); assert.equal(M.troopsFor(G, 0, { st: 1, fix: 1 }).n, 3); assert.equal(M.troopsFor(G, 0, { half: 1 }).n, 2);
});
t("growth: only true things, never empty", () => {
    const L = (s) => [...s].map((c) => ({ ok: c === "r" ? 1 : 0, fx: c === "f" ? 1 : 0 }));
    assert.match(M.growth(L("xxxrrr"), {})[0][1], /stronger/); assert.match(M.growth(L("rrrrr"), { best: 5 })[0][1], /every one/); assert.match(M.growth(L("xf"), {})[0][1], /fixed a miss/);
    assert.match(M.growth(L("r"), { pb: 1 })[0][1], /best game/); assert.equal(M.growth([], {}).length, 1); assert.equal(M.growth(L("x"), {}).length, 1); assert.match(M.growth(L("rr"), { ef: 2 })[0][1], /every one/); assert(!M.growth(L("rrrxxx"), {}).some((x) => /stronger/.test(x[1])));
});
t("dive: deeper, bank, a miss keeps half, air saves a dive, the bottom banks itself, time up keeps everything", () => {
    const p = P("dive"), no = () => 0.99; M.right("dive", {}, p, { rand: no }); M.right("dive", {}, p, { rand: no }); assert.equal(p.gs.h, 25); assert.equal(p.c, 0);
    assert.equal(M.act("dive", {}, p, "u", {}).v, 25); assert.equal(p.c, 25); assert.equal(M.act("dive", {}, p, "u", {}).ok, 0);
    M.right("dive", {}, p, { rand: no }); M.right("dive", {}, p, { rand: no }); assert.deepEqual(M.miss("dive", {}, p), { kept: 12, lost: 13, d: 2 }); assert.equal(p.c, 37);
    M.right("dive", {}, p, { rand: () => 0 }); assert.equal(p.gs.air, 1); assert.equal(M.miss("dive", {}, p).air, 1); assert.equal(p.gs.d, 1); p.gs.air = 0;
    let r; for (let i = 1; i < 8; i++) r = M.right("dive", {}, p, { rand: no }); assert.equal(r.bottom, 1); assert.equal(r.plus, 220); assert.equal(p.gs.d, 0);
    M.right("dive", {}, p, { rand: no }); const c = p.c; M.finish("dive", {}, { p }); assert.equal(p.c, c + 10);
});
t("every mode: a thousand random moves never lower a score or break a number", () => {
    for (const k of ["grab", "kraken", "reef", "dive"]) {
        const tn = 3, players = {}; for (let i = 0; i < 9; i++) players["p" + i] = P(k, i % tn); const G = M.newState(k, { now: NOW, n: 9, tn }); let now = NOW;
        for (let i = 0; i < 1500; i++) {
            const p = players["p" + (i % 9)], was = Object.values(players).map((x) => x.c); now += 900; M.tick(k, G, { now, n: 9 });
            if (Math.random() < 0.6) M.right(k, G, p, { plus: 10, st: i % 6, lv: 1 + (i % 3), half: i % 7 === 0, dbl: i % 11 === 0, behind: i % 5 === 0, t: p.tm, n: 9, now }); else M.miss(k, G, p);
            const cmd = { grab: "a", kraken: "fsr"[i % 3], reef: "b", dive: "u" }[k]; if (i % 2) M.act(k, G, p, cmd, { arg: k === "grab" ? Math.floor(Math.random() * 24) + ":" + (1 + (i % 9)) : i % 8, t: p.tm, tn, n: 9, now, players });
            (M.EVENTS[k] || []).forEach(([e]) => { if (i % 97 === 0) M.event(k, G, players, e); });
            Object.values(players).forEach((x, j) => { assert(x.c >= was[j]); Object.values(x.gs).flat().forEach((v) => assert(Number.isFinite(v) && v >= 0, k + JSON.stringify(x.gs))); });
        }
        if (k === "grab") G.n.forEach((v, i) => assert(Number.isInteger(v) && v >= 1 && v <= M.LAND_MAX, i + ":" + v));
        const flat = (v, inArr) => { if (Array.isArray(v)) { assert(!inArr, k + ": a list inside a list (Firestore refuses it)"); v.forEach((x) => flat(x, true)); } else if (v && typeof v === "object") Object.values(v).forEach((x) => flat(x, false)); }; flat({ G, players });
    }
});
console.log(n + " passed");
