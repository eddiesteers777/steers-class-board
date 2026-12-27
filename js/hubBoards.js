/* ==========================================
   Anchor Board — Student hub, Arcade board games (Dec 17 2026, Phases 2 and 3). Eddie: three turn-based, no-timer Arcade
   modes, "Solve to Earn a Move", and "Yes" to the recommended picks: Block Drop, Number Merge and Safe Grid. Every right
   answer earns one move (Number Merge: 3 slides, Dec 21, Eddie); right on the first try also earns a perk (Number Merge: an Undo, saved up to 3; Safe Grid: a
   Safe Probe, saved up to 3). Block Drop's pick of 2 pieces is gone since Dec 19 (Eddie: no choice of piece; the next
   piece starts falling as soon as they answer). The rules are js/arcadeBoards.js (pure,
   seeded, tested in tools/hub/arcade-boards.test.mjs); this file is the screens.

   What to practise: Slope Golf, Balance Bridge or any Fact Blitz set, with the same questions and answer checks as
   those games (js/arcadeCore.js, js/factCore.js). How to play: Classic (that game as it plays now) or one of the three
   boards. No clock on the questions. Three tries a question, like Slope Golf; after the third the answer shows and no move is
   earned. Dec 18: a Block Drop piece falls one row at a time on its own once it is out (AB.dropFall, about 11 s top to
   bottom, faster each level since Dec 21: AB.dropLevel, a level every 2 rows cleared) and locks where it lands; it pauses while a fresh-grid or celebration card is up and when the tab is hidden.
   The questions still have no clock. Number Merge and Safe Grid wait for the student as before.
   Dec 23: Safe Grid never needs a guess. The line under it (whyBox) says what just happened in math: what proved a square, or why
   it was a mine.

   Each board is kept in this browser (one per board game) with the questions answered on it, so a student picks up
   where they left off, and a move they earned is never lost. Every 12 questions, and when they leave, the stretch
   becomes one Arcade round { g: board, p: practice, n, r (right on the first try), st (best in a row), hi (right),
   bt (best on one board) } in the Arcade's waiting list (js/hubArcade.js addRun). XP for right on the first try: 5 a
   Slope Golf or Balance Bridge question, 1 a fact, inside the Arcade's daily rule (js/arcadeCore.js arcadeXp).
   Dec 18 (Phase 3): those rounds go in the Arcade's one save with everything else (functions-hub/core.js cleanRuns,
   arcadeApply), and the server keeps each board's best (bt; Number Merge sends its biggest tile as a power of 2, so
   2048 is 11). Each mode card shows that best, so it follows the student to any Chromebook.

   Dec 25 (QUEUE 391, Game work): while a board counts for a student's game work it opens straight onto the standard their
   teacher gave (practice "std"): the questions The Climb asks (js/gameBank.js, js/soloQs.js), typed with three tries or
   picked with one, and how to do it after a miss. Those rounds keep each answer on its standard and go in every 5 answers.
   A question got on a later try still earns its move; only first tries count, as for XP. The board itself is the same one.

   makeBoards(ctx) -> { open(board?), words(board), view(), active(), now(), busy(), stop(), saved() }
   ctx: { key (this browser's storage key), cls, lk(), redraw(), add(run), best(board) (saved + waiting: { b, hi, n, bt }),
          xpFor(gameRights, factRights) (XP those right answers earn on top of what is waiting), classic(practice),
          aim(board) -> { s: standard, t: its topic, need: right answers still to go } or null, on(board, standard or "") (which
          questions the board has now), tick(run) (the answers not handed in yet), cl() (their record by standard), home() }
========================================== */
import * as A from "./arcadeCore.js?v=5";
import { rowClear } from "./rowClear.js?v=1";
import * as AB from "./arcadeBoards.js?v=7";
import * as F from "./factCore.js?v=3";
import * as Buddy from "./buddy.js?v=2";
import * as Cel from "./hubCelebrate.js?v=4";
import { GROUPS, shortName } from "./hubBlitz.js?v=14";
import { math, typeNum, numKeys, typedBox, choiceList, keyFor, today } from "./hubClimb.js?v=34";
import { climbRight, readNum } from "./climbCore.js?v=3";
import { makeQs } from "./soloQs.js?v=8";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
/** Dec 21: acts as the finger lands (js/hubBlitz.js fast); a keyboard or screen reader press still clicks. */
const fast = (b, fn) => { b.style.touchAction = "manipulation"; b.onpointerdown = (e) => { if (e.button || b.disabled) return; e.preventDefault(); fn(); }; b.onclick = (e) => { if (e.detail === 0) fn(); }; return b; };
const NS = "http://www.w3.org/2000/svg";
const ICON = {
    back: '<path d="M20 12H5M11 5l-7 7 7 7"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    on: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>',
    off: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/>',
    del: '<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="m17 9-6 6M11 9l6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    flag: '<path d="M6 21V4m0 0 12 4.5L6 13"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    probe: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5M8.5 11.5l2 2 3.5-4"/>',
    turn: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    up: '<path d="M5 15l7-7 7 7"/>',
    down: '<path d="M5 9l7 7 7-7"/>',
};
const icon = (k, cls) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); if (cls) s.setAttribute("class", cls); s.innerHTML = ICON[k]; return s; };
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ok */ } } };
const minus = (n) => String(n).replace(/-(?=\d)/g, "−");

export const STRETCH = 12;   // questions in one Arcade round (functions-hub/core.js ARCADE.perRun)
const GAMES = [{ p: "golf", t: "Slope Golf", sym: "m" }, { p: "bridge", t: "Balance Bridge", sym: "x" }];
export const MODES = [
    { m: "classic", t: "Classic", d: "The game the way it plays now.", perk: "" },
    { m: "drop", t: "Block Drop", d: "Each right answer brings a falling piece. Fill rows to clear them. Every 2 rows, the pieces fall faster.", perk: "" },
    { m: "merge", t: "Number Merge", d: "Each right answer earns " + AB.PER_RIGHT.merge + " slides. Equal tiles join.", perk: "Right on the 1st try: an Undo, save up to 3" },
    { m: "grid", t: "Safe Grid", d: "Each right answer opens a square. A number counts the mines touching it. You never have to guess.", perk: "Right on the 1st try: a Safe Probe, save up to 3" },
];
/** 5 XP a right answer for the two games, 1 for a fact (the Fact Blitz rate). */
export const gameRate = (p) => p === "golf" || p === "bridge" || p === "std";
const practiceName = (p) => (GAMES.find((x) => x.p === p) || {}).t || shortName(p);
/* Slope Golf's typed slope (Dec 19, Eddie: "Just 1"): the box that shows what they typed, and the pad. Used here and by
   the Arcade's own Slope Golf (js/hubArcade.js), so both look and work the same. */
export function slopeShown(v) {
    v = String(v || "");
    const w = el("div", "ar-xval ar-slope"), b = el("b", "ar-slv");
    w.append(el("span", null, "slope ="), b);
    if (!v || v === "-") b.append(v ? "−?" : "?");
    else if (!v.includes("/")) b.textContent = minus(v);
    else {
        const [n, d] = v.split("/"), neg = n.startsWith("-"), fr = el("span", "ar-slf");
        fr.append(el("span", null, n.replace("-", "")), el("i"), el("span", d ? null : "ar-sld0", d || "?"));
        if (neg) b.append(el("span", "ar-slsg", "−")); b.append(fr);
    }
    b.setAttribute("aria-label", "Slope " + (v ? v.replace("-", "negative ").replace("/", " over ") : "not typed yet"));
    return w;
}
export function slopeKeys(type) {
    const pad = el("div", "ar-keys ar-slkeys");
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "±", "0", "del", "/"].forEach((k) => {
        const b = btn("ar-key" + (k === "/" ? " ar-keyfr" : ""), k === "del" || k === "/" ? null : k === "±" ? "−/+" : k, () => type(k));
        if (k === "del") { b.append(icon("del")); b.setAttribute("aria-label", "Delete"); }
        if (k === "±") b.setAttribute("aria-label", "Make it negative or positive");
        if (k === "/") { b.append(el("b", null, "/"), el("span", null, "fraction bar")); b.setAttribute("aria-label", "Fraction bar"); }
        pad.append(b);
    });
    return pad;
}
const okPractice = (p) => GAMES.some((x) => x.p === p) || F.isSet(p);

const ART = {
    classic: '<g fill="#F2B33D"><path d="M60 30l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z"/><path d="M100 22l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z"/><path d="M140 30l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" opacity=".45"/></g>',
    drop: '<g stroke="#06173b" stroke-width="2"><rect x="70" y="72" width="14" height="14" fill="#7FAEDD"/><rect x="84" y="72" width="14" height="14" fill="#7FAEDD"/><rect x="98" y="72" width="14" height="14" fill="#3A7BD5"/><rect x="112" y="72" width="14" height="14" fill="#3A7BD5"/><rect x="70" y="58" width="14" height="14" fill="#7FAEDD"/><rect x="84" y="58" width="14" height="14" fill="#7FAEDD"/><rect x="112" y="58" width="14" height="14" fill="#3A7BD5"/><rect x="126" y="72" width="14" height="14" fill="#2E9A69"/><rect x="98" y="16" width="14" height="14" fill="#F2B33D"/><rect x="98" y="30" width="14" height="14" fill="#F2B33D"/><rect x="112" y="30" width="14" height="14" fill="#F2B33D"/><rect x="126" y="30" width="14" height="14" fill="#F2B33D"/></g><path d="M105 48v6" stroke="#F4F7FB" stroke-width="2" stroke-dasharray="2 3"/>',
    merge: '<g font-family="Bricolage Grotesque,sans-serif" font-weight="800" text-anchor="middle"><rect x="38" y="28" width="38" height="38" rx="8" fill="#1c3f86"/><text x="57" y="55" fill="#fff" font-size="20">8</text><rect x="82" y="28" width="38" height="38" rx="8" fill="#1c3f86"/><text x="101" y="55" fill="#fff" font-size="20">8</text><path d="M126 47h14m-5-5 5 5-5 5" stroke="#F2B33D" stroke-width="3" fill="none"/><rect x="146" y="28" width="38" height="38" rx="8" fill="#7FAEDD"/><text x="165" y="55" fill="#081B45" font-size="18">16</text></g>',
    grid: '<g font-family="Bricolage Grotesque,sans-serif" font-weight="800" text-anchor="middle" font-size="15"><rect x="64" y="14" width="22" height="22" rx="4" fill="rgba(185,211,238,.12)"/><text x="75" y="31" fill="#7FAEDD">1</text><rect x="89" y="14" width="22" height="22" rx="4" fill="rgba(185,211,238,.12)"/><text x="100" y="31" fill="#5fd39c">2</text><rect x="114" y="14" width="22" height="22" rx="4" fill="#2a5bb8"/><rect x="64" y="39" width="22" height="22" rx="4" fill="rgba(185,211,238,.12)"/><rect x="89" y="39" width="22" height="22" rx="4" fill="rgba(185,211,238,.12)"/><text x="100" y="56" fill="#7FAEDD">1</text><rect x="114" y="39" width="22" height="22" rx="4" fill="#2a5bb8"/><path d="M121 44v12m0-12 9 3-9 3" stroke="#F2B33D" stroke-width="2.4" fill="none"/><rect x="64" y="64" width="22" height="22" rx="4" fill="rgba(185,211,238,.12)"/><rect x="89" y="64" width="22" height="22" rx="4" fill="rgba(185,211,238,.12)"/><text x="100" y="81" fill="#7FAEDD">1</text><rect x="114" y="64" width="22" height="22" rx="4" fill="#2a5bb8"/></g>',
};
const artSvg = (k) => '<svg viewBox="0 0 200 96" aria-hidden="true">' + ART[k] + "</svg>";
export const boardArt = artSvg;   // a board's picture on its machine until the screen runs
const STATS = {
    drop: (b) => [["Level", AB.dropLevel(b) + " of " + AB.DROP.falls.length], ["Points", b.pts], ["Rows cleared", b.rows], ["Most rows on one grid", b.best]],
    merge: (b) => [["Level", AB.mergeLevel(b) + " of " + AB.MERGE.ms.length], ["Points", b.pts], ["Best tile", b.best || "–"], ["Undos saved", b.u + " of " + AB.SAVE_MAX]],
    grid: (b) => [["Safe squares", b.safe], ["Open on this board", b.here + " of " + (b.w * b.h - b.m)], ["In a row, no mine", Number.isFinite(b.run) ? b.run : b.here], ["Boards cleared", b.clears]],
};
const SCORE = { drop: (b) => [b.pts, "points"], merge: (b) => [b.pts, "points"], grid: (b) => [b.safe, "safe"] };
/** A board's best as the server keeps it (Number Merge: the biggest tile as a power of 2), and in words. */
const btOf = (m, best) => (m === "merge" ? AB.tilePower(best) : Math.floor(+best || 0));
/** The best on this board, once a move was made on it (a fresh Number Merge board already shows a 2 or a 4). */
const btHere = (b) => { const s = AB.summary(b); return s.moves > 0 ? btOf(b.k, s.best) : 0; };
const BEST_WORDS = {
    drop: (n) => "Best: " + n + (n === 1 ? " row" : " rows") + " on one grid",
    merge: (n) => "Best tile: " + 2 ** n,
    grid: (n) => "Best: " + n + " safe " + (n === 1 ? "square" : "squares") + " in a row",
};
const HINT = {
    drop: "The piece falls on its own. Keys: ← → slide, ↑ turn, ↓ faster, Space drops it.",
    merge: "Slide before the bar runs out, or a new tile drops in. Keys: the arrows or W A S D. Or swipe the board.",
    grid: "Tap a square to open it. Flag mode (or F) marks a mine. Keys: the arrows and Space.",
};

const its = (n) => (n === 1 ? "its mine" : n === 2 ? "both its mines" : "all " + n + " of its mines");

export function makeBoards(ctx) {
    const PICK = ctx.key + ":boardpick", saveKey = (m) => ctx.key + ":board:" + m;
    const R = el("section", "ar-game ar-bd");   // one root, kept across redraws, so the board and Buddy's moves stay put
    const buddyEl = el("div", "bd-buddy"), bubbleEl = el("div", "bd-bubble");
    bubbleEl.setAttribute("aria-live", "polite");
    let B = null, P = null, Q = null, bubbleT = 0, overT = 0, sure = "", fallT = 0, fallKey = "", slideT = 0, slideKey = "", slideLeft = 0, slideAll = 1, slideAt = 0;

    /* ---------- what they picked, what is kept ---------- */
    function pickOf() {
        const s = ls.get(PICK) || {}, dflt = /8|alg/i.test(String(ctx.cls || "")) ? "golf" : "bridge";
        return { p: okPractice(s.p) ? s.p : dflt, m: MODES.some((x) => x.m === s.m) ? s.m : "drop" };
    }
    const keepPick = () => ls.set(PICK, P);
    /** A kept board, checked: a broken one is left out (a fresh board starts). */
    function kept(m) {
        const s = ls.get(saveKey(m));
        let b = s && s.b;
        if (b && m === "drop" && b.offer && b.offer.length === 2) b = AB.dropPick(b, 0);   // a pick kept from before Dec 19: the first piece comes in
        if (!b || b.k !== m || typeof b.mv !== "number" || typeof b.s !== "number") return null;
        if (m === "drop" && !(Array.isArray(b.g) && b.g.length === AB.DROP.h && Array.isArray(b.q))) return null;
        if (m === "merge" && !(Array.isArray(b.t) && b.t.length === 16)) return null;
        if (m === "grid" && !(typeof b.c === "string" && b.c.length === b.w * b.h)) return null;
        if (m === "grid") b = AB.gridFair(b);   // a board from before Dec 23 that would need a guess starts fresh; its totals stay
        const run = s.run && typeof s.run === "object" ? s.run : null;
        return { b, n: Math.max(0, +s.n || 0), seed: +s.seed || b.s, p: s.p === "std" || okPractice(s.p) ? s.p : "", run, qt: s.qt && typeof s.qt === "object" ? s.qt : null, xp: +s.xp || 0 };
    }
    function persist() {
        if (!B || B.step !== "play") return;
        const q = B.q, qt = q && q.k !== "wait" && q.st === "ask" && q.tries ? { i: q.i, tries: q.tries } : null;
        ls.set(saveKey(B.m), { v: 1, b: B.b, n: B.n, seed: B.seed, p: B.p, run: B.run, qt, xp: B.xp });
    }
    const blankRun = (std) => ({ n: 0, r: 0, hi: 0, st: 0, cur: 0, ...(std && { std, q: [] }) });   // std: q is each answer, [standard, level, 1 or 0]
    const roundOf = (run, m, p, b) => ({ g: m, p, n: run.n, r: run.r, st: run.st, hi: run.hi, bt: btHere(b), ...(p === "std" && { q: (Array.isArray(run.q) ? run.q : []).slice(0, 10) }) });
    /** Is this stretch ready to go in? 12 questions; on game work 5, or the last right answer they need. */
    const stretchDone = () => { if (B.p !== "std") return B.run.n >= STRETCH; const a = ctx.aim(B.m); return B.run.n >= (a ? 5 : 10) || !!(a && a.need > 0 && B.run.r >= a.need); };
    /** The questions since the last round become one Arcade round (every 12, and when they leave). */
    function closeRun() {
        if (!B || B.step !== "play" || !B.run.n) return;
        const run = B.run; B.run = blankRun(B.std); persist(); ctx.add(roundOf(run, B.m, B.p, B.b));
    }

    /* ---------- starting ---------- */
    /** Their teacher's standard on this board: fetch its questions, then straight in. */
    async function openStd(m, std) {
        const me = B = { step: "load", m, std }; Cel.play("tap"); render(); let bank = null;
        try { bank = await (await import("./gameBank.js?v=1")).bankFor([std], []); } catch (e) { bank = null; } if (B !== me) return;
        Q = bank && makeQs({ now: [std], old: [], cl: ctx.cl(), bank, seed: Math.floor(Math.random() * 2147483646) + 1, n: 1 }); if (!Q) { me.fail = true; render(); return; }
        Q.used = false; begin(false, m, std);
    }
    function begin(fresh, stdBoard, std) {
        const m = stdBoard || P.m, p = std ? "std" : P.p, k = fresh ? null : kept(m), same = !!(k && k.p === p && (!std || (k.run && k.run.std === std && Array.isArray(k.run.q))));
        bubbleEl.classList.remove("on"); clearTimeout(overT); sure = "";
        buddyEl.innerHTML = Buddy.svg(ctx.lk(), { size: 110 });
        if (k && k.run && k.run.n && k.p && !same) ctx.add(roundOf(k.run, m, k.p, k.b));   // last time's questions were a different practice
        const seed = k ? k.seed : (Date.now() % 2147483646) || 7;
        B = { step: "play", m, p, std: std || "", seed, b: k ? k.b : AB.newBoard(m, seed), n: k ? k.n : 0, run: k && k.run && same ? Object.assign(blankRun(std), k.run) : blankRun(std),
            xp: k ? k.xp : 0, flag: false, cursor: 27, over: null, q: null, deck: null };
        if (ctx.on) { ctx.on(m, B.std); if (std) ctx.tick(roundOf(B.run, m, p, B.b)); }
        B.q = waiting() ? { k: "wait", st: "move", i: B.n } : newQ();
        if (!std && k && k.qt && k.qt.i === B.q.i && B.q.k !== "wait") B.q.tries = Math.min(A.TRIES - 1, +k.qt.tries || 0);   // a reload does not reset the tries
        persist(); Cel.play("tap"); render(); window.scrollTo(0, 0);
    }
    /** Classic: the game as it plays now (Slope Golf, Balance Bridge or a Fact Blitz run). */
    function classic() { const p = P.p; B = null; ctx.classic(p); }
    /** Out of the board: from game work back where they came from; otherwise to the picker. */
    function away() { closeRun(); persist(); clearTimeout(overT); B = null; ctx.redraw(); window.scrollTo(0, 0); }
    function toPicker() { closeRun(); persist(); clearTimeout(overT); B = { step: "pick" }; render(); window.scrollTo(0, 0); }

    /* ---------- questions (the real Arcade and Fact Blitz rules) ---------- */
    function newQ() {
        const i = B.n, rand = A.rng(B.seed + i * 7919);
        if (B.p === "std") { if (Q.used) Q.next(0); Q.used = true; return { k: "std", i, item: Q.item(0), tries: 0, st: "ask", typed: "", pick: "", msg: null }; }
        if (B.p === "golf") return { k: "golf", i, item: A.golfHole(i % A.ROUND, rand), tries: 0, st: "ask", typed: "", msg: null, shot: null };
        if (B.p === "bridge") return { k: "bridge", i, item: A.bridgeEq(i % A.ROUND, rand), tries: 0, st: "ask", typed: "", msg: null };
        if (!B.deck) B.deck = F.deck(B.p, 12, B.seed, 200);
        return { k: "fact", i, item: B.deck[i % B.deck.length], tries: 0, st: "ask", typed: "", msg: null };
    }
    function nextQ() {
        if (!B || B.step !== "play") return;
        if (B.q.st === "ask" && B.q.k !== "wait") return;
        B.q = newQ(); persist(); render();
        if (narrow()) scrollTo(".bd-q");
    }
    function type(k) {
        const q = B.q; if (!q || q.st !== "ask" || q.k === "wait") return;
        if (q.k === "golf") { q.typed = A.typeSlope(q.typed, k); q.shot = null; Cel.play("tap"); renderQ(); return; }   // Dec 19: the slope is typed
        if (q.k === "std") { if (!q.item.how.typed) return; const t = typeNum(q.typed, k); if (t !== q.typed) { q.typed = t; Cel.play("tap"); renderQ(); } return; }
        if (k === "/") return;
        let v = q.typed;
        if (k === "del") v = v.slice(0, -1);
        else if (k === "±") v = v.startsWith("-") ? v.slice(1) : "-" + v;
        else if (v.replace("-", "").length < 6) v = (v === "0" ? "" : v === "-0" ? "-" : v) + k;
        q.typed = v; Cel.play("tap"); renderQ();
    }
    function check() {
        const q = B.q; if (!q || q.st !== "ask" || q.k === "wait") return;
        let ok = false, lines = [], head = "Not yet, try again";
        if (q.k === "std") {
            if (!ready(q)) return; ok = climbRight(q.item, q.item.how.typed ? q.typed : q.pick);
            if (!ok) { lines = ["You typed " + minus(q.typed.trim()) + "."]; if (q.tries === 1 && q.item.st && q.item.st.length > 1) q.hint = q.item.st[0]; }   // before the last try: the first step
        } else if (q.k === "fact") {
            if (!/\d/.test(q.typed)) return;
            ok = F.isRight(q.item, q.typed);
            if (!ok) lines = ["You typed " + minus(q.typed) + "."];
        } else if (q.k === "bridge") {
            if (!/\d/.test(q.typed)) return;
            const x = parseInt(q.typed, 10), t = A.bridgeTry(q.item, x); ok = t.ok; q.left = t.left; q.right = t.right;
            if (ok) lines = ["Both sides are " + minus(t.left) + " when x = " + minus(x) + "."];
            else { head = "It tipped, try again"; lines = ["With x = " + minus(x) + ": left side " + minus(t.left) + ", right side " + minus(t.right) + "."]; lines.push(A.bridgeHint(q.item, q.tries + 1)); }   // q.tries counts this one just below
        } else {
            const sl = A.parseSlope(q.typed); if (!sl) return;
            const { rise, run } = sl, h = q.item, a = A.golfAnswer(h);
            ok = A.golfIn(h, rise, run); q.shot = { ok, rise, run };
            if (ok) lines = ["Slope " + minus(rise) + "/" + run + (rise !== a.rise ? " is the same as " + minus(a.rise) + "/" + a.run : "") + ": " + (a.dy < 0 ? "down " : "up ") + Math.abs(a.dy) + ", across " + a.dx + " to the hole."];
            else {
                head = "Close, try again";
                lines = A.golfMiss(h, rise, run);
            }
        }
        q.tries++;
        if (ok) return gotIt(q, lines);
        if (q.tries >= triesOf(q)) return showAnswer(q);
        Cel.play("miss");
        q.typed = "";   // Dec 19: a missed Slope Golf shot stays drawn; the next slope is typed fresh
        lines.push("Try " + (q.tries + 1) + " of " + triesOf(q) + ".");
        q.msg = { tone: "miss", head, lines }; persist(); renderQ();
    }
    const triesOf = (q) => (q.k === "std" && !q.item.how.typed ? 1 : A.TRIES);   // a pick from four gets one try, as in Depth Finder
    const ready = (q) => (q.item.how.typed ? !!readNum(q.typed) : !!q.pick);
    /** Game work: this answer on its standard, in the stretch and on their count. */
    function mark(ok) { if (B.p !== "std") return; const x = Q.mark(0, ok, today()); if (x) B.run.q.push(x); ctx.tick(roundOf(B.run, B.m, B.p, B.b)); }
    /** Right: one move (and the perk on the 1st try), XP on the 1st try. */
    function gotIt(q, lines) {
        const first = q.tries === 1, rate5 = gameRate(B.p), r0 = B.run.r;
        let xp = 0;
        if (first) {
            const xpAt = (r) => ctx.xpFor(rate5 ? r : 0, rate5 ? 0 : r, B.p);
            xp = Math.max(0, xpAt(r0 + 1) - xpAt(r0)); B.xp += xp;
            B.run.r++; B.run.cur++; B.run.st = Math.max(B.run.st, B.run.cur);
        } else { B.run.cur = 0; if (B.p === "std" && ctx.aim(B.m)) lines = lines.concat("Only first tries count toward your " + ctx.aim(B.m).n + "."); }
        B.run.n++; B.run.hi++; B.n = q.i + 1; mark(first);
        q.st = "move"; q.xp = xp;
        q.msg = { tone: "good", head: B.m === "drop" ? (first ? "Right on the first try! Here comes your piece." : "Right! Here comes your piece.") : B.m === "merge" ? (first ? "Right on the first try! You earned " + AB.PER_RIGHT.merge + " slides and an Undo." : "Right! You earned " + AB.PER_RIGHT.merge + " slides.") : first ? "Right on the first try! You earned a move and a perk." : "Right! You earned a move.", lines };
        const prev = B.b; B.b = AB.earn(B.b, first); B.fx = true; after(prev);
        Cel.play("in");
        say(B.m === "drop" ? "Here it comes!" : first ? (B.m === "merge" ? "Undo saved!" : "Safe Probe saved!") : B.m === "merge" ? "Nice! Slide away." : "Nice! Your move.", "cheer");
        if (stretchDone()) closeRun();
        persist();
        if (!waiting()) q.st = "shown";   // no move came of it (cannot happen today): never leave them stuck without a Next
        render();
        if (narrow() && !(B.m === "drop" && B.b.cur)) scrollTo(".bd-card");   // a falling piece: keepFall already brought the top of the grid into view
    }
    function showAnswer(q) {
        Cel.play("miss");
        B.run.cur = 0; B.run.n++; B.n = q.i + 1; mark(false);
        q.st = "shown"; q.hint = "";
        if (q.k === "std") q.msg = { tone: "show", head: q.item.st && q.item.st.length ? "Not yet. Here's how:" : "Not yet.", steps: q.item.st || [], a: q.item.a, lines: [B.m === "merge" ? "No slides this time." : "No move this time."] };
        else if (q.k === "fact") q.msg = { tone: "show", head: "The answer is " + minus(F.answerOf(q.item)) + ".", lines: [(B.m === "merge" ? "No slides this time." : "No move this time.") + " The next one is yours."] };
        else if (q.k === "bridge") { const t = A.bridgeTry(q.item, q.item.x); q.msg = { tone: "show", head: "x = " + minus(q.item.x) + ". Here's how it balances:", lines: A.bridgeSteps(q.item).concat(["Both sides are " + minus(t.left) + ". " + (B.m === "merge" ? "No slides this time." : "No move this time.")]) }; }
        else { const a = A.golfAnswer(q.item); q.shot = { ok: true, rise: a.rise, run: a.run, shown: true }; q.msg = { tone: "show", head: "Here's the slope", lines: [(a.dy < 0 ? "Down " : "Up ") + Math.abs(a.dy) + ", across " + a.dx + ", so the slope is " + minus(a.dy) + (a.dx > 1 ? "/" + a.dx : "") + (a.dx !== a.run ? " = " + minus(a.rise) + (a.run > 1 ? "/" + a.run : "") : "") + ".", B.m === "merge" ? "No slides this time." : "No move this time."] }; }
        if (stretchDone()) closeRun();
        persist(); render(); if (q.k === "std") scrollTo(document.body.classList.contains("cp-on") ? ".bd-q .ar-msg" : ".bd-q .bd-next");   // the steps can be long: they, and Next question, stay in sight
    }

    /* ---------- the board ---------- */
    const waiting = () => (B.m === "drop" ? !!(B.b.cur || B.b.offer) : B.b.mv > 0);
    /** One board change. used: it was the move (the next question comes once no move is left; on a phone the page waits to move up to it,
        so a row can burst, or the line under Safe Grid can be read). */
    function act(fn, used) {
        if (!B || B.step !== "play" || B.over) return false;
        const prev = B.b, nb = fn(prev);
        if (nb === prev) return false;
        B.b = nb; B.fx = true; after(prev); persist();
        if (B.m === "drop" && prev.cur && nb.cur && prev.pieces === nb.pieces && !B.over && dropPaint()) { if (used) Cel.play("tap"); return true; }
        if (used) Cel.play("tap");
        if (used && B.q.st === "move" && !waiting()) { B.q = newQ(); persist(); render(); if (narrow()) setTimeout(() => { if (B && B.step === "play" && B.q.st === "ask") scrollTo(".bd-q"); }, clrUp ? 950 : B.m !== "grid" ? 0 : nb.last && nb.last.boom != null ? 3200 : 1700); return true; }
        render(); return true;
    }
    /** What a move did: cheers, and a fresh board when a grid fills, a mine is hit or a board is cleared. */
    function after(prev) {
        const L = B.b.last; if (!L || L === prev.last) return;
        if (B.m === "drop") {
            if (L.top) { over("The grid filled up", "Fresh grid. Your points and rows stay."); say("Fresh grid!", "wave"); }
            else if (L.rows) { clearShow(prev, L); const lv = AB.dropLevel(B.b); Cel.play("win"); say(lv > AB.dropLevel(prev) ? "Level " + lv + "! Faster now." : L.rows === 1 ? "Row cleared! +" + L.pts : L.rows + " rows! +" + L.pts, L.rows > 1 ? "dance" : "cheer"); }
        }
        if (B.m === "merge" && L.late) { Cel.play("miss"); say("Time! A new tile dropped in.", ""); }
        else if (B.m === "merge" && AB.mergeLevel(B.b) > AB.mergeLevel(prev)) { Cel.play("win"); say("Level " + AB.mergeLevel(B.b) + "! Less time to slide.", "dance"); }
        else if (B.m === "merge" && L.joined && B.b.best > prev.best && B.b.best >= 32) { Cel.play("win"); say("New best tile: " + B.b.best + "!", "dance"); }
        if (B.m === "grid") {
            if (L.boom != null) { Cel.play("miss"); say("A mine! Your board stays.", "oops"); }
            else if (L.clear) { Cel.play("win"); over("Board cleared!", "All " + (B.b.w * B.b.h - B.b.m) + " safe squares open" + (L.c.includes("x") ? "." : ", and no mine hit!"), L); say("You cleared it!", "dance"); }
        }
    }
    /* Dec 22: a full row bursts and the blocks above fall (js/rowClear.js). The grid waits underneath (class "clr") until they are
       down; the next piece's fall and, on a phone, the move up to the next question wait for it too. */
    let clr = null, clrUp = false; const COLORS = { I: "#F2B33D", O: "#7FAEDD", T: "#B9D3EE", S: "#3A7BD5", Z: "#2E9A69", J: "#F4F7FB", L: "#F28CB8" };   // as in css/arcade.css
    function clearShow(prev, L) {
        if (clr) clr.stop(); const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; clrUp = true;
        clr = rowClear({ g: prev.g, w: prev.w, h: prev.h, landed: L.landed, t: prev.cur.t, cleared: L.cleared, pts: L.pts, colors: COLORS, reduce: calm, onGrid() { clrUp = false; const x = R.querySelector(".bd-dwrap"); if (x) x.classList.remove("clr"); }, onEnd() { clr = null; } });
    }
    function over(h, p, show) {
        B.over = { h, p, show: show || null }; clearTimeout(overT);
        overT = setTimeout(() => { if (B && B.over) { B.over = null; render(); } }, 1900);
    }
    const drop = {
        l: () => act((b) => AB.dropShift(b, -1)), r: () => act((b) => AB.dropShift(b, 1)),
        t: () => act((b) => AB.dropTurn(b, 1)), tb: () => act((b) => AB.dropTurn(b, -1)),
        s: () => act((b) => AB.dropStep(b)), d: () => act((b) => AB.dropLand(b), true), pick: (i) => { if (act((b) => AB.dropPick(b, i))) say("Now drop it!", ""); },
    };
    /* The piece falls on its own: one row each AB.dropMs ms (its level's speed) while a piece is out. The clock starts over for each new
       piece, and waits while a card is over the board or the tab is hidden. */
    function fallTick() {
        if (!B || B.step !== "play" || B.m !== "drop" || !B.b.cur || !R.isConnected) { keepFall(); return; }
        if (B.over || clrUp || document.hidden || document.querySelector(".cel")) return;   // paused
        const nb = AB.dropFall(B.b);
        act(() => nb, !nb.cur);
    }
    function keepFall() {
        const on = !!(B && B.step === "play" && B.m === "drop" && B.b.cur && R.isConnected);
        const key = on ? B.b.pieces + ":" + B.b.tops + ":" + B.b.cur.t : "";
        if (key === fallKey && (!on || fallT)) return;
        clearInterval(fallT); fallT = 0; fallKey = key;
        if (on) {
            fallT = setInterval(fallTick, AB.dropMs(B.b));
            if (narrow()) { const bd = R.querySelector(".bd-board"); if (bd && bd.scrollIntoView) bd.scrollIntoView({ block: "start", behavior: "smooth" }); }   // a phone: the top of the grid, where the piece comes in
        }
    }
    /* Dec 21: Number Merge's countdown, one for each slide. It waits while a question is up (an Undo can give a slide back
       then), while a card is over the board and while the tab is hidden: only sliding is timed, never the math. */
    const slidePaused = () => B.over || B.b.stuck || B.q.st === "ask" || document.hidden || !!document.querySelector(".cel");
    function slideBar() {
        const x = R.querySelector(".bd-clock i"); if (!x) return;
        x.style.transform = "scaleX(" + Math.max(0, slideLeft / slideAll).toFixed(3) + ")";
        x.parentNode.classList.toggle("low", slideLeft < 1500 && !slidePaused());
    }
    function slideTick() {
        if (!B || B.step !== "play" || B.m !== "merge" || !(B.b.mv > 0) || !R.isConnected) { keepSlide(); return; }
        const now = performance.now(), gone = now - slideAt; slideAt = now;
        if (slidePaused()) { slideBar(); return; }
        slideLeft -= Math.min(gone, 500);   // a stalled Chromebook does not eat the whole countdown
        if (slideLeft <= 0) act((b) => AB.mergeLate(b), true); else slideBar();
    }
    function keepSlide() {
        const on = !!(B && B.step === "play" && B.m === "merge" && B.b.mv > 0 && R.isConnected);
        const key = on ? [B.b.boards, B.b.mv, B.b.s, B.b.u].join(":") : "";   // a new countdown for each slide
        if (key !== slideKey || on !== !!slideT) {
            clearInterval(slideT); slideT = 0; slideKey = key;
            if (on) { slideAll = slideLeft = AB.mergeMs(B.b); slideAt = performance.now(); slideT = setInterval(slideTick, 100); }
        }
        if (on) slideBar();
    }
    const swipe = (d) => { if (!B.b.stuck) act((b) => AB.mergeSlide(b, d), true); };
    const undo = () => act((b) => AB.mergeUndo(b));
    function openSq(i) {
        if (B.over) return;
        if (B.flag) { act((b) => AB.gridFlag(b, i)); return; }
        if (B.b.c[i] !== ".") return;
        if (!(B.b.mv > 0)) { say(B.q.st === "ask" ? "Answer to earn a square" : "Next question first", ""); return; }
        act((b) => AB.gridReveal(b, i), true);
    }
    const probe = () => { if (act((b) => AB.gridProbe(b))) say("Safe square!", "cheer"); };

    /* ---------- Buddy ---------- */
    function say(text, move) {
        bubbleEl.textContent = text; bubbleEl.classList.add("on");
        clearTimeout(bubbleT); bubbleT = setTimeout(() => bubbleEl.classList.remove("on"), 1800);
        if (move) setTimeout(() => { if (buddyEl.isConnected) { try { Buddy.animate(buddyEl, { move }); } catch (e) { /* ok */ } } }, 0);
    }

    /* ---------- drawing ---------- */
    const narrow = () => window.innerWidth < 900;
    function scrollTo(sel) { setTimeout(() => { const e = R.querySelector(sel); if (e && e.scrollIntoView) e.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 30); }
    function render() {
        if (!B) { ctx.redraw(); return; }
        if (R.isConnected) view(); else ctx.redraw();
    }
    /** Only the question card (typing, a missed try): the board is not drawn again. */
    function renderQ() {
        const old = B && B.step === "play" && R.isConnected ? R.querySelector(".bd-q") : null;
        if (old) old.replaceWith(qCard()); else render();
    }
    function view() {
        if (!B) return null;
        R.replaceChildren();
        if (B.step === "pick") pickView(); else if (B.step === "load") loadView(); else { playView(); B.fx = false; }
        setTimeout(() => { keepFall(); keepSlide(); }, 0);   // R is on the page by then
        return R;
    }
    function bar(backText, backLabel, onBack, title, sub, score) {
        const b = el("div", "ar-gbar");
        const back = btn("ar-gx", null, onBack); back.append(icon("back"), el("span", null, backText)); back.setAttribute("aria-label", backLabel);
        const tt = el("div", "ar-gtitle"); tt.append(el("b", null, title), el("span", null, sub));
        b.append(back, tt);
        if (score) { const s = el("div", "ar-gstars bd-score"); s.append(icon("star", "on"), el("b", null, String(score[0])), el("span", null, score[1])); s.setAttribute("aria-label", score[0] + " " + score[1]); b.append(s); }
        const snd = btn("ar-gsnd", null, () => { Cel.setSound(!Cel.soundOn()); Cel.play("tap"); render(); });
        snd.append(icon(Cel.soundOn() ? "on" : "off")); snd.setAttribute("aria-label", Cel.soundOn() ? "Sound on. Tap to turn it off" : "Sound off. Tap to turn it on");
        b.append(snd); return b;
    }

    const homeWord = () => ({ "my games": "My games", "the hub": "Hub" }[ctx.home && ctx.home(B.m)] || "Arcade"), homeSay = () => "Back to " + ((ctx.home && ctx.home(B.m)) || "the Arcade");
    /* fetching the standard's questions */
    function loadView() {
        R.className = "ar-game ar-bd"; const info = MODES.find((x) => x.m === B.m), c = el("div", "bd-q cl-wait"), m = B.m, s = B.std, out = () => { B = null; ctx.redraw(); }; c.setAttribute("role", "status");
        c.append(el("h3", null, B.fail ? "The questions didn't load" : "Getting your questions…")); if (B.fail) c.append(el("p", "bd-ask", "Check the wifi and try again."), btn("pbtn go ar-act", "Try again", () => openStd(m, s)));
        R.append(bar(homeWord(), homeSay(), out, info.t, s), c);
    }

    /* the picker: what to practise, how to play */
    function pickView() {
        R.className = "ar-game ar-bd";
        R.append(bar("Arcade", "Back to the Arcade", () => { B = null; ctx.redraw(); }, "Puzzle games", "Solve to earn a move."));
        const wrap = el("div", "bd-pick");
        const s1 = el("section", "bd-sec"); { const h = el("h3"); h.append(el("span", "bd-num", "1. "), "What to practise"); s1.append(h); }   // on a machine in the hall this is the only step (css/cabplay.css)
        const pill = (p, sym, t, big) => {
            const b = btn("bd-pill" + (big ? " big" : ""), null, () => { P.p = p; keepPick(); sure = ""; render(); });
            b.setAttribute("aria-pressed", String(P.p === p));
            b.append(el("span", "bd-sym" + (String(sym).replace(/\s/g, "").length > 2 ? " long" : ""), sym), el("span", null, t)); return b;
        };
        const games = el("div", "bd-pills bd-games"); GAMES.forEach((x) => games.append(pill(x.p, x.sym, x.t, true)));
        s1.append(games, el("p", "bd-flabel", "Or a Fact Blitz set"));
        const groups = el("div", "bd-groups");
        GROUPS.forEach(([title, sets]) => {
            const g = el("div", "bd-group"); g.append(el("h4", null, title));
            const row = el("div", "bd-pills");
            sets.forEach((k) => { const s = F.SETS.find((x) => x[0] === k); if (s) row.append(pill(k, s[2], shortName(k))); });
            g.append(row); groups.append(g);
        });
        s1.append(groups); wrap.append(s1);

        const s2 = el("section", "bd-sec"); s2.append(el("h3", null, "2. How to play"));
        const modes = el("div", "bd-modes");
        MODES.forEach((x) => {
            const b = btn("bd-mode", null, () => { P.m = x.m; keepPick(); sure = ""; render(); });
            b.setAttribute("aria-pressed", String(P.m === x.m));
            const art = el("div", "bd-art"); art.innerHTML = artSvg(x.m);
            const t = el("div", "bd-mt"); t.append(el("h4", null, x.t), el("p", null, x.d));
            if (x.perk) t.append(el("p", "bd-perk", x.perk));
            const k = x.m !== "classic" && kept(x.m);
            if (k) { const sc = SCORE[x.m](k.b); t.append(el("p", "bd-keptline", "Your board: " + sc[0] + " " + sc[1])); }
            if (x.m !== "classic") {   // the best kept by the server (any Chromebook), or this board's if it is better
                const bt = Math.max(ctx.best ? +ctx.best(x.m).bt || 0 : 0, k ? btHere(k.b) : 0);
                if (bt > 0) t.append(el("p", "bd-bestline", BEST_WORDS[x.m](bt)));
            }
            b.append(art, t); modes.append(b);
        });
        s2.append(modes); wrap.append(s2);

        const go = el("div", "bd-go"), p = el("p"), info = MODES.find((x) => x.m === P.m), k = P.m !== "classic" && kept(P.m);
        if (P.m === "classic") p.append("Classic: ", el("b", null, gameRate(P.p) ? practiceName(P.p) : "Fact Blitz, " + practiceName(P.p)), gameRate(P.p) ? ", a round of 9." : ", a one-minute run.");
        else if (ctx.aim && ctx.aim(P.m)) p.append(el("b", null, info.t), " is in your game work, so it asks ", el("b", null, ctx.aim(P.m).s), k ? ". Your board is waiting." : ".");
        else p.append(el("b", null, info.t), " with ", el("b", null, practiceName(P.p)), k ? ". Your board is waiting." : ".");
        const bt = el("div", "bd-gobtns");
        if (k) {
            const f = btn("pbtn ghost bd-fresh", sure === P.m ? "Tap again: a fresh board" : "Start a fresh board", () => { if (sure === P.m) begin(true); else { sure = P.m; render(); } });
            if (sure === P.m) f.classList.add("sure");
            bt.append(f);
        }
        const play = btn("ar-play bd-playbtn", null, () => { const a = P.m !== "classic" && ctx.aim ? ctx.aim(P.m) : null; if (P.m === "classic") classic(); else if (a) openStd(P.m, a.s); else begin(false); });
        play.append(icon("play"), el("span", null, P.m === "classic" ? "Play Classic" : k ? "Keep playing" : "Play"));
        bt.append(play); go.append(p, bt); wrap.append(go);
        R.append(wrap);
    }

    /* playing: the question on the left, the board on the right */
    function playView() {
        R.className = "ar-game ar-bd bd-" + B.m;
        const info = MODES.find((x) => x.m === B.m);
        R.append(bar(B.std ? homeWord() : "Boards", B.std ? homeSay() : "Back to the board games", B.std ? away : toPicker, info.t, (B.std || practiceName(B.p)) + (B.q.k === "wait" ? "" : " · Question " + (B.q.i + 1)), SCORE[B.m](B.b)));
        const stage = el("div", "bd-stage"); stage.append(qCard(), boardCard()); R.append(stage);
    }
    function qCard() {
        const q = B.q, c = el("div", "bd-q");
        if (q.k === "wait") {
            c.append(el("p", "bd-kick", "Welcome back"), el("h3", null, B.m === "merge" ? "Your slides are waiting" : "Your move is waiting"), el("p", "bd-ask", B.m === "merge" ? "You earned them last time. Use them on the board, and then the next question comes." : "You earned it last time. Use it on the board, and then the next question comes."));
            c.append(turnLine()); return c;
        }
        const head = el("div", "bd-qhead"), dots = el("span", "bd-dots");
        const most = triesOf(q); for (let k = 0; k < most; k++) dots.append(el("i", k < q.tries && !(q.st === "move" && k === q.tries - 1) ? "used" : ""));
        dots.setAttribute("aria-label", q.st === "ask" ? "Try " + (q.tries + 1) + " of " + most : q.tries + (q.tries === 1 ? " try" : " tries"));
        head.append(el("span", null, "Question " + (q.i + 1)), dots); c.append(head);
        const asking = q.st === "ask";
        if (q.k === "std") {
            const it = q.item, how = it.how.typed; c.classList.add("bd-std"); if (it.q.replace(/\[\[[\s\S]*?\]\]/g, "").length > 130 || (!how && it.ch.some((x) => String(x).length > 60))) c.classList.add("long"); c.append(math("div", "cl-text", it.q));
            c.append(how ? typedBox(it, asking || q.st === "shown" ? q.typed : it.a.replace(/^[xykn] = /, "").replace("§", "").replace(it.how.unit, ""), asking ? null : q.st === "move") : choiceList(it, q.pick, asking, (x) => { if (q.st === "ask") { q.pick = x; renderQ(); } }));
            if (asking) { const w = el("div", "bd-padwrap"), go = btn("pbtn go ar-act bd-check", "Check", check); go.disabled = !ready(q); go.setAttribute("aria-label", "Check (Enter)"); if (how) w.append(numKeys(type)); w.append(go); c.append(w); }
        } else if (q.k === "fact") {
            const f = F.showFact(q.item), pr = el("div", "bd-prompt" + (f.length > 14 ? " xlong" : f.length > 8 ? " long" : ""));
            pr.append(el("span", "bd-f", minus(f)), el("span", "bd-eqs", "="), el("span", "bd-ans" + (asking ? "" : " done"), asking ? (q.typed === "" ? "?" : minus(q.typed)) : minus(F.answerOf(q.item))));
            c.append(pr);
            if (asking) c.append(el("p", "bd-ask", "Type the answer, then Check."), keypad());
        } else if (q.k === "bridge") {
            c.append(el("p", "bd-ask", "Find the x that makes both sides the same."), el("div", "bd-prompt eq", A.sideText(q.item.L) + " = " + A.sideText(q.item.R)));
            const xv = el("div", "ar-xval bd-xval"); xv.append(el("span", null, "x ="), el("b", null, asking ? (q.typed === "" ? "?" : minus(q.typed)) : minus(q.item.x))); c.append(xv);
            if (asking) c.append(keypad());
        } else {
            const h = q.item, ask = el("p", "bd-ask");
            ask.append("Ball at ", el("b", null, "(" + h.ball[0] + ", " + h.ball[1] + ")"), ", hole at ", el("b", null, "(" + h.hole[0] + ", " + h.hole[1] + ")"), ". Type the slope.");
            c.append(ask, course(q));
            if (asking) {
                c.append(slopeShown(q.typed || ""), el("p", "ar-rule", "slope = rise ÷ run · type it like 3/4 or −2/5"));
                const go = btn("pbtn go ar-act bd-check", "Take the shot", check); go.disabled = !A.parseSlope(q.typed); go.setAttribute("aria-label", "Take the shot (Enter)");
                const w = el("div", "bd-padwrap"); w.append(slopeKeys(type), go); c.append(w);
            }
        }
        if (q.msg) {
            const m = el("div", "ar-msg " + q.msg.tone); m.setAttribute("role", "status");
            const hd = el("b", null, q.msg.head); if (q.st === "move" && q.xp) hd.append(el("span", "bd-xp", "+" + q.xp + " XP"));
            m.append(hd); if (q.msg.steps && q.msg.steps.length) { const ol = el("ol", "cl-steps"); q.msg.steps.forEach((s) => ol.append(math("li", null, s))); m.append(ol); }
            if (q.msg.a) { const an = el("span", "cl-was"); an.append("The answer is ", math("b", null, q.msg.a), "."); m.append(an); }
            q.msg.lines.forEach((l) => m.append(el("span", null, l))); if (q.hint && q.st === "ask") { const h = el("span", "bd-hint"); h.append("Start here: ", math("span", null, q.hint)); m.append(h); }
            c.append(m);
        }
        if (q.st === "move") c.append(turnLine());
        if (q.st === "shown") c.append(btn("pbtn go ar-act bd-next", "Next question", nextQ));
        return c;
    }
    /** "3 slides left", "1 slide left" (Dec 21: a right answer earns 3). */
    const slidesLeft = (b) => b.mv + (b.mv === 1 ? " slide left" : " slides left");
    function turnLine() {
        const t = el("div", "bd-turn"), b = B.b;
        t.append(el("span", null, B.m === "drop" ? (b.offer ? "Pick your piece, then place it" : "Place your piece before it lands") : B.m === "merge" ? (b.stuck ? "The board is full: take a slide back or start fresh" : "Slide the board: " + slidesLeft(b)) : "Open a square on the board"), icon(narrow() ? "down" : "right"));
        return t;
    }
    function keypad() {
        const pad = el("div", "ar-keys bd-keys");
        ["1", "2", "3", "4", "5", "6", "7", "8", "9", "±", "0", "del"].forEach((k) => {
            const b = btn("ar-key", k === "del" ? null : k === "±" ? "−/+" : k, () => type(k));
            if (k === "del") { b.append(icon("del")); b.setAttribute("aria-label", "Delete"); }
            if (k === "±") b.setAttribute("aria-label", "Make it negative or positive");
            pad.append(b);
        });
        const go = btn("pbtn go ar-act bd-check", "Check", check); go.disabled = !/\d/.test(B.q.typed); go.setAttribute("aria-label", "Check my answer (Enter)");
        const w = el("div", "bd-padwrap"); w.append(pad, go); return w;
    }
    /* Slope Golf's course, small enough for the question card */
    function course(q) {
        const W = A.GRID.w, H = A.GRID.h, u = 30, pad = 18, top = 44, X = (x) => pad + x * u, Y = (y) => top + (H - 1 - y) * u;
        const h = q.item, [bx, by] = h.ball, [hx, hy] = h.hole;
        let s = '<svg class="bd-course" viewBox="0 0 ' + (2 * pad + (W - 1) * u) + " " + (top + pad + 6 + (H - 1) * u) + '" role="img" aria-label="Ball at (' + h.ball + "), hole at (" + h.hole + ')"><g class="bd-cgl">';
        for (let x = 0; x < W; x++) s += '<path d="M' + X(x) + " " + Y(0) + "V" + Y(H - 1) + '"/>';
        for (let y = 0; y < H; y++) s += '<path d="M' + X(0) + " " + Y(y) + "H" + X(W - 1) + '"/>';
        s += "</g>";
        if (q.shot) {
            const [a, b] = A.golfPath(h, q.shot.rise, q.shot.run), end = q.shot.ok ? [hx, hy] : b;
            s += '<path class="bd-shot' + (q.shot.ok ? " in" : "") + '" d="M' + X(a[0]) + " " + Y(a[1]) + "L" + X(end[0]) + " " + Y(end[1]) + '"/>';
        }
        // Dec 19: nothing shows where a shot will land until they take it
        s += '<ellipse class="bd-hole" cx="' + X(hx) + '" cy="' + Y(hy) + '" rx="9" ry="4"/><path class="bd-pin" d="M' + X(hx) + " " + Y(hy) + "v-32l17 6-17 6" + '"/>';
        s += '<circle class="bd-ball" cx="' + X(bx) + '" cy="' + Y(by) + '" r="8"/>';
        // both labels sit under their point: the aiming line goes across and up or down from the ball, the flag goes up
        const lab = (x, y, t) => '<text class="bd-pt" x="' + X(x) + '" y="' + (Y(y) + 21) + '" text-anchor="' + (x <= 1 ? "start" : x >= W - 2 ? "end" : "middle") + '">' + t + "</text>";
        s += lab(bx, by, "(" + bx + ", " + by + ")") + lab(hx, hy, "(" + hx + ", " + hy + ")");
        const d = el("div", "bd-cwrap"); d.innerHTML = s + "</svg>"; return d;
    }

    function boardCard() {
        const c = el("div", "bd-card"), w = waiting(), b = B.b, head = el("div", "bd-bhead"), earns = B.m === "merge" ? AB.PER_RIGHT.merge + " slides" : "a move";
        const state = w ? (B.m === "drop" ? (b.offer ? "Pick your piece" : "Your piece is falling") : B.m === "merge" ? slidesLeft(b) : "Your square: open one") : B.q.st === "shown" ? "Next question for " + earns : "Answer to earn " + earns;
        head.append(el("span", "bd-state " + (w ? "go" : "wait"), state));
        const tools = el("div", "bd-tools");
        if (B.m === "merge") { const u = btn("bd-tool", null, undo); u.append(icon("undo"), el("span", null, "Undo (" + b.u + ")")); u.disabled = !(b.u > 0 && b.prev); u.setAttribute("aria-label", "Undo the last slide. " + b.u + " saved. Key U"); tools.append(u); }
        if (B.m === "grid") {
            const f = btn("bd-tool", null, () => { B.flag = !B.flag; render(); }); f.append(icon("flag"), el("span", null, "Flag mode")); f.setAttribute("aria-pressed", String(B.flag));
            const p = btn("bd-tool", null, probe); p.append(icon("probe"), el("span", null, "Safe Probe (" + b.p + ")")); p.disabled = !(b.p > 0) || !!B.over; p.setAttribute("aria-label", "Safe Probe: open a safe square. " + b.p + " saved. Key P");
            tools.append(f, p);
        }
        head.append(tools); c.append(head);
        if (B.m === "merge") { const k = el("div", "bd-clock" + (w ? "" : " off")); k.append(el("i")); k.setAttribute("aria-hidden", "true"); c.append(k); }
        const body = el("div", "bd-body"), board = el("div", "bd-board" + (w || B.m === "grid" ? "" : " locked"));
        board.setAttribute("role", "group"); board.setAttribute("aria-label", "Game board. " + HINT[B.m]);
        if (B.m === "drop") dropBoard(board); else if (B.m === "merge") mergeBoard(board); else gridBoard(board);
        overlay(board);
        const ct = controls();
        // Dec 18: on a phone the piece falls, so Block Drop's buttons sit right under the grid (not under the scores)
        if (ct && B.m === "drop" && narrow()) { ct.classList.add("under"); body.append(board, ct, side()); c.append(body); }
        else if (B.m === "drop") { body.append(board, side()); c.append(body); if (ct) c.append(ct); }
        else {   // Dec 23: Number Merge's arrows sit beside the board, or right under it where the scores do not fit beside it, so all of it stays on a Chromebook's screen
            const col = el("div", "bd-col"), sd = side(); col.append(board); if (B.m === "grid") col.append(whyBox()); if (ct) (window.innerWidth < 1090 ? col : sd).append(ct);
            body.append(col, sd); c.append(body);
        }
        c.append(buddyEl, bubbleEl);
        return c;
    }
    /** The line under Safe Grid: what just happened, in math. */
    function whyBox() {
        const w = el("div", "bd-why"), b = B.b, L = (b.last && !(b.last.clear && !B.over) && b.last) || {}; w.setAttribute("role", "status");
        const by = L.how ? L.how.by.map((i) => +(L.c || b.c)[i]) : [], pair = by.length > 1 ? "The " + by[0] + " and the " + by[1] + (by[0] === by[1] ? " together" : "") : "";
        if (L.boom != null) {
            w.classList.add("miss");
            if (!L.how) w.append("That was a mine, and no number had proved it safe. Find a number that already has all its mines. The other squares it touches are safe.");
            else if (pair) w.append("That was a mine. " + pair + " show it.");
            else {   // the one number that showed it: the squares it touches, as they were just before the tap
                const n = by[0], a = AB.around(b, L.how.by[0]), shown = a.filter((j) => b.c[j] === "x" && j !== L.boom).length, left = a.filter((j) => b.c[j] === "." || b.c[j] === "f").length + 1;
                w.append("That was a mine. The " + n + (left + shown > n ? " has only " + (n === 1 ? "one place" : n + " places") + " left for " + its(n) + " once the squares proved safe are out."
                    : shown ? " already had " + shown + (shown === 1 ? " mine" : " mines") + " showing and " + left + " covered " + (left === 1 ? "square left, so its last mine had to be there." : "squares left, so each one is a mine.")
                    : " touches only " + n + " covered " + (n === 1 ? "square, so its mine had to be there." : "squares, so each one is a mine.")));
            }
        } else if (L.how && !L.how.mine) { w.classList.add("good"); w.append(pair ? "Proved by the numbers. " + pair + " show that square is safe." : "Proved by the numbers. The " + by[0] + " already had " + its(by[0]) + ", so that square was safe."); }
        else if (L.why === "move" && b.here > L.open) w.append("Safe! To be sure next time, find a number that already has all its mines. The other squares it touches are safe.");
        else if (L.why === "probe") w.append("The Safe Probe opened a square that was safe.");
        else w.append(!b.here ? (b.clears ? "New board. This one may take two numbers together. The first square is always safe." : "The first square is always safe. Start anywhere.") : b.clears ? "No single number helps? Compare two that touch the same covered squares." : "Find a number that already has all its mines. The other squares it touches are safe.");
        return w;
    }
    function side() {
        const s = el("div", "bd-side"), b = B.b;
        if (B.m === "drop") {
            if (b.offer) {
                s.append(el("p", "bd-lab", "Right on the 1st try: pick one"));
                const off = el("div", "bd-offer");
                b.offer.forEach((t, k) => { const x = btn("bd-offbtn", null, () => drop.pick(k)); x.append(mini(t), el("span", null, (k ? "Or this" : "This one") + " (" + (k + 1) + ")")); off.append(x); });
                s.append(off);
            } else { const nx = el("div", "bd-next"); nx.append(el("p", "bd-lab", "Next piece"), mini(b.q[0])); s.append(nx); }
        }
        const dl = el("dl", "bd-stats");
        STATS[B.m](b).forEach(([k, v]) => { const r = el("div"); r.append(el("dt", null, k), el("dd", null, String(v))); dl.append(r); });
        const xr = el("div", "bd-xprow"); xr.append(el("dt", null, "XP this game"), el("dd", null, "+" + B.xp)); dl.append(xr);
        s.append(dl, el("p", "bd-keys-hint", HINT[B.m]));
        return s;
    }
    function overlay(board) {
        if (B.over) { const o = el("div", "bd-over"), d = el("div"); d.append(el("h4", null, B.over.h), el("p", null, B.over.p)); o.append(d); board.append(o); return; }
        if (B.m === "merge" && B.b.stuck) {
            const o = el("div", "bd-over"), d = el("div"), row = el("div", "bd-overbtns");
            d.append(el("h4", null, "The board is full"), el("p", null, "Take the last slide back, or start a fresh board. Your points stay."));
            if (B.b.u > 0 && B.b.prev) row.append(btn("pbtn ghost", "Undo", undo));
            row.append(btn("pbtn go", "Fresh board", () => act((b) => AB.mergeFresh(b))));
            d.append(row); o.append(d); board.append(o);
        }
    }
    /** Dec 21: the same piece moved. Only the squares are painted; the buttons and the rest of the page stay put. Before,
        everything was drawn again on every fall, so a tap that was still down as the piece dropped a row was lost. */
    function dropPaint() {
        const g = R.isConnected && R.querySelector(".bd-dgrid"), v = AB.dropView(B.b).join("");
        if (!g || g.children.length !== v.length) return false;
        for (let i = 0; i < v.length; i++) { const c = cellCls(v[i]), x = g.children[i]; if (x.className !== c) x.className = c; }
        B.fx = false; return true;
    }
    const cellCls = (ch) => (ch === ":" ? "gh" : ch !== "." ? "p" + ch.toUpperCase() + (ch === ch.toLowerCase() ? " cur" : "") : "");
    function dropBoard(board) {
        const g = el("div", "bd-dgrid"), v = AB.dropView(B.b);
        v.join("").split("").forEach((ch) => { const i = el("i"); i.className = cellCls(ch); g.append(i); });
        const w = el("div", "bd-dwrap" + (clrUp ? " clr" : "")); w.append(g); if (clr && clr.live()) w.append(clr.el); board.append(w);
    }
    function mini(t) {
        const m = el("div", "bd-mini"), cells = AB.shapeCells(t), dy = Math.min(...cells.map((c) => c[1])), set = new Set(cells.map(([x, y]) => x + "," + (y - dy)));
        for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) { const i = el("i"); if (set.has(x + "," + y)) i.className = "p" + t; m.append(i); }
        m.setAttribute("aria-hidden", "true"); return m;
    }
    function mergeBoard(board) {
        const g = el("div", "bd-mgrid"), L = B.b.last || {};
        B.b.t.forEach((v, i) => {
            const t = el("i", v ? (v >= 1024 ? "big" : "v" + v) : ""); if (v) t.textContent = v;
            if (B.fx && L.joined && L.joined.includes(i)) t.classList.add("pop");   // only right after the swipe, not on every redraw
            if (B.fx && L.spawn === i) t.classList.add("new");
            g.append(t);
        });
        let x0 = 0, y0 = 0, on = false;
        g.addEventListener("pointerdown", (e) => { on = true; x0 = e.clientX; y0 = e.clientY; });
        g.addEventListener("pointercancel", () => { on = false; });
        g.addEventListener("pointerup", (e) => {
            if (!on) return; on = false;
            const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
            swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "R" : "L") : dy > 0 ? "D" : "U");
        });
        g.setAttribute("aria-label", "Tiles: " + B.b.t.map((v) => v || "empty").join(", "));
        board.append(g);
    }
    function gridBoard(board) {
        const g = el("div", "bd-sgrid"), show = B.over && B.over.show, c = show ? show.c : B.b.c, mines = show ? new Set(show.mines) : null, how = !show && B.b.last && !B.b.last.clear && B.b.last.how, by = how ? how.by : [];
        for (let i = 0; i < c.length; i++) {
            const x = btn(""), ch = c[i];
            if (/\d/.test(ch)) { x.className = "open n" + ch; x.textContent = ch === "0" ? "" : ch; x.setAttribute("aria-label", ch === "0" ? "open, no mines touching" : "open, " + ch + " mines touching"); }
            else if (ch === "x" || (mines && mines.has(i))) { x.className = "mine" + (ch === "x" ? " hit" : ""); x.setAttribute("aria-label", ch === "x" ? "a mine you hit" : "mine"); }
            else if (ch === "f") { x.className = "flag"; x.append(icon("flag")); x.setAttribute("aria-label", "flagged square"); }
            else x.setAttribute("aria-label", "hidden square");
            if (by.includes(i)) x.classList.add("by");   // the numbers the line under the board is talking about
            if (i === B.cursor && !show) x.classList.add("cursor");
            x.onclick = () => { B.cursor = i; if (!show) openSq(i); else render(); };
            x.oncontextmenu = (e) => { e.preventDefault(); if (!show) { B.cursor = i; act((bd) => AB.gridFlag(bd, i)); } };
            g.append(x);
        }
        board.append(g);
    }
    function controls() {
        const c = el("div", "bd-ctrls");
        if (B.m === "grid") {   // Dec 23: only on the machine in the hall, where the stick moves the frame and this button opens that square (css/cabplay.css)
            c.classList.add("bd-openrow"); const x = btn("pbtn go bd-dropbtn bd-openbtn", B.flag ? "Flag" : "Open", () => openSq(B.cursor)); x.disabled = !waiting() || !!B.over; x.setAttribute("aria-label", (B.flag ? "Flag" : "Open") + " the square in the frame (Space)"); c.append(x); return c;
        }
        const b = (ic, fn, label, cls) => { const x = btn("bd-cbtn" + (cls ? " " + cls : ""), null, fn); if (ic) x.append(icon(ic)); x.setAttribute("aria-label", label); c.append(x); return x; };
        if (B.m === "drop") {
            const off = !B.b.cur || !!B.over;
            [["left", drop.l, "Slide left"], ["turn", drop.t, "Turn"], ["right", drop.r, "Slide right"], ["down", drop.s, "Step down"]].forEach(([ic, fn, label]) => { const x = fast(b(ic, null, label), fn); x.disabled = off; });
            const d = fast(btn("pbtn go bd-dropbtn", "Drop"), drop.d); d.disabled = off; d.setAttribute("aria-label", "Drop the piece (Space)"); c.append(d);
        } else {
            const pad = el("div", "bd-pad"), off = !(B.b.mv > 0) || B.b.stuck || !!B.over;
            [["up", "U", "u"], ["left", "L", "l"], ["down", "D", "d"], ["right", "R", "r"]].forEach(([ic, d, k]) => { const x = btn("bd-cbtn " + k, null, () => swipe(d)); x.append(icon(ic)); x.disabled = off; x.setAttribute("aria-label", "Swipe " + { U: "up", L: "left", D: "down", R: "right" }[d]); pad.append(x); });
            c.append(pad);
        }
        return c;
    }

    /* ---------- keys ---------- */
    document.addEventListener("keydown", (ev) => {
        if (!B || B.step !== "play" || ev.ctrlKey || ev.metaKey || ev.altKey || !R.isConnected) return;
        const tg = ev.target; if (tg && (tg.tagName === "INPUT" || tg.tagName === "TEXTAREA" || tg.isContentEditable)) return;
        if (document.querySelector(".cel")) return;   // a celebration card is open over the game
        if (ev.repeat && (ev.key === " " || ev.key === "Enter")) { ev.preventDefault(); return; }   // Dec 21: a held Space drops one piece, not the next one too
        const k = ev.key, lk = k.length === 1 ? k.toLowerCase() : k, q = B.q, hit = (fn) => { ev.preventDefault(); fn(); };
        if (q.st === "ask" && q.k === "std") {
            if (k === "Enter") return hit(check); const x = keyFor(q.item, k); if (x) return hit(() => { if (x.pick != null) { q.pick = x.pick; renderQ(); } else type(x); });
        } else if (q.st === "ask" && q.k !== "wait") {
            if (k === "/" && q.k === "golf") return hit(() => type("/"));
            if (/^[0-9]$/.test(k)) return hit(() => type(k));
            if (k === "-") return hit(() => type("±"));
            if (k === "Backspace") return hit(() => type("del"));
            if (k === "Enter") return hit(check);
        } else if (q.st === "shown" && (k === "Enter" || k === " ")) return hit(nextQ);
        if (B.over) return;
        if (B.m === "drop") {
            if (B.b.offer && (k === "1" || k === "2")) return hit(() => drop.pick(k === "2" ? 1 : 0));
            if (!B.b.cur) return;
            if (k === "ArrowLeft" || lk === "a") return hit(drop.l); if (k === "ArrowRight" || lk === "d") return hit(drop.r);
            if (k === "ArrowUp" || lk === "w" || lk === "x") return hit(drop.t); if (lk === "z") return hit(drop.tb);
            if (k === "ArrowDown" || lk === "s") return hit(drop.s); if (k === " " || k === "Enter") return hit(drop.d);
        } else if (B.m === "merge") {
            const d = { ArrowLeft: "L", a: "L", ArrowRight: "R", d: "R", ArrowUp: "U", w: "U", ArrowDown: "D", s: "D" }[lk];
            if (d && B.b.mv > 0) return hit(() => swipe(d));
            if (lk === "u") return hit(undo);
        } else {
            const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -B.b.w, ArrowDown: B.b.w }[k];
            if (mv) return hit(() => { const n = B.cursor + mv; if (n >= 0 && n < B.b.c.length && !(Math.abs(mv) === 1 && Math.floor(n / B.b.w) !== Math.floor(B.cursor / B.b.w))) B.cursor = n; render(); });
            if (k === " " || (k === "Enter" && q.st === "move")) return hit(() => openSq(B.cursor));
            if (lk === "f") return hit(() => act((b) => AB.gridFlag(b, B.cursor)));
            if (lk === "p") return hit(probe);
        }
    });

    return {
        /** From the Arcade's lobby: the picker. m: with that board already picked (Dec 22: its own machine in the Arcade Hall, js/hallPage.js). */
        open(m) { const a = m && ctx.aim ? ctx.aim(m) : null; P = pickOf(); sure = ""; if (a) { P.m = m; openStd(m, a.s); return; } if (m && MODES.some((x) => x.m === m)) { P.m = m; keepPick(); } sure = ""; B = { step: "pick" }; Cel.play("tap"); ctx.redraw(); },
        view,
        active: () => !!B,
        /** Which board: the one being played, or the one picked. */
        now: () => (B && B.m) || P.m,
        /** The board being played, "" on the picker. */
        playing: () => (B && B.step !== "pick" ? B.m : ""),
        /** In the middle of something (a question with a try used, a move to make, a board flash): no save just now. */
        busy: () => !!(B && B.step === "play" && (B.over || waiting() || (B.q.st === "ask" && (B.q.tries || B.q.typed || B.q.pick)))),
        /** Leaving the Arcade or the page: the questions since the last round count, and the board is kept. */
        stop() { if (B && B.step === "play") { closeRun(); persist(); } clearTimeout(overT); if (clr) clr.stop(); B = null; keepFall(); keepSlide(); },
        /** One board in words, for its machine in the Arcade Hall: what it is, the board waiting for them, their best, what they last practised. */
        words(m) { const x = MODES.find((q) => q.m === m), k = kept(m), sc = k && SCORE[m](k.b), bt = Math.max(ctx.best ? +ctx.best(m).bt || 0 : 0, k ? btHere(k.b) : 0); return { d: x.d, perk: x.perk, yours: sc ? sc[0] + " " + sc[1] : "", best: bt > 0 ? BEST_WORDS[m](bt).replace(/^Best( tile)?: /, (a, t) => (t ? "Tile " : "")) : "", p: practiceName(pickOf().p) }; },
        /** The lobby line: boards kept in this browser. */
        saved: () => AB.KINDS.filter((m) => kept(m)).length,
    };
}
