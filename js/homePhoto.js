/* Anchor Board — a faint photo behind Home (Dec 18, 2026; Eddie: "a faint real image that we have from the background").
   The teacher picks one of the site's own photos (photos/, licences in photos/CREDITS.md) or Off, in Settings > Look.
   This device remembers the pick (localStorage "anchor-home-photo", read by a small script at the top of index.html so the
   photo is there on first paint) and the account keeps it at settings/home { ph, at }, so other devices follow.
   The photo sits behind everything, faded and softened (css/home.css .hm-photo), and the cards turn to glass over it. */

export const DEFAULT_PHOTO = "win-lake";
/** [file, name] — calm photos that stay readable when faded. No club or brand photos. */
export const HOME_PHOTOS = [
    ["win-lake", "Winter lake"], ["mtn-lake", "Mountain lake"], ["mth-nautilus", "Nautilus spiral"], ["mth-stairs", "Spiral staircase"],
    ["mth-hex", "Honeycomb"], ["sky-aurora", "Northern lights"], ["lnd-mist", "Misty forest"], ["cty-dawn", "Skyline at dawn"],
];
const KEY = "anchor-home-photo", ok = (id) => id === "off" || HOME_PHOTOS.some(([f]) => f === id);

export function current() { try { const v = localStorage.getItem(KEY); return v && ok(v) ? v : DEFAULT_PHOTO; } catch { return DEFAULT_PHOTO; } }

/** Show (or hide) the photo on this page and remember it on this device. */
export function apply(id) {
    if (!ok(id)) id = DEFAULT_PHOTO;
    try { localStorage.setItem(KEY, id); } catch { /* storage unavailable: still shows for this visit */ }
    const layer = document.getElementById("homePhoto");
    document.body.classList.toggle("hm-ph", id !== "off");
    if (layer) layer.style.backgroundImage = id === "off" ? "" : 'url("photos/' + id + '.webp")';
    return id;
}

/**
 * Draw the picker into host and keep it in step with the account.
 * store: boardStore (save, watch). note: an element for "Saved" lines.
 */
export function mountHomePhoto(store, host, note) {
    if (!host) return;
    let atSaved = 0, timer = 0;
    const tiles = [["off", "Off"]].concat(HOME_PHOTOS).map(([id, name]) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "hp-t"; b.dataset.p = id;
        const i = document.createElement("i");
        if (id === "off") i.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M6.5 17.5l11-11"/></svg>';
        else i.style.backgroundImage = 'url("photos/sm/' + id + '.webp")';
        const s = document.createElement("span"); s.textContent = name;
        b.append(i, s); b.onclick = () => pick(id); host.appendChild(b); return b;
    });
    const paint = () => { const cur = current(); tiles.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.p === cur))); };
    function pick(id) {
        apply(id); paint();
        clearTimeout(timer);   // one save after the teacher stops tapping around
        timer = setTimeout(async () => {
            atSaved = Date.now();
            try { await store.save("settings/home", { ph: id, at: atSaved }); if (note) note.textContent = "Saved. Your other devices show this photo when they open Home."; }
            catch (e) { if (note) note.textContent = "Saved on this device. Not saved to your account yet (" + ((e && e.code) || "connection") + ")."; }
        }, 600);
    }
    paint();
    // A pick made on another device wins when it is newer than the last one saved here.
    store.watch("settings/home", (s) => {
        if (s.pending || !s.exists || !s.data || !ok(s.data.ph)) return;
        if ((+s.data.at || 0) > atSaved && s.data.ph !== current()) { atSaved = +s.data.at || 0; apply(s.data.ph); paint(); }
    }, () => {});
}
