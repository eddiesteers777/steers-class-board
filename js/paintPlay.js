/* ==========================================
   Anchor Board — Paint Pier on a student's screen (Dec 27 2026): the controls, what shows over the yard, and the question.
   js/paintCore.js has the rules, js/paintStage.js draws, js/paintNet.js talks to classmates. The question is every
   own-pace game's (js/soloGame.js): the whole screen, the whiteboard, the problem in the corner.
     mountPaint(U, m) -> { el, state(), view(m), stop() }     U and m: js/soloPage.js in the Arcade, js/arenaPlay.js in class.
   In class m.pp is { mt (which match), seats, skill } and U.yard(mt) is the channel to the others in it; without them it
   is a practice match against computer players.
========================================== */
import * as C from "./paintCore.js?v=1";
import { makeStage } from "./paintStage.js?v=1";
import { makeNet } from "./paintNet.js?v=1";
import { soloGame } from "./soloGame.js?v=10";

const NS = "http://www.w3.org/2000/svg";
const ICONS = {
    drop: '<path d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z"/>', reload: '<path d="M20 11a8 8 0 1 0-2.4 6"/><path d="M20 5v6h-6"/>', jump: '<path d="m6 11 6-6 6 6"/><path d="M12 5v14"/>',
    duck: '<path d="m6 13 6 6 6-6"/><path d="M12 5v14"/>', aim: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    sound: '<path d="M5 9v6h3l5 4V5L8 9H5z"/><path d="M16.5 9a4 4 0 0 1 0 6"/>', mute: '<path d="M5 9v6h3l5 4V5L8 9H5z"/><path d="m16.5 9.5 5 5M21.5 9.5l-5 5"/>', pause: '<path d="M9 5v14M15 5v14"/>',
};
const icon = (k) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "wkic"); s.innerHTML = ICONS[k]; return s; };
const KEY_SENS = "anchor-paint-sens";

export function mountPaint(U, m0) {
    const { el, btn, ST } = U, root = el("div", "wickg paintg"), canvas = el("canvas", "wkmap");
    canvas.tabIndex = 0; canvas.setAttribute("role", "application"); canvas.setAttribute("aria-label", "Paint Pier. W A S D to move, the mouse or trackpad to aim, click or F to shoot, R to reload, E to answer a question."); root.append(canvas);
    let T = null, stage = null, match = null, me = null, net = null, yard = null, dead = false, raf = 0, last = 0, acc = 0, on = false, locked = false, touchy = false, pendT = 0, why = "", askAt = 0, hurt = 0, hitMark = 0, hitHead = false, feedList = [], yaw = 0, pitch = 0, skillKey = "easy", teamsOn = true, menu = true, seenSweet = 0, board = null;
    const keys = new Set(), fireHeld = { mouse: false, key: false, touch: false }, stick = { x: 0, y: 0, id: null }, look = { id: null, x: 0, y: 0 }, pressed = { jump: false, reload: false, duck: false };
    const cls = m0.pp && U.yard ? m0.pp : null;
    let names = [C.TEAMS[0].n, C.TEAMS[1].n], seatsAs = "";
    let sens = Math.max(0.3, Math.min(3, +(U.store.get(KEY_SENS) || 1) || 1));

    const G = soloGame(U, m0, {
        key: "paint", rules: C, root,
        words: { loading: "Filling the paint…", back: () => (me && (me.frozen || why === "dry") ? "Look at the yard" : "Back to the game"), backTip: "Back to the yard", right: () => (why === "frozen" ? "Right! You're back in" : "Right! Paint filled"), streak: (n) => n + " in a row", lost: "Keep playing. Your answers are safe on this Chromebook.", over: "Time!", overSub: "Nice shooting. Look up at the board." },
        chip() { const c = el("span", "pchip ptneed"); c.append(icon("drop"), el("span", null, why === "frozen" ? "Right answer: back in the game" : why === "dry" ? "Right answer: a full tank" : "Right answer: fills your tank")); return c; },
        flush() {}, reset() {},
        opened() { release(); unlock(); if (me && !me.frozen) me.busy = true; ov.hidden = true; },
        closed() {
            if (!me || !match) return;
            if (why === "ok") { if (me.frozen) C.thaw(match, me); else { C.refill(me); me.busy = false; me.shield = 1.2; } yaw = me.yaw; pitch = me.pitch; why = ""; U.sfx("start"); }
            else if (why !== "frozen" && why !== "dry") me.busy = false;
            if (on && !G.over) { lock(); canvas.focus({ preventScroll: true }); }
            hud(); overlay();
        },
        answered(r) { G.saveSoon(); if (r.ok) { why = "ok"; setTimeout(() => { if (G.asking) G.close(); }, 0); } },   // saveSoon: at most one save each 15 seconds
        finish() { release(); unlock(); if (match) match.live = false; U.sfx("win"); }, paint: () => hud(), heard(d) { board = d; },
    });

    /* ---------- what shows over the yard ---------- */
    const bar = el("div", "wkbar"), left = el("div", "wkglass ptscore"), mid = el("div", "ptteams"), side = el("div", "wkglass wkside");
    const pts = el("span", "wkpts"), ptsB = el("b", null, "0"), tagB = el("small", null, ""); pts.append(ptsB, tagB); left.append(pts);
    const tm = el("span", "wktime"), tmB = el("b"); tm.append(icon("clock"), tmB);
    const snd = btn("wksnd", null, () => { U.store.set("mute", U.store.get("mute") === "1" ? "" : "1"); sound(); U.sfx("tap"); }), stopB = btn("wksnd", null, () => pause()); stopB.append(icon("pause")); stopB.setAttribute("aria-label", "Pause"); side.append(tm, snd, stopB);
    const sound = () => { const m = U.store.get("mute") === "1"; snd.replaceChildren(icon(m ? "mute" : "sound")); snd.setAttribute("aria-label", m ? "Sound is off" : "Sound is on"); }; sound();
    bar.append(left, mid, side);
    const cross = el("div", "ptcross"); for (let i = 0; i < 4; i++) cross.append(el("i")); const dot = el("b"), ring = el("s"); cross.append(dot, ring);
    const tags = el("div", "pttags"), feed = el("div", "ptfeed"), flash = el("div", "pthurt"), note = el("div", "ptnote"); note.setAttribute("role", "status"); feed.setAttribute("aria-live", "polite");
    const ammo = el("div", "wkglass ptammo"), pips = el("div", "ptpips"), tank = el("span", "pttank"), rl = el("div", "ptreload"), rlFill = el("i"), rlSweet = el("u"), rlTxt = el("span", null, "Press R again in the gold");
    for (let i = 0; i < C.TUNE.mag; i++) pips.append(el("i")); rl.hidden = rlTxt.hidden = true; rl.append(rlSweet, rlFill); rlSweet.style.left = C.TUNE.sweetAt * 100 + "%"; rlSweet.style.width = (C.TUNE.sweetTo - C.TUNE.sweetAt) * 100 + "%";
    const fill = btn("ptfill", null, () => ask("fill")); fill.append(icon("drop"), el("span", null, "Fill up"), el("kbd", null, "E")); ammo.append(pips, tank, rl, rlTxt, fill);
    const ov = el("div", "ptover"); ov.hidden = true;
    const pad = el("div", "ptpad"), tb = (k, label, down, up) => { const b = el("button", "ptbtn " + k); b.type = "button"; b.append(icon(k === "fire" ? "drop" : k)); b.setAttribute("aria-label", label); b.addEventListener("pointerdown", (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } down(e); }); const stop = (e) => up && up(e); b.addEventListener("pointerup", stop); b.addEventListener("pointercancel", stop); return b; };
    const knob = el("div", "ptstick"), nub = el("i"); knob.append(nub);
    const fireB = tb("fire", "Shoot", (e) => { fireHeld.touch = true; look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }, () => { fireHeld.touch = false; look.id = null; });
    fireB.addEventListener("pointermove", (e) => drag(e));
    pad.append(knob, fireB, tb("jump", "Jump", () => { pressed.jump = true; }, () => { pressed.jump = false; }), tb("reload", "Reload", () => { pressed.reload = true; }), tb("duck", "Duck", () => { pressed.duck = !pressed.duck; }));
    root.append(flash, tags, cross, bar, feed, note, ammo, pad, ov, G.cover);

    /* ---------- controls ---------- */
    const aim = (dx, dy, k) => { yaw -= dx * k * sens; pitch = Math.max(-1.3, Math.min(1.3, pitch - dy * k * sens)); };
    function drag(e) { if (look.id !== e.pointerId) return; aim(e.clientX - look.x, e.clientY - look.y, 0.0065); look.x = e.clientX; look.y = e.clientY; }
    let noLock = !canvas.requestPointerLock;   // some frames don't let a page catch the pointer: then drag to look, and a click shoots
    const onNoLock = () => { if (!noLock) { noLock = true; if (on) say("Drag to look, click to shoot"); } };
    const lock = () => { if (noLock || touchy || document.pointerLockElement === canvas || !canvas.requestPointerLock) return; try { const p = canvas.requestPointerLock({ unadjustedMovement: false }); if (p && p.catch) p.catch((e) => { if (e && e.name !== "NotSupportedError") onNoLock(); }); } catch (e) { onNoLock(); } };
    const unlock = () => { if (document.pointerLockElement === canvas) { mine = true; document.exitPointerLock(); } };
    let mine = false;
    let lockedAt = 0; const onLock = () => { const had = locked; locked = document.pointerLockElement === canvas; if (locked) lockedAt = performance.now(); if (had && !locked && !mine && on && !G.asking && !G.over) pause(); mine = false; };
    const onMouse = (e) => { const x = e.movementX || 0, y = e.movementY || 0; if (locked && performance.now() - lockedAt > 120 && Math.abs(x) < 300 && Math.abs(y) < 300) aim(x, y, 0.0023); };   // the first moves after the pointer is caught can jump
    const goTouch = () => { if (!touchy) { touchy = true; root.classList.add("touch"); } };
    canvas.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch") {
            goTouch(); const r = canvas.getBoundingClientRect(); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
            if (e.clientX - r.left < r.width * 0.45) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; knob.style.left = e.clientX - r.left + "px"; knob.style.top = e.clientY - r.top + "px"; knob.classList.add("on"); } else { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
            return;
        }
        canvas.focus({ preventScroll: true });
        if (!on || G.asking) return; if (!locked) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; if (!noLock) { lock(); return; } } if (e.button === 0) fireHeld.mouse = true;   // the click that catches the pointer doesn't shoot
    });
    canvas.addEventListener("pointermove", (e) => {
        if (stick.id === e.pointerId) { const dx = e.clientX - stick.ox, dy = e.clientY - stick.oy, l = Math.hypot(dx, dy), k = l > 56 ? 56 / l : 1; stick.x = (dx * k) / 56; stick.y = (dy * k) / 56; nub.style.transform = "translate(" + dx * k + "px," + dy * k + "px)"; }
        else if (!locked) drag(e);
    });
    const lift = (e) => { if (stick.id === e.pointerId) { stick.id = null; stick.x = stick.y = 0; nub.style.transform = ""; knob.classList.remove("on"); } if (look.id === e.pointerId) look.id = null; if (e.pointerType !== "touch") fireHeld.mouse = false; };
    canvas.addEventListener("pointerup", lift); canvas.addEventListener("pointercancel", lift); canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    const USED = new Set(["w", "a", "s", "d", "f", "j", "r", "e", "c", "p", " ", "shift", "arrowleft", "arrowright", "arrowup", "arrowdown"]);
    function onKey(e) {
        const k = e.key.toLowerCase(), down = e.type === "keydown";
        if (!down) { keys.delete(k); if (k === "f" || k === "j") fireHeld.key = false; return; }
        if (dead || !root.isConnected || G.asking || G.over || e.ctrlKey || e.metaKey || e.altKey || !USED.has(k)) return;
        const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return; if (t && t.tagName === "BUTTON" && (k === " " || k === "enter")) return;
        e.preventDefault(); if (!on) return; if (e.repeat) return; keys.add(k);
        if (k === "f" || k === "j") fireHeld.key = true; else if (k === "r") pressed.reload = true; else if (k === "e") ask(me.frozen ? "frozen" : me.tank <= 0 ? "dry" : "fill"); else if (k === "p") pause();
    }
    const blur = () => release(); const release = () => { keys.clear(); fireHeld.mouse = fireHeld.key = fireHeld.touch = false; pressed.jump = pressed.reload = false; stick.x = stick.y = 0; };
    document.addEventListener("pointerlockchange", onLock); document.addEventListener("pointerlockerror", onNoLock); document.addEventListener("mousemove", onMouse); window.addEventListener("keydown", onKey); window.addEventListener("keyup", onKey); window.addEventListener("blur", blur);
    const onUp = () => { fireHeld.mouse = false; }; window.addEventListener("mouseup", onUp);

    function ask(reason) {
        if (!me || !on || G.asking || G.over) return;
        if (reason === "fill" && me.tank >= C.TUNE.tank) { say("Your tank is full"); return; }
        why = me.frozen ? "frozen" : me.tank <= 0 ? "dry" : reason; askAt = 0; G.open();
    }
    let noteT = 0; const say = (t, cls) => { note.textContent = t; note.className = "ptnote on" + (cls ? " " + cls : ""); clearTimeout(noteT); noteT = setTimeout(() => { note.className = "ptnote"; }, 1600); };
    function pause() { if (!on || G.asking || G.over) return; on = false; menu = false; release(); unlock(); overlay(); }
    function go() { on = true; menu = false; ov.hidden = true; lock(); canvas.focus({ preventScroll: true }); U.sfx("start"); }

    /** The card over the yard: before the first game, when paused, and when frozen or out of paint with the question closed. */
    function overlay() {
        if (G.over || G.asking || !match) { ov.hidden = true; return; }
        const stuck = on && me && (me.frozen || me.tank <= 0) && !askAt;
        if (on && !stuck) { ov.hidden = true; return; }
        ov.hidden = false; ov.textContent = ""; const card = el("section", "ptcard"); ov.append(card);
        if (stuck) {
            const by = C.byId(match, me.by);
            card.append(el("h2", null, me.frozen ? (by ? by.nm + " froze you" : "You're frozen") : "Out of paint"), el("p", null, me.frozen ? "A right answer gets you back in." : "A right answer fills your tank."));
            const b = btn("pbtn go", "Answer to get back in", () => ask(me.frozen ? "frozen" : "dry")); card.append(b); b.focus(); return;
        }
        card.append(el("h2", null, "Paint Pier"));
        if (menu) {
            card.append(el("p", null, "Two hits freeze a player, one to the head. A right answer brings you back."));
            const seg = (label, list, now, set) => { const g = el("div", "ptseg"); g.setAttribute("role", "radiogroup"); g.setAttribute("aria-label", label); list.forEach(([v, n]) => { const b = btn(v === now ? "on" : "", n, () => { set(v); overlay(); }); b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(v === now)); g.append(b); }); const row = el("div", "ptrow"); row.append(el("span", null, label), g); card.append(row); };
            if (!cls) {
                seg("Game", [[true, "Teams"], [false, "Free for all"]], teamsOn, (v) => { teamsOn = v; newMatch(); });
                seg("Computer players", Object.entries(C.SKILLS).map(([k, s]) => [k, s.n]), skillKey, (v) => { skillKey = v; newMatch(); });
            } else card.append(el("p", "ptteam", match.teams ? "You're on " + names[me.team] : "Free for all"));
        }
        const keysRow = el("div", "ptkeys"); (touchy ? [["Left thumb", "move"], ["Right thumb", "aim"], ["Paint button", "shoot"], ["Reload", "tap again in the gold"]] : [["W A S D", "move"], ["Mouse or trackpad", "aim"], ["Click or F", "shoot"], ["R", "reload, R again in the gold"], ["Space", "jump"], ["Shift", "sprint"], ["C", "duck or slide"], ["E", "fill your tank"]]).forEach(([k, v]) => { const d = el("div"); d.append(el("kbd", null, k), el("span", null, v)); keysRow.append(d); }); card.append(keysRow);
        const slide = el("label", "ptsens"), inp = el("input"); inp.type = "range"; inp.min = "0.3"; inp.max = "3"; inp.step = "0.1"; inp.value = String(sens); inp.oninput = () => { sens = +inp.value; U.store.set(KEY_SENS, String(sens)); }; slide.append(el("span", null, "Aim speed"), inp); card.append(slide);
        const b = btn("pbtn go ptgo", menu ? "Play" : "Keep playing", go); card.append(b); b.focus({ preventScroll: true });
    }

    /* ---------- the match ---------- */
    function newMatch() {
        const seed = Math.floor(Math.random() * 1e9) + 1;
        if (net) net = null;
        match = C.makeMatch({ teams: cls ? cls.teams : teamsOn, seed });
        if (cls) {
            yard = yard || U.yard(cls.mt); net = makeNet({ match, seats: cls.seats, meId: U.ST.uid, skill: cls.skill, channel: yard }); me = C.byId(match, U.ST.uid); seatsAs = JSON.stringify(cls.seats); if (cls.names) names = cls.names; yard.hear((all) => { if (net) net.hear(all); });
        } else {
            me = C.addPlayer(match, { id: "me", nm: m0.nm || "You", team: 0, lk: U.myLook(m0) || "" });
            const n = match.teams ? 7 : 5, names = C.BOT_NAMES.slice().sort(() => Math.random() - 0.5);
            for (let i = 0; i < n; i++) C.addBot(match, { id: "bot" + i, nm: names[i], team: match.teams ? (i < 3 ? 0 : 1) : i + 1, skill: skillKey });
        }
        yaw = me.yaw; pitch = 0; if (stage) stage.clear(); feedList = []; feed.textContent = ""; tags.textContent = ""; labels.clear(); teamPts.fill(0); hud();
    }
    const teamPts = [0, 0];
    function events() {
        const list = match.events.splice(0);
        for (const e of list) {
            if (net) net.note(e);
            const p = e.v ? C.byId(match, e.v) : null, byP = e.by ? C.byId(match, e.by) : null, mineV = me && e.v === me.id;
            if (e.k === "fire") { if (mineV) { stage.kick(); U.sfx("cvshot", 1.5); } }
            else if (e.k === "splat") { const from = byP, hex = from ? C.colorOf(match, from) : "#FFFFFF"; if (e.v) { stage.burst(e.x, e.y, e.z, hex, 9, 2.6); stage.flash(e.v); } else { stage.splat(e.x, e.y, e.z, e.nx, e.ny, e.nz, hex); stage.burst(e.x, e.y, e.z, hex, 3, 1.6); } }
            else if (e.k === "mark") { if (byP === me) { hitMark = 0.22; hitHead = e.head; U.sfx("cvpop", e.head ? 1.35 : 1); } }
            else if (e.k === "hit") { if (mineV) { hurt = 1; U.sfx("outsoft"); blot(byP); } }
            else if (e.k === "tag") {
                if (p && byP) line(byP, p, e.head);
                if (byP && p && match.teams) teamPts[byP.team]++;
                if (byP) byP.tags++;
                if (byP === me && p) { U.sfx("bonus"); say("You froze " + p.nm + "!", "good"); if (G.happen(["t", 1])) G.saveSoon(); }
                if (p) stage.burst(p.x, p.y + 1, p.z, byP ? C.colorOf(match, byP) : "#BFEFFF", 24, 4);
                if (mineV) { U.sfx("hit"); release(); askAt = match.t + 1.2; if (G.happen(["o", 1])) G.saveSoon(); if (G.asking) why = "frozen"; say(byP ? byP.nm + " froze you" : "You're frozen"); }
            }
            else if (e.k === "dry") { if (mineV) { U.sfx("miss"); say("Out of paint"); askAt = askAt || match.t + 0.9; } }
            else if (mineV) {
                if (e.k === "reload") U.sfx("place"); else if (e.k === "sweet") { U.sfx("right", 1.4); seenSweet = 0.5; say("Quick reload!", "good"); } else if (e.k === "jam") { U.sfx("miss", 1.3); say("Jammed. Wait for the gold"); } else if (e.k === "ready") U.sfx("tap"); else if (e.k === "jump") U.sfx("jump");
            }
        }
    }
    function line(a, b, head) {
        const li = el("div"), w = (p) => { const s = el("b", null, p === me ? "You" : p.nm); s.style.color = C.colorOf(match, p); return s; }; li.append(w(a), el("span", null, head ? " head shot " : " froze "), w(b));
        feed.prepend(li); feedList.push(li); setTimeout(() => li.remove(), 4200); while (feed.children.length > 4) feed.lastChild.remove();
    }
    /** A blot of their color on the side of the screen it came from. */
    function blot(from) {
        if (!from) return; const a = C.yawTo(from.x - me.x, from.z - me.z) - yaw, x = 50 - Math.sin(a) * 42, y = 50 - Math.cos(a) * 36, b = el("i");
        b.style.left = x + "%"; b.style.top = y + "%"; b.style.background = C.colorOf(match, from); flash.append(b); setTimeout(() => b.remove(), 1700);
    }

    /* ---------- the words and numbers ---------- */
    const labels = new Map(); let was = "";
    function hud() {
        if (!me) return; const S = G.S;
        ptsB.textContent = String(S.sc); tagB.textContent = S.tg + (S.tg === 1 ? " freeze" : " freezes");
        const t = G.clockText(); tm.hidden = !t; tmB.textContent = t;
        const state = [me.mag, me.tank, match.teams, match.teams ? teamPts.join() : match.players.map((p) => p.tags).join(), board ? "b" : ""].join("|");
        if (state === was) return; was = state;
        [...pips.children].forEach((x, i) => x.classList.toggle("on", i < me.mag)); tank.textContent = me.tank + " paint"; tank.classList.toggle("low", me.tank <= C.TUNE.mag); fill.classList.toggle("want", me.tank <= C.TUNE.mag);
        mid.textContent = "";
        if (match.teams) C.TEAMS.forEach((x, i) => { const c = el("span", "wkglass ptteamc" + (me.team === i ? " me" : "")); c.style.setProperty("--tc", x.c); c.append(el("i"), el("span", null, names[i]), el("b", null, String(teamPts[i]))); mid.append(c); });
        else { const top = match.players.slice().sort((a, b) => b.tags - a.tags), rank = top.indexOf(me) + 1, c = el("span", "wkglass ptteamc me"); c.style.setProperty("--tc", C.colorOf(match, me)); c.append(el("i"), el("span", null, "Place " + rank + " of " + top.length), el("b", null, String(me.tags))); mid.append(c); if (top[0] !== me) { const l = el("span", "wkglass ptteamc"); l.style.setProperty("--tc", C.colorOf(match, top[0])); l.append(el("i"), el("span", null, top[0].nm), el("b", null, String(top[0].tags))); mid.append(l); } }
    }
    function frameHud(dt) {
        hurt = Math.max(0, hurt - dt * 2.2); hitMark = Math.max(0, hitMark - dt); seenSweet = Math.max(0, seenSweet - dt);
        flash.style.boxShadow = hurt ? "inset 0 0 " + Math.round(90 * hurt) + "px " + Math.round(20 * hurt) + "px rgba(255,80,80,.55)" : "none";
        cross.hidden = !on || me.frozen || me.busy;
        cross.classList.toggle("hit", hitMark > 0); cross.classList.toggle("head", hitMark > 0 && hitHead); cross.style.setProperty("--g", (6 + Math.min(me.heat, 8) * 1.8 + (me.ground ? 0 : 6) + (me.sprint ? 10 : 0)) + "px");
        const r = me.reload; rl.hidden = rlTxt.hidden = !r; if (r) { const at = Math.min(1, r.t / C.TUNE.reloadS); rlFill.style.width = at * 100 + "%"; rl.classList.toggle("jam", !!r.extra); rl.classList.toggle("go", !r.tried && at >= C.TUNE.sweetAt && at <= C.TUNE.sweetTo); rlTxt.textContent = r.extra ? "Jammed" : r.tried ? "Reloading" : touchy ? "Tap reload again in the gold" : "Press R again in the gold"; }
        /* names: teammates always, anybody else only when the crosshair is near them */
        const W = canvas.clientWidth, H = canvas.clientHeight;
        for (const p of match.players) {
            if (p === me) continue; let l = labels.get(p.id); if (!l) { l = el("span", "pttag", p.nm); labels.set(p.id, l); tags.append(l); }
            const mate = match.teams && p.team === me.team, at = stage.screen(p.x, p.y + C.tallOf(p) + 0.32, p.z), near = at && Math.abs(at[0] - 0.5) < 0.06 && Math.abs(at[1] - 0.52) < 0.14, show = on && at && (mate || near) && at[0] > 0 && at[0] < 1 && at[1] > 0 && at[1] < 1 && (mate || C.sees(me, p));
            l.hidden = !show; if (show) { l.style.transform = "translate(-50%,-100%) translate(" + at[0] * W + "px," + at[1] * H + "px)"; l.style.color = C.colorOf(match, p); l.classList.toggle("mate", mate); }
        }
    }

    /* ---------- the loop ---------- */
    const STEP = 1 / 60;
    function keysNow() {
        const k = (a) => keys.has(a), turn = (k("arrowleft") ? -1 : 0) + (k("arrowright") ? 1 : 0), tip = (k("arrowup") ? -1 : 0) + (k("arrowdown") ? 1 : 0); if (turn || tip) aim(turn * 11, tip * 7, 0.0023 * 1);
        return { mx: (k("d") ? 1 : 0) - (k("a") ? 1 : 0) + stick.x, mz: (k("w") ? 1 : 0) - (k("s") ? 1 : 0) - stick.y, jump: k(" ") || pressed.jump, sprint: k("shift") || stick.y < -0.95, duck: k("c") || pressed.duck, fire: fireHeld.mouse || fireHeld.key || fireHeld.touch, reload: pressed.reload, yaw, pitch };
    }
    function loop(now) {
        if (dead) return; raf = requestAnimationFrame(loop);
        const dt = Math.min(0.1, last ? (now - last) / 1000 : STEP); last = now;
        if (!match || G.over) return;
        const running = on || !!cls;   // in class the game goes on; alone it waits while paused
        if (running && !G.paused()) {
            acc += dt;
            while (acc >= STEP) { acc -= STEP; const k = on && !G.asking ? keysNow() : { yaw, pitch }; C.step(match, STEP, { [me.id]: k }); pressed.reload = false; events(); if (net) net.tick(STEP); }
            if (askAt && match.t >= askAt && on && !G.asking) ask(me.frozen ? "frozen" : "dry");
        }
        if (G.asking) return;   // the question covers the whole screen: nothing to draw
        if (on) { stage.frame(match, me, dt, { calm: U.calm }); frameHud(dt); } else { stage.overview(match, dt, { close: true }); cross.hidden = true; tags.hidden = true; }
        if (on) tags.hidden = false;
        hud(); const want = on && (me.frozen || me.tank <= 0) && !askAt; if (want && ov.hidden) overlay();
    }
    /* A phone or Chromebook can drop the 3D picture (short on memory). Say so, and draw again when it comes back. */
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); say("The picture stopped. Hang on."); });
    canvas.addEventListener("webglcontextrestored", () => { if (stage) stage.size(); say("Back"); });
    function start() {
        import("./vendor/three.min.js?v=3").then((three) => {
            if (dead) return; T = three;
            try { stage = makeStage(T, canvas); } catch (e) { console.warn("Paint Pier: 3D did not start:", e && (e.stack || e.message)); G.shade("This game needs 3D graphics.", "This Chromebook couldn't start them. Tell your teacher."); return; }
            if (typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches) goTouch();
            newMatch(); G.ready(); overlay(); raf = requestAnimationFrame(loop);
        }, () => G.shade("Couldn't load the game.", "Check the Wi-Fi, then reload the page."));
    }
    root.bench = { get match() { return match; }, get me() { return me; }, get stage() { return stage; }, G, go, look(y, p) { yaw = y; if (p != null) pitch = p; }, ask, pause, set on(v) { on = v; } };   // for tools/arena/paint's browser checks
    start();
    return {
        el: root, state: () => ({ S: G.S }),
        view: (v) => { if (net && v.pp && JSON.stringify(v.pp.seats) !== seatsAs) { seatsAs = JSON.stringify(v.pp.seats); net.seats(v.pp.seats); was = ""; } G.view(v); },
        stop() {
            dead = true; cancelAnimationFrame(raf); clearTimeout(noteT); unlock();
            document.removeEventListener("pointerlockchange", onLock); document.removeEventListener("pointerlockerror", onNoLock); document.removeEventListener("mousemove", onMouse); window.removeEventListener("keydown", onKey); window.removeEventListener("keyup", onKey); window.removeEventListener("blur", blur); window.removeEventListener("mouseup", onUp);
            if (yard && yard.stop) yard.stop(); if (stage) stage.dispose(); G.stop();
        },
    };
}
