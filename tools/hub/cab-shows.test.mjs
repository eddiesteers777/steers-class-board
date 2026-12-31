// tools/hub/cab-shows.test.mjs : every fact, equation and slip on the Arcade machines' screens is true, and every card has its machine.
//   node tools/hub/cab-shows.test.mjs
import assert from "node:assert/strict"; import fs from "node:fs"; import test from "node:test";
import { ASKED, SHOWS } from "../../js/cabScreens.js"; import { CABS } from "../../js/cabCard.js"; import { MAKERS, canSay } from "../../js/hallScreens.js"; import { STOPS, isCab, layout } from "../../js/hallStops.js";

/** What a line comes to when x is n: "3(x+4)", "20% OF 45" and the rest, by arithmetic and nothing else. */
const val = (t, n = NaN) => { const js = t.replace(/(\d+)% OF (\d+)/g, "($1/100*$2)").replace(/(\d)\(/g, "$1*(").replace(/(\d)x/g, "$1*x").replace(/x/g, "(" + n + ")"); assert.match(js, /^[\d+\-*/(). NaN]+$/, t); return Function("return (" + js.replace(/--/g, "- -") + ")")(); };
const near = (a, b) => Math.abs(a - b) < 1e-9, holds = (eq, n) => { const [l, r] = eq.split("="); return near(val(l, n), val(r, n)); };
/** The x that makes a line with one x-term true. */
const solve = (eq) => { const [l, r] = eq.split("="), f = (n) => val(l, n) - val(r, n), b = f(0), a = f(1) - b; assert.notEqual(a, 0, eq); return -b / a; };

test("The Climb asks true facts, and its miss shows the right way", () => {
    for (const s of ASKED.climb) {
        const right = s.fix || s.a; if (s.pre === "x=") assert.ok(holds(s.q, +right), s.q); else assert.ok(near(val(s.q), +right), s.q + " = " + right);
        if (s.fix) { assert.ok(!near(val(s.q), +s.a), "the wrong one is wrong"); assert.ok(near(val(s.how[1]), +s.fix), "the way it shows gets there"); }
    }
    assert.equal(ASKED.climb.filter((s) => s.fix).length, 1);
});
test("Signal Finder's signals are where the answer is", () => { for (const [q, from, at] of ASKED.signal) { assert.ok(near(val(q), at), q + " = " + at); assert.equal(from, parseInt(q, 10), "the drone waits on the first number"); assert.ok(at >= -20 && at <= 20); } });
test("Spot the Slip marks the first line that is wrong, and its fix is right", () => {
    for (const { l, bad, fix } of ASKED.slip) {
        const eq = l[0].includes("="), good = eq ? solve(l[0]) : val(l[0]), ok = (t) => (eq ? holds(t, good) : near(val(t), good));
        l.forEach((t, i) => { if (i < bad) assert.ok(ok(t), "still right: " + t); }); assert.ok(!ok(l[bad]), "the slip: " + l[bad]); assert.ok(ok(fix), "the fix: " + fix);
    }
});
test("Crow's Nest's answers are right", () => { const val = { "7*(-6)": -42, "-8+3": -5, "30% OF 50": 15, "4x=36": 9 }; ASKED.mast.forEach((s) => assert.equal(+s.a, val[s.q], s.q)); });
test("Cloudstead's answers are right", () => { const val = { "3x=27": 9, "-4*6": -24, "25% OF 80": 20, "x-7=5": 12 }; ASKED.stead.forEach((s) => assert.equal(+s.a, val[s.q], s.q)); });
test("Harbor Glass's answers are right", () => { const val = { "6*7": 42, "x+9=4": -5, "3/4 OF 20": 15, "-9-(-2)": -7 }; ASKED.glass.forEach((s) => assert.equal(+s.a, val[s.q], s.q)); });
test("Harbor Hoops', Harbor Kickoff's and Harbor Gridiron's answers are right", () => { for (const id of ["hoops", "kick", "snap"]) { assert.equal(ASKED[id].length, 4); for (const { q, pre, a } of ASKED[id]) { if (pre === "x=") assert.ok(holds(q, +a), q); else assert.ok(near(val(q.replace("*(", "*(0+")), +a), q); assert.ok(canSay(q + pre + a), q); } } });
test("Shot Range's shots are right triangles", () => { assert.equal(ASKED.hoop.length, 4); for (const { a, b, c } of ASKED.hoop) assert.equal(a * a + b * b, c * c, [a, b, c].join()); });
test("Set the Play's runners land where the move says", () => {
    const move = { "FLIP Y-AXIS": ([x, y]) => [-x, y], "TURN 180": ([x, y]) => [-x, -y], "SLIDE -4,+1": ([x, y]) => [x - 4, y + 1], "GROW *2": ([x, y]) => [2 * x, 2 * y] }; assert.equal(ASKED.field.length, 4); for (const s of ASKED.field) { const f = move[s.q.join(" ")]; assert.ok(f, s.q.join(" ")); assert.deepEqual(f(s.p).map((v) => v + 0), s.t); s.q.forEach((t) => assert.ok(canSay(t), t)); assert.ok([...s.p, ...s.t].every((v) => Math.abs(v) <= 4)); }
});
test("Pace Light's two places make the rule it shows", () => { assert.equal(ASKED.pace.length, 4); for (const { p: [[a, c], [d, e]], m, b } of ASKED.pace) { assert.equal((e - c) / (d - a), m); assert.equal(c - m * a, b); assert.equal(e - m * d, b); for (const t of ["(" + [a, c] + ") (" + [d, e] + ")", "Y=" + m + "X+" + b, a + "S"]) assert.ok(canSay(t), t); assert.ok(e <= 25 && b >= 0); } });
test("Paint the Key's paint is the rectangle and half the circle, with 3.14 for pi", () => { assert.equal(ASKED.key.length, 4); for (const { w, l, r, box, half, a } of ASKED.key) { assert.equal(r * 2, w); assert.equal(+box, w * l); assert.ok(near(+half, (3.14 * r * r) / 2)); assert.ok(near(+a, +box + +half)); for (const t of [w + "*" + l, "=" + box, "1/2 CIRCLE", "=" + half, a, "SPOT ON"]) assert.ok(canSay(t), t); } });
test("Thread the Serve's hoops are where the rule says, and every serve clears the net", () => { assert.equal(ASKED.serve.length, 4); for (const { q, k: [a, b, c], x, h } of ASKED.serve) { const says = (n) => Function("return " + q.slice(2).replace(/(\d)X\^/g, "$1*" + n + "*" + n).replace(/(\d)X/g, "$1*" + n).replace(/X/g, n))(); for (const n of [0, 3, x]) assert.ok(near(says(n), a * n * n + b * n + c), q + " at " + n); assert.ok(near(says(x), +h), q); assert.ok(x > 9 || x < 7); assert.ok(says(8) > 2.24, q); for (const t of [q, "X=" + x, "H=" + h]) assert.ok(canSay(t), t); } });
test("Stripe Pass's angles match, or make a line", () => { assert.equal(ASKED.stripe.length, 4); for (const { a, why, b } of ASKED.stripe) { assert.equal(+b, why === "MATCH" ? a : val(why)); assert.ok(why === "MATCH" || why === "180-" + a); assert.ok(canSay(why + a + b)); } });
test("Fast Break's catch fits both rules, and it is on the court", () => { assert.equal(ASKED.fast.length, 4); for (const { b, r, q, x, y } of ASKED.fast) { [b, r].forEach(([m, k], i) => { const says = (n) => Function("return " + q[i].slice(2).replace(/(\d)X/g, "$1*" + n).replace(/X/g, n))(); for (const n of [0, 1, +x]) assert.ok(near(says(n), m * n + k), q[i] + " at " + n); assert.ok(near(says(+x), +y), q[i]); assert.ok(canSay(q[i]), q[i]); }); assert.notEqual(b[0], r[0]); assert.ok(+y <= 20 && r[1] <= 20); assert.ok(canSay("(" + x + "," + y + ") CAUGHT!")); } });
test("Bounce Test's bar is the same share of the new drop", () => { assert.equal(ASKED.bounce.length, 4); for (const { d, b, k, x, y } of ASKED.bounce) { assert.ok(near(d * k, b) && near(x * k, +y), [d, b, k, x, y].join()); assert.ok(d <= 120 && x <= 120); assert.ok(canSay("DROP " + d + "BOUNCE " + b + "K=" + k + "DROP " + x + y + "IT FITS!")); } });
test("Coach's Map lands the ball where the scale says, inside the fence", () => { assert.equal(ASKED.coach.length, 4); for (const { s, q, a } of ASKED.coach) { assert.ok(near(s * q, +a), [s, q, a].join()); assert.ok(+a < 200); assert.ok(canSay("1 IN=" + s + " FT" + q + " IN" + a + " FT")); } });
test("Read the Keeper's saves are the same share of the new kicks", () => { assert.equal(ASKED.keeper.length, 4); for (const { k, of, n, a } of ASKED.keeper) { assert.equal(k * n, +a * of, [k, of, n, a].join()); assert.ok(canSay(k + " OF " + of + n + " KICKS ABOUT " + a + " SAVES SAVED")); } });
test("every machine has its colors and something to play on its screen", () => {
    assert.deepEqual(Object.keys(CABS).sort(), ["blitz", "bounce", "bridge", "climb", "coach", "cove", "depth", "drop", "fast", "field", "glass", "golf", "grid", "hoop", "hoops", "keeper", "key", "kick", "mast", "merge", "pace", "paint", "serve", "signal", "slip", "snap", "stead", "stripe"]);
    for (const id of Object.keys(CABS)) assert.equal(typeof (SHOWS[id] || MAKERS[id]), "function", id);
});
test("no other product is named, and nothing here saves", () => { for (const f of ["js/cabCard.js", "js/cabScreens.js", "css/cabs.css"]) { const s = fs.readFileSync(new URL("../../" + f, import.meta.url), "utf8"); assert.doesNotMatch(s, /krillion|tetris|minesweeper|2048|pac-?man/i, f); assert.doesNotMatch(s, /localStorage|setDoc|updateDoc|firestore/i, f); } });
test("the block letters can write every machine's name (Dec 23: Crow's Nest said CROW?S NEST while it started)", () => { layout({ depth: true, duel: true, solo: ["mast", "glass", "stead", "cove"] }); const l = STOPS.filter(isCab); assert.equal(l.length, 12); for (const s of l) assert.ok(canSay(s.t.toUpperCase()), s.t); assert.ok(!canSay("\u00e9")); });
