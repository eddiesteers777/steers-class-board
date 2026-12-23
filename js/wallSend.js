/* ==========================================
   Anchor Board — a student's side of the live whiteboard wall (see js/wallCore.js). Used by js/do.js, js/follow.js for
   Live notes and js/play.js for Vault Raid.
   Nothing here runs, and the Realtime Database code isn't even loaded, until the teacher opens the wall
   (asg/{code}.wall changes, or rooms/{code}.wall in Live notes and Vault Raid). Then new pen lines go up about every second and a half while the student writes, and stop
   when the teacher closes it. It is quiet on every failure: the student's own saved work never depends on it.
     state()  what is on the pad now: { n, p, k, ops, x }, or null (no question open, turned in, closed)
     owner()  the teacher this assignment belongs to; a wall opened by anyone else is ignored
     link()   { R, db } when the page already has the Realtime Database open (a Vault Raid game runs on it): that connection
              is used as it is and never closed here
========================================== */
import { SDK, plan } from "./wallCore.js?v=3";

const EVERY = 1500, FIRST_WAIT = 20000, KEEP = 120000;   // KEEP: stay connected this long after the wall closes, in case it opens again
export function makeWallSend({ app, url, emulator, state, owner, link }) {
    let R = null, db = null, code = "", at = 0, un = [], on = null, sent = null, tick = 0, idleT = 0, errs = 0, run = 0;
    async function load() {
        if (db) return db;
        if (link) { const l = await link(); R = l.R; db = l.db; return db; }
        R = await import(SDK); db = R.getDatabase(app, url);
        if (emulator) R.connectDatabaseEmulator(db, "127.0.0.1", 9000);
        return db;
    }
    function rest(ms) { clearTimeout(idleT); idleT = setTimeout(() => { if (!on) drop(); }, ms); }
    function drop() { run++; clearTimeout(idleT); clearInterval(tick); tick = 0; un.forEach((f) => f()); un = []; on = null; sent = null; if (db && !link) { try { R.goOffline(db); } catch (e) { /* ok */ } } }
    async function start() {
        drop(); const me = run, c = code;
        try { await load(); } catch (e) { return; }
        if (me !== run) return;
        errs = 0; if (!link) R.goOnline(db); rest(FIRST_WAIT);
        un = [R.onValue(R.ref(db, "walls/" + c + "/on"), (s) => {
            const v = s.val(); if (!v || v.o !== owner()) { on = null; sent = null; rest(KEEP); return; }
            if (!on || on.at !== v.at || on.p !== v.p) sent = null;   // opened again: everything on the pad goes up once more
            on = v; clearTimeout(idleT);
        }, () => { at = 0; drop(); }),   // the sign-in blinked: the next room update starts it again
        R.onValue(R.ref(db, ".info/connected"), (s) => { if (s.val() !== true) sent = null; })];
        tick = setInterval(send, EVERY);
    }
    function send() {
        if (!on || errs > 5) return;
        const now = state(); if (!now || now.p !== on.p) return;
        const p = plan(sent, now); if (!p) return;
        const ref = R.ref(db, "walls/" + code + "/s/" + now.u), first = !sent, a = R.serverTimestamp(); sent = p.next;
        const go = p.set ? R.set(ref, Object.assign({ n: now.n, p: now.p, a }, p.set)) : R.update(ref, Object.assign({ a }, p.add));
        go.then(() => { errs = 0; }, () => { errs++; sent = null; });
        if (first) R.onDisconnect(ref).update({ off: 1 }).catch(() => {});   // the page closed, or the Chromebook went to sleep
    }
    return {
        /** The assignment's wall mark changed (or the assignment opened with one). */
        hint(c, v) { v = +v || 0; if (c === code && v === at) return; const was = code; code = c; at = v; if (v) start(); else if (c !== was) drop(); },
        stop() { code = ""; at = 0; if (tick || un.length) drop(); },
        on: () => !!on,
    };
}
