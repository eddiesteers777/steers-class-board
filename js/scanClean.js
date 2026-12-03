/* ==========================================
   Anchor Board — the clean scan (Scan my paper, Dec 3, 2026).
   Eddie: "something ... after the paper is scanned (maybe it loads for a second) that refines the image to make the
   contrast between the white and black deeper." Runs on the Chromebook (no upload, no cost, works on slow Wi-Fi).

   On a grey copy of the straightened page, already enlarged (js/scanCam.js; smoother stroke edges, no new detail):
     1. paper level everywhere: the bright end of each small block (ink is a minority), a "brightest nearby" pass so a
        block full of writing still sees its paper, then smoothed; each pixel's darkness is measured against it, so
        shadows and uneven light are gone;
     2. lightly smoothed (grain drops about 3 times; a pencil line keeps its depth);
     3. the page's own numbers: what is left of the paper level and how grainy it is, area by area (up to 6% darker
        than the paper stays white), and how dark this student's writing is; broad grey areas much lighter than the
        writing (erasures) are taken away, ones as dark as the writing (shading, a filled-in bar) are kept. This student's
        pencil is (the middle of the marks clearly above the grain). Grain stays white; that pencil becomes black.
        A blank page has no marks, so nothing is stretched (grain never turns into specks);
     4. grain specks removed while still tiny (decimal points and minus signs are bigger and darker);
     5. strokes thickened by about half a pixel (thin lines stay joined), except in crowded small print, where each
        pixel is judged against the strokes right beside it so the gaps inside words stay white.
   Pure functions on arrays (tools/scan/clean.test.mjs runs them in node).
========================================== */

/** y: brightness 0-255 (any array), w x h. Returns { out: Uint8ClampedArray, stats }. */
export function cleanGrey(y, w, h) {
    const n = w * h, paper = paperLevel(y, w, h);
    // darkness against the paper (0 = paper), lightly smoothed: grain drops about 3 times, a pencil line keeps its depth
    const d = new Float32Array(n);
    for (let i = 0; i < n; i++) d[i] = 1 - y[i] / Math.max(24, paper[i]);
    const s = box(d, w, h);
    // each area's own paper level (what is left of it) and grain
    const { c, sd } = localPaper(s, w, h, paper);
    for (let i = 0; i < n; i++) s[i] -= c[i];
    const t0 = new Float32Array(n);   // darkness above the paper at or below which it stays white
    for (let i = 0; i < n; i++) t0[i] = Math.max(FLOOR, 4 * sd[i]);
    // Thin marks and broad grey areas. The broad part is what is left after wiping out everything narrower than about
    // a fifth of an inch (27 px on the enlarged page; a grey-level "opening": darkest-nearby, then brightest-nearby).
    // Every digit, letter and sign is smaller than that, so no part of the writing can count as broad (Dec 3: with a
    // 9 px window the two bars of an equals sign did, and faded). A patch crowded with writing is broken up by the
    // paper between the strokes. An erased answer (a wide smudge), a shaded box or a filled-in bar stays broad.
    const R = Math.max(8, Math.round(Math.min(w, h) / 80)), broad = opening(box(s, w, h), w, h, R);   // smoothed first: grain would pull the lowest-nearby down
    // how dark this student's writing is: the middle of the thin marks clearly above the paper
    let ink = [];
    for (let i = 0; i < n; i++) if (s[i] - Math.max(0, broad[i]) > t0[i] * 1.5) ink.push(s[i]);
    const none = ink.length < n * 0.0005, inkA = none ? null : Float32Array.from(ink); ink = null;
    const mid = none ? 0 : quantile(inkA, 0.5), solid = none ? 0 : quantile(inkA, 0.9);   // the middle, and the core of a solid stroke (stroke edges are lighter)
    // A broad area much lighter than a solid stroke of this writing (under 60% as dark) is an erasure: all of it
    // is taken away. One about as dark as the writing (90% or more) is shading or a fill: mostly kept. In between, in between.
    const kb = new Float32Array(n);   // how much broad grey was taken away at each pixel
    if (!none) for (let i = 0; i < n; i++) {
        const b = broad[i]; if (b <= 0) continue;
        const r = b / solid, k = r <= 0.6 ? 1 : r >= 0.9 ? 0.3 : 1 - (r - 0.6) / 0.3 * 0.7;
        kb[i] = k * b; s[i] -= kb[i];
    }
    const out = new Uint8ClampedArray(n), t1 = new Float32Array(n);
    // at or above: black. The middle of this page's marks, but never above 16% darker than the paper (so light
    // strokes on a page that also has dark ones still turn black), and well clear of the grain.
    for (let i = 0; i < n; i++) t1[i] = none ? Math.max(t0[i] * 3, 0.15) : Math.max(Math.min(mid, BLACK), t0[i] + 0.06, t0[i] * 1.8);
    // Small print (Dec 3: on Eddie's page the typed words became black dashes). Far from the camera, the gaps inside a
    // word blur to half as dark as the letters, which is already past "black" above. Where marks are crowded (a quarter
    // or more of the nearby pixels), each pixel is judged against the darkest stroke right beside it instead: under
    // half of that is a gap (white), near it is the letter (black). Handwriting with paper around it is not crowded and
    // keeps the rule above; a filled area is as dark as its neighbours, so it stays filled.
    // There the unsmoothed darkness is used (the light smoothing that tames grain would fill the gaps further; crowded
    // marks are far darker than the grain anyway).
    const crowd = crowded(s, t1, w, h), sharp = new Float32Array(n);
    for (let i = 0; i < n; i++) sharp[i] = d[i] - c[i] - kb[i];
    const lmax = maxNear(sharp, w, h, 2);
    for (let i = 0; i < n; i++) {
        const k = crowd[i]; let lo = t0[i], hi = t1[i], v = s[i];
        if (k > 0) { const p = lmax[i], lo2 = Math.max(lo, 0.55 * p), hi2 = Math.max(lo2 + 0.03, 0.85 * p); lo += k * (lo2 - lo); hi += k * (hi2 - hi); v += k * (sharp[i] - v); }
        let x = (v - lo) / (hi - lo); x = x < 0 ? 0 : x > 1 ? 1 : x;
        out[i] = Math.round(255 * (1 - x) * (1 - x));
    }
    // specks first, while grain is still a pixel or two (a decimal point is bigger and darker)
    const specks = despeck(out, w, h);
    // thicken: halfway toward the darkest neighbour (only ever darker, so paper stays white)
    // (not in crowded small print, where it would run the letters together again)
    const mn = minNear(out, w, h);
    for (let i = 0; i < n; i++) out[i] = Math.round(out[i] + (1 - crowd[i]) * (mn[i] - out[i]) / 2);
    let nsum = 0; for (let i = 0; i < n; i += 97) nsum += sd[i];
    return { out, stats: { grain: round(nsum / Math.ceil(n / 97)), marks: round(none ? 0 : mid), specks } };
}
/** 0 to 1 per pixel: how crowded with marks the area is (share of pixels past t within 7 px): 0 under 20%, 1 from 35%. */
function crowded(s, t, w, h) {
    const R = 7, S = new Float64Array((w + 1) * (h + 1)), o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += s[y * w + x] > t[y * w + x] ? 1 : 0; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + row; } }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1), y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1);
        const f = (S[y1 * (w + 1) + x1] - S[y0 * (w + 1) + x1] - S[y1 * (w + 1) + x0] + S[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
        o[y * w + x] = f <= 0.2 ? 0 : f >= 0.35 ? 1 : (f - 0.2) / 0.15;
    }
    return o;
}
/** The highest value within R px (a (2R+1) square), row-wise then column-wise. */
function maxNear(a, w, h, R) {
    const t = new Float32Array(w * h), o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = -Infinity; for (let k = Math.max(0, x - R); k <= Math.min(w - 1, x + R); k++) m = Math.max(m, a[y * w + k]); t[y * w + x] = m; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = -Infinity; for (let k = Math.max(0, y - R); k <= Math.min(h - 1, y + R); k++) m = Math.max(m, t[k * w + x]); o[y * w + x] = m; }
    return o;
}
// Up to 6% darker than the paper stays white: most erased pencil is lighter than that; faint writing (12% and more) is not.
const FLOOR = 0.045;
// Marks this much darker than the paper (after the broad part is halved) or more are black.
const BLACK = 0.16;
/**
 * Each area's paper level and grain, block by block. The paper level is the block's middle value (most of a block is
 * paper); the grain is measured on its bright side only (at or below the middle), which writing cannot reach, since
 * pencil only ever darkens. A block crowded with marks can put its middle on the marks: each block takes the lowest
 * paper level and the smallest grain within two blocks of it. Both smoothed. { c, sd } per pixel.
 */
function localPaper(s, w, h, paper) {
    const B = Math.max(16, Math.round(Math.min(w, h) / 20)), bw = Math.ceil(w / B), bh = Math.ceil(h / B), N = bw * bh;
    const cb = new Float32Array(N), gb = new Float32Array(N), pb = new Float32Array(N), hist = new Uint32Array(2001);
    const bin = (v) => { const k = Math.round((v + 1) * 1000); return k < 0 ? 0 : k > 2000 ? 2000 : k; };
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
        hist.fill(0); let cnt = 0;
        const x0 = bx * B, y0 = by * B, x1 = Math.min(w, x0 + B), y1 = Math.min(h, y0 + B);
        let ps = 0; for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { hist[bin(s[yy * w + xx])]++; ps += Math.max(24, paper[yy * w + xx]); cnt++; }
        pb[by * bw + bx] = ps / cnt;
        let k = 0, m = 0; for (; m < 2001; m++) { k += hist[m]; if (k >= cnt / 2) break; }
        let half = 0; for (let b = 0; b <= m; b++) half += hist[b];
        k = 0; let dd = 0; for (let b = m; b >= 0; b--) { k += hist[b]; if (k >= half / 2) { dd = m - b; break; } }
        cb[by * bw + bx] = m / 1000 - 1; gb[by * bw + bx] = 1.4826 * dd / 1000;
    }
    const low = (a) => { const o = new Float32Array(N); for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
        let m = Infinity; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < bh && xx >= 0 && xx < bw) m = Math.min(m, a[yy * bw + xx]); }
        o[y * bw + x] = m; } return o; };
    // Camera grain is about the same number of brightness levels everywhere, so in shadow (dimmer paper) it is a bigger
    // share of the paper. The lowest grain nearby is taken in brightness levels and then turned back into a share of
    // THIS block's paper, so a dark corner is not judged by its brighter neighbours' grain (Dec 3: specks in the corner).
    for (let i = 0; i < N; i++) gb[i] *= pb[i];
    const g = low(gb); for (let i = 0; i < N; i++) g[i] /= pb[i];
    return { c: up(gridPass(low(cb), bw, bh, null), bw, bh, B, w, h), sd: up(gridPass(g, bw, bh, null), bw, bh, B, w, h) };
}

const round = (x) => Math.round(x * 1000) / 1000;

/** The paper's brightness at every pixel. */
export function paperLevel(y, w, h) {
    const B = Math.max(8, Math.round(Math.min(w, h) / 40)), bw = Math.ceil(w / B), bh = Math.ceil(h / B);
    let lv = new Float32Array(bw * bh);
    const hist = new Uint32Array(256);
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
        hist.fill(0); let c = 0;
        for (let yy = by * B; yy < Math.min(h, by * B + B); yy++) for (let xx = bx * B; xx < Math.min(w, bx * B + B); xx++) { hist[y[yy * w + xx] | 0]++; c++; }
        let k = 0, need = c * 0.9, v = 0; for (; v < 256; v++) { k += hist[v]; if (k >= need) break; }   // 90th percentile: the paper, not the ink
        lv[by * bw + bx] = v;
    }
    // brightest nearby, three blocks each way: a filled-in area (a bar on a bar graph, a shaded box) up to about an
    // inch thick still sees the paper around it, so it is not taken for paper and hollowed out
    for (let k = 0; k < 3; k++) lv = gridPass(lv, bw, bh, Math.max);
    lv = gridPass(lv, bw, bh, null);
    const o = up(lv, bw, bh, B, w, h);
    // Second pass: that first guess sits a little above the paper, by different amounts in light and shadow, which
    // would make grain look like ink. Each block is re-centred on its own typical paper (the middle of its pixels that
    // are within 5% below the guess or above it, so even faint pencil is left out; if anything this leaves the paper
    // a shade bright, the safe side), smoothed, and the guess corrected by it.
    const fix = new Float32Array(bw * bh), rh = new Uint32Array(401);
    for (let pass = 0; pass < 2; pass++) {   // twice: a steep shadow needs a second step to settle
    // The first step also counts pixels down to 10% below the guess: where the light falls off toward a corner, the
    // brightest-nearby guess copies brighter neighbours and can sit 6-8% above the paper there, so a 5% window would
    // see only the top of the grain and leave grey specks (Dec 3). The second step, now close, uses the tight 5%.
    const lo = pass === 0 ? 0.9 : 0.95;
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
        rh.fill(0); let c = 0;
        for (let yy = by * B; yy < Math.min(h, by * B + B); yy++) for (let xx = bx * B; xx < Math.min(w, bx * B + B); xx++) {
            const r = y[yy * w + xx] / Math.max(1, o[yy * w + xx]); if (r < lo || r > 1.2) continue; rh[Math.round((r - 0.8) * 1000)]++; c++;   // paper only: even faint pencil (10%+ below) is never counted
        }
        let k = 0, b = 0; if (c) for (; b < 401; b++) { k += rh[b]; if (k >= c / 2) break; }
        fix[by * bw + bx] = c ? 0.8 + b / 1000 : 1;
    }
    const f = up(gridPass(fix, bw, bh, null), bw, bh, B, w, h);
    for (let i = 0; i < w * h; i++) o[i] *= f[i];
    }
    return o;
}
/** Block grid -> every pixel, bilinear between block centres. */
function up(lv, bw, bh, B, w, h) {
    const o = new Float32Array(w * h);
    for (let yy = 0; yy < h; yy++) {
        const fy = Math.min(bh - 1, Math.max(0, (yy + 0.5) / B - 0.5)), y0 = Math.floor(fy), y1 = Math.min(bh - 1, y0 + 1), ty = fy - y0;
        for (let xx = 0; xx < w; xx++) {
            const fx = Math.min(bw - 1, Math.max(0, (xx + 0.5) / B - 0.5)), x0 = Math.floor(fx), x1 = Math.min(bw - 1, x0 + 1), tx = fx - x0;
            const top = lv[y0 * bw + x0] + (lv[y0 * bw + x1] - lv[y0 * bw + x0]) * tx, bot = lv[y1 * bw + x0] + (lv[y1 * bw + x1] - lv[y1 * bw + x0]) * tx;
            o[yy * w + xx] = top + (bot - top) * ty;
        }
    }
    return o;
}
/** 3 x 3 pass over the block grid: Math.max (brightest nearby) or null (average). */
function gridPass(a, w, h, f) {
    const o = new Float32Array(a.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let m = f === Math.min ? Infinity : f ? -Infinity : 0, c = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const yy = y + dy, xx = x + dx; if (yy < 0 || yy >= h || xx < 0 || xx >= w) continue;
            const v = a[yy * w + xx]; if (f) m = f(m, v); else { m += v; c++; }
        }
        o[y * w + x] = f ? m : m / c;
    }
    return o;
}
function box(a, w, h) {
    const o = new Float32Array(a.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let s = 0, c = 0;
        for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; s += a[yy * w + xx]; c++; } }
        o[y * w + x] = s / c;
    }
    return o;
}
/**
 * Grey-level opening with a (2R+1) square: the lowest value nearby, then the highest of those nearby. Each is done
 * row-wise then column-wise with the van Herk / Gil-Werman running min/max (a few steps per pixel whatever R is).
 */
function opening(a, w, h, R) {
    const k = 2 * R + 1, L = Math.max(w, h) + 2 * R + k, buf = new Float32Array(L), g = new Float32Array(L), hh = new Float32Array(L);
    const line = (src, dst, len, at, isMin) => {
        const pad = isMin ? Infinity : -Infinity, n = len + 2 * R, m = Math.ceil(n / k) * k;
        for (let i = 0; i < m; i++) { const j = i - R; buf[i] = j >= 0 && j < len ? src[at(j)] : pad; }
        for (let b = 0; b < m; b += k) {
            g[b] = buf[b]; for (let i = b + 1; i < b + k; i++) g[i] = isMin ? Math.min(g[i - 1], buf[i]) : Math.max(g[i - 1], buf[i]);
            hh[b + k - 1] = buf[b + k - 1]; for (let i = b + k - 2; i >= b; i--) hh[i] = isMin ? Math.min(hh[i + 1], buf[i]) : Math.max(hh[i + 1], buf[i]);
        }
        for (let j = 0; j < len; j++) { const lo = j, hi = j + 2 * R; dst[at(j)] = isMin ? Math.min(hh[lo], g[hi]) : Math.max(hh[lo], g[hi]); }
    };
    const pass = (src, horiz, isMin) => {
        const o = new Float32Array(src.length);
        if (horiz) for (let y = 0; y < h; y++) line(src, o, w, (x) => y * w + x, isMin);
        else for (let x = 0; x < w; x++) line(src, o, h, (y) => y * w + x, isMin);
        return o;
    };
    return pass(pass(pass(pass(a, true, true), false, true), true, false), false, false);
}
function minNear(a, w, h) {
    const o = new Uint8ClampedArray(a.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let m = 255;
        for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; const v = a[yy * w + xx]; if (v < m) m = v; } }
        o[y * w + x] = m;
    }
    return o;
}
/**
 * Grain specks: a patch of up to 3 pixels, or up to 8 whose darkest pixel is not near black (above 40), is made white.
 * A pencil decimal point on the enlarged page is about 15 pixels or more and black in the middle, so it stays.
 * Returns how many were removed.
 */
function despeck(a, w, h) {
    const seen = new Uint8Array(w * h), stack = []; let removed = 0;
    for (let s = 0; s < w * h; s++) {
        if (seen[s] || a[s] >= 200) continue;
        const cells = []; let darkest = 255, big = false; stack.push(s); seen[s] = 1;   // patch: pixels under 200, touching
        while (stack.length) {
            const i = stack.pop(); if (!big) { cells.push(i); if (cells.length > 8) big = true; }
            if (a[i] < darkest) darkest = a[i];
            const x = i % w;
            if (x > 0 && !seen[i - 1] && a[i - 1] < 200) { seen[i - 1] = 1; stack.push(i - 1); }
            if (x < w - 1 && !seen[i + 1] && a[i + 1] < 200) { seen[i + 1] = 1; stack.push(i + 1); }
            if (i >= w && !seen[i - w] && a[i - w] < 200) { seen[i - w] = 1; stack.push(i - w); }
            if (i < w * (h - 1) && !seen[i + w] && a[i + w] < 200) { seen[i + w] = 1; stack.push(i + w); }
        }
        if (!big && (cells.length <= 3 || darkest > 40)) { for (const i of cells) a[i] = 255; removed++; }
    }
    return removed;
}
/** The q-th quantile (0-1) of the values, by a 1000-step histogram of 0-1 (values above 1 count as 1). */
export function quantile(arr, q) {
    const hist = new Uint32Array(1001); let n = 0;
    for (let i = 0; i < arr.length; i++) { const v = arr[i]; hist[v <= 0 ? 0 : v >= 1 ? 1000 : Math.round(v * 1000)]++; n++; }
    let k = 0; const need = n * q;
    for (let b = 0; b <= 1000; b++) { k += hist[b]; if (k >= need) return b / 1000; }
    return 1;
}

/**
 * Which way the lines of writing run on a page: "across" (as read), "down" (the page is on its side) or "unsure",
 * with the share it is based on. Dec 3: a sheet with two worksheets printed side by side is wider than tall when held
 * normally, and the scan turned it as if it were a tall page held sideways. Now a wide page is only turned when its
 * lines run down the picture.
 * The page is cut into squares; in each, the darkness of every row and every column is averaged. Lines of writing
 * make the row averages jump up and down many times (ink, gap, ink...) and the column averages barely move, or the
 * other way round. Jumps from one row to the next are used, so a shadow across the page (a slow change) counts for
 * little. Only the busiest half of the squares count (blank paper says nothing), and the middle of their answers is
 * taken, so one square with the desk's edge or a bar in it cannot decide.
 */
export function textDirection(y, w, h) {
    const spread = (p) => {   // how much the averages vary once a steady slope across the square (a shadow) is taken out
        const n = p.length, mx = (n - 1) / 2; let my = 0, sxy = 0, sxx = 0; for (let k = 0; k < n; k++) my += p[k]; my /= n;
        for (let k = 0; k < n; k++) { sxy += (k - mx) * (p[k] - my); sxx += (k - mx) ** 2; }
        const b = sxy / sxx; let v = 0; for (let k = 0; k < n; k++) v += (p[k] - my - b * (k - mx)) ** 2; return v;
    };
    const T = Math.max(24, Math.round(Math.min(w, h) / 5)), tiles = [];
    for (let y0 = 0; y0 + T <= h; y0 += T) for (let x0 = 0; x0 + T <= w; x0 += T) {
        const rows = new Float64Array(T), cols = new Float64Array(T);
        for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const v = 255 - y[(y0 + j) * w + x0 + i]; rows[j] += v; cols[i] += v; }
        const vr = spread(rows), vc = spread(cols);
        tiles.push({ all: vr + vc, f: vr / (vr + vc || 1) });
    }
    if (tiles.length < 4) return { dir: "unsure", share: 0.5 };
    tiles.sort((a, b) => b.all - a.all);
    const busy = tiles.slice(0, Math.ceil(tiles.length / 2)).map((t) => t.f).sort((a, b) => a - b), share = busy[Math.floor(busy.length / 2)];
    return { dir: share > 0.62 ? "across" : share < 0.38 ? "down" : "unsure", share: round(share) };
}

/**
 * The gentle clean scan, for a sharp camera (Dec 3: on Eddie's iPhone, 1082 px across the page, the strong clean scan
 * turned printed = - + signs into black squares and broke thin letters, while the photo read perfectly). Same paper
 * level (shadows and uneven light gone, paper white), then the darkness is stretched, never forced to black or white:
 * camera grain and paper texture go white, the darkest writing on the page goes black, everything between gets darker
 * in proportion, so the soft edges that make small print readable are kept. No smoothing, no speck removal (a period
 * stays), no thickening. y: brightness 0-255, w x h. Returns { out, stats }.
 */
export function gentleGrey(y, w, h) {
    const n = w * h, paper = paperLevel(y, w, h), d = new Float32Array(n);
    for (let i = 0; i < n; i++) d[i] = 1 - y[i] / Math.max(24, paper[i]);
    const { c, sd } = localPaper(box(d, w, h), w, h, paper);
    // white at or below: grain and paper texture (3 times this area's grain, never under 4% darker than the paper)
    const lo = new Float32Array(n); for (let i = 0; i < n; i++) { d[i] -= c[i]; lo[i] = Math.max(0.04, 3 * sd[i] * 3); }   // sd is of the smoothed copy: about a third of the raw grain
    // black at or above: most of the way to the core of this page's darkest marks, capped at 30% (see hi)
    let ink = []; for (let i = 0; i < n; i += 2) if (d[i] > 2.5 * lo[i]) ink.push(d[i]);
    const none = ink.length < n * 0.0003, core = none ? 0 : quantile(Float32Array.from(ink), 0.9); ink = null;
    const hi = none ? 0.5 : Math.min(0.3, Math.max(0.2, 0.8 * core));   // never above 30% darker than the paper, so ordinary pencil is black even next to dark print
    const out = new Uint8ClampedArray(n);
    for (let i = 0; i < n; i++) {
        let x = (d[i] - lo[i]) / Math.max(0.05, hi - lo[i]); x = x < 0 ? 0 : x > 1 ? 1 : x;
        out[i] = Math.round(255 * (1 - x) * (1 - x));   // middle greys darker, so faint pencil stands out more than in the photo
    }
    let nsum = 0; for (let i = 0; i < n; i += 97) nsum += sd[i];
    return { out, stats: { grain: round(nsum / Math.ceil(n / 97)), marks: round(core), specks: 0, mode: "gentle" } };
}
