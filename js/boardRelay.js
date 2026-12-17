/* ==========================================
   Anchor Board — backup link between the Remote and the board (Dec 15, 2026).
   Eddie: "why remote is not working". The free Firestore plan's daily save limit ran out at 2:06 PM, and from then
   on nothing the Remote changed reached the board (reads still worked, so both said "Connected").
   The Realtime Database has no daily save limit on the free plan (it limits devices connected at once and data
   downloaded a month), and it already runs the Vault Raid rooms (js/roomsRt.js). So while js/boardStore.js reports
   the limit used up, every board/state change is also sent here, and every board and Remote of this teacher listens.
     relay/{uid}/board   { j: the board state as JSON, by: the page that made it, at: when }
   Dec 17 (Gemini audit, Eddie's list item 1): this is now the main live path. Every board/state change is sent here
   at once, and js/boardApp.js saves the same state to Firestore a few seconds later (one save for a burst of taps),
   so the daily Firestore save limit lasts much longer. Firestore stays the saved copy for reloads, linked TVs and the
   other pages. connected() says whether the Realtime Database connection is up (.info/connected); when it is not,
   boardApp saves to Firestore at once, as before. An old copy (at no newer than what the page has) is ignored.
   database.rules.json: only the signed-in teacher (owner or host) reads and writes their own relay/{uid}.
========================================== */
import { rtdb } from "./roomsRt.js?v=2";

const SDK = "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";
export const MAX_LEN = 300000;   // the rules' cap; a board state is about 10 to 40 KB

/** What is stored for one board state. */
export function pack(d) {
    const j = JSON.stringify(d);
    return j.length > MAX_LEN ? null : { j, by: String(d.by || ""), at: +d.at || Date.now() };
}
/** The board state from what is stored, or null. */
export function unpack(v) {
    if (!v || typeof v.j !== "string") return null;
    try { const d = JSON.parse(v.j); return d && typeof d === "object" ? d : null; } catch (e) { return null; }
}

/**
 * Start the backup link for this teacher. onState(d) gets each board state another page sent.
 * onConn(up) hears when the connection comes up or drops.
 * Resolves { send(d), connected(), stop() }, or null when the Realtime Database can't be used here.
 */
export async function startRelay(uid, page, onState, onConn) {
    if (!uid) return null;
    let R, db;
    try { db = await rtdb(); if (!db) return null; R = await import(SDK); } catch (e) { return null; }
    const ref = R.ref(db, "relay/" + uid + "/board");
    let stopped = false;
    const un = R.onValue(ref, (s) => {
        if (stopped) return;
        const v = s.val(); if (!v || v.by === page) return;
        const d = unpack(v); if (d) onState(d);
    }, () => { /* refused or offline: Firestore is still the main path */ });
    let up = false;
    const unC = R.onValue(R.ref(db, ".info/connected"), (s) => {
        const v = s.val() === true; if (v === up) return; up = v;
        if (!stopped && onConn) { try { onConn(up); } catch (e) { /* the page's handler must not break the link */ } }
    }, () => { up = false; });
    return {
        send(d) {
            if (stopped || !d) return Promise.resolve(false);
            const v = pack(d); if (!v) return Promise.resolve(false);
            return R.set(ref, v).then(() => true, () => false);
        },
        connected: () => up && !stopped,
        stop() { stopped = true; up = false; try { un(); } catch (e) { /* fine */ } try { unC(); } catch (e) { /* fine */ } },
    };
}
