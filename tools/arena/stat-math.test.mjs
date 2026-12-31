// Math made from the student's own game (js/statMath.js), over whole made-up games of both sports. A second reader works every answer out again from the words of the question alone. node tools/arena/stat-math.test.mjs [games a way] [--show: an example of each kind]
// PART=hoops, PART=kick or PART=rest runs one part, so the three can run side by side; FROM=N starts the made-up games at another number.
import assert from "node:assert/strict"; import fs from "node:fs"; import * as M from "../../js/statMath.js"; import * as H from "../../js/hoopsRules.js"; import * as K from "../../js/kickRules.js"; import { makeGame as hoops, MODES } from "../../js/hoopsCore.js"; import { makeGame as kick } from "../../js/kickCore.js"; import { nowQ } from "../../js/wickCore.js";
let n = 0; const ok = (t) => console.log("ok " + ++n + " - " + t), GAMES = +process.argv[2] || 24, FROM = +process.env.FROM || 0, PART = process.env.PART || "", on = (p) => !PART || PART === p, all8 = M.planFor({ now: Object.values(M.KINDS).map((x) => x.on), old: [] });
/* ---------- the second reader: only the text, its own way of working ---------- */
const nums = (t) => (t.match(/\d+(?:\.\d+)?/g) || []).map(Number), to = (v, p) => (Math.floor(v * 10 ** p + 0.5 + 1e-7) / 10 ** p).toFixed(p), close = (a, b) => Math.abs(a - b) < 1e-9, val = (s) => { const f = /^\{?(\d+)\/(\d+)\}?$/.exec(s); return f ? f[1] / f[2] : parseFloat(s); };
function solve(q) {
    const at = q.q.indexOf("[[table"), text = at < 0 ? q.q : q.q.slice(0, at), T = at < 0 ? null : JSON.parse(q.q.slice(at + 8, -2)), [a, b] = nums(text.replace(/ (first|all) /g, " ")), last = nums(text.replace(/\d+%/, "")).pop();
    const pc = (k, n) => { const v = (100 * k) / n; return / whole percent/.test(text) ? Math.floor(v + 0.5 + 1e-9) : v; };
    if (q.k === "table") { const s = /What percent[^?]*\?/.exec(text)[0], row = T.rows.find((r) => new RegExp("(^|\\b)" + (r[0] === "You" ? "your shots|your kicks" : r[0]).toLowerCase()).test(s.toLowerCase())); assert.ok(row, "which row: " + q.q); return pc(row[1], row[1] + row[2]); }
    const pts = /^You(r team)? ha(ve|s) \d+ (points?|goals?) and .* has \d+\./.test(text), whole = pts ? a + b : a, part = pts ? a : b;
    if (q.k === "pct") return pc(part, whole); if (q.k === "miss") return pc(whole - part, whole); if (q.k === "ratio") return pts ? a / b : part / (whole - part); if (q.k === "chance") return part / whole;
    if (q.k === "scale") return /minutes/.test(text) ? (a * last) / b : /scored \d+ points/.test(text) ? (b * last) / a : (part * last) / whole;
    if (q.k === "rate") { const v = /minutes/.test(text) ? a / b : b / a; return /nearest tenth/.test(text) ? Math.floor(v * 10 + 0.5 + 1e-9) / 10 : v; } if (q.k === "prop") return /minutes/.test(text) ? a / b : b / a;
    if (q.k === "more") { const p = +/exactly (\d+)%/.exec(text)[1]; for (let x = 1; x < 60; x++) if (close((100 * (part + x)) / (whole + x), p)) return x; return -1; }
    if (q.k === "win") { let have = a, x = 0; while (have < b) { have += last; x++; } return x; }
    if (q.k === "line") return [/completes (\d+) more|make (\d+) on|worth (\d+)/.exec(text).slice(1).find(Boolean) | 0, a]; if (q.k === "rule") { const [, m, c] = /y = (\d+)x \+ (\d+)/.exec(text); return m * last + +c; } throw new Error(q.k);
}
const seen = {}, eg = {}, ends = {}; let asked = 0, none = 0;
function check(N, q, where) {
    asked++; (seen[where] ||= {})[q.k] = (seen[where][q.k] || 0) + 1; const want = solve(q), tag = where + " " + JSON.stringify(q);
    for (const t of [q.q, q.a, q.why, ...(q.ch || [])]) assert.ok(typeof t === "string" && t && !/NaN|undefined|Infinity|null|\b0\.0+\b/.test(t.replace(/\[\[.*/, "")), tag); assert.deepEqual(JSON.parse(JSON.stringify(q)), q, "plain data: " + tag);
    if (/^(You took|You have \d+ points and|Your team (took|tried|completed|has \d+ (points|goals?) and))/.test(q.q)) { const on = (q.tiles || N.tiles).flatMap((t) => nums(String(t[1]))); if (q.k !== "win") for (const v of nums(/^[^.]*\./.exec(q.q)[0])) assert.ok(on.includes(v), v + " is not on the stat board: " + tag); }
    if (q.ch) { assert.equal(q.ch.length, 4); assert.equal(new Set(q.ch).size, 4, tag); assert.equal(q.ch.filter((c) => c === q.a).length, 1); assert.equal(q.ch.filter((c) => M.right(q, c)).length, 1); const m = /^y = ([\d.]+)x(?: \+ (\d+))?$/.exec(q.a); if (q.k === "prop") assert.ok(close(+m[1], want) && !m[2], tag); else assert.deepEqual([+m[1], +m[2]], want, tag); return; }
    const a = q.chk.t === "ratio" ? (([x, , y]) => x / y)(q.a.split(" ")) : val(q.a); assert.ok(close(a, want), want + " is not the key: " + tag); const R = (t) => M.right(q, t), no = (t) => assert.ok(!R(t), t + " should not be right: " + tag), yes = (t) => assert.ok(R(t), t + " should be right: " + tag), hint = (t) => { no(t); assert.ok(M.nudge(q, t), t + " should get a word: " + tag); };
    yes(q.a.replace(/[{}]/g, "")); assert.equal(M.nudge(q, q.a.replace(/[{}]/g, "")), "");
    if (q.chk.t === "pct") { const { n: x, d } = q.chk, v = x / d; yes(q.a.replace("%", "")); yes(q.a.replace("%", " percent")); no(String(Math.round(v) + 1)); no(String(100 - Math.round(v)) === String(Math.round(v)) ? "0" : String(100 - Math.round(v))); hint(String(+to(v / 100, 3))); hint(x / 100 + "/" + d); if (q.chk.p === 0) { yes(to(v, 2) + "%"); no((Math.floor(v * 100 - 1) / 100).toFixed(2)); } else if (v % 1) hint(String(Math.round(v))); }
    if (q.chk.t === "ratio") { const [x, , y] = q.a.split(" "); yes(x + ":" + y); yes(x + "/" + y); yes(x + " : " + y); if (x !== y) no(y + ":" + x); if (q.chk.s) hint(q.chk.a + ":" + q.chk.b); else yes(2 * x + ":" + 2 * y); hint("many"); no(x + ":" + (+x + +y)); }
    if (q.chk.t === "prob") { const { n: x, d } = q.chk; yes(x + "/" + d); yes(2 * x + "/" + 2 * d); yes(x + " out of " + d); yes(to(x / d, 3)); yes(to((100 * x) / d, 1) + "%"); if (2 * x !== d) no(d - x + "/" + d); no(x + "/" + (d + 1)); no(d + "/" + x); hint("often"); }
    if (q.chk.t === "num") { const { n: x, d } = q.chk, v = x / d; no(String(v + 1)); no("0"); if (q.chk.p < 0) yes(String(+v.toFixed(2))); else { yes(to(v, 3)); if (+to(v, 1) !== Math.round(v)) hint(String(Math.round(v))); } if (q.chk.div && x % d) hint(x + "/" + d); if (q.chk.up) { hint(to(q.chk.up[0] / q.chk.up[1], 1)); no(String(want - 1)); } hint("lots"); }
}
function stop(N, where) { let any = 0; for (let s = 0; s < 3; s++) for (const q of M.every(N, all8, s * 7919 + 13)) { check(N, q, where); any = 1; const k = where + " " + q.k; if (!eg[k] || q.q.length < eg[k].q.length) eg[k] = q; } if (!any) none++; const p = N.shares || []; for (const s of p) assert.ok(s.k <= s.n || s.n === 0, where + ": more good ones than tries " + JSON.stringify([s.n, s.k])); return any; }

/* ---------- basketball, whole games ---------- */
if (on("hoops")) {
    let games = 0, stops = 0, outs = 0, qs = 0;
    for (const way of ["one", "two", "full"]) for (let g0 = 0; g0 < GAMES; g0++) {
        const k = MODES[way].n, a = 0.25 + ((g0 * 7) % 10) / 14, b = 0.22 + ((g0 * 3) % 10) / 13, g = hoops({ mode: way, seed: (g0 + FROM) * 31 + 5, teams: [Array.from({ length: k }, (_, i) => ({ nm: "A" + i, skill: a })), Array.from({ length: k }, (_, i) => ({ nm: i ? "C" + i : "Pebble", skill: b }))] }), me = g.players[0]; g.auto = true; g.me = null; g.check(0); let t = 0, turn = 0, i = 0; const box = { n: 0, k: 0, t3: 0, m3: 0, pts: 0, last: null }; games++;
        while (g.state !== "over" && t < 900) {
            g.step(1 / 30, { x: 0, z: 0 }); t += 1 / 30;
            for (const e of g.take()) {
                if (e.k === "score" && e.p === me) { box.k++; if (e.three) box.m3++; box.pts += e.n; }
                if (e.k === "next" && g.state !== "over") { stops++; qs++; assert.deepEqual([me.made, me.made3, me.pts], [box.k, box.m3, box.pts], "the box score is what happened"); assert.ok(me.took >= me.made && me.took3 >= me.made3 && me.took >= me.took3); assert.equal(me.pts, 2 * (me.made - me.made3) + 3 * me.made3); const N = H.numbers(g, way); stop(N, "hoops " + way); if (H.timeOut(way, g.score, i, 0)) { const q = M.make(N, all8, g0); if (q) { i++; outs++; } } turn = 1 - turn; g.check(turn); }
            }
        }
        (ends[way] ||= []).push(i);
    }
    for (let g0 = 0; g0 < GAMES; g0++) { const g = hoops({ mode: "racks", seed: g0 + FROM + 3, teams: [[{ nm: "A" }], []] }), off = (g0 % 6) * 0.03; for (let i = 0; i < 5; i++) { if (i) { const N = H.numbers(g, "racks", 5 - i); assert.equal(g.players[0].took, 5 * i); stop(N, "hoops racks"); } g.rack(i, i % 2 === 0); let t = 0, end = false; while (!end && t < 60) { const p = g.players[0], m = g.meter; g.step(1 / 60, { x: 0, z: 0, shoot: !!(p.ball && (!p.act || !p.act.gone) && !(m && m.t >= m.best + off)) && t > 0.3 }); t += 1 / 60; end = g.take().some((e) => e.k === "rackdone"); } } games++; }
    console.log("   " + games + " games, " + stops + " stops; time outs a game: " + Object.entries(ends).map(([w, l]) => w + " " + (l.reduce((a, b) => a + b, 0) / l.length).toFixed(2) + " (none in " + l.filter((x) => !x).length + " of " + l.length + ")").join(", ")); void outs; void qs;
    ok("basketball: the numbers are the box score of what happened, and every question and answer holds up in every way to play"); }

/* ---------- soccer, whole matches ---------- */
if (on("kick")) {
    let games = 0, goals = 0; const tot = {};
    for (const way of ["five", "match"]) for (let g0 = 0; g0 < Math.ceil(GAMES / (way === "match" ? 3 : 1)); g0++) {
        const riv = g0 % 6, g = kick({ mode: way, seed: (g0 + FROM) * 17 + 3, auto: true, secs: way === "five" ? 120 : 180, teams: K.teamsFor(way, riv, { nm: "Avery", lk: "" }, () => "") }); let t = 0, i = 0, at = 0, prev = -1; games++; const seenEv = { pass: 0, shot: 0, on: 0, goal: 0 };
        while (g.state !== "over" && t < 900) {
            g.step(1 / 30, {}); t += 1 / 30; for (const e of g.take()) { if ((e.k === "pass" || e.k === "lob") && e.p.team === 0) seenEv.pass++; if (e.k === "shot" && e.p.team === 0) seenEv.shot++; if (e.k === "goal" && e.team === 0) { goals++; } }
            if (g.state === "set" && g.t !== prev && (g.why === "half" || Math.floor(t * 30) % 90 === 0)) { prev = g.t; const S = g.stat; for (const w of [0, 1]) assert.ok(S.ok[w] <= S.pass[w] && S.on[w] <= S.shots[w], JSON.stringify(S)); assert.equal(S.pass[0], seenEv.pass, "every pass counted is one that was kicked"); assert.ok(S.shots[0] >= seenEv.shot); const N = K.numbers(g, way, K.RIVALS[riv].short); stop(N, "kick " + way + (g.why === "half" ? " half" : "")); if (K.statTime(g, way, i, at, false)) { if (M.make(N, all8, g0)) { i++; at = g.t; } } }
        }
        (tot[way] ||= []).push(i);
    }
    for (let g0 = 0; g0 < GAMES; g0++) { const g = kick({ mode: "pens", seed: g0 + FROM + 9, auto: true, teams: K.teamsFor("pens", g0 % 6, { nm: "Avery", lk: "" }, () => "") }); let t = 0, m = 0; while (g.state !== "over" && t < 200) { g.step(1 / 30, {}); t += 1 / 30; const k = g.pens.shots[0].length + g.pens.shots[1].length; if (k !== m) { m = k; stop(K.numbers(g, "pens", K.RIVALS[g0 % 6].short), "kick pens"); } } games++; }
    console.log("   " + games + " matches; one made from the game: " + Object.entries(tot).map(([w, l]) => w + " " + (l.reduce((a, b) => a + b, 0) / l.length).toFixed(2) + " a match").join(", "));
    ok("soccer: a pass is one that was kicked, no more are complete or on goal than were tried, and every question and answer holds up"); }
console.log("   " + asked + " questions checked. " + Object.entries(seen).map(([w, x]) => w + ": " + Object.keys(x).length + " kinds").join(", ")); if (!PART) { for (const k of Object.keys(M.KINDS)) assert.ok(Object.values(seen).some((x) => x[k]), "never came up: " + k); ok("every one of the " + Object.keys(M.KINDS).length + " kinds comes up"); }

if (on("rest")) {
/* ---------- too little to ask about, and bad numbers ---------- */
{ const g = hoops({ mode: "one", seed: 1, teams: [[{ nm: "A" }], [{ nm: "B" }]] }), P = M.planFor({ now: ["7.3"], old: ["7.1"] }); for (let s = 0; s < 200; s++) assert.equal(M.make(H.numbers(g, "one"), P, s), null); const k = kick({ mode: "five", seed: 1, teams: K.teamsFor("five", 0, { nm: "A" }, () => "") }); for (let s = 0; s < 200; s++) assert.equal(M.make(K.numbers(k, "five", "Rovers"), all8, s), null); assert.equal(M.make(null, P, 1), null); assert.equal(M.make({}, all8, 1), null);
  let c = 0; for (let t = 0; t <= 14; t++) for (let m = 0; m <= t; m++) for (let t3 = 0; t3 <= t; t3++) for (let m3 = Math.max(0, m - (t - t3)); m3 <= Math.min(m, t3); m3++) for (const o of [0, 3, 8]) { const x = { players: [{ team: 0, nm: "A", took: t, made: m, took3: t3, made3: m3, pts: 2 * (m - m3) + 3 * m3 }, { team: 1, nm: "Gale", took: o, made: o >> 1, took3: 0, made3: 0, pts: 2 * (o >> 1) }], to: 11 }; x.score = [Math.min(10, x.players[0].pts), Math.min(10, x.players[1].pts)]; x.players[0].pts = x.score[0]; stop(H.numbers(x, "one"), "any box score"); c++; } console.log("   every box score up to 14 shots: " + c); } ok("nothing yet, nothing asked; and every box score a short game can have gives right answers, never a division by nothing");

/* ---------- who gets one ---------- */
{
    const kinds = (o) => { const p = M.planFor(o); return p ? p.kinds.map((x) => x.k + ">" + x.std) : null; };
    assert.equal(kinds({ now: ["7.3"], old: [], sets: [{ q: "Capital of France?", a: "Paris" }] }), null); assert.equal(kinds({ now: [], old: [] }), null); assert.equal(kinds({ now: ["SS.7.C.1", "ELA 8.2"], old: ["Sci 4"] }), null); assert.equal(kinds({ now: ["5.3", "6.1"], old: [], work: true }).join(), "ratio>6.1");
    assert.equal(kinds({ now: ["8.28"], old: [], work: true }), null); assert.equal(kinds({ now: ["7.3"], old: [], work: true }).join(), "more>7.3"); const g7 = kinds({ now: ["7.4"], old: ["7.3"] }); assert.ok(g7.includes("more>7.3") && g7.includes("pct>Game stats") && !g7.some((x) => /^(chance|prop|win|line|rule|table)>/.test(x))); const g8 = kinds({ now: ["8.16"], old: [] }); assert.ok(g8.includes("line>8.16") && g8.includes("chance>Game stats") && !g8.some((x) => /^(rule|table)>/.test(x)));
    assert.ok(kinds({ now: ["Alg I.9"], old: [] }).includes("table>Game stats")); assert.ok(kinds({ now: ["7.10", "7.20"], old: [] }).every((x) => /Game stats$/.test(x)), "7.20 is not 7.2");
    const { okStd, cleanClimbLog } = await import("../../js/climbCore.js"), S = await import("../../functions-hub/core.js"); assert.ok(okStd(M.OWN) && S.okStd(M.OWN)); assert.deepEqual(S.cleanClimbLog([[M.OWN, 2, 1], ["7.3", 3, 0]]), cleanClimbLog([[M.OWN, 2, 1], ["7.3", 3, 0]])); const r = S.cleanRuns([{ g: "hoops", st: 1, bt: 5, q: [[M.OWN, 2, 1], ["8.16", 2, 1]] }]), out = S.arcadeApply({}, r, "2026-12-26", "abc12345"); assert.equal(out.xp, 10); assert.equal(out.kid.cl[M.OWN].r, 1); assert.equal(out.kid.cl["8.16"].r, 1);
    const cv = fs.readFileSync(new URL("../../js/climbView.js", import.meta.url), "utf8"); assert.ok(cv.includes('"' + M.OWN + '"'));
} ok("a teacher's own set and other subjects never get one, game work only on its own standard, nothing above the class that isn't marked; XP as usual, and review goes on no standard");
{ const cnt = {}, P = M.planFor({ now: ["7.2", "7.3"], old: ["7.9", "7.14"] }), g = { players: [{ team: 0, nm: "A", took: 8, made: 3, took3: 3, made3: 1, pts: 7 }, { team: 1, nm: "Gale", took: 6, made: 3, took3: 0, made3: 0, pts: 6 }], score: [7, 6], to: 11 }; let last = [], rep = 0; for (let s = 0; s < 600; s++) { const q = M.make(H.numbers(g, "one"), P, s * 99991, last); if (last[0] === q.k) rep++; last = [q.k, ...last.filter((k) => k !== q.k)].slice(0, 5); cnt[q.k] = (cnt[q.k] || 0) + 1; } console.log("   600 in a row, the same numbers: " + JSON.stringify(cnt)); assert.equal(rep, 0); assert.ok(Object.keys(cnt).length >= 6); } ok("the kinds take turns, never the same one twice in a row");
for (const R of [H, K]) { const s = R.fresh(5, 3), was = nowQ(s); assert.equal(R.apply(s, ["m", 2], []), null); assert.ok(R.apply(s, ["m", 1], []).ok); assert.ok(R.apply(s, ["m", 1], []).ok); assert.equal(s.st, 2); assert.equal(R.apply(s, ["m", 0], []).ok, false); assert.deepEqual([s.en, s.n, s.r, s.st, s.sc, s.ms.length], [3, 3, 2, 0, 0, 0]); assert.equal(nowQ(s), was); } ok("the class question that was next is still next, and a miss takes nothing away");
{ const said = fs.readFileSync(new URL("../../js/statMath.js", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\/\/ .*$/gm, ""); assert.ok(!/Calera|Shelby|Alabama|Steers|Eddie/i.test(said)); for (const q of Object.values(eg)) assert.ok(!/\b[678]\.\d/.test(q.q.replace(/\[\[.*/, "")) && !/—/.test(q.q + q.why)); } ok("no school, no state, no standard's number and no long dash in what a student reads");
}
if (process.argv.includes("--show")) for (const [k, q] of Object.entries(eg)) console.log(k + "\n     " + q.q + "\n     => " + q.a + (q.ch ? "   [" + q.ch.join(" | ") + "]" : "") + "\n     " + q.why);
console.log("# all " + n + " pass");
