/* ==========================================
   Anchor Board — Vault Code on the board (vaultcode.html, Dec 1). The Vault Code worksheet's digits, typed on the board,
   open the vault: the door swings open with a celebration and the vault sound (js/callout.js, js/sound.js).
   The link holds only a check of the code (vaultcode.html#h=<first 20 hex of SHA-256("anchor-vault|" + code)>&n=6&t=Title),
   so the code is not in the address. A wrong code shakes and says "Not yet"; there is no penalty and no limit.
   No sign-in, nothing saved.
========================================== */
import { celebrateFx, calloutCss } from "./callout.js?v=5";
import { preview, unlock } from "./sound.js?v=65";

export async function vaultHash(code) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("anchor-vault|" + code));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 20);
}
/** The board link for a code. */
export async function vaultLink(code, title, base) {
    return new URL("vaultcode.html#h=" + (await vaultHash(code)) + "&n=" + code.length + "&t=" + encodeURIComponent(title || "Vault Code"), base || location.href).href;
}

if (document.body && document.body.classList.contains("vc")) {
    const q = new URLSearchParams(location.hash.slice(1)), H = q.get("h") || "", N = Math.max(3, Math.min(10, +q.get("n") || 6));
    const $ = (id) => document.getElementById(id), el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
    if (q.get("t")) { $("title").textContent = q.get("t"); document.title = q.get("t") + " | Anchor Board"; }
    let typed = "", open = false;
    calloutCss();
    const slots = () => { const s = $("slots"); s.textContent = ""; for (let i = 0; i < N; i++) s.appendChild(el("span", i < typed.length ? "on" : "", typed[i] || "")); };
    const say = (t, cls) => { const m = $("msg"); m.textContent = t; m.className = "vc-msg" + (cls ? " " + cls : ""); };
    async function tryIt() {
        if (open || typed.length < N) return;
        if (!/^[0-9a-f]{20}$/.test(H)) { say("This link is missing its code check. Open the vault again from the Worksheets page.", "bad"); return; }
        if ((await vaultHash(typed)) === H) {
            open = true; document.body.classList.add("opened"); say("The vault is open! Great teamwork.", "good");
            try { unlock(); preview("crack"); setTimeout(() => preview("win"), 650); } catch (e) { /* sound is a bonus */ }
            setTimeout(() => celebrateFx(document.body, "confetti", true), 500);
        } else {
            const v = $("vault"); v.classList.remove("shake"); void v.offsetWidth; v.classList.add("shake");
            say("Not yet. Check your work and try again.", "bad"); typed = ""; setTimeout(slots, 450);
        }
    }
    function press(k) {
        if (open) return;
        try { unlock(); } catch (e) { /* fine */ }
        if (k === "back") typed = typed.slice(0, -1);
        else if (k === "clear") typed = "";
        else if (k === "go") { tryIt(); return; }
        else if (typed.length < N) typed += k;
        slots(); say(typed.length === N ? "Tap Open to try the code." : "Type your class's code.");
        if (typed.length === N) tryIt();
    }
    const pad = $("pad");
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"].forEach((k) => {
        const b = el("button", "vc-key" + (k.length > 1 ? " small" : ""), k === "back" ? "⌫" : k === "clear" ? "Clear" : k); b.type = "button";
        if (k === "back") b.setAttribute("aria-label", "Delete"); b.onclick = () => press(k); pad.appendChild(b);
    });
    document.addEventListener("keydown", (e) => { if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === "Backspace") press("back"); else if (e.key === "Enter") press("go"); else if (e.key === "Escape") press("clear"); });
    slots();
}
