/* ==========================================
   Anchor Board — one sign-in, shared by every tab (Dec 23)

   The bug: getAuth() looks for the sign-in in IndexedDB first. It finds it in localStorage, so on every page load it
   MOVES it to IndexedDB, asks the server about it, and only then does setPersistence() move it back. Any other tab
   that looks in between sees nobody signed in. A teacher's tab then clears its saved copy (drafts, the timer, saves
   that hadn't gone up) and reloads; a student's tab has its next save refused.

   The fix: say from the start that the sign-in lives in localStorage. It never moves, so there is nothing to miss.
   A sign-in left in IndexedDB is still found, and a browser that blocks localStorage still uses IndexedDB.

   Every page signs in through here, so it is tried on one device first:
     anchorboard.web.app/remote.html?steady=on     this device uses the fix, in every tab
     anchorboard.web.app/remote.html?steady=off    back to how it was
   When Eddie says it's good for everyone, FOR_EVERYONE turns to true and the old way goes.

   Tests: tools/auth/two-tabs-e2e.mjs
========================================== */
import {
    getAuth, initializeAuth, setPersistence, browserLocalPersistence, indexedDBLocalPersistence, browserSessionPersistence, browserPopupRedirectResolver
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

const FOR_EVERYONE = false, KEY = "anchorboard-steady-signin";

function switchedOn() {
    try {
        const ask = new URLSearchParams(location.search).get("steady");
        if (ask === "on") localStorage.setItem(KEY, "1"); else if (ask === "off") localStorage.removeItem(KEY);
        const on = localStorage.getItem(KEY) === "1"; if (ask === "on" || ask === "off") say(on); return on;
    } catch { return false; /* storage blocked: as before */ }
}

/** A short note for the person who used the switch, so they know it took. */
function say(on) {
    const show = () => { const n = document.createElement("div"); n.setAttribute("role", "status"); n.textContent = "Steady sign-in is " + (on ? "ON" : "OFF") + " on this device."; n.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99999;background:#081B45;color:#fff;border:2px solid #F2B33D;border-radius:12px;padding:14px 20px;font:700 18px/1.3 system-ui,sans-serif;max-width:90vw"; document.body.append(n); setTimeout(() => n.remove(), 7000); };
    if (document.body) show(); else addEventListener("DOMContentLoaded", show, { once: true });
}

/** True when this page keeps the sign-in in one place. */
export const steady = FOR_EVERYONE || switchedOn();

/** The page's sign-in. Use this in place of getAuth() + setPersistence(). */
export function startAuth(app) {
    if (steady) return initializeAuth(app, { persistence: [browserLocalPersistence, indexedDBLocalPersistence, browserSessionPersistence], popupRedirectResolver: browserPopupRedirectResolver });
    const auth = getAuth(app); setPersistence(auth, browserLocalPersistence).catch(() => {}); return auth;
}
