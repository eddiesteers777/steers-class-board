/* ==========================================
   Anchor Board — the frozen screen page (freeze.html, Dec 2, 2026). See js/freeze.js for the why.

   Shows one picture saved by the Freeze button, scaled to fill this screen, inside a frame that is not
   allowed to run any code (sandbox without allow-scripts). This page itself imports only js/freezeStore.js:
   no Firebase, no sign-in, no database, no BroadcastChannel. Controls fade away after a few still seconds
   so the projector shows only the lesson.
     F  full screen      ← →  newer / older frozen screens      S  the list      Esc  close the list
========================================== */
import { listShots, getShot, deleteShot, clearShots } from "./freezeStore.js?v=1";

const $ = (id) => document.getElementById(id);
const IC = {
    stack: "M12 3 3 7.5 12 12l9-4.5L12 3ZM3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5",
    full: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5", unfull: "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5",
    back: "M15 18l-6-6 6-6", next: "M9 18l6-6-6-6", x: "M6 6l12 12M18 6 6 18", trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"
};
const svg = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
const SNOW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<path d="M12 2v20M3.4 7l17.2 10M20.6 7L3.4 17M9.3 3.6 12 6.2l2.7-2.6M9.3 20.4 12 17.8l2.7 2.6M3.2 10.6l3.6-.9-1-3.6M20.8 13.4l-3.6.9 1 3.6M5.8 17.9l1-3.6-3.6-.9M18.2 6.1l-1 3.6 3.6.9"/></svg>';
document.querySelectorAll(".fzi").forEach((n) => { n.innerHTML = svg(IC[n.dataset.i]); });
document.querySelectorAll(".fzflake").forEach((n) => { n.innerHTML = SNOW; });

let shots = [], cur = null;

function when(at) {
    const d = new Date(at), now = new Date();
    const t = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    if (d.toDateString() === now.toDateString()) return "since " + t;
    return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }) + ", " + t;
}

/** Put scrolled lists back where they were. (Drawings are already in the picture, as each canvas's background.) */
function paint(doc) {
    doc.querySelectorAll("[data-fz-scroll]").forEach((n) => { const [t, l] = n.getAttribute("data-fz-scroll").split(",").map(Number); n.scrollTop = t; n.scrollLeft = l; });
}

/** Load a picture into a frame sized like the screen it was taken on, then scale it to the box. */
function load(frame, shot, box, then) {
    frame.style.width = shot.w + "px"; frame.style.height = shot.h + "px";
    frame.onload = () => { try { paint(frame.contentDocument); } catch (e) { /* lists start at the top */ } if (then) then(); };
    frame.srcdoc = shot.html;
    place(frame, shot, box);
}
function place(frame, shot, box) {
    const W = box.clientWidth, H = box.clientHeight, k = Math.min(W / shot.w, H / shot.h);
    frame.style.transform = "translate(" + Math.round((W - shot.w * k) / 2) + "px," + Math.round((H - shot.h * k) / 2) + "px) scale(" + k + ")";
}

function show(shot) {
    cur = shot;
    $("fzWait").hidden = true; $("fzEmpty").hidden = true; $("fzCtl").hidden = false;
    document.body.style.background = shot.bg || "#081B45";
    const f = $("fzFrame"); f.classList.remove("in");
    load(f, shot, $("fzStage"), () => requestAnimationFrame(() => f.classList.add("in")));
    $("fzBadge").hidden = false;
    $("fzWhen").textContent = (shot.name ? shot.name + " · " : "") + when(shot.at);
    $("fzBadge").title = [shot.name, shot.per, "Frozen " + new Date(shot.at).toLocaleString()].filter(Boolean).join("\n");
    document.title = "Frozen · " + (shot.name || "screen") + " | Anchor Board";
    $("fzLive").href = /^(board|remote|studio)\.html$/.test(shot.from || "") ? shot.from : "board.html";
    if (location.hash.slice(1) !== shot.id) history.replaceState(null, "", "#" + shot.id);
    nav(); markList();
}

function nav() {
    const i = cur ? shots.findIndex((s) => s.id === cur.id) : -1, n = shots.length;
    $("fzNav").hidden = n < 2 || i < 0;
    $("fzPos").textContent = i >= 0 ? (i + 1) + " of " + n : "";
    $("fzPrev").disabled = i <= 0; $("fzNext").disabled = i < 0 || i >= n - 1;
    $("fzCount").textContent = n > 1 ? n : "";
}
function step(d) {
    const i = cur ? shots.findIndex((s) => s.id === cur.id) : -1, j = i + d;
    if (i < 0 || j < 0 || j >= shots.length) return;
    getShot(shots[j].id).then((s) => { if (s) show(s); });
}

/* ---------- the list of frozen screens on this computer ---------- */
function openList() {
    const d = $("fzDrawer"); d.hidden = false; requestAnimationFrame(() => d.classList.add("on"));
    drawList(); wake(true);
}
function closeList() { const d = $("fzDrawer"); d.classList.remove("on"); setTimeout(() => { if (!d.classList.contains("on")) d.hidden = true; }, 220); }
function markList() { document.querySelectorAll("#fzList li").forEach((li) => li.classList.toggle("now", !!cur && li.dataset.id === cur.id)); }
function drawList() {
    const ol = $("fzList"); ol.innerHTML = "";
    if (!shots.length) { const li = document.createElement("li"); li.className = "fznone"; li.textContent = "Nothing frozen on this computer."; ol.appendChild(li); return; }
    for (const s of shots) {
        const li = document.createElement("li"); li.dataset.id = s.id;
        const pick = document.createElement("button"); pick.type = "button"; pick.className = "fzpick";
        const th = document.createElement("span"); th.className = "fzthumb"; th.style.background = s.bg || "#081B45";
        const tf = document.createElement("iframe"); tf.setAttribute("sandbox", "allow-same-origin"); tf.tabIndex = -1; tf.setAttribute("aria-hidden", "true"); th.appendChild(tf);
        const tx = document.createElement("span"); tx.className = "fztx";
        tx.innerHTML = "<b></b><small></small>"; tx.querySelector("b").textContent = s.name || "Board"; tx.querySelector("small").textContent = [s.per, when(s.at).replace(/^since /, "")].filter(Boolean).join(" · ");
        pick.append(th, tx); pick.onclick = () => { getShot(s.id).then((x) => { if (x) { show(x); closeList(); } }); };
        const del = document.createElement("button"); del.type = "button"; del.className = "fzdel"; del.title = "Delete this frozen screen"; del.setAttribute("aria-label", "Delete " + (s.name || "this frozen screen")); del.innerHTML = svg(IC.trash);
        del.onclick = async () => {
            await deleteShot(s.id).catch(() => {}); shots = shots.filter((x) => x.id !== s.id);
            if (cur && cur.id === s.id) { if (shots[0]) show(await getShot(shots[0].id)); else empty(); }
            drawList(); nav();
        };
        li.append(pick, del); ol.appendChild(li);
        requestAnimationFrame(() => load(tf, s, th));
    }
    markList();
}

function empty() {
    cur = null; $("fzFrame").removeAttribute("srcdoc"); $("fzFrame").classList.remove("in");
    $("fzBadge").hidden = true; $("fzCtl").hidden = true; $("fzWait").hidden = true; $("fzEmpty").hidden = false; document.body.style.background = "";
    document.title = "Frozen screen | Anchor Board"; nav();
}

/* ---------- controls fade when nobody touches the screen; the screen stays awake ---------- */
let idleT = 0;
function wake(keep) { document.body.classList.remove("idle"); clearTimeout(idleT); if (!keep) idleT = setTimeout(() => { if ($("fzDrawer").hidden && cur) document.body.classList.add("idle"); }, 2600); }
["pointermove", "pointerdown", "keydown", "touchstart"].forEach((t) => addEventListener(t, () => wake(), { passive: true }));
let lock = null;
async function keepAwake() { try { if ("wakeLock" in navigator && !lock && document.visibilityState === "visible") { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } } catch (e) { /* the screen follows its own sleep setting */ } }
document.addEventListener("visibilitychange", keepAwake);

function paintFull() { const on = !!document.fullscreenElement; const b = $("fzFull"); b.querySelector(".fzi").innerHTML = svg(on ? IC.unfull : IC.full); b.querySelector(".fzl").textContent = on ? "Exit full screen" : "Full screen"; }
function toggleFull() { try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not allowed */ } }
if (!document.fullscreenEnabled) { $("fzFull").hidden = true; $("fzFull").previousElementSibling.hidden = true; }
document.addEventListener("fullscreenchange", paintFull);

$("fzFull").onclick = toggleFull;
$("fzSaved").onclick = () => ($("fzDrawer").hidden ? openList() : closeList());
$("fzClose").onclick = closeList;
$("fzPrev").onclick = () => step(-1); $("fzNext").onclick = () => step(1);
$("fzClear").onclick = async () => {
    const b = $("fzClear");
    if (!b.classList.contains("sure")) { b.classList.add("sure"); b.textContent = "Tap again to clear them all"; setTimeout(() => { b.classList.remove("sure"); b.textContent = "Clear all frozen screens"; }, 3500); return; }
    clearShots(); shots = []; closeList(); empty();
};
addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key;
    if (k === "f" || k === "F") toggleFull();
    else if (k === "s" || k === "S") ($("fzDrawer").hidden ? openList() : closeList());
    else if (k === "Escape" && !$("fzDrawer").hidden) closeList();
    else if (k === "ArrowLeft" || k === "PageUp") step(-1);
    else if (k === "ArrowRight" || k === "PageDown") step(1);
});
addEventListener("resize", () => { if (cur) place($("fzFrame"), cur, $("fzStage")); });
addEventListener("hashchange", () => { const id = location.hash.slice(1); if (id && (!cur || cur.id !== id)) start(); });

/* ---------- start: the picture named in the address, or the newest one ---------- */
async function start() {
    const id = location.hash.slice(1);
    try { shots = await listShots(); } catch (e) { shots = []; }
    if (id) {
        // A new tab opens before the old tab has finished saving the picture: wait for it (a second or two at most).
        let s = null; const t0 = Date.now();
        while (!(s = await getShot(id).catch(() => null)) && Date.now() - t0 < 10000) { $("fzWait").hidden = false; await new Promise((r) => setTimeout(r, 150)); }
        if (s) { if (!shots.some((x) => x.id === s.id)) shots = await listShots().catch(() => [s]); show(s); wake(); keepAwake(); return; }
    }
    if (shots[0]) { show(await getShot(shots[0].id)); openList(); keepAwake(); return; }
    empty();
}
paintFull(); start();
