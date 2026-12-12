/* Dec 11 (Eddie: removed a name on Rosters, tapped Save rosters, and the top bar said "Saving…" for good).
   A Firestore save only finishes when the server answers this page. When the page's connection stalls with no error
   (it has happened on Chromebooks and phones before; see js/firebase.js), the answer never comes, even when the save
   itself already reached the server: his did, three minutes before he wrote. So a save here does not wait forever:
     1. wait up to 6 s for the usual answer;
     2. reopen the connection (store.kick) and wait 6 s more;
     3. ask the server directly, over plain HTTPS (not the stalled connection), whether the document now carries this
        save's stamp. If it does, the save is in.
   Otherwise the result is "unsure", with the save still going (done) so the page can say so and finish later. */
import { auth, firestoreRestBase } from "./firebase.js";
import * as store from "./boardStore.js?v=60";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** true once p resolves, false after ms; a refused save still throws. */
const within = (p, ms) => Promise.race([p.then(() => true), wait(ms).then(() => false)]);

function restBase() {
    try {
        if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && sessionStorage.getItem("anchorboard-emu"))
            return "http://127.0.0.1:8080/v1/projects/steers-class-board/databases/(default)/documents";
    } catch { /* storage blocked: the live address */ }
    return firestoreRestBase;
}

/** The value of one top-level number or text field of teacher/{uid}/{path} on the server, or null (missing, offline, slow). */
export async function serverField(path, field, ms = 6000) {
    const user = auth.currentUser; if (!user || user.isAnonymous) return null;
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms);
    try {
        const token = await user.getIdToken();
        const url = restBase() + "/teacher/" + encodeURIComponent(user.uid) + "/" + path.split("/").map(encodeURIComponent).join("/") + "?mask.fieldPaths=" + encodeURIComponent(field);
        const r = await fetch(url, { headers: { Authorization: "Bearer " + token }, signal: ctl.signal, cache: "no-store" });
        if (!r.ok) return null;
        const v = ((await r.json()).fields || {})[field];
        if (!v) return null;
        return v.integerValue != null ? Number(v.integerValue) : v.doubleValue != null ? Number(v.doubleValue) : v.stringValue != null ? v.stringValue : null;
    } catch { return null; } finally { clearTimeout(to); }
}

/**
 * Save data (which must carry a unique stamp, data[stamp]) to teacher/{uid}/{path}, without waiting forever.
 * Resolves "saved", or { state: "unsure", done } where done is the save still under way (resolves when it finishes).
 * Throws when the server refuses the save. onSlow() runs once, when the usual answer is late.
 */
export async function saveChecked(path, data, { stamp = "at", onSlow = () => {}, first = 6000, after = 6000 } = {}) {
    const p = store.save(path, data);
    p.catch(() => { /* the caller hears about a refusal from the race below, or from done */ });
    if (await within(p, first)) return "saved";
    try { onSlow(); } catch { /* the page's note must not stop the save */ }
    store.kick();
    if (await within(p, after)) return "saved";
    if ((await serverField(path, stamp)) === data[stamp]) return "saved";
    return { state: "unsure", done: p };
}
