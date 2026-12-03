/* The circle lab panel (Math tools, "circ"), for 7.G.4: where C = πd and A = πr² come from.
   Circumference: a copy of the circle rolls once along a line and lays its circumference out flat; under it, three
   diameters and a little more (about 0.14 of one), so C = πd with π ≈ 3.14.
   Area: the circle is cut into 8, 16 or 32 wedges that slide into a near rectangle, about half the circumference (πr)
   long and r tall, so A ≈ πr × r = πr². More wedges, closer to a rectangle.
   Each view has problems solved one step at a time: find C or d, find A or r, given the radius or the diameter.
   The model is in js/manipCore.js (circDefault, circOf, circQ, circA, circSteps, circNew, circSet, circView, circAsk,
   circN, circText, CI_PIECES); the state is S.tools.mt.circ. Rolling and rearranging animate on every screen that
   sees the change, so the board and the Remote move together. */

const W = 470, H = 216, TOP = 50;   // the drawing uses y 50 to 266
const RR = 52, X0 = 70, YS = 200;            // roll view: circle radius, where the roll starts, the line
const CR = 62, CX = 95, CY = 140, YB = 174;   // cut view: circle radius and centre, the rectangle's bottom
const HINT = { Cr: "Start with the diameter.", Cd: "The circumference is π diameters.", d: "Undo the π.", Ar: "Start by squaring the radius.", Ad: "Start with the radius.", r: "Undo the π first." };

/** ctx: { shell, h, btn, st, save, s, txt, svgPt, drag, clear, grid, stepper, M } from js/manipPanels.js */
export function makeCirc(k, ctx) {
    const { h, btn, s, txt, clear, M } = ctx;
    const st = () => ctx.st(k), save = ctx.save;
    const p = ctx.shell(k);
    const q = h("div", "mt-eq vl-q");
    const svg = s("svg", { viewBox: "0 " + TOP + " " + W + " " + H, class: "mt-svg ci-svg", role: "img" });
    const fact = h("p", "vl-fact");

    /* ---- the side ---- */
    const act = (fn) => () => { if (fn(st())) { p.say(""); save(); } };
    const views = h("div", "mt-row"), viewB = {};
    [["roll", "Circumference"], ["cut", "Area"]].forEach(([v, lab]) => { viewB[v] = btn(lab, "mt-chip", act((V) => M.circView(V, v)), lab); views.appendChild(viewB[v]); });
    const show = h("div", "mt-row ci-show");
    const bOpen = btn("Roll it out", "mt-go ci-open", act((V) => { V.open = !V.open; return true; }), "Roll the circle out, or put it back");
    const pieces = h("div", "ci-pcs"), pcB = {};
    pieces.appendChild(h("span", "mt-sl", "Wedges"));
    M.CI_PIECES.forEach((n) => { pcB[n] = btn(String(n), "mt-chip", act((V) => { if (V.n === n) return false; V.n = n; return true; }), n + " wedges"); pieces.appendChild(pcB[n]); });
    show.append(bOpen, pieces);
    const asks = h("div", "mt-row"), askB = {};
    [["C", "Find C"], ["d", "Find d"], ["A", "Find the area"], ["r", "Find r"]].forEach(([a, lab]) => { askB[a] = btn(lab, "mt-chip", act((V) => M.circAsk(V, a)), { C: "Find the circumference", d: "Find the diameter", A: "Find the area", r: "Find the radius" }[a]); asks.appendChild(askB[a]); });
    const given = h("div", "mt-row"), gdB = {};
    [["r", "Given r"], ["d", "Given d"]].forEach(([g, lab]) => { gdB[g] = btn(lab, "mt-chip", act((V) => { if (V.gd === g) return false; V.gd = g; V.s = 0; return true; }), g === "r" ? "Give the radius" : "Give the diameter"); given.appendChild(gdB[g]); });
    const opts = h("div", "mt-row");
    const bPi = btn("In terms of π", "mt-chip", act((V) => { if (V.pi === "pi") return false; V.pi = "pi"; V.s = 0; return true; }), "Answers in terms of π");
    const bDec = btn("Use 3.14", "mt-chip", act((V) => { if (V.pi === "dec") return false; V.pi = "dec"; V.s = 0; return true; }), "Use 3.14 for π");
    opts.append(bPi, bDec);
    const steps = h("div", "tp-steps"), list = h("ol", "tp-ol"), ans = h("p", "tp-ans");
    const bNext = btn("Next step", "mt-go", () => { const V = st(); if (V.s < M.circN(V)) { V.s++; save(); } }, "Show the next step");
    const bAll = btn("Show the answer", "mt-ans", () => { const V = st(), n = M.circN(V); if (V.s < n) { V.s = n; save(); } }, "Show every step and the answer");
    const sRow = h("div", "mt-row"); sRow.append(bNext, bAll);
    steps.append(list, ans, sRow);
    const nums = h("div", "mt-row tp-nums");
    const stR = ctx.stepper("Radius", () => st().r, (n) => { if (M.circSet(st(), n - st().r)) { p.say(""); save(); } }, 1, 12);
    const stD = ctx.stepper("Diameter", () => 2 * st().r, (n) => { if (M.circSet(st(), Math.sign(n - 2 * st().r))) { p.say(""); save(); } }, 2, 24);
    nums.append(stR, stD);
    const tools = h("div", "mt-row");
    tools.append(btn("New problem", "", () => { M.circNew(st()); p.say(""); save(); }, "A new problem in this view"),
        btn("Start over", "", () => { const V = st(), keep = { v: V.v, pi: V.pi, n: V.n }; Object.assign(V, M.circDefault(), keep); V.ask = keep.v === "cut" ? "A" : "C"; p.say(""); save(); }, "Back to the first problem"));
    p.main.append(q, svg, fact); p.side.append(views, show, asks, given, opts, steps, nums, tools, p.note);

    /* ---- drawing helpers ---- */
    const pill = (g, x, y, t, cls) => {
        const w = String(t).length * 7.4 + 16;
        s("rect", { x: x - w / 2, y: y - 13, width: w, height: 20, rx: 10, class: "tp-pill " + cls }, g); txt(g, x, y + 2, String(t), "tp-pt", { "text-anchor": "middle" });
    };
    /* A label that may be the unknown: amber "?" until solved, green once it is. */
    const label = (g, x, y, name, value, unknown, done) => {
        if (!unknown) { txt(g, x, y, name + " = " + value, "vl-lab", { "text-anchor": "middle" }); return; }
        pill(g, x, y - 4, name + " = " + (done ? value : "?"), done ? "ok" : "q");
    };
    const move = (e, x, y, deg) => { e.style.transform = "translate(" + x + "px," + y + "px) rotate(" + deg + "deg)"; };

    /* What is moving, and where each part sits closed and open. Built fresh on every draw. */
    let movers = [], last = null;
    const place = (open) => movers.forEach((m) => m(open));

    function drawRoll(g, V, o, done, u) {
        const L = 2 * Math.PI * RR, cy = YS - RR;
        /* the track the circle rolls along */
        s("line", { x1: X0 - 10, y1: YS, x2: X0 + L + 24, y2: YS, class: "ci-track" }, g);
        /* the circumference, laid out as it rolls */
        const strip = s("line", { x1: X0, y1: YS, x2: X0 + L, y2: YS, class: "ci-strip", "stroke-dasharray": L }, g);
        movers.push((open) => { strip.style.strokeDashoffset = open ? 0 : L; });
        /* three diameters and a bit, under it */
        const late = s("g", { class: "ci-late" }, g);
        for (let i = 0; i < 3; i++) {
            const a = X0 + i * 2 * RR, b = a + 2 * RR, y = YS + 14;
            s("path", { d: "M" + a + " " + (y - 5) + " V" + (y + 5) + " M" + a + " " + y + " H" + b + " M" + b + " " + (y - 5) + " V" + (y + 5), class: "ci-dia" + (i % 2 ? " alt" : "") }, late);
            txt(late, (a + b) / 2, y + 18, "d", "vl-lab", { "text-anchor": "middle" });
        }
        const e0 = X0 + 6 * RR, e1 = X0 + L;
        s("path", { d: "M" + e0 + " " + (YS + 14) + " H" + e1 + " M" + e1 + " " + (YS + 9) + " V" + (YS + 19), class: "ci-dia bit" }, late);
        txt(late, e1 + 6, YS + 32, "≈ 0.14 d", "vl-small", { "text-anchor": "start" });
        txt(late, X0 + 3 * RR, YS + 56, "C ≈ 3.14 diameters", "vl-lab ok", { "text-anchor": "middle" });
        movers.push((open) => late.classList.toggle("on", open));
        /* the circle itself stays put, with its diameter or radius */
        s("circle", { cx: X0, cy, r: RR, class: "ci-disc" }, g);
        const showD = V.ask === "d" || V.gd === "d";
        s("line", { x1: showD ? X0 - RR : X0, y1: cy, x2: X0 + RR, y2: cy, class: "vl-r on" }, g);
        s("circle", { cx: X0, cy, r: 3, class: "vl-dot" }, g);
        if (showD) label(g, X0, cy - RR - 12, "d", o.d + " " + u, V.ask === "d", done);
        else label(g, X0, cy - RR - 12, "r", o.r + " " + u, false, done);
        /* a copy rolls once, clockwise, to the end of the circumference */
        const roll = s("g", { class: "ci-roller" }, g);
        s("circle", { cx: 0, cy: 0, r: RR, class: "ci-wheel" }, roll);
        s("line", { x1: -RR, y1: 0, x2: RR, y2: 0, class: "ci-spoke" }, roll);
        s("circle", { cx: 0, cy: RR, r: 5, class: "ci-mark" }, roll);
        movers.push((open) => move(roll, open ? X0 + L : X0, cy, open ? 360 : 0));
        movers.push((open) => roll.classList.toggle("on", open));
        /* the circumference */
        label(g, X0 + L / 2 + 20, YS - 16, "C", M.circText(V, "C") + " " + u, V.ask === "C", done);
    }

    function drawCut(g, V, o, done, u) {
        const n = V.n, al = Math.PI / n, c = 2 * CR * Math.sin(al), top = YB - CR * Math.cos(al);
        const wide = (n / 2 + 0.5) * c, left = 322 - wide / 2, x0 = left + c / 2;
        /* the circle the wedges came from */
        s("circle", { cx: CX, cy: CY, r: CR, class: "ci-ghost" }, g);
        const d = "M0 0 L" + (-CR * Math.sin(al)) + " " + (-CR * Math.cos(al)) + " A" + CR + " " + CR + " 0 0 1 " + CR * Math.sin(al) + " " + (-CR * Math.cos(al)) + " Z";
        const ang = (i) => (i + 0.5) * (360 / n);
        const topHalf = [], botHalf = [];
        for (let i = 0; i < n; i++) { const a = ang(i); (a < 90 || a > 270 ? topHalf : botHalf).push(i); }
        topHalf.sort((a, b) => ((ang(a) + 90) % 360) - ((ang(b) + 90) % 360));
        botHalf.sort((a, b) => ang(b) - ang(a));
        const wg = s("g", { class: "ci-wedges" }, g), stagger = Math.min(22, 500 / n);
        topHalf.forEach((i, kk) => {
            const e = s("path", { d, class: "ci-w a" }, wg), a = ang(i), to = a > 180 ? 360 : 0;
            e.style.transitionDelay = Math.round(kk * stagger) + "ms";
            movers.push((open) => (open ? move(e, x0 + kk * c, YB, to) : move(e, CX, CY, a)));
        });
        botHalf.forEach((i, kk) => {
            const e = s("path", { d, class: "ci-w b" }, wg);
            e.style.transitionDelay = Math.round((kk + n / 2) * stagger) + "ms";
            movers.push((open) => (open ? move(e, x0 + kk * c + c / 2, top, 180) : move(e, CX, CY, ang(i))));
        });
        /* the radius (or diameter) on top */
        const showD = V.ask === "A" && V.gd === "d";
        s("line", { x1: showD ? CX - CR : CX, y1: CY, x2: CX + CR, y2: CY, class: "vl-r on" }, g);
        s("circle", { cx: CX, cy: CY, r: 3, class: "vl-dot" }, g);
        if (showD) label(g, CX, CY - CR - 12, "d", o.d + " " + u, false, done);
        else label(g, CX, CY - CR - 12, "r", o.r + " " + u, V.ask === "r", done);
        /* the near rectangle's sides, once it is made */
        const late = s("g", { class: "ci-late" }, g), lx = left - 12, b0 = x0, b1 = x0 + (n / 2) * c;
        s("path", { d: "M" + (lx - 5) + " " + top + " H" + (lx + 5) + " M" + lx + " " + top + " V" + YB + " M" + (lx - 5) + " " + YB + " H" + (lx + 5), class: "vl-dim" }, late);
        txt(late, lx - 8, (top + YB) / 2 + 5, "r", "vl-lab", { "text-anchor": "end" });
        s("path", { d: "M" + b0 + " " + (YB + 12) + " V" + (YB + 20) + " H" + b1 + " V" + (YB + 12), class: "vl-dim" }, late);
        txt(late, (b0 + b1) / 2, YB + 38, "≈ πr  (half of C)", "vl-lab", { "text-anchor": "middle" });
        txt(late, (b0 + b1) / 2, YB + 62, "A ≈ πr × r = πr²", "vl-lab ok", { "text-anchor": "middle" });
        movers.push((open) => late.classList.toggle("on", open));
        /* the area */
        label(g, 322, 70, "A", M.circText(V, "A") + " " + u + "²", V.ask === "A", done);
    }

    function draw(V) {
        clear(svg); movers = [];
        const o = M.circOf(V), n = M.circN(V), done = V.s >= n, u = M.VL_UNITS[V.u], roll = V.v === "roll";
        const g = s("g", null, svg);
        if (roll) drawRoll(g, V, o, done, u); else drawCut(g, V, o, done, u);
        /* roll or rearrange when the class just asked for it; otherwise draw it where it is */
        const go = last && last.v === V.v && last.n === V.n && last.open !== V.open;
        if (go) {
            svg.classList.add("ci-still"); place(last.open);
            svg.getBoundingClientRect();
            requestAnimationFrame(() => { svg.classList.remove("ci-still"); place(V.open); });
        } else { svg.classList.add("ci-still"); place(V.open); requestAnimationFrame(() => svg.classList.remove("ci-still")); }
        last = { v: V.v, n: V.n, open: V.open };
        svg.setAttribute("aria-label", M.circQ(V));

        q.textContent = M.circQ(V);
        fact.textContent = !V.open ? "" : roll ? "Rolled out once, the circumference is a bit more than 3 diameters. That number is π ≈ 3.14, so C = πd." : "The wedges make a near rectangle: half the circumference (πr) long and r tall. So A = πr × r = πr². More wedges, closer to a rectangle.";
        fact.hidden = !fact.textContent;
        Object.entries(viewB).forEach(([v, b]) => b.setAttribute("aria-pressed", String(v === V.v)));
        bOpen.textContent = roll ? (V.open ? "Roll it back" : "Roll it out") : V.open ? "Put it back" : "Rearrange";
        bOpen.title = roll ? "Roll the circle out, or put it back" : "Rearrange the wedges, or put them back";
        pieces.hidden = roll;
        Object.entries(pcB).forEach(([pn, b]) => b.setAttribute("aria-pressed", String(+pn === V.n)));
        Object.entries(askB).forEach(([a, b]) => { b.hidden = !(roll ? a === "C" || a === "d" : a === "A" || a === "r"); b.setAttribute("aria-pressed", String(a === V.ask)); });
        given.hidden = V.ask === "d" || V.ask === "r";
        Object.entries(gdB).forEach(([gd, b]) => b.setAttribute("aria-pressed", String(gd === V.gd)));
        bPi.setAttribute("aria-pressed", String(V.pi === "pi")); bDec.setAttribute("aria-pressed", String(V.pi === "dec"));
        const diam = V.ask === "d" || ((V.ask === "C" || V.ask === "A") && V.gd === "d");
        stR.hidden = diam; stD.hidden = !diam; stR.refresh(); stD.refresh();
        /* the number being solved for stays hidden until the answer is shown */
        if (!done && (V.ask === "d" || V.ask === "r")) (diam ? stD : stR).querySelector(".mt-sv").textContent = "?";
        const all = M.circSteps(V);
        clear(list); all.slice(0, V.s).forEach((t) => list.appendChild(h("li", null, t)));
        list.hidden = !V.s;
        const hk = V.ask === "C" || V.ask === "A" ? V.ask + V.gd : V.ask;
        ans.textContent = done ? "Answer: " + M.circA(V) : V.s ? "" : HINT[hk];
        ans.classList.toggle("ok", done);
        bNext.hidden = bAll.hidden = done; bNext.classList.toggle("mt-ans", V.s >= n - 1);
        bNext.textContent = V.s ? "Next step" : "First step";
    }
    p.sync = () => draw(st());
    return p;
}
