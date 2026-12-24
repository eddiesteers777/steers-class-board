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
   Dec 17 (Eddie: "Is it possible for it to show up instant as if I am standing at the board, rather than the pen stroke
   showing up after I stop that stroke?"): live ink. While the pen moves, the stroke so far is sent here a few times a
   second, and once more when the pen lifts; every other board and Remote of this teacher draws it at once. The drawing is
   still saved to Firestore exactly as before (reloads and linked TVs read that copy), and a page that hears nothing here
   (link down, or one side on an older version) shows the stroke when the pen lifts, as before.
     relay/{uid}/ink   { k: the drawing's key (js/boardApp.js inkKey), by: the page drawing, at: when,
                         id: the stroke, j: the stroke as JSON, d: 1 once the pen lifted }
                       or { k, by, at, x: 1 }: drop that page's live strokes for k (Undo, Clear)
========================================== */
import { rtdb } from "./roomsRt.js?v=4";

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

export const INK_MAX = 60000;   // the rules' cap on one live stroke as JSON; a stroke is about 1 to 3 KB
/** What is stored for one live-ink message, or null (too long, or not a message). */
export function packInk(m) {
    if (!m || typeof m.k !== "string" || !m.k) return null;
    const v = { k: m.k, by: String(m.by || ""), at: +m.at || Date.now() };
    if (m.x) { v.x = 1; return v; }
    if (!m.s || !Array.isArray(m.s.p)) return null;
    const j = JSON.stringify(m.s); if (j.length > INK_MAX) return null;
    v.id = String(m.id || ""); v.j = j; if (m.d) v.d = 1;
    return v;
}
/** A live-ink message from what is stored: { k, by, at, id, s, d } or { k, by, at, x }, or null. */
export function unpackInk(v) {
    if (!v || typeof v.k !== "string" || typeof v.by !== "string") return null;
    const m = { k: v.k, by: v.by, at: +v.at || 0 };
    if (v.x) { m.x = 1; return m; }
    if (typeof v.j !== "string" || typeof v.id !== "string" || !v.id) return null;
    try { const s = JSON.parse(v.j); if (!s || !Array.isArray(s.p) || !s.p.every((n) => typeof n === "number")) return null; m.s = s; } catch (e) { return null; }
    m.id = v.id; m.d = v.d ? 1 : 0; return m;
}

/**
 * Start the backup link for this teacher. onState(d) gets each board state another page sent.
 * onConn(up) hears when the connection comes up or drops. onInk(m), if given, gets each live-ink message another page sent
 * (unpackInk); the copy already stored when the link starts is skipped, so an old stroke is never drawn.
 * Resolves { send(d), sendInk(m), connected(), stop() }, or null when the Realtime Database can't be used here.
 */
export async function startRelay(uid, page, onState, onConn, onInk) {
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
    let unI = null, inkOff = 0;
    const inkRef = R.ref(db, "relay/" + uid + "/ink");
    if (onInk) {
        let first = true;
        unI = R.onValue(inkRef, (s) => {
            if (stopped) return; if (first) { first = false; return; }   // what was there before this page started
            const v = s.val(); if (!v || v.by === page) return;
            const m = unpackInk(v); if (m) { try { onInk(m); } catch (e) { /* the page's handler must not break the link */ } }
        }, () => { /* refused (rules not published yet) or offline: ink shows when the pen lifts, as before */ });
    }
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
        sendInk(m) {
            if (stopped || !up || Date.now() < inkOff) return Promise.resolve(false);
            const v = packInk(Object.assign({}, m, { by: page })); if (!v) return Promise.resolve(false);
            // Refused (for a minute after "push it" the new rule isn't published yet): wait 30 s before trying again.
            return R.set(inkRef, v).then(() => true, () => { inkOff = Date.now() + 30000; return false; });
        },
        connected: () => up && !stopped,
        stop() { stopped = true; up = false; try { un(); } catch (e) { /* fine */ } try { unC(); } catch (e) { /* fine */ } try { if (unI) unI(); } catch (e) { /* fine */ } },
    };
}
