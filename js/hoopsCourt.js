/* ==========================================
   Anchor Board — the numbers of Harbor Hoops' court (Dec 26 2026): a regulation 94 by 50 foot court, hoops 10 feet up. 60 units to a meter. The middle of center court is (0, 0, 0); the length runs
   along z, the width along x, y is up. The hoop at z < 0 is side -1, the other is side 1. Pure numbers: the game (js/hoopsCore.js), the stadium (js/hoopsArena.js) and the tests all read these.
========================================== */
export const M = 60;
export const COURT = {
    L: 859.5, W: 457.2,                    // half the length (94 ft), half the width (50 ft)
    rimZ: 765, rimY: 183, rimR: 15, tube: 1.1,   // the middle of the ring, 5 ft 3 in from the end line and 10 ft up. The ring is a hair wider than real, so a make can be seen
    boardZ: 789, boardW: 54.9, boardLow: 174, boardHigh: 238,   // the glass: half as wide as 6 ft, 3.5 ft tall, 4 ft from the end line
    ball: 7.4,                             // the ball's radius
    key: 146.3, foul: 511.5,               // half the lane's width (16 ft), the free throw line's z (15 ft from the glass)
    arc: 405, corner: 396.2, center: 109.7, restricted: 73.2,   // the three point line: 22 ft 1.75 in, straight in the corners; center circle; no-charge arc
    apron: { x: 640, z: 1010 },            // how far the walkable floor goes past the lines
    tunnel: { x: 0, z: 1010, w: 130, to: 1500 },   // where players walk in: behind the hoop at z > 0, this wide on each side of x, back to z = to
};
/** Is a shot from here worth three? side: the hoop it is for. */
export const isThree = (x, z, side) => { const dz = side * COURT.rimZ - z, along = Math.abs(z); if (along > COURT.L) return false; const cornerTo = COURT.rimZ - Math.sqrt(Math.max(0, COURT.arc ** 2 - COURT.corner ** 2)); return along > cornerTo && Math.sign(z) === side ? Math.abs(x) > COURT.corner : Math.hypot(x, dz) > COURT.arc; };
export const toRim = (x, z, side) => Math.hypot(x, side * COURT.rimZ - z);
export const inside = (x, z, r = 0) => Math.abs(x) <= COURT.W - r && Math.abs(z) <= COURT.L - r;
