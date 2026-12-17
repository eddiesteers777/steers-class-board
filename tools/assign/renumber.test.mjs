// Dec 16: a name came off the 5th period roster; entries picked from the old list follow their own name (C.renumber).
// node tools/assign/renumber.test.mjs
import assert from "node:assert/strict";
const C = await import("../../js/assignCore.js");
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log("PASS", m); };

const old = ["Aiden K.", "Amyr E.", "Gerardo C.", "Haley H.", "Jaycob H.", "Kenli C."];
const now = ["Aiden K.", "Amyr E.", "Haley H.", "Jaycob H.", "Kenli C."];
const E = (id, ni, extra = {}) => ({ id, data: Object.assign({ per: "5th", ni, nm: old[ni], lg: [], ans: {}, at: 1 }, extra) });
const ents = [E("a", 0), E("h", 3), E("j", 4), E("j2", 4), E("k", 5), { id: "t", data: { per: "5th", ni: -1, nm: "Zed", lg: [], ans: {} } }];
const rn = C.renumber(ents, { "5th": now });
ok(rn[0] === ents[0], "a name still at its spot is left alone");
ok(rn[1].data.ni === 2 && rn[1].data.sni === 3, "Haley moves from 3 to 2, keeps 3 as the spot she picked");
ok(rn[2].data.ni === 3 && rn[4].data.ni === 4, "Jaycob and Kenli follow their names");
ok(ents[2].data.ni === 4 && ents[2].data.sni === undefined, "the entries read from the database aren't changed");
ok(rn[5] === ents[5], "a typed name is left alone");
const gone = C.renumber([E("g", 2)], { "5th": now });
ok(gone[0].data.ni === 2 && gone[0].data.sni === undefined, "a name no longer on the list keeps its spot, as before");

const rows = C.joinEntries(rn, { "5th": now });
const jay = rows.find((r) => r.nm === "Jaycob H.");
ok(jay && jay.key === "5th|#3" && jay.ids.join() === "j,j2" && jay.sni === 4, "one row for Jaycob, under his roster spot, seed spot 4");
ok(C.seedNi(jay) === 4 && C.seedNi({ ni: 2 }) === 2, "seedNi uses the picked spot");
ok(!rows.some((r) => r.nm === "Kenli C." && r.ids.includes("j")), "Jaycob's work is not on Kenli's row");

const mv = C.whoMoves(rn);
ok(mv["5th|#3"] === "5th|#2" && mv["5th|#4"] === "5th|#3" && mv["5th|#5"] === "5th|#4" && !mv["5th|#0"], "moves from the picked spots");
const who = { "5th|#0": { q: [0] }, "5th|#3": { q: [3] }, "5th|#4": { q: [4] }, "5th|#5": { q: [5] } };
const rk = C.rekeyWho(who, mv);
ok(rk["5th|#2"].q[0] === 3 && rk["5th|#3"].q[0] === 4 && rk["5th|#4"].q[0] === 5 && rk["5th|#0"].q[0] === 0 && !rk["5th|#5"], "each corrections list goes to its student's new spot");
const mixed = C.whoMoves([{ id: 1, data: { per: "5th", ni: 3, sni: 4 } }, { id: 2, data: { per: "5th", ni: 4, sni: 4 } }]);
ok(!mixed["5th|#4"], "a spot two students would leave to different places is left alone");

// a test row's problems: built from the picked spot, so the teacher checks what the student saw
const sk = { k: "s1", w: 1, pool: [{ q: "1+1", a: "2" }, { q: "2+2", a: "4" }, { q: "3+3", a: "6" }] };
const def = { type: "test", code: "123456", skills: [sk, sk, sk], opts: {} };
const a = C.shownFor(def, Object.assign({}, jay, { ni: 3, sni: 4 })), b = C.shownFor(def, { per: "5th", ni: 4, nm: "Jaycob H.", ans: {} });
ok(JSON.stringify(a) === JSON.stringify(b), "shownFor after renumber = shownFor at the spot they picked");
console.log(n + " checks passed");
