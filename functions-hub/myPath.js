/* ==========================================
   Anchor Board — My Path: a student's own readiness (Dec 22 2026, op "mypath").

   Her lighthouse is about her from the moment she walks in, so what it shows is worked out here from the class's saved
   scores, not from whether the teacher has opened a page lately. The rules are the site's own (js/pathScores.js and what
   it imports, copied into shared/ by tools/hub/share-scoring.mjs), so it always agrees with the teacher's Test readiness.

   Few reads, fewer saves: a period's lines are worked out together the first time someone in it walks in after something
   changed (a new set or game, a name on the class list), and again if the last time was over FRESH ago. They are kept in
   one document, teacher/{uid}/hubReady/{period}: { at, sig, cls, kids: { [short name]: { s, f, w, n } } }. That is about one
   or two saves a period a day, and none at all when nothing changed. Everyone else that day costs one shared read.
   A student is handed only their own line. The teacher's rules keep that document private (teacher/{uid}/**).

   If the working out fails, the last kept lines are used and the server's log says why; the lobby never shows an error for it.
========================================== */
import * as K from "./core.js";

export const FRESH = 2 * 3600e3, MOST_SETS = 400, MOST_GAMES = 200;

/** store, opts: { now(), cached(path, ms), keep(path, data) (what cached hands out next), load() -> Promise<js/pathScores.js>, oops(what, e) } */
export function makeMyPath(store, opts) {
    const { now, cached, oops } = opts, load = opts.load, running = new Map(), checked = new Map(), failed = new Map();   // checked: when this server last worked a period out

    async function workOut(uid, per, cls, was, sig, ix, px) {
        const S = await load(), base = "teacher/" + uid + "/", all = async (list, pre) => (await Promise.all(list.map((m) => store.get(base + pre + m.id)))).filter(Boolean);
        const [ros, prof, paths, imports, details] = await Promise.all([cached(base + "rosters/all", 60e3), store.get(base + "profiles/" + K.perKey(per)), store.get(base + "paths/" + K.perKey(per)), all(ix, "data/i_"), all(px, "progress/g_")]);
        const roster = ((ros && ros.periods && ros.periods[per]) || []).filter((x) => typeof x === "string" && x.trim());
        const kids = S.periodLines({ cls, per, roster, names: K.shortNames(roster), imports, details, prof, wish: (paths && paths.kids) || {}, today: K.dayUTC(now()) });
        // the same as what is kept: only the time moves on, and not even that until it is old
        const doc = { at: now(), sig, cls, kids }, path = base + "hubReady/" + K.perKey(per);
        if (!was || was.sig !== sig || was.cls !== cls || JSON.stringify(sorted(was.kids)) !== JSON.stringify(sorted(kids)) || now() - was.at > 20 * 3600e3) await store.set(path, doc);
        return doc;
    }
    const sorted = (o) => Object.entries(o || {}).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => [k, v.s, v.f, v.w, v.n]);

    /** The period's lines, fresh enough to show. */
    async function linesOf(uid, per, cls) {
        const key = uid + "|" + per + "|" + cls, base = "teacher/" + uid + "/", path = base + "hubReady/" + K.perKey(per);
        if (running.has(key)) return running.get(key);   // the class walks in together: worked out once
        const job = (async () => {
            const [was, di, pi, ros] = await Promise.all([cached(path, 60e3), cached(base + "data/index", 60e3), cached(base + "progress/index", 60e3), cached(base + "rosters/all", 60e3)]);
            const mine = (l) => (Array.isArray(l) ? l : []).filter((m) => m && m.id && m.period === per), ix = mine(di && di.imports).slice(-MOST_SETS), px = mine(pi && pi.games).slice(-MOST_GAMES);
            const S = await load(), sig = S.sign([1, cls, (ros && ros.periods && ros.periods[per]) || [], ix, px]), t = now();
            if (t - (failed.get(key) || -1e12) < 60e3) return was;   // it just failed: tried again in a minute
            if (was && was.sig === sig && t - Math.max(+was.at || 0, checked.get(key) || 0) < FRESH) return was;
            try { const doc = await workOut(uid, per, cls, was, sig, ix, px); checked.set(key, t); failed.delete(key); opts.keep(path, doc); return doc; }
            catch (e) { oops("My Path lines", e); failed.set(key, t); return was; }
        })();
        running.set(key, job); const done = () => running.delete(key); job.then(done, done);
        return job;
    }

    /** One student's part: { me: { s, f, w, n } or null, t: the class's started standards }. */
    return async function part(uid, per, cls, nm) {
        const S = await load(); if (!S.hasMap(cls)) return { me: null, t: "" };   // a class with no ACAP blueprint has no My Path
        const [doc, marks] = await Promise.all([linesOf(uid, per, cls), cached("teacher/" + uid + "/standards/progress", 300e3).catch(() => null)]);
        const own = doc && doc.cls === cls && doc.kids && Object.prototype.hasOwnProperty.call(doc.kids, nm) ? doc.kids[nm] : null;
        return { me: own ? K.cleanReady(own) : null, t: S.startedOf(cls, marks) };
    };
}
