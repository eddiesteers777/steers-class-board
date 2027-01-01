/* ==========================================
   Anchor Board — Harbor Gridiron on a student's Chromebook (Dec 27 2026). Eddie: "I want it to be build like NCAA (the new one) I don't want to get to caught up in the graphics just the game play."
   It opens on a practice with a menu: a full game, a two minute drill, or overtime. Pick a play from three cards, line up, snap, throw to a number, run, and on defense stop them. The math is where football stops anyway:
   a new drive, a score, the end of a quarter. Right: a big return and momentum. A miss shows the answer, the ball is at the usual spot, and nothing is taken away. Between those the game plays on by itself.
   At half time, and once more late on, the question is made from their own team's passes, runs and yards (js/statMath.js; numbers, sumQ and statTime in js/snapRules.js). It takes the place of a class question.

   The game: js/snapCore.js. The picture: js/snapScene.js, or js/snapSoft.js with no graphics chip. The cards: js/snapCards.js. What is kept: js/snapRules.js. The question screen, the few saves and the rest: js/soloGame.js.
   The frame, the card, the menu, the stick and the way it opens are Harbor Hoops' and Harbor Kickoff's (js/kickPlay.js, css/hoops.css); css/snap.css adds only what differs.
   What a button does right now is the game's word (G.does), never this file's guess.
   mountSnap(U, m) -> { el, state(), view(m), stop(), peek() }     U and m: js/soloPage.js
   Also: WAYS, PADS, DOES, chip, cardTitle, downWords, needWords, playWords, placeTags (tools/arena/snap.test.mjs)
========================================== */
import * as R from "./snapRules.js?v=2";
import { makeGame } from "./snapCore.js?v=1";
import { makeSound } from "./snapSound.js?v=1";
import { makeCards } from "./snapCards.js?v=1";
import { spotWords, TALL } from "./snapField.js?v=1";
import { soloGame, lineIcon } from "./soloGame.js?v=10";
import * as Buddy from "./buddy.js?v=2";
import { calm } from "./playKit.js?v=5";
import * as Stat from "./statMath.js?v=1";

const first = (s) => String(s || "You").split(" ")[0], clamp = (v, a, b) => Math.min(b, Math.max(a, v)), plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
const IC = {
    snap: '<path d="M12 20V5M6 10.5 12 4.500l6 6"/><path d="M5 20h14"/>', flip: '<path d="M4 8h15l-3.5-3.500M20 16H5l3.5 3.5"/>', keep: '<ellipse cx="12" cy="12" rx="9" ry="5.5" transform="rotate(-35 12 12)"/><path d="m9.5 14.5 5-5M10.5 11l2.5 2.5"/>', pitch: '<path d="M4 7c5 0 9 3 11 9M16.5 10.5 15 16.3 9.5 14.5"/><circle cx="19" cy="19" r="2"/>',
    truck: '<path d="M3 12h9M8.5 7.5 13 12l-4.5 4.500M17 5v14M21 7.500v9"/>', juke: '<path d="M7 20c0-5 9-4 9-9 0-3-3-3.5-3-7M9.5 6.5 13 3.500l3 3.2"/>', spin: '<path d="M19 12a7 7 0 1 1-2.5-5.400M17 2.800v4.400h-4.4"/>', hurdle: '<path d="M4 17c2-9 13-10 16-1M20.5 11 20 16.300l-5-1.500M12 20v-5M8.5 20h7"/>', dive: '<path d="M4 7c6-1 10 2 14 8M19 9.5 18.2 15.300l-5.6-1M4 20h16"/>',
    away: '<path d="M4 18C7 8 13 6 20 7M16 3.5 20.3 7 16.5 11M4 21h6"/>', catch: '<path d="M5 12V8.500a1.5 1.5 0 0 1 3 0V6a1.5 1.5 0 0 1 3 0V5a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 0v6c0 4-2.5 7-6 7s-4.5-2-6-4.500z"/>', tackle: '<circle cx="8" cy="6" r="2.3"/><path d="M4 19l3-7 6 1 6-3M7 12l5 7M19 6v13"/>', switch: '<circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/><path d="M12 7h5.500v5M12 17H6.500v-5"/>',
    jump: '<path d="M12 21V8M7 12.5 12 7.500l5 5"/><ellipse cx="12" cy="3.8" rx="3.6" ry="2"/>', rush: '<path d="M5 5l6 7-6 7M13 5l6 7-6 7"/>', kick: '<path d="M5 4v8h14V4M12 12v8"/><path d="M8.5 20h7"/>', stiff: '<path d="M4 12h12M12 7.500l4.5 4.500L12 16.500M20 6v12"/>',
    door: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9"/>', list: '<path d="M5 7h14M5 12h14M5 17h14"/>', sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500z"/><path d="M15.5 9a4 4 0 010 6M18 6.500a8 8 0 010 11"/>', mute: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>', flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.1 0-3 2-4.7 3.4-6.6.9-1.2 1.4-2.7 1.2-4.8 3.2 1.3 5.2 4 5.3 7 .7-.5 1.1-1.2 1.3-2.1 1.2 1.7 1.8 3.9 1.8 6.200C18.5 18.3 15.9 21 12 21z"/>',
};
const icon = (k) => lineIcon(IC[k] || IC.rush, "hpic");
export const WAYS = [
    { k: "game", t: "Full game", d: "Four short quarters against your next rival", c: "#46D08A", secs: 75 }, { k: "drill", t: "Two minute drill", d: "Down by 4. Go score.", c: "#F2B33D", secs: 120 }, { k: "ot", t: "Overtime", d: "Each side starts at the 25", c: "#7FAEDD", secs: 75 },
];
/** The five buttons: the input each one holds, its key, and the gamepad's button. While the ball can be thrown the gamepad's face buttons and right bumper throw to 1 to 5 instead, and the left bumper is the big button. */
export const PADS = [{ k: "act", code: "Space", kbd: "Space", gp: [0] }, { k: "f", code: "KeyF", kbd: "F", gp: [1] }, { k: "e", code: "KeyE", kbd: "E", gp: [3] }, { k: "r", code: "KeyR", kbd: "R", gp: [2] }, { k: "q", code: "KeyQ", kbd: "Q", gp: [5] }];
export const THROW = [{ gp: 2, t: "X" }, { gp: 0, t: "A" }, { gp: 1, t: "B" }, { gp: 3, t: "Y" }, { gp: 5, t: "RB" }];
/** Every word G.does may hand over, as it is on the button. */
export const DOES = { snap: "Snap", flip: "Flip", keep: "Keep it", pitch: "Pitch", truck: "Truck", juke: "Juke", stiff: "Stiff arm", spin: "Spin", hurdle: "Hurdle", dive: "Dive", away: "Throw away", catch: "Catch", tackle: "Tackle", switch: "Switch", jump: "Jump", rush: "Rush", kick: "Kick" };
const NTH = ["", "1st", "2nd", "3rd", "4th"];
/** "2nd & 7". */
export const downWords = (d) => (d && d.down ? NTH[clamp(d.down, 1, 4)] + " & " + (d.goal ? "Goal" : d.togo < 1 ? "inches" : Math.max(1, Math.round(d.togo))) : "");
/** The same, for somebody who has never seen football. */
export function needWords(d, side) { const n = Math.max(1, Math.round(d.goal ? 100 - d.yard : d.togo)), t = "Try " + d.down + " of 4."; return side ? "Stop them! They need " + plural(n, "yard") + (d.goal ? " to score. " : ". ") + t : (d.goal ? plural(n, "yard") + " to the end zone. " : d.down === 1 ? "Go " + plural(n, "yard") + " to keep the ball. " : "Need " + plural(n, "more yard") + ". ") + (d.down === 4 ? "Last try!" : t); }
/** What the card says before a question. side: whose ball it is next. last: the play just over. */
export function cardTitle(why, side, last, way, clock) {
    if (why === "half") return "Half time"; if (why === "overtime") return "Overtime"; if (why === "quarter") return clock && clock.q > 1 && clock.q < 5 ? "Quarter " + clock.q + " coming up" : "End of the quarter"; if (why === "third") return "Big third down";
    if (why === "score") return last && last.td ? "Touchdown!" : last && last.k === "fg" ? "Field goal!" : "Kickoff"; return side ? "Their ball" : "Your ball";
}
/** What just happened, in a few plain words: [big, small], or null when the shout has already said it. */
export function playWords(l) {
    if (!l) return null; const y = Math.round(l.yards || 0); if (l.td || ["pick", "fumble", "fg", "safety", "td", "sack"].includes(l.k)) return null; if (l.k === "punt") return ["Punt", plural(Math.abs(y), "yard")]; if (l.k === "drop" || (l.k === "pass" && !y && !l.by)) return ["No catch", ""]; if (l.k === "away") return ["Thrown away", ""]; return [y > 0 ? "+" + plural(y, "yard") : y < 0 ? "Loss of " + -y : "No gain", l.t || ""];
}
/** Where the receivers' numbers go: over their heads, inside the screen, off the stick, the buttons and the bar (keep: boxes [x0, y0, x1, y1]), and never on top of each other. pts: [{ n, x, y }] (the middle of each), size: how wide one is. */
export function placeTags(pts, W, H, keep = [], size = 44) {
    const r = size / 2, set = [], free = (x, y) => x >= r + 4 && x <= W - r - 4 && y >= r + 4 && y <= H - r - 4 && !keep.some(([x0, y0, x1, y1]) => x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r) && !set.some((p) => Math.hypot(p.x - x, p.y - y) < size + 2);
    /* each in turn where it wants to be, or else in the nearest free place: sideways first, since a number beside its player still reads as theirs */
    for (const p of pts.slice().sort((a, b) => a.x - b.x)) { let x = clamp(p.x, r + 4, W - r - 4), y = clamp(p.y, r + 4, H - r - 4), ok = free(x, y); for (let d = 6; !ok && d < W + H; d += d < 90 ? 6 : 14) for (let a = 0; a < 16 && !ok; a++) { const t = ((a >> 1) * Math.PI) / 8 * (a & 1 ? -1 : 1) + (p.x > W / 2 ? 0 : Math.PI), X = x + Math.cos(t) * d, Y = y + Math.sin(t) * d; if (free(X, Y)) { x = X; y = Y; ok = true; } } set.push({ ...p, x, y }); } return set;
}

/** Can this browser draw it? "chip": yes. "soft": only by working it out without the graphics chip, slowly. "": no 3D at all. As in js/kickPlay.js: asked of the browser itself each time. */
const SOFT = /swiftshader|llvmpipe|software|basic render/i, FIX = "To fix it, open the browser's settings, find System, turn on graphics acceleration, and restart the browser.";
export function chip(make = () => document.createElement("canvas").getContext("webgl2")) {
    try { const g = make(); if (!g) return ""; const i = g.getExtension("WEBGL_debug_renderer_info"), who = String(g.getParameter(i ? i.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ""), x = g.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); return SOFT.test(who) ? "soft" : "chip"; } catch (e) { return ""; }
}
/** Which picture this device had last, when it wasn't the full stadium. */
const PIC = "ab-snap-picture";

export function mountSnap(U, m0) {
    const { el, btn } = U, root = el("div", "wickg hoopg snapg"), bar = el("div", "wkbar hpbar"), bug = el("div", "wkglass hpbug"), left = el("div", "wkglass hpheat"), side = el("div", "wkglass wkside"), hint = el("div", "wkhint hphint"), call = el("div", "hpcall"), foot = el("div", "sgfootb"), who = el("b", "sgwho"), power = el("div", "sgpower"), fill = el("i"), mark = el("em"), swing = el("div", "sgswing"), needle = el("i"), tagBox = el("div", "sgtags"), pad = el("div", "hppad"), menu = el("section", "wkglass hpmenu"), askB = el("div", "hpask"), stop = el("section", "sgstop");
    let S = null, game = null, G = null, dead = false, held = false, raf = 0, last = 0, way = "walk", hype = 0.3, keys = new Set(), tapped = new Set(), stick = null, rival = 0, pend = null, asked = false, touch = matchMedia("(pointer: coarse)").matches, padOn = false, hintT = 0, hintWait = 0, lastRight = null, ended = null, over3 = 0, cv = null, drawn = 0, endT = 0, outs = 0, outAt = 0, drives = 0, driveOf = "", used = [[], []], took = false, scoredAt = -9, deadSaid = false, demoT = 0, stampT = 0, fenceAt = 0, gpWas = {};
    const tell_ = Stat.teller(U), sumStd = R.sumPlan(U.math), view = { cam: "walk", hype: 0.3 }, st = () => G.S, sound = makeSound(() => U.store.get("mute") !== "1" && !(U.ST.room && U.ST.room.snd === false)), quiet = calm(), look = () => U.myLook(G.m) || Buddy.seedLook("you"), race = !!U.race;
    let seen = {}; try { seen = JSON.parse(U.store.get("snaphint") || "{}") || {}; } catch (e) { seen = {}; }
    const cards = makeCards({ pick: (id, flip) => picked(id, flip), moved: () => sound.play("flip") });
    cv = canvas(); hint.setAttribute("role", "status"); call.setAttribute("aria-live", "polite"); menu.hidden = true; askB.hidden = true; hint.hidden = true; stop.hidden = true; power.append(fill, mark); power.hidden = true; swing.append(el("b"), needle); swing.hidden = true; foot.append(swing, power, who); foot.hidden = true;
    root.append(cv, tagBox, foot, bar, hint, call, pad, cards.el, askB, menu, stop);   // hint before call: a shout moves down when a hint is up (css/snap.css)

    G = soloGame(U, m0, {
        key: "snap", rules: R, root, own: R.OWNQ, words: { loading: "Opening the stadium…", back: () => "Back to the field", backTip: "Back to the field", right: () => "Right!", streak: (n) => n + " in a row", lost: "Keep playing. Your game is safe on this Chromebook.", over: "Time!", overSub: "Adding up everyone's points…" },
        flush() {}, reset() { toWalk(); }, opened() { letGo(); paint(); }, closed() { last = 0; paint(); focus(); resume(); },
        answered(r) { lastRight = !!r.ok; if (r.ok) { bank().right(); G.keep(); sound.play("cheer", 0.4); setTimeout(() => { if (G.asking) G.close(); }, 0); } }, finish() { cards.hide(); sound.play("whistle", 3); }, paint, heard() {},
    }); root.append(G.cover);
    /** The points still on offer since the last right answer (js/snapRules.js purse), kept with the game so reopening the page doesn't fill it again. */
    const bank = () => R.purse(G.extra);
    const focus = () => { try { cv.focus({ preventScroll: true }); } catch (e) { /* ok */ } };

    /* ---------- the parts of the screen ---------- */
    const nmA = el("span", "hpn a"), nmB = el("span", "hpn b"), scA = el("b", "a", "0"), scB = el("b", "b", "0"), info = el("div", "sginfo"), dn = el("strong"), at = el("span"), wrapA = el("span", "sgteam"), wrapB = el("span", "sgteam"), mo = el("div", "sgmo"), moI = el("i"); info.append(dn, at); wrapA.append(nmA); wrapB.append(nmB); mo.append(moI); mo.title = "Momentum"; bug.append(wrapA, scA, info, scB, wrapB, mo); bug.setAttribute("role", "img");
    const fl = [0, 1, 2].map(() => { const x = icon("flame"); left.append(x); return x; }), heatT = el("span", null, ""); left.append(heatT); left.setAttribute("role", "img");
    const play = btn("hpplay", null, () => { menu.hidden ? openMenu() : closeMenu(); }); play.append(icon("list"), el("span", null, "Play")); play.setAttribute("aria-label", "Play: pick a game"); const snd = btn("wksnd", null, () => { U.store.set("mute", U.store.get("mute") === "1" ? "" : "1"); mute(); }), out = btn("wksnd", null, () => (way === "walk" || race ? U.leave() : toWalk())); out.append(icon("door")); const mute = () => { const on = U.store.get("mute") !== "1"; snd.replaceChildren(icon(on ? "sound" : "mute")); snd.setAttribute("aria-label", on ? "Sound is on. Tap to mute." : "Sound is off. Tap to turn it on."); if (on) sound.play("button"); }; mute(); side.append(play, snd, out); bar.append(left, bug, side);
    const pads = {}, stickEl = el("div", "hpstick"), knob = el("i"), cl = el("div", "hpbtns"), thr = el("span", "sgthrow"); thr.append(el("kbd", null, "1 to 5"), el("span", null, "Throw")); stickEl.append(knob); pad.append(stickEl); cl.append(thr);
    const holds = (b, k, on) => { const dn_ = (e) => { e.preventDefault(); if (e.pointerType === "touch") touch = true; keys.add(k); tapped.add(k); b.classList.add("dn"); if (on) on(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } }, up_ = () => { keys.delete(k); b.classList.remove("dn"); }; b.addEventListener("pointerdown", dn_); ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => b.addEventListener(n, up_)); };
    PADS.forEach((d) => { const b = el("button", "hpb k-" + d.k); b.type = "button"; b.tabIndex = -1; holds(b, d.k); pads[d.k] = b; b.hidden = true; cl.append(b); }); pad.append(cl);
    /** A button's picture and word are what it does right now (G.does). */
    const label = (d, w) => { const b = pads[d.k]; if (b.hidden !== !w) b.hidden = !w; const key = padOn && !touch ? "ABXY"[d.gp[0]] || "RB" : d.kbd; if (!w || b.dataset.t === w + key) return; b.dataset.t = w + key; const t = DOES[w] || w; b.replaceChildren(icon(w), el("kbd", null, key), el("span", null, t)); b.setAttribute("aria-label", t); };
    /** The receivers' numbers over their heads: press one to throw, a tap for a soft ball, longer for a bullet. */
    const tags = [1, 2, 3, 4, 5].map((n) => { const b = el("button", "sgtag"); b.type = "button"; b.tabIndex = -1; b.append(el("span", null, String(n))); b.setAttribute("aria-label", "Throw to number " + n); b.hidden = true; holds(b, "n" + n); tagBox.append(b); return b; });
    const tilt = (e) => { if (!stick || e.pointerId !== stick.id) return; const x = (e.clientX - stick.x0) / 52, y = (e.clientY - stick.y0) / 52, L = Math.hypot(x, y), k = L > 1 ? 1 / L : 1; stick.x = x * k; stick.y = y * k; knob.style.transform = "translate(" + stick.x * 40 + "px," + stick.y * 40 + "px)"; };
    stickEl.addEventListener("pointerdown", (e) => { e.preventDefault(); touch = true; const r = stickEl.getBoundingClientRect(); stick = { id: e.pointerId, x0: r.left + r.width / 2, y0: r.top + r.height / 2, x: 0, y: 0 }; try { stickEl.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } tilt(e); }); stickEl.addEventListener("pointermove", tilt); ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => stickEl.addEventListener(n, () => { stick = null; knob.style.transform = ""; }));
    root.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch" && !touch) { touch = true; paint(); } }, true);
    /* the keyboard: everything is held, and the game finds the moment each key goes down or up. A tap shorter than one picture is still seen once (tapped). While the cards are up the keys are theirs. */
    const MOVE = { ArrowUp: "up", KeyW: "up", ArrowDown: "dn", KeyS: "dn", ArrowLeft: "lt", KeyA: "lt", ArrowRight: "rt", KeyD: "rt", ShiftLeft: "run", ShiftRight: "run" }, KEYMAP = Object.assign({}, MOVE, ...PADS.map((d) => ({ [d.code]: d.k })), ...[1, 2, 3, 4, 5].map((n) => ({ ["Digit" + n]: "n" + n, ["Numpad" + n]: "n" + n })));
    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || ""), busy = () => G.asking || G.over || !menu.hidden || !askB.hidden || !stop.hidden;
    const down = (e) => {
        if (dead || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === "Escape" && !G.asking) { if (!menu.hidden) { e.preventDefault(); closeMenu(); } else if (!race && stop.hidden) { e.preventDefault(); openMenu(); } return; } if (busy()) return; const inBar = e.target && e.target.closest && e.target.closest(".hpbar") && (e.code === "Space" || e.code === "Enter"); if (inBar) return;
        if (cards.open && !G.paused()) { if (e.repeat) { if (KEYMAP[e.code]) e.preventDefault(); return; } if (touch && !e.repeat) { touch = false; paint(); } if (e.target && e.target.closest && e.target.closest(".sgcards") && e.target.tagName === "BUTTON" && (e.code === "Space" || e.code === "Enter")) return; if (cards.key(e.code)) { e.preventDefault(); return; } if (!MOVE[e.code]) return; }
        const k = KEYMAP[e.code]; if (!k) return; e.preventDefault(); if (touch) { touch = false; paint(); } padOn = false; if (e.repeat) return; keys.add(k); tapped.add(k);
    }, up = (e) => { const k = KEYMAP[e.code]; if (k) keys.delete(k); }, letGo = () => { keys.clear(); tapped.clear(); stick = null; knob.style.transform = ""; }; document.addEventListener("keydown", down); document.addEventListener("keyup", up); window.addEventListener("blur", letGo);
    /** A gamepad, if one is plugged in: left stick, right trigger sprints. The big button is A, the others B, Y, X and the right bumper; while the ball can be thrown X, A, B, Y and the right bumper throw to 1 to 5, and the left bumper is the big button. */
    function gamepad() {
        let list; try { list = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return null; } const p = Array.prototype.find.call(list || [], (q) => q && q.connected !== false && q.axes && q.axes.length >= 2); if (!p) return null;
        const on = (i) => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.4)), dz = (v) => (Math.abs(v) < 0.18 ? 0 : v), o = { x: dz(p.axes[0]), y: -dz(p.axes[1]), run: on(7), n: 0 }; if (on(12)) o.y = 1; if (on(13)) o.y = -1; if (on(14)) o.x = -1; if (on(15)) o.x = 1; if (o.x || o.y || p.buttons.some((b) => b && b.pressed)) padOn = true;
        if (game && game.pocket) { THROW.forEach((t, i) => { if (on(t.gp)) o.n = i + 1; }); o.act = on(4); } else { for (const d of PADS) o[d.k] = d.gp.some(on); if (on(4)) o.q = true; } o.pressed = on; return o;
    }
    /** The gamepad on the cards and on a card with one button: each press once. */
    function padKeys(gp) {
        const now = gp ? { ArrowLeft: gp.x < -0.5, ArrowRight: gp.x > 0.5, ArrowUp: gp.y > 0.5, ArrowDown: gp.y < -0.5, Enter: gp.pressed(0), KeyF: gp.pressed(2) } : {}; if (gp) for (const k in now) if (now[k] && !gpWas[k]) { if (!askB.hidden && k === "Enter") { const b = askB.querySelector(".go"); if (b) b.click(); } else if (cards.open && !busy()) cards.key(k); } gpWas = now;
    }
    /** A canvas is good for one picture maker: one whose graphics were taken away never gets them back, so each starts on its own. */
    function canvas() { const c = el("canvas", "hpcv"); c.tabIndex = 0; c.setAttribute("role", "application"); c.setAttribute("aria-label", "The field. Pick a play with the arrow keys and Enter, or 1, 2, 3. Arrow keys or W A S D move, Shift sprints. Space snaps the ball. 1 to 5 throw to a receiver. The buttons on the screen say what Space, F, E, R and Q do right now."); c.addEventListener("pointerdown", () => { try { c.focus({ preventScroll: true }); } catch (e) { /* ok */ } }); return c; }

    /* ---------- words ---------- */
    let hintOf = "";   // this hint was about the cards, the snap or a kick, so it goes when the game moves on (the state it was said in)
    const tell = (t, secs = 6) => { hint.textContent = t; hint.hidden = !t; hintT = secs; hintOf = ""; fenceAt = 0; };
    let loud = 0;   // a big shout isn't talked over by a small one
    function shout(t, sub = "", cls = "", big = 1) { const now = performance.now(); if (big < 1 && now < loud) return; loud = now + (big > 1 ? 1700 : big < 1 ? 0 : 900); call.className = "hpcall " + cls + (big > 1 ? " huge" : ""); call.replaceChildren(el("b", null, t)); if (sub) call.append(el("span", null, sub)); void call.offsetWidth; call.classList.add("in"); clearTimeout(shout.t); shout.t = setTimeout(() => call.classList.remove("in"), big > 1 ? 1900 : 1250); }
    /** "Press E" or "Tap Spin": the button that does this right now. */
    const does = (w) => { const d = (game && game.does) || {}, p = PADS.find((x) => d[x.k] === w); return p ? (touch ? "Tap " + (DOES[w] || w) : "Press " + p.kbd) : ""; };
    const HINTS = {
        cards: () => (touch ? "Tap a play. The first card is Coach's pick." : "Press 1, 2 or 3 to pick a play. The first card is Coach's pick."), def: () => "Now stop them. Pick a defense. The first card is always a good one.", fourth: () => "This is the last try. Kick, or go for it.", yellow: () => "Get past the yellow line in 4 tries and you keep the ball.",
        snap: () => does("snap") && does("snap") + " to start the play.", throw: () => (touch ? "Tap a number to throw. Green means open." : "Press a number, 1 to 5, to throw. Green means open."), bullet: () => (touch ? "Tap for a soft pass. Hold the number for a fast one." : "Tap the number for a soft pass. Hold it for a fast one."), scram: () => "Nobody open? Run with it, or " + (does("away") ? does("away").toLowerCase() + " to throw it away." : "keep looking."),
        keep: () => does("keep") && does("keep") + " to keep the ball and run it yourself.", pitch: () => does("pitch") && does("pitch") + " to toss it to your teammate when they come at you.", run: () => (touch ? "Run up the field. Push the stick all the way to sprint." : "Run up the field. Hold Shift to sprint."), juke: () => does("juke") && does("juke") + " to step past a tackler.", spin: () => does("spin") && does("spin") + " to spin away.", truck: () => does("truck") && does("truck") + " to lower your shoulder and run right through.", hurdle: () => does("hurdle") && does("hurdle") + " to jump over a low tackler.",
        tackle: () => (does("tackle") ? "Get in front of the ball. " + does("tackle") + " to tackle." : "Get in front of the player with the ball."), switch: () => does("switch") && does("switch") + " to play as somebody closer.", jump: () => does("jump") && "The ball is up! " + does("jump") + " to go get it.", kick: () => (touch ? "Hold Kick when the arrow is in the middle. Let go past the white mark." : "Hold Space when the arrow is in the middle. Let go past the white mark."),
    };
    /** Each hint three times at the most, one at a time, never one on top of another. -> said? */
    function help(k) { if (hintWait > 0 || !hint.hidden || (seen[k] || 0) >= 3) return false; const t = HINTS[k](); if (!t) return false; seen[k] = (seen[k] || 0) + 1; U.store.set("snaphint", JSON.stringify(seen)); hintWait = 7; tell(t, 5); hintOf = ["cards", "def", "fourth", "snap", "kick"].includes(k) ? game.state : ""; return true; }
    const oneOf = (...l) => l.sort((a, b) => (seen[a] || 0) - (seen[b] || 0)).some(help);

    /* ---------- the practice ---------- */
    const lookFor = (nm, team) => Buddy.seedLook("snap " + nm + " " + team), teams = (w, n) => R.teamsFor(w, n, { nm: first(G.m.nm), lk: look() }, lookFor);
    const nextRival = () => Math.min(st().lv, R.RIVALS.length - 1), seed = () => (Date.now() & 0xffff) + 1;
    const colors = () => { const [h, a] = R.kitsFor(rival); if (S && S.colors) S.colors(h, a); wrapA.style.setProperty("--kit", h); wrapB.style.setProperty("--kit", a); mo.style.setProperty("--a", h); mo.style.setProperty("--b", a); return [h, a]; };
    function cast(g) { game = g; cards.hide(); colors(); if (S) { S.cast(g); S.cut(); } }
    const practice = () => { rival = nextRival(); return makeGame({ mode: "walk", seed: seed(), teams: teams("walk", rival), secs: Infinity }); };
    const clean = () => { ended = null; pend = null; asked = false; outs = outAt = drives = 0; driveOf = ""; used = [[], []]; took = deadSaid = false; scoredAt = -9; clearTimeout(endT); askB.hidden = true; call.classList.remove("in"); tell(""); letGo(); };
    function toWalk(menuToo = true) { clean(); way = "walk"; view.cam = "walk"; cast(practice()); hype = 0.25; if (menuToo) openMenu(); else closeMenu(); paint(); }
    function swatch(c) { const i = el("i", "sgsw"); i.style.background = c; return i; }
    function openMenu() {
        cards.hide(); menu.replaceChildren(el("h2", null, "Pick a game")); const row = el("div", "hpways"); WAYS.forEach((w) => { const b = btn("hpway", null, () => { closeMenu(); begin(w.k); }); b.style.setProperty("--c", w.c); b.append(el("b", null, w.t), el("span", null, w.d)); row.append(b); });
        const n = nextRival(), v = R.RIVALS[n], lad = el("p", "hplad"); lad.append("Next rival: ", swatch(v.home), swatch(v.away), el("b", null, v.nm), ". " + v.say);
        const how = el("ul", "hphow"); (touch ? ["Pick a play. You get 4 tries to go 10 yards", "Throw: tap a number on the field. Green means open", "Run: push the stick. The buttons say what they do"] : ["Pick a play: 1, 2 or 3. You get 4 tries to go 10 yards", "Space snaps the ball. Throw: 1 to 5. Green means open", "Move: W A S D or arrows. Shift sprints. The buttons say the rest"]).forEach((t) => how.append(el("li", null, t)));
        menu.append(row, lad, how, ...pictureRow(), btn("pbtn ghost", way === "walk" ? "Just practice" : "Back to the game", () => { const fresh_ = way === "walk"; closeMenu(); if (fresh_) toWalk(false); }), ...(way === "walk" ? [] : [btn("pbtn ghost", "Stop this game", () => toWalk())])); menu.hidden = false; letGo(); tell(""); paint(); try { row.firstChild.focus({ preventScroll: true }); } catch (e) { /* ok */ }
    }
    function closeMenu() { menu.hidden = true; last = 0; paint(); focus(); }

    /* ---------- a game ---------- */
    function begin(k) {
        if (!S || G.over) return; clean(); const w = WAYS.find((x) => x.k === k) || WAYS[0]; way = w.k; rival = nextRival(); view.cam = "play";
        cast(makeGame({ mode: way, seed: seed(), teams: teams(way, rival), secs: race ? Infinity : w.secs })); shout(w.t, "Against " + R.RIVALS[rival].nm); sound.play("whistle", 1); paint(); focus();
    }
    /** Three cards, as soon as there is a play to call. */
    function openCards() {
        const g = game, d = g.drive || {}, s = g.side ? 1 : 0, z = g.ball ? g.ball.z : 0; if (g.try) { const xp = R.coach(g, used[0]); cards.show(s ? { side: 1, picks: R.defCoach(g, used[1]), kicks: [], title: "They try for more", sub: "Stop them here." } : { side: 0, picks: xp, kicks: (g.kicks || []).slice(), flip: R.wide(z), title: "Go for 1 or 2?", sub: "Kick for 1 point, or run a play for 2." }); }
        else cards.show({ side: s, picks: s ? R.defCoach(g, used[1]) : R.coach(g, used[0]), kicks: s ? [] : (g.kicks || []).slice(), flip: !s && R.wide(z), title: s ? "Defense" : downWords(d), sub: needWords(d, s) });   // the strong side goes where the room is: the camera's right is +z, so with the ball right of the middle it is flipped to the left
        paint(); if (s) help("def"); else if (d.down === 4) help("fourth"); else help("cards");
    }
    function picked(id, flip) { const g = game; if (!g || g.state !== "call") return; const s = g.side ? 1 : 0; used[s].push(id); if (used[s].length > 6) used[s].shift(); letGo(); g.choose(s ? { id } : { id, flip: !!flip }); sound.play("button"); deadSaid = false; took = false; paint(); focus(); }
    /** The game stops for a question: a card with one button, then the whole-screen question with the whiteboard. */
    function ask() {
        const g = game, due = R.statTime(g, way, outs, outAt, race); asked = true; pend = { t: cardTitle(g.why, g.side, g.last, way, g.clock), why: g.why, ready: false, own: null };
        if (due) { const sum = (outs % 2 === 1 || !tell_.plan) && R.sumQ(g, sumStd); pend.own = sum || (tell_.plan ? tell_.next(R.numbers(g, way, R.RIVALS[rival].short, drives)) : null) || R.sumQ(g, sumStd); } if (pend.own) { outs++; outAt = g.t; }
        setTimeout(() => { if (dead || !pend || game !== g || G.over) return; pend.ready = true; card(); }, g.t - scoredAt < 2.5 ? 1300 : 250);   // let a score be seen first
    }
    function card() {
        const mine = !game.side, go = btn("pbtn go", "Answer to play", () => { askB.hidden = true; lastRight = null; const q = pend && pend.own; if (q) G.openOwn(q); else G.open(); }), own = pend.own; menu.hidden = true; cards.hide(); call.classList.remove("in");
        askB.replaceChildren(el("b", null, pend.t), el("span", null, mine ? "Right: a big return. You start closer to scoring." : "Right: you pin them deep, far from your end zone."), go); if (own) askB.firstChild.after(el("span", "hpown", "This one is about your own game")); askB.hidden = false; tell(""); letGo(); paint(); setTimeout(() => { try { go.focus({ preventScroll: true }); } catch (e) { /* ok */ } }, 40);
    }
    function resume() {   // the question is done
        if (!pend || !game || way === "walk") return; const ok = lastRight; if (ok == null) { askB.hidden = false; paint(); return; } const g = game, said = ok && pend.own && pend.own.cry ? pend.own.cry + pend.own.a : "", mine = !g.side; pend = null; askB.hidden = true; lastRight = null;
        if (ok) { const f = g.fire[0]; g.heat(0, 1); g.go(true); if (g.fire[0] > f) flames(); else shout(mine ? "Big return!" : "Pinned deep!", said || (g.heatOf[0] === 2 ? "One more right answer and you're on fire" : ""), "gold"); hype = Math.max(hype, 0.8); }
        else { g.go(false); shout(mine ? "Your ball" : "Their ball", mine ? "From the usual spot." : "Go stop them."); }
        paint();
    }
    function flames() { shout("On fire!", "Three right in a row", "fire", 2); sound.play("fire"); if (S) S.hit(0.7); hype = 1; }
    const best = () => clamp(Math.round(Math.max(0, ...((game && game.log) || []))), 0, 110);
    function finish() {
        if (ended != null) return; const g = game, [a, b] = g.score, won = a > b, w = way; ended = won; pend = null; askB.hidden = true; cards.hide(); hype = 1; view.cam = "show"; const far = best(), yards = Math.round((g.log || []).reduce((x, y) => x + y, 0));
        G.happen(["c", far]); if (won) G.happen(["w", w, rival]); G.save(); sound.play(won ? "drums" : "ooh", won ? 2 : 0.6);
        endT = setTimeout(() => { if (dead || game !== g) return; const next = won && rival < R.RIVALS.length - 1 ? "Next up: " + R.RIVALS[rival + 1].nm : won ? "You beat every team." : "Next rival: " + R.RIVALS[nextRival()].nm; endCard(won ? "You win!" : a === b ? "All square" : "Good game", a + " to " + b, [["Total yards", String(yards)], ["Longest play", String(far)], ["Answers in a row", String(st().st)]], next); }, 1700);
    }
    function endCard(t, sub, rows, note_) {
        const dl = el("dl"); rows.forEach(([a, b]) => { const d = el("div"); d.append(el("dt", null, a), el("dd", null, b)); dl.append(d); }); const k = way, again = btn("pbtn go", "Play again", () => begin(k)), r = el("div", "hprow"); r.append(again, btn("pbtn ghost", "Back", () => toWalk()));
        askB.replaceChildren(el("b", null, t), el("span", "big", sub), dl, el("span", null, note_), r); menu.hidden = true; askB.hidden = false; tell(""); letGo(); paint(); try { again.focus({ preventScroll: true }); } catch (e) { /* ok */ }
    }

    /* ---------- what happened on the field ---------- */
    const bump = (t) => { const e = t ? scB : scA; e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); };
    /** Points from the game, never more than what is left since the last right answer. */
    function points(k) { if (way === "walk") return 0; const n = bank().take(R.PTS[k]); if (n) { G.happen(["b", n]); if (race) G.saveSoon(); } else G.keep(); return n; }
    /** One takeaway a play, however many times the ball changes hands in it. */
    const takeaway = () => { if (!took) { took = true; points("take"); } };
    let lostIt = -1;
    function heard(e) {
        const g = game, p = e.p, ours = !!p && p.team === 0; if (S && S.happened) S.happened(e);
        if (e.k === "snap") sound.play("snap"); else if (e.k === "hand" || e.k === "fake") sound.play("touch", 0.7); else if (e.k === "pitch") sound.play("throw", 0.2); else if (e.k === "throw") { sound.play("throw", e.bullet ? 1 : 0.4); hype = Math.max(hype, 0.55); }
        else if (e.k === "catch") { sound.play("catch", 1); if (ours) { hype = Math.max(hype, 0.75); sound.play("cheer", 0.35); } }
        else if (e.k === "drop") { sound.play("ooh", 0.5); if (ours) shout("Dropped", "", "bad", 0.5); } else if (e.k === "swat") { sound.play("touch", 1); if (ours) { shout("Knocked it down!", p.nm, "green"); sound.play("cheer", 0.5); } }
        else if (e.k === "pick") { if (ours) { takeaway(); shout("Picked off!", p.nm + " has it. Run!", "gold", 2); sound.play("cheer", 1); hype = 1; } else { shout("Intercepted", "Go get them", "bad", 2); sound.play("ooh", 1); } }
        else if (e.k === "fumble") { lostIt = p ? p.team : -1; shout("Fumble!", "", ours ? "bad" : "gold", 2); sound.play("ooh", 0.9); hype = 0.9; }
        else if (e.k === "recover") { if (ours && lostIt === 1) { takeaway(); shout("Your ball!", p.nm + " got it", "gold", 2); sound.play("cheer", 0.9); } else if (!ours && lostIt === 0) shout("They got it", "", "bad", 2); lostIt = -1; }
        else if (e.k === "juke" || e.k === "spin") sound.play("whiff"); else if (e.k === "broke") { if (ours) { shout("Broke it!", "", "gold", 0.6); sound.play("cheer", 0.45); hype = Math.max(hype, 0.8); } }
        else if (e.k === "truck") { sound.play("hit", 0.9); if (S) S.hit(0.35); if (ours && e.won) { shout("Right through!", "", "gold"); hype = Math.max(hype, 0.85); sound.play("ooh", 0.7); } } else if (e.k === "stiff") { sound.play("hit", 0.35); if (ours && e.won) shout("Not today!", "", "gold", 0.6); }
        else if (e.k === "hurdle") { sound.play("whiff"); if (ours) { shout("Up and over!", "", "gold"); sound.play("ooh", 0.9); hype = Math.max(hype, 0.9); } } else if (e.k === "dive") sound.play("whiff");
        else if (e.k === "hit") { const h = clamp(Number.isFinite(e.hard) ? e.hard : 0.5, 0.1, 1); sound.play("hit", h); if (h > 0.72) { if (S) S.hit(h * 0.6); if (ours) { shout("Big hit!", "", "gold", 0.8); sound.play("ooh", 0.8); hype = Math.max(hype, 0.85); } } }
        else if (e.k === "tackle") sound.play("hit", 0.4); else if (e.k === "block") sound.play("hit", 0.12);
        else if (e.k === "sack") { sound.play("hit", 0.85); if (ours) { points("sack"); shout("Sack!", p.nm, "gold", 2); sound.play("cheer", 0.9); if (S) S.hit(0.5); hype = 1; } else shout("Sacked", "Throw it sooner", "bad"); }
        else if (e.k === "first") { if (e.team === 0) { points("first"); shout("First down!", "", "green"); sound.play("drums", 1); sound.play("cheer", 0.5); hype = Math.max(hype, 0.8); help("yellow"); } }
        else if (e.k === "td") { const us = e.team === 0; scoredAt = g.t; hype = 1; if (us) { points("td"); sound.play("drums", 2); if (S) S.hit(0.8); } sound.play("cheer", us ? 1 : 0.3); bump(e.team); shout("Touchdown!", (us ? "" : "For " + R.RIVALS[rival].short + ". ") + (p ? p.nm : "") + (us && e.yards ? ", " + plural(Math.round(e.yards), "yard") : ""), us ? "gold" : "bad", 2); }
        else if (e.k === "try") { bump(e.team); shout(e.good ? (e.pts === 2 ? "2 more points!" : "It's good!") : "No good", "", (e.team === 0) === !!e.good ? "green" : "bad"); sound.play(e.good && !e.team ? "cheer" : "ooh", 0.6); }
        else if (e.k === "fg") { const us = e.team === 0; scoredAt = e.good ? g.t : scoredAt; if (us && e.good) points("fg"); if (e.good) bump(e.team); shout(e.good ? "It's good!" : "No good", e.dist ? plural(Math.round(e.dist), "yard") : "", us === !!e.good ? "gold" : "bad", 2); sound.play(us === !!e.good ? "cheer" : "ooh", 0.9); hype = 0.95; }
        else if (e.k === "punt") sound.play("kick", 1); else if (e.k === "safety") { bump(e.team); shout("Safety!", "2 points", e.team === 0 ? "gold" : "bad", 2); }
        else if (e.k === "whistle") sound.play("whistle", e.n || 1); else if (e.k === "quarter") { if (e.q > 1) shout(e.q > 4 ? "Overtime" : "Quarter " + e.q, "", "small", 0.8); } else if (e.k === "half") shout("Half time", "", "small");
        else if (e.k === "turnover") { if (g.last && !["pick", "fumble", "punt", "fg"].includes(g.last.k)) shout(e.team === 0 ? "Your ball!" : "Turned it over", e.team === 0 ? "You stopped them" : "", e.team === 0 ? "gold" : "bad", 2); if (e.team === 0) sound.play("cheer", 0.8); }
        else if (e.k === "dead") { const l = e.last || g.last, w = !deadSaid && playWords(l); deadSaid = true; if (w) { const y = l.yards || 0, us = !g.side; shout(us && y >= 20 ? "Big play!" : w[0], us && y >= 20 ? w[0] : w[1], us && y >= 20 ? "gold" : "small", us && y >= 20 ? 2 : 0.5); if (us && y >= 20) sound.play("cheer", 0.8); } }
        else if (e.k === "fire") { if (e.team === 1) shout("They're heating up", "", "bad"); } else if (e.k === "switch") sound.play("flip"); else if (e.k === "wide") { const c = (g.catchers || []).find((x) => x.p === p); if (c) { const t = tags[c.n - 1]; t.classList.remove("ping"); void t.offsetWidth; t.classList.add("ping"); } }
        else if (e.k === "end" && way !== "walk") finish();
        if (["td", "fg", "try", "safety", "score", "turnover", "first", "quarter"].includes(e.k)) paint();
    }

    /* ---------- the score bug, the flames, the numbers over the receivers, the bars at the foot ---------- */
    const clock = () => { const c = game.clock || {}, t = Math.max(0, Math.ceil(c.left)); return Number.isFinite(t) ? Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2) : ""; };
    function paint() {
        if (dead) return; const g = game, playing = way !== "walk" && !!g; bug.hidden = !playing; left.hidden = !playing; play.hidden = !S || (race && playing) || !menu.hidden || G.asking || !stop.hidden;
        if (playing) {
            const v = R.RIVALS[rival], d = g.drive || {}, c = g.clock || {}, on = g.state === "kick" || (g.kick && g.state !== "call"); nmA.textContent = R.CLUB.short; nmB.textContent = v.short; scA.textContent = g.score[0]; scB.textContent = g.score[1]; wrapA.classList.toggle("has", !g.side); wrapB.classList.toggle("has", !!g.side);
            dn.textContent = g.state === "over" ? "Final" : g.try ? "Extra points" : on && g.kick ? (g.kick.k === "punt" ? "Punt" : plural(Math.round(g.kick.dist), "yard") + " kick") : downWords(d); const q = race ? G.clockText() : way === "ot" ? "Overtime" : way === "drill" ? clock() : "Q" + Math.min(4, c.q || 1) + " " + clock(); at.textContent = [q, g.try ? "" : spotWords(g.side ? 100 - d.yard : d.yard)].filter(Boolean).join(" · ");
            bug.setAttribute("aria-label", nmA.textContent + " " + scA.textContent + ", " + v.nm + " " + scB.textContent + ". " + dn.textContent + ". " + at.textContent + (g.side ? ". Their ball" : ". Your ball")); const M_ = clamp(g.mo || 0, -1, 1); moI.style.transform = "scaleX(" + Math.abs(M_).toFixed(3) + ")"; moI.className = M_ < 0 ? "a" : "b"; bug.classList.toggle("third", d.down >= 3 && !g.try);
            const hot = g.fire[0] > 0, n = hot ? 3 : g.heatOf[0]; fl.forEach((f, i) => f.classList.toggle("on", i < n)); left.classList.toggle("hot", hot); heatT.textContent = hot ? "On fire" : "Heat"; left.setAttribute("aria-label", hot ? "On fire" : n + " of 3 heat");
        }
        const back = playing && !race ? "Stop this game" : "Leave"; out.setAttribute("aria-label", back); out.title = back; root.classList.toggle("touch", touch); root.classList.toggle("picking", cards.open); const no = !g || !S || busy() || cards.open; pad.hidden = foot.hidden = tagBox.hidden = no;
    }
    /** What the numbers over the heads must keep off: the bar, the stick, the buttons that are showing. */
    let fence = [];
    function fences() { const t = performance.now(); if (t - fenceAt < 200) return fence; fenceAt = t; const o = root.getBoundingClientRect(), box = (e) => { if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width ? [r.left - o.left - 5, r.top - o.top - 5, r.right - o.left + 5, r.bottom - o.top + 5] : null; }; fence = [box(touch ? stickEl : null), ...PADS.map((d) => box(pads[d.k])), box(who.hidden ? null : foot), box(hint)].filter(Boolean); const b = bar.getBoundingClientRect(); fence.push([0, -99, o.width, b.bottom - o.top + 5]); return fence; }
    function drawTags() {
        const g = game, l = g.catchers || [], on = l.length && !tagBox.hidden && (g.state === "line" || g.pocket) && S.project; if (!on) { for (const t of tags) if (!t.hidden) t.hidden = true; return; } const W = root.clientWidth || innerWidth, H = root.clientHeight || innerHeight, size = touch ? 48 : 42, pts = []; for (const c of l) { const q = S.project([c.p.x, TALL * (c.p.big || 1) + (c.p.y || 0), c.p.z]); if (q && q[2] && Number.isFinite(q[0])) pts.push({ n: c.n, x: q[0], y: q[1] - size * 0.62, open: c.open }); }
        const at_ = placeTags(pts, W, H, fences(), size), m = g.meter && g.meter.k === "throw" ? g.meter : null; tags.forEach((t, i) => { const p = at_.find((x) => x.n === i + 1); if (t.hidden === !!p) t.hidden = !p; if (!p) return; t.style.transform = "translate(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px) translate(-50%,-50%)"; t.classList.toggle("open", p.open > 0.6 && g.state !== "line"); t.classList.toggle("wait", g.state === "line"); t.style.setProperty("--v", m && m.n === p.n ? m.v.toFixed(2) : 0); const w = padOn && !touch ? THROW[i].t : String(i + 1); if (t.firstChild.textContent !== w) t.firstChild.textContent = w; });
    }
    function drawFoot() {
        const g = game, p = g.me, M_ = g.meter, K = g.kick && g.kick.team === 0 && (g.kick.phase === "aim" || g.kick.phase === "run") ? g.kick : null, name = p && !K ? p.nm : ""; if (who.textContent !== name) who.textContent = name; who.hidden = !name; const v = K ? (K.pow || (M_ && M_.v) || 0) : M_ && M_.k === "throw" ? M_.v : null; power.hidden = v == null; if (v != null) { fill.style.transform = "scaleX(" + clamp(v, 0.02, 1).toFixed(3) + ")"; mark.hidden = !K || !(K.need > 0); if (K) mark.style.left = clamp(K.need, 0, 1) * 100 + "%"; }
        swing.hidden = !K; if (K) { needle.style.left = 50 + clamp(K.swing || 0, -1, 1) * 47 + "%"; needle.className = Math.abs(K.swing || 0) < 0.25 ? "ok" : ""; }
    }
    function buttons() { const d = game.does || {}; for (const x of PADS) label(x, d[x.k] || null); thr.hidden = touch || !game.pocket || !(game.catchers || []).length; }
    /** Hints, at the moment they matter. */
    function coach() {
        const g = game, d = g.does || {}, me = g.me, has = me && me.ball, near = me && g.players.some((p) => p.team !== me.team && !p.eng && Math.hypot(p.x - me.x, p.z - me.z) < 330), l = Object.values(d); if (g.state === "kick") { if (g.kick && g.kick.team === 0 && g.kick.phase === "aim") help("kick"); return; } if (g.state === "line") { if (g.ready && !g.side) help("snap"); return; } if (g.state !== "live") return;
        if (g.side === 0 && has) { if (l.includes("keep")) return void help("keep"); if (l.includes("pitch")) return void help("pitch"); if (g.pocket && (g.catchers || []).length) return void oneOf("throw", "bullet", "scram"); if (near) return void oneOf(...["juke", "spin", "truck", "hurdle"].filter((k) => l.includes(k))); return void help("run"); }
        if (l.includes("keep")) return void help("keep"); if (g.side === 1 && !has) { if (l.includes("jump") && g.aim) return void help("jump"); oneOf("tackle", ...(l.includes("switch") ? ["switch"] : [])); }
    }

    /* ---------- the loop ---------- */
    function read(gp) {
        const o = { x: 0, z: 0, run: false, act: false, f: false, e: false, r: false, q: false, n: 0 }; if (busy() || cards.open || G.paused()) { tapped.clear(); return o; }
        let x = (keys.has("rt") ? 1 : 0) - (keys.has("lt") ? 1 : 0), y = (keys.has("up") ? 1 : 0) - (keys.has("dn") ? 1 : 0); o.run = keys.has("run");
        if (stick) { x = stick.x; y = -stick.y; o.run = Math.hypot(x, y) > 0.93; } else if (!x && !y && gp) { x = gp.x; y = gp.y; }
        const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } if (x || y) { const [wx, wz] = S.way ? S.way(x, y) : [y, x]; o.x = wx; o.z = wz; }
        for (const d of PADS) o[d.k] = keys.has(d.k) || tapped.has(d.k) || !!(gp && gp[d.k]); for (let n = 1; n <= 5; n++) if (keys.has("n" + n) || tapped.has("n" + n)) o.n = n; if (gp && !o.n) o.n = gp.n; if (gp && gp.run) o.run = true; tapped.clear(); return o;
    }
    /** Behind the menu the practice plays by itself, so there is something to look at. */
    function demo(dt) {
        const g = game, o = { x: 0, z: 0, run: false, act: false, f: false, e: false, r: false, q: false, n: 0 }; demoT += dt; if (g.state === "call") { const l = (g.menu || []); if (l.length) g.choose({ id: l[Math.floor(Math.random() * Math.min(9, l.length))], flip: Math.random() < 0.5 }); demoT = 0; } else if (g.state === "line") { o.act = !!g.ready && demoT > 1.6 && Math.floor(demoT * 8) % 2 === 0; } else if (g.state === "live") { if (g.pocket && (g.catchers || []).length && !(g.me && g.me.x > (g.los || 0))) { const c = g.catchers.slice().sort((a, b) => b.open - a.open)[0]; if (c && c.open > 0.55 && demoT % 0.9 < 0.12) o.n = c.n; } else { o.x = 1; o.run = true; } } return o;
    }
    /** One moment of play: what is pressed, the game, what it said happened, and whether it is waiting for a play or a question. */
    function step(dt) {
        const show_ = way === "walk" && !menu.hidden; if (G.asking || G.paused() || G.over || (!menu.hidden && !show_)) return false; const g = game, gp = gamepad(); padKeys(gp); g.step(dt, show_ ? demo(dt) : read(gp)); for (const e of g.take()) if (!show_) heard(e); else if (S.happened) S.happened(e); if (g !== game || show_) return true;
        if (hintOf && g.state !== hintOf) { tell(""); hintWait = 0.6; }
        const d = g.drive; if (d && way !== "walk" && d.team === 0) { if (driveOf !== "0") drives++; driveOf = "0"; } else if (d) driveOf = "1";
        if (way !== "walk" && !g.ask) asked = false; if (g.ask && !asked && !pend && way !== "walk") ask(); else if (g.ask && way === "walk") g.go(false); if (g.state === "over" && way !== "walk") finish();
        if (g.state === "call" && !g.ask && !pend && ended == null) { if (!cards.open && !busy()) openCards(); } else if (cards.open) { cards.hide(); paint(); }
        const K = g.kick && g.state !== "call"; view.cam = ended != null ? "show" : g.state === "break" && g.last && g.last.td && g.t - scoredAt < 4 ? "td" : g.state === "kick" || K ? "kick" : way === "walk" ? "walk" : "play"; return true;
    }
    function show(dt, run) {
        const g = game, big = way !== "walk" && g.side === 1 && (g.drive || {}).down >= 3, floor_ = (way === "walk" ? 0.2 : 0.32) + clamp(g.mo || 0, -1, 1) * 0.12 + (big ? 0.3 : 0); hype = Math.max(floor_, hype - dt * 0.13); view.hype = hype; sound.crowd(hype); if (big && run && g.state === "line" && (stampT -= dt) <= 0) { stampT = 1.7; sound.play("stamp"); }
        if (S.draw(game, run ? dt : 0.0001, view)) { const t = performance.now(); if (drawn && S.keep) S.keep(t - drawn); drawn = t; } if (!pad.hidden) { buttons(); drawFoot(); } drawTags();
    }
    function loop(t) {
        raf = 0; if (dead) return; raf = requestAnimationFrame(loop); if (root.bench.hold) return; if (document.hidden) { last = drawn = 0; if (S && S.idle) S.idle(); return; } const ms = last ? t - last : 16; last = t; if (!S || !game || held) return;
        /* a slow picture doesn't mean slow motion: up to three short moments of play for one picture */
        let owe = Math.min(0.1, ms / 1000), dt = 0, run = false; while (owe > 0.001) { const d = Math.min(1 / 30, owe); run = step(d) || run; dt += d; owe -= d; } show(dt, run);
        hintWait -= dt; if (hintT > 0) { hintT -= dt; if (hintT <= 0) hint.hidden = true; } over3 += dt; if (over3 > 0.2) { over3 = 0; paint(); if (!busy() && !cards.open) coach(); }
    }
    function fit() { if (dead) return; const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; root.classList.toggle("slim", w < 760 && h > w * 0.9); root.classList.toggle("low", h < 560); fenceAt = 0; if (S) S.size(w, h); }
    const ro = new ResizeObserver(fit);

    /* ---------- the picture: the full stadium, or the light view (js/snapSoft.js, no graphics chip needed). A game never waits for one: if the browser takes the stadium's graphics away, the light view has the next
       picture and play goes on. It stays for that visit: a browser that loses its graphics twice in a few minutes turns 3D off for the whole site for a while. Later visits try the plainest stadium, and one that
       stops too means the light view for a few days. A pick in the menu wins. Only the pick or what happened is kept, on this device. As in js/kickPlay.js. ---------- */
    const forced = () => { try { return localStorage.getItem("anchor-3d") === "force"; } catch (e) { return false; } };   // previews and tests, as in js/char3d.js
    let busy3d = null, soft = false, note = "", going = null; const DAY = 864e5, SOON = 15 * 6e4, mem = { get() { try { const v = JSON.parse(localStorage.getItem(PIC)); return v && v.v === 1 && Date.now() < v.to ? v : {}; } catch (e) { return {}; } }, set(k, days) { try { if (k) localStorage.setItem(PIC, JSON.stringify({ v: 1, k, at: Date.now(), to: Date.now() + days * DAY })); else localStorage.removeItem(PIC); } catch (e) { /* private window */ } } };
    const room = () => ({ w: root.clientWidth || innerWidth, h: root.clientHeight || innerHeight });
    /** Make picture maker n the one in use, on canvas c, in the middle of whatever is going on. */
    function take(n, c) { const was = S, old = cv, had = document.activeElement === old; S = n; if (c !== old) { old.replaceWith(c); cv = c; } if (was) { n.lens.copy(was.lens); try { was.end(); } catch (e) { /* its graphics are gone already */ } } drawn = 0; stop.hidden = true; fit(); if (game) { n.cast(game); colors(); } if (had) focus(); if (!menu.hidden) openMenu(); }
    /** The light view: the same stadium and players, drawn without the graphics chip. */
    const light = () => going || (going = (async () => {
        const was = S, c = canvas(); let n = null; try { const X = await import("./snapSoft.js?v=1"), [home, away] = R.kitsFor(nextRival()); n = await X.openSoft(c, { ...room(), calm: quiet, home, away }); } catch (e) { console.warn("The light view didn't open:", e); } if (dead || S !== was) { if (n) n.end(); return; } if (n) take(n, c); else noPicture();
    })().finally(() => { going = null; }));
    /** Build the stadium off to the side. lite: the plainest one. Resolves to it once it has drawn, and throws when it can't. */
    async function build(lite) {
        const job = (busy3d = { off: false }), c = canvas(), n = navigator.hardwareConcurrency || 4, rich = n >= 8 && !touch && !lite, level = lite ? 2 : rich ? 0 : n >= 4 ? 1 : 2; let made = null, open_ = false; const rest = () => new Promise((r, no) => setTimeout(() => (job.off || dead ? no(new Error("called off")) : r()), 0)), cap = setTimeout(() => { if (!forced()) job.off = true; }, 45e3);
        try {
            const X = await import("./snapScene.js?v=1"); if (dead) throw new Error("closed"); const [home, away] = R.kitsFor(nextRival());
            made = await X.openSnap(c, { ...room(), rest, level, step: lite ? 4 : 2, best: lite ? 3 : rich ? 0 : level < 2 ? 1 : 2, sharp: window.devicePixelRatio || 1, force: forced(), calm: quiet, home, away, lost() { if (open_ && !dead && S === made) gone("lost"); }, slow() { if (!dead && S === made) gone("slow"); } });
            await made.warm(game || practice(), view); if (dead || job.off) throw new Error("called off"); open_ = true; return [made, c];
        } catch (e) { if (made) made.end(); throw e; } finally { clearTimeout(cap); if (busy3d === job) busy3d = null; }
    }
    /** The stadium stopped, or this computer can't keep up with it. */
    function gone(why) { mem.set(why === "slow" || mem.get().k === "lite" ? "flat" : "lite", 3); console.warn("The stadium stopped: " + why); held = why !== "slow"; if (held) { letGo(); tell("One moment. Your game is safe.", 9); } light().then(() => { if (dead || !stop.hidden) return; held = false; last = 0; tell(why === "slow" ? "Light view now, so the game keeps up. You can change it under Play." : "Your game is safe. Keep playing.", 7); }); }
    /** They asked for the full stadium: it is built while the game goes on, and takes over when it is ready. */
    async function full() {
        const say = (t) => { note = t; if (menu.hidden) tell(t, 7); else openMenu(); }; if (busy3d || dead) return; if (!chip()) { say("This browser isn't showing 3D right now. Try again in a few minutes."); return; } const lite = soft || mem.get().k === "lite";
        try { const [n, c] = await build(lite); if (dead) { n.end(); return; } note = ""; mem.set(lite && !soft ? "lite" : "", 3); take(n, c); } catch (e) { console.warn("The stadium didn't open:", e); if (dead) return; if (e.message === "called off") { if (!menu.hidden) openMenu(); return; } mem.set("flat", 3); say("This computer can't draw the full stadium. The light view plays the same."); }
    }
    /** Not even the light view: a card, and the game is still there to go back to. */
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
        /* after "Try again" the game, and its card, are where they were */
        root.classList.remove("shut"); held = false; fit(); if (!game) { if (race) { toWalk(false); begin("game"); } else toWalk(true); } else { cast(game); if (pend && pend.ready) card(); else if (way === "walk" && !cards.open) openMenu(); paint(); }
        G.ready(); if (!raf) { ro.observe(root); raf = requestAnimationFrame(loop); } if (menu.hidden && askB.hidden) focus();
    }
    root.bench = {   // for the checks in tools/arena
        peek: () => ({ game, S, way, view, G, pend, rival, cards }), keys, begin, go(ok) { lastRight = ok; askB.hidden = true; if (ok) bank().right(); resume(); }, tap(k) { tapped.add(k); }, heard, tags: placeTags,
        run(secs, draw = true) { for (let i = 0; i < secs * 60; i++) step(1 / 60); if (draw) show(1 / 60, true); paint(); },
    };
    open();
    return { el: root, state: () => G, view(v) { G.view(v); }, stop() { if (dead) return; dead = true; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener("keydown", down); document.removeEventListener("keyup", up); window.removeEventListener("blur", letGo); clearTimeout(shout.t); clearTimeout(endT); sound.stop(); G.stop(); if (busy3d) busy3d.off = true; if (S) S.end(); }, peek: () => ({ game, S, way, view }) };
}
