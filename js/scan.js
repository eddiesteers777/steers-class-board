/* ==========================================
   Anchor Board — Scan my paper (scan.html, anchorboard.web.app/scan.html?c=123456).

   Students: type the code (or open the link), tap your name, scan the front of your paper (and the back if there is
   one), check you can read it, and Turn in. Same sign-in as Vault Raid and Fact Blitz: an anonymous guest on this
   Chromebook only. You can redo it until your teacher closes the scan. Pages go to scan/{code}/i/<guest>_1 and _2
   (small grey JPEGs, one page per document); the entry scan/{code}/p/<guest> says who you are and how many pages.
   Students can never read a page back, even their own. The teacher files them into Student Work and they are
   deleted from here.

   scan.html?test (Phase 0, Dec 3, 2026): the camera check. No sign-in, no upload, nothing saved anywhere.
========================================== */
import { CAP, esc, openCamera, stopCamera, blockedHtml, mountPreview, fromFile, finish, stitch, useHalves, PAGE, HALF, SIDE, LIGHT_MIN, SHARP_MIN } from "./scanCam.js?v=15";
const LINES = { across: "run across (left as it is)", down: "run down (page on its side, turned)", side: "run down (page on its side: asked to tap Turn left or Turn right)", unsure: "could not tell (left as it is; Turn left / Turn right if needed)" };

const $ = (s, r = document) => r.querySelector(s);
const main = $("#main");
const params = new URLSearchParams(location.search);
const kb = (b) => Math.round(b / 1024) + " KB";
let cam = null, mirror = false;
addEventListener("pagehide", () => stopCamera(cam));

function card(html, cls = "") { main.innerHTML = `<section class="pcard scan ${cls}">${html}</section>`; return main.firstElementChild; }
function facts(dl, rows) { dl.innerHTML = rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join(""); }
/** The light and focus warnings for a picture (never blocking). */
function warnHtml(q) {
    if (!q || !q.warn.length) return "";
    const say = { dark: "It looks dark. Find more light, or move so your shadow is off the paper.", blurry: "It might be blurry. Hold the paper still, or check you can read every line." };
    return `<div class="scverdict warn" id="qwarn">${q.warn.map((w) => esc(say[w])).join("<br>")}</div>`;
}

/**
 * Move the four corners onto the paper's corners; Done straightens the page between them. The whole picture shows
 * with the page outlined; each corner is a big round handle (drag with a finger or the trackpad, or Tab to it and use
 * the arrow keys). onDone(newShot) or onCancel().
 */
function editCorners(shot, title, onDone, onCancel) {
    const c = card(`<h1>${esc(title)}</h1>
      <p class="plead">Drag each yellow dot onto a corner of the paper. The page will be straightened.</p>
      <div class="sced" id="ed"><canvas id="edc"></canvas><svg id="eds" aria-hidden="false"></svg></div>
      <div class="prow"><button class="pbtn go" id="done">Done</button><button class="pbtn ghost" id="reset">Put them back</button><button class="pbtn ghost" id="cancel">Cancel</button></div>
      <p class="pnote" id="note"></p>`);
    scrollTo({ top: 0, behavior: "instant" });   // the editor starts in view, and nothing moves under a finger mid-drag
    const raw = shot.raw, cv = $("#edc", c), svg = $("#eds", c), box = $("#ed", c);
    const start = shot.corners.map((p) => p.slice());
    let pts = start.map((p) => p.slice()), k = 1;
    const NS = "http://www.w3.org/2000/svg", NAMES = ["top left", "top right", "bottom right", "bottom left"];
    const poly = document.createElementNS(NS, "polygon"); poly.setAttribute("class", "scedpoly"); svg.append(poly);
    const hs = pts.map((_, i) => {
        const g = document.createElementNS(NS, "g"); g.setAttribute("class", "scedh"); g.setAttribute("tabindex", "0"); g.setAttribute("role", "slider");
        g.setAttribute("aria-label", "Corner " + NAMES[i] + " of the paper (arrow keys move it)");
        const hit = document.createElementNS(NS, "circle"); hit.setAttribute("r", 26); hit.setAttribute("class", "hit");
        const dot = document.createElementNS(NS, "circle"); dot.setAttribute("r", 11); dot.setAttribute("class", "dot");
        g.append(hit, dot); svg.append(g); return g;
    });
    function layout() {
        const maxW = box.clientWidth || 600, maxH = Math.max(260, Math.min(innerHeight * 0.62, 760));
        k = Math.min(maxW / raw.width, maxH / raw.height);
        const w = Math.round(raw.width * k), h = Math.round(raw.height * k);
        cv.width = w; cv.height = h; cv.style.width = w + "px"; cv.style.height = h + "px";
        cv.getContext("2d").drawImage(raw, 0, 0, w, h);
        svg.setAttribute("width", w); svg.setAttribute("height", h); svg.setAttribute("viewBox", "0 0 " + w + " " + h);
        svg.style.width = w + "px"; svg.style.height = h + "px";
        paint();
    }
    function paint() {
        poly.setAttribute("points", pts.map(([x, y]) => x * k + "," + y * k).join(" "));
        hs.forEach((g, i) => g.setAttribute("transform", "translate(" + pts[i][0] * k + "," + pts[i][1] * k + ")"));
    }
    const clamp = (p) => [Math.max(0, Math.min(raw.width, p[0])), Math.max(0, Math.min(raw.height, p[1]))];
    hs.forEach((g, i) => {
        g.addEventListener("pointerdown", (e) => {
            e.preventDefault(); g.setPointerCapture(e.pointerId); g.classList.add("on");
            const r = svg.getBoundingClientRect();
            const move = (ev) => { pts[i] = clamp([(ev.clientX - r.left) / k, (ev.clientY - r.top) / k]); paint(); };
            const up = () => { g.classList.remove("on"); g.removeEventListener("pointermove", move); g.removeEventListener("pointerup", up); g.removeEventListener("pointercancel", up); };
            g.addEventListener("pointermove", move); g.addEventListener("pointerup", up); g.addEventListener("pointercancel", up);
        });
        g.addEventListener("keydown", (e) => {
            const step = (e.shiftKey ? 20 : 4) / k, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
            if (!d) return; e.preventDefault(); pts[i] = clamp([pts[i][0] + d[0], pts[i][1] + d[1]]); paint();
        });
    });
    new ResizeObserver(layout).observe(box);
    layout();
    $("#reset", c).onclick = () => { pts = start.map((p) => p.slice()); paint(); };
    $("#cancel", c).onclick = onCancel;
    $("#done", c).onclick = async (e) => {
        if (!convex(pts)) { $("#note", c).textContent = "The dots crossed over. Put each one on its own corner: top left, top right, bottom right, bottom left."; $("#note", c).classList.add("err"); return; }
        e.target.disabled = true; $("#note", c).textContent = "Straightening…";
        try { onDone(await finish({ ...shot, corners: pts, moved: true })); }
        catch (err) { e.target.disabled = false; $("#note", c).textContent = "That did not work. Try again."; }
    };
}
/** The four corners go round in order without crossing. */
function convex(p) {
    let sign = 0;
    for (let i = 0; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4], d = p[(i + 2) % 4], z = (b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]);
        if (Math.abs(z) < 1e-6) return false;
        if (!sign) sign = Math.sign(z); else if (Math.sign(z) !== sign) return false;
    }
    return true;
}
/** Fix corners: one button for a single shot, one per half for a page taken in two halves. */
function fixHtml(shot) {
    return shot.parts ? `<button class="pbtn ghost" data-fix="0">Fix top corners</button><button class="pbtn ghost" data-fix="1">Fix bottom corners</button>`
        : `<button class="pbtn ghost" id="fix" data-fix="-1">Fix corners</button><button class="pbtn ghost" data-turn="3">↺ Turn left</button><button class="pbtn ghost" data-turn="1">Turn right ↻</button>`;
}
/** A tall page whose lines run down: on its side, top on the left or the right (not guessed). */
function sideHtml(shot) {
    return shot.meta && shot.meta.sideways ? `<div class="scverdict warn" id="sideways">This page is on its side. Tap <b>↺ Turn left</b> or <b>Turn right ↻</b> to stand it up.</div>` : "";
}
/** Clean scan (default) or the plain photo: the student keeps whichever reads better. */
function lookHtml(shot) {
    if (!shot.looks) return "";
    return shot.look === "photo" ? `<button class="pbtn ghost" id="look">Use the clean scan</button>` : `<button class="pbtn ghost" id="look">Use the photo instead</button>`;
}
function wireLook(c, shot, show) {
    const b = $("#look", c); if (!b) return;
    b.onclick = () => { const look = shot.look === "photo" ? "clean" : "photo"; show({ ...shot, look, out: shot.looks[look] }); };
}
function wireFix(c, shot, show) {
    // a quarter turn either way, if the page came out on its side or upside down (Dec 3: one Rotate, clockwise only,
    // took three taps for a page with its top on the right)
    c.querySelectorAll("[data-turn]").forEach((b) => { b.onclick = async () => { c.querySelectorAll("[data-turn]").forEach((x) => { x.disabled = true; }); show(await finish({ ...shot, spin: ((shot.spin || 0) + +b.dataset.turn) % 4 })); }; });
    c.querySelectorAll("[data-fix]").forEach((b) => {
        b.onclick = () => {
            const i = +b.dataset.fix;
            if (i < 0) return editCorners(shot, "Fix corners", show, () => show(shot));
            editCorners(shot.parts[i], i ? "Fix the bottom half" : "Fix the top half", async (fixed) => {
                const p = shot.parts.slice(); p[i] = fixed; show(await stitch(p[0], p[1]));
            }, () => show(shot));
        };
    });
}
/** What the frame asks for: the whole page, or (on a low-detail camera) the top half, then the bottom half. */
function step(halves, part, weak = false) {
    // Dec 3: on a low-detail camera (the student Chromebooks) the whole page is held sideways, top on the left: about 700 px across instead of 540
    if (!halves && weak) return { aspect: SIDE, label: "Paper sideways: top of the page on the left", line: "Turn your paper <b>sideways, top of the page on the left</b>. It shows more detail this way." };
    if (!halves) return { aspect: PAGE, label: "Fill this with the page", line: "" };
    return part ? { aspect: HALF, label: "Bottom half, from just above the middle", line: "Step 2 of 2: now the <b>bottom half</b>. Start just above the middle, so nothing is missed." }
        : { aspect: HALF, label: "Top half, to just past the middle", line: "Step 1 of 2: the <b>top half</b> of the page, down to just past the middle. Sharper is on, so each half fills the frame." };
}
const fileInput = `<input type="file" class="scfile" id="fin" accept="image/*" capture="environment">`;
function wireFile(c, done, note) {
    const fin = $("#fin", c), b = $("#file", c); if (!fin || !b) return;
    b.onclick = () => fin.click();
    fin.onchange = async () => {
        const f = fin.files && fin.files[0]; fin.value = ""; if (!f) return;
        const n = $("#note", c); if (n) { n.classList.remove("err"); n.textContent = "Cleaning up your scan…"; }
        try { done(await fromFile(f)); }
        catch (e) { const n = $("#note", c); n.textContent = note || "That picture could not be opened (" + (e.name || e) + ")."; n.classList.add("err"); }
    };
}
async function startCam(deviceId) {
    stopCamera(cam); cam = null;
    cam = await openCamera(deviceId);
    return cam;
}

/* =====================================================================
   Camera check (?test): device facts only, nothing leaves this page.
   ===================================================================== */
const T = { error: "", last: null, halves: false };   // halves: the "Sharper (two pictures)" switch, off unless tapped
function testIntro() {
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
        <button class="pbtn ghost" id="file">Use the Camera app instead</button></div>${fileInput}
      <p class="pnote" id="note"></p>`);
    $("#go", c).onclick = () => testOpen();
    wireFile(c, testResult);
}
async function testOpen(deviceId) {
    try { await startCam(deviceId); T.error = ""; }
    catch (e) { T.error = e.name + (e.message ? ": " + e.message : ""); return testBlocked(e); }
    testCam();
}
function testBlocked(e) {
    const c = card(`<h1>Camera check</h1>
      <div class="scverdict bad">Camera did not start</div>${blockedHtml(e)}
      <div class="prow"><button class="pbtn go" id="go">Try again</button>
        <button class="pbtn ghost" id="file">Use the Camera app instead</button>
        <button class="pbtn ghost" id="copy">Copy results</button></div>${fileInput}
      <p class="pnote" id="note"></p>`, "alert");
    $("#go", c).onclick = () => testOpen();
    $("#copy", c).onclick = () => copy(c);
    wireFile(c, testResult);
}
function camFacts() {
    const i = cam.info;
    return [["Camera", i.label], ["Faces", i.facing === "environment" ? "away from you (back camera)" : i.facing === "user" ? "toward you (front camera)" : i.facing],
        ["Cameras on this device", i.cameras], ["Live picture", i.live], ["Largest it offers", i.max], ["Full-size photo", i.photo]];
}
function camPicker() {
    return cam.devices.length > 1 ? `<select class="scsel" id="cams" aria-label="Camera">${cam.devices.map((d, i) =>
        `<option value="${esc(d.deviceId)}"${d.deviceId === cam.info.deviceId ? " selected" : ""}>${esc(d.label || "Camera " + (i + 1))}</option>`).join("")}</select>` : "";
}
function testCam(part = 0, top = null) {
    const weak = useHalves(cam), halves = weak && T.halves, st = step(halves, part, weak);
    const c = card(`<h1>Camera check</h1>${st.line ? `<p class="plead scstep">${st.line}</p>` : ""}<div id="pv"></div>${camPicker()}
      ${weak ? `<label class="sccheck"><input type="checkbox" id="two"${T.halves ? " checked" : ""}> Sharper: two pictures, top half then bottom half (the teacher can turn this on for a scan)</label>` : ""}
      <label class="sccheck"><input type="checkbox" id="mir"${mirror ? " checked" : ""}> Mirror the preview (the saved page is never mirrored)</label>
      <div class="prow"><button class="pbtn go" id="snap" disabled>Take picture</button>
        <button class="pbtn ghost" id="file">Use the Camera app instead</button></div>${fileInput}
      <dl class="scfacts" id="facts"></dl>
      <p class="pnote" id="note"></p>`);
    const pv = mountPreview($("#pv", c), cam, { mirror, aspect: st.aspect, label: st.label, onReady: () => { facts($("#facts", c), camFacts()); $("#snap", c).disabled = false; },
        onAuto: () => take($("#snap", c), "auto") });
    facts($("#facts", c), camFacts());
    $("#mir", c).onchange = (e) => { mirror = e.target.checked; pv.setMirror(mirror); };
    if ($("#two", c)) $("#two", c).onchange = (e) => { T.halves = e.target.checked; testCam(); };
    if ($("#cams", c)) $("#cams", c).onchange = (e) => testOpen(e.target.value);
    const take = async (btn, how) => {
        if (btn.disabled && how !== "auto") return;
        btn.disabled = true; $("#note", c).textContent = "Taking the picture, then cleaning it up…";
        try {
            const shot = await pv.snap(how);
            if (!halves) testResult(shot); else if (!part) testCam(1, shot); else testResult(await stitch(top, shot));
        }
        catch (err) { $("#note", c).textContent = "The picture did not work (" + (err.name || err) + "). Try again."; $("#note", c).classList.add("err"); btn.disabled = false; pv.resume(); }
    };
    $("#snap", c).onclick = (e) => take(e.target, "button");
    wireFile(c, testResult);
}
function verdict(pageW) {
    if (pageW >= 1000) return ["ok", "Plenty of detail: pencil should read clearly."];
    if (pageW >= 700) return ["warn", "Some detail: dark pencil should read; faint pencil may not. Check the picture."];
    return ["bad", "Not much detail: small or faint pencil probably will not read. Check the picture."];
}
function testResult(shot) {
    const { out, meta: m, q } = shot;
    const [cls, say] = verdict(m.pageW);
    T.last = { ...m, look: shot.look, w: out.w, h: out.h, bytes: out.bytes, chars: out.url.length, cls, q };
    const c = card(`<h1>Camera check</h1>
      <div class="scverdict ${cls}">${m.pageW} pixels across the page. ${esc(say)}</div>
      <p class="plead">The number is only a guide. The real test: <b>can you read the pencil below?</b></p>
      ${warnHtml(q)}${sideHtml(shot)}
      <img class="scshot" src="${out.url}" alt="The scanned page">
      <dl class="scfacts" id="facts"></dl>
      <div class="prow"><button class="pbtn go" id="copy">Copy results</button>
        ${lookHtml(shot)}${fixHtml(shot)}
        <button class="pbtn ghost" id="again">Take another</button>
        <button class="pbtn ghost" id="save">Save this picture</button></div>
      <p class="pnote" id="note"></p>`);
    facts($("#facts", c), [...(cam ? camFacts() : []),
        ["Picture taken from", m.source + (m.moved ? ", corners moved by hand" : m.found === "found" ? ", cut at the paper's edges" : m.cropped ? ", cut to the frame" : "")],
        ...(m.found ? [["Paper found", foundSay(m.found, m.foundDetail)]] : []), ...(m.how ? [["Taken", m.how === "auto" ? "by itself (paper held still)" : "with the button"]] : []), ...(m.frames ? [["Frames combined", m.frames]] : []), ...(m.clean ? [["Saved as", (shot.look === "photo" ? "the photo" : "the clean scan" + (m.clean.mode === "gentle" ? ", gentle (sharp camera)" : "")) + " (pencil level " + m.clean.marks + ", grain " + m.clean.grain + ")"]] : []), ...(m.letter ? [["Shape", "set to letter paper (it measured " + m.letter + ", letter is 0.77)"]] : []), ...(m.turn ? [["Turned upright", m.turn === 1 ? "a quarter turn" : m.turn + " quarter turns"]] : []), ...(m.lines ? [["Lines of writing", LINES[m.lines]]] : []),
        ["Light", q.light + " (warns below " + LIGHT_MIN + ")"], ["Sharpness", q.sharp + " (warns below " + SHARP_MIN + ")"],
        ["Camera picture", m.srcW + " × " + m.srcH], ["The page in it", m.pageW + (m.pageH ? " × " + m.pageH : "") + " pixels"],
        ["Page as saved", out.w + " × " + out.h + ", " + kb(out.bytes)],
        ["Fits one saved page", out.url.length <= CAP ? "yes (" + Math.round(out.url.length / CAP * 100) + "% of the limit)" : "NO, too big"]]);
    $("#copy", c).onclick = () => copy(c);
    $("#save", c).onclick = () => savePicture(c, out.url, shot.look === "photo" ? "photo" : "scan");
    wireFix(c, shot, testResult); wireLook(c, shot, testResult);
    $("#again", c).onclick = () => (cam && cam.track.readyState === "live" ? testCam() : testIntro());
}
/** Phase 3a: did the paper finder find the page edges? "found" or the reason it gave up (then the frame was used). */
function foundSay(why, detail) { return why === "found" ? "yes, cut at the paper's edges" + (/live/.test(detail || "") ? " (" + detail + ")" : "") : "no (" + (detail || why) + "), cut to the frame instead"; }
/** Plain text for Eddie to paste back. Device facts only: no names, no picture. */
function summary() {
    const i = (cam && cam.info) || {}, l = T.last;
    const lines = ["Anchor Board camera check, " + new Date().toLocaleString()];
    if (T.error) lines.push("Camera did not start: " + T.error);
    if (i.label) lines.push("Camera: " + i.label, "Faces: " + i.facing, "Cameras on device: " + i.cameras,
        "Live picture: " + i.live, "Largest offered: " + i.max, "Full-size photo: " + i.photo);
    if (i.photoShape) lines.push("Full-size photo shape: " + i.photoShape);
    if (i.photoErr) lines.push("Full-size photo error: " + i.photoErr);
    if (l) lines.push("Picture from: " + l.source + (l.found === "found" ? " (cut at the paper's edges)" : l.cropped ? " (cut to frame)" : ""), "Camera picture: " + l.srcW + " × " + l.srcH,
        "Page width in pixels: " + l.pageW + " (" + l.cls + ")", "Saved page: " + l.w + " × " + l.h + ", " + kb(l.bytes),
        "Fits one saved page: " + (l.chars <= CAP ? "yes" : "no") + " (" + l.chars + " of " + CAP + " characters)",
        "Light: " + l.q.light + " (warns below " + LIGHT_MIN + "), sharpness: " + l.q.sharp + " (warns below " + SHARP_MIN + ")" + (l.q.warn.length ? ", warned: " + l.q.warn.join(", ") : "") + (l.moved ? ", corners moved by hand" : ""));
    if (l && l.found) lines.push("Paper found: " + foundSay(l.found, l.foundDetail));
    if (l && l.frames) lines.push("Frames combined: " + l.frames);
    if (l && l.clean) lines.push("Saved as: " + (l.look === "photo" ? "the photo" : "the clean scan") + ", " + (l.clean.mode || "strong") + " (pencil level " + l.clean.marks + ", grain " + l.clean.grain + ", specks removed " + l.clean.specks + ")");
    if (l && l.letter) lines.push("Shape: set to letter paper (measured " + l.letter + ", letter is 0.77)");
    if (l && l.lines) lines.push("Lines of writing: " + LINES[l.lines]);
    if (l && l.turn) lines.push("Turned upright: " + l.turn + " quarter turn" + (l.turn > 1 ? "s" : ""));
    if (l && l.how) lines.push("Taken: " + (l.how === "auto" ? "by itself (paper held still)" : "with the button"));
    if (l && l.halves) lines.push("Taken as: two halves (top, then bottom)");
    lines.push("Mirrored preview: " + (mirror ? "yes" : "no"), "Browser: " + navigator.userAgent);
    return lines.join("\n");
}
/**
 * Dec 3: on the iPhone the old download link did nothing. Phones and tablets that can share a file (iPhone, iPad,
 * Android) get the share sheet: Save Image, AirDrop, Messages. Everything else (a Chromebook) downloads the file.
 * Camera check only; the picture goes nowhere unless the person picks somewhere in the share sheet.
 */
async function savePicture(c, url, look) {
    const note = $("#note", c), name = "camera-check-" + look + "-" + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "") + ".jpg";
    note.classList.remove("err");
    try {
        const blob = await (await fetch(url)).blob(), file = new File([blob], name, { type: "image/jpeg" });
        if (navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
            try { await navigator.share({ files: [file] }); note.textContent = "Shared. On an iPhone, pick Save Image to put it in Photos."; }
            catch (e) { note.textContent = e && e.name === "AbortError" ? "Not saved." : "Sharing did not work. Press and hold the picture, or take a screenshot."; }
            return;
        }
        const a = document.createElement("a"), href = URL.createObjectURL(blob);
        a.href = href; a.download = name; document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(href), 10000);
        note.textContent = "Saved as " + name + " (in Downloads).";
    } catch { note.textContent = "Saving did not work here. Press and hold the picture, or take a screenshot."; note.classList.add("err"); }
}
async function copy(c) {
    const text = summary(), note = $("#note", c);
    try { await navigator.clipboard.writeText(text); note.textContent = "Copied. Paste it back to Claude."; }
    catch {
        note.innerHTML = `Copy did not work here. Select this and copy it:<textarea class="scsel" rows="8" readonly>${esc(text)}</textarea>`;
        const ta = note.querySelector("textarea"); ta.focus(); ta.select();
    }
}

/* =====================================================================
   Students: code → name → front (and back) → Turn in.
   ===================================================================== */
const S = {
    net: null, uid: "", code: "", scan: null, me: null, unsub: null,
    pages: [null, null],      // this device's pictures not yet turned in (or kept after turning in): { url, w, h, bytes }
    turned: 0,                // pages turned in (from the entry)
    slot: 0, shot: null, busy: false, err: "", dropBack: false,   // dropBack: take the turned-in back page off on the next Turn in
};
const local = {
    get: (k) => { try { return localStorage.getItem("anchorboard-scan-" + k) || ""; } catch { return ""; } },
    set: (k, v) => { try { localStorage.setItem("anchorboard-scan-" + k, v); } catch { /* ok */ } },
};

/** Firebase, loaded only for students (the camera check never touches the network). Same app name as Vault Raid, so a Chromebook is one guest. */
async function net() {
    if (S.net) return S.net;
    const V = "https://www.gstatic.com/firebasejs/12.1.0/";
    const [{ initializeApp }, { firebaseConfig }, A, F] = await Promise.all([import(V + "firebase-app.js"), import("./firebaseConfig.js?v=1"), import(V + "firebase-auth.js"), import(V + "firebase-firestore.js")]);
    const app = initializeApp(firebaseConfig, "play");
    const appleTouch = /iPhone|iPad|iPod/.test(navigator.userAgent || "") || (/Macintosh/.test(navigator.userAgent || "") && navigator.maxTouchPoints > 1);
    const auth = A.getAuth(app), db = F.initializeFirestore(app, appleTouch ? { experimentalForceLongPolling: true } : { experimentalAutoDetectLongPolling: true });
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {   // local testing with the emulators only
        try {
            if (params.has("emu")) sessionStorage.setItem("anchorboard-emu", "1");
            if (sessionStorage.getItem("anchorboard-emu")) { F.connectFirestoreEmulator(db, "127.0.0.1", 8080); A.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); }
        } catch { /* storage blocked */ }
    }
    A.setPersistence(auth, A.browserLocalPersistence).catch(() => {});
    S.net = { A, F, auth, db };
    return S.net;
}
async function signIn() {
    const { A, auth } = await net();
    if (auth.currentUser) return auth.currentUser.uid;
    await new Promise((r) => { const u = A.onAuthStateChanged(auth, () => { u(); r(); }); });
    if (auth.currentUser) return auth.currentUser.uid;
    return (await A.signInAnonymously(auth)).user.uid;
}
const names = () => { const n = (S.scan && S.scan.names) || {}; return n[S.scan.per] || Object.values(n)[0] || []; };
const isOpen = () => S.scan && S.scan.status === "open";

function drawCode() {
    const c = card(`<h1>Scan my paper</h1>
      <p class="plead">Type the code from your teacher.</p>
      <form class="pform" id="f"><input class="pcode" id="code" inputmode="numeric" maxlength="6" autocomplete="off" aria-label="Code" value="${esc(S.code)}">
        <button class="pbtn go" type="submit"${S.busy ? " disabled" : ""}>${S.busy ? "Joining…" : "Join"}</button></form>
      ${S.err ? `<p class="pnote err" role="alert">${esc(S.err)}</p>` : ""}`, "center");
    $("#f", c).onsubmit = (e) => {
        e.preventDefault(); const v = $("#code", c).value.replace(/\D/g, "");
        if (v.length !== 6) { S.err = "The code has 6 digits."; return drawCode(); }
        join(v);
    };
    $("#code", c).focus();
}
async function join(code) {
    S.err = ""; S.busy = true; drawCode();
    try { S.uid = await signIn(); }
    catch (e) { S.busy = false; S.err = /operation-not-allowed|admin-restricted/.test((e && e.code) || "") ? "Student sign-in isn't turned on for this site yet. Tell your teacher." : "Couldn't connect. Check the Wi-Fi and try again."; return drawCode(); }
    const { F, db } = S.net;
    if (S.unsub) S.unsub();
    S.code = code; S.scan = null; S.me = null; S.turned = 0; S.pages = [null, null];
    let mine = null;
    try { const m = await F.getDoc(F.doc(db, "scan", code, "p", S.uid)); if (m.exists()) mine = m.data(); } catch { /* not there yet */ }
    S.unsub = F.onSnapshot(F.doc(db, "scan", code), (s) => {
        S.busy = false;
        if (!s.exists()) { S.err = "No scan has that code. Check it and try again."; S.code = ""; if (S.unsub) S.unsub(); S.unsub = null; return drawCode(); }
        const was = S.scan; S.scan = s.data(); local.set("code", code);
        if (!was) {
            if (mine) { S.me = { ni: mine.ni, nm: mine.nm }; S.turned = mine.n || 0; }
            else { const r = remembered(); if (r) S.me = r; }
            return S.me ? drawHome() : drawName();
        }
        if (!S.shot && !document.querySelector("#pv video")) S.me ? drawHome() : drawName();   // never pull the camera away mid-shot
    }, () => { S.busy = false; S.err = "Couldn't open that code. Check it and try again."; S.code = ""; drawCode(); });
}
/** The name this Chromebook picked last time for this teacher, if it is on this list. */
function remembered() {
    try {
        const m = JSON.parse(local.get("me") || "null"); if (!m || m.o !== S.scan.owner) return null;
        const i = names().indexOf(m.n); return i >= 0 ? { ni: i, nm: m.n } : null;
    } catch { return null; }
}
function drawName() {
    if (!isOpen()) return drawClosed();
    const list = names();
    const c = card(`<h1>${esc(S.scan.title || "Scan my paper")}</h1>
      <p class="plead">Tap your name.</p>
      <div class="pnames">${list.map((n, i) => `<button class="pbtn ghost pname" data-i="${i}">${esc(n)}</button>`).join("")}</div>
      ${list.length ? "" : `<p class="pnote err">Your teacher's class list is empty. Tell your teacher.</p>`}`);
    c.querySelectorAll(".pname").forEach((b) => { b.onclick = () => { const i = +b.dataset.i; S.me = { ni: i, nm: list[i] }; local.set("me", JSON.stringify({ o: S.scan.owner, n: list[i] })); drawHome(); }; });
}
function drawClosed() {
    card(`<h1>${esc((S.scan && S.scan.title) || "Scan my paper")}</h1>
      <p class="plead">Your teacher closed this scan.${S.turned ? ` You turned in ${S.turned} ${S.turned === 1 ? "page" : "pages"}.` : ""}</p>`, "center");
    stopCamera(cam); cam = null;
}
function slotHtml(k) {
    const p = S.pages[k], label = k ? "Back" : "Front", sent = S.turned > k && !p;
    return `<div class="scslot">
      <b>${label}${k ? " <small>(only if there is work on it)</small>" : ""}</b>
      ${p ? `<img class="scthumb" src="${p.url}" alt="${label} of your paper">` : sent ? `<div class="scthumb scsent">Turned in</div>` : `<div class="scthumb scempty">No picture yet</div>`}
      <div class="prow"><button class="pbtn ${p || sent ? "ghost" : "go"}" data-scan="${k}">${p || sent ? "Scan again" : "Scan " + label.toLowerCase()}</button>
      ${k && (p || sent) ? `<button class="pbtn ghost" data-drop="1">Remove back</button>` : ""}</div></div>`;
}
function drawHome(msg = "") {
    if (!isOpen()) return drawClosed();
    stopCamera(cam); cam = null; S.shot = null;
    const have = S.pages.filter(Boolean).length, changed = S.pages.some(Boolean) || S.dropBack;
    const status = S.turned && !changed ? `<div class="scverdict ok">Turned in: ${S.turned} ${S.turned === 1 ? "page" : "pages"}. You can scan again until your teacher closes it.</div>` : "";
    const c = card(`<h1>${esc(S.scan.title || "Scan my paper")}</h1>
      <p class="plead">Scanning as <b>${esc(S.me.nm)}</b>${S.turned || have ? "" : ` · <button class="sclink" id="notme">Not you?</button>`}</p>
      ${status}
      <div class="scslots">${slotHtml(0)}${(S.pages[0] || S.turned) ? slotHtml(1) : ""}</div>
      ${changed ? `<button class="pbtn go" id="turnin"${S.pages[0] || S.turned ? "" : " disabled"}${S.busy ? " disabled" : ""}>${S.busy ? "Turning in…" : S.turned ? "Turn in again" : "Turn in"}</button>` : ""}
      <p class="pnote${msg && /not|couldn/i.test(msg) ? " err" : ""}" id="note">${esc(msg)}</p>`);
    c.querySelectorAll("[data-scan]").forEach((b) => { b.onclick = () => drawCam(+b.dataset.scan); });
    const drop = c.querySelector("[data-drop]"); if (drop) drop.onclick = () => { S.pages[1] = null; S.dropBack = S.turned > 1; drawHome(); };
    const nm = $("#notme", c); if (nm) nm.onclick = () => { S.me = null; drawName(); };
    const ti = $("#turnin", c); if (ti) ti.onclick = turnIn;
}
async function drawCam(k, part = 0, top = null) {
    S.slot = k;
    const label = k ? "back" : "front";
    const c = card(`<h1>Scan the ${label}</h1>
      <p class="plead scstep" id="step">Hold your paper up to the camera in good light. Bring it close so it nearly fills the screen, with all four edges showing (on most Chromebooks: sideways, top of the page on the left). When it is outlined, hold still: the picture takes itself. Or tap Take picture.</p>
      <div id="pv"><p class="plead">Starting the camera…</p></div>
      <div class="prow"><button class="pbtn go" id="snap" disabled>Take picture</button>
        <button class="pbtn ghost" id="file">Use the Camera app instead</button>
        <button class="pbtn ghost" id="back">Back</button></div>${fileInput}
      <p class="pnote" id="note"></p>`);
    $("#back", c).onclick = () => drawHome();
    wireFile(c, review);
    try { if (!cam || cam.track.readyState !== "live") await startCam(); }
    catch (e) {
        $("#pv", c).innerHTML = `<div class="scverdict bad">The camera did not start</div>${blockedHtml(e)}<p class="plead">You can still use <b>Use the Camera app instead</b>.</p>`;
        return;
    }
    if (!document.body.contains(c)) return;
    const weak = useHalves(cam), two = !!(S.scan && S.scan.halves) && weak, st = step(two, part, weak);   // two halves only when the teacher turned on Sharper
    if (st.line) $("#step", c).innerHTML = st.line + (st.aspect === SIDE ? " Bring it close with all four edges showing. When it is outlined, hold still: the picture takes itself." : " Good light, no shadows.");
    const take = async (btn, how) => {
        if (btn.disabled && how !== "auto") return;
        btn.disabled = true; $("#note", c).textContent = "Taking the picture, then cleaning it up…";
        try {
            const shot = await pv.snap(how);
            if (!two) review(shot); else if (!part) drawCam(k, 1, shot); else review(await stitch(top, shot));
        }
        catch (err) { $("#note", c).textContent = "That did not work. Try again."; $("#note", c).classList.add("err"); btn.disabled = false; pv.resume(); }
    };
    const pv = mountPreview($("#pv", c), cam, { aspect: st.aspect, label: st.label, onReady: () => { $("#snap", c).disabled = false; }, onAuto: () => take($("#snap", c), "auto") });
    $("#snap", c).onclick = (e) => take(e.target, "button");
}
function review(shot) {
    S.shot = shot;
    const label = S.slot ? "back" : "front";
    const c = card(`<h1>Can you read it?</h1>
      <p class="plead">Check your work is clear and the whole ${label} is in the picture${shot.parts ? ", with no line missing where the two halves meet" : ""}.</p>
      ${warnHtml(shot.q)}${sideHtml(shot)}
      <img class="scshot" src="${shot.out.url}" alt="The ${label} of your paper">
      <div class="prow"><button class="pbtn go" id="keep">Keep</button>${lookHtml(shot)}${fixHtml(shot)}<button class="pbtn ghost" id="retake">Retake</button></div>`);
    $("#keep", c).onclick = () => { S.pages[S.slot] = S.shot.out; S.shot = null; if (S.slot === 1) S.dropBack = false; drawHome(); };
    wireFix(c, shot, review); wireLook(c, shot, review);
    $("#retake", c).onclick = () => { S.shot = null; drawCam(S.slot); };
}
/** Pages first, then the entry (the teacher's list watches only entries, so it never counts a page that is not there yet). */
async function turnIn() {
    const { F, db } = S.net; S.busy = true; drawHome();
    const n = S.pages[1] || (!S.dropBack && S.turned > 1) ? 2 : 1;
    try {
        for (const k of [0, 1]) {
            const p = S.pages[k]; if (!p) continue;
            await F.setDoc(F.doc(db, "scan", S.code, "i", S.uid + "_" + (k + 1)), { img: p.url, w: p.w, h: p.h, at: Date.now() });
        }
        if (n === 1 && S.turned > 1) await F.deleteDoc(F.doc(db, "scan", S.code, "i", S.uid + "_2"));
        await F.setDoc(F.doc(db, "scan", S.code, "p", S.uid), { per: String(S.scan.per || "").slice(0, 12), ni: S.me.ni, nm: String(S.me.nm).slice(0, 24), n, at: Date.now() });
        S.turned = n; S.pages = [null, null]; S.dropBack = false; S.busy = false;
        drawHome();
    } catch (e) {
        S.busy = false;
        drawHome(!isOpen() ? "Your teacher closed this scan, so it couldn't be turned in." : "Not turned in yet: check the Wi-Fi and tap Turn in again.");
    }
}

/* ---------- start ---------- */
if (params.has("test")) testIntro();
else {
    const c = (params.get("c") || "").replace(/\D/g, "");
    S.code = c || local.get("code");
    if (c.length === 6) join(c); else drawCode();
}
