/* ==========================================
   Anchor Board — test accommodations (Dec 11, Eddie: "give accommodations like 3 answer choices instead of 4, extra
   time, etc." and a quiet clock in the top right from the time limit he sets).

   Set once per student, in one place: Students > Work > Accommodations (fluency.html?view=extra). Kept private:
     teacher/{uid}/flu/setup   xt { "<period>|<short name>": 1.5 }   extra time (shared with Fact Blitz, as before)
     teacher/{uid}/flu/acc     s  { "<period>|<short name>": { c3, ra, bt, br, calc } }   the rest
     teacher/{uid}/asg/accsent what was last sent to each open quiz or test (so nothing is written twice)
   Sent to each student with an accommodation, on each open quiz or test that takes answers here:
     asg/{code}/a/{period}|{roster number}   only that student's Chromebook can read it (firestore.rules), so
                    classmates never see who has what, and nothing about it is on the shared assignment.
   3 choices: the teacher's page (which has the key) takes away wrong choices on each question this student sees,
   never the right one, until 3 are left. The student's page never gets the key.
========================================== */

/** The accommodations, in the order the page shows them. Extra time is first and has its own picker. */
export const FLAGS = [["c3", "3 choices"], ["ra", "Read aloud"], ["bt", "Bigger text"], ["br", "Breaks"], ["calc", "Calculator"], ["mult", "Multiplication chart"]];
export const BREAKS = 2;   // breaks a student with Breaks can take on one quiz or test
export const keyOf = (per, nm) => per + "|" + nm;

/** One student's accommodations: { xt?, c3?, ra?, bt?, br?, calc? } with only what's on, or null. */
export function flagsOf(acc, setup, per, nm) {
    const k = keyOf(per, nm), a = ((acc && acc.s) || {})[k] || {}, xt = +(((setup && setup.xt) || {})[k]) || 1, o = {};
    if (xt > 1) o.xt = xt;
    FLAGS.forEach(([f]) => { if (a[f]) o[f] = 1; });
    return Object.keys(o).length ? o : null;
}
/** How many of a period's students have any accommodation. */
export const countIn = (acc, setup, per, names) => (names || []).filter((nm) => nm && flagsOf(acc, setup, per, nm)).length;

const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h; };

/** The wrong choices to take away from one question so 3 are left (none when it has 3 or fewer, or the key is
    missing). item: the full problem with its answer. shown: the same problem as the student's page shows it (its
    choices' words are what the page matches; they're in the same order as item's). Same pick every time. */
export function dropsFor(C, item, seed, shown) {
    const ch = item && Array.isArray(item.ch) ? item.ch.map(String) : [];
    const vis = shown && Array.isArray(shown.ch) && shown.ch.length === ch.length ? shown.ch.map(String) : ch;
    if (ch.length <= 3 || item.a == null || item.a === "") return [];
    const right = ch.map((t, j) => (C.isRight(item, t) ? j : -1)).filter((j) => j >= 0); if (right.length !== 1) return [];   // can't tell which is right: leave it alone
    const wrong = ch.map((t, j) => j).filter((j) => j !== right[0] && vis[j] !== vis[right[0]]);
    wrong.sort((x, y) => hash(seed + "|" + ch[x]) - hash(seed + "|" + ch[y]));
    return wrong.slice(0, ch.length - 3).map((j) => vis[j]);
}

/** What each student with an accommodation gets on one open quiz or test: { "<period>|<roster number>": {...} }.
    def: the teacher's private copy (with the key). pub: the shared assignment (its name list). */
export function studentDocs(C, def, pub, acc, setup) {
    const out = {}; if (!def || !pub || !C.isTest(def.type) || (def.opts && def.opts.noAcc)) return out;
    Object.entries(pub.names || {}).forEach(([per, list]) => (list || []).forEach((nm, ni) => {
        if (!nm) return; const f = flagsOf(acc, setup, per, nm); if (!f) return;
        const d = Object.assign({}, f);
        if (f.c3) {
            const seed = C.seedOf(def.code, per, "#" + ni), idx = C.testItems(def.skills || [], seed, { code: def.code, per, ni }), view = C.testView(pub, per, ni, seed), drop = {};
            (def.skills || []).forEach((sk, k) => {
                const it = idx[k] >= 0 ? C.itemAt(sk, idx[k]) : null, v = view[k];
                if (!it || !v || +v.i !== idx[k]) return;   // the student's page would show another problem: leave it
                const x = dropsFor(C, it, seed + "|" + k, v.it); if (x.length) drop[k] = x;
            });
            if (Object.keys(drop).length) d.drop = drop;
        }
        out[per + "|" + ni] = d;
    }));
    return out;
}

/** A path read once. */
const once = (store, path) => new Promise((res) => {
    let done = false, un = null;
    un = store.watch(path, (s) => { if (done || s.pending) return; done = true; res(s.exists ? s.data : null); if (un) setTimeout(un, 0); }, () => { if (!done) { done = true; res(null); } });
});

/** Send every open quiz or test its students' accommodations (and take back what changed). Safe to call often:
    a test whose accommodations didn't change is skipped. Quiet on failure (the next call tries again). */
let running = null, again = false;
export function syncAll(o) {
    if (running) { again = true; return running; }
    running = run(o).catch(() => {}).then(() => { running = null; if (again) { again = false; return syncAll(o); } return null; });
    return running;
}
async function run({ C, store, rooms, index }) {
    const list = (index || []).filter((x) => x && x.id && x.code && x.status === "open" && C.isTest(x.type));
    const [acc, setup, sentDoc] = await Promise.all([once(store, "flu/acc"), once(store, "flu/setup"), once(store, "asg/accsent")]);
    const sent = Object.assign({}, (sentDoc && sentDoc.s) || {}); let changed = false;
    for (const x of list) {
        const def = await once(store, "asg/a_" + x.id); if (!def || def.status !== "open" || def.code !== x.code) continue;
        let pub = null; try { pub = await rooms.get("asg/" + def.code); } catch (e) { pub = null; }
        if (!pub) continue;
        const docs = studentDocs(C, def, pub, acc, setup), sig = String(hash(JSON.stringify(docs))), was = sent[def.code];
        if (was && was.sig === sig) continue;
        const keys = Object.keys(docs), writes = keys.map((k) => ({ path: "asg/" + def.code + "/a/" + k, data: Object.assign({ at: Date.now() }, docs[k]) }));
        ((was && was.keys) || []).forEach((k) => { if (!docs[k]) writes.push({ path: "asg/" + def.code + "/a/" + k, del: true }); });
        if (writes.length) await rooms.many(writes);
        sent[def.code] = { sig, keys }; changed = true;
    }
    // forget tests that are no longer open (their accommodations stay with them, unused)
    const open = new Set(list.map((x) => x.code));
    Object.keys(sent).forEach((c) => { if (!open.has(c)) { delete sent[c]; changed = true; } });
    if (changed) await store.save("asg/accsent", { s: sent, at: Date.now() });
}
