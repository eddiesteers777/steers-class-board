/* ==========================================
   Anchor Board — Student hub server: a student's record stays theirs when the class list changes (Dec 22).

   A hub record is found by period and short name ("Ava R."), so before this a change on the Rosters page could hand it to
   someone else or lose it: a new "Ava R." placed above the first one took over her code, tokens and XP; a new student with
   a name that had left got the old record; a rename or a move to another period started the student over.

   Now Rosters (js/rosterCare.js) works out who each name was before the save, asks the teacher when it can't tell, and
   the server moves the records in the same transaction that saves the names, so either both happen or neither does.
   Nothing is ever deleted: a record a new student would have landed on is put away in hubLeft and can be given back.

   What moves: hubKids (code, tokens, Store, page look), the student's sign-ins (hubSess), their game record (profiles
   kids[key]: XP, levels, Arcade, character), their My path steps (hubPaths) and, inside the same period, their place in a group
   with its own game work (hubTeach gwx, games.js; Dec 25). Not assignments: those keep the name they
   were done under, and hubKids.was remembers it so the hub still finds them.
     hubLeft/{id} = { uid, per, nm, at, hub (the hubKids document or null), kid (the game record or null) }   server only
     hubKids .was = [{ n: a name they had in this period, at: until when }], .from = when a new student took over a name
========================================== */
import { randomInt } from "node:crypto";
import * as K from "./core.js";
import { regroup } from "./games.js";

export const MOVES_MAX = 80;
/** A new record's sign-in number starts somewhere random, so an old Chromebook's sign-in can never fit it. */
export const newGen = () => randomInt(1, 1e9);
const clone = (x) => (x == null ? null : JSON.parse(JSON.stringify(x)));
const obj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const okSpot = (s) => obj(s) && K.okPer(s.per) && K.okName(s.nm) && !!K.kidKey(s.nm);
const dayMs = (d) => (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? Date.parse(d + "T12:00:00Z") : 0);
/** Is there anything in this record worth keeping (a code, tokens, XP, a character)? */
const hasHub = (h) => !!h && !!(h.h || h.tk || h.st);
const hasKid = (k) => !!k && !!(+k.xp > 0 || +k.g > 0 || k.lk || k.ar || Object.keys(k.t || {}).length || Object.keys(k.fl || {}).length);
const lastOf = (h, k) => Math.max((h && +h.lastAt) || 0, (h && +h.setAt) || 0, dayMs(k && k.ld), dayMs(k && k.ar && k.ar.d));

/** The class lists the page sent, checked: { period: [name lines] }, or null. */
export function cleanPeriods(p) {
    if (!obj(p) || Object.keys(p).length > 24) return null;
    const out = {};
    for (const [per, list] of Object.entries(p)) {
        if (!K.okPer(per) || !Array.isArray(list) || list.length > 60 || !list.every((x) => typeof x === "string" && x.length <= 120)) return null;
        out[per] = list.map((x) => x.trim().replace(/\s+/g, " ")).filter(Boolean);
    }
    return out;
}

export function makeRosterMove(store, { now, no, clear }) {
    const rosterPath = (uid) => "teacher/" + uid + "/rosters/all";
    const profPath = (uid, per) => "teacher/" + uid + "/profiles/" + K.perKey(per), pathPath = (uid, per) => "teacher/" + uid + "/hubPaths/" + K.perKey(per);
    const idOf = (uid, s) => K.kidDocId(uid, s.per, s.nm);

    /** Records left behind that a name about to be added might belong to: the same first name, no longer on a list. Reads only. */
    async function check(uid, adds) {
        const want = (Array.isArray(adds) ? adds : []).filter(okSpot).slice(0, 200);
        if (!want.length) return { found: [] };
        const r = await store.get(rosterPath(uid)), periods = (r && r.periods) || {}, held = new Set();
        Object.keys(periods).filter(K.okPer).forEach((per) => K.rosterNames(periods, per).forEach((nm) => held.add(idOf(uid, { per, nm }))));
        const pers = [...new Set(Object.keys(periods).concat(want.map((a) => a.per)))].filter(K.okPer).slice(0, 12), recs = new Map();
        await Promise.all(pers.map(async (per) => {
            const [hubs, prof] = await Promise.all([store.query("hubKids", [["uid", uid], ["per", per]]), store.get(profPath(uid, per))]);
            hubs.forEach((x) => { if (hasHub(x.data)) recs.set(x.id, { per, nm: x.data.nm, hub: x.data, kid: null }); });
            Object.entries((prof && prof.kids) || {}).forEach(([key, kid]) => {
                const id = uid + "_" + K.perKey(per) + "_" + key; if (!key || !hasKid(kid)) return;
                const was = recs.get(id); if (was) was.kid = kid; else recs.set(id, { per, nm: String(kid.nm || key), hub: null, kid });
            });
        }));
        const left = (await store.query("hubLeft", [["uid", uid]])).map((x) => ({ left: x.id, per: x.data.per, nm: x.data.nm, hub: x.data.hub, kid: x.data.kid }));
        const first = (nm) => K.normName(nm).split(" ")[0], free = [...recs].filter(([id]) => !held.has(id)).map(([id, x]) => Object.assign({ id }, x)).concat(left);
        const found = [];
        want.forEach((a) => {
            const id = idOf(uid, a), c = free.filter((x) => x.id === id || first(x.nm) === first(a.nm))
                .map((x) => Object.assign({ per: x.per, nm: x.nm, last: lastOf(x.hub, x.kid), tk: K.tkSlim(x.hub && x.hub.tk).n, xp: Math.floor((x.kid && +x.kid.xp) || 0) }, x.left ? { left: x.left } : {}, x.id === id ? { here: 1 } : {}))
                .sort((p, q) => (q.here || 0) - (p.here || 0) || q.last - p.last).slice(0, 5);
            if (c.length) found.push({ per: a.per, nm: a.nm, c });
        });
        return { found };
    }

    /**
     * Save the class lists and move the records, all or nothing.
     * at: the stamp of the lists the page started from (another screen's save since then stops this one).
     * moves: [{ f: { per, nm } | { left }, t: { per, nm } }]   fresh: [{ per, nm }] new students, who start with an empty record.
     * hubOnly (the first-names switch): the lists and game records are already renamed; only codes, tokens and sign-ins move.
     */
    async function apply(uid, d) {
        const only = d.hubOnly === true, periods = only ? null : cleanPeriods(d.periods);
        if (!only && !periods) no("invalid-argument", "Those class lists couldn't be saved. Reload the page and try again.");
        const mv = Array.isArray(d.moves) ? d.moves : [], fr = Array.isArray(d.fresh) ? d.fresh : [];
        const okMove = (m) => obj(m) && okSpot(m.t) && (okSpot(m.f) || (obj(m.f) && typeof m.f.left === "string" && /^[^/]{1,200}$/.test(m.f.left)));
        if (mv.length > MOVES_MAX || fr.length > 400 || !mv.every(okMove) || !fr.every(okSpot)) no("invalid-argument", "Those changes couldn't be saved. Reload the page and try again.");
        const t = now();
        const out = await store.many(async (tx) => {
            const ros = await tx.get(rosterPath(uid));
            if (!only && ((ros && +ros.at) || 0) !== (+d.at || 0)) return { stale: 1 };
            const lists = only ? (ros && ros.periods) || {} : periods, onNew = (s) => K.rosterNames(lists, s.per).includes(s.nm);
            const moves = mv.map((m) => ({ f: m.f, t: m.t, fid: m.f.left ? "" : idOf(uid, m.f), tid: idOf(uid, m.t) })), fresh = fr.map((s) => ({ t: s, tid: idOf(uid, s) }));
            const tids = moves.concat(fresh).map((m) => m.tid), fids = moves.map((m) => m.f.left || m.fid);
            if (new Set(tids).size !== tids.length || new Set(fids).size !== fids.length || !moves.concat(fresh).every((m) => onNew(m.t))) no("invalid-argument", "Two of those names are the same. Give each student a name of their own.");

            // everything is read first (a transaction's rule), then worked out, then written
            const ids = [...new Set(moves.map((m) => m.fid).filter(Boolean).concat(tids))], hub = new Map(), sess = new Map(), left = new Map(), prof = new Map(), path = new Map();
            const pers = [...new Set(moves.flatMap((m) => [m.f.per, m.t.per]).concat(fresh.map((m) => m.t.per)).filter(Boolean))];
            let teach = null; await Promise.all([
                tx.get("hubTeach/" + uid).then((x) => { teach = x; }),
                ...ids.map(async (id) => { hub.set(id, await tx.get("hubKids/" + id)); }),
                ...moves.filter((m) => m.f.left).map(async (m) => { const x = await tx.get("hubLeft/" + m.f.left); if (x && x.uid === uid) left.set(m.f.left, x); }),
                ...(only ? [] : pers.map(async (per) => { prof.set(K.perKey(per), await tx.get(profPath(uid, per))); path.set(K.perKey(per), await tx.get(pathPath(uid, per))); })),
            ]);
            await Promise.all(ids.filter((id) => hub.get(id)).map(async (id) => { sess.set(id, await tx.query("hubSess", [["kid", id]])); }));

            const kids = new Map(), steps = new Map(), hubOut = new Map(), dirty = new Set(), pathDirty = new Set();
            prof.forEach((x, p) => kids.set(p, Object.assign({}, x && x.kids))); path.forEach((x, p) => steps.set(p, Object.assign({}, x && x.kids)));
            const takeKid = (s) => { const p = K.perKey(s.per), k = kids.get(p), key = K.kidKey(s.nm); if (!k || !Object.prototype.hasOwnProperty.call(k, key)) return null; const v = k[key]; delete k[key]; dirty.add(p); return v; };
            const takeStep = (s) => { const p = K.perKey(s.per), k = steps.get(p); if (!k || !Object.prototype.hasOwnProperty.call(k, s.nm)) return null; const v = k[s.nm]; delete k[s.nm]; pathDirty.add(p); return v; };
            const taken = new Set();
            const src = moves.map((m) => {   // lift every moving record out first, so two students can trade names
                if (m.f.left) { const x = left.get(m.f.left); return x ? { hub: clone(x.hub), kid: clone(x.kid), per: x.per, nm: x.nm } : null; }
                taken.add(m.fid); hubOut.set(m.fid, null);
                return { hub: clone(hub.get(m.fid)), kid: takeKid(m.f), step: takeStep(m.f), per: m.f.per, nm: m.f.nm };
            });
            const kept = [], cleared = new Set();
            const clearSpot = (s, id) => {   // whoever is still at this name isn't on the list any more: put their record away
                const h = taken.has(id) ? null : clone(hub.get(id)), k = takeKid(s); takeStep(s);
                if (!taken.has(id) && hub.get(id)) { hubOut.set(id, null); cleared.add(id); }
                if (hasHub(h) || hasKid(k)) kept.push({ uid, per: s.per, nm: String((h && h.nm) || (k && k.nm) || s.nm).slice(0, 40), at: t, hub: h, kid: k });
                return !!h || !!k || taken.has(id);
            };
            let moved = 0; const sessOut = [];
            moves.forEach((m, i) => {
                clearSpot(m.t, m.tid);
                const x = src[i]; if (!x) return;
                const same = x.per === m.t.per;
                if (x.hub) {
                    const nx = Object.assign({}, x.hub, { uid, per: m.t.per, nm: m.t.nm });
                    if (!same) { delete nx.was; delete nx.from; } else if (!only && x.nm !== m.t.nm) nx.was = K.cleanWas(x.hub.was).filter((w) => w.n !== m.t.nm).concat([{ n: x.nm, at: t }]).slice(-4);
                    hubOut.set(m.tid, nx); moved++;
                    (sess.get(m.fid) || []).forEach((s) => sessOut.push([s.id, same && s.data.t !== 1 ? Object.assign({}, s.data, { nm: m.t.nm, kid: m.tid }) : null]));   // still signed in; another period has its own link
                }
                if (x.kid && !only) { const p = K.perKey(m.t.per); kids.get(p)[K.kidKey(m.t.nm)] = Object.assign({}, x.kid, { nm: m.t.nm }); dirty.add(p); if (!x.hub) moved++; }
                if (x.step && same) { steps.get(K.perKey(m.t.per))[m.t.nm] = x.step; }
            });
            fresh.forEach((m) => { if (clearSpot(m.t, m.tid)) hubOut.set(m.tid, { uid, per: m.t.per, nm: m.t.nm, gen: newGen(), from: t }); });
            cleared.forEach((id) => (sess.get(id) || []).forEach((s) => sessOut.push([s.id, null])));

            hubOut.forEach((x, id) => { if (x) tx.set("hubKids/" + id, x); else if (hub.get(id)) tx.del("hubKids/" + id); });
            sessOut.forEach(([id, x]) => (x ? tx.set("hubSess/" + id, x) : tx.del("hubSess/" + id)));
            kept.forEach((x, i) => tx.set("hubLeft/" + idOf(uid, x) + "_" + t.toString(36) + i, x));
            left.forEach((x, id) => tx.del("hubLeft/" + id));
            dirty.forEach((p) => { const per = pers.find((q) => K.perKey(q) === p); tx.set(profPath(uid, per), Object.assign({ v: 1, per: String(per).slice(0, 20) }, prof.get(p) || {}, { kids: kids.get(p), at: t })); });
            pathDirty.forEach((p) => { const per = pers.find((q) => K.perKey(q) === p); tx.set(pathPath(uid, per), Object.assign({}, path.get(p), { kids: steps.get(p) })); });
            const grouped = teach && regroup(teach, { moves: moves.filter((m) => !m.f.left).concat(moves.filter((m) => m.f.left).map((m) => ({ f: {}, t: m.t }))), fresh: fr }, (per, nm) => K.rosterNames(lists, per).includes(nm), randomInt(1e9, 9e9).toString(36).padStart(6, "0")); if (grouped) tx.set("hubTeach/" + uid, grouped);
            if (!only) tx.set(rosterPath(uid), Object.assign({}, ros || {}, { periods, at: t }));
            return { ok: 1, at: only ? 0 : t, moved, kept: kept.length };
        });
        clear();
        return out;
    }
    return { check, apply };
}
