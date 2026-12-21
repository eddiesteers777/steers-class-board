/* ==========================================
   Anchor Board — Teacher sign-in in Vault Raid and Live Arena (Dec 18, 2026; Eddie: "Can you make a way for me as the
   teacher to join any game?").

   On a student device the teacher taps "Teacher sign-in" under the names and types their own PIN (set on Students >
   Codes). The device writes it into its own join entry as tp. The Remote that runs the game (the teacher's own signed-in
   page, the only reader of join entries) asks the student hub server whether it is the PIN (op tCheck, with this
   teacher's sign-in). Only the server knows the PIN; it counts wrong tries and locks like a student's hub code.
   The player is then the teacher's game name, marked tc: 1. Nothing they play saves to profiles or Class Data.

   check(id, pin) -> null while the server is asked (done() runs when it answers), else { ok, nm } | { msg }.
   A device's answer is kept for that same PIN, so a second change to its entry asks nothing.
========================================== */
import { HUB_FN } from "./hubWords.js?v=2";
import { firebaseConfig } from "./firebaseConfig.js?v=1";

const seen = new Map();   // id -> { pin, r, at }
export const okPin = (s) => typeof s === "string" && /^\d{4,8}$/.test(s);

async function ask(pin) {
    const { auth } = await import("./firebase.js");
    if (!auth.currentUser) return { msg: "The teacher's screen isn't signed in." };
    try {
        const tok = await auth.currentUser.getIdToken();
        const r = await fetch(HUB_FN(firebaseConfig.projectId), { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok }, body: JSON.stringify({ data: { op: "tCheck", pin } }) });
        const j = await r.json().catch(() => null), x = j && j.result;
        if (!x) return { msg: "Couldn't check the PIN. Try again in a minute.", again: true };
        if (x.ok) return { ok: true, nm: String(x.nm || "Teacher").slice(0, 20) };
        if (x.none) return { msg: "No teacher PIN is set. Set one on Students > Codes.", again: true };   // again (Dec 21): the answer changes once the PIN is set or the lock ends, so it isn't kept
        if (x.locked) return { msg: x.msg || "Too many wrong PIN tries. Try again later.", again: true };
        return { msg: "That PIN isn't right." };
    } catch (e) { return { msg: "Couldn't check the PIN. Check the Wi-Fi and try again.", again: true }; }
}

export function check(id, pin, done) {
    const was = seen.get(id);
    if (was && was.pin === pin) {
        if (was.r) return was.r.again && Date.now() - was.at > 5e3 ? (seen.delete(id), check(id, pin, done)) : was.r;
        return null;   // still asking
    }
    if (was && !was.r) return null;   // one question at a time for a device
    const e = { pin, r: null, at: Date.now() }; seen.set(id, e);
    ask(pin).then((r) => { e.r = r; e.at = Date.now(); done(); });
    return null;
}
/** A name for the teacher no other player has. */
export function nameFor(nm, players) {
    const used = new Set(Object.values(players || {}).map((x) => String(x.nm || "").toLowerCase()));
    let k = 2, out = nm; while (used.has(out.toLowerCase())) out = nm + " " + k++;
    return out;
}
export const forget = () => seen.clear();
