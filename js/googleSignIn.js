/* ==========================================================
   googleSignIn.js -- Google sign-in that never opens the
   firebaseapp.com page.

   Firebase's own pop-up finishes on steers-class-board.firebaseapp.com.
   iPhone Safari (and the home-screen app) keep that site's storage
   apart from the school site, so the page says "missing initial
   state" and sign-in dies. Google's sign-in script talks straight back
   to this page instead: it returns an access token, and js/auth.js
   hands that token to Firebase.

   Needs GOOGLE_CLIENT_ID (the Firebase project's web client ID, not a
   secret) and the school site origin in that client's Authorized
   JavaScript origins. With no ID, or if Google's script can't load,
   js/auth.js falls back to the old pop-up.
   ========================================================== */

export const GOOGLE_CLIENT_ID = "997357619072-er8lup54uo6g25ihtv920s2fomr11egj.apps.googleusercontent.com";
const SCRIPT_URL = "https://accounts.google.com/gsi/client";
const SCOPES = "openid email profile";

/** Firebase-style error code for a Google script error type, or null to fall back. */
export function googleErrorCode(type) {
    if (type === "popup_closed") return "auth/popup-closed-by-user";
    if (type === "popup_failed_to_open") return "auth/popup-blocked";
    return "auth/internal-error";
}

let scriptPromise = null;
let tokenClient = null;
let pending = null;
/* Dec 4: a token that arrives after the page stopped waiting (Chrome said "closed" early and the person took a while to
   pick their account) is no longer dropped: it goes to whoever asked (js/signInButton.js), which finishes the sign-in. */
const lateListeners = new Set();
/** Call fn(accessToken) when Google answers after the page stopped waiting. Returns a function that stops listening. */
export function onLateToken(fn) { lateListeners.add(fn); return () => lateListeners.delete(fn); }

function loadScript() {
    if (typeof document === "undefined") return Promise.reject(new Error("no document"));
    if (window.google?.accounts?.oauth2) return Promise.resolve(window.google);
    if (scriptPromise) return scriptPromise;
    scriptPromise = new Promise((resolve, reject) => {
        const el = document.createElement("script");
        el.src = SCRIPT_URL;
        el.async = true;
        el.onload = () => window.google?.accounts?.oauth2 ? resolve(window.google) : reject(new Error("Google script missing"));
        el.onerror = () => { scriptPromise = null; reject(new Error("Google script failed to load")); };
        document.head.appendChild(el);
    });
    return scriptPromise;
}

function buildClient(google, clientId) {
    return google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: SCOPES,
        callback: response => {
            const p = pending; pending = null;
            if (!p) { if (response?.access_token) lateListeners.forEach((fn) => { try { fn(response.access_token); } catch { /* a listener's problem is its own */ } }); return; }
            if (response?.access_token) p.resolve(response.access_token);
            else p.reject(Object.assign(new Error(response?.error || "no token"), { code: "auth/internal-error" }));
        },
        error_callback: error => {
            const p = pending; if (!p) return;
            // Chrome can report "popup_closed" while Google's window is still open (a known quirk when the
            // window is cut off from this page), and the token then arrives anyway. Nov 16 live test: the
            // first window "closed without finishing". Dec 4: the 15-second wait was too short for a first
            // sign-in (choosing the account and the school's sign-in steps take longer), so the first try
            // failed and the second, quicker one worked. Now it keeps listening until the full wait runs out
            // (GOOGLE_WAIT_MS), tells the page (onClosed) so the button can be tapped again, and a token that
            // comes even later still finishes the sign-in (onLateToken).
            if (error?.type === "popup_closed") {
                if (!p.closedOnce) { p.closedOnce = true; try { p.onClosed && p.onClosed(); } catch { /* the page's note only */ } }
                return;
            }
            pending = null;
            p.reject(Object.assign(new Error(error?.type || "error"), { code: googleErrorCode(error?.type) }));
        }
    });
}

/** Load Google's script ahead of the tap, so the sign-in window can open inside it. */
export function prewarmGoogleSignIn() {
    if (!GOOGLE_CLIENT_ID) return;
    loadScript().then(google => { tokenClient = tokenClient || buildClient(google, GOOGLE_CLIENT_ID); }).catch(() => {});
}

/** True when a tap can open Google's window right now (script loaded, ID set). */
export function googleSignInReady() {
    return Boolean(GOOGLE_CLIENT_ID && tokenClient);
}

/** How long to wait for Google's window to answer before saying so (the Home Screen app can lose its reply), even after
 *  Chrome says the window closed. A token that comes later still signs in (onLateToken). */
export const GOOGLE_WAIT_MS = 120000;

/** Opens Google's sign-in window. Call it straight from a tap. Resolves to an access token.
 *  opts.onClosed: called once if Chrome says the window closed (it may still answer). */
export function requestGoogleAccessToken(opts = {}) {
    return new Promise((resolve, reject) => {
        // A second tap replaces the first request instead of leaving it hanging.
        if (pending) pending.reject(Object.assign(new Error("replaced"), { code: "auth/cancelled-popup-request" }));
        const timer = setTimeout(() => {
            if (pending && pending.timer === timer) {
                pending = null;
                reject(Object.assign(new Error("Google did not answer"), { code: "auth/timeout" }));
            }
        }, GOOGLE_WAIT_MS);
        const settle = fn => value => { clearTimeout(timer); fn(value); };
        pending = { resolve: settle(resolve), reject: settle(reject), timer, onClosed: opts.onClosed };
        try { tokenClient.requestAccessToken({ prompt: "select_account" }); }
        catch (error) { clearTimeout(timer); pending = null; reject(Object.assign(error, { code: "auth/popup-blocked" })); }
    });
}
