/* ==========================================
   Anchor Board — a student's own test work on her corrections (Dec 22 2026, phase 3 of the student screens audit).

   Corrections of a test ask "What went wrong?". The work she did on the test's pad is saved with the test
   (asg/{test code}/w/{Chromebook}), and only that Chromebook can read it (firestore.rules). When she corrects on another
   Chromebook, or the corrections were made with the button, her page (js/do.js wantTw) asks this server, op "twork".

   It hands back only the pad work, only for the questions in her own corrections, and only once those corrections are
   hers to see (her r or k doc, which exist only after her result is shared; or the button-made list). The same rule as
   her corrections themselves: the name she picked on this code. Nothing is written, and no answer or score is sent.

   Reads per ask: about 7 documents, the period's entries on the test (one per Chromebook), and her saved work there.
========================================== */
import * as K from "./core.js";
import { namesFrom } from "./fixAhead.js";

const okCode = (s) => /^[1-9]\d{5}$/.test(String(s || ""));
/** The most work sent back (characters), so an answer stays small on school Wi-Fi. */
export const TWORK_MAX = 400000;

/**
 * store: as hub.js. opts: { now(), cached(path, ms), load() -> Promise<{ C: assignCore, E: extTest }>, no(code, msg) }.
 * Returns twork(data, auth) -> { st, w? }. st: ok (w: { "<question>_<problem>": { o } }, may be empty), wait (no
 * corrections of hers yet), noname (no name picked on this Chromebook), nocode (not corrections of an Anchor Board test).
 */
export function makeTestWork(store, opts) {
    const cached = opts.cached || ((p) => store.get(p)), load = opts.load, no = opts.no;

    return async function twork(data, auth) {
        const uid = auth && auth.uid; if (!K.okUid(uid)) no("unauthenticated", "Open the assignment again.");
        const code = String((data && data.code) || ""); if (!okCode(code)) return { st: "nocode" };
        const pub = await store.get("asg/" + code);
        if (!pub || pub.kind !== "asg" || pub.type !== "fix" || pub.paper || !K.okUid(pub.owner)) return { st: "nocode" };
        const { C, E } = await load(), path = "asg/" + code;
        const me = await store.get(path + "/p/" + uid);
        if (!me || !K.okPer(me.per)) return { st: "noname" };

        // the test these corrections came from (the teacher's own copies, read only)
        const base = "teacher/" + pub.owner + "/asg/", ix = await cached(base + "index", 15e3);
        const m = ((ix && ix.list) || []).find((x) => x && String(x.code) === code && x.id); if (!m) return { st: "nocode" };
        const f = await store.get(base + "a_" + m.id); if (!f || f.del || !f.fixOf) return { st: "nocode" };
        const d = await store.get(base + "a_" + f.fixOf);
        if (!d || d.del || !C.isTest(d.type) || !okCode(d.code)) return { st: "nocode" };

        const per = me.per, names = namesFrom(per, await store.get("asg/" + d.code), pub, d); if (!names) return { st: "nocode" };
        const who = C.joinEntries(C.renumber([{ id: uid, data: me }], names), names, {})[0]; if (!who) return { st: "noname" };

        // the questions in her corrections: her own doc, her k copy, or the list on button-made corrections
        let r = await store.get(path + "/r/" + uid);
        if (!(r && Array.isArray(r.q)) && who.ni >= 0) r = (await store.get(path + "/k/" + who.per + "|" + who.ni)) || r;
        const mine = C.fixAhead(pub) ? r : C.fixMine(pub, r, who.key);
        if (!mine || !Array.isArray(mine.q) || !Array.isArray(mine.i)) return { st: "wait" };
        const want = new Set(mine.q.map((k, j) => k + "_" + mine.i[j])); if (!want.size) return { st: "ok", w: {} };

        const ent = (await store.query("asg/" + d.code + "/p", [["per", per]])).map((x) => ({ id: x.id, data: x.data || {} })).filter((e) => !E.isExtId(e.id));
        const row = C.joinEntries(C.renumber(ent, names), names, { test: true }).find((x) => x.key === who.key);
        if (!row) return { st: "ok", w: {} };
        const docs = await Promise.all(row.ids.filter((id) => !E.isExtId(id)).map((id) => store.get("asg/" + d.code + "/w/" + id)));
        const best = {};
        docs.forEach((x) => Object.entries((x && x.w) || {}).forEach(([k, v]) => { if (want.has(k) && v && Array.isArray(v.o) && v.o.length && (!best[k] || (+v.at || 0) > (+best[k].at || 0))) best[k] = v; }));
        const w = {}; let size = 0;
        Object.entries(best).forEach(([k, v]) => { const o = v.o.map(String), n = o.reduce((t, s) => t + s.length + 4, 0); if (size + n > TWORK_MAX) return; size += n; w[k] = { o }; });
        return { st: "ok", w };
    };
}
