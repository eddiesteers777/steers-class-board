/* ==========================================
   Anchor Board — the Art Studio (Dec 27 2026): the painting station in the student hub's town.
   openArt(host, { nm, cls, view, calm, close }) fills host with the studio and returns { end() }.
   Brushes: js/artBrushes.js. The painting itself: js/artDoc.js. Paint mixing: js/artColor.js. Gallery: js/artStore.js.
   Nothing is sent anywhere. The only thing fetched is the picture of the view.
========================================== */
import { rgbHex, hexRgb, hsvRgb, rgbHsv, mixPaint, hueName, clamp } from "./artColor.js?v=1";
import { symmetry, findShape, shapePoints } from "./artPixels.js?v=1";
import { BRUSHES, KITS, brushById, canvas } from "./artBrushes.js?v=1";
import { Doc, PAPERS, BLENDS, MAX_LAYERS, paperTile } from "./artDoc.js?v=1";
import * as Store from "./artStore.js?v=1";

const CSS = new URL("../css/art.css?v=1", import.meta.url).href;
export const PALETTES = [
    ["Basics", "#111111 #ffffff #e53935 #fb8c00 #fdd835 #43a047 #00acc1 #1e62d0 #5e35b1 #d81b60 #795548 #9e9e9e #081b45 #f2b33d #f48fb1"],
    ["Sky and sea", "#e3f4ff #b3e0ff #7faedd #4a90d9 #1e62d0 #10358a #081b45 #b2ebf2 #4dd0e1 #0097a7 #006064 #80cbc4 #f4e3b5 #ffb38a #f2b33d"],
    ["Skin tones", "#ffe3cf #f9d0b4 #efc09c #e5b08a #d89c73 #c68a62 #b37650 #9c6340 #855033 #6e4029 #573221 #43261a #f2a38f #c96f66 #7a3b36"],
    ["Plants", "#eef6c8 #c5e17a #9ccc65 #66bb6a #43a047 #2e7d32 #1b5e20 #827717 #a1887f #6d4c41 #4e342e #ffee58 #ec407a #ab47bc #ff7043"],
    ["Sunset", "#fff1b8 #ffd36b #ffac4a #ff8a3d #f4633a #e5484d #c2356b #93307d #63307f #3d2b73 #232559 #ffc2a1 #ff9aa2 #7a4a8c #2b1b3d"],
    ["Pastel", "#ffd1dc #ffc4b0 #ffe0ac #fff5ba #d8f3b4 #c1f0d3 #bdeef0 #c5e3ff #cdd4ff #ddc9ff #f2c9f4 #f7d9c4 #e8e8f0 #fdfaf2 #c9d6c3"],
    ["Neon", "#ff1744 #ff3d00 #ff9100 #ffea00 #c6ff00 #76ff03 #00e676 #1de9b6 #00e5ff #00b0ff #2979ff #651fff #d500f9 #ff00a8 #ffffff"],
    ["Greys", "#ffffff #f1f1f1 #dddddd #c8c8c8 #b0b0b0 #989898 #808080 #6a6a6a #555555 #424242 #303030 #202020 #101010 #8d99ae #a1917f"],
].map(([n, s]) => [n, s.split(" ")]);

const SVG = (d, extra = "") => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' + extra + ">" + d + "</svg>";
const ICON = {
    done: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>', redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>',
    helpers: '<path d="M12 3v18" stroke-dasharray="3 3"/><path d="M8 7l-5 5 5 5z"/><path d="M16 7l5 5-5 5z"/>', paper: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>', view: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 16l5-5 5 5 3-3 5 5"/><circle cx="16" cy="9.5" r="1.3"/>',
    gallery: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', save: '<path d="M12 4v11M7 11l5 5 5-5"/><path d="M5 20h14"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    fill: '<path d="M5 11l7-7 7 7-7 7z"/><path d="M5 11h14"/><path d="M20 16s1.6 2.2 1.6 3.2a1.6 1.6 0 01-3.2 0c0-1 1.6-3.2 1.6-3.2z"/>',
    shape: '<rect x="3" y="10" width="10" height="10" rx="1"/><circle cx="15.5" cy="8.5" r="5.5"/>', drop: '<path d="M14 6l4 4M16 3a2.8 2.8 0 014 4l-3 3-4-4z"/><path d="M13 7l-8 8-1 5 5-1 8-8"/>',
    hand: '<path d="M8 13V6.5a1.5 1.5 0 013 0V12M11 11.5V4.5a1.5 1.5 0 013 0v7M14 11.5V6a1.5 1.5 0 013 0v7M17 9.5a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1.2a6 6 0 01-4.6-2.2L4.6 14.4a1.6 1.6 0 012.3-2.2L8 13.3"/>',
    erase: '<path d="M8.5 20l-5-5a1.8 1.8 0 010-2.5l8.7-8.7a1.8 1.8 0 012.5 0l5 5a1.8 1.8 0 010 2.5L11 20z"/><path d="M8 8.3l7.7 7.7M8.5 20H20"/>',
    brush: '<path d="M20 4c-5 2-9 6-10.5 9.5l1 1C14 13 18 9 20 4z"/><path d="M9 15c-3 0-3 4-5 5 3 1 7 0 6.5-3.5z"/>',
};

function el(tag, cls, attrs, ...kids) {
    const e = document.createElement(tag); if (cls) e.className = cls;
    for (const k in attrs || {}) { const v = attrs[k]; if (v == null || v === false) continue; if (k === "html") e.innerHTML = v; else if (k === "text") e.textContent = v; else if (k.startsWith("on")) e[k] = v; else e.setAttribute(k, v === true ? "" : v); }
    e.append(...kids.filter((x) => x != null && x !== false)); return e;
}
const btn = (cls, label, icon, onclick, shown) => el("button", cls, { type: "button", "aria-label": label, title: label, onclick, html: (icon ? SVG(ICON[icon]) : "") + (shown === false ? "" : '<span class="art-lbl">' + (shown || label) + "</span>") });
const slider = (label, min, max, value, oninput, fmt) => {
    const out = el("output", "art-val", { text: fmt ? fmt(value) : "" }), input = el("input", "art-range", { type: "range", min, max, value, "aria-label": label });
    input.oninput = () => { oninput(+input.value); if (fmt) out.textContent = fmt(+input.value); };
    return { row: el("label", "art-slide", null, el("span", "art-slab", { text: label }), out, input), input, set(v) { input.value = v; if (fmt) out.textContent = fmt(v); } };
};
const check = (label, on, change) => { const i = el("input", null, { type: "checkbox" }); i.checked = on; i.onchange = () => change(i.checked); return el("label", "art-check", null, i, el("span", null, { text: label })); };

/** A little sample line: the real brush on a small real painting. On a brush's button it wears its own best color (b.show); in the color panel it wears yours (mine). */
let tiny = null;
function sample(c, b, mine) {
    const W = c.width, H = c.height, w = Object.assign({}, b.show, mine), cv = canvas(W, H), D = tiny && tiny.W === W && tiny.H === H ? tiny : (tiny = new Doc(cv, W, H)), g = c.getContext("2d"), one = [[1, 0, 0, 1, 0, 0]]; D.view = D.view || cv; D.layers[0].g.clearRect(0, 0, W, H); D.web = [];
    if (b.erase) { const q = D.layers[0].g; q.fillStyle = "#1e62d0"; q.fillRect(6, 4, W - 12, H - 8); }
    if (b.id === "blend" || b.id === "knife") { const q = D.layers[0].g, l = q.createLinearGradient(0, 0, W, 0); l.addColorStop(0.36, "#1e62d0"); l.addColorStop(0.37, "#f5b52e"); l.addColorStop(0.68, "#f5b52e"); l.addColorStop(0.69, "#e2463c"); q.fillStyle = l; q.fillRect(6, H * 0.2, W - 12, H * 0.6); }
    const pass = (n) => { D.begin(b, { color: w.c || "#1e62d0", size: w.size || b.size, extra: w.extra ?? (b.extra ? b.extra.def : 0), opacity: w.op ?? b.op, syms: one, seed: 5 + n }); for (let i = 0; i <= 26; i++) { const t = i / 26, m = (w.size || b.size) * 0.42 + 6, y = b.id === "grass" ? H * 0.86 : b.id === "cloud" ? H * 0.62 : H / 2 + Math.sin(t * TAU + n) * H * (b.id === "sketch" ? 0.3 : 0.17); D.stroke.point(m + t * (W - 2 * m), y, i * (i > 17 ? 7 : 18), b.taper ? Math.sin(t * Math.PI) * 0.55 + 0.2 : null); } D.end(); };
    pass(0); if (b.id === "sketch") pass(2.2);
    g.fillStyle = w.dark ? "#0d1838" : w.on || "#fdfcf9"; g.fillRect(0, 0, W, H); g.drawImage(D.layers[0].c, 0, 0);
}
const TAU = Math.PI * 2;

export function openArt(host, o = {}) {
    const ac = new AbortController(), on = (t, type, fn, opt) => t.addEventListener(type, fn, Object.assign({ signal: ac.signal }, opt));
    let link = null;
    if (![...document.querySelectorAll("link[rel=stylesheet]")].some((l) => /\/css\/art\.css(\?|$)/.test(l.href))) { link = el("link", null, { rel: "stylesheet", href: CSS }); document.head.append(link); }
    const who = Store.whoKey(o.cls, o.nm);
    const st = {
        tool: "brush", brush: "pencil", lastBrush: "pencil", color: "#10358a", palette: 0, recents: [], set: {}, mode: "none", slices: 6, flip: true, steady: 0.25, snap: true, shape: "line", tol: 40,
        viewMode: "off", keepTrace: false, mixA: "#1e62d0", mixB: "#fdd835", mixT: 0.5, mirrorOn: false,
    };
    for (const b of BRUSHES) st.set[b.id] = { size: b.size, op: b.op, extra: b.extra ? b.extra.def : 0 };
    let dead = false, busy = true, id = newId(), created = Date.now(), has = false, saveT = 0, saving = Promise.resolve(), stored = true, raf = 0;
    function newId() { return "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

    /* ---------- the frame ---------- */
    const root = el("div", "art-root" + (o.calm ? " art-calm" : ""), { role: "application", "aria-label": "Art Studio", tabindex: "-1" });
    root.style.visibility = "hidden";   // until the styles are in
    const view = el("canvas", "art-canvas", { "aria-label": "Your painting" }), guides = el("canvas", "art-guides", { "aria-hidden": "true" });
    const paperEl = el("div", "art-paper", null, view, guides), ring = el("div", "art-ring", { "aria-hidden": "true" }), toast = el("div", "art-toast", { role: "status" });
    const stage = el("div", "art-stage", null, paperEl, ring, toast);
    const top = el("div", "art-top"), rail = el("div", "art-rail", { role: "toolbar", "aria-label": "Brushes and tools" }), dock = el("div", "art-dock", { "aria-label": "Color and size" }), bottom = el("div", "art-bottom");
    root.append(top, rail, stage, dock, bottom); host.append(root);
    /* the view, softened, behind everything: the picture shrunk to a thumbnail and stretched back out, so there is no blur to work out */
    if (o.view) { const im = new Image(); im.onload = () => { if (dead) return; const c = canvas(40, 24); c.getContext("2d").drawImage(im, 0, 0, 40, 24); root.style.setProperty("--art-view", "url(" + c.toDataURL() + ")"); }; im.src = o.view; }
    /* ---------- the painting and the screen ---------- */
    const cam = { s: 1, x: 0, y: 0, fit: 1 };
    let doc = null;
    function docSize() {
        const r = stage.getBoundingClientRect(), a = clamp((r.width - 16) / Math.max(1, r.height - 16) || 1.6, 0.62, 1.7), area = 1280 * 800;
        return [Math.round(Math.sqrt(area * a)), Math.round(Math.sqrt(area / a))];
    }
    function sizeSheet() { paperEl.style.width = doc.W + "px"; paperEl.style.height = doc.H + "px"; guides.width = doc.W; guides.height = doc.H; drawGuides(); }
    function place() {
        const r = stage.getBoundingClientRect(), w = doc.W * cam.s, h = doc.H * cam.s;
        cam.x = w <= r.width ? (r.width - w) / 2 : clamp(cam.x, r.width - w - 80, 80);
        cam.y = h <= r.height ? (r.height - h) / 2 : clamp(cam.y, r.height - h - 80, 80);
        paperEl.style.transform = "translate(" + Math.round(cam.x) + "px," + Math.round(cam.y) + "px) scale(" + cam.s + ")";
        zoomPct.textContent = Math.round(cam.s / cam.fit * 100) + "%";
    }
    function layout(refit) {
        if (!doc) return; const r = stage.getBoundingClientRect(); if (r.width < 10) return;
        const was = cam.s / cam.fit; cam.fit = Math.min((r.width - 12) / doc.W, (r.height - 12) / doc.H);
        cam.s = cam.fit * (refit ? 1 : was); place();
    }
    function zoomTo(s, cx, cy) {
        const r = stage.getBoundingClientRect(); cx = cx ?? r.width / 2; cy = cy ?? r.height / 2;
        const ns = clamp(s, cam.fit, Math.max(4, cam.fit * 6)), k = ns / cam.s; cam.x = cx - (cx - cam.x) * k; cam.y = cy - (cy - cam.y) * k; cam.s = ns; place();
    }
    const toDoc = (e) => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * doc.W, (e.clientY - r.top) / r.height * doc.H]; };
    const syms = () => symmetry(st.mode, st.slices, st.flip, doc.W, doc.H);
    function drawGuides() {
        const g = guides.getContext("2d"), W = guides.width, H = guides.height; g.clearRect(0, 0, W, H); if (st.mode === "none") return;
        g.setLineDash([10, 8]); g.lineWidth = 1.5; g.strokeStyle = "rgba(127,174,221,.85)"; g.beginPath();
        if (st.mode === "mirror") { g.moveTo(W / 2, 0); g.lineTo(W / 2, H); }
        else for (let i = 0; i < st.slices; i++) { const t = -Math.PI / 2 + i * Math.PI * 2 / st.slices, R = Math.hypot(W, H); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + Math.cos(t) * R, H / 2 + Math.sin(t) * R); }
        g.stroke();
    }

    /* ---------- saving on this device ---------- */
    const blobOf = (c) => new Promise((done) => c.toBlob(done, "image/png"));
    function changed() { has = true; clearTimeout(saveT); saveT = setTimeout(save, 1500); refresh(); }
    function save() {
        clearTimeout(saveT); saveT = 0; if (!has || !doc) return saving;
        // taken now, so a new or reopened painting can't get mixed into this one
        const layers = doc.layers.map((l) => { if (l.blobVer !== l.ver || !l.blob) { l.blobVer = l.ver; l.blob = blobOf(l.c); } return { blob: l.blob, name: l.name, visible: l.visible, opacity: l.opacity, blend: l.blend }; });
        const rec = { id, who, created, updated: Date.now(), w: doc.W, h: doc.H, paper: doc.paper, thumb: doc.picture(240).toDataURL("image/jpeg", 0.75) };
        saving = saving.then(async () => {
            for (const l of layers) l.blob = await l.blob;
            await Store.save(Object.assign(rec, { layers })); stored = true;
        }).catch(() => { if (stored && !dead) say("This browser can't keep pictures. Use Save picture."); stored = false; });
        return saving;
    }
    async function load(rec) {
        const imgs = await Promise.all(rec.layers.map((l) => createImageBitmap(l.blob)));
        if (dead) return;
        doc.paper = rec.paper; doc.setSize(rec.w, rec.h);
        rec.layers.forEach((l, i) => { const q = i ? doc.addLayer() : doc.layers[0]; Object.assign(q, { name: l.name, visible: l.visible, opacity: l.opacity, blend: l.blend }); q.g.drawImage(imgs[i], 0, 0); imgs[i].close(); });
        doc.active = doc.layers[doc.layers.length - 1];
        id = rec.id; created = rec.created; has = true; sizeSheet(); doc.render(); layout(true); refresh();
    }
    function blank(paper) {
        const [w, h] = docSize(); doc.paper = paper || doc.paper; doc.setSize(w, h); id = newId(); created = Date.now(); has = false; sizeSheet(); layout(true); refresh();
    }

    /* ---------- drawing ---------- */
    let live = null, pinch = null, pan = null, space = false;
    const touches = new Map();
    const brush = () => brushById(st.brush);
    function begin(e, x, y) {
        const b = brush(), s = st.set[b.id];
        if (!doc.active.visible) { say("This layer is hidden. Show it in Layers to paint on it."); return; }
        const stroke = doc.begin(b, { color: st.color, size: s.size, extra: s.extra, opacity: s.op, syms: syms() });
        live = { id: e.pointerId, type: e.pointerType, stroke, queue: [], sx: x, sy: y, rx: x, ry: y, raw: [[x, y]], at: [x, y], hold: 0, snapped: false, shape: st.tool === "shape", from: [x, y] };
        if (!live.shape) { live.queue.push([x, y, e.timeStamp, e.pointerType === "pen" ? e.pressure : null]); holdSoon(); }
        if (!b.noColor) recent(st.color);
        tick();
    }
    function move(e) {
        const L = live, evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
        for (const q of evs.length ? evs : [e]) {
            const [x, y] = toDoc(q); L.rx = x; L.ry = y;
            if (L.shape || L.snapped) continue;
            const k = 1 - st.steady * 0.9; L.sx += (x - L.sx) * k; L.sy += (y - L.sy) * k;
            L.queue.push([L.sx, L.sy, q.timeStamp, L.type === "pen" ? q.pressure : null]); L.raw.push([x, y]);
        }
        if (!L.shape && !L.snapped && Math.hypot(L.rx - L.at[0], L.ry - L.at[1]) * cam.s > 6) { L.at = [L.rx, L.ry]; holdSoon(); }
        tick();
    }
    /** Held still at the end of a line: was it meant to be a line, circle or box? */
    function holdSoon() {
        const L = live; clearTimeout(L.hold); if (!st.snap) return;
        L.hold = setTimeout(() => {
            if (live !== L || dead) return; const shape = findShape(L.raw); if (!shape) return;
            L.snapped = true; L.queue.length = 0; redraw(shape); say("Snapped to " + ({ line: "a straight line", rect: "a rectangle", circle: shape.rx === shape.ry ? "a circle" : "an oval" })[shape.type] + ".");
        }, 500);
    }
    function redraw(shape) {
        const s = doc.restart(); if (!s) return;
        shapePoints(shape).forEach(([x, y], i) => s.point(x, y, i * 16, 0.55));
        tick();
    }
    function shapeFrom(a, x, y) {
        if (st.shape === "line") return { type: "line", a, b: [x, y] };
        if (st.shape === "rect") return { type: "rect", x: Math.min(a[0], x), y: Math.min(a[1], y), w: Math.abs(x - a[0]), h: Math.abs(y - a[1]) };
        return { type: "circle", cx: (a[0] + x) / 2, cy: (a[1] + y) / 2, rx: Math.max(1, Math.abs(x - a[0]) / 2), ry: Math.max(1, Math.abs(y - a[1]) / 2) };
    }
    function step() {
        const L = live; if (!L) return;
        if (L.shape) { if (L.rx !== L.drawnX || L.ry !== L.drawnY) { L.drawnX = L.rx; L.drawnY = L.ry; if (Math.hypot(L.rx - L.from[0], L.ry - L.from[1]) > 3) redraw(shapeFrom(L.from, L.rx, L.ry)); } }
        else {
            for (const p of L.queue) L.stroke.point(p[0], p[1], p[2], p[3]); L.queue.length = 0;
            const b = L.stroke.brush; if (b.holds && !L.snapped) { const last = L.stroke.pts[L.stroke.pts.length - 1]; if (last) b.hold(L.stroke, last); }
        }
        doc.frame();
    }
    function tick() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; step(); if (live && live.stroke.brush.holds) tick(); }); }
    function finish() {
        const L = live; if (!L) return; clearTimeout(L.hold);
        if (!L.shape && !L.snapped) {   // the steady brush catches up to where the pen lifted
            const last = L.queue[L.queue.length - 1], t = last ? last[2] : performance.now(), pr = last ? last[3] : null;
            if (Math.hypot(L.rx - L.sx, L.ry - L.sy) > 1.5) for (let i = 1; i <= 6; i++) L.queue.push([L.sx + (L.rx - L.sx) * i / 6, L.sy + (L.ry - L.sy) * i / 6, t + i * 16, pr]);
        }
        step(); live = null; if (raf) { cancelAnimationFrame(raf); raf = 0; }
        if (L.shape && !L.stroke.pts.length) { doc.cancel(); return; }
        if (doc.end()) changed();
    }
    function drop() { if (!live) return; clearTimeout(live.hold); live = null; doc.cancel(); }

    function down(e) {
        if (busy || dead) return;
        if (e.target.closest(".art-card,.art-zoom")) return;
        root.focus({ preventScroll: true }); e.preventDefault();
        const shut = closePop(); if (closeSheets() || shut) return;   // a tap to put a menu away shouldn't leave a dot
        if (e.pointerType === "touch") {
            if (live && live.type === "pen") return;
            touches.set(e.pointerId, [e.clientX, e.clientY]);
            if (touches.size === 2) { drop(); const [a, b] = [...touches.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; return; }
            if (touches.size > 2 || pinch) return;
        }
        if (live || pan) return;
        try { stage.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ }
        if (e.button === 1 || space || st.tool === "hand") { pan = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
        if (e.button !== 0) return;
        const [x, y] = toDoc(e), inside = x >= -40 && y >= -40 && x <= doc.W + 40 && y <= doc.H + 40; if (!inside) return;
        if (st.tool === "drop") { if (x >= 0 && y >= 0 && x < doc.W && y < doc.H) { setColor(doc.pick(x, y)); setTool("brush"); say("Picked " + hueName(hexRgb(st.color)) + "."); } return; }
        if (st.tool === "fill") { if (!doc.active.visible) say("This layer is hidden. Show it in Layers to fill it."); else if (doc.fill(x, y, st.color, st.set[st.brush].op, st.tol)) { recent(st.color); changed(); } return; }
        begin(e, x, y);
    }
    function moved(e) {
        hover(e);
        if (e.pointerType === "touch" && touches.has(e.pointerId)) {
            touches.set(e.pointerId, [e.clientX, e.clientY]);
            if (pinch && touches.size === 2) {
                const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, r = stage.getBoundingClientRect();
                cam.x += mx - pinch.mx; cam.y += my - pinch.my; zoomTo(cam.s * d / pinch.d, mx - r.left, my - r.top); pinch = { d, mx, my }; return;
            }
        }
        if (pan && pan.id === e.pointerId) { cam.x += e.clientX - pan.x; cam.y += e.clientY - pan.y; pan.x = e.clientX; pan.y = e.clientY; place(); return; }
        if (live && live.id === e.pointerId) move(e);
    }
    function up(e) {
        touches.delete(e.pointerId); if (!touches.size) pinch = null;
        if (pan && pan.id === e.pointerId) pan = null;
        if (live && live.id === e.pointerId) finish();
    }
    function hover(e) {
        const drawing = (st.tool === "brush" || st.tool === "shape") && !space && e.pointerType !== "touch" && !e.target.closest(".art-card,.art-zoom");
        stage.classList.toggle("art-hasring", drawing);
        if (!drawing) return; const r = stage.getBoundingClientRect(), d = Math.max(4, st.set[st.brush].size * cam.s);
        ring.style.width = ring.style.height = d + "px"; ring.style.transform = "translate(" + (e.clientX - r.left - d / 2) + "px," + (e.clientY - r.top - d / 2) + "px)";
    }
    on(stage, "pointerdown", down); on(stage, "pointermove", moved); on(stage, "pointerup", up); on(stage, "pointercancel", up); on(stage, "lostpointercapture", (e) => { if (e.target === stage) up(e); });
    on(stage, "pointerleave", () => stage.classList.remove("art-hasring"));
    on(stage, "contextmenu", (e) => e.preventDefault());
    on(stage, "wheel", (e) => {
        if (e.target.closest(".art-card")) return; e.preventDefault(); const r = stage.getBoundingClientRect();
        if (e.ctrlKey || e.metaKey) zoomTo(cam.s * Math.exp(-e.deltaY * 0.008), e.clientX - r.left, e.clientY - r.top); else { cam.x -= e.deltaX; cam.y -= e.deltaY; place(); }
    }, { passive: false });

    /* ---------- color ---------- */
    const chip = el("span", "art-chip"), chipName = el("span", "art-chipname");
    const sv = el("canvas", "art-sv", { width: 180, height: 120, tabindex: "0", role: "slider", "aria-label": "Color shade. Arrow keys change it." }), svDot = el("span", "art-dot");
    const hue = el("canvas", "art-hue", { width: 180, height: 18, tabindex: "0", role: "slider", "aria-label": "Rainbow. Arrow keys change the hue." }), hueDot = el("span", "art-bar");
    let hsv = rgbHsv(hexRgb(st.color)), svHue = -1;
    { const g = hue.getContext("2d"), gr = g.createLinearGradient(0, 0, 180, 0); for (let i = 0; i <= 6; i++) gr.addColorStop(i / 6, rgbHex(hsvRgb(i * 60, 1, 1))); g.fillStyle = gr; g.fillRect(0, 0, 180, 18); }
    function paintPicker() {
        if (svHue !== hsv[0]) {
            svHue = hsv[0]; const g = sv.getContext("2d"), a = g.createLinearGradient(0, 0, 180, 0), b = g.createLinearGradient(0, 0, 0, 120);
            a.addColorStop(0, "#fff"); a.addColorStop(1, rgbHex(hsvRgb(hsv[0], 1, 1))); g.fillStyle = a; g.fillRect(0, 0, 180, 120);
            b.addColorStop(0, "rgba(0,0,0,0)"); b.addColorStop(1, "#000"); g.fillStyle = b; g.fillRect(0, 0, 180, 120);
        }
        svDot.style.left = hsv[1] * 100 + "%"; svDot.style.top = (1 - hsv[2]) * 100 + "%"; hueDot.style.left = hsv[0] / 3.6 + "%";
        chip.style.background = st.color; const n = hueName(hexRgb(st.color)); chipName.textContent = n[0].toUpperCase() + n.slice(1);
        sv.setAttribute("aria-valuetext", n); hue.setAttribute("aria-valuetext", n);
    }
    function setColor(hex, keepHsv) {
        st.color = hex; if (!keepHsv) { const h = rgbHsv(hexRgb(hex)); if (!h[1] || !h[2]) h[0] = hsv[0]; hsv = h; }
        paintPicker(); markSwatch(); const tab = bottom.querySelector(".art-chip"); if (tab) tab.style.background = hex;
        if (brush().erase || st.tool === "drop" || st.tool === "hand" || brush().noColor) { if (st.tool !== "fill") setBrush(brush().noColor ? st.lastBrush : st.brush); }
    }
    const fromHsv = () => setColor(rgbHex(hsvRgb(...hsv)), true);
    function drag(cv, fn) {
        const at = (e) => { const r = cv.getBoundingClientRect(); fn(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)); fromHsv(); };
        on(cv, "pointerdown", (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* gone */ } at(e); });
        on(cv, "pointermove", (e) => { if (cv.hasPointerCapture(e.pointerId)) at(e); });
    }
    drag(sv, (x, y) => { hsv = [hsv[0], x, 1 - y]; }); drag(hue, (x) => { hsv = [Math.min(359.9, x * 360), hsv[1] || 0.85, hsv[2] || 0.9]; });
    on(sv, "keydown", (e) => { const d = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[e.key]; if (!d) return; e.preventDefault(); hsv = [hsv[0], clamp(hsv[1] + d[0], 0, 1), clamp(hsv[2] + d[1], 0, 1)]; fromHsv(); });
    on(hue, "keydown", (e) => { const d = { ArrowLeft: -6, ArrowRight: 6, ArrowDown: -6, ArrowUp: 6 }[e.key]; if (!d) return; e.preventDefault(); hsv = [(hsv[0] + d + 360) % 360, hsv[1] || 0.85, hsv[2] || 0.9]; fromHsv(); });
    const swatch = (hex, cls) => { const b = el("button", cls || "art-sw", { type: "button", "aria-label": hueName(hexRgb(hex)) + " " + hex, title: hueName(hexRgb(hex)), onclick: () => setColor(hex) }); b.style.background = hex; b.dataset.c = hex; return b; };
    const swatches = el("div", "art-swatches"), recents = el("div", "art-recents", { "aria-label": "Colors you used" });
    const pal = el("select", "art-select", { "aria-label": "Color set" }, ...PALETTES.map(([n], i) => el("option", null, { value: i, text: n })));
    pal.onchange = () => { st.palette = +pal.value; fillSwatches(); };
    function fillSwatches() { swatches.replaceChildren(...PALETTES[st.palette][1].map((h) => swatch(h))); markSwatch(); }
    function markSwatch() { dock.querySelectorAll(".art-sw").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.c === st.color))); }
    function recent(hex) { if (st.recents[0] === hex) return; st.recents = [hex, ...st.recents.filter((c) => c !== hex)].slice(0, 6); recents.replaceChildren(...st.recents.map((h) => swatch(h))); markSwatch(); }
    /* the mixing tray: two cups and a stick */
    const cupA = el("button", "art-cup", { type: "button" }), cupB = el("button", "art-cup", { type: "button" }), mixed = el("button", "art-mixed", { type: "button" });
    const stick = el("input", "art-range art-stick", { type: "range", min: 0, max: 100, value: 50, "aria-label": "How much of each paint" });
    function paintMix() {
        const m = rgbHex(mixPaint(hexRgb(st.mixA), hexRgb(st.mixB), st.mixT));
        for (const [b, c, n] of [[cupA, st.mixA, "Left cup"], [cupB, st.mixB, "Right cup"]]) { b.style.background = c; b.setAttribute("aria-label", n + ": " + hueName(hexRgb(c)) + ". Tap to pour your color in."); b.title = "Tap to pour your color in"; }
        mixed.style.background = m; mixed.dataset.c = m; const n = hueName(hexRgb(m)); mixed.textContent = "Use " + n; mixed.style.color = rgbHsv(hexRgb(m))[2] > 0.75 && n !== "blue" && n !== "purple" ? "#0e1b3a" : "#fff";
        stick.style.setProperty("--a", st.mixA); stick.style.setProperty("--b", st.mixB);
    }
    cupA.onclick = () => { st.mixA = st.color; paintMix(); }; cupB.onclick = () => { st.mixB = st.color; paintMix(); };
    stick.oninput = () => { st.mixT = stick.value / 100; paintMix(); }; mixed.onclick = () => setColor(mixed.dataset.c);

    /* ---------- size, strength, the one extra slider ---------- */
    const tryOut = el("canvas", "art-tryout", { width: 264, height: 84, "aria-hidden": "true" }); let tryT = 0;
    const sizeAt = (t) => { const b = brush(); return Math.round(b.min + (b.max - b.min) * (t / 100) ** 2); };
    const posOf = (size) => { const b = brush(); return Math.round(Math.sqrt(clamp((size - b.min) / (b.max - b.min), 0, 1)) * 100); };
    const sizeS = slider("Size", 0, 100, 0, (v) => { st.set[st.brush].size = sizeAt(v); showDot(); }, (v) => String(sizeAt(v)));
    const opS = slider("Strength", 5, 100, 100, (v) => { st.set[st.brush].op = v / 100; showDot(); }, (v) => v + "%");
    const exS = slider("Extra", 0, 100, 0, (v) => { if (st.tool === "fill") st.tol = v; else st.set[st.brush].extra = v / 100; }, (v) => String(v));
    /** The strip under the brush's name: this brush, this color, this size, as it will land on the paper. */
    function showDot() {
        cancelAnimationFrame(tryT); tryT = requestAnimationFrame(() => {
            if (dead || !doc) return; const b = brush(), s = st.set[b.id];
            sample(tryOut, b, { c: st.color, size: clamp(s.size * cam.s * 1.5, 1.5, 62), extra: s.extra, op: s.op, dark: false, on: rgbHex(PAPERS.find((p) => p[0] === doc.paper)[2]) });
        });
    }
    const shapeRow = el("div", "art-seg", { role: "group", "aria-label": "Shape" }, ...[["line", "Line"], ["rect", "Box"], ["circle", "Circle"]].map(([k, n]) => el("button", null, { type: "button", "data-k": k, text: n, onclick: () => { st.shape = k; refresh(); } })));
    const toolName = el("div", "art-toolname");
    function sync() {
        const b = brush(), s = st.set[b.id];
        toolName.textContent = st.tool === "fill" ? "Fill: tap a space" : st.tool === "shape" ? "Shapes with " + b.name : st.tool === "drop" ? "Tap the picture to pick a color" : st.tool === "hand" ? "Move: drag the picture" : b.name;
        sizeS.set(posOf(s.size)); opS.set(Math.round(s.op * 100));
        sizeS.row.hidden = st.tool === "fill"; shapeRow.hidden = st.tool !== "shape";
        const ex = st.tool === "fill" ? { label: "Reach", v: st.tol } : b.extra ? { label: b.extra.label, v: Math.round(s.extra * 100) } : null;
        exS.row.hidden = !ex; if (ex) { exS.row.querySelector(".art-slab").textContent = ex.label; exS.input.setAttribute("aria-label", ex.label); exS.set(ex.v); }
        showDot();
    }
    const dropBtn = btn("art-mini", "Pick a color from the picture (I)", "drop", () => setTool(st.tool === "drop" ? "brush" : "drop"), false);
    dock.append(
        el("div", "art-now", null, chip, chipName, dropBtn),
        el("div", "art-svwrap", null, sv, svDot), el("div", "art-huewrap", null, hue, hueDot),
        pal, swatches, recents,
        el("div", "art-mix", null, el("span", "art-slab", { text: "Mix paint" }), el("div", "art-mixrow", null, cupA, stick, cupB), mixed),
        el("div", "art-sizes", null, el("div", "art-toolrow", null, toolName), tryOut, shapeRow, sizeS.row, opS.row, exS.row));
    fillSwatches(); paintMix(); paintPicker();

    /* ---------- the tool rail ---------- */
    // four kits of brushes, one showing at a time; the tools that aren't brushes stay at the foot
    const tiles = {}, kitTabs = {}, racks = {}, kitRow = el("div", "art-kits", { role: "group", "aria-label": "Kinds of brushes" }), foot = el("div", "art-foot");
    let kit = "";
    function showKit(k) { if (!racks[k] || kit === k) return; kit = k; for (const n in racks) { racks[n].hidden = n !== k; kitTabs[n].setAttribute("aria-pressed", String(n === k)); } }
    rail.append(kitRow);
    for (const [k, n] of KITS) {
        kitTabs[k] = el("button", "art-kit", { type: "button", text: n, onclick: () => showKit(k) }); kitRow.append(kitTabs[k]);
        racks[k] = el("div", "art-rack", { role: "group", "aria-label": n + " brushes" }); rail.append(racks[k]);
    }
    rail.append(foot);
    for (const b of BRUSHES) {
        const pick = () => { setBrush(b.id); closeSheets(); };
        if (b.erase) { tiles[b.id] = el("button", "art-tile art-tooltile", { type: "button", "aria-label": b.name + " (E)", onclick: pick, html: SVG(ICON.erase) + "<span>" + b.name + "</span>" }); foot.append(tiles[b.id]); continue; }
        tiles[b.id] = el("button", "art-tile", { type: "button", "aria-label": b.name, onclick: pick }, el("canvas", "art-tip", { width: 216, height: 72, "aria-hidden": "true" }), el("span", null, { text: b.name }));
        racks[b.kit].append(tiles[b.id]);
    }
    const toolTiles = {};
    for (const [k, n] of [["fill", "Fill"], ["shape", "Shapes"], ["drop", "Picker"], ["hand", "Move"]]) {
        toolTiles[k] = el("button", "art-tile art-tooltile", { type: "button", "aria-label": n, onclick: () => { setTool(k); closeSheets(); }, html: SVG(ICON[k]) + "<span>" + n + "</span>" });
        foot.append(toolTiles[k]);
    }
    showKit("draw");
    let drawn = 0;   // the sample lines, a few per frame so the studio opens at once
    function drawTiles() { if (dead) return; const end = Math.min(BRUSHES.length, drawn + 3); for (; drawn < end; drawn++) { const c = tiles[BRUSHES[drawn].id].querySelector("canvas"); if (c) sample(c, BRUSHES[drawn]); } if (drawn < BRUSHES.length) requestAnimationFrame(drawTiles); }
    requestAnimationFrame(drawTiles);
    function setBrush(k) {
        const b = brushById(k); st.brush = b.id; if (!b.noColor) st.lastBrush = b.id; showKit(b.kit);
        if (st.tool !== "shape" || b.direct) st.tool = "brush";
        if (b.id === "neon" && doc && doc.paper !== "black") say("Neon glows best on black paper. Change it in Paper.");
        refresh();
    }
    function setTool(k) { st.tool = k; if (k === "shape" && brush().direct) st.brush = st.lastBrush; refresh(); }

    /* ---------- top bar, popups ---------- */
    let popEl = null, popName = "";
    const closePop = () => { if (!popEl) return false; popEl.remove(); popEl = null; const a = top.querySelector('[aria-expanded="true"]'); if (a) a.setAttribute("aria-expanded", "false"); popName = ""; return true; };
    function pop(name, anchor, fill) {
        const was = popName; closePop(); if (was === name) return;
        popName = name; popEl = el("div", "art-pop art-pop-" + name, { role: "dialog", "aria-label": anchor.getAttribute("aria-label") }); anchor.setAttribute("aria-expanded", "true");
        fill(popEl); root.append(popEl);
        const r = root.getBoundingClientRect(), a = anchor.getBoundingClientRect(); popEl.style.setProperty("--x", clamp(a.left - r.left + a.width / 2 - popEl.offsetWidth / 2, 8, Math.max(8, r.width - popEl.offsetWidth - 8)) + "px");
        popEl.style.setProperty("--y", a.bottom - r.top + 6 + "px");
        const first = popEl.querySelector("button,input,select"); if (first) first.focus({ preventScroll: true });
    }
    const repop = (name, fill) => { if (popName !== name) return; popEl.replaceChildren(); fill(popEl); };
    function helpersPop(box) {
        const set = (m) => { st.mode = m; drawGuides(); refresh(); repop("helpers", helpersPop); };
        box.append(el("h3", null, { text: "Helpers" }), el("div", "art-seg", { role: "group", "aria-label": "Copies" }, ...[["none", "Off"], ["mirror", "Mirror"], ["mandala", "Mandala"]].map(([k, n]) => el("button", null, { type: "button", "aria-pressed": String(st.mode === k), text: n, onclick: () => set(k) }))));
        if (st.mode === "mandala") box.append(slider("Slices", 2, 12, st.slices, (v) => { st.slices = v; drawGuides(); }, String).row, check("Mirror each slice", st.flip, (v) => { st.flip = v; }));
        box.append(slider("Steady hand", 0, 100, Math.round(st.steady * 100), (v) => { st.steady = v / 100; }, (v) => v + "%").row, check("Hold still to make neat shapes", st.snap, (v) => { st.snap = v; }));
    }
    function paperPop(box) {
        box.append(el("h3", null, { text: "Paper" }), el("div", "art-papers", null, ...PAPERS.map(([k, n]) => {
            const c = el("canvas", null, { width: 84, height: 52 }), g = c.getContext("2d"); g.fillStyle = g.createPattern(paperTile(k), "repeat"); g.fillRect(0, 0, 84, 52);
            return el("button", "art-paperpick", { type: "button", "aria-pressed": String(doc.paper === k), onclick: () => { doc.setPaper(k); if (has) changed(); repop("paper", paperPop); } }, c, el("span", null, { text: n }));
        })));
    }
    function layersPop(box) {
        const again = () => repop("layers", layersPop), touch = () => { doc.render(); if (has) changed(); };
        const add = el("button", "art-btn", { type: "button", text: "Add layer", onclick: () => { doc.addLayer(); again(); } }); add.disabled = doc.layers.length >= MAX_LAYERS;
        box.append(el("h3", null, { text: "Layers" }), add);
        [...doc.layers].reverse().forEach((l) => {
            const i = doc.layers.indexOf(l), sel = doc.active === l;
            const act = (label, text, fn, off) => { const b = el("button", "art-small", { type: "button", "aria-label": label + " " + l.name, title: label, text, onclick: () => { fn(); again(); } }); b.disabled = !!off; return b; };
            const row = el("div", "art-layer" + (sel ? " art-on" : ""), null,
                el("div", "art-lrow", null,
                    el("button", "art-lname", { type: "button", "aria-pressed": String(sel), text: (sel ? "✓ " : "") + l.name + (l.visible ? "" : " (hidden)"), onclick: () => { doc.active = l; again(); } }),
                    act(l.visible ? "Hide" : "Show", l.visible ? "Hide" : "Show", () => { l.visible = !l.visible; touch(); })));
            if (sel) {
                const blend = el("select", "art-select", { "aria-label": "How " + l.name + " mixes" }, ...BLENDS.map(([v, n]) => el("option", null, { value: v, text: n }))); blend.value = l.blend; blend.onchange = () => { l.blend = blend.value; touch(); };
                row.append(slider("See-through", 0, 100, Math.round(l.opacity * 100), (v) => { l.opacity = v / 100; doc.render(); }, (v) => v + "%").row, blend,
                    el("div", "art-lrow", null,
                        act("Move up", "Up", () => { doc.move(l, 1); touch(); }, i === doc.layers.length - 1),
                        act("Move down", "Down", () => { doc.move(l, -1); touch(); }, i === 0),
                        act("Merge down", "Merge", () => { if (doc.mergeDown(l)) changed(); }, i === 0 || !l.visible),
                        act("Clear", "Clear", () => { doc.clearLayer(l); changed(); })));
                row.querySelector("input").onchange = () => { if (has) changed(); };
            }
            box.append(row);
        });
    }
    /* the view: a card to look at, or a faint picture under the art to trace */
    let viewImg = null, card = null;
    function getView() {
        if (viewImg) return viewImg;
        return (viewImg = new Promise((done) => { const im = new Image(); im.onload = () => done(im); im.onerror = () => { viewImg = null; say("The view picture didn't load."); done(null); }; im.src = o.view; }));
    }
    async function setView(mode) {
        st.viewMode = mode; const im = mode === "off" ? null : await getView(); if (dead || st.viewMode !== mode) return;
        if (card && mode !== "card") { card.remove(); card = null; }
        doc.trace = mode === "trace" && im ? im : null; doc.render();
        if (mode === "card" && im && !card) makeCard();
        refresh();
    }
    function makeCard() {
        const head = el("div", "art-cardhead", null, el("span", null, { text: "The view" }), el("button", "art-small", { type: "button", "aria-label": "Close the view", text: "Close", onclick: () => setView("off") }));
        const grip = el("button", "art-grip", { type: "button", "aria-label": "Resize the view. Arrow keys too." });
        card = el("div", "art-card", null, head, el("img", null, { src: o.view, alt: "The view from the painting spot", draggable: "false" }), grip); stage.append(card);
        const s = stage.getBoundingClientRect(), pos = { w: Math.min(360, s.width * 0.6), x: 0, y: 10 }; pos.x = s.width - pos.w - 10;
        const put = () => { const r = stage.getBoundingClientRect(); pos.w = clamp(pos.w, 160, r.width - 8); pos.x = clamp(pos.x, 40 - pos.w, r.width - 40); pos.y = clamp(pos.y, 0, r.height - 40); card.style.width = pos.w + "px"; card.style.transform = "translate(" + pos.x + "px," + pos.y + "px)"; };
        const grab = (h, fn) => {
            let last = null;
            on(h, "pointerdown", (e) => { if (e.target.closest(".art-small")) return; e.preventDefault(); e.stopPropagation(); last = [e.clientX, e.clientY]; try { h.setPointerCapture(e.pointerId); } catch (x) { /* gone */ } });
            on(h, "pointermove", (e) => { e.stopPropagation(); if (!last) return; fn(e.clientX - last[0], e.clientY - last[1]); last = [e.clientX, e.clientY]; put(); });
            on(h, "pointerup", () => { last = null; }); on(h, "pointercancel", () => { last = null; });
        };
        grab(head, (dx, dy) => { pos.x += dx; pos.y += dy; }); grab(grip, (dx) => { pos.w += dx; });
        grip.onkeydown = (e) => { const d = { ArrowLeft: -20, ArrowRight: 20 }[e.key]; if (d) { e.preventDefault(); pos.w += d; put(); } };
        put();
    }
    function viewPop(box) {
        box.append(el("h3", null, { text: "The view" }), el("div", "art-seg", { role: "group", "aria-label": "Show the view" }, ...[["off", "Off"], ["card", "Beside"], ["trace", "Trace"]].map(([k, n]) => el("button", null, { type: "button", "aria-pressed": String(st.viewMode === k), text: n, onclick: async () => { await setView(k); repop("view", viewPop); } }))));
        if (st.viewMode === "trace") box.append(slider("How strong", 10, 90, Math.round(doc.traceAlpha * 100), (v) => { doc.traceAlpha = v / 100; doc.render(); }, (v) => v + "%").row, check("Put it in my saved picture too", st.keepTrace, (v) => { st.keepTrace = v; }));
    }
    async function galleryPop(box) {
        box.append(el("h3", null, { text: "Gallery" }), el("p", "art-note", { text: "Your last " + Store.KEEP + " pictures on this device." }), el("button", "art-btn", { type: "button", text: "New picture", onclick: newPicture }));
        const grid = el("div", "art-grid"); box.append(grid);
        await save();
        let all = []; try { all = await Store.list(who); } catch (e) { grid.append(el("p", "art-note", { text: "This browser can't keep pictures." })); return; }
        if (dead || !box.isConnected) return;
        if (!all.length) grid.append(el("p", "art-note", { text: "Nothing yet. Paint something!" }));
        all.forEach((rec, i) => {
            const when = new Date(rec.updated).toLocaleDateString(undefined, { month: "short", day: "numeric" }), name = "Picture " + (all.length - i) + ", " + when;
            grid.append(el("div", "art-thumb" + (rec.id === id ? " art-on" : ""), null,
                el("button", "art-open", { type: "button", "aria-label": "Open " + name, onclick: async () => { if (rec.id !== id) { busy = true; try { await load(rec); } catch (e) { say("That picture wouldn't open."); } busy = false; } closePop(); } }, el("img", null, { src: rec.thumb, alt: "" }), el("span", null, { text: rec.id === id ? "Open now" : when })),
                el("button", "art-small art-del", { type: "button", "aria-label": "Delete " + name, text: "Delete", onclick: async () => {
                    if (!await ask("Delete this picture for good?", "Delete")) return;
                    if (rec.id === id) { clearTimeout(saveT); has = false; } await saving; await Store.remove(rec.id).catch(() => {}); if (rec.id === id) blank(); repop("gallery", galleryPop);
                } })));
        });
    }
    let asking = null;
    function ask(text, yes) {
        return new Promise((done) => {
            const back = root.querySelector(":focus");
            const finishAsk = (v) => { asking = null; m.remove(); if (back && back.isConnected) back.focus(); done(v); };
            const no = el("button", "art-btn", { type: "button", text: "Cancel", onclick: () => finishAsk(false) });
            const m = el("div", "art-modal", null, el("div", "art-ask", { role: "alertdialog", "aria-label": text }, el("p", null, { text }), el("div", "art-askrow", null, no, el("button", "art-btn art-go", { type: "button", text: yes, onclick: () => finishAsk(true) }))));
            asking = () => finishAsk(false); root.append(m); no.focus();
        });
    }
    async function newPicture() {
        closePop(); if (!has) { blank(); return; }
        await save();
        if (!await ask(stored ? "Start a new picture? This one stays in your Gallery." : "This picture isn't saved. Start a new one anyway?", "New picture") || dead) return;
        blank();
    }
    async function download() {
        closePop();
        const blob = await blobOf(doc.picture(doc.W, st.keepTrace)); if (!blob || dead) return;
        const url = URL.createObjectURL(blob), a = el("a", null, { href: url, download: "my-painting.png" }); root.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000); say("Saved to your downloads.");
    }
    function done() { closePop(); finish(); save(); if (o.close) o.close(); }
    const undo = () => { finish(); if (doc.undo()) changed(); }, redo = () => { finish(); if (doc.redo()) changed(); };
    const undoB = btn("art-btn", "Undo", "undo", undo), redoB = btn("art-btn", "Redo", "redo", redo);
    const popper = (name, label, icon, fill) => { const b = btn("art-btn", label, icon, () => pop(name, b, fill)); b.setAttribute("aria-expanded", "false"); b.dataset.pop = name; return b; };
    const helpB = popper("helpers", "Helpers", "helpers", helpersPop), viewB = popper("view", "View", "view", viewPop);
    viewB.hidden = !o.view;
    const big = (yes) => { closePop(); root.classList.toggle("art-full", yes); layout(true); };
    const fullB = btn("art-btn art-wide", "Big canvas", "full", () => big(true));
    top.append(btn("art-btn art-done", "Done", "done", done), undoB, redoB,
        el("div", "art-title", null, el("b", null, { text: "Art Studio" }), el("span", null, { text: o.nm ? o.nm + "'s painting" : "Your painting" })),
        helpB, popper("paper", "Paper", "paper", paperPop), popper("layers", "Layers", "layers", layersPop), viewB, popper("gallery", "Gallery", "gallery", galleryPop),
        btn("art-btn art-wide", "New", "plus", newPicture), btn("art-btn art-go", "Save picture", "save", download), fullB);
    const zoomPct = el("button", "art-pct", { type: "button", title: "Fit the picture", "aria-label": "Fit the picture", text: "100%", onclick: () => layout(true) });
    stage.append(el("div", "art-zoom", null, el("button", null, { type: "button", "aria-label": "Zoom out", text: "−", onclick: () => zoomTo(cam.s / 1.25) }), zoomPct, el("button", null, { type: "button", "aria-label": "Zoom in", text: "+", onclick: () => zoomTo(cam.s * 1.25) })));

    /* big canvas: only the picture, with the few buttons you can't do without down the side */
    stage.append(el("div", "art-card art-float", null, btn("art-btn", "Show the tools", "brush", () => big(false), "Tools"), btn("art-btn", "Undo", "undo", undo, false), btn("art-btn", "Redo", "redo", redo, false)));

    /* phones: the rail and the colors slide up from a bottom bar */
    const closeSheets = () => { const open = rail.classList.contains("art-up") || dock.classList.contains("art-up"); rail.classList.remove("art-up"); dock.classList.remove("art-up"); return open; };
    const sheet = (p) => { const was = p.classList.contains("art-up"); closePop(); closeSheets(); p.classList.toggle("art-up", !was); if (!was) showDot(); };
    const colorTab = el("button", "art-btn", { type: "button", "aria-label": "Color and size", onclick: () => sheet(dock) }, el("span", "art-chip"), el("span", "art-lbl", { text: "Color" }));
    bottom.append(btn("art-btn", "Brushes", "brush", () => sheet(rail)), colorTab,
        btn("art-btn", "Eraser", "erase", () => { setBrush("eraser"); closeSheets(); }, "Eraser"), btn("art-btn", "Fit", "full", () => { closeSheets(); layout(true); }));

    function refresh() {
        if (!doc) return;
        for (const b of BRUSHES) tiles[b.id].setAttribute("aria-pressed", String((st.tool === "brush" || st.tool === "shape") && st.brush === b.id));
        for (const k in toolTiles) toolTiles[k].setAttribute("aria-pressed", String(st.tool === k));
        dropBtn.setAttribute("aria-pressed", String(st.tool === "drop"));
        shapeRow.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === st.shape)));
        undoB.disabled = !doc.history.done.length; redoB.disabled = !doc.history.redone.length;
        helpB.classList.toggle("art-lit", st.mode !== "none"); viewB.classList.toggle("art-lit", st.viewMode !== "off");
        stage.dataset.tool = st.tool; colorTab.firstChild.style.background = st.color;
        sync();
    }
    let sayT = 0;
    function say(text) { toast.textContent = text; toast.classList.add("art-show"); clearTimeout(sayT); sayT = setTimeout(() => toast.classList.remove("art-show"), 3200); }

    /* ---------- keys ---------- */
    function key(e) {
        e.stopPropagation();   // the town behind must not walk while someone paints
        const t = e.target, typing = t && (t.tagName === "SELECT" || (t.tagName === "INPUT" && t.type !== "range" && t.type !== "checkbox")), mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
        if (e.key === "Escape") { e.preventDefault(); if (asking) asking(); else if (!closePop() && !closeSheets()) done(); return; }
        if (asking) { if (e.key === "Tab") { const b = [...root.querySelectorAll(".art-ask button")]; e.preventDefault(); b[(b.indexOf(document.activeElement) + 1) % b.length].focus(); } return; }
        if (busy) return;
        if (mod && k === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
        if (mod && k === "y") { e.preventDefault(); redo(); return; }
        if (mod && k === "s") { e.preventDefault(); download(); return; }
        if (mod || e.altKey || typing) return;
        if (e.key === " ") { if (!t || t === root || t === document.body) { e.preventDefault(); space = true; stage.classList.add("art-panning"); } return; }
        if (k === "b") setBrush(st.lastBrush === "eraser" ? "pencil" : st.lastBrush);
        else if (k === "e") setBrush("eraser");
        else if (k === "i") setTool("drop");
        else if (k === "[" || k === "]") { const p = posOf(st.set[st.brush].size), n = sizeAt(clamp(p + (k === "]" ? 6 : -6), 0, 100)); st.set[st.brush].size = n === st.set[st.brush].size ? clamp(n + (k === "]" ? 1 : -1), brush().min, brush().max) : n; sync(); say("Size " + st.set[st.brush].size); }
        else if (k === "+" || k === "=") zoomTo(cam.s * 1.25); else if (k === "-") zoomTo(cam.s / 1.25); else if (k === "0") layout(true);
    }
    on(window, "keydown", key, { capture: true });
    on(window, "keyup", (e) => { if (e.key === " ") { space = false; stage.classList.remove("art-panning"); } }, { capture: true });
    on(window, "blur", () => { space = false; stage.classList.remove("art-panning"); });
    on(document, "visibilitychange", () => { if (document.hidden) { finish(); save(); } });
    on(window, "pagehide", () => { finish(); save(); });
    const watch = new ResizeObserver(() => layout(false)); watch.observe(stage);

    /* ---------- start: the last picture, or a clean sheet ---------- */
    async function start() {
        const [w, h] = docSize(); doc = new Doc(view, w, h); sizeSheet(); layout(true); refresh();
        try { const last = (await Store.list(who))[0]; if (last && !dead) await load(last); } catch (e) { /* no gallery here; a clean sheet */ }
        busy = false; api.ready = true;
    }
    const api = {
        ready: false,
        end() {
            if (dead) return; finish(); save(); dead = true;
            ac.abort(); watch.disconnect(); cancelAnimationFrame(raf); clearTimeout(saveT); clearTimeout(sayT); if (asking) asking();
            root.remove(); if (link) link.remove();
        },
        /* for the bench and the speed check only: draw a line through points with one brush, finished */
        trace(brushId, pts) {
            setBrush(brushId); const b = brush(), s = st.set[b.id];
            doc.begin(b, { color: st.color, size: s.size, extra: s.extra, opacity: s.op, syms: syms() });
            pts.forEach(([x, y], i) => { doc.stroke.point(x * doc.W, y * doc.H, i * 16); if (i % 3 === 2) doc.frame(); });
            doc.end(); changed(); return doc.view;
        },
    };
    // wait for the styles so the canvas is measured at its real size
    const styled = link ? new Promise((done) => { link.addEventListener("load", done, { once: true }); link.addEventListener("error", done, { once: true }); }) : new Promise((done) => requestAnimationFrame(done));
    styled.then(() => { if (dead) return; root.style.visibility = ""; root.focus({ preventScroll: true }); start(); });
    return api;
}
