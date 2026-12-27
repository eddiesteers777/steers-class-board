/* ==========================================
   Anchor Board — the numbers of Harbor Gridiron (Dec 27 2026): the football field, the ball, how fast people go, and how long each move takes. 60 units to a meter, 55 to a yard. The middle of the field is (0, 0, 0): the
   length runs along x, the width along z, y is up. Team 0 (the student's) attacks x > 0 the whole game, team 1 attacks x < 0. The main camera always stands behind the student's side and looks along +x, on offense and on
   defense, so up on the screen is +x and right is +z, and the arrow keys never turn round.
   Pure numbers: the game (js/snapCore.js), the playbook (js/snapBook.js), the picture (js/snapScene.js), the page (js/snapPlay.js) and the tests all read these.
========================================== */
export const M = 60, YD = 55, GRAV = 588;
/** gx: a goal line. hx: the back of an end zone. hz: a sideline. hash: the college hash marks, 40 feet apart. post: the goal posts stand on the back line: hw half as wide as they are, bar how high, top how high the uprights go. run: the grass past the lines. */
export const FIELD = { k: "gridiron", gx: 50 * YD, hx: 60 * YD, hz: 26.67 * YD, hash: 6.67 * YD, post: { hw: 3.083 * YD, bar: 183, top: 560, r: 5 }, run: 300 };
export const BALL = 9, TALL = 122;      // half the ball's length (a hair bigger than real, so it can be seen), how tall a player stands in a helmet
export const PACE = { walk: 105, jog: 240, run: 345, sprint: 445, back: 250 };   // units a second. back: running backwards
/** Which way a team goes. */
export const dirOf = (team) => (team ? -1 : 1);
/** A yard line (0 their own goal line, 100 the other one) as x, and back. */
export const xAt = (team, yard) => dirOf(team) * (yard - 50) * YD, yardAt = (team, x) => (x * dirOf(team)) / YD + 50;
/** How a yard line is said: "Own 25", "Rivals 40", "50". us: is it the student's team that has the ball? */
export const spotWords = (yard) => { const y = Math.max(1, Math.min(99, Math.round(yard))); return y === 50 ? "50" : (y < 50 ? "Own " + y : "Opp " + (100 - y)); };
/** Every move: how long it takes (secs) and when hand, foot or shoulder does its work (hit), in seconds from its start. js/snapCore.js runs them, js/snapAnim.js draws them. */
export const ACTS = {
    snap: { secs: 0.4, hit: 0.1 }, hand: { secs: 0.45, hit: 0.2 }, take: { secs: 0.4, hit: 0.18 }, fake: { secs: 0.5, hit: 0.2 }, pitch: { secs: 0.4, hit: 0.14 }, throw: { secs: 0.55, hit: 0.2 },
    catch: { secs: 0.45, hit: 0.16 }, leap: { secs: 0.8, hit: 0.32 }, swat: { secs: 0.7, hit: 0.26 }, juke: { secs: 0.42, hit: 0.12 }, spin: { secs: 0.55, hit: 0.2 }, truck: { secs: 0.6, hit: 0.2 }, stiff: { secs: 0.7, hit: 0.18 }, hurdle: { secs: 0.75, hit: 0.3 },
    dive: { secs: 1.2, hit: 0.3 }, wrap: { secs: 0.7, hit: 0.12 }, hit: { secs: 0.7, hit: 0.14 }, tackled: { secs: 1.4 }, stumble: { secs: 0.55 }, pancake: { secs: 1.5 }, shed: { secs: 0.45, hit: 0.15 },
    punt: { secs: 0.95, hit: 0.5 }, kick: { secs: 0.9, hit: 0.45 }, cheer: { secs: 2.6 }, sad: { secs: 2.2 }, spike: { secs: 1.2, hit: 0.4 },
};
