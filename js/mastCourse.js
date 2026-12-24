/* ==========================================
   Anchor Board — Crow's Nest: the course, and how a climber moves on it (no page, no database). Dec 23 2026.
   A class game in Live Arena: jump block to block up the tallest ship ever built. Theme, names, course and art are Anchor
   Board's own (the ship is the one in Kraken and Vault Raid's art).

   A course is only a list, so another one can be added without touching the game: see COURSE at the bottom.
   Sizes are in blocks. x runs 0 to W from the left, y goes up from the deck you stand on, and a level is DECK blocks tall
   (100 feet, FT feet a block). Every block can be jumped up through and stood on, so nobody bumps their head, and every
   level's floor is a full deck: once a climber is through it they can't fall below it.
   Kinds:  p a plain block · c breaks a moment after you land, and comes back · b bounces you up, free · m slides (dx or dy
   blocks over T seconds and back) · k stars that take turns being there (ph 0 or 1) · and beside the blocks: wind (lifts
   you, free), urchins (knock you away) and pearls (worth points).
   tools/arena/mast-solve.mjs plays every jump of a course with this same file: it proves each level can be climbed, finds
   the route the classmates' characters follow, and the fewest jumps it takes (js/mastRoute.js).
========================================== */
export const W = 30, DECK = 25, FT = 4, NEST = [9, 12];   // NEST: where the Crow's Nest at the top begins, and how wide it is
/** How a climber moves (blocks and seconds). Made to forgive: a jump still counts just after stepping off an edge (coyote) or
    just before landing (early), and the top of a jump hangs a little. */
export const MOVE = { run: 8.2, acc: 78, air: 54, stop: 95, drift: 26, up: 52, down: 64, fall: 21, jump: 18.6, again: 16.8, cut: 6.5, coyote: 0.11, early: 0.14, hang: 2.6, foot: 0.34, bounce: 27.4, wind: 10.5, knock: 9.5, stun: 0.32 };
export const CRUMBLE = { hold: 0.65, gone: 2.6 }, BLINK = 1.9;   // seconds
export const STEP = 1 / 120;

/** Where block b is at time t: [x, y]. */
export function placeAt(b, t) {
    if (b.k !== "m") return [b.x, b.y];
    const u = 0.5 - 0.5 * Math.cos((2 * Math.PI * (t + (b.ph || 0) * b.T)) / b.T); return [b.x + (b.dx || 0) * u, b.y + (b.dy || 0) * u];
}
/** Is it there to stand on? broke: when each breaking block was first stepped on (seconds). */
export function thereAt(b, t, broke) {
    if (b.k === "k") return Math.floor(t / BLINK + (b.ph || 0)) % 2 === 0;
    if (b.k === "c") { const s = broke && broke[b.i]; return s == null || t < s + CRUMBLE.hold || t > s + CRUMBLE.hold + CRUMBLE.gone; }
    return true;
}
/** A star block's seconds until it changes. */
export const blinkLeft = (b, t) => BLINK - (((t % BLINK) + BLINK) % BLINK);

/** One course, laid out from its levels: { blocks, winds, urchins, pearls, top }. Every y is from the very bottom. */
export function build(levels) {
    const blocks = [], winds = [], urchins = [], pearls = [];
    levels.forEach((L, z) => {
        const o = z * DECK; blocks.push({ k: "f", x: 0, y: o, w: W, z });
        L.blocks.forEach(([k, x, y, w, more]) => blocks.push(Object.assign({ k, x, y: y + o, w, z }, more || {})));
        (L.winds || []).forEach(([x, y, w, h]) => winds.push({ x, y: y + o, w, h, z })); (L.urchins || []).forEach(([x, y]) => urchins.push({ x, y: y + o, z }));
        (L.pearls || []).forEach(([x, y]) => pearls.push({ x, y: y + o, z, i: pearls.length }));
    });
    const top = levels.length * DECK; blocks.push({ k: "f", x: NEST[0], y: top, w: NEST[1], z: levels.length }); blocks.forEach((b, i) => { b.i = i; });
    return { levels, blocks, winds, urchins, pearls, top, bell: { x: W / 2, y: top } };
}
/** A climber standing still at x on block on. */
export const climber = (x, y, on = 0) => ({ x, y, vx: 0, vy: 0, on, face: 1, off: 0, want: 9, jumped: false, again: false, stun: 0, cutOk: false, air: 0 });

/**
 * One step of STEP seconds. a: the climber (changed in place). go: { x: -1, 0 or 1, jump: just pressed, hold: still held, can:
 * has a jump to spend }. broke: see thereAt (changed when a breaking block is stepped on).
 * Returns what happened as letters: J a jump, A a jump in the air, L landed, B bounced, H hit an urchin, N wanted a jump but has none.
 */
export function step(a, go, t, C, broke, dt = STEP) {
    const M = MOVE; let out = "", dir = a.stun > 0 ? 0 : go.x; a.stun = Math.max(0, a.stun - dt); a.want += dt; if (go.jump) a.want = 0;
    if (a.on >= 0) {   // standing: ride along, or drop when the block has gone
        const b = C.blocks[a.on], was = placeAt(b, t - dt), is = placeAt(b, t); a.x += is[0] - was[0]; a.y = is[1];
        if (!thereAt(b, t, broke) || a.x < is[0] - M.foot || a.x > is[0] + b.w + M.foot) { a.on = -1; a.off = 0; a.vy = 0; a.jumped = false; a.again = false; }
    } else a.off += dt;
    // left and right
    const top = M.run * dir, rate = (dir ? (a.on >= 0 ? M.acc : M.air) : a.on >= 0 ? M.stop : M.drift) * dt; if (a.stun <= 0 || a.on >= 0) a.vx += Math.max(-rate, Math.min(rate, top - a.vx)); if (dir) a.face = dir;
    // jumping: from a block (or just off one), then once more in the air
    if (a.want < M.early && a.stun <= 0) {
        const ground = a.on >= 0 || (!a.jumped && a.off < M.coyote);
        if (ground || !a.again) { if (!go.can) { if (a.want < dt * 1.5) out += "N"; } else if (ground) { a.vy = M.jump; a.on = -1; a.off = 0; a.jumped = true; a.again = false; a.want = 9; a.cutOk = true; out += "J"; } else if (a.want < dt * 1.5) { a.vy = M.again; a.again = true; a.want = 9; a.cutOk = true; out += "A"; } }
    }
    if (a.on < 0) {
        if (!go.hold && a.cutOk && a.vy > M.cut) a.vy = M.cut; if (!go.hold) a.cutOk = false;
        const gust = C.winds.find((q) => a.x > q.x && a.x < q.x + q.w && a.y > q.y - 0.4 && a.y < q.y + q.h);
        if (gust) a.vy += (M.wind - a.vy) * Math.min(1, 5.5 * dt); else a.vy = Math.max(-M.fall, a.vy - (a.vy > 0 ? (a.vy < M.hang && go.hold ? M.up * 0.5 : M.up) : M.down) * dt);
        const y0 = a.y; a.x += a.vx * dt; a.y += a.vy * dt;
        if (a.vy <= 0) for (const b of near(C, a.y)) {   // coming down onto a block
            if (!thereAt(b, t, broke)) continue; const p0 = placeAt(b, t - dt), p = placeAt(b, t); if (y0 < p0[1] - 0.02 || a.y > p[1] || a.x < p[0] - M.foot || a.x > p[0] + b.w + M.foot) continue;
            a.y = p[1]; a.again = false; if (b.k === "b") { a.vy = M.bounce; a.jumped = true; a.cutOk = false; a.off = 0; out += "B"; a.hit = b.i; break; }
            a.on = b.i; a.vy = 0; a.jumped = false; out += "L"; if (b.k === "c" && broke && (broke[b.i] == null || t > broke[b.i] + CRUMBLE.hold + CRUMBLE.gone)) broke[b.i] = t; break;
        }
    } else a.x += a.vx * dt;
    if (a.x < 0.5) { a.x = 0.5; a.vx = Math.max(0, a.vx); } if (a.x > W - 0.5) { a.x = W - 0.5; a.vx = Math.min(0, a.vx); }
    if (a.stun <= 0) for (const u of C.urchins) if (Math.hypot(a.x - u.x, a.y + 0.75 - u.y) < 0.95) { const s = a.x < u.x ? -1 : 1; a.vx = s * M.knock; a.vy = 8; a.on = -1; a.jumped = true; a.stun = M.stun; a.cutOk = false; out += "H"; break; }
    return out;
}
/** Blocks around height y (every level's list, kept once). */
function near(C, y) {
    if (!C._by) { C._by = []; C.blocks.forEach((b) => { const lo = Math.floor((b.y + Math.min(0, b.dy || 0) - 2) / 5), hi = Math.floor((b.y + Math.max(0, b.dy || 0) + 2) / 5); for (let i = Math.max(0, lo); i <= hi; i++) (C._by[i] = C._by[i] || []).push(b); }); }
    return C._by[Math.max(0, Math.floor(y / 5))] || [];
}
export const feet = (y) => Math.max(0, Math.round(y * FT));

/* ---------- the course ----------
   blocks: [kind, x, y, width, more]. Six levels, each with one new thing to learn, easy first. n: its name. tip: said once. */
export const LEVELS = [
    { k: "dock", n: "The Harbor", tip: "Jump again in the air to go higher. Each jump uses one of yours.",
        blocks: [["p", 8, 2.6, 5], ["p", 15, 5.2, 5], ["p", 22, 7.8, 5], ["p", 15, 10.4, 4], ["p", 8, 13, 5], ["p", 2, 15.4, 4], ["p", 8, 18.2, 4], ["p", 16, 21, 5], ["p", 1, 6.8, 3], ["p", 26, 13.4, 3]],
        pearls: [[2.5, 8.6], [27.5, 15.4], [22.6, 23]] },
    { k: "hold", n: "The Hold", tip: "Cracked planks break. Keep moving!",
        blocks: [["p", 4, 3, 5], ["c", 12, 6.4, 3], ["c", 19, 9.8, 3], ["p", 25, 12.6, 4], ["c", 18, 16, 3], ["c", 11, 19.2, 3], ["p", 3, 21, 5], ["c", 1, 7.8, 2]],
        pearls: [[2, 10.2], [28, 14.8], [15.4, 13.4]] },
    { k: "sail", n: "The Sails", tip: "Land on a striped sail to bounce. It's free!",
        blocks: [["p", 11, 2.8, 4], ["b", 20, 4.4, 3], ["p", 26, 10.4, 3], ["p", 18, 13.8, 3], ["b", 10, 14.4, 3], ["p", 3, 20, 4], ["p", 1, 5.8, 3], ["b", 2, 9.6, 2], ["p", 26, 17.4, 3], ["p", 20, 21.2, 3]],
        pearls: [[21.5, 13], [3, 16.4], [27.5, 19.8]] },
    { k: "rig", n: "The Rigging", tip: "Ride the booms. They always come back.",
        blocks: [["p", 3, 3, 4], ["m", 9, 6.4, 3, { dx: 9, T: 5 }], ["p", 25, 8.6, 4], ["m", 19, 11, 3, { dy: 5, T: 5 }], ["p", 10, 17.2, 4], ["m", 2, 20.2, 3, { dx: 5, T: 4.4 }], ["p", 1, 7.4, 2], ["c", 4, 11.2, 2], ["p", 26, 15.4, 3]],
        pearls: [[5, 13.6], [27.5, 17.8], [20.5, 18.8]] },
    { k: "storm", n: "The Storm", tip: "Step into the wind and it lifts you. Stay off the urchins!",
        blocks: [["p", 23, 3, 4], ["p", 10, 10.4, 3], ["p", 3, 14, 3], ["c", 9, 17.6, 2], ["p", 21, 21, 3], ["p", 26, 7, 3], ["m", 20, 11.4, 3, { dx: 5, T: 4.6 }], ["p", 1, 18, 2], ["p", 14.8, 14.2, 2]],
        winds: [[16, 4, 2.6, 6], [14.6, 17.6, 2.4, 5]], urchins: [[13.8, 11.6], [7.4, 13.4], [18.6, 20.4]],
        pearls: [[28, 9.4], [24, 15], [2, 20.4]] },
    { k: "star", n: "The Starlight", tip: "The stars take turns. Wait for the glow, then go.",
        blocks: [["p", 5, 3, 3], ["k", 12, 6.4, 3, { ph: 0 }], ["k", 19, 9.8, 3, { ph: 1 }], ["p", 26, 12.6, 3], ["m", 14, 15.4, 3, { dx: 7, T: 4.8 }], ["k", 8.4, 18.2, 3, { ph: 1 }], ["p", 1, 20.8, 3], ["p", 1, 7.4, 2], ["p", 26, 18.8, 3]],
        winds: [], urchins: [[11.6, 13], [5.6, 16.2]],
        pearls: [[2, 9.8], [27.5, 21.2], [11.5, 22.6]] },
];
/** The same course seen from the ship's other side: every second climb, so ringing the bell brings something new. */
export const turned = (levels) => levels.map((L) => Object.assign({}, L, { blocks: L.blocks.map(([k, x, y, w, more]) => [k, W - x - w, y, w, more && more.dx ? Object.assign({}, more, { dx: -more.dx }) : more]), winds: (L.winds || []).map(([x, y, w, h]) => [W - x - w, y, w, h]), urchins: (L.urchins || []).map(([x, y]) => [W - x, y]), pearls: (L.pearls || []).map(([x, y]) => [W - x, y]) }));
export const COURSE = build(LEVELS);
let other = null; export const courseOf = (lap) => (lap % 2 ? other || (other = build(turned(LEVELS))) : COURSE);
