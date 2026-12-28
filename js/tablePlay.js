/* ==========================================
   Anchor Board — the Game Table on a student's Chromebook (solo.html, loaded only for one of its games). Dec 24 2026.
   Chess, checkers, four in a row and Crazy Eights, against the computer or a classmate. Right answers earn turns; a turn is one move.
   The rules are js/tableGames.js, the game round them js/tableCore.js, the boards and cards js/tableFaces.js. js/soloGame.js keeps the game safe on this
   Chromebook and asks the questions over the whole screen, with the whiteboard.

   Against a classmate nothing passes between the two pages but each player's own list of moves (one or two letters a move): one small save a move.
   Each page plays both lists through the same rules. Time is only there so nobody waits on an empty chair: when it runs out a move is made for you.
   js/soloPage.js hands over the screen and lends U: also U.live() (my list changed), U.finish() (go to the results), U.leave().
========================================== */
import * as R from "./tableCore.js?v=2";
import { FACES } from "./tableFaces.js?v=2";
import { soloGame, lineIcon } from "./soloGame.js?v=10";
import * as Buddy from "./buddy.js?v=2";
import { calm } from "./playKit.js?v=4";

const ICON = {
    ask: '<path d="M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4"/>', door: '<path d="M14 4H6v16h8M10 12h10M17 8.500l3.500 3.500-3.500 3.500"/>', how: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.600 2.300c-.8.400-1.100.9-1.100 1.700M12 16.500v.2"/>', sound: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.700 10.700c.8.700 1.200 1.400 1.200 2.300h5c0-.9.400-1.600 1.200-2.300A6 6 0 0 0 12 3z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>', bot: '<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 8V4M9 13v1M15 13v1M2 12v3M22 12v3"/><circle cx="12" cy="3.500" r="1"/>',
};
const icon = (k, cls) => lineIcon(ICON[k], cls);
export const HOW = {
    chess: ["White moves first. Trap the other king so it can't get away: that's checkmate, and you win.", "Tap a piece to see where it can go. Pawns go forward and take on the diagonal. Rooks go straight, bishops diagonal, queens both.", "Knights jump in an L. Kings go one square. A king and a rook that haven't moved can castle.", "If your king is attacked, you have to fix that first. A pawn that gets all the way across becomes any piece you pick."],
    checkers: ["Move one square forward on the diagonal. Jump over a piece to take it.", "If you can jump, you have to. If the same piece can jump again, it keeps going.", "Get to the far row and your piece is crowned. A king can move and jump backward too.", "Take every piece, or leave them with no move, and you win."],
    four: ["Drop a disc in any column. It lands on top of what is already there.", "Get four of yours in a row, up, across or on a diagonal, before they do.", "If the rack fills up first, it's a draw."],
    eights: ["Match the top card's suit or its number.", "An 8 goes on anything, and you name the suit that comes next.", "Can't play? Draw until you can. Drawing never uses a turn.", "First one out of cards wins."],
};
const EXTRA = "Each right answer earns " + R.PER + " turns, and a move uses one. Three right in a row earn a Hint.";

export function mountTable(U, m0) {
    const { el, btn, ST } = U, root = el("div", "wickg tableg"), quiet = calm(); let dead = false, busy = false, dv = 0, face = null, moved = Date.now(), had = -1, foeAt = Date.now(), heardAt = 0, foe = { nm: "Computer", lk: "" }, aiT = 0, endT = 0, out = false, going = 0, last = "", told = "";
    const S0 = () => G.S, m = () => G.m, say = (t, c) => { document.querySelectorAll(".ptoast").forEach((x) => x.remove()); U.toast(t, c); }, bump = (e) => { e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); }, turns = (n) => n + (n === 1 ? " turn" : " turns");

    const G = soloGame(U, m0, {
        key: "table-" + m0.game, rules: R, root,
        words: { loading: "Setting up the table…", back: () => "Back to the table", backTip: "Back to your game", right: (r) => "Right! +" + turns(r.tu), streak: (n) => n + " in a row", lost: "Keep playing. Your game is safe on this Chromebook.", over: "Time!", overSub: "Adding it up…" },
        flush() {}, reset() {}, opened() { sheet.hidden = true; paint(); }, closed() { paint(); },
        answered(r) { if (!r.ok) return; if (r.hint) U.sfx("bonus"); say(r.hint ? "Right! +" + turns(r.tu) + ", and three in a row earned a Hint." : r.tu ? "Right! +" + turns(r.tu) + "." : "Right! You hold as many turns as you can.", "good"); setTimeout(() => { if (G.asking) G.close(); bump(pips); paint(); }, 0); },
        finish() { if (!S0().ov && !S0().lv) { G.happen(["e", "time"]); tell(); } }, paint: () => { beat(); paint(); }, heard: onBoard,
    });
    const g = S0().g, Z = R.GAMES[g], vs = !S0().lv, my = () => !S0().ov && R.myTurn(S0());
    if (vs) { const o = (U.names || []).find((n) => n !== m0.nm); foe = { nm: o || "Your classmate", lk: "" }; } else foe = { nm: "Computer", lk: "" };

    /* ---------- the screen ---------- */
    const table = el("div", "tbtable"), side = el("aside", "wkglass tbside"), head = el("div", "tbhead"), name = el("div", "tbname"), tools = el("div", "tbtools"), snd = btn("wksnd", null, () => { U.store.set("mute", U.store.get("mute") === "1" ? "" : "1"); sound(); U.sfx("tap"); });
    name.append(el("b", null, Z.n), el("span", null, vs ? "1v1" : R.LEVELS[S0().lv].t)); const how = btn("wksnd", null, () => help()), exit = btn("wksnd", null, () => leave()); how.append(icon("how")); how.setAttribute("aria-label", "How to play"); how.title = "How to play"; exit.append(icon("door")); exit.setAttribute("aria-label", "Back to the Arcade"); exit.title = "Back to the Arcade"; tools.append(how, snd, exit); head.append(name, tools);
    const seats = el("div", "tbseats"), them = el("div", "tbseat"), me = el("div", "tbseat"), thPic = el("span", "tbface"), mePic = el("span", "tbface"), thN = el("b"), meN = el("b", null, "You"), thS = el("span"), meS = el("span"), thD = el("i", "tbdot"), meD = el("i", "tbdot"); { const a = el("div"), b = el("div"); a.append(thN, thS); b.append(meN, meS); them.append(thPic, a, thD); me.append(mePic, b, meD); seats.append(them, me); }
    const now = el("div", "tbnowline"), nowT = el("b"), tm = el("span", "tbtime"), tmN = el("b"); now.setAttribute("role", "status"); tm.append(icon("clock"), tmN); now.append(nowT, tm); const said = el("p", "tbsaid"); said.setAttribute("role", "status");
    const pips = el("div", "tbpips"), pipN = el("b"), pipR = el("span", "tbdots"); for (let i = 0; i < R.BANK; i++) pipR.append(el("i")); pips.append(pipN, pipR);
    const ask = btn("pbtn go tbask", null, () => G.open()), hint = btn("pbtn ghost tbhint", null, () => clue()), acts = el("div", "tbacts"); ask.append(icon("ask"), el("span", null, "Answer for " + turns(R.PER)), el("kbd", null, "E")); hint.append(icon("bulb"), el("span")); acts.append(ask, hint);
    side.append(head, seats, now, said, pips, acts); const sheet = el("section", "tbsheet"), card = el("section", "tbend"); sheet.hidden = card.hidden = true; for (const x of [sheet, card]) { x.setAttribute("role", "dialog"); x.tabIndex = -1; } sheet.setAttribute("aria-label", "How to play"); table.append(el("div", "tbfelt")); root.prepend(table, side, sheet, card); const felt = table.firstChild;
    function sound() { const on = U.store.get("mute") !== "1"; snd.replaceChildren(icon(on ? "sound" : "mute")); snd.setAttribute("aria-label", on ? "Sound is on. Tap to mute." : "Sound is off. Tap to turn it on."); } sound();
    const pic = (box, lk, seed) => { const k = lk || seed; if (box.dataset.k === k) return; box.dataset.k = k; if (k === "bot") box.replaceChildren(icon("bot")); else box.innerHTML = Buddy.svg(Buddy.validLook(lk) ? lk : Buddy.seedLook(seed), { size: 64 }); };

    function seat() {   // a board turned to the seat I have in this game
        felt.replaceChildren(); face = FACES[g]({ el, btn, me: S0().me, calm: quiet, sfx: U.sfx, play, idle: () => say(S0().ov ? "This game is over." : busy ? "One moment." : foe.nm + "'s move. Answer one now, and you'll have turns ready."), why: (t) => { U.sfx("tap"); say(t); } }); felt.append(face.el); felt.dataset.g = g;
        const k = R.game(S0()); dv = k.plies.length; requestAnimationFrame(() => face && face.jump(k.pos)); last = dv ? line(k.plies[dv - 1], dv > 1 ? k.plies[dv - 2].pos : k.start) : ""; thS.dataset.k = "";
        for (const [e, s] of [[meD, S0().me], [thD, 1 - S0().me]]) e.className = "tbdot " + g + " s" + s;
    }
    const line = (p, was) => { const own = p.seat === S0().me, w = R.words(g, was, p.m).replace(/^./, (c) => c.toLowerCase()), verb = /^(castles|jumps|moves|drops|draws|passes|plays)/.test(w); return (own ? "You" : foe.nm) + (verb ? " " : ": ") + (own && verb ? w.replace(/\bpasses\b/, "pass").replace(/\b(castle|jump|move|drop|draw|play|name)s\b/g, "$1") : w); };

    /* ---------- moves, one after another ---------- */
    async function pump() {
        if (busy || dead) return; busy = true; if (face) face.let(null);
        try { for (;;) { const k = R.game(S0()); if (dv >= k.plies.length) break; const p = k.plies[dv], was = dv ? k.plies[dv - 1].pos : k.start; dv++; await face.show(was, p); if (dead) return; last = line(p, was); if (g === "chess" && !k.over && dv === k.plies.length && p.pos.ks && R.GAMES.chess.over(p.pos) == null && checked(p.pos)) { U.sfx("hit"); if (p.pos.turn === S0().me) say("Check! Your king is under attack."); } } } finally { busy = false; }
        moved = Date.now(); after();
    }
    const checked = (p) => !!felt.querySelector(".check") && p.turn >= 0;
    function after() {
        if (dead) return; paint(); if (S0().ov) { ended(); return; } if (my()) { face.let(Z.moves(R.game(S0()).pos)); return; } face.let(null);
        if (!vs && !aiT) aiT = setTimeout(() => { aiT = 0; if (dead || S0().ov || my()) return; const i = R.answer(S0()); G.happen(["c", i]); pump(); }, quiet ? 250 : 550);
    }
    function play(i) { if (busy || G.over || G.paused() || !my()) return; const r = G.happen(["t", i]); if (!r) { if (S0().tu < 1) { U.sfx("tap"); say("Answer one to earn " + turns(R.PER) + "."); bump(ask); face.let(Z.moves(R.game(S0()).pos)); } return; } tell(); pump(); }
    function clue() { if (!my() || busy || G.asking || S0().ht < 1) return; const r = G.happen(["h"]); if (!r) return; const mv = Z.moves(R.game(S0()).pos)[r.i]; face.hint(mv); U.sfx("bonus"); say("Try this: " + (R.words(g, R.game(S0()).pos, mv).replace(/^./, (c) => c.toLowerCase())).replace(/^passes/, "pass").replace(/\b(castle|jump|move|drop|draw|play|name)s\b/g, "$1") + "."); paint(); }

    /* ---------- a classmate ---------- */
    /** What the room should hear: my list, and whether I am waiting for theirs. */
    function tell() { if (!vs || !U.live) return; const k = S0().a + "|" + (my() ? 0 : 1) + (S0().ov ? "x" : ""); if (k === told) return; told = k; U.live(); }
    function onBoard(d) {
        const r = d.kd.find((x) => x[0] !== m().no); if (!vs || !r) return; heardAt = Date.now(); foe = { nm: r[1], lk: r[2] || foe.lk }; if (!S0().ov && r[7] && G.happen(["o", r[7]])) { foeAt = Date.now(); if (my() && G.asking) say("Your move, when you're done here."); else if (my()) U.sfx("start"); pump(); tell(); }
        if (r[8] && !S0().ov) { out = true; G.happen(["e", r[9] === 0 ? "away" : "left"]); tell(); if (G.asking) G.close(); pump(); } paint();
    }
    /** Seconds to move, or null. A classmate shouldn't sit across from an empty chair. */
    const secs = () => (!vs || S0().ov || !my() || busy ? null : Math.max(0, (S0().tu > 0 ? R.SECS : R.THINK_SECS) - (Date.now() - moved) / 1000));
    function beat() {
        if (dead || !vs || G.over || S0().ov || G.paused()) { if (vs && G.paused()) moved = foeAt = Date.now(); return; } tell(); const t = S0().tu > 0 ? 1 : 0; if (t !== had) { if (had === 0 && t) moved = Date.now(); had = t; }
        const n = secs(); if (n === 0) { const l = Z.moves(R.game(S0()).pos), can = l.map((x, i) => [x, i]).filter(([x]) => !x.d), p = can.length ? can : l.map((x, i) => [x, i]); if (G.happen(["t", p[Math.floor(Math.random() * p.length)][1], 1])) { if (G.asking) G.close(); say("Time's up, so a move was made for you."); tell(); pump(); } return; }
        if (!my() && Date.now() - foeAt > R.GONE_SECS * 1000 && Date.now() - heardAt < 20000) { G.happen(["e", "left"]); tell(); pump(); }
    }

    /* ---------- what the side says ---------- */
    const counts = (seat) => { const p = R.game(S0()).pos; if (g === "chess") { const n = 39 - Z.lead(p, 1 - seat); return n > 0 ? "Took " + n + (n === 1 ? " point" : " points") : ""; } if (g === "checkers") { const n = p.took[seat]; return n ? "Took " + n : ""; } if (g === "eights") { const n = p.h[seat].length; return n + (n === 1 ? " card" : " cards"); } return ""; };
    const set = (e, x) => { if (e.textContent !== x) e.textContent = x; };
    function paint() {
        if (dead || !face) return; const s = S0(), mine = my() && !busy, over = !!s.ov; set(thN, foe.nm); pic(thPic, foe.lk, vs ? foe.nm : "bot"); pic(mePic, U.myLook(m()), m().nm); const a = counts(1 - s.me), b = counts(s.me); set(thS, over ? a : !my() && !busy ? "Thinking…" : a); set(meS, b); them.classList.toggle("on", !over && !my()); me.classList.toggle("on", !over && my());
        set(nowT, over ? "Game over" : mine ? (s.tu ? "Your move" : "Earn a turn to move") : my() ? "" : foe.nm + "'s move"); now.classList.toggle("mine", mine && s.tu > 0); now.classList.toggle("dry", mine && !s.tu); const n = secs(); tm.hidden = n == null; if (n != null) { set(tmN, Math.floor(Math.ceil(n) / 60) + ":" + ("0" + (Math.ceil(n) % 60)).slice(-2)); tm.classList.toggle("hot", n < 15); }
        set(said, last); set(pipN, turns(s.tu)); [...pipR.children].forEach((x, i) => x.classList.toggle("on", i < s.tu)); pips.setAttribute("aria-label", turns(s.tu) + " ready"); ask.disabled = over || G.over; ask.classList.toggle("want", mine && !s.tu); set(hint.lastChild, s.ht ? "Hint (" + s.ht + ")" : "Hint"); hint.disabled = !s.ht || !mine; hint.title = s.ht ? "Shows a strong move" : "Three right in a row earn a Hint";
    }
    function help() { sheet.replaceChildren(el("h2", null, "How to play " + (g === "four" ? "four in a row" : g === "eights" ? "Crazy Eights" : g))); const l = el("ul"); HOW[g].forEach((t) => l.append(el("li", null, t))); const x = el("li", "tbx", EXTRA + (vs ? " Answer while they think." : "")); l.append(x); sheet.append(l, btn("pbtn go", "Got it", () => { sheet.hidden = true; })); sheet.hidden = false; sheet.lastChild.focus({ preventScroll: true }); }

    /* ---------- the end ---------- */
    function ended() {
        if (!card.hidden) return; face.end(R.game(S0()).pos); const s = S0(), w = s.ov.win; if (G.asking) G.close(); U.sfx(w === 1 ? "win" : w ? "tap" : "miss"); if (w === 1) U.confetti(130, 0.4, 0.35);
        setTimeout(() => {
            if (dead || !S0().ov) return; const row = el("div", "tbendb"); card.replaceChildren(el("h2", null, w === 1 ? "You won!" : w === 0 ? foe.nm + " won" : "It's a draw"), el("p", null, s.ov.why + "."));
            if (vs) { row.append(btn("pbtn go", "See the results", () => done())); endT = setTimeout(done, 9000); } else { const [a, b, c] = s.ct, r = el("p", "tbrec", a + " won, " + b + " lost" + (c ? ", " + c + " drawn" : "") + (s.wn > 1 ? ". " + s.wn + " in a row!" : "")); card.append(r); row.append(btn("pbtn ghost", "Back to the Arcade", () => U.leave()), btn("pbtn go", "Play again", again)); }
            card.append(row); card.setAttribute("aria-label", card.firstChild.textContent); card.hidden = false; row.lastChild.focus({ preventScroll: true });
        }, quiet ? 200 : 1300);
    }
    const done = () => { clearTimeout(endT); if (dead) return; if (U.finish) U.finish(); };
    function again() { card.hidden = true; if (!G.happen(["n"])) return; seat(); say(S0().me ? "The computer goes first this time." : "You go first this time."); setTimeout(after, 60); }
    function leave() { if (vs && !S0().ov && Date.now() - going > 4000) { going = Date.now(); say("Leave now and " + foe.nm + " wins. Press it again to leave."); return; } U.leave(); }

    const onKey = (e) => {
        if (dead || G.asking || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === "Escape") { e.preventDefault(); if (!sheet.hidden) sheet.hidden = true; else if (!face || !face.key(e)) leave(); return; }
        if (!sheet.hidden || !card.hidden) return; const k = e.key.toLowerCase(); if (k === "e") { e.preventDefault(); if (!ask.disabled) G.open(); } else if (k === "h") { e.preventDefault(); clue(); } else if (face && face.key(e)) e.preventDefault();
    }; document.addEventListener("keydown", onKey);

    const size = () => { root.classList.toggle("slim", root.clientWidth > 0 && root.clientWidth < 760); if (g === "eights" && face && !busy) { face.jump(R.game(S0()).pos); face.let(my() ? Z.moves(R.game(S0()).pos) : null); } }, ro = window.ResizeObserver ? new ResizeObserver(() => size()) : null; if (ro) ro.observe(root);   // slim: css/wick.css, the question on a phone
    seat(); paint(); G.ready(); if (vs) setTimeout(tell, 0); setTimeout(after, 80); if (U.store.get("tb-how-" + g) !== "1") { U.store.set("tb-how-" + g, "1"); if (!U.race) help(); }
    return { el: root, view(v) { G.view(v); paint(); }, state: () => ({ S: G.S }), stop() { dead = true; clearTimeout(aiT); clearTimeout(endT); if (ro) ro.disconnect(); document.removeEventListener("keydown", onKey); G.stop(); } };
}
