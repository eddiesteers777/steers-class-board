/* ==========================================
   Anchor Board — send an email from the teacher's own Gmail, from the page (no server, nothing to pay for).

   Nov 30, 2026 (Eddie: "a send to email button for all of the files each week"). Uses the same Google
   sign-in script and web client as js/drive.js, but asks for "gmail.send" only: Anchor Board can SEND
   mail as the account the teacher picks. It cannot read, search or delete any mail.

   The permission lasts about an hour and is kept in this tab only (sessionStorage), never in the
   database or the site's code. The first ask must come from a tap (Google opens a small window).

   Needs: the Gmail API turned on in the Google Cloud project (free switch, like the Drive API).
   Google shows an "unverified app" screen the first time, because sending mail is a sensitive permission.
========================================== */
import { GOOGLE_CLIENT_ID } from "./googleSignIn.js";

const SCOPE = "https://www.googleapis.com/auth/gmail.send";
const SEND = "https://gmail.googleapis.com/upload/gmail/v1/users/me/messages/send?uploadType=media";
const KEEP = "anchorboard-gmail-token";
/** Gmail takes 25 MB with the attachments (base64 makes files about a third bigger). Stay under it. */
export const MAX_BYTES = 17 * 1048576;

let token = "", until = 0, client = null, waiting = null, scriptP = null;
try { const t = JSON.parse(sessionStorage.getItem(KEEP) || "null"); if (t && t.until > Date.now() + 60000) { token = t.token; until = t.until; } } catch { /* storage off */ }

const fail = (code, message) => Object.assign(new Error(message || code), { code });

/** Plain words for what went wrong. */
export function sayError(e) {
    const c = (e && e.code) || "";
    if (c === "mail/off") return "Email is not turned on for Anchor Board yet. It is a free switch in Google Cloud: turn on the Gmail API for the steers-class-board project, then tap again.";
    if (c === "mail/blocked") return "Google would not let this account send from Anchor Board. A school account can be blocked by the district's Google settings. Try your personal Google account.";
    if (c === "mail/closed") return "The Google window was closed before you said yes.";
    if (c === "mail/popup") return "Your browser blocked the Google window. Allow pop-ups for this site and tap again.";
    if (c === "mail/expired") return "The email connection timed out. Tap the button again.";
    if (c === "mail/big") return "The files are too big for one email.";
    if (c === "mail/offline") return "No internet connection right now.";
    return "Gmail said no (" + ((e && e.message) || "unknown") + ").";
}

function loadScript() {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) return Promise.resolve(window.google);
    if (scriptP) return scriptP;
    scriptP = new Promise((ok, no) => {
        const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true;
        s.onload = () => (window.google && window.google.accounts && window.google.accounts.oauth2 ? ok(window.google) : no(fail("mail/offline", "Google script missing")));
        s.onerror = () => { scriptP = null; no(fail("mail/offline", "Google script did not load")); };
        document.head.appendChild(s);
    });
    return scriptP;
}
/** Load Google's script ahead of the tap, so the window opens straight from the tap. */
export function prepare() { return loadScript().catch(() => {}); }
export const connected = () => !!token && until > Date.now() + 60000;
export function forget() { token = ""; until = 0; try { sessionStorage.removeItem(KEEP); } catch { /* fine */ } }

/** Ask for permission to send. Call from a tap. pick: show Google's account chooser. hint: the account used last time. */
export async function connect({ pick = false, hint = "" } = {}) {
    if (connected() && !pick) return token;
    const google = await loadScript();
    if (!client) {
        client = google.accounts.oauth2.initTokenClient({
            client_id: GOOGLE_CLIENT_ID, scope: SCOPE,
            callback: (r) => {
                const w = waiting; waiting = null; if (!w) return;
                if (r && r.access_token && google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) {
                    token = r.access_token; until = Date.now() + (+r.expires_in || 3600) * 1000;
                    try { sessionStorage.setItem(KEEP, JSON.stringify({ token, until })); } catch { /* this page only */ }
                    w.ok(token);
                } else w.no(fail(r && /admin_policy|access_denied/.test(r.error || "") ? "mail/blocked" : "mail/closed", (r && r.error) || "no permission"));
            },
            error_callback: (e) => { const w = waiting; waiting = null; if (w) w.no(fail(e && e.type === "popup_failed_to_open" ? "mail/popup" : "mail/closed", e && e.type)); },
        });
    }
    return new Promise((ok, no) => {
        waiting = { ok, no };
        client.requestAccessToken({ prompt: pick ? "select_account" : "", hint: hint || undefined });
    });
}

/* ---------- the message itself (MIME, built here) ---------- */
const utf8b64 = (s) => { const b = new TextEncoder().encode(s); let t = ""; for (let i = 0; i < b.length; i += 0x8000) t += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(t); };
const wrap = (s) => s.replace(/.{1,76}/g, "$&\r\n");
/** A header word that may hold – § ² and so on. */
const word = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : "=?UTF-8?B?" + utf8b64(s) + "?=");
async function blobB64(blob) {
    const b = new Uint8Array(await blob.arrayBuffer()); let t = "";
    for (let i = 0; i < b.length; i += 0x8000) t += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(t);
}
/** Rough size of the message once it is sent (attachments grow by a third in base64). */
export const sizeOf = (files) => files.reduce((n, f) => n + Math.ceil((f.blob.size || 0) * 4 / 3) + 400, 2000);

/**
 * Send one email from the connected account. to: one address. text: the plain-text body.
 * files: [{ name, blob }] as attachments. Resolves { id }.
 */
export async function send({ to, subject, text, html = "", files = [] }) {
    if (!connected()) throw fail("mail/expired");
    if (sizeOf(files) > 24 * 1048576) throw fail("mail/big");
    const cut = "anchor" + Math.random().toString(36).slice(2), alt = cut + "alt";
    const parts = ["To: " + to, "Subject: " + word(subject), "MIME-Version: 1.0", "Content-Type: multipart/mixed; boundary=\"" + cut + "\"", "", "--" + cut];
    if (html) {
        parts.push("Content-Type: multipart/alternative; boundary=\"" + alt + "\"", "", "--" + alt,
            "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrap(utf8b64(text)), "--" + alt,
            "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrap(utf8b64(html)), "--" + alt + "--");
    } else parts.push("Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrap(utf8b64(text)));
    const chunks = [parts.join("\r\n")];
    for (const f of files) {
        const n = String(f.name || "file").replace(/["\\\r\n]+/g, " "), star = encodeURIComponent(n).replace(/['()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
        chunks.push("\r\n--" + cut + "\r\nContent-Type: " + (f.blob.type || "application/octet-stream") + "; name=\"" + word(n) + "\"\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; filename=\"" + word(n) + "\"; filename*=UTF-8''" + star + "\r\n\r\n" + wrap(await blobB64(f.blob)));
    }
    chunks.push("\r\n--" + cut + "--\r\n");
    let res;
    try { res = await fetch(SEND, { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "message/rfc822" }, body: new Blob(chunks, { type: "message/rfc822" }) }); }
    catch { throw fail("mail/offline"); }
    if (res.ok) return res.json();
    let body = {}; try { body = await res.json(); } catch { /* no body */ }
    const msg = (body.error && body.error.message) || res.statusText;
    if (res.status === 401) { forget(); throw fail("mail/expired", msg); }
    if (/accessNotConfigured|SERVICE_DISABLED|has not been used in project|is disabled/.test(JSON.stringify(body) + " " + msg)) throw fail("mail/off", msg);
    if (res.status === 413) throw fail("mail/big", msg);
    throw Object.assign(fail("mail/" + res.status, msg), { status: res.status });
}
