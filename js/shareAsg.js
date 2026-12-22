/* ==========================================
   Anchor Board — share an assignment with another teacher (Dec 15, Eddie: "a way for teachers to view these
   assignments without logging in, because they won't be able to use their school login").
   Pure rules, no page and no network (tested in Node: tools/assign/share.test.mjs).

     share/{token}   a view-only copy of one assignment's questions. Anyone with the link can read that one doc (no
                     sign-in); nobody can list them (firestore.rules). Only the teacher who made it writes or deletes it.
   What goes in: the title, class, type, standards and the questions with their choices. The answer key only when the
   teacher turns it on for that link. Never in it: student names, codes, periods, due dates, results or grades.
   The teacher's own copy of the assignment keeps { t: token, key: bool, at } as def.share, so the link can be copied
   again, its key turned on or off, or the link turned off (the share doc is deleted and the link stops working).
========================================== */
import { isTest, isBonus, itemAt, FRESH, TYPES, testFreshOn } from "./assignCore.js?v=52";

import { pubList } from "./pubAsg.js?v=3";
export { TOKEN_LEN, newToken, okToken, shareUrl, tokenFrom, classUrl, tvFrom, classEntry } from "./shareToken.js?v=2";
const clip = (s, n) => String(s == null ? "" : s).slice(0, n);

/** Can this assignment be shared? Test corrections have no questions of their own (they are a test's misses). */
export const canShare = (def) => !!(def && def.type !== "fix" && (def.skills || []).length && !def.removed);

const PRACTICE_SAMPLES = 4;   // a practice skill shows this many of its problems: enough to see the level, not the whole pool
const FRESH_SAMPLES = 2;      // and this many made-up examples when it uses fresh numbers
/** One problem as shared: question, choices, and the answer only when the key is on. */
function item(x, key) {
    if (!x || !x.q) return null;
    const it = { q: clip(x.q, 1500), ch: Array.isArray(x.ch) && x.ch.length >= 2 ? x.ch.slice(0, 8).map((c) => clip(c, 240)) : [] };
    if (key && x.a != null) it.a = clip(x.a, 240);
    return it;
}
/** The problem every student gets on a test question (the teacher's pick, else the pool's first), as tests print. */
function testPick(def, sk, k) {
    const n = (sk.pool || []).length;
    const ext = def.ext && Array.isArray(def.ext.i) && def.ext.i.length === (def.skills || []).length ? +def.ext.i[k] : -1;
    if (ext >= 0 && ext < n) return ext;
    return n ? (sk.pin != null && sk.pin >= 0 && sk.pin < n ? +sk.pin : 0) : -1;
}
/** The share doc for one assignment. owner: the teacher's uid; key: include the answers. */
export function shareDoc(def, owner, key) {
    const test = isTest(def.type);
    const qs = (def.skills || []).map((sk, k) => {
        const fresh = test ? testFreshOn(sk) : (sk.gen || []).length > 0 && sk.mix !== "bank";
        let items = [];
        if (test) {
            const i = testPick(def, sk, k);
            if (fresh || i < 0) items = [item(itemAt(sk, FRESH), key)];
            else items = [item(sk.pool[i], key)];
        } else {
            items = (sk.mix === "fresh" ? [] : (sk.pool || []).slice(0, PRACTICE_SAMPLES).map((x) => item(x, key)));
            if (fresh) for (let n = 0; n < FRESH_SAMPLES; n++) items.push(item(itemAt(sk, FRESH + n), key));
        }
        items = items.filter(Boolean);
        const q = { std: clip(sk.std, 24), name: clip(sk.name, 120), items };
        if (fresh) q.fresh = 1;                                           // each student gets their own numbers
        if (!test) { q.need = +sk.need || +((def.opts || {}).need) || 3; q.of = (sk.pool || []).length; }
        if (test && isBonus(sk)) q.bx = 1;
        if (test) q.w = +sk.w || 1;
        return q;
    }).filter((q) => q.items.length);
    return {
        owner, kind: "share", v: 1, key: !!key,
        title: clip(def.title || "Assignment", 80), cls: clip(def.cls, 40),
        type: def.type === "quiz" ? "test" : clip(def.type, 12), tl: TYPES[def.type] ? clip(TYPES[def.type].label, 30) : "Assignment",
        qs, at: Date.now(),
    };
}
/** What changed, for skipping a write when the copy is already up to date (at is left out). */
export const shareKey = (doc) => JSON.stringify(Object.assign({}, doc, { at: 0 }));

/* ---------- Dec 15: a class's teacher view (Eddie: "share them the student dashboard, with an option for the view
   of a teacher"). One link per class: class.html?t=<uid>&c=<class>#tv=<token>. The page is the public Class Page; the
   token's doc adds the questions of each open assignment shown there. Never an answer key, never student names.
     share/{token}  { owner, kind: "share", scope: "class", t: owner, c: class, list: [{ t, due, ty, type, qs }] }
   The open assignments are the same ones the Class Page lists (js/pubAsg.js pubList), matched by title and due. */
/** index: the teacher's assignment list (asg/index); defs: id -> the full assignment (null when it couldn't be read). */
export function classDoc(owner, cls, index, defs) {
    const want = new Set(pubList(index).filter((x) => x.cls === cls).map((x) => x.t + "|" + (x.due || 0)));
    const list = (index || []).filter((m) => m && m.cls === cls && want.has(String(m.title).slice(0, 80) + "|" + (+m.due || 0)))
        .map((m) => { const d = defs.get ? defs.get(m.id) : defs[m.id]; if (!d || !canShare(d)) return null; const s = shareDoc(d, owner, false);
            return { t: String(m.title).slice(0, 80), due: +m.due || 0, ty: s.tl, type: s.type, qs: s.qs }; })
        .filter(Boolean).sort((a, b) => (a.due || 9e15) - (b.due || 9e15) || a.t.localeCompare(b.t));
    return { owner, kind: "share", v: 1, scope: "class", t: owner, c: clip(cls, 40), key: false, list, at: Date.now() };
}
