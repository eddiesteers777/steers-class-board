/* ==========================================
   Anchor Board — Spotlight (the Board Builder's third tab, studio.html).
   The board, full screen, built live: the look's own background edge to edge, panels that pop on with one tap,
   and ink right on the background. Everything is the same shared board state as the rest of the Board Builder,
   so the projected board follows (it shows the "Spotlight" screen).

     top left      Back to the Board Builder, and full screen on/off
     bottom        the toolbar: Click / Draw, Background, every panel, and a button to tuck the toolbar away
                   (tucked, it keeps only Click, Draw and the button to bring it back)
     above it      when Draw is on: pen, highlighter, eraser, inks, line size, math tools, undo, clear
     top right     Show on board (lit while the live board shows Spotlight)
     bottom right  the screens: back, "2 / 4", next, and + to add a screen after this one

   Each Spotlight screen keeps its own panels, look and drawing (boardApp.js spotApi; state in wb.spot).
   Frosted glass: translucent layers with a backdrop blur, a light top edge and a soft shadow.

   Spotlight follows the live lesson (Nov 30, Eddie: "I want the board view that pops up to really just be the spotlight view"),
   in the Board Builder and on the Remote alike (api.followsLesson, api.spot = js/boardApp.js lessonSpot): opening it never
   jumps to another screen, Back and Next step through the day's screens and slides, the count opens the lesson (period, day,
   screens, slides), and Draw writes on any screen with a whiteboard. The Remote's Board view opens it; there the top left
   button says Remote (api.fromRemote).

   Bar mode (Dec 1, api.onBoard): the projected board (board.html) uses only the bottom toolbar and the pen row, in place of its
   old drawing rail, while a whiteboard is up (body.wbon). The board keeps its own corners, arrows, keys and fade (body.idle), so
   bar mode adds none of Spotlight's: no Back, no Show on board, no screens pill, no keys, swipes or idle timer of its own.
========================================== */
import { PANEL_LIST, LESSON_PANELS, TOOL_LIST, MATH_LIST, CALC_LIST } from "./boardTools.js?v=102";
import { panelOn, panelOff, icon, labelOf, PANEL_INFO, lookPicker, photoGroupNow, gradOf } from "./panels.js?v=75";
import { wbIcon } from "./wbIcons.js?v=3";
import { FIND_KEYS } from "./findCore.js?v=2";

let canWas = false;   // bar mode: a whiteboard was up at the last paint
let A = null, host = null, onBack = null, tucked = false, sheet = "", picked = "", built = false, lastSig = "", musicHooked = false;
const PREF = "anchorboard-spot-tucked";
/* Teach mode, phase 2 (Nov 28): the toolbar shows a short class toolkit; "All tools" opens the rest, and "Pin tools" lets the
   teacher choose the toolkit (saved on this device). Phase 3: Focus dims the board except a circle the teacher drags. */
const FAV_KEY = "anchorboard-spot-fav", ALL_KEY = "anchorboard-spot-all", FAV_DEFAULT = ["ptimer", "pick", "target", "traffic"];
const readJ = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
const saveJ = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* this visit only */ } };
let FAV = readJ(FAV_KEY, FAV_DEFAULT), allTools = !!readJ(ALL_KEY, false), pinMode = false;
if (!Array.isArray(FAV)) FAV = FAV_DEFAULT.slice();
const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const svg = (d, w) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.9) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>";
const IC = {
    back: '<path d="M15 18l-6-6 6-6"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    unfull: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
    click: '<path d="M5 3l5.5 15 2.2-6.3L19 9.5z"/><path d="M13 13l5 5"/>',
    bg: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    down: '<path d="M6 9l6 6 6-6"/>', up: '<path d="M6 15l6-6 6 6"/>',
    prev: '<path d="M15 18l-6-6 6-6"/>', next: '<path d="M9 18l6-6-6-6"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    slides: '<rect x="3" y="5" width="13" height="10" rx="2"/><path d="M7 19h13a1 1 0 0 0 1-1V9"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    spot: '<path d="M12 3v2M5.6 5.6 7 7M3 12h2M18.4 5.6 17 7M21 12h-2"/><path d="M8 16a4 4 0 1 1 8 0"/><path d="M5 20h14"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
};
function button(cls, html, label, fn) {
    const b = el("button", cls); b.type = "button"; b.innerHTML = html; if (label) { b.title = label; b.setAttribute("aria-label", label); }
    if (fn) b.onclick = (e) => { e.stopPropagation(); fn(e); };
    return b;
}
const isFull = () => !!document.fullscreenElement;
function toggleFull() {
    try {
        if (isFull()) { const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); }
        else { const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { /* the browser said no: the tab still fills the window */ }
}

/** Open Spotlight in host (the studio's #spotApp). back(): go back to the Board Builder. */
export function openSpot(api, hostEl, back) {
    A = api; host = hostEl; onBack = back; sheet = ""; picked = "";
    try { tucked = localStorage.getItem(PREF) === "1"; } catch (e) { tucked = false; }
    if (!built) build();
    if (A.onBoard) {   // bar mode: the toolbar and pen row only, over the board's own page
        host.classList.add("spbar"); host.hidden = false; document.body.classList.add("spbar");
        A.spot.draw(A.spot.canDraw()); canWas = A.spot.canDraw();
        hookMusic(); lastSig = ""; paint(); return;
    }
    host.hidden = false; document.body.classList.add("spotmode"); document.body.classList.toggle("splesson", !!A.followsLesson);
    A.spot.open(); A.spot.draw(false);
    window.addEventListener("keydown", keys, true);
    hookMusic(); { const m = A.music && A.music(); if (m) m.draw(); }   // the music panel moves above the toolbar
    ["pointerdown", "pointermove", "keydown", "wheel"].forEach((t) => document.addEventListener(t, wake, true)); wake();
    document.addEventListener("pointerdown", swipeDown, true); document.addEventListener("pointerup", swipeUp, true);
    document.addEventListener("fullscreenchange", paintFull);
    lastSig = ""; paint();
    setTimeout(() => { A.fit(); A.redraw(); }, 0);
}
export function closeSpot() {
    if (!A) return;
    A.spot.draw(false); sheet = ""; picked = "";
    document.body.classList.remove("spotmode", "spotdraw", "spphoto", "splesson"); document.body.style.removeProperty("--spph");
    if (host) host.hidden = true;
    window.removeEventListener("keydown", keys, true);
    document.removeEventListener("fullscreenchange", paintFull);
    ["pointerdown", "pointermove", "keydown", "wheel"].forEach((t) => document.removeEventListener(t, wake, true));
    document.removeEventListener("pointerdown", swipeDown, true); document.removeEventListener("pointerup", swipeUp, true);
    clearTimeout(idleT); document.body.classList.remove("spidle"); focusOn = false; pinMode = false;
    if (isFull()) toggleFull();
    { const m = A.music && A.music(); if (m) m.draw(); }   // the music panel goes back under the top bar
    setTimeout(() => { A.fit(); A.redraw(); }, 0);
}
/** The board changed (here or on another device): bring the buttons up to date. Never rebuilds a button under a finger. */
export function renderSpot() { if (A && host && !host.hidden) paint(); }
/** A panel on the board was tapped: its quick settings open over the toolbar. */
export function pickSpot(kind, id) {
    // Each panel has its own Settings and More menus in its title bar now (js/boardApp.js), so a tap on a panel opens nothing here.
    if (!A || !host || host.hidden) return;
    if (sheet === "panel") { sheet = ""; picked = ""; lastSig = ""; paint(); }
}

/* ---------- the pieces, made once ---------- */
function build() {
    built = true; host.textContent = "";
    // top left: back
    const top = el("div", "spg sptop");
    top.append(A.fromRemote ? button("spb spback", svg(IC.back, 2.2) + "<span>Remote</span>", "Back to the Remote's controls: screens, panels, tally and more", () => onBack && onBack())
        : button("spb spback", svg(IC.back, 2.2) + "<span>Board Builder</span>", "Back to the Board Builder", () => onBack && onBack()));
    host.appendChild(top);

    // top right: full screen / back to normal, then put Spotlight on the live board (it follows every change from then on)
    const live = el("div", "spg splive");
    live.append(button("spb spfull", svg(IC.full), "Full screen", toggleFull), el("i", "spsep"),
        button("spb splivebtn", "<i></i><span>Show on board</span>", "Show this on the live board", () => { if (A.followsLesson) { flash(A.status().ok ? "The board shows this lesson" : A.status().text); return; } A.spot.open(); flash("On the live board"); }));
    host.appendChild(live);

    // bottom right: the screens
    const scr = el("div", "spg spscr"); scr.id = "spScr"; scr.setAttribute("role", "group"); scr.setAttribute("aria-label", "Screens");
    // the count opens every screen of the lesson, with the lesson's slides ready to bring in
    // Teach mode (Nov 28, Eddie: "make the spotlight view better for the board to use in class"): a big Back and a big amber
    // Next you can reach standing at the board; building a lesson (+ Screen, Remove) lives in the ⋯ menu, out of reach mid-lesson.
    const more = el("div", "spg spmore"); more.id = "spMore"; more.hidden = true; more.setAttribute("role", "menu");
    more.append(button("spb spadd", svg(IC.plus, 2.2) + "<span>Add a screen after this one</span>", "Add a screen after this one", () => { more.hidden = true; if (A.spot.add()) flash("New screen"); }),
        button("spb spdel", svg(IC.trash) + "<span>Remove this screen</span>", "Remove this screen", removeScreen));
    if (A.followsLesson) {   // the lesson: its slides one tap away (+ Screen and Remove show on Spotlight screens only, js paint)
        more.append(button("spb", svg(IC.edit) + "<span>Edit this lesson's slides</span>", "Open this lesson in Slides", () => { more.hidden = true; if (A.fromRemote) location.href = A.slEditHref(); else A.goMode("slides"); }));
        if (A.fromRemote) more.append(button("spb", svg(IC.spot) + "<span>Board Builder</span>", "Look, panels, stickers and Spotlight screens", () => { location.href = "studio.html"; }));
    }
    const moreBtn = button("spb spmorebtn", svg(IC.more || '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>', 2.2), "Add or remove a screen", () => { more.hidden = !more.hidden; moreBtn.setAttribute("aria-expanded", String(!more.hidden)); });
    moreBtn.setAttribute("aria-expanded", "false");
    scr.append(button("spb sparrow spback2", svg(IC.prev, 2.4), "Back a screen", () => go(-1)), button("spb spcount", "", "All screens and slides", () => openSheet(sheet === "screens" ? "" : "screens")),
        button("spb sparrow spnext", "<span>Next</span>" + svg(IC.next, 2.4), "Next screen", () => go(1)), el("i", "spsep"), moreBtn, more);
    document.addEventListener("pointerdown", (e) => { if (!more.hidden && !more.contains(e.target) && !moreBtn.contains(e.target)) { more.hidden = true; moreBtn.setAttribute("aria-expanded", "false"); } }, true);
    host.appendChild(scr);
    // the toolbar keeps clear of this pill whatever its width (the count grows with slides and steps): --scrw feeds .spdock's max-width (css/spotlight.css)
    const fitScr = () => { const w = scr.offsetWidth; if (w) host.style.setProperty("--scrw", w + "px"); };
    if (window.ResizeObserver) new ResizeObserver(fitScr).observe(scr); else addEventListener("resize", fitScr);

    // the sheet over the toolbar (Background, or the panel that was tapped)
    const sh = el("div", "spg spsheet"); sh.id = "spSheet"; sh.hidden = true; host.appendChild(sh);

    // the pen row, over the toolbar while Draw is on
    const pen = el("div", "spg sppen"); pen.id = "spPen"; pen.setAttribute("role", "toolbar"); pen.setAttribute("aria-label", "Drawing tools"); host.appendChild(pen);

    // Focus (phase 3): a dimmed board with one clear circle; drag to move it, the wheel or - / + to size it
    const fo = el("div", "spfocus"); fo.id = "spFocus"; fo.hidden = true; fo.setAttribute("aria-hidden", "true");
    fo.addEventListener("pointerdown", (e) => { e.preventDefault(); fo.setPointerCapture(e.pointerId); focusAt(e); fo.onpointermove = focusAt; fo.onpointerup = () => { fo.onpointermove = null; }; });
    fo.addEventListener("wheel", (e) => { e.preventDefault(); focusSize(e.deltaY < 0 ? 1.1 : 0.9); }, { passive: false });
    host.appendChild(fo);
    const fbar = el("div", "spg spfbar"); fbar.id = "spFBar"; fbar.hidden = true;
    fbar.append(button("spb", svg('<path d="M5 12h14"/>', 2.4), "Smaller circle", () => focusSize(0.85)), button("spb", svg(IC.plus, 2.4), "Bigger circle", () => focusSize(1.18)), el("i", "spsep"),
        button("spb spfoff", "<span>Done</span>", "Turn Focus off", () => setFocus(false)));
    host.appendChild(fbar);
    // a quiet screen counter in the corner (phase 3): stays, faint, when the controls fade
    const pg = el("p", "sppage"); pg.id = "spPage"; pg.setAttribute("aria-hidden", "true"); host.appendChild(pg);

    // the toolbar
    const dock = el("div", "spg spdock"); dock.id = "spDock"; dock.setAttribute("role", "toolbar"); dock.setAttribute("aria-label", "Spotlight toolbar");
    const modes = el("div", "spmodes"); modes.setAttribute("role", "group"); modes.setAttribute("aria-label", "Click or draw");
    modes.append(button("spm", svg(IC.click) + "<span>Click</span>", "Click: tap and move panels", () => setDraw(false)),
        button("spm", wbIcon("pen") + "<span>Draw</span>", "Draw on the background", () => setDraw(true)));
    modes.firstChild.dataset.m = "click"; modes.lastChild.dataset.m = "draw";
    dock.appendChild(modes);
    const full = el("div", "spfulltools");
    full.appendChild(el("i", "spsep"));
    const bgb = button("spt sptbg", svg(IC.bg) + "<span>Background</span>", "Background, colors and effects", () => openSheet(sheet === "look" ? "" : "look")); bgb.dataset.k = "look"; full.appendChild(bgb);
    // Eddie, 2026-11-23: saved slides right from the toolbar (they come in as screens: js/boardApp.js spotApi)
    const slb = button("spt sptsl", svg(IC.slides) + "<span>Slides</span>", "Bring in your saved slides", () => openSheet(sheet === "slides" ? "" : "slides")); slb.dataset.k = "slides"; full.appendChild(slb);
    // Eddie, 2026-11-24: YouTube music from the toolbar. The same panel, player and library as the board and the top bar
    // (js/ytMusic.js), so the music never restarts when the teacher switches tabs.
    if (A.music && A.music()) {
        const mub = button("spt sptmu", svg(IC.music) + "<i class=\"spmudot\"></i><span>Music</span>", "YouTube music: search, play and your saved videos", () => music("toggle")); full.appendChild(mub);
    }
    full.appendChild(el("i", "spsep"));
    const rack = el("div", "sprack");
    [LESSON_PANELS, CALC_LIST, TOOL_LIST, MATH_LIST].forEach((list, li) => {
        if (li) rack.appendChild(el("i", "spsep thin"));
        list.filter(([k]) => k !== "slide").forEach(([k, label]) => {
            const b = button("spt", icon(k) + "<span>" + shortName(k, label) + "</span>", (PANEL_INFO[k] || label), () => { if (pinMode) pinTool(k); else togglePanel(k); });
            b.dataset.k = k; rack.appendChild(b);
        });
    });
    full.appendChild(rack);
    const allb = button("spt sptall", svg(IC.down, 2.2) + "<span>All tools</span>", "Show every tool", () => { allTools = !allTools; if (!allTools) pinMode = false; saveJ(ALL_KEY, allTools); lastSig = ""; paint(); });
    const pinb = button("spt sptpin", svg('<path d="M12 17v5M9 3h6l-1 6 3 3v2H7v-2l3-3z"/>', 2) + "<span>Pin tools</span>", "Choose the tools that stay on the toolbar", () => { pinMode = !pinMode; lastSig = ""; paint(); flash(pinMode ? "Tap tools to pin or unpin them. Tap Pin tools again when done." : "Toolbar saved"); });
    full.append(el("i", "spsep thin"), allb, pinb);
    // Focus (phase 3): dims the board except a circle you drag; this screen only
    const fob = button("spt sptfocus", svg('<circle cx="12" cy="12" r="4"/><path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/>', 2) + "<span>Focus</span>", "Dim the board except a circle you move over what matters", () => setFocus(!focusOn));
    full.insertBefore(fob, full.firstChild.nextSibling);
    // Nov 30 (Eddie: "I do like the one panel that opens with the graphs, measures, fractions, algebra tiles, shapes, and type"):
    // the math tools picker, right on the toolbar. A tool added here can be moved in Click mode's Move tool on the pen row.
    const mtb = button("spt sptmath", wbIcon("math") + "<span>Math tools</span>", "Graphs, measuring, fractions, algebra tiles, shapes and math text", () => { if (sheet) openSheet(""); if (A.spot.canDraw && !A.spot.canDraw()) { flash("Math tools go on the whiteboard screens: Bellringer, Guided Notes, Whiteboard"); return; } A.spot.math(); });
    full.insertBefore(mtb, fob.nextSibling);
    dock.appendChild(full);
    scrollable(full); scrollable(rack);
    dock.appendChild(el("i", "spsep"));
    dock.appendChild(button("spb sptuck", svg(IC.down, 2.2), "Make the toolbar small", () => setTucked(!tucked)));
    host.appendChild(dock);

    const toast = el("p", "sptoast"); toast.id = "spToast"; toast.setAttribute("role", "status"); host.appendChild(toast);
}
/* A mouse can scroll the toolbar too (Nov 30, Eddie: "if I have a mouse there is no way for me to scroll to the left or right
   when I select all tools"): the wheel scrolls it sideways, and a mouse can drag it. A drag never counts as a tap on a tool. */
function scrollable(box) {
    box.addEventListener("wheel", (e) => {
        if (box.scrollWidth <= box.clientWidth + 1) return;
        const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (!d) return;
        const before = box.scrollLeft; box.scrollLeft += d * (e.deltaMode === 1 ? 32 : 1);
        if (box.scrollLeft !== before) { e.preventDefault(); e.stopPropagation(); }
    }, { passive: false });
    let dr = null;
    box.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || e.button !== 0 || box.scrollWidth <= box.clientWidth + 1) return; dr = { x: e.clientX, l: box.scrollLeft, moved: false, id: e.pointerId }; });
    box.addEventListener("pointermove", (e) => {
        if (!dr || e.pointerId !== dr.id) return; const dx = e.clientX - dr.x;
        if (!dr.moved && Math.abs(dx) < 6) return;
        if (!dr.moved) { dr.moved = true; try { box.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } box.classList.add("spdrag"); }
        box.scrollLeft = dr.l - dx;
    });
    const end = () => { if (dr && dr.moved) { box.classList.remove("spdrag"); const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; box.addEventListener("click", swallow, { capture: true, once: true }); setTimeout(() => box.removeEventListener("click", swallow, true), 0); } dr = null; };
    box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end);
}
const SHORT = { ptimer: "Timer", target: "Target", agenda: "Agenda", period: "Period clock", traffic: "Traffic light", work: "Voice level", hush: "Hush Hollow", stopwatch: "Stopwatch", text: "Message", score: "Scoreboard", goal: "Class goal", pick: "Name picker", groups: "Groups" };
const shortName = (k, label) => SHORT[k] || label;

/* ---------- doing things ---------- */
function togglePanel(k) {
    const T = A.S.tools;
    if (k === "find") {   // one button for every Find panel (up to four): off takes them all off, on brings them all back
        const open = FIND_KEYS.filter((x) => T.on[x]);
        if (open.some((x) => !T.min[x] && T.pos[x])) { open.forEach((x) => panelOff(T, x)); if (FIND_KEYS.includes(picked)) { picked = ""; sheet = ""; } A.push(); return; }
        if (open.length && !(open.length === 1 && open[0] === "find")) {
            open.forEach((x) => { delete T.min[x]; if (!T.pos[x]) T.pos[x] = A.defaultPos(x); }); A.push();
            open.forEach((x) => { const w = document.querySelector('#toolLayer [data-panel="' + x + '"]'); if (w) { w.classList.remove("sppop"); void w.offsetWidth; w.classList.add("sppop"); } });
            return;
        }
    }
    if (T.on[k] && !T.min[k] && T.pos[k]) { panelOff(T, k); if (picked === k) { picked = ""; sheet = ""; } A.push(); return; }
    // on, small or on the side: bring it onto the screen, floating, right away
    if (T.on[k]) { delete T.min[k]; if (!T.pos[k]) T.pos[k] = A.defaultPos(k); }
    else panelOn(T, k);
    if (!T.pos[k] && k !== "groups") T.pos[k] = A.defaultPos(k);
    A.push();
    if (T.pos[k]) roomFor(k);
    const w = document.querySelector('#toolLayer [data-panel="' + k + '"]'); if (w) { w.classList.remove("sppop"); void w.offsetWidth; w.classList.add("sppop"); }
}
/** The Slide panel shows slide id: on, floating, in front. It opens about half the screen, not all of it (Eddie, 2026-11-23). */
function slidePanel(id) {
    const T = A.S.tools, fresh = !T.on.slide || T.min.slide || !T.pos.slide; T.slp = id;
    if (!T.on.slide) panelOn(T, "slide");
    delete T.min.slide;
    if (!T.pos.slide) T.pos.slide = { x: 4, y: 6, s: 1 };
    T.zo = (T.zo || []).filter((x) => x !== "slide").concat(["slide"]);
    A.push();
    if (fresh) { roomFor("slide"); const w = document.querySelector('#toolLayer [data-panel="slide"]'); if (w) { w.classList.remove("sppop"); void w.offsetWidth; w.classList.add("sppop"); } }
}
/** A panel that just popped on goes to the first open spot (top right first, then leftward and down), never on top of another one. */
function roomFor(k) {
    const layer = $("toolLayer"), me = layer && layer.querySelector('.float[data-panel="' + k + '"]');
    if (!me || !layer.clientWidth || !layer.clientHeight) return;
    // offsets, not screen boxes: a panel that is popping in is still scaled down
    const LW = layer.clientWidth, LH = layer.clientHeight, pc = (w) => ({ l: w.offsetLeft / LW * 100, t: w.offsetTop / LH * 100, r: (w.offsetLeft + w.offsetWidth) / LW * 100, b: (w.offsetTop + w.offsetHeight) / LH * 100 });
    const others = Array.from(layer.querySelectorAll(".float")).filter((w) => w !== me).map(pc);
    // the glass cards and the toolbar float over the board too: keep clear of them
    const LR = layer.getBoundingClientRect(), sx = LR.width / LW || 1;
    host.querySelectorAll(".sptop,.splive,.spdock,.spscr").forEach((c) => { const r = c.getBoundingClientRect(); if (!r.width) return;
        others.push({ l: (r.left - LR.left) / sx / LW * 100, t: (r.top - LR.top) / sx / LH * 100, r: (r.right - LR.left) / sx / LW * 100, b: (r.bottom - LR.top) / sx / LH * 100 }); });
    const box = pc(me), w = box.r - box.l, h = box.b - box.t, m = 1.2;
    const hits = (x, y) => others.some((o) => x < o.r + m && x + w > o.l - m && y < o.b + m && y + h > o.t - m);
    if (!hits(box.l, box.t)) return;
    for (let y = 2; y + h <= 98; y += 2) for (let x = 98 - w; x >= 1; x -= 2) {
        if (!hits(x, y)) { const q = Object.assign({}, A.S.tools.pos[k]); q.x = Math.round(Math.min(95, x) * 10) / 10; q.y = Math.round(Math.min(92, y) * 10) / 10; A.S.tools.pos[k] = q; A.push(); return; }
    }
}
function setDraw(on) {
    A.spot.draw(on); document.body.classList.toggle("spotdraw", !!on);
    if (on && sheet) { sheet = ""; picked = ""; }
    lastSig = ""; paint();
}
function setTucked(on) {
    tucked = !!on; try { localStorage.setItem(PREF, tucked ? "1" : "0"); } catch (e) { /* this visit only */ }
    if (tucked) sheet = "";
    lastSig = ""; paint();
}
/** The arrows and the arrow keys: a slide's pieces set to appear on Next come first (an answer, each step of a Show Steps), then the next screen. */
function go(n) { if (A.spot.step) { A.spot.step(n); return; } const p = A.spot.pages(), i = p.n + n; if (i < 0 || i >= p.count) return; A.spot.go(i); }
/* Teach mode (Nov 28): after 4 s with no touch, mouse or key, every Spotlight control fades and the slide is all the class
   sees (the mouse pointer hides too); the next touch brings them back. Never while drawing, while a menu or sheet is open,
   or while the pointer rests on a control. */
const IDLE = 4000;
let idleT = 0, overUi = false;
function wake(e) {
    if (e && e.type === "pointermove") overUi = !!(e.target && e.target.closest && e.target.closest(".spg,.spot button"));
    document.body.classList.remove("spidle"); clearTimeout(idleT);
    idleT = setTimeout(() => {
        if (!A || !host || host.hidden) return;
        const busy = A.spot.draw() || sheet || overUi || pinMode || !$("spMore").hidden || document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
        if (busy) { wake(); return; }
        document.body.classList.add("spidle");
    }, IDLE);
}
/* Swipe the board left for Next and right for Back, or tap its left or right edge, as on a phone. Only in Click mode, and
   never on a panel, a control or anything that types. */
let sw = null;
const onUi = (t) => !!(t && t.closest && t.closest("button,a,input,select,textarea,[contenteditable],.float,.card,.toolshelf,.spg,.spsheet,.ytbar,.ytpanel"));
function swipeDown(e) {
    if (!A || !host || host.hidden || A.spot.draw() || focusOn || (e.pointerType === "mouse" && e.button !== 0)) { sw = null; return; }
    const st = document.getElementById("stage"); if (!st || !st.contains(e.target) || onUi(e.target)) { sw = null; return; }
    sw = { x: e.clientX, y: e.clientY, t: Date.now(), r: st.getBoundingClientRect() };
}
function swipeUp(e) {
    const s0 = sw; sw = null; if (!s0 || !A || host.hidden || A.spot.draw()) return;
    const dx = e.clientX - s0.x, dy = e.clientY - s0.y, dt = Date.now() - s0.t, r = s0.r;
    if (Math.abs(dx) > Math.max(70, r.width * 0.06) && Math.abs(dy) < Math.abs(dx) * 0.6 && dt < 800) { go(dx < 0 ? 1 : -1); return; }
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 400) {
        const fx = (s0.x - r.left) / r.width;
        if (fx > 0.92) go(1); else if (fx < 0.08) go(-1);
    }
}
function pinTool(k) {
    FAV = FAV.includes(k) ? FAV.filter((x) => x !== k) : FAV.concat(k); saveJ(FAV_KEY, FAV); lastSig = ""; paint();
}
let focusOn = false, focusR = 0.16, focusX = 0.5, focusY = 0.45;
function paintFocus() {
    const fo = $("spFocus"), fb = $("spFBar"); if (!fo) return;
    fo.hidden = !focusOn; fb.hidden = !focusOn;
    fo.style.setProperty("--fx", (focusX * 100) + "%"); fo.style.setProperty("--fy", (focusY * 100) + "%"); fo.style.setProperty("--fr", Math.round(focusR * Math.min(innerWidth, innerHeight) * 1.6) + "px");
    const b = host.querySelector(".sptfocus"); if (b) { b.classList.toggle("on", focusOn); b.setAttribute("aria-pressed", String(focusOn)); }
}
function setFocus(on) { focusOn = !!on; if (focusOn && A.spot.draw()) setDraw(false); paintFocus(); }
function focusAt(e) { focusX = Math.min(1, Math.max(0, e.clientX / innerWidth)); focusY = Math.min(1, Math.max(0, e.clientY / innerHeight)); paintFocus(); }
function focusSize(f) { focusR = Math.min(0.5, Math.max(0.06, focusR * f)); paintFocus(); }
let delArm = 0;
function removeScreen() {
    if (A.spot.pages().count < 2 && !(A.spot.isAdded && A.spot.isAdded())) { flash("This is the only screen"); return; }
    if (Date.now() - delArm > 3000) { delArm = Date.now(); flash("Tap the trash again to remove this screen"); lastSig = ""; paint(); setTimeout(() => { lastSig = ""; paint(); }, 3100); return; }
    delArm = 0; A.spot.remove(); flash("Screen removed"); const m = $("spMore"); if (m) m.hidden = true;
}
function openSheet(which) { sheet = which; if (which !== "panel") picked = ""; if (which) music("close"); lastSig = ""; paint(); }
/* The music panel and Spotlight's own sheets pop up in the same place, so one closes the other. */
function music(what) {
    const m = A && A.music && A.music(); if (!m) return;
    if (what === "close") { if (m.isOpen()) m.close(); return; }
    if (!m.isOpen() && sheet) { sheet = ""; picked = ""; lastSig = ""; paint(); }
    m.toggle();
}
function hookMusic() {
    const m = A.music && A.music(); if (!m || musicHooked) return; musicHooked = true;
    m.listen((st) => {
        const b = host && host.querySelector(".sptmu"); if (!b) return;
        const on = st.open && !host.hidden; b.setAttribute("aria-pressed", String(on)); b.classList.toggle("on", on); b.classList.toggle("playing", !!st.playing);
        b.title = st.playing && st.name ? "Playing: " + st.name + ". Tap for the music panel." : "YouTube music: search, play and your saved videos"; b.setAttribute("aria-label", b.title);
    });
}
let toastT = 0;
function flash(t) { const n = $("spToast"); if (!n) return; n.textContent = t; n.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => n.classList.remove("on"), 1800); }
function keys(e) {
    if (!A || host.hidden || document.body.classList.contains("wwOn")) return;   // the live wall is up (js/workWall.js): its keys
    const tag = (e.target && e.target.tagName) || "";
    if (/INPUT|SELECT|TEXTAREA/.test(tag) || (e.target && e.target.isContentEditable) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); e.stopPropagation(); go(1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); e.stopPropagation(); go(-1); }
    else if (e.key === "d" || e.key === "D") { e.stopPropagation(); setDraw(!A.spot.draw()); }
    else if (e.key === "f" || e.key === "F") { e.stopPropagation(); toggleFull(); }
    else if (e.key === "Escape" && sheet) { e.stopPropagation(); openSheet(""); }
    else if (["ArrowUp", "ArrowDown", " ", "m", "M", "a", "A"].includes(e.key)) e.stopPropagation();   // keep the board's own keys from moving the lesson
}

/* ---------- painting: update in place ---------- */
function paintFull() { const b = host && host.querySelector(".spfull"); if (!b) return; const f = isFull(); b.innerHTML = svg(f ? IC.unfull : IC.full); b.title = f ? "Leave full screen" : "Full screen"; b.setAttribute("aria-label", b.title); b.setAttribute("aria-pressed", String(f)); setTimeout(() => A && A.fit(), 80); }
function paint() {
    const S = A.S, T = S.tools, drawing = A.spot.draw(), p = A.spot.pages();
    const sig = JSON.stringify([S.screen, T.on, T.min, Object.keys(T.pos), drawing, tucked, sheet, picked, p, allTools, pinMode, FAV.join(), photoGroupNow(), sheet === "screens" || sheet === "slides" ? String(T.slp) + A.spot.slides().map((x) => x.id).join(",") + A.spot.slidesReady() + JSON.stringify(A.S.wb.spot) : "", A.spot.slideIdOf(p.n), A.spot.reveal ? A.spot.reveal() : 0, A.spot.tool(), A.spot.pen(), A.spot.size(), A.spot.markable ? [A.spot.markable(), A.spot.markKind()] : 0, A.spot.paper ? A.spot.paper() : 0, S.look, Date.now() - delArm < 3000, picked && T.pos[picked] ? T.pos[picked].s : 0,
        A.followsLesson ? [A.spot.canDraw(), A.nextLabel(), A.screenName(), A.status(), S.period, S.day, S.slide, S.sstep] : ""]);
    if (sig === lastSig) return; lastSig = sig;
    if (A.onBoard) {   // bar mode: a whiteboard coming up starts in Draw, as the board's old rail always did
        const can = A.spot.canDraw(), fresh = can && !canWas; canWas = can;
        if (fresh && !drawing) { A.spot.draw(true); lastSig = ""; paint(); return; }
    }
    if (A.followsLesson && drawing && !A.spot.canDraw()) { A.spot.draw(false); lastSig = ""; paint(); return; }   // a screen with no whiteboard
    host.classList.toggle("tucked", tucked); document.body.classList.toggle("spotdraw", drawing);
    // a photo background runs edge to edge behind the board, with no frame around it
    { const ph = /^ph-[a-z]+-[a-z]+$/.test(S.look.bg || "") ? S.look.bg.slice(3) : ""; document.body.classList.toggle("spphoto", !!ph);
        // a full address: a url() inside a CSS variable is read from the stylesheet's folder
        if (ph) document.body.style.setProperty("--spph", 'url("' + new URL("photos/" + ph + ".webp", location.href).href + '")'); else document.body.style.removeProperty("--spph"); }
    // toolbar
    host.querySelectorAll(".spm").forEach((b) => { const on = (b.dataset.m === "draw") === drawing; b.setAttribute("aria-pressed", String(on)); b.classList.toggle("on", on);
        if (A.followsLesson && b.dataset.m === "draw") { const ok = A.spot.canDraw(); b.disabled = !ok; b.title = ok ? "Draw on the whiteboard" : "Draw works on the whiteboard screens: Bellringer, Guided Notes, Whiteboard"; } });
    host.classList.toggle("spall", allTools); host.classList.toggle("sppinning", pinMode);
    { const ab = host.querySelector(".sptall"); ab.classList.toggle("on", allTools); ab.setAttribute("aria-pressed", String(allTools)); ab.querySelector("span").textContent = allTools ? "Fewer" : "All tools"; ab.title = allTools ? "Back to your toolkit" : "Show every tool";
      const pb = host.querySelector(".sptpin"); pb.hidden = !allTools; pb.classList.toggle("on", pinMode); pb.setAttribute("aria-pressed", String(pinMode)); }
    host.querySelector(".sptbg").hidden = !allTools; host.querySelector(".sptsl").hidden = !allTools;
    host.querySelectorAll(".sprack .spt").forEach((b) => {
        const k = b.dataset.k, ok = A.panelOk(k); b.hidden = !ok || (!allTools && !FAV.includes(k)); b.classList.toggle("pinned", FAV.includes(k));
        const fk = k === "find" ? FIND_KEYS.filter((x) => T.on[x]) : null;   // the Find button stands for every Find panel
        const st = fk ? (!fk.length ? "off" : fk.every((x) => T.min[x]) ? "min" : "on") : !T.on[k] ? "off" : T.min[k] ? "min" : "on"; b.dataset.st = st; b.setAttribute("aria-pressed", String(st !== "off"));
        b.title = (st === "off" ? "Add " : st === "min" ? "Bring back " : "Take off ") + labelOf(k).toLowerCase();
    });
    { const b = host.querySelector(".sptbg"); b.setAttribute("aria-pressed", String(sheet === "look")); b.classList.toggle("on", sheet === "look"); }
    { const b = host.querySelector(".sptsl"); b.setAttribute("aria-pressed", String(sheet === "slides")); b.classList.toggle("on", sheet === "slides"); }
    { const t = host.querySelector(".sptuck"); t.innerHTML = svg(tucked ? IC.up : IC.down, 2.2); t.title = tucked ? "Show the whole toolbar" : "Make the toolbar small"; t.setAttribute("aria-label", t.title); t.setAttribute("aria-expanded", String(!tucked)); }
    // screens
    { const c = host.querySelector(".spcount"), isSl = !!A.spot.slideIdOf(p.n);
        const rv = A.spot.reveal ? A.spot.reveal() : { at: 0, steps: 0 }, more = rv.at < rv.steps;
        c.innerHTML = (isSl ? '<i class="spslb">' + svg(IC.slides) + "</i>" : "") + "<b>" + (p.n + 1) + " / " + p.count + "</b>" + (rv.steps ? '<small class="sprv">' + (more ? "more on Next" : "all shown") + "</small>" : ""); c.setAttribute("aria-pressed", String(sheet === "screens"));
        if (rv.steps && rv.steps <= 12) { const sm = c.querySelector(".sprv"); if (sm) { sm.textContent = ""; sm.classList.add("spdots"); for (let i = 0; i < rv.steps; i++) sm.appendChild(el("i", i < rv.at ? "on" : "")); sm.title = rv.at + " of " + rv.steps + " shown"; } }
        { const pgEl = $("spPage"); if (pgEl) pgEl.textContent = p.count > 1 ? (p.n + 1) + " of " + p.count : ""; }
        c.classList.toggle("on", sheet === "screens"); c.title = isSl ? "This screen shows a slide. Tap to see every screen and slide." : "All screens and slides";
        const ar = host.querySelectorAll(".sparrow");
        const added = !!(A.spot.isAdded && A.spot.isAdded()), lessonUp = A.followsLesson && (S.screen !== "canvas" || added);
        if (lessonUp) {   // the live lesson: where the board is, and Next says what comes next (the classic Remote's own label)
            // + Screen adds a blank screen to the lesson right after this spot; Remove only on a screen added that way
            host.querySelector(".spadd").disabled = false;
            { const del = host.querySelector(".spdel"); del.hidden = !added; del.classList.toggle("armed", Date.now() - delArm < 3000); }
            const deck = S.screen === "deck" && p.count > 0 && isSl, nm = deck ? "Slide " + (p.n + 1) + " / " + p.count : A.screenName() || "Lesson";
            const dots = c.querySelector(".spdots"); c.innerHTML = (deck ? '<i class="spslb">' + svg(IC.slides) + "</i>" : "") + "<b></b>"; c.querySelector("b").textContent = nm; if (dots) c.appendChild(dots);
            if (!deck && rv.steps) { const sm = c.querySelector(".sprv"); if (sm) sm.remove(); }
            c.title = "The lesson: period, day, every screen and slide"; c.setAttribute("aria-label", c.title);
            const nl = A.nextLabel(), w = nl.replace(/^Next: /, "") || "Next";
            ar[0].disabled = false; ar[1].disabled = nl === "Next" && !more;
            ar[1].title = nl; ar[1].setAttribute("aria-label", nl);
            { const t = ar[1].querySelector("span"); if (t && t.textContent !== w) t.textContent = w; }
            { const pgEl = $("spPage"); if (pgEl) pgEl.textContent = nm; }
        } else {
        ar[0].disabled = p.n <= 0 && rv.at <= 0; ar[1].disabled = p.n >= p.count - 1 && !more;
        ar[1].title = more ? "Show the next piece of this slide" : "Next screen"; ar[1].setAttribute("aria-label", ar[1].title);
        { const t = ar[1].querySelector("span"), w = more ? "Next step" : "Next"; if (t && t.textContent !== w) t.textContent = w; }
        host.querySelector(".spadd").disabled = p.count >= p.max;
        const del = host.querySelector(".spdel"); del.hidden = p.count < 2; del.classList.toggle("armed", Date.now() - delArm < 3000); } }
    if (A.followsLesson) { const b = host.querySelector(".splivebtn"), st = A.status(), t = st.ok ? "Live on the board" : st.text || "Connecting\u2026"; b.classList.toggle("onair", st.ok); b.classList.toggle("spwait", !st.ok);
        const sp = b.querySelector("span"); if (sp.textContent !== t) sp.textContent = t; b.title = st.ok ? "The board follows this Remote" : t; b.setAttribute("aria-label", b.title); }
    else { const b = host.querySelector(".splivebtn"), on = S.screen === "canvas"; b.classList.toggle("onair", on);
        const t = on ? "Live on the board" : "Show on board"; const sp = b.querySelector("span"); if (sp.textContent !== t) sp.textContent = t;
        b.title = on ? "The live board is showing Spotlight. Every change shows there right away." : "The live board moved to another screen. Tap to bring it back to Spotlight."; b.setAttribute("aria-label", b.title); }
    if (drawing && focusOn) { focusOn = false; }
    paintFocus();
    paintPen(drawing);
    paintSheet();
    paintFull();
}
function paintPen(drawing) {
    const row = $("spPen"); row.hidden = !drawing;
    if (!drawing) { row.textContent = ""; return; }
    row.textContent = "";
    const tool = A.spot.tool(), pen = A.spot.pen();
    const canMark = !!(A.spot.markable && A.spot.markable());   // board marks (Dec 9): only while a card with words is up
    [["pen", "Pen"], ["hi", "Highlighter"], ["eraser", "Eraser"], ...(canMark ? [["mark", "Mark words: circle, underline, box or highlight"]] : []), ["move", "Move the math tools"]].forEach(([k, l]) => {
        const b = button("spb sptool", wbIcon(k), l, () => { A.spot.setTool(k); lastSig = ""; paint(); });
        b.setAttribute("aria-pressed", String(tool === k)); row.appendChild(b);
    });
    row.appendChild(el("i", "spsep"));
    A.spot.pens().forEach(([k, col, l]) => {
        const b = button("spink", "", l, () => { A.spot.setPen(k); lastSig = ""; paint(); });
        b.style.setProperty("--ink", col); b.setAttribute("aria-pressed", String(pen === k && tool !== "eraser")); row.appendChild(b);
    });
    row.appendChild(el("i", "spsep"));
    if (canMark && tool === "mark") {   // the four marks take the line sizes' place: a mark sizes itself to the words
        const kinds = el("div", "spsizes spmarks"); kinds.setAttribute("role", "group"); kinds.setAttribute("aria-label", "Mark");
        A.spot.marks().forEach(([k, l, ic], i) => { const b = button("spb sptool", wbIcon(ic), l, () => { A.spot.setMarkKind(i); lastSig = ""; paint(); }); b.setAttribute("aria-pressed", String(A.spot.markKind() === i)); kinds.appendChild(b); });
        row.appendChild(kinds);
    } else {
    const sizes = el("div", "spsizes"); sizes.setAttribute("role", "group"); sizes.setAttribute("aria-label", "Line size");
    ["Thin", "Medium", "Thick"].forEach((l, i) => { const b = button("spsize", "<i></i>", l + " line", () => { A.spot.setSize(i); lastSig = ""; paint(); }); b.dataset.s = i; b.setAttribute("aria-pressed", String(A.spot.size() === i)); sizes.appendChild(b); });
    row.appendChild(sizes);
    }
    row.appendChild(el("i", "spsep"));
    row.append(button("spb sptool amber", wbIcon("math"), "Add a math tool", () => A.spot.math()),
        button("spb sptool", wbIcon("undo"), "Undo", () => A.spot.undo()));
    // the whiteboard's paper (Plain, Grid, Dots, Lines), as the board's old rail had it; not on Spotlight's own screens
    const pp = A.spot.paper && A.spot.paper();
    if (pp) row.appendChild(button("spb sptool", wbIcon("paper"), "Paper: " + pp[0] + " (tap for " + pp[1].toLowerCase() + ")", () => { A.spot.nextPaper(); flash("Paper: " + A.spot.paper()[0]); lastSig = ""; paint(); }));
    const clr = button("spb sptool" + (Date.now() - clearArm < 3000 ? " armed" : ""), wbIcon("trash"), Date.now() - clearArm < 3000 ? "Tap again to clear the drawing" : "Clear the drawing", () => {
        if (Date.now() - clearArm < 3000) { clearArm = 0; A.spot.clear(); flash("Drawing cleared"); }
        else { clearArm = Date.now(); flash("Tap again to clear the drawing"); setTimeout(() => { lastSig = ""; paint(); }, 3100); }
        lastSig = ""; paint();
    });
    row.appendChild(clr);
}
let clearArm = 0;
function paintSheet() {
    const sh = $("spSheet"), want = tucked ? "" : sheet === "panel" && picked && A.S.tools.on[picked] ? "panel:" + picked : sheet === "look" ? "look" : sheet === "screens" || sheet === "slides" ? sheet : "";
    if (!want) { sh.hidden = true; sh.dataset.k = ""; sh.textContent = ""; return; }
    sh.hidden = false;
    // The look picker redraws itself on each tap (it is built fresh), the panel card when its size changes.
    const was = sh.querySelector(".spshbody"), keepTop = was && sh.dataset.k === want ? was.scrollTop : 0;
    sh.textContent = ""; sh.dataset.k = want;
    const head = el("div", "spsh");
    if (want === "screens" || want === "slides") { if (A.followsLesson && A.S.screen !== "canvas") lessonSheet(sh, head, keepTop, want === "slides"); else screensSheet(sh, head, keepTop, want === "slides"); return; }
    if (want === "look") {
        const ic = el("span", "spshi"); ic.innerHTML = svg(IC.bg); head.append(ic, el("b", null, "Background"));
        head.appendChild(button("spb spclose", svg(IC.x, 2.2), "Close", () => openSheet("")));
        sh.appendChild(head);
        // rebuilt on every tap, so it keeps its scroll place (a photo far down the list stays in view)
        const redo = () => { lastSig = ""; paint(); };
        const box = el("div", "spshbody"); box.appendChild(lookPicker(Object.assign({}, A.toolApi, { push: () => { A.push(); redo(); }, relook: redo }), false)); sh.appendChild(box);
        if (keepTop) box.scrollTop = keepTop;
        sh.className = "spg spsheet wide";
    } else {
        const k = picked, T = A.S.tools; sh.className = "spg spsheet";
        const ic = el("span", "spshi"); ic.innerHTML = icon(k); head.append(ic, el("b", null, labelOf(k)));
        head.appendChild(button("spb spclose", svg(IC.x, 2.2), "Done", () => { picked = ""; openSheet(""); A.pickPanel(""); }));
        sh.appendChild(head);
        const row = el("div", "spchips"); row.appendChild(el("span", "spchiph", "Size"));
        const cur = T.pos[k] ? T.pos[k].s || 1 : 1;
        [[0.75, "S"], [1, "M"], [1.35, "L"], [1.8, "XL"]].forEach(([s, n]) => {
            const b = button("spchip", n, "Size " + n, () => { const q = T.pos[k] ? Object.assign({}, T.pos[k]) : A.defaultPos(k); q.s = s; T.pos[k] = q; delete T.min[k]; A.push(); });
            b.setAttribute("aria-pressed", String(!!T.pos[k] && Math.abs(cur - s) < 0.05)); row.appendChild(b);
        });
        sh.appendChild(row);
        const act = el("div", "spchips");
        act.appendChild(button("spchip wide", "Make it small", "A live chip at the side", () => { T.min[k] = true; picked = ""; sheet = ""; A.push(); }));
        act.appendChild(button("spchip wide danger", "Take it off", "Take it off the screen", () => { panelOff(T, k); picked = ""; sheet = ""; A.push(); }));
        sh.appendChild(act);
    }
}

/* ---------- Screens and slides: the lesson's whole running order in one place ----------
   Every Spotlight screen as a tile (tap to go there), then the lesson's slides from the Slides tab. A slide brought in
   becomes a screen that shows that slide, with panels and drawing on top; edits made in Slides show up here. */
function screensSheet(sh, head, keepTop, slidesFirst) {
    const S = A.S, p = A.spot.pages(), d = S.wb.spot[[S.week, S.period, "d" + S.day].join("_")], list = A.spot.slides();
    const ic = el("span", "spshi"); ic.innerHTML = svg(IC.grid); if (slidesFirst) ic.innerHTML = svg(IC.slides); head.append(ic, el("b", null, slidesFirst ? "Your slides" : "Screens and slides"));
    head.appendChild(button("spb spclose", svg(IC.x, 2.2), "Close", () => openSheet(""))); sh.appendChild(head);
    sh.className = "spg spsheet wide spscreens";
    const body = el("div", "spshbody"); sh.appendChild(body);
    // From the Slides button on the toolbar the slides come first; from the screen count, the screens do.
    const s1 = el("div", "spspart"), s2 = el("div", "spspart"); body.append(...(slidesFirst ? [s2, s1] : [s1, s2]));
    let box = s1;
    // 1. this lesson's screens, in order
    box.appendChild(el("p", "lookh", "This lesson in Spotlight"));
    const grid = el("div", "spstiles"); box.appendChild(grid);
    const screens = d ? d.s : [];
    screens.forEach((sc, i) => {
        const sl = A.spot.slideOf(i), b = button("spstile" + (i === p.n ? " on" : ""), "", (i + 1) + (sl ? ". Slide" : ". Screen"), () => { A.spot.go(i); });
        const pv = el("span", "spspv"); if (sl) pv.appendChild(A.spot.thumb(sl, 150)); else { pv.style.background = gradOf((sc.look && sc.look.theme) || S.look.theme); const ph = sc.look && /^ph-/.test(sc.look.bg || "") ? sc.look.bg.slice(3) : ""; if (ph) pv.style.backgroundImage = 'url("photos/sm/' + ph + '.webp")'; }
        const n = Object.keys(sc.on || {}).length; if (n) pv.appendChild(el("span", "spspn", n + (n === 1 ? " panel" : " panels")));
        b.append(el("span", "spsnum", String(i + 1)), pv, el("span", "spsnm", sl ? "Slide" + (sl.daily ? " (every day)" : "") : sc.sl ? "Deleted slide" : "Screen"));
        grid.appendChild(b);
    });
    const row = el("div", "spchips");
    row.appendChild(button("spchip wide", svg(IC.plus, 2.2) + "<span>Blank screen</span>", "Add a blank screen after this one", () => { if (A.spot.add()) flash("New screen"); }));
    if (A.spot.slideIdOf(p.n) && A.goMode) row.appendChild(button("spchip wide", svg(IC.edit) + "<span>Edit this slide</span>", "Open this slide in the Slides tab", () => editSlide(A.spot.slideIdOf(p.n))));
    box.appendChild(row);
    // 2. the lesson's slides
    box = s2;
    const have = new Set(screens.map((x) => x.sl).filter(Boolean)), left = list.filter((x) => !have.has(x.id));
    const h = el("div", "spslh"); h.appendChild(el("p", "lookh", "Slides for " + (A.dayName ? A.dayName() : "this lesson")));
    if (left.length > 1 && p.count < p.max) h.appendChild(button("spchip small", "Bring in all " + left.length, "Add every slide as a screen", () => { const n = A.spot.addSlides(left.map((x) => x.id), "first"); flash(n ? n + " slides are now screens" : "No room for more screens"); }));
    box.appendChild(h);
    if (!A.spot.slidesReady()) box.appendChild(el("p", "spnote", "Getting your slides…"));
    else if (!list.length) {
        box.appendChild(el("p", "spnote", "No slides for this lesson yet. Make them in the Slides tab and they show up here, ready to present with panels and drawing."));
        if (A.goMode) box.appendChild(button("spchip wide", svg(IC.slides) + "<span>Make slides</span>", "Open the Slides tab", () => A.goMode("slides")));
    } else {
        const g2 = el("div", "spstiles"); box.appendChild(g2);
        list.forEach((x, i) => {
            // From the Slides button a slide opens as a panel (move it, size it, style it); from the screen count it becomes a screen.
            const T = A.S.tools, inPanel = slidesFirst && T.on.slide && T.slp === x.id;
            const inn = have.has(x.id), b = slidesFirst
                ? button("spstile slide" + (inPanel ? " in" : ""), "", "Open this slide as a panel", () => { slidePanel(x.id); flash("Slide " + (i + 1) + " is up"); })
                : button("spstile slide" + (inn ? " in" : ""), "", inn ? "Go to this slide" : "Bring this slide in after this screen", () => { if (A.spot.openSlide(x.id)) flash(inn ? "Slide " + (i + 1) : "Slide " + (i + 1) + " added"); else flash("No room for more screens"); });
            const pv = el("span", "spspv"); pv.appendChild(A.spot.thumb(x.s, 150));
            b.append(el("span", "spsnum", String(i + 1)), pv, el("span", "spsnm", slidesFirst ? (inPanel ? "On the board" : x.daily ? "Every day · tap to show" : "Tap to show") : inn ? "In Spotlight" : x.daily ? "Every day" : "Tap to bring in"));
            g2.appendChild(b);
        });
    }
    if (keepTop) body.scrollTop = keepTop;
    // the thumbs are drawn 150 wide: stretch each one to its tile
    requestAnimationFrame(() => body.querySelectorAll(".spspv .slthumb").forEach((t) => { const w = t.parentElement.clientWidth; if (w) t.style.transform = "scale(" + (w / 150) + ")"; }));
}
/* ---------- The lesson, on the Remote (api.onRemote) ----------
   What the classic Remote's side panel holds for running class, as one glass sheet: the period, the day, every screen of the
   lesson, and its slides. A tap moves the live board at once. */
function lessonSheet(sh, head, keepTop, slidesFirst) {
    const S = A.S, list = A.spot.slides();
    const ic = el("span", "spshi"); ic.innerHTML = svg(slidesFirst ? IC.slides : IC.grid); head.append(ic, el("b", null, slidesFirst ? "Slides" : "This lesson"));
    head.appendChild(button("spb spclose", svg(IC.x, 2.2), "Close", () => openSheet(""))); sh.appendChild(head);
    sh.className = "spg spsheet wide spscreens";
    const body = el("div", "spshbody"); sh.appendChild(body);
    const s1 = el("div", "spspart"), s2 = el("div", "spspart"); body.append(...(slidesFirst ? [s2, s1] : [s1, s2]));
    // the period and the day
    const per = A.periods();
    if (per.length > 1) {
        s1.appendChild(el("p", "lookh", "Period"));
        const r = el("div", "spchips"); per.forEach(([v, t]) => { const b = button("spchip", "", t, () => { A.setPeriod(v); flash(t); }); b.textContent = t.split(",")[0]; b.setAttribute("aria-pressed", String(v === S.period)); r.appendChild(b); });
        s1.appendChild(r);
    }
    s1.appendChild(el("p", "lookh", "Day"));
    { const r = el("div", "spchips"); A.dayNames().forEach((n, i) => { const b = button("spchip", "", n, () => { A.goDay(i); flash(n); }); b.textContent = n.slice(0, 3); b.setAttribute("aria-pressed", String(i === S.day)); r.appendChild(b); }); s1.appendChild(r); }
    // every screen of the lesson
    s1.appendChild(el("p", "lookh", "Screens"));
    { const r = el("div", "spchips"); A.lessonScreens().forEach(([id, n]) => { const b = button("spchip", "", n, () => { A.pickScreen(id); flash(n); }); b.textContent = n; b.setAttribute("aria-pressed", String(id === S.screen)); r.appendChild(b); }); s1.appendChild(r); }
    // the slides
    const h = el("div", "spslh"); h.appendChild(el("p", "lookh", "Slides for " + (A.dayName ? A.dayName() : "this lesson"))); s2.appendChild(h);
    if (!list.length) {
        s2.appendChild(el("p", "spnote", A.spot.slidesReady() ? "This lesson has no slides yet. Make them in the Board Builder's Slides tab." : "Getting the slides…"));
        s2.appendChild(button("spchip wide", svg(IC.edit) + "<span>Make slides for this lesson</span>", "Open this lesson in Slides", () => { location.href = A.slEditHref(); }));
    } else {
        const g = el("div", "spstiles"); s2.appendChild(g);
        list.forEach((x, i) => {
            const on = S.screen === "deck" && S.slide === i;
            const b = button("spstile slide" + (on ? " on" : ""), "", "Slide " + (i + 1), () => { A.spot.openSlide(x.id); flash("Slide " + (i + 1)); });
            const pv = el("span", "spspv"); pv.appendChild(A.spot.thumb(x.s, 150));
            b.append(el("span", "spsnum", String(i + 1)), pv, el("span", "spsnm", on ? "On the board" : x.daily ? "Every day" : "Tap to show"));
            g.appendChild(b);
        });
        const r = el("div", "spchips"); r.appendChild(button("spchip wide", svg(IC.edit) + "<span>Edit these slides</span>", "Open this lesson in Slides", () => { location.href = A.slEditHref(); })); s2.appendChild(r);
    }
    if (keepTop) body.scrollTop = keepTop;
    else if (S.screen === "deck" && list.length) requestAnimationFrame(() => { const t = body.querySelector(".spstile.on"); if (t) t.scrollIntoView({ block: "nearest" }); });
    requestAnimationFrame(() => body.querySelectorAll(".spspv .slthumb").forEach((t) => { const w = t.parentElement.clientWidth; if (w) t.style.transform = "scale(" + (w / 150) + ")"; }));
}
/** Over to the Slides tab, on this lesson, with that slide open. */
function editSlide(id) { if (A.goMode) A.goMode("slides", { week: A.S.week, cls: A.S.cls, day: A.S.day, slide: id }); }
