// Harbor Kickoff (js/kickRules.js, js/kickPlay.js): points only go up and can't run past what right answers allow, every list that counts games has it, and no one else's name is in it. node tools/arena/kick.test.mjs
import assert from "node:assert/strict"; import fs from "node:fs";
import * as R from "../../js/kickRules.js"; import * as K from "../../functions-hub/core.js"; import { SOLO } from "../../js/soloGames.js"; import { GAMES } from "../../js/gameWork.js"; import { CABS } from "../../js/cabCard.js"; import { SHOWS } from "../../js/cabScreens.js"; import { PITCH, ON } from "../../js/kickField.js";
let n = 0; const ok = (t) => console.log("ok " + ++n + " - " + t), read = (f) => fs.readFileSync(new URL("../../" + f, import.meta.url), "utf8");

{
    const qs = [{ q: "2+2", a: "4", c: "8.1" }], s = R.fresh(1, 3); for (const bad of [["b", 0], ["b", 6], ["b", "5"], ["b", 1.5], ["w", "walk", 0], ["w", "five", 6], ["w", "five", -1], ["c", 51], ["c", -1], ["x"], null]) assert.equal(R.apply(s, bad, qs), null, JSON.stringify(bad)); assert.equal(s.en, 0);
    for (const e of [["b", 5], ["b", 1], ["w", "five", 0], ["w", "match", 0], ["c", 4], ["c", 2]]) assert.ok(R.apply(s, e, qs)); assert.deepEqual([s.sc, s.pts, s.wins, s.lv, s.best, s.en], [16, 6, 2, 1, 4, 6]); for (let i = 0; i < 20; i++) R.apply(s, ["w", "pens", s.lv], qs); assert.equal(s.lv, R.RIVALS.length - 1);
    const t = R.fresh(1, 3); assert.ok(R.catchUp(t, R.pack(0, [["b", 5], ["a", 0, "4"], ["a", 0, "3"]]), qs)); assert.deepEqual([t.sc, t.r, t.n], [5, 1, 2]);
}
ok("points only go up, a win moves you to the next club, nothing made up is taken, and the teacher's side counts the same list the same way");
{
    const S = K.SOLO.kick; assert.deepEqual(S, { max: 20000, run: 4 * 60e3, per: 12, free: 12 }); assert.ok(R.CAP === S.per && R.CAP === S.free); assert.deepEqual(R.PTS, { goal: 5, shot: 1, win: 1, save: 1 });
    let r = 12345; const rnd = () => ((r = (Math.imul(r, 1103515245) + 12345) >>> 0) / 4294967296);
    for (let game = 0; game < 400; game++) {
        const kept = {}, q = []; let total = 0, since = 0;
        for (let i = 0; i < 120; i++) { const p = R.purse(kept), x = rnd(); if (x < 0.12) { const right = rnd() < 0.5; q.push(right ? 1 : 0); if (right) { p.right(); since = 0; } } else { const k = Object.keys(R.PTS)[Math.floor(rnd() * 4)], g = p.take(R.PTS[k]); assert.ok(g >= 0 && g <= R.PTS[k]); total += g; since += g; assert.ok(since <= R.CAP, "between two right answers"); } }
        assert.ok(total <= K.soloCap("kick", q), total + " over " + K.soloCap("kick", q));
    }
    assert.equal(R.purse({ left: 99 }).left(), 12); assert.equal(R.purse({ left: -1 }).left(), 12); const o = {}; R.purse(o).take(12); assert.equal(R.purse(o).take(5), 0, "reopening the page doesn't fill it");
}
ok("a right answer is never worth more than 12 points, misses open nothing new, and the server's cap is never passed");
{
    assert.equal(R.RIVALS.length, 6); assert.ok(R.RIVALS.every((v, i) => v.nm && v.short && v.say && v.skill > 0 && v.skill < 1 && (!i || v.skill > R.RIVALS[i - 1].skill) && v.names.length === 5 && /^#[0-9A-F]{6}$/i.test(v.home) && /^#[0-9A-F]{6}$/i.test(v.away))); assert.equal(R.MATES.length, 10);
    for (let i = 0; i < 6; i++) { const [a, b] = R.kitsFor(i); assert.ok(!R.clash(a, b), R.RIVALS[i].nm + " can't be told apart"); for (const [way, k] of [["five", 5], ["match", 11], ["pens", 2]]) { const t = R.teamsFor(way, i, { nm: "Avery", lk: "me" }, () => ""); assert.deepEqual(t.map((l) => l.length), [k, k], way); assert.equal(t[0][0].nm, "Avery"); assert.equal(t[0][0].lk, "me"); assert.equal(t[0][k - 1].nm, R.MATES[9]); assert.equal(t[1][k - 1].nm, R.RIVALS[i].names[4]); for (const l of t) { assert.equal(new Set(l.map((m) => m.nm)).size, k, "no name twice"); assert.equal(l[k - 1].no, 1); assert.ok(l.every((m) => m.skill >= 0 && m.skill <= 1)); } } assert.deepEqual(R.teamsFor("walk", i, { nm: "Avery" }, () => "").map((l) => l.length), [4, 1]); }
}
ok("six made-up clubs from friendly to very good, shirts that can be told apart, and the right number on each pitch");
{
    const g = SOLO.kick; assert.ok(K.isSolo("kick") && K.ARCADE.games.includes("kick") && K.LOGGED.includes("kick") && K.PARK.includes("kick")); assert.ok(g.park && g.t === "Harbor Kickoff" && K.SOLO.kick.run === g.secs * 1000); assert.equal(GAMES.kick.t, g.t); assert.ok(GAMES.kick.any); assert.ok(CABS.kick && typeof SHOWS.kick === "function"); assert.match(read("solo.html"), /css\/kick\.css/); assert.match(read("css/crest.css"), /\.is-kick\b/); assert.equal(PITCH[ON.five].side, 5);
    const { R: rr } = await g.load(); assert.equal(typeof rr.apply, "function"); assert.deepEqual(g.row({ no: 1, nm: "A", lk: "", v: 2, h: 0, l: 0, en: 3 }), [1, "A", "", 2, 0, 0, 3]);
}
ok("every list that counts games has Harbor Kickoff, and the park's switch closes it");
{
    const P = await import("../../js/kickPlay.js"); assert.deepEqual(P.WAYS.map((w) => w.k), ["five", "match", "pens"]); assert.ok(P.WAYS.every((w) => R.WAYS.includes(w.k))); assert.equal(P.PADS.length, 5); assert.deepEqual(P.PADS.map((d) => d.k).sort(), ["lob", "pass", "shoot", "skill", "thru"]);
    assert.equal(P.chip(() => null), ""); const gl = (who) => () => ({ getExtension: () => null, getParameter: () => who, RENDERER: 1 }); assert.equal(P.chip(gl("Google SwiftShader")), "soft"); assert.equal(P.chip(gl("Intel UHD")), "chip");
    assert.equal(P.cardTitle("corner", 0, "five"), "Corner coming up"); assert.equal(P.cardTitle("goal", 1, "five"), "Goal! Kickoff"); assert.equal(P.cardTitle("half", 0, "match"), "Half time"); assert.equal(P.cardTitle("break", 0, "five"), "Water break");
    const w = (o, ask) => P.offWords({ team: 0, p: { nm: "Mako" }, by: { nm: "Dune" }, mine: true, kind: "pass", ...o }, ask); assert.deepEqual(w({}), ["Offside", "Mako was past the defense when you passed."]); assert.deepEqual(w({ kind: "shot" })[1], "Mako was past the defense when you shot."); assert.equal(w({ mine: false, kind: "head" })[1], "Mako was past the defense when Dune headed it."); assert.deepEqual(w({ team: 1, mine: false }), ["Offside! Your free kick", "Mako was past your defense when they passed."]); assert.equal(w({ team: 1, mine: false }, true)[0], "Offside!");
}
ok("three ways to play, five buttons, and it asks the browser what it can draw");
{
    const mine = fs.readdirSync(new URL("../../js/", import.meta.url)).filter((f) => /^kick/.test(f) && !/data/.test(f)).map((f) => "js/" + f).concat("css/kick.css");
    for (const f of mine) {
        const s = read(f), said = s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/ .*$/gm, "");
        assert.ok(!/\bFIFA\b|\bEA\b|\bUEFA\b|\bMLS\b|2K|MyPark|Rocket League|Premier League|La Liga|Serie A|Bundesliga|Champions League|World Cup|\bNike\b|\bAdidas\b|\bPuma\b|Messi|Ronaldo|Mbapp|Neymar|Haaland|\bPele\b|Arsenal|Chelsea|Liverpool|Barcelona|Real Madrid|Juventus|Bayern|Calera|Shelby|Alabama|Steers|Eddie/i.test(said), f); assert.ok(!/[\u{1F300}-\u{1FAFF}]/u.test(s), f);
    }
    for (const f of ["js/kickPlay.js", "js/kickRules.js"]) assert.ok(!read(f).replace(/\/\*[\s\S]*?\*\//g, "").includes("\u2014"), "no long dashes in " + f);
}
ok("no other game, league, club, brand or real player, no school's name, and no emoji");
