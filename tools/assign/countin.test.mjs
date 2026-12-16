// Dec 16 (Eddie: a student who never tapped Turn in on a test still open couldn't start corrections).
// The teacher can count one student's saved answers as turned in (def.tin); nobody else changes.
const C = await import("../../js/assignCore.js");
let bad = 0; const ok = (t, c) => { console.log((c ? "PASS " : "FAIL ") + t); if (!c) bad++; };
const def = { type: "test", status: "open", due: 1, skills: [] };
const nay = { key: "4th|#11", done: false, ans: { 0: { y: "16" } } }, other = { key: "4th|#2", done: false, ans: { 0: { y: "3" } } }, blank = { key: "4th|#5", done: false, ans: {} };
ok("open test, answers saved, not turned in: not finished", !C.finished(def, nay));
ok("stuckOpen says so", C.stuckOpen(def, nay));
const d2 = Object.assign({}, def, { tin: { "4th|#11": 123 } });
ok("counted as turned in: finished", C.finished(d2, nay));
ok("counted: no longer stuck", !C.stuckOpen(d2, nay));
ok("another student is not counted", !C.finished(d2, other) && C.stuckOpen(d2, other));
ok("a counted student with no answers is not finished", !C.finished(Object.assign({}, def, { tin: { "4th|#5": 1 } }), blank));
ok("turned in still finished", C.finished(def, Object.assign({}, nay, { done: true })));
ok("closed test still counts saved answers", C.finished(Object.assign({}, def, { status: "closed" }), other));
ok("release at test completion follows it", C.releaseDue(Object.assign({}, d2, { opts: { shown: "done" } }), nay) && !C.releaseDue(Object.assign({}, d2, { opts: { shown: "done" } }), other));
ok("tin never reaches the public doc", !("tin" in C.publicDoc(Object.assign({}, d2, { title: "T", code: "123456", periods: ["4th"] }), {}, "u")));
if (bad) process.exit(1);
