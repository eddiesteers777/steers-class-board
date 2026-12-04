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
 * How paper-like each pixel is (RGBA in, 0-255 out): bright AND not tinted. Paper is white or grey; skin, hair, wood and
 * most walls have colour (Dec 3: on the front camera the finder took Eddie's face as the page, by brightness alone).
 * Brightness minus twice the colour spread: paper about 220 -> 200, skin about 165 -> under 60, pencil stays dark grey.
 */
export function paperGrey(d, n) {
    const o = new Uint8ClampedArray(n);
    for (let i = 0; i < n; i++) {
        const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
        o[i] = r * 0.299 + g * 0.587 + b * 0.114 - 2 * (Math.max(r, g, b) - Math.min(r, g, b));
    }
    return o;
}

/**
 * grey: Uint8Array/Uint8ClampedArray of brightness (0-255), w x h.
 * Returns { corners: [[x,y] top-left, top-right, bottom-right, bottom-left] in the same pixels, or null, why, ...numbers }.
 */
export function findPaper(grey, w, h) {
    const n = w * h, g = blur(grey, w, h);
    const t0 = otsu(g, n);
    let sb = 0, nb = 0, sd = 0, nd = 0;
    for (let i = 0; i < n; i++) if (g[i] > t0) { sb += g[i]; nb++; } else { sd += g[i]; nd++; }
    const contrast = nb && nd ? sb / nb - sd / nd : 0;
    if (contrast < 30) return { corners: null, why: "no contrast", contrast: Math.round(contrast) };
    const mb = sb / nb, md = sd / nd;
    // Several brightness levels (Dec 3 camera check: "not a clean page" at the one level): hands, skin or a pale wall
    // can join the paper at Otsu's level and drop out at a brighter one; a shadowed side can drop out at Otsu's level
    // and stay in at a darker one. At each level the patch is also tried with thin links cut (fingers, a strip of
    // wall touching a corner). The biggest page-shaped result wins; Otsu's plain try is reported when none passes.
    const levels = [...new Set([t0 - (t0 - md) * 0.25, t0, t0 + (mb - t0) * 0.2, t0 + (mb - t0) * 0.4, t0 + (mb - t0) * 0.6, t0 + (mb - t0) * 0.75].map(Math.round))];
    let first = null, tries = 0; const good = [];
    for (const t of levels) {
        const base = new Uint8Array(n); for (let i = 0; i < n; i++) base[i] = g[i] > t ? 1 : 0;
        for (const e of [0, 1, 2]) {
            tries++;
            const r = judge(patch(base, w, h, e), w, h, n);
            if (t === t0 && e === 0) first = r;
            if (r.why === "found") good.push({ r, d: Math.abs(t - t0), e });
        }
    }
    // Dec 3 (Eddie's two-worksheet sheet): a hand or sleeve touching a corner joined the paper at a darker level, and
    // that bigger outline still passed, so a corner of the desk and an arm were saved with the page. A real page edge
    // is a clear step from bright to dark along all four sides; a side that cuts across the desk or a hand is not. So
    // only outlines whose weakest side is a clear step (at least 60% of the best such outline's) can win. Then the
    // biggest page wins; among pages within 3% of it (the same page traced a pixel in or out), the one traced nearest
    // Otsu's level and with the fewest cuts, whose edge sits on the paper's real edge.
    for (const c of good) c.edge = edgeStep(c.r.quad, g, w, h);
    const sharpest = Math.max(0, ...good.map((c) => c.edge)), clean = good.filter((c) => c.edge >= sharpest * 0.6);
    const top = Math.max(0, ...clean.map((c) => c.r.area));
    const best = clean.filter((c) => c.r.area >= top * 0.97).sort((a, b) => a.d - b.d || a.e - b.e)[0];
    const r = best ? best.r : first;
    return { ...r, contrast: Math.round(contrast), tries };
}
/**
 * How clearly an outline sits on an edge: along each side (20 points, its middle 80%), the brightness 3 px inside minus
 * 3 px outside; the middle of those per side (so a finger over part of a side does not count), and the weakest side.
 */
function edgeStep(q, g, w, h) {
    const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
    const at = (x, y) => { const xi = Math.round(x), yi = Math.round(y); return xi >= 0 && xi < w && yi >= 0 && yi < h ? g[yi * w + xi] : null; };
    let weakest = Infinity;
    for (let i = 0; i < 4; i++) {
        const a = q[i], b = q[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        let nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
        if (nx * (cx - a[0]) + ny * (cy - a[1]) < 0) { nx = -nx; ny = -ny; }   // pointing into the page
        const steps = [];
        for (let k = 0; k < 20; k++) {
            const t = 0.1 + 0.8 * k / 19, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
            const vin = at(x + 3 * nx, y + 3 * ny), vout = at(x - 3 * nx, y - 3 * ny);
            if (vin !== null && vout !== null) steps.push(vin - vout);
        }
        if (steps.length < 5) continue;
        steps.sort((u, v) => u - v); weakest = Math.min(weakest, steps[steps.length >> 1]);
    }
    return weakest === Infinity ? 0 : weakest;
}
/** Is this patch a page? { corners or null, why, numbers, mask }. */
function judge(comp, w, h, n) {
    const area = comp.size / n, mask = comp.mask;
    if (area < 0.12) return { corners: null, why: "too small", area: round(area), mask };
    const hull = convexHull(comp.edge);
    if (hull.length < 4) return { corners: null, why: "no shape", mask };
    const q = bestQuad(hull);
    const qa = polyArea(q) / n;
    if (qa > 0.92) return { corners: null, why: "fills the picture", area: round(qa), mask, quad: q };
    if (qa < 0.12 || !convex(q)) return { corners: null, why: "no shape", area: round(qa), mask, quad: q };
    // Dec 3: held close to the front camera, the page ran off the top or bottom and the picture's edge was taken as the
    // page's (saved 620 x 659, part of the page lost). A patch lying along any edge of the picture is not a whole page.
    const run = (len, at) => { let c = 0; for (let k = 0; k < len; k++) if (mask[at(k)]) c++; return c / len; };
    const off = Math.max(run(w, (k) => k), run(w, (k) => (h - 1) * w + k), run(h, (k) => k * w), run(h, (k) => k * w + w - 1));
    if (off > 0.1) return { corners: null, why: "runs off the picture", area: round(qa), mask, quad: q };
    const s = q.map((p, i) => Math.hypot(q[(i + 1) % 4][0] - p[0], q[(i + 1) % 4][1] - p[1]));
    const wide = (s[0] + s[2]) / 2, tall = (s[1] + s[3]) / 2, shape = Math.min(wide, tall) / Math.max(wide, tall);
    if (shape < 0.45) return { corners: null, why: "not page-shaped", shape: round(shape), area: round(qa), mask, quad: q };
    // the patch must fill the shape, and the shape must hold the patch
    let inQ = 0, compInQ = 0;
    const [x0, y0, x1, y1] = box(q, w, h);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        if (!inside(q, x + 0.5, y + 0.5)) continue;
        inQ++; if (mask[y * w + x]) compInQ++;
    }
    const fill = inQ ? compInQ / inQ : 0, held = comp.size ? compInQ / comp.size : 0;
    const nums = { area: round(qa), shape: round(shape), fill: round(fill), held: round(held), mask, quad: q };
    if (fill < 0.85 || held < 0.9) return { corners: null, why: "not a clean page", ...nums };
    return { corners: q, why: "found", ...nums };
}
/** The biggest bright patch of a 0/1 mask, after shaving e pixels off every edge (cuts thin links) and growing it back inside the mask. */
function patch(base, w, h, e) {
    let m = base;
    for (let k = 0; k < e; k++) m = step(m, w, h, 0, null);
    let comp = biggest(m, w, h);
    if (!comp) return { size: 0, mask: new Uint8Array(w * h), edge: [] };
    let cm = comp.mask;
    for (let k = 0; k < e; k++) cm = step(cm, w, h, 1, base);
    return e ? outline(cm, w, h) : comp;
}
/** One pixel of shrinking (grow 0) or growing (grow 1, only into `within`), 4 neighbours. */
function step(m, w, h, grow, within) {
    const o = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (grow) { o[i] = m[i] || (within[i] && ((x > 0 && m[i - 1]) || (x < w - 1 && m[i + 1]) || (y > 0 && m[i - w]) || (y < h - 1 && m[i + w]))) ? 1 : 0; }
        else o[i] = m[i] && x > 0 && x < w - 1 && y > 0 && y < h - 1 && m[i - 1] && m[i + 1] && m[i - w] && m[i + w] ? 1 : 0;
    }
    return o;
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
/** The biggest connected patch of a 0/1 mask: its own mask, size, and the outline points of each row. */
function biggest(m, w, h) {
    const seen = new Uint8Array(w * h), stack = new Int32Array(w * h);
    let best = null;
    for (let s = 0; s < w * h; s++) {
        if (seen[s] || !m[s]) continue;
        let top = 0; stack[top++] = s; seen[s] = 1; const cells = [];
        while (top) {
            const i = stack[--top]; cells.push(i);
            const x = i % w;
            if (x > 0 && !seen[i - 1] && m[i - 1]) { seen[i - 1] = 1; stack[top++] = i - 1; }
            if (x < w - 1 && !seen[i + 1] && m[i + 1]) { seen[i + 1] = 1; stack[top++] = i + 1; }
            if (i >= w && !seen[i - w] && m[i - w]) { seen[i - w] = 1; stack[top++] = i - w; }
            if (i < w * (h - 1) && !seen[i + w] && m[i + w]) { seen[i + w] = 1; stack[top++] = i + w; }
        }
        if (!best || cells.length > best.length) best = cells;
    }
    if (!best) return null;
    const mask = new Uint8Array(w * h); for (const i of best) mask[i] = 1;
    return outline(mask, w, h);
}
function outline(mask, w, h) {
    let size = 0; const edge = [];
    for (let y = 0; y < h; y++) {
        let lo = -1, hi = -1;
        for (let x = 0; x < w; x++) if (mask[y * w + x]) { size++; if (lo < 0) lo = x; hi = x; }
        if (lo >= 0) edge.push([lo, y], [hi + 1, y], [lo, y + 1], [hi + 1, y + 1]);
    }
    return { size, mask, edge };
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

/* Dec 3, Teacher scan: has the paper in view changed (flipped, or the next one)? Used by scanCam's waitChange. */
/** The paper's look, for "has it changed?": 24 x 30 cell averages inside its corners' box (inner 84%), each over the
 *  average of all of them, so a light change cancels and a hand's wobble of a few pixels barely moves it. */
export function pageThumb(g, w, h, c) {
    const GX = 24, GY = 30, xs = c.map((p) => p[0]), ys = c.map((p) => p[1]);
    const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
    const x0 = bx0 + (bx1 - bx0) * 0.08, x1 = bx1 - (bx1 - bx0) * 0.08, y0 = by0 + (by1 - by0) * 0.08, y1 = by1 - (by1 - by0) * 0.08;
    const t = new Float32Array(GX * GY); let sum = 0;
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
        const cx0 = Math.max(0, Math.floor(x0 + (x1 - x0) * i / GX)), cx1 = Math.min(w, Math.max(cx0 + 1, Math.floor(x0 + (x1 - x0) * (i + 1) / GX)));
        const cy0 = Math.max(0, Math.floor(y0 + (y1 - y0) * j / GY)), cy1 = Math.min(h, Math.max(cy0 + 1, Math.floor(y0 + (y1 - y0) * (j + 1) / GY)));
        let v = 0, n = 0; for (let y = cy0; y < cy1; y++) for (let x = cx0; x < cx1; x++) { v += g[y * w + x]; n++; }
        t[j * GX + i] = n ? v / n : 0; sum += t[j * GX + i];
    }
    const m = sum / t.length || 1; for (let k = 0; k < t.length; k++) t[k] /= m;
    return t;
}
export const thumbDiff = (a, b) => { let d = 0; for (let k = 0; k < a.length; k++) d += Math.abs(a[k] - b[k]); return d / a.length; };
