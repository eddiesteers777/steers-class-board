/* Number line zoom (Math tools, "nlz"): the panel. The model is js/nlzCore.js; the state is S.tools.mt.nlz.
   Dec 15 (Eddie, the second panel of the MapTap plan, after Plane explorer): one number line zoomed like a map.
   Tap the line and a lettered pin drops on the nearest small tick; tap pins to pick one or two; tap a landmark's name
   (√30, π, 5/8…) to see it squeezed between ticks, then Zoom in ×10 and the squeeze gets one line closer.
   The view glides when it zooms or moves. A tap (on the line or a landmark), a zoom or a move shows at once and is saved
   (one small change to the shared board state) once they stop for 0.7 s, like Plane explorer, so the board and the
   Remote then show the same line. Every other button saves at once, taking any waiting change with it; a change is
   never left waiting after a save (the save coming back would carry the state from before it).
   Keyboard: Tab to the line, ← → move a ring one small tick (Shift: one labelled step), Enter or Space taps there.
   Nothing about a student is saved: Find it keeps only a class count on the board.
   Phase 3 of the plan (Dec 16): Plane explorer's "Zoom into the x-axis" turns the plane into this line in the same spot.
   The line glides in from the plane's −10 to 10 (on every screen, once), with the plane's pins at their x and the distance
   it showed as an amber landmark ("AB = √34"), already squeezed. "Back to the plane" glides back out and turns it into
   the plane again.
   Phase 4 (Dec 16, the class map): a point check-in opens a blank copy on each Chromebook (state bl, js/classMapCore.js):
   the board's own window, no landmarks, no zoom. A tap places one amber point on the nearest small tick with no label
   and no number anywhere; a tap elsewhere moves it. Each tap tells the student page where it is (api.use), and the
   page's Send my point sends it. Everything else on the panel is hidden there. */

const W = 360, H = 172, X0 = 20, X1 = 340, LY = 116, QUIET = 700, GLIDE = 420, NEAR = 8, HAND_MS = 8000;
const ROWS = [13, 27, 41, 55];            // the landmarks' names, in up to four rows above the line
const PIN_ROWS = [LY - 13, LY - 27];      // the pins' labels
const BR = 74;                            // the distance brackets
const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** ctx: { shell, h, btn, st, save, s, txt, svgPt, clear } from js/manipPanels.js */
export function makeNlz(k, ctx, P) {
    const { h, btn, s, txt, clear } = ctx;
    const st = () => ctx.st(k), save = ctx.save;
    const p = ctx.shell(k);

    /* ---- the line ---- */
    const svg = s("svg", { viewBox: "0 0 " + W + " " + H, class: "mt-svg nz-svg", role: "application", tabindex: "0", "aria-label": "Number line. Tap to drop a pin, or use the arrow keys and Enter." });
    const clip = s("clipPath", { id: "mtNzClip" }, s("defs", null, svg));
    s("rect", { x: X0 - 6, y: 0, width: X1 - X0 + 12, height: H }, clip);
    const back = s("g", { "clip-path": "url(#mtNzClip)" }, svg);   // shading, brackets, ticks
    const marks = s("g", null, svg);                                  // pins, names, labels
    let saveT = 0, cur = null;
    const flush = () => { if (saveT) { clearTimeout(saveT); saveT = 0; save(); } };
    const saveNow = () => { clearTimeout(saveT); saveT = 0; save(); };
    const later = () => { clearTimeout(saveT); saveT = setTimeout(() => { saveT = 0; save(); }, QUIET); };
    let win = null;   // the view as drawn: { A, B } (part-way through a glide while it moves)
    let hits = [];    // where each landmark's name and leader line are drawn, to find a tap on one by where it lands
    const toX = (v, w = win) => X0 + (v - w.A) / (w.B - w.A) * (X1 - X0);
    const fromX = (x, w = win) => w.A + (x - X0) / (X1 - X0) * (w.B - w.A);
    function tapAt(v) {
        const V = st(), r = P.nzTap(V, v);
        if (V.bl) { cur = v; const a = ctx.api(); if (a && a.use) a.use(P.qText(V.a)); p.say(""); draw(V); later(); return; }   // the blank copy: the student page sends it
        if (!r) { p.say("Tap Next number to get a number to find.", "amber"); return; }
        p.say(r === "full" ? "The line holds 8 pins. Remove a pin to drop a new one." : "", r === "full" ? "amber" : "");
        cur = v; draw(V); later();
    }
    svg.addEventListener("click", (e) => {
        const V = st(), q = ctx.svgPt(svg, e);
        const lm = V.m === "map" && hits.find((b) => q.x >= b.x0 && q.x <= b.x1 && q.y >= b.y0 && q.y <= b.y1);
        if (lm) { if (P.nzTapLand(V, lm.id)) { p.say(""); draw(V); later(); } return; }   // saved with any taps waiting, never in between
        if (q.x < X0 - 8 || q.x > X1 + 8) return;
        const w = P.view(V);
        if (V.m === "map") {   // a tap right on a pin is that pin
            const on = V.pins.filter((pin) => pin.v >= w.A && pin.v <= w.B).map((pin) => [pin, Math.abs(toX(pin.v, w) - q.x)]).filter((u) => u[1] <= NEAR).sort((a, b) => a[1] - b[1])[0];
            if (on) { tapAt(on[0].v); return; }
        }
        tapAt(P.snapTap(V, fromX(q.x, w)));
    });
    function onKey(e) {
        const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], V = st();
        if (!d && e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault(); e.stopPropagation();   // the board's own arrow / Space keys change slides: not while on the line
        const w = P.view(V);
        if (cur === null || cur < w.A || cur > w.B) cur = V.m === "map" && V.last !== null && V.last >= w.A && V.last <= w.B ? V.last : P.snapTap(V, (w.A + w.B) / 2);
        if (d) { cur = Math.min(w.B, Math.max(w.A, cur + d * (e.shiftKey ? w.U : w.m))); draw(V); return; }
        tapAt(cur);
    }
    svg.addEventListener("keydown", onKey);
    // The board re-attaches a panel when its header chip changes, and the browser drops focus when that happens.
    let kbd = false;
    const refocus = () => setTimeout(() => { if (kbd && svg.isConnected && (!document.activeElement || document.activeElement === document.body)) { svg.focus({ preventScroll: true }); draw(st()); } }, 0);
    svg.addEventListener("keydown", () => { kbd = true; }, true);
    svg.addEventListener("pointerdown", () => { kbd = false; });
    document.addEventListener("focusin", (e) => { if (e.target !== svg) kbd = false; });
    document.addEventListener("keydown", (e) => {
        if (e.target !== svg && kbd && svg.isConnected && (!document.activeElement || document.activeElement === document.body)) { svg.focus({ preventScroll: true }); onKey(e); }
    }, true);
    svg.addEventListener("blur", () => { draw(st()); refocus(); });

    /* ---- the controls under the line ---- */
    const viewRow = h("div", "mt-row nz-view");
    /* zooms and moves are saved like taps: once the clicks stop (and with any taps waiting) */
    const move = (fn) => { const V = st(); if (fn(V)) { p.say(""); draw(V); later(); } };
    const bLeft = btn("◀", "", () => move((V) => P.nzPan(V, -1)), "Move left");
    const bOut = btn("Zoom out", "", () => move((V) => P.nzZoom(V, -1)), "Zoom out ×10");
    const bIn = btn("Zoom in ×10", "mt-go", () => move((V) => P.nzZoom(V, 1)), "Zoom in ×10");
    const bRight = btn("▶", "", () => move((V) => P.nzPan(V, 1)), "Move right");
    const bHome = btn("Home", "", () => move((V) => P.nzHome(V)), "Back to where the line starts");
    const bPlane = btn("Back to the plane", "nz-back", () => toPlane(), "Turn the line back into Plane explorer");
    viewRow.append(bLeft, bOut, bIn, bRight, bHome, bPlane);
    const modes = h("div", "mt-row"), modeB = {}, setB = {};
    [["map", "Explore", "Explore: tap the line to drop pins, tap pins to pick them"], ["find", "Find it", "Find it: the board names a number; tap it"]].forEach(([m, lab, tip]) => {
        modeB[m] = btn(lab, "mt-chip", () => { flush(); if (P.nzMode(st(), m)) { p.say(""); saveNow(); } }, tip);
        modes.appendChild(modeB[m]);
    });
    const setW = h("span", "mt-step nz-set"); setW.appendChild(h("span", "mt-sl", "Landmarks"));
    [["7", "7th", "7th grade landmarks: fractions whose decimals end or repeat, and opposites"], ["8", "8th", "8th grade landmarks: square roots, π and a repeating decimal"], ["off", "Off", "No landmarks"]].forEach(([v, lab, tip]) => {
        setB[v] = btn(lab, "mt-chip", () => { flush(); if (P.nzSetLand(st(), v)) { p.say(""); saveNow(); } }, tip);
        setW.appendChild(setB[v]);
    });
    modes.appendChild(setW);
    const findRow = h("div", "mt-row nz-find");
    const bNext = btn("Next number", "mt-go", () => { flush(); P.nzNext(st()); p.say(""); saveNow(); }, "A new number to find");
    const count = h("span", "pl-count");
    findRow.append(bNext, count);
    const tools = h("div", "mt-row");
    const bUnpick = btn("Unpick all", "", () => { flush(); P.nzUnpick(st()); p.say(""); saveNow(); }, "Unpick every pin (the pins stay)");
    const bRemove = btn("Remove picked", "", () => { flush(); P.nzRemove(st()); p.say(""); saveNow(); }, "Take the picked pins off the line");
    let armed = 0;   // clearing takes every pin off, so it asks for a second tap
    const bClear = btn("Clear the line", "", () => {
        if (!armed) { bClear.textContent = "Tap again to clear"; armed = setTimeout(disarm, 3000); return; }
        disarm(); flush(); P.nzClear(st()); cur = null; p.say(""); saveNow();
    }, "Take every pin off the line");
    function disarm() { clearTimeout(armed); armed = 0; bClear.textContent = "Clear the line"; }
    const bReset = btn("Reset count", "", () => { flush(); const V = st(); V.hit = 0; V.tries = 0; saveNow(); }, "Start the class count again");
    tools.append(bUnpick, bRemove, bClear, bReset);

    /* ---- the side ---- */
    const big = h("div", "mt-eq pl-big nz-big");
    const facts = h("dl", "pl-facts nz-facts");
    p.main.append(svg, viewRow, modes, findRow, tools);
    const blindBox = h("p", "pl-blind"); blindBox.setAttribute("aria-live", "polite");   // Phase 4: the blank copy's one line
    p.side.append(blindBox, big, facts, p.note);
    facts.addEventListener("click", (e) => {
        const t = e.target.closest(".pl-fb") || (e.target.closest("dt.pl-dtb") && e.target.closest("dt").nextElementSibling.querySelector(".pl-fb"));
        if (!t) return;
        flush(); const V = st(); if (P.nzShow(V, t.dataset.f)) { draw(V); saveNow(); }
    });

    /* ---- drawing ---- */
    const line = (x1, y1, x2, y2, cls, g = back) => s("line", { x1, y1, x2, y2, class: cls }, g);
    /** Labels in rows: each goes in the first row where it does not touch the one before it. */
    function rows(items, rowYs) {
        const ends = rowYs.map(() => -Infinity);
        items.sort((a, b) => a.x - b.x).forEach((it) => {
            let r = ends.findIndex((e) => it.x - it.w / 2 >= e + 3);
            if (r < 0) r = ends.indexOf(Math.min(...ends));
            it.y = rowYs[r]; ends[r] = it.x + it.w / 2;
        });
        return items;
    }
    const wid = (t, px) => t.replace(/[̅]/g, "").length * px + 4;
    /** The ticks for the view as drawn: labelled every U (the zoom's own step at rest; while a glide runs, the step that
        gives at most about ten labels), a taller tick at each half, and small ticks every U/10. */
    function ticks(V, w, still) {
        const width = w.B - w.A;
        const U = still ? P.view(V).U : Math.min(P.NZ_U[0], Math.max(10, 10 ** Math.ceil(Math.log10(width / 10) - 1e-9))), m = U / 10;
        const j0 = Math.ceil(w.A / m - 1e-9), j1 = Math.floor(w.B / m + 1e-9), px = (X1 - X0) / width * U;
        let step = 1;
        const longest = Math.max(P.qText(j0 * m).length, P.qText(j1 * m).length) * 6.3;
        if (longest > px - 4) step = longest > 2 * px - 4 ? 5 : 2;
        line(6, LY, W - 6, LY, "nz-axis", marks);
        s("path", { d: "M2 " + LY + " l7 -4.5 v9 z", class: "nz-arrow" }, marks);
        s("path", { d: "M" + (W - 2) + " " + LY + " l-7 -4.5 v9 z", class: "nz-arrow" }, marks);
        if (j1 - j0 > 600) return;
        for (let j = j0; j <= j1; j++) {
            const v = j * m, x = toX(v, w), big = j % 10 === 0, half = j % 5 === 0;
            line(x, LY - (big ? 9 : half ? 6 : 3.5), x, LY + (big ? 9 : half ? 6 : 3.5), big ? "nz-tk big" : half ? "nz-tk half" : "nz-tk");
            if (big && (j / 10) % step === 0) txt(marks, x, LY + 23, P.qText(v), "nz-tl", { "text-anchor": "middle" });
        }
        return { U, m };
    }
    /** A bracket above the line from u to v, with words over its middle. */
    function bracket(u, v, label, cls) {
        if (Math.max(u, v) < win.A || Math.min(u, v) > win.B) return;   // all of it off one side: nothing to draw
        const a = toX(u), b = toX(v), lo = Math.max(X0, Math.min(a, b)), hi = Math.min(X1, Math.max(a, b));
        s("path", { d: "M" + a + " " + (BR + 7) + " V" + BR + " H" + b + " V" + (BR + 7), class: "nz-br " + cls }, back);
        if (label) txt(back, Math.min(X1 - 10, Math.max(X0 + 10, (lo + hi) / 2)), BR - 5, label, "nz-lab nz-bl " + cls, { "text-anchor": "middle" });   // over the part in view
    }
    const band = (u, v, cls) => { const a = toX(u), b = toX(v); s("rect", { x: Math.min(a, b), y: LY - 12, width: Math.max(1.5, Math.abs(b - a)), height: 24, class: "nz-band " + cls }, back); };
    /** Paint the line for the view w. still: the view is at rest (not part-way through a glide). */
    function paint(V, w, still, pop) {
        win = w; hits = []; clear(back); clear(marks);
        const vw = P.view(V);
        ticks(V, w, still);
        const inView = (v) => v >= w.A - 1e-9 && v <= w.B + 1e-9;
        if (V.m === "map") {
            const ps = P.nzPicked(V), L = P.nzLand(V);
            /* the fact drawn on the line */
            if (ps.length === 1 && V.sh) {
                const v = ps[0].v, lo = Math.floor(v / P.NZ_Q) * P.NZ_Q;
                if (V.sh === "btw") band(lo, lo + P.NZ_Q, "a");
                if (V.sh === "frac") {
                    const f = P.qFrac(v), s0 = Math.trunc(v / P.NZ_Q) * P.NZ_Q, dir = v < 0 ? -1 : 1, gap = Math.abs(toX(s0 + P.NZ_Q / f.q) - toX(s0));
                    if (gap >= 3) for (let i = 0; i <= f.q; i++) { const x = toX(s0 + dir * i * P.NZ_Q / f.q); line(x, LY - 8, x, LY + 8, "nz-part"); }
                    line(toX(s0), LY, toX(v), LY, "nz-seg");
                }
                if (V.sh === "o") {
                    bracket(0, v, "|" + P.qText(v) + "| = " + P.qText(Math.abs(v)), "d");
                    bracket(0, -v, P.qText(Math.abs(v)), "d op");
                    if (inView(-v)) { s("circle", { cx: toX(-v), cy: LY, r: 5.5, class: "nz-dot op" }, marks); txt(marks, toX(-v), PIN_ROWS[0], P.qText(-v), "nz-lab op", { "text-anchor": "middle" }); }
                }
            }
            if (ps.length === 2 && !L) bracket(ps[0].v, ps[1].v, P.qText(Math.abs(ps[1].v - ps[0].v)), "d" + (V.sh === "dist" ? " on" : ""));
            /* the landmarks, their names in rows, and the squeeze around the one tapped */
            if (L) { const a = P.bracket(L, vw.U), b = P.bracket(L, vw.m), c = P.isCarried(V, L) ? "c" : "l"; band(a.lo, a.hi, c); if (!b.exact) band(b.lo, b.hi, c + "2"); }
            const lands = P.landsOf(V).map((x) => ({ L: x, v: P.numVal(x) * P.NZ_Q, t: P.landLabel(V, x) })).filter((u) => inView(u.v));
            rows(lands.map((u) => Object.assign(u, { x: toX(u.v), w: wid(u.t, 6.4) })), ROWS).forEach((u) => {
                const on = L && L.id === u.L.id, g = s("g", { class: "nz-land" + (on ? " on" : "") + (P.isCarried(V, u.L) ? " cx" : ""), "data-lm": u.L.id }, marks);
                s("rect", { x: u.x - u.w / 2, y: u.y - 11, width: u.w, height: 14, class: "nz-hit" }, g);
                s("line", { x1: u.x, y1: u.y + 3, x2: u.x, y2: LY - 9, class: "nz-lead" }, g);
                s("line", { x1: u.x, y1: u.y + 3, x2: u.x, y2: LY - 9, class: "nz-hitl" }, g);
                s("path", { d: "M" + u.x + " " + (LY - 2) + " l-4.5 -8 h9 z", class: "nz-mark" }, g);
                txt(g, u.x, u.y, u.t, "nz-lab land", { "text-anchor": "middle" });
                hits.push({ id: u.L.id, x0: u.x - Math.max(u.w / 2, 6), x1: u.x + Math.max(u.w / 2, 6), y0: u.y - 12, y1: LY - 10 });
            });
            /* the pins: picked ones amber with their value, the rest dim with their letter */
            const vis = V.pins.filter((pin) => inView(pin.v));
            rows(vis.map((pin) => { const on = V.sel.includes(pin.id), t = on ? pin.id + " = " + P.qText(pin.v) : pin.id; return { pin, on, t, x: toX(pin.v), w: wid(t, 6.6) }; }), PIN_ROWS).forEach((u) => {
                const c = s("circle", { cx: u.x, cy: LY, r: u.on ? 6.5 : 5, class: "nz-dot " + (u.on ? "main" : "pin") }, marks);
                c.dataset.pin = u.pin.id; if (pop && pop.has(u.pin.id)) c.classList.add("pl-pop");
                txt(marks, u.x, u.y, u.t, "nz-lab " + (u.on ? "main" : "pin"), { "text-anchor": "middle" });
            });
            const left = V.pins.filter((pin) => pin.v < w.A).map((pin) => pin.id), right = V.pins.filter((pin) => pin.v > w.B).map((pin) => pin.id);
            if (left.length) txt(marks, 4, H - 8, "◀ " + left.join(", "), "nz-off");
            if (right.length) txt(marks, W - 4, H - 8, right.join(", ") + " ▶", "nz-off", { "text-anchor": "end" });
        }
        if (V.m === "find" && V.bl && V.a !== null && inView(V.a)) { const c = s("circle", { cx: toX(V.a), cy: LY, r: 8, class: "nz-dot main pl-mine" }, marks); if (pop) c.classList.add("pl-pop"); }   // the blank copy: no label
        if (V.m === "find" && V.t && V.a !== null) {
            const T = P.nzNum(V.t), hit = P.findHit(V), tv = P.numVal(T) * P.NZ_Q;
            if (!hit) { bracket(V.a, tv, "", "miss"); if (inView(tv)) { s("circle", { cx: toX(tv), cy: LY, r: 6, class: "nz-dot goal" }, marks); txt(marks, toX(tv), PIN_ROWS[1], P.numPlain(T), "nz-lab goal", { "text-anchor": "middle" }); } }
            if (inView(V.a)) { s("circle", { cx: toX(V.a), cy: LY, r: 6.5, class: "nz-dot " + (hit ? "goal" : "main") }, marks); txt(marks, toX(V.a), PIN_ROWS[0], P.qText(V.a), "nz-lab " + (hit ? "goal" : "main"), { "text-anchor": "middle" }); }
        }
        txt(marks, W / 2, H - 8, "small tick = " + P.qText(vw.m), "nz-scale", { "text-anchor": "middle" });
        /* the keyboard ring */
        if (cur !== null && inView(cur) && document.activeElement === svg && svg.matches(":focus-visible")) s("circle", { cx: toX(cur), cy: LY, r: 10, class: "pl-cur" }, marks);
    }
    /* A zoom or a move glides: the view's width changes evenly (on a log scale) while its middle slides. New pins pop. */
    let shownIds = null, raf = 0, lastVis = "", lastSig = "", gliding = false, seenHz = 0;
    const PLANE = { A: -10 * P.NZ_Q, B: 10 * P.NZ_Q };   // the plane's x-axis, −10 to 10
    function draw(V) {
        side(V);
        const vis = JSON.stringify([V.m, V.set, V.pins, V.sel, V.lm, V.sh, V.t, V.a, V.z, V.k, V.cx || 0]), fresh = vis !== lastVis, first = !lastVis;
        lastVis = vis;
        /* Just turned from the plane (hz new on this screen, and recent): glide in from the plane's x-axis */
        const handIn = !!V.hz && V.hz !== seenHz && Math.abs(Date.now() - V.hz) < HAND_MS;
        if (V.hz) seenHz = V.hz;
        if (handIn && !calm()) { win = PLANE; lastSig = ""; glide(V, PLANE, P.view(V)); shownIds = V.pins.map((pin) => pin.id); return; }
        /* The same state again (a save coming back, a blur) leaves the drawing alone: nothing is redrawn under a finger
           that is half-way through a tap, and a glide that is running finishes. */
        const ring = cur !== null && document.activeElement === svg && svg.matches(":focus-visible"), sig = vis + "|" + (ring ? cur : "");
        if (!fresh && (gliding || (sig === lastSig && win))) return;
        lastSig = sig;
        const ids = V.pins.map((pin) => pin.id), pop = fresh && shownIds ? new Set(ids.filter((id) => !shownIds.includes(id))) : null;
        shownIds = ids;
        const to = P.view(V), from = win;
        cancelAnimationFrame(raf); gliding = false;
        if (first || !fresh || !from || calm() || (from.A === to.A && from.B === to.B)) { paint(V, { A: to.A, B: to.B }, true, pop); return; }
        glide(V, from, to, pop);
    }
    /** Glide the view from one window to another: its width changes evenly on a log scale while its middle slides. done
        (Back to the plane) runs at the end instead of the last still paint. */
    function glide(V, from, to, pop, done) {
        cancelAnimationFrame(raf); gliding = true;
        const w0 = from.B - from.A, w1 = to.B - to.A, c0 = (from.A + from.B) / 2, c1 = (to.A + to.B) / 2, t0 = performance.now();
        const step = (t) => {
            const q = Math.min(1, (t - t0) / GLIDE), e = 1 - (1 - q) ** 3;
            if (q >= 1 || !svg.isConnected) { gliding = false; if (done) done(); else paint(V, { A: to.A, B: to.B }, true, null); return; }
            const wd = w0 * (w1 / w0) ** e, c = c0 + (c1 - c0) * e;
            paint(V, { A: c - wd / 2, B: c + wd / 2 }, false, null);
            raf = requestAnimationFrame(step);
        };
        paint(V, { A: from.A, B: from.B }, false, pop || null);
        raf = requestAnimationFrame(step);
    }
    /** Back to the plane: the line zooms back out to the plane's −10 to 10 (on this screen), then turns into the plane. */
    let handing = false;
    function toPlane() {
        if (handing || !ctx.hand.ok()) return;
        clearTimeout(saveT); saveT = 0;   // the hand-off's one save carries a tap or a zoom still waiting
        const go = () => { handing = false; p.busy = false; ctx.hand.toPlane(k); };
        if (calm() || !win) { go(); return; }
        handing = true; p.busy = true;
        glide(st(), win, PLANE, null, go);
    }
    /** Text with a bar over each repeating digit (a digit then U+0305). */
    function bar(el, text) { String(text).split(/(\d̅)/).forEach((bit) => { if (/^\d̅$/.test(bit)) el.appendChild(h("span", "nl-rep", bit[0])); else if (bit) el.append(bit); }); }
    function parts(el, list) { (list || []).forEach(([t, kd]) => { if (kd) { const sp = h("span", "nz-k" + kd); bar(sp, t); el.appendChild(sp); } else bar(el, t); }); }
    const built = {};
    const changed = (key, val) => { const j = JSON.stringify(val); if (built[key] === j) return false; built[key] = j; return true; };
    function side(V) {
        const bl = V.m === "find" && !!V.bl;
        p.root.classList.toggle("pl-bl", bl);
        blindBox.hidden = !bl;
        if (bl) {   // the blank copy: one line, and nothing else (no number for the tap, no landmarks, no zoom)
            const w = P.view(V);
            blindBox.textContent = V.a !== null ? "Your point is placed. Tap another spot to move it, then tap Send my point." : "Tap the line to place your point.";
            [big, facts, viewRow, modes, findRow, tools].forEach((e) => { e.hidden = true; });
            svg.setAttribute("aria-label", "Number line from " + P.qText(w.A) + " to " + P.qText(w.B) + ", small ticks every " + P.qText(w.m) + ". " + (V.a !== null ? "Your point is placed. " : "") + "Tap to place your point, or use the arrow keys and Enter.");
            return;
        }
        [big, viewRow, modes, tools].forEach((e) => { e.hidden = false; });
        const r = P.nlzRows(V), map = V.m === "map", ps = P.nzPicked(V), w = P.view(V), [k0, k1] = P.kRange(V.z);
        if (changed("big", r.big)) { clear(big); bar(big, r.big); }
        big.dataset.tone = r.tone; big.classList.toggle("done", r.tone === "green");
        if (changed("facts", [r.rows, r.rich])) facts.replaceChildren(...factEls(r));
        facts.hidden = !r.rows.length;
        bLeft.disabled = V.k <= k0; bRight.disabled = V.k >= k1; bOut.disabled = V.z <= 0; bIn.disabled = V.z >= P.NZ_U.length - 1;
        const f = P.focusOf(V), L = P.nzLand(V);
        bIn.title = "Zoom in ×10 around " + (L && Math.round(P.numVal(L) * P.NZ_Q) === f ? P.numPlain(L) : P.qText(f));
        bIn.setAttribute("aria-label", bIn.title);
        Object.entries(modeB).forEach(([m, b]) => b.setAttribute("aria-pressed", String(m === V.m)));
        Object.entries(setB).forEach(([v, b]) => b.setAttribute("aria-pressed", String(v === V.set)));
        findRow.hidden = V.m !== "find";
        count.textContent = V.tries ? "Class found " + V.hit + (V.hit === 1 ? " number" : " numbers") : "";
        bUnpick.hidden = bRemove.hidden = bClear.hidden = !map; bUnpick.disabled = bRemove.disabled = !ps.length; bClear.disabled = !V.pins.length;
        if (!map || !V.pins.length) disarm();
        bReset.hidden = map || !V.tries;
        bPlane.hidden = !V.pl || !ctx.hand.ok();
        svg.setAttribute("aria-label", "Number line from " + P.qText(w.A) + " to " + P.qText(w.B) + ", small ticks every " + P.qText(w.m) + ". " + r.big.replace(/̅/g, "") + ". " + (map ? "Tap to drop a pin, or tap a pin to pick it." : "Tap the number."));
    }
    function factEls(r) {
        const out = [];
        /* The ladder keeps its reason ("because 5.4² = 29.16 < 30 < 30.25 = 5.5²") on its newest step only: the steps above
           it shrink to their one line, so the step that matches the view stays in sight. */
        const why = r.rows.map(([, v]) => String(v).includes(", because ")).lastIndexOf(true);
        r.rows.forEach(([lab, v], i) => {
            const rc = r.rich && r.rich[i];
            if (lab) out.push(h("dt", rc ? "pl-dtb" : null, lab));
            const dd = h("dd", lab ? null : "pl-wide");
            if (rc) {
                const b = h("button", "pl-fb"); b.type = "button"; b.dataset.f = rc.key; b.setAttribute("aria-pressed", String(rc.on));
                b.title = rc.on ? "Take it off the line" : "Show it on the line";
                parts(b, rc.parts);
                if (rc.extra) { const ex = h("small", "pl-ex"); parts(ex, rc.extra); b.appendChild(ex); }
                dd.appendChild(b);
            } else {   // "5.4 < √30 < 5.5, because …": the reason on its own smaller line
                const i2 = String(v).indexOf(", because ");
                if (i2 < 0) bar(dd, v);
                else { bar(dd, v.slice(0, i2)); dd.title = v.replace(/̅/g, ""); if (i === why) { const sm = h("small", "nz-why"); bar(sm, v.slice(i2 + 2)); dd.appendChild(sm); } }
            }
            out.push(dd);
        });
        return out;
    }
    /* The side is capped at the height of the line and its controls, so the panel never grows past them on the board;
       when the two sit one above the other (a narrow panel) there is no cap. */
    /* Measured only while the panel is on the page: a sync runs while the board has it lifted off (height 0), and it is
       put back within the same frame, too soon for the observer to see a change, so a cap worked out then would be lost. */
    const cap = () => { if (!p.main.isConnected || !p.main.offsetHeight) return; const stacked = p.side.offsetTop > p.main.offsetTop + 8; p.side.style.maxHeight = stacked ? "" : p.main.offsetHeight + "px"; };
    if (typeof ResizeObserver === "function") new ResizeObserver(cap).observe(p.main);
    p.sync = () => { draw(st()); refocus(); cap(); requestAnimationFrame(cap); };
    return p;
}
