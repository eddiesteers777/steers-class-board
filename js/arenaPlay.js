/* ==========================================
   Anchor Board — Live Arena on a student's Chromebook (play.html, loaded only when a game code is a Live Arena room).
   Dec 17 2026. js/play.js does the joining (the code, the name) and hands the screen to this file once a name is picked.

   The student answers a question; a right answer earns moves on their live board: a piece in Block Drop, swipes in
   Number Merge, digs in Safe Grid. Every answer and every move goes to the teacher's Remote, which checks it and sends
   back the board (js/arenaLive.js). This page never sees the answers, the mines, or anyone else's entry.
   Moves show here at once (the Remote's board replaces the guess a moment later): rows drop, tiles slide.
   A miss shows the right answer to this student only. Nothing they do takes points away.
========================================== */
import * as AC from "./arenaCore.js?v=9";
import * as WC from "./wickCore.js?v=7";
import * as MC from "./mastCore.js?v=6";
import * as GC from "./glassCore.js?v=5";
import * as VC from "./coveCore.js?v=3";
import * as RD from "./steadRounds.js?v=7";
import * as CK from "./choiceKey.js?v=1";

let U = null;   // what js/play.js lends: { ST, classRoom (Dec 18: the class waiting room), $, el, btn, mathEl, answerBox, send, sfx, toast, confetti, once, buddyEl, myLook, seedLook, gameGain, myResults, ordinal, medal, note, store, tickTime, redraw, RA }
export function mountArenaPlay(api) { U = api; }

/* Dec 21: Wickwood; Dec 23: Crow's Nest, Harbor Glass, Cloudstead and Lighthouse Defense. Each fills the screen and runs itself (js/wickPlay.js, js/mastPlay.js, js/glassPlay.js, js/steadPlay.js), and is loaded only for its own game. */
const OWN = {
    wick: { load: () => import("./wickPlay.js?v=10"), mount: (x, m) => x.mountWick(U, m), wait: "Loading the valley…" },
    mast: { load: () => import("./mastPlay.js?v=12"), mount: (x, m) => x.mountMast(U, m), wait: "Raising the sails…" },
    glass: { load: () => import("./glassPlay.js?v=12"), mount: (x, m) => x.mountGlass(U, m), wait: "Warming the kiln…" },
    stead: { load: () => import("./steadPlay.js?v=16"), mount: (x, m) => x.mountStead(U, m), wait: "Finding your island…" },
    cove: { load: () => import("./covePlay.js?v=6"), mount: (x, m) => x.mountCove(U, m), wait: "Lighting the lamp…" },
    paint: { load: () => import("./paintPlay.js?v=1"), mount: (x, m) => x.mountPaint(U, m), wait: "Filling the paint…" },
};
let WK = null;
function stopWick() { if (WK) { WK.stop(); WK = null; } document.body.classList.remove("wkon"); }
/** Dec 22: js/play.js took the game off the page (the name was freed, or the room closed): stop it, and give the page its scrolling back. */
export function leaveArena() { stopWick(); stopTry(); S.screen = ""; }
/** A game that runs itself: this only starts it, hands it news and stops it. */
function ownLayout(wrap, m) {
    wrap.classList.add("arplaying"); document.body.classList.add("wkon");
    const g = OWN[m.game];
    if (g.mod) { if (!m.wk) return; stopWick(); document.body.classList.add("wkon"); WK = g.mount(g.mod, m); wrap.append(WK.el); return; }
    wrap.append(U.el("section", "pcard")); wrap.lastChild.append(U.el("h1", null, g.wait));
    fetchOwn(g);
}
function fetchOwn(g) { if (!g.busy) g.busy = g.load().then((x) => { g.mod = x; S.screen = ""; U.redraw(); }, () => { g.busy = null; U.ST.err = "Couldn't load the game. Check the Wi-Fi, then reload the page."; U.toast(U.ST.err, "bad"); }); }
/* ---------- Cloudstead, everyone tries one (js/steadTeach.js): one build with their own numbers, for no points ----------
   Their real island stops first, but only once every answer it still held is in. One small write a check, into the room; no Firestore. */
let TRY = null, trySent = 0;   // { e, g }: which try, and the page it runs on
function stopTry() { trySent++; if (TRY) { TRY.g.stop(); TRY = null; if (!WK) document.body.classList.remove("wkon"); } }
function sendTry(e, t) { const n = ++trySent, go = () => { if (n !== trySent) return; const again = () => setTimeout(go, 3000); Promise.resolve(U.send({ a: { n: Date.now(), q: e, t } })).then((ok) => { if (ok === false) again(); }, again); }; go(); }
function tryLayout(wrap, m, ty) {
    const g = OWN.stead, key = U.ST.code + "-" + m.no + "-" + ty.e; let was = null; try { was = JSON.parse(U.store.get("tried") || "null"); } catch (e) { /* none */ } if (was && was.k !== key) was = null;
    if (was) sendTry(ty.e, was.t); if (was && was.h !== 3) { eyesCard(wrap, false, was.h < 3 ? "You built it right." : "Your teacher can see what you tried."); return; }   // they reloaded after they were done
    if (!g.mod) { wrap.append(U.el("section", "pcard")); wrap.lastChild.append(U.el("h1", null, "Getting your blueprint…")); fetchOwn(g); return; }
    wrap.classList.add("arplaying"); document.body.classList.add("wkon"); TRY = { e: ty.e, g: g.mod.mountTry(U, m, ty, (h, t) => { U.store.set("tried", JSON.stringify({ k: key, h, t })); sendTry(ty.e, t); }) }; wrap.append(TRY.g.el);
}

const S = {
    screen: "", qn: -1, box: null, sentA: 0, sentQ: -1, seenFb: 0, fb: null, seenEv: 0,
    hist: [], nextN: 0, pend: [], mn: 0,                  // moves sent and not yet on the Remote's board
    r: 0, x: -99, piece: "", flagMode: false, lastSc: null, lastTk: null, statsK: "", endSnd: false,
};
const UNIT = { drop: ["piece", "pieces"], merge: ["swipe", "swipes"], grid: ["dig", "digs"] };
const unit = (g, n) => (n === 1 ? UNIT[g][0] : UNIT[g][1]);
const HOW = {
    drop: "Answer right to get a piece. Move it with ◀ ▶, turn it with ⟳, then Drop. Fill a row to clear it.",
    merge: "Every right answer gives you " + AC.PER_RIGHT.merge + " swipes. Slide the tiles: two the same join into one bigger tile.",
    wick: "Answer at a spark stone to earn sparks. Walk into the dark and gather glow, one spark each. Carry it to the Beacon to score, then buy upgrades at the Workshop.",
    glass: "Draw a stained glass window, any way you like. Every right answer lets you pick a power: a move that repeats your drawing, or a new color or brush. A few right answers heat the kiln, and then you fire your window and it lights up.",
    stead: "You have your own island in the sky. Walk around it, dig, and build whatever you like, for free. Every right answer floats down a crate: pick one of three sets of blocks. Keep going and you can fly, fill, mirror, and get more land.",
    cove: "Balloons float toward your lighthouse. Green ones are above zero and red ones are below. Build defenses that bring every number to 0, and it pops. Popping pays coins, and one right answer opens two waves. Everything stops while you answer.",
    paint: "Paintball on the pier. Move with W A S D, aim with the mouse or trackpad, click or F to shoot, R to reload. Two hits freeze a player, one to the head. A right answer gets you back in, and fills your paint.",
    mast: "Answer questions to earn jumps. Run and jump from block to block up the ship: Space to jump, and again in the air to go higher. A fall never costs points. Grab pearls, and ring the bell at the very top.",
    battle: "Build your teacher's theme on your own island, any way you like, with every block there is. Along the way, make the math rules true. Each rule only counts its own colors. Press Check when you think a rule is met: you get two tries, then new numbers.",
    rounds: "Every round is a different game on your own island in the sky. Every round is worth 100, and each problem counts once, so take your time and get it right.",
    print: "Solve the math by building it. Read your blueprint, build the answer on your island, then check it. You get two tries at each one. A right build brings a harder one.",
    grid: "Every right answer gives you " + AC.PER_RIGHT.grid + " digs. Tap a square to open it. A number tells how many mines touch it. Flags are free.",
};
const FMT = {
    ffa: "Everyone plays their own board. Climb the leaderboard!", paint: "Every freeze and every right answer scores.", glass: "Your score comes from right answers and lit windows, never from how a drawing looks. Your teacher sees every window first and picks what goes on the board.", mast: "Everyone climbs the same ship. A foot is a point, a pearl is " + MC.PEARL + ", and the bell is " + MC.BELL + ".", stead: "Your score is the blocks you earn with right answers, never how your build looks. Everyone's blocks raise the class tower. Your teacher sees every island first and picks what goes on the board.", cove: "Everyone defends their own cove. Points come from right answers and from waves you hold. If your lamp goes out, a right answer lights it again.", battle: "Points come from the math rules, more for the first try. Being fast never helps. When time is up, your teacher gives stars for how your build looks. Stars never change your points.", print: "Points come from right builds, more for the first try and for a streak. Being fast never helps. Every right build raises the class tower.", wick: "Your whole class lights the valley together. The more glow you bring, the more lamps come on.",
    rounds: "Your score carries from round to round. A second try earns less than the first. You only join once.",
    duel: "Head to head: you play one classmate." ,
    teams: "You're on a team. Your team's score is everyone's.",
};
const DUEL_DROP = " Every row you clear sends a garbage line to your opponent.";
const typing = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); };

/* ---------- drawing the page ---------- */
export function drawArena() {
    const { ST, $ } = U, m = ST.me, R = ST.room || {};
    document.body.classList.add("argame");
    const status = m ? m.status : "join";
    // The waiting room and Game over are redrawn when what they show changes (a new opponent or team, the profile saved).
    const more = !m ? "" : m.status === "lobby" ? JSON.stringify([(m.opp || []).map((x) => x.nm), m.tm]) : m.status === "done" ? JSON.stringify([m.pf, (m.res || []).length, m.rank, m.tm, (m.opp || []).map((x) => x.sc), m.wt && m.wt.bt, m.rd && m.rd.fin]) : "";
    const own = !!m && !!OWN[m.game] && ST.step === "play", rest = own && m.status === "rest", eyes = own && m.game === "stead" && m.status !== "play" && m.status !== "lobby" && R.rt ? R.rt : 0;   // eyes: the teacher is going over one with the class (js/steadTeach.js)
    let trying = eyes && eyes.e ? eyes : 0; if (trying && WK) { if (rest && WK.owed && WK.owed()) { trying = 0; clearTimeout(S.wait); S.wait = setTimeout(() => U.redraw(), 700); } else stopWick(); } if (TRY && TRY.e !== (trying && trying.e)) stopTry();   // their own turn starts once every answer from the round is in
    const held = rest && !!WK;
    // rest: between two rounds. Their island stays on the screen behind the card
    const screen = trying ? "try|" + trying.e + "|" + !!OWN.stead.mod : [ST.step, held ? "play" : status, !!m, more, (m && m.rn) || 0, eyes && !held ? "eyes" : ""].join("|");
    if (m) took(m);
    if (WK && !(own && (m.status === "play" || rest))) stopWick();
    stats(m);
    if (screen !== S.screen || !$("armain")) {
        S.screen = screen; S.qn = -1;
        const main = $("main"); main.textContent = ""; document.body.classList.remove("qmode");
        const ht = $("phtools"); if (ht) ht.textContent = "";
        const wrap = U.el("div", "arpage"); wrap.id = "armain"; main.append(wrap);
        if (ST.step === "vault" || !m) joinCard(wrap, R);
        else if (m.status === "lobby") lobbyCard(wrap, m);
        else if (trying) tryLayout(wrap, m, trying);
        else if (eyes) eyesCard(wrap, false);
        else if (m.status === "done") doneCard(wrap, m);
        else if (rest) restCard(wrap, m, false);
        else if (OWN[m.game]) ownLayout(wrap, m);
        else playLayout(wrap, m);
    }
    if (m && m.status === "play" && ST.step === "play") { if (OWN[m.game]) { if (WK) WK.view(m); } else update(m); }
    if (held && WK) { if (WK.look) WK.look(); if (eyes) eyesCard(WK.el, true); else restCard(WK.el, m, true); }
    document.body.classList.toggle("vrgame", !!(m && m.status === "play"));
}
/** The teacher is working one out with the class. */
function eyesCard(host, over, first) {
    const { el } = U, old = host.querySelector(".rdcard"); if (old && old.dataset.k === "eyes") return; if (old) old.remove();
    const box = el("div", "rdcard rteyes" + (over ? "" : " plain")), c = el("section", "rdin"); box.dataset.k = "eyes"; c.setAttribute("role", "status"); c.append(el("h2", null, "Eyes on the board"), el("p", null, first ? first + " Look up while everyone finishes." : "Your teacher is working one out with the class. Your points are safe.")); box.append(c); host.append(box);
}
/* ---------- Rounds: between two of them ---------- */
/** How this round went, the total so far, and what's next. over: laid on top of their island, which they can look at. */
function restCard(host, m, over) {
    const { el, btn } = U, d = m.rd || { i: 0, n: 1, of: 1, l: [], s: [] }, w = m.wt || {}, k = JSON.stringify([d, w]), old = host.querySelector(".rdcard"); if (old && old.dataset.k === k) return; if (old) old.remove();   // a list that came in late may still change the score
    const box = el("div", "rdcard" + (over ? "" : " plain") + (old && old.classList.contains("off") ? " off" : "")), c = el("section", "rdin"), title = w.jr ? "You're in, " + m.nm + "!" : "Round " + (d.i + 1) + " is done"; box.dataset.k = k; c.setAttribute("aria-label", title); c.append(el("h2", null, title));
    if (w.jr) c.append(el("p", null, "You'll play from the next round on. Every round is worth 100."));
    else {
        const hits = el("div", "rdhits"), num = (v, of, l) => { const x = el("div"), b = el("b", null, v + " "); b.append(el("small", null, "of " + of)); x.append(b, el("span", null, l)); return x; }, nums = el("div", "rdnums");
        RD.tiles(w.ct, d.of).forEach((t, i) => { const e = el("i", !t ? "none" : t.how === 1 ? "" : t.how === 2 ? "h" : "no", t && t.v ? String(t.v) : ""); e.setAttribute("aria-label", RD.WAYS[w.way].one + " " + (i + 1) + ": " + (!t ? "not reached" : t.v ? t.v + " points" : "missed")); e.setAttribute("role", "img"); hits.append(e); }); hits.classList.toggle("many", d.of > 10);
        nums.append(num(w.sc, RD.WORTH, "This round"), num(m.sc, RD.WORTH * (d.i + 1), "Your total")); c.append(hits, el("p", null, RD.inWords(w.ct, d.of, w.way)), nums);
        if (w.sc === RD.WORTH && !old) U.once("rd" + U.ST.code + d.i, () => U.confetti(140, 0.5, 0.35));
    }
    const strip = el("div", "rdstrip"); d.l.forEach(([n], i) => { const x = el("div", i === d.i + 1 ? "nx" : ""); x.append(el("small", null, i === d.i + 1 ? "Next" : "Round " + (i + 1)), document.createTextNode(n)); strip.append(x); }); c.append(strip);
    const wait = el("div", "rdwait"); wait.append(el("span", null, "Your teacher starts the next round.")); if (over) { const go = btn("pbtn ghost", "Look at my island", () => { box.classList.add("off"); back.focus(); }), back = btn("pbtn go rdback", "Back to my score", () => { box.classList.remove("off"); go.focus(); }); wait.append(go); box.append(back); }
    c.append(wait); box.append(c); host.append(box);
}
/** A new view came from the Remote: forget moves it has now applied, and say what happened (once each). */
function took(m) {
    S.mn = Math.max(S.mn, +m.mn || 0); S.nextN = Math.max(S.nextN, S.mn);
    S.pend = S.pend.filter((x) => x.n > S.mn);
    const fb = m.fb;
    if (fb && fb.n && fb.n !== S.seenFb && fb.n === S.sentA) {
        S.seenFb = fb.n; S.sentQ = -1;
        if (fb.nk) U.ST.err = fb.nk;   // not taken (paused, the wait, an old question): the same card stays, Submit comes back
        else {
            if (fb.ok) { U.sfx(m.st >= 3 ? "streak" : "right"); if (m.st >= 3 && m.st % 3 === 0) U.confetti(40, 0.3, 0.4); }
            else U.sfx("miss");
            S.fb = fb; S.qn = -1;   // the next question, with this result on top
        }
    }
    const ev = m.ev;
    if (ev && ev.at && ev.at > S.seenEv) {
        const first = !S.seenEv; S.seenEv = ev.at;
        if (!first) {
            if (ev.k === "g") { U.toast(ev.n + (ev.n === 1 ? " garbage line" : " garbage lines") + " came up from " + ev.by + "! Clear rows to send some back.", "bad"); U.sfx("hit"); shake(); }
            else if (ev.k === "ko") { U.toast("KO! +" + AC.KO_PTS + " points", "good"); U.sfx("crack"); U.confetti(70, 0.7, 0.35); }
            else if (ev.k === "reset") { U.toast("Your board filled up, so it starts fresh. Your points stay!"); U.sfx("tap"); }
            else if (ev.k === "full") { U.toast("No moves left, so the board starts fresh. Your points stay!"); U.sfx("tap"); }
            else if (ev.k === "boom") { U.toast("That square was a mine. It's marked now: keep digging!"); U.sfx("hit"); shake(); }
            else if (ev.k === "clear") { U.toast("Grid cleared! +" + AC.CLEAR_PTS + ". Here's a new one.", "good"); U.sfx("win"); U.confetti(90, 0.7, 0.35); }
        }
    }
    if (S.lastSc != null && m.sc > S.lastSc && (!fb || fb.n !== S.seenFb || !fb.ok)) bump("#arsc");
    S.lastSc = m.sc;
}
function shake() { const b = document.getElementById("arboard"); if (!b) return; b.classList.remove("hit"); void b.offsetWidth; b.classList.add("hit"); }
function bump(sel) { const e = document.querySelector(sel); if (!e) return; e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); }

/** The bar at the top: name, points, place, moves, time, sound. */
function stats(m) {
    const { $, el, btn, ST } = U, s = $("stats");
    if (!m || !m.nm || ST.roomGone) { s.hidden = true; return; }
    s.hidden = false;
    const k = JSON.stringify([m.nm, m.av, m.pf && m.pf.lv, m.tm && [m.tm.ic, m.tm.sc], m.sc, m.rank, m.players, m.status, m.fmt, U.store.get("mute"), ST.room && ST.room.snd]);
    if (k === S.statsK && s.firstChild) return; S.statsK = k; s.textContent = "";
    const chip = (label, val, cls, id) => { const c = el("span", "pstat" + (cls ? " " + cls : "")); c.append(el("small", null, label), el("b", null, val)); if (id) c.id = id; s.append(c); return c; };
    const nm = chip("Name", m.nm); nm.lastChild.prepend(U.buddyEl(U.myLook(m), { face: true, size: 22 }));
    if (m.pf && m.pf.lv != null && m.status !== "done") chip("Level", String(m.pf.lv), "lvl");
    if (m.tm) chip("Team", m.tm.ic + " " + m.tm.nm + (m.status !== "lobby" ? " · " + m.tm.sc : ""), "team");
    if (m.status !== "lobby") {
        chip("Points", String(m.sc), "coin", "arsc");
        if (m.fmt !== "teams" && m.players > 1) chip("Place", U.ordinal(m.rank) + " of " + m.players);
    }
    const t = el("span", "pstat"); t.append(el("small", null, "Time"), el("b", null, "")); t.id = "ptime"; s.append(t); U.tickTime();
    if (!(ST.room && ST.room.snd === false)) {
        const on = U.store.get("mute") !== "1", b = btn("pstat pmute" + (on ? "" : " off"), null, () => { U.store.set("mute", on ? "1" : ""); S.statsK = ""; stats(ST.me); if (!on) U.sfx("tap"); });
        b.append(el("small", null, "Sound"), el("b", null, on ? "On" : "Off")); b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? "Sound is on. Tap to mute." : "Sound is off. Tap to turn it on."); s.append(b);
    }
}

/* ---------- joining and the waiting room ---------- */
function joinCard(wrap, R) {
    const { el, btn, ST } = U, card = el("section", "pcard arjoin"); wrap.append(card);
    if (!ST.pick || ST.step === "play") { card.append(el("h1", null, "Joining…"), el("p", "plead", "Hang on a second.")); return; }
    const hi = el("div", "pvhi"), face = U.buddyEl(ST.face || U.seedLook(ST.pick.nm), { size: 96, move: "wave" }, "pvface");
    const t = el("div"); t.append(el("b", null, "Hi, " + ST.pick.nm + "!"), el("small", null, "Live Arena · " + AC.gameIcon(R.game) + " " + AC.gameName(R.game) + " · " + AC.fmtName(R.fmt)));
    hi.append(face, t); card.append(hi);
    card.append(el("h1", null, AC.gameIcon(R.game) + " " + AC.gameName(R.game)), el("p", "plead", HOW[R.way || R.game] || ""), el("p", "pnote", (OWN[R.game] && R.fmt === "ffa" ? FMT[R.way || R.game] : FMT[R.fmt] || "") + (R.fmt !== "ffa" && R.game === "drop" ? DUEL_DROP : "")));
    const go = btn("pbtn go", ST.busy ? "Joining…" : "Join the game", async () => {
        if (ST.busy) return; ST.busy = true; ST.err = ""; go.disabled = true; go.textContent = "Joining…";
        await U.send(U.pickEntry ? U.pickEntry(ST.pick) : ST.pick.ni != null ? { ni: ST.pick.ni } : { nm: ST.pick.nm });   // Dec 18: a Teacher sign-in sends its PIN
        ST.step = "play"; ST.me = null; ST.busy = false; U.redraw();
    });
    go.disabled = !!ST.busy;
    card.append(go, btn("pbtn ghost", "Back", () => { ST.step = "name"; U.redraw(); }));
    U.note(card);
}
function lobbyCard(wrap, m) {
    const { el } = U, card = el("section", "pcard arlobby"); wrap.append(card);
    const me = U.buddyEl(U.myLook(m), { size: 120, move: "wave", live: true }, "arme");
    card.append(me, el("h1", null, "You're in, " + m.nm + "!"), el("p", "plead", AC.gameIcon(m.game) + " " + AC.gameName(m.game) + " · " + AC.fmtName(m.fmt)));
    const room = U.classRoom ? U.classRoom(m) : null; if (room) { card.classList.add("haslobby"); card.append(room); }
    if (m.fmt === "duel") {
        const o = (m.opp || []).map((x) => x.nm);
        card.append(el("p", "arvsline", o.length ? "Your match: " + m.nm + " vs " + o.join(" and ") : "Waiting for an opponent…"));
    }
    if (m.fmt === "teams" && m.tm) card.append(el("p", "arvsline", "Your team: " + m.tm.ic + " " + m.tm.nm + (m.tm.mates.length ? " with " + m.tm.mates.join(", ") : "")));
    const how = el("div", "arhow"); how.append(el("b", null, "How to play"), el("p", null, HOW[m.rd ? "rounds" : m.way || m.game])); if (m.rd) { const l = el("ol", "rdlob"); m.rd.l.forEach(([, mins, t]) => { const x = el("li"); x.append(el("b", null, t), el("small", null, mins + " minutes")); l.append(x); }); how.append(l); }
    how.append(el("p", null, m.rd ? FMT.rounds + (m.fmt === "teams" ? " Your team's score is the average of everyone on it." : "") : (OWN[m.game] && m.fmt === "ffa" ? FMT[m.way || m.game] : FMT[m.fmt]) + (m.fmt !== "ffa" && m.game === "drop" ? DUEL_DROP : "")));
    if (m.game === "merge" && m.fmt === "teams") how.append(el("p", null, "Your team shares one board: every right answer on your team earns swipes for it."));
    if (m.game === "grid" && m.fmt === "teams") how.append(el("p", null, "Your team shares one grid: every right answer on your team earns digs for it."));
    how.append(el("p", "pnote", OWN[m.game] ? "A miss never costs points. Read the answer: you'll see that question again. Two misses in a row means a longer look." : "Two misses in a row means a short wait. A miss never costs points."));
    card.append(how, el("p", "pnote", "The game starts when your teacher says go."));
}

/* ---------- playing ---------- */
function playLayout(wrap, m) {
    const { el } = U;
    wrap.classList.add("arplaying", "g-" + m.game, "f-" + m.fmt);
    const q = el("section", "pcard arq"); q.id = "arq";
    const b = el("section", "pcard arb"); b.id = "arb";
    const o = el("section", "pcard aro"); o.id = "aro";
    wrap.append(q, b, o);
    boardShell(b, m);
}
function update(m) {
    question(m);
    board(m);
    side(m);
}

/** The question card: rebuilt only when a new question comes (typing is never lost). */
function question(m) {
    const { el, btn, ST } = U, card = document.getElementById("arq"); if (!card) return;
    const q = m.q, go = card.querySelector(".arsubmit");
    const cool = () => Math.ceil(((+m.cd || 0) - Date.now()) / 1000);
    if (q && q.n === S.qn && card.firstChild) {
        if (go) setGo(go, q, cool);
        const n = document.getElementById("pnote"); if (n) n.textContent = ST.err || "";
        return;
    }
    S.qn = q ? q.n : -1; card.textContent = "";
    // The last answer's result stays on top of the next question until the next Submit.
    const fb = S.fb;
    if (fb && !fb.nk) {
        const r = el("div", "arfb " + (fb.ok ? "ok" : "no"));
        if (fb.ok) r.append(el("b", null, "✓ Right!"), el("span", null, "+" + fb.add + " " + unit(m.game, fb.add)));
        else { r.append(el("b", null, "Not this time.")); const a = el("span"); a.append(document.createTextNode("The answer: "), U.mathEl("span", null, fb.a)); r.append(a); }
        card.append(r);
    }
    if (!q) { card.append(el("p", "plead", "Getting your question…")); return; }
    const top = el("div", "pqtop");
    if (q.c) top.append(el("span", "pchip", q.c));
    { const say = U.RA.speakBtn(() => ({ q: q.t, choices: Array.isArray(q.ch) && q.ch.length >= 2 ? q.ch : null })); if (say) top.append(say); }
    card.append(top, U.mathEl("p", "pq arqt", q.t), U.RA.esLine(q.t, (t) => U.mathEl("p", null, t)));
    const f = el("form", "pform ans arform"), box = U.answerBox(q.f || "", q.ch); S.box = box;
    if (box.wide) { const fc = el("div", "pvch"); fc.append(box.wide); f.append(fc); f.classList.add("wch"); }
    const sub = el("button", "pbtn go arsubmit", "Submit"); sub.type = "submit";
    f.onsubmit = (e) => {
        e.preventDefault(); const r = box.read(), t = r.t || "";
        if (r.err || !t) { ST.err = r.err || "Type your answer first."; const n = document.getElementById("pnote"); if (n) n.textContent = ST.err; return; }
        if (S.sentQ === q.n || sub.disabled) return;
        S.sentQ = q.n; S.sentA = Date.now(); ST.err = ""; S.fb = null; sub.disabled = true; sub.textContent = "Checking…";
        U.send({ a: { n: S.sentA, q: q.n, t: CK.sendText(t, q.ch) } });
        const mine = S.sentA;
        setTimeout(() => { if (S.sentA === mine && S.sentQ === q.n) { S.sentQ = -1; ST.err = "Your teacher's screen didn't answer. Try Submit again, or tell your teacher."; setGo(sub, q, cool); const n = document.getElementById("pnote"); if (n) n.textContent = ST.err; } }, 10000);
    };
    f.append(box.el, sub); card.append(f); U.note(card);
    setGo(sub, q, cool);
    if (!typing() || !card.contains(document.activeElement)) setTimeout(() => { if (!typing()) try { box.focus(); } catch (e) { /* ok */ } }, 30);
}
function setGo(go, q, cool) {
    const c = cool();
    if (S.sentQ === q.n) { go.disabled = true; go.textContent = "Checking…"; return; }
    if (c > 0) { go.disabled = true; go.textContent = "Wait " + c + " s"; if (!U.ST.err) { U.ST.err = "Two misses in a row. Look the question over, then try."; } return; }
    go.disabled = false; go.textContent = "Submit";
    if (/^Two misses/.test(U.ST.err)) U.ST.err = "";
}

/* ---------- the board ---------- */
/** The moves this student may still make: the Remote's count less the moves on their way to it. */
const tokens = (m) => Math.max(0, (+m.tk || 0) - S.pend.reduce((a, x) => a + x.cost, 0));
/** The board as it will be once the moves on their way are applied (a guess: new Number Merge tiles and dug squares come from the Remote). */
function shown(m) {
    const b = m.me; if (!b) return null;
    let c = b.c, used = 0;
    S.pend.forEach((x) => {
        if (m.game === "drop") { const r = AC.place(c, x.m.p, x.m.r, x.m.x); if (r && !r.top) c = r.b; used++; }
        else if (m.game === "merge") { const r = AC.slide(c, x.m.d); if (r && r.moved) c = r.b; }
        else if (x.m.a === "f") { const f = AC.flag(c, x.m.i); if (f != null) c = f; }
    });
    return { c, nx: m.game === "drop" ? String(b.nx || "").slice(used) : "" };
}
function sendMove(m, mv, cost) {
    const code = AC.encMove(m.game, mv); if (!code) return false;
    const n = Math.max(S.nextN, S.mn) + 1; S.nextN = n;
    // Moves are numbered one after another; the string ends with this one.
    if (S.hist.length && S.hist[S.hist.length - 1].n !== n - 1) S.hist = [];
    S.hist.push({ n, code }); if (S.hist.length > AC.KEEP_MOVES) S.hist.shift();
    S.pend.push({ n, cost, m: mv });
    U.send({ mv: { n, d: S.hist.map((x) => x.code).join("") } });
    return true;
}
function boardShell(card, m) {
    const { el, btn } = U;
    const head = el("div", "arbhead"); head.append(el("b", "artk", ""), el("span", "arbsub", "")); head.firstChild.id = "artk"; head.lastChild.id = "arbsub";
    const bd = el("div", "arboard " + m.game); bd.id = "arboard"; bd.tabIndex = 0; bd.setAttribute("role", "application");
    bd.setAttribute("aria-label", m.game === "drop" ? "Your board. Arrow keys move and turn the piece, Space drops it." : m.game === "merge" ? "Your board. Arrow keys or a swipe slide the tiles." : "Your grid. Tap a square to dig, or flag it.");
    card.append(head);
    if (m.game === "drop") {
        const row = el("div", "ardroprow"), side = el("div", "arnext"); side.append(el("div", "arnx")); side.lastChild.id = "arnx";
        card.append(waitEl()); row.append(bd, side); card.append(row);
        const ctl = el("div", "arctl");
        const L = btn("pbtn arcb", "◀", () => nudge(-1)), Rt = btn("pbtn arcb", "▶", () => nudge(1)), T = btn("pbtn arcb", "⟳", () => turn()), D = btn("pbtn go arcb ardrop", "Drop", () => drop());
        L.setAttribute("aria-label", "Move left"); Rt.setAttribute("aria-label", "Move right"); T.setAttribute("aria-label", "Turn"); D.id = "ardropbtn";
        ctl.append(L, T, Rt, D); card.append(ctl);
        bd.addEventListener("pointerdown", (e) => {   // tap a column to move the piece there
            const r = bd.getBoundingClientRect(), col = Math.floor((e.clientX - r.left) / (r.width / AC.DW)), me = U.ST.me; if (!me) return;
            const s = shown(me), p = s && s.nx[0]; if (!p) return;
            const box = AC.cellsOf(p, S.r), mid = Math.round((Math.min(...box.map((c) => c[0])) + Math.max(...box.map((c) => c[0]))) / 2), g = AC.xRange(p, S.r);
            S.x = Math.max(g.min, Math.min(g.max, col - mid)); board(me);
        });
    } else if (m.game === "merge") {
        card.append(waitEl(), bd);
        const ctl = el("div", "arctl arrows");
        [["l", "←", "Slide left"], ["u", "↑", "Slide up"], ["d", "↓", "Slide down"], ["r", "→", "Slide right"]].forEach(([d, t, say]) => { const b = btn("pbtn arcb", t, () => swipe(d)); b.setAttribute("aria-label", say); ctl.append(b); });
        card.append(ctl);
        let x0 = 0, y0 = 0, on = false;
        bd.addEventListener("pointerdown", (e) => { on = true; x0 = e.clientX; y0 = e.clientY; });
        bd.addEventListener("pointerup", (e) => { if (!on) return; on = false; const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "r" : "l") : dy > 0 ? "d" : "u"); });
        bd.style.touchAction = "none";
    } else {
        card.append(waitEl(), bd);
        const ctl = el("div", "arctl");
        const fl = btn("pbtn arcb arflag", "", () => { S.flagMode = !S.flagMode; board(U.ST.me); }); fl.id = "arflagbtn";
        ctl.append(fl); card.append(ctl, el("p", "pnote arhint", "Long-press or right-click a square to flag it. Flags are free."));
        let hold = 0, held = false;
        bd.addEventListener("pointerdown", (e) => { const c = e.target.closest("[data-i]"); if (!c) return; held = false; clearTimeout(hold); hold = setTimeout(() => { held = true; tapCell(+c.dataset.i, true); }, 450); });
        ["pointerup", "pointerleave", "pointercancel"].forEach((k) => bd.addEventListener(k, () => clearTimeout(hold)));
        bd.addEventListener("click", (e) => { const c = e.target.closest("[data-i]"); if (!c) return; if (held) { held = false; return; } tapCell(+c.dataset.i, S.flagMode); });
        bd.addEventListener("contextmenu", (e) => { const c = e.target.closest("[data-i]"); if (!c) return; e.preventDefault(); clearTimeout(hold); tapCell(+c.dataset.i, true); });
    }
}
function waitEl() { const w = U.el("p", "arwait"); w.id = "arwait"; w.hidden = true; w.setAttribute("role", "status"); return w; }
function board(m) {
    if (!m || !m.me) return;
    const bd = document.getElementById("arboard"); if (!bd) return;
    const s = shown(m), tk = tokens(m), g = m.game, live = m.status === "play" && !(U.ST.room && +U.ST.room.paused);
    const tkEl = document.getElementById("artk"), sub = document.getElementById("arbsub");
    if (tkEl) { tkEl.textContent = tk + " " + unit(g, tk); tkEl.classList.toggle("none", !tk); if (S.lastTk != null && tk > S.lastTk) bump("#artk"); S.lastTk = tk; }
    if (sub) sub.textContent = g === "drop" ? (m.ln || 0) + (m.ln === 1 ? " row cleared" : " rows cleared") + (m.ko ? " · " + m.ko + " KO" : "")
        : g === "merge" ? "Best tile " + AC.tileOf(AC.bestTile(s.c)) + (m.me.lm && m.fmt === "teams" ? " · last swipe: " + m.me.lm.nm : "")
        : (m.me.bc ? m.me.bc + (m.me.bc === 1 ? " grid cleared" : " grids cleared") : (s.c.match(/[0-8]/g) || []).length + " open") + (m.me.lm && m.fmt === "teams" ? " · last dig: " + m.me.lm.nm : "");
    bd.classList.toggle("empty", !tk);
    // Dec 24: Safe Grid keeps its 64 squares and changes only what is new. Building them again on every update lost a tap that
    // was under way when it came (a teammate's dig, or the answer to the last one).
    const keep = g === "grid" && bd.children.length === AC.GN; if (!keep) bd.textContent = "";
    if (g === "drop") {
        const p = s.nx[0] || "";
        if (p !== S.piece) { S.piece = p; S.r = 0; S.x = p ? AC.spawnX(p, 0) : -99; }
        const ghost = new Set(p && tk && live ? AC.landing(s.c, p, S.r, S.x).map(([x, y]) => y * AC.DW + x) : []), col = p ? AC.colorOf(p) : "";
        for (let i = 0; i < s.c.length; i++) { const ch = s.c[i], e = U.el("i", ch !== "." ? "c" + ch : ghost.has(i) ? "gh c" + col : ""); bd.append(e); }
        const nx = document.getElementById("arnx"); if (nx) { nx.textContent = ""; nx.append(U.el("small", null, "Now"), pieceEl(p), U.el("small", null, "Next"), pieceEl(s.nx[1] || "")); }
        const db = document.getElementById("ardropbtn"); if (db) db.disabled = !tk || !p || !live;
    } else if (g === "merge") {
        for (let i = 0; i < 16; i++) { const e = parseInt(s.c[i], 36) || 0, t = U.el("i", "t" + Math.min(e, 12) + (e >= 10 ? " sm" : ""), e ? String(AC.tileOf(e)) : ""); bd.append(t); }
    } else {
        const digging = new Set(S.pend.filter((x) => x.m.a === "d").map((x) => x.m.i));
        for (let i = 0; i < AC.GN; i++) {
            const ch = s.c[i], cov = ch === "." || ch === "f", cl = ch === "." ? "cv" + (digging.has(i) ? " dig" : "") : ch === "f" ? "fl" : ch === "x" ? "mx" : "op n" + ch;
            const b = keep ? bd.children[i] : U.el("button"); if (keep && b.className === cl) continue;
            b.className = cl; b.textContent = ch === "f" ? "⚑" : ch === "x" ? "✸" : /[1-8]/.test(ch) ? ch : "";
            b.type = "button"; b.dataset.i = String(i); b.tabIndex = -1; b.disabled = !cov;
            b.setAttribute("aria-label", "Row " + (Math.floor(i / AC.GW) + 1) + ", column " + (i % AC.GW + 1) + ": " + (ch === "." ? "covered" : ch === "f" ? "flagged" : ch === "x" ? "mine" : ch + " mines around"));
            if (!keep) bd.append(b);
        }
        const fl = document.getElementById("arflagbtn"); if (fl) { fl.textContent = S.flagMode ? "⚑ Flagging: on" : "⚑ Flag mode"; fl.classList.toggle("on", S.flagMode); fl.setAttribute("aria-pressed", String(S.flagMode)); }
    }
    const msg = document.getElementById("arwait"), say = !live ? "" : !tk ? "Answer a question to get " + (g === "drop" ? "a piece" : "more " + UNIT[g][1]) + "." : "";
    if (msg) { msg.textContent = say; msg.hidden = !say; }
}
function pieceEl(p) {
    const w = U.el("div", "arpc"); if (!p) return w;
    const cells = AC.cellsOf(p, 0), set = new Set(cells.map(([x, y]) => y * 4 + x)), col = AC.colorOf(p);
    for (let i = 0; i < 8; i++) w.append(U.el("i", set.has(i) ? "c" + col : ""));
    return w;
}
const canPlay = (m) => m && m.status === "play" && !(U.ST.room && +U.ST.room.paused) && m.me;
function nudge(d) {
    const m = U.ST.me; if (!canPlay(m)) return; const s = shown(m), p = s.nx[0]; if (!p) return;
    const g = AC.xRange(p, S.r); S.x = Math.max(g.min, Math.min(g.max, S.x + d)); U.sfx("tap"); board(m);
}
function turn() {
    const m = U.ST.me; if (!canPlay(m)) return; const s = shown(m), p = s.nx[0]; if (!p) return;
    S.r = (S.r + 1) % 4; const g = AC.xRange(p, S.r); S.x = Math.max(g.min, Math.min(g.max, S.x)); U.sfx("tap"); board(m);
}
function drop() {
    const m = U.ST.me; if (!canPlay(m) || tokens(m) < 1) return;
    const s = shown(m), p = s.nx[0]; if (!p) return;
    const res = AC.place(s.c, p, S.r, S.x); if (!res) return;
    if (!sendMove(m, { p, r: S.r, x: S.x }, 1)) return;
    if (res.lines) { U.sfx(res.lines >= 2 ? "streak" : "box"); flashRows(); } else U.sfx("tap");
    board(m);
}
function flashRows() { const b = document.getElementById("arboard"); if (!b) return; b.classList.remove("flash"); void b.offsetWidth; b.classList.add("flash"); }
function swipe(d) {
    const m = U.ST.me; if (!canPlay(m) || tokens(m) < 1) return;
    const s = shown(m), r = AC.slide(s.c, d); if (!r || !r.moved) { U.sfx("tap"); return; }
    if (!sendMove(m, { d }, 1)) return;
    U.sfx(r.gain >= 32 ? "box" : "tap"); board(m);
}
function tapCell(i, flag) {
    const m = U.ST.me; if (!canPlay(m)) return; const s = shown(m), ch = s.c[i];
    if (flag) { if (ch !== "." && ch !== "f") return; if (AC.flag(s.c, i) == null) { U.toast("Every flag is out. Take one off to move it."); return; } sendMove(m, { a: "f", i }, 0); U.sfx("tap"); board(m); return; }
    if (ch !== "." || tokens(m) < 1 || S.pend.some((x) => x.m.a === "d" && x.m.i === i)) return;
    sendMove(m, { a: "d", i }, 1); U.sfx("tap"); board(m);
}
document.addEventListener("keydown", (e) => {
    const m = U && U.ST.me; if (!m || m.status !== "play" || !document.body.classList.contains("argame") || typing()) return;
    if (m.game === "drop") {
        if (e.key === "ArrowLeft") nudge(-1); else if (e.key === "ArrowRight") nudge(1); else if (e.key === "ArrowUp" || e.key === "x" || e.key === "z") turn(); else if (e.key === "ArrowDown" || e.key === " ") drop(); else return;
    } else if (m.game === "merge") {
        const d = { ArrowLeft: "l", ArrowRight: "r", ArrowUp: "u", ArrowDown: "d" }[e.key]; if (!d) return; swipe(d);
    } else return;
    e.preventDefault();
});

/** Beside the board: the opponent's board (1v1), the team (Teams), or the leaderboard place (Free-for-All). */
function side(m) {
    const card = document.getElementById("aro"); if (!card) return;
    const { el } = U, k = JSON.stringify([m.fmt, m.opp, m.tm, m.rank, m.players, m.sc]);
    if (card.dataset.k === k) return; card.dataset.k = k; card.textContent = "";
    if (m.fmt === "duel") {
        const o = m.opp || [];
        if (!o.length) { card.append(el("h2", "wrh", "Your match"), el("p", "pnote", "Waiting for an opponent. Keep answering: your points count!")); return; }
        card.append(el("h2", "wrh", o.length > 1 ? "Your match (3 players)" : "Your opponent"));
        const top = Math.max(m.sc, ...o.map((x) => x.sc));
        o.forEach((x) => {
            const c = el("div", "aropp"), h = el("div", "ardh"); h.append(el("b", null, x.nm), el("span", "arsc", String(x.sc))); c.append(h);
            if (x.b && x.b.c) c.append(oppBoard(m.game, x.b.c));
            c.append(el("small", null, m.game === "drop" ? (x.ln || 0) + " rows · " + (x.ko || 0) + " KO" : ""));
            card.append(c);
        });
        card.append(el("p", "arvsline " + (m.sc >= top ? "lead" : ""), m.sc >= top ? (o.some((x) => x.sc === m.sc) ? "It's a tie! Keep going." : "You're ahead! Keep going.") : "Catch up: every right answer counts!"));
    } else if (m.fmt === "teams" && m.tm) {
        card.append(el("h2", "wrh", m.tm.ic + " " + m.tm.nm));
        card.append(el("p", "arbig", String(m.tm.sc)), el("p", "pnote", "team points · " + U.ordinal(m.tm.rank) + " of " + m.tm.of + " teams"));
        if (m.tm.mates.length) card.append(el("p", "pnote", "With " + m.tm.mates.join(", ")));
        card.append(el("p", "pnote", AC.shared(m.game, "teams") ? "Your team shares this board. Every right answer on your team earns " + unit(m.game, 2) + "." : "Clear rows to send garbage lines to the other teams."));
    } else {
        card.append(el("h2", "wrh", "Leaderboard"), el("p", "arbig", U.ordinal(m.rank)), el("p", "pnote", "of " + m.players + " players · look at the board for the top 10"));
    }
}
function oppBoard(game, c) {
    const w = U.el("div", "armini " + game + " arop");
    if (game === "drop") { const g = U.el("div", "aropd"); for (let i = 0; i < c.length; i++) g.append(U.el("i", c[i] === "." ? "" : "c" + c[i])); w.append(g); }
    else if (game === "merge") { const g = U.el("div", "armg"); for (let i = 0; i < 16; i++) { const e = parseInt(c[i], 36) || 0, t = U.el("i", "t" + Math.min(e, 12) + (e >= 10 ? " sm" : ""), e ? String(AC.tileOf(e)) : ""); g.append(t); } w.append(g); }
    else { const g = U.el("div", "argg"); for (let i = 0; i < AC.GN; i++) { const ch = c[i] === "x" ? "f" : c[i]; g.append(U.el("i", ch === "." ? "cv" : ch === "f" ? "fl" : "op n" + ch, /[1-8]/.test(ch) ? ch : ch === "f" ? "⚑" : "")); } w.append(g); }
    return w;
}

/* ---------- game over ---------- */
/** Harbor Glass: the windows this student made, to keep as pictures. They are on this Chromebook only; nobody else's are here. */
function myGlass(card) {
    const { el, btn } = U, X = OWN.glass.mod, w = X.myWindows(U.ST.code), all = w.wins.concat(w.open ? [w.open] : []); if (!all.length) return;
    const row = el("div", "glmine"); all.forEach((t, i) => { const c = X.pictureOf(t, 264); if (!c) return; const d = el("div"), b = btn("pbtn ghost", "Save picture", () => X.savePicture(t, i + 1)); b.setAttribute("aria-label", "Save window " + (i + 1) + " as a picture"); d.append(c, b); row.append(d); });
    card.append(el("h2", "wrh", all.length === 1 ? "Your window" : "Your windows"), row);
}
function doneCard(wrap, m) {
    const { el } = U, card = el("section", "pcard done ardone"); wrap.append(card);
    const rd = m.rd || null, wait = !!rd && !rd.fin; let head = "Game over!", win = m.rank <= 3;   // rd: a game of Rounds. wait: its last round was a Build Battle, and the teacher is still judging
    if (m.fmt === "duel" && (m.opp || []).length) { const top = Math.max(...m.opp.map((x) => x.sc)); win = m.sc > top; head = m.sc > top ? "You won your match!" : m.sc === top ? "It's a tie!" : "Good match!"; }
    if (rd && m.fmt === "ffa") { win = !wait && win && m.sc > 0; head = wait ? "That was the last round!" : m.rank === 1 && m.sc > 0 ? "You won the game!" : "Game over!"; }
    else if (m.wt && m.wt.bt && m.fmt === "ffa") { const b = m.wt.bt; win = b.w > 0; head = b.w ? "You won " + U.ordinal(b.w) + " place!" : b.up ? "Build Battle is over!" : "Time's up!"; }
    if (m.fmt === "teams" && m.tm) { win = m.tm.rank === 1 && !wait; head = wait ? "That was the last round!" : m.tm.rank === 1 ? m.tm.ic + " " + m.tm.nm + " win!" : "Game over!"; }
    const gd = el("div", "pdonefig"); gd.append(U.buddyEl(U.myLook(m), { size: 150, move: win ? "dance" : "cheer", loop: true }));
    const bt = m.wt && m.wt.bt; if (m.fmt === "ffa" && (rd ? !wait && m.sc > 0 : !bt || bt.w)) gd.append(U.medal(bt && !rd ? bt.w : m.rank));
    card.append(el("h1", null, head), gd);
    if (bt && rd && bt.w === 1) card.append(el("p", "rdbest", "★ " + RD.bestOf(m.wt.build) + ": yours!"));
    if (m.fmt === "ffa" && !wait) card.append(el("p", "pbig", bt && !rd ? (m.wt.build || "Build Battle") : U.ordinal(m.rank) + " place"));
    const tiles = el("div", "ptiles"), tile = (v, l) => { const t = el("div", "ptile"); t.append(el("b", null, String(v)), el("small", null, l)); tiles.append(t); return t; };
    if (m.tm && !wait) tile(m.tm.ic + " " + U.ordinal(m.tm.rank), m.tm.nm + " · " + m.tm.sc + " points");
    if (rd) { tile(m.sc, "of " + RD.WORTH * rd.n + " points"); rd.s.forEach((v, i) => tile(v == null ? "–" : v, "Round " + (i + 1) + ": " + rd.l[i][0])); if (m.of) tile(m.r + " of " + m.of, "right the first time"); if (bt) tile(bt.rm + " of " + bt.of, bt.of === 1 ? "math rule true at the end" : "math rules true at the end"); if (bt && bt.s) tile("★".repeat(bt.s), bt.s === 1 ? "star from your teacher" : "stars from your teacher").classList.add("ptstars"); }
    else tile(m.sc, m.game === "wick" ? "glow delivered" : m.game === "stead" && !m.way ? "blocks earned" : "points"); if (!bt && !rd) { tile(m.r + " of " + m.of, "right"); if (m.best) tile(m.best, "best streak"); }
    if (m.game === "paint" && m.wt) tile(m.wt.tg || 0, m.wt.tg === 1 ? "freeze" : "freezes");
    if (m.game === "drop") { tile(m.ln || 0, m.ln === 1 ? "row cleared" : "rows cleared"); if (m.ko) tile(m.ko, "KO"); }
    if (rd) { /* its tiles are up already */ }
    else if (m.wt && m.game === "mast") { tile(m.wt.ft + " ft", "climbed"); if (m.wt.lap) tile(m.wt.lap, m.wt.lap === 1 ? "bell rung" : "bells rung"); if (m.wt.np) tile(m.wt.np, m.wt.np === 1 ? "pearl" : "pearls"); if (m.wt.lit) tile("Higher than " + MC.MARKS[m.wt.lit - 1][0], "your class together"); }
    else if (m.wt && m.game === "glass") { tile(m.wt.wn, m.wt.wn === 1 ? "window lit" : "windows lit"); tile(m.wt.all, "lit by your class"); }
    else if (bt) { tile(bt.rm + " of " + bt.of, bt.of === 1 ? "math rule true at the end" : "math rules true at the end"); if (m.r) tile(m.r, "met on the first try"); if (bt.s) tile("★".repeat(bt.s), bt.s === 1 ? "star from your teacher" : "stars from your teacher").classList.add("ptstars"); }
    else if (m.wt && m.game === "stead") tile(m.wt.pc + "%", "of the class tower");
    else if (m.wt && m.game === "cove") { tile(m.wt.wv, m.wt.wv === 1 ? "wave held" : "waves held"); }
    else if (m.wt) tile(m.wt.lit + " of " + WC.LAMPS, "lamps your class lit");
    if (m.of && !bt && !rd) tile(Math.round(100 * m.r / m.of) + "%", "correct");
    card.append(tiles, el("p", "pnote", rd ? (wait ? "Now watch the board. Your teacher looks at every island and gives stars. Stars never change your points." : "Great work. The final scores are on the board.") : bt ? (bt.up ? "Great work. The winners are on the board." : "Now watch the board. Your teacher looks at every island and gives stars.") : "Great work. Look at the board for the final scores."));
    if (m.game === "glass" && OWN.glass.mod) myGlass(card);
    if (m.game === "stead" && (rd || m.way !== "print") && OWN.stead.mod) OWN.stead.mod.keepsake(U, card);   // a picture of their island, to save
    if (m.pf && m.pf.gx != null) card.append(U.gameGain(m.pf));
    if (Array.isArray(m.res) && m.res.length) card.append(U.myResults(m.res));
    if (!S.endSnd) { S.endSnd = true; setTimeout(() => U.sfx(win ? "win" : "start"), 80); }
    if (win) U.once("ardone", () => { U.confetti(160, 0.5, 0.35); setTimeout(() => U.confetti(90, 0.2, 0.5), 400); setTimeout(() => U.confetti(90, 0.8, 0.5), 700); });
}
// The two-miss wait counts down on the Submit button.
setInterval(() => { const m = U && U.ST.me; if (!m || m.status !== "play" || !document.body.classList.contains("argame")) return; const go = document.querySelector("#arq .arsubmit"); if (go && m.q && m.q.n === S.qn) setGo(go, m.q, () => Math.ceil(((+m.cd || 0) - Date.now()) / 1000)); }, 500);
