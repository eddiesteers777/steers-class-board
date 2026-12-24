/* ==========================================
   Anchor Board — the student game's modes: the rules (Dec 21, 2026).
   Eddie: "I want the concept to change like blooket and gimkit have different game modes. So rather than figuring out a
   code to crack it is something different" and "1. Is cool make it similar to risk. Start here but make them all."

   Vault Raid (js/vaultCore.js) is unchanged and is one mode. The other four use the same room, questions, work pad, steps,
   report and profiles; only what a right answer does is different:
     grab    Island Grab: teams earn troops, then claim and battle for lands on a map, with dice
     kraken  Kraken: the whole class crews one ship against a sea monster: fire, shield or repair
     reef    Reef Builder: shells buy sea creatures, and every creature pays on each right answer after
     dive    Deep or Done: each right answer goes deeper for more; bank it, or risk it on the next question

   Pure rules only (no page, no store), tested in tools/board/modes.test.mjs. The Remote is the referee (js/liveRoom.js).
   What they share: G is the game's state (H.gm: kept on the teacher's private game, no lists inside lists), p is a player
   and p.gs is that player's own state in the mode. p.c is the score, as in Vault Raid. Scores only go up.
========================================== */
import { LANDS, ISLES, HARBORS } from "./islandMap.js?v=1";

/** The name over all the modes (Eddie hasn't picked it yet: change it here and it changes everywhere). */
export const GAME_NAME = "Deep Dive";
/** k: key; nm: name; ic: icon; unit: what the score counts; tag: one line; how: the student's three steps. */
export const MODES = [
    { k: "vault", nm: "Vault Raid", ic: "🔐", unit: "coins", tag: "Crack classmates' codes and take a share of their coins.", kind: "Solo or teams" },
    { k: "grab", nm: "Island Grab", ic: "🏝️", unit: "points", tag: "Teams battle for the map. Right answers earn troops.", kind: "Teams",
        how: [["💡", "Answer right to earn troops. Streaks earn more."], ["🏝️", "Tap the map: claim a land next to yours, or guard one you own."], ["🎲", "Attacks roll dice. More troops means better odds."]],
        about: "Teams start in their own harbors. A right answer earns 3 troops (more on a streak), and the student spends them on the map: claim a wild land, attack another team, or guard a land they own. Battles roll dice like the classic board game, and the student sees the odds first. Holding a whole island earns the team extra troops. A team's harbor can't be taken, so nobody is ever knocked out. The team with the most land when time runs out wins." },
    { k: "kraken", nm: "Kraken", ic: "🐙", unit: "points", tag: "The whole class against one sea monster.", kind: "Whole class",
        how: [["💡", "Answer right to earn a move on the ship."], ["💥", "Fire the cannons, raise the shield or repair the ship."], ["⚖️", "Keep the ship above half. If it sinks, the Kraken gets a point and heals."]],
        about: "The whole class crews one ship. Each right answer earns a move: fire the cannons, raise the shield, or repair the ship. The Kraken hits back about every 20 seconds, and every third hit is a big slam the class can see coming. It is crew against Kraken: every Kraken beaten is a point for the crew, and every time the ship goes under is a point for the Kraken, which also heals all the way. A badly hurt ship (under half) fires at half power, so firing alone loses. Whoever is ahead when time runs out wins. It adjusts to the size and pace of the class, and no student loses points." },
    { k: "reef", nm: "Reef Builder", ic: "🪸", unit: "shells", tag: "Buy sea creatures that pay you on every right answer.", kind: "Solo",
        how: [["💡", "Answer right to earn shells."], ["🐠", "Buy creatures. Each one pays you on every right answer after."], ["🐋", "Buy small now, or save for something big. More kinds pay a bonus."]],
        about: "Right answers earn shells. Students spend them on eight sea creatures, and every creature they own pays again on each right answer after that. The choice is the math: a small one now, or save for a big one. The score is every shell a student has ever earned, so spending never lowers it. Nobody can take anything from anyone." },
    { k: "dive", nm: "Deep or Done", ic: "🤿", unit: "points", tag: "Go deeper for more, or go up and bank it.", kind: "Solo",
        how: [["💡", "Each right answer takes you deeper. The biggest treasure is at the bottom."], ["⬆️", "Go up and bank it, or keep diving."], ["⚠️", "A miss sends you up with half. What you banked is always safe."]],
        about: "Each right answer takes a student's sub deeper, and the treasure at the very bottom is the biggest. After every one they choose: go up and bank it, or keep diving. A miss sends them up with half of that dive's treasure. Banked treasure is always safe, and when time runs out every sub comes up with everything it has." },
];
export const modeOf = (k) => MODES.find((m) => m.k === k) || MODES[0];
/** Which mode a game document is (older games have no gmk: Vault Raid). "" for Vault Raid, so `if (modeKey(H))` reads "a new mode". */
export const modeKey = (H) => (H && H.gmk && H.gmk !== "vault" && MODES.some((m) => m.k === H.gmk) ? H.gmk : "");

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = (v) => Math.round(v * 10) / 10, sum = (l) => l.reduce((a, b) => a + b, 0);

/* ---------- Island Grab ---------- */
export { LANDS, ISLES, HARBORS };
/** Team colors, in the order of the team list (Krakens, Sharks, Whales, Octopi, Dolphins, Crabs, Turtles, Pufferfish). */
export const TEAM_COLORS = ["#8B4DF0", "#5E7186", "#1F66E5", "#E8439A", "#12A9C9", "#E5402F", "#249B4B", "#F09A14"];
/** The teams' names, in the same order (js/liveRoom.js TEAMS). */
export const TEAM_NAMES = [["🦑", "Krakens"], ["🦈", "Sharks"], ["🐋", "Whales"], ["🐙", "Octopi"], ["🐬", "Dolphins"], ["🦀", "Crabs"], ["🐢", "Turtles"], ["🐡", "Pufferfish"]];
export const LAND_MAX = 8, TROOP_MAX = 30, TROOPS_RIGHT = 3;
const START_TROOPS = 3, WILD = 2, WILD_STRONG = 4, STRONG = ["The Crater", "Snowcap", "Sun Temple", "Lighthouse"];
const isleLands = (g) => LANDS.map((l, i) => (l.g === g ? i : -1)).filter((i) => i >= 0);
const ISLE_LANDS = ISLES.map((_, g) => isleLands(g));
export const landsOf = (G, t) => G.o.map((o, i) => (o === t ? i : -1)).filter((i) => i >= 0);
/** The islands this team holds all of. */
export const islesOf = (G, t) => ISLE_LANDS.map((ls, g) => (ls.every((i) => G.o[i] === t) ? g : -1)).filter((g) => g >= 0);
/** A team's score on the map: 1 a land, 2 more for each whole island. */
export const landScore = (G, t) => landsOf(G, t).length + 2 * islesOf(G, t).length;
/** The lands this team can attack: next to a land it holds, or to its harbor. */
export function reach(G, t) {
    const s = new Set((HARBORS[t] || HARBORS[0]).nb); landsOf(G, t).forEach((i) => LANDS[i].nb.forEach((j) => s.add(j)));
    return [...s].filter((i) => G.o[i] !== t).sort((a, b) => a - b);
}
/** Teams can be added after the game starts (a late student): each gets its harbor, and its first land when no one has it. */
function addTeams(G, tn) { while (G.tn < Math.min(tn, HARBORS.length)) { const i = HARBORS[G.tn].nb[0]; if (G.o[i] < 0) { G.o[i] = G.tn; G.n[i] = START_TROOPS; } G.tn++; } }
/** One battle to the end, by the classic rules: up to 3 dice against 2, highest against highest, a tie goes to the defender. */
export function battle(a, d, rand = Math.random) {
    const roll = (n) => Array.from({ length: n }, () => 1 + Math.floor(rand() * 6)).sort((x, y) => y - x), rounds = [];
    while (a > 0 && d > 0) {
        const A = roll(Math.min(3, a)), B = roll(Math.min(2, d));
        for (let i = 0; i < Math.min(A.length, B.length); i++) if (A[i] > B[i]) d--; else a--;
        rounds.push(A.join("") + "-" + B.join(""));
    }
    return { a, d, won: d === 0, dice: rounds.slice(-6).join("|"), rounds: rounds.length };
}
/* The chance to win, worked out exactly (every roll counted once), so the odds a student sees are the real ones. */
const LOSS = {};
function losses(x, y) {   // x and y dice: { "attacker lost, defender lost": chance }
    const key = x + "" + y; if (LOSS[key]) return LOSS[key];
    const out = {}, all = Math.pow(6, x + y);
    for (let k = 0; k < all; k++) {
        const v = []; let q = k; for (let i = 0; i < x + y; i++) { v.push(1 + (q % 6)); q = Math.floor(q / 6); }
        const A = v.slice(0, x).sort((m, n) => n - m), B = v.slice(x).sort((m, n) => n - m); let la = 0, ld = 0;
        for (let i = 0; i < Math.min(x, y); i++) if (A[i] > B[i]) ld++; else la++;
        const kk = la + "," + ld; out[kk] = (out[kk] || 0) + 1 / all;
    }
    return (LOSS[key] = Object.entries(out).map(([kk, p]) => [...kk.split(",").map(Number), p]));
}
const ODDS = new Map();
export function odds(a, d) {
    if (d <= 0) return 1; if (a <= 0) return 0;
    const k = a + ":" + d; if (ODDS.has(k)) return ODDS.get(k);
    const v = losses(Math.min(3, a), Math.min(2, d)).reduce((s, [la, ld, p]) => s + p * odds(a - la, d - ld), 0);
    ODDS.set(k, v); return v;
}

/* ---------- Kraken ---------- */
export const HIT_MS = 20000, SLAM_EVERY = 3;
const HARD = 2.05;   // set so a class that only fires loses, and one that shields and repairs in time wins (tools/board/modes-sim.mjs)
export const HURT = 50;   // under this, the ship is badly hurt and its cannons do half damage
export const firePower = (G) => (G && G.hull < HURT ? 0.5 : 1);
const FIRE = 10, SHIELD = 130, REPAIR = 100;   // a shield or repair is this many percent of the ship, shared by the class
export const KRAKENS = ["The Kraken", "Ink Fury", "Storm Beak", "The Deep King", "Old Eight Arms", "The Abyss"];
const crew = (n) => Math.max(3, +n || 0);
function nextHit(G, now, wait) {
    G.hn = (+G.hn || 0) + 1; G.big = G.hn % SLAM_EVERY === 0 ? 1 : 0; G.nx = now + (wait || HIT_MS);
    // It hits about as hard as the class can keep up with: a slower class gets a gentler Kraken.
    const pace = G.hn <= 1 ? 0.7 : clamp((+G.rs || 0) / (crew(G.pn) * 0.33), 0.5, 1.2);
    // 55 at most: a full shield (60) can always stop a slam.
    G.dm = Math.min(55, Math.round((G.big ? 26 : 12) * HARD * pace * (1 + 0.07 * (G.lv - 1)) * Math.max(0.8, 1 - 0.1 * (+G.ease || 0))));
    G.rs = 0;   // right answers since the last hit: start counting again
}
function spawn(G, now) {
    const n = crew(G.pn), mins = Math.max(0.5, (now - G.t0) / 60000);
    const want = G.lv === 1 ? 14 * n : ((+G.rt || 0) / mins) * 12 * 0.7 * 2.5 * (1 + 0.15 * (G.lv - 2));   // about 2 to 3 minutes each
    G.mx = G.hp = Math.max(40, Math.round(clamp(want, 10 * n, 70 * n) / 10) * 10);
}
/** The Kraken's hit when its time comes. Returns null, or { feed, k } for the game's news. */
export function tick(k, G, o) {
    if (k !== "kraken" || !G || o.now < G.nx) return null;
    const dm = G.dm, ab = Math.min(G.sh, dm), big = G.big; G.sh = r1(G.sh - ab); G.hull = r1(G.hull - (dm - ab)); G.pn = o.n;
    G.hit = { t: o.now, dm: r1(dm - ab), ab: r1(ab), big };
    let feed = big ? (ab >= dm ? "SLAM! The shield held!" : "SLAM! The ship took " + Math.round(dm - ab) + " damage") : ab >= dm ? "The shield blocked the Kraken" : "The Kraken hit the ship: " + Math.round(dm - ab) + " damage";
    if (G.hull <= 0) { G.hull = 100; G.sh = 20; G.hp = G.mx; G.sunk = (+G.sunk || 0) + 1; G.ease = (+G.ease || 0) + 1; G.hit.sunk = 1; feed = "The ship went under! A point for the Kraken, and it healed. The crew has a new ship."; }
    nextHit(G, o.now); return { feed, k: "event" };
}

/** Who is ahead: 1 the crew, -1 the Kraken, 0 even. */
export const crewLead = (G) => Math.sign((+G.kd || 0) - (+G.sunk || 0));

/* ---------- Reef Builder ---------- */
/** [key, name, price of the first one, what one pays on every right answer]. Each one after costs half again. */
/* The curve is kept flat on purpose (Dec 21 audit: the first one ran away to 15 times the middle student in 20 minutes). */
export const CREATURES = [["coral", "Coral", 10, 2], ["clown", "Clownfish", 25, 3], ["crab", "Crab", 45, 4], ["turtle", "Sea turtle", 65, 5], ["octo", "Octopus", 90, 7], ["dolphin", "Dolphin", 120, 8], ["shark", "Shark", 150, 10], ["whale", "Whale", 200, 12]];
export const COPY_MAX = 3;
export const priceOf = (gs, i) => Math.max(1, Math.round((CREATURES[i][2] * Math.pow(1.5, gs.it[i]) * (gs.half ? 0.5 : 1)) / 5) * 5);
export const kindsOf = (gs) => gs.it.filter((n) => n > 0).length;
export const varietyOf = (gs) => { const n = kindsOf(gs); return n >= 8 ? 0.25 : n >= 4 ? 0.1 : 0; };
/** What this reef pays on a right answer. */
export const payOf = (gs) => Math.round(sum(gs.it.map((n, i) => n * CREATURES[i][3])) * (1 + varietyOf(gs)));

/* ---------- Deep or Done ---------- */
/** [what's there, its picture, what it's worth], by depth. Worked out so the best place to bank depends on how sure a student is:
    about 3 down for someone who gets half right, 4 or 5 at 65%, and all the way to the bottom at 80% and up. */
export const FINDS = [["A bottle with a note", "fi-bottle", 10], ["Gold coins", "coin", 15], ["A giant pearl", "fi-pearl", 20], ["A lost gem", "fi-gem", 25], ["A golden cup", "fi-cup", 25], ["A king's crown", "crown", 25], ["A locked chest", "chest-closed", 30], ["The treasure at the bottom", "chest-open", 70]];
export const BOTTOM = FINDS.length, METERS = 500;
const AIR = 0.2;

/* ---------- every mode ---------- */
/** A game's state at Start. o: { now, n (players), tn (teams) }. */
export function newState(k, o) {
    const G = { t0: o.now };
    if (k === "grab") { Object.assign(G, { tn: 0, o: LANDS.map(() => -1), n: LANDS.map((l) => (STRONG.includes(l.nm) ? WILD_STRONG : WILD)), ev: [] }); addTeams(G, Math.max(1, o.tn || 1)); }
    if (k === "kraken") { Object.assign(G, { lv: 1, pn: o.n, hull: 100, sh: 0, kd: 0, sunk: 0, rt: 0, rs: 0, hn: 0, hit: null, sf: 0, ss: 0, sr: 0, ev: [] }); spawn(G, o.now); nextHit(G, o.now, 30000); }
    return G;
}
export function newPlayer(k) {
    return k === "grab" ? { tr: 0, cap: 0, used: 0, ef: 0 } : k === "kraken" ? { mv: 0, pw: 0, f: 0, s: 0, r: 0, ef: 0 } : k === "reef" ? { w: 0, it: CREATURES.map(() => 0), half: 0, ef: 0 } : k === "dive" ? { d: 0, h: 0, air: 0, best: 0, dv: 0, x2: 0, ef: 0 } : null;
}
/** The troops a right answer earns: { n, why: [[text, troops]] }. */
export function troopsFor(G, t, o) {
    if (o.half) return { n: o.dbl ? 4 : 2, why: [["Second try", 2]] };
    const why = [[o.fix ? "Fixed it" : "Right answer", TROOPS_RIGHT]], isl = islesOf(G, t).length;
    if (o.st >= 5) why.push(["5 in a row", 2]); else if (o.st >= 3) why.push(["3 in a row", 1]);
    if (o.lv > 1) why.push([o.lv > 2 ? "Gold question" : "Silver question", o.lv - 1]);
    if (isl) why.push([isl > 1 ? isl + " whole islands" : "Whole island", isl]);
    if (o.behind) why.push(["Catch-up boost", 2]);
    return { n: sum(why.map((x) => x[1])) * (o.dbl ? 2 : 1), why };
}
/** The team furthest behind on the map (for the catch-up boost): fewer lands than every other team. */
export function lastTeam(G) { const s = Array.from({ length: G.tn }, (_, t) => landScore(G, t)), lo = Math.min(...s); return s.length > 1 && s.filter((x) => x === lo).length === 1 ? s.indexOf(lo) : -1; }
/**
 * A right answer. o: { plus (the usual coins: 10, more on a streak, doubled in a bonus round), st (streak), lv (1 to 3),
 * half (a fix after a quick guess), fix (a fix after a real try: it pays in full, only the streak is gone), dbl (bonus round), behind (catch-up boost), t (team), n (players), now, rand }.
 * Adds to the player's score and returns what they earned, for their screen.
 */
export function right(k, G, p, o) {
    const gs = p.gs || (p.gs = newPlayer(k)), rand = o.rand || Math.random, lv = clamp(+o.lv || 1, 1, 3); let plus = Math.max(0, Math.round(o.plus || 0));
    if (k === "grab") { const w = troopsFor(G, o.t, Object.assign({}, o, { lv })), was = gs.tr; gs.tr = Math.min(TROOP_MAX, gs.tr + w.n); p.c += plus; return { plus, tr: gs.tr - was, why: w.why.map((x) => x[0] + " +" + x[1]), dbl: o.dbl ? 1 : 0 }; }
    if (k === "kraken") {
        const pw = (o.half ? 0.5 : 1 + 0.15 * Math.min(4, Math.max(0, (o.st || 1) - 1)) + 0.25 * (lv - 1)) * (o.dbl ? 2 : 1); gs.mv++; gs.pw = r1(gs.pw + pw);
        if (G) { G.rt = (+G.rt || 0) + 1; G.rs = (+G.rs || 0) + 1; G.pn = o.n; } p.c += plus; return { plus, pw: r1(pw) };
    }
    if (k === "reef") {
        const pay = Math.round(payOf(gs) * (o.half ? 0.5 : 1) * (o.dbl ? 2 : 1)), extra = o.behind ? Math.max(5, Math.round((plus + pay) * 0.5)) : 0;
        gs.w += plus + pay + extra; p.c += plus + pay + extra; return { plus: plus + pay + extra, base: plus, pay, extra };
    }
    if (k === "dive") {
        gs.d = Math.min(BOTTOM, gs.d + 1); gs.best = Math.max(gs.best, gs.d); const x2 = gs.x2 ? 1 : 0; gs.x2 = 0;
        const loot = Math.round(FINDS[gs.d - 1][2] * (o.half ? 0.5 : 1) * (1 + 0.25 * (lv - 1)) * (o.dbl ? 2 : 1) * (x2 ? 2 : 1) * (o.behind ? 1.5 : 1)); gs.h += loot;
        const r = { plus: 0, loot, d: gs.d, x2 }; if (!gs.air && gs.d < BOTTOM && rand() < AIR) { gs.air = 1; r.air = 1; }
        if (gs.d === BOTTOM) { r.plus = gs.h; r.bottom = 1; p.c += gs.h; gs.h = 0; gs.d = 0; gs.dv++; }
        return r;
    }
    return { plus };
}
/* Effort (Dec 21 audit: a student who works slowly or misses a lot hardly got to play). Every question a student gets right
   or gives a real try (js/liveRoom.js decides: not a quick guess) fills one of three dots; three dots earn a bonus. */
export const EFFORT_EVERY = 3;
export const EFFORT = { grab: "2 troops", kraken: "a move", reef: "10 shells", dive: "an air tank" };
/** Counts one. Returns the bonus's words when it filled the dots, or "". */
export function effort(k, G, p) {
    const gs = p.gs || (p.gs = newPlayer(k)); if (!EFFORT[k]) return ""; gs.ef = (+gs.ef || 0) + 1; if (gs.ef % EFFORT_EVERY) return "";
    if (k === "grab") gs.tr = Math.min(TROOP_MAX, gs.tr + 2);
    if (k === "kraken") { gs.mv++; gs.pw = r1(gs.pw + 1); }
    if (k === "reef") { gs.w += 10; p.c += 10; }
    if (k === "dive") { if (gs.air) { p.c += 10; return "10 points banked"; } gs.air = 1; }
    return EFFORT[k];
}
/**
 * What a student did well, best first, for the end screen in place of a low place. lg: their answers [{ ok, fx }],
 * o: { best (streak), ef, pb (a new personal best) }. Only true things, and there is always at least one.
 */
export function growth(lg, o = {}) {
    const out = [], n = lg.length, h = Math.floor(n / 2), pc = (l) => Math.round(100 * l.filter((x) => x.ok).length / Math.max(1, l.length)), a = pc(lg.slice(0, h)), b = pc(lg.slice(h)), fx = lg.filter((x) => !x.ok && x.fx).length, r = lg.filter((x) => x.ok).length;
    if (o.pb) out.push(["🏅", "Your best game yet!", "More " + (o.unit || "points") + " than any game you've played in this mode."]);
    if (n >= 6 && b >= a + 10) out.push(["📈", "You got stronger as you played", a + "% right in the first half, " + b + "% in the second."]);
    if (n >= 2 && r === n) out.push(["💯", "You got every one right", n + " for " + n + " on the first try."]);
    if (fx) out.push(["🔧", fx === 1 ? "You fixed a miss" : "You fixed " + fx + " misses", "You didn't quit on " + (fx === 1 ? "it." : "them.")]);
    if (o.best >= 3) out.push(["🔥", o.best + " in a row", "Your longest streak today."]);
    if (o.ef >= 2) out.push(["💪", "You gave " + o.ef + " questions a real try", "That's what makes you better."]);
    if (!out.length) out.push(r ? ["⭐", r === 1 ? "You got one right" : "You got " + r + " right", "Every one counts."] : ["👋", "Thanks for playing", "Come back and try for a streak."]);
    return out;
}
/** A miss on the first try. Only Deep or Done does anything: the sub comes up with half (an air tank saves the dive). */
export function miss(k, G, p) {
    if (k !== "dive" || !p.gs || !p.gs.d) return null;
    const gs = p.gs; if (gs.air) { gs.air = 0; return { air: 1, h: gs.h, d: gs.d }; }
    const kept = Math.floor(gs.h / 2), lost = gs.h - kept, d = gs.d; p.c += kept; gs.h = 0; gs.d = 0; gs.dv++; return { kept, lost, d };
}
/** The teacher counted a miss as right later: the points, and what a plain right answer earns in the mode (while playing). */
export function late(k, G, p, plus, playing) {
    p.c += plus; const gs = p.gs; if (!gs) return;
    if (k === "reef") { gs.w += plus; if (playing) { const y = payOf(gs); gs.w += y; p.c += y; } }
    if (playing && k === "grab") gs.tr = Math.min(TROOP_MAX, gs.tr + TROOPS_RIGHT);
    if (playing && k === "kraken") { gs.mv++; gs.pw = r1(gs.pw + 1); }
}
/** Points that aren't from a question (a shout-out). */
export function gift(k, p, v) { p.c += v; if (k === "reef" && p.gs) p.gs.w += v; }
const isleWon = (G, i, t) => ISLE_LANDS[LANDS[i].g].every((j) => G.o[j] === t);
/**
 * A student's move. cmd: "a" (grab: "land:troops"), "f" "s" "r" (kraken), "b" (reef: which creature), "u" (dive: go up).
 * o: { arg, t (team), n (players), now, rand, lock (a truce), players }. Returns { ok: 1, … } or { ok: 0, why }.
 * feed/fk: a line for the game's news ("@" stands for the student's name); room: 1 when every screen should update.
 */
export function act(k, G, p, cmd, o) {
    const no = (why) => ({ ok: 0, why }), gs = p.gs || (p.gs = newPlayer(k)), rand = o.rand || Math.random;
    if (k === "grab") {
        if (cmd !== "a") return no("That didn't work. Try again.");
        const [i, want] = String(o.arg || "").split(":").map((x) => Math.floor(+x)), L = LANDS[i]; addTeams(G, o.tn || 0);
        if (!L) return no("Tap a land on the map."); if (gs.tr < 1) return no("No troops left. Answer a question to earn more.");
        let n = clamp(want || 0, 1, gs.tr);
        if (G.o[i] === o.t) {
            const room = LAND_MAX - G.n[i]; if (room <= 0) return no(L.nm + " is full (" + LAND_MAX + " troops)."); n = Math.min(n, room);
            G.n[i] += n; gs.tr -= n; gs.used += n; return { ok: 1, k: "add", l: i, n, now: G.n[i], room: 1 };
        }
        if (!reach(G, o.t).includes(i)) return no(L.nm + " is too far. Pick a land next to yours.");
        const from = G.o[i], d0 = G.n[i]; if (o.lock && from >= 0) return no("Truce! You can still claim wild lands and guard your own.");
        const b = battle(n, d0, rand); gs.tr -= n; gs.used += n;
        const ev = { t: o.now, l: i, by: o.t, from, won: b.won ? 1 : 0 }, r = { ok: 1, k: b.won ? "win" : "lose", l: i, n, d0, left: b.won ? b.a : b.d, dice: b.dice, from, room: 1, pts: 0 };
        if (b.won) {
            const lost = from >= 0 && isleWon(G, i, from); G.o[i] = o.t; G.n[i] = Math.min(LAND_MAX, b.a); gs.cap++; r.pts = from >= 0 ? 10 : 5;
            if (isleWon(G, i, o.t)) { r.isle = LANDS[i].g; r.pts += 20; ev.isle = r.isle; } p.c += r.pts;
            r.fk = r.isle != null ? "isle" : "grab"; r.feed = r.isle != null ? "%t hold all of " + ISLES[r.isle].nm + "!" : "@ took " + L.nm + (from >= 0 ? " from the %f" : "") + (lost ? " and broke up " + ISLES[L.g].nm : "");
        } else { G.n[i] = b.d; if (from >= 0) { r.fk = "hold"; r.feed = "The %f held " + L.nm; } }
        G.ev = (G.ev || []).concat([ev]).slice(-8); return r;
    }
    if (k === "kraken") {
        if (!["f", "s", "r"].includes(cmd)) return no("That didn't work. Try again."); if (gs.mv < 1) return no("Answer a question to earn a move.");
        const pw = gs.pw / gs.mv; G.pn = o.n || G.pn; const r = { ok: 1, k: cmd, room: 1, pts: 3 };
        if (cmd === "r" && G.hull >= 100) return no("The ship is already in perfect shape. Fire or raise the shield!"); if (cmd === "s" && G.sh >= 60) return no("The shield is at full strength. Fire or repair!");
        gs.mv--; gs.pw = gs.mv ? r1(gs.pw - pw) : 0; gs[cmd]++;
        if (cmd === "f") {
            const v = Math.max(1, Math.round(FIRE * pw * firePower(G))); r.v = v; G.hp = r1(G.hp - v); G.sf += v; G.ev = (G.ev || []).concat([{ t: o.now, v }]).slice(-6);
            if (G.hp <= 0) {
                const nm = KRAKENS[(G.lv - 1) % KRAKENS.length]; G.kd++; G.ease = 0; r.kill = 1; r.pts = 20; Object.values(o.players || {}).forEach((x) => { if (x !== p) x.c += 10; });
                G.lv++; G.pn = o.n || G.pn; spawn(G, o.now); G.hull = Math.min(100, r1(G.hull + 25)); nextHit(G, o.now, 25000); G.won = o.now; r.fk = "win"; r.feed = "The class beat " + nm + "! @ fired the last shot. +10 for everyone";
            }
        } else if (cmd === "s") { const v = r1((SHIELD / crew(G.pn)) * pw); if (G.big && G.sh < G.dm) { r.pts = 8; r.clutch = 1; } G.sh = Math.min(60, r1(G.sh + v)); G.ss += v; r.v = v; }
        else { const v = r1((REPAIR / crew(G.pn)) * pw); if (G.hull < HURT) { r.pts = 8; r.clutch = 1; } G.hull = Math.min(100, r1(G.hull + v)); G.sr += v; r.v = v; }
        p.c += r.pts; return r;
    }
    if (k === "reef") {
        const i = Math.floor(+o.arg), C = CREATURES[i]; if (cmd !== "b" || !C) return no("That didn't work. Try again.");
        if (gs.it[i] >= COPY_MAX) return no("Your reef is full of " + C[1] + ". Try another creature."); const cost = priceOf(gs, i);
        if (gs.w < cost) return no("You need " + (cost - gs.w) + " more shells for that."); const was = payOf(gs), kinds = kindsOf(gs);
        gs.w -= cost; gs.half = 0; gs.it[i]++; const r = { ok: 1, k: "buy", i, cost, pay: payOf(gs), was, first: gs.it[i] === 1 ? 1 : 0 };
        if (kindsOf(gs) !== kinds && (kindsOf(gs) === 4 || kindsOf(gs) === 8)) r.bonus = kindsOf(gs) === 8 ? 25 : 10;
        if (i >= 5 && r.first) { r.fk = "box"; r.feed = "A " + C[1].toLowerCase() + " moved into @'s reef"; } r.room = 0; return r;
    }
    if (k === "dive") {
        if (cmd !== "u") return no("That didn't work. Try again."); if (!gs.h) return no("Nothing to bank yet. Dive first.");
        const v = gs.h, d = gs.d; p.c += v; gs.h = 0; gs.d = 0; gs.dv++; const r = { ok: 1, k: "bank", v, d }; if (d >= 5) { r.fk = "box"; r.feed = "@ banked " + v + " from " + d * METERS + " m down"; } return r;
    }
    return no("That didn't work. Try again.");
}
/** Game over: every sub comes up safe with what it has. */
export function finish(k, G, players) { if (k === "dive") Object.values(players).forEach((p) => { if (p.gs && p.gs.h) { p.c += p.gs.h; p.gs.end = p.gs.h; p.gs.h = 0; p.gs.d = 0; } }); }

/* ---------- the teacher's game events ---------- */
/** [key, icon, name, the line under it]. "lock" runs on the game's own Lockdown clock (a truce here). */
export const EVENTS = {
    grab: [["lock", "🕊️", "Truce", "No attacks on teams · 60 s"], ["supply", "📦", "Supply drop", "Everyone gets 3 troops"], ["forts", "🧱", "Build forts", "+1 troop on every team's land"]],
    kraken: [["calm", "🌤️", "Calm seas", "The next hit waits 30 s more"], ["powder", "🛢️", "Powder kegs", "Everyone gets a move"], ["wind", "⛵", "Fair wind", "The ship heals 25"]],
    reef: [["tide", "🌊", "Spring tide", "Everyone gets 25 shells"], ["sale", "🏷️", "Half-price day", "Next creature costs half"]],
    dive: [["air", "🫧", "Air drop", "Everyone gets an air tank"], ["map", "🗺️", "Treasure map", "Next find is worth double"]],
};
/** Runs one and returns the line for the game's news, or "" when it did nothing. */
export function event(k, G, players, ev) {
    const each = (f) => Object.values(players).forEach((p) => { if (p.gs) f(p.gs, p); });
    if (k === "grab" && ev === "supply") { each((g) => { g.tr = Math.min(TROOP_MAX, g.tr + 3); }); return "Supply drop! Everyone gets 3 troops."; }
    if (k === "grab" && ev === "forts") { G.n = G.n.map((n, i) => (G.o[i] >= 0 ? Math.min(LAND_MAX, n + 1) : n)); return "Forts are up! Every team's land got 1 more troop."; }
    if (k === "kraken" && ev === "calm") { G.nx += 30000; return "Calm seas! The Kraken rests for 30 more seconds."; }
    if (k === "kraken" && ev === "powder") { each((g) => { g.mv++; g.pw = r1(g.pw + 1); }); return "Powder kegs! Everyone gets a move."; }
    if (k === "kraken" && ev === "wind") { G.hull = Math.min(100, r1(G.hull + 25)); return "Fair wind! The ship healed 25."; }
    if (k === "reef" && ev === "tide") { each((g, p) => { g.w += 25; p.c += 25; }); return "Spring tide! Everyone gets 25 shells."; }
    if (k === "reef" && ev === "sale") { each((g) => { g.half = 1; }); return "Half-price day! Your next creature costs half."; }
    if (k === "dive" && ev === "air") { each((g) => { g.air = 1; }); return "Air drop! Everyone gets an air tank."; }
    if (k === "dive" && ev === "map") { each((g) => { g.x2 = 1; }); return "Treasure map! Your next find is worth double."; }
    return "";
}
/** Pause: the Kraken's clock waits too. */
export function shift(k, G, gap) { if (k === "kraken" && G) { G.nx += gap; G.t0 += gap; } if (G && G.hit) G.hit = null; }
/** What every student's device may see of the game (on the room document). */
export function shared(k, G) {
    if (!G) return null;
    if (k === "grab") return { o: G.o.map((x) => (x < 0 ? "." : x)).join(""), n: G.n.slice(), tn: G.tn, ev: (G.ev || []).slice(-3) };
    if (k === "kraken") return { lv: G.lv, hp: Math.max(0, Math.ceil(G.hp)), mx: G.mx, hull: Math.round(G.hull), sh: Math.round(G.sh), nx: G.nx, big: G.big, dm: G.dm, kd: G.kd, hit: G.hit || null, sunk: G.sunk || 0 };
    return {};
}
/** The map back from shared(): { o, n, tn }. */
export const readMap = (g) => ({ o: [...String((g && g.o) || "")].map((c) => (c === "." ? -1 : +c)), n: (g && g.n) || [], tn: (g && g.tn) || 1 });
