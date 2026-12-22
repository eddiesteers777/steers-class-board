// Spot the Slip's problems (js/slipCore.js): every kind, many seeds, checked. node tools/hub/slip.test.mjs [show]
import assert from "node:assert/strict";
import * as S from "../../js/slipCore.js";
// the reader itself, on lines worked out by hand
const v = (t) => S.meaning(t).v;
assert.equal(v("−8 − (−5) − 3")[0], -6); assert.equal(v("10 − 3(2 − 6)")[0], 22); assert.equal(v("2(−3)² − 5")[0], 13); assert.equal(v("{3/4} ÷ {1/2}")[0], 1.5); assert.equal(v("2³ ÷ 2⁵")[0], 0.25);
assert.equal(v("−3²")[0], -9); assert.equal(v("(8 × 10⁶) ÷ (2 × 10³)")[0], 4000);
assert.deepEqual(v("3x + 4 = 19"), [5]); assert.deepEqual(v("x² = 49"), [-7, 7]); assert.deepEqual(v("|2x − 3| = 7"), [-2, 5]); assert.deepEqual(v("m = (9 − 3) ÷ (4 − 1)"), [2]);
assert.ok(!S.same(S.meaning("x > 3"), S.meaning("x ≥ 3")) && !S.same(S.meaning("x = 7"), S.meaning("x = 7 or x = −7"))); assert.ok(S.same(S.meaning("−3x > 15"), S.meaning("x < −5")));
let n = 0, none = 0; const per = {};
for (const t of S.TEMPLATES) {
    const ats = new Set(), qs = new Set(); let two = 9;
    for (let s = 0; s < 120; s++) {
        const p = S.build(t.id, "t" + s); assert.ok(p, t.id + " builds"); n++; qs.add(p.q);
        assert.ok(p.lines.length <= p.good.length && new Set(p.lines).size === p.lines.length && p.lines.length >= 2 && p.lines.length <= 5, t.id);
        const all = [p.q, ...p.lines, ...p.fix, p.why].join(" ~ "); assert.ok(!/NaN|undefined|null|Infinity|--|−−|\+ −|- |[^\d.]1x\b|\{-|\b0x/.test(all.replace(/1\/1x/g, "")), t.id + ": " + all);
        if (p.at < 0) { none++; assert.deepEqual(p.lines, p.good); continue; }
        ats.add(p.at + p.why.slice(0, 12)); two = Math.min(two, p.fix.length);
        const g = p.good[p.at], pos = /leg|hyp/.test(t.id), M = (x) => S.meaning(x, pos);
        assert.equal(p.fix.filter((x) => x === g).length, 1, t.id + " one right fix"); assert.ok(!p.fix.includes(p.lines[p.at]), "their wrong line isn't offered back");
        p.fix.forEach((x) => { if (x !== g) assert.ok(!S.same(M(x), M(g)), t.id + ": " + x + " is also right for " + g); });
        for (let i = 0; i < p.at; i++) assert.ok(S.same(M(p.lines[i]), M(p.good[0])), "lines before the slip are right");
        assert.ok(!S.same(M(p.lines[p.at]), M(g)), t.id + " the slip is wrong"); for (let i = p.at; i < p.lines.length; i++) assert.ok(S.same(M(p.lines[i]), M(p.lines[p.at])), t.id + " what follows agrees with the slip: " + p.lines.join(" | "));
    }
    per[t.id] = qs.size + " problems, " + ats.size + " slips, at least " + two + " fixes";
    if (process.argv[2] === "show") { const p = S.build(t.id, "show3"); console.log("\n" + t.id + " L" + t.lvl + "\n  " + p.q + "\n   " + p.lines.map((l, i) => (i === p.at ? "*" : " ") + l).join("\n   ") + "\n  fix: " + p.fix.join("  |  ") + "\n  why: " + p.why); }
    assert.ok(qs.size >= (/hyp|leg/.test(t.id) ? 6 : 15), t.id + " has enough different problems: " + qs.size); assert.ok(two >= 2, t.id + " has choices");
}
assert.ok(none / n > 0.15 && none / n < 0.25, "about one in five has no slip"); if (process.argv[2]) console.log(per);
console.log("spot the slip: " + S.TEMPLATES.length + " kinds, " + n + " problems, all sound");
