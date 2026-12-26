/* ==========================================
   Anchor Board — Harbor Hoops on a student's Chromebook (Dec 26 2026). Eddie: "similar to almost 2K ... the movement of when you go to my park and walk around and like play in a game",
   "This is just building onto the basketball games we have right now in anchor park", "You can make the basketball court regulation and in a stadium".
   They walk out of the tunnel into the stadium as their own character, shoot around, and step onto a spot to play: one on one, two on two, three on three, or the three point contest.
   The math is where basketball stops anyway: before each play, and at each rack. Right: your ball and more heat, and three right in a row sets you on fire. A miss shows the answer, the other
   side starts with the ball, and nothing is taken away; they may answer the next one to win the ball instead.

   The game: js/hoopsCore.js. The picture: js/hoopsScene.js, or js/hoopsSoft.js where there is no graphics chip to use (js/hoopsFlat.js if even its pictures can't be had). What is kept: js/hoopsRules.js. The question screen, the few saves and the rest: js/soloGame.js, as in every other game here.
   mountHoops(U, m) -> { el, state(), view(m), stop() }     U and m: js/soloPage.js
========================================== */
import * as R from "./hoopsRules.js?v=1";
import { makeGame } from "./hoopsCore.js?v=3";
import { makeSound } from "./hoopsSound.js?v=1";
import { COURT, WALLS } from "./hoopsCourt.js?v=2";
import { openFlat } from "./hoopsFlat.js?v=3";
import { soloGame, lineIcon } from "./soloGame.js?v=8";
import * as Buddy from "./buddy.js?v=2";
import { calm } from "./playKit.js?v=4";

const HOME = "#B3263A", AWAY = "#1D4FB8", clamp = (v, a, b) => Math.min(b, Math.max(a, v)), first = (s) => String(s || "You").split(" ")[0];
const IC = {
    ball: '<circle cx="12" cy="12" r="8.6"/><path d="M12 3.4v17.2M3.4 12h17.2M6 5.8c3 3.4 3 9 0 12.4M18 5.8c-3 3.4-3 9 0 12.4"/>', move: '<path d="M4 8h9.5a3.5 3.5 0 0 1 0 7H11M7 4.8 3.8 8 7 11.2M13.8 11.8 10.6 15l3.2 3.2"/>', spin: '<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.8 3.8v4.4h-4.4"/>', pass: '<path d="M4 12h14M13 6.5 18.5 12 13 17.5"/>', hand: '<path d="M7 12V6.5a1.5 1.5 0 0 1 3 0V11V4.8a1.5 1.5 0 0 1 3 0V11V6a1.5 1.5 0 0 1 3 0v6.5V9.5a1.5 1.5 0 0 1 3 0V14a6.5 6.5 0 0 1-6.5 6.5c-3 0-4.4-1.4-6-4.2L4.6 13a1.5 1.5 0 0 1 2.4-1.6"/>', jump: '<path d="M12 19V5.5M6 11.5l6-6 6 6"/>',
    door: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9"/>', list: '<path d="M5 7h14M5 12h14M5 17h14"/>', sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11"/>', mute: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>', flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.1 0-3 2-4.7 3.4-6.6.9-1.2 1.4-2.7 1.2-4.8 3.2 1.3 5.2 4 5.3 7 .7-.5 1.1-1.2 1.3-2.1 1.2 1.700 1.800 3.900 1.800 6.200C18.500 18.300 15.900 21 12 21z"/>', keys: '<rect x="3.500" y="6.500" width="17" height="11" rx="2"/><path d="M7 10h.01M10.500 10h.01M14 10h.01M17 10h.01M8 14h8"/>',
};
const icon = (k) => lineIcon(IC[k], "hpic");
const PIC = "ab-hoops-picture";
export const WAYS = [
    { k: "one", t: "1 on 1", d: "Half court, first to 11", at: [0, 190], c: "#F2B33D" }, { k: "racks", t: "3-point contest", d: "Five racks, 25 balls", at: [-330, 330], c: "#7FAEDD" },
    { k: "two", t: "2 on 2", d: "Half court, first to 15", at: [330, 330], c: "#1C9C9C" }, { k: "full", t: "3 on 3", d: "Full court, first to 15", at: [0, 560], c: "#E2584C" },
];

/** Can this browser draw it? "chip": yes. "soft": only by working it out without the graphics chip, slowly. "": no 3D at all. Asked of the browser itself each time: js/char3d.js can() also says no for three days
    after a character once ran slowly somewhere else, and Eddie's laptop was turned away at the arena's door for it or for its graphics setting (Dec 26 2026). A game someone chose to open tries. */
const SOFT = /swiftshader|llvmpipe|software|basic render/i, FIX = "To fix it, open the browser's settings, find System, turn on graphics acceleration, and restart the browser.";
export function chip(make = () => document.createElement("canvas").getContext("webgl2")) {
    try { const g = make(); if (!g) return ""; const i = g.getExtension("WEBGL_debug_renderer_info"), who = String(g.getParameter(i ? i.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ""), x = g.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); return SOFT.test(who) ? "soft" : "chip"; } catch (e) { return ""; }
}
export function mountHoops(U, m0) {
    const { el, btn } = U, root = el("div", "wickg hoopg"), over = el("div", "hpover"), bar = el("div", "wkbar hpbar"), bug = el("div", "wkglass hpbug"), left = el("div", "wkglass hpheat"), side = el("div", "wkglass wkside"), hint = el("div", "wkhint hphint"), call = el("div", "hpcall"), meter = el("canvas", "hpmeter"), pad = el("div", "hppad"), menu = el("section", "wkglass hpmenu"), tags = el("div", "hptags"), askB = el("div", "hpask");
    let S = null, game = null, G = null, dead = false, raf = 0, last = 0, way = "walk", hype = 0.3, view = { cam: "walk", yaw: Math.PI, pitch: 0.17 }, I = {}, keys = new Set(), once = {}, stick = null, rival = 0, pend = null, touch = matchMedia("(pointer: coarse)").matches, near = null, contest = null, hintT = 0, tut = +U.store.get("hoopstut") || 0, lastRight = null, ended = null, dragId = null, over3 = 0, cv = null, ribbon = ["HARBOR HOOPS", "#7FAEDD"], drawn = 0;
    const m = () => G.m, st = () => G.S, sound = makeSound(() => U.store.get("mute") !== "1" && !(U.ST.room && U.ST.room.snd === false)), quiet = calm(), look = () => U.myLook(m()) || Buddy.seedLook("you"), me = () => game && game.me, race = !!U.race;
    cv = canvas(); hint.setAttribute("role", "status"); call.setAttribute("aria-live", "polite"); meter.width = 220; meter.height = 220; menu.hidden = true; askB.hidden = true; hint.hidden = true; tags.setAttribute("aria-hidden", "true");
    root.append(cv, tags, meter, over, bar, call, hint, pad, askB, menu);

    G = soloGame(U, m0, {
        key: "hoops", rules: R, root, words: { loading: "Opening the arena…", back: () => (lastRight === false ? "Play on, their ball" : "Back to the court"), backTip: "Back to the court", right: () => "Right!", streak: (n) => n + " in a row", lost: "Keep playing. Your game is safe on this Chromebook.", over: "Time!", overSub: "Adding up everyone's points…" },
        flush() {}, reset() { toWalk(); }, opened() { keys.clear(); if (game && game.me) game.me.held = false; paint(); }, closed() { last = 0; paint(); try { cv.focus({ preventScroll: true }); } catch (e) { /* ok */ } resume(); },
        answered(r) { lastRight = !!r.ok; if (r.ok) { sound.play("cheer", 0.5); setTimeout(() => { if (G.asking) G.close(); }, 0); } }, finish() { sound.play("horn"); }, paint, heard() {},
    }); root.append(G.cover);

    /* ---------- the parts of the screen ---------- */
    const nmA = el("span", "hpn a"), nmB = el("span", "hpn b"), scA = el("b", "a", "0"), scB = el("b", "b", "0"), info = el("i", "hpinfo", ""); bug.append(nmA, scA, info, scB, nmB); bug.setAttribute("role", "img"); const fl = [0, 1, 2].map(() => { const x = icon("flame"); left.append(x); return x; }), heatT = el("span", null, ""); left.append(heatT); left.setAttribute("role", "img");
    const play = btn("hpplay", null, () => { menu.hidden ? openMenu() : closeMenu(); }); play.append(icon("list"), el("span", null, "Play")); const snd = btn("wksnd", null, () => { U.store.set("mute", U.store.get("mute") === "1" ? "" : "1"); mute(); }), out = btn("wksnd", null, () => (way === "walk" || race ? U.leave() : toWalk(true))); out.append(icon("door")); const mute = () => { const on = U.store.get("mute") !== "1"; snd.replaceChildren(icon(on ? "sound" : "mute")); snd.setAttribute("aria-label", on ? "Sound is on. Tap to mute." : "Sound is off. Tap to turn it on."); if (on) sound.play("tap"); }; mute(); side.append(play, snd, out); bar.append(left, bug, side);
    const PADS = [["shoot", "ball", "Shoot"], ["move", "move", "Crossover"], ["spin", "spin", "Spin"], ["pass", "pass", "Pass"]], pads = {}; const stickEl = el("div", "hpstick"), knob = el("i"); stickEl.append(knob); pad.append(stickEl); const cl = el("div", "hpbtns"); PADS.forEach(([k, ic, t]) => { const b = el("button", "hpb " + k); b.type = "button"; b.append(icon(ic), el("span", null, t)); b.setAttribute("aria-label", t); const dn = (e) => { e.preventDefault(); touch = true; if (k === "shoot") I.shoot = true; else once[k] = true; b.classList.add("dn"); }, up = () => { if (k === "shoot") I.shoot = false; b.classList.remove("dn"); }; b.addEventListener("pointerdown", (e) => { try { b.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } dn(e); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => b.addEventListener(n, up)); pads[k] = b; cl.append(b); }); pad.append(cl);
    stickEl.addEventListener("pointerdown", (e) => { e.preventDefault(); touch = true; const r = stickEl.getBoundingClientRect(); stick = { id: e.pointerId, x0: r.left + r.width / 2, y0: r.top + r.height / 2, x: 0, y: 0 }; stickEl.setPointerCapture(e.pointerId); tilt(e); }); const tilt = (e) => { if (!stick || e.pointerId !== stick.id) return; const x = (e.clientX - stick.x0) / 52, y = (e.clientY - stick.y0) / 52, L = Math.hypot(x, y), k = L > 1 ? 1 / L : 1; stick.x = x * k; stick.y = y * k; knob.style.transform = "translate(" + stick.x * 40 + "px," + stick.y * 40 + "px)"; }; stickEl.addEventListener("pointermove", tilt); ["pointerup", "pointercancel"].forEach((n) => stickEl.addEventListener(n, () => { stick = null; knob.style.transform = ""; }));
    /* the keyboard */
    const MAP = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ShiftLeft: "run", ShiftRight: "run", Space: "shoot" }, TAPS = { KeyE: "move", KeyJ: "move", KeyQ: "spin", KeyK: "spin", KeyF: "pass", KeyL: "pass", Enter: "go" };
    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || ""), busy = () => G.asking || G.over || !menu.hidden || !askB.hidden;
    const down = (e) => { if (dead || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === "Escape" && !G.asking) { if (!menu.hidden) { e.preventDefault(); closeMenu(); return; } if (way !== "walk") { e.preventDefault(); toWalk(true); return; } } if (busy()) return; const k = MAP[e.code], t = TAPS[e.code]; if (!k && !t) return; if (e.target && e.target.tagName === "BUTTON" && (e.code === "Space" || e.code === "Enter")) return; e.preventDefault(); touch = false; if (k) keys.add(k); else if (!e.repeat) once[t] = true; }, up = (e) => { const k = MAP[e.code]; if (k) keys.delete(k); }, blur = () => keys.clear(); document.addEventListener("keydown", down); document.addEventListener("keyup", up); window.addEventListener("blur", blur);
    /* looking around: drag, only while walking */
    /** A canvas is good for one picture maker: one whose graphics were taken away never gets them back, so each starts on its own. */
    function canvas() {
        const cv = el("canvas", "hpcv"); cv.tabIndex = 0; cv.setAttribute("role", "application"); cv.setAttribute("aria-label", "The court. Arrow keys or W A S D move, Shift runs, Space shoots: hold it and let go at the top. E crosses over or steals, Q spins, F passes.");
        cv.addEventListener("pointerdown", (e) => { cv.focus({ preventScroll: true }); if (view.cam === "walk") { dragId = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } } }); cv.addEventListener("pointermove", (e) => { if (!dragId || dragId.id !== e.pointerId) return; view.yaw -= (e.clientX - dragId.x) * 0.006; view.pitch = clamp((view.pitch || 0) + (e.clientY - dragId.y) * 0.004, -0.05, 0.7); dragId.x = e.clientX; dragId.y = e.clientY; view.free = 2.5; }); ["pointerup", "pointercancel"].forEach((n) => cv.addEventListener(n, () => { dragId = null; }));
        return cv;
    }

    /* ---------- words ---------- */
    const led = (t, c) => { ribbon = [t, c]; if (S) S.arena.ribbon(t, c); };
    const tell = (t, secs = 6) => { hint.textContent = t; hint.hidden = !t; hintT = secs; };
    function shout(t, sub = "", cls = "") { call.className = "hpcall " + cls; call.replaceChildren(el("b", null, t)); if (sub) call.append(el("span", null, sub)); void call.offsetWidth; call.classList.add("in"); clearTimeout(shout.t); shout.t = setTimeout(() => call.classList.remove("in"), 1250); }
    const KEYS = { shoot: () => (touch ? "Hold Shoot and let go at the top" : "Hold Space and let go at the top"), move: () => (touch ? "Crossover" : "E"), run: () => (touch ? "Push the stick all the way to run" : "Hold Shift to run") };

    /* ---------- walking around the stadium ---------- */
    function cast(g) { game = g; S.cast(g); S.cut(); }
    const suit = (lk, team) => Buddy.stringify(Object.assign(Buddy.parse(lk), { t: 3, b: 1, u: team ? 0 : 3, v: team ? 0 : 3, x: 0 })), kidLook = (n, team) => { const l = Buddy.seedLook("hoops " + n); return team == null ? l : suit(l, team); };   // team 0 in red, 1 in navy
    function toWalk(from) {
        ended = null; pend = null; contest = null; way = "walk"; if (!S) return; view = { cam: "walk", yaw: from ? Math.PI : Math.PI + 0.16, pitch: from ? 0.17 : 0.12 }; const g = lobby(from), p = g.players; cast(g); if (from) g.handBall(p[0]); hype = 0.25;
        led("HARBOR HOOPS", "#7FAEDD"); board(); tell(from ? "Walk to a spot to play again, or just shoot around." : touch ? "Walk out with the stick. Drag to look around." : "Walk out with the arrow keys or W A S D. Drag to look around.", 7); menu.hidden = true; askB.hidden = true; paint();
    }
    /** Everyone on the floor, shooting around. from: back from a game, not in through the tunnel. */
    function lobby(from) {
        const g = makeGame({ mode: "walk", seed: (Date.now() & 0xffff) + 1, walls: WALLS, teams: [[{ nm: first(m().nm), lk: look() }, ...["Skipper", "Mako"].map((n) => ({ nm: n, lk: kidLook(n), skill: 0.5 }))], [{ nm: "Coral", lk: kidLook("Coral"), skill: 0.5 }, { nm: "Dune", lk: kidLook("Dune"), skill: 0.5 }]] }), p = g.players; p[0].x = from ? 0 : -78; p[0].z = from ? 60 : 1290; p[0].face = Math.PI; [[-520, 330, 90], [520, 520, 90], [-150, -640, 150], [210, -560, 150]].forEach(([x, z, r], i) => { const q = p[i + 1]; q.home = [x, z, r]; q.x = x; q.z = z; }); return g;
    }
    function openMenu() { menu.replaceChildren(el("h2", null, "Pick a game")); const row = el("div", "hpways"); WAYS.forEach((w) => { const b = btn("hpway", null, () => { closeMenu(); begin(w.k); }); b.style.setProperty("--c", w.c); b.append(el("b", null, w.t), el("span", null, w.d)); row.append(b); }); const lad = el("p", "hplad"), n = Math.min(st().lv, R.RIVALS.length - 1); lad.append("Next rival: ", el("b", null, R.RIVALS[n].nm), ". " + R.RIVALS[n].say); const how = el("ul", "hphow"); (touch ? ["Stick: move. Push it all the way to run", "Shoot: hold, then let go at the top of your jump", "Crossover and Spin get you past them", "On defense: Steal, Jump"] : ["W A S D or arrows: move. Shift: run", "Space: hold, then let go at the top of your jump", "E: crossover, or steal. Q: spin. F: pass", "On defense, Space jumps"]).forEach((t) => how.append(el("li", null, t))); menu.append(row, lad, how, ...pictureRow(), btn("pbtn ghost", "Close", closeMenu)); menu.hidden = false; keys.clear(); try { row.firstChild.focus({ preventScroll: true }); } catch (e) { /* ok */ } }
    function closeMenu() { menu.hidden = true; try { cv.focus({ preventScroll: true }); } catch (e) { /* ok */ } }

    /* ---------- a game ---------- */
    function begin(k) {
        if (!S || G.over) return; way = k; ended = null; rival = Math.min(st().lv, R.RIVALS.length - 1); near = null; const riv = R.RIVALS[rival], you = { nm: first(m().nm), lk: suit(look(), 0), no: 1, skill: 0.6 }; tell(""); tags.replaceChildren(); sound.play("whistle");
        if (k === "racks") { const g = makeGame({ mode: "racks", seed: Date.now() & 0xffff, walls: WALLS, teams: [[you], []] }); contest = { i: 0, in: 0 }; view = { cam: "racks" }; g.rack(0, false); cast(g); g.state = "check"; led("THREE POINT CONTEST", "#F2B33D"); board(); ask("Rack 1 of 5"); return; }
        const n = { one: 1, two: 2, full: 3 }[k], g = makeGame({ mode: k, seed: Date.now() & 0xffff, walls: WALLS, teams: [[you, ...R.MATES.slice(0, n - 1).map((x, i) => ({ nm: x, no: [12, 5][i], lk: kidLook(x, 0), skill: 0.6 }))], [{ nm: riv.nm, no: [3, 8, 21, 10, 33, 99][rival], lk: kidLook(riv.nm, 1), skill: riv.skill }, ...["Coral", "Dune"].slice(0, n - 1).map((x, i) => ({ nm: x, no: [24, 6][i], lk: kidLook(x, 1), skill: Math.max(0.25, riv.skill - 0.1) }))]] });
        view = { cam: "play" }; g.check(0); g.take(); g.state = "check"; cast(g); led(first(m().nm).toUpperCase().slice(0, 12) + "  VS  " + riv.nm.toUpperCase(), "#F2B33D"); board(); shout(k === "full" ? "3 on 3" : k === "two" ? "2 on 2" : "You vs " + riv.nm, riv.say); ask("Answer for the first ball");
    }
    /** The game stops for a question: a card with one button, then the whole-screen question with the whiteboard. */
    function ask(t) { pend = { t }; setTimeout(() => { if (dead || !pend || way === "walk" || G.over) return; askB.replaceChildren(el("b", null, t), el("span", null, "Right: your ball, and more heat"), (() => { const b = btn("pbtn go", "Check ball", () => { askB.hidden = true; lastRight = null; G.open(); }); setTimeout(() => { try { b.focus({ preventScroll: true }); } catch (e) { /* ok */ } }, 40); return b; })()); askB.hidden = false; tell("", 0); keys.clear(); paint(); }, game && game.t < 0.5 ? 900 : 350); }
    function resume() {   // the question is done
        if (!pend || !game || way === "walk") return; const ok = lastRight, first_ = lastRight == null; if (first_) { askB.hidden = false; return; } pend = null; askB.hidden = true;
        if (way === "racks") { game.rack(contest.i, ok); if (ok) { game.heat(0, 1); shout("Gold rack", "Every ball counts double", "gold"); } else tell(KEYS.shoot(), 5); return; }
        if (ok) { const f = game.fire[0]; game.heat(0, 1); game.check(0); if (game.fire[0] > f) flames(); else shout("Your ball", game.heatOf[0] === 2 ? "One more right answer and you're on fire" : "", ""); } else { game.check(1); shout("Their ball", "Play defense", ""); }
        if (tut < 3) { tell(ok ? KEYS.shoot() + ". " + KEYS.run() + "." : (touch ? "Stay in front of them. Steal or Jump." : "Stay in front of them. E steals, Space jumps."), 7); tut++; U.store.set("hoopstut", String(tut)); }
    }
    function flames() { shout("On fire!", "Three right in a row", "fire"); sound.play("fire"); S.hit(0.7); led("ON FIRE", "#FF8A3C"); hype = 1; }
    function finish(won) { const mine = game.players[0], g = game; sound.play("horn"); hype = 1; if (won) { G.happen(["w", way, rival]); g.players.filter((p) => p.team === 0).forEach((p, i) => g.act(p, "cheer", { n: i })); } G.save(); ended = won; setTimeout(() => { if (dead || game !== g) return; endCard(won ? "You win!" : "Good game", g.score[0] + " to " + g.score[1], [["Baskets", String(mine.made)], ["Points", String(mine.pts)], ["Answers in a row", String(st().st)]], won && rival < R.RIVALS.length - 1 ? "Next up: " + R.RIVALS[rival + 1].nm : ""); }, 1500); }
    function endCard(t, sub, rows, note) { const dl = el("dl"); rows.forEach(([a, b]) => { const d = el("div"); d.append(el("dt", null, a), el("dd", null, b)); dl.append(d); }); const k = way; askB.replaceChildren(el("b", null, t), el("span", "big", sub), dl, ...(note ? [el("span", null, note)] : []), (() => { const r = el("div", "hprow"); r.append(btn("pbtn go", "Play again", () => begin(k)), btn("pbtn ghost", "Back to the floor", () => toWalk(true))); return r; })()); askB.hidden = false; tell("", 0); keys.clear(); paint(); }

    /* ---------- what happened on the court ---------- */
    const spot = (s) => S.arena.net(s, "rim");
    function heard(e) {
        const g = game, mine = (p) => p === g.me; if (e.k === "dribble") sound.play("dribble", mine(e.p) ? 0.9 : 0.5); else if (e.k === "bounce") sound.play("bounce", e.hard); else if (e.k === "rim") { sound.play("rim", e.hard); spot(e.s); } else if (e.k === "glass") sound.play("glass", e.hard); else if (e.k === "net") { if (e.k !== "dunk") S.arena.net(e.s, "swish"); sound.play("net", e.clean ? 1 : 0.6); }
        else if (e.k === "dunk") { S.arena.net(e.s, "hang"); sound.play("dunk"); S.hit(1); hype = 1; } else if (e.k === "green" && mine(e.p)) { sound.play("green"); } else if (e.k === "move") { sound.play("squeak"); } else if (e.k === "poke") { sound.play("swipe"); if (mine(e.p)) shout("Steal!"); hype = Math.max(hype, 0.7); } else if (e.k === "steal" && mine(e.p)) shout("Steal!"); else if (e.k === "block") { sound.play("block"); shout(mine(e.p) ? "Blocked!" : e.p.team === 0 ? "Blocked!" : "Blocked by " + e.p.nm, "", e.p.team ? "bad" : ""); hype = 0.85; S.hit(0.5); } else if (e.k === "pass") sound.play("pass");
        else if (e.k === "ankles") { sound.play("ooh"); hype = Math.max(hype, 0.8); if (mine(e.p)) shout(e.fall ? "Broke the ankles!" : "Shook them!", "", "gold"); } else if (e.k === "clearit" && mine(e.p)) tell("Take it back past the three point line first.", 3.5); else if (e.k === "miss") { hype = Math.max(0.2, hype - 0.15); if (mine(e.p) && way !== "racks") sound.play("ooh"); } else if (e.k === "fire" && e.team === 1) shout("They're heating up", "", "bad");
        else if (e.k === "score") { const you = mine(e.p); hype = clamp(hype + (you ? 0.45 : 0.25), 0, 1); sound.play("cheer", you ? 1 : 0.45); if (way === "walk") return; if (you) { G.happen(["b", clamp(e.n, 1, 3)]); if (race) G.saveSoon(); } board(); bump(e.team); if (way === "racks") { shout(e.n === 2 ? "+2" : "+1", e.green ? "Perfect" : "", e.green ? "green" : ""); return; } shout(e.kind === "dunk" ? "Slam dunk!" : e.three ? (you ? "Three!" : e.p.nm + " for three") : you ? (e.green ? "Perfect release" : "Bucket!") : e.p.nm + " scores", e.green && you && e.three ? "Perfect release" : "", e.team ? "bad" : e.green ? "green" : ""); if (g.fire[0] === 0) led("HARBOR HOOPS", "#7FAEDD"); }
        else if (e.k === "next") { if (g.state !== "over") ask(g.score[0] === g.score[1] ? "All tied up" : "Answer for the ball"); } else if (e.k === "over") { S.arena.board(g.side(e.team), true); finish(e.team === 0); } else if (e.k === "rackdone") { g.state = "check"; contest.in += e.in; contest.i++; if (contest.i < 5) ask("Rack " + (contest.i + 1) + " of 5"); else { const n = g.score[0], b = st().best; G.happen(["c", clamp(n, 0, 50)]); G.save(); sound.play("horn"); endCard(n > b ? "New best!" : "Contest over", n + (n === 1 ? " point" : " points"), [["Made", contest.in + " of 25"], ["Best", String(Math.max(n, b))]], ""); } }
    }
    const bump = (t) => { const e = t ? scB : scA; e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); };
    /** The big screen over center court, and the ones at the ends. */
    function board() {
        if (!S || !game) return; const g = game; S.arena.screen((c, w, h) => { const F = '"Bricolage Grotesque", system-ui, sans-serif', q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#0E2F7A"); q.addColorStop(1, "#071536"); c.fillStyle = q; c.fillRect(0, 0, w, h); c.textAlign = "center"; c.textBaseline = "middle"; const T = (t, x, y, z, col, most = w * 0.42) => { c.font = "800 " + z + "px " + F; while (c.measureText(t).width > most && z > 14) { z -= 4; c.font = "800 " + z + "px " + F; } c.fillStyle = col; c.fillText(t, x, y); };
            if (way === "walk") { T("HARBOR", w / 2, h * 0.36, h * 0.3, "#F6F9FD", w * 0.9); T("HOOPS", w / 2, h * 0.68, h * 0.3, "#F2B33D", w * 0.9); return; } if (way === "racks") { T("3-POINT CONTEST", w / 2, h * 0.2, h * 0.13, "#7FAEDD", w * 0.9); T(String(g.score[0]), w / 2, h * 0.58, h * 0.5, "#F6F9FD"); return; }
            c.fillStyle = HOME; c.fillRect(0, h * 0.06, w * 0.48, h * 0.2); c.fillStyle = AWAY; c.fillRect(w * 0.52, h * 0.06, w * 0.48, h * 0.2); T(g.players[0].nm.toUpperCase(), w * 0.24, h * 0.17, h * 0.13, "#fff"); T(g.players.find((p) => p.team === 1).nm.toUpperCase(), w * 0.76, h * 0.17, h * 0.13, "#fff"); T(String(g.score[0]), w * 0.25, h * 0.6, h * 0.52, "#F6F9FD"); T(String(g.score[1]), w * 0.75, h * 0.6, h * 0.52, "#F6F9FD"); T("TO " + g.to, w / 2, h * 0.92, h * 0.1, "#F2B33D"); });
    }
    function paint() {
        if (dead) return; const g = game, playing = way !== "walk"; bug.hidden = !playing || !g; left.hidden = !playing; play.hidden = !S || (race && playing) || G.asking; if (playing && g) { const o_ = g.players.find((p) => p.team === 1); nmA.textContent = g.players[0].nm; nmB.textContent = o_ ? o_.nm : ""; scA.textContent = g.score[0]; scB.textContent = o_ ? g.score[1] : ""; nmB.hidden = scB.hidden = !o_; info.textContent = way === "racks" ? "Rack " + Math.min(5, (contest ? contest.i : 0) + 1) + " of 5" : race ? G.clockText() : "to " + g.to; bug.setAttribute("aria-label", nmA.textContent + " " + g.score[0] + (o_ ? ", " + o_.nm + " " + g.score[1] : "")); const hot = g.fire[0] > 0, n = hot ? 3 : g.heatOf[0]; fl.forEach((f, i) => f.classList.toggle("on", i < n)); left.classList.toggle("hot", hot); heatT.textContent = hot ? "On fire" : "Heat"; left.setAttribute("aria-label", hot ? "On fire" : n + " of 3 heat"); }
        out.setAttribute("aria-label", playing && !race ? "Back to the floor" : "Leave"); out.title = playing && !race ? "Back to the floor" : "Leave"; root.classList.toggle("touch", touch); pad.hidden = !touch || busy();
    }

    /* ---------- the shot meter: an arc beside the shooter that fills to the top of the jump ---------- */
    const mc = meter.getContext("2d"); function drawMeter() {
        const M_ = game && game.meter, p = me(); if (!M_ || !p || !M_.show || M_.old > 0.75) { meter.style.opacity = 0; return; } const vx = view.cam === "walk" ? view.yaw : S.dir, a_ = way === "racks" ? p.face : vx, [x, y] = S.project([p.x + Math.cos(a_) * 30, 74 + p.y + Math.max(0, (p.pose ? p.pose[1] : 60) - 60), p.z - Math.sin(a_) * 30]); meter.style.opacity = 1; meter.style.transform = "translate(" + Math.round(x - 92) + "px," + Math.round(y - 55) + "px)"; const c = mc, a0 = Math.PI * 0.72, a1 = Math.PI * 1.36, len = a1 - a0, full = M_.best + 0.22, A = (t) => a0 + len * clamp(t / full, 0, 1), L = M_.let; c.clearRect(0, 0, 220, 220); c.lineCap = "round"; const arc = (f, t, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(130, 110, 96, f, t); c.stroke(); };
        arc(a0, a1, 22, "rgba(5,14,40,.72)"); arc(a0, a1, 14, "rgba(255,255,255,.22)"); const g0 = A(M_.best - M_.win), g1 = A(M_.best + M_.win); arc(g0, g1, 14, L && L.green ? "#5BE38A" : "rgba(91,227,138,.75)"); const at = M_.set != null ? M_.set : M_.t; arc(a0, A(at), 9, L ? (L.green ? "#5BE38A" : Math.abs(L.err) < 0.08 ? "#F2B33D" : "#FF7A62") : "#fff"); if (L && !L.green && !L.blocked) { c.fillStyle = "#fff"; c.font = '700 22px "Instrument Sans", sans-serif'; c.textAlign = "left"; c.fillText(L.press > 0.6 ? "Guarded" : L.early ? "Early" : "Late", 60, 30); }
    }
    /** The spots on the floor, and the names over the other players. */
    function drawTags() {
        const p = me(); if (way !== "walk" || !p) { if (tags.childElementCount && way === "walk") tags.replaceChildren(); return; } let best = null, bd = 78; WAYS.forEach((w) => { let e = w.e; if (!e || e.parentNode !== tags) { e = w.e = btn("hpspot", null, () => begin(w.k)); e.style.setProperty("--c", w.c); e.append(el("b", null, w.t), el("span", null, w.d)); e.tabIndex = -1; tags.append(e); } const d = Math.hypot(p.x - w.at[0], p.z - w.at[1]), [x, y, ok] = S.project([w.at[0], 128, w.at[1]]), k = clamp(1.15 - d / 1500, 0.6, 1); e.hidden = !ok || p.z > 1040; e.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px) translate(-50%,-100%) scale(" + k.toFixed(2) + ")"; if (d < bd) { bd = d; best = w; } }); if (best !== near) { near = best; WAYS.forEach((w) => w.e && w.e.classList.toggle("near", w === near)); if (near) tell(touch ? "Tap " + near.t + " to play." : "Press Enter to play " + near.t + ".", 20); else tell("", 0); }
    }

    /* ---------- the loop ---------- */
    function read(dt) {
        const o = { x: 0, z: 0, run: false, shoot: false }; if (busy() || G.paused()) { once = {}; return o; } let x = (keys.has("r") ? 1 : 0) - (keys.has("l") ? 1 : 0), y = (keys.has("u") ? 1 : 0) - (keys.has("d") ? 1 : 0); if (stick) { x = stick.x; y = -stick.y; o.run = Math.hypot(x, y) > 0.93; } else { const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } o.run = keys.has("run"); }
        const a = view.cam === "walk" ? view.yaw : S.dir, s = Math.sin(a), c = Math.cos(a); o.x = s * y - c * x; o.z = c * y + s * x; if (view.cam === "walk") { view.free = Math.max(0, (view.free || 0) - dt); if (!dragId && !view.free && Math.abs(x) > 0.1) view.yaw -= x * dt * 1.5 * (y < -0.1 ? 0.4 : 1); if (!stick && way === "walk" && !o.run) { o.x *= 0.98; o.z *= 0.98; } }
        o.shoot = keys.has("shoot") || !!I.shoot; o.cross = o.steal = !!once.move; o.spin = !!once.spin; o.pass = !!once.pass; if (once.go && near && way === "walk") { const k = near.k; once = {}; begin(k); return { x: 0, z: 0 }; } once = {}; return o;
    }
    /** One moment of play: what is pressed, the game, and what it said happened. */
    function step(dt) {
        const run = !G.asking && !G.paused() && !G.over; if (run) { const o = read(dt); game.step(dt, o); for (const e of game.take()) heard(e); const p = me(); if (way === "walk" && p) { if (p.z < 760 && !game.ball.on) { game.handBall(p); tell(touch ? "Shoot around, or walk to a spot to play." : "Space shoots: hold it, let go at the top. Walk to a spot to play.", 8); } if (!p.ball && !game.ball.by && game.ball.home > 6) game.ball.home = 0; } } return run;
    }
    function show(dt, run) { hype = Math.max(way === "walk" ? 0.22 : 0.3, hype - dt * 0.12); view.hype = hype; sound.crowd(hype); if (S.draw(game, run ? dt : 0.0001, view)) { const t = performance.now(); if (drawn) S.keep(t - drawn); drawn = t; } drawMeter(); drawTags(); const p = me(); if (p && touch) { pads.shoot.lastChild.textContent = p.ball || way === "walk" ? "Shoot" : "Jump"; pads.move.lastChild.textContent = p.ball ? "Crossover" : "Steal"; pads.spin.hidden = !p.ball || way === "racks"; pads.move.hidden = way === "racks" || (way === "walk" && !p.ball); pads.shoot.hidden = way === "walk" && !p.ball && !game.ball.on; pads.pass.hidden = !p.ball || (way !== "two" && way !== "full"); stickEl.hidden = way === "racks"; } }
    function loop(t) {
        raf = 0; if (dead) return; raf = requestAnimationFrame(loop); if (root.bench.hold) return; if (document.hidden) { last = drawn = 0; if (S) S.idle(); return; } const ms = last ? t - last : 16; last = t; const dt = Math.min(0.05, ms / 1000); if (!S || !game || held) return;
        const run = step(dt); show(dt, run); if (hintT > 0) { hintT -= dt; if (hintT <= 0 && !near) hint.hidden = true; } over3 += dt; if (over3 > 0.25) { over3 = 0; paint(); }
    }
    function fit() { if (dead || !S) return; const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; root.classList.toggle("slim", w < 760 && h > w * 0.9); root.classList.toggle("low", h < 560); S.size(w, h); }
    const ro = new ResizeObserver(fit);

    /* ---------- the picture: the full stadium, or the light view. A game never waits for one: if the browser takes the stadium's graphics away, the light view has the next picture and the play goes on. It
       stays for that visit: a browser that loses its graphics twice in a few minutes turns 3D off for the whole site for a while. Later visits try the plainest stadium, and one that stops too means the light view
       for a few days. A pick in the menu wins. Only the pick or what happened is kept, on this device. ---------- */
    const forced = () => { try { return localStorage.getItem("anchor-3d") === "force"; } catch (e) { return false; } };   // previews and tests, as in js/char3d.js
    let busy3d = null, held = false, soft = false, note = ""; const DAY = 864e5, SOON = 15 * 6e4, mem = { get() { try { const v = JSON.parse(localStorage.getItem(PIC)); return v && v.v === 1 && Date.now() < v.to ? v : {}; } catch (e) { return {}; } }, set(k, days) { try { if (k) localStorage.setItem(PIC, JSON.stringify({ v: 1, k, at: Date.now(), to: Date.now() + days * DAY })); else localStorage.removeItem(PIC); } catch (e) { /* private window */ } } };
    const room = () => ({ w: root.clientWidth || innerWidth, h: root.clientHeight || innerHeight });
    /** Make picture maker n the one in use, on canvas c, in the middle of whatever is going on. */
    function take(n, c) { const was = S, old = cv, had = document.activeElement === old; S = n; if (c !== old) { old.replaceWith(c); cv = c; } if (was) { n.lens.copy(was.lens); try { was.end(); } catch (e) { /* its graphics are gone already */ } } dragId = null; drawn = 0; root.classList.toggle("flat", n.kind === "flat"); fit(); if (game) { n.cast(game); board(); led(...ribbon); } if (had) cv.focus({ preventScroll: true }); if (!menu.hidden) openMenu(); }
    const plain = () => { const c = canvas(); take(openFlat(c, { calm: quiet, home: HOME, away: AWAY, ...room() }), c); };
    /** The light view: the same stadium, drawn without the graphics chip. Only when it can't open, or this computer is slow even for that, does the plain drawing stand in. */
    let going = null; const light = () => going || (going = (async () => {
        const was = S, c = canvas(); let n = null; try { const X = await import("./hoopsSoft.js?v=2"); n = await X.openSoft(c, { ...room(), calm: quiet, home: HOME, away: AWAY, slow() { if (!dead && S === n) plain(); } }); } catch (e) { console.warn("The light view didn't open:", e); } if (dead || S !== was) { if (n) n.end(); return; } if (n) take(n, c); else plain();
    })().finally(() => { going = null; held = false; }));
    /** Build the stadium off to the side. lite: the plainest one. Resolves to it once it has drawn, and throws when it can't. */
    async function build(lite) {
        const job = (busy3d = { off: false }), c = canvas(), n = navigator.hardwareConcurrency || 4, rich = n >= 8 && !touch && !lite, level = lite ? 2 : rich ? 0 : n >= 4 ? 1 : 2; let made = null, open_ = false; const rest = () => new Promise((r, no) => setTimeout(() => (job.off || dead ? no(new Error("called off")) : r()), 0)), cap = setTimeout(() => { if (!forced()) job.off = true; }, 45e3);
        try {
            const X = await import("./hoopsScene.js?v=4"); if (dead) throw new Error("closed"); made = await X.openHoops(c, { ...room(), rest, level, step: lite ? 4 : 2, best: lite ? 3 : rich ? 0 : level < 2 ? 1 : 2, sharp: window.devicePixelRatio || 1, force: forced(), calm: quiet, home: HOME, away: AWAY, lost() { if (open_ && !dead && S === made) gone("lost"); }, slow() { if (!dead && S === made) gone("slow"); } });
            await made.warm(game || lobby(false), view); if (dead || job.off) throw new Error("called off"); open_ = true; return [made, c];
        } catch (e) { if (made) made.end(); throw e; } finally { clearTimeout(cap); if (busy3d === job) busy3d = null; }
    }
    /** The stadium stopped, or this computer can't keep up with it. */
    function gone(why) { mem.set(why === "slow" || mem.get().k === "lite" ? "flat" : "lite", 3); console.warn("The stadium stopped: " + why); held = why !== "slow"; if (held) tell("One moment…", 9); light().then(() => { if (!dead) tell(why === "slow" ? "Light view now, so the game keeps up. You can change it under Play." : "Your game is safe. Keep playing.", 7); }); }
    /** They asked for the full stadium: it is built while the game goes on, and takes over when it is ready. */
    async function full() {
        const say = (t) => { note = t; if (menu.hidden) tell(t, 7); else openMenu(); }; if (busy3d || dead) return; if (!chip()) { say("This browser isn't showing 3D right now. Try again in a few minutes."); return; } const lite = soft || !!mem.get().at && mem.get().k === "lite";
        try { const [n, c] = await build(lite); if (dead) { n.end(); return; } note = ""; mem.set(lite && !soft ? "lite" : "", 3); take(n, c); } catch (e) { console.warn("The stadium didn't open:", e); if (dead) return; if (e.message === "called off") { if (!menu.hidden) openMenu(); return; } mem.set("flat", 3); say("This computer can't draw the full stadium. The light view plays the same."); }
    }
    /** The menu's one row about the picture. */
    function pictureRow() {
        const r = el("div", "hppic"), three = S.kind === "3d", b = (t, on, fn) => { const x = btn("hppick", t, fn); x.setAttribute("aria-pressed", String(on)); return x; }; r.setAttribute("role", "group"); r.setAttribute("aria-label", "Picture"); r.append(el("b", null, "Picture"), b(busy3d ? "Opening…" : "Full stadium", three, () => { if (S.kind === "3d" || busy3d) return; full(); if (busy3d) openMenu(); }), b(going ? "Opening…" : "Light view", !three, () => { if (busy3d) busy3d.off = true; mem.set("flat", 60); if (S.kind === "3d") light(); openMenu(); }));
        const out = [r]; if (note && !three) out.push(el("p", "hplad", note)); return out;
    }
    async function open() {
        root.classList.add("shut"); const has = chip(), m_ = mem.get(); soft = has === "soft"; note = has === "chip" ? "" : (soft ? "Graphics acceleration is off in this browser. " : "This browser isn't showing 3D right now. ") + FIX;
        if (has === "chip" && m_.k !== "flat" && !(m_.k === "lite" && Date.now() - m_.at < SOON)) { try { const [n, c] = await build(m_.k === "lite"); if (!dead) take(n, c); else n.end(); } catch (e) { console.warn("The arena didn't open:", e); if (!dead) mem.set(m_.k === "lite" ? "flat" : "lite", 3); } }
        if (dead) return; if (!S) await light(); if (dead) return; root.classList.remove("shut"); ro.observe(root); fit(); toWalk(false); if (race) begin("one"); G.ready(); raf = requestAnimationFrame(loop); cv.focus({ preventScroll: true });
    }
    root.bench = { peek: () => ({ game, S, way, view, G }), keys, go(ok) { lastRight = ok; resume(); }, tap(k) { once[k] = true; }, run(secs) { for (let i = 0; i < secs * 60; i++) { step(1 / 60); if (i % 12 === 11) S.follow(game, 0.2, view); } show(1 / 60, true); paint(); } };   // for the checks in tools/arena
    open();
    return { el: root, state: () => G, view(v) { G.view(v); }, stop() { if (dead) return; dead = true; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener("keydown", down); document.removeEventListener("keyup", up); window.removeEventListener("blur", blur); clearTimeout(shout.t); sound.stop(); G.stop(); if (busy3d) busy3d.off = true; if (S) S.end(); }, peek: () => ({ game, S, way, view }) };
}
void COURT;
