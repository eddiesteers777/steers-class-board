/* ==========================================
   Anchor Board — smooth pen lines (Eddie, Dec 8 2026: "Go" on the open-source review's pick).

   Until now every pen line was drawn as short straight pieces joined end to end, so writing on the board, in
   Spotlight and on the students' pads looked jagged, and every line was the same thickness. perfect-freehand
   (js/vendor/perfect-freehand.js, MIT) turns the SAME saved points into a smooth outline that thins a little where
   the pen moves fast, like ink. Only the drawing changes: the points saved in the database, their format and how
   many there are stay exactly as before, so old work opens the same way and nothing new is read or written.

   Pen lines get the ink look. Highlighter and eraser keep one even width (just smoothed), so a highlight stays an
   even band and the eraser rubs out what it covers. One dot (a tap) is a round dot, as before.
   If anything here fails, the line is drawn the old way, so a pad can never go blank because of it.
========================================== */
import { getStroke } from "./vendor/perfect-freehand.js";

const cache = new WeakMap();   // stroke object -> { sig, path }: a finished line is worked out once, not on every redraw

/** How each kind of line is shaped. A pen line averages the same amount of ink as the old line of that size (checked Dec 8
    on sample writing: 1.00), a little thicker where the pen slows and thinner where it moves fast. */
function options(w, kind, done) {
    const pen = kind === "pen";
    return {
        size: pen ? w * 1.45 : w,
        thinning: pen ? 0.3 : 0,
        smoothing: 0.5,
        streamline: 0.3,   // low: digits like 4 and 7 keep their corners
        simulatePressure: pen,
        last: !!done,
        start: { cap: true }, end: { cap: true },
    };
}

/** A closed, smooth shape through the outline points (curves through the midpoints). */
function outlinePath(o) {
    const p = new Path2D(), n = o.length;
    if (n < 3) return null;
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const m0 = mid(o[0], o[1]); p.moveTo(m0[0], m0[1]);
    for (let i = 1; i <= n; i++) { const a = o[i % n], m = mid(a, o[(i + 1) % n]); p.quadraticCurveTo(a[0], a[1], m[0], m[1]); }
    p.closePath(); return p;
}

/** The old drawing: straight pieces with round ends (the fallback). */
function plain(ctx, pts, w, color) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); if (pts.length === 1) ctx.lineTo(pts[0][0] + 0.1, pts[0][1]);
    ctx.stroke(); ctx.restore();
}

/**
 * Draw one line, smooth. The caller sets globalAlpha and globalCompositeOperation as before (highlighter, eraser).
 *   pts   [[x, y], ...] in canvas pixels, or a function returning them (only called when the shape isn't cached)
 *   w     the line width the old drawing used, in canvas pixels
 *   kind  "pen", "hi" (highlighter) or "eraser"
 *   done  true for a finished line (rounded end); false for the line being drawn right now
 *   key   the stroke object, to remember a finished line's shape (optional)
 *   sig   anything that changes when the same stroke must be drawn differently (canvas size); with key
 */
export function drawInk(ctx, { pts, w, kind = "pen", done = true, color, key = null, sig = "" }) {
    let list = null;
    const getPts = () => (list = list || (typeof pts === "function" ? pts() : pts) || []);
    try {
        const s = String(sig) + "|" + w + "|" + kind + "|" + (done ? 1 : 0);
        let path = null, hit = key && done ? cache.get(key) : null;
        if (hit && hit.sig === s) path = hit.path;
        else {
            const p = getPts(); if (!p.length) return;
            if (p.length === 1 || p.every((q) => q[0] === p[0][0] && q[1] === p[0][1])) {   // a tap: a round dot, as before
                path = new Path2D(); path.arc(p[0][0], p[0][1], Math.max(0.5, w / 2), 0, Math.PI * 2);
            } else {
                path = outlinePath(getStroke(p, options(w, kind, done)));
                if (!path) { plain(ctx, p, w, color); return; }
            }
            if (key && done && typeof key === "object") cache.set(key, { sig: s, path });
        }
        ctx.fillStyle = color; ctx.fill(path, "nonzero");
    } catch (e) {
        try { plain(ctx, getPts(), w, color); } catch (x) { /* nothing to draw */ }
    }
}

/** The board's saved points [x0, y0, x1, y1, ...] (0-10000 across and down) as canvas pixels. */
export function boardPts(flat, Wd, H) {
    const out = []; for (let i = 0; i + 1 < flat.length; i += 2) out.push([flat[i] / 10000 * Wd, flat[i + 1] / 10000 * H]); return out;
}
