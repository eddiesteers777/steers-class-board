/* ==========================================
   Anchor Board — run a live game from the games side (gamehost.html). Dec 21, 2026.
   Eddie: the games open to the public "but it is still attached to anchor board". So this is not a second game engine: it
   is js/liveRoom.js, the one the Remote and the board use, on a page with only the game on it.
     gamehost.html         the teacher's screen: the class screen's picture and the private panel (the referee, as the Remote is)
     gamehost.html?show    the class screen for a projector or TV. It only shows the game, and plays its sounds.
   Students join at /join as always. One game at a time for each account. For a games account it is kept in the
   Realtime Database, so playing saves nothing to Firestore (js/gameStore.js); a full account runs the same game as its Remote.
========================================== */
import { mountLive, syncLive, liveSig, drawLiveStage, drawLivePanel, tickLive, liveReview, reviewBody, liveSound } from "./liveRoom.js?v=162";
import { GAME_NAME } from "./modeCore.js?v=2";
import * as store from "./boardStore.js?v=63";
import { gameStore } from "./gameStore.js?v=1";
import * as snd from "./sound.js?v=65";
import { waitForUser } from "./auth.js";
import { myAccountPlan } from "./gamePlan.js?v=1";
import { planCan } from "./plans.js?v=1";

const $ = (id) => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const q = new URLSearchParams(location.search), SHOW = q.has("show"), st = $("stage");
const S = { screen: "live", period: "", week: "", cls: "", day: 0, wb: null };
$("brand").textContent = GAME_NAME; document.title = (SHOW ? "Class screen" : "Run a game") + " | " + GAME_NAME;
if (SHOW) document.body.classList.add("board");

function header(title, sub) {
    const h = el("div", "hdr"), im = el("img"), t = el("div", "ttl"); im.src = "brand/logo.svg"; im.alt = "";
    t.append(el("h1", null, title), el("p", null, sub || "")); h.append(im, t, el("p", "cls", "")); return h;
}
/** A missed question the teacher is going over. */
function drawReview() {
    const r = liveReview(), body = el("div", "gbody"), c = el("div", "ghreview");
    st.append(header("Go over it", r.title + " · " + (r.at + 1) + " of " + r.count)); reviewBody(c); body.append(c); st.append(body);
}
let sig = "";
function render() {
    syncLive();
    const s = liveSig() + "|" + JSON.stringify(liveReview());
    if (s !== sig) { sig = s; st.replaceChildren(); if (liveReview()) drawReview(); else drawLiveStage(st); tickLive(); }
    drawLivePanel();
}
/** The class screen keeps the board's 16:9 shape, and its words scale with it. */
function fit() {
    const w = $("wrap"), W = w.clientWidth - 16, H = w.clientHeight - 16; if (W < 50) return;
    const sw = H < 50 ? W : Math.min(W, H * 16 / 9);
    st.style.width = sw + "px"; st.style.height = sw * 9 / 16 + "px"; st.style.fontSize = Math.max(5, sw / 52) + "px";
}
addEventListener("resize", fit); new ResizeObserver(fit).observe($("wrap"));

if (SHOW) {
    const fs = $("fs"), tap = $("tap"), full = () => { fs.hidden = !!document.fullscreenElement || !document.documentElement.requestFullscreen; };
    fs.onclick = () => document.documentElement.requestFullscreen().catch(() => {}); document.addEventListener("fullscreenchange", full); full();
    snd.set({ game: true, fx: true, music: false }, true);
    const sync = () => { tap.hidden = snd.running() || !snd.wanted(); };
    snd.onChange(sync); setInterval(sync, 1000);
    addEventListener("pointerdown", () => snd.unlock(), true); addEventListener("keydown", () => snd.unlock(), true);
} else $("openShow").onclick = () => { if (!window.open("gamehost.html?show" + (q.has("emu") ? "&emu" : ""), "anchor-games-show")) $("status").textContent = "Your browser blocked the new window. Allow pop-ups for this site."; };

const user = await store.ready();
if (!user) location.replace("login.html");
else {
    const plan = await myAccountPlan(await waitForUser());
    const chip = $("plan"); chip.textContent = plan.nm; chip.hidden = SHOW;
    const data = plan.k === "full" ? store : gameStore(store, SHOW);
    mountLive({ S, header, store: () => data, rosters: () => ({}), redraw: () => render(), mode: () => (SHOW ? "board" : "remote"), signedIn: () => true,
        weeks: () => [], periods: () => [], today: () => "", can: (what) => planCan(plan, what), cap: plan.cap, keep: plan.k === "full" ? 1500 : plan.results, rtOnly: plan.k !== "full" });
    $("status").textContent = "Live"; $("status").dataset.state = "ok";
    fit(); render();
    setInterval(() => { tickLive(); if (SHOW) { const g = liveSound(); snd.gameSong(g.song); snd.gamePhase(g.phase); g.cues.forEach((c) => snd.cue(c)); } }, 250);
}
