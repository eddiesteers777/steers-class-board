/* ==========================================
   Anchor Board — the camera for Scan my paper (scan.html): open it, show a page-shaped guide over the preview,
   take one picture cut to the guide and clean it up with Student Work's own shrink() (a grey JPEG under
   900,000 characters, so one page fits one saved document). No network here: the student page uploads.
========================================== */
import { shrink } from "./studentWork.js?v=58";
import { findPaper, paperGrey, MAX_SIDE, pageThumb, thumbDiff } from "./scanFind.js?v=5";
import { cleanGrey, gentleGrey, textDirection } from "./scanClean.js?v=3";

export const PAGE = 8.5 / 11;    // letter paper, standing up
export const SIDE = 11 / 8.5;    // letter paper held sideways (Dec 3: on a 1280 x 720 camera a sideways page gets about 700 px across, upright about 540)
const whole = (aspect) => aspect === PAGE || aspect === SIDE;   // a whole page (not a Sharper half)
// Half a page, plus a little past the middle so the two halves overlap (a line shown twice beats a line lost).
// On a 1280 x 720 camera (the Dec 3, 2026 camera check: student Chromebooks have one 720p front camera) a whole page
// came out 546 px across, "barely readable"; each half fills the frame's width and comes out about 1,000 px across.
export const HALF = 8.5 / 5.75;
const GOOD = 1000;               // pixels across the page we aim for
export const CAP = 900000;       // one saved page must stay under this many characters (Student Work's limit)
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Open a camera: the back one first, at the sharpest size it offers. Resolves { stream, track, devices, info }; throws the browser's error. */
export async function openCamera(deviceId = "") {
    if (!isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { const e = new Error("no camera api"); e.name = "NoCameraApi"; throw e; }
    const size = { width: { ideal: 4096 }, height: { ideal: 3072 } };
    const want = deviceId ? { deviceId: { exact: deviceId }, ...size } : { facingMode: { ideal: "environment" }, ...size };
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: want, audio: false }); }
    catch (e) { if (e.name !== "OverconstrainedError") throw e; stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); }
    const track = stream.getVideoTracks()[0];
    let devices = [];
    try { devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput"); } catch { /* ok */ }
    const s = track.getSettings ? track.getSettings() : {}, cap = track.getCapabilities ? track.getCapabilities() : {};
    const info = {
        deviceId: s.deviceId || deviceId, label: track.label || "(no name)", facing: s.facingMode || "not reported", cameras: devices.length,
        w: s.width || 0, h: s.height || 0, live: (s.width || "?") + " × " + (s.height || "?"), max: cap.width && cap.height ? cap.width.max + " × " + cap.height.max : "not reported",
        photo: "not supported",
    };
    if ("ImageCapture" in window) {
        try {
            const pc = await new ImageCapture(track).getPhotoCapabilities();
            info.photo = pc.imageWidth && pc.imageWidth.max ? pc.imageWidth.max + " × " + pc.imageHeight.max : "supported, size not reported";
        } catch { info.photo = "not supported by this camera"; }
    }
    return { stream, track, devices, info };
}
export function stopCamera(cam) { if (cam && cam.stream) cam.stream.getTracks().forEach((t) => t.stop()); }

/** What to tell the student (or the teacher) when the camera does not start. */
export function blockedHtml(e) {
    return {
        NotAllowedError: `<p class="plead"><b>The camera is blocked.</b></p>
          <p class="plead">If Chrome never asked to use the camera, the school's Chromebook settings are blocking it for this site.
          IT would need to allow the camera for <b>anchorboard.web.app</b>.</p>
          <p class="plead">If you chose Block by mistake, click the camera icon at the right of the address bar, choose <b>Allow</b>,
          and tap Try again.</p>`,
        NotFoundError: `<p class="plead"><b>No camera was found</b> on this device.</p>`,
        OverconstrainedError: `<p class="plead"><b>No camera was found</b> on this device.</p>`,
        NotReadableError: `<p class="plead"><b>The camera is busy.</b> Close any other tab or app that is using it (Meet, the Camera app), then tap Try again.</p>`,
        NoCameraApi: `<p class="plead"><b>This page cannot reach the camera.</b> Open it from https://anchorboard.web.app in Chrome.</p>`,
    }[e.name] || `<p class="plead"><b>The camera did not start</b> (${esc(e.name || e)}).</p>`;
}

/** Where the guide sits, in the view's pixels and as fractions of the camera picture. */
/** True when a whole page would come out under GOOD pixels across on this camera: then each side is two half shots. */
export function useHalves(cam) {
    const w = cam.info.w, h = cam.info.h;
    if (!w || !h) return true;
    return Math.min(h * 0.94 * PAGE, w * 0.94) < GOOD;
}
function guideBox(view, vw, vh, aspect) {
    const W = view.clientWidth, H = view.clientHeight;
    const k = Math.min(W / vw, H / vh), dw = vw * k, dh = vh * k, dx = (W - dw) / 2, dy = (H - dh) / 2;   // object-fit: contain
    let gh = dh * 0.94, gw = gh * aspect;
    if (gw > dw * 0.94) { gw = dw * 0.94; gh = gw / aspect; }
    const gx = dx + (dw - gw) / 2, gy = dy + (dh - gh) / 2;
    return { px: { left: gx, top: gy, width: gw, height: gh }, f: { x: (gx - dx) / dw, y: (gy - dy) / dh, w: gw / dw, h: gh / dh } };
}

/**
 * The live preview with the guide, inside `host`. onReady() fires once the picture is showing. Returns { vid, snap(), setMirror(), stop() }.
 * Phase 3b (whole-page pictures only, when onAuto is given): about four times a second the paper finder runs on the live
 * picture and its outline is drawn over the preview; once the paper has been found and held still for about a second,
 * awayOk (Dec 31, papers with codes): the paper gone from view for about a second also counts as a new paper, since two
 * students' copies of one worksheet can look the same.
 * onAuto() is called once (the page then takes the picture, as if Take picture was tapped). The button still works.
 */
export function mountPreview(host, cam, { label = "Fill this with the page", mirror = false, aspect = PAGE, onReady = () => {}, onAuto = null, photoOnly = false, waitChange = "", awayOk = false } = {}) {
    host.innerHTML = `<div class="scview"><video playsinline muted autoplay></video><div class="scguide"><span>${esc(label)}</span></div>
      <svg class="sclive" aria-hidden="true"><polygon></polygon></svg><div class="schold" aria-live="polite"></div>
      <div class="scbusy" role="status"><span>${photoOnly ? "Straightening the page…" : "Cleaning up your scan…"}</span></div></div>`;
    const view = host.firstElementChild, vid = view.querySelector("video"), guide = view.querySelector(".scguide");
    const svg = view.querySelector(".sclive"), poly = svg.querySelector("polygon"), hold = view.querySelector(".schold");
    vid.id = "vid"; view.id = "view"; guide.id = "guide";
    vid.classList.toggle("mirror", mirror);
    vid.srcObject = cam.stream;
    const place = () => {
        if (!vid.videoWidth) return;
        const g = guideBox(view, vid.videoWidth, vid.videoHeight, aspect).px;
        Object.assign(guide.style, { left: g.left + "px", top: g.top + "px", width: g.width + "px", height: g.height + "px", transform: "none" });
    };
    const live = { on: !!onAuto && whole(aspect), mirror, prev: null, still: 0, hint: null, timer: 0, fired: false, armed: Date.now() + 1200, wait: !!waitChange, ref: null, away: 0 };
    vid.onloadedmetadata = () => { cam.info.w = vid.videoWidth; cam.info.h = vid.videoHeight; cam.info.live = vid.videoWidth + " × " + vid.videoHeight; place(); onReady(); if (live.on) tick(); };
    new ResizeObserver(place).observe(view);
    const small = document.createElement("canvas"), sx = small.getContext("2d", { willReadFrequently: true });
    const STILL = 4;   // checks in a row with the paper found and not moving (about a second)
    function tick() {
        if (!live.on || live.fired || !document.body.contains(vid)) return;
        live.timer = setTimeout(tick, 250);
        const vw = vid.videoWidth, vh = vid.videoHeight; if (!vw || vid.readyState < 2) return;
        const k = Math.min(1, MAX_SIDE / Math.max(vw, vh)), w = Math.round(vw * k), h = Math.round(vh * k);
        if (small.width !== w) { small.width = w; small.height = h; }
        sx.drawImage(vid, 0, 0, w, h);
        const g = paperGrey(sx.getImageData(0, 0, w, h).data, w * h), r = findPaper(g, w, h);
        if (!r.corners) { if (live.wait && awayOk && live.ref && ++live.away >= 3) live.wait = false; live.prev = null; live.still = 0; live.hint = null; view.classList.remove("found"); hold.textContent = r.why === "runs off the picture" ? "Move back a little: show the whole page" : ""; return; }
        live.away = 0;
        const moved = live.prev ? Math.max(...r.corners.map((p, i) => Math.hypot(p[0] - live.prev[i][0], p[1] - live.prev[i][1]))) : 99;
        live.still = moved <= Math.max(2.5, w * 0.012) ? live.still + 1 : 0;
        live.prev = r.corners; live.hint = r.corners.map(([x, y]) => [x / w, y / h]);
        // outline in the view's pixels (object-fit: contain; mirrored like the video when the preview is mirrored)
        const W = view.clientWidth, H = view.clientHeight, s = Math.min(W / vw, H / vh), dx = (W - vw * s) / 2, dy = (H - vh * s) / 2;
        poly.setAttribute("points", live.hint.map(([fx, fy]) => { const x = dx + fx * vw * s; return (live.mirror ? W - x : x).toFixed(1) + "," + (dy + fy * vh * s).toFixed(1); }).join(" "));
        view.classList.add("found");
        // Dec 3, Teacher scan: right after a picture the same side is still in view. With waitChange, nothing is taken
        // until what is on the paper changes (flipped over, or the next paper) or it moves a long way. Losing the paper
        // for a moment is not enough on its own: the finder can miss a frame while the same side is still there.
        if (live.wait) {
            const t = pageThumb(g, w, h, r.corners);
            if (!live.ref) live.ref = { t, c: r.corners };
            else if (thumbDiff(t, live.ref.t) > CHANGED || cornerMove(r.corners, live.ref.c) > 0.15) { live.wait = false; live.still = 0; live.armed = Date.now() + 600; }
            if (live.wait) { hold.textContent = waitChange; return; }
        }
        if (Date.now() < live.armed) { hold.textContent = "Paper found"; return; }
        // the camera has few pixels: wait until the page fills most of the picture (taller than 70% of it, or wider than 85%)
        const ys = r.corners.map((p) => p[1]), xs = r.corners.map((p) => p[0]);
        if ((Math.max(...ys) - Math.min(...ys)) / h < 0.7 && (Math.max(...xs) - Math.min(...xs)) / w < 0.85) { live.still = 0; hold.textContent = "Paper found. Bring it closer…"; return; }
        hold.textContent = live.still >= STILL ? "Got it" : "Paper found. Hold still…";
        if (live.still >= STILL) { live.fired = true; clearTimeout(live.timer); onAuto(); }
    }
    return {
        vid,
        setMirror: (on) => { live.mirror = on; vid.classList.toggle("mirror", on); },
        snap: (how = "button") => { live.fired = true; clearTimeout(live.timer); view.classList.add("busy"); return snap(cam, vid, view, aspect, live.hint, how, live.mirror, photoOnly).finally(() => view.classList.remove("busy")); },
        stop: () => { live.on = false; clearTimeout(live.timer); },
        resume: () => { if (onAuto && whole(aspect)) { live.on = true; live.fired = false; live.still = 0; live.armed = Date.now() + 1200; tick(); } },
    };
}

/** How far the paper's corners have moved, over the size of the paper. */
const cornerMove = (a, b) => { let d = 0; for (let k = 0; k < 4; k++) d = Math.max(d, Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1])); return d / Math.max(1, Math.hypot(a[0][0] - a[2][0], a[0][1] - a[2][1])); };
const CHANGED = 0.03;   // find.test.mjs: a wobble stays under it, another page goes over
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);
const RAW_MAX = 4096;   // the whole picture is kept (up to this size) so the corners can be moved afterwards

/**
 * One picture. The whole frame is kept as `raw`; the page is cut from it at the paper's corners (or the guide's).
 * Phase 3b+: on a camera whose full-size photo is no bigger than its video (the student Chromebooks), a whole page is
 * taken as FRAMES video frames in a row, which finish() lines up and averages (less grain, so faint pencil stands out).
 * Resolves a shot (see finish()).
 */
const FRAMES = 5;
async function snap(cam, vid, view, aspect, hint = null, how = "button", mirror = false, photoOnly = false) {
    const vw = vid.videoWidth, vh = vid.videoHeight, f = guideBox(view, vw, vh, aspect).f;
    const pw = +(String(cam.info.photo || "").match(/^(\d+)/) || [])[1] || 0, burst = whole(aspect) && pw <= vw * 1.2;
    let src = null, source = "live video frame", frames = [];
    if (!burst && "ImageCapture" in window && !/not supported/.test(cam.info.photo)) {
        try {   // a full-size still is sharper than a video frame, when the camera offers one with the same shape
            const blob = await withTimeout(new ImageCapture(cam.track).takePhoto(), 5000);
            const bmp = await createImageBitmap(blob);
            if (Math.abs(bmp.width / bmp.height - vw / vh) < 0.03) { src = bmp; source = "full-size photo"; }
            else { cam.info.photoShape = bmp.width + " × " + bmp.height + " (different shape, not used)"; bmp.close && bmp.close(); }
        } catch (e) { cam.info.photoErr = e.message || e.name; }
    }
    if (!src) src = vid;
    const raw = rawOf(src, src === vid ? vw : src.width, src === vid ? vh : src.height);
    if (src !== vid && src.close) src.close();
    if (burst) {
        for (let k = 1; k < FRAMES; k++) { await nextFrame(vid); frames.push(rawOf(vid, vw, vh)); }
        source = FRAMES + " video frames";
    }
    const W = raw.width, H = raw.height, x0 = f.x * W, y0 = f.y * H, x1 = (f.x + f.w) * W, y1 = (f.y + f.h) * H;
    const guide = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    if (!whole(aspect)) return finish({ raw, corners: guide, source, guide: true, how, photoOnly });   // halves: the guide, as before
    let auto = locate(raw);   // Phase 3a: the paper's own corners when they can be found, else the guide's
    if (!auto.corners && hint) auto = { corners: hint.map(([fx, fy]) => [fx * W, fy * H]), why: "found", detail: "found in the live picture (" + auto.detail + " in the photo)" };
    return finish({ raw, frames, corners: auto.corners || guide, source, guide: !auto.corners, auto, how, mirror, photoOnly });
}
const nextFrame = (vid) => new Promise((ok) => {
    let done = false; const go = () => { if (!done) { done = true; ok(); } };
    if (vid.requestVideoFrameCallback) vid.requestVideoFrameCallback(go);
    setTimeout(go, 120);
});
/**
 * Find the paper in the whole picture (js/scanFind.js on a small grey copy), corners scaled back up and pulled in
 * 1.5 small-copy pixels so no strip of desk is left along the edge. { corners or null, why }.
 */
export function locate(raw) {
    try {
        const k = Math.min(1, MAX_SIDE / Math.max(raw.width, raw.height)), w = Math.max(1, Math.round(raw.width * k)), h = Math.max(1, Math.round(raw.height * k));
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(raw, 0, 0, w, h);
        const r = findPaper(paperGrey(x.getImageData(0, 0, w, h).data, w * h), w, h);
        const nums = ["area", "shape", "fill", "held", "contrast"].filter((k) => r[k] != null).map((k) => k + " " + r[k]).join(", ");
        const detail = r.why + (nums ? ": " + nums : "");
        if (!r.corners) return { corners: null, why: r.why, detail };
        const cx = r.corners.reduce((s, p) => s + p[0], 0) / 4, cy = r.corners.reduce((s, p) => s + p[1], 0) / 4, sx = raw.width / w, sy = raw.height / h;
        const corners = r.corners.map(([px, py]) => { const d = Math.hypot(cx - px, cy - py) || 1; return [(px + 1.5 * (cx - px) / d) * sx, (py + 1.5 * (cy - py) / d) * sy]; });
        return { corners, why: "found", detail };
    } catch (e) { return { corners: null, why: "error: " + (e.message || e.name) }; }
}
function rawOf(src, w, h) {
    const k = Math.min(1, RAW_MAX / Math.max(w, h)), c = document.createElement("canvas");
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext("2d", { willReadFrequently: true }).drawImage(src, 0, 0, c.width, c.height);
    return c;
}

/** A photo from the Camera app or a file: the paper's corners when found, else just inside the picture's edges. */
export async function fromFile(f) {
    const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
    const raw = rawOf(bmp, bmp.width, bmp.height); bmp.close && bmp.close();
    const W = raw.width, H = raw.height, m = 0.01, auto = locate(raw);
    const edge = [[W * m, H * m], [W * (1 - m), H * m], [W * (1 - m), H * (1 - m)], [W * m, H * (1 - m)]];
    return finish({ raw, corners: auto.corners || edge, source: "Camera app or file (" + (f.type || "image") + ")", guide: false, auto });
}

/**
 * Cut the page out of the whole picture at four corners (top-left, top-right, bottom-right, bottom-left), straighten
 * it, check the light and focus, and clean it up. Resolves { raw, corners, source, out, q, meta } — pass it back with
 * new corners to redo the cut.
 */
export async function finish(shot) {
    const fit = letterFit(shot.corners);
    let page = warp(shot.raw, shot.corners, fit.w, fit.h), used = 1;
    if (shot.frames && shot.frames.length) ({ page, used } = stack(page, shot.frames.map((fr) => warp(fr, shot.corners, page.width, page.height))));
    const wide = isWide(shot.corners), lines = textDirection(lum(page.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, page.width, page.height).data, page.width * page.height), page.width, page.height);
    const turn = (turnFor(shot, wide ? lines : null) + (shot.spin || 0)) % 4;
    // Dec 3 (Eddie's iPhone): a tall page whose lines run down is on its side, but which side its top is on cannot be
    // read reliably from the page (tried: ascenders, margins; on Eddie's two real pages the clues disagreed). So it is
    // not guessed: the result asks the student to tap Turn left or Turn right (one tap, always right).
    const side = !wide && lines.dir === "down" ? ((shot.spin || 0) % 2 ? "" : "side") : "";
    if (turn) page = rotate(page, turn);
    const q = quality(page);
    const c = await clean(page, shot.photoOnly);
    return { ...shot, ...pick(shot.photoOnly ? { ...shot, look: "photo" } : shot, c), q, meta: { source: shot.source, srcW: shot.raw.width, srcH: shot.raw.height, pageW: page.width, pageH: page.height, cropped: true, moved: !!shot.moved, found: shot.auto ? shot.auto.why : "", foundDetail: shot.auto ? shot.auto.detail || shot.auto.why : "", how: shot.how || "", frames: shot.frames && shot.frames.length ? used + " of " + (shot.frames.length + 1) : "", turn, lines: side || (wide ? lines.dir : ""), sideways: !!side, letter: fit.was, clean: c.stats } };
}
/**
 * Dec 3: a page held up to the camera is tipped a little, so it looks shorter than it is (saved 612 x 711, letter would
 * be 612 x 792). When the measured shape is close to letter paper (short side 0.72 to 0.88 of the long side; letter is
 * 0.77), the page is straightened to exactly 8.5 x 11, keeping the measured short side (its pixels across). Other shapes
 * (a half sheet, a card) keep their own. { w, h, was } or {} (warp's own size).
 */
function letterFit(c) {
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const wide = Math.max(d(c[0], c[1]), d(c[3], c[2])), tall = Math.max(d(c[0], c[3]), d(c[1], c[2]));
    const short = Math.min(wide, tall), long = Math.max(wide, tall), r = short / long, L = 8.5 / 11;
    if (r < 0.72 || r > 0.88 || Math.abs(r - L) < 0.005) return {};
    const k = Math.min(1, 1400 / (short / L)), sw = Math.round(short * k), lw = Math.round(short / L * k);
    return wide >= tall ? { w: lw, h: sw, was: Math.round(r * 100) / 100 } : { w: sw, h: lw, was: Math.round(r * 100) / 100 };
}
/**
 * Quarter turns (clockwise) to stand the page up. A wide page (wider than tall in the picture) is turned only when its
 * lines of writing run down the picture (js/scanClean.js textDirection): then it is a tall page held sideways, with its
 * top on the left of the screen as the frame says, and one turn clockwise brings the top up (with the preview
 * mirrored, the screen's left is the picture's right: three turns). Lines running across mean a wide sheet (two
 * worksheets side by side, Dec 3): left as it is. Unsure (a nearly blank page): left as it is; the Rotate button is there.
 */
function isWide(c) {
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    return (d(c[0], c[1]) + d(c[3], c[2])) / 2 > (d(c[0], c[3]) + d(c[1], c[2])) / 2 * 1.05;
}
function turnFor(shot, lines) {
    return lines && lines.dir === "down" ? (shot.mirror ? 3 : 1) : 0;
}
export function rotate(src, turn) {
    const c = document.createElement("canvas"), odd = turn % 2;
    c.width = odd ? src.height : src.width; c.height = odd ? src.width : src.height;
    const x = c.getContext("2d"); x.translate(c.width / 2, c.height / 2); x.rotate(turn * Math.PI / 2); x.drawImage(src, -src.width / 2, -src.height / 2);
    return c;
}
/**
 * Several straightened copies of the same page -> one, averaged. Each copy is first lined up with the first by the
 * whole-pixel shift (up to 6 px each way) that matches best, since a hand moves a little between frames; a copy that
 * still does not match (the paper moved or blurred) is left out. Averaging N copies cuts camera grain about sqrt(N) times.
 */
export function stack(ref, copies) {
    const w = ref.width, h = ref.height, n = w * h, R = 6, M = 12;
    const rd = ref.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data, ry = lum(rd, n);
    const sum = new Float32Array(n * 3); for (let i = 0; i < n; i++) { sum[i * 3] = rd[i * 4]; sum[i * 3 + 1] = rd[i * 4 + 1]; sum[i * 3 + 2] = rd[i * 4 + 2]; }
    // Rough then fine: shifts in steps of 2 on a softened copy (so a thin line still pulls the match the right way),
    // then the best one checked a pixel either way on the sharp copy. Every column, so a pencil line is never skipped.
    const soft = (y0) => { const o = new Float32Array(n); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; o[i] = (y0[i - w - 1] + y0[i - w] + y0[i - w + 1] + y0[i - 1] + y0[i] + y0[i + 1] + y0[i + w - 1] + y0[i + w] + y0[i + w + 1]) / 9; } return o; };
    const sad = (a, b, dx, dy, ys) => { let s = 0, c = 0; for (let y = M; y < h - M; y += ys) { const r0 = y * w, c0 = (y + dy) * w + dx; for (let x = M; x < w - M; x++) { s += Math.abs(a[r0 + x] - b[c0 + x]); c++; } } return s / (c || 1); };
    const rs = soft(ry);
    const fit = copies.map((cp) => {
        const cd = cp.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data, cy = lum(cd, n), cs = soft(cy);
        let best = Infinity, bx = 0, by = 0;
        for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) { const v = sad(rs, cs, dx, dy, 3); if (v < best) { best = v; bx = dx; by = dy; } }
        const cx = bx, cyy = by; best = Infinity;
        for (let dy = cyy - 1; dy <= cyy + 1; dy++) for (let dx = cx - 1; dx <= cx + 1; dx++) { if (Math.abs(dx) > R + 1 || Math.abs(dy) > R + 1) continue; const v = sad(ry, cy, dx, dy, 2); if (v < best) { best = v; bx = dx; by = dy; } }
        return { cd, best, bx, by };
    });
    // a copy that matches far worse than the others (the paper moved, or a blur) is left out; grain alone matches about equally
    const typical = fit.map((f) => f.best).sort((a, b) => a - b)[Math.floor((fit.length - 1) / 2)] || 0;
    let used = 1;
    for (const { cd, best, bx, by } of fit) {
        if (best > Math.max(8, typical * 1.5)) continue;
        used++;
        for (let y = 0; y < h; y++) {
            const yy = Math.min(h - 1, Math.max(0, y + by));
            for (let x = 0; x < w; x++) {
                const xx = Math.min(w - 1, Math.max(0, x + bx)), i = (y * w + x) * 3, j = (yy * w + xx) * 4;
                sum[i] += cd[j]; sum[i + 1] += cd[j + 1]; sum[i + 2] += cd[j + 2];
            }
        }
    }
    if (used === 1) return { page: ref, used };
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    const ox = out.getContext("2d"), od = ox.createImageData(w, h), o = od.data;
    for (let i = 0; i < n; i++) { o[i * 4] = sum[i * 3] / used; o[i * 4 + 1] = sum[i * 3 + 1] / used; o[i * 4 + 2] = sum[i * 3 + 2] / used; o[i * 4 + 3] = 255; }
    ox.putImageData(od, 0, 0);
    return { page: out, used };
}

/**
 * Two half shots (top, bottom) -> one page: each half straightened at its own corners, both brought to the same width
 * (the narrower one, so nothing is blown up), the top stacked on the bottom, then the usual light/focus check and grey
 * cleanup. Resolves { parts: [top, bottom], out, q, meta }; fix either part's corners and stitch again.
 */
export async function stitch(top, bottom) {
    const a = warp(top.raw, top.corners), b = warp(bottom.raw, bottom.corners), w = Math.min(a.width, b.width);
    const ha = Math.round(a.height * w / a.width), hb = Math.round(b.height * w / b.width);
    const page = document.createElement("canvas"); page.width = w; page.height = ha + hb;
    const x = page.getContext("2d"); x.drawImage(a, 0, 0, w, ha); x.drawImage(b, 0, ha, w, hb);
    const q = quality(page);
    const c = await clean(page);
    return { parts: [top, bottom], look: top.look, ...pick(top, c), q, meta: { source: top.source + ", two halves", srcW: top.raw.width, srcH: top.raw.height, pageW: w, pageH: ha + hb, cropped: true, halves: true, moved: !!(top.moved || bottom.moved), clean: c.stats } };
}

/**
 * The page -> two saved JPEGs (Dec 3, Eddie: "refine the image to make the contrast between the white and black
 * deeper"): the clean scan (js/scanClean.js: paper white, this student's pencil black, on a copy enlarged up to twice
 * so stroke edges come out smooth) and the plain photo (the straightened page as the camera saw it, in colour), which
 * the student can keep instead if the clean scan lost something (highlighter, colour, light shading). Both through
 * Student Work's shrink() (size and compression only). { clean, photo, stats }.
 */
export async function clean(page, photoOnly = false) {
    await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0)));   // let "Cleaning up your scan…" show first
    // Dec 3, Teacher scan on Eddie's phone: "it would just be a photo" (found, straightened, letter shape, frames, turned;
    // no clean-up). The photo only, through the same shrink().
    if (photoOnly) return { photo: await shrink(await new Promise((ok) => page.toBlob(ok, "image/jpeg", 0.95)), { grey: false }), stats: null };
    const k = Math.min(2, 1400 / Math.max(page.width, page.height)), w = Math.round(page.width * Math.max(1, k)), h = Math.round(page.height * Math.max(1, k));
    const big = document.createElement("canvas"); big.width = w; big.height = h;
    const bx = big.getContext("2d", { willReadFrequently: true }); bx.imageSmoothingEnabled = true; bx.imageSmoothingQuality = "high"; bx.drawImage(page, 0, 0, w, h);
    // A sharp camera (1000 px or more across the page: a phone, a good webcam) gets the gentle clean scan, which keeps
    // the soft edges of small print; a low-detail camera (the Chromebook's, about 670) gets the strong one, which is what
    // makes faint pencil readable there (Dec 3: the strong one turned the iPhone's printed = - + into black squares).
    const sharp = Math.min(page.width, page.height) >= 1000;
    const img = bx.getImageData(0, 0, w, h), d = img.data, { out, stats } = (sharp ? gentleGrey : cleanGrey)(lum(d, w * h), w, h);
    if (!sharp) stats.mode = "strong";
    for (let i = 0; i < w * h; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = out[i]; d[i * 4 + 3] = 255; }
    bx.putImageData(img, 0, 0);
    const jpeg = (c) => new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.95));
    return { clean: await shrink(await jpeg(big), { grey: false }), photo: await shrink(await jpeg(page), { grey: false }), stats };
}
/** The saved picture for this shot: the clean scan unless the student picked the photo. */
function pick(shot, looks) { return { looks, out: looks[shot.look === "photo" ? "photo" : "clean"] }; }

function lum(d, n) { const y = new Uint8ClampedArray(n); for (let i = 0; i < n; i++) y[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114; return y; }

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** The homography taking the unit square's corners to the quad q (4 points). Returns [a..h] with i = 1. */
function homography(q) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    let g = 0, h = 0;
    if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) {
        const den = dx1 * dy2 - dx2 * dy1;
        g = (dx3 * dy2 - dx2 * dy3) / den; h = (dx1 * dy3 - dx3 * dy1) / den;
    }
    return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
}
/** The page between the corners, straightened onto a rectangle (its measured size, at most 1400 on the long side). */
export function warp(raw, corners, fw = 0, fh = 0) {
    let ow = Math.max(dist(corners[0], corners[1]), dist(corners[3], corners[2])), oh = Math.max(dist(corners[0], corners[3]), dist(corners[1], corners[2]));
    const k = Math.min(1, 1400 / Math.max(ow, oh)); ow = Math.max(8, Math.round(ow * k)); oh = Math.max(8, Math.round(oh * k));
    if (fw && fh) { ow = fw; oh = fh; }   // stack(): every frame to the same size
    const out = document.createElement("canvas"); out.width = ow; out.height = oh;
    const W = raw.width, H = raw.height;
    // the bounding box of the corners only, so a 4K picture is not copied whole
    const bx = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[0])))), by = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[1]))));
    const bw = Math.min(W, Math.ceil(Math.max(...corners.map((c) => c[0])))) - bx, bh = Math.min(H, Math.ceil(Math.max(...corners.map((c) => c[1])))) - by;
    const sd = raw.getContext("2d", { willReadFrequently: true }).getImageData(bx, by, Math.max(1, bw), Math.max(1, bh)).data, SW = Math.max(1, bw), SH = Math.max(1, bh);
    const [a, b, c, d, e, f, g, h] = homography(corners.map(([x, y]) => [x - bx, y - by]));
    const oc = out.getContext("2d"), od = oc.createImageData(ow, oh), o = od.data;
    for (let j = 0; j < oh; j++) {
        const v = (j + 0.5) / oh;
        for (let i = 0; i < ow; i++) {
            const u = (i + 0.5) / ow, z = g * u + h * v + 1;
            let x = (a * u + b * v + c) / z - 0.5, y = (d * u + e * v + f) / z - 0.5;
            if (x < 0) x = 0; else if (x > SW - 1.001) x = SW - 1.001;
            if (y < 0) y = 0; else if (y > SH - 1.001) y = SH - 1.001;
            const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, p = (y0 * SW + x0) * 4, q = p + SW * 4, t = (j * ow + i) * 4;
            for (let ch = 0; ch < 3; ch++) {   // bilinear: sharper pencil than nearest
                const top = sd[p + ch] + (sd[p + 4 + ch] - sd[p + ch]) * fx, bot = sd[q + ch] + (sd[q + 4 + ch] - sd[q + ch]) * fx;
                o[t + ch] = top + (bot - top) * fy;
            }
            o[t + 3] = 255;
        }
    }
    oc.putImageData(od, 0, 0);
    return out;
}

/**
 * Light and focus, measured on a small grey copy of the page: light = average brightness (0-255);
 * sharp = how much the brightness changes from one pixel to the next (variance of the Laplacian). A clear page of
 * pencil work scores high; a shaken or out-of-focus one low. Only ever a warning: the student decides.
 */
export function quality(page) {
    const k = Math.min(1, 600 / Math.max(page.width, page.height)), w = Math.max(3, Math.round(page.width * k)), h = Math.max(3, Math.round(page.height * k));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true }); ctx.drawImage(page, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data, y = new Float32Array(w * h);
    let sum = 0;
    for (let i = 0; i < w * h; i++) { y[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114; sum += y[i]; }
    let n = 0, m = 0, m2 = 0;
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
        const p = j * w + i, l = 4 * y[p] - y[p - 1] - y[p + 1] - y[p - w] - y[p + w];
        n++; m += l; m2 += l * l;
    }
    const light = Math.round(sum / (w * h)), sharp = n ? Math.round(m2 / n - (m / n) ** 2) : 0;
    const warn = [];
    if (light < LIGHT_MIN) warn.push("dark");
    if (sharp < SHARP_MIN) warn.push("blurry");
    return { light, sharp, warn };
}
// Starting points (Dec 3, 2026), set without a real Chromebook: the camera check's Copy results reports both numbers
// so they can be tuned from real pages. A warning never stops a student from keeping the picture.
export const LIGHT_MIN = 90, SHARP_MIN = 40;
