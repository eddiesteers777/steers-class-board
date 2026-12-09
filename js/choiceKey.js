/* ==========================================
   Anchor Board — sending a tapped multiple choice answer whole (Dec 7 2026).
   Muse's Dec 7 simulation: a right retry in Vault Raid scored "Still not it" while the feedback printed that same answer.
   Students' pages sent only the first 80 characters of what they tapped (the room rules allow 80), and 542 bank problems
   (356 of them Gold) have a right choice longer than that, so it could never match its key.
   Now a choice longer than 80 goes as "@c<n>", its place in the question's choices, and the host turns it back into the
   choice. An answer cut at 80 by a page still on the old version is matched back when only one choice starts that way.
   Pure: no page code, so tools/board/choice-key.test.mjs checks it in Node.
========================================== */
const MAX = 80;
const clean = (c) => String(c == null ? "" : c).trim();

/** What a student's page sends for answer t: the text itself when it fits, else "@c<n>" for a long choice. */
export function sendText(t, choices) {
    const s = String(t == null ? "" : t);
    if (s.length > MAX && Array.isArray(choices)) { const i = choices.findIndex((c) => clean(c) === s.trim()); if (i >= 0 && i < 10) return "@c" + i; }
    return s.slice(0, MAX);
}

/** What the host checks for a sent answer: the whole choice for "@c<n>" or an old 80-character cut, else the text as sent. */
export function readText(raw, choices) {
    const t = String(raw == null ? "" : raw).slice(0, MAX);
    if (!Array.isArray(choices) || !choices.length) return t;
    const ch = choices.map(clean), ix = /^@c(\d)$/.exec(t);
    if (ix && ch[+ix[1]] != null && ch[+ix[1]].length > MAX) return ch[+ix[1]];   // only a long choice is ever sent this way
    const tt = t.trim();
    if (ch.includes(tt) || tt.length < MAX - 10) return t;
    const hit = ch.filter((c) => c.length > MAX && c.slice(0, MAX).trim() === tt);
    return hit.length === 1 ? hit[0] : t;
}
