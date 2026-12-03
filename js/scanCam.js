/* ==========================================
   Anchor Board — the camera for Scan my paper (scan.html): open it, show a page-shaped guide over the preview,
   take one picture cut to the guide and clean it up with Student Work's own shrink() (a grey JPEG under
   900,000 characters, so one page fits one saved document). No network here: the student page uploads.
========================================== */
import { shrink } from "./studentWork.js?v=58";

export const PAGE = 8.5 / 11;    // letter paper, standing up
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
        live: (s.width || "?") + " × " + (s.height || "?"), max: cap.width && cap.height ? cap.width.max + " × " + cap.height.max : "not reported",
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
function guideBox(view, vw, vh) {
    const W = view.clientWidth, H = view.clientHeight;
    const k = Math.min(W / vw, H / vh), dw = vw * k, dh = vh * k, dx = (W - dw) / 2, dy = (H - dh) / 2;   // object-fit: contain
    let gh = dh * 0.94, gw = gh * PAGE;
    if (gw > dw * 0.94) { gw = dw * 0.94; gh = gw / PAGE; }
    const gx = dx + (dw - gw) / 2, gy = dy + (dh - gh) / 2;
    return { px: { left: gx, top: gy, width: gw, height: gh }, f: { x: (gx - dx) / dw, y: (gy - dy) / dh, w: gw / dw, h: gh / dh } };
}

/** The live preview with the guide, inside `host`. onReady() fires once the picture is showing. Returns { vid, snap(), setMirror() }. */
export function mountPreview(host, cam, { label = "Fill this with the page", mirror = false, onReady = () => {} } = {}) {
    host.innerHTML = `<div class="scview"><video playsinline muted autoplay></video><div class="scguide"><span>${esc(label)}</span></div></div>`;
    const view = host.firstElementChild, vid = view.querySelector("video"), guide = view.querySelector(".scguide");
    vid.id = "vid"; view.id = "view"; guide.id = "guide";
    vid.classList.toggle("mirror", mirror);
    vid.srcObject = cam.stream;
    const place = () => {
        if (!vid.videoWidth) return;
        const g = guideBox(view, vid.videoWidth, vid.videoHeight).px;
        Object.assign(guide.style, { left: g.left + "px", top: g.top + "px", width: g.width + "px", height: g.height + "px", transform: "none" });
    };
    vid.onloadedmetadata = () => { cam.info.live = vid.videoWidth + " × " + vid.videoHeight; place(); onReady(); };
    new ResizeObserver(place).observe(view);
    return {
        vid,
        setMirror: (on) => vid.classList.toggle("mirror", on),
        snap: () => snap(cam, vid, view),
    };
}

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);

/** One picture, cut to the guide, cleaned up. Resolves { out: { url, w, h, bytes }, meta }. */
async function snap(cam, vid, view) {
    const vw = vid.videoWidth, vh = vid.videoHeight, f = guideBox(view, vw, vh).f;
    let src = null, source = "live video frame";
    if ("ImageCapture" in window && !/not supported/.test(cam.info.photo)) {
        try {   // a full-size still is sharper than a video frame, when the camera offers one with the same shape
            const blob = await withTimeout(new ImageCapture(cam.track).takePhoto(), 5000);
            const bmp = await createImageBitmap(blob);
            if (Math.abs(bmp.width / bmp.height - vw / vh) < 0.03) { src = bmp; source = "full-size photo"; }
            else { cam.info.photoShape = bmp.width + " × " + bmp.height + " (different shape, not used)"; bmp.close && bmp.close(); }
        } catch (e) { cam.info.photoErr = e.message || e.name; }
    }
    if (!src) src = vid;
    const SW = src === vid ? vw : src.width, SH = src === vid ? vh : src.height;
    const sx = Math.round(f.x * SW), sy = Math.round(f.y * SH), sw = Math.round(f.w * SW), sh = Math.round(f.h * SH);
    const c = document.createElement("canvas"); c.width = sw; c.height = sh;
    c.getContext("2d").drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
    if (src !== vid && src.close) src.close();
    const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.95));
    const out = await shrink(blob);
    return { out, meta: { source, srcW: SW, srcH: SH, pageW: sw, pageH: sh, cropped: true } };
}

/** A photo from the Camera app or a file, cleaned up the same way. */
export async function fromFile(f) {
    const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
    const srcW = bmp.width, srcH = bmp.height; bmp.close && bmp.close();
    const out = await shrink(f);
    return { out, meta: { source: "Camera app or file (" + (f.type || "image") + ")", srcW, srcH, pageW: Math.min(srcW, srcH), cropped: false } };
}
