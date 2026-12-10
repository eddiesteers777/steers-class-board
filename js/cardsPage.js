/* ==========================================
   Anchor Board — Card check page (cards.html), Dec 9, 2026.
   A check for understanding with no student devices: every student holds up a printed card, and the teacher's
   phone camera reads the room. The marker in the middle of a card says whose it is (card 1 = the first name on
   the class list); the edge that points up says the answer (A top, B right, C bottom, D left). js/cardCore.js has
   the rules, js/vendor/aruco.js (js-aruco2, MIT) finds the markers.
   Reads the class lists only (rosters/all, plus the board's period once). Nothing is kept unless the teacher taps
   "Save to Class Tracker" (below). ?demo: made-up names.
   Dec 9: "Show on board" puts the A to D counts (never names) on the board through teacher/{uid}/board/cards
   (js/cardsBoard.js draws it). The right answer shows there only after "Show the answer".
   Dec 9: "Save to Class Tracker" keeps this question's answers by name in teacher/{uid}/cards/{day} (cardCore.checkOf),
   and keeps them up to date while more cards are read. Class Tracker shows them on each student and on Today.
========================================== */
import * as C from "./cardCore.js?v=2";
import { AR } from "./vendor/aruco.js?v=1";
import { shortNames } from "./vaultCore.js?v=79";

const Q = new URLSearchParams(location.search), DEMO = Q.has("demo");
const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const remember = (k, v) => { try { if (v === undefined) return localStorage.getItem("anchor:cards:" + k); localStorage.setItem("anchor:cards:" + k, v); } catch (e) { return null; } return v; };
const svgIcon = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>";
const ICON = {
    camera: '<path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5z"/><circle cx="12" cy="13" r="3.5"/>',
    photo: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    redo: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    track: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>',
    board: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
};

/* ---------- the store: Firestore for real, made-up names for ?demo ---------- */
function demoStore() {
    const names = ["Avery B.", "Brooklyn C.", "Carter D.", "Dakota E.", "Elliot F.", "Finley G.", "Gray H.", "Harper J.", "Indie K.", "Jordan L.", "Kai M.", "Logan N.", "Morgan P.", "Nova R.", "Oakley S.", "Parker T.", "Quinn V.", "Reese W.", "Rowan Y.", "Sage Z.", "Tatum A.", "Winter B."];
    const docs = { "rosters/all": { periods: { "1st": names, "2nd": names.slice(4).concat(["Ash C.", "Blake D."]), "4th": names.slice(2, 18) } } };
    return { async ready() { return { uid: "demo" }; }, watch(path, next) { setTimeout(() => next({ exists: !!docs[path], data: docs[path], pending: false }), 0); return () => {}; },
        save(path, data) { docs[path] = data; window.__cardsDemo = docs; return Promise.resolve(); },
        merge(path, data) { docs[path] = deep(JSON.parse(JSON.stringify(docs[path] || {})), JSON.parse(JSON.stringify(data))); window.__cardsDemo = docs; return Promise.resolve(); } };
}
const deep = (a, b) => { Object.keys(b).forEach((k) => { if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k])) { a[k] = a[k] && typeof a[k] === "object" ? a[k] : {}; deep(a[k], b[k]); } else a[k] = b[k]; }); return a; };
async function realStore() { const s = await import("./boardStore.js?v=60"); return { ready: s.ready, watch: s.watch, save: s.save, merge: (path, data) => s.rooms.save("teacher/" + s.rooms.uid() + "/" + path, data, true) }; }

/* ---------- state ---------- */
const S = { view: remember("view") === "print" ? "print" : "check", period: "", key: "", size: remember("size") === "small" ? "small" : "big", picked: new Set(), board: false, reveal: false, saved: false, qid: "" };
let STORE = null;
let ROSTER = {}, PERIODS = [], rosterIn = false, R = C.newRound(), marks = [], det = null;
const cam = { stream: null, on: false, busy: false, timer: 0, photo: null, err: "" };
const names = () => ROSTER[S.period] || [];
let shortFor = { list: null, out: [] };
const shorts = () => { const l = names(); if (shortFor.list !== l) shortFor = { list: l, out: shortNames(l) }; return shortFor.out; };
const status = (t, s) => { const n = $("status"); n.textContent = t; n.dataset.state = s || "wait"; };
const periodList = () => PERIODS.length ? PERIODS : Object.keys(ROSTER).sort((a, b) => (parseInt(a, 10) || 99) - (parseInt(b, 10) || 99) || a.localeCompare(b)).map((p) => [p, ""]);
let toastT = 0;
function toast(text) { const t = $("toast"); t.textContent = text; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3500); }
function choosePeriod(want) {
    const list = periodList(); if (!list.length) return;
    if (S.period && list.some((x) => x[0] === S.period) && !want) return;
    S.period = [want, Q.get("period"), remember("period"), S.period].find((p) => p && list.some((x) => x[0] === p)) || list[0][0];
}
function detector() { return det || (det = new AR.Detector({ dictionaryName: C.DICT, maxHammingDistance: C.MAX_ERR })); }

/* ---------- the top: periods and views ---------- */
function drawPeriods() {
    const box = $("periods"); box.textContent = "";
    periodList().forEach(([p]) => {
        const b = el("button", null, p); b.type = "button"; b.setAttribute("aria-pressed", String(p === S.period));
        b.onclick = () => { if (S.period === p) return; S.period = p; remember("period", p); R = C.newRound(); marks = []; S.picked.clear(); S.saved = false; S.qid = ""; draw(); };
        box.appendChild(b);
    });
}
function drawViews() { [...$("views").children].forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === S.view))); }

/* ---------- Check: the camera, a photo, and the tally ---------- */
function drawCheck(main) {
    const wrap = el("div", "cd-check");
    // the right answer (optional)
    const keyRow = el("div", "cd-keyrow"); keyRow.appendChild(el("span", "cd-lab", "Right answer (optional)"));
    const seg = el("div", "cd-keys"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Right answer");
    C.CHOICES.forEach((L) => { const b = el("button", "tk-chip" + (S.key === L ? " on" : ""), L); b.type = "button"; b.setAttribute("aria-pressed", String(S.key === L)); b.onclick = () => { S.key = S.key === L ? "" : L; drawResults(); [...seg.children].forEach((x) => { const on = x.textContent === S.key; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); }); }; seg.appendChild(b); });
    keyRow.appendChild(seg);
    // the camera stage
    const stage = el("div", "cd-stage" + (cam.on ? " on" : "")); stage.id = "camStage";
    const video = el("video"); video.id = "camVideo"; video.muted = true; video.playsInline = true; video.setAttribute("playsinline", ""); video.setAttribute("aria-label", "Camera");
    const shot = el("canvas", "cd-shot"); shot.id = "camShot"; shot.hidden = !cam.photo || cam.on;
    const over = el("canvas", "cd-over"); over.id = "camOver"; over.setAttribute("aria-hidden", "true");
    stage.append(video, shot, over);
    const idle = el("div", "cd-idle"); idle.id = "camIdle"; idle.hidden = cam.on || !!cam.photo;
    idle.appendChild(el("p", "cd-idleh", "Point your phone at the class"));
    idle.appendChild(el("p", "cd-idles", cam.err || "Students hold their card up with their answer's letter on top."));
    const go = el("button", "tk-primary cd-go"); go.type = "button"; go.innerHTML = svgIcon(ICON.camera) + "<span>Start camera</span>"; go.onclick = startCam;
    const ph = el("button", "cd-ghost dark"); ph.type = "button"; ph.innerHTML = svgIcon(ICON.photo) + "<span>Use a photo</span>"; ph.onclick = () => $("photoIn").click();
    const btns = el("div", "cd-idleb"); btns.append(go, ph); idle.appendChild(btns);
    stage.appendChild(idle);
    const bar = el("div", "cd-cambar"); bar.id = "camBar"; bar.hidden = !cam.on && !cam.photo;
    const live = el("span", "cd-livepill"); live.id = "livePill";
    const stopB = el("button", "cd-ghost dark"); stopB.type = "button"; stopB.id = "camStop";
    stopB.innerHTML = cam.on ? svgIcon(ICON.stop) + "<span>Stop</span>" : svgIcon(ICON.camera) + "<span>Camera</span>";
    stopB.onclick = () => { if (cam.on) stopCam(); else { cam.photo = null; startCam(); } };
    bar.append(live, stopB); stage.appendChild(bar);
    // the tally
    const res = el("section", "cd-results tk-glass"); res.id = "results"; res.setAttribute("aria-label", "Answers");
    wrap.append(keyRow, el("div", "cd-cols"));
    const cols = wrap.lastChild; cols.append(stage, res);
    main.appendChild(wrap);
    if (cam.on && cam.stream) { video.srcObject = cam.stream; video.play().catch(() => {}); }
    if (cam.photo && !cam.on) showPhoto();
    drawResults();
}

function drawResults() {
    const res = $("results"); if (!res) return;
    const list = shorts(), t = C.tally(R, list, S.key);
    res.textContent = "";
    const head = el("div", "cd-rhead");
    const big = el("div", "cd-count"); big.appendChild(el("b", null, String(t.in))); big.appendChild(el("span", null, " of " + t.of + " in"));
    head.appendChild(big);
    if (t.pct != null) { const p = el("div", "cd-pct" + (t.pct >= 80 ? " good" : t.pct < 50 ? " low" : "")); p.appendChild(el("b", null, t.pct + "%")); p.appendChild(el("span", null, " right")); head.appendChild(p); }
    const nq = el("button", "cd-ghost"); nq.type = "button"; nq.innerHTML = svgIcon(ICON.redo) + "<span>New question</span>"; nq.disabled = !t.in && !t.stray.length;
    nq.onclick = () => { R = C.newRound(); marks = []; S.key = ""; S.reveal = false; S.saved = false; S.qid = ""; cam.photo = null; draw(); };
    head.appendChild(nq);
    res.appendChild(head);
    const max = Math.max(1, ...t.n);
    const bars = el("div", "cd-bars");
    C.CHOICES.forEach((L, i) => {
        const row = el("div", "cd-bar" + (S.key === L ? " key" : S.key ? " not" : ""));
        row.appendChild(el("span", "cd-bl", L));
        const track = el("span", "cd-bt"), fill = el("i"); fill.style.width = (100 * t.n[i] / max) + "%"; track.appendChild(fill); row.appendChild(track);
        row.appendChild(el("b", "cd-bn", String(t.n[i])));
        bars.appendChild(row);
    });
    res.appendChild(bars);
    res.appendChild(boardRow(t));
    pushBoard(t);
    pushTracker();
    if (!list.length) { res.appendChild(el("p", "tk-hint", rosterIn ? "No names for " + S.period + " period yet. Add them on the Rosters page, then print cards." : "Loading your class lists…")); return; }
    if (t.missing.length) {
        const m = el("div", "cd-missing"); m.appendChild(el("p", "cd-sub", t.in ? "Not in yet (" + t.missing.length + ")" : "Not in yet"));
        const chips = el("div", "cd-names"); t.missing.forEach((x) => chips.appendChild(el("span", "cd-name", (x.i + 1) + " " + x.name))); m.appendChild(chips); res.appendChild(m);
    } else if (t.in) res.appendChild(el("p", "cd-all", "Everyone is in"));
    if (t.stray.length) res.appendChild(el("p", "tk-hint", "Card " + t.stray.map((i) => i + 1).join(", ") + (t.stray.length > 1 ? " aren't" : " isn't") + " on the " + S.period + " period list. Is it from another class?"));
    if (t.in) {
        const d = el("details", "cd-who"); d.appendChild(el("summary", null, "Who picked what"));
        C.CHOICES.forEach((L) => {
            const who = t.who.filter((w) => w.a === L); if (!who.length) return;
            const row = el("div", "cd-whorow" + (S.key ? (S.key === L ? " ok" : " no") : "")); row.appendChild(el("b", null, L));
            row.appendChild(el("span", null, who.map((w) => w.name).join(", "))); d.appendChild(row);
        });
        res.appendChild(d);
    }
    const lp = $("livePill"); if (lp) lp.textContent = t.in + " of " + t.of + " in";
}

/* ---------- reading markers (camera frames and photos) ---------- */
const work = document.createElement("canvas"), wctx = work.getContext("2d", { willReadFrequently: true });
function readFrame(src, w, h, photo) {
    const k = Math.min(1, (photo ? 2400 : 1920) / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k);
    if (work.width !== W) work.width = W; if (work.height !== H) work.height = H;
    wctx.drawImage(src, 0, 0, W, H);
    const found = detector().detect(wctx.getImageData(0, 0, W, H)), at = Date.now(), n = names().length;
    let changed = false; marks = [];
    found.forEach((m) => {
        if (m.hammingDistance > C.MAX_ERR) return;
        const a = C.answerOf(m.corners), box = C.boxOf(m.corners);
        if (a && C.see(R, m.id, a.a, at, { photo })) changed = true;
        const got = R.got[m.id];
        marks.push({ id: m.id, box: { cx: box.cx / W, cy: box.cy / H, r: box.r / Math.max(W, H) }, a: a && a.a, counted: !!(got && a && got.a === a.a), stray: m.id >= n });
    });
    if (changed || photo) drawResults();
    return found.length;
}
function contentRect(boxW, boxH, w, h) { const k = Math.min(boxW / w, boxH / h); return { x: (boxW - w * k) / 2, y: (boxH - h * k) / 2, w: w * k, h: h * k }; }
function drawMarks(w, h) {
    const over = $("camOver"); if (!over) return;
    const dpr = window.devicePixelRatio || 1, bw = over.clientWidth, bh = over.clientHeight;
    over.width = Math.round(bw * dpr); over.height = Math.round(bh * dpr);
    const g = over.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, bw, bh);
    if (!w || !h) return;
    const r = contentRect(bw, bh, w, h), big = Math.max(r.w, r.h);
    marks.forEach((m) => {
        const x = r.x + m.box.cx * r.w, y = r.y + m.box.cy * r.h, rad = Math.max(14, m.box.r * big * 1.25);
        const col = m.stray ? "#F2B33D" : m.counted ? "#1FBF72" : "rgba(255,255,255,.85)";
        g.lineWidth = 3; g.strokeStyle = col; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.stroke();
        const label = (m.id + 1) + (m.a ? " " + m.a : ""); g.font = "700 13px Instrument Sans, system-ui, sans-serif";
        const tw = g.measureText(label).width + 12; g.fillStyle = col; g.beginPath(); g.roundRect(x - tw / 2, y - rad - 22, tw, 20, 10); g.fill();
        g.fillStyle = m.counted || m.stray ? "#06281A" : "#0E1B3A"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label, x, y - rad - 12);
    });
}

async function startCam() {
    cam.err = ""; cam.photo = null;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { cam.err = "This browser can't open the camera. Use a photo instead."; draw(); return; }
    try {
        cam.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    } catch (e) {
        cam.err = e && e.name === "NotAllowedError" ? "The camera is blocked for this site. Allow it in the browser's settings, or use a photo." : "The camera didn't open. Use a photo instead.";
        draw(); return;
    }
    cam.on = true; draw(); tick();
}
function stopCam() {
    cam.on = false; clearTimeout(cam.timer);
    if (cam.stream) cam.stream.getTracks().forEach((t) => t.stop());
    cam.stream = null; marks = []; draw();
}
function tick() {
    if (!cam.on) return;
    const v = $("camVideo");
    if (v && v.videoWidth && !cam.busy) {
        cam.busy = true;
        try { readFrame(v, v.videoWidth, v.videoHeight, false); drawMarks(v.videoWidth, v.videoHeight); } catch (e) { /* a frame that won't read: try the next */ }
        cam.busy = false;
    }
    cam.timer = setTimeout(tick, 40);
}
async function usePhoto(file) {
    if (!file) return;
    if (cam.on) stopCam();
    let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { toast("That picture didn't open. Try another."); return; }
    cam.photo = bmp; draw();
    const n = readFrame(bmp, bmp.width, bmp.height, true);
    showPhoto();
    toast(n ? "Read " + n + (n === 1 ? " card" : " cards") + " in the photo." : "No cards found. Get closer or take the photo in more light.");
}
function showPhoto() {
    const shot = $("camShot"), bmp = cam.photo; if (!shot || !bmp) return;
    shot.hidden = false; $("camIdle").hidden = true; $("camBar").hidden = false;
    const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height)); shot.width = Math.round(bmp.width * k); shot.height = Math.round(bmp.height * k);
    shot.getContext("2d").drawImage(bmp, 0, 0, shot.width, shot.height);
    requestAnimationFrame(() => drawMarks(bmp.width, bmp.height));
}

/* ---------- Print cards ---------- */
const markerSvg = (() => {
    const cache = new Map();
    return (id) => {
        if (cache.has(id)) return cache.get(id);
        const d = detector().dictionary, n = d.markSize, sz = n - 2, code = d.codeList[id];
        let s = '<svg class="cd-mk" viewBox="0 0 ' + n + " " + n + '" shape-rendering="crispEdges" aria-hidden="true"><rect width="' + n + '" height="' + n + '" fill="#000"/>';
        for (let y = 0; y < sz; y++) for (let x = 0; x < sz; x++) if (code[y * sz + x] === "1") s += '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="1.02" height="1.02" fill="#fff"/>';
        s += "</svg>"; cache.set(id, s); return s;
    };
})();
function cardEl(c, period) {
    const d = el("div", "cd-card");
    d.innerHTML = markerSvg(c.id);
    ["t", "r", "b", "l"].forEach((side, i) => d.appendChild(el("span", "cd-l " + side, C.CHOICES[i])));
    const tag = el("span", "cd-tag"); tag.appendChild(el("b", null, String(c.num))); tag.appendChild(el("span", null, c.name + (period ? " · " + period : ""))); d.appendChild(tag);
    return d;
}
function drawPrint(main) {
    const list = shorts();
    if (!list.length) { const e = el("div", "tk-empty"); e.appendChild(el("h2", null, rosterIn ? "No names for " + S.period + " period yet." : "Loading your class lists…")); if (rosterIn) { e.appendChild(el("p", null, "Cards follow your class list: card 1 is the first name.")); const a = el("a", "tk-primary", "Open Rosters"); a.href = "rosters.html"; e.appendChild(a); } main.appendChild(e); return; }
    const cards = C.cardsFor(list);
    const top = el("div", "cd-ptop tk-glass");
    top.appendChild(el("p", "cd-ph", cards.length + " cards for " + S.period + " period"));
    top.appendChild(el("p", "tk-hint", "Card 1 is the first name on your class list. Students keep their card as long as the list stays in the same order. Tap cards to print only those."));
    const sizeRow = el("div", "cd-keyrow"); sizeRow.appendChild(el("span", "cd-lab", "Size"));
    const seg = el("div", "cd-keys");
    [["big", "Big · 2 a page"], ["small", "Small · 4 a page"]].forEach(([k, label]) => { const b = el("button", "tk-chip" + (S.size === k ? " on" : ""), label); b.type = "button"; b.setAttribute("aria-pressed", String(S.size === k)); b.onclick = () => { S.size = k; remember("size", k); draw(); }; seg.appendChild(b); });
    sizeRow.appendChild(seg); top.appendChild(sizeRow);
    top.appendChild(el("p", "tk-hint cd-sizehint", S.size === "big" ? "Big cards read from farther back. Best for most rooms." : "Small cards save paper. Scan from closer."));
    const n = S.picked.size, go = el("button", "tk-primary big"); go.type = "button";
    go.innerHTML = svgIcon(ICON.print) + "<span>" + (n ? "Print " + n + " picked card" + (n > 1 ? "s" : "") : "Print all " + cards.length + " cards") + "</span>";
    go.onclick = () => printCards(n ? cards.filter((c) => S.picked.has(c.id)) : cards);
    top.appendChild(go);
    if (n) { const clr = el("button", "cd-ghost"); clr.type = "button"; clr.textContent = "Clear picks"; clr.onclick = () => { S.picked.clear(); draw(); }; top.appendChild(clr); }
    if (list.length > C.MAX_CARDS) top.appendChild(el("p", "tk-hint", "Card check works for the first " + C.MAX_CARDS + " names in a class."));
    main.appendChild(top);
    const grid = el("div", "cd-pgrid");
    cards.forEach((c) => {
        const b = el("button", "cd-pick" + (S.picked.has(c.id) ? " on" : "")); b.type = "button"; b.setAttribute("aria-pressed", String(S.picked.has(c.id)));
        b.setAttribute("aria-label", "Card " + c.num + ", " + c.name);
        b.appendChild(cardEl(c, S.period));
        b.onclick = () => { if (S.picked.has(c.id)) S.picked.delete(c.id); else S.picked.add(c.id); draw(); };
        grid.appendChild(b);
    });
    main.appendChild(grid);
}
function printCards(cards) {
    const sheet = $("printSheet"); sheet.textContent = ""; sheet.dataset.size = S.size;
    const per = S.size === "big" ? 2 : 4;
    for (let i = 0; i < cards.length; i += per) {
        const page = el("div", "cd-page");
        cards.slice(i, i + per).forEach((c) => page.appendChild(cardEl(c, S.period)));
        sheet.appendChild(page);
    }
    setTimeout(() => window.print(), 50);
}

/* ---------- drawing ---------- */
function draw() {
    drawPeriods(); drawViews();
    const main = $("view"); main.textContent = "";
    if (S.view === "print") { if (cam.on) stopCam(); drawPrint(main); }
    else drawCheck(main);
}

/* ---------- the board: counts only, the answer only when shown ---------- */
function boardRow(t) {
    const row = el("div", "cd-boardrow");
    const b = el("button", "cd-ghost" + (S.board ? " on" : "")); b.type = "button"; b.setAttribute("aria-pressed", String(S.board));
    b.innerHTML = svgIcon(ICON.board) + "<span>" + (S.board ? "On the board" : "Show on board") + "</span>";
    b.onclick = () => { S.board = !S.board; if (!S.board) { S.reveal = false; sendBoard({ on: 0, at: Date.now() }); } toast(S.board ? "The counts are on the board. No names." : "Taken off the board."); drawResults(); };
    row.appendChild(b);
    if (S.board && S.key) {
        const a = el("button", "cd-ghost" + (S.reveal ? " on" : "")); a.type = "button"; a.setAttribute("aria-pressed", String(S.reveal));
        a.innerHTML = svgIcon(ICON.eye) + "<span>" + (S.reveal ? "Answer shown" : "Show the answer") + "</span>";
        a.onclick = () => { S.reveal = !S.reveal; drawResults(); };
        row.appendChild(a);
    }
    if (t && t.in) {   // Class Tracker: each student's answer, by name (only the teacher sees it)
        const s = el("button", "cd-ghost" + (S.saved ? " on" : "")); s.type = "button"; s.setAttribute("aria-pressed", String(S.saved));
        s.innerHTML = svgIcon(ICON.track) + "<span>" + (S.saved ? "Saved to Class Tracker" : "Save to Class Tracker") + "</span>";
        s.onclick = () => {
            if (!S.saved) { S.saved = true; if (!S.qid) { S.qid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); trackDay = isoDay(); } trackLast = ""; toast("Saved. Each student's answer is on their Class Tracker page."); }
            else { S.saved = false; sendTracker({ [S.qid]: { x: 1 } }, true); toast("Taken out of Class Tracker."); }
            drawResults();
        };
        row.appendChild(s);
    }
    return row;
}
/* Class Tracker: one question = one field of today's cards document, kept up to date while more cards are read. */
const isoDay = (d = new Date()) => d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
let trackLast = "", trackT = 0, trackWant = null, trackDay = "";
function pushTracker() {
    if (!S.saved || !S.qid) return;
    const t = C.tally(R, names(), S.key);   // full class-list names, the same ones Class Tracker uses
    sendTracker({ [S.qid]: C.checkOf(t, S.period, S.key, Date.now()) });
}
function sendTracker(q, now) {
    const sig = JSON.stringify(q, (k, v) => (k === "at" ? undefined : v)); if (sig === trackLast && !now) return;
    trackWant = Object.assign(trackWant || {}, q);
    const go = () => {
        trackT = 0; const w = trackWant; trackWant = null; if (!w || !STORE || !STORE.merge) return;
        trackLast = sig;
        const day = trackDay || isoDay();
        STORE.merge("cards/" + day, { day, v: 1, q: w }).catch(() => { trackLast = ""; toast("That didn't save to Class Tracker. Check the internet and tap Save again."); S.saved = false; drawResults(); });
    };
    if (now) { clearTimeout(trackT); go(); return; }
    if (!trackT) trackT = setTimeout(go, 600);
}
let boardLast = "", boardT = 0, boardWant = null;
function pushBoard(t) {
    if (!S.board) return;
    const show = S.reveal && S.key;
    sendBoard({ on: 1, per: S.period, n: t.n.slice(0, 4), in: t.in, of: t.of, key: show ? S.key : "", pct: show && t.pct != null ? t.pct : null });
}
/** One write at a time, at most about two a second; the same counts are not written twice. */
function sendBoard(d) {
    const sigNow = JSON.stringify(d); if (sigNow === boardLast) return;
    boardWant = d;
    if (boardT) return;
    boardT = setTimeout(() => {
        boardT = 0; const w = boardWant; boardWant = null; if (!w || !STORE || !STORE.save) return;
        boardLast = JSON.stringify(w);
        STORE.save("board/cards", Object.assign({}, w, { at: Date.now() })).catch(() => { boardLast = ""; toast("Couldn't reach the board. Check the internet."); });
    }, 450);
}

async function start() {
    [...$("views").children].forEach((b) => { b.onclick = () => { if (S.view === b.dataset.v) return; S.view = b.dataset.v; remember("view", S.view); draw(); }; });
    $("helpBtn").onclick = () => $("help").showModal();
    $("helpClose").onclick = () => $("help").close();
    $("help").addEventListener("click", (e) => { if (e.target === $("help")) $("help").close(); });
    $("photoIn").onchange = (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ""; usePhoto(f); };
    document.addEventListener("visibilitychange", () => { if (document.hidden && cam.on) stopCam(); });
    window.addEventListener("resize", () => { const v = $("camVideo"); if (cam.on && v) drawMarks(v.videoWidth, v.videoHeight); else if (cam.photo) drawMarks(cam.photo.width, cam.photo.height); });
    draw();
    const store = DEMO ? demoStore() : await realStore(); STORE = store;
    const user = await store.ready();
    if (!user) { location.replace("login.html"); return; }
    $("who").textContent = DEMO ? "Sample names, nothing is saved" : "Only you see this";
    status(DEMO ? "Sample class" : "Live", "ok");
    if (DEMO) PERIODS = ["1st", "2nd", "4th"].map((p) => [p, ""]);
    else import("../data/weeks.js?v=64").then((m) => { if (Array.isArray(m.PERIODS) && m.PERIODS.length) { PERIODS = m.PERIODS; choosePeriod(); draw(); } }, () => {});
    store.watch("rosters/all", (snap) => {
        if (snap.fromCache && !snap.exists) return;
        const ps = (snap.exists && snap.data && snap.data.periods) || {}; ROSTER = {};
        Object.keys(ps).forEach((k) => { if (Array.isArray(ps[k])) ROSTER[k] = ps[k].map((n) => String(n).slice(0, 60)).filter(Boolean); });
        rosterIn = true; choosePeriod(); draw();
    }, () => status("Could not load class lists", "bad"));
    if (!DEMO && !Q.get("period")) {   // open on the board's period, once
        let stop = null; stop = store.watch("board/state", (snap) => {
            const p = snap.exists && snap.data && snap.data.period;
            if (typeof p === "string" && p !== S.period && periodList().some((x) => x[0] === p)) { S.period = p; draw(); }
            if (!snap.pending && stop) { stop(); stop = null; }
        }, () => {});
    }
}
start();
