/* Plane explorer (Math tools, "plane"): the panel. The model is js/planeCore.js; the state is S.tools.mt.plane.
   Dec 15 (Eddie, from MapTap's Explore globe): tap anywhere on the grid and the side says exactly what is there.
   A tap snaps to the grid and shows at once; it is saved (one small change to the shared board state) once the taps
   stop for 0.7 s, so quick taps cost one save, and the board and the Remote then show the same map. The slide
   steppers save the same way.
   Keyboard: Tab to the grid, arrow keys move a ring, Enter or Space taps there.
   Nothing about a student is saved: Find it keeps only a class count on the board.
   Phase 1 (Dec 15): sideways is blue and up-down is pink, in the drawing and in the facts; pointing at a leg lights the
   matching number and the other way round. Tapping a fact draws it on the grid (state sh, so the board shows it too).
   A drawing animates only when it is new on this screen: the same state drawn again (the save coming back, a blur)
   draws it still, so nothing replays.
   Phase 2 (Dec 15): one map. Every tap drops a lettered pin that stays; tap pins to pick one, two or three. The box at
   the top says where the last tap was and which pin is nearest. Picked pins can be flipped, turned or slid: the images
   (lilac, A′) glide out from the pins, with the rule and a table, and can be kept as new pins.
   Phase 3 (Dec 16): Zoom into the x-axis drops the pins onto the axis and the plane turns into Number line zoom in the
   same spot (its "Back to the plane" turns it back, and the pins rise from the axis to where they were, on every screen).
   Two picked pins, or a right triangle, turn the plane into Line explorer or Pythagorean squares the same way, with the
   same numbers, and their "Back to the plane" turns it back. None of these show on a student's own copy.
   Phase 4 (Dec 16, the class map): a point check-in opens a blank copy on each Chromebook (state bl, js/classMapCore.js).
   A tap places one amber point with no label and no coordinates anywhere (so nobody nudges it until a label reads
   right); a tap elsewhere moves it. Each tap tells the student page where the point is (api.use), and the page's
   Send my point sends it. Everything else on the panel is hidden there. */

const R = 10, PX = 330, QUIET = 700, GLIDE = 380, NEAR = 0.3, SQUASH = 450, HAND_MS = 8000;
const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const same = (u, v) => !!u && !!v && u[0] === v[0] && u[1] === v[1];
const xy = (q) => [q.x, q.y];

/** ctx: { shell, h, btn, st, save, s, txt, svgPt, clear, grid, stepper, M } from js/manipPanels.js */
export function makePlane(k, ctx, P) {
    const { h, btn, s, txt, clear } = ctx;
    const st = () => ctx.st(k), save = ctx.save;
    const p = ctx.shell(k);

    /* ---- the grid ---- */
    const svg = s("svg", { viewBox: "0 0 " + PX + " " + PX, class: "mt-svg pl-svg", role: "application", tabindex: "0", "aria-label": "Coordinate plane from −10 to 10. Tap to drop a pin, or use the arrow keys and Enter." });
    const G = ctx.grid(svg, R, PX, 2), gridG = svg.querySelector(".mt-grid");
    const clip = s("clipPath", { id: "mtPlClip" }, s("defs", null, svg));
    s("rect", { x: G.X(-R), y: G.Y(R), width: G.X(R) - G.X(-R), height: G.Y(-R) - G.Y(R) }, clip);
    const lay = s("g", { "clip-path": "url(#mtPlClip)" }, svg);
    const marks = s("g", null, svg);
    /* a tap shows at once and is saved once the taps stop; a button saves at once (and takes any tap waiting with it) */
    let saveT = 0, cur = null;
    const flush = () => { if (saveT) { clearTimeout(saveT); saveT = 0; save(); } };
    const saveNow = () => { clearTimeout(saveT); saveT = 0; save(); };
    const later = () => { clearTimeout(saveT); saveT = setTimeout(() => { saveT = 0; save(); }, QUIET); };
    function tapAt(x, y) {
        const V = st(), r = P.planeTap(V, x, y);
        if (V.bl) { cur = [x, y]; const a = ctx.api(); if (a && a.use) a.use(P.ptText(V.a)); p.say(""); draw(V); later(); return; }   // the blank copy: the student page sends it
        if (!r) { p.say("Tap Next point to get a point to find.", "amber"); return; }
        if (r === "full") p.say("The map holds 12 pins. Remove a pin to drop a new one.", "amber"); else p.say("");
        cur = [x, y]; draw(V); later();
    }
    svg.addEventListener("click", (e) => {
        const q = ctx.svgPt(svg, e), V = st(), ux = G.ux(q.x), uy = G.uy(q.y);
        if (Math.abs(ux) > R + 0.5 || Math.abs(uy) > R + 0.5) return;   // a tap on the margin labels
        if (V.m === "map") {   // a tap right on a pin is that pin (with halves on, the nearest half could be a new spot beside it)
            const on = V.pins.map((pin) => [pin, Math.hypot(pin.x - ux, pin.y - uy)]).filter((u) => u[1] <= NEAR).sort((u, v) => u[1] - v[1])[0];
            if (on) { tapAt(on[0].x, on[0].y); return; }
        }
        tapAt(P.snap(ux, V.sn), P.snap(uy, V.sn));
    });
    function onKey(e) {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], V = st();
        if (!d && e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault(); e.stopPropagation();   // the board's own arrow / Space keys change slides: not while on the grid
        if (!cur) cur = V.m === "map" && V.last ? V.last.slice() : [0, 0];
        if (d) { const step = V.sn === 2 ? 0.5 : 1; cur = [P.snap(cur[0] + d[0] * step, V.sn), P.snap(cur[1] + d[1] * step, V.sn)]; draw(V); return; }
        tapAt(cur[0], cur[1]);
    }
    svg.addEventListener("keydown", onKey);
    // The board re-attaches a panel when its header chip changes, and the browser drops focus when that happens.
    // While someone is on the keys, put focus back on the grid; a mouse tap or a move to another control ends that.
    let kbd = false;
    const refocus = () => setTimeout(() => { if (kbd && svg.isConnected && (!document.activeElement || document.activeElement === document.body)) { svg.focus({ preventScroll: true }); draw(st()); } }, 0);
    svg.addEventListener("keydown", () => { kbd = true; }, true);
    svg.addEventListener("pointerdown", () => { kbd = false; });
    document.addEventListener("focusin", (e) => { if (e.target !== svg) kbd = false; });
    document.addEventListener("keydown", (e) => {   // a key that lands on the page in the moment focus was dropped (capture: before the board's slide keys)
        if (e.target !== svg && kbd && svg.isConnected && (!document.activeElement || document.activeElement === document.body)) { svg.focus({ preventScroll: true }); onKey(e); }
    }, true);
    svg.addEventListener("blur", () => { draw(st()); refocus(); });

    /* ---- the side ---- */
    const whereBox = h("p", "pl-where"); whereBox.setAttribute("aria-live", "polite");
    const big = h("div", "mt-eq pl-big");
    const facts = h("dl", "pl-facts");
    /* moves: the picked pins flipped, turned or slid */
    const movesBox = h("div", "pl-moves");
    const mvRow = h("div", "mt-row"), mvB = {};
    [["fx", "Flip over x", "Flip over the x-axis: reflect the picked pins"], ["fy", "Flip over y", "Flip over the y-axis: reflect the picked pins"],
        ["turn", "Turn 90° ↺", "Turn 90° counterclockwise about the origin: rotate the picked pins"], ["slide", "Slide", "Slide: translate the picked pins"]].forEach(([m, lab, tip]) => {
        mvB[m] = btn(lab, "mt-chip", () => { flush(); if (P.planeMove(st(), m)) { p.say(""); saveNow(); } }, tip);
        mvRow.appendChild(mvB[m]);
    });
    const slWord = (i, v) => (v ? Math.abs(v) + (i ? (v > 0 ? " up" : " down") : (v > 0 ? " right" : " left")) : "0");
    function setSl(i, v) { const V = st(); P.planeSlide(V, i, v); p.say(""); draw(V); later(); }
    const slX = ctx.stepper("Sideways", () => st().sl[0], (v) => setSl(0, v), -R, R), slY = ctx.stepper("Up-down", () => st().sl[1], (v) => setSl(1, v), -R, R);
    slX.refresh = () => { slX.querySelector(".mt-sv").textContent = slWord(0, st().sl[0]); };
    slY.refresh = () => { slY.querySelector(".mt-sv").textContent = slWord(1, st().sl[1]); };
    const slRow = h("div", "mt-row pl-slide"); slRow.append(slX, slY);
    const mvOut = h("div", "pl-mvout");
    const bKeep = btn("Keep as new pins", "mt-go", () => {
        flush(); const r = P.planeKeep(st());
        if (!r.n) { p.say(r.full ? "The map holds 12 pins. Remove a pin first." : "Every image is off the grid, so there is nothing to keep.", "amber"); return; }
        p.say(r.full ? "The map ran out of room: some images were not kept." : r.off ? "Images off the grid were not kept." : "", r.full || r.off ? "amber" : "");
        saveNow();
    }, "Keep the images as new pins on the map");
    movesBox.append(mvRow, slRow, mvOut, bKeep);
    const modes = h("div", "mt-row"), modeB = {};
    [["map", "Explore"], ["find", "Find it"]].forEach(([m, lab]) => {
        modeB[m] = btn(lab, "mt-chip", () => { flush(); if (P.planeMode(st(), m)) { p.say(""); saveNow(); } }, { map: "Explore: tap the grid to drop pins, tap pins to pick them", find: "Find it: the board names a point; tap it" }[m]);
        modes.appendChild(modeB[m]);
    });
    const bZoom = btn("Zoom into the x-axis", "mt-chip pl-zx", () => zoomX(), "Turn the plane into Number line zoom: the pins drop onto the x-axis");
    modes.appendChild(bZoom);   // beside Explore and Find it, so the map's controls keep their rows
    const findRow = h("div", "mt-row pl-find");
    const bNext = btn("Next point", "mt-go", () => { flush(); P.planeNext(st()); p.say(""); saveNow(); }, "A new point to find");
    const count = h("span", "pl-count");
    findRow.append(bNext, count);
    const lays = h("div", "mt-row");
    const tLine = btn("Line", "mt-chip", () => { const V = st(); V.ln = !V.ln; saveNow(); }, "Show a line and check a picked pin against it");
    const snapW = h("span", "mt-step pl-snap"); snapW.appendChild(h("span", "mt-sl", "Snap"));
    const sn1 = btn("Whole", "mt-chip", () => setSnap(1), "Taps snap to whole numbers"), sn2 = btn("Halves", "mt-chip", () => setSnap(2), "Taps snap to halves");
    snapW.append(sn1, sn2);
    lays.append(tLine, snapW);
    const lf = h("form", "mt-row pl-lf"), lin = h("input", "mt-in");
    lin.id = "mtPlLine"; lin.type = "text"; lin.autocomplete = "off"; lin.spellcheck = false; lin.maxLength = 30; lin.placeholder = "y = 2x − 1"; lin.setAttribute("aria-label", "The line, as y = mx + b");
    lf.append(lin, btn("Set", "", () => lf.requestSubmit(), "Set the line"));
    lf.onsubmit = (e) => {
        e.preventDefault(); const r = P.parseLine(lin.value);
        if (r.err) { p.say(r.err, "amber"); return; }
        const V = st(); V.lm = r.m; V.lb = r.b; V.ln = true; lin.value = ""; lin.blur(); p.say("Line set: " + P.lineText(r.m, r.b)); saveNow();
    };
    const tools = h("div", "mt-row");
    const bUnpick = btn("Unpick all", "", () => { flush(); P.planeUnpick(st()); p.say(""); saveNow(); }, "Unpick every pin (the pins stay)");
    const bRemove = btn("Remove picked", "", () => { flush(); P.planeRemove(st()); p.say(""); saveNow(); }, "Take the picked pins off the map");
    /* Clearing the map takes every pin off, so it asks for a second tap */
    let armed = 0;
    const bClear = btn("Clear the map", "", () => {
        if (!armed) { bClear.textContent = "Tap again to clear"; armed = setTimeout(disarm, 3000); return; }
        disarm(); flush(); P.planeClear(st()); cur = null; p.say(""); saveNow();
    }, "Take every pin off the map");
    function disarm() { clearTimeout(armed); armed = 0; bClear.textContent = "Clear the map"; }
    const bReset = btn("Reset count", "", () => { flush(); const V = st(); V.hit = 0; V.tries = 0; saveNow(); }, "Start the class count again");
    tools.append(bUnpick, bRemove, bClear, bReset);
    p.main.append(svg, modes, findRow, lays, lf, tools);   // the map's own controls sit under it
    const blindBox = h("p", "pl-blind"); blindBox.setAttribute("aria-live", "polite");   // Phase 4: the blank copy's one line
    /* hand-offs: the picked pins in another panel, beside this one */
    const handRow = h("div", "mt-row pl-hand");
    const bLineX = btn("Line explorer ↗", "", () => {
        const r = P.planeLineHand(st()); if (!r) return;
        if (r.why) { p.say(r.why, "amber"); return; }
        clearTimeout(saveT); saveT = 0; p.say(""); ctx.hand.line(r.a, r.b);   // the plane turns into Line explorer, A and B on the same spots
    }, "Open the two picked pins in Line explorer (Back to the plane returns)");
    const bPyth = btn("Pythagorean squares ↗", "", () => {
        const r = P.planePythHand(st()); if (!r) return;
        if (r.why) { p.say(r.why, "amber"); return; }
        clearTimeout(saveT); saveT = 0; p.say(""); ctx.hand.pyth(r.a, r.b);   // the plane turns into Pythagorean squares with these legs
    }, "Open these legs in Pythagorean squares (Back to the plane returns)");
    handRow.append(bLineX, bPyth);
    p.side.append(blindBox, whereBox, big, facts, handRow, movesBox, p.note);   // the side: what is picked, and what can be done with it
    facts.addEventListener("click", (e) => {
        const t = e.target.closest(".pl-fb") || (e.target.closest("dt.pl-dtb") && e.target.closest("dt").nextElementSibling.querySelector(".pl-fb"));
        if (!t) return;
        flush(); if (P.planeShow(st(), t.dataset.f)) saveNow();
    });
    const LIGHT = { o: 1, dist: 1, slope: 1, s0: 1, s1: 1, s2: 1 };   // the facts whose numbers are the two legs
    facts.addEventListener("pointerover", (e) => { const t = e.target.closest("dd, dt"), b = t && (t.querySelector(".pl-fb") || (t.nextElementSibling && t.nextElementSibling.querySelector && t.nextElementSibling.querySelector(".pl-fb"))); const on = !!b && !!LIGHT[b.dataset.f]; p.root.classList.toggle("pl-gx", on); p.root.classList.toggle("pl-gy", on); });
    facts.addEventListener("pointerleave", () => p.root.classList.remove("pl-gx", "pl-gy"));
    function setSnap(n) { flush(); const V = st(); if (V.sn === n) return; V.sn = n; if (V.m === "find") P.planeNext(V); saveNow(); }

    /* ---- drawing ---- */
    const X = (v) => G.X(v), Y = (v) => G.Y(v);
    const pts = (list) => list.map((v) => X(v[0]) + "," + Y(v[1])).join(" ");
    const mean = (list) => [list.reduce((t, v) => t + v[0], 0) / list.length, list.reduce((t, v) => t + v[1], 0) / list.length];
    /** A point and its label. The label sits up and to the right, or (with "away") on the side away from that spot. */
    function dot(x, y, cls, label, r, away) {
        const c = s("circle", { cx: X(x), cy: Y(y), r: r || 6.5, class: "pl-dot " + cls }, marks);
        if (!label) return c;
        let dx = 1, dy = 1;
        if (away) { dx = x - away[0] || 1; dy = y - away[1] || 1; }
        if (x > R - 3) dx = -1; else if (x < -R + 3 && away) dx = 1;
        if (y > R - 1) dy = -1;
        txt(marks, X(x) + (dx > 0 ? 9 : -9), Y(y) + (dy > 0 ? -9 : 17), label, "pl-lab " + cls, { "text-anchor": dx > 0 ? "start" : "end" });
        return c;
    }
    const seg = (u, v, cls) => s("line", { x1: X(u[0]), y1: Y(u[1]), x2: X(v[0]), y2: Y(v[1]), class: cls }, lay);
    /** The two legs: blue sideways from a to the corner, pink up-down from the corner to b. Point at one to light its number. */
    function legs(a, b) {
        const c = [b[0], a[1]];
        [["x", a, c], ["y", c, b]].forEach(([k, u, v]) => {
            if (same(u, v)) return;
            seg(u, v, "pl-leg " + k);
            const hit = seg(u, v, "pl-hit");
            hit.addEventListener("pointerenter", () => p.root.classList.add("pl-g" + k));
            hit.addEventListener("pointerleave", () => p.root.classList.remove("pl-g" + k));
        });
    }
    /** The square on side u→v, built on the side away from the point o, with its area in the middle. */
    function square(u, v, o, k, area, anim) {
        let n = [-(v[1] - u[1]), v[0] - u[0]];
        if (n[0] * (o[0] - u[0]) + n[1] * (o[1] - u[1]) > 0) n = [-n[0], -n[1]];
        s("polygon", { points: pts([u, v, [v[0] + n[0], v[1] + n[1]], [u[0] + n[0], u[1] + n[1]]]), class: "pl-sq " + k + (anim ? " pl-grow" : "") }, lay);
        txt(marks, X((u[0] + v[0] + n[0]) / 2), Y((u[1] + v[1] + n[1]) / 2) + 4.5, area, "pl-lab pl-area " + k + (anim ? " pl-fade" : ""), { "text-anchor": "middle" });
    }
    const area = (f) => P.num(f[0] / f[1]);
    /** The squares on both legs and on the slanted side: the Pythagorean theorem on the grid (8.26, 8.27). */
    function squares(a, b, anim) {
        const c = [b[0], a[1]], d = P.dist(a, b), sq = (v) => P.num(Math.round(v * v * 1e6) / 1e6);
        if (!d.dx || !d.dy) return;
        square(a, c, b, "x", sq(d.dx), anim); square(c, b, a, "y", sq(d.dy), anim); square(a, b, c, "a", area(d.d2), anim);
    }
    /** The slope as a staircase of lowest-terms steps from a to b. */
    function stairs(a, b, anim) {
        const stp = P.stepsOf(a, b); if (!stp) return;
        const gap = Math.min(0.7, 2.4 / stp.n);
        for (let i = 0; i < stp.n; i++) {
            const u = [a[0] + i * stp.run, a[1] + i * stp.rise], c = [u[0] + stp.run, u[1]], v = [c[0], c[1] + stp.rise];
            s("line", { x1: X(u[0]), y1: Y(u[1]), x2: X(c[0]), y2: Y(c[1]), pathLength: 1, class: "pl-st x" + (anim ? " pl-draw" : ""), style: anim ? "animation-delay:" + (i * gap) + "s" : "" }, lay);
            s("line", { x1: X(c[0]), y1: Y(c[1]), x2: X(v[0]), y2: Y(v[1]), pathLength: 1, class: "pl-st y" + (anim ? " pl-draw" : ""), style: anim ? "animation-delay:" + (i * gap + gap / 2) + "s" : "" }, lay);
            if (i !== Math.floor(stp.n / 2)) continue;   // the words go on the middle step, clear of the pins' labels
            txt(marks, X((u[0] + c[0]) / 2), Y(u[1]) + (stp.rise > 0 ? 15 : -7), "run " + P.num(stp.run), "pl-lab x" + (anim ? " pl-fade" : ""), { "text-anchor": "middle" });
            const right = stp.run > 0 ? c[0] < R - 3 : c[0] < -R + 4;   // beside the climb, never off the edge
            txt(marks, X(c[0]) + (right ? 6 : -6), Y((c[1] + v[1]) / 2) + 4, "rise " + P.num(stp.rise), "pl-lab y" + (anim ? " pl-fade" : ""), { "text-anchor": right ? "start" : "end" });
        }
    }
    /** The midpoint: a tick on each half (the halves are equal) and the point itself. */
    function middle(a, b, anim) {
        const m = P.midpoint(a, b);
        [[a, m], [m, b]].forEach(([u, v]) => {
            const L = Math.hypot(X(v[0]) - X(u[0]), Y(v[1]) - Y(u[1])) || 1, cx = (X(u[0]) + X(v[0])) / 2, cy = (Y(u[1]) + Y(v[1])) / 2;
            const nx = -(Y(v[1]) - Y(u[1])) / L * 6, ny = (X(v[0]) - X(u[0])) / L * 6;
            s("line", { x1: cx - nx, y1: cy - ny, x2: cx + nx, y2: cy + ny, class: "pl-tick" + (anim ? " pl-fade" : "") }, lay);
        });
        dot(m[0], m[1], "mid", "M " + P.ptText(m), 5.5, a).classList.add("pl-pulse");
    }
    /** The line through two pins, across the whole grid, and where it crosses the y-axis (b, 8.9). */
    function through(a, b, anim) {
        const f = anim ? " pl-fade" : "";
        if (a[0] === b[0]) { s("line", { x1: X(a[0]), y1: Y(-R - 2), x2: X(a[0]), y2: Y(R + 2), class: "pl-thru" + f }, lay); return; }
        const m = (b[1] - a[1]) / (b[0] - a[0]), y = (x) => a[1] + m * (x - a[0]);
        s("line", { x1: X(-R - 2), y1: Y(y(-R - 2)), x2: X(R + 2), y2: Y(y(R + 2)), class: "pl-thru" + f }, lay);
        const L = P.lineThrough(a, b), c = L.b[0] / L.b[1];
        if (Math.abs(c) <= R && !same([0, c], a) && !same([0, c], b)) dot(0, c, "yint" + f, "(0, " + P.frText(L.b) + ")", 4.5, mean([a, b]));
    }
    /** A flip: the point travels straight across the axis to its image. */
    function flip(a, key, anim) {
        const im = key === "fx" ? P.reflectX(a) : P.reflectY(a);
        if (same(im, a)) return;
        seg(a, im, "pl-fl");
        const c = dot(im[0], im[1], "trav", P.ptText(im), 5.5, a);
        if (anim && !calm()) {
            s("animate", { attributeName: "cx", from: X(a[0]), to: X(im[0]), dur: "0.7s", fill: "freeze" }, c);
            s("animate", { attributeName: "cy", from: Y(a[1]), to: Y(im[1]), dur: "0.7s", fill: "freeze" }, c);
        }
    }
    /** Where the point is: its quadrant shaded, or the axis it is on. */
    function whereIs(a, anim) {
        const [x, y] = a, f = anim ? " pl-fade" : "";
        if (!x && !y) { s("circle", { cx: X(0), cy: Y(0), r: 16, class: "pl-shade" + f }, lay); return; }
        if (!x) { s("line", { x1: X(0), y1: Y(-R), x2: X(0), y2: Y(R), class: "pl-axhi" + f }, lay); return; }
        if (!y) { s("line", { x1: X(-R), y1: Y(0), x2: X(R), y2: Y(0), class: "pl-axhi" + f }, lay); return; }
        s("rect", { x: X(x > 0 ? 0 : -R), y: Y(y > 0 ? R : 0), width: X(R) - X(0), height: Y(0) - Y(R), class: "pl-shade" + f }, lay);
    }
    /** Straight out of the corner a, between the squares on its two sides (b and c are the other corners). */
    function gap(a, b, c) {
        const out = (u, o) => {
            let n = [-(u[1] - a[1]), u[0] - a[0]];
            if (n[0] * (o[0] - a[0]) + n[1] * (o[1] - a[1]) > 0) n = [-n[0], -n[1]];
            const L = Math.hypot(n[0], n[1]) || 1; return [n[0] / L, n[1] / L];
        };
        const m = out(b, c), n = out(c, b), v = [m[0] + n[0], m[1] + n[1]], L = Math.hypot(v[0], v[1]) || 1;
        return [v[0] / L, v[1] / L];
    }
    /** The converse on the grid: a square on every side, the two shorter green and the longest amber, and the corner
        marked when it is a right angle. */
    function triSquares(T, anim) {
        T.s.forEach((sd, i) => square(sd.u, sd.v, sd.o, i < 2 ? "s" : "a", area(sd.d.d2), anim));
        if (!T.right) return;
        const c = T.s[2].o, [u, v] = [T.s[2].u, T.s[2].v].map((q) => { const dx = X(q[0]) - X(c[0]), dy = Y(q[1]) - Y(c[1]), L = Math.hypot(dx, dy) || 1; return [dx / L * 9, dy / L * 9]; });
        s("polyline", { points: [[X(c[0]) + u[0], Y(c[1]) + u[1]], [X(c[0]) + u[0] + v[0], Y(c[1]) + u[1] + v[1]], [X(c[0]) + v[0], Y(c[1]) + v[1]]].map((q) => q.join(",")).join(" "), class: "pl-ra" + (anim ? " pl-fade" : "") }, lay);
    }
    /** Paint the grid. pos.img: where the images are drawn (part-way through a glide while moving). pop: new pins. */
    function paint(V, pos, anim, moving, pop) {
        clear(lay); clear(marks); gridG.style.opacity = "";   // a drop or a rise cut short by a change leaves no faded grid
        p.root.classList.remove("pl-gx", "pl-gy");   // the legs under the pointer are new: they light again when it moves
        if (V.m === "map") {
            if (V.ln) {   // the line layer
                const m = V.lm[0] / V.lm[1], b = V.lb[0] / V.lb[1], f = (x) => m * x + b;
                s("line", { x1: X(-R - 2), y1: Y(f(-R - 2)), x2: X(R + 2), y2: Y(f(R + 2)), class: "pl-line" }, lay);
            }
            const ps = P.picked(V), q = ps.map(xy), sh = moving ? null : V.sh;
            if (q.length === 1) {
                const a = q[0];
                if (sh === "where") whereIs(a, anim);
                if (a[0] || a[1]) { legs([0, 0], a); seg([0, 0], a, "pl-hyp" + (sh === "o" ? " on" : "")); }
                if (sh === "o") squares([0, 0], a, anim);
                if (sh === "fx" || sh === "fy") flip(a, sh, anim);
            } else if (q.length === 2) {
                const [a, b] = q;
                if (sh === "line") through(a, b, anim);
                legs(a, b); seg(a, b, "pl-hyp" + (sh === "dist" ? " on" : ""));
                if (sh === "dist") squares(a, b, anim);
                if (sh === "slope") stairs(a, b, anim);
                if (sh === "mid") middle(a, b, anim);
                else { const mid = P.midpoint(a, b); s("circle", { cx: X(mid[0]), cy: Y(mid[1]), r: 4, class: "pl-mid" }, marks); }
            } else if (q.length === 3) {
                const T = P.triangle(ps);
                s("polygon", { points: pts(q), class: "pl-tri" }, lay);
                if (!T.line) {
                    const i = ["s0", "s1", "s2"].indexOf(sh);
                    if (i >= 0) { const sd = T.sides[i]; legs(sd.u, sd.v); seg(sd.u, sd.v, "pl-hyp on"); squares(sd.u, sd.v, anim); }
                    if (sh === "right") triSquares(T, anim);
                }
            }
            if (pos.img && pos.img.length === ps.length) {   // the images, lilac, with primes
                const I = pos.img;
                if (I.length === 3) s("polygon", { points: pts(I), class: "pl-img" }, lay);
                if (I.length === 2) seg(I[0], I[1], "pl-img");
                const ic = I.length > 1 ? mean(I) : q[0];
                I.forEach((v, i) => dot(v[0], v[1], "img", ps[i].id + "′", 5.5, ic));
            }
            const pc = q.length > 1 ? mean(q) : null;
            // With a square on every side, a corner keeps just its letter, out in the gap between its two squares,
            // so it never covers a square's area.
            const bare = q.length === 3 && sh === "right" && !P.triangle(ps).line;
            for (const pin of V.pins) {
                const on = V.sel.includes(pin.id), i = ps.indexOf(pin);
                if (on && bare) {
                    const a = q[i], g = gap(a, q[(i + 1) % 3], q[(i + 2) % 3]);
                    const lx = Math.min(PX - 8, Math.max(8, X(a[0]) + g[0] * 15)), ly = Math.min(PX - 4, Math.max(14, Y(a[1]) - g[1] * 15 + 5));
                    txt(marks, lx, ly, pin.id, "pl-lab main", { "text-anchor": "middle" });
                }
                const c = dot(pin.x, pin.y, on ? "main" : "pin", on ? (bare ? "" : pin.id + P.ptText(xy(pin))) : pin.id, on ? 6.5 : 5, on ? pc : null);
                c.dataset.pin = pin.id;
                if (pop && pop.has(pin.id)) c.classList.add("pl-pop");
            }
        }
        if (V.m === "find" && V.bl && V.a) { const c = dot(V.a[0], V.a[1], "main pl-mine", "", 8); if (anim) c.classList.add("pl-pop"); }   // the blank copy: no label
        if (V.m === "find" && V.t && V.a) {
            const a = V.a, hit = a[0] === V.t[0] && a[1] === V.t[1];
            if (!hit) { s("line", { x1: X(a[0]), y1: Y(a[1]), x2: X(V.t[0]), y2: Y(V.t[1]), class: "pl-miss" }, lay); dot(V.t[0], V.t[1], "goal", P.ptText(V.t)); }
            dot(a[0], a[1], hit ? "goal" : "main", hit ? P.ptText(a) : "");
        }
        /* the keyboard ring */
        if (cur && document.activeElement === svg && svg.matches(":focus-visible")) s("circle", { cx: X(cur[0]), cy: Y(cur[1]), r: 11, class: "pl-cur" }, marks);
    }
    /* Phase 3: the pins part-way to the x-axis (f = 1 where they are, 0 on the axis), the grid fading with them. The pins
       that go to the number line keep their letters; the rest fade out. */
    function flatten(V, f, keep) {
        clear(lay); clear(marks);
        gridG.style.opacity = String(0.15 + 0.85 * f);
        s("line", { x1: X(-R), y1: Y(0), x2: X(R), y2: Y(0), class: "pl-axhi" }, lay);
        for (const pin of V.pins) { const on = keep.has(pin.id), c = dot(pin.x, pin.y * f, on ? "main" : "pin", on ? pin.id : "", on ? 6.5 : 5); c.dataset.pin = pin.id; if (!on) c.style.opacity = String(f); }
    }
    /** Zoom into the x-axis: the pins drop onto the axis (on this screen), then the plane turns into the number line. */
    let handing = false;
    function zoomX() {
        const V = st(); if (handing || V.m !== "map" || !ctx.hand.ok()) return;
        clearTimeout(saveT); saveT = 0;   // the hand-off's one save carries a tap still waiting
        const C = P.planeCarry(V), keep = new Set(C.pins.map((q) => q.id).concat(C.same.map((x) => x[0])));
        const go = () => { handing = false; p.busy = false; gridG.style.opacity = ""; ctx.hand.zoomX(C); };
        if (calm()) { go(); return; }
        handing = true; p.busy = true; cancelAnimationFrame(raf);
        const t0 = performance.now();
        const step = (t) => { const k = Math.min(1, (t - t0) / SQUASH), e = 1 - (1 - k) ** 3; flatten(V, 1 - e, keep); if (k < 1 && svg.isConnected) raf = requestAnimationFrame(step); else go(); };
        raf = requestAnimationFrame(step);
    }
    /* New pins pop in. Images glide out from the picked pins when a move is chosen (or the picks change under it), and
       from where they were when the slide changes. Anything else is drawn at once. */
    let shown = null, shownKey = "", shownIds = null, raf = 0, lastVis = "", seenHz = 0;
    function draw(V) {
        side(V);
        const vis = JSON.stringify([V.m, V.pins, V.sel, V.sh, V.t, V.a, V.ln, V.lm, V.lb, V.mv, V.sl]), fresh = vis !== lastVis, first = !lastVis;
        lastVis = vis;
        /* Back from the number line (hz new on this screen, and recent): the pins rise from the x-axis to where they were */
        const back = !!V.hz && V.hz !== seenHz && Math.abs(Date.now() - V.hz) < HAND_MS && V.m === "map" && !calm();
        if (V.hz) seenHz = V.hz;
        if (back) {
            cancelAnimationFrame(raf); shownIds = V.pins.map((pin) => pin.id); shownKey = ""; shown = null;
            const keep = new Set(shownIds), t0 = performance.now();
            const step = (t) => {
                const k = Math.min(1, (t - t0) / SQUASH), e = 1 - (1 - k) ** 3;
                if (k >= 1 || !svg.isConnected) { gridG.style.opacity = ""; const W = st(); lastVis = ""; draw(W); return; }
                flatten(V, e, keep); raf = requestAnimationFrame(step);
            };
            flatten(V, 0, keep); raf = requestAnimationFrame(step);
            return;
        }
        const mv = P.planeMoves(V), to = mv ? mv.rows.map((r) => r.to) : null, key = mv ? V.mv + "|" + V.sel.join("") : "";
        const ids = V.pins.map((pin) => pin.id);
        let pop = fresh && shownIds ? new Set(ids.filter((id) => !shownIds.includes(id))) : null;
        shownIds = ids;
        cancelAnimationFrame(raf);
        let from = null;
        if (fresh && !first && to && !calm()) from = key === shownKey ? (shown && shown.length === to.length ? shown : null) : mv.rows.map((r) => r.from);
        shownKey = key;
        if (!from || from.every((f, i) => same(f, to[i]))) { shown = to; paint(V, { img: to }, fresh, false, pop); return; }
        pop = null;   // a pin that appears while images glide is simply drawn
        const t0 = performance.now();
        const step = (t) => {
            const k = Math.min(1, (t - t0) / GLIDE), e = 1 - (1 - k) ** 3;
            if (k >= 1 || !svg.isConnected) { shown = to; paint(V, { img: to }, true, false, null); return; }
            shown = to.map((g, i) => [from[i][0] + (g[0] - from[i][0]) * e, from[i][1] + (g[1] - from[i][1]) * e]);
            paint(V, { img: shown }, false, true, null);
            raf = requestAnimationFrame(step);
        };
        paint(V, { img: from }, false, true, null);
        raf = requestAnimationFrame(step);
    }
    /** The side: where the last tap was, the big line, each fact, and the moves. */
    function parts(el, list) { (list || []).forEach(([t, k]) => el.appendChild(k ? h("span", "pl-k" + k, t) : document.createTextNode(t))); }
    /* The facts, the where box and the moves table are rebuilt only when what they say changes: a save coming back (or
       another screen's) with the same state leaves the buttons alone, so a tap on a fact is never lost mid-click. */
    const built = {};
    const changed = (key, val) => { const j = JSON.stringify(val); if (built[key] === j) return false; built[key] = j; return true; };
    function side(V) {
        const bl = V.m === "find" && !!V.bl;
        p.root.classList.toggle("pl-bl", bl);
        blindBox.hidden = !bl;
        if (bl) {   // the blank copy: one line, and nothing else (no coordinates, no facts, no controls)
            blindBox.textContent = V.a ? "Your point is placed. Tap another spot to move it, then tap Send my point." : "Tap the grid to place your point.";
            [whereBox, big, facts, handRow, movesBox, modes, findRow, lays, lf, tools].forEach((e) => { e.hidden = true; });
            svg.setAttribute("aria-label", "Coordinate plane from −10 to 10. " + (V.a ? "Your point is placed. " : "") + "Tap to place your point, or use the arrow keys and Enter.");
            return;
        }
        [big, modes, lays, tools].forEach((e) => { e.hidden = false; });
        const r = P.planeRows(V), map = V.m === "map", ps = P.picked(V);
        const wp = P.planeWhere(V), mv = map && P.planeMoves(V);
        if (changed("where", wp)) { clear(whereBox); if (wp) parts(whereBox, wp); }
        whereBox.hidden = !wp || !!mv;   // while a move is up, the side is about the move
        big.textContent = r.big; big.classList.toggle("done", r.tone === "green"); big.dataset.tone = r.tone;
        if (changed("facts", [r.rows, r.rich])) facts.replaceChildren(...factEls(r));
        facts.hidden = !r.rows.length;
        /* moves */
        movesBox.hidden = !map || !ps.length;
        const can = ctx.hand.ok();
        bLineX.hidden = !can || !map || ps.length !== 2;
        bPyth.hidden = !can || !map || !P.planePythHand(V);
        handRow.hidden = bLineX.hidden && bPyth.hidden;
        bZoom.hidden = !can || !map;
        Object.entries(mvB).forEach(([m, b]) => b.setAttribute("aria-pressed", String(m === V.mv)));
        slRow.hidden = V.mv !== "slide"; slX.refresh(); slY.refresh();
        bKeep.hidden = !mv;
        if (changed("moves", mv)) mvOut.replaceChildren(...(mv ? moveEls(mv) : []));
        /* the map's controls */
        Object.entries(modeB).forEach(([m, b]) => b.setAttribute("aria-pressed", String(m === V.m)));
        findRow.hidden = V.m !== "find";
        count.textContent = V.tries ? "Class found " + V.hit + (V.hit === 1 ? " point" : " points") : "";
        tLine.setAttribute("aria-pressed", String(V.ln)); tLine.hidden = !map; lf.hidden = !V.ln || !map;
        sn1.setAttribute("aria-pressed", String(V.sn === 1)); sn2.setAttribute("aria-pressed", String(V.sn === 2));
        if (V.ln) lin.placeholder = P.lineText(V.lm, V.lb);
        bUnpick.hidden = bRemove.hidden = bClear.hidden = !map; bUnpick.disabled = bRemove.disabled = !ps.length; bClear.disabled = !V.pins.length;
        if (!map || !V.pins.length) disarm();
        bReset.hidden = map || !V.tries;
        svg.setAttribute("aria-label", "Coordinate plane from −10 to 10. " + r.big + ". " + (map ? "Tap to drop a pin, or tap a pin to pick it." : "Tap the point."));
    }
    /** Each fact as a label and a value; a fact that can be drawn is a button, in colour. */
    function factEls(r) {
        const out = [];
        r.rows.forEach(([lab, v], i) => {
            const rich = r.rich && r.rich[i];
            if (lab) out.push(h("dt", rich ? "pl-dtb" : null, lab));
            const dd = h("dd", lab ? null : "pl-wide");
            if (rich) {
                const b = h("button", "pl-fb"); b.type = "button"; b.dataset.f = rich.key; b.setAttribute("aria-pressed", String(rich.on));
                b.title = rich.on ? "Take it off the grid" : "Show it on the grid";
                parts(b, rich.parts);
                if (rich.extra) { const ex = h("small", "pl-ex"); parts(ex, rich.extra); b.appendChild(ex); }
                dd.appendChild(b);
            } else dd.textContent = v;
            out.push(dd);
        });
        return out;
    }
    /** The move's name and rule, the table of pins and images, and what stays the same. */
    function moveEls(mv) {
        const rule = h("div", "pl-rule"); rule.append(h("b", null, mv.name), h("span", "pl-ki", mv.rule));
        const tb = h("div", "pl-map");
        mv.rows.forEach((row) => { const d = h("div", row.off ? "off" : null); d.append(h("span", null, row.id + " " + P.ptText(row.from)), h("span", "pl-arr", "→"), h("span", "pl-ki", row.id + "′ " + P.ptText(row.to))); tb.appendChild(d); });
        const out = [rule, tb];
        if (mv.same) out.push(h("p", "pl-same", "Lengths stay the same: " + mv.same));
        if (mv.off) out.push(h("p", "pl-off", "Part of the image is off the grid" + (mv.rows.some((x) => !x.off) ? ": only the images on the grid can be kept." : ".")));
        return out;
    }
    /* The side is capped at the height of the map and its controls, so the panel never grows past them on the board;
       when the two sit one above the other (a narrow panel) there is no cap. */
    /* Measured only while the panel is on the page: a sync runs while the board has it lifted off (height 0), and it is
       put back within the same frame, too soon for the observer to see a change, so a cap worked out then would be lost. */
    const cap = () => { if (!p.main.isConnected || !p.main.offsetHeight) return; const stacked = p.side.offsetTop > p.main.offsetTop + 8; p.side.style.maxHeight = stacked ? "" : p.main.offsetHeight + "px"; };
    if (typeof ResizeObserver === "function") new ResizeObserver(cap).observe(p.main);
    p.sync = () => { draw(st()); refocus(); cap(); requestAnimationFrame(cap); };
    return p;
}
