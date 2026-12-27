/* ==========================================
   Anchor Board — Harbor Kickoff on a student's Chromebook (Dec 26 2026). Eddie: "I want the mechanics to feel like a real video game. But the biggest thing is to make sure that it can be loaded by a student."
   It opens on a kickabout with a menu: 5 v 5, 11 v 11 or a penalty shootout. The math is where soccer stops anyway: a kickoff, a corner, half time. Right: your ball and more form, and three right in
   a row sets you on fire. A miss shows the answer, the other side has the ball, and nothing is taken away. Between those, the match plays on.
   At half time, and once more late on, the question is made from their own team's passes, shots and goals (js/statMath.js, numbers and statTime in js/kickRules.js). It takes the place of a class question, so the match stops no more often.

   The match: js/kickCore.js. The picture: js/kickScene.js, or js/kickSoft.js with no graphics chip. What is kept: js/kickRules.js. The question screen, the few saves and the rest: js/soloGame.js, as in every other game here.
   The frame, the card, the menu, the stick and the way it opens are Harbor Hoops' (js/hoopsPlay.js, css/hoops.css); css/kick.css adds only what differs.
   mountKick(U, m) -> { el, state(), view(m), stop(), peek() }     U and m: js/soloPage.js
========================================== */
import * as R from "./kickRules.js?v=2";
import { makeGame } from "./kickCore.js?v=3";
import { makeSound } from "./kickSound.js?v=1";
import { soloGame, lineIcon } from "./soloGame.js?v=10";
import * as Buddy from "./buddy.js?v=2";
import { calm } from "./playKit.js?v=4";
import * as Stat from "./statMath.js?v=1";

const first = (s) => String(s || "You").split(" ")[0], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const IC = {
    ball: '<circle cx="12" cy="12" r="8.6"/><path d="m12 8.6 3.3 2.4-1.3 3.9h-4L8.7 11zM12 8.6V3.6M15.3 11l4.7-1.6M14 14.9l2.9 4M10 14.9l-2.9 4M8.7 11 4 9.4"/>', pass: '<path d="M4 12h14M13 6.5 18.5 12 13 17.5"/>', thru: '<path d="M3 12h7M13 12h6M15 7.5 19.5 12 15 16.5M11.5 5v14"/>', lob: '<path d="M3.5 18C6 7 15 5 19 13M20 8.5 19.2 13.4 14.4 12.4"/>', skill: '<path d="M4 8h9.5a3.5 3.5 0 0 1 0 7H11M7 4.8 3.8 8 7 11.2M13.8 11.8 10.6 15l3.2 3.2"/>',
    swap: '<path d="M5 9h13l-3.5-3.5M19 15H6l3.5 3.5"/>', press: '<path d="M5 5l6 7-6 7M13 5l6 7-6 7"/>', slide: '<path d="M4 18h16M6 14l8-3 4 5M9 7.5 14 11"/><circle cx="7" cy="6" r="2"/>', stay: '<path d="M12 3.5 19 6v6c0 4.5-3 7-7 8.500-4-1.500-7-4-7-8.500V6z"/>',
    door: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9"/>', list: '<path d="M5 7h14M5 12h14M5 17h14"/>', sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11"/>', mute: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>', flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.1 0-3 2-4.7 3.4-6.6.9-1.2 1.4-2.7 1.2-4.8 3.2 1.3 5.2 4 5.3 7 .7-.5 1.1-1.2 1.3-2.1 1.2 1.7 1.8 3.9 1.8 6.2C18.5 18.3 15.9 21 12 21z"/>',
};
const icon = (k) => lineIcon(IC[k], "hpic");
export const WAYS = [
    { k: "five", t: "5 v 5", d: "Small pitch, boards, quick", c: "#46D08A", secs: 120 }, { k: "match", t: "11 v 11", d: "Full pitch, full rules", c: "#7FAEDD", secs: 180 }, { k: "pens", t: "Penalty shootout", d: "Best of five", c: "#F2B33D", secs: 60 },
];
/** The five buttons, and the input each one holds: [with the ball, without it], the keys, and the gamepad's button. */
export const PADS = [
    { k: "shoot", code: "Space", gp: [1], on: ["ball", "Shoot"], off: ["slide", "Tackle"] }, { k: "pass", code: "KeyF", gp: [0], on: ["pass", "Pass"], off: ["swap", "Switch"] }, { k: "thru", code: "KeyE", gp: [3], on: ["thru", "Through"], off: ["press", "Press"] },
    { k: "lob", code: "KeyR", gp: [2], on: ["lob", "Lob"], off: ["slide", "Slide"] }, { k: "skill", code: "KeyQ", gp: [5], on: ["skill", "Skill"], off: ["stay", "Jockey"] },
];
const WHY = { kickoff: "Kickoff", goal: "Goal! Kickoff", half: "Half time", throw: "Throw in", corner: "Corner", goalkick: "Goal kick", free: "Free kick", pen: "Penalty", break: "Water break" };
/** What the card says before a question. */
export const cardTitle = (why, due, way) => (way === "pens" ? (due ? "Their kick coming up" : "Your kick coming up") : why === "goal" ? (due ? "Goal! Kickoff" : "They scored. Kickoff") : why === "kickoff" || why === "half" || why === "break" ? WHY[why] : (WHY[why] || "Play") + " coming up");

/** An offside call in plain words: who was too far up, and when. e: the match's G.off. ask: a question comes first, so whose free kick it is isn't settled yet. */
export const offWords = (e, ask) => [e.team ? (ask ? "Offside!" : "Offside! Your free kick") : "Offside", e.p.nm + " was past " + (e.team ? "your" : "the") + " defense when " + (e.mine ? "you" : e.team ? "they" : e.by.nm) + ({ shot: " shot.", head: " headed it." }[e.kind] || " passed.")];

/** Can this browser draw it? "chip": yes. "soft": only by working it out without the graphics chip, slowly. "": no 3D at all. As in js/hoopsPlay.js: asked of the browser itself each time. */
const SOFT = /swiftshader|llvmpipe|software|basic render/i, FIX = "To fix it, open the browser's settings, find System, turn on graphics acceleration, and restart the browser.";
export function chip(make = () => document.createElement("canvas").getContext("webgl2")) {
    try { const g = make(); if (!g) return ""; const i = g.getExtension("WEBGL_debug_renderer_info"), who = String(g.getParameter(i ? i.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ""), x = g.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); return SOFT.test(who) ? "soft" : "chip"; } catch (e) { return ""; }
}
/** Which picture this device had last, when it wasn't the full stadium. */
const PIC = "ab-kick-picture";

export function mountKick(U, m0) {
    const { el, btn } = U, root = el("div", "wickg hoopg kickg"), bar = el("div", "wkbar hpbar"), bug = el("div", "wkglass hpbug"), left = el("div", "wkglass hpheat"), side = el("div", "wkglass wkside"), hint = el("div", "wkhint hphint"), call = el("div", "hpcall"), foot = el("div", "kkfoot"), offs = el("div", "kkoff"), offLine = el("i"), offTag = el("b"), who = el("b", "kkwho"), power = el("div", "kkpower"), fill = el("i"), radar = el("canvas", "kkradar"), pad = el("div", "hppad"), menu = el("section", "wkglass hpmenu"), askB = el("div", "hpask"), stop = el("section", "kkstop");
    let S = null, game = null, G = null, dead = false, held = false, raf = 0, last = 0, way = "walk", hype = 0.3, offHint = false, keys = new Set(), tapped = new Set(), stick = null, rival = 0, pend = null, asked = false, touch = matchMedia("(pointer: coarse)").matches, hintT = 0, hintWait = 0, lastRight = null, ended = null, over3 = 0, cv = null, drawn = 0, mineShot = false, myGoals = 0, endT = 0, has = null, outs = 0, outAt = 0;
    const tell_ = Stat.teller(U), view = { cam: "walk", hype: 0.3 }, st = () => G.S, sound = makeSound(() => U.store.get("mute") !== "1" && !(U.ST.room && U.ST.room.snd === false)), quiet = calm(), look = () => U.myLook(G.m) || Buddy.seedLook("you"), race = !!U.race;
    let seen = {}; try { seen = JSON.parse(U.store.get("kickhint") || "{}") || {}; } catch (e) { seen = {}; }
    cv = canvas(); hint.setAttribute("role", "status"); call.setAttribute("aria-live", "polite"); radar.width = 300; radar.height = 200; radar.setAttribute("aria-hidden", "true"); menu.hidden = true; askB.hidden = true; hint.hidden = true; stop.hidden = true; power.append(fill); power.hidden = true; foot.append(who, power, radar); foot.hidden = true; offs.append(offLine, offTag); offs.hidden = true; offs.setAttribute("aria-hidden", "true");
    root.append(cv, offs, foot, bar, hint, call, pad, askB, menu, stop);   // hint before call: a shout moves down when a hint is up (css/kick.css)

    G = soloGame(U, m0, {
        key: "kick", rules: R, root, own: Stat, words: { loading: "Opening the stadium…", back: () => (lastRight === false ? "Play on, their ball" : "Back to the pitch"), backTip: "Back to the pitch", right: () => "Right!", streak: (n) => n + " in a row", lost: "Keep playing. Your game is safe on this Chromebook.", over: "Time!", overSub: "Adding up everyone's points…" },
        flush() {}, reset() { toWalk(); }, opened() { letGo(); paint(); }, closed() { last = 0; paint(); focus(); resume(); },
        answered(r) { lastRight = !!r.ok; if (r.ok) { bank().right(); G.keep(); sound.play("cheer", 0.4); setTimeout(() => { if (G.asking) G.close(); }, 0); } }, finish() { sound.play("whistle", 3); }, paint, heard() {},
    }); root.append(G.cover);
    /** The points still on offer since the last right answer (js/kickRules.js purse), kept with the game so reopening the page doesn't fill it again. */
    const bank = () => R.purse(G.extra);
    const focus = () => { try { cv.focus({ preventScroll: true }); } catch (e) { /* ok */ } };

    /* ---------- the parts of the screen ---------- */
    const nmA = el("span", "hpn a"), nmB = el("span", "hpn b"), scA = el("b", "a", "0"), scB = el("b", "b", "0"), info = el("i", "hpinfo", ""), dotA = el("span", "kkdots"), dotB = el("span", "kkdots"), wrapA = el("span", "kkteam"), wrapB = el("span", "kkteam"); wrapA.append(nmA, dotA); wrapB.append(nmB, dotB); bug.append(wrapA, scA, info, scB, wrapB); bug.setAttribute("role", "img");
    const fl = [0, 1, 2].map(() => { const x = icon("flame"); left.append(x); return x; }), heatT = el("span", null, ""); left.append(heatT); left.setAttribute("role", "img");
    const play = btn("hpplay", null, () => { menu.hidden ? openMenu() : closeMenu(); }); play.append(icon("list"), el("span", null, "Play")); const snd = btn("wksnd", null, () => { U.store.set("mute", U.store.get("mute") === "1" ? "" : "1"); mute(); }), out = btn("wksnd", null, () => (way === "walk" || race ? U.leave() : toWalk())); out.append(icon("door")); const mute = () => { const on = U.store.get("mute") !== "1"; snd.replaceChildren(icon(on ? "sound" : "mute")); snd.setAttribute("aria-label", on ? "Sound is on. Tap to mute." : "Sound is off. Tap to turn it on."); if (on) sound.play("button"); }; mute(); side.append(play, snd, out); bar.append(left, bug, side);
    const pads = {}, stickEl = el("div", "hpstick"), knob = el("i"), cl = el("div", "hpbtns"); stickEl.append(knob); pad.append(stickEl);
    PADS.forEach((d) => { const b = el("button", "hpb " + d.k); b.type = "button"; const dn = (e) => { e.preventDefault(); touch = true; keys.add(d.k); tapped.add(d.k); b.classList.add("dn"); try { b.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } }, up = () => { keys.delete(d.k); b.classList.remove("dn"); }; b.addEventListener("pointerdown", dn); ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => b.addEventListener(n, up)); pads[d.k] = b; cl.append(b); }); pad.append(cl);
    /** A button's picture and word change with who has the ball. */
    const label = (k, ic, t) => { const b = pads[k]; if (b.dataset.t === t) return; b.dataset.t = t; b.replaceChildren(icon(ic), el("span", null, t)); b.setAttribute("aria-label", t); };
    PADS.forEach((d) => label(d.k, ...d.on));
    const tilt = (e) => { if (!stick || e.pointerId !== stick.id) return; const x = (e.clientX - stick.x0) / 52, y = (e.clientY - stick.y0) / 52, L = Math.hypot(x, y), k = L > 1 ? 1 / L : 1; stick.x = x * k; stick.y = y * k; knob.style.transform = "translate(" + stick.x * 40 + "px," + stick.y * 40 + "px)"; };
    stickEl.addEventListener("pointerdown", (e) => { e.preventDefault(); touch = true; const r = stickEl.getBoundingClientRect(); stick = { id: e.pointerId, x0: r.left + r.width / 2, y0: r.top + r.height / 2, x: 0, y: 0 }; try { stickEl.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } tilt(e); }); stickEl.addEventListener("pointermove", tilt); ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => stickEl.addEventListener(n, () => { stick = null; knob.style.transform = ""; }));
    root.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch" && !touch) { touch = true; paint(); } }, true);
    /* the keyboard: everything is held, and the match finds the moment each key goes down or up. A tap shorter than one picture is still seen once (tapped). */
    const MOVE = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ShiftLeft: "run", ShiftRight: "run" }, KEYMAP = Object.assign({}, MOVE, ...PADS.map((d) => ({ [d.code]: d.k })));
    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || ""), busy = () => G.asking || G.over || !menu.hidden || !askB.hidden || !stop.hidden;
    const down = (e) => { if (dead || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === "Escape" && !G.asking) { if (!menu.hidden) { e.preventDefault(); closeMenu(); } else if (way !== "walk" && !race) { e.preventDefault(); openMenu(); } return; } if (busy()) return; const k = KEYMAP[e.code]; if (!k) return; if (e.target && e.target.tagName === "BUTTON" && e.code === "Space" && e.target.closest(".hpbar") == null) return; e.preventDefault(); if (touch) { touch = false; paint(); } keys.add(k); if (!e.repeat) tapped.add(k); }, up = (e) => { const k = KEYMAP[e.code]; if (k) keys.delete(k); }, letGo = () => { keys.clear(); tapped.clear(); stick = null; knob.style.transform = ""; }; document.addEventListener("keydown", down); document.addEventListener("keyup", up); window.addEventListener("blur", letGo);
    /** A gamepad, if one is plugged in: left stick, cross passes, circle shoots, square lobs or slides, triangle goes through, the right trigger sprints, the right bumper or right stick is a skill. */
    function gamepad() {
        let list; try { list = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return null; } const p = Array.prototype.find.call(list || [], (q) => q && q.connected !== false && q.axes && q.axes.length >= 2); if (!p) return null;
        const on = (i) => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.4)), dz = (v) => (Math.abs(v) < 0.18 ? 0 : v), o = { x: dz(p.axes[0]), y: -dz(p.axes[1]), run: on(7) }; for (const d of PADS) o[d.k] = d.gp.some(on); if (Math.hypot(p.axes[2] || 0, p.axes[3] || 0) > 0.7) o.skill = true; return o;
    }
    /** A canvas is good for one picture maker: one whose graphics were taken away never gets them back, so each starts on its own. */
    function canvas() { const c = el("canvas", "hpcv"); c.tabIndex = 0; c.setAttribute("role", "application"); c.setAttribute("aria-label", "The pitch. Arrow keys or W A S D move, Shift sprints. With the ball, hold Space to shoot, F passes, E plays a through ball, R lobs, Q does a skill move. Without it, Space tackles, R slides, F switches player."); c.addEventListener("pointerdown", () => { try { c.focus({ preventScroll: true }); } catch (e) { /* ok */ } }); return c; }

    /* ---------- words ---------- */
    const tell = (t, secs = 6) => { hint.textContent = t; hint.hidden = !t; hintT = secs; };
    function shout(t, sub = "", cls = "") { call.className = "hpcall " + cls; call.replaceChildren(el("b", null, t)); if (sub) call.append(el("span", null, sub)); void call.offsetWidth; call.classList.add("in"); clearTimeout(shout.t); shout.t = setTimeout(() => call.classList.remove("in"), / off$/.test(cls) ? 2700 : 1250); }
    const HINTS = {
        walk: () => (touch ? "Push the stick to move. All the way to sprint." : "Arrows or W A S D move. Hold Shift to sprint."), ball: () => (touch ? "Hold Shoot, then let go. Pass finds a teammate." : "Hold Space, then let go to shoot. F passes."),
        lost: () => (touch ? "Get close, then Tackle. Switch picks another player." : "Get close, then press Space to tackle. F switches player."), near: () => (touch ? "Hold Shoot longer for more power." : "Hold Space longer for more power."),
        off: () => "Pass before your teammate runs past the last defender.", kick: () => (touch ? "Aim with the stick. Hold Shoot, then let go." : "Aim with the arrows. Hold Space, then let go."), dive: () => (touch ? "You are the keeper. Hold a way and press Dive." : "You are the keeper. Hold an arrow and press Space."),
    };
    /** Each hint three times at the most, one at a time, never one on top of another. */
    function help(k) { if (hintWait > 0 || !hint.hidden || (seen[k] || 0) >= 3) return; seen[k] = (seen[k] || 0) + 1; U.store.set("kickhint", JSON.stringify(seen)); hintWait = 9; tell(HINTS[k](), 5.5); }

    /* ---------- the kickabout ---------- */
    const lookFor = (nm, team) => Buddy.seedLook("kick " + nm + " " + team), teams = (w, n) => R.teamsFor(w, n, { nm: first(G.m.nm), lk: look() }, lookFor);
    const nextRival = () => Math.min(st().lv, R.RIVALS.length - 1), seed = () => (Date.now() & 0xffff) + 1;
    const colors = () => { const [h, a] = R.kitsFor(rival); if (S && S.colors) S.colors(h, a); wrapA.style.setProperty("--kit", h); wrapB.style.setProperty("--kit", a); return [h, a]; };
    function cast(g) { game = g; mineShot = false; has = null; colors(); if (S) { S.cast(g); S.cut(); } }
    const kickabout = () => { rival = nextRival(); return makeGame({ mode: "walk", seed: seed(), teams: teams("walk", rival) }); };
    function toWalk(menuToo = true) {
        ended = null; pend = null; asked = false; clearTimeout(endT); way = "walk"; view.cam = "walk"; cast(kickabout()); hype = 0.25; askB.hidden = true; call.classList.remove("in"); tell(""); letGo(); if (menuToo) openMenu(); else { closeMenu(); help("walk"); } paint();
    }
    function swatch(c) { const i = el("i", "kksw"); i.style.background = c; return i; }
    function openMenu() {
        menu.replaceChildren(el("h2", null, "Pick a game")); const row = el("div", "hpways"); WAYS.forEach((w) => { const b = btn("hpway", null, () => { closeMenu(); begin(w.k); }); b.style.setProperty("--c", w.c); b.append(el("b", null, w.t), el("span", null, w.d)); row.append(b); });
        const n = nextRival(), v = R.RIVALS[n], lad = el("p", "hplad"); lad.append("Next rival: ", swatch(v.home), swatch(v.away), el("b", null, v.nm), ". " + v.say);
        const how = el("ul", "hphow"); (touch ? ["Stick: move. All the way to sprint", "With the ball: Shoot, Pass, Through, Lob, Skill", "Without it: Tackle, Slide, Switch, Press, Jockey"] : ["W A S D or arrows: move. Shift: sprint", "With the ball: hold Space to shoot, F pass, E through ball, R lob, Q skill", "Without it: Space tackle, R slide, F switch, E press, Q jockey"]).forEach((t) => how.append(el("li", null, t)));
        menu.append(row, lad, how, ...pictureRow(), btn("pbtn ghost", way === "walk" ? "Just kick around" : "Back to the match", () => { closeMenu(); if (way === "walk") help("walk"); }), ...(way === "walk" ? [] : [btn("pbtn ghost", "Stop this match", () => toWalk())])); menu.hidden = false; letGo(); tell(""); paint(); try { row.firstChild.focus({ preventScroll: true }); } catch (e) { /* ok */ }
    }
    function closeMenu() { menu.hidden = true; paint(); focus(); }

    /* ---------- a match ---------- */
    function begin(k) {
        if (!S || G.over) return; const w = WAYS.find((x) => x.k === k) || WAYS[0]; way = w.k; ended = null; pend = null; asked = false; myGoals = 0; outs = outAt = 0; clearTimeout(endT); askB.hidden = true; rival = nextRival(); view.cam = way === "pens" ? "pens" : "play"; tell("");
        cast(makeGame({ mode: way, seed: seed(), teams: teams(way, rival), secs: race ? Infinity : w.secs })); const v = R.RIVALS[rival]; shout(way === "pens" ? "Shootout" : w.t, "Against " + v.nm, ""); paint(); focus();
    }
    /** The match stops for a question: a card with one button, then the whole-screen question with the whiteboard. */
    function ask() {
        const t = game.off ? "Offside. Free kick coming up" : cardTitle(game.why, game.due, way), g = game; asked = true; pend = { t, ready: false, own: tell_.plan && R.statTime(g, way, outs, outAt, race) ? tell_.next(R.numbers(g, way, R.RIVALS[rival].short)) : null }; if (pend.own) { outs++; outAt = g.t; } const wait = game.why === "goal" || (way === "pens" && g.pens && g.pens.shots[0].length) ? 1700 : game.off ? 2300 : 500;   // let a goal, a kick or an offside line be seen first
        setTimeout(() => { if (dead || !pend || game !== g || G.over) return; pend.ready = true; card(); }, wait);
    }
    function card() {
        const go = btn("pbtn go", way === "pens" ? "Step up" : "Answer to play", () => { askB.hidden = true; lastRight = null; const q = pend && pend.own; if (q) G.openOwn(q); else G.open(); }), own = pend.own; menu.hidden = true; call.classList.remove("in");
        askB.replaceChildren(el("b", null, pend.t), el("span", null, way === "pens" ? "Right: a steadier kick, and a longer reach in goal" : "Right: your ball, and better form"), go); if (own) askB.firstChild.after(el("span", "hpown", "This one is about your own game")); if (game.off) askB.firstChild.after(el("span", "kkwhy", offWords(game.off)[1])); askB.hidden = false; tell(""); letGo(); paint(); setTimeout(() => { try { go.focus({ preventScroll: true }); } catch (e) { /* ok */ } }, 40);
    }
    function resume() {   // the question is done
        if (!pend || !game || way === "walk") return; const ok = lastRight; if (ok == null) { askB.hidden = false; paint(); return; } const said = ok && pend.own && pend.own.cry ? pend.own.cry + pend.own.a : ""; pend = null; askB.hidden = true; lastRight = null;
        if (ok) { const f = game.fire[0]; game.heat(0, 1); game.go(0); if (game.fire[0] > f) flames(); else shout(way === "pens" ? "Right!" : "Your ball", said || (game.heatOf[0] === 2 ? "One more right answer and you're on fire" : "")); }
        else { game.go(1); shout(way === "pens" ? "Next kick" : "Their ball", way === "pens" ? "" : "Win it back.", "bad"); }
        paint();
    }
    function flames() { shout("On fire!", "Three right in a row", "fire"); sound.play("fire"); if (S) S.hit(0.7); hype = 1; }
    const goalsOf = (t) => (way === "pens" && game.pens ? game.pens.shots[t].filter(Boolean).length : game.score[t]);
    function finish() {
        if (ended != null) return; const g = game, a = goalsOf(0), b = goalsOf(1), won = a > b, w = way; ended = won; pend = null; askB.hidden = true; hype = 1; view.cam = "show";
        if (w === "pens") G.happen(["c", clamp(a, 0, 50)]); if (won) G.happen(["w", w, rival]); G.save();
        endT = setTimeout(() => { if (dead || game !== g) return; const next = won && rival < R.RIVALS.length - 1 ? "Next up: " + R.RIVALS[rival + 1].nm : won ? "You beat every club." : "Next rival: " + R.RIVALS[nextRival()].nm; endCard(won ? "You win!" : a === b ? "All square" : "Good match", a + " to " + b, [[w === "pens" ? "Scored" : "Your goals", String(w === "pens" ? a : myGoals)], ["Answers in a row", String(st().st)]], next); }, 1800);
    }
    function endCard(t, sub, rows, note) {
        const dl = el("dl"); rows.forEach(([a, b]) => { const d = el("div"); d.append(el("dt", null, a), el("dd", null, b)); dl.append(d); }); const k = way, again = btn("pbtn go", "Play again", () => begin(k)), r = el("div", "hprow"); r.append(again, btn("pbtn ghost", "Back", () => toWalk()));
        askB.replaceChildren(el("b", null, t), el("span", "big", sub), dl, el("span", null, note), r); menu.hidden = true; askB.hidden = false; tell(""); letGo(); paint(); try { again.focus({ preventScroll: true }); } catch (e) { /* ok */ }
    }

    /* ---------- what happened on the pitch ---------- */
    const bump = (t) => { const e = t ? scB : scA; e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); };
    /** Points from the match, never more than what is left since the last right answer. */
    function points(k) { if (way === "walk") return 0; const n = bank().take(R.PTS[k]); if (n) { G.happen(["b", n]); if (race) G.saveSoon(); } else G.keep(); return n; }
    const hard = (e, d) => (Number.isFinite(e.hard) ? clamp(e.hard > 1 ? e.hard / 1000 : e.hard, 0.15, 1) : d);
    function heard(e) {
        const g = game, p = e.p, me = !!p && p === g.me, ours = !!p && p.team === 0; if (S && S.happened) S.happened(e);
        if (e.k === "touch" || e.k === "trap") { if (me) sound.play("touch", 0.6); }
        else if (e.k === "pass" || e.k === "lob") sound.play("kick", e.k === "lob" ? 0.55 : 0.3);
        else if (e.k === "shot") { sound.play("kick", 1); if (ours) mineShot = me || p === g.players[0]; else mineShot = false; hype = Math.max(hype, 0.7); }
        else if (e.k === "head") { sound.play("kick", 0.4); if (ours) mineShot = me; }
        else if (e.k === "tackle" || e.k === "slide") { sound.play("tackle", e.won ? 1 : 0.5); if (e.won && me) shout("Great tackle!", "", "gold"); }
        else if (e.k === "win") { if (ours && me && e.from !== p && points("win")) paint(); }
        else if (e.k === "foul") shout("Foul", "", "bad");
        else if (e.k === "offside") { shout(...offWords(e, g.ask), (e.team ? "gold" : "bad") + " off"); if (!e.team && e.mine) offHint = true; }
        else if (e.k === "save") { sound.play("ooh", 1); hype = 0.85; if (way === "pens") return; if (ours) { points("save"); shout("Great save!", p.nm, "green"); } else if (p) { if (mineShot) points("shot"); shout("Saved!", p.nm, "bad"); } }
        else if (e.k === "block") sound.play("board", 0.4);
        else if (e.k === "post") { sound.play("post", hard(e, 0.8)); sound.play("ooh", 0.8); shout("Off the post!"); hype = 0.9; }
        else if (e.k === "net") sound.play("net", 1);
        else if (e.k === "board") sound.play("board", hard(e, 0.5));
        else if (e.k === "bounce") sound.play("touch", hard(e, 0.3) * 0.5);
        else if (e.k === "wide" || e.k === "over") { if (e.k === "wide" && mineShot) sound.play("ooh", 0.6); mineShot = false; }
        else if (e.k === "whistle") sound.play("whistle", e.n || 1);
        else if (e.k === "beat") { if (me) { sound.play("ooh", 0.5); shout("Nice move!", "", "gold"); } }
        else if (e.k === "goal") {
            const us = e.team === 0; hype = 1; sound.play("cheer", us ? 1 : 0.4); if (S) S.hit(us ? 1 : 0.4); if (way === "pens") return;
            if (us && way !== "walk" && !e.own && (mineShot || p === g.players[0])) { myGoals++; points("goal"); } mineShot = false; bump(e.team); shout("GOAL!", e.own ? "Own goal" : p ? p.nm : "", us ? "gold" : "bad"); paint();
        }
        else if (e.k === "pen") {
            const us = e.team === 0; hype = 0.95; sound.play(us === !!e.ok ? "cheer" : "ooh", us ? 1 : 0.6); if (us && e.ok) { myGoals++; points("goal"); } else if (!us && !e.ok) points("save"); shout(e.ok ? (us ? "Scored!" : "They score") : us ? "No goal" : "Saved!", "", us === !!e.ok ? "green" : "bad"); paint();
        }
        else if (e.k === "set") { if (!e.ask && !g.off && way !== "walk" && way !== "pens") shout(WHY[e.why] || "", "", "small"); }
        else if (e.k === "fire") { if (e.team === 1) shout("They're heating up", "", "bad"); }
        else if (e.k === "end") finish();
    }

    /* ---------- the score bug, the flames, the radar, the power bar ---------- */
    const dots = (box, l) => { const n = Math.max(5, l.length), from = n - 5; const t = l.join() + "|" + n; if (box.dataset.t === t) return; box.dataset.t = t; box.replaceChildren(...[0, 1, 2, 3, 4].map((i) => el("i", l[from + i] == null ? "" : l[from + i] ? "in" : "miss"))); };
    function paint() {
        if (dead) return; const g = game, playing = way !== "walk" && !!g; bug.hidden = !playing; left.hidden = !playing; play.hidden = !S || (race && playing) || G.asking || !stop.hidden;
        if (playing) {
            const v = R.RIVALS[rival], pens = way === "pens"; nmA.textContent = R.CLUB.short; nmB.textContent = v.short; scA.textContent = goalsOf(0); scB.textContent = goalsOf(1); dotA.hidden = dotB.hidden = !pens; if (pens && g.pens) { dots(dotA, g.pens.shots[0]); dots(dotB, g.pens.shots[1]); }
            info.textContent = pens ? "Pens" : race ? G.clockText() : (g.clock ? Math.floor(g.clock.min) + "'" : ""); bug.setAttribute("aria-label", nmA.textContent + " " + scA.textContent + ", " + v.nm + " " + scB.textContent);
            const hot = g.fire[0] > 0, n = hot ? 3 : g.heatOf[0]; fl.forEach((f, i) => f.classList.toggle("on", i < n)); left.classList.toggle("hot", hot); heatT.textContent = hot ? "On fire" : "Heat"; left.setAttribute("aria-label", hot ? "On fire" : n + " of 3 heat");
        }
        const back = playing && !race ? "Stop this match" : "Leave"; out.setAttribute("aria-label", back); out.title = back; root.classList.toggle("touch", touch); pad.hidden = !touch || busy() || !S; foot.hidden = !g || !S || busy();
    }
    const rc = radar.getContext("2d");
    function drawRadar() {
        const g = game, P = g.pitch; radar.hidden = way === "pens" || way === "walk"; if (radar.hidden || !P || !rc) return; const W = 300, H = 200, X = (x) => 8 + ((x + P.hx) / (2 * P.hx)) * (W - 16), Y = (z) => 8 + ((z + P.hz) / (2 * P.hz)) * (H - 16), c = rc;
        c.clearRect(0, 0, W, H); c.fillStyle = "rgba(6,28,18,.62)"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2; c.strokeRect(8, 8, W - 16, H - 16); c.beginPath(); c.moveTo(W / 2, 8); c.lineTo(W / 2, H - 8); c.stroke(); c.beginPath(); c.arc(W / 2, H / 2, (P.circle / (2 * P.hx)) * (W - 16), 0, 7); c.stroke();
        const [h, a] = R.kitsFor(rival), dot = (x, y, r, fillC, ring) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fillC; c.fill(); c.lineWidth = 2; c.strokeStyle = ring; c.stroke(); };
        for (const p of g.players) dot(X(p.x), Y(p.z), p === g.me ? 8 : 6, p.team ? a : h, p === g.me ? "#FFE27A" : "rgba(255,255,255,.85)"); if (g.ball) dot(X(g.ball.x), Y(g.ball.z), 4.5, "#fff", "#081B45");
    }
    /** An offside call, on the grass: a line where the last defender was at the kick, and where the player stood. The camera moves, so it is put in its place again for every picture. */
    function drawOff() {
        const o = game.off, on = !!o && !busy() && !!S.project; if (offs.hidden === on) offs.hidden = !on; if (!on) return; const P = game.pitch, z = o.at[1], W = root.clientWidth || innerWidth, a = S.project([o.x, 1, Math.max(-P.hz, z - 760)]); let c = null; for (let d = 420; d > 60 && !(c && c[2]); d -= 90) c = S.project([o.x, 1, Math.min(P.hz, z + d)]); const m = S.project([o.at[0], 1, z]); if (!a[2] || !c[2] || !m[2]) { offs.hidden = true; return; }
        const dx = c[0] - a[0], dy = c[1] - a[1]; offLine.style.width = Math.hypot(dx, dy).toFixed(1) + "px"; offLine.style.transform = "translate(" + a[0].toFixed(1) + "px," + a[1].toFixed(1) + "px) rotate(" + Math.atan2(dy, dx).toFixed(4) + "rad)"; const t = o.p.nm + " was here"; if (offTag.textContent !== t) offTag.textContent = t; const h = offTag.offsetWidth / 2 + 8; offTag.style.transform = "translate(" + clamp(m[0], h, W - h).toFixed(1) + "px," + m[1].toFixed(1) + "px) translate(-50%,-50%)";
    }
    function drawFoot() {
        const g = game, p = g.me, M_ = g.meter; const name = p ? p.nm : ""; if (who.textContent !== name) who.textContent = name; who.hidden = !name || way === "walk"; power.hidden = !M_; if (M_) { fill.style.transform = "scaleX(" + clamp(M_.v, 0.02, 1).toFixed(3) + ")"; power.className = "kkpower " + M_.k; }
    }
    /** Does the student's side have the ball (so the buttons say what they would do)? */
    const attacking = () => { const g = game, b = g.ball; if (way === "pens") return !!g.pens && g.pens.turn === 0; if (way === "walk") return true; if (b && b.by) return b.by.team === 0; return has == null ? true : has; };
    function buttons() {
        const a = attacking(), pens = way === "pens"; for (const d of PADS) { const [ic, t] = pens ? (a ? ["ball", "Shoot"] : ["stay", "Dive"]) : a ? d.on : d.off; if (d.k === "shoot" || !pens) label(d.k, ic, t); pads[d.k].hidden = pens && d.k !== "shoot"; }
    }
    /** Hints, at the moment they matter. */
    function coach() {
        const g = game, b = g.ball; if (way === "walk") return; if (way === "pens") { if (g.pens && g.pens.phase === "aim" && g.state === "live") help(g.pens.turn ? "dive" : "kick"); return; } if (g.state !== "live" || !b.by) return; if (offHint) { offHint = false; help("off"); return; }
        if (b.by === g.me) { help(g.me.x > g.pitch.hx * 0.45 ? "near" : "ball"); } else if (b.by.team === 1) help("lost");
    }

    /* ---------- the loop ---------- */
    function read() {
        const o = { x: 0, z: 0, run: false, pass: false, shoot: false, lob: false, thru: false, skill: false }; if (busy() || G.paused()) { tapped.clear(); return o; }
        let x = (keys.has("r") ? 1 : 0) - (keys.has("l") ? 1 : 0), y = (keys.has("u") ? 1 : 0) - (keys.has("d") ? 1 : 0); const gp = gamepad(); o.run = keys.has("run");
        if (stick) { x = stick.x; y = -stick.y; o.run = Math.hypot(x, y) > 0.93; } else if (!x && !y && gp) { x = gp.x; y = gp.y; }
        const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } if (x || y) { const [wx, wz] = S.way(x, y); o.x = wx; o.z = wz; }
        for (const d of PADS) o[d.k] = keys.has(d.k) || tapped.has(d.k) || !!(gp && gp[d.k]); if (gp && gp.run) o.run = true; tapped.clear(); return o;
    }
    /** One moment of play: what is pressed, the match, what it said happened, and whether it is waiting for a question. */
    function step(dt) {
        if (G.asking || G.paused() || G.over || (!menu.hidden && way !== "walk")) return false; const g = game; g.step(dt, read()); for (const e of g.take()) heard(e); if (g !== game) return true;
        if (g.ball.by) has = g.ball.by.team === 0; if (way !== "walk") { if (!g.ask) asked = false; else if (g.state === "set" && !asked && !pend) ask(); if (g.state === "over") finish(); view.cam = ended != null ? "show" : way === "pens" ? "pens" : g.state === "goal" ? "goal" : "play"; }
        return true;
    }
    function show(dt, run) {
        hype = Math.max(way === "walk" ? 0.22 : 0.3, hype - dt * 0.12); view.hype = hype; sound.crowd(hype); if (S.draw(game, run ? dt : 0.0001, view)) { const t = performance.now(); if (drawn && S.keep) S.keep(t - drawn); drawn = t; } drawOff();
        if (!foot.hidden) { drawRadar(); drawFoot(); } if (!pad.hidden) buttons();
    }
    function loop(t) {
        raf = 0; if (dead) return; raf = requestAnimationFrame(loop); if (root.bench.hold) return; if (document.hidden) { last = drawn = 0; if (S && S.idle) S.idle(); return; } const ms = last ? t - last : 16; last = t; if (!S || !game || held) return;
        /* a slow picture doesn't mean slow motion: up to three short moments of play for one picture */
        let owe = Math.min(0.1, ms / 1000), dt = 0, run = false; while (owe > 0.001) { const d = Math.min(1 / 30, owe); run = step(d) || run; dt += d; owe -= d; } show(dt, run);
        hintWait -= dt; if (hintT > 0) { hintT -= dt; if (hintT <= 0) hint.hidden = true; } over3 += dt; if (over3 > 0.25) { over3 = 0; paint(); if (!busy()) coach(); }
    }
    function fit() { if (dead) return; const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; root.classList.toggle("slim", w < 760 && h > w * 0.9); root.classList.toggle("low", h < 560); if (S) S.size(w, h); }
    const ro = new ResizeObserver(fit);

    /* ---------- the picture: the full stadium, or the light view (js/kickSoft.js, no graphics chip needed). A match never waits for one: if the browser takes the stadium's graphics away, the light view has the next
       picture and play goes on. It stays for that visit: a browser that loses its graphics twice in a few minutes turns 3D off for the whole site for a while. Later visits try the plainest stadium, and one that
       stops too means the light view for a few days. A pick in the menu wins. Only the pick or what happened is kept, on this device. As in js/hoopsPlay.js. ---------- */
    const forced = () => { try { return localStorage.getItem("anchor-3d") === "force"; } catch (e) { return false; } };   // previews and tests, as in js/char3d.js
    let busy3d = null, soft = false, note = "", going = null; const DAY = 864e5, SOON = 15 * 6e4, mem = { get() { try { const v = JSON.parse(localStorage.getItem(PIC)); return v && v.v === 1 && Date.now() < v.to ? v : {}; } catch (e) { return {}; } }, set(k, days) { try { if (k) localStorage.setItem(PIC, JSON.stringify({ v: 1, k, at: Date.now(), to: Date.now() + days * DAY })); else localStorage.removeItem(PIC); } catch (e) { /* private window */ } } };
    const room = () => ({ w: root.clientWidth || innerWidth, h: root.clientHeight || innerHeight });
    /** Make picture maker n the one in use, on canvas c, in the middle of whatever is going on. */
    function take(n, c) { const was = S, old = cv, had = document.activeElement === old; S = n; if (c !== old) { old.replaceWith(c); cv = c; } if (was) { n.lens.copy(was.lens); try { was.end(); } catch (e) { /* its graphics are gone already */ } } drawn = 0; stop.hidden = true; fit(); if (game) { n.cast(game); colors(); } if (had) focus(); if (!menu.hidden) openMenu(); }
    /** The light view: the same stadium and players, drawn without the graphics chip. */
    const light = () => going || (going = (async () => {
        const was = S, c = canvas(); let n = null; try { const X = await import("./kickSoft.js?v=3"), [home, away] = R.kitsFor(nextRival()); n = await X.openSoft(c, { ...room(), calm: quiet, home, away }); } catch (e) { console.warn("The light view didn't open:", e); } if (dead || S !== was) { if (n) n.end(); return; } if (n) take(n, c); else noPicture();
    })().finally(() => { going = null; }));
    /** Build the stadium off to the side. lite: the plainest one. Resolves to it once it has drawn, and throws when it can't. */
    async function build(lite) {
        const job = (busy3d = { off: false }), c = canvas(), n = navigator.hardwareConcurrency || 4, rich = n >= 8 && !touch && !lite, level = lite ? 2 : rich ? 0 : n >= 4 ? 1 : 2; let made = null, open_ = false; const rest = () => new Promise((r, no) => setTimeout(() => (job.off || dead ? no(new Error("called off")) : r()), 0)), cap = setTimeout(() => { if (!forced()) job.off = true; }, 45e3);
        try {
            const X = await import("./kickScene.js?v=2"); if (dead) throw new Error("closed"); const [home, away] = R.kitsFor(nextRival());
            made = await X.openKick(c, { ...room(), rest, level, step: lite ? 4 : 2, best: lite ? 3 : rich ? 0 : level < 2 ? 1 : 2, sharp: window.devicePixelRatio || 1, force: forced(), calm: quiet, home, away, lost() { if (open_ && !dead && S === made) gone("lost"); }, slow() { if (!dead && S === made) gone("slow"); } });
            await made.warm(game || kickabout(), view); if (dead || job.off) throw new Error("called off"); open_ = true; return [made, c];
        } catch (e) { if (made) made.end(); throw e; } finally { clearTimeout(cap); if (busy3d === job) busy3d = null; }
    }
    /** The stadium stopped, or this computer can't keep up with it. */
    function gone(why) { mem.set(why === "slow" || mem.get().k === "lite" ? "flat" : "lite", 3); console.warn("The stadium stopped: " + why); held = why !== "slow"; if (held) { letGo(); tell("One moment. Your game is safe.", 9); } light().then(() => { if (dead || !stop.hidden) return; held = false; last = 0; tell(why === "slow" ? "Light view now, so the game keeps up. You can change it under Play." : "Your game is safe. Keep playing.", 7); }); }
    /** They asked for the full stadium: it is built while the game goes on, and takes over when it is ready. */
    async function full() {
        const say = (t) => { note = t; if (menu.hidden) tell(t, 7); else openMenu(); }; if (busy3d || dead) return; if (!chip()) { say("This browser isn't showing 3D right now. Try again in a few minutes."); return; } const lite = soft || mem.get().k === "lite";
        try { const [n, c] = await build(lite); if (dead) { n.end(); return; } note = ""; mem.set(lite && !soft ? "lite" : "", 3); take(n, c); } catch (e) { console.warn("The stadium didn't open:", e); if (dead) return; if (e.message === "called off") { if (!menu.hidden) openMenu(); return; } mem.set("flat", 3); say("This computer can't draw the full stadium. The light view plays the same."); }
    }
    /** Not even the light view: a card, and the match is still there to go back to. */
    function noPicture() {
        held = true; if (S) { try { S.end(); } catch (e) { /* gone already */ } S = null; } menu.hidden = true; askB.hidden = true; tell(""); root.classList.remove("shut");
        const box = el("div"), again = btn("pbtn go", "Try again", async () => { stop.hidden = true; await open(); }), row = el("div", "hprow"); row.append(again, btn("pbtn ghost", "Go back", () => U.leave()));
        box.append(el("b", null, "The picture didn't open."), el("p", null, "Your answers are safe. Try again, or restart the browser if it keeps happening."), row); stop.replaceChildren(box); stop.hidden = false; paint(); try { again.focus({ preventScroll: true }); } catch (e) { /* ok */ }
    }
    /** The menu's one row about the picture. */
    function pictureRow() {
        if (!S) return []; const r = el("div", "hppic"), three = S.kind !== "soft", b = (t, on, fn) => { const x = btn("hppick", t, fn); x.setAttribute("aria-pressed", String(on)); return x; }; r.setAttribute("role", "group"); r.setAttribute("aria-label", "Picture"); r.append(el("b", null, "Picture"), b(busy3d ? "Opening…" : "Full stadium", three, () => { if (S.kind !== "soft" || busy3d) return; full(); if (busy3d) openMenu(); }), b(going ? "Opening…" : "Light view", !three, () => { if (busy3d) busy3d.off = true; mem.set("flat", 60); if (S.kind !== "soft") light(); openMenu(); }));
        const out = [r]; if (note && !three) out.push(el("p", "hplad", note)); return out;
    }
    async function open() {
        root.classList.add("shut"); const has = chip(), m_ = mem.get(), good = has === "chip" || (has && forced()); soft = has === "soft"; note = good ? "" : (soft ? "Graphics acceleration is off in this browser. " : "This browser isn't showing 3D right now. ") + FIX;
        if (good && m_.k !== "flat" && !(m_.k === "lite" && Date.now() - m_.at < SOON)) { try { const [n, c] = await build(m_.k === "lite"); if (dead) { n.end(); return; } take(n, c); } catch (e) { console.warn("The stadium didn't open:", e); if (!dead) mem.set(m_.k === "lite" ? "flat" : "lite", 3); } }
        if (dead) return; if (!S) await light(); if (dead) return; if (!S) { G.ready(); return; }
        /* after "Try again" the match, and its card, are where they were */
        root.classList.remove("shut"); held = false; fit(); if (!game) { if (race) { toWalk(false); begin("five"); } else toWalk(true); } else { cast(game); if (pend && pend.ready) card(); else if (way === "walk") openMenu(); paint(); }
        G.ready(); if (!raf) { ro.observe(root); raf = requestAnimationFrame(loop); } if (menu.hidden && askB.hidden) focus();
    }
    root.bench = {   // for the checks in tools/arena
        peek: () => ({ game, S, way, view, G, pend, rival }), keys, begin, go(ok) { lastRight = ok; askB.hidden = true; if (ok) bank().right(); resume(); }, tap(k) { tapped.add(k); },
        run(secs) { for (let i = 0; i < secs * 60; i++) step(1 / 60); show(1 / 60, true); paint(); },
    };
    open();
    return { el: root, state: () => G, view(v) { G.view(v); }, stop() { if (dead) return; dead = true; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener("keydown", down); document.removeEventListener("keyup", up); window.removeEventListener("blur", letGo); clearTimeout(shout.t); clearTimeout(endT); sound.stop(); G.stop(); if (busy3d) busy3d.off = true; if (S) S.end(); }, peek: () => ({ game, S, way, view }) };
}
