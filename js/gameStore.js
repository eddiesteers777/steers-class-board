/* ==========================================
   Anchor Board — where a live game is kept on the games side (gamehost.html). Dec 21, 2026.
   Eddie: "Is there a way for me to let teacher use this for free game without it jumping up my saves (like no saves at all)?"

   On the Remote the game itself (games/room, saved about every 3 seconds) is a Firestore document, and Firestore counts
   every save. For a games account it lives in the Realtime Database instead, which counts none, beside the room the
   students join (js/roomsRt.js). Question sets still come from Firestore, and playing a game never writes there.
     live/{uid}/room   { j: the game as JSON, at }      live/{uid}/cmd   { j, at }     only that teacher (database.rules.json)
   Who may: gameHosts/{email, dots as commas} = "games" | "plus", written with the plan on Teacher access (js/access.js).

   The Realtime Database bills what is downloaded, so the class screen on the same computer gets the game straight from
   the teacher's window (BroadcastChannel), and only listens to the database when that window can't be heard.
========================================== */
import { rtdb } from "./roomsRt.js?v=4";
const SDK = "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";
const LIVE = { "games/room": "room", "games/cmd": "cmd" };
const QUIET = 15000, ASK = 1500;

/** The same calls as boardStore, with the live game moved. show: this page is the class screen. */
export function gameStore(store, show) {
    const uid = store.rooms.uid(), mod = import(SDK);
    const at = async (k) => { const d = await rtdb(); if (!d) throw Object.assign(new Error("no live database"), { code: "unavailable" }); const m = await mod; return { m, r: m.ref(d, "live/" + uid + "/" + k) }; };
    const bc = typeof BroadcastChannel === "function" ? new BroadcastChannel("anchor-games-" + uid) : null;
    let last = null, heard = null;
    if (bc) bc.onmessage = (e) => {
        const d = e.data || {};
        if (d.t === "ask" && !show && last) bc.postMessage({ t: "room", j: last });
        else if (d.t === "room" && show && heard) heard(d.j);
    };
    const snap = (j) => { let data = null; try { data = j ? JSON.parse(j) : null; } catch { data = null; } return { exists: !!data, data, pending: false, fromCache: false }; };
    function listen(k, next, error) {
        let un = null, stopped = false;
        at(k).then(({ m, r }) => { if (!stopped) un = m.onValue(r, (s) => { const v = s.val(); next(snap(v && v.j)); }, (e) => error(e)); }, error);
        return () => { stopped = true; if (un) un(); };
    }
    /* The teacher's window watches only the time of the last save, a few bytes, and fetches the game when somebody else
       saved it (a second window, the start of the page). Its own saves would otherwise all be sent back to it. */
    const mine = new Set();
    function listenLight(k, next, error) {
        let un = null, stopped = false;
        at(k).then(({ m, r }) => { if (!stopped) un = m.onValue(m.child(r, "at"), async (s) => {
            if (mine.has(s.val())) return;
            try { const v = s.exists() ? (await m.get(r)).val() : null; if (!stopped && !(v && mine.has(v.at))) next(snap(v && v.j)); } catch (e) { error(e); }
        }, (e) => error(e)); }, error);
        return () => { stopped = true; if (un) un(); };
    }
    let stamp = 0;
    return {
        ...store,
        watch(path, next, error = () => {}) {
            const k = LIVE[path]; if (!k) return store.watch(path, next, error);
            if (!show && k === "room") return listenLight(k, next, error);
            if (!bc || k !== "room") return listen(k, next, error);
            let un = null, seen = 0; const begun = Date.now();
            heard = (j) => { seen = Date.now(); if (un) { un(); un = null; } next(snap(j)); };
            const beat = () => { if (!un && Date.now() - Math.max(seen, begun - QUIET + ASK) > QUIET) un = listen(k, next, error); bc.postMessage({ t: "ask" }); };
            bc.postMessage({ t: "ask" }); const t = setInterval(beat, 5000), t0 = setTimeout(beat, ASK + 50);
            return () => { clearInterval(t); clearTimeout(t0); heard = null; if (un) un(); };
        },
        async save(path, data, ...more) {
            const k = LIVE[path]; if (!k) return store.save(path, data, ...more);
            const j = JSON.stringify(data);
            if (k === "room" && !show) { last = j; if (bc) bc.postMessage({ t: "room", j }); }
            stamp = Math.max(Date.now(), stamp + 1) + Math.random(); const now = stamp;   // the fraction tells two windows apart
            if (k === "room") { mine.add(now); if (mine.size > 50) mine.delete(mine.values().next().value); }
            const { m, r } = await at(k); return m.set(r, { j, at: now });
        },
    };
}
