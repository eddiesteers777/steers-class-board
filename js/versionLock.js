/* ==========================================
   Anchor Board — the board and the Remote always run the same version.

   Dec 2, 2026 (Eddie): stepping through slides on the Remote (Chromebook) showed the plain slide (question, then each
   step) while the Promethean showed the same slide as the whiteboard with the problem card. The board and the Remote draw
   every screen with the same code (js/boardApp.js render -> drawDeck), from the same saved board state and the same
   slides, so they can only disagree when they run DIFFERENT versions of that code. The Remote is an installed app or a
   tab left open all day, so it kept the version from before that morning's update (which showed most slides plain),
   while the board had been reloaded and had the new one. Nothing told an open page that a new version was out.

   Now every board, Remote and linked screen checks that it runs the version that is live:
     - The live version is read from the page itself (this page's HTML, fetched fresh): the boardApp.js ?v= it loads.
     - A page that runs another version reloads itself. The Remote waits until nobody has touched it for a few seconds
       and nothing is being typed, and says "Updating to the newest version" first.
     - It checks when the page opens, when it comes back into view, every 5 minutes, and AT ONCE when any other device
       opens the new version: that device writes the version to one small shared document (teacher/{uid}/board/app),
       which every open board and Remote listens to. About one read per device per update.
     - A page that already reloaded for a version and still came back with the old one (a slow or saved copy) does not
       loop: it waits 10 minutes before trying again and shows a note asking for a refresh.
   Not on the Board Builder (unsaved slide edits), a guest sub view or the demo.
========================================== */

const TRIED = "anchorboard-update-to";
const QUIET_MS = 4000, RETRY_MS = 10 * 60 * 1000, EVERY_MS = 5 * 60 * 1000;

/** The version number in a boardApp.js?v= address (this module's caller passes its own import.meta.url). */
export function versionOf(url) {
    try { return Math.max(0, Math.floor(+new URL(url).searchParams.get("v") || 0)); } catch (e) { return 0; }
}
/** The boardApp.js version a page's HTML loads, or 0. */
export function versionInPage(html) { const m = /boardApp\.js\?v=(\d+)/.exec(String(html || "")); return m ? +m[1] : 0; }

/**
 * opts: { store, mine, write (may save the shared document), reload (may reload itself), idleFor () => ms since the last touch,
 *         page (address of this page's HTML; default this page) }
 */
export function lockVersion(opts) {
    const { store, mine } = opts;
    if (!mine) return;
    let live = 0, timer = 0, note = null, checking = false, docV = -1;
    const busyTyping = () => { const a = document.activeElement; return !!a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
    const triedRecently = (v) => {
        try { const t = JSON.parse(sessionStorage.getItem(TRIED) || "null"); return !!t && t.v === v && Date.now() - t.at < RETRY_MS; } catch (e) { return false; }
    };
    const showNote = (text, action) => {
        if (!note) {
            note = document.createElement("div"); note.className = "verlock"; note.setAttribute("role", "status");
            Object.assign(note.style, {
                position: "fixed", left: "50%", top: "16px", transform: "translateX(-50%)", zIndex: "9999", maxWidth: "calc(100vw - 32px)",
                padding: "10px 18px", borderRadius: "999px", font: "600 15px/1.3 'Instrument Sans', system-ui, sans-serif", color: "#fff",
                background: "rgba(8, 27, 69, 0.72)", border: "1px solid rgba(255, 255, 255, 0.22)", boxShadow: "0 10px 30px rgba(0, 0, 0, 0.28)",
                backdropFilter: "blur(14px) saturate(1.3)", WebkitBackdropFilter: "blur(14px) saturate(1.3)", textAlign: "center", pointerEvents: "none",
            });
            document.body.appendChild(note);
        }
        note.textContent = text;
        // Dec 17 (Gemini audit): when the automatic reload didn't take, a tap fixes it (phones and touch Chromebooks have no
        // Ctrl + Shift + R). The page opens again at a fresh address, which skips a stale copy the browser kept.
        note.style.pointerEvents = action ? "auto" : "none"; note.style.cursor = action ? "pointer" : "";
        note.onclick = action || null;
        if (action) {
            const b = document.createElement("button"); b.type = "button"; b.textContent = "Refresh now";
            Object.assign(b.style, { marginLeft: "12px", padding: "6px 14px", minHeight: "36px", border: "0", borderRadius: "999px", background: "#F2B33D", color: "#081B45", font: "700 14px/1 'Instrument Sans', system-ui, sans-serif", cursor: "pointer" });
            b.onclick = (e) => { e.stopPropagation(); action(); };
            note.appendChild(b);
        }
    };
    const freshLoad = () => { try { const u = new URL(location.href); u.searchParams.set("fresh", String(Date.now())); location.replace(u.href); } catch (e) { location.reload(); } };
    const tryReload = () => {
        timer = 0;
        if (!live || live === mine || !opts.reload) return;
        if (triedRecently(live)) { showNote("A newer Anchor Board is out. Refresh so this page matches the board.", freshLoad); return; }
        if (document.visibilityState === "hidden" || (opts.idleFor && opts.idleFor() < QUIET_MS) || busyTyping()) { timer = setTimeout(tryReload, 1000); return; }
        try { sessionStorage.setItem(TRIED, JSON.stringify({ v: live, at: Date.now() })); } catch (e) { /* storage off: reload once anyway */ }
        showNote("Updating to the newest version…");
        setTimeout(() => location.reload(), 1200);
    };
    const tellOthers = () => {   // this page is the live version: tell every open board and Remote, once
        if (!opts.write || !store || live !== mine || docV === mine || docV < 0) return;
        docV = mine; store.save("board/app", { v: mine, at: Date.now() }).catch(() => {});
    };
    const check = async () => {
        if (checking || !navigator.onLine) return; checking = true;
        try {
            const u = new URL(opts.page || location.pathname, location.href); u.search = "vcheck=" + Date.now();
            const r = await fetch(u.href, { cache: "no-store", credentials: "same-origin" });
            const v = r.ok ? versionInPage(await r.text()) : 0;
            if (v) live = v;
        } catch (e) { /* offline or blocked: try again later */ } finally { checking = false; }
        if (live && live !== mine) { if (!timer) tryReload(); } else { if (note && live === mine) { note.remove(); note = null; } tellOthers(); }
    };
    if (store) store.watch("board/app", (snap) => {
        if (snap.pending || snap.fromCache) return;
        const v = snap.exists && snap.data ? Math.floor(+snap.data.v || 0) : 0, was = docV; docV = v;
        if (v !== mine && was !== v) check();   // another device opened a different version: look now
        else tellOthers();
    }, () => { /* refused or offline: the timed checks still run */ });
    check();
    setInterval(() => { if (document.visibilityState === "visible") check(); }, EVERY_MS);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
}
