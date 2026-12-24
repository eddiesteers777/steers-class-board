/* ==========================================
   Anchor Board — a student's work follows her to another Chromebook, made by the server (Dec 17 2026).

   Eddie (Dec 17, 1st period): a student opened her corrections inside Schoology (the page embedded in the course) and
   worked there; when she opened it full screen in its own tab, it showed no progress. Chrome keeps a page embedded in
   another site apart from the same page in its own tab, so the full tab signs in as a new Chromebook. Her work is not
   lost (it is on the embedded one's entry), but copying it across (js/carry.js) was done only by the teacher's
   Assignments page, while it was open.

   Now the student's page asks this server (op "carry", from js/do.js askCarry) when she opens corrections or a quiz or
   test with her name picked, and again when she comes back to the tab. The server copies what her OTHER Chromebooks
   did on this same code into the asking Chromebook's notes doc, exactly as the teacher's page does (carrySend in
   js/assignPage.js, with the same js/carry.js carryFor, copied into ./shared by tools/hub/share-scoring.mjs):
     asg/{code}/f/{this Chromebook}   field cy (merge: the teacher's notes m, sb, ck are kept)
   Only to the Chromebook that asks, only for the name it picked, and only when the copy changed. Her page never saves
   the copy into its own entry, so nothing counts twice. The teacher's page still does the same when it is open.

   Who may ask: any signed-in Chromebook (a student's guest sign-in) that has picked a name on the code.
   Reads per ask: the public doc, her entry, the period's entries on the code (one per Chromebook), the board work of
   each of her other Chromebooks, their feedback docs, and this Chromebook's notes doc. Writes: at most one (her notes doc).
========================================== */
import * as K from "./core.js";
import { namesFrom } from "./fixAhead.js";

const okCode = (s) => /^[1-9]\d{5}$/.test(String(s || ""));
/** st: ok (copy sent or already there; n = other Chromebooks), one (no other Chromebook with her name), noname,
    closed, nocode (not corrections, a quiz or a test that carries). */
export const CARRY_ST = ["ok", "one", "noname", "closed", "nocode"];

/** The copy without its time, to tell whether it changed. */
const sameCy = (a, b) => { const x = Object.assign({}, a || {}), y = Object.assign({}, b || {}); delete x.at; delete y.at; return JSON.stringify(x) === JSON.stringify(y); };

/**
 * store: as hub.js. opts: { now(), load() -> Promise<{ C: assignCore, E: extTest, CY: carry }>, no(code, msg) }.
 * Returns carry(data, auth) -> { st, n?, sent? }.
 */
export function makeCarry(store, opts) {
    const now = opts.now || Date.now, load = opts.load, no = opts.no;

    return async function carry(data, auth) {
        const uid = auth && auth.uid; if (!K.okUid(uid)) no("unauthenticated", "Open the assignment again.");
        const code = String((data && data.code) || ""); if (!okCode(code)) return { st: "nocode" };
        const pub = await store.get("asg/" + code);
        if (!pub || pub.kind !== "asg" || !K.okUid(pub.owner) || pub.paper) return { st: "nocode" };
        const { C, E, CY } = await load();
        // what the teacher's page carries (carrySend): corrections and quizzes/tests, not paper ones
        if (pub.type !== "fix" && !C.isTest(pub.type)) return { st: "nocode" };
        if (pub.status !== "open") return { st: "closed" };
        const me = await store.get("asg/" + code + "/p/" + uid);
        if (!me || !K.okPer(me.per)) return { st: "noname" };

        const per = me.per, names = namesFrom(per, pub, null, {}) || { [per]: [] };
        const ent = (await store.query("asg/" + code + "/p", [["per", per]])).map((x) => ({ id: x.id, data: x.data || {} })).filter((e) => !E.isExtId(e.id));
        const row = C.joinEntries(ent, names).find((r) => r.ids.includes(uid));
        if (!row) return { st: "noname" };
        const ids = row.ids.filter((id) => !E.isExtId(id));
        if (ids.length < 2) return { st: "one" };
        const mine = ent.filter((e) => ids.includes(e.id));

        // her other Chromebooks' saved board work and teacher feedback
        const others = ids.filter((id) => id !== uid), wd = new Map();
        const [wDocs, fDocs] = await Promise.all([
            Promise.all(others.map((id) => store.get("asg/" + code + "/w/" + id))),
            Promise.all(others.map((id) => store.get("asg/" + code + "/f/" + id))),
        ]);
        wDocs.forEach((w, j) => wd.set(others[j], w));
        // the key her page checks against (the spot she picked there), as the teacher's page writes it
        const sk = Number.isInteger(me.sni) ? per + "|#" + me.sni : row.key;
        const cy = Object.assign({ key: sk }, CY.carryFor(mine, uid, (x) => wd.get(x) || null));

        const fp = "asg/" + code + "/f/" + uid, have = await store.get(fp);
        const m = {};
        fDocs.forEach((x) => Object.entries((x && x.m) || {}).forEach(([k, v]) => { if (v && (!m[k] || (+v.at || 0) > (+m[k].at || 0))) m[k] = v; }));
        const sb = {};
        Object.entries(C.mergeSb(fDocs)).forEach(([k, v]) => { sb[k] = Object.assign({}, v, { off: v.off ? 1 : 0 }); });
        const stale = (cur, want) => Object.fromEntries(Object.entries(want).filter(([k, v]) => !cur || !cur[k] || (+cur[k].at || 0) < (+v.at || 0)));
        const mAdd = stale(have && have.m, m), sbAdd = stale(have && have.sb, sb), patch = {};
        if (!have || !sameCy(have.cy, cy)) patch.cy = JSON.parse(JSON.stringify(Object.assign(cy, { at: now() })));
        if (Object.keys(mAdd).length) patch.m = mAdd;
        if (Object.keys(sbAdd).length) patch.sb = sbAdd;
        if (!Object.keys(patch).length) return { st: "ok", n: others.length, sent: 0 };
        await store.merge(fp, patch);
        return { st: "ok", n: others.length, sent: 1 };
    };
}
