/* The Arcade Hall's words for the places that aren't games (js/hallWords.js), and what a student's pet leads to. Run: node tools/hub/hall-words.test.mjs */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs"; import { place, brief, dues, nextUp, signOf, paintOf, guide, PLACES } from "../../js/hallWords.js";

const W = (id, more) => Object.assign({ id, t: "Quiz " + id, ty: "Quiz", due: "Due tomorrow", late: false, go: "Start", code: false }, more);
const me = (more) => Object.assign({ work: [], path: null, stats: { lv: 0, xp: 0, coins: 0, games: 0, next: null }, tokens: 0, look: "L", pet: "" }, more);
const step = { id: "S1", t: "8.3 Integer exponents", n: "Now: warm-up", why: "Your next skill to build.", go: "Start", ready: true };
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok  " + name); };

t("what is due comes before the path, and the soonest first", () => {
    const you = me({ work: [W("A"), W("B")], path: { hold: false, steps: [step] } });
    assert.deepEqual(nextUp(you), { id: "work", t: "Quiz A", when: "Due tomorrow", go: "Start", open: ["item", "A"] }); assert.equal(signOf(you), "2 to do");
});
t("game work their teacher gave comes first, with how far they are, and the assignment is still there; a pet never leads to a game that isn't in the hall", () => {
    const gw = { gs: ["pace", "chess"], t: "Writing linear functions", r: 3, n: 10, id: "chess" }, you = me({ work: [W("A")], gw }); assert.deepEqual(nextUp(you), { id: "chess", t: "Writing linear functions", when: "3 of 10 right", go: "Play", open: 0, gw: true }); assert.equal(signOf(you), "3 of 10 right"); assert.deepEqual(dues(you).map((x) => x.t), ["Writing linear functions", "Quiz A"]);
    const out = me({ work: [W("A")], gw: { ...gw, id: "" } }); assert.equal(nextUp(out).t, "Quiz A"); assert.equal(dues(out).length, 1); assert.deepEqual(dues(null), []); assert.deepEqual(dues(me()), []); assert.ok(!/"id"|demowork/.test(JSON.stringify(paintOf(you))));
});
t("nothing due: the path's next step, but only when it is ready", () => {
    const you = me({ path: { hold: false, steps: [step] } }); assert.deepEqual(nextUp(you).open, ["step", "S1"]); assert.equal(signOf(you), "Next step");
    assert.equal(nextUp(me({ path: { hold: false, steps: [{ ...step, ready: false }] } })), null); assert.equal(nextUp(me({ path: { hold: true, steps: [step] } })), null); assert.equal(nextUp(me({ path: { hold: false, steps: [] } })), null);
});
t("all caught up, and the teacher: nothing to lead to, no sign", () => { assert.equal(nextUp(me()), null); assert.equal(signOf(me()), ""); assert.equal(nextUp(null), null); assert.equal(signOf(null), ""); assert.equal(paintOf(null), null); });
t("the 3D gets no ids and no codes, two pieces of work at most, and the real count", () => {
    const p = paintOf(me({ work: [W("A"), W("B"), W("C")], path: { hold: false, steps: [step] } })); assert.equal(p.n, 3); assert.equal(p.work.length, 2);
    assert.ok(!/"id"|"code"/.test(JSON.stringify(p))); assert.deepEqual(p.path, [{ t: step.t, n: step.n }]); assert.equal(paintOf(me()).path, null);
});
t("every place has words, for a full student, an empty one and the teacher; the teacher's are never someone's", () => {
    const full = me({ work: [W("A", { late: true, code: true })], path: { hold: false, steps: [step] }, stats: { lv: 12, xp: 48350, coins: 9, games: 1, next: { t: "8.5", pct: 40 } }, tokens: 1250, pet: "pe-slime" });
    for (const id of PLACES.flatMap(([, ids]) => ids)) for (const you of [full, me(), null]) { const p = place(id, you, { open: false, kids: 0, msg: "" }); assert.ok(Array.isArray(p.go) && Array.isArray(p.facts), id); assert.ok(!/undefined|null|NaN|—/.test(JSON.stringify(p) + brief(id, you, {})), id); if (you) assert.ok(p.d && p.tag, id); }
    assert.equal(place("work", null).go.length, 0); assert.equal(brief("store", full), "You have 1,250 tokens"); assert.equal(brief("store", me({ tokens: 1 })), "You have 1 token"); assert.match(place("work", full).d, /^1 thing to do, 1 past due\. The first one needs the code from the board\.$/);
});
t("the gate: Join only while a game is open, and what went wrong is said", () => {
    assert.deepEqual(place("class", null, { open: true, t: "Fact Blitz", kids: 1 }).go, [["Join", ["join"]]]); assert.deepEqual(place("class", null, { open: true, t: "Fact Blitz", kids: 1 }).facts, [["In the lobby", "1 student"]]);
    assert.deepEqual(place("class", null, { open: false }).go, []); assert.equal(place("class", null, { open: true, busy: true }).go[0][0], "Joining\u2026"); assert.equal(place("class", null, { open: false, msg: "Your teacher closed the class game." }).d, "Your teacher closed the class game.");
});
t("a path on hold or empty says so, with no Start", () => {
    assert.match(place("path", me({ path: { hold: true, steps: [] } })).d, /on hold/); for (const p of [{ hold: true, steps: [] }, { hold: false, steps: [] }, { hold: false, steps: [{ ...step, ready: false }] }]) assert.deepEqual(place("path", me({ path: p })).go, [["Open My path", ["view", "path"]]]);
});
t("a path on hold says so on its board too, and a finished step says well done, not that it isn't ready", () => {
    assert.equal(paintOf(me({ path: { hold: true, steps: [] } })).hold, true); assert.equal(paintOf(me({ path: { hold: false, steps: [step] } })).hold, false);
    const p = place("path", me({ path: { hold: false, steps: [{ ...step, n: "Done: warm-up", ready: false, done: true }] } })); assert.equal(p.d, "Nice work. Your next step is on its way."); assert.deepEqual(p.go, [["Open My path", ["view", "path"]]]);
});
t("My stats says what opens next only when something does", () => { const s = { lv: 3, xp: 90, coins: 1, games: 2 }; assert.match(place("stats", me({ stats: { ...s, next: { t: "8.5", pct: 40 } } })).d, /opens next/); assert.ok(!/next/.test(place("stats", me({ stats: { ...s, next: null } })).d)); });
t("what they wear from the Store goes to the hall, and a crown floats as far over a hat as on their page", () => {
    const p = paintOf(me({ hd: "ex-crown", hn: "ex-balloon" })); assert.deepEqual([p.hd, p.hn], ["ex-crown", "ex-balloon"]);
    const lift = (f) => readFileSync(new URL("../../js/" + f, import.meta.url), "utf8").match(/const LIFT = [^\n]+/)[0]; assert.equal(lift("hallCrew.js"), lift("buddy3d.js"));
});
t("the ferry: how many lamps are lit and two ways to go, no claim about how a skill is going, and not running when My Path is closed", () => {
    const some = place("ferry", me({ walk: { cls: "8th", lamps: { "8.1": 2, "8.4": 1 } } })), none = place("ferry", me({ walk: { cls: "8th", lamps: {} } })), off = place("ferry", me()); assert.deepEqual(some.facts, [["Lamps lit", "3"]]); assert.deepEqual(none.facts, []); assert.deepEqual(some.go.map((g) => g[0]), ["Get on board", "See it as a list"]); assert.deepEqual(some.go[1][1], ["walk", "flat"]);
    for (const p of [some, none]) assert.ok(!/secure|developing|not yet|master|score|%/i.test(JSON.stringify(p))); assert.equal(brief("ferry", me({ walk: { cls: "8th", lamps: {} } })), "Get on board"); assert.equal(brief("ferry", me()), "Not running today"); assert.deepEqual(off.go, []); assert.match(off.d, /isn't running today/);
});
t("the lobby's three doors lead back to it, and the Arcade's front door goes outside", () => { for (const b of ["arcade", "ferry", "ward"]) assert.deepEqual(place("lob-" + b, me()).go, [["Go in", ["lobby", b]]]); assert.equal(brief("town", me()), "Step outside"); assert.equal(brief("in", me()), "Back to the games"); });
t("a pet leads; without one, the light", () => { assert.equal(guide(me({ pet: "pe-slime" })), "your pet"); assert.equal(guide(me()), "the light"); assert.equal(guide(null), "the light"); });
console.log(n + " of " + n + " pass");
