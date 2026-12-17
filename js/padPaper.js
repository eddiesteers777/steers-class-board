/* ==========================================
   Anchor Board — the work pad's paper (Dec 16, Eddie: "make a way where the entire background could become a graph?
   It could become other useful things as well").
   drawPaper(ctx, kind, w, h, grow) draws one paper on a canvas that is w by h pad units (1 canvas pixel = 1 unit,
   1000 units = one screen across, as js/studentPad.js and js/padWork.js count). Used by the student's pad (a layer
   under the math tools and the ink, so the eraser never rubs the paper out) and by the teacher's replay, so both show
   the same paper. The kinds are padWork.PAPERS: grid, graph (four quadrants), q1 (quadrant I), dots, lines, blank.
   One square is 40 units, the same as the grid. The graph's origin sits where a student sees it first: near the middle
   of the first screen on an assignment's big paper (grow), the middle of the pad on Live notes.
========================================== */
export const SQ = 40;
export const PAPER_LABELS = { grid: "Grid", graph: "Graph", q1: "Quadrant I", dots: "Dots", lines: "Lined", blank: "Blank" };

const LINE = "#DCE7F5", LINE5 = "#C5D5EC", AXIS = "#14213D", NUM = "#5B6A88";
const snap = (v) => Math.round(v / SQ) * SQ;

/** Where the graph's (0, 0) is on a w by h paper. */
export function origin(kind, w, h, grow) {
    if (kind === "q1") return grow ? { x: 120, y: 400 } : { x: 80, y: Math.max(SQ * 2, Math.floor((h - 40) / SQ) * SQ) };
    return grow ? { x: 520, y: 240 } : { x: snap(w / 2), y: snap(h / 2) };
}

function grid(ctx, x0, y0, x1, y1, o) {
    // every square, with every fifth line a little darker (counted from the origin when there is one)
    const ox = o ? o.x : 0, oy = o ? o.y : 0;
    for (let x = x0 + ((((ox - x0) % SQ) + SQ) % SQ); x <= x1; x += SQ) {
        ctx.strokeStyle = o && Math.round((x - ox) / SQ) % 5 === 0 ? LINE5 : LINE; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
    }
    for (let y = y0 + ((((oy - y0) % SQ) + SQ) % SQ); y <= y1; y += SQ) {
        ctx.strokeStyle = o && Math.round((y - oy) / SQ) % 5 === 0 ? LINE5 : LINE; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    }
}

function axes(ctx, o, w, h, q1) {
    const xa = q1 ? o.x : 0, yb = q1 ? o.y : h;
    ctx.strokeStyle = AXIS; ctx.lineWidth = 2.6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(xa, o.y); ctx.lineTo(w, o.y); ctx.moveTo(o.x, 0); ctx.lineTo(o.x, yb); ctx.stroke();
    ctx.fillStyle = NUM; ctx.font = "600 14px 'Instrument Sans', system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    for (let x = o.x + ((((xa - o.x) % SQ) + SQ) % SQ); x <= w - 8; x += SQ) {
        const n = Math.round((x - o.x) / SQ); if (!n) continue;
        ctx.fillText(String(n).replace("-", "−"), x, o.y + 6);
    }
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (let y = o.y - Math.floor(o.y / SQ) * SQ; y <= yb; y += SQ) {
        const n = Math.round((o.y - y) / SQ); if (!n || y < 8) continue;
        ctx.fillText(String(n).replace("-", "−"), o.x - 7, y);
    }
    ctx.textAlign = "right"; ctx.textBaseline = "top"; ctx.fillText("0", o.x - 6, o.y + 6);
    // the axis names, in the first screen
    ctx.fillStyle = AXIS; ctx.font = "italic 700 19px 'Instrument Sans', Georgia, serif";
    ctx.textAlign = "right"; ctx.textBaseline = "bottom"; ctx.fillText("x", Math.min(w, 1000) - 12, o.y - 6);
    ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText("y", o.x + 9, 8);
}

/** Draw the paper `kind` on ctx (w by h units). grid also draws (the pad shows its grid with CSS instead). */
export function drawPaper(ctx, kind, w, h, grow) {
    if (!ctx || !w || !h) return;
    ctx.save(); ctx.lineCap = "butt";
    if (kind === "grid") grid(ctx, 0, 0, w, h, null);
    else if (kind === "graph" || kind === "q1") {
        const o = origin(kind, w, h, grow), q1 = kind === "q1";
        if (q1) grid(ctx, o.x, 0, w, o.y, o); else grid(ctx, 0, 0, w, h, o);
        axes(ctx, o, w, h, q1);
    } else if (kind === "dots") {
        ctx.fillStyle = "#A6B8D4";
        for (let y = SQ; y < h; y += SQ) for (let x = SQ; x < w; x += SQ) { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill(); }
    } else if (kind === "lines") {
        ctx.strokeStyle = "#C3D3EC"; ctx.lineWidth = 1.5;
        for (let y = SQ * 2; y < h; y += SQ) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
        ctx.strokeStyle = "#F0A3A3"; ctx.beginPath(); ctx.moveTo(SQ * 2, 0); ctx.lineTo(SQ * 2, h); ctx.stroke();
    }
    ctx.restore();
}

/** A small picture of a paper for the Paper menu (a canvas w by h pixels showing the top-left of the paper). */
export function paperThumb(kind, w = 84, h = 56) {
    const c = document.createElement("canvas"), r = Math.min(2, window.devicePixelRatio || 1);
    c.width = w * r; c.height = h * r; c.style.width = w + "px"; c.style.height = h + "px";
    const x = c.getContext("2d"); x.fillStyle = "#FBFCFE"; x.fillRect(0, 0, c.width, c.height);
    const k = r * 0.5; x.scale(k, k);   // half size: 2 squares of the thumb = 40 px
    const W = (w * r) / k, H = (h * r) / k;
    if (kind === "graph") { const o = { x: snap(W / 2), y: snap(H / 2) }; grid(x, 0, 0, W, H, o); x.strokeStyle = AXIS; x.lineWidth = 3; x.beginPath(); x.moveTo(0, o.y); x.lineTo(W, o.y); x.moveTo(o.x, 0); x.lineTo(o.x, H); x.stroke(); }
    else if (kind === "q1") { const o = { x: SQ, y: snap(H - SQ) }; grid(x, o.x, 0, W, o.y, o); x.strokeStyle = AXIS; x.lineWidth = 3; x.beginPath(); x.moveTo(o.x, o.y); x.lineTo(W, o.y); x.moveTo(o.x, 0); x.lineTo(o.x, o.y); x.stroke(); }
    else drawPaper(x, kind, W, H, false);
    return c;
}
