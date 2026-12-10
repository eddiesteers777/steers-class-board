/* ==========================================
   Focal — the student work pad, as its own module.
   A copy of the Vault Raid pad in js/play.js (same look, same math tools), so the live
   notes student page (follow.html) can use it without touching the game page.
   createStudentPad() returns { mount(host), image(), clear(), dirty(), sent(), sentAt(), has(), shown(), ink(), work(), mark(n) }.
   Dec 5: the pad also keeps a log of every line, undo and clear with its time (work(), see js/padWork.js), so the
   teacher can replay a student's work on an assignment. mark(n) notes an answer checked at that moment.
========================================== */
import { createMathPad } from "./mathPad.js?v=2";
import { wbIcon } from "./wbIcons.js?v=1";
import { drawInk } from "./inkSmooth.js?v=1";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export function createStudentPad() {
/* ---------- the work pad ----------
   The same canvas-first whiteboard as the board: paper across most of the screen, a floating
   tool rail, and the math tools (js/mathPad.js) on a layer under the ink. */
  return (() => {
    const W = 1000, PENS = { ink: ["#14213D", "Navy"], blue: ["#1552D6", "Blue"], red: ["#C62828", "Red"], green: ["#1B7F3B", "Green"] }, SIZES = [3, 6, 11];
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
    const at = (e) => { const r = canvas.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * W / r.width), Math.round((e.clientY - r.top) * H / r.height)]; };
    const snap = () => { hist.push(JSON.stringify({ strokes, items: mp ? mp.items() : items })); if (hist.length > 60) hist.shift(); };
    const saved = () => { if (mp) items = mp.items(); dirty = true; };
    function undo() { const last = hist.pop(); if (!last) return; log.push({ u: 1, t: tick() }); const d = JSON.parse(last); strokes = d.strokes || []; items = d.items || []; if (mp) mp.setItems(items); dirty = true; paint(); }
    /** The paper's shape follows the screen: the width is always 1000, the height follows. */
    function fit() {
        if (!host || !host.isConnected) return; const r = host.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
        const h = Math.max(200, Math.round(W * r.height / r.width)); if (h !== H || canvas.height !== h) { H = h; canvas.height = H; paint(); }
        if (mp) mp.resize();
    }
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
            clearArm = 0; snap(); log.push({ x: 1, t: tick() }); strokes = []; items = []; if (mp) mp.clear(); dirty = true; paint(); retool();
        }, armed ? "armed" : "");
        return t;
    }
    function retool() { const old = host && host.querySelector("#padrail"); if (old) old.replaceWith(rail()); }
    function mount(h) {
        host = h; canvas = el("canvas", "padcv"); canvas.width = W; canvas.height = H; canvas.setAttribute("aria-label", "Work pad. Draw your work here."); ctx = canvas.getContext("2d");
        host.append(canvas);
        canvas.onpointerdown = (e) => {
            if (e.button) return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
            if (mp) mp.closeMenu(); snap(); tick();
            cur = tool === "eraser" ? { e: 1, c: "#000", w: [18, 32, 56][size], p: [at(e)] } : tool === "hi" ? { h: 1, c: "#F2B33D", w: [14, 22, 34][size], p: [at(e)] } : { c: PENS[pen][0], w: SIZES[size], p: [at(e)] };
            strokes.push(cur); paint();
        };
        canvas.onpointermove = (e) => { if (!cur) return; e.preventDefault(); const p = at(e), l = cur.p[cur.p.length - 1]; if (Math.abs(p[0] - l[0]) + Math.abs(p[1] - l[1]) > 2) { cur.p.push(p); paint(); } };
        canvas.onpointerup = canvas.onpointercancel = () => { if (cur) { log.push({ s: JSON.parse(JSON.stringify(cur)), t: tick() }); cur = null; dirty = true; paint(); } };
        mp = createMathPad(host, canvas, { change: snap, commit: saved, onMode: () => retool() });
        mp.setItems(items); host.append(rail());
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
        clear() { strokes = []; items = []; hist = []; dirty = false; log = []; t0 = 0; if (mp) mp.clear(); paint(); },
        work: () => log.slice(), mark(n) { if (log.length) log.push({ a: n, t: tick() }); },
        /** Put back saved work (the log and the lines it leaves), e.g. coming back to a test question. */
        load(ops, lines) { log = (ops || []).slice(); strokes = (lines || []).map((x) => JSON.parse(JSON.stringify(x))); hist = []; items = []; if (mp) mp.clear(); t0 = log.length ? Date.now() - log[log.length - 1].t : 0; dirty = false; paint(); },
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
