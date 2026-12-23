/* ==========================================
   Anchor Board — the class games a student can also play in the Student hub's Arcade, alone or against a classmate (Dec 23 2026).
   Eddie: "I want this game to also be in the arcade as well so players can play it individually or vs".

   To add a game that already runs on js/soloGame.js (the own-pace class games):
     1. a line here, 2. its key in ARCADE.games, LOGGED and SOLO in functions-hub/core.js, 3. its colors in js/cabCard.js CABS,
     its sign and show in js/cabScreens.js, 4. its css link in solo.html. Then the Arcade page, the rooms, the hall's Game list, the
     questions, XP, the one save and the race all work.
   Each: t (name), tag, d (the machine's words), c (its color), unit(n) (a score in words), race (what a race is, one line), secs (how long a
   race is, the same as run in functions-hub/core.js), load() -> { R: the game's rules (fresh, hide, show, apply…), mount(U, m) -> { stop(), view(m), state() } },
   art: its pictures, to fetch while a room waits. now(S) -> { v: points, h: how far, l: lap } from the student's own copy, row(p) -> the line js/arenaLive.js would send the game for a player
   { no, nm, lk, v, h, l, en }.
   U and m are what js/arenaPlay.js hands the same game in class. Extra here: U.leave() (the way out: show a button for it), U.solo true,
   U.race true in a race. Nothing in this file touches the page or the network.
========================================== */
const n0 = (n) => Math.round(+n || 0).toLocaleString("en-US");
export const SOLO = {
    mast: {
        t: "Crow's Nest", tag: "What you're learning", c: "#FF9F4A", d: "Jump block to block up a tall ship. Right answers earn your jumps.", race: "Four minutes. The most points wins.", secs: 240, unit: (n) => n0(n) + " points",
        load: () => Promise.all([import("./mastCore.js?v=1"), import("./mastPlay.js?v=1")]).then(([R, P]) => ({ R, mount: (U, m) => P.mountMast(U, m) })),
        art: ["art/mast/things.webp?v=1", "art/mast/walls.webp?v=1", "art/modes/storm.webp", "art/modes/arm.webp"],
        now: (S) => ({ v: S.sc, h: S.hi, l: S.lap }), row: (p) => [p.no, p.nm, p.lk, p.v, p.h, p.l, p.en],
    },
    glass: {
        t: "Harbor Glass", tag: "Draw", c: "#54C8FF", d: "Draw a stained glass window. Right answers win powers, colors and brushes.", race: "Five minutes. Right answers and lit windows score.", secs: 300, unit: (n) => n0(n) + " points",
        load: () => Promise.all([import("./glassCore.js?v=1"), import("./glassPlay.js?v=2")]).then(([R, P]) => ({ R, mount: (U, m) => P.mountGlass(U, m) })),
        art: ["art/glass/ring.webp?v=1", "art/glass/wall.webp?v=1"],
        now: (S) => ({ v: S.sc, h: S.wn, l: 0 }), row: (p) => [p.no, p.nm, p.lk, p.v, p.h, p.l, p.en],
    },
};
export const isSolo = (g) => typeof g === "string" && Object.prototype.hasOwnProperty.call(SOLO, g);
