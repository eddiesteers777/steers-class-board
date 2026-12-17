/* ==========================================
   Anchor Board — open the Student view (peek.html) from a teacher page (Dec 14).
   kind: "a" an assignment (a practice run), "g" a Vault Raid game, "n" Live notes (watch one student, read only).
   kids: the students in the room ([{ id, nm }]) for the frame's "Watch" list. They go to the frame through this
   device's storage for a moment only: the frame reads them and takes them out at once.
========================================== */
export const KIDS_KEY = "anchorboard-peek-kids";
export function openPeek(kind, code, id, kids) {
    if (kids) try { localStorage.setItem(KIDS_KEY, JSON.stringify({ code: String(code), at: Date.now(), k: kids.slice(0, 80).map((x) => ({ id: x.id, nm: x.nm })) })); } catch (e) { /* storage blocked: no list, the one student still shows */ }
    const url = "peek.html?" + kind + "=" + encodeURIComponent(code) + (id ? "&u=" + encodeURIComponent(id) : "");
    const w = window.open(url, "anchorpeek");
    if (w) { try { w.focus(); } catch (e) { /* ok */ } } else location.href = url;
}
