// Student hub "Make it yours": the page's word list matches the server's, and the page only draws looks it knows.
// node tools/hub/hub-style.test.mjs
import assert from "node:assert/strict";
import * as Hs from "../../js/hubStyle.js";
import { KID_WORDS, cleanStyle } from "../../functions-hub/core.js";
import { LOOK_PRESETS, LOOK_PHOTOS } from "../../js/lookData.js";
let n = 0; const ok = (m) => { n++; console.log("ok " + n + " - " + m); };

assert.deepEqual(Hs.KID_WORDS, KID_WORDS);
ok("the sticker words on the page are the server's list");

assert.deepEqual(Hs.cleanLocal(null), Hs.blank());
const look = { th: "ocean", bg: "ph-sky-aurora", fx: "stars", fxn: 3, card: "glass", acc: "pink", pre: "p-aurora",
    stk: [{ t: "e", v: "🚀", x: 20, y: 30, s: 1.5, r: 15 }, { t: "w", v: "Level up", x: 70, y: 60, s: 1, r: -4 }, { t: "w", v: "Quiet please", x: 1, y: 1, s: 1, r: 0 }, { t: "e", v: "🐍", x: 1, y: 1, s: 1, r: 0 }] };
const c = Hs.cleanLocal(cleanStyle(look));
assert.equal(c.th, "ocean"); assert.equal(c.bg, "ph-sky-aurora"); assert.equal(c.fx, "stars"); assert.equal(c.fxn, 3); assert.equal(c.card, "glass"); assert.equal(c.acc, "pink");
assert.deepEqual(c.stk.map((s) => s.v), ["🚀", "Level up"]);
ok("a look survives the server's cleaning and the page's; teacher words and unknown pictures are left off");

const odd = Hs.cleanLocal({ th: "nope", bg: "my-photo", fx: "lava", card: "gold", acc: "neon" });
assert.deepEqual({ th: odd.th, bg: odd.bg, fx: odd.fx, card: odd.card, acc: odd.acc }, { th: "navy", bg: "", fx: "none", card: "white", acc: "amber" });
ok("unknown colors, backgrounds, effects, cards and accents fall back to the plain hub");

assert.ok(LOOK_PRESETS.every((p) => Hs.cleanLocal({ th: p[2], bg: p[3], fx: p[5] }).bg === p[3]));
assert.ok(LOOK_PHOTOS.every((p) => Hs.cleanLocal(cleanStyle({ bg: p[0] })).bg === p[0]));
ok("every quick look and every board photo can be saved and drawn (" + LOOK_PRESETS.length + " looks, " + LOOK_PHOTOS.length + " photos)");
assert.ok(Hs.same({ th: "navy" }, null)); assert.ok(!Hs.same({ th: "ocean" }, null));
ok("same() tells a change from no change");

// the Character tab counts what a student has earned the same way the server checks a saved look
import * as Hl from "../../js/hubLook.js";
import { lookMe } from "../../functions-hub/core.js";
import { seedLook } from "../../js/buddy.js";
[null, {}, { xp: 340, b: ["lock1", "steady"], t: { a: { m: "2026-12-10" }, b: { m: "" }, c: {} } }, { xp: "12", t: null, b: "x" }].forEach((me) => assert.deepEqual(Hl.earnedOf(me), lookMe(me)));
assert.equal(Hl.lookOf("Ava R.", ""), seedLook("Ava R.")); assert.equal(Hl.lookOf("Ava R.", "s1h2"), "s1h2"); assert.equal(Hl.lookOf("Ava R.", "BAD!"), seedLook("Ava R."));
assert.ok(Hl.isBack(Hl.PART_TABS.findIndex((t) => t[0] === "Back")) && !Hl.isBack(0));
ok("the Character tab counts earned pieces like the server, and shows the name's starting look until they pick one");
console.log("1.." + n);
