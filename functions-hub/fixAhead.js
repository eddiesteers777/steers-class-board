/* ==========================================
   Anchor Board — test corrections made by the server (Dec 17 2026).

   Eddie: "students still can't have their corrections loaded easily from a test if they complete the test on one
   computer and then try to complete the corrections on another computer ... make things super easy for kids to open it
   up and start right away ... happen automatically".

   Before: a student's corrections made with the test (and her released test score) were written only by the teacher's
   Assignments page, while it was open, to each Chromebook she had used. A student who turned in while the page was
   closed had nothing, even on her own Chromebook, and a different Chromebook had nothing until the page saw her there.

   Now the student's page asks this server (op "fix", from js/do.js askFix) right after she turns in, when she opens the
   test or its corrections and they aren't there, and while she waits. The server works out her corrections exactly as
   the teacher's page does (handOut / autoRelease / relSend in js/assignPage.js), using the same scoring code
   (js/assignCore.js and js/extTest.js, copied into ./shared by tools/hub/share-scoring.mjs), and writes:
     asg/{corrections code}/r/{each Chromebook of hers}   her corrections (C.fixDoc), as handOut writes them
     asg/{corrections code}/k/{period}|{roster number}     the copy any Chromebook she picks her name on can read
     asg/{test code}/r/{each Chromebook she used on it}    her test result (C.resultDoc), only once it is released
   Only what is missing: a document the teacher's page already wrote is never changed, so the page keeps the last word
   (a "Count it", a hand-set score or results taken back still go out from the page as before). Nothing is written before
   her result is released (the test's own Results shown / Release setting, C.fixReady), so corrections never tell a score
   or which questions were wrong early. The teacher's private copies (teacher/{uid}/...) are only read.

   Who may ask: any signed-in Chromebook (a student's guest sign-in) that has picked a name on the test or its
   corrections. It gets only that name's own corrections: the same rule as the k copy in firestore.rules.

   Reads per ask: about 8 documents plus the period's entries on the test and the corrections (one per Chromebook).
========================================== */
import * as K from "./core.js";

const okCode = (s) => /^[1-9]\d{5}$/.test(String(s || ""));
/** What the page hears back. st: ok (corrections there; n = questions to fix, 0 = nothing to fix), wait (turned in,
    results not shared yet), notdone (not turned in yet), noname (no name picked on this Chromebook), closed (the
    corrections are closed), page (only the teacher's page can make these: a group assignment whose test is closed),
    nocode (not a test with corrections made ahead). fx: the corrections code. done: 1 when she has turned the test in. */
export const FIX_ST = ["ok", "wait", "notdone", "noname", "closed", "page", "nocode"];

/** The name list the students picked from, for one period: the test's public doc while it is open, else its
    corrections' (the same list, except for a group assignment). null when neither has it. */
export function namesFrom(per, tpub, fpub, test) {
    const listOf = (p) => (p && p.names && Array.isArray(p.names[per]) ? p.names[per].filter((x) => typeof x === "string") : []);
    const tl = listOf(tpub); if (tl.length) return { [per]: tl };
    const fl = test && test.grp ? [] : listOf(fpub); return fl.length ? { [per]: fl } : null;
}

/**
 * store: as hub.js. opts: { now(), cached(path, ms), load() -> Promise<{ C: assignCore, E: extTest }>, no(code, msg) }.
 * Returns fix(data, auth) -> { st, fx?, n?, done?, made? }.
 */
export function makeFix(store, opts) {
    const now = opts.now || Date.now, cached = opts.cached || ((p) => store.get(p)), load = opts.load, no = opts.no;
    const entriesOf = async (code, per) => (await store.query("asg/" + code + "/p", [["per", per]])).map((x) => ({ id: x.id, data: x.data || {} }));

    return async function fix(data, auth) {
        const uid = auth && auth.uid; if (!K.okUid(uid)) no("unauthenticated", "Open the assignment again.");
        const code = String((data && data.code) || ""); if (!okCode(code)) return { st: "nocode" };
        const pub = await store.get("asg/" + code);
        if (!pub || pub.kind !== "asg" || !K.okUid(pub.owner)) return { st: "nocode" };
        const { C, E } = await load();
        const isFix = pub.type === "fix";
        if (isFix ? !(pub.fix && pub.fix.auto) : !(C.isTest(pub.type) && okCode(pub.fx))) return { st: "nocode" };
        const me = await store.get("asg/" + code + "/p/" + uid);
        if (!me || !K.okPer(me.per)) return { st: "noname" };

        // the teacher's own copies of the test and its corrections (read only)
        const base = "teacher/" + pub.owner + "/asg/", ix = await cached(base + "index", 15e3);
        const m = ((ix && ix.list) || []).find((x) => x && String(x.code) === code && x.id);
        if (!m) return { st: "nocode" };
        const a = await store.get(base + "a_" + m.id); if (!a) return { st: "nocode" };
        const d = isFix ? (a.fixOf ? await store.get(base + "a_" + a.fixOf) : null) : a;
        const f = isFix ? a : (a.fixId ? await store.get(base + "a_" + a.fixId) : null);
        if (!d || !f || !C.isTest(d.type) || !C.fixAhead(f) || d.del || f.del || f.fixOf !== d.id || d.fixId !== f.id || !okCode(d.code) || !okCode(f.code)) return { st: "nocode" };
        if (String(f.code) !== (isFix ? code : String(pub.fx)) || (!isFix && String(d.code) !== code)) return { st: "nocode" };
        const fx = String(f.code);
        if (f.status !== "open") return { st: "closed", fx };

        const per = me.per, t = now();
        const names = namesFrom(per, isFix ? await store.get("asg/" + d.code) : pub, isFix ? pub : await store.get("asg/" + fx), d);
        if (!names) return { st: "page", fx };

        // her test, scored as the teacher's page scores it (scored(d) in js/assignPage.js), for her period only
        // Dec 17 (Eddie, 4th period): paper results follow the student's name too (renumber), as on the teacher's page
        const ext = C.renumber(E.extEntries(d).filter((e) => e && e.data && e.data.per === per), names), pk = E.paperKeysAt(d, ext);
        const dev = C.renumber(await entriesOf(d.code, per), names).filter((e) => !(pk.size && e.data && pk.has(e.data.per + "|" + e.data.ni)));
        const rows = C.scoreRows(d, C.joinEntries(dev.concat(ext), names, { test: true }));
        const fr = (f.res && Array.isArray(f.res.rows) && f.res.rows) || [];
        rows.forEach((r) => { const x = fr.find((y) => y && y.key === r.key); if (x && x.after != null) r.withFix = Math.round(Math.max(r.grade, x.after) * 1e4) / 1e4; });
        let row;
        if (isFix) { const mk = C.joinEntries(C.renumber([{ id: uid, data: me }], names), names, {})[0]; row = mk ? rows.find((r) => r.key === mk.key) : null; }
        else row = rows.find((r) => r.ids.includes(uid));
        if (!row || !C.finished(d, row, t)) return { st: "notdone", fx };
        if (!C.fixReady(d, row, t)) return { st: "wait", fx, done: 1 };

        // her corrections (handOut): the questions she missed, with the key, to each of her Chromebooks and her k copy
        const mine = C.missedByStudent(d, [row])[row.key] || null;
        const fdoc = C.fixDoc(Object.assign({}, f, { skills: d.skills }), mine, t, C.fixHold(d, t));
        const onFix = row.ni >= 0 ? C.renumber(await entriesOf(fx, per), names).filter((e) => e.data.per === row.per && +e.data.ni === row.ni).map((e) => e.id) : [];
        const devs = row.ids.filter((id) => !E.isExtId(id));
        const want = [...new Set(devs.concat(onFix, isFix ? [uid] : []))].map((id) => ["asg/" + fx + "/r/" + id, fdoc]);
        if (row.per && row.ni >= 0) want.push(["asg/" + fx + "/k/" + row.per + "|" + row.ni, fdoc]);
        // her test result, when the page would send it (autoRelease, or relSend after a Release button)
        const res = C.shownOf(d) === "none" ? (d.rel && d.rel !== "none" ? C.resultDoc(d, row, d.rel, t) : null) : C.releaseDue(d, row, t) ? C.resultDoc(d, row, null, t) : null;
        if (res) devs.forEach((id) => want.push(["asg/" + d.code + "/r/" + id, res]));

        const have = await Promise.all(want.map(([p]) => store.get(p)));
        const todo = want.filter((_, j) => !have[j]);
        await Promise.all(todo.map(([p, doc]) => store.set(p, JSON.parse(JSON.stringify(doc)))));
        return { st: "ok", fx, n: mine ? mine.q.length : 0, done: 1, made: todo.length };
    };
}
