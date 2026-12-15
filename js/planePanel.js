/* Plane explorer (Math tools, "plane"): the panel. The model is js/planeCore.js; the state is S.tools.mt.plane.
   Dec 15 (Eddie, from MapTap's Explore globe): tap anywhere on the grid and the side says exactly what is there.
   A tap snaps to the grid and shows at once; it is saved (one small change to the shared board state) once the taps
   stop for 0.7 s, so quick taps in Find it cost one save, and the board and the Remote then show the same point.
   Keyboard: Tab to the grid, arrow keys move a ring, Enter or Space taps there.
   Nothing about a student is saved: Find it keeps only a class count on the board. */

const R = 10, PX = 330, QUIET = 700;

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
    const tRef = btn("Reflections", "mt-chip", () => { const V = st(); V.rf = !V.rf; saveNow(); }, "Show the point flipped over each axis");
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
    function setSnap(n) { flush(); const V = st(); if (V.sn === n) return; V.sn = n; if (V.m === "find") P.planeNext(V); saveNow(); }

    /* ---- drawing ---- */
    const X = (v) => G.X(v), Y = (v) => G.Y(v);
    function dot(x, y, cls, label, r) {
        s("circle", { cx: X(x), cy: Y(y), r: r || 6.5, class: "pl-dot " + cls }, marks);
        if (label) {
            const right = x < R - 3, up = y < R - 1;
            txt(marks, X(x) + (right ? 9 : -9), Y(y) + (up ? -9 : 17), label, "pl-lab " + cls, { "text-anchor": right ? "start" : "end" });
        }
    }
    function draw(V) {
        clear(lay); clear(marks);
        /* the line layer */
        if (V.ln && V.m !== "find") {
            const m = V.lm[0] / V.lm[1], b = V.lb[0] / V.lb[1], f = (x) => m * x + b;
            s("line", { x1: X(-R - 2), y1: Y(f(-R - 2)), x2: X(R + 2), y2: Y(f(R + 2)), class: "pl-line" }, lay);
        }
        const a = V.a;
        if (V.m === "pt" && a) {
            if (a[0] || a[1]) {
                s("path", { d: "M" + X(0) + " " + Y(0) + " H" + X(a[0]) + " V" + Y(a[1]), class: "pl-leg" }, lay);
                s("line", { x1: X(0), y1: Y(0), x2: X(a[0]), y2: Y(a[1]), class: "pl-hyp" }, lay);
            }
            if (V.rf) { const fx = P.reflectX(a), fy = P.reflectY(a); dot(fx[0], fx[1], "ghost", P.ptText(fx), 5.5); dot(fy[0], fy[1], "ghost", P.ptText(fy), 5.5); }
            dot(a[0], a[1], "main", P.ptText(a));
        }
        if (V.m === "two" && a) {
            const b = V.b;
            if (b) {
                s("path", { d: "M" + X(a[0]) + " " + Y(a[1]) + " H" + X(b[0]) + " V" + Y(b[1]), class: "pl-leg" }, lay);
                s("line", { x1: X(a[0]), y1: Y(a[1]), x2: X(b[0]), y2: Y(b[1]), class: "pl-hyp" }, lay);
                const mid = P.midpoint(a, b); s("circle", { cx: X(mid[0]), cy: Y(mid[1]), r: 4, class: "pl-mid" }, marks);
                dot(b[0], b[1], "main", "B" + P.ptText(b));
            }
            dot(a[0], a[1], "main", "A" + P.ptText(a));
        }
        if (V.m === "find" && V.t && a) {
            const hit = a[0] === V.t[0] && a[1] === V.t[1];
            if (!hit) { s("line", { x1: X(a[0]), y1: Y(a[1]), x2: X(V.t[0]), y2: Y(V.t[1]), class: "pl-miss" }, lay); dot(V.t[0], V.t[1], "goal", P.ptText(V.t)); }
            dot(a[0], a[1], hit ? "goal" : "main", hit ? P.ptText(a) : "");
        }
        /* the keyboard ring */
        if (cur && document.activeElement === svg && svg.matches(":focus-visible")) s("circle", { cx: X(cur[0]), cy: Y(cur[1]), r: 11, class: "pl-cur" }, marks);
        /* the side */
        const r = P.planeRows(V);
        big.textContent = r.big; big.classList.toggle("done", r.tone === "green"); big.dataset.tone = r.tone;
        clear(facts);
        r.rows.forEach(([lab, v]) => { if (lab) facts.appendChild(h("dt", null, lab)); const dd = h("dd", lab ? null : "pl-wide", v); facts.appendChild(dd); });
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
