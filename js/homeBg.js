/* Anchor Board — the moving rings behind Home (Dec 18, 2026; Eddie picked "Drifting rings", "dynamic similar to how they
   work on the student hub"). The same rings as the Student hub (css/hub.css .hb-rings): they turn slowly, the amber arc draws in
   when Home opens, and two soft glows drift, here in the teacher's own colors (css/home.css .hm-bg).
   Settings > Look > Home background: Moving (default), Still or Off. This device remembers it (localStorage "anchor-home-bg",
   read by a small script at the top of index.html so it is right on first paint); the account keeps it at settings/home { bg, at },
   so the teacher's other devices follow. Devices set to reduce motion always get Still. */

const KEY = "anchor-home-bg", CHOICES = [["move", "Moving"], ["still", "Still"], ["off", "Off"]];
const ok = (v) => CHOICES.some(([k]) => k === v);
export function current() { try { const v = localStorage.getItem(KEY); return ok(v) ? v : "move"; } catch { return "move"; } }

/** Show the choice on this page and remember it on this device. */
export function apply(v) {
    if (!ok(v)) v = "move";
    try { localStorage.setItem(KEY, v); } catch { /* storage unavailable: still applies for this visit */ }
    const b = document.body.classList;
    b.toggle("hm-bgon", v !== "off"); b.toggle("hm-bg-move", v === "move"); b.toggle("hm-bg-still", v === "still");
    return v;
}

const ICON = {
    move: '<svg viewBox="0 0 48 27" aria-hidden="true"><circle cx="34" cy="8" r="15" stroke-width="1.6"/><path d="M34-7a15 15 0 0 1 13 7.5" stroke="#F2B33D" stroke-width="2.4"/><path d="M14 22l3-3M10 18l2-2" stroke-width="1.6"/></svg>',
    still: '<svg viewBox="0 0 48 27" aria-hidden="true"><circle cx="34" cy="8" r="15" stroke-width="1.6"/><path d="M34-7a15 15 0 0 1 13 7.5" stroke="#F2B33D" stroke-width="2.4"/></svg>',
    off: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M6.5 17.5l11-11"/></svg>',
};

/** Draw the three choices into host and keep them in step with the account. store: boardStore (save, watch). */
export function mountHomeBg(store, host, note) {
    if (!host) return;
    let atSaved = 0, timer = 0;
    const tiles = CHOICES.map(([id, name]) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "hp-t hbg-t"; b.dataset.b = id;
        const i = document.createElement("i"); i.innerHTML = ICON[id];
        const s = document.createElement("span"); s.textContent = name;
        b.append(i, s); b.onclick = () => pick(id); host.appendChild(b); return b;
    });
    const paint = () => { const cur = current(); tiles.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.b === cur))); };
    function pick(id) {
        apply(id); paint();
        clearTimeout(timer);
        timer = setTimeout(async () => {
            atSaved = Date.now();
            try { await store.save("settings/home", { bg: id, at: atSaved }); if (note) note.textContent = "Saved. Your other devices use this when they open Home."; }
            catch (e) { if (note) note.textContent = "Saved on this device. Not saved to your account yet (" + ((e && e.code) || "connection") + ")."; }
        }, 600);
    }
    paint();
    store.watch("settings/home", (s) => {   // a newer choice made on another device wins
        if (s.pending || !s.exists || !s.data || !ok(s.data.bg)) return;
        if ((+s.data.at || 0) > atSaved && s.data.bg !== current()) { atSaved = +s.data.at || 0; apply(s.data.bg); paint(); }
    }, () => {});
}
