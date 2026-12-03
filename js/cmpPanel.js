/* The compare panel (Math tools, "cmp"), for 8.F.2 and 8.F.4: two functions, each shown its own way.
   Function A and function B sit side by side, each as a table, a graph, an equation or words. Under them, three
   questions: which has the greater rate of change, which has the greater starting value (y when x = 0), and where they
   meet. The question picked is the one the class works on: its row lights up, says how to find it from each way of
   showing a function, and is what a student's copy asks them to guess. "Hide the answers" turns the rows into ? for the
   class to find; "One graph" draws both lines on one grid.
   The model is in js/manipCore.js (cmpDefault, cfEq, cfRows, cfWords, cfRate, cfStart, cfMeet, cfMeetText, cfVerdict,
   cfHowRate, cfHowStart, cfHowMeet, cfSteepNote, cfSet, cfNew); the state is S.tools.mt.cmp. */

const W = 300, H = 210, PL = 34, PR = 16, PT = 12, PB = 26;
const ROWS = [["rate", "Rate of change"], ["start", "Starting value"], ["meet", "Where they meet"]];
const ASK_LAB = { rate: "Rate", start: "Start", meet: "Meet" };

/** ctx: { shell, h, btn, st, save, s, txt, svgPt, drag, clear, grid, stepper, M } from js/manipPanels.js */
export function makeCmp(k, ctx) {
    const { h, btn, s, txt, clear, M } = ctx;
    const st = () => ctx.st(k), save = ctx.save;
    const p = ctx.shell(k);
    const set = (i, f, v) => { const C = st(), why = M.cfSet(C, i, f, v); if (why) { p.say(why, "amber"); return; } p.say(""); save(); };

    /* ---- the main side: the two functions, then the three questions ---- */
    const cards = h("div", "cf-cards");
    const card = [0, 1].map((i) => {
        const c = h("div", "cf-card cf-" + "ab"[i]), hd = h("div", "cf-ch"), tag = h("b", "cf-tag", M.cfL(i)), nm = h("span", "cf-nm"), body = h("div", "cf-body");
        hd.append(tag, nm); c.append(hd, body); cards.appendChild(c);
        return { c, nm, body };
    });
    const cmp = h("div", "cf-cmp");
    const rows = ROWS.map(([ask, lab]) => {
        const r = h("div", "cf-r"), l = h("span", "cf-rl", lab), v = h("span", "cf-rv"), d = h("b", "cf-rd");
        const show = btn("Show", "mt-ans cf-show", () => { const C = st(), j = M.CF_ASKS.indexOf(ask); C.rv[j] = true; save(); }, "Show the " + lab.toLowerCase());
        r.append(l, v, d, show); r.dataset.ask = ask; cmp.appendChild(r);
        r.addEventListener("click", () => { const C = st(); if (C.ask !== ask) { C.ask = ask; save(); } });
        return { r, v, d, show };
    });
    const how = h("div", "cf-how");
    const og = s("svg", { class: "mt-svg cf-og", role: "img" });
    p.main.append(cards, cmp, how, og);

    /* ---- the side ---- */
    const fnBox = [0, 1].map((i) => {
        const box = h("div", "cf-fn cf-" + "ab"[i]), forms = h("div", "mt-row mt-seg");
        forms.setAttribute("role", "group"); forms.setAttribute("aria-label", "How function " + M.cfL(i) + " is shown");
        forms.appendChild(h("span", "mt-sl cf-fl", "Function " + M.cfL(i)));
        const fb = M.CF_FORMS.map((f) => { const b = btn(M.CF_FORM_NAME[f], "mt-chip", () => { if (st().fm[i] !== f) set(i, "fm", f); }, "Show " + M.cfL(i) + " as " + (f === "eq" ? "an equation" : f === "words" ? "words" : "a " + f)); forms.appendChild(b); return [f, b]; });
        const nums = h("div", "mt-row");
        const sm = ctx.stepper("Rate", () => st().m[i], (v) => set(i, "m", v), -M.CF_M, M.CF_M);
        const sb = ctx.stepper("Start", () => st().b[i], (v) => set(i, "b", v), -M.CF_B, M.CF_B);
        sm.title = "How much y changes each time x goes up 1"; sb.title = "y when x = 0";
        nums.append(sm, sb); box.append(forms, nums);
        return { box, fb, sm, sb };
    });
    const tbl = h("div", "mt-row cf-tset");
    const sx0 = ctx.stepper("Table from x =", () => st().x0, (v) => set(0, "x0", v), 0, 4), sdx = ctx.stepper("Step", () => st().dx, (v) => set(0, "dx", v), 1, 3);
    sx0.title = "The first x in the table"; sdx.title = "How much x goes up from one column to the next";
    tbl.append(sx0, sdx);
    const askRow = h("div", "mt-row mt-seg"); askRow.setAttribute("role", "group"); askRow.setAttribute("aria-label", "The question");
    askRow.appendChild(h("span", "mt-sl", "Question"));
    const ab = M.CF_ASKS.map((a) => { const b = btn(ASK_LAB[a], "mt-chip", () => { const C = st(); if (C.ask !== a) { C.ask = a; save(); } }, "Work on " + ROWS.find((r) => r[0] === a)[1].toLowerCase()); askRow.appendChild(b); return [a, b]; });
    const tools = h("div", "mt-row");
    const tOg = btn("One graph", "mt-chip", () => { const C = st(); C.og = !C.og; save(); }, "Draw both functions on one graph");
    const tHide = btn("Hide the answers", "mt-chip mt-ans", () => { const C = st(); C.hide = !C.hide; C.rv = [false, false, false]; save(); }, "Hide the answers for the class to find");
    tools.append(tOg, tHide);
    const news = h("div", "mt-row");
    news.append(btn("New pair", "mt-go", () => { M.cfNew(st()); p.say(""); save(); }, "Two new functions, shown two new ways"),
        btn("Start over", "", () => { Object.assign(st(), M.cmpDefault()); p.say(""); save(); }, "Back to the first pair"));
    p.side.append(fnBox[0].box, fnBox[1].box, tbl, askRow, tools, news, p.note);

    /* ---- a graph of one or two lines, from x0 to x1 ---- */
    function plot(svg, fns, x0, x1, o) {
        clear(svg); svg.setAttribute("viewBox", "0 0 " + W + " " + H);
        let lo = 0, hi = 0;
        fns.forEach((f) => [x0, x1].forEach((x) => { const y = f.m * x + f.b; lo = Math.min(lo, y); hi = Math.max(hi, y); }));
        const step = [1, 2, 5, 10, 20, 25, 50].find((q) => (hi - lo) / q <= 10) || 100;
        lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step; if (hi === lo) hi = lo + step;
        const X = (x) => PL + ((x - x0) / (x1 - x0)) * (W - PL - PR), Y = (y) => PT + ((hi - y) / (hi - lo)) * (H - PT - PB);
        const g = s("g", { class: "mt-grid cf-grid" }, svg), yl = (hi - lo) / step > 6 ? 2 : 1, xs = x1 - x0 > 10 ? 2 : 1;
        const ax = x0 <= 0 && x1 >= 0 ? X(0) : PL;
        for (let y = lo, n = 0; y <= hi; y += step, n++) {
            s("line", { x1: PL, x2: W - PR, y1: Y(y), y2: Y(y), class: y ? "gl" : "ax" }, g);
            if (y && n % yl === 0) txt(g, ax - 4, Y(y) + 3, M.fracText([y, 1]), "tk", { "text-anchor": "end" });
        }
        for (let x = Math.ceil(x0); x <= x1; x++) {
            s("line", { x1: X(x), x2: X(x), y1: PT, y2: H - PB, class: x ? "gl" : "ax" }, g);
            if (x % xs === 0) txt(g, X(x) - (x ? 0 : 5), Y(0) + 12, M.fracText([x, 1]), "tk", { "text-anchor": x ? "middle" : "end" });
        }
        txt(g, W - PR + 4, Y(0) + 4, "x", "axl"); txt(g, ax, PT - 3, "y", "axl", { "text-anchor": "middle" });
        fns.forEach((f) => {
            const l = s("g", { class: "cf-l " + f.cls }, svg);
            s("line", { x1: X(x0), y1: Y(f.m * x0 + f.b), x2: X(x1), y2: Y(f.m * x1 + f.b), class: "cf-ln" }, l);
            if (o.dots) for (let x = Math.ceil(x0); x <= x1; x++) s("circle", { cx: X(x), cy: Y(f.m * x + f.b), r: 3.2, class: "cf-dot" }, l);
            if (f.lab) { const ye = f.m * x1 + f.b; txt(l, X(x1) - 4, Y(ye) + (f.m > 0 ? 14 : -7), f.lab, "cf-lab", { "text-anchor": "end" }); }
        });
        if (o.meet) {
            const g2 = s("g", { class: "cf-meet" }, svg), cx = X(o.meet.x), cy = Y(o.meet.y);
            s("circle", { cx, cy, r: 6.5 }, g2);
            txt(g2, cx + (cx > W / 2 ? -9 : 9), cy - 9, o.meet.t, "cf-mt", { "text-anchor": cx > W / 2 ? "end" : "start" });
        }
    }

    function drawCard(C, i) {
        const { c, nm, body } = card[i], f = C.fm[i], m = C.m[i], b = C.b[i];
        nm.textContent = M.CF_FORM_NAME[f]; c.dataset.form = f; clear(body);
        if (f === "table") {
            const t = h("table", "rt-tbl cf-tbl"), R = M.cfRows(C, i), rx = h("tr"), ry = h("tr");
            rx.appendChild(h("th", null, "x")); ry.appendChild(h("th", null, "y"));
            R.forEach(([x, y]) => { rx.appendChild(h("td", null, M.fracText([x, 1]))); ry.appendChild(h("td", null, M.fracText([y, 1]))); });
            t.append(rx, ry); body.appendChild(t);
            t.setAttribute("aria-label", "Function " + M.cfL(i) + " as a table: " + R.map(([x, y]) => "x " + x + ", y " + y).join("; "));
        } else if (f === "graph") {
            const sv = s("svg", { class: "mt-svg cf-g", role: "img", "aria-label": "Function " + M.cfL(i) + " as a graph" });
            body.appendChild(sv); plot(sv, [{ m, b, cls: "cf-" + "ab"[i] }], 0, 6, { dots: true });
        } else if (f === "eq") body.appendChild(h("p", "cf-eq", M.cfEq(m, b)));
        else body.appendChild(h("p", "cf-wd", M.cfWords(m, b)));
    }

    p.sync = () => {
        const C = st(), shown = (j) => !C.hide || C.rv[j];
        drawCard(C, 0); drawCard(C, 1);
        fnBox.forEach(({ fb, sm, sb }, i) => { fb.forEach(([f, b]) => b.setAttribute("aria-pressed", String(C.fm[i] === f))); sm.refresh(); sb.refresh(); });
        tbl.hidden = !C.fm.includes("table"); sx0.refresh(); sdx.refresh();
        ab.forEach(([a, b]) => b.setAttribute("aria-pressed", String(C.ask === a)));
        tOg.setAttribute("aria-pressed", String(!!C.og)); tHide.setAttribute("aria-pressed", String(!!C.hide));
        const rt = M.cfRate(C), sv = M.cfStart(C), mt = M.cfMeet(C);
        rows.forEach(({ r, v, d, show }, j) => {
            const ask = M.CF_ASKS[j], open = shown(j);
            r.classList.toggle("on", C.ask === ask); r.classList.toggle("hid", !open);
            show.hidden = open;
            if (!open) { v.textContent = ask === "meet" ? "" : "A ?   B ?"; d.textContent = "?"; d.dataset.tone = ""; return; }
            const q = ask === "rate" ? rt : ask === "start" ? sv : null;
            v.textContent = q ? "A " + M.fracText([q.a, 1]) + "   B " + M.fracText([q.b, 1]) : "";
            d.textContent = M.cfVerdict(C, ask); d.dataset.tone = "green";
        });
        clear(how);
        const j = M.CF_ASKS.indexOf(C.ask);
        if (shown(j)) {
            const lines = C.ask === "rate" ? [M.cfHowRate(C, 0), M.cfHowRate(C, 1), M.cfSteepNote(C)] : C.ask === "start" ? [M.cfHowStart(C, 0), M.cfHowStart(C, 1)] : M.cfHowMeet(C);
            lines.filter(Boolean).forEach((t) => how.appendChild(h("p", null, t)));
        } else how.appendChild(h("p", "cf-hq", C.ask === "rate" ? "For each one: how much does y change when x goes up 1?" : C.ask === "start" ? "For each one: what is y when x = 0?" : "Find the x where A and B give the same y."));
        og.style.display = C.og ? "" : "none";
        if (C.og) {
            const mx = mt.kind === "one" ? mt.x[0] / mt.x[1] : 0;
            const x0 = Math.max(-20, Math.min(0, Math.floor(mx) - 1)), x1 = Math.min(24, Math.max(8, Math.ceil(mx) + 1));
            const meet = mt.kind === "one" && shown(2) ? { x: mt.x[0] / mt.x[1], y: mt.y[0] / mt.y[1], t: M.cfMeetText(C) } : null;
            plot(og, [{ m: C.m[0], b: C.b[0], cls: "cf-a", lab: "A" }, { m: C.m[1], b: C.b[1], cls: "cf-b", lab: "B" }], x0, x1, { meet });
            og.setAttribute("aria-label", "A and B on one graph" + (meet ? ", meeting at " + meet.t : ""));
        }
    };
    return p;
}
