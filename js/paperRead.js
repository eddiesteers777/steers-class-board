/* ==========================================
   Anchor Board — reading scanned paper tests (Dec 10, 2026). See js/paperScan.js for the sheet and the rules.
   In: the copier's PDF, pictures, or a camera frame. Out, for each page: whose page it is and the bubble in each
   row, with anything unsure marked so the teacher looks before it counts. Everything runs on this device: no page
   or picture is uploaded or saved.
========================================== */
import * as P from "./paperScan.js?v=2";
import { AR } from "./vendor/aruco.js?v=1";
import * as T from "./paperTag.js?v=3";

let det = null;
const detector = () => det || (det = new AR.Detector({ dictionaryName: P.DICT, maxHammingDistance: 2 }));
const canvasOf = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

/** The pictures in a file: every page of a PDF (drawn at about 200 dots per inch), or the picture itself. */
let pdfjs = null;
export async function* picturesOf(file) {
    if (/pdf$/i.test(file.type) || /\.pdf$/i.test(file.name)) {
        if (!pdfjs) { pdfjs = await import("./vendor/pdfjs/pdf.min.js"); pdfjs.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdfjs/pdf.worker.min.js", import.meta.url).href; }
        const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
        try {
            for (let n = 1; n <= doc.numPages; n++) {
                const page = await doc.getPage(n), base = page.getViewport({ scale: 1 });
                const k = Math.min(2400 / Math.max(base.width, base.height), 200 / 72 * 1.2), vp = page.getViewport({ scale: k });
                const c = canvasOf(Math.round(vp.width), Math.round(vp.height)), ctx = c.getContext("2d", { willReadFrequently: true });
                ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
                await page.render({ canvasContext: ctx, viewport: vp }).promise; page.cleanup();
                yield { c, label: file.name + ", page " + n, of: doc.numPages, n };
            }
        } finally { doc.destroy(); }
        return;
    }
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, 3000 / Math.max(bmp.width, bmp.height)), c = canvasOf(Math.round(bmp.width * k), Math.round(bmp.height * k));
    const ctx = c.getContext("2d", { willReadFrequently: true }); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(bmp, 0, 0, c.width, c.height); bmp.close && bmp.close();
    yield { c, label: file.name, of: 1, n: 1 };
}

/** A grey copy no wider than max (long side), with a bilinear sampler in its own pixels. */
function grey(src, max) {
    const k = Math.min(1, max / Math.max(src.width, src.height)), W = Math.max(1, Math.round(src.width * k)), H = Math.max(1, Math.round(src.height * k));
    const c = canvasOf(W, H), ctx = c.getContext("2d", { willReadFrequently: true }); ctx.drawImage(src, 0, 0, W, H);
    const img = ctx.getImageData(0, 0, W, H), d = img.data, y = new Uint8ClampedArray(W * H);
    for (let i = 0; i < W * H; i++) y[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
    const at = (x, yy) => {
        if (!(x >= 0 && yy >= 0 && x <= W - 1 && yy <= H - 1)) return 255;
        const x0 = Math.floor(x), y0 = Math.floor(yy), x1 = Math.min(W - 1, x0 + 1), y1 = Math.min(H - 1, y0 + 1), fx = x - x0, fy = yy - y0;
        return (y[y0 * W + x0] * (1 - fx) + y[y0 * W + x1] * fx) * (1 - fy) + (y[y1 * W + x0] * (1 - fx) + y[y1 * W + x1] * fx) * fy;
    };
    return { W, H, k, img, at };
}

/** Find the four corner markers. Tries a few sizes (a phone photo and a 300 dpi scan need different ones). Returns { byId, k } in the source's pixels. */
function findMarks(src, fast, ids = P.MARK_IDS, enough = (b) => Object.keys(b).length === 4) {
    let best = null;
    for (const side of fast ? [1000, 1400] : [1400, 1000, 1900, 2600]) {
        if (best && side > Math.max(src.width, src.height) * 1.05) break;
        const g = grey(src, side), found = detector().detect(g.img), byId = {};
        found.forEach((m) => { if (ids.includes(m.id) && m.hammingDistance <= 2 && !byId[m.id]) byId[m.id] = m.corners.map((p) => ({ x: p.x / g.k, y: p.y / g.k })); });
        const n = Object.keys(byId).length;
        if (!best || n > best.n) best = { byId, n };
        if (enough(byId)) { best = { byId, n }; break; }
    }
    return best || { byId: {}, n: 0 };
}

/** Line the page up for one paper size. */
function lineUp(byId, paper) {
    const PP = P.paperOf(paper), mc = P.markerCorners(PP.w, PP.h), pairs = [];
    Object.entries(byId).forEach(([id, cs]) => cs.forEach((d, i) => pairs.push({ s: mc[id][i], d })));
    const H = P.homography(pairs);
    return { paper, PP, H, err: P.fitError(H, pairs) };
}

/** A straightened picture of part of the page (inches), for the teacher to look at. */
function crop(src, H, x0, y0, x1, y1, ppi = 110) {
    const W = Math.max(1, Math.round((x1 - x0) * ppi)), Ht = Math.max(1, Math.round((y1 - y0) * ppi));
    const sctx = src.getContext("2d", { willReadFrequently: true });
    // read only the source pixels the crop needs
    const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => P.apply(H, x, y));
    const bx0 = Math.max(0, Math.floor(Math.min(...corners.map((p) => p.x))) - 2), by0 = Math.max(0, Math.floor(Math.min(...corners.map((p) => p.y))) - 2);
    const bx1 = Math.min(src.width, Math.ceil(Math.max(...corners.map((p) => p.x))) + 2), by1 = Math.min(src.height, Math.ceil(Math.max(...corners.map((p) => p.y))) + 2);
    const bw = Math.max(1, bx1 - bx0), bh = Math.max(1, by1 - by0), s = sctx.getImageData(bx0, by0, bw, bh).data;
    const c = canvasOf(W, Ht), ctx = c.getContext("2d"), out = ctx.createImageData(W, Ht);
    for (let j = 0; j < Ht; j++) for (let i = 0; i < W; i++) {
        const p = P.apply(H, x0 + (i + 0.5) / ppi, y0 + (j + 0.5) / ppi), sx = Math.round(p.x) - bx0, sy = Math.round(p.y) - by0, o = (j * W + i) * 4;
        if (sx >= 0 && sy >= 0 && sx < bw && sy < bh) { const q = (sy * bw + sx) * 4; out.data[o] = s[q]; out.data[o + 1] = s[q + 1]; out.data[o + 2] = s[q + 2]; }
        else { out.data[o] = out.data[o + 1] = out.data[o + 2] = 255; }
        out.data[o + 3] = 255;
    }
    ctx.putImageData(out, 0, 0);
    return c.toDataURL("image/jpeg", 0.8);
}
function thumb(src, side = 220) { const k = side / Math.max(src.width, src.height), c = canvasOf(Math.round(src.width * k), Math.round(src.height * k)); c.getContext("2d").drawImage(src, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.7); }

/**
 * Read one picture against a test. Returns
 *   { ok: true, per, ni, pg, of, nm, run, qs: [{ k, t, n, pick, sure, why, fills, img }], name: crop of the name line }
 * or { ok: false, why: "nomarks" | "bent" | "code" | "other", thumb }.
 * opts.crops: "unsure" (default: only rows that need a look), "all" or "none". opts.fast: fewer tries at finding the
 * corners (the camera reads a new frame a few times a second anyway).
 */
export function readPicture(src, def, opts = {}) {
    const M = findMarks(src, !!opts.fast);
    if (M.n < 3) return { ok: false, why: M.n ? "partmarks" : "nomarks", thumb: thumb(src) };
    // which paper size fits the markers best
    const fits = Object.keys(P.PAPERS).map((pz) => lineUp(M.byId, pz)).filter((f) => f.H).sort((a, b) => a.err - b.err);
    let L = fits[0];
    if (!L || L.err > 0.06) return { ok: false, why: "bent", thumb: thumb(src) };
    const g = grey(src, 2600), sx = g.k;
    const sample = (H) => (x, y) => { const p = H.line ? H.line(x, y) : P.apply(H, x, y); return g.at(p.x * sx, p.y * sx); };
    // the code strip: each square's darkness against the paper just above and below it. Read it nudged a little each
    // way too, in case the page is curled at the bottom. A read counts only when the check bits hold, every square is
    // plainly black or white, and the code names a print run, a period, a student and a page of this test.
    let otherTest = false;
    const readCode = (L2) => {
        const s = sample(L2.H), cells = P.stripCells(L2.PP.w, L2.PP.h), tries = [[0, 0]];
        for (let k = 1; k <= 4; k++) tries.push([0, -0.025 * k], [0, 0.025 * k]);
        tries.push([-0.04, 0], [0.04, 0], [-0.04, -0.05], [0.04, -0.05], [-0.04, 0.05], [0.04, 0.05]);
        for (const [dx, dy] of tries) {
            const darks = cells.map((c) => {
                const x = c.x + dx, y = c.y + dy;
                let v = 0, n = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { v += s(x + i * P.SQ * 0.15, y + j * P.SQ * 0.15); n++; }
                const pp = []; for (const ox of [-0.08, 0, 0.08]) for (const oy of [-0.17, 0.17]) pp.push(s(x + ox, y + oy));
                pp.sort((a, b) => a - b);
                const paper = Math.max(60, pp[pp.length - 2]);
                return Math.max(0, Math.min(1, 1 - v / n / paper));
            });
            const id = P.decodeId(P.stripBits(darks));
            if (id && P.stripMargin(darks) >= 0.08) { if (P.idFits(P.findRun(def, id.run), id)) return id; if (!dx && !dy && !P.findRun(def, id.run)) otherTest = true; }
            if (opts.debug) opts.debug.push(darks.map((v) => Math.round(v * 100)));
        }
        return null;
    };
    let id = readCode(L);
    if (!id && fits[1] && fits[1].err < 0.06) { const id2 = readCode(fits[1]); if (id2) { id = id2; L = fits[1]; } }
    // a curled page: read the strip along the straight line between the two bottom corner squares instead
    const bl = M.byId[P.MARK_IDS[3]], br = M.byId[P.MARK_IDS[2]];
    if (!id && bl && br) for (const F of [L].concat(fits[1] && fits[1].err < 0.06 ? [fits[1]] : [])) {
        const mid = (cs) => ({ x: cs.reduce((a, p) => a + p.x, 0) / 4, y: cs.reduce((a, p) => a + p.y, 0) / 4 });
        const a = mid(bl), b = mid(br), len = Math.hypot(b.x - a.x, b.y - a.y), ppi = len / (F.PP.w - P.M), ux = (b.x - a.x) / len, uy = (b.y - a.y) / len, y0 = F.PP.h - P.M / 2;
        const H2 = { line: (x, y) => ({ x: a.x + ux * (x - P.M / 2) * ppi - uy * (y - y0) * ppi, y: a.y + uy * (x - P.M / 2) * ppi + ux * (y - y0) * ppi }) };
        id = readCode(Object.assign({}, F, { H: H2 }));
        if (id) break;
    }
    if (!id) return { ok: false, why: otherTest ? "other" : "code", thumb: thumb(src) };
    const run = P.findRun(def, id.run);
    if (!run) return { ok: false, why: "other", thumb: thumb(src) };
    if (run.pz !== L.paper) { const L2 = lineUp(M.byId, run.pz); if (L2.H && L2.err < 0.06) L = L2; }
    const page = run.pages[id.pg]; if (!page) return { ok: false, why: "code", thumb: thumb(src) };
    const s = sample(L.H), PP = L.PP;
    // each row of bubbles is found from its printed rings before its marks are read; a row whose rings can't be found
    // goes to the teacher
    const lost = [], fills = page.q.map((q, j) => {
        const xs = P.bubbleXs(PP.w, q.n), cy = q.top + P.BUB_DY, R = P.refineRow(s, xs, cy);
        lost[j] = R.score < P.RING_OK || R.ghost > R.score * 0.5 || Math.max(Math.abs(R.dx), Math.abs(R.dy)) > 0.09;
        return xs.map((x) => P.fillOf(s, x + R.dx, cy + R.dy));
    });
    const ans = P.pageAnswers(run, id, fills, lost);
    const want = opts.crops || "unsure";
    ans.qs.forEach((q, j) => {
        const top = page.q[j].top;
        if (want === "all" || (want === "unsure" && !q.sure)) q.img = crop(src, L.H, P.bubbleXs(PP.w, q.n)[0] - P.BUB_R - 0.3, top + 0.03, PP.w, top + P.BUB_DY + P.BUB_R + 0.13);
    });
    const name = want === "none" ? "" : crop(src, L.H, P.M + 0.2, 0.3, PP.w - P.M - 0.2, 0.72, 90);
    return Object.assign({ ok: true, run: run.c, name, err: Math.round(L.err * 1000) / 1000 }, ans);
}

/** Why a page couldn't be read, in words for the teacher. */
export const WHY = {
    nomarks: "No Anchor Board corner squares found. It may be a blank back, or not one of these test pages.",
    partmarks: "Only part of the page is in the picture. Scan it again with all four corners showing.",
    bent: "The page looks bent or blurred. Flatten it and scan it again.",
    code: "The squares along the bottom couldn't be read. Scan it again, or check nothing is written on them.",
    other: "This page is from a different test, or from an older print of this one.",
};

/**
 * Read a week paper's codes (js/paperTag.js) on one picture, against the saved runs (work/tags): the band at the top of
 * page 1, and the small code at the foot of every page (Dec 31). Either one is enough. Returns
 *   { ok: true, run, id, per, paper, name, spare, first, foot, img }   first: this is page 1 (its band is there);
 *     turn: quarter turns clockwise that stand the page up; foot: the foot code read, so every page of this copy should carry one
 * or { ok: false, why: "nomarks" (no code: on copies printed before Dec 31, one more page of the paper before) | "test"
 * (a paper test's page) | "bent" | "code" (a code that will not read: shown, never guessed) | "unknown" (from no saved print) }.
 * The two codes disagreeing (two sheets in one picture) is "code": never guessed.
 */
export function readTag(src, runs) {
    const [L, R] = T.BAND.ids, [FL, FR] = T.FOOT.ids, all = P.MARK_IDS.concat(T.FOOT.ids);
    const both = (b, a, c) => !!(b[a] && b[c]);
    const M = findMarks(src, false, all, (b) => both(b, FL, FR) || (b[P.MARK_IDS[2]] && b[P.MARK_IDS[3]]));
    const hasFoot = both(M.byId, FL, FR), hasBand = both(M.byId, L, R);
    if (!hasFoot && M.byId[P.MARK_IDS[2]] && M.byId[P.MARK_IDS[3]]) return { ok: false, why: "test" };
    if (!hasFoot && !hasBand) return { ok: false, why: "nomarks" };
    const g = grey(src, 2600);
    const band = hasBand ? readStrip(src, g, M.byId, T.BAND.ids, T.bandCorners(), T.bandCells(), T.BAND, runs, true) : null;
    const foot = hasFoot ? readStrip(src, g, M.byId, T.FOOT.ids, T.footCorners(), T.footCells(), T.FOOT, runs, !hasBand) : null;
    const good = [band, foot].filter((x) => x && x.ok);
    if (good.length === 2 && ["run", "per", "ni", "pg"].some((k) => band.id[k] !== foot.id[k])) return { ok: false, why: "code", img: band.img };
    if (good.length) return Object.assign({}, good[0], { first: hasBand, foot: !!(foot && foot.ok) });
    return [band, foot].find((x) => x && x.why === "unknown") || band || foot;
}
/** One strip between two markers. ids: [left, right]; cor and cells in the code's own inches; B: its size. */
function readStrip(src, g, byId, ids, cor, cells, B, runs, wantImg) {
    const pairs = [];
    ids.forEach((id) => byId[id].forEach((d, i) => pairs.push({ s: cor[id][i], d })));
    const H = P.homography(pairs);
    if (!H || P.fitError(H, pairs) > 0.04) return { ok: false, why: "bent" };
    const sx = g.k, s = (x, y) => { const p = P.apply(H, x, y); return g.at(p.x * sx, p.y * sx); };
    const a = P.apply(H, 0, B.h / 2), b = P.apply(H, B.w, B.h / 2), turn = (4 - Math.round(Math.atan2(b.y - a.y, b.x - a.x) / (Math.PI / 2))) % 4;   // quarter turns clockwise that stand the page up
    const img = wantImg ? crop(src, H, -0.05, -0.05, B.w + 0.05, B.h + 0.05, 140) : null;
    const tries = [[0, 0], [0, -0.02], [0, 0.02], [-0.03, 0], [0.03, 0], [0, -0.04], [0, 0.04]];
    let seen = null;
    for (const [dx, dy] of tries) {
        const below = []; for (let x = 0.2; x < B.w; x += 0.5) below.push(s(x, B.h + 0.05));   // the paper just under the code
        below.sort((a, b) => a - b);
        const paper = Math.max(60, below[Math.floor(below.length * 0.75)]);
        const darks = cells.map((c) => {
            let v = 0, n = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { v += s(c.x + dx + i * P.SQ * 0.15, c.y + dy + j * P.SQ * 0.15); n++; }
            return Math.max(0, Math.min(1, 1 - v / n / paper));
        });
        const bits = P.stripBits(darks);
        if (!bits || P.stripMargin(darks) < 0.08) continue;
        const got = T.readBand(bits, runs);
        if (!got.err) return Object.assign({ ok: true, img, turn }, got);
        if (got.err === "unknown") seen = got;
    }
    return { ok: false, why: seen ? "unknown" : "code", img };
}

/**
 * Is there nothing on this page but its code? (A blank back.) Looks at the page inside its margins and off the foot code,
 * in small squares: any square with a few plainly darker dots counts as writing, so one faint pencil stroke keeps a page.
 * turn: readTag's, for a page whose code read (the code is then at a known edge); null for a page with no code.
 */
export function isBlank(src, turn = null) {
    const g = grey(src, 1000), { W, H } = g, d = g.img.data;
    const lum = (i) => d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    const T0 = 20, m = Math.round(Math.min(W, H) * 0.05), foot = Math.round(Math.max(W, H) * 0.09), side = (k) => (turn === k ? foot : m);   // the edges hold copier shadows and hole punches, one of them the code
    const y0 = side(2), y1 = H - side(0), x0 = side(3), x1 = W - side(1);
    let marked = 0;
    for (let y = y0; y + T0 <= y1; y += T0) for (let x = x0; x + T0 <= x1; x += T0) {
        let max = 0; const v = [];
        for (let j = 0; j < T0; j++) for (let i = 0; i < T0; i++) { const l = lum(((y + j) * W + x + i) * 4); v.push(l); if (l > max) max = l; }
        let dark = 0; for (const l of v) if (max - l > 26) dark++;
        if (dark >= 6 && ++marked >= 2) return false;
    }
    return true;
}
