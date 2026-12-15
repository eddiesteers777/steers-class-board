/* ==========================================
   Anchor Board — share link tokens (Dec 15). No imports, so the share page (share.html) loads only this, not the
   assignment rules. See js/shareAsg.js.
========================================== */
export const TOKEN_LEN = 24;
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
/** An unguessable link token: 24 letters and digits (about 143 bits), from the browser's crypto. */
export function newToken(rand = (n) => crypto.getRandomValues(new Uint8Array(n))) {
    let out = "";
    while (out.length < TOKEN_LEN) { for (const b of rand(32)) { if (b < 248 && out.length < TOKEN_LEN) out += ABC[b % 62]; } }
    return out;
}
export const okToken = (t) => typeof t === "string" && new RegExp("^[A-Za-z0-9]{" + TOKEN_LEN + "}$").test(t);
/** The link the other teacher opens. The token sits after #, so it never goes to a server log. */
export const shareUrl = (origin, token) => origin.replace(/\/$/, "") + "/share.html#" + token;
/** The token from a share page's address ("#abc…" or "?t=abc…"), or "". */
export function tokenFrom(hash, search) {
    const h = String(hash || "").replace(/^#/, ""); if (okToken(h)) return h;
    const m = /[?&]t=([A-Za-z0-9]+)/.exec(String(search || "")); return m && okToken(m[1]) ? m[1] : "";
}

/** Dec 15: a class's teacher view link (the Class Page plus each open assignment's questions). */
export const classUrl = (origin, owner, cls, token) => origin.replace(/\/$/, "") + "/class.html?t=" + encodeURIComponent(owner) + "&c=" + encodeURIComponent(cls) + "#tv=" + token;
/** The token from a Class Page address ("#tv=…"), or "". */
export function tvFrom(hash) { const m = /(?:^#|&)tv=([A-Za-z0-9]+)/.exec(String(hash || "")); return m && okToken(m[1]) ? m[1] : ""; }
/** The shared questions for one feed item on the Class Page (title + due), or null. */
export const classEntry = (doc, title, due) => ((doc && doc.list) || []).find((x) => x.t === title && (+x.due || 0) === (+due || 0)) || null;
