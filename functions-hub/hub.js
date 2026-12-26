/* ==========================================
   Anchor Board — Student hub, what each call does. index.js hands it the database; the tests hand it a pretend one
   (tools/hub/hub-server.test.mjs), so every path here is tested without Firebase.

   Server-only documents (firestore.rules ends in "allow read, write: if false", so no page can read or write these):
     hubLinks/{link}         one period's link: { uid, per, cls, at }
     hubTeach/{uid}          the teacher's links: { links: { <period>: <link> } }, and arcOff: { <period>: true } for
                             each period with the Arcade turned off, arcAllOff: true when the all-classes Arcade leaderboard is off (Dec 16),
                             hrs: hub hours (Dec 17, core.js cleanHours): outside them style, look, arcade, join, buy, wear and
                             board are refused or empty; work returns hrs { on, open, why, s, e, until },
                             dive: { <period>: { s: standard, at } }, the Depth Finder dive given to a period (Dec 22),
                             gw: { <period>: { id, s, gs, n, lk, at } }, the game work a period has (Dec 25, games.js), gwx: the few students with their own, gws: a word that changes with it,
                             wardOff: { <period>: true } for each period with the Wardrobe (the Store and Make it yours) closed (Dec 22):
                             style, look, buy and wear are refused, work returns wd: false, and game tells open pages
   Written for the teacher's own pages: teacher/{uid}/settings/hubLinks, the same { links } (the board's Student link
   panel reads it for its QR). The rules already let only that teacher (and their linked board screens) read it.
     hubKids/{uid_per_kid}   one student's code: { uid, per, nm, h (scrypt hash), s (salt), gen, fails, failAt, lock,
                             setAt, lastAt, resetAt }, and how they made their page look: st (core.js cleanStyle, or
                             null), stAt, and their tokens: tk (Dec 17, core.js cleanTk). Nothing else about the student.
                             was, from (Dec 22): see rosterMove.js
     hubLeft/{id}            a record a new student would have landed on, put away (Dec 22, rosterMove.js)
     hubRooms/{host's kidDocId} a student's own live game room (Dec 18, core.js ROOM): { uid, per, code, host, cap, set, o, at, in, sc }
     hubSess/{sha256 of it}  a Chromebook that is signed in: { uid, per, cls, nm, kid, gen, exp, at }. The page keeps
                             the session itself; only its hash is stored, so this collection can't be used to sign in.
   Read only: teacher/{uid}/hubPaths/{period} (My path: kids[their short name] only, cleaned by core.js cleanPath),
   teacher/{uid}/profiles/{period} (the student's own game stats: kids[their key] only, slimmed; look writes only
   that student's .lk there),
   teacher/{uid}/rosters/all (names), teacher/{uid}/asg/index (the list), asg/{code} (the assignment's
   public doc), asg/{code}/p (each student's entry, found by period and name), asg/{code}/r/{entry} (a released score).

   Requests ({ op, ... }):
     Student's page (no sign-in; a session from enter):
       names {k}                   -> { per, cls, uid, names }
       who   {k, nm}               -> { state: "new" | "code" | "locked", msg?, until? }   until: when the lock ends (ms), -1 = until the teacher
       enter {k, nm, code, again?} -> { s, nm, per, cls, uid, made } or { need } / { bad, left? } / { locked, until }
       work  {s}                   -> { nm, per, cls, uid, items, me, style, path }   style: their saved look or null;
                                      path: their own steps (core.js cleanPath) or null when the teacher isn't sending them
       style {s, style}            -> { ok: true, style }   saves core.js cleanStyle(style); style null clears it
       look  {s, lk}               -> { ok: true, lk }   their character (core.js cleanLookFor: unearned pieces reset)
       mypath {s}                  -> { me: { s, f, w, n } | null, t } | { off }   their readiness for My Path (Dec 22, myPath.js); a finished
                                      stop comes with the Arcade's rounds, and kids[key].mp in me is the lamps it lit
       arcade {s, runs, id}        -> { ok: true, xp, me, boss, tk? }   the Arcade rounds kept since the last save (core.js arcadeApply);
                                      boss: hits on the period's class boss (teacher/{uid}/boss/{period}, core.js bossHit);
                                      tk: their tokens, when a personal best in this save earned some (Dec 17)
       game  {k, nm}               -> { st, set, at, n, in, now }   Start together (Dec 17): the class game open on the board
                                     for this link's period (core.js tgState); by the link, no session, both reads cached.
                                     Dec 22: also wd (false while the Wardrobe is closed for this period; left out when it was never
                                     closed). w: 1 = asked only for wd, so an answer up to 10 seconds old will do
       lobby {k}                   -> { d: { arc, mp, wd } (which doors are open), lv: { k, t } | null (what the teacher has open), b: { k, at } | null
                                     (Bring the class in), now }   Dec 23: the lobby's check, by the link, no session, everything cached
       go    {s}                   -> { k, code?, ni?, nm, per, uid } | { none }   Join, from the lobby: the code of what is open, only for a signed-in student
       seen  {s, h}                -> { ok }   they answered the week's question (hubKids/{kid}.seen { h, at }: one write a week, and one more if a quiz or test moves)
                                     work also returns ag (the week, lobby.js agendaOf) and seen (the h they last answered)
       join  {s}                   -> the same, after adding their first name to its lobby (one small write)
       rOpen {s, cap, set}         -> a room (Dec 18): { st, set, at, cap, code, host, nms, sc, in, me, now }   cap 2 (1v1) or 6 (group)
       rJoin {s, code}             -> the same, or { bad }   room {k, code, nm} the waiting check (by the link, cached)
       rStart {s}, rScore {s, code, lg}, rLeave {s, code}   the host's Start, their run's right answers once, leave or close
       rLive {s, code, v, h, l, lk}   Dec 23, a race in an Arcade game: where this racer is (core.js roomLive) -> the room, with lv { name: [points, how far, lap, look] };
                                     its rScore sends {v, q} (points, and 1 or 0 for each answer) in place of lg; a game of turns (the Game Table) adds b (all their moves) and fo (the other player's score)
       buy   {s, id}               -> { ok, tk } or { bad, tk }   a Store look (core.js tkBuy; an extra also needs its level); wear {s, kind, id|null} the same
       work also returns tk: { n, e, own, on, h, got }   their tokens (hubKids/{kid}.tk), got: what just came in (core.js tkClaim)
       out   {s}                   -> { ok: 1 }
       tEnter {k, pin}             -> { s, nm, per, cls, uid, t: 1 } or { none } / { bad, left } / { locked, until, msg }   Dec 18: "Teacher sign-in"
                                     at the bottom of a class page. The session (hubSess .t = 1) plays games only: work is empty,
                                     arcade saves nothing (no XP, boss hits or tokens), looks and the Store are refused, and the
                                     Arcade switch and school hours never lock it. Its name in a class game or room is marked tch.
     Assignments page (do.html, the student's guest sign-in; fixAhead.js):
       fix   {code}                -> { st, fx?, n?, done? }   her test corrections made with the test (and her released
                                     test result), written to her Chromebooks and her k copy if missing (Dec 17)
       carry {code}                -> { st, n?, sent? }   her other Chromebooks' work on this code, copied into this
                                     Chromebook's notes doc (f/{guest}.cy) as the teacher's page does (carryAhead.js, Dec 17)
       twork {code}                -> { st, w? }   on corrections: her own pad work from the test, for the questions in her
                                     corrections only (testWork.js, Dec 22). Nothing is written.
     Teacher's Student codes page (teacher Google sign-in, on the early access list):
       tLinks {pers}, tNew {per, cls}, tKids {per}, tUnlock {per, nm}, tReset {per, nm}, tWork {per, nm}, tForget {}
       tArcade {per, on} -> { arcOff }, tWard {per, on} -> { wardOff }   the Arcade, or the Wardrobe (Dec 22), open or closed for one period
       bell {s, date}             -> { day, items: [{ id, n, q, ch, own, m: [first, tries, now] | null }] } | { off }   the bell ringer they start themselves (Dec 23, bell.js)
       bellAns {s, id, y, date}   -> { ok, m, left } | { off } | { new }      one answer; the page never gets the right one
       tBell {per, on | x, date}  -> { on, x }                                 the teacher's switch, and Time's up for today
       tHub {per, cls, who}        -> { d, all, lv, ag: { h, q } | null, gw: their game work in a few numbers (games.js brief) | null, gwx: [the same for each group with their own, and who], kids?: [{ nm, seen }] }   the Remote's Student hub card (Dec 23). who: with the class list
       tDoors {per, arc?, mp?, wd?, pk?, fr?} or {per, all}   the doors (pk: Harbor Park; fr: the fair's island, closed until it is opened, both Dec 24), changed together. all false: everyone to the lobby; all true: open them again as they were
       tBring {per, k}             Bring the class in: open pages of that period go to what is open now
       tPath {per, on}             -> { mpOff }   My Path on or off for a period (Dec 22); tLinks returns mpOff
       tDive {per, std | null}     -> { dive }   give a period a Depth Finder dive on one standard, or take it back (Dec 22); tLinks returns
         dive { <period>: { s, at } }, and the student's board returns dive { s, at }
       tGames {pers}              -> { per: { <period>: { w: its game work or null, kids: [{ nm, r: right, n: tries, g: last game, at }], xs: [{ w with who, kids }] } }, hrs, now }   Dec 25 (games.js)
       tGame {pers, std | null, gs, n, lk, again?} -> the same for those periods   give them game work, change it, or take it back. work and lobby return it to the students as gw
       tFew {pers: [one], std, gs, n, lk, who: names, x: the group it changes, sig: how the page last saw it, again: true}   the same for a few students
       myGw {s, gv}               -> { gw: this student's game work or null, gv }   what the page asks when the lobby's word for the class (gv) has changed
       tDiveDone {per}             -> { dive, kids: [{ nm, ft: their best on that standard, done: a full dive on it since it was given }] }
       tPin {pin, nm} | {pin: null} | {unlock: true}   the teacher's own PIN and game name (Dec 18); tCheck {pin} -> { ok, nm } | { bad, left } | { locked, until } | { none }
         (the teacher's Remote checks a Vault Raid or Live Arena "Teacher sign-in" with it)
       tRosterCheck {adds} -> { found }   records left behind that a name about to be added might belong to (Dec 22, rosterMove.js)
       tRoster {at, periods, moves, fresh} -> { ok, at, moved, kept } | { stale }   saves the class lists and moves records with their students
       tRename {moves} the same for codes, tokens and sign-ins only (the first-names switch)
       tGive {per, nms, n, why} gives tokens (Dec 17). tHours {on, s, e, tz, yr} sets hub hours for every period (Dec 17). tUnlock clears wrong tries and the lock and keeps the code and every signed-in Chromebook; tReset clears the code too.
========================================== */
import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";
import * as K from "./core.js";
import { makeFix } from "./fixAhead.js";   // Dec 17: test corrections made by the server (op fix)
import { makeTestWork } from "./testWork.js";   // Dec 22: her own test work on her corrections (op twork)
import { makeCarry } from "./carryAhead.js";   // Dec 17: her work follows her to another Chromebook (op carry)
import { makeRosterMove, newGen } from "./rosterMove.js";   // Dec 22: a record stays with its student when the class list changes
import { makeMyPath } from "./myPath.js";   // Dec 22: a student's own readiness for My Path (op mypath)
import { makeBell, bellSet } from "./bell.js";   // Dec 23: the bell ringer students start themselves (ops bell, bellAns, tBell)
import * as L from "./lobby.js";   // Dec 23: the main lobby (the agenda, the doors, what is open right now)
import * as GW from "./games.js";   // Dec 25: game work, a standard given to a class with the games that count (ops tGames, tGame)
import * as W from "./workDone.js";   // Dec 17: how far a student is on test corrections (To do / Done)

export class HubError extends Error { constructor(code, message) { super(message); this.code = code; } }
const no = (code, msg) => { throw new HubError(code, msg); };
const sha = (s) => createHash("sha256").update(s).digest("hex");
const SESSION_DAYS = 30, MAX_ASG = 40;
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const hashCode = (code, salt) => scryptSync(code, salt, 32, SCRYPT).toString("hex");
function codeMatches(code, k) {
    if (!k || typeof k.h !== "string" || typeof k.s !== "string") return false;
    const a = Buffer.from(hashCode(code, k.s), "hex"), b = Buffer.from(k.h, "hex");
    return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * store: { get(path), set(path, data), merge(path, data), del(path), query(collection, [[field, value]...]),
 *          tx(path, fn(current) => ({ data, out })) }   data null = leave the document as it is
 * opts:  { now(), approved(token), scoring() -> Promise<{ C, E }> (the teacher page's scoring code; default ./shared) }
 */
/** Dec 22: a side save that failed (tokens, the class boss) goes in the server's log. It used to vanish: tokens never saved for four days and nothing said so. No names or answers. */
const oops = (what, e) => console.error("hub side save failed: " + what, (e && (e.code || e.message)) || e);
export function makeHub(store, opts = {}) {
    const now = opts.now || Date.now;
    const cache = new Map();
    async function cached(path, ms) {
        const c = cache.get(path), t = now();
        if (c && t - c.at < ms) return c.data;
        const data = await store.get(path); cache.set(path, { at: t, data });
        if (cache.size > 500) cache.clear();
        return data;
    }

    async function linkOf(k) {
        if (!K.okLink(k)) no("invalid-argument", "This link isn't right. Open the link from your class page again.");
        const l = await store.get("hubLinks/" + k);
        if (!l || !K.okUid(l.uid) || !K.okPer(l.per)) no("not-found", "This link was turned off. Ask your teacher for the new one.");
        return l;
    }
    async function namesOf(uid, per) {
        const r = await cached("teacher/" + uid + "/rosters/all", 60e3);
        return K.rosterNames(r && r.periods, per);
    }
    async function onRoster(l, nm) {
        if (!K.okName(nm)) no("invalid-argument", "Pick your name.");
        const names = await namesOf(l.uid, l.per);
        if (!names.includes(nm)) no("not-found", "That name isn't on the class list now. Pick your name again.");
    }
    const kidPath = (uid, per, nm) => "hubKids/" + K.kidDocId(uid, per, nm);
    /* Dec 22: a name in another alphabet had a key it shared with others (core.js kidKey). Its record moves to the
       student's own key the first time it is asked for: to the student whose name is on it, nobody else. Names in Latin
       letters never get past the first line, so nothing extra is read for them. */
    async function adopt(uid, per, nm) {
        const old = K.oldKidKey(nm), path = kidPath(uid, per, nm); if (old === K.kidKey(nm)) return path;
        const was = "hubKids/" + uid + "_" + K.perKey(per) + "_" + old;
        await store.many(async (tx) => { const a = await tx.get(path), b = await tx.get(was); if (!a && b && b.nm === nm) { tx.set(path, b); tx.del(was); } });
        return path;
    }

    async function newSession(l, nm, gen) {
        const s = randomBytes(24).toString("base64url"), t = now();
        await store.set("hubSess/" + sha(s), { uid: l.uid, per: l.per, cls: l.cls || "", nm, kid: K.kidDocId(l.uid, l.per, nm), gen: gen || 0, exp: t + SESSION_DAYS * 864e5, at: t });
        return s;
    }
    async function sessionOf(s) {
        if (!K.okSess(s)) no("unauthenticated", "Sign in again.");
        const id = "hubSess/" + sha(s), x = await store.get(id);
        if (!x || !(+x.exp > now())) { if (x) await store.del(id); no("unauthenticated", "Sign in again."); }
        if (x.t === 1) {   // Dec 18: a teacher session lasts while the same PIN is set (a new PIN signs every one out)
            const tc = await cached("hubTeach/" + x.uid, 20e3), tp = tc && tc.tp;
            if (!tp || !tp.h || (tp.gen || 0) !== (x.gen || 0)) { await store.del(id); no("unauthenticated", "Your PIN changed. Sign in again."); }
            return { id, x, k: { t: 1 } };
        }
        const k = await store.get("hubKids/" + x.kid);
        if (!k || !k.h || (k.gen || 0) !== (x.gen || 0)) { await store.del(id); no("unauthenticated", "Your teacher reset your code. Sign in again."); }
        return { id, x, k };
    }

    /** Dec 17 (tokens): what this student has coming (core.js tkClaim), saved only when something new came in.
        b: the period's boss document, for the weeks it was beaten. */
    async function claimTokens(x, k, items, b) {
        const wins = K.bossWins(b);
        if (b && +b.down > 0 && typeof b.w === "string" && !wins.some((w) => w[0] === b.w)) wins.push([b.w, +b.down]);
        if (!K.tkClaim(k.tk, items, wins, now()).got.length) return Object.assign(K.tkSlim(k.tk), { got: [] });
        return store.tx("hubKids/" + x.kid, (cur) => {
            const r = K.tkClaim(cur && cur.tk, items, wins, now());
            if (!cur || !cur.h || !r.got.length) return { data: null, out: Object.assign(K.tkSlim(cur && cur.tk), { got: [] }) };
            return { data: Object.assign({}, cur, { tk: r.tk }), out: Object.assign(K.tkSlim(r.tk), { got: r.got }) };
        });
    }

    /** Every open assignment this student is on, with how far they got. */
    async function workOf(uid, per, nm, k) {
        const was = K.cleanWas(k && k.was), from = +(k && k.from) || 0, nms = [nm].concat(was.map((w) => w.n));   // Dec 22: work done under a name they had before is still theirs
        const ix = await cached("teacher/" + uid + "/asg/index", 15e3);
        const list = K.openFor(ix && ix.list, per).slice(-MAX_ASG);
        const rows = await Promise.all(list.map(async (m) => {
            const code = String(m.code), pub = await cached("asg/" + code, 20e3);
            if (!pub || pub.status !== "open" || !nms.some((n) => K.onList(pub, per, n))) return null;
            const ents = (await Promise.all(nms.map(async (n, i) => (await store.query("asg/" + code + "/p", [["per", per], ["nm", n]])).filter((e) => K.ownEntry(e.data, i ? was[i - 1].at : 0, from))))).flat(), best = K.joinedEntry(ents);   // Dec 17: her work from every Chromebook
            const t = pub.type || m.type;
            const res = best && best.data.done === true && (t === "quiz" || t === "test") ? await store.get("asg/" + code + "/r/" + best.id) : null;
            return K.itemFor(m, pub, best, res, t === "fix" ? await fixOf(code, pub, per, nms.find((n) => K.onList(pub, per, n)) || nm, ents) : null);
        }));
        return K.sortItems(K.linkFixes(rows.filter(Boolean)));
    }

    /** Dec 17 (Eddie: finished corrections showing in To do): how far she is on test corrections, worked out as her own
        corrections page does (workDone.js), or null (her list isn't there yet, or it couldn't be worked out: the line then
        reads as before). Reads her corrections copy (the shared one when she picked her name from the list, else a
        Chromebook's own), and only when every question is fixed, each Chromebook's feedback doc for a sent-back question. */
    async function fixOf(code, pub, per, nm, ents) {
        try {
            const list = Array.isArray((pub.names || {})[per]) ? pub.names[per] : [], ni = list.indexOf(nm), key = per + "|" + (ni >= 0 ? "#" + ni : String(nm).toLowerCase());
            const { C } = await load(), ahead = C.fixAhead(pub);
            if (!ents.length && !(ahead && ni >= 0)) return null;
            const ids = ents.map((e) => e.id).filter((id) => K.okUid(id)).slice(0, 4);
            let res = ahead && ni >= 0 ? await store.get("asg/" + code + "/k/" + per + "|" + ni) : null;
            for (let j = 0; !res && j < ids.length; j++) res = await store.get("asg/" + code + "/r/" + ids[j]);
            const skills = W.fixSkills(C, pub, res, key, K.allAns(ents));
            if (!skills) return null;
            const lg = K.allLg(ents); let p = W.fixProgress(C, pub, skills, lg, {});
            if (p.of && p.n >= p.of && !C.isPaper(pub) && ids.length) p = W.fixProgress(C, pub, skills, lg, W.mergeSb(await Promise.all(ids.map((id) => store.get("asg/" + code + "/f/" + id)))));
            return p;
        } catch (e) { return null; }
    }

    /** Their own Vault Raid / Fact Blitz record, or null (no games yet, or a name the games don't know). */
    async function meOf(uid, per, nm) {
        const p = await cached("teacher/" + uid + "/profiles/" + K.perKey(per), 30e3);
        return K.slimKid(K.kidIn(p && p.kids, nm));
    }
    /** The period's My path document (teacher/{uid}/hubPaths/{period}), or null while sending is off. */
    const pathDocOf = (uid, per) => cached("teacher/" + uid + "/hubPaths/" + K.perKey(per), 30e3);
    /** The teacher's hub settings (hubTeach/{uid}): links, and which periods have the Arcade off. */
    const teachDocOf = (uid) => cached("hubTeach/" + uid, 20e3);
    /* Dec 17: hub hours. Are the extras open now for this teacher's students? Reads the teacher doc (cached) and, only while
       hours are on and it's a weekday, that week's plan (cached a minute) for a day marked no school. */
    async function hoursOf(uid, grace) {
        const tc = await teachDocOf(uid).catch(() => null), hrs = tc && tc.hrs, t = now();
        if (!K.cleanHours(hrs).on) return K.hoursNow(null, t);
        const day = K.hoursDay(hrs, t), plan = await planOf(uid, day).catch(() => null);
        return K.hoursNow(hrs, t, plan, grace || 0);
    }
    /** Dec 25: game work, as the teacher's page shows it. */
    const persOf = (l) => [...new Set((Array.isArray(l) ? l : []).filter((p) => K.okPer(p)))].slice(0, 12);
    async function gamesOf(uid, pers, tc) {
        const per = {}; await Promise.all(pers.map(async (p) => { const names = await namesOf(uid, p), doc = GW.workOf(tc, p) || GW.groupsOf(tc, p).length ? await store.get("teacher/" + uid + "/profiles/" + K.perKey(p)) : null; per[p] = GW.classOf(tc, p, names, doc, K); }));
        const h = await hoursOf(uid).catch(() => K.hoursNow(null, now())); return { per, hrs: { on: h.on, open: h.open, s: h.s, e: h.e }, now: now() };
    }
    /** Dec 23: was this student in the class game that just ran (its run saves a little after it ends)? */
    const ranTogether = (go, nm) => !!go && +go.at > 0 && now() - go.at < 10 * 60e3 && now() >= go.at && Array.isArray(go.in) && go.in.includes(nm);
    /** Refuses a save outside the hours (the page locks these too; this is the real lock). */
    async function mustBeOpen(uid, grace) { const h = await hoursOf(uid, grace); if (!h.open) no("failed-precondition", K.closedWords(h)); return h; }
    /* Dec 22: the Wardrobe switch. Refuses a look or a Store change while it is closed for this student's period; school hours first.
       Before it refuses it reads the teacher's record again, so a copy of the server that hasn't heard yet never turns away a class whose teacher just opened it. */
    async function mustDress(x) {
        await mustBeOpen(x.uid);
        if (!L.reachOf(await teachDocOf(x.uid), x.per).wd && !L.reachOf(await cached("hubTeach/" + x.uid, 0), x.per).wd) no("failed-precondition", "Your teacher closed the Wardrobe for now. It opens again when they say.");
    }
    /* The class game's document, which open pages already ask about (op game). It carries the Wardrobe switch too (wd: false = closed), so
       telling them costs no read of its own: tWard writes it together with the teacher's record. The board writes this document fresh
       when a class game opens or closes, without wd; then it is put back here from the teacher's record, once for everyone asking at that moment (a class
       asking together used to queue up behind each other for seconds). ms: how old may it be. */
    const goPath = (uid, per) => "teacher/" + uid + "/settings/go-" + K.perKey(per);
    const mending = new Map();
    async function goOf(uid, per, ms) {
        const path = goPath(uid, per), g = await cached(path, ms);
        if (!g || typeof g.wd === "boolean") return g;
        if (!mending.has(path)) mending.set(path, putBack(uid, per, path, g).finally(() => mending.delete(path)));
        return mending.get(path);
    }
    async function putBack(uid, per, path, g) {
        const full = await store.many(async (tx) => {
            const tc = await tx.get("hubTeach/" + uid), cur = await tx.get(path);
            if (!cur || typeof cur.wd === "boolean") return cur;
            const nx = Object.assign({}, cur, { wd: L.reachOf(tc, per).wd }); tx.set(path, nx); return nx;
        }).catch((e) => (oops("Wardrobe switch", e), g));   // the class game goes on without it
        cache.set(path, { at: now(), data: full });
        return full;
    }
    /* Dec 18 kid rooms: a room by its code in one period (one small query, cached for ms), and the checks before a room
       opens, joins or starts: the period's Arcade is on and it is school hours. */
    const roomCache = new Map();
    async function roomOf(uid, per, code, ms) {
        const key = uid + "|" + per + "|" + code, c = roomCache.get(key), t = now();
        if (ms && c && t - c.at < ms) return c.r;
        const list = await store.query("hubRooms", [["uid", uid], ["per", per], ["code", code]]);
        const r = list.find((x) => K.roomState(x.data, t).st !== "none") || null;
        roomCache.set(key, { at: t, r }); if (roomCache.size > 500) roomCache.clear();
        return r;
    }
    async function roomOk(uid, per, x) {
        if (x && x.t === 1) return;   // Dec 18: the teacher plays whenever they like
        if (!L.plays(L.reachOf(await teachDocOf(uid), per))) no("failed-precondition", "Your teacher turned the Arcade off for your class.");
        await mustBeOpen(uid);
    }
    /* Dec 16: Fact Blitz of the day. The week's plan (Plan the Week saves it at teacher/{uid}/plans/<week>, with its Monday),
       found by that Monday and kept here a minute, so a class opening the Arcade together costs one read. */
    async function planOf(uid, day) {
        const key = "plans@" + uid + "@" + K.mondayOfDay(day), c = cache.get(key), t = now();
        if (c && t - c.at < 60e3) return c.data;
        const list = await store.query("teacher/" + uid + "/plans", [["monday", K.mondayOfDay(day)]]).catch(() => []);
        const data = list.map((x) => x.data).sort((a, b) => (+b.at || 0) - (+a.at || 0))[0] || null;
        cache.set(key, { at: t, data }); if (cache.size > 500) cache.clear();
        return data;
    }
    const dailyFor = async (uid, cls, day) => (cls ? K.dailyFrom(await planOf(uid, day), cls, day) : null);
    /* Dec 23: the main lobby. The week comes from the class page's own copy (pub/{uid}, no answers in it), kept ten minutes. */
    async function weekOf(uid, cls, day) {
        if (!cls) return null; const ix = await cached("pub/" + uid, 600e3), w = L.weekFor(ix, day); if (!w) return null;
        return L.agendaOf(await cached("pub/" + uid + "/weeks/" + w.id, 600e3), cls);
    }
    /** What the teacher has open for this period: { k, t, code } or null. */
    async function liveOf(uid, per) {
        const at = "teacher/" + uid + "/games/", get = (p) => cached(p, 15e3).catch(() => null), [go, room, arena, notes] = await Promise.all([goOf(uid, per, 15e3).catch(() => null), get(at + "room"), get(at + "arena"), get(at + "notes")]);
        return L.liveNow({ go: K.tgState(go, now()), room, arena, notes }, per, now());
    }
    const noCode = (l) => (l ? { k: l.k, t: l.t } : null);
    /** Each period's class, from its student link (hubLinks/{link}.cls), for the grade boards. Cached 10 minutes. */
    async function classesOf(tc) {
        const links = tc && tc.links && typeof tc.links === "object" ? tc.links : {}, out = {};
        await Promise.all(Object.entries(links).slice(0, 12).map(async ([per, k]) => { if (!K.okLink(k)) return; const l = await cached("hubLinks/" + k, 600e3).catch(() => null); if (l && l.cls) out[per] = K.gradeWords(l.cls, l.lb).slice(0, 40); }));
        return out;
    }
    async function teacherOf(auth) {
        const tok = auth && auth.token;
        if (!auth || !tok || (tok.firebase && tok.firebase.sign_in_provider === "anonymous")) no("permission-denied", "Teacher sign-in needed.");
        if (!opts.approved || !(await opts.approved(tok))) no("permission-denied", "This account isn't on the Anchor Board early access list yet.");
        if (!K.okUid(auth.uid)) no("permission-denied", "Teacher sign-in needed.");
        return auth.uid;
    }
    async function saveLinks(uid, links) {
        await store.merge("hubTeach/" + uid, { links, at: now() });   // merge: keeps arcOff and wardOff
        cache.delete("hubTeach/" + uid);
        await store.set("teacher/" + uid + "/settings/hubLinks", { links, at: now() });
    }
    /** The teacher's own name for this period's class (hubLinks/{link}.lb), through the teacher's links. Cached. */
    async function labelOf(tc, per) { const k = tc && tc.links && tc.links[per], l = K.okLink(k) ? await cached("hubLinks/" + k, 600e3).catch(() => null) : null; return K.cleanLb(l && l.lb); }
    async function makeLink(uid, per, cls, lb) {
        const k = randomBytes(18).toString("base64url");
        await store.set("hubLinks/" + k, { uid, per, cls: K.okCls(cls) ? cls : "", lb: K.cleanLb(lb), at: now() });
        return k;
    }

    /* Dec 17: test corrections made by the server (fixAhead.js). The scoring code loads on the first ask only, so the
       hub's other requests (sign-in, the Arcade) start as fast as before. */
    let scoring = null;
    const load = opts.scoring || (() => scoring || (scoring = Promise.all([import("./shared/assignCore.js"), import("./shared/extTest.js")]).then(([C, E]) => ({ C, E }), (e) => { scoring = null; throw e; })));
    const fixOp = makeFix(store, { now, cached, load, no });
    // Dec 17: the copy of her other Chromebooks' work (js/carry.js, copied into ./shared with the scoring code)
    let carryMod = null;
    const loadCarry = async () => { const s = await load(); return s.CY ? s : Object.assign({}, s, { CY: await (carryMod || (carryMod = import("./shared/carry.js").catch((e) => { carryMod = null; throw e; }))) }); };
    const tworkOp = makeTestWork(store, { now, cached, load, no });
    // Dec 22: My Path's readiness lines (js/pathScores.js, copied into ./shared the same way)
    let pathMod = null;
    const loadPath = opts.pathScores || (() => pathMod || (pathMod = import("./shared/pathScores.js").catch((e) => { pathMod = null; throw e; })));
    const pathPart = makeMyPath(store, { now, cached, keep: (p, data) => cache.set(p, { at: now(), data }), load: loadPath, oops });
    const carryOp = makeCarry(store, { now, load: loadCarry, no });
    // Dec 23: the bell ringer students start themselves; the marking and the bank's choices load on the first ask
    let bellMod = null; const banks = new Map();
    const loadBell = opts.bell || (async () => ({ C: (await load()).C, BS: await (bellMod || (bellMod = import("./shared/bellScores.js").catch((e) => { bellMod = null; throw e; }))) }));
    const bankFile = opts.bankFile || ((n) => { if (!banks.has(n)) banks.set(n, import("./data/stdbank/" + n + ".js").then((m) => (m.default && m.default.items) || [], (e) => { banks.delete(n); throw e; })); return banks.get(n); });
    const rosterOf = async (uid, per) => { const r = await cached("teacher/" + uid + "/rosters/all", 60e3), l = r && r.periods && r.periods[per]; return Array.isArray(l) ? l.filter((q) => typeof q === "string" && q.trim()) : []; };
    const bell = makeBell(store, { now, cached, keep: (p, data) => cache.set(p, { at: now(), data }), load: loadBell, bankFile, roster: rosterOf, no, oops });
    const afterBell = async (r) => { if (r.after) await r.after().catch((e) => oops("bell ringer scores", e)); return r.out; };
    /* Dec 18: the teacher's PIN (hubTeach/{uid}.tp). One transaction: a right PIN clears the wrong tries, a wrong one
       counts toward the same locks as a student's code. -> { ok, nm, gen } | { none } | { bad, left } | { locked, until, msg } */
    async function pinTry(uid, pin) {
        if (!K.okPin(pin)) return { bad: "pin", left: K.LOCK_AT };
        const t = now();
        const out = await store.tx("hubTeach/" + uid, (cur) => {
            const tp = cur && cur.tp;
            if (!tp || !tp.h) return { data: null, out: { none: 1 } };
            if (K.lockedNow(tp, t)) return { data: null, out: { locked: 1, until: tp.lock, msg: K.tpLockWords(tp.lock, t) } };
            if (codeMatches(pin, tp)) return { data: (+tp.fails || 0) ? Object.assign({}, cur, { tp: Object.assign({}, tp, { fails: 0, failAt: 0, lock: 0 }) }) : null, out: { ok: 1, nm: K.cleanTName(tp.nm) || "Teacher", gen: tp.gen || 0 } };
            const fails = K.failsNow(tp, t) + 1, lock = K.lockAfter(fails, t);
            return { data: Object.assign({}, cur, { tp: Object.assign({}, tp, { fails, failAt: t, lock }) }), out: lock ? { locked: 1, until: lock, msg: K.tpLockWords(lock, t) } : { bad: "wrong", left: K.LOCK_AT - (fails % K.LOCK_AT) } };
        });
        cache.delete("hubTeach/" + uid);
        return out;
    }
    const mover = makeRosterMove(store, { now, no, clear: () => cache.clear() });
    const OPS = {
        /* ---------- the student's page ---------- */
        fix: (d, auth) => fixOp(d, auth),   // Dec 17: from do.html (a guest sign-in), not the hub page
        carry: (d, auth) => carryOp(d, auth),   // Dec 17: from do.html, the copy of her other Chromebooks' work
        twork: (d, auth) => tworkOp(d, auth),   // Dec 22: from do.html, the pad work she did on the test her corrections came from
        async names(d) {
            const l = await linkOf(d.k);
            return { per: l.per, cls: l.cls || "", lb: K.cleanLb(l.lb), uid: l.uid, names: await namesOf(l.uid, l.per) };
        },
        async who(d) {
            const l = await linkOf(d.k); await onRoster(l, d.nm);
            const k = await store.get(await adopt(l.uid, l.per, d.nm)), t = now();
            if (k && k.h && K.lockedNow(k, t)) return { state: "locked", msg: K.lockWords(k.lock, t), until: k.lock };
            return { state: k && k.h ? "code" : "new" };
        },
        async enter(d) {
            const l = await linkOf(d.k); await onRoster(l, d.nm);
            if (!K.okCode(d.code)) no("invalid-argument", "Your code is 4 numbers.");
            const t = now(), path = await adopt(l.uid, l.per, d.nm);
            const out = await store.tx(path, (k) => {
                const base = Object.assign({ uid: l.uid, per: l.per, nm: d.nm, gen: newGen() }, k || {});
                if (!k || !k.h) {   // first time: make the code
                    if (d.again == null) return { data: null, out: { need: "new" } };
                    if (K.weakCode(d.code)) return { data: null, out: { bad: "weak" } };
                    if (d.again !== d.code) return { data: null, out: { bad: "match" } };
                    const s = randomBytes(16).toString("hex");
                    return { data: Object.assign(base, { h: hashCode(d.code, s), s, fails: 0, failAt: 0, lock: 0, setAt: t, lastAt: t }), out: { ok: 1, gen: base.gen, made: 1 } };
                }
                if (K.lockedNow(k, t)) return { data: null, out: { locked: K.lockWords(k.lock, t), until: k.lock } };
                if (codeMatches(d.code, k)) return { data: Object.assign(base, { fails: 0, failAt: 0, lock: 0, lastAt: t }), out: { ok: 1, gen: base.gen } };
                const fails = K.failsNow(k, t) + 1, lock = K.lockAfter(fails, t);
                return { data: Object.assign(base, { fails, failAt: t, lock }), out: lock ? { locked: K.lockWords(lock, t), until: lock } : { bad: "wrong", left: K.LOCK_AT - (fails % K.LOCK_AT) } };
            });
            if (!out.ok) return out;
            return { s: await newSession(l, d.nm, out.gen), nm: d.nm, per: l.per, cls: l.cls || "", uid: l.uid, made: !!out.made };
        },
        async tEnter(d) {
            const l = await linkOf(d.k);
            const r = await pinTry(l.uid, d.pin);
            if (!r.ok) return r;
            if ((await namesOf(l.uid, l.per)).includes(r.nm)) no("failed-precondition", "A student in this class has the name " + r.nm + ". Change your game name on Students > Codes.");
            const s = randomBytes(24).toString("base64url"), t = now();
            await store.set("hubSess/" + sha(s), { uid: l.uid, per: l.per, cls: l.cls || "", nm: r.nm, kid: K.teachDocId(l.uid, l.per), gen: r.gen, t: 1, exp: t + 12 * 36e5, at: t });   // a teacher sign-in lasts 12 hours (a shared Chromebook)
            return { s, nm: r.nm, per: l.per, cls: l.cls || "", uid: l.uid, t: 1 };
        },
        async work(d) {
            const { x, k } = await sessionOf(d.s), t = now();
            if (x.t === 1) return { nm: x.nm, per: x.per, cls: x.cls || "", uid: x.uid, items: [], me: null, style: null, path: null, arc: true, tk: null, t: 1, now: t, lb: await labelOf(await teachDocOf(x.uid).catch(() => null), x.per),
                hrs: { on: false, open: true, why: "", s: "", e: "", until: 0 } };
            if (!(+k.lastAt > t - 3600e3)) await store.merge("hubKids/" + x.kid, { lastAt: t });
            const [items, me, pd, tc, bd] = await Promise.all([workOf(x.uid, x.per, x.nm, k), meOf(x.uid, x.per, x.nm).catch(() => null), pathDocOf(x.uid, x.per).catch(() => null), teachDocOf(x.uid).catch(() => null),
                cached("teacher/" + x.uid + "/boss/" + K.perKey(x.per), 30e3).catch(() => null)]);
            const tk = await claimTokens(x, k, items, bd).catch((e) => (oops("tokens for work", e), Object.assign(K.tkSlim(k.tk), { got: [] })));   // a failure here never stops the page
            const h = await hoursOf(x.uid).catch(() => K.hoursNow(null, t)), dr = L.doorsFor(tc, x.per);   // Dec 17: hub hours (extras locked outside them)
            return { nm: x.nm, per: x.per, cls: x.cls || "", uid: x.uid, items, me, style: K.cleanStyle(k.st), path: K.cleanPath(pd && pd.kids && pd.kids[x.nm], items), arc: dr.arc, mp: dr.mp, ...(!dr.wd && { wd: false }), ...(!dr.pk && { pk: false }), ...(dr.fr && { fr: true }), ar: L.areaOf(tc, x.per), gw: GW.shown(GW.workFor(tc, x.per, x.nm)), gv: GW.stamp(tc, x.per), tk, now: t, lb: await labelOf(tc, x.per),
                hrs: { on: h.on, open: h.open, why: h.why, s: h.s, e: h.e, until: h.until },
                ag: await weekOf(x.uid, x.cls || "", K.localDay(d.date, t)).catch((e) => (oops("the lobby's week", e), null)), seen: (k.seen && typeof k.seen.h === "string" && k.seen.h) || "", lv: noCode(await liveOf(x.uid, x.per).catch(() => null)),
                bl: h.open ? await bell.brief(x.uid, x.per, x.cls || "", x.nm, K.localDay(d.date, t), tc).catch((e) => (oops("the bell ringer", e), null)) : null };
        },
        /* Dec 23: the bell ringer they start themselves (bell.js). Only for a day around now, during hub hours when those are on. */
        async bell(d) {
            const { x } = await sessionOf(d.s); if (x.t === 1) return { off: true }; if (!(await hoursOf(x.uid)).open) return { off: true };
            return bell.open(x, K.localDay(d.date, now()), await cached("hubTeach/" + x.uid, 5e3));
        },
        async bellAns(d) {
            const { x } = await sessionOf(d.s); if (x.t === 1 || !/^[0-9a-f]{10}$/.test(String(d.id || ""))) no("invalid-argument", "That couldn't be saved."); if (!(await hoursOf(x.uid, K.HOURS.grace)).open) return { off: true };
            const r = await bell.answer(x, K.localDay(d.date, now()), d, await cached("hubTeach/" + x.uid, 5e3), await namesOf(x.uid, x.per)); return r.out ? afterBell(r) : r;
        },
        /* Dec 22 (My Path): where this student stands on the ACAP blueprint, from the class's saved scores (myPath.js), and
           which standards the class has started. Their own line only. */
        async mypath(d) {
            const { x } = await sessionOf(d.s);
            if (x.t === 1) return { off: true };   // the teacher's sign-in is for the Arcade; the preview (hub.html?demo&preview) has a made-up student's
            if (!L.reachOf(await teachDocOf(x.uid), x.per).mp) return { off: true };
            await mustBeOpen(x.uid);
            return pathPart(x.uid, x.per, x.cls || "", x.nm);
        },
        async style(d) {
            const { x } = await sessionOf(d.s);
            if (x.t === 1) no("failed-precondition", "Teacher sign-in is for playing games. Looks and the Store are for students.");
            await mustDress(x);
            const st = d.style === null ? null : K.cleanStyle(d.style);
            if (d.style !== null && !st) no("invalid-argument", "That look couldn't be saved. Try again.");
            await store.merge("hubKids/" + x.kid, { st, stAt: now() });
            return { ok: true, style: st };
        },
        /* Dec 16 (Eddie: "change their avatar on the student dashboard as well"): their character, the same look string
           the Vault Raid waiting room saves (teacher/{uid}/profiles/{period}, kids[their key].lk). Pieces they haven't
           earned go back to the first one, as the Remote does. A student with no game record yet gets a blank one with
           just the look, the same shape js/profileCore.js makes. The next Vault Raid they join starts in this look. */
        async look(d) {
            const { x } = await sessionOf(d.s);
            if (x.t === 1) no("failed-precondition", "Teacher sign-in is for playing games. Looks and the Store are for students.");
            await mustDress(x);
            if (!K.okLook(d.lk)) no("invalid-argument", "That look couldn't be saved. Try again.");
            const path = "teacher/" + x.uid + "/profiles/" + K.perKey(x.per), key = K.kidKey(x.nm);
            if (!key) no("invalid-argument", "That look couldn't be saved. Try again.");
            const lk = await store.tx(path, (cur) => {
                const kids = K.withKid((cur && cur.kids) || {}, x.nm), was = kids[key];
                const kid = was && typeof was === "object" ? Object.assign({}, was) : { nm: x.nm, xp: 0, bank: 0, sp: 0, g: 0, ld: "", fx: 0, tr: 0, b: [], best: { c: 0, acc: 0, st: 0 }, t: {} };
                const clean = K.cleanLookFor(d.lk, K.lookMe(kid));
                if (kid.lk === clean) return { data: null, out: clean };
                kids[key] = Object.assign(kid, { lk: clean });
                return { data: Object.assign({ v: 1, per: String(x.per).slice(0, 20) }, cur || {}, { kids, at: now() }), out: clean };
            });
            cache.delete(path);
            return { ok: true, lk };
        },
        /* Dec 16 (the Arcade): the rounds the page kept since the last save, all in one transaction on the period's
           profiles document (kids[their key].xp and .ar only). core.js arcadeApply caps the XP per day. */
        async arcade(d) {
            const { x } = await sessionOf(d.s);
            if (x.t === 1) return { ok: true, xp: 0, t: 1 };   // Dec 18: the teacher's rounds count for nothing (no XP, boss hits, tokens or boards)
            const sent = K.cleanRuns(d.runs), sentFb = K.cleanBlitz(d.blitz);   // Dec 16: Fact Blitz runs come in the same save
            if (!sent.length && !sentFb.length) no("invalid-argument", "Nothing to save.");
            // the teacher turned the Arcade off for this period: its rounds count for nothing (a round that was going as the door closed still does, for a few minutes). My Path (Dec 22), Harbor Park's games (Dec 24) and the fair's (Dec 25) have their own switches.
            // Dec 25: a game the teacher gave them as game work counts whatever is closed: its rounds carry the work's id (js/hubArcade.js). An id this copy of the server hasn't heard of is looked up again first.
            let tcs = await teachDocOf(x.uid); if (sent.some((r) => r.w && r.w !== (GW.workFor(tcs, x.per, x.nm) || {}).id)) tcs = await cached("hubTeach/" + x.uid, 3e3);
            const gw = GW.workFor(tcs, x.per, x.nm), rc = L.reachOf(tcs, x.per), can = (k) => rc[k] || L.justShut(tcs, x.per, k, now()), on = can("arc"), pOn = can("mp"), kOn = can("pk"), fOn = can("fr"), runs = sent.filter((r) => GW.counts(gw, r) || (r.g === "path" ? pOn : K.PARK.includes(r.g) ? kOn : K.FAIR.includes(r.g) ? fOn : on)), blitz = on || (sentFb.length && ranTogether(await goOf(x.uid, x.per, 5e3).catch(() => null), x.nm)) ? sentFb : [];   // Dec 23: with the Arcade's door closed, a class game run still counts
            if (!runs.length && !blitz.length) return { ok: true, xp: 0, off: true };
            await mustBeOpen(x.uid, K.HOURS.grace);   // Dec 17: outside hub hours the rounds stay on the Chromebook (a game finished just after closing still saves)
            const path = "teacher/" + x.uid + "/profiles/" + K.perKey(x.per), key = K.kidKey(x.nm), day = K.dayUTC(now());
            if (!key) no("invalid-argument", "That couldn't be saved. Try again.");
            const today = K.localDay(d.date, now()), daily = blitz.some((b) => b.dy) ? await dailyFor(x.uid, x.cls, today) : null;   // read the plan only for a run of the day
            const out = await store.tx(path, (cur) => {
                const kids = K.withKid((cur && cur.kids) || {}, x.nm), was = kids[key];
                const kid = was && typeof was === "object" ? was : { nm: x.nm, xp: 0, bank: 0, sp: 0, g: 0, ld: "", fx: 0, tr: 0, b: [], best: { c: 0, acc: 0, st: 0 }, t: {} };
                const r = K.arcadeApply(kid, runs, day, d.id, blitz, daily, today);
                if (r.again) return { data: null, out: { xp: 0, kid, hits: 0 } };
                const gd = GW.addDone(kid.gw, gw, runs, now()); if (gd) r.kid.gw = gd;
                kids[key] = r.kid;
                return { data: Object.assign({ v: 1, per: String(x.per).slice(0, 20) }, cur || {}, { kids, at: now() }), out: { xp: r.xp, kid: r.kid, hits: r.hits || 0, pb: K.pbCount(kid, r.kid) } };
            });
            cache.delete(path);
            // Dec 16 (the class boss): right Fact Blitz answers hit this period's boss, when the teacher set one. Its own small
            // document, so the board can watch it; a failure here never loses the save above.
            let boss = 0;
            if (out.hits > 0) {
                try {
                    const hp = K.bossHpFor(await cached("teacher/" + x.uid + "/settings/boss", 60e3), x.per);
                    if (hp) boss = await store.tx("teacher/" + x.uid + "/boss/" + K.perKey(x.per), (cur) => {
                        const r = K.bossHit(cur, hp, K.weekOf(day), day, x.nm, key, out.hits, now());
                        return r.hit > 0 ? { data: r.boss, out: r.hit } : { data: null, out: 0 };
                    });
                } catch (e) { oops("class boss", e); boss = 0; }
            }
            // Dec 17 (tokens): personal bests in this save earn tokens, on the student's own hubKids document
            let tk = null;
            if (out.pb > 0) {
                try {
                    tk = await store.tx("hubKids/" + x.kid, (cur) => {
                        if (!cur || !cur.h) return { data: null, out: null };
                        const r = K.tkPb(cur.tk, out.pb, day, now());
                        return r.got.length ? { data: Object.assign({}, cur, { tk: r.tk }), out: Object.assign(K.tkSlim(r.tk), { got: r.got }) } : { data: null, out: null };
                    });
                } catch (e) { oops("tokens for a best", e); tk = null; }
            }
            return Object.assign({ ok: true, xp: out.xp, me: K.slimKid(out.kid), boss }, tk ? { tk } : {});
        },
        /* Dec 17 (Start together): the class game for this period. game is the Arcade's check while a student waits in
           the lobby (every few seconds, only while they wait): by the period link, no session, and both reads are cached,
           so most checks read nothing. It gives where the game stands and the server's clock, so every countdown ends
           together. join adds their name once (one small transaction). */
        async game(d) {
            if (!K.okLink(d.k)) no("invalid-argument", "This link isn't right.");
            const l = await cached("hubLinks/" + d.k, 60e3);
            if (!l || !K.okUid(l.uid) || !K.okPer(l.per)) return { st: "none", now: now() };
            const go = await goOf(l.uid, l.per, d.w === 1 ? 10e3 : 2e3), g = K.tgState(go, now());
            return { st: g.st, set: g.set, at: g.at, n: g.nms.length, in: !!d.nm && typeof d.nm === "string" && g.nms.includes(d.nm), tch: g.tch || "", ...(go && typeof go.wd === "boolean" && { wd: go.wd }), now: now() };
        },
        async lobby(d) {
            if (!K.okLink(d.k)) no("invalid-argument", "This link isn't right.");
            const l = await cached("hubLinks/" + d.k, 60e3); if (!l || !K.okUid(l.uid) || !K.okPer(l.per)) return { d: null, lv: null, b: null, now: now() };
            const [tc, lv] = await Promise.all([cached("hubTeach/" + l.uid, 10e3), liveOf(l.uid, l.per)]);
            const bs = bellSet(tc, l.per, K.localDay(d.date, now()));
            return { d: L.doorsFor(tc, l.per), ar: L.areaOf(tc, l.per), lv: noCode(lv), b: L.bringOf(tc, l.per, now()), bl: bs.on && !bs.x, ...GW.lobbyPart(tc, l.per), now: now() };
        },
        /* Dec 25 (game work, step 3): in a class where a few have their own, each page asks for its student's. Only theirs is in the answer. */
        async myGw(d) {
            const { x } = await sessionOf(d.s); if (x.t === 1) return { gw: null, gv: "" };
            let tc = await teachDocOf(x.uid); if (GW.stamp(tc, x.per) !== d.gv) tc = await cached("hubTeach/" + x.uid, 3e3);   // the lobby's copy may be newer than this one
            return { gw: GW.shown(GW.workFor(tc, x.per, x.nm)), gv: GW.stamp(tc, x.per) };
        },
        async go(d) {
            const { x } = await sessionOf(d.s), lv = await liveOf(x.uid, x.per); if (!lv) return { none: 1 };
            const out = { k: lv.k, nm: x.nm, per: x.per, uid: x.uid }; if (!lv.code) return out;
            out.code = lv.code; if (lv.k === "notes") { const n = await cached("teacher/" + x.uid + "/games/notes", 15e3), i = Array.isArray(n && n.names) ? n.names.indexOf(x.nm) : -1; if (i >= 0) out.ni = i; }
            return out;
        },
        async seen(d) {
            const { x, k } = await sessionOf(d.s); if (x.t === 1) return { ok: true };
            const h = String(d.h || ""); if (!/^\d{4}-\d{2}-\d{2}:[0-4QT]{0,10}$/.test(h)) no("invalid-argument", "That couldn't be saved.");
            if (!(k.seen && k.seen.h === h)) await store.merge("hubKids/" + x.kid, { seen: { h, at: now() } });
            return { ok: true };
        },
        async join(d) {
            const { x } = await sessionOf(d.s), teach = x.t === 1;
            // Dec 23: a closed Arcade door doesn't shut a student out of the class game: their teacher opened that for them
            if (!teach && !(await hoursOf(x.uid)).open) return { st: "none", closed: true, now: now() };
            const path = goPath(x.uid, x.per);
            const g = await store.tx(path, (cur) => {
                const nx = K.tgJoin(cur, x.nm, now(), teach);
                return { data: nx, out: K.tgState(nx || cur, now()) };
            });
            cache.delete(path);
            return { st: g.st, set: g.set, at: g.at, n: g.nms.length, in: g.nms.includes(x.nm), tch: g.tch || "", now: now() };
        },
        /* Dec 18 (Eddie: "Is there a way for kids to start a live game their self and play with other students in that
           class period? 1v1 or group"): a student's own room (core.js ROOM). rOpen makes it (1 write), rJoin adds a
           classmate by its code (1 small write), room is the waiting check by the class link with no session (a cached
           read, like game), rStart is the host's Start (1 write), rScore posts their right answers once after the run
           (1 write; the server scores the log itself), rLeave takes their name off, or closes the room for the host.
           Only the same period's students can find a code; the Arcade switch and school hours apply. */
        async rOpen(d) {
            const { x } = await sessionOf(d.s);
            await roomOk(x.uid, x.per, x);
            if (!K.okCap(d.cap) || !K.okRoomSet(d.set)) no("invalid-argument", "Pick 1v1 or a group, and what to play.");
            if (K.isTurns(d.set) && d.cap !== 2) no("invalid-argument", "That one is for two players. Pick 1v1.");
            const path = "hubRooms/" + x.kid, t = now(), mine = K.roomState(await store.get(path), t);
            if (mine.st === "count" || mine.st === "run") no("failed-precondition", "Finish the game you're in first.");
            // Dec 21: classmates' scores land a second or two after the minute; a new room would wipe them
            if (mine.st === "done" && t < mine.at + K.roomRun(mine.set) + 8e3 && mine.nms.some((n) => !Object.prototype.hasOwnProperty.call(mine.sc, n))) no("failed-precondition", "Your last game is still counting scores. Try again in a few seconds.");
            let code = "";
            for (let i = 0; i < 6 && !code; i++) {
                const c = String(randomBytes(2).readUInt16BE(0) % 9000 + 1000);
                const taken = (await store.query("hubRooms", [["uid", x.uid], ["per", x.per], ["code", c]])).some((r) => r.id !== x.kid && K.roomState(r.data, t).st !== "none");
                if (!taken) code = c;
            }
            if (!code) no("unavailable", "That didn't go through. Try again.");
            if (mine.code) roomCache.delete(x.uid + "|" + x.per + "|" + mine.code);
            const doc = K.roomNew(x.uid, x.per, x.nm, code, d.cap, d.set, t, x.t === 1);
            await store.set(path, doc);
            return K.roomView(K.roomState(doc, t), x.nm, t);
        },
        async rJoin(d) {
            const { x } = await sessionOf(d.s);
            await roomOk(x.uid, x.per, x);
            if (!K.okCode(d.code)) return { bad: "Type the 4-digit code." };
            const r = await roomOf(x.uid, x.per, d.code, 0);
            if (!r) return { bad: "That code isn't open in your class right now." };
            const out = await store.tx("hubRooms/" + r.id, (cur) => {
                const j = K.roomJoin(cur, x.nm, now(), x.t === 1);
                return { data: j.doc || null, out: j.why ? { why: j.why } : { doc: j.doc || cur } };
            });
            roomCache.delete(x.uid + "|" + x.per + "|" + d.code);
            if (out.why) return { bad: out.why === "full" ? "That room is full." : out.why === "started" ? "That game already started." : "That code isn't open in your class right now." };
            return K.roomView(K.roomState(out.doc, now()), x.nm, now());
        },
        async room(d) {
            if (!K.okLink(d.k)) no("invalid-argument", "This link isn't right.");
            const l = await cached("hubLinks/" + d.k, 60e3);
            if (!l || !K.okUid(l.uid) || !K.okPer(l.per) || !K.okCode(d.code)) return { st: "none", now: now() };
            const r = await roomOf(l.uid, l.per, d.code, 2e3);
            return r ? K.roomView(K.roomState(r.data, now()), K.okName(d.nm) ? d.nm : "", now()) : { st: "none", now: now() };
        },
        async rStart(d) {
            const { x } = await sessionOf(d.s);
            await roomOk(x.uid, x.per, x);
            const path = "hubRooms/" + x.kid;
            const doc = await store.tx(path, (cur) => { const nx = K.roomStart(cur, x.nm, now()); return { data: nx, out: nx || cur }; });
            const s = K.roomState(doc, now());
            if (s.code) roomCache.delete(x.uid + "|" + x.per + "|" + s.code);
            return K.roomView(s, x.nm, now());
        },
        async rScore(d) {
            const { x } = await sessionOf(d.s);
            if (x.t !== 1) await mustBeOpen(x.uid, K.HOURS.grace);   // a run that ends just after the bell still counts, like the Arcade save
            if (!K.okCode(d.code)) no("invalid-argument", "That room isn't right.");
            const r = await roomOf(x.uid, x.per, d.code, 0);
            if (!r) return { st: "none", now: now() };
            if (K.isSolo(r.data.set)) {   // Dec 23: a race in an Arcade game. Its points are kept to what their right answers could earn.
                const set = r.data.set, v = Math.min(K.soloCap(set, d.q), Math.max(0, Math.floor(+d.v || 0))), doc = await store.tx("hubRooms/" + r.id, (cur) => { const nx = K.roomScore(cur, x.nm, v, now(), d.early ? 0 : undefined, d); return { data: nx, out: nx || cur }; });
                roomCache.delete(x.uid + "|" + x.per + "|" + d.code); return K.roomView(K.roomState(doc, now()), x.nm, now());
            }
            const [run] = K.cleanBlitz([{ set: r.data.set, id: "room" + d.code, lg: d.lg }]), sc = run ? K.scoreBlitz(run) : { ok: false, r: 0, total: 0 };
            const right = sc.ok ? sc.r : 0, took = sc.ok ? sc.total : run ? K.ROOM.run : 0;
            const doc = await store.tx("hubRooms/" + r.id, (cur) => { const nx = K.roomScore(cur, x.nm, right, now(), took); return { data: nx, out: nx || cur }; });
            roomCache.delete(x.uid + "|" + x.per + "|" + d.code);
            return K.roomView(K.roomState(doc, now()), x.nm, now());
        },
        /* Dec 23: a racer reached somewhere new: save where they are, and hear where everyone else is (1 small write; the page sends one at most every 20 seconds). */
        async rLive(d) {
            const { x } = await sessionOf(d.s); if (!K.okCode(d.code)) return { st: "none", now: now() };
            const r = await roomOf(x.uid, x.per, d.code, 2e3); if (!r) return { st: "none", now: now() };
            const doc = await store.tx("hubRooms/" + r.id, (cur) => { const nx = K.roomLive(cur, x.nm, d, now()); return { data: nx, out: nx || cur }; });
            roomCache.delete(x.uid + "|" + x.per + "|" + d.code); return K.roomView(K.roomState(doc, now()), x.nm, now());
        },
        async rLeave(d) {
            const { x } = await sessionOf(d.s);
            if (!K.okCode(d.code)) return { st: "none", now: now() };
            const r = await roomOf(x.uid, x.per, d.code, 0);
            if (!r) return { st: "none", now: now() };
            const path = "hubRooms/" + r.id, lv = K.roomLeave(r.data, x.nm, now());
            if (lv.close) await store.del(path);
            else if (lv.doc) await store.tx(path, (cur) => { const l2 = K.roomLeave(cur, x.nm, now()); return { data: l2.doc || null, out: null }; });
            roomCache.delete(x.uid + "|" + x.per + "|" + d.code);
            return { st: "none", now: now() };
        },
        /* Dec 17 (the Store): buy one look with tokens (it goes on right away), or wear / take off one they own. */
        async buy(d) {
            const { x } = await sessionOf(d.s);
            if (x.t === 1) no("failed-precondition", "Teacher sign-in is for playing games. Looks and the Store are for students.");
            await mustDress(x);
            let me = null;   // an extra needs a level: read their game record (one read, only for extras)
            if (K.storeLv(d.id)) { const p = await store.get("teacher/" + x.uid + "/profiles/" + K.perKey(x.per)); me = K.lookMe(K.kidIn(p && p.kids, x.nm)); }
            return store.tx("hubKids/" + x.kid, (cur) => {
                const r = K.tkBuy(cur && cur.tk, d.id, me);
                if (r.bad) return { data: null, out: { bad: r.bad, tk: K.tkSlim(cur && cur.tk) } };
                return { data: Object.assign({}, cur, { tk: r.tk }), out: { ok: true, tk: K.tkSlim(r.tk) } };
            });
        },
        async wear(d) {
            const { x } = await sessionOf(d.s);
            if (x.t === 1) no("failed-precondition", "Teacher sign-in is for playing games. Looks and the Store are for students.");
            await mustDress(x);
            return store.tx("hubKids/" + x.kid, (cur) => {
                const r = K.tkWear(cur && cur.tk, d.kind, d.id == null ? null : d.id);
                if (r.bad) return { data: null, out: { bad: r.bad, tk: K.tkSlim(cur && cur.tk) } };
                return { data: Object.assign({}, cur, { tk: r.tk }), out: { ok: true, tk: K.tkSlim(r.tk) } };
            });
        },
        /* Dec 16: the Arcade leaderboards, read when the student opens the Arcade (not on every page load). This period's
           board comes from the profiles document the page already reads; the all-classes board reads each of the teacher's
           periods' profiles documents (cached here 10 s). Writes nothing. Periods with the Arcade off are left out. */
        async board(d) {
            const { x } = await sessionOf(d.s);
            const tc = await teachDocOf(x.uid).catch(() => null);
            if (x.t !== 1 && !L.plays(L.reachOf(tc, x.per))) return { off: true };
            if (x.t !== 1 && !(await hoursOf(x.uid)).open) return { off: true, closed: true };   // Dec 17: no board reads outside hub hours
            const wk = K.weekOf(K.dayUTC(now())), me = { nm: x.nm, per: x.per };
            const r = await cached("teacher/" + x.uid + "/rosters/all", 60e3), periods = r && r.periods && typeof r.periods === "object" ? r.periods : {};
            const docOf = (per) => cached("teacher/" + x.uid + "/profiles/" + K.perKey(per), 10e3);   // Dec 17: 10 s (was 30) so new XP shows sooner
            const allOn = K.allBoardOn(tc), pers = allOn ? Object.keys(periods).filter((p) => K.okPer(p) && K.rosterNames(periods, p).length && K.arcOn(tc, p)).slice(0, 12) : [];
            const own = await docOf(x.per), others = await Promise.all(pers.map((p) => (p === x.per ? own : docOf(p))));
            const ownNames = K.rosterNames(periods, x.per);
            const mine = K.rankBoard(K.boardRows(own && own.kids, ownNames, wk, ""), me);
            const all = allOn ? K.rankBoard(pers.flatMap((p, i) => K.boardRows(others[i] && others[i].kids, K.rosterNames(periods, p), wk, p)), me) : null;
            // Fact Blitz bests from the same documents (no extra reads); only sets somebody has played.
            const fb = {};
            K.BLITZ_SETS.forEach((set) => {
                const m = K.rankBoard(K.blitzRows(own && own.kids, ownNames, set, ""), me, "pm");
                const a = allOn ? K.rankBoard(pers.flatMap((p, i) => K.blitzRows(others[i] && others[i].kids, K.rosterNames(periods, p), set, p)), me, "pm") : null;
                if (m.count || (a && a.count)) fb[set] = { mine: m, all: a };
            });
            // Dec 16 (Eddie: today's board first, all-time a tap away, with 7th and 8th grade): today's Fact Blitz of the
            // day, all-time XP, and a board per grade when the teacher's classes are in more than one grade.
            const today = K.localDay(d.date, now()), daily = await dailyFor(x.uid, x.cls, today);
            const cls = allOn ? await classesOf(tc) : {}, gr = {};
            if (allOn) { cls[x.per] = cls[x.per] || K.gradeWords(x.cls, ""); pers.forEach((p, i) => { const g = K.gradeOf(cls[p]); if (g) (gr[g] = gr[g] || []).push(i); }); }
            const grades = Object.keys(gr).map(Number).sort((a, b) => a - b), byGrade = grades.length > 1;
            const three = (rowsOf, key) => {
                const out = { mine: K.rankBoard(rowsOf(own && own.kids, ownNames, ""), me, key), all: allOn ? K.rankBoard(pers.flatMap((p, i) => rowsOf(others[i] && others[i].kids, K.rosterNames(periods, p), p)), me, key) : null };
                if (byGrade) { out.gr = {}; grades.forEach((g) => { out.gr[g] = K.rankBoard(gr[g].flatMap((i) => rowsOf(others[i] && others[i].kids, K.rosterNames(periods, pers[i]), pers[i])), me, key); }); }
                return out;
            };
            const mineToday = daily ? K.dailyMine(K.kidIn(own && own.kids, x.nm), daily, today) : null;
            const day = daily ? Object.assign({ date: today, n: mineToday.n, b: mineToday.b }, daily, { board: three((k, n, p) => K.dailyRows(k, n, daily.set, today, p), "pm") }) : null;
            const xp = three((k, n, p) => K.xpRows(k, n, p), "xp"), fbAll = {};
            K.BLITZ_SETS.forEach((set) => { const b = three((k, n, p) => K.blitzRows(k, n, set, p), "pm"); if (b.mine.count || (b.all && b.all.count)) fbAll[set] = b; });
            const climb = K.climbStds(await cached("teacher/" + x.uid + "/standards/progress", 300e3).catch(() => null), x.cls);   // Dec 22 (The Climb): one shared read every 5 minutes
            const dv = K.diveOf(tc, x.per);   // Dec 22: the dive their teacher gave this period (Depth Finder)
            return { wk, per: x.per, climb, ...(dv && { dive: dv }), mine, all, fb, daily: day, xp, fbAll, grades: byGrade ? grades : [], myGrade: K.gradeOf(K.gradeWords(x.cls, await labelOf(tc, x.per))) };
        },
        async out(d) {
            if (K.okSess(d.s)) await store.del("hubSess/" + sha(d.s));
            return { ok: 1 };
        },

        /* ---------- the teacher's Student codes page ---------- */
        async tLinks(d, auth) {
            const uid = await teacherOf(auth);
            const pers = (Array.isArray(d.pers) ? d.pers : []).filter((p) => Array.isArray(p) && K.okPer(p[0])).slice(0, 12);
            const me = (await store.get("hubTeach/" + uid)) || {}, links = Object.assign({}, me.links || {});
            let grew = false;
            for (const [per, cls, lb0] of pers) {
                const lb = K.cleanLb(lb0);
                const k = links[per], l = K.okLink(k) ? await store.get("hubLinks/" + k) : null;
                if (l && l.uid === uid && l.per === per) { if (K.okCls(cls) && (l.cls !== cls || (lb && l.lb !== lb))) await store.merge("hubLinks/" + k, lb ? { cls, lb } : { cls }); continue; }
                links[per] = await makeLink(uid, per, cls, lb); grew = true;
            }
            if (grew || !(await store.get("teacher/" + uid + "/settings/hubLinks"))) await saveLinks(uid, links);
            const tc = grew ? await store.get("hubTeach/" + uid) : me;
            return { links, arcOff: K.arcOffOf(tc), mpOff: K.pathOffOf(tc), wardOff: K.wardOffOf(tc), arcAll: K.allBoardOn(tc), hrs: K.hoursSlim(tc && tc.hrs), tp: K.tpSlim(tc && tc.tp, now()), dive: Object.fromEntries(pers.map(([p]) => [p, K.diveOf(tc, p)]).filter((e) => e[1])) };
        },
        async tNew(d, auth) {
            const uid = await teacherOf(auth);
            if (!K.okPer(d.per)) no("invalid-argument", "Pick a period.");
            const me = (await store.get("hubTeach/" + uid)) || {}, links = Object.assign({}, me.links || {}), old = links[d.per];
            if (K.okLink(old)) { const l = await store.get("hubLinks/" + old); if (l && l.uid === uid) await store.del("hubLinks/" + old); }
            links[d.per] = await makeLink(uid, d.per, d.cls, d.lb);
            await saveLinks(uid, links);
            return { links };
        },
        /* Dec 16: the Arcade on or off for one period (Students > Codes). Students in that period no longer see the
           Arcade tab once their page next loads, and rounds sent after that earn nothing. */
        async tArcade(d, auth) {
            const uid = await teacherOf(auth);
            if (!K.okPer(d.per) || typeof d.on !== "boolean") no("invalid-argument", "Pick a period.");
            const arcOff = await store.tx("hubTeach/" + uid, (cur) => {
                const off = K.arcOffOf(cur);
                if (d.on) delete off[d.per]; else off[d.per] = true;
                return { data: Object.assign({}, cur || {}, { arcOff: off, arcAt: now() }), out: off };
            });
            cache.delete("hubTeach/" + uid);
            return { arcOff };
        },
        /* Dec 23: the Remote's Student hub card. */
        async tHub(d, auth) {
            const uid = await teacherOf(auth); if (!K.okPer(d.per)) no("invalid-argument", "Pick a period.");
            const [tc, lv, names] = await Promise.all([store.get("hubTeach/" + uid), liveOf(uid, d.per), namesOf(uid, d.per)]), k = tc && tc.links && tc.links[d.per], l = K.okLink(k) ? await cached("hubLinks/" + k, 60e3).catch(() => null) : null, cls = (l && l.cls) || (K.okCls(d.cls) ? d.cls : "");
            const ag = await weekOf(uid, cls, K.localDay(d.date, now())).catch(() => null), out = { d: L.doorsOf(tc, d.per), ar: L.areaOf(tc, d.per), all: L.calledIn(tc, d.per), lv: noCode(lv), ag: ag ? { h: ag.h } : null, n: names.length, link: !!l };
            const some = GW.groupsOf(tc, d.per).length > 0; if (!GW.workOf(tc, d.per) && !some) out.gw = null; else try { const c = GW.classOf(tc, d.per, names, await store.get("teacher/" + uid + "/profiles/" + K.perKey(d.per)), K); out.gw = GW.brief(c.w, c.kids); if (c.xs.length) out.gwx = c.xs.map((x) => Object.assign(GW.brief(x.w, x.kids), { who: x.kids.map((k) => k.nm) })); } catch (e) { oops("the game work card", e); }   // Dec 25: one read more, and only for a class that has some. If it fails, only this part of the card is missing
            const br = await bell.card(uid, d.per, cls, K.localDay(d.date, now()), tc, names).catch((e) => (oops("the bell ringer card", e), null)); if (br) out.bl = await afterBell(br);
            if (d.who === true && ag) { const by = new Map(); (await store.query("hubKids", [["uid", uid], ["per", d.per]])).forEach((r) => by.set(r.data.nm, r.data)); out.kids = names.map((nm) => { const q = by.get(nm); return { nm, seen: !!(q && q.seen && q.seen.h === ag.h) }; }); }
            return out;
        },
        async tDoors(d, auth) {
            const uid = await teacherOf(auth); if (!K.okPer(d.per)) no("invalid-argument", "Pick a period.");
            if (typeof d.all !== "boolean" && d.ar !== "" && !L.AREAS.includes(d.ar) && !L.DOORS.some((k) => typeof d[k] === "boolean")) no("invalid-argument", "Pick a door.");
            const rec = "hubTeach/" + uid, go = goPath(uid, d.per), out = await store.many(async (tx) => {
                const cur = await tx.get(rec), g = await tx.get(go), nx = d.all === false ? L.shutAll(cur, d.per) : d.all === true ? L.openAgain(cur, d.per) : typeof d.ar === "string" ? L.setArea(cur, d.per, d.ar) : L.setDoors(cur, d.per, d), was = L.reachOf(cur, d.per), is = L.reachOf(nx, d.per);   // Dec 26: ar: which part of the 3D world this class has
                tx.set(rec, Object.assign(nx, { doorAt: now(), shutAt: L.shutTimes(cur, d.per, was, is, now()) })); if (was.wd !== is.wd || (g && typeof g.wd === "boolean" && g.wd !== is.wd)) tx.set(go, Object.assign({}, g || {}, { wd: is.wd }));   // open pages in the Wardrobe hear about it from the class-game document, as before
                return { d: L.doorsOf(nx, d.per), ar: L.areaOf(nx, d.per), all: L.calledIn(nx, d.per) };
            });
            cache.delete(rec); cache.delete(go); return out;
        },
        /* Dec 23: students start the bell ringer themselves, for one period. on: the switch. x: time's up for today, or open again. */
        async tBell(d, auth) {
            const uid = await teacherOf(auth); if (!K.okPer(d.per) || (typeof d.on !== "boolean" && typeof d.x !== "boolean")) no("invalid-argument", "Pick a period.");
            const day = K.localDay(d.date, now()), b = await store.tx("hubTeach/" + uid, (cur) => {
                const was = bellSet(cur, d.per, day), nx = { on: typeof d.on === "boolean" ? d.on : was.on, x: (typeof d.x === "boolean" ? d.x : was.x && d.on !== true) ? day : "" };
                return { data: Object.assign({}, cur || {}, { bell: Object.assign({}, cur && cur.bell, { [d.per]: nx }) }), out: bellSet({ bell: { [d.per]: nx } }, d.per, day) };
            });
            cache.delete("hubTeach/" + uid); return b;
        },
        async tBring(d, auth) {
            const uid = await teacherOf(auth); if (!K.okPer(d.per) || !["game", "room", "arena", "notes"].includes(d.k)) no("invalid-argument", "Pick a period.");
            await store.tx("hubTeach/" + uid, (cur) => ({ data: Object.assign({}, cur || {}, { bring: Object.assign({}, cur && cur.bring, { [d.per]: { k: d.k, at: now() } }) }), out: 1 }));
            cache.delete("hubTeach/" + uid); return { ok: true, at: now() };
        },
        /* Dec 22: My Path on or off for one period (Students > Codes), the same way. */
        async tPath(d, auth) {
            const uid = await teacherOf(auth);
            if (!K.okPer(d.per) || typeof d.on !== "boolean") no("invalid-argument", "Pick a period.");
            const mpOff = await store.tx("hubTeach/" + uid, (cur) => {
                const off = K.pathOffOf(cur);
                if (d.on) delete off[d.per]; else off[d.per] = true;
                return { data: Object.assign({}, cur || {}, { mpOff: off, mpAt: now() }), out: off };
            });
            cache.delete("hubTeach/" + uid);
            return { mpOff };
        },
        /* Dec 22: the Wardrobe (the Store and Make it yours) open or closed for one period (Students > Codes). The teacher's record is the
           rule; the class-game document is how pages that are already open hear about it (goOf). Both are written, or neither. */
        async tWard(d, auth) {
            const uid = await teacherOf(auth);
            if (!K.okPer(d.per) || typeof d.on !== "boolean") no("invalid-argument", "Pick a period.");
            const rec = "hubTeach/" + uid, go = goPath(uid, d.per);
            const wardOff = await store.many(async (tx) => {
                const cur = await tx.get(rec), g = await tx.get(go), off = K.wardOffOf(cur);
                if (d.on) delete off[d.per]; else off[d.per] = true;
                tx.set(rec, Object.assign({}, cur || {}, { wardOff: off, wardAt: now() }));
                tx.set(go, Object.assign({}, g || {}, { wd: d.on }));
                return off;
            });
            cache.delete(rec); cache.delete(go);
            return { wardOff };
        },
        /* Dec 22: a Depth Finder dive on one standard for a period (Students > Codes); std null takes it back. */
        async tDive(d, auth) {
            const uid = await teacherOf(auth);
            if (!K.okPer(d.per) || (d.std !== null && !K.okStd(d.std))) no("invalid-argument", "Pick a period and a standard.");
            const dive = await store.tx("hubTeach/" + uid, (cur) => {
                const all = Object.assign({}, cur && cur.dive); if (d.std === null) delete all[d.per]; else all[d.per] = { s: d.std, at: now() };
                return { data: Object.assign({}, cur || {}, { dive: all }), out: K.diveOf({ dive: all }, d.per) };
            });
            cache.delete("hubTeach/" + uid);
            return { dive };
        },
        /** Who has done it since it was given: a full dive on that standard, with their best on it. One read. */
        async tDiveDone(d, auth) {
            const uid = await teacherOf(auth);
            if (!K.okPer(d.per)) no("invalid-argument", "Pick a period.");
            const dv = K.diveOf(await store.get("hubTeach/" + uid), d.per); if (!dv) return { dive: null, kids: [] };
            const names = await namesOf(uid, d.per), doc = await store.get("teacher/" + uid + "/profiles/" + K.perKey(d.per)), from = K.dayUTC(dv.at);
            return { dive: dv, kids: names.map((nm) => { const b = K.diveBest((K.kidIn(doc && doc.kids, nm) || {}).ar, dv.s); return { nm, ft: b.ft, done: !!b.d && b.d >= from }; }) };
        },
        /* Dec 25 (QUEUE 391): game work, for the teacher's page (js/gameWorkPage.js). One read of the class list, and one a period that has some. */
        async tGames(d, auth) {
            const uid = await teacherOf(auth), pers = persOf(d.pers), tc = await store.get("hubTeach/" + uid); cache.set("hubTeach/" + uid, { at: now(), data: tc });
            return gamesOf(uid, pers, tc);
        },
        async tGame(d, auth) {
            const uid = await teacherOf(auth), pers = persOf(d.pers), id = randomBytes(5).toString("hex");
            if (!pers.length || (d.std !== null && !K.okStd(d.std))) no("invalid-argument", "Pick a class and a standard.");
            const few = d.few === true; if (!few && (d.who || d.x)) no("invalid-argument", "Pick one class."); let who = null; if (few) { if (pers.length !== 1 || (d.x && !GW.okId(d.x))) no("invalid-argument", "Pick one class."); cache.delete("teacher/" + uid + "/rosters/all"); const on = await namesOf(uid, pers[0]), l = Array.isArray(d.who) ? d.who : []; who = on.filter((nm) => l.includes(nm)); if (d.std !== null && l.some((nm) => !on.includes(nm))) no("invalid-argument", "The class list has changed. Look again."); }   // the list as it is now, so nobody picked is left out without a word
            const r = await store.tx("hubTeach/" + uid, (cur) => { const x = GW.given(cur, { pers, std: d.std, gs: d.gs, n: d.n, lk: d.lk, ...(few ? { who, x: d.x || "", sig: typeof d.sig === "string" ? d.sig : "", again: d.again === true } : { again: persOf(d.again) }) }, id, now(), randomBytes(5).toString("hex")); return { data: x.data || null, out: x }; });
            cache.delete("hubTeach/" + uid); if (r.bad) no("invalid-argument", r.bad);
            return gamesOf(uid, pers, r.data);
        },
        /* Step 3: the same for a few students of one class. Its own name, so that a server that hasn't heard of it yet refuses, and never gives their work to the whole class. */
        async tFew(d, auth) { return OPS.tGame(Object.assign({}, d, { few: true }), auth); },
        /* Dec 16: the all-classes Arcade leaderboard on or off for every period (Students > Codes). */
        async tArcadeAll(d, auth) {
            const uid = await teacherOf(auth);
            if (typeof d.on !== "boolean") no("invalid-argument", "Pick on or off.");
            await store.tx("hubTeach/" + uid, (cur) => ({ data: Object.assign({}, cur || {}, { arcAllOff: !d.on, arcAt: now() }), out: 1 }));
            cache.delete("hubTeach/" + uid);
            return { arcAll: d.on };
        },
        /* Dec 17: hub hours for every period (Students > Codes). on, start and end ("HH:MM", start before end), the
           teacher's time zone and school year (the one their own pages use; js/schoolCal.js). Students see the change the
           next time their page loads; saves are refused outside the hours right away. */
        async tHours(d, auth) {
            const uid = await teacherOf(auth);
            if (typeof d.on !== "boolean") no("invalid-argument", "Pick on or off.");
            const c = K.cleanHours({ on: true, s: d.s, e: d.e, tz: d.tz, yr: d.yr });
            if (d.s !== c.s || d.e !== c.e || !c.on) no("invalid-argument", "Pick a start time before the end time.");
            const hrs = { on: d.on, s: c.s, e: c.e, tz: c.tz, yr: c.yr, at: now() };
            await store.tx("hubTeach/" + uid, (cur) => ({ data: Object.assign({}, cur || {}, { hrs }), out: 1 }));
            cache.delete("hubTeach/" + uid);
            return { hrs: K.hoursSlim(hrs) };
        },
        /* Dec 18: the teacher's PIN and game name (Students > Codes). pin null takes it away; unlock clears the wrong tries.
           A new or removed PIN signs out every teacher session (gen). Only its salted hash is kept. */
        async tPin(d, auth) {
            const uid = await teacherOf(auth), t = now();
            if (d.unlock === true) {
                await store.tx("hubTeach/" + uid, (cur) => (cur && cur.tp && cur.tp.h ? { data: Object.assign({}, cur, { tp: Object.assign({}, cur.tp, { fails: 0, failAt: 0, lock: 0 }) }), out: 1 } : { data: null, out: 0 }));
            } else if (d.pin === null) {
                await store.tx("hubTeach/" + uid, (cur) => ({ data: Object.assign({}, cur || {}, { tp: { gen: ((cur && cur.tp && cur.tp.gen) || 0) + 1, setAt: 0 } }), out: 1 }));
            } else {
                const nm = K.cleanTName(d.nm);
                if (!nm) no("invalid-argument", "Type the name students see, like Mr. Rivera (letters, 2 to 20).");
                if (d.pin === undefined || d.pin === "") {   // just a new name, same PIN
                    const done = await store.tx("hubTeach/" + uid, (cur) => (cur && cur.tp && cur.tp.h ? { data: Object.assign({}, cur, { tp: Object.assign({}, cur.tp, { nm }) }), out: 1 } : { data: null, out: 0 }));
                    if (!done) no("failed-precondition", "Set a PIN first.");
                } else {
                    if (!K.okPin(d.pin)) no("invalid-argument", "Your PIN is 4 to 8 numbers.");
                    if (K.weakPin(d.pin)) no("invalid-argument", "That PIN is too easy to guess. Pick numbers that aren't all the same or in a row.");
                    const salt = randomBytes(16).toString("hex");
                    await store.tx("hubTeach/" + uid, (cur) => ({ data: Object.assign({}, cur || {}, { tp: { h: hashCode(d.pin, salt), s: salt, nm, gen: ((cur && cur.tp && cur.tp.gen) || 0) + 1, fails: 0, failAt: 0, lock: 0, setAt: t } }), out: 1 }));
                }
            }
            cache.delete("hubTeach/" + uid);
            return { tp: K.tpSlim((await store.get("hubTeach/" + uid) || {}).tp, now()) };
        },
        /* Dec 18: the teacher's Remote checks a "Teacher sign-in" typed on a Vault Raid or Live Arena device. Same PIN, same locks. */
        async tCheck(d, auth) {
            const uid = await teacherOf(auth), r = await pinTry(uid, d.pin);
            return r.ok ? { ok: 1, nm: r.nm } : r;
        },
        async tKids(d, auth) {
            const uid = await teacherOf(auth);
            if (!K.okPer(d.per)) no("invalid-argument", "Pick a period.");
            const names = await namesOf(uid, d.per), t = now(), by = new Map();
            (await store.query("hubKids", [["uid", uid], ["per", d.per]])).forEach((r) => by.set(r.data.nm, r.data));
            return { per: d.per, kids: names.map((nm) => { const k = by.get(nm) || null;
                return { nm, set: !!(k && k.h), setAt: (k && k.setAt) || 0, lastAt: (k && k.lastAt) || 0, resetAt: (k && k.resetAt) || 0,
                    fails: k ? K.failsNow(k, t) : 0, lock: k && K.lockedNow(k, t) ? k.lock : 0, tk: k ? K.tkSlim(k.tk).n : 0 }; }) };
        },
        /* Dec 17 (Eddie, phase 3: a teacher "give tokens" button): tokens for one student, a few, or the whole class.
           n is 1 to TOKENS.giveMax; why is one of the fixed reasons (core.js GIVE_WHY), so nothing typed reaches a student. */
        async tGive(d, auth) {
            const uid = await teacherOf(auth);
            if (!K.okPer(d.per)) no("invalid-argument", "Pick a period.");
            const n = Math.floor(+d.n);
            if (!(n >= 1 && n <= K.TOKENS.giveMax)) no("invalid-argument", "Give 1 to " + K.TOKENS.giveMax + " tokens.");
            const roster = await namesOf(uid, d.per);
            const nms = (Array.isArray(d.nms) ? d.nms : []).filter((nm, i, a) => K.okName(nm) && roster.includes(nm) && a.indexOf(nm) === i).slice(0, K.TOKENS.giveNames);
            if (!nms.length) no("invalid-argument", "Pick at least one student.");
            const t = now();
            for (const nm of nms) {
                await store.tx(await adopt(uid, d.per, nm), (k) => {
                    const base = Object.assign({ uid, per: d.per, nm, gen: newGen() }, k || {});
                    return { data: Object.assign(base, { tk: K.tkGive(base.tk, n, d.why, t).tk }), out: 1 };
                });
            }
            return { ok: 1, given: nms.length, n };
        },
        async tUnlock(d, auth) {
            const uid = await teacherOf(auth);
            if (!K.okPer(d.per) || !K.okName(d.nm)) no("invalid-argument", "Pick a student.");
            if (!(await namesOf(uid, d.per)).includes(d.nm)) no("not-found", "That name isn't on the roster.");
            await store.tx(await adopt(uid, d.per, d.nm), (k) => (k && k.h ? { data: Object.assign({}, k, { fails: 0, failAt: 0, lock: 0, unlockAt: now() }) } : { data: null }));
            return { ok: 1 };
        },
        async tReset(d, auth) {
            const uid = await teacherOf(auth);
            if (!K.okPer(d.per) || !K.okName(d.nm)) no("invalid-argument", "Pick a student.");
            if (!(await namesOf(uid, d.per)).includes(d.nm)) no("not-found", "That name isn't on the roster.");
            const t = now();
            await store.tx(await adopt(uid, d.per, d.nm), (k) => ({ data: { uid, per: d.per, nm: d.nm, gen: k ? (k.gen || 0) + 1 : newGen(), fails: 0, failAt: 0, lock: 0, setAt: 0, lastAt: (k && k.lastAt) || 0, resetAt: t, st: (k && k.st) || null, stAt: (k && k.stAt) || 0, tk: (k && k.tk) || null, was: K.cleanWas(k && k.was), from: (k && +k.from) || 0 }, out: 1 }));   // a new code keeps their page look and their tokens
            return { ok: 1 };
        },
        /* Dec 16 (Eddie: first names only, "they reset"): after the roster's names change, take away every code and
           sign-in saved under a name that is no longer on that period's list, so nothing keeps the old names and each
           student makes a new code the next time they open the hub. Reads the roster fresh, not from the cache. */
        async tForget(d, auth) {
            const uid = await teacherOf(auth), t0 = now();
            const r = await store.get("teacher/" + uid + "/rosters/all"), lists = {};
            const onList = (per, nm) => (lists[per] = lists[per] || K.rosterNames(r && r.periods, per)).includes(nm);
            let kids = 0, sess = 0;   // Dec 22: and the records put away under old names (hubLeft)
            // a query returns at most 200 (index.js): go round again while a full page still had names to take away
            for (const [c, count] of [["hubKids", (n) => { kids += n; }], ["hubSess", (n) => { sess += n; }], ["hubLeft", () => {}]]) {
                for (let round = 0; round < 20; round++) {
                    const page = await store.query(c, [["uid", uid]]); let n = 0;
                    for (const x of page) if (x.data.t !== 1 && !onList(x.data.per, x.data.nm)) { await store.del(c + "/" + x.id); n++; }   // Dec 18: a teacher session is not a roster name
                    count(n); if (page.length < 200 || !n) break;
                }
            }
            await store.tx("hubTeach/" + uid, (cur) => ({ data: (cur && GW.regroup(cur, {}, onList, randomBytes(5).toString("hex"))) || null, out: 1 }));   // Dec 25: nor does a group with its own game work
            cache.clear();
            return { kids, sess, at: t0 };
        },
        /* Dec 22: the Rosters page. A student keeps their hub record when names change (rosterMove.js). */
        async tRosterCheck(d, auth) { return mover.check(await teacherOf(auth), d.adds); },
        async tRoster(d, auth) { return mover.apply(await teacherOf(auth), d); },
        async tRename(d, auth) { return mover.apply(await teacherOf(auth), { hubOnly: true, moves: d.moves }); },
        async tWork(d, auth) {
            const uid = await teacherOf(auth);
            if (!K.okPer(d.per) || !K.okName(d.nm)) no("invalid-argument", "Pick a student.");
            return { nm: d.nm, per: d.per, items: await workOf(uid, d.per, d.nm, await store.get(await adopt(uid, d.per, d.nm))) };
        },
    };

    return async function handle(data, auth) {
        const d = data && typeof data === "object" ? data : {}, op = OPS[d.op];
        if (typeof d.op !== "string" || !Object.prototype.hasOwnProperty.call(OPS, d.op)) no("invalid-argument", "Unknown request.");
        return op(d, auth || null);
    };
}
