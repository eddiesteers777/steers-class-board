// Fact Blitz memory (js/factMemory.js, Dec 8 2026). Run: node tools/fluency/memory.test.mjs
import * as M from "../../js/factMemory.js";
import * as F from "../../js/factCore.js";
let fails = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { fails++; console.log("FAIL", msg); } };
const MIN = 60e3, DAY = 864e5, t0 = Date.UTC(2026, 11, 7, 15, 0, 0);
const it = (f, ok, ms) => ({ f, ok, ms, y: "" });

// grades: missed -> Again, slow -> Hard, quick -> Easy, else Good; the worst try of a fact counts
const g = M.gradesOf([it("7x8", false, 2000), it("6x6", true, 5000), it("2x3", true, 900), it("4x5", true, 2500), it("9x9", true, 900), it("9x9", false, 3000)]);
ok(g["7x8"] === 1 && g["6x6"] === 2 && g["2x3"] === 4 && g["4x5"] === 3 && g["9x9"] === 1, "grades " + JSON.stringify(g));

// a missed fact is due again within minutes; a quick one is days away; the gap grows each time it's known
let mem = M.review({}, [it("7x8", false, 2000), it("2x3", true, 900)], t0);
ok(mem["7x8"].d - t0 <= 10 * MIN, "missed fact back within 10 min: " + (mem["7x8"].d - t0) / MIN + " min");
ok(mem["2x3"].d - t0 >= DAY, "quick fact at least a day away: " + (mem["2x3"].d - t0) / DAY + " d");
let m2 = mem, at = t0, gaps = [];
for (let k = 0; k < 4; k++) { at = m2["2x3"].d; m2 = M.review(m2, [it("2x3", true, 1200)], at); gaps.push(m2["2x3"].d - at); }
ok(gaps.every((x, i) => !i || x > gaps[i - 1]), "gaps grow: " + gaps.map((x) => Math.round(x / DAY)).join(", ") + " days");
// a forgotten fact (missed after being known) comes back soon and counts a lapse
const m3 = M.review(m2, [it("2x3", false, 3000)], at + 30 * DAY);
ok(m3["2x3"].d - (at + 30 * DAY) <= 10 * MIN && m3["2x3"].l === 1, "lapse: back soon, lapses 1");

// due facts: only this set's, most overdue first
const due = M.dueFacts(mem, "mul", 12, t0 + 20 * MIN);
ok(due.length === 1 && due[0] === "7x8", "due at +20 min: " + due);
ok(M.dueFacts(mem, "div", 12, t0 + 20 * MIN).length === 0, "other set has none due");

// the deck leads with the due facts, keeps bringing them back about one in three, never twice in a row, same length
const dk = F.deck("mul", 12, 42, 200), dk2 = M.withMemory(dk, mem, "mul", 12, 42, t0 + 20 * MIN);
ok(dk2.length === dk.length && dk2[0] === "7x8", "deck leads with the due fact");
const share = dk2.filter((f) => f === "7x8").length / dk2.length;
ok(share > 0.2 && share < 0.45, "due fact share " + share.toFixed(2));
ok(dk2.every((f, i) => !i || f !== dk2[i - 1]), "never the same fact twice in a row");
ok(dk2.every((f) => F.answerOf(f) != null), "every card a real fact");
ok(M.withMemory(dk, {}, "mul", 12, 42, t0) === dk, "no memory: deck unchanged");

// the old tough list carries over as facts due now
const seeded = M.fromTough({ "7x8": 6, "8x7": 3 }, t0);
ok(M.dueFacts(seeded, "mul", 12, t0).length === 2, "tough list -> 2 due facts");

// size cap keeps the soonest-due cards
const big = {}; F.factsOf("ias", 12).forEach((f, i) => { big[f] = { d: t0 + i * MIN, s: 1, df: 5, sd: 0, ls: 0, r: 1, l: 0, st: 2, lr: t0 }; });
const cut = M.trim(big);
ok(Object.keys(cut).length === M.MAX_CARDS && cut[F.factsOf("ias", 12)[0]], "trim to " + M.MAX_CARDS + ", soonest kept");
// stored cards stay small
ok(JSON.stringify(mem).length / Object.keys(mem).length < 140, "card size " + Math.round(JSON.stringify(mem).length / Object.keys(mem).length) + " bytes");

console.log(fails ? fails + " of " + n + " failed" : "all " + n + " memory checks passed");
process.exit(fails ? 1 : 0);
