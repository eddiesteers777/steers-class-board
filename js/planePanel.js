/* Plane explorer (Math tools, "plane"): the panel. The model is js/planeCore.js; the state is S.tools.mt.plane.
   Dec 15 (Eddie, from MapTap's Explore globe): tap anywhere on the grid and the side says exactly what is there.
   A tap snaps to the grid and shows at once; it is saved (one small change to the shared board state) once the taps
   stop for 0.7 s, so quick taps in Find it cost one save, and the board and the Remote then show the same point.
   Keyboard: Tab to the grid, arrow keys move a ring, Enter or Space taps there.
   Nothing about a student is saved: Find it keeps only a class count on the board.
   Phase 1 (Dec 15): sideways is blue and up-down is pink, in the drawing and in the facts; pointing at a leg lights the
   matching number and the other way round. Tapping a fact draws it on the grid (state sh, so the board shows it too):
   squares on the sides, the slope staircase, the midpoint, a flip, where the point is. A point glides to a new spot.
   A drawing animates only when it is new on this screen: the same state drawn again (the save coming back, a blur)
   draws it still, so nothing replays. */

const R = 10, PX = 330, QUIET = 700, GLIDE = 380;
const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const same = (u, v) => !!u && !!v && u[0] === v[0] && u[1] === v[1];

/** ctx: { shell, h, btn, st, save, s, txt, svgPt, clear, grid, M } from js/manipPanels.js */
export function makePlane(k, ctx, P) {
    const { h, btn, s, txt, clear } = ctx;
    const st = () => ctx.st(k), save = ctx.save;
    const p = ctx.shell(k);

    /* ---- the grid ---- */
    const svg = s("svg", { viewBox: "0 0 " + PX + " " + PX, class: "mt-svg pl-svg", role: "application", tabindex: "0", "aria-label": "Coordinate plane from −10 to 10. Tap a point, or use the arrow keys and Enter." });
    const G = ctx.grid(svg, R, PX, 2);
    const clip = s("clipPath", { id: "mtPlClip" }, s("defs", null, svg));
    s("rect", { x: G.X(-R), y: G.Y(R), width: G.X(R) - G.X(-R), height: G.Y(-R) - G.Y(R) }, clip);
    const lay = s("g", { "clip-path": "url(#mtPlClip)" }, svg);
    const marks = s("g", null, svg);
    /* a tap shows at once and is saved once the taps stop; a button saves at once (and takes any tap waiting with it) */
    let saveT = 0, cur = null;
    const flush = () => { if (saveT) { clearTimeout(saveT); saveT = 0; save(); } };
    const saveNow = () => { clearTimeout(saveT); saveT = 0; save(); };
    function tapAt(x, y) {
        const V = st();
        if (!P.planeTap(V, x, y)) { p.say("Tap Next point to get a point to find.", "amber"); return; }
        p.say(""); cur = [x, y]; draw(V);
        clearTimeout(saveT); saveT = setTimeout(() => { saveT = 0; save(); }, QUIET);
    }
    svg.addEventListener("click", (e) => {
        const q = ctx.svgPt(svg, e), V = st(), ux = G.ux(q.x), uy = G.uy(q.y);
        if (Math.abs(ux) > R + 0.5 || Math.abs(uy) > R + 0.5) return;   // a tap on the margin labels
        tapAt(P.snap(ux, V.sn), P.snap(uy, V.sn));
    });
    function onKey(e) {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], V = st();
        if (!d && e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault(); e.stopPropagation();   // the board's own arrow / Space keys change slides: not while on the grid
        if (!cur) cur = V.a && V.m !== "find" ? V.a.slice() : [0, 0];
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
    const big = h("div", "mt-eq pl-big");
    const facts = h("dl", "pl-facts");
    const modes = h("div", "mt-row"), modeB = {};
    [["pt", "Explore"], ["two", "Two points"], ["find", "Find it"]].forEach(([m, lab]) => {
        modeB[m] = btn(lab, "mt-chip", () => { flush(); if (P.planeMode(st(), m)) { p.say(""); saveNow(); } }, { pt: "Tap a point to see what is there", two: "Tap two points: distance, slope and midpoint", find: "The board names a point; tap it" }[m]);
        modes.appendChild(modeB[m]);
    });
    const findRow = h("div", "mt-row pl-find");
    const bNext = btn("Next point", "mt-go", () => { flush(); P.planeNext(st()); p.say(""); saveNow(); }, "A new point to find");
    const count = h("span", "pl-count");
    findRow.append(bNext, count);
    const lays = h("div", "mt-row");
    const tLine = btn("Line", "mt-chip", () => { const V = st(); V.ln = !V.ln; saveNow(); }, "Show a line and check points against it");
    const tRef = btn("Reflections", "mt-chip", () => { const V = st(); V.rf = !V.rf; if (!V.rf && (V.sh === "fx" || V.sh === "fy")) V.sh = null; saveNow(); }, "Show the point flipped over each axis");
    const snapW = h("span", "mt-step pl-snap"); snapW.appendChild(h("span", "mt-sl", "Snap"));
    const sn1 = btn("Whole", "mt-chip", () => setSnap(1), "Taps snap to whole numbers"), sn2 = btn("Halves", "mt-chip", () => setSnap(2), "Taps snap to halves");
    snapW.append(sn1, sn2);
    lays.append(tLine, tRef, snapW);
    const lf = h("form", "mt-row pl-lf"), lin = h("input", "mt-in");
    lin.id = "mtPlLine"; lin.type = "text"; lin.autocomplete = "off"; lin.spellcheck = false; lin.maxLength = 30; lin.placeholder = "y = 2x − 1"; lin.setAttribute("aria-label", "The line, as y = mx + b");
    lf.append(lin, btn("Set", "", () => lf.requestSubmit(), "Set the line"));
    lf.onsubmit = (e) => {
        e.preventDefault(); const r = P.parseLine(lin.value);
        if (r.err) { p.say(r.err, "amber"); return; }
        const V = st(); V.lm = r.m; V.lb = r.b; V.ln = true; lin.value = ""; lin.blur(); p.say("Line set: " + P.lineText(r.m, r.b)); saveNow();
    };
    const tools = h("div", "mt-row");
    tools.append(btn("Start over", "", () => { Object.assign(st(), P.planeDefault()); cur = null; p.say(""); saveNow(); }, "Back to the first point"));
    p.main.append(svg); p.side.append(big, facts, modes, findRow, lays, lf, tools, p.note);
    facts.addEventListener("click", (e) => {
        const t = e.target.closest(".pl-fb") || (e.target.closest("dt.pl-dtb") && e.target.closest("dt").nextElementSibling.querySelector(".pl-fb"));
        if (!t) return;
        flush(); if (P.planeShow(st(), t.dataset.f)) saveNow();
    });
    const LIGHT = { o: 1, dist: 1, slope: 1 };   // the facts whose numbers are the two legs
    facts.addEventListener("pointerover", (e) => { const t = e.target.closest("dd, dt"), b = t && (t.querySelector(".pl-fb") || (t.nextElementSibling && t.nextElementSibling.querySelector && t.nextElementSibling.querySelector(".pl-fb"))); const on = !!b && !!LIGHT[b.dataset.f]; p.root.classList.toggle("pl-gx", on); p.root.classList.toggle("pl-gy", on); });
    facts.addEventListener("pointerleave", () => p.root.classList.remove("pl-gx", "pl-gy"));
    function setSnap(n) { flush(); const V = st(); if (V.sn === n) return; V.sn = n; if (V.m === "find") P.planeNext(V); saveNow(); }

    /* ---- drawing ---- */
    const X = (v) => G.X(v), Y = (v) => G.Y(v);
    const pts = (list) => list.map((v) => X(v[0]) + "," + Y(v[1])).join(" ");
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
    /** The two legs: blue sideways from a to the corner, pink up-down from the corner to b. Point at one to light its number. */
    function legs(a, b) {
        const c = [b[0], a[1]];
        [["x", a, c], ["y", c, b]].forEach(([k, u, v]) => {
            if (same(u, v)) return;
            const at = { x1: X(u[0]), y1: Y(u[1]), x2: X(v[0]), y2: Y(v[1]) };
            s("line", Object.assign({ class: "pl-leg " + k }, at), lay);
            const hit = s("line", Object.assign({ class: "pl-hit" }, at), lay);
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
    /** The squares on both legs and on the slanted side: the Pythagorean theorem on the grid (8.26, 8.27). */
    function squares(a, b, anim) {
        const c = [b[0], a[1]], d = P.dist(a, b), sq = (v) => P.num(Math.round(v * v * 1e6) / 1e6);
        if (!d.dx || !d.dy) return;
        square(a, c, b, "x", sq(d.dx), anim); square(c, b, a, "y", sq(d.dy), anim); square(a, b, c, "a", P.num(d.d2[0] / d.d2[1]), anim);
    }
    /** The slope as a staircase of lowest-terms steps from a to b. */
    function stairs(a, b, anim) {
        const stp = P.stepsOf(a, b); if (!stp) return;
        const gap = Math.min(0.7, 2.4 / stp.n);
        for (let i = 0; i < stp.n; i++) {
            const u = [a[0] + i * stp.run, a[1] + i * stp.rise], c = [u[0] + stp.run, u[1]], v = [c[0], c[1] + stp.rise];
            s("line", { x1: X(u[0]), y1: Y(u[1]), x2: X(c[0]), y2: Y(c[1]), pathLength: 1, class: "pl-st x" + (anim ? " pl-draw" : ""), style: anim ? "animation-delay:" + (i * gap) + "s" : "" }, lay);
            s("line", { x1: X(c[0]), y1: Y(c[1]), x2: X(v[0]), y2: Y(v[1]), pathLength: 1, class: "pl-st y" + (anim ? " pl-draw" : ""), style: anim ? "animation-delay:" + (i * gap + gap / 2) + "s" : "" }, lay);
            if (i !== Math.floor(stp.n / 2)) continue;   // the words go on the middle step, clear of A's and B's labels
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
    /** A flip: the point travels straight across the axis to its image. */
    function flip(a, key, anim) {
        const im = key === "fx" ? P.reflectX(a) : P.reflectY(a);
        if (same(im, a)) return;
        s("line", { x1: X(a[0]), y1: Y(a[1]), x2: X(im[0]), y2: Y(im[1]), class: "pl-fl" }, lay);
        const c = s("circle", { cx: X(im[0]), cy: Y(im[1]), r: 5.5, class: "pl-dot trav" }, marks);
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
    /** Paint the grid with the points at pos (they may be part-way through a glide). A drawn fact waits for the glide. */
    function paint(V, pos, anim, moving) {
        clear(lay); clear(marks);
        p.root.classList.remove("pl-gx", "pl-gy");   // the legs under the pointer are new: they light again when it moves
        if (V.ln && V.m !== "find") {   // the line layer
            const m = V.lm[0] / V.lm[1], b = V.lb[0] / V.lb[1], f = (x) => m * x + b;
            s("line", { x1: X(-R - 2), y1: Y(f(-R - 2)), x2: X(R + 2), y2: Y(f(R + 2)), class: "pl-line" }, lay);
        }
        const a = pos.a, A = V.a, sh = moving ? null : V.sh;
        if (V.m === "pt" && a) {
            if (sh === "where") whereIs(A, anim);
            if (a[0] || a[1]) { legs([0, 0], a); s("line", { x1: X(0), y1: Y(0), x2: X(a[0]), y2: Y(a[1]), class: "pl-hyp" + (sh === "o" ? " on" : "") }, lay); }
            if (sh === "o") squares([0, 0], A, anim);
            if (V.rf) {
                const fx = P.reflectX(a), fy = P.reflectY(a);
                dot(fx[0], fx[1], "ghost", P.ptText(P.reflectX(A)), 5.5); dot(fy[0], fy[1], "ghost", P.ptText(P.reflectY(A)), 5.5);
                if (sh === "fx" || sh === "fy") flip(A, sh, anim);
            }
            dot(a[0], a[1], "main", P.ptText(A));
        }
        if (V.m === "two" && a) {
            const b = V.b && pos.b;
            if (b) {
                legs(a, b);
                s("line", { x1: X(a[0]), y1: Y(a[1]), x2: X(b[0]), y2: Y(b[1]), class: "pl-hyp" + (sh === "dist" ? " on" : "") }, lay);
                if (sh === "dist") squares(A, V.b, anim);
                if (sh === "slope") stairs(A, V.b, anim);
                if (sh === "mid") middle(A, V.b, anim);
                else { const mid = P.midpoint(a, b); s("circle", { cx: X(mid[0]), cy: Y(mid[1]), r: 4, class: "pl-mid" }, marks); }
                dot(b[0], b[1], "main", "B" + P.ptText(V.b), 0, a);
            }
            dot(a[0], a[1], "main", "A" + P.ptText(A), 0, b || null);
        }
        if (V.m === "find" && V.t && a) {
            const hit = a[0] === V.t[0] && a[1] === V.t[1];
            if (!hit) { s("line", { x1: X(a[0]), y1: Y(a[1]), x2: X(V.t[0]), y2: Y(V.t[1]), class: "pl-miss" }, lay); dot(V.t[0], V.t[1], "goal", P.ptText(V.t)); }
            dot(a[0], a[1], hit ? "goal" : "main", hit ? P.ptText(a) : "");
        }
        /* the keyboard ring */
        if (cur && document.activeElement === svg && svg.matches(":focus-visible")) s("circle", { cx: X(cur[0]), cy: Y(cur[1]), r: 11, class: "pl-cur" }, marks);
    }
    /* A new spot glides from where the point was drawn; anything else is drawn at once. */
    let shown = null, raf = 0, lastVis = "";
    function draw(V) {
        side(V);
        const vis = JSON.stringify([V.m, V.a, V.b, V.sh, V.rf, V.t, V.ln, V.lm, V.lb]), fresh = vis !== lastVis;
        lastVis = vis;
        const to = { a: V.a && V.a.slice(), b: V.b && V.b.slice() }, from = shown;
        cancelAnimationFrame(raf);
        const moves = fresh && from && V.m !== "find" && ((from.a && to.a && !same(from.a, to.a)) || (from.b && to.b && !same(from.b, to.b)));
        if (!moves || calm()) { shown = to; paint(V, to, fresh, false); return; }
        const t0 = performance.now();
        const step = (t) => {
            const k = Math.min(1, (t - t0) / GLIDE), e = 1 - (1 - k) ** 3;
            const mix = (f, g) => (f && g ? [f[0] + (g[0] - f[0]) * e, f[1] + (g[1] - f[1]) * e] : g);
            if (k >= 1 || !svg.isConnected) { shown = to; paint(V, to, true, false); return; }
            shown = { a: mix(from.a, to.a), b: mix(from.b, to.b) };
            paint(V, shown, false, true);
            raf = requestAnimationFrame(step);
        };
        paint(V, from, false, true);
        raf = requestAnimationFrame(step);
    }
    /** The side: the big line, then each fact. A fact that can be drawn is a button, in colour. */
    function parts(el, list) { (list || []).forEach(([t, k]) => el.appendChild(k ? h("span", "pl-k" + k, t) : document.createTextNode(t))); }
    function side(V) {
        const r = P.planeRows(V);
        big.textContent = r.big; big.classList.toggle("done", r.tone === "green"); big.dataset.tone = r.tone;
        clear(facts);
        r.rows.forEach(([lab, v], i) => {
            const rich = r.rich && r.rich[i];
            if (lab) facts.appendChild(h("dt", rich ? "pl-dtb" : null, lab));
            const dd = h("dd", lab ? null : "pl-wide");
            if (rich) {
                const b = h("button", "pl-fb"); b.type = "button"; b.dataset.f = rich.key; b.setAttribute("aria-pressed", String(rich.on));
                b.title = rich.on ? "Take it off the grid" : "Show it on the grid";
                parts(b, rich.parts);
                if (rich.extra) { const ex = h("small", "pl-ex"); parts(ex, rich.extra); b.appendChild(ex); }
                dd.appendChild(b);
            } else dd.textContent = v;
            facts.appendChild(dd);
        });
        facts.hidden = !r.rows.length;
        Object.entries(modeB).forEach(([m, b]) => b.setAttribute("aria-pressed", String(m === V.m)));
        findRow.hidden = V.m !== "find";
        count.textContent = V.tries ? "Class found " + V.hit + (V.hit === 1 ? " point" : " points") : "";
        tLine.setAttribute("aria-pressed", String(V.ln)); tRef.setAttribute("aria-pressed", String(V.rf));
        tLine.hidden = V.m === "find"; tRef.hidden = V.m !== "pt"; lf.hidden = !V.ln || V.m === "find";
        sn1.setAttribute("aria-pressed", String(V.sn === 1)); sn2.setAttribute("aria-pressed", String(V.sn === 2));
        if (V.ln) lin.placeholder = P.lineText(V.lm, V.lb);
        svg.setAttribute("aria-label", "Coordinate plane from −10 to 10. " + r.big + ". Tap a point.");
    }
    p.sync = () => { draw(st()); refocus(); };
    return p;
}
