/* ==========================================
   Anchor Board — Scan my paper (scan.html).
   Phase 0 (Dec 3, 2026): scan.html?test is a camera check, nothing more. It opens the camera, shows the
   resolution the Chromebook really gives, takes one picture inside a page-shaped guide and shows the cleaned-up
   grey page that Student Work would keep (the same shrink() as copier uploads). No sign-in, no upload, nothing
   saved anywhere: the picture stays on this device unless the teacher taps Save. It answers two questions before
   any database work: is the camera allowed on school Chromebooks, and can pencil work be read from it.
========================================== */
import { shrink } from "./studentWork.js?v=58";

const $ = (s, r = document) => r.querySelector(s);
const main = $("#main");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const PAGE = 8.5 / 11;          // letter paper, standing up
const CAP = 900000;
const kb = (b) => Math.round(b / 1024) + " KB";             // one saved page must stay under this many characters (Student Work's limit)

const st = { stream: null, track: null, devices: [], deviceId: "", mirror: false, info: {}, last: null };

function card(html, cls = "") { main.innerHTML = `<section class="pcard scan ${cls}">${html}</section>`; return main.firstElementChild; }

function stop() { if (st.stream) st.stream.getTracks().forEach((t) => t.stop()); st.stream = st.track = null; }
addEventListener("pagehide", stop);

/* ---------- not the test: nothing to do yet ---------- */
function notOpen() {
    card(`<h1>Scan my paper</h1>
      <p class="plead">Scanning is not open yet. Your teacher will give you a code when it is.</p>`, "center");
}

/* ---------- start ---------- */
function intro() {
    const c = card(`<h1>Camera check</h1>
      <p class="plead">This checks whether this Chromebook's camera works for scanning paper. Nothing is uploaded or saved:
      the picture stays on this screen.</p>
      <ol class="plead" style="padding-left:1.2em;text-align:left">
        <li>Tap <b>Start camera</b>. If Chrome asks, choose <b>Allow</b>.</li>
        <li>Hold a page of pencil work so it fills the yellow frame, in good light.</li>
        <li>Tap <b>Take picture</b>, then check you can read the pencil.</li>
        <li>Tap <b>Copy results</b> and paste them back to Claude.</li>
      </ol>
      <div class="prow"><button class="pbtn go" id="go">Start camera</button>
        <button class="pbtn ghost" id="file">Use the Camera app instead</button></div>
      <input type="file" class="scfile" id="fin" accept="image/*" capture="environment">
      <p class="pnote" id="note"></p>`);
    $("#go", c).onclick = () => openCam();
    wireFile(c);
}

function wireFile(c) {
    const fin = $("#fin", c);
    $("#file", c).onclick = () => fin.click();
    fin.onchange = async () => {
        const f = fin.files && fin.files[0]; if (!f) return;
        try {
            const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
            const srcW = bmp.width, srcH = bmp.height; bmp.close && bmp.close();
            const out = await shrink(f);
            st.info.lastSource = "Camera app or file (" + (f.type || "image") + ")";
            showResult(out, { source: st.info.lastSource, srcW, srcH, pageW: Math.min(srcW, srcH), cropped: false });
        } catch (e) { $("#note", c).textContent = "That picture could not be opened (" + (e.name || e) + ")."; $("#note", c).classList.add("err"); }
    };
}

/* ---------- the camera ---------- */
async function openCam() {
    stop();
    st.info = { secure: isSecureContext, ua: navigator.userAgent };
    if (!isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return blocked({ name: "NoCameraApi" });
    }
    const size = { width: { ideal: 4096 }, height: { ideal: 3072 } };
    const want = st.deviceId ? { deviceId: { exact: st.deviceId }, ...size } : { facingMode: { ideal: "environment" }, ...size };
    try {
        try { st.stream = await navigator.mediaDevices.getUserMedia({ video: want, audio: false }); }
        catch (e) { if (e.name !== "OverconstrainedError") throw e; st.stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); }
    } catch (e) {
        st.info.error = e.name + (e.message ? ": " + e.message : "");
        return blocked(e);
    }
    st.track = st.stream.getVideoTracks()[0];
    try { st.devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput"); } catch { st.devices = []; }
    const s = st.track.getSettings ? st.track.getSettings() : {};
    const cap = st.track.getCapabilities ? st.track.getCapabilities() : {};
    st.deviceId = s.deviceId || st.deviceId;
    Object.assign(st.info, {
        label: st.track.label || "(no name)", facing: s.facingMode || "not reported", cameras: st.devices.length,
        live: (s.width || "?") + " × " + (s.height || "?"),
        max: cap.width && cap.height ? cap.width.max + " × " + cap.height.max : "not reported",
        photo: "not supported",
    });
    if ("ImageCapture" in window) {
        try {
            const pc = await new ImageCapture(st.track).getPhotoCapabilities();
            st.info.photo = pc.imageWidth && pc.imageWidth.max ? pc.imageWidth.max + " × " + pc.imageHeight.max : "supported, size not reported";
        } catch { st.info.photo = "not supported by this camera"; }
    }
    camView();
}

function blocked(e) {
    const why = {
        NotAllowedError: `<p class="plead"><b>The camera is blocked.</b></p>
          <p class="plead">If Chrome never asked to use the camera, the school's Chromebook settings are blocking it for this site.
          IT would need to allow the camera for <b>anchorboard.web.app</b>.</p>
          <p class="plead">If you chose Block by mistake, click the camera icon at the right of the address bar, choose <b>Allow</b>,
          and tap Try again.</p>`,
        NotFoundError: `<p class="plead"><b>No camera was found</b> on this device.</p>`,
        OverconstrainedError: `<p class="plead"><b>No camera was found</b> on this device.</p>`,
        NotReadableError: `<p class="plead"><b>The camera is busy.</b> Close any other tab or app that is using it (Meet, the Camera app), then tap Try again.</p>`,
        NoCameraApi: `<p class="plead"><b>This page cannot reach the camera.</b> Open it from https://anchorboard.web.app/scan.html?test in Chrome.</p>`,
    }[e.name] || `<p class="plead"><b>The camera did not start</b> (${esc(e.name || e)}).</p>`;
    st.info.error = st.info.error || e.name;
    const c = card(`<h1>Camera check</h1>
      <div class="scverdict bad">Camera did not start</div>${why}
      <div class="prow"><button class="pbtn go" id="go">Try again</button>
        <button class="pbtn ghost" id="file">Use the Camera app instead</button>
        <button class="pbtn ghost" id="copy">Copy results</button></div>
      <input type="file" class="scfile" id="fin" accept="image/*" capture="environment">
      <p class="pnote" id="note"></p>`, "alert");
    $("#go", c).onclick = () => openCam();
    $("#copy", c).onclick = () => copy(c);
    wireFile(c);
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

function camView() {
    const many = st.devices.length > 1;
    const c = card(`<h1>Camera check</h1>
      <div class="scview" id="view"><video id="vid" playsinline muted autoplay></video><div class="scguide" id="guide"><span>Fill this with the page</span></div></div>
      ${many ? `<select class="scsel" id="cams" aria-label="Camera">${st.devices.map((d, i) =>
        `<option value="${esc(d.deviceId)}"${d.deviceId === st.deviceId ? " selected" : ""}>${esc(d.label || "Camera " + (i + 1))}</option>`).join("")}</select>` : ""}
      <label class="sccheck"><input type="checkbox" id="mir"${st.mirror ? " checked" : ""}> Mirror the preview (the saved page is never mirrored)</label>
      <div class="prow"><button class="pbtn go" id="snap" disabled>Take picture</button>
        <button class="pbtn ghost" id="file">Use the Camera app instead</button></div>
      <input type="file" class="scfile" id="fin" accept="image/*" capture="environment">
      <dl class="scfacts" id="facts"></dl>
      <p class="pnote" id="note"></p>`);
    const vid = $("#vid", c), view = $("#view", c), guide = $("#guide", c);
    vid.classList.toggle("mirror", st.mirror);
    vid.srcObject = st.stream;
    const place = () => {
        if (!vid.videoWidth) return;
        const g = guideBox(view, vid.videoWidth, vid.videoHeight).px;
        Object.assign(guide.style, { left: g.left + "px", top: g.top + "px", width: g.width + "px", height: g.height + "px", transform: "none" });
    };
    vid.onloadedmetadata = () => {
        st.info.live = vid.videoWidth + " × " + vid.videoHeight; place(); facts($("#facts", c), camFacts()); $("#snap", c).disabled = false;
    };
    new ResizeObserver(place).observe(view);
    facts($("#facts", c), camFacts());
    $("#mir", c).onchange = (e) => { st.mirror = e.target.checked; vid.classList.toggle("mirror", st.mirror); };
    if (many) $("#cams", c).onchange = (e) => { st.deviceId = e.target.value; openCam(); };
    $("#snap", c).onclick = async (e) => {
        e.target.disabled = true; $("#note", c).textContent = "Taking the picture…";
        try { await snap(vid, view); }
        catch (err) { $("#note", c).textContent = "The picture did not work (" + (err.name || err) + "). Try again."; $("#note", c).classList.add("err"); e.target.disabled = false; }
    };
    wireFile(c);
}

function camFacts() {
    const i = st.info;
    return [["Camera", i.label], ["Faces", i.facing === "environment" ? "away from you (back camera)" : i.facing === "user" ? "toward you (front camera)" : i.facing],
        ["Cameras on this device", i.cameras], ["Live picture", i.live], ["Largest it offers", i.max], ["Full-size photo", i.photo]];
}
function facts(dl, rows) { dl.innerHTML = rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join(""); }

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);

/** One picture, cut to the guide, cleaned up by the same shrink() Student Work uses. */
async function snap(vid, view) {
    const vw = vid.videoWidth, vh = vid.videoHeight, f = guideBox(view, vw, vh).f;
    let src = null, source = "live video frame";
    if ("ImageCapture" in window && st.info.photo !== "not supported" && !/not supported/.test(st.info.photo)) {
        try {   // a full-size still is sharper than a video frame, when the camera offers one with the same shape
            const blob = await withTimeout(new ImageCapture(st.track).takePhoto(), 5000);
            const bmp = await createImageBitmap(blob);
            if (Math.abs(bmp.width / bmp.height - vw / vh) < 0.03) { src = bmp; source = "full-size photo"; }
            else { st.info.photoShape = bmp.width + " × " + bmp.height + " (different shape, not used)"; bmp.close && bmp.close(); }
        } catch (e) { st.info.photoErr = e.message || e.name; }
    }
    if (!src) src = vid;
    const SW = src === vid ? vw : src.width, SH = src === vid ? vh : src.height;
    const sx = Math.round(f.x * SW), sy = Math.round(f.y * SH), sw = Math.round(f.w * SW), sh = Math.round(f.h * SH);
    const c = document.createElement("canvas"); c.width = sw; c.height = sh;
    c.getContext("2d").drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
    if (src !== vid && src.close) src.close();
    const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.95));
    const out = await shrink(blob);
    st.info.lastSource = source;
    showResult(out, { source, srcW: SW, srcH: SH, pageW: sw, pageH: sh, cropped: true });
}

function verdict(pageW) {
    if (pageW >= 1000) return ["ok", "Plenty of detail: pencil should read clearly."];
    if (pageW >= 700) return ["warn", "Some detail: dark pencil should read; faint pencil may not. Check the picture."];
    return ["bad", "Not much detail: small or faint pencil probably will not read. Check the picture."];
}

function showResult(out, m) {
    const [cls, say] = verdict(m.pageW);
    st.last = { ...m, w: out.w, h: out.h, bytes: out.bytes, chars: out.url.length, cls };
    const c = card(`<h1>Camera check</h1>
      <div class="scverdict ${cls}">${m.pageW} pixels across the page. ${esc(say)}</div>
      <p class="plead">The number is only a guide. The real test: <b>can you read the pencil below?</b></p>
      <img class="scshot" src="${out.url}" alt="The scanned page">
      <dl class="scfacts" id="facts"></dl>
      <div class="prow"><button class="pbtn go" id="copy">Copy results</button>
        <button class="pbtn ghost" id="again">Take another</button>
        <a class="pbtn ghost" id="save" download="camera-check.jpg" href="${out.url}" style="text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center">Save this picture</a></div>
      <p class="pnote" id="note"></p>`);
    facts($("#facts", c), [...(st.track ? camFacts() : []),
        ["Picture taken from", m.source + (m.cropped ? ", cut to the frame" : "")],
        ["Camera picture", m.srcW + " × " + m.srcH], ["The page in it", m.pageW + (m.pageH ? " × " + m.pageH : "") + " pixels"],
        ["Page as saved", out.w + " × " + out.h + ", " + kb(out.bytes)],
        ["Fits one saved page", out.url.length <= CAP ? "yes (" + Math.round(out.url.length / CAP * 100) + "% of the limit)" : "NO, too big"]]);
    $("#copy", c).onclick = () => copy(c);
    $("#again", c).onclick = () => (st.track && st.track.readyState === "live" ? camView() : intro());
}

/** Plain text for Eddie to paste back. Device facts only: no names, no picture. */
function summary() {
    const i = st.info, l = st.last;
    const lines = ["Anchor Board camera check, " + new Date().toLocaleString()];
    if (i.error) lines.push("Camera did not start: " + i.error);
    if (i.label) lines.push("Camera: " + i.label, "Faces: " + i.facing, "Cameras on device: " + i.cameras,
        "Live picture: " + i.live, "Largest offered: " + i.max, "Full-size photo: " + i.photo);
    if (i.photoShape) lines.push("Full-size photo shape: " + i.photoShape);
    if (i.photoErr) lines.push("Full-size photo error: " + i.photoErr);
    if (l) lines.push("Picture from: " + l.source + (l.cropped ? " (cut to frame)" : ""), "Camera picture: " + l.srcW + " × " + l.srcH,
        "Page width in pixels: " + l.pageW + " (" + l.cls + ")", "Saved page: " + l.w + " × " + l.h + ", " + kb(l.bytes),
        "Fits one saved page: " + (l.chars <= CAP ? "yes" : "no") + " (" + l.chars + " of " + CAP + " characters)");
    lines.push("Mirrored preview: " + (st.mirror ? "yes" : "no"), "Browser: " + navigator.userAgent);
    return lines.join("\n");
}
async function copy(c) {
    const text = summary(), note = $("#note", c);
    try { await navigator.clipboard.writeText(text); note.textContent = "Copied. Paste it back to Claude."; }
    catch {
        note.innerHTML = `Copy did not work here. Select this and copy it:<textarea class="scsel" rows="8" readonly>${esc(text)}</textarea>`;
        const ta = note.querySelector("textarea"); ta.focus(); ta.select();
    }
}

if (new URLSearchParams(location.search).has("test")) intro(); else notOpen();
