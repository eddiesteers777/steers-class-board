/* ==========================================
   Anchor Board — the harbor map (Dec 27 2026, QUEUE 414): all of Anchor Harbor from the sky. Tap a place, see it, and go there. js/harborMapCore.js has the places; css/harbormap.css the look. No 3D is loaded for it.
   Students open it from the map table in the main lobby (js/lobbyTable.js) or from the front page (js/hubFront.js); teachers have it at harbor.html (js/harborTeach.js) with the switches beside it.
   makeMap(o) -> { root, sync(), close(), say(title, words) }
   o: { now() (js/harborMapCore.js shown; and here: the id of where they are, or ""), go(id, spot) (they picked it: called once the map has flown in), left() (they closed it), back: words on the way out,
        teacher: null | { per() words for the class, flip(key) (open or close a door), can(key) (does it have a switch of its own right now) }, host: where it goes (the whole page when left out) }
   Closed places lie under fog. A student can read what one is and why it is closed, never go in; a teacher can go anywhere. Every place is a button, in the order of the list, so the keyboard and a screen reader have all of it.
========================================== */
import { shown, spotOf } from "./harborMapCore.js?v=1";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const NS = "http://www.w3.org/2000/svg", ICON = { lock: "M4 7V5a4 4 0 0 1 8 0v2h.5A1.5 1.5 0 0 1 14 8.5v4a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 12.5v-4A1.5 1.5 0 0 1 3.5 7zm2 0h4V5a2 2 0 0 0-4 0z", star: "M8 1l2.1 4.5 4.9.6-3.6 3.4.9 4.9L8 12l-4.3 2.4.9-4.9L1 6.1l4.9-.6z" };
const icon = (k) => { const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.setAttribute("viewBox", "0 0 16 16"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "hm-" + k); p.setAttribute("d", ICON[k]); s.append(p); return s; };
const art = (f) => new URL("../art/harbor/" + f + ".webp?v=1", import.meta.url).href;
const CSS = "css/harbormap.css?v=1", FAR = 2.8, CLOSE = 2150;   // CLOSE: this wide, the picture is near enough to name the park's six courts one by one
let look = null; export const mapCss = () => look || (look = new Promise((ok, no) => { if (document.querySelector("link[data-harbormap]")) { ok(); return; } const l = document.createElement("link"); l.rel = "stylesheet"; l.href = CSS; l.dataset.harbormap = "1"; l.onload = () => ok(); l.onerror = () => { l.remove(); look = null; no(new Error("css")); }; document.head.append(l); }));

export function makeMap(o) {
    const T = o.teacher || null, root = el("div", "hm" + (T ? " teach" : "")), stage = el("div", "hm-stage"), world = el("div", "hm-world"), fogs = el("div", "hm-fogs"), pinsEl = el("div", "hm-pins"), hereEl = el("i", "hm-here"), top = el("div", "hm-top"), key = el("div", "hm-key"), zoom = el("div", "hm-zoom"), list = el("nav", "hm-list"), card = el("section", "hm-card"), live = el("p", "hm-sr"), sub = el("p"), less = matchMedia("(prefers-reduced-motion: reduce)");
    root.setAttribute("role", T ? "region" : "dialog"); if (!T) root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "Harbor map"); list.setAttribute("aria-label", "Places"); live.setAttribute("aria-live", "polite"); card.setAttribute("aria-labelledby", "hm-name"); card.hidden = true;
    const im = el("img", "hm-pic"); im.alt = ""; im.draggable = false; im.decoding = "async"; im.src = art("map"); world.style.backgroundImage = "url(" + art("map-s") + ")";   // the small one is there at once
    const ways = document.createElementNS(NS, "svg"); ways.setAttribute("viewBox", "0 0 100 56.25"); ways.setAttribute("aria-hidden", "true"); ways.innerHTML = '<path d="M49.3 38.2C46 44 33 47 20 40.5"/><path d="M58.8 33.4Q73 36 85.6 50.6"/>';   // the ferry's way, and the zip line's
    { const l = el("img"), w = el("div"); l.src = "brand/logo.svg"; l.alt = ""; w.append(el("h1", null, "Anchor Harbor"), sub); top.append(l, w); }
    { const a = el("span"), b = el("span"); a.append(icon("lock"), "Closed"); b.append(icon("star"), "Counts today"); key.append(a, b, el("span", null, "Not to scale")); }
    const out = btn("hm-btn hm-out", o.back || "Close map", () => leave()); zoom.append(btn("hm-btn", "+", () => zoomAt(1.45)), btn("hm-btn", "\u2212", () => zoomAt(1 / 1.45))); zoom.children[0].setAttribute("aria-label", "Zoom in"); zoom.children[1].setAttribute("aria-label", "Zoom out");
    world.append(im, ways, fogs); stage.append(world, hereEl, pinsEl); root.append(stage, top, key, zoom, ...(T ? [] : [out]), list, card, live);

    let L = [], now = null, sel = "", spot = "", dead = false, going = false, sig = "", from = null; const pins = [], ends = [], on = (t, n, f, q) => { t.addEventListener(n, f, q); ends.push(() => t.removeEventListener(n, f, q)); };
    const say = (t) => { live.textContent = ""; setTimeout(() => { live.textContent = t; }, 40); }, of = (id) => L.find((x) => x.p.id === id), small = () => B.W < 760;

    /* ---------- moving the picture: a drag, the wheel, two fingers, the buttons ---------- */
    const V = { x: 0, y: 0, z: 1 }, B = { W: 0, H: 0, w: 0, h: 0 }; let raf = 0;
    const px = (x, y) => [V.x + (x / 100) * B.w * V.z, V.y + (y / 100) * B.h * V.z];
    function size(keep) {
        const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return; const cx = keep && B.w ? (B.W / 2 - V.x) / (B.w * V.z) : 0.497, cy = keep && B.w ? (B.H / 2 - V.y) / (B.h * V.z) : 0.5;
        B.W = W; B.H = H; B.w = Math.max(W, (H * 16) / 9); B.h = (B.w * 9) / 16; world.style.width = B.w + "px"; world.style.height = B.h + "px"; if (!keep) V.z = 1; V.x = W / 2 - cx * B.w * V.z; V.y = H / 2 - cy * B.h * V.z; pins.forEach((q) => { q.w = 0; }); draw();
    }
    function draw() {
        V.z = Math.min(FAR, Math.max(1, V.z)); V.x = Math.min(0, Math.max(B.W - B.w * V.z, V.x)); V.y = Math.min(0, Math.max(B.H - B.h * V.z, V.y)); world.style.transform = "translate(" + V.x + "px," + V.y + "px) scale(" + V.z + ")"; const near = B.w * V.z > CLOSE;
        for (const q of pins) {
            const parkPin = q.p.id === "park" && !q.s; q.b.hidden = q.s ? !near : parkPin && near; if (q.b.hidden) continue;
            const tight = parkPin && small(), a = px(q.x, tight ? 31.5 : q.y), s = tight ? 20 : q.stem, w = q.w || (q.w = q.b.offsetWidth); q.b.style.setProperty("--s", s + "px"); q.b.style.transform = "translate(" + (a[0] - w / 2) + "px," + (q.p.dn ? a[1] + s + 16 : a[1] - s - 16) + "px)";
        }
        const h = now && of(now.here); hereEl.hidden = !h; if (h) { const a = px(h.p.x, h.p.y); hereEl.style.transform = "translate(" + a[0] + "px," + a[1] + "px)"; }
    }
    function zoomAt(f, cx = B.W / 2, cy = B.H / 2) { cancelAnimationFrame(raf); const z = Math.min(FAR, Math.max(1, V.z * f)); f = z / V.z; V.x = cx - (cx - V.x) * f; V.y = cy - (cy - V.y) * f; V.z = z; draw(); }
    const mid = () => [((B.W / 2 - V.x) / (B.w * V.z)) * 100, ((B.H / 2 - V.y) / (B.h * V.z)) * 100, V.z];
    function fly(x, y, z, ms, done) {
        cancelAnimationFrame(raf); const a = mid(), put = (k) => { V.z = a[2] + (z - a[2]) * k; V.x = B.W / 2 - ((a[0] + (x - a[0]) * k) / 100) * B.w * V.z; V.y = B.H / 2 - ((a[1] + (y - a[1]) * k) / 100) * B.h * V.z; draw(); }; if (less.matches || !ms || document.hidden) { put(1); if (done) done(); return; }
        let t0 = 0; const step = (t) => { if (dead) return; t0 = t0 || t; const k = Math.min(1, (t - t0) / ms); put(k < 0.5 ? 2 * k * k : 1 - Math.pow(2 - 2 * k, 2) / 2); if (k < 1) raf = requestAnimationFrame(step); else if (done) done(); }; raf = requestAnimationFrame(step);
    }
    const down = new Map(); let far = 0, wide = 0;
    on(stage, "pointerdown", (e) => { if (e.button) return; cancelAnimationFrame(raf); if (!down.size) far = 0; down.set(e.pointerId, [e.clientX, e.clientY]); wide = 0; });
    on(window, "pointermove", (e) => {
        const p = down.get(e.pointerId); if (!p) return; const r = stage.getBoundingClientRect(); if (down.size === 1) { const dx = e.clientX - p[0], dy = e.clientY - p[1]; far += Math.abs(dx) + Math.abs(dy); if (far > 6) { stage.classList.add("drag"); V.x += dx; V.y += dy; draw(); } } down.set(e.pointerId, [e.clientX, e.clientY]);
        if (down.size === 2) { far = 99; const [a, b] = [...down.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (wide) zoomAt(d / wide, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); wide = d; }
    });
    for (const n of ["pointerup", "pointercancel"]) on(window, n, (e) => { down.delete(e.pointerId); wide = 0; if (!down.size) stage.classList.remove("drag"); });
    on(stage, "click", (e) => { if (far > 6) { far = 0; e.stopPropagation(); e.preventDefault(); return; } if (!e.target.closest(".hm-pin")) shut(); }, true);   // the end of a drag isn't a tap on the pin under it
    on(stage, "wheel", (e) => { if (e.ctrlKey || T) return; e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 0.04 : 0.0016)), e.clientX - r.left, e.clientY - r.top); }, { passive: false }); on(stage, "scroll", () => { stage.scrollTop = stage.scrollLeft = 0; });

    /* ---------- the pins, the fog and the list ---------- */
    const pct = (n) => n + "%";
    function lay() {
        pins.length = 0; pinsEl.replaceChildren(); fogs.replaceChildren(); for (const x of L) { const p = x.p, [cx, cy, w, h] = p.area; if (p.key) { const f = el("i"); f.style.cssText = "left:" + pct(cx - w / 2) + ";top:" + pct(cy - h / 2) + ";width:" + pct(w) + ";height:" + pct(h); f.dataset.id = p.id; fogs.append(f); } add(p); if (p.id === "park" || p.id === "fair") p.spots.forEach((s) => { if (s.id !== "gate") add(p, s); }); }
        fogs.style.setProperty("--fog", "url(" + art("mapfog") + ")");
    }
    function add(p, s) {
        const b = btn("hm-pin" + (s ? " sub" : "") + (p.dn ? " dn" : ""), null, () => pick(p.id, s && s.id)), w = el("b"); b.style.setProperty("--c", p.c); b.append(el("i"), w); const q = { p, s, x: s ? s.x : p.x, y: s ? s.y : p.y, stem: s ? 8 : p.s, b, name: w, w: 0 };
        b.onfocus = () => { const a = px(q.x, q.y); if (b.matches(":focus-visible") && (a[0] < 50 || a[1] < 60 || a[0] > B.W - 50 || a[1] > B.H - 50)) fly(q.x, q.y, V.z, 260); }; pins.push(q); pinsEl.append(b);
    }
    function paint() {
        const you = now.here;
        for (const q of pins) {
            const x = of(q.p.id), name = q.s ? q.s.t : q.p.t, star = x.star && !q.s; q.b.classList.toggle("shut", !!x.why); q.b.classList.toggle("sel", sel === q.p.id && (!q.s || q.s.id === spot)); q.name.replaceChildren(...(x.why ? [icon("lock")] : []), name, ...(star ? [icon("star")] : []), ...(you === q.p.id && !q.s ? [el("em", null, "You")] : [])); q.w = 0;
            q.b.setAttribute("aria-label", name + (x.why ? ", closed" : "") + (star ? ", counts today" : "") + (you === q.p.id && !q.s ? ", you are here" : ""));
        }
        fogs.querySelectorAll("i").forEach((f) => { f.classList.toggle("on", !!of(f.dataset.id).why); }); sub.textContent = T ? "What " + T.per() + " sees" : "Tap a place to go there"; key.hidden = !!sel; key.children[0].hidden = !L.some((x) => x.why); key.children[1].hidden = !L.some((x) => x.star);
        const held = list.contains(document.activeElement) ? document.activeElement.dataset.id : ""; list.replaceChildren(...L.map((x) => { const b = btn(x.why ? "shut" : null, null, () => pick(x.p.id)); b.dataset.id = x.p.id; b.style.setProperty("--c", x.p.c); b.append(el("b", null, x.p.t), el("small", null, you === x.p.id ? "You're here" : x.why ? "Closed" : x.star ? "Counts today" : "")); return b; })); if (held) { const b = list.querySelector('[data-id="' + held + '"]'); if (b) b.focus({ preventScroll: true }); }
        draw();
    }

    /* ---------- the card: what a place is, and the way in ---------- */
    function pick(id, s) {
        if (dead || going || !of(id)) return; const p = of(id).p, q = s ? spotOf(p, s) : null; if (!sel) from = mid(); sel = id; spot = q ? q.id : p.spots ? p.spots[0].id : ""; paint(); fill(); fly(q ? q.x : p.x, (q ? q.y : p.y) + (small() ? 8 : 0), Math.max(V.z, small() ? 1.25 : 1.18), 450);
        (card.querySelector(".hm-go") || card.querySelector(".hm-x")).focus({ preventScroll: true }); const x = of(id); say(p.t + ". " + p.d + (x.why ? " Closed. " + x.why : ""));
    }
    function fill() {
        card.hidden = !sel; if (!sel) return; const x = of(sel), p = x.p, may = T || !x.why, here = now.here === p.id, held = card.contains(document.activeElement) ? document.activeElement.dataset.k : "", ph = el("div", "hm-ph"), pic = el("img"), box = el("div", "hm-in"), h = el("h2", null, p.t), row = el("div", "hm-row"), note = (k, t) => { const n = el("p", "hm-note"); n.append(icon(k), el("span", null, t)); return n; }, K = (b, k) => { b.dataset.k = k; return b; };
        card.classList.toggle("shut", !!x.why); card.classList.toggle("r", p.x < 45); h.id = "hm-name"; pic.src = art("at/" + (p.spots ? spotOf(p, spot).pic : p.pic)); pic.alt = ""; pic.width = 720; pic.height = 405; const close = K(btn("hm-btn hm-x", "\u00D7", () => shut()), "x"); close.setAttribute("aria-label", "Close"); ph.append(pic, close);
        box.append(h, el("p", null, p.d + (p.spots && may ? " Pick where you start." : ""))); if (x.star) box.append(note("star", "It counts for your game work today.")); if (x.why) box.append(note("lock", T ? x.why + " You can still go in." : x.why));
        if (p.spots && may) { const g = el("div", "hm-spots"); p.spots.forEach((s) => { const b = K(btn(null, s.t, () => { spot = s.id; paint(); fill(); }), "s" + s.id); b.setAttribute("aria-pressed", String(s.id === spot)); g.append(b); }); box.append(g); }
        if (may) row.append(K(btn("hm-btn hm-go", here ? "Stay here" : "Go there", () => (here ? leave() : go())), "go")); if (T && p.key && T.can(p.key)) row.append(K(btn("hm-btn", x.why ? "Open it" : "Close it", () => T.flip(p.key)), "flip")); if (row.children.length) box.append(row); card.replaceChildren(ph, box); if (held) { const b = card.querySelector('[data-k="' + held + '"]') || close; b.focus({ preventScroll: true }); }
    }
    function shut() { if (!sel || going) return; const id = sel; sel = spot = ""; card.hidden = true; paint(); if (from) fly(from[0], from[1], from[2], 350); const q = pins.find((x) => x.p.id === id && !x.s), b = small() ? list.querySelector('[data-id="' + id + '"]') : q && q.b; if (b && !b.hidden) b.focus({ preventScroll: true }); }
    function go() {
        if (going || dead) return; const p = of(sel).p, s = p.spots ? spotOf(p, spot) : null, id = p.id, at = s ? s.id : ""; if (T) { o.go(id, at); return; } going = true; card.hidden = true; root.classList.add("going"); say("Going to " + (s && s.id !== "gate" ? s.t : p.t) + ".");
        fly(s ? s.x : p.x, s ? s.y : p.y, FAR, 850, () => { if (dead) return; going = false; root.classList.remove("going"); if (!of(id) || of(id).why) { sel = id; fill(); paint(); return; } o.go(id, at); });   // it closed on the way: the card says so
    }
    function leave() { if (dead || going || T) return; close(); if (o.left) o.left(); }
    on(document, "keydown", (e) => {
        if (dead || e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return; if (T && t !== document.body && !root.contains(t)) return;
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (sel) shut(); else leave(); } else if (e.key === "+" || e.key === "=") zoomAt(1.45); else if (e.key === "-") zoomAt(1 / 1.45);
        else if (e.key === "Tab" && !T) { const l = [...root.querySelectorAll("button")].filter((b) => !b.hidden && b.offsetParent !== null), i = l.indexOf(document.activeElement); if (!l.length) return; if (i < 0 || (e.shiftKey ? i === 0 : i === l.length - 1)) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); } }
    }, true);

    /** What is open may have changed. */
    function sync() { if (dead) return; const n = o.now(); if (!n) return; const s = JSON.stringify([n, T && T.per(), T && ["arcade", "ward", "path", "park", "fair"].map((k) => T.can(k))]); if (s === sig) return; const was = L; now = n; sig = s; L = shown(n); if (!was.length || was.length !== L.length) lay(); if (sel && !of(sel)) { sel = spot = ""; } paint(); if (!going) fill(); if (was.length && !T) { const c = L.filter((x) => { const w = was.find((y) => y.p.id === x.p.id); return w && !!w.why !== !!x.why; }); if (c.length) say(c.map((x) => x.p.t + (x.why ? " closed" : " is open now")).join(", ") + "."); } }
    function close() { if (dead) return; dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); ends.splice(0).forEach((f) => f()); root.remove(); if (!o.host) document.body.classList.remove("hm-on"); }
    (o.host || document.body).append(root); if (!o.host) document.body.classList.add("hm-on"); let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(() => size(true)); ro.observe(stage); } size(); sync(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!dead) { pins.forEach((q) => { q.w = 0; }); draw(); } });
    if (!T) { const q = pins.find((x) => x.p.id === now.here) || pins[0]; if (small()) list.querySelector("button").focus({ preventScroll: true }); else q.b.focus({ preventScroll: true }); say("The harbor map. " + L.length + " places."); }
    return { root, sync, close };
}
