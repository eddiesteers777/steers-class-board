/* ==========================================
   Anchor Board — find the paper in a picture (Scan my paper, Phase 3a, Dec 3, 2026).
   Eddie asked for the Adobe Scan behaviour: the result is just the paper, not a photo with the room around it.
   3a finds the paper's four corners in the picture the student took; the page is then cut out and straightened at
   them (js/scanCam.js warp). Fix corners still starts from what was found, so a wrong guess is one drag away.

   No library (opencv.js is several MB, too heavy for school Chromebooks). The idea, on a small grey copy:
     1. split the picture into bright and dark at the level that best separates them (Otsu's method);
     2. the paper is the biggest bright patch;
     3. its outline (convex hull), then the four outline points that make the biggest four-sided shape;
     4. checks, so a wrong guess falls back to the frame instead: enough contrast, big enough but not the whole
        picture (a white wall behind white paper), page-shaped, and the patch really fills the shape.
   Pure functions on a grey array: no page, no canvas (tools/scan/find.test.mjs runs it in node).
========================================== */

export const MAX_SIDE = 320;   // the small copy's long side

/**
 * grey: Uint8Array/Uint8ClampedArray of brightness (0-255), w x h.
 * Returns { corners: [[x,y] top-left, top-right, bottom-right, bottom-left] in the same pixels, or null, why, ...numbers }.
 */
export function findPaper(grey, w, h) {
    const n = w * h, g = blur(grey, w, h);
    const t = otsu(g, n);
    let sb = 0, nb = 0, sd = 0, nd = 0;
    for (let i = 0; i < n; i++) if (g[i] > t) { sb += g[i]; nb++; } else { sd += g[i]; nd++; }
    const contrast = nb && nd ? sb / nb - sd / nd : 0;
    if (contrast < 30) return { corners: null, why: "no contrast", contrast: Math.round(contrast) };

    const comp = biggest(g, w, h, t);
    const area = comp.size / n;
    if (area < 0.12) return { corners: null, why: "too small", area: round(area) };

    const hull = convexHull(comp.edge);
    if (hull.length < 4) return { corners: null, why: "no shape" };
    const q = bestQuad(hull);
    const qa = polyArea(q) / n;
    if (qa > 0.92) return { corners: null, why: "fills the picture", area: round(qa) };
    if (qa < 0.12 || !convex(q)) return { corners: null, why: "no shape", area: round(qa) };

    const s = q.map((p, i) => Math.hypot(q[(i + 1) % 4][0] - p[0], q[(i + 1) % 4][1] - p[1]));
    const wide = (s[0] + s[2]) / 2, tall = (s[1] + s[3]) / 2, shape = Math.min(wide, tall) / Math.max(wide, tall);
    if (shape < 0.45) return { corners: null, why: "not page-shaped", shape: round(shape) };

    // the patch must fill the shape, and the shape must hold the patch
    let inQ = 0, compInQ = 0;
    const [x0, y0, x1, y1] = box(q, w, h);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        if (!inside(q, x + 0.5, y + 0.5)) continue;
        inQ++; if (comp.mask[y * w + x]) compInQ++;
    }
    const fill = inQ ? compInQ / inQ : 0, held = comp.size ? compInQ / comp.size : 0;
    if (fill < 0.85 || held < 0.9) return { corners: null, why: "not a clean page", fill: round(fill), held: round(held) };
    return { corners: q, why: "found", contrast: Math.round(contrast), area: round(qa), shape: round(shape), fill: round(fill), held: round(held) };
}

const round = (x) => Math.round(x * 100) / 100;

function blur(a, w, h) {   // 3 x 3 average: camera grain and pencil strokes fade into the paper
    const o = new Uint8ClampedArray(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let s = 0, c = 0;
        for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; s += a[yy * w + xx]; c++; } }
        o[y * w + x] = s / c;
    }
    return o;
}
/** The level that best splits the brightness into two groups (Otsu). */
export function otsu(a, n) {
    const hist = new Float64Array(256); for (let i = 0; i < n; i++) hist[a[i]]++;
    let sum = 0; for (let v = 0; v < 256; v++) sum += v * hist[v];
    let wb = 0, sb = 0, best = 0, t = 127;
    for (let v = 0; v < 256; v++) {
        wb += hist[v]; if (!wb) continue; const wf = n - wb; if (!wf) break;
        sb += v * hist[v]; const mb = sb / wb, mf = (sum - sb) / wf, between = wb * wf * (mb - mf) * (mb - mf);
        if (between > best) { best = between; t = v; }
    }
    return t;
}
/** The biggest connected bright patch: its mask, size, and the left- and right-most pixel of each row (for the outline). */
function biggest(g, w, h, t) {
    const seen = new Uint8Array(w * h), stack = new Int32Array(w * h);
    let best = null;
    for (let s = 0; s < w * h; s++) {
        if (seen[s] || g[s] <= t) continue;
        let top = 0, size = 0; stack[top++] = s; seen[s] = 1; const cells = [];
        while (top) {
            const i = stack[--top]; cells.push(i); size++;
            const x = i % w, y = (i - x) / w;
            if (x > 0) { const j = i - 1; if (!seen[j] && g[j] > t) { seen[j] = 1; stack[top++] = j; } }
            if (x < w - 1) { const j = i + 1; if (!seen[j] && g[j] > t) { seen[j] = 1; stack[top++] = j; } }
            if (y > 0) { const j = i - w; if (!seen[j] && g[j] > t) { seen[j] = 1; stack[top++] = j; } }
            if (y < h - 1) { const j = i + w; if (!seen[j] && g[j] > t) { seen[j] = 1; stack[top++] = j; } }
        }
        if (!best || size > best.size) best = { size, cells };
    }
    const mask = new Uint8Array(w * h), lo = new Int32Array(h).fill(-1), hi = new Int32Array(h).fill(-1);
    for (const i of best.cells) {
        mask[i] = 1; const x = i % w, y = (i - x) / w;
        if (lo[y] < 0 || x < lo[y]) lo[y] = x; if (x > hi[y]) hi[y] = x;
    }
    const edge = [];
    for (let y = 0; y < h; y++) if (lo[y] >= 0) { edge.push([lo[y], y], [hi[y] + 1, y]); edge.push([lo[y], y + 1], [hi[y] + 1, y + 1]); }
    return { size: best.size, mask, edge };
}
export function convexHull(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lower = [], upper = [];
    for (const q of p) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop(); lower.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop(); upper.push(q); }
    return lower.slice(0, -1).concat(upper.slice(0, -1));
}
export function polyArea(q) { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
/** Four outline points making the biggest four-sided shape: start at the far corners, then move each corner along the outline while it grows. */
function bestQuad(hull) {
    const pick = (f) => hull.reduce((b, p) => (f(p) < f(b) ? p : b), hull[0]);
    let q = [pick((p) => p[0] + p[1]), pick((p) => -(p[0] - p[1])), pick((p) => -(p[0] + p[1])), pick((p) => p[0] - p[1])];   // TL, TR, BR, BL
    for (let pass = 0; pass < 4; pass++) {
        let moved = false;
        for (let i = 0; i < 4; i++) {
            let best = polyArea(q), bp = q[i];
            for (const p of hull) { const t = q.slice(); t[i] = p; const a = polyArea(t); if (a > best + 1e-9 && convex(t)) { best = a; bp = p; } }
            if (bp !== q[i]) { q[i] = bp; moved = true; }
        }
        if (!moved) break;
    }
    return q.map((p) => p.slice());
}
export function convex(p) {
    let sign = 0;
    for (let i = 0; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4], d = p[(i + 2) % 4], z = (b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]);
        if (Math.abs(z) < 1e-6) return false;
        if (!sign) sign = Math.sign(z); else if (Math.sign(z) !== sign) return false;
    }
    return sign > 0;   // clockwise on screen: top-left, top-right, bottom-right, bottom-left
}
function inside(q, x, y) {
    for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) return false; }
    return true;
}
function box(q, w, h) {
    const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
    return [Math.max(0, Math.floor(Math.min(...xs))), Math.max(0, Math.floor(Math.min(...ys))), Math.min(w - 1, Math.ceil(Math.max(...xs))), Math.min(h - 1, Math.ceil(Math.max(...ys)))];
}
