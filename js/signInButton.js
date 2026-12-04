/* ==========================================================
   signInButton.js -- the "Sign In with Google" button on home.html
   and login.html.

   Nov 16 live test: the first Google window closed without finishing.
   Two things made that worse, both fixed here:
   - The page went on to the dashboard even when sign-in had failed,
     and the dashboard sent it straight back. Now it stays put and says so.
   - A tap before Google's script had loaded fell back to a different
     sign-in window. Now the button waits (a few seconds at most) until
     Google's window can open straight from the tap.
   ========================================================== */
// Namespace imports: if a browser still holds yesterday's copy of auth.js or googleSignIn.js (JS files can stay cached for
// an hour), a missing new name must not break the whole sign-in page. The new parts switch on only when both are there.
import * as Auth from "./auth.js";
import * as GSI from "./googleSignIn.js";
import { trail } from "./signInTrail.js";
import { showLoader, hideLoader } from "./anchorLoader.js?v=3";

export function wireSignIn(button, note) {
    const say = (t) => { note.textContent = t; };
    const label = button.textContent;
    const ready = () => (GSI.googleSignInReady ? GSI.googleSignInReady() : false);
    // Wait for Google's script so the tap opens Google's own window. Give up waiting after 4 s.
    if (!ready()) {
        button.disabled = true; button.textContent = "Getting sign-in ready…";
        const t0 = Date.now(), iv = setInterval(() => {
            if (ready() || Date.now() - t0 > 4000) { clearInterval(iv); button.disabled = false; button.textContent = label; }
        }, 100);
    }
    let busy = false, attempt = 0, done = false;
    const open = () => {
        if (done) return; done = true;
        say("Signed in. Opening Anchor Board…"); showLoader("Signed in. Opening Anchor Board…"); location.replace("index.html");
    };
    const letTapAgain = (text) => {
        hideLoader(); say(text);
        busy = false; button.disabled = false; button.textContent = label;
    };
    // Google answered after the page had stopped waiting: finish the sign-in with that answer.
    const canFinishLate = typeof Auth.finishWithGoogleToken === "function" && typeof GSI.onLateToken === "function";
    if (canFinishLate) GSI.onLateToken(async (token) => {
        if (done) return;
        trail("late-token", "finishing");
        attempt++; busy = true; button.disabled = true;
        say("Google answered. Signing you in…"); showLoader("Signing you in…");
        let ok = false;
        try { ok = await Auth.finishWithGoogleToken(token); } catch { ok = false; }
        if (ok) return open();
        trail("login-stayed", "late answer did not finish");
        letTapAgain("Sign-in didn't finish. Tap Sign In with Google to try again.");
    });
    button.addEventListener("click", async () => {
        if (busy || done) return;   // one sign-in at a time
        const mine = ++attempt;
        busy = true; button.disabled = true;
        say("A Google window is opening. Choose your account there.");
        showLoader("Choose your account in the Google window.");
        let ok = false;
        // Chrome said Google's window closed. It may still answer, so keep listening, but let a new tap start over
        // (a new tap replaces the old request; it doesn't stack up a second one).
        const onClosed = () => { if (mine === attempt && !done) letTapAgain("Still waiting for Google… If its window is gone, tap Sign In with Google again."); };
        try { ok = await Auth.login({ onClosed }); } catch { ok = false; }
        if (ok) return open();
        if (mine !== attempt || done) return;   // a newer tap or a late answer has taken over
        trail("login-stayed", "sign-in did not finish");
        letTapAgain("Sign-in didn't finish. Tap Sign In with Google to try again.");
        button.focus();
    });
}
