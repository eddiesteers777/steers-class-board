/* ==========================================
   Anchor Board — the class games a student can also play in the Student hub's Arcade, alone or against a classmate (Dec 23 2026).
   Eddie: "I want this game to also be in the arcade as well so players can play it individually or vs".

   To add a game that already runs on js/soloGame.js (the own-pace class games):
     1. a line here, 2. its key in ARCADE.games, LOGGED and SOLO in functions-hub/core.js, 3. its colors in js/cabCard.js CABS,
     its sign and show in js/cabScreens.js, 4. its css link in solo.html. Then the Arcade page, the rooms, the hall's Game list, the
     questions, XP, the one save and the race all work.
   Each: t (name), tag, d (the machine's words), c (its color), unit(n) (a score in words), race (what a race is, one line), secs (how long a
   race is, the same as run in functions-hub/core.js), load() -> { R: the game's rules (fresh, hide, show, apply…), mount(U, m) -> { stop(), view(m), state() } },
   fresh(R, nq, seed, race), carry(R, store, wk, code): only for a game that starts a race its own way, or keeps something from one visit to the next (Cloudstead).
   turns, result(v): a game of turns for two (the Game Table): each move goes out at once, b carries all of them, and the room says who won in words.
   ways(R, o) -> null or [{ k, t, d, ... }]: more than one way to play it alone; the student picks first (Cloudstead: an island, or Blueprints).
   only: the only standards it has problems for; the machine shows for a class with one of them marked.  built(R, o) -> { ks, std } or null: it makes its own problems (no bank questions), one
   line for each kind. race "" and secs 0: it can't be raced (js/hubRooms.js and the server both leave it out).  css: its style sheet, when that isn't named after it.
   within: the game is somewhere else and only its questions are asked here (js/hubSolo.js within()).
   art: its pictures, to fetch while a room waits. now(S) -> { v: points, h: how far, l: lap } from the student's own copy, row(p) -> the line js/arenaLive.js would send the game for a player
   { no, nm, lk, v, h, l, en }.
   big: how many Big Questions a race has: the same ones for everyone in it, and news that must cross quickly (js/hubSolo.js). now may then also give b: a short text the others may see.
   U and m are what js/arenaPlay.js hands the same game in class. Extra here: U.leave() (the way out: show a button for it), U.solo true,
   U.race true in a race. Nothing in this file touches the page or the network.
========================================== */
const n0 = (n) => Math.round(+n || 0).toLocaleString("en-US");
let CV = null, TB = null;   // Lighthouse Defense's rules and the Game Table's, once they are loaded
export const SOLO = {
    mast: {
        t: "Crow's Nest", tag: "What you're learning", c: "#FF9F4A", d: "Jump block to block up a tall ship. Right answers earn your jumps.", race: "Four minutes. The most points wins.", secs: 240, unit: (n) => n0(n) + " points",
        load: () => Promise.all([import("./mastCore.js?v=5"), import("./mastPlay.js?v=11")]).then(([R, P]) => ({ R, mount: (U, m) => P.mountMast(U, m) })),
        art: ["art/mast/things.webp?v=1", "art/mast/walls.webp?v=1", "art/modes/storm.webp", "art/modes/arm.webp"],
        now: (S) => ({ v: S.sc, h: S.hi, l: S.lap }), row: (p) => [p.no, p.nm, p.lk, p.v, p.h, p.l, p.en],
    },
    glass: {
        t: "Harbor Glass", tag: "Draw", c: "#54C8FF", d: "Draw a stained glass window. Right answers win powers, colors and brushes.", race: "Five minutes. Right answers and lit windows score.", secs: 300, unit: (n) => n0(n) + " points",
        load: () => Promise.all([import("./glassCore.js?v=4"), import("./glassPlay.js?v=11")]).then(([R, P]) => ({ R, mount: (U, m) => P.mountGlass(U, m) })),
        art: ["art/glass/ring.webp?v=1", "art/glass/wall.webp?v=1"],
        now: (S) => ({ v: S.sc, h: S.wn, l: 0 }), row: (p) => [p.no, p.nm, p.lk, p.v, p.h, p.l, p.en],
    },
    stead: {
        t: "Cloudstead", tag: "What you're learning", c: "#9BE26B", d: "Build anything on your own island in the sky. Right answers bring crates of blocks.", race: "Four minutes, one plan. The most blocks in place wins.", secs: 240, unit: (n) => n0(n) + " blocks",
        load: () => Promise.all([import("./steadCore.js?v=11"), import("./steadPlay.js?v=15")]).then(([R, P]) => ({ R, mount: (U, m) => P.mountStead(U, m) })),
        art: ["art/stead/tiles.webp?v=1"],
        now: (S) => ({ v: S.sc, h: S.pd, l: S.lap }), row: (p) => [p.no, p.nm, p.lk, p.v, p.h, p.l, p.en],
        fresh: (R, nq, seed, race, way) => R.fresh(nq, seed, race ? { md: "plan" } : way && way.k === "print" ? { md: "print", ks: way.ks, lv: way.lv } : null),   // a race: the same plan for everyone
        /** Blueprints: the class's standards that can be answered by building (js/steadPrints.js), each at the student's own level. */
        ways(R, o) {
            const std = [...(o.now || []), ...(o.old || [])], ks = R.kindsFor(std); if (!ks.length) return null; const code = (k) => { const c = R.stdOf(k, std); return std.find((s) => String(s) === c || String(s).startsWith(c + " ")) || c; };
            return [{ k: "free", t: "Build my island", d: "Anything you like. Right answers bring crates of blocks." }, { k: "print", t: "Blueprints", d: "Solve the math by building it. Two tries at each.", ks, std: ks.map(code), lv: ks.map((k) => ((o.cl || {})[code(k)] || {}).lv || 1) }];
        },
        /** Alone: a new visit asks new questions, but the island is the one they left (js/soloGame.js keeps it under this key). */
        carry(R, store, wk, code) { let k = null; try { k = JSON.parse(store.get("stead") || "null"); } catch (e) { /* none */ } if (!k || !k.s || k.g === code + "-0") return; R.carry(wk, k.s); store.set("stead", JSON.stringify({ g: code + "-0", tab: "", s: wk, base: 0, list: [], rz: 0, look: { until: 0, run: 0, q: -1 }, x: k.x || {} })); },
    },
    cove: {
        t: "Lighthouse Defense", tag: "What you're learning", c: "#FF7A62", d: "Balloons are coming. Build defenses, upgrade them two ways, and pop every one.", race: "Five minutes, side by side, with two Big Questions. The most points wins.", secs: 300, unit: (n) => n0(n) + " points", big: 2,
        load: () => Promise.all([import("./coveCore.js?v=2"), import("./covePlay.js?v=5")]).then(([R, P]) => { CV = R; return { R, mount: (U, m) => P.mountCove(U, m) }; }),
        art: ["art/cove/defense.webp?v=1", "art/cove/balloons.webp?v=1", "art/cove/maps.webp?v=1", "art/cove/map1.webp?v=2"],
        now: (S) => ({ v: S.sc, h: S.lb, l: Math.min(99, S.wv), b: CV ? CV.writeCove(S) : "" }), row: (p) => [p.no, p.nm, p.lk, p.v, p.l, p.h, p.en, p.b || ""],
        fresh: (R, nq, seed, race, way, o) => R.fresh(nq, seed, { neg: !youngOnly(o), big: race ? 2 : 0, own: true, secs: race ? 300 : 0 }),   // a class still in grade 5 or below gets no numbers below zero
    },
    /* Paint Pier (Dec 27 2026): first-person paintball, aim and movement decide it; a right answer brings a frozen player back and fills the tank (js/paintCore.js). */
    paint: {
        t: "Paint Pier", tag: "What you're learning", c: "#FF8A2A", d: "Paintball on the pier. Aim, move and reload well. Right answers get you back in and fill your tank.", race: "Four minutes of paintball. The most points wins.", secs: 240, unit: (n) => n0(n) + " points",
        load: () => Promise.all([import("./paintCore.js?v=1"), import("./paintPlay.js?v=1")]).then(([R, P]) => ({ R, mount: (U, m) => P.mountPaint(U, m) })),
        now: (S) => ({ v: S.sc, h: S.tg, l: 0 }), row: (p) => [p.no, p.nm, p.lk, p.v, p.h, p.l, p.en],
    },
    /* The sports park's games (Dec 24): js/parkMap.js PLAY has where each one's stand is in the town. */
    hoop: park("hoop", { t: "Shot Range", c: "#FF9F4A", d: "Work out how far the shot is. The ball flies exactly as far as you say.", only: ["8.27", "8.28"] }),
    field: park("field", { t: "Set the Play", c: "#46D08A", d: "Slide, flip, turn and grow the play. Send each runner to the right spot.", only: ["8.23", "8.22"] }),
    pace: park("pace", { t: "Pace Light", c: "#E2705C", d: "Work out how fast the runner goes and where they started. The lights run by your rule.", only: ["8.16"] }),
    serve: park("serve", { t: "Thread the Serve", c: "#FFD98A", d: "Use the rule to work out how high the ball is. The hoop goes exactly as high as you say.", only: ["8.14"] }),
    stripe: park("stripe", { t: "Stripe Pass", c: "#7FD8FF", d: "Work out the missing angle. The ball leaves at exactly the angle you say.", only: ["8.25", "7.21"] }),
    fast: park("fast", { t: "Fast Break", c: "#FFB45E", d: "The ball follows one rule and your teammate follows another. Say when and where they meet.", only: ["8.12"] }),
    keeper: park("keeper", { t: "Read the Keeper", c: "#8FE3B0", d: "Work out the chance and predict how many go in. Then take every kick and see.", only: ["7.14", "7.15"] }),
    bounce: park("bounce", { t: "Bounce Test", c: "#E9A06B", d: "Every ball bounces back its own share of the drop. Find the share, then make it just reach the bar.", only: ["7.2"] }),
    coach: park("coach", { t: "Coach's Map", c: "#8FC4FF", d: "The map is a scale drawing of the field. Send your fielder exactly as far as it says.", only: ["7.17"] }),
    /* Harbor Hoops (Dec 26 2026): the stadium on its own island, over the bridge past the park's volleyball court (js/parkMap.js ARENA). Any class can play it, whatever its standards: js/hoopsPlay.js. It closes with the park. */
    hoops: {
        park: true, t: "Harbor Hoops", tag: "What you're learning", c: "#E2584C", d: "Cross the bridge to the stadium and play. Right answers win you the ball.", race: "Four minutes on the court. The most points wins.", secs: 240, unit: (n) => n0(n) + (+n === 1 ? " point" : " points"),
        load: () => Promise.all([import("./hoopsRules.js?v=2"), import("./hoopsPlay.js?v=10")]).then(([R, P]) => ({ R, mount: (U, m) => P.mountHoops(U, m) })),
        now: (S) => ({ v: S.sc, h: S.wins, l: S.lv }), row: (p) => [p.no, p.nm, p.lk, p.v, p.h, p.l, p.en],
    },
    /* Harbor Kickoff (Dec 26 2026): soccer in Full Tide Stadium, on its own island past the park's soccer field (js/parkMap.js BOWL). Any class can play it, whatever its standards: js/kickPlay.js. It closes with the park. */
    kick: {
        park: true, t: "Harbor Kickoff", tag: "What you're learning", c: "#2FA36B", d: "Cross the bridge to the stadium and play soccer. Right answers win you the ball.", race: "Four minutes on the pitch. The most points wins.", secs: 240, unit: (n) => n0(n) + (+n === 1 ? " point" : " points"),
        load: () => Promise.all([import("./kickRules.js?v=2"), import("./kickPlay.js?v=6")]).then(([R, P]) => ({ R, mount: (U, m) => P.mountKick(U, m) })),
        now: (S) => ({ v: S.sc, h: S.wins, l: S.lv }), row: (p) => [p.no, p.nm, p.lk, p.v, p.h, p.l, p.en],
    },
    /* Harbor Gridiron (Dec 27 2026): football in Riptide Stadium, on its own island straight behind the park (js/parkMap.js RIDGE). Any class can play it, whatever its standards: js/snapPlay.js. It closes with the park. */
    snap: {
        park: true, t: "Harbor Gridiron", tag: "What you're learning", c: "#3E7BC8", d: "Cross the bridge to the stadium and play football. Right answers win you a big return.", race: "Four minutes on the field. The most points wins.", secs: 240, unit: (n) => n0(n) + (+n === 1 ? " point" : " points"),
        load: () => Promise.all([import("./snapRules.js?v=1"), import("./snapPlay.js?v=1")]).then(([R, P]) => ({ R, mount: (U, m) => P.mountSnap(U, m) })),
        now: (S) => ({ v: S.sc, h: S.wins, l: S.lv }), row: (p) => [p.no, p.nm, p.lk, p.v, p.h, p.l, p.en],
    },
    /* Kart Country (Dec 26 2026, QUEUE 406): the question in an item box of a race (js/kartAsk.js). within: it is played somewhere else and only borrows this page's questions, so it has no machine, no room and no card of its own. */
    kart: {
        within: true, t: "Kart Country", tag: "What you're learning", c: "#E2584C", d: "Right answers open item boxes in a race.", race: "", secs: 0, unit: () => "", art: [],
        load: () => Promise.all([import("./wickCore.js?v=6"), import("./kartAskPlay.js?v=5")]).then(([R, P]) => ({ R, mount: (U, m) => P.mountAsk(U, m) })),
        now: () => ({ v: 0, h: 0, l: 0 }), row: (p) => [p.no, p.nm, p.lk, 0, 0, 0, p.en],
    },
    key: park("key", { t: "Paint the Key", c: "#F2B33D", d: "Work out how much paint the court needs. Your number is what gets poured.", only: ["7.20", "7.22"] }),
    /* The fair's games (Dec 25 2026, QUEUE 389): played from their places on the fair's island (js/fairPage.js), and nowhere else. The same page and engine as the park's. */
    bank: park("bank", { park: false, fair: "putt", t: "Bank Shot", c: "#6FE0A0", d: "A crab blocks the way. Aim at the cup's mirror image and bank the ball in.", only: ["8.23", "8.22"] }),
    /* The Game Table (Dec 24 2026; Eddie: "Let's rename that room and add real board games"; "chess or checkers. Board games on another table and cards"): js/tableGames.js has the rules,
       js/tableCore.js how right answers earn turns. turns: it goes move by move, so a room is for two, and a move goes out as soon as it is made (js/hubSolo.js). */
    chess: table("chess", { short: "Checkmate wins.", t: "Chess", c: "#E8B65A", d: "Trap the other king. Right answers earn your moves." }),
    checkers: table("checkers", { short: "Take every piece.", t: "Checkers", c: "#FF7A62", d: "Jump their pieces and get crowned. Right answers earn your moves." }),
    four: table("four", { short: "Line up four.", t: "Four in a Row", c: "#2FC3AB", d: "Drop your discs and line up four. Right answers earn your turns." }),
    eights: table("eights", { short: "First out of cards wins.", t: "Crazy Eights", c: "#F2B33D", d: "Match the suit or the number, and be first out of cards. Right answers earn your turns." }),
};
/** One game at the Game Table. Its score alone is the most wins in a row; against a classmate 100 for a win, 50 for a draw. */
function table(g, o) {
    return Object.assign({
        turns: true, table: true, tag: "What you're learning", css: "table", secs: 1200, unit: (n) => n0(n) + (+n === 1 ? " win" : " wins") + " in a row", art: [], race: "Take turns with one classmate. Right answers earn your moves.",
        result: (v) => (v >= 100 ? "Won" : v >= 50 ? "Draw" : "Lost"),
        load: () => Promise.all([import("./tableCore.js?v=1"), import("./tablePlay.js?v=3")]).then(([R, P]) => { TB = R; return { R, mount: (U, m) => P.mountTable(U, m) }; }),
        ways: (R) => R.LEVELS.slice(1),
        fresh: (R, nq, seed, race, way, x) => R.fresh(nq, seed, race ? { g, lv: 0, me: R.seatOf(x.nm, x.race.nms || [x.nm], seed) } : { g, lv: way && way.k === "hard" ? 3 : way && way.k === "medium" ? 2 : 1 }),
        /** b: every move I have made. w: I am waiting for theirs. fo: how it came out for them, once it is over. */
        now: (S) => ({ v: TB.score(S), h: Math.min(99, S.pl), l: 0, b: S.lv ? "" : S.a, w: !S.lv && !S.ov && !TB.myTurn(S), over: !!S.ov, fo: TB.theirs(S) }),
        row: (p) => [p.no, p.nm, p.lk, p.v, p.h, p.l, p.en, p.b || "", !!p.out, p.fin],
    }, o);
}
/**
 * The games of the sports park (js/parkMath.js, js/parkPlay.js; Dec 24 2026). They make their own problems, and only from the standards in only, so a class sees the machine once one
 * of those is marked. No race: they have no clock (secs 0, race ""). One look for all: css/park.css. park: the teacher can close them with the park (js/hub.js noPark).
 * fair: the place on the fair's island it belongs to instead (js/fairPlaces.js). The Arcade page and the hall leave it out, and it closes with the fair.
 */
function park(g, o) {
    const has = (l) => (l || []).filter((s) => o.only.some((c) => String(s) === c || String(s).startsWith(c + " ")));
    return Object.assign({
        park: true, tag: "What you're learning", race: "", secs: 0, css: "park", unit: (n) => n0(n) + " in a row", art: [],
        load: () => Promise.all([import("./parkMath.js?v=15"), import("./parkPlay.js?v=26")]).then(([R, P]) => ({ R, mount: (U, m) => P.mountPark(U, m) })),
        /** What this class can play: one line of questions for each kind of problem, or null. */
        built(R, x) { const std = [...has(x.now), ...has(x.old)], ks = R.kindsFor(g, std); return ks.length ? { ks, std: ks.map((k) => R.stdOf(k, std)) } : null; },
        fresh(R, nq, seed, race, way, x) { const std = [...has(x.now), ...has(x.old)]; return R.fresh({ g, ks: R.kindsFor(g, std), std: R.kindsFor(g, std).map((k) => R.stdOf(k, std)), cl: x.cl, seed }); },
        now: (S) => ({ v: S.best, h: S.r, l: 0 }), row: (p) => [p.no, p.nm, p.lk, p.v, p.h, p.l, p.en],
    }, o);
}
/** Are all of this class's standards from grade 5 or below? */
const youngOnly = (o) => { const l = [...((o && o.now) || []), ...((o && o.old) || [])].map((s) => /^(K|\d+)\./.exec(String(s))); return l.length > 0 && l.every((m) => m && (m[1] === "K" || +m[1] < 6)); };
export const isSolo = (g) => typeof g === "string" && Object.prototype.hasOwnProperty.call(SOLO, g);
