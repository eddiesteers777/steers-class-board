/* ==========================================
   Focal — pictures inside question text: coordinate graphs, input/output tables and mapping diagrams.
   Written in any week-file text field as a token, so every place that shows the text (printed papers, the board,
   the Class Page, the Question Bank) draws the same picture:
     [[graph {"x":[-5,5],"y":[-5,5],"pts":[[1,2],[3,-1]]}]]
         x, y: axis ranges · pts: points · open: open circles · seg: segments [[x1,y1],[x2,y2]] ·
         line: lines through two points, drawn edge to edge with arrows · curve: a smooth path through points ·
         step: grid step (1) · size: width in em (10)
     [[table {"cols":["x","y"],"rows":[[1,3],[2,5]]}]]          add "across":true to lay it out sideways
     [[map {"left":[1,2,3],"right":[4,5],"arrows":[[1,4],[2,5],[3,5]],"lt":"Input","rt":"Output"}]]
     [[nline {"x":[-10,10],"dots":[{"at":3,"open":1}],"ray":{"at":3,"dir":-1},"jumps":[{"from":0,"to":4}],"marks":[{"at":-2,"t":"A"}]}]]
         Dec 4 (Fresh numbers Phase 5b): a number line. x: range · step: tick (1) · every: numbers every (2 if over 12) ·
         dots: closed (or open) dots · ray: a thick ray from at, dir −1 left / 1 right, with an arrow · seg: {"a","b"} thick ·
         jumps: arcs above the line from one number to another, each with its change written on it · marks: a letter above a dot ·
         size: width in em (16). Written with objects, so the token never holds "]]" before its end.
   Dec 4 (Fresh numbers Phase 7B), four more, written the same way:
     [[dots {"x":[0,10],"rows":[{"t":"Class A","v":[2,3,3,5]},{"t":"Class B","v":[4,4,6]}],"xl":"Books read"}]]
         dot plots on one scale (one or more rows, each with its own baseline): x range · step (1) · every · xl: axis label
     [[box {"x":[0,50],"step":5,"rows":[{"t":"Team A","f":[4,12,20,28,45]}],"xl":"Points"}]]
         box plots on one scale: f = minimum, Q1, median, Q3, maximum
     [[scatter {"x":[0,10],"y":[0,100],"xs":1,"ys":10,"pts":[[1,40],[2,48]],"xl":"Hours studied","yl":"Score","line":[[0,35],[10,95]]}]]
         a scatter plot with its own axis scales (xs, ys: grid steps) · line: an optional trend line through two points (dashed: "dash":1)
     [[angle {"rays":[0,50,130],"arcs":[{"a":0,"b":50,"t":"x°"},{"a":50,"b":130,"t":"80°"}],"lines":[0,50],"par":0}]]
         rays from one point at these angles (degrees, 0 = right, counterclockwise) · lines: full lines through the point ·
         arcs: an angle mark between two directions, with its label (a right angle: "sq":1) ·
         par: two parallel lines cut by a transversal instead (par = the transversal's tilt in degrees), with "at" labels:
         {"par":60,"at":[{"p":1,"q":"tl","t":"a"}]} where p is 1 (top line) or 2 and q is tl / tr / bl / br (the four angles there)
   graph also takes "poly": [{"pts":[[0,0],[2,0],[2,3]],"t":"A","v":["P","Q","R"]}] — a closed shape, its name and vertex letters.
     [[solid {"k":"cyl","cut":"par"}]]
         Jan 1 (Fresh numbers: 7.19): a 3D solid and a dashed cutting plane. k: cyl, cone, sph, cube, prism, pyr, tprism ·
         cut: par (parallel to the base), perp (straight down), slant, corner, any.
   isFunction() says whether a picture shows a function (null when it cannot tell), for Week Review's checks.
   The Word kit (tools/weekly_kit/figures.py) reads the same tokens.
========================================== */
const NS = "http://www.w3.org/2000/svg";
const TYPES = /^\[\[(graph|table|map|nline|dots|box|scatter|angle|solid)\s*/;

/** At s[i] ("[[type {json}]]"): { type, spec, end } or null. */
export function parseFigure(s, i) {
    const m = TYPES.exec(s.slice(i, i + 14)); if (!m) return null;
    let j = i + m[0].length; if (s[j] !== "{") return null;
    let d = 0, str = false, k = j;
    for (; k < s.length; k++) {
        const c = s[k];
        if (str) { if (c === "\\") k++; else if (c === '"') str = false; continue; }
        if (c === '"') str = true; else if (c === "{") d++; else if (c === "}") { d--; if (!d) break; }
    }
    if (d) return null;
    let e = k + 1; while (s[e] === " ") e++;
    if (s.slice(e, e + 2) !== "]]") return null;
    try { return { type: m[1], spec: JSON.parse(s.slice(j, k + 1)), end: e + 2 }; } catch (err) { return null; }
}
/** Every picture in a text. */
export function figuresIn(text) {
    const s = String(text == null ? "" : text), out = [];
    for (let i = s.indexOf("[["); i >= 0; i = s.indexOf("[[", i + 2)) { const f = parseFigure(s, i); if (f) { out.push(f); i = f.end - 2; } }
    return out;
}
/** Phase 6a (Dec 4): a text with its pictures drawn, for a page that shows one question (the student's assignment page,
    the teacher's preview). textFn draws each run of words (say vaultCore's mathText); returns a DocumentFragment. */
export function withFigures(text, textFn) {
    const s = String(text == null ? "" : text), out = document.createDocumentFragment(); let buf = "", i = 0;
    const flush = () => { if (buf) { const t = textFn ? textFn(buf) : document.createTextNode(buf); out.append(t); buf = ""; } };
    while (i < s.length) {
        const f = s[i] === "[" && s[i + 1] === "[" ? parseFigure(s, i) : null;
        if (f) { flush(); out.append(figureEl(f)); i = f.end; continue; }
        buf += s[i++];
    }
    flush();
    return out;
}
/** The text with pictures taken out (for plain-text places such as the parent message). */
export function stripFigures(text) {
    const s = String(text == null ? "" : text); let out = "", i = 0;
    while (i < s.length) { const f = s[i] === "[" && s[i + 1] === "[" ? parseFigure(s, i) : null; if (f) { i = f.end; continue; } out += s[i++]; }
    return out.replace(/\s{2,}/g, " ").trim();
}

function css() {
    if (typeof document === "undefined" || document.getElementById("fig-css")) return;
    const st = document.createElement("style"); st.id = "fig-css";
    st.textContent = ".fig{display:block;margin:.35em 0 .45em;max-width:100%;height:auto;overflow:visible}" +
        ".fig-table{border-collapse:collapse;margin:.35em 0 .45em;font-variant-numeric:tabular-nums}" +
        ".fig-table th,.fig-table td{border:1.5px solid currentColor;padding:.12em .7em;text-align:center;font-weight:400}" +
        ".fig-table th{font-weight:700;background:rgba(127,140,170,.16)}" +
        ".board .fig,.deck .fig{max-height:52vh;width:auto!important}";
    document.head.appendChild(st);
}
const svg = (tag, a) => { const n = document.createElementNS(NS, tag); Object.entries(a || {}).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
const num = (v) => String(v).replace(/^-/, "−");
let uid = 0;
function arrowDef(root, id) {
    const defs = svg("defs"), mk = svg("marker", { id, viewBox: "0 0 10 10", refX: "8", refY: "5", markerWidth: "5", markerHeight: "5", orient: "auto-start-reverse" });
    mk.appendChild(svg("path", { d: "M0 0L10 5L0 10z", fill: "currentColor" })); defs.appendChild(mk); root.appendChild(defs);
}

function graph(g) {
    const [x0, x1] = g.x || [-5, 5], [y0, y1] = g.y || [-5, 5], step = +g.step || 1, U = 18, P = 14;
    const W = (x1 - x0) * U + 2 * P, H = (y1 - y0) * U + 2 * P;
    const X = (x) => P + (x - x0) * U, Y = (y) => P + (y1 - y) * U;
    const root = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "fig fig-graph" + (+g.size >= 11 ? " fig-lg" : ""), role: "img", "aria-label": "Coordinate graph" });   // fig-lg: a big grid that small cards must not shrink
    root.style.width = (+g.size || 10) + "em";
    const id = "fa" + (++uid); arrowDef(root, id);
    const grid = svg("g", { stroke: "currentColor", "stroke-opacity": ".2", "stroke-width": ".7" });
    for (let x = Math.ceil(x0 / step) * step; x <= x1 + 1e-9; x += step) grid.appendChild(svg("line", { x1: X(x), y1: Y(y0), x2: X(x), y2: Y(y1) }));
    for (let y = Math.ceil(y0 / step) * step; y <= y1 + 1e-9; y += step) grid.appendChild(svg("line", { x1: X(x0), y1: Y(y), x2: X(x1), y2: Y(y) }));
    root.appendChild(grid);
    const ax = svg("g", { stroke: "currentColor", "stroke-width": "1.3" });
    if (y0 <= 0 && y1 >= 0) ax.appendChild(svg("line", { x1: X(x0) - 6, y1: Y(0), x2: X(x1) + 6, y2: Y(0), "marker-start": "url(#" + id + ")", "marker-end": "url(#" + id + ")" }));
    if (x0 <= 0 && x1 >= 0) ax.appendChild(svg("line", { x1: X(0), y1: Y(y0) + 6, x2: X(0), y2: Y(y1) - 6, "marker-start": "url(#" + id + ")", "marker-end": "url(#" + id + ")" }));
    root.appendChild(ax);
    // Numbers on the axes: every step when the range is small, else every other one.
    const lab = svg("g", { fill: "currentColor", "font-size": "8.5", "font-family": "inherit" }), every = (x1 - x0) / step > 12 ? 2 * step : step;
    for (let x = Math.ceil(x0 / every) * every; x <= x1 + 1e-9; x += every) if (Math.abs(x) > 1e-9 && x !== x0 && x !== x1) { const t = svg("text", { x: X(x), y: Y(Math.max(y0, Math.min(0, y1))) + 10, "text-anchor": "middle" }); t.textContent = num(x); lab.appendChild(t); }
    for (let y = Math.ceil(y0 / every) * every; y <= y1 + 1e-9; y += every) if (Math.abs(y) > 1e-9 && y !== y0 && y !== y1) { const t = svg("text", { x: X(Math.max(x0, Math.min(0, x1))) - 4, y: Y(y) + 3, "text-anchor": "end" }); t.textContent = num(y); lab.appendChild(t); }
    root.appendChild(lab);
    const ink = svg("g", { stroke: "currentColor", "stroke-width": "2", fill: "none", "stroke-linecap": "round" });
    (g.seg || []).forEach(([a, b]) => ink.appendChild(svg("line", { x1: X(a[0]), y1: Y(a[1]), x2: X(b[0]), y2: Y(b[1]) })));
    (g.line || []).forEach(([a, b]) => {   // through two points, clipped to the box
        const dx = b[0] - a[0], dy = b[1] - a[1], ts = [];
        if (dx) { ts.push((x0 - a[0]) / dx, (x1 - a[0]) / dx); } if (dy) { ts.push((y0 - a[1]) / dy, (y1 - a[1]) / dy); }
        const ins = ts.map((t) => [a[0] + t * dx, a[1] + t * dy]).filter(([x, y]) => x >= x0 - 1e-9 && x <= x1 + 1e-9 && y >= y0 - 1e-9 && y <= y1 + 1e-9);
        if (ins.length < 2) return;
        ins.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const p = ins[0], q = ins[ins.length - 1];
        ink.appendChild(svg("line", { x1: X(p[0]), y1: Y(p[1]), x2: X(q[0]), y2: Y(q[1]), "marker-start": "url(#" + id + ")", "marker-end": "url(#" + id + ")" }));
    });
    if ((g.curve || []).length > 1) {
        const c = g.curve.map(([x, y]) => [X(x), Y(y)]); let d = "M" + c[0].join(" ");
        for (let k = 1; k < c.length; k++) { const p0 = c[k - 2] || c[k - 1], p1 = c[k - 1], p2 = c[k], p3 = c[k + 1] || p2; d += " C" + (p1[0] + (p2[0] - p0[0]) / 6) + " " + (p1[1] + (p2[1] - p0[1]) / 6) + " " + (p2[0] - (p3[0] - p1[0]) / 6) + " " + (p2[1] - (p3[1] - p1[1]) / 6) + " " + p2[0] + " " + p2[1]; }
        ink.appendChild(svg("path", { d }));
    }
    root.appendChild(ink);
    // Phase 7B: closed shapes with a name in the middle and letters at the corners (transformations on a grid)
    if ((g.poly || []).length) {
        const sh = svg("g", { stroke: "currentColor", "stroke-width": "2", "stroke-linejoin": "round" }), lt = svg("g", { fill: "currentColor", "font-size": "11", "font-family": "inherit", "font-weight": "700", "text-anchor": "middle", stroke: "var(--fig-bg, #fff)", "stroke-width": "3.5", "paint-order": "stroke" });
        g.poly.forEach((pg, k) => {
            const P2 = pg.pts || []; if (P2.length < 2) return;
            sh.appendChild(svg("polygon", { points: P2.map(([x, y]) => X(x) + "," + Y(y)).join(" "), fill: "currentColor", "fill-opacity": k ? ".08" : ".18", "stroke-dasharray": pg.dash ? "4 3" : "none" }));
            const cx = P2.reduce((a, p) => a + p[0], 0) / P2.length, cy = P2.reduce((a, p) => a + p[1], 0) / P2.length;
            if (pg.t) { const t = svg("text", { x: X(cx), y: Y(cy) + 3.5 }); t.textContent = pg.t; lt.appendChild(t); }
            (pg.v || []).forEach((name, j) => { const p = P2[j]; if (!p) return; const dx = p[0] - cx, dy = p[1] - cy, len = Math.hypot(dx, dy) || 1; const t = svg("text", { x: X(p[0]) + (dx / len) * 9, y: Y(p[1]) - (dy / len) * 9 + 4 }); t.textContent = name; lt.appendChild(t); });
        });
        root.appendChild(sh); root.appendChild(lt);
    }
    const dots = svg("g", { stroke: "currentColor", "stroke-width": "1.6" });
    (g.pts || []).forEach(([x, y]) => dots.appendChild(svg("circle", { cx: X(x), cy: Y(y), r: "3.4", fill: "currentColor" })));
    (g.open || []).forEach(([x, y]) => dots.appendChild(svg("circle", { cx: X(x), cy: Y(y), r: "3.4", fill: "#fff" })));
    root.appendChild(dots);
    return root;
}

function table(t) {
    const cols = t.cols || ["x", "y"], rows = t.rows || [], tb = document.createElement("table"); tb.className = "fig-table";
    tb.setAttribute("aria-label", "Table of values");
    const cell = (tag, v) => { const c = document.createElement(tag); c.textContent = num(v); return c; };
    if (t.across) cols.forEach((h, j) => { const tr = document.createElement("tr"); tr.appendChild(cell("th", h)); rows.forEach((r) => tr.appendChild(cell("td", r[j]))); tb.appendChild(tr); });
    else { const hr = document.createElement("tr"); cols.forEach((h) => hr.appendChild(cell("th", h))); tb.appendChild(hr); rows.forEach((r) => { const tr = document.createElement("tr"); r.forEach((v) => tr.appendChild(cell("td", v))); tb.appendChild(tr); }); }
    return tb;
}

function mapping(m) {
    const L = m.left || [], Rt = m.right || [], n = Math.max(L.length, Rt.length, 1), rowH = 22, top = m.lt || m.rt ? 22 : 8, H = top + n * rowH + 16, W = 190;
    const root = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "fig fig-map", role: "img", "aria-label": "Mapping diagram" });
    root.style.width = (+m.size || 10) + "em";
    const id = "fm" + (++uid); arrowDef(root, id);
    const lx = 40, rx = 150, cy = top + (n * rowH + 8) / 2, ry = (n * rowH + 8) / 2 + 2;
    const g = svg("g", { stroke: "currentColor", "stroke-width": "1.5", fill: "none" });
    g.appendChild(svg("ellipse", { cx: lx, cy, rx: 26, ry })); g.appendChild(svg("ellipse", { cx: rx, cy, rx: 26, ry })); root.appendChild(g);
    const yOf = (list, k) => cy - ((list.length - 1) * rowH) / 2 + k * rowH;
    const txt = svg("g", { fill: "currentColor", "font-size": "11", "text-anchor": "middle", "font-family": "inherit" });
    if (m.lt) { const t = svg("text", { x: lx, y: 13, "font-weight": "700" }); t.textContent = m.lt; txt.appendChild(t); }
    if (m.rt) { const t = svg("text", { x: rx, y: 13, "font-weight": "700" }); t.textContent = m.rt; txt.appendChild(t); }
    L.forEach((v, k) => { const t = svg("text", { x: lx, y: yOf(L, k) + 4 }); t.textContent = num(v); txt.appendChild(t); });
    Rt.forEach((v, k) => { const t = svg("text", { x: rx, y: yOf(Rt, k) + 4 }); t.textContent = num(v); txt.appendChild(t); });
    root.appendChild(txt);
    const ar = svg("g", { stroke: "currentColor", "stroke-width": "1.3" });
    (m.arrows || []).forEach(([a, b]) => {
        const i = L.findIndex((v) => String(v) === String(a)), j = Rt.findIndex((v) => String(v) === String(b)); if (i < 0 || j < 0) return;
        ar.appendChild(svg("line", { x1: lx + 14, y1: yOf(L, i), x2: rx - 15, y2: yOf(Rt, j), "marker-end": "url(#" + id + ")" }));
    });
    root.appendChild(ar);
    return root;
}

/** A number line (Phase 5b): ticks, numbers, dots, a ray or segment, jumps drawn as arcs, letters over points. */
function nline(g) {
    const [x0, x1] = g.x || [-10, 10], step = +g.step || 1, every = +g.every || ((x1 - x0) / step > 12 ? 2 * step : step);
    const U = Math.max(14, Math.min(26, 300 / ((x1 - x0) / step))), P = 16, jumps = g.jumps || [], top = jumps.length ? 36 + 30 * (jumps.length - 1) : (g.marks || []).length ? 24 : 10;
    const W = ((x1 - x0) / step) * U + 2 * P, base = top + 8, H = base + 30;
    const X = (x) => P + ((x - x0) / step) * U;
    const root = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "fig fig-nline", role: "img", "aria-label": "Number line" });
    root.style.width = (+g.size || 16) + "em";
    const id = "fn" + (++uid); arrowDef(root, id);
    const ln = svg("g", { stroke: "currentColor", "stroke-width": "1.3" });
    ln.appendChild(svg("line", { x1: X(x0) - 10, y1: base, x2: X(x1) + 10, y2: base, "marker-start": "url(#" + id + ")", "marker-end": "url(#" + id + ")" }));
    for (let x = x0; x <= x1 + 1e-9; x += step) ln.appendChild(svg("line", { x1: X(x), y1: base - 4, x2: X(x), y2: base + 4 }));
    root.appendChild(ln);
    const lab = svg("g", { fill: "currentColor", "font-size": "13", "text-anchor": "middle", "font-family": "inherit" });
    for (let x = Math.ceil(x0 / every) * every; x <= x1 + 1e-9; x += every) { const t = svg("text", { x: X(x), y: base + 20 }); t.textContent = num(Math.round(x * 1e6) / 1e6); lab.appendChild(t); }
    root.appendChild(lab);
    const ink = svg("g", { stroke: "currentColor", "stroke-width": "3.2", "stroke-linecap": "round", fill: "none" });
    if (g.ray) { const a = +g.ray.at, dir = +g.ray.dir < 0 ? -1 : 1; ink.appendChild(svg("line", { x1: X(a), y1: base, x2: dir < 0 ? X(x0) - 8 : X(x1) + 8, y2: base, "marker-end": "url(#" + id + ")" })); }
    (g.seg ? [].concat(g.seg) : []).forEach((sg) => ink.appendChild(svg("line", { x1: X(+sg.a), y1: base, x2: X(+sg.b), y2: base })));
    root.appendChild(ink);
    const arcs = svg("g", { stroke: "currentColor", "stroke-width": "1.5", fill: "none" }), at = svg("g", { fill: "currentColor", "font-size": "14", "text-anchor": "middle", "font-family": "inherit", "font-weight": "700", stroke: "var(--fig-bg, #fff)", "stroke-width": "4", "paint-order": "stroke", "stroke-linejoin": "round" });   // a halo: a label stays readable where a later arc passes over it
    jumps.forEach((j, k) => {   // later jumps ride higher, so arcs never cross
        const a = X(+j.from), b = X(+j.to), mid = (a + b) / 2, h = Math.min(20, 8 + Math.abs(b - a) / 5) + 30 * k;
        arcs.appendChild(svg("path", { d: "M" + a + " " + (base - 3) + " Q" + mid + " " + (base - 3 - 2 * h) + " " + b + " " + (base - 3), "marker-end": "url(#" + id + ")" }));
        const d = +j.to - +j.from, t = svg("text", { x: mid, y: base - 6 - h }); t.textContent = j.t != null ? String(j.t) : (d < 0 ? "−" : "+") + Math.abs(d); at.appendChild(t);
    });
    root.appendChild(arcs);
    const dots = svg("g", { stroke: "currentColor", "stroke-width": "1.8" });
    (g.dots || []).forEach((d) => dots.appendChild(svg("circle", { cx: X(+d.at), cy: base, r: "4.2", fill: d.open ? "#fff" : "currentColor" })));
    (g.marks || []).forEach((m) => { const t = svg("text", { x: X(+m.at), y: base - 9 }); t.textContent = String(m.t); at.appendChild(t); });
    root.appendChild(dots); root.appendChild(at);
    return root;
}

/* ---------- Phase 7B (Dec 4): dot plots, box plots, scatter plots, angle diagrams ---------- */
/** A number scale along the bottom: returns { X, W, axis(root, y) }. */
function scale(x0, x1, step, every, width) {
    const n = (x1 - x0) / step, P = 18, U = Math.max(10, Math.min(30, width / n)), W = n * U + 2 * P, X = (x) => P + ((x - x0) / step) * U;
    const axis = (root, y) => {
        const ln = svg("g", { stroke: "currentColor", "stroke-width": "1.3" });
        ln.appendChild(svg("line", { x1: X(x0) - 6, y1: y, x2: X(x1) + 6, y2: y }));
        for (let x = x0; x <= x1 + 1e-9; x += step) ln.appendChild(svg("line", { x1: X(x), y1: y, x2: X(x), y2: y + 4 }));
        const lab = svg("g", { fill: "currentColor", "font-size": "12", "text-anchor": "middle", "font-family": "inherit" });
        for (let x = Math.ceil(x0 / every - 1e-9) * every; x <= x1 + 1e-9; x += every) { const t = svg("text", { x: X(x), y: y + 17 }); t.textContent = num(Math.round(x * 1e6) / 1e6); lab.appendChild(t); }
        root.appendChild(ln); root.appendChild(lab);
    };
    return { X, W, U, axis };
}
const label = (root, x, y, text, o = {}) => { const t = svg("text", Object.assign({ x, y, fill: "currentColor", "font-size": "12", "font-family": "inherit", "text-anchor": "middle" }, o)); t.textContent = text; root.appendChild(t); return t; };

/** Dot plots: one row per data set, on a shared scale, with a dot stacked for each value. */
function dotplot(g) {
    const [x0, x1] = g.x || [0, 10], step = +g.step || 1, every = +g.every || ((x1 - x0) / step > 14 ? 2 * step : step), rows = g.rows || [{ v: g.v || [] }];
    const named = rows.some((r) => r.t), left = named ? 72 : 0, sc = scale(x0, x1, step, every, 300), D = Math.min(11, sc.U * 0.8);
    const heights = rows.map((r) => { const c = {}; (r.v || []).forEach((v) => (c[v] = (c[v] || 0) + 1)); return Math.max(1, ...Object.values(c)); });
    const gap = 26, tops = []; let y = 8; heights.forEach((h) => { tops.push(y); y += h * D + gap; });
    const H = y - gap + 6 + (g.xl ? 34 : 22), W = sc.W + left;
    const root = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "fig fig-dots", role: "img", "aria-label": "Dot plot" });
    root.style.width = (+g.size || 19) + "em";
    const body = svg("g", { transform: "translate(" + left + ",0)" }); root.appendChild(body);
    rows.forEach((r, k) => {
        const base = tops[k] + heights[k] * D, c = {};
        const ln = svg("line", { x1: sc.X(x0) - 6, y1: base, x2: sc.X(x1) + 6, y2: base, stroke: "currentColor", "stroke-width": k === rows.length - 1 ? "0" : "1", "stroke-opacity": ".5" }); body.appendChild(ln);
        (r.v || []).slice().sort((a, b) => a - b).forEach((v) => { c[v] = (c[v] || 0) + 1; body.appendChild(svg("circle", { cx: sc.X(v), cy: base - (c[v] - 0.5) * D, r: D * 0.42, fill: "currentColor" })); });
        if (r.t) label(root, left - 6, base - 3, r.t, { "text-anchor": "end", "font-weight": "700", "font-size": "13" });
    });
    sc.axis(body, tops[rows.length - 1] + heights[rows.length - 1] * D);
    if (g.xl) label(body, (sc.X(x0) + sc.X(x1)) / 2, H - 4, g.xl, { "font-weight": "700" });
    return root;
}

/** Box plots: one row per data set, five numbers each, on a shared scale. */
function boxplot(g) {
    const [x0, x1] = g.x || [0, 10], step = +g.step || 1, every = +g.every || ((x1 - x0) / step > 14 ? 2 * step : step), rows = g.rows || [];
    const named = rows.some((r) => r.t), left = named ? 72 : 0, sc = scale(x0, x1, step, every, 300), BH = 22, gap = 16;
    const H = 8 + rows.length * (BH + gap) + (g.xl ? 34 : 22), W = sc.W + left, axisY = 8 + rows.length * (BH + gap) - 6;
    const root = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "fig fig-box", role: "img", "aria-label": "Box plot" });
    root.style.width = (+g.size || 19) + "em";
    const body = svg("g", { transform: "translate(" + left + ",0)" }); root.appendChild(body);
    rows.forEach((r, k) => {
        const [mn, q1, md, q3, mx] = r.f, top = 8 + k * (BH + gap), mid = top + BH / 2, X = sc.X;
        const b = svg("g", { stroke: "currentColor", "stroke-width": "1.8", fill: "none" });
        b.appendChild(svg("line", { x1: X(mn), y1: mid, x2: X(q1), y2: mid })); b.appendChild(svg("line", { x1: X(q3), y1: mid, x2: X(mx), y2: mid }));
        b.appendChild(svg("line", { x1: X(mn), y1: top + 5, x2: X(mn), y2: top + BH - 5 })); b.appendChild(svg("line", { x1: X(mx), y1: top + 5, x2: X(mx), y2: top + BH - 5 }));
        b.appendChild(svg("rect", { x: X(q1), y: top, width: X(q3) - X(q1), height: BH, fill: "currentColor", "fill-opacity": ".12" }));
        b.appendChild(svg("line", { x1: X(md), y1: top, x2: X(md), y2: top + BH, "stroke-width": "2.6" }));
        body.appendChild(b);
        if (r.t) label(root, left - 6, mid + 4, r.t, { "text-anchor": "end", "font-weight": "700", "font-size": "13" });
    });
    sc.axis(body, axisY);
    if (g.xl) label(body, (sc.X(x0) + sc.X(x1)) / 2, H - 4, g.xl, { "font-weight": "700" });
    return root;
}

/** A scatter plot with its own scales: grid, numbers on both axes, axis labels, points, and an optional line. */
function scatter(g) {
    const [x0, x1] = g.x || [0, 10], [y0, y1] = g.y || [0, 10], xs = +g.xs || 1, ys = +g.ys || 1;
    const nx = (x1 - x0) / xs, ny = (y1 - y0) / ys, U = Math.max(14, Math.min(26, 260 / Math.max(nx, ny))), L = g.yl ? 46 : 32, B = g.xl ? 38 : 24, T = 10, R = 12;
    const W = L + nx * U + R, H = T + ny * U + B, X = (x) => L + ((x - x0) / xs) * U, Y = (y) => T + ((y1 - y) / ys) * U;
    const root = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "fig fig-scatter", role: "img", "aria-label": "Scatter plot" });
    root.style.width = (+g.size || 14) + "em";
    const grid = svg("g", { stroke: "currentColor", "stroke-opacity": ".18", "stroke-width": ".7" });
    for (let i = 0; i <= nx; i++) grid.appendChild(svg("line", { x1: X(x0 + i * xs), y1: Y(y0), x2: X(x0 + i * xs), y2: Y(y1) }));
    for (let i = 0; i <= ny; i++) grid.appendChild(svg("line", { x1: X(x0), y1: Y(y0 + i * ys), x2: X(x1), y2: Y(y0 + i * ys) }));
    root.appendChild(grid);
    const ax = svg("g", { stroke: "currentColor", "stroke-width": "1.4" });
    ax.appendChild(svg("line", { x1: X(x0), y1: Y(y0), x2: X(x1), y2: Y(y0) })); ax.appendChild(svg("line", { x1: X(x0), y1: Y(y0), x2: X(x0), y2: Y(y1) }));
    root.appendChild(ax);
    const ex = nx > 10 ? 2 : 1, ey = ny > 10 ? 2 : 1;
    for (let i = 0; i <= nx; i += ex) label(root, X(x0 + i * xs), Y(y0) + 13, num(Math.round((x0 + i * xs) * 1e6) / 1e6), { "font-size": "10" });
    for (let i = 0; i <= ny; i += ey) label(root, X(x0) - 4, Y(y0 + i * ys) + 3.5, num(Math.round((y0 + i * ys) * 1e6) / 1e6), { "font-size": "10", "text-anchor": "end" });
    if (g.xl) label(root, (X(x0) + X(x1)) / 2, H - 4, g.xl, { "font-weight": "700", "font-size": "11" });
    if (g.yl) { const t = label(root, 0, 0, g.yl, { "font-weight": "700", "font-size": "11" }); t.setAttribute("transform", "translate(11," + (Y(y0) + Y(y1)) / 2 + ") rotate(-90)"); }
    if (g.line) {
        const [[ax1, ay1], [bx1, by1]] = g.line, m = (by1 - ay1) / (bx1 - ax1), at = (x) => ay1 + m * (x - ax1);
        let pa = [x0, at(x0)], pb = [x1, at(x1)];
        const clip = (p) => { if (p[1] > y1) return [ax1 + (y1 - ay1) / m, y1]; if (p[1] < y0) return [ax1 + (y0 - ay1) / m, y0]; return p; };
        pa = clip(pa); pb = clip(pb);
        root.appendChild(svg("line", { x1: X(pa[0]), y1: Y(pa[1]), x2: X(pb[0]), y2: Y(pb[1]), stroke: "currentColor", "stroke-width": "2", "stroke-dasharray": g.dash ? "6 4" : "none" }));
    }
    const dots = svg("g", { fill: "currentColor" });
    (g.pts || []).forEach(([x, y]) => dots.appendChild(svg("circle", { cx: X(x), cy: Y(y), r: "3.3" })));
    root.appendChild(dots);
    return root;
}

/** Angle diagrams: rays or lines from one point with labeled angle marks, or two parallel lines cut by a transversal. */
function angle(g) {
    const W = 220, H = 160, rad = (d) => (d * Math.PI) / 180;
    const root = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "fig fig-angle", role: "img", "aria-label": g.par != null ? "Parallel lines cut by a transversal" : "Angle diagram" });
    root.style.width = (+g.size || 13) + "em";
    const id = "fg" + (++uid); arrowDef(root, id);
    const ink = svg("g", { stroke: "currentColor", "stroke-width": "1.8", fill: "none", "stroke-linecap": "round" }); root.appendChild(ink);
    const txt = svg("g", { fill: "currentColor", "font-size": "13", "font-family": "inherit", "font-weight": "700", "text-anchor": "middle", stroke: "var(--fig-bg, #fff)", "stroke-width": "3.5", "paint-order": "stroke" });
    const mark = (cx, cy, a, b, t, sq, r0) => {   // an arc (or a square) from direction a to b (degrees, counterclockwise), and its label
        let span = ((b - a) % 360 + 360) % 360; const r = r0 || (span < 40 ? 30 : 20);
        if (sq) { const s = 9, u = [Math.cos(rad(a)), -Math.sin(rad(a))], v = [Math.cos(rad(b)), -Math.sin(rad(b))]; ink.appendChild(svg("path", { d: "M" + (cx + u[0] * s) + " " + (cy + u[1] * s) + " L" + (cx + (u[0] + v[0]) * s) + " " + (cy + (u[1] + v[1]) * s) + " L" + (cx + v[0] * s) + " " + (cy + v[1] * s), "stroke-width": "1.3" })); }
        else ink.appendChild(svg("path", { d: "M" + (cx + r * Math.cos(rad(a))) + " " + (cy - r * Math.sin(rad(a))) + " A" + r + " " + r + " 0 " + (span > 180 ? 1 : 0) + " 0 " + (cx + r * Math.cos(rad(b))) + " " + (cy - r * Math.sin(rad(b))), "stroke-width": "1.3" }));
        if (t) { const m = a + span / 2, lr = r + (span < 40 ? 16 : 13); const tt = svg("text", { x: cx + lr * Math.cos(rad(m)), y: cy - lr * Math.sin(rad(m)) + 4.5 }); tt.textContent = t; txt.appendChild(tt); }
    };
    if (g.par != null) {   // two horizontal parallel lines and a transversal at tilt degrees
        const tilt = +g.par || 60, y1 = 52, y2 = 112, cx = W / 2, dx = (y2 - y1) / 2 / Math.tan(rad(tilt));
        const P1 = [cx + dx, y1], P2 = [cx - dx, y2];
        [y1, y2].forEach((y) => ink.appendChild(svg("line", { x1: 14, y1: y, x2: W - 14, y2: y, "marker-start": "url(#" + id + ")", "marker-end": "url(#" + id + ")" })));
        const ext = 44, ux = Math.cos(rad(tilt)), uy = Math.sin(rad(tilt));
        ink.appendChild(svg("line", { x1: P1[0] + ux * ext, y1: P1[1] - uy * ext, x2: P2[0] - ux * ext, y2: P2[1] + uy * ext, "marker-start": "url(#" + id + ")", "marker-end": "url(#" + id + ")" }));
        // little arrowheads on the parallel lines (the "these are parallel" marks)
        [y1, y2].forEach((y) => ink.appendChild(svg("path", { d: "M" + (W - 40) + " " + (y - 4) + " L" + (W - 34) + " " + y + " L" + (W - 40) + " " + (y + 4), "stroke-width": "1.4" })));
        const dirs = { tr: [0, tilt], tl: [tilt, 180], bl: [180, 180 + tilt], br: [180 + tilt, 360] };
        (g.at || []).forEach((a) => { const P = a.p === 2 ? P2 : P1, [from, to] = dirs[a.q] || dirs.tr; mark(P[0], P[1], from, to, a.t, false, 16); });
        root.appendChild(txt); return root;
    }
    const cx = W / 2, cy = (g.lines || []).length ? H / 2 : H - 28, R = (g.lines || []).length ? 70 : 100;
    (g.lines || []).forEach((d) => ink.appendChild(svg("line", { x1: cx - R * Math.cos(rad(d)), y1: cy + R * Math.sin(rad(d)), x2: cx + R * Math.cos(rad(d)), y2: cy - R * Math.sin(rad(d)), "marker-start": "url(#" + id + ")", "marker-end": "url(#" + id + ")" })));
    (g.rays || []).forEach((d) => ink.appendChild(svg("line", { x1: cx, y1: cy, x2: cx + R * Math.cos(rad(d)), y2: cy - R * Math.sin(rad(d)), "marker-end": "url(#" + id + ")" })));
    ink.appendChild(svg("circle", { cx, cy, r: "2.6", fill: "currentColor", stroke: "none" }));
    (g.arcs || []).forEach((a) => mark(cx, cy, +a.a, +a.b, a.t, a.sq));
    root.appendChild(txt);
    return root;
}

/** A 3D solid with a dashed cutting plane, for 7.19 plane sections. */
function solid(g) {
    const W = 220, H = 158, k = g.k || "cyl", cut = g.cut || "par";
    const root = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "fig fig-solid", role: "img", "aria-label": "Solid figure with a cutting plane" });
    root.style.width = "12em";
    const ink = svg("g", { stroke: "currentColor", "stroke-width": "2", fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" });
    const hid = svg("g", { stroke: "currentColor", "stroke-width": "1.4", fill: "none", "stroke-dasharray": "3 3", "stroke-opacity": ".55" });
    const plane = svg("g", { stroke: "currentColor", "stroke-width": "1.8", fill: "currentColor", "fill-opacity": ".16", "stroke-dasharray": "5 3" });
    const ell = (cx, cy, rx, ry) => svg("ellipse", { cx, cy, rx, ry });
    const poly = (pts, grp) => grp.appendChild(svg("polygon", { points: pts.map((p) => p.join(",")).join(" ") }));
    const line = (a, b, grp) => grp.appendChild(svg("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }));
    if (k === "cyl") {
        ink.appendChild(ell(110, 38, 46, 14)); ink.appendChild(ell(110, 122, 46, 14));
        line([64, 38], [64, 122], ink); line([156, 38], [156, 122], ink);
        hid.appendChild(svg("path", { d: "M64 122 A46 14 0 0 0 156 122" }));
        if (cut === "par") plane.appendChild(ell(110, 80, 46, 14));
        else if (cut === "perp") poly([[86, 38], [134, 38], [134, 122], [86, 122]], plane);
        else poly([[70, 52], [150, 68], [150, 112], [70, 96]], plane);
    } else if (k === "cone") {
        ink.appendChild(ell(110, 124, 50, 14)); line([110, 28], [60, 124], ink); line([110, 28], [160, 124], ink);
        hid.appendChild(svg("path", { d: "M60 124 A50 14 0 0 0 160 124" }));
        if (cut === "par") plane.appendChild(ell(110, 86, 28, 9));
        else poly([[110, 28], [78, 124], [142, 124]], plane);
    } else if (k === "sph") {
        ink.appendChild(svg("circle", { cx: 110, cy: 80, r: 52 }));
        hid.appendChild(ell(110, 80, 52, 16));
        if (cut === "par") plane.appendChild(ell(110, 62, 44, 13));
        else if (cut === "perp") plane.appendChild(ell(110, 80, 16, 52));
        else plane.appendChild(svg("circle", { cx: 110, cy: 80, r: 36 }));
    } else if (k === "cube" || k === "prism") {
        const w = k === "cube" ? 70 : 86, h = k === "cube" ? 70 : 58, dx = 28, dy = 18;
        const F = [[58, 128], [58 + w, 128], [58 + w, 128 - h], [58, 128 - h]];
        const B = F.map(([x, y]) => [x + dx, y - dy]);
        poly(F, ink); line(F[2], B[2], ink); line(F[1], B[1], ink); line(B[1], B[2], ink); line(B[2], B[3], ink); line(B[3], B[0], hid); line(B[0], B[1], hid); line(F[0], B[0], hid);
        if (cut === "par") poly([[58, 128 - h / 2], [58 + w, 128 - h / 2], [58 + w + dx, 128 - h / 2 - dy], [58 + dx, 128 - h / 2 - dy]], plane);
        else if (cut === "perp") poly([[58 + w / 2, 128], [58 + w / 2, 128 - h], [58 + w / 2 + dx, 128 - h - dy], [58 + w / 2 + dx, 128 - dy]], plane);
        else poly([[58, 128 - h], [58 + w, 128], [58 + dx, 128 - dy]], plane);
    } else if (k === "pyr") {
        const base = [[62, 124], [150, 124], [174, 104], [86, 104]], apex = [118, 28];
        poly(base, ink); line(base[0], apex, ink); line(base[1], apex, ink); line(base[2], apex, ink); line(base[3], apex, hid);
        if (cut === "par") poly([[78, 96], [142, 96], [156, 84], [92, 84]], plane);
        else poly([apex, [78, 124], [142, 114]], plane);
    } else {
        const F = [[70, 126], [150, 126], [110, 58]], dx = 26, dy = 16, B = F.map(([x, y]) => [x + dx, y - dy]);
        poly(F, ink); line(F[1], B[1], ink); line(F[2], B[2], ink); line(B[0], B[1], hid); line(B[1], B[2], ink); line(B[2], B[0], hid); line(F[0], B[0], hid);
        if (cut === "par") poly([[82, 100], [138, 100], [110, 58 + 28]], plane);
        else poly([[90, 126], [90, 78], [90 + dx, 78 - dy], [90 + dx, 126 - dy]], plane);
    }
    root.appendChild(hid); root.appendChild(ink); root.appendChild(plane);
    return root;
}

/** The picture for a parsed token. */
export function figureEl(f) {
    css();
    try {
        const draw = { graph, table, nline, map: mapping, dots: dotplot, box: boxplot, scatter, angle, solid }[f.type];
        return draw ? draw(f.spec) : mapping(f.spec);
    }
    catch (e) { const s = document.createElement("span"); s.textContent = "[picture could not be drawn]"; return s; }
}

/** Does the picture show a function? true / false, or null when it cannot tell (lines and curves). */
export function isFunction(f) {
    const one = (pairs) => { const m = new Map(); for (const [x, y] of pairs) { const k = String(x); if (m.has(k) && String(m.get(k)) !== String(y)) return false; m.set(k, y); } return true; };
    if (f.type === "map") {
        const L = f.spec.left || [], arrows = f.spec.arrows || [];
        if (L.some((v) => !arrows.some(([a]) => String(a) === String(v)))) return false;   // every input needs an output
        return one(arrows);
    }
    if (f.type === "table") { const rows = f.spec.rows || []; return one(rows.map((r) => [r[0], r[1]])); }
    if (f.type === "graph") {
        const g = f.spec; if ((g.line || []).some(([a, b]) => a[0] === b[0]) || (g.seg || []).some(([a, b]) => a[0] === b[0])) return false;   // a vertical line
        if ((g.line || []).length || (g.seg || []).length || (g.curve || []).length || (g.open || []).length) return null;
        return one(g.pts || []);
    }
    return null;
}
