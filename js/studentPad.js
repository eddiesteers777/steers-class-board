/* ==========================================
   Focal — the student work pad, as its own module.
   A copy of the Vault Raid pad in js/play.js (same look, same math tools), so the live
   notes student page (follow.html) can use it without touching the game page.
   createStudentPad() returns { mount(host), image(), clear(), dirty(), sent(), sentAt(), has(), shown(), ink(), work(), mark(n) }.
   Dec 5: the pad also keeps a log of every line, undo and clear with its time (work(), see js/padWork.js), so the
   teacher can replay a student's work on an assignment. mark(n) notes an answer checked at that moment.
   Dec 11 (Eddie: "allow students more whiteboard space ... zoom out and more area appears or drag over"):
   createStudentPad({ grow: true }) gives a paper twice as wide as the screen and up to 2400 tall. At 100% it looks and
   saves exactly like the old pad (1000 units across the screen). Students zoom out (to 50%) to see more paper and move
   around it: two fingers on a touch screen, the mouse wheel or a trackpad (Ctrl + wheel or a pinch zooms), the middle
   mouse button, or the Move the page tool on the pen bar. Without grow (Live notes) nothing changes.
   Dec 11 (a student's corrections lost her work when she left and came back): createStudentPad({ change }) calls change()
   after every line, undo, clear and math tool change, so the page can keep the work as it goes. items() and setItems()
   give and put back the math tools (number lines, graphs, typed math), which the work log doesn't hold.
========================================== */
import { createMathPad } from "./mathPad.js?v=3";
import { wbIcon } from "./wbIcons.js?v=1";
import { drawInk } from "./inkSmooth.js?v=1";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/* icons for the zoom and move-the-page buttons (the rest come from js/wbIcons.js) */
const ZI = {
    hand: '<path d="M8 13V6.5a1.5 1.5 0 013 0V12"/><path d="M11 11.5V4.5a1.5 1.5 0 013 0v7"/><path d="M14 11.5V6a1.5 1.5 0 013 0v7"/><path d="M17 9.5a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1.2a6 6 0 01-4.6-2.2L4.6 14.4a1.6 1.6 0 012.3-2.2L8 13.3"/>',
    zin: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.8-4.8M7.5 10.5h6M10.5 7.5v6"/>',
    zout: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.8-4.8M7.5 10.5h6"/>',
};
const zIcon = (n) => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' + ZI[n] + "</svg>";

export function createStudentPad(opts) {
    const GROW = !!(opts && opts.grow), onChange = (opts && typeof opts.change === "function") ? opts.change : null;
    const changed = () => { if (onChange) try { onChange(); } catch (e) { /* the page's own trouble */ } };
/* ---------- the work pad ----------
   The same canvas-first whiteboard as the board: paper across most of the screen, a floating
   tool rail, and the math tools (js/mathPad.js) on a layer under the ink. */
  return (() => {
    let W = GROW ? 2000 : 1000; const PENS = { ink: ["#14213D", "Navy"], blue: ["#1552D6", "Blue"], red: ["#C62828", "Red"], green: ["#1B7F3B", "Green"] }, SIZES = [3, 6, 11];
    let H = 600, strokes = [], items = [], hist = [], host = null, canvas = null, ctx = null, mp = null, cur = null, ro = null;
    let tool = "pen", pen = "ink", size = 1, dirty = false, sentAt = 0, log = [], t0 = 0;
    const tick = () => { if (!t0) t0 = Date.now(); return Date.now() - t0; };
    function paint() {
        if (!ctx) return; ctx.clearRect(0, 0, W, H); ctx.lineCap = ctx.lineJoin = "round";
        strokes.forEach((s) => {
            ctx.globalCompositeOperation = s.e ? "destination-out" : "source-over"; ctx.globalAlpha = s.h ? 0.35 : 1;
            drawInk(ctx, { pts: s.p, w: s.w, kind: s.e ? "eraser" : s.h ? "hi" : "pen", done: s !== cur, color: s.c, key: s, sig: W + "x" + H + "|" + s.p.length });   // Dec 8: smooth ink (js/inkSmooth.js)
        });
        ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    }
    /* ---- Dec 11: a bigger paper that zooms and pans (grow only) ----
       z: zoom (1 = 100%, 1000 units across the board), ox/oy: how far the view has moved, in screen pixels. */
    const ZMAX = 2, GRID = 40;
    let stage = null, z = 1, ox = 0, oy = 0, kk = 0, zmin = 0.5, pan = null, pinch = null, barT = 0, wantHome = false;
    const touches = new Map();
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    /** Lay the stage out for the current zoom and position (screen pixels per unit: k). */
    function view(keep, quiet) {
        if (!GROW || !stage || !host || !host.isConnected) return; const r = host.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
        const k0 = r.width / 1000; zmin = Math.max(1000 / W, r.height / (H * k0));
        const wx = kk ? ox / kk : 0, wy = kk ? oy / kk : 0;
        z = clamp(z, zmin, ZMAX); const k = k0 * z; if (keep && kk) { ox = wx * k; oy = wy * k; }
        const sw = W * k, sh = H * k; ox = clamp(ox, 0, Math.max(0, sw - r.width)); oy = clamp(oy, 0, Math.max(0, sh - r.height)); kk = k;
        stage.style.width = sw + "px"; stage.style.height = sh + "px"; stage.style.transform = "translate(" + (-ox) + "px," + (-oy) + "px)";
        stage.style.backgroundSize = GRID * k + "px " + GRID * k + "px";
        label(); if (!quiet) bars(r, sw, sh);
    }
    /** The zoom buttons on the pen bar: the percent, and no zooming past the ends. */
    function label() {
        if (!GROW || !host) return;
        const pct = host.querySelector(".pbpct"); if (pct) { pct.textContent = Math.round(z * 100) + "%"; const one = Math.abs(z - 1) < 0.01; pct.title = one ? "See more of the page" : "Back to 100%"; pct.setAttribute("aria-label", "Zoom " + Math.round(z * 100) + "%. " + pct.title); }
        const zi = host.querySelector(".pbzin"), zo = host.querySelector(".pbzout");
        if (zi) zi.disabled = z >= ZMAX - 0.001; if (zo) zo.disabled = z <= zmin + 0.001;
    }
    /** Thin bars on the bottom and right edges show where the view is on the whole page; they fade when it stops moving. */
    function bars(r, sw, sh) {
        const bx = host.querySelector(".pgbar.x"), by = host.querySelector(".pgbar.y"); if (!bx || !by) return;
        const show = (b, on, at, len) => { b.hidden = !on; if (on) { b.style.setProperty("--at", at * 100 + "%"); b.style.setProperty("--len", len * 100 + "%"); } };
        show(bx, sw > r.width + 1, ox / sw, r.width / sw); show(by, sh > r.height + 1, oy / sh, r.height / sh);
        host.classList.add("pgmoving"); clearTimeout(barT); barT = setTimeout(() => host && host.classList.remove("pgmoving"), 1200);
    }
    /** Zoom to nz keeping the paper under (cx, cy) (screen pixels from the board's corner) where it is. */
    function zoomAt(nz, cx, cy) {
        if (!host) return; const r = host.getBoundingClientRect(), k0 = r.width / 1000; if (!kk) kk = k0 * z;
        const px = (ox + cx) / kk, py = (oy + cy) / kk; z = clamp(nz, zmin, ZMAX); const k = k0 * z;
        ox = px * k - cx; oy = py * k - cy; view();
    }
    const zoomMid = (nz) => { if (!host) return; const r = host.getBoundingClientRect(); zoomAt(nz, r.width / 2, r.height / 2); };
    /** Back to the top-left at 100%, or, when the pad already has work out of that view, to where the work starts. */
    function home() { if (tool === "hand") tool = "pen"; z = 1; ox = 0; oy = 0; kk = 0; wantHome = GROW; if (GROW && host && host.isConnected) fit(); }
    function homeNow(r) {
        wantHome = false; const pts = strokes.filter((x) => !x.e).flatMap((x) => x.p); if (!pts.length) return;
        const k = r.width / 1000; let x0 = Infinity, y0 = Infinity; pts.forEach((p) => { if (p[0] < x0) x0 = p[0]; if (p[1] < y0) y0 = p[1]; });
        if (x0 * k > r.width - 40 || y0 * k > r.height - 40) { ox = Math.max(0, (x0 - 40) * k); oy = Math.max(0, (y0 - 40) * k); }
    }
    /** Pull a line that has only just started off the pad (a second finger means the student is moving the page). */
    function cancelStroke() { if (!cur) return; const i = strokes.lastIndexOf(cur); if (i >= 0) strokes.splice(i, 1); cur = null; hist.pop(); paint(); }
    const inStage = (e) => !!(stage && e.target && stage.contains(e.target));
    const rel = (e) => { const r = host.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    function pinchStart() {
        const [a, b] = [...touches.values()];
        pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2, ox, oy, k: kk };
    }
    function pinchMove() {
        const [a, b] = [...touches.values()], r = host.getBoundingClientRect(), k0 = r.width / 1000;
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, px = (pinch.ox + pinch.mx) / pinch.k, py = (pinch.oy + pinch.my) / pinch.k;
        z = clamp(pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d, zmin, ZMAX); const k = k0 * z;
        ox = px * k - mx; oy = py * k - my; view();
    }
    // capture phase on the board, so a page move never reaches the pen or the math tools
    function gDown(e) {
        if (!inStage(e)) return;
        if (e.pointerType === "touch") {
            touches.set(e.pointerId, rel(e));
            if (touches.size === 2) { cancelStroke(); pan = null; if (!kk) view(); pinchStart(); e.stopPropagation(); e.preventDefault(); return; }
            if (touches.size > 2) { e.stopPropagation(); e.preventDefault(); return; }
        }
        if (e.button === 1 || (!e.button && tool === "hand" && !(mp && mp.on))) {
            e.stopPropagation(); e.preventDefault(); if (!kk) view();
            pan = { id: e.pointerId, x: e.clientX, y: e.clientY, ox, oy }; host.classList.add("pgdrag");
            try { e.target.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
        }
    }
    function gMove(e) {
        if (pinch && touches.has(e.pointerId)) { touches.set(e.pointerId, rel(e)); pinchMove(); e.stopPropagation(); e.preventDefault(); return; }
        if (touches.has(e.pointerId)) touches.set(e.pointerId, rel(e));
        if (pan && e.pointerId === pan.id) { ox = pan.ox - (e.clientX - pan.x); oy = pan.oy - (e.clientY - pan.y); view(); e.stopPropagation(); e.preventDefault(); }
    }
    function gUp(e) {
        const was = touches.delete(e.pointerId);
        if (pinch && was) { if (touches.size < 2) pinch = null; return; }   // the pen has no line here; the math tools finish their drag
        if (pan && e.pointerId === pan.id) { pan = null; host.classList.remove("pgdrag"); e.stopPropagation(); }
    }
    function gWheel(e) {
        if (!inStage(e)) return; e.preventDefault(); if (!kk) view();
        const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1; let dx = e.deltaX * unit, dy = e.deltaY * unit;
        if (e.ctrlKey || e.metaKey) { const [cx, cy] = rel(e); zoomAt(z * Math.exp(-clamp(dy, -60, 60) * 0.006), cx, cy); return; }
        if (e.shiftKey && !dx) { dx = dy; dy = 0; }
        ox += dx; oy += dy; view();
    }
    const at = (e) => { const r = canvas.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * W / r.width), Math.round((e.clientY - r.top) * H / r.height)]; };
    const snap = () => { hist.push(JSON.stringify({ strokes, items: mp ? mp.items() : items })); if (hist.length > 60) hist.shift(); };
    const saved = () => { if (mp) items = mp.items(); dirty = true; changed(); };
    function undo() { const last = hist.pop(); if (!last) return; log.push({ u: 1, t: tick() }); const d = JSON.parse(last); strokes = d.strokes || []; items = d.items || []; if (mp) mp.setItems(items); dirty = true; paint(); changed(); }
    /** The paper's shape follows the screen: the width is always 1000, the height follows.
        Grow: the paper is 2000 wide and three screens tall (at most 2400, never less than the work on it); it only grows. */
    function fit() {
        if (!host || !host.isConnected) return; const r = host.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
        if (GROW) {
            const hv = Math.round(1000 * r.height / r.width), h = Math.max(H, hv + 1, Math.min(2400, Math.max(1600, hv * 3)), lowest());
            if (h !== H || canvas.height !== h) { H = h; canvas.height = H; paint(); }
            if (mp) mp.resize(); if (wantHome) homeNow(r); view(true, true); placeZoom(r); return;
        }
        const h = Math.max(200, Math.round(W * r.height / r.width)); if (h !== H || canvas.height !== h) { H = h; canvas.height = H; paint(); }
        if (mp) mp.resize();
    }
    /** How far down the work goes (so a paper never cuts saved work off). */
    function lowest() { let m = 0; strokes.forEach((x) => x.p.forEach((p) => { if (p[1] > m) m = p[1]; })); return m ? Math.ceil(m + 200) : 0; }
    /* Dec 5 (Eddie): the same glass pen bar as Spotlight on the board (css/padbar.css), floating at the bottom of the paper:
       tools | ink colors | three line sizes | math tool, undo, clear (tap twice). */
    let clearArm = 0;
    function rail() {
        const t = el("div", "padbar"); t.id = "padrail"; t.setAttribute("role", "toolbar"); t.setAttribute("aria-label", "Work pad tools");
        const moving = !!(mp && mp.on);
        const b = (name, label, on, fn, cls) => { const x = el("button", "pbt" + (cls ? " " + cls : "")); x.type = "button"; x.innerHTML = wbIcon(name); x.title = label; x.setAttribute("aria-label", label); if (on != null) x.setAttribute("aria-pressed", String(on)); x.onclick = fn; t.append(x); return x; };
        const sep = () => t.append(el("i", "pbsep"));
        const pick = (k) => () => { tool = k; if (mp) mp.setOn(false); retool(); };
        b("pen", "Pen", !moving && tool === "pen", pick("pen"));
        b("hi", "Highlighter", !moving && tool === "hi", pick("hi"));
        b("eraser", "Eraser", !moving && tool === "eraser", pick("eraser"));
        if (GROW) { const hb = b("hand", "Move the page", !moving && tool === "hand", pick("hand")); hb.innerHTML = zIcon("hand"); }
        b("move", "Move the math tools", moving, () => { if (mp) mp.setOn(!mp.on); retool(); });
        sep();
        Object.keys(PENS).forEach((k) => { const x = el("button", "pbink"); x.type = "button"; x.style.setProperty("--ink", PENS[k][0]); x.title = PENS[k][1] + " pen"; x.setAttribute("aria-label", x.title); x.setAttribute("aria-pressed", String(pen === k && tool === "pen" && !moving)); x.onclick = () => { pen = k; tool = "pen"; if (mp) mp.setOn(false); retool(); }; t.append(x); });
        sep();
        const sizes = el("div", "pbsizes"); sizes.setAttribute("role", "group"); sizes.setAttribute("aria-label", "Line size");
        ["Thin", "Medium", "Thick"].forEach((l, i) => { const x = el("button", "pbsize"); x.type = "button"; x.dataset.s = String(i); x.append(el("i")); x.title = l + " line"; x.setAttribute("aria-label", x.title); x.setAttribute("aria-pressed", String(size === i)); x.onclick = () => { size = i; retool(); }; sizes.append(x); });
        t.append(sizes);
        sep();
        b("math", "Add a math tool", null, () => { if (mp) mp.openMenu(); }, "amber");
        b("undo", "Undo", null, undo);
        const armed = Date.now() - clearArm < 3000;
        b("trash", armed ? "Tap again to clear the pad" : "Clear the pad", null, () => {
            if (!strokes.length && !(mp && mp.items().length)) return;
            if (Date.now() - clearArm >= 3000) { clearArm = Date.now(); retool(); setTimeout(retool, 3100); return; }
            clearArm = 0; snap(); log.push({ x: 1, t: tick() }); strokes = []; items = []; if (mp) mp.clear(); dirty = true; paint(); retool(); changed();
        }, armed ? "armed" : "");
        return t;
    }
    /** The zoom buttons, a small glass column on the board's right edge (like a map): zoom in, the percent, zoom out.
        The percent goes to the whole width of the page, or back to 100%. */
    /** Keep the zoom buttons off the pen bar: centred in the room above the bar, and hidden when the board is too short for both (two fingers still zoom). */
    function placeZoom(r) {
        const zb = host && host.querySelector(".padzoom"), bar = host && host.querySelector("#padrail"); if (!zb) return;
        r = r || host.getBoundingClientRect(); if (r.height < 2) return; let free = r.height;
        if (bar) { const b = bar.getBoundingClientRect(); if (b.height && b.right > r.right - 70) free = b.top - r.top; }
        const off = free < 136; zb.classList.toggle("pzoff", off); zb.style.top = off ? "" : Math.round(Math.min(r.height, free) / 2) + "px";
    }
    function zoomBox() {
        const t = el("div", "padzoom"); t.setAttribute("role", "group"); t.setAttribute("aria-label", "Zoom");
        const zb = (cls, icon, label, fn) => { const x = el("button", "pbt " + cls); x.type = "button"; x.innerHTML = zIcon(icon); x.title = label; x.setAttribute("aria-label", label); x.onclick = fn; t.append(x); return x; };
        zb("pbzin", "zin", "Zoom in", () => zoomMid(z * 1.25));
        const pct = el("button", "pbt pbpct", Math.round(z * 100) + "%"); pct.type = "button";
        pct.onclick = () => zoomMid(Math.abs(z - 1) < 0.01 ? zmin : 1); t.append(pct);
        zb("pbzout", "zout", "Zoom out to see more of the page", () => zoomMid(z / 1.25));
        return t;
    }
    function retool() { const old = host && host.querySelector("#padrail"); if (old) old.replaceWith(rail()); if (host) host.classList.toggle("pghand", GROW && tool === "hand" && !(mp && mp.on)); label(); }
    function mount(h) {
        host = h; canvas = el("canvas", "padcv"); canvas.width = W; canvas.height = H; canvas.setAttribute("aria-label", "Work pad. Draw your work here."); ctx = canvas.getContext("2d");
        if (GROW) {
            // the paper (grid, math tools, ink) sits on a stage that moves and scales inside the board; the pen bar stays put
            stage = el("div", "padstage"); stage.append(canvas); host.append(stage); host.classList.add("pgrow");
            const bx = el("i", "pgbar x"), by = el("i", "pgbar y"); bx.hidden = by.hidden = true; host.append(bx, by);
            host.addEventListener("pointerdown", gDown, true); host.addEventListener("pointermove", gMove, true);
            host.addEventListener("pointerup", gUp, true); host.addEventListener("pointercancel", gUp, true);
            host.addEventListener("wheel", gWheel, { passive: false }); touches.clear(); pan = pinch = null;
        } else host.append(canvas);
        canvas.onpointerdown = (e) => {
            if (e.button) return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
            if (mp) mp.closeMenu(); snap(); tick();
            cur = tool === "eraser" ? { e: 1, c: "#000", w: [18, 32, 56][size], p: [at(e)] } : tool === "hi" ? { h: 1, c: "#F2B33D", w: [14, 22, 34][size], p: [at(e)] } : { c: PENS[pen][0], w: SIZES[size], p: [at(e)] };
            strokes.push(cur); paint();
        };
        canvas.onpointermove = (e) => { if (!cur) return; e.preventDefault(); const p = at(e), l = cur.p[cur.p.length - 1]; if (Math.abs(p[0] - l[0]) + Math.abs(p[1] - l[1]) > 2) { cur.p.push(p); paint(); } };
        canvas.onpointerup = canvas.onpointercancel = () => { if (cur) { log.push({ s: JSON.parse(JSON.stringify(cur)), t: tick() }); cur = null; dirty = true; paint(); changed(); } };
        mp = createMathPad(host, canvas, GROW ? { change: snap, commit: saved, onMode: () => retool(), unit: () => [1000, 1000],
            at: () => { const r = host.getBoundingClientRect(), k = kk || r.width / 1000 || 1; return { x: Math.round((ox + r.width / 2) / k) / 1000, y: Math.round((oy + r.height / 2) / k) / 1000 }; } }
            : { change: snap, commit: saved, onMode: () => retool() });
        mp.setItems(items); host.append(rail()); if (GROW) { host.append(zoomBox()); host.classList.toggle("pghand", tool === "hand"); label(); placeZoom(); }
        if (ro) ro.disconnect();
        if (window.ResizeObserver) { ro = new ResizeObserver(() => fit()); ro.observe(host); }
        requestAnimationFrame(fit); paint();
    }
    /** A picture of the work for the teacher: the math tools under the ink, on white. */
    function image() {
        if (!strokes.length && !(mp ? mp.items() : items).length) return "";
        const c = document.createElement("canvas"); c.width = 640; c.height = Math.round(640 * H / W); const x = c.getContext("2d");
        x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
        if (mp && mp.el.width) x.drawImage(mp.el, 0, 0, c.width, c.height);
        x.drawImage(canvas, 0, 0, c.width, c.height);
        let url = c.toDataURL("image/png"); if (url.length > 380000) url = c.toDataURL("image/jpeg", 0.7);
        return url.length > 395000 ? c.toDataURL("image/jpeg", 0.45) : url;
    }
    return {
        mount, image,
        clear() { strokes = []; items = []; hist = []; dirty = false; log = []; t0 = 0; if (mp) mp.clear(); paint(); home(); },
        work: () => log.slice(), mark(n) { if (log.length) log.push({ a: n, t: tick() }); },
        /** Put back saved work (the log and the lines it leaves), e.g. coming back to a test question. */
        load(ops, lines) { log = (ops || []).slice(); strokes = (lines || []).map((x) => JSON.parse(JSON.stringify(x))); hist = []; items = []; if (mp) mp.clear(); t0 = log.length ? Date.now() - log[log.length - 1].t : 0; dirty = false; if (GROW && canvas && lowest() > H) { H = lowest(); canvas.height = H; if (mp) mp.resize(); } paint(); home(); },
        /** Dec 11: the math tools on the pad now, and putting them back (coming back to a problem). */
        items: () => JSON.parse(JSON.stringify(mp ? mp.items() : items)),
        setItems(list) { items = Array.isArray(list) ? JSON.parse(JSON.stringify(list)) : []; if (mp) { mp.setItems(items); items = mp.items(); } },
        dirty: () => dirty, sent() { dirty = false; sentAt = Date.now(); }, sentAt: () => sentAt, has: () => strokes.length > 0,
        /** Real work on the pad: pen strokes (not eraser) adding up to more than a quick tap, or math typed in a text box. */
        shown() {
            let len = 0;
            strokes.forEach((s) => { if (s.e) return; for (let i = 1; i < s.p.length; i++) len += Math.hypot(s.p[i][0] - s.p[i - 1][0], s.p[i][1] - s.p[i - 1][1]); });
            return len >= 60 || (mp ? mp.items() : items).some((it) => it.k === "text" && String(it.txt || "").replace(/\s/g, "").length >= 2);
        },
        /** Dec 10 (#15): what's on the pad for the real-work check: pen lines' points (not eraser or highlighter) and typed text. */
        ink() {
            return {
                strokes: strokes.filter((s) => !s.e && !s.h && Array.isArray(s.p)).map((s) => s.p),
                texts: (mp ? mp.items() : items).filter((it) => it.k === "text").map((it) => String(it.txt || "")),
            };
        }
    };
})();
}
