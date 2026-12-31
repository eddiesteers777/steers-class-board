/* The ratio lab panel (Math tools, "ratio"), for 7.RP.1-3 and 8.EE.5: one rate shown three ways at once.
   "6 miles in 2 hours" as a ratio table, a double number line and a graph through (0, 0); the unit rate (3 miles per
   hour) lit up in all three, and the rate the other way (1/3 hour per mile). Amounts can be fractions, so 1/2 mile in
   1/4 hour works out to 2 miles per hour. "Proportional or not?" shows four pairs: pick first, then y ÷ x and the
   graph show why.
   The model is in js/manipCore.js (ratioDefault, RT_CTX, rtQty, rtUnit, rtRate, rtRateBack, rtTable, rtStep, rtNew,
   rtNewSet, rtTest, rtText); the state is S.tools.mt.ratio. */

const DW = 500, DH = 112, D0 = 26, D1 = 398;          // double number line
const GW = 270, GH = 250, GX = 44, GY = 210, GLW = 206, GLH = 182;   // graph: origin at (GX, GY)

/** ctx: { shell, h, btn, st, save, s, txt, svgPt, drag, clear, grid, stepper, M } from js/manipPanels.js */
export function makeRatio(k, ctx) {
    const { h, btn, s, txt, clear, M } = ctx;
    const st = () => ctx.st(k), save = ctx.save;
    const p = ctx.shell(k);
    const q = h("div", "mt-eq rt-q");
    const dnl = s("svg", { viewBox: "0 0 " + DW + " " + DH, class: "mt-svg rt-dnl", role: "img" });
    const tbl = h("table", "rt-tbl"); tbl.setAttribute("aria-label", "Ratio table");
    const gsv = s("svg", { viewBox: "0 0 " + GW + " " + GH, class: "mt-svg rt-graph", role: "img" });

    /* ---- the side ---- */
    const seg = h("div", "mt-row mt-seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "What to do");
    const mode = (m) => () => { const R = st(); if (R.m === m) return; R.m = m; if (m === "test") R.pk = ""; p.say(""); save(); };
    const bRate = btn("Rates", "mt-chip", mode("rate"), "A rate three ways"), bTest = btn("Proportional or not?", "mt-chip", mode("test"), "Decide if four pairs are proportional");
    seg.append(bRate, bTest);
    /* rate */
    const unit = h("div", "rt-unit"), uMain = h("b"), uBack = h("span"), uShow = btn("Show the unit rate", "mt-ans rt-show", () => { st().rv = true; save(); }, "Show the unit rate");
    unit.append(h("small", null, "Unit rate"), uMain, uBack, uShow);
    const nums = h("div", "mt-row rt-nums");
    const stepOf = (w) => ctx.stepper("", () => M.rtv(st()[w]), (v) => { const R = st(), d = Math.sign(v - M.rtv(R[w])); if (d && M.rtStep(R, w, d)) { p.say(""); save(); } }, -999, 999);
    const sX = stepOf("x"), sY = stepOf("y");
    nums.append(sX, sY);
    const more = h("div", "mt-row");
    const act = (fn) => () => { fn(st()); p.say(""); save(); };
    more.append(btn("New rate", "", act((R) => M.rtNew(R, false)), "A new rate with whole numbers"),
        btn("With fractions", "", act((R) => M.rtNew(R, true)), "A new rate with fractions"),
        btn("Story", "", act((R) => { R.c = (R.c + 1) % M.RT_CTX.length; R.rv = false; }), "Change what the numbers count"));
    const tHide = btn("Hide the unit rate", "mt-chip mt-ans", () => { const R = st(); R.hide = !R.hide; R.rv = false; save(); }, "Hide the unit rate for the class to find");
    const hideRow = h("div", "mt-row"); hideRow.append(tHide);
    const rateBox = h("div", "rt-box"); rateBox.append(unit, nums, more, hideRow);
    /* proportional or not */
    const verdict = h("p", "rt-verdict"); verdict.setAttribute("role", "status");
    const picks = h("div", "mt-row rt-picks");
    const pick = (v) => () => { const R = st(); R.pk = v; const ok = M.rtTest(R).ok; p.say((v === "yes") === ok ? "Right." : "Look again at y ÷ x.", (v === "yes") === ok ? "" : "amber"); save(); };
    const bYes = btn("Proportional", "mt-chip", pick("yes"), "These pairs are proportional"), bNo = btn("Not proportional", "mt-chip", pick("no"), "These pairs are not proportional");
    picks.append(bYes, bNo);
    const testBox = h("div", "rt-box"); testBox.append(verdict, picks, (() => { const r = h("div", "mt-row"); r.append(btn("New set", "", act((R) => M.rtNewSet(R)), "Four new pairs")); return r; })());
    p.main.append(q, dnl, tbl); p.side.append(seg, gsv, rateBox, testBox, p.note);

    const name = (R, w, f) => { const c = M.RT_CTX[R.c]; return w === "x" ? (M.rtv(f) <= 1 ? c[1] : c[0]) : (M.rtv(f) <= 1 ? c[3] : c[2]); };
    const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

    function drawDnl(R, hid) {
        clear(dnl);
        const c = M.RT_CTX[R.c], xs = R.x, ys = R.y, max = M.rtv(xs) * M.RT_K, X = (v) => D0 + (v / max) * (D1 - D0), T = 40, B = 78;
        s("line", { x1: D0, x2: D1 + 8, y1: T, y2: T, class: "rt-ax" }, dnl); s("line", { x1: D0, x2: D1 + 8, y1: B, y2: B, class: "rt-ax" }, dnl);
        txt(dnl, D1 + 16, T + 4, c[0], "rt-nm"); txt(dnl, D1 + 16, B + 4, c[2], "rt-nm b");
        const marks = [0, 1, 2, 3, M.RT_K].map((m) => ({ x: [xs[0] * m, xs[1]], y: [ys[0] * m, ys[1]], m }));
        const u = M.rtUnit(R), uAt = marks.find((mk) => M.rtv(mk.x) === 1);
        if (!uAt && 1 <= max) marks.push({ x: [1, 1], y: u.yx, m: "u" });
        marks.forEach((mk) => {
            const xx = X(M.rtv(mk.x)), isU = mk.m === "u" || mk === uAt, g = s("g", { class: "rt-tick" + (isU ? " u" : "") }, dnl);
            if (isU) s("line", { x1: xx, x2: xx, y1: T, y2: B, class: "rt-link" }, g);
            s("line", { x1: xx, x2: xx, y1: T - 7, y2: T + 7 }, g); s("line", { x1: xx, x2: xx, y1: B - 7, y2: B + 7 }, g);
            txt(g, xx, T - 12, M.rtText(mk.x), "rt-tl", { "text-anchor": "middle" });
            txt(g, xx, B + 22, isU && hid ? "?" : M.rtText(mk.y), "rt-tl b" + (isU && hid ? " q" : ""), { "text-anchor": "middle" });
        });
        dnl.setAttribute("aria-label", "Double number line: " + M.rtQty(R, "x", xs) + " lines up with " + M.rtQty(R, "y", ys));
    }
    function axes(xmax, ymax, xticks, yticks, xn, yn) {
        clear(gsv);
        const X = (v) => GX + (v / xmax) * GLW, Y = (v) => GY - (v / ymax) * GLH, g = s("g", { class: "rt-grid" }, gsv);
        const n = (v) => (typeof v === "number" ? v : M.rtv(v));   // ticks come as fractions [n, d]
        xticks.forEach((v) => { s("line", { x1: X(n(v)), x2: X(n(v)), y1: GY, y2: GY - GLH, class: "gl" }, g); txt(g, X(n(v)), GY + 15, M.rtText(v), "tk", { "text-anchor": "middle" }); });
        yticks.forEach((v) => { s("line", { x1: GX, x2: GX + GLW, y1: Y(n(v)), y2: Y(n(v)), class: "gl" }, g); txt(g, GX - 5, Y(n(v)) + 4, M.rtText(v), "tk", { "text-anchor": "end" }); });
        s("path", { d: "M" + GX + " " + (GY - GLH - 6) + " V" + GY + " H" + (GX + GLW + 6), class: "ax" }, g);
        txt(g, GX + GLW, GY + 32, xn, "axl", { "text-anchor": "end" }); txt(g, GX - 30, GY - GLH - 12, yn, "axl");
        txt(g, GX - 5, GY + 15, "0", "tk", { "text-anchor": "end" });
        return { X, Y };
    }
    function drawRate(R, hid) {
        const xs = R.x, ys = R.y, u = M.rtUnit(R), xm = M.rtv(xs) * M.RT_K, ym = M.rtv(ys) * M.RT_K, c = M.RT_CTX[R.c];
        const mul = (f, m) => [f[0] * m, f[1]];
        const { X, Y } = axes(xm * 1.08, ym * 1.08, [1, 2, 3, 4].map((m) => mul(xs, m)), [1, 2, 3, 4].map((m) => mul(ys, m)), c[0], c[2]);
        const ln = s("g", { class: "rt-pts" }, gsv);
        s("line", { x1: X(0), y1: Y(0), x2: X(xm * 1.06), y2: Y(ym * 1.06), class: "rt-line" }, ln);
        [1, 2, 3, 4].forEach((m) => s("circle", { cx: X(M.rtv(xs) * m), cy: Y(M.rtv(ys) * m), r: 5, class: "rt-pt" }, ln));
        s("circle", { cx: X(0), cy: Y(0), r: 4.5, class: "rt-o" }, ln);
        if (1 <= xm * 1.08) {
            const ux = X(1), uy = Y(M.rtv(u.yx));
            s("path", { d: "M" + ux + " " + GY + " V" + uy + " H" + GX, class: "rt-uguide" }, ln);
            s("circle", { cx: ux, cy: uy, r: 6.5, class: "rt-upt" }, ln);
            txt(ln, ux + 10, uy + 16, "(1, " + (hid ? "?" : M.rtText(u.yx)) + ")", "rt-ul");
        }
        gsv.setAttribute("aria-label", "Graph of " + c[2] + " against " + c[0] + ": a straight line through (0, 0)");
    }
    function drawTest(R) {
        const t = M.rtTest(R), shown = !!R.pk, xm = Math.max(...R.ps.map((q2) => q2[0])), ym = Math.max(...R.ps.map((q2) => q2[1]), 1);
        const step = (m) => { const raw = m / 5, mag = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / mag; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag; };
        const sx = Math.max(1, step(xm)), sy = Math.max(1, step(ym)), xt = [], yt = [];
        for (let v = sx; v <= xm * 1.1; v += sx) xt.push([v, 1]);
        for (let v = sy; v <= ym * 1.1; v += sy) yt.push([v, 1]);
        const { X, Y } = axes(xm * 1.12, ym * 1.12, xt, yt, "x", "y");
        const g = s("g", { class: "rt-pts" }, gsv);
        if (shown) { const k1 = R.ps[0][1] / R.ps[0][0], xe = xm * 1.1; s("line", { x1: X(0), y1: Y(0), x2: X(Math.min(xe, ym * 1.1 / k1)), y2: Y(Math.min(k1 * xe, ym * 1.1)), class: "rt-line " + (t.ok ? "ok" : "no") }, g); }
        s("circle", { cx: X(0), cy: Y(0), r: 4.5, class: "rt-o" }, g);
        R.ps.forEach(([x, y], i) => s("circle", { cx: X(x), cy: Y(y), r: 5.5, class: "rt-pt" + (shown && !t.ok && Math.abs(t.q[i][0] / t.q[i][1] - R.ps[0][1] / R.ps[0][0]) > 1e-9 ? " off" : "") }, g));
        gsv.setAttribute("aria-label", "Graph of the four pairs" + (shown ? (t.ok ? ", on one line through (0, 0)" : ", not all on one line through (0, 0)") : ""));
        return t;
    }
    function table(rows) {
        clear(tbl);
        rows.forEach(([lab, cells, cls]) => { const r = h("tr", cls || null); r.appendChild(h("th", null, lab)); cells.forEach((c) => { const d = h("td", c.cls || null, c.t); r.appendChild(d); }); tbl.appendChild(r); });
    }

    p.sync = () => {
        const R = st(), test = R.m === "test", hid = R.hide && !R.rv, c = M.RT_CTX[R.c];
        bRate.setAttribute("aria-pressed", String(!test)); bTest.setAttribute("aria-pressed", String(test));
        rateBox.hidden = test; testBox.hidden = !test; dnl.style.display = test ? "none" : "";
        if (test) {
            const t = drawTest(R), shown = !!R.pk;
            q.textContent = "Proportional or not?"; q.classList.toggle("done", shown && (R.pk === "yes") === t.ok);
            table([["x", R.ps.map(([x]) => ({ t: String(x) }))], ["y", R.ps.map(([, y]) => ({ t: String(y) }))], ["y ÷ x", t.q.map((f) => ({ t: shown ? M.rtText(f) : "?", cls: shown ? (t.ok ? "ok" : "") : "hid" })), "yx"]]);
            verdict.textContent = shown ? (t.ok ? "Proportional. " : "Not proportional. ") + t.why : "Is y always the same number times x? Decide, then pick.";
            verdict.dataset.tone = shown ? (t.ok ? "green" : "amber") : "";
            bYes.setAttribute("aria-pressed", String(R.pk === "yes")); bNo.setAttribute("aria-pressed", String(R.pk === "no"));
            return;
        }
        q.classList.remove("done");
        q.textContent = M.rtQty(R, "y", R.y) + " in " + M.rtQty(R, "x", R.x);
        drawDnl(R, hid); drawRate(R, hid);
        const T = M.rtTable(R);
        table([["", T.map((col) => ({ t: col.k === "unit" ? "÷ " + M.rtText(R.x) : "× " + col.k, cls: col.k === "unit" ? "u op" : "op" }))],
            [cap(c[0]), T.map((col) => ({ t: M.rtText(col.x), cls: col.k === "unit" ? "u" : "" }))],
            [cap(c[2]), T.map((col) => ({ t: col.k === "unit" && hid ? "?" : M.rtText(col.y), cls: col.k === "unit" ? "u" + (hid ? " q" : "") : "" }))]]);
        uMain.textContent = M.rtRate(R, hid);
        uBack.textContent = hid ? "" : "The other way: " + M.rtRateBack(R);
        uShow.hidden = !hid; uBack.hidden = hid;
        tHide.setAttribute("aria-pressed", String(!!R.hide));
        sX.refresh(); sY.refresh();
        sX.querySelector(".mt-sl").textContent = cap(name(R, "x", R.x)); sY.querySelector(".mt-sl").textContent = cap(name(R, "y", R.y));
        sX.querySelector(".mt-sv").textContent = M.rtText(R.x); sY.querySelector(".mt-sv").textContent = M.rtText(R.y);
        [[sX, c[0]], [sY, c[2]]].forEach(([w, n]) => { const b = w.querySelectorAll("button"); b[0].setAttribute("aria-label", "1 less in the " + n); b[0].title = "1 less"; b[1].setAttribute("aria-label", "1 more in the " + n); b[1].title = "1 more"; });
    };
    return p;
}
