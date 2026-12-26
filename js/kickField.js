/* ==========================================
   Anchor Board — the numbers of Harbor Kickoff (Dec 26 2026): the two pitches, the ball, how fast people go, and how long each move takes. 60 units to a meter. The middle of the pitch is (0, 0, 0): the length
   runs along x, the width along z, y is up. Team 0 (the student's) defends the goal at x < 0 and attacks x > 0, the whole game. The main camera stands on the z > 0 side, so right on the screen is +x and up is -z.
   Pure numbers: the game (js/kickCore.js), the picture (js/kickScene.js), the page (js/kickPlay.js) and the tests all read these.
========================================== */
export const M = 60, GRAV = 588;
/** hx, hz: half the length and half the width. goal: hw half its width, h the height of the bar, d how deep the net is, post the radius of a post. */
export const PITCH = {
    /* five a side: 44 by 28 meters inside boards the ball bounces off, with round corners (r) */
    five: { k: "five", hx: 1320, hz: 840, r: 300, boards: 62, goal: { hw: 150, h: 132, d: 84, post: 3.4 }, area: 390, circle: 180, spot: 400, side: 5 },
    /* eleven a side: 90 by 58 meters, a size the Laws of the Game allow, and every marking the real distance: the goal 7.32 by 2.44, the box 16.5, the spot 11, the circle 9.15. run: the grass past the lines */
    match: { k: "match", hx: 2700, hz: 1740, r: 0, boards: 0, goal: { hw: 219.6, h: 146.4, d: 130, post: 3.6 }, box: { x: 990, z: 1209.6 }, six: { x: 330, z: 549.6 }, spot: 660, arc: 549, circle: 549, corner: 60, run: 300, side: 11 },
};
/** Which pitch each way to play is on. */
export const ON = { walk: "match", five: "five", match: "match", pens: "match" };
export const BALL = 6.8, TALL = 118;      // the ball's radius (a hair bigger than real, so it can be seen), how tall a player stands
export const PACE = { walk: 105, jog: 225, run: 318, sprint: 432, ball: 0.9 };   // units a second. ball: how much of it is left with the ball at their feet
export const side = (team) => (team ? -1 : 1);
/** Every move: how long it takes (secs) and when the foot, head or hands meet the ball (hit), in seconds from its start. js/kickCore.js runs them, js/kickAnim.js draws them. */
export const ACTS = {
    pass: { secs: 0.44, hit: 0.11 }, shot: { secs: 0.66, hit: 0.17 }, lob: { secs: 0.6, hit: 0.16 }, head: { secs: 0.52, hit: 0.15 }, trap: { secs: 0.28, hit: 0.05 },
    tackle: { secs: 0.46, hit: 0.13 }, slide: { secs: 1.05, hit: 0.2 }, step: { secs: 0.44, hit: 0.2 }, roll: { secs: 0.42, hit: 0.1 }, turn: { secs: 0.5, hit: 0.14 }, cut: { secs: 0.4, hit: 0.1 },
    stumble: { secs: 0.6 }, fall: { secs: 1.35 }, toss: { secs: 0.8, hit: 0.44 }, block: { secs: 0.45, hit: 0.1 },
    save: { secs: 0.55, hit: 0.1 }, dive: { secs: 1.15, hit: 0.24 }, scoop: { secs: 0.55, hit: 0.18 }, bowl: { secs: 0.7, hit: 0.36 }, punt: { secs: 0.85, hit: 0.42 },
    cheer: { secs: 2.4 }, sad: { secs: 2 },
};
/** Is this inside the lines? r: the ball's edge must be all the way over to be out. */
export const inside = (P, x, z, r = 0) => Math.abs(x) <= P.hx + r && Math.abs(z) <= P.hz + r;
/** Between the posts and under the bar. */
export const inMouth = (P, y, z, r = 0) => Math.abs(z) < P.goal.hw - r && y < P.goal.h - r;
/** Is this in the area the keeper may use hands in (and a foul is a penalty)? s: which goal, -1 or 1. */
export const inBox = (P, x, z, s) => { const d = P.hx - x * s; if (d < 0) return false; return P.box ? d <= P.box.x && Math.abs(z) <= P.box.z : Math.hypot(d, Math.max(0, Math.abs(z) - P.goal.hw)) <= P.area; };
