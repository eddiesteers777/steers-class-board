/* ==========================================
   Anchor Board — the bell ringer students start themselves (Dec 23 2026). Eddie: "a way for the kids to go straight into the activity for the day,
   like the bell ringer". They open the day's bell ringer from the lobby, at their own pace, while the teacher takes attendance.

   The questions are the ones posted on the class page for that day, and only those: a problem in the teacher's private week that isn't posted is never
   shown. The answers come from that private week (teacher/{uid}/weekfiles/{week}) and stay on this server: a page only ever hears right or not yet.
   Two tries a problem; the first one is the score. A question whose answer isn't something to mark by itself ("Explain ...") is done on paper: they say
   they did it, and it is never scored.

   Off until the teacher turns it on for a period (hubTeach.bell[per].on, the Remote's Student hub card). Time's up closes it for that day (.x).

   Kept: teacher/{uid}/hubBell/{period} { d: { "<day>": { at, t0, f, ps: [{ k, n, std }], kids: { "<name>": { "<problem>": [first, tries, now] } } } } },
   one save an answer, the last three days. From there the scores go where live notes' bell ringers already go (js/bellScores.js, copied into shared/):
   one Class Data set for the period and day, first marked answer only, joined with what live notes marked that day. At most one of those every ten
   minutes, when everyone is done, and when the day is over.
========================================== */
import { createHash } from "node:crypto";
import * as K from "./core.js";
import * as L from "./lobby.js";

export const TRIES = 2, MOST = 8, KEEP_MS = 10 * 60e3, DAYS = 3;
const plain = (q) => String(q || "").replace(/\[\[[\s\S]*?\]\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);
const money = (s) => String(s == null ? "" : s).replace(/§/g, "$");
const list = (x) => (Array.isArray(x) ? x : x && Array.isArray(x._a) ? x._a : []);
const isObj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const sha = (s, n) => createHash("sha256").update(String(s)).digest("hex").slice(0, n);
/** The posted question with its choices taken out of the line, as js/siteWeek.js prints them ("Which ...   A) one   B) two"), or no choices. */
export function choicesIn(q) {
    const s = String(q || ""), i = s.search(/\s{2,}A\) /); if (i < 0) return { q: s, ch: [] };
    const ch = s.slice(i).split(/\s{2,}[A-E]\) /).map((x) => x.trim()).filter(Boolean); return ch.length >= 2 ? { q: s.slice(0, i).trim(), ch } : { q: s, ch: [] };
}
/** Is this answer something a page can take and mark: a number, a value, a pair, an expression, one or two words? */
export const markable = (a) => { const t = String(a || "").trim(); return !!t && t.length <= 40 && t.split(/\s+/).filter((w) => /[A-Za-z]{2,}/.test(w)).length <= 3; };
const NUMERIC = /^(?:[a-z]\s*=\s*)?[−-]?\s*[$§]?\s*[−-]?[\d.,/{} ]+(?:%|°[CF]?| [a-zA-Z][a-zA-Z .²³]{0,24})?$/;
/** The standards bank file a problem came from, by its standard ("8.5", "Alg I.6"), or "". */
export const bankOf = (std) => { const s = String(std || "").replace(/^AL\s+/, ""); return /^Alg II\./.test(s) ? "alg2" : /^Alg I\./.test(s) ? "alg1" : /^Geo\./.test(s) ? "geo" : /^AFM\./.test(s) ? "afm" : /^MM\./.test(s) ? "mm" : /^Precalc\./.test(s) ? "precalc" : (/^([6-8])\./.exec(s) || [])[1] ? "g" + s[0] : ""; };

/** The day's problems, ready to ask. posted: the day on the class page; mine: the same day in the teacher's week; bank(id, std) -> the bank's problem or null.
    [{ k, id, n, std, q, a, al, ch, own }]. own: done on paper, never scored. id: what the page calls it (nothing about the bank in it). */
export function bellItems(posted, mine, stdOf, bank = () => null) {
    const have = list(mine && mine.problems).filter((p) => p && p.q), out = [];
    list(posted && posted.problems).slice(0, MOST).forEach((p, i) => {
        const q0 = String((p && p.q) || ""), t = plain(q0), m = t ? have.find((x) => plain(x.q) === t && String(x.a == null ? "" : x.a).trim()) : null; if (!m) return;
        const b = m.bankId ? bank(m.bankId, m.std) : null, cut = choicesIn(q0), a = money(m.a), same = b && money(b.a).trim() === a.trim();
        let ch = cut.ch.map(money); if (!ch.length && same && !NUMERIC.test(a.trim()) && list(b.choices).length >= 2) ch = list(b.choices).map(money);
        if (ch.length && !ch.some((c) => c.trim() === a.trim())) ch = [];
        const k = String(m.bankId || t); if (out.some((x) => x.k === k)) return;
        out.push({ k, id: sha(k + "|" + t, 10), n: i + 1, std: stdOf(m), q: ch.length ? money(cut.q) : money(q0), a, al: same ? list(b.also).map(money) : [], ch, own: !ch.length && !markable(a) });
    });
    return out;
}
/** One period's day from its document. */
export const dayIn = (doc, day) => (isObj(doc) && isObj(doc.d) && isObj(doc.d[day]) ? doc.d[day] : null);
export const mineIn = (rec, nm) => (rec && isObj(rec.kids) && isObj(rec.kids[nm]) ? rec.kids[nm] : {});
const overFor = (r) => !!r && (r[2] === 1 || r[1] >= TRIES);
/** How far one student is: { n: problems, done, first: right the first time, of: how many are scored }. */
export function tally(items, mine) { const r = items.map((x) => mine[x.id]); return { n: items.length, done: r.filter(overFor).length, first: items.filter((x, i) => !x.own && r[i] && r[i][0] === 1).length, of: items.filter((x) => !x.own).length }; }
/** The class's day as a Class Data set (js/bellScores.js), or null when there is nothing to keep. */
export function setOf(BS, rec, day, per, roster, short, now) {
    const ps = list(rec && rec.ps).filter((p) => p && p.std && p.k); if (!ps.length) return null; const rows = [];
    Object.entries(rec.kids || {}).forEach(([nm, m]) => { const s = BS.lineFor(nm, roster, short); if (!s || rows.some((r) => r.s === s)) return; const v = ps.map((p) => (m[p.id] ? (m[p.id][0] === 1 ? 1 : 0) : null)); if (v.some((x) => x != null)) rows.push({ s, v }); });
    if (!rows.length) return null;
    return { id: BS.setId(day, per), title: "Bellringer, " + new Date(day + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }), std: "", skill: "", date: day, source: "Bellringer", kind: "bell", period: per,
        items: ps.map((p) => "Problem " + p.n + " (" + p.std + ")"), istd: ps.map((p) => p.std), pk: ps.map((p) => p.k), rows: rows.sort((a, b) => a.s.localeCompare(b.s)), at: now };
}
/** The teacher's switch for a period: { on, x: closed for that day }. */
export const bellSet = (teach, per, day) => { const b = teach && isObj(teach.bell) && isObj(teach.bell[per]) ? teach.bell[per] : {}; return { on: b.on === true, x: !!day && b.x === day }; };

/** store, opts: { now(), cached(path, ms), keep(path, data), load() -> { C: assignCore, BS: bellScores }, bankFile(name) -> [problems], roster(uid, per) -> [lines], no(code, msg), oops(what, e) } */
export function makeBell(store, opts) {
    const { now, cached, load, bankFile, no, oops } = opts, made = new Map(), at = (uid, per) => "teacher/" + uid + "/hubBell/" + K.perKey(per);

    /** The day's problems for a class, kept five minutes. */
    async function itemsOf(uid, cls, day) {
        const key = uid + "|" + cls + "|" + day, c = made.get(key); if (c && now() - c.at < 300e3) return c.items;
        const keep = (items) => { made.set(key, { at: now(), items }); if (made.size > 300) made.clear(); return items; };
        if (!cls) return []; const w = L.weekFor(await cached("pub/" + uid, 600e3), day), i = w ? Math.round((Date.parse(day) - Date.parse(w.monday)) / 864e5) : -1; if (i < 0 || i > 4) return keep([]);
        const pub = await cached("pub/" + uid + "/weeks/" + w.id, 600e3), dayOf = (x) => { const k = x && isObj(x.classes) ? x.classes[cls] : null; return k ? list(k.days)[i] : null; }, posted = dayOf(pub); if (!list(posted && posted.problems).length) return keep([]);
        const file = await store.get("teacher/" + uid + "/weekfiles/" + w.id); let wk = null; try { wk = file && file.json ? JSON.parse(file.json) : null; } catch (e) { wk = null; } const mine = dayOf(wk); if (!mine) return keep([]);
        const { BS } = await load(), names = [...new Set(list(mine.problems).filter((p) => p && p.bankId).map((p) => bankOf(BS.stdOf(p))).filter(Boolean))], ids = new Map();
        for (const n of names) { try { (await bankFile(n)).forEach((x) => { if (x && x.id) ids.set(x.id, x); }); } catch (e) { oops("bell ringer choices", e); } }
        return keep(bellItems(posted, mine, BS.stdOf, (id) => ids.get(id) || null));
    }
    const shown = (items, nm) => items.map((x) => ({ id: x.id, n: x.n, q: x.q, own: x.own, ch: x.ch.slice().sort((a, b) => (sha(nm + x.id + a, 8) < sha(nm + x.id + b, 8) ? -1 : 1)) }));

    /** The scores go to Class Data. all: everyone on the list is done. Rare: see due(). */
    async function put(uid, per, day) {
        const { BS } = await load(), path = at(uid, per), t = now();
        const rec = await store.tx(path, (cur) => { const r = dayIn(cur, day); if (!r || !(r.at > (+r.f || 0))) return { data: null, out: null }; return { data: Object.assign({}, cur, { d: Object.assign({}, cur.d, { [day]: Object.assign({}, r, { f: t }) }) }), out: r }; }); if (!rec) return;
        try {
            const roster = await opts.roster(uid, per), set = setOf(BS, rec, day, per, roster, K.shortNames(roster), t); if (!set) return;
            const old = await store.get("teacher/" + uid + "/data/i_" + set.id); if (old && old.removed) return;   // the teacher took that day's set off Class Data: it stays off
            await BS.putSets((p, fn) => store.tx("teacher/" + uid + "/" + p, (cur) => { const nx = fn(cur); return { data: nx, out: nx }; }), [set]);
        } catch (e) { oops("bell ringer scores", e); await store.tx(path, (cur) => { const r = dayIn(cur, day); return r ? { data: Object.assign({}, cur, { d: Object.assign({}, cur.d, { [day]: Object.assign({}, r, { f: 0 }) }) }), out: 1 } : { data: null, out: 0 }; }).catch(() => 0); }
    }
    /** Which days are due to go: any older day with something new, and this one when it has been a while or all are done. */
    const due = (doc, day, all) => Object.entries((doc && doc.d) || {}).filter(([k, r]) => r && r.at > (+r.f || 0) && (k < day || (k === day && (all || now() - Math.max(+r.f || 0, +r.t0 || 0) >= KEEP_MS)))).map(([k]) => k);
    async function settle(uid, per, doc, day, all) { for (const k of due(doc, day, all)) await put(uid, per, k).catch((e) => oops("bell ringer scores", e)); }

    return {
        itemsOf,
        /** For the lobby: null, or { n, done, x }. */
        async brief(uid, per, cls, nm, day, teach) {
            const b = bellSet(teach, per, day); if (!b.on || b.x) return null; const items = await itemsOf(uid, cls, day); if (!items.length) return null;
            return tally(items, mineIn(dayIn(await cached(at(uid, per), 5e3), day), nm));
        },
        /** Everything the page needs to start or go on. */
        async open(x, day, teach) {
            const b = bellSet(teach, x.per, day), items = b.on && !b.x ? await itemsOf(x.uid, x.cls || "", day) : []; if (!items.length) return { off: true };
            const m = mineIn(dayIn(await store.get(at(x.uid, x.per)), day), x.nm); return { day, items: shown(items, x.nm).map((q, i) => Object.assign(q, { m: m[items[i].id] || null })) };
        },
        /** One answer. -> { ok, m: [first, tries, now], left } or { off } (time's up) or { new } (the teacher changed the problems). */
        async answer(x, day, d, teach, names) {
            const b = bellSet(teach, x.per, day), items = b.on && !b.x ? await itemsOf(x.uid, x.cls || "", day) : []; if (!items.length) return { off: true };
            const it = items.find((q) => q.id === d.id); if (!it) return { new: true };
            const y = String(d.y == null ? "" : d.y).trim().slice(0, 240); if (!it.own && !y) no("invalid-argument", "Put an answer in first.");
            const { C } = await load(), right = it.own || C.isRight({ a: it.a, al: it.al, ch: it.ch }, y), path = at(x.uid, x.per), t = now();
            const r = await store.tx(path, (cur) => {
                const doc = isObj(cur) && isObj(cur.d) ? cur : { d: {} }, was = dayIn(doc, day) || { t0: t, f: 0, kids: {} }, m = mineIn(was, x.nm), o = m[it.id]; if (overFor(o)) return { data: null, out: { m: o, doc } };
                const n = o ? [o[0], o[1] + 1, right ? 1 : 0] : [right ? 1 : 0, 1, right ? 1 : 0], ps = items.map((q) => ({ id: q.id, k: q.k, n: q.n, std: q.own ? "" : q.std })).concat(list(was.ps).filter((p) => p && !items.some((q) => q.id === p.id))).slice(0, 24);
                const rec = Object.assign({}, was, { at: t, ps, kids: Object.assign({}, was.kids, { [x.nm]: Object.assign({}, m, { [it.id]: n }) }) }), d2 = Object.assign({}, doc.d, { [day]: rec }), days = Object.keys(d2).sort();
                while (days.length > DAYS) { const k = days.find((q) => q !== day); if (!(d2[k].at > (+d2[k].f || 0)) || days.length > DAYS + 3) delete d2[k]; days.splice(days.indexOf(k), 1); }
                return { data: Object.assign({}, doc, { d: d2 }), out: { m: n, doc: { d: d2 } } };
            });
            opts.keep(path, r.doc); const rec = dayIn(r.doc, day), all = !!rec && names.length > 0 && names.every((q) => tally(items, mineIn(rec, q)).done === items.length);
            return { out: { ok: r.m[2] === 1, m: r.m, left: overFor(r.m) ? 0 : TRIES - r.m[1] }, after: () => settle(x.uid, x.per, r.doc, day, all) };
        },
        /** The teacher's card: { on, x, n, kids: [{ nm, done, first }], ps: [{ n, right, of }] }. */
        async card(uid, per, cls, day, teach, names, who) {
            const b = bellSet(teach, per, day), items = await itemsOf(uid, cls, day), out = { on: b.on, x: b.x, n: items.length }; if (!b.on || !items.length) return { out };
            const doc = await cached(at(uid, per), 5e3), rec = dayIn(doc, day), T = names.map((nm) => Object.assign({ nm }, tally(items, mineIn(rec, nm))));
            out.fin = T.filter((q) => q.done === q.n).length; out.going = T.filter((q) => q.done > 0 && q.done < q.n).length; out.of = names.length;
            if (who) { out.not = T.filter((q) => q.done < q.n).map((q) => q.nm); out.ps = items.map((x) => { const v = Object.values((rec && rec.kids) || {}).map((m) => m[x.id]).filter(Boolean); return { n: x.n, own: x.own, right: v.filter((r) => r[0] === 1).length, of: v.length }; }); }
            return { out, after: () => settle(uid, per, doc, day, false) };
        },
    };
}
