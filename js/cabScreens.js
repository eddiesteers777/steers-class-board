/* ==========================================
   Anchor Board — what lights up on the Arcade page's machines (Dec 22 2026; js/cabCard.js builds them).
   The signs and the shows on the screens are the 3D hall's own (js/hallArt.js, js/hallScreens.js), so a game looks the same
   in both places. The three with no machine in the hall have theirs here: The Climb, Signal Finder and Spot the Slip.
   Every fact, equation and slip shown is true (tools/hub/cab-shows.test.mjs).

   dress(lobby): the page draws the lobby again and again, so every picture is made once and handed to the new one.
   The screens play only while they are on screen and the page is in front: about 8 pictures a second, 12 on the one a student
   points at. A Chromebook that falls behind plays one machine at a time, and "reduce motion" gets a still picture.
   Nothing here saves or fetches (only the arcade font, once).
========================================== */
import { paint as A } from "./hallArt.js?v=10";
import { MAKERS, W, H, at as nearBy, kit as K } from "./hallScreens.js?v=9";
import { CABS } from "./cabCard.js?v=27";

const { mix, fade, rr, poly, dot, seg, flag, INK, NAVY, CREAM, AMBER } = A, { px, big, say, thin, soft, sparks, pin, flat, pal, page, clear, c01, ease, back } = K, { floor, round, min, max, sin, cos, abs, sqrt, PI } = Math;
const MINT_ = "#7CF0A0", PALE = "#DCEBFF", DIM = "#5C7CC0", SKY = "#7FAEDD", STEP_ = "#8FA9CF", LIGHT = "#B9D3EE", GREEN = "#46D08A", PINK = "#FF86B4";
const WHITE = flat("#FFFFFF"), LEMON = flat(AMBER), MINT = flat(GREEN), CLOUD = flat(LIGHT), ROSE = flat("#FF8A8A"), STEP = flat(SKY);

/* ---------- the three lit signs ---------- */
/** A mountain with snow on top: its top at (x, y), a wide to each side, h tall. The left side catches the light. */
const mount = (g, x, y, a, h, rock) => {
    const at = (p) => p.map(([u, v]) => [x + u * a, y + v * h]), L = [[0, 0], [-0.2, 0.24], [-0.33, 0.33], [-0.52, 0.6], [-0.7, 0.71], [-1, 1]], R = [[0, 0], [0.17, 0.2], [0.34, 0.29], [0.5, 0.52], [0.72, 0.66], [1, 1]], M = [[0.1, 1], [-0.06, 0.74], [0.09, 0.52], [-0.05, 0.31], [0.05, 0.14]], S = mix(rock, INK, 0.42);
    poly(g, at([...L, ...M]), rock); poly(g, at([...R, ...M]), S); poly(g, at([[-0.33, 0.33], [-0.52, 0.6], [-0.7, 0.71], [-0.42, 0.7], [-0.3, 0.52]]), mix(rock, "#FFFFFF", 0.14));
    poly(g, at([[0, 0], [-0.2, 0.24], [-0.33, 0.33], [-0.27, 0.47], [-0.19, 0.37], [-0.12, 0.52], [-0.05, 0.31], [0.05, 0.14]]), "#FFFFFF"); poly(g, at([[0, 0], [0.17, 0.2], [0.34, 0.29], [0.29, 0.43], [0.2, 0.34], [0.13, 0.5], [0.06, 0.38], [0, 0.45], [-0.05, 0.31], [0.05, 0.14]]), "#B4C9EC");
};
const waves = (g, w, h, y, c, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); g.lineTo(0, y); for (let x = 0; x <= w; x += 30) g.quadraticCurveTo(x + 15, y + ((x / 30 + k) % 2 ? 9 : -9), x + 30, y); g.lineTo(w, h); g.fill(); };
Object.assign(A.SCENE, {
    climb(g, w, h) { [[24, 22], [66, 58], [178, 22], [236, 44], [292, 16], [352, 30], [w - 18, 26]].forEach(([x, y], i) => dot(g, x, y, i % 3 ? 1.6 : 2.4, "rgba(255,255,255,.8)")); poly(g, [[0, h], [w * 0.3, h * 0.66], [w * 0.5, h * 0.72], [w * 0.7, h * 0.6], [w, h]], "#27498F"); mount(g, 112, 24, 124, h * 0.95, "#2F5AAE"); mount(g, w - 62, 45, 132, h * 0.85, "#3566C0"); flag(g, w - 62, 46, 38, AMBER); },
    signal(g, w, h, c) {   // a signal under the water, and the rings that come off it
        for (let i = 1; i < 9; i++) { g.strokeStyle = fade(c, 0.62 - i * 0.065); g.lineWidth = 6; g.beginPath(); g.arc(w - 60, h - 40, i * 38, 0, PI * 2); g.stroke(); } waves(g, w, h, 40, "rgba(3,14,48,.3)", 0); waves(g, w, h, 86, "rgba(3,14,48,.32)", 1);
        dot(g, w - 60, h - 40, 17, INK); dot(g, w - 60, h - 40, 12, "#B9FFF2"); seg(g, [[34, 14], [34, h - 14]], CREAM, 4); for (let i = 0; i < 6; i++) seg(g, [[26, 18 + i * 26], [42, 18 + i * 26]], CREAM, 4);
    },
    slip(g, w, h, c) {   // lined paper, and the glass over the line that went wrong
        for (let i = 0; i < 4; i++) rr(g, w - 74 + i * 8, 26 + i * 30, 60, 10, 5, fade("#FFFFFF", 0.28)); g.translate(8, 24); g.scale(0.72, 0.72); rr(g, 14, 12, 118, h - 24, 10, CREAM); for (let i = 0; i < 4; i++) rr(g, 28, 30 + i * 30, [84, 60, 84, 48][i], 9, 4, i === 1 ? "#E0457F" : "#8FA5C8"); dot(g, 102, 66, 36, INK); dot(g, 102, 66, 29, "#DDF1FF"); rr(g, 78, 60, 42, 11, 5, "#E0457F"); seg(g, [[128, 92], [150, 116]], INK, 20); seg(g, [[128, 92], [150, 116]], AMBER, 11);
    },
});
A.SCENE.mast = (g, w, h, c) => {   // a tall ship's sails against the evening, and planks to jump on
    waves(g, w, h, h - 22, "#0B2A60", 0); seg(g, [[w - 42, h], [w - 42, 6]], INK, 14); seg(g, [[w - 42, h], [w - 42, 6]], "#8A5A2B", 7);
    for (const [y, a, b] of [[14, 24, 32], [62, 32, 38]]) { poly(g, [[w - 42 - a, y], [w - 42 + a, y], [w - 42 + b, y + 40], [w - 42 - b, y + 40]], INK); poly(g, [[w - 42 - a + 4, y + 4], [w - 42 + a - 4, y + 4], [w - 42 + b - 6, y + 36], [w - 42 - b + 6, y + 36]], CREAM); }
    for (const [x, y] of [[16, 120], [26, 80], [14, 40]]) { rr(g, x - 3, y - 3, 52, 18, 6, INK); rr(g, x, y, 46, 12, 4, "#C98A4B"); rr(g, x, y, 46, 4, 2, "#FFE3C0"); }
};
A.SCENE.stead = (g, w, h, c) => {   // an island in the sky with a little house of blocks on it
    for (const [x, y, r] of [[26, 34, 15], [44, 28, 19], [64, 36, 14], [w - 128, 128, 12], [w - 112, 122, 16], [w - 94, 130, 11]]) dot(g, x, y, r, "rgba(255,255,255,.42)");
    const cube = (x, y, s, a, b, d) => { poly(g, [[x, y - s * 0.5], [x + s, y], [x, y + s * 0.5], [x - s, y]], a); poly(g, [[x - s, y], [x, y + s * 0.5], [x, y + s * 1.6], [x - s, y + s * 1.1]], b); poly(g, [[x + s, y], [x, y + s * 0.5], [x, y + s * 1.6], [x + s, y + s * 1.1]], d); }, X = w - 64;
    poly(g, [[X - 60, 104], [X + 60, 104], [X + 20, 158], [X - 12, 164]], INK); poly(g, [[X - 52, 104], [X, 130], [X, 158], [X - 14, 156]], "#8A6A4A"); poly(g, [[X + 52, 104], [X, 130], [X, 158], [X + 16, 150]], "#6B4F38"); poly(g, [[X, 76], [X + 56, 104], [X, 132], [X - 56, 104]], INK); poly(g, [[X, 80], [X + 50, 104], [X, 128], [X - 50, 104]], "#6CC05A");
    cube(X, 78, 23, "#F4E7C8", "#D8BE8A", "#B48F58"); cube(X, 53, 23, "#F4E7C8", "#D8BE8A", "#B48F58"); poly(g, [[X, 18], [X + 30, 50], [X, 66], [X - 30, 50]], "#3E63B8"); poly(g, [[X, 18], [X, 66], [X - 30, 50]], "#6E92E6"); poly(g, [[X - 15, 88], [X - 6, 92.5], [X - 6, 110], [X - 15, 105.5]], "#5A3A20"); poly(g, [[X + 7, 78], [X + 16, 73.5], [X + 16, 84], [X + 7, 88.5]], "#FFE08A");
};
A.SCENE.cove = (g, w, h, c) => {   // a lighthouse on its rock, and balloons floating in
    waves(g, w, h, h - 54, "#0E4A78", 0); waves(g, w, h, h - 24, "#0B2A60", 1); const X = w - 52; poly(g, [[X, 34], [4, 4], [4, 62]], "rgba(255,236,170,.4)"); poly(g, [[X - 24, h], [X + 24, h], [X + 15, 46], [X - 15, 46]], INK); for (let i = 0; i < 5; i++) { const a = 14 + i * 1.7, b = a + 1.7, y = 50 + i * 21; poly(g, [[X - a, y], [X + a, y], [X + b, y + 21], [X - b, y + 21]], i % 2 ? CREAM : "#F0573E"); }
    rr(g, X - 17, 24, 34, 24, 4, INK); rr(g, X - 12, 27, 24, 18, 3, "#FFE9A8"); poly(g, [[X - 21, 25], [X + 21, 25], [X, 5]], "#173F9A"); for (const [x, y, k] of [[34, h - 48, "#1FA64A"], [92, h - 30, "#D3222A"]]) { dot(g, x, y, 19, INK); dot(g, x, y, 15, k); seg(g, [[x, y + 17], [x + 3, y + 28]], "#FFFFFF", 1.6); rr(g, x - 7, y - 2, 14, 5, 2, "#FFFFFF"); if (k === "#1FA64A") rr(g, x - 2, y - 7, 5, 14, 2, "#FFFFFF"); }
};
A.SCENE.glass = (g, w, h, c) => {   // a lit round window at each end, and the light it throws
    for (const [x, y, r, k] of [[56, h - 40, 62, 0], [w - 54, 44, 58, 1]]) {
        const q = g.createRadialGradient(x, y, 8, x, y, r * 2.1); q.addColorStop(0, fade("#BFEFFF", 0.7)); q.addColorStop(1, fade(c, 0)); g.fillStyle = q; g.fillRect(0, 0, w, h); dot(g, x, y, r + 9, INK); dot(g, x, y, r + 5, "#C98A3E"); dot(g, x, y, r - 3, INK); dot(g, x, y, r - 6, "#123A8C");
        for (let i = 0; i < 6; i++) { const a = (i * PI) / 3 + k * 0.5, P = (d, t) => [x + cos(a + t) * d * (r - 6), y + sin(a + t) * d * (r - 6)]; poly(g, [P(0.1, 0), P(0.55, 0.32), P(0.95, 0), P(0.55, -0.32)], ["#FF6B8A", "#FFC94D", "#5BE0A5"][(i + k) % 3]); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); } dot(g, x, y, 9, "#FFF3C9");
    }
};
A.SCENE.hoop = (g, w, h, c) => {   // a right triangle on the court, from the shooter to the hoop
    poly(g, [[0, h], [0, h - 34], [w, h - 34], [w, h]], "#2F6CA8"); for (let x = 20; x < w; x += 40) seg(g, [[x, h - 34], [x - 14, h]], "rgba(255,255,255,.3)", 2); const X = w - 40, B = [[22, h - 18], [X, h - 18], [X, 50]]; seg(g, [B[0], B[1], B[2]], INK, 13); seg(g, [B[0], B[1], B[2]], "#9BD6FF", 6); for (let i = 1; i < 9; i++) { const u = i / 9; dot(g, 22 + (X - 22) * u, h - 18 + (50 - h + 18) * u - sin(u * PI) * 46, 5, INK); dot(g, 22 + (X - 22) * u, h - 18 + (50 - h + 18) * u - sin(u * PI) * 46, 3, AMBER); }
    rr(g, w - 34, 8, 30, 46, 4, INK); rr(g, w - 30, 12, 22, 38, 2, CREAM); seg(g, [[X - 24, 50], [X + 8, 50]], INK, 11); seg(g, [[X - 24, 50], [X + 8, 50]], "#E0561F", 6); dot(g, 34, h - 58, 20, INK); dot(g, 34, h - 58, 16, "#D9702A"); seg(g, [[19, h - 58], [49, h - 58]], INK, 3); seg(g, [[34, h - 73], [34, h - 43]], INK, 3);
};
A.SCENE.field = (g, w, h, c) => {   // a play and its mirror image, on a striped field
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#3F8A46" : "#357A3D"; g.fillRect((i * w) / 9, 0, w / 9 + 1, h); } seg(g, [[w / 2, 0], [w / 2, h]], "rgba(255,255,255,.55)", 4); for (const [e, k] of [[-1, AMBER], [1, "#9BD6FF"]]) { const P = [[w / 2 + e * (w / 2 - 26), h - 24], [w / 2 + e * (w / 2 - 74), 28], [w / 2 + e * (w / 2 - 124), h - 34]]; seg(g, [...P, P[0]], INK, 11); seg(g, [...P, P[0]], k, 5); P.forEach(([x, y]) => { dot(g, x, y, 14, INK); dot(g, x, y, 10, k); }); }
};
A.SCENE.pace = (g, w, h, c) => {   // a lane, a runner's marks, and the lights that keep up
    poly(g, [[0, h], [0, h - 58], [w, h - 58], [w, h]], "#A84E3C"); for (const y of [h - 58, h - 30, h - 3]) seg(g, [[0, y], [w, y]], "rgba(255,255,255,.75)", 3); for (let i = 0; i < 9; i++) { const x = 26 + (i * (w - 52)) / 8, on = i < 6; dot(g, x, h - 16, 10, INK); dot(g, x, h - 16, 7, on ? "#7CF0A0" : "#5B2A22"); }
    for (const [x, y, r] of [[30, 30, 13], [w - 44, 34, 19]]) { dot(g, x, y, r + 4, INK); dot(g, x, y, r, CREAM); seg(g, [[x, y], [x, y - r * 0.62]], INK, 4); seg(g, [[x, y], [x + r * 0.5, y + 2]], "#E0457F", 4); }
};
A.SCENE.key = (g, w, h, c) => {   // the key from above, half of it still wet, and the roller
    const K = (x, s) => { rr(g, x - 32 * s, h - 70 * s, 64 * s, 74 * s, 2, c); g.fillStyle = c; g.beginPath(); g.arc(x, h - 70 * s, 32 * s, PI, 0); g.fill(); g.strokeStyle = CREAM; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 32 * s, h); g.lineTo(x - 32 * s, h - 70 * s); g.arc(x, h - 70 * s, 32 * s, PI, 0); g.lineTo(x + 32 * s, h); g.stroke(); seg(g, [[x - 32 * s, h - 70 * s], [x + 32 * s, h - 70 * s]], CREAM, 4); };
    poly(g, [[0, h], [0, h - 46], [w, h - 46], [w, h]], "#2F6CA8"); K(50, 1.15); seg(g, [[w - 24, 14], [w - 52, 62]], INK, 14); seg(g, [[w - 24, 14], [w - 52, 62]], "#8A5A2B", 7); rr(g, w - 88, 56, 66, 26, 7, INK); rr(g, w - 84, 60, 58, 18, 5, AMBER); for (let i = 0; i < 4; i++) rr(g, w - 82 + i * 15, 76, 9, [30, 18, 38, 14][i], 4, AMBER);
};
A.SCENE.serve = (g, w, h, c) => {   // the net on the sand, a hoop on its pole, and the serve that goes through it
    const S = h - 34, X = w - 46, P = (u) => [18 + (w - 30) * u, S - 12 - sin(u * PI * 0.93) * 96 - u * 10], sky = g.createLinearGradient(0, 0, 0, S); sky.addColorStop(0, "#1D5FB4"); sky.addColorStop(1, "#6DB9EC"); g.fillStyle = sky; g.fillRect(0, 0, w, S); poly(g, [[0, h], [0, S], [w, S], [w, h]], "#E9CB8E"); poly(g, [[0, S], [0, S - 9], [w, S - 9], [w, S]], "#2C9FD0"); const nx = w * 0.53; seg(g, [[nx, S + 8], [nx, S - 54]], INK, 13); seg(g, [[nx, S + 8], [nx, S - 54]], "#3E63B8", 7); rr(g, nx - 8, S - 58, 16, 26, 3, INK); rr(g, nx - 5, S - 55, 10, 20, 2, CREAM);
    for (let i = 1; i < 15; i++) { const [x, y] = P(i / 15); if (abs(x - X) < 12) continue; dot(g, x, y, 5.4, INK); dot(g, x, y, 3.4, "#FF8A4B"); } const y = P((X - 18) / (w - 30))[1]; seg(g, [[X, S + 12], [X, y + 24]], INK, 11); seg(g, [[X, S + 12], [X, y + 24]], "#3E63B8", 5); g.beginPath(); g.ellipse(X, y, 14, 25, 0, 0, PI * 2); g.strokeStyle = INK; g.lineWidth = 13; g.stroke(); g.strokeStyle = c; g.lineWidth = 7; g.stroke();
    dot(g, 34, S - 22, 21, INK); dot(g, 34, S - 22, 17, "#FFF9EC"); g.strokeStyle = "#8FA9CF"; g.lineWidth = 3; for (const [a, b] of [[0.2, 1.5], [2.3, 3.6], [4.4, 5.7]]) { g.beginPath(); g.arc(34 + cos(a) * 15, S - 22 + sin(a) * 15, 13, b + 0.7, b + 2.4); g.stroke(); }
};
A.SCENE.stripe = (g, w, h, c) => {   // two stripes, the pass that crosses them, and the two angles it makes
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#3F8A46" : "#357A3D"; g.fillRect((i * w) / 9, 0, w / 9 + 1, h); } const Y = [44, h - 38], X = (y) => w - 62 + (h / 2 - y) * 0.5, a = Math.atan2(1, 0.5);
    for (const y of Y) { seg(g, [[w - 190, y], [w + 6, y]], INK, 13); seg(g, [[w - 190, y], [w + 6, y]], "#FFFFFF", 7); } Y.forEach((y, i) => { g.beginPath(); g.moveTo(X(y), y); g.arc(X(y), y, 31, i ? -a : -PI, i ? 0 : -a); g.closePath(); g.fillStyle = i ? c : AMBER; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); }); seg(g, [[X(h + 8), h + 8], [X(12), 12]], INK, 13); seg(g, [[X(h + 8), h + 8], [X(12), 12]], AMBER, 6);
    dot(g, X(82), 82, 17, INK); dot(g, X(82), 82, 13, "#FFFFFF"); poly(g, Array.from({ length: 5 }, (_, i) => [X(82) + sin(i * 1.2566) * 6, 82 - cos(i * 1.2566) * 6]), INK);
};
A.SCENE.fast = (g, w, h, c) => {   // the court as a graph: the ball's line and the teammate's, and the catch where they cross
    const F = h - 16, L = 24, X = w * 0.62, Y = 62; poly(g, [[0, 0], [w, 0], [w, h], [0, h]], "#2F6CA8"); for (let x = L + 32; x < w; x += 32) seg(g, [[x, 0], [x, F]], "rgba(255,255,255,.2)", 2); for (let y = F - 32; y > 0; y -= 32) seg(g, [[L, y], [w, y]], "rgba(255,255,255,.2)", 2); seg(g, [[L, 0], [L, F], [w, F]], INK, 11); seg(g, [[L, 0], [L, F], [w, F]], CREAM, 5);
    const l = (y0, k) => { const m = (Y - y0) / (X - L), x1 = min(w + 10, m < 0 ? L + (-10 - y0) / m : w + 10), P = [[L, y0], [x1, y0 + m * (x1 - L)]]; seg(g, P, INK, 14); seg(g, P, k, 7); }; l(F - 62, "#9BD6FF"); l(F, c); dot(g, X, Y, 24, INK); dot(g, X, Y, 20, "#D9702A"); seg(g, [[X - 19, Y], [X + 19, Y]], INK, 3); seg(g, [[X, Y - 19], [X, Y + 19]], INK, 3); for (const e of [-1, 1]) { g.beginPath(); g.arc(X + e * 24, Y, 15, e > 0 ? 2.2 : -0.94, e > 0 ? 4.08 : 0.94); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
};
A.SCENE.keeper = (g, w, h, c) => {   // the goal, the keeper's two gloves, the ball, and how the kicks have gone
    const G = h - 40; poly(g, [[0, 0], [w, 0], [w, G], [0, G]], "#174A86"); poly(g, [[0, G], [w, G], [w, h], [0, h]], "#3F8A46"); const x0 = 26, x1 = w - 26, y0 = 22; for (let x = x0 + 16; x < x1; x += 16) seg(g, [[x, y0], [x, G]], "rgba(255,255,255,.34)", 2); for (let y = y0 + 16; y < G; y += 16) seg(g, [[x0, y], [x1, y]], "rgba(255,255,255,.34)", 2); seg(g, [[x0, G], [x0, y0], [x1, y0], [x1, G]], INK, 15); seg(g, [[x0, G], [x0, y0], [x1, y0], [x1, G]], "#FFFFFF", 8);
    const mitt = (x, y, e) => { for (const [k, r] of [[INK, 5], [c, 0]]) { for (let i = 0; i < 4; i++) seg(g, [[x + (i - 1.5) * 11, y], [x + (i - 1.5) * 13, y - 25 - (i % 3 ? 5 : 0)]], k, 9 + r * 1.7); seg(g, [[x + e * 14, y + 8], [x + e * 30, y - 8]], k, 9 + r * 1.7); rr(g, x - 21 - r, y - 6 - r, 42 + 2 * r, 32 + 2 * r, 9, k); } seg(g, [[x, y + 30], [x + e * -16, h + 6]], INK, 36); seg(g, [[x, y + 30], [x + e * -16, h + 6]], CREAM, 25); }; mitt(w * 0.5 - 46, 56, 1); mitt(w * 0.5 + 46, 56, -1); const bx = w - 52, by = 54; dot(g, bx, by, 21, INK); dot(g, bx, by, 17, "#FFFFFF"); poly(g, Array.from({ length: 5 }, (_, i) => [bx + sin(i * 1.2566) * 8, by - cos(i * 1.2566) * 8]), INK);
};
A.SCENE.bounce = (g, w, h, c) => {   // clay, a banded measuring post, and a ball whose bounces keep shrinking by the same share
    const F = h - 24, X0 = 30, sky = g.createLinearGradient(0, 0, 0, F); sky.addColorStop(0, "#1D5FB4"); sky.addColorStop(1, "#6DB9EC"); g.fillStyle = sky; g.fillRect(0, 0, w, F); poly(g, [[0, F], [w, F], [w, h], [0, h]], c); seg(g, [[0, F], [w, F]], "#FFFFFF", 4); rr(g, X0 - 13, -8, 26, F + 12, 3, INK); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? CREAM : "#3E63B8"; g.fillRect(X0 - 9, F - (i + 1) * 17, 18, 17); }
    let x = 70, H1 = F - 26; for (let n = 0; n < 5; n++) { const s = 15 + H1 * 0.26, a = n ? -s : 0; for (let u = a; u <= s; u += 9) { const y = F - 13 - H1 * (1 - (u / s) ** 2); dot(g, x + u - a, y, 5, INK); dot(g, x + u - a, y, 3, "#FFFFFF"); } x += s - a; H1 *= 0.62; }
    const bx = w - 46, by = 50; seg(g, [[bx - 40, by + 27], [bx + 40, by + 27]], INK, 14); seg(g, [[bx - 40, by + 27], [bx + 40, by + 27]], AMBER, 7); dot(g, bx, by, 24, INK); dot(g, bx, by, 20, "#D8E84A"); g.strokeStyle = "#FFFFFF"; g.lineWidth = 3.5; g.beginPath(); g.arc(bx - 21, by, 19, -0.95, 0.95); g.stroke(); g.beginPath(); g.arc(bx + 21, by, 19, 2.2, 4.08); g.stroke();
};
A.SCENE.coach = (g, w, h, c) => {   // the coach's map with a pin on it, and the same field, bigger
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#3F8A46" : "#357A3D"; g.fillRect((i * w) / 9, 0, w / 9 + 1, h); }
    const field = (x, y, r, sky, dirt, lw) => { const e = r * Math.SQRT1_2, d = r * 0.45 * Math.SQRT1_2; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, -PI * 0.75, -PI * 0.25); g.closePath(); g.fillStyle = sky; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = "round"; g.stroke(); poly(g, [[x, y], [x - d, y - d], [x, y - 2 * d], [x + d, y - d]], dirt); for (const [a, b] of [[0, 0], [-d, -d], [0, -2 * d], [d, -d]]) dot(g, x + a, y + b, lw * 0.9, "#FFFFFF"); void e; };
    field(w - 104, h - 4, h - 18, "#6FBF5A", "#D9A66B", 5); seg(g, [[w - 104, h - 4], [w - 72, 42]], INK, 9); seg(g, [[w - 104, h - 4], [w - 72, 42]], AMBER, 4); dot(g, w - 72, 42, 15, INK); dot(g, w - 72, 42, 11, "#FFFFFF"); g.save(); g.translate(62, h / 2 + 4); g.rotate(-0.1); rr(g, -52, -58, 104, 112, 9, INK); rr(g, -47, -53, 94, 102, 6, CREAM); field(0, 40, 72, "#CFE6B8", "#EBD3AE", 3); seg(g, [[0, 40], [17, -10]], INK, 3); dot(g, 17, -12, 10, INK); dot(g, 17, -12, 7, c); g.restore();
};
A.SCENE.hoops = (g, w, h, c) => {   // the arena's floor and lights, a player going up, and the rim
    poly(g, [[0, 0], [w, 0], [w, h], [0, h]], "#0B1C44"); for (let r = 0; r < 3; r++) for (let x = (r % 2) * 9; x < w; x += 18) dot(g, x, 18 + r * 15, 6, ["#24468C", "#8E2C3C", "#2C3F77"][(x / 18 + r) % 3 | 0]); poly(g, [[0, h], [0, h - 46], [w, h - 46], [w, h]], "#D9A25E"); poly(g, [[w - 150, h], [w - 118, h - 46], [w - 22, h - 46], [w, h]], "#B3263A");
    rr(g, w - 58, 8, 54, 40, 4, INK); rr(g, w - 54, 12, 46, 32, 2, CREAM); seg(g, [[w - 60, 54], [w - 16, 54]], INK, 11); seg(g, [[w - 60, 54], [w - 16, 54]], "#E0561F", 6); for (let i = 0; i < 4; i++) seg(g, [[w - 54 + i * 11, 58], [w - 49 + i * 7, 80]], "#FFFFFF", 2.5);
    const X = 96, Y = h - 64, body = (k, z) => { seg(g, [[X - 4, Y + 24], [X - 18, Y + 48]], k, z); seg(g, [[X + 4, Y + 24], [X + 12, Y + 46]], k, z); seg(g, [[X, Y], [X, Y + 22]], k, z + 8); seg(g, [[X + 5, Y - 4], [X + 30, Y - 36]], k, z - 2); seg(g, [[X - 5, Y - 2], [X - 24, Y + 10]], k, z - 2); dot(g, X, Y - 22, z + 3, k); }; body(INK, 15); body(c, 9); dot(g, X, Y - 22, 11, "#C98D62"); dot(g, X + 34, Y - 48, 19, INK); dot(g, X + 34, Y - 48, 15, "#D9702A"); seg(g, [[X + 20, Y - 48], [X + 48, Y - 48]], INK, 3); seg(g, [[X + 34, Y - 62], [X + 34, Y - 34]], INK, 3);
};
A.SCENE.kick = (g, w, h, c) => {   // the pitch under the lights, a player striking the ball, and the goal
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#3F8A46" : "#357A3D"; g.fillRect((i * w) / 9, 0, w / 9 + 1, h); } poly(g, [[0, 0], [w, 0], [w, h - 56], [0, h - 56]], "#0B1C44"); for (let r = 0; r < 3; r++) for (let x = (r % 2) * 9; x < w; x += 18) dot(g, x, 12 + r * 14, 5, ["#24468C", "#8E2C3C", "#2C3F77"][(x / 18 + r) % 3 | 0]);
    const L = w - 92, R = w - 12, T = h - 100, B = h - 40; for (let x = L + 12; x < R; x += 12) seg(g, [[x, T], [x, B]], "#8FA5C8", 1.5); for (let y = T + 12; y < B; y += 12) seg(g, [[L, y], [R, y]], "#8FA5C8", 1.5); seg(g, [[L, B], [L, T], [R, T], [R, B]], INK, 10); seg(g, [[L, B], [L, T], [R, T], [R, B]], "#FFFFFF", 5);
    const X = 78, Y = h - 70, body = (k, z) => { seg(g, [[X - 2, Y + 22], [X - 16, Y + 50]], k, z); seg(g, [[X + 4, Y + 22], [X + 34, Y + 34]], k, z); seg(g, [[X - 4, Y - 4], [X, Y + 20]], k, z + 8); seg(g, [[X - 6, Y - 2], [X - 30, Y - 12]], k, z - 3); seg(g, [[X, Y - 2], [X + 20, Y + 8]], k, z - 3); dot(g, X - 6, Y - 24, z + 3, k); }; body(INK, 15); body(c, 9); dot(g, X - 6, Y - 24, 11, "#C98D62");
    dot(g, X + 62, Y + 24, 16, INK); dot(g, X + 62, Y + 24, 12, "#FFFFFF"); dot(g, X + 62, Y + 24, 4.5, INK); for (let i = 0; i < 3; i++) seg(g, [[X + 36 - i * 3, Y + 8 + i * 9], [X + 44 - i * 3, Y + 11 + i * 9]], AMBER, 3);
};
A.SCENE.paint = (g, w, h, c) => {   // inflatable cover on the pier, a round player with a marker, and paint in the air
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#D29A62" : "#C68F58"; g.fillRect((i * w) / 8, h - 44, w / 8 + 1, 44); }
    for (const [x, y, r, k] of [[w - 64, 44, 14, "#14C2A8"], [w - 30, 70, 9, "#14C2A8"], [w - 92, 30, 7, "#E8489B"], [22, 26, 11, "#F7C531"]]) { dot(g, x, y, r, k); for (let i = 0; i < 5; i++) dot(g, x + Math.cos(i * 1.3) * r * 1.6, y + Math.sin(i * 1.3) * r * 1.6, r * 0.24, k); }
    rr(g, w - 66, h - 92, 52, 58, 22, INK); rr(g, w - 62, h - 88, 44, 50, 18, "#8B5CF6"); rr(g, w - 62, h - 72, 44, 9, 2, "#E9DDFF");
    const X = 58, Y = h - 70;
    rr(g, X - 25, Y - 30, 50, 68, 24, INK); rr(g, X - 21, Y - 26, 42, 60, 20, c); rr(g, X - 8, Y - 14, 34, 22, 10, CREAM); rr(g, X - 2, Y - 8, 28, 9, 4, "#152347"); dot(g, X - 12, Y + 38, 8, INK); dot(g, X + 12, Y + 38, 8, INK);
    seg(g, [[X + 4, Y + 18], [X + 58, Y + 10]], INK, 14); seg(g, [[X + 4, Y + 18], [X + 58, Y + 10]], "#24345E", 8); dot(g, X + 28, Y + 2, 11, INK); dot(g, X + 28, Y + 2, 8, AMBER);
    for (let i = 0; i < 3; i++) dot(g, X + 74 + i * 17, Y + 7 - i * 4, 6 - i, c);
};
A.SCENE.snap = (g, w, h, c) => {   // the field under the lights, a passer with the ball back, and the goal posts
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#3F8A46" : "#357A3D"; g.fillRect((i * w) / 9, 0, w / 9 + 1, h); if (i) seg(g, [[(i * w) / 9, h - 50], [(i * w) / 9, h]], "#DDE9DD", 2); } poly(g, [[0, 0], [w, 0], [w, h - 52], [0, h - 52]], "#0B1C44"); for (let r = 0; r < 3; r++) for (let x = (r % 2) * 9; x < w; x += 18) dot(g, x, 12 + r * 14, 5, ["#24468C", "#8E2C3C", "#2C3F77"][(x / 18 + r) % 3 | 0]);
    const P = w - 52, post = (k, z) => { seg(g, [[P, h - 34], [P, h - 66]], k, z + 1); seg(g, [[P - 34, 12], [P - 34, h - 66], [P + 34, h - 66], [P + 34, 12]], k, z); }; post(INK, 12); post(AMBER, 6);
    const X = 84, Y = h - 70, body = (k, z) => { seg(g, [[X - 3, Y + 22], [X - 20, Y + 48]], k, z); seg(g, [[X + 4, Y + 22], [X + 20, Y + 46]], k, z); seg(g, [[X - 3, Y - 2], [X, Y + 20]], k, z + 12); seg(g, [[X - 8, Y - 4], [X - 32, Y - 10], [X - 30, Y - 34]], k, z - 2); seg(g, [[X + 8, Y - 2], [X + 34, Y - 8]], k, z - 2); dot(g, X + 2, Y - 26, z + 6, k); }; body(INK, 15); body(c, 9); dot(g, X + 2, Y - 26, 15, CREAM); dot(g, X + 9, Y - 23, 7, "#C98D62"); seg(g, [[X + 7, Y - 20], [X + 19, Y - 20]], INK, 3); seg(g, [[X + 18, Y - 29], [X + 19, Y - 18]], INK, 3);
    const B = (x, y, a, k, rx, ry) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, PI * 2); g.fillStyle = k; g.fill(); g.restore(); }; B(X - 29, Y - 42, -0.35, INK, 20, 13); B(X - 29, Y - 42, -0.35, "#B5652D", 16, 9); seg(g, [[X - 36, Y - 40], [X - 22, Y - 45]], "#FFFFFF", 3);
};
Object.assign(A.STAND, { snap: (i) => [i % 2 ? 4 : -4, 0.04 * (i % 2 ? 1 : -1)], kick: (i) => [i % 2 ? 4 : -4, 0.04 * (i % 2 ? 1 : -1)], hoops: (i) => [i % 2 ? 4 : -4, 0.04 * (i % 2 ? 1 : -1)], bounce: (i) => [0, 0.05 * (i % 2 ? 1 : -1)], coach: (i) => [3 * sin(i * 1.2), 0], fast: (i) => [i % 2 ? 3 : -3, 0], keeper: (i) => [4 * sin(i * 1.1), 0], serve: (i) => [2 * sin(i * 1.3), 0], stripe: (i) => [i % 2 ? 3 : -3, 0], pace: (i, n) => [0, 0.05 * (i - (n - 1) / 2) * 0.2], key: (i) => [2 * (i % 2), 0], hoop: (i) => [3 * sin(i * 1.2), 0], field: (i) => [i % 2 ? 4 : -4, 0], cove: (i) => [4 * sin(i * 0.9), 0], stead: (i) => [0, 0.05 * (i % 2 ? 1 : -1)], glass: (i, n) => [0, (i / max(1, n - 1) - 0.5) * 0.06], mast: (i) => [i % 2 ? 7 : -7, 0], climb: (i, n) => [23 - 34 * (i / (n - 1)), 0], signal: (i) => [6 * sin(i * 1.1), 0], slip: (i, n) => [i > n - 5 ? 3 : -3, i > n - 5 ? 0.07 : 0] });
const ROOM = { paint: 176, snap: 190, kick: 190, hoops: 190, climb: 132, signal: 176, slip: 236, mast: 160, glass: 150, stead: 172, cove: 176, hoop: 170, field: 170, pace: 120, key: 200, serve: 150, stripe: 176, fast: 176, keeper: 150, bounce: 176, coach: 176 }, NAMES = { paint: "Paint Pier", snap: "Harbor Gridiron", kick: "Harbor Kickoff", hoops: "Harbor Hoops", bounce: "Bounce Test", coach: "Coach's Map", fast: "Fast Break", keeper: "Read the Keeper", serve: "Thread the Serve", stripe: "Stripe Pass", pace: "Pace Light", key: "Paint the Key", hoop: "Shot Range", field: "Set the Play", cove: "Lighthouse Defense", stead: "Cloudstead", mast: "Crow's Nest", glass: "Harbor Glass", climb: "The Climb", depth: "Depth Finder", signal: "Signal Finder", slip: "Spot the Slip", blitz: "Fact Blitz", golf: "Slope Golf", bridge: "Balance Bridge", drop: "Block Drop", merge: "Number Merge", grid: "Safe Grid" };

/* ---------- The Climb: a right answer goes up a camp, a miss shows how and stays put ---------- */
/** What the shows ask, so the test can check every one. */
export const ASKED = {
    paint: [{ q: "-9+14", pre: "=", a: "5" }, { q: "7x=56", pre: "x=", a: "8" }, { q: "10% OF 70", pre: "=", a: "7" }, { q: "-3*(-8)", pre: "=", a: "24" }],   // right answers, and the player is back in
    hoops: [{ q: "-7+12", pre: "=", a: "5" }, { q: "4x=28", pre: "x=", a: "7" }, { q: "15% OF 60", pre: "=", a: "9" }, { q: "-6*(-3)", pre: "=", a: "18" }],   // three right in a row, and the ball is on fire
    kick: [{ q: "-5+13", pre: "=", a: "8" }, { q: "6x=42", pre: "x=", a: "7" }, { q: "25% OF 36", pre: "=", a: "9" }, { q: "-4*(-7)", pre: "=", a: "28" }],   // right answers, and the ball goes in
    snap: [{ q: "-4+11", pre: "=", a: "7" }, { q: "5x=45", pre: "x=", a: "9" }, { q: "20% OF 55", pre: "=", a: "11" }, { q: "-3*(-8)", pre: "=", a: "24" }],   // right answers, and the pass is caught in the end zone
    hoop: [{ a: 3, b: 4, c: 5 }, { a: 6, b: 8, c: 10 }, { a: 5, b: 12, c: 13 }, { a: 8, b: 15, c: 17 }],   // how far across, how far up, how far the shot is
    pace: [{ p: [[2, 8], [5, 17]], m: 3, b: 2 }, { p: [[1, 6], [3, 14]], m: 4, b: 2 }, { p: [[2, 9], [6, 17]], m: 2, b: 5 }, { p: [[1, 8], [4, 23]], m: 5, b: 3 }],   // two times and places, how fast, and where from
    key: [{ w: 4, l: 6, r: 2, box: "24", half: "6.28", a: "30.28" }, { w: 6, l: 8, r: 3, box: "48", half: "14.13", a: "62.13" }, { w: 2, l: 5, r: 1, box: "10", half: "1.57", a: "11.57" }, { w: 8, l: 9, r: 4, box: "72", half: "25.12", a: "97.12" }],   // a rectangle and half a circle, with 3.14 for pi
    serve: [{ q: "H=0.5X+1", k: [0, 0.5, 1], x: 4, h: "3" }, { q: "H=-0.1X^+X+1", k: [-0.1, 1, 1], x: 5, h: "3.5" }, { q: "H=5-0.25X", k: [0, -0.25, 5], x: 4, h: "4" }, { q: "H=-0.1X^+X+2", k: [-0.1, 1, 2], x: 10, h: "2" }],   // the rule (^ writes a small 2), its three numbers, how far out the hoop is, and how high the ball is there
    stripe: [{ a: 65, why: "MATCH", b: "65" }, { a: 120, why: "180-120", b: "60" }, { a: 110, why: "MATCH", b: "110" }, { a: 50, why: "180-50", b: "130" }],   // two parallel stripes: the angle at the first one, and the matching one (or the one beside it) at the second
    fast: [{ b: [3, 0], r: [1, 8], q: ["Y=3X", "Y=X+8"], x: "4", y: "12" }, { b: [5, 0], r: [-1, 18], q: ["Y=5X", "Y=18-X"], x: "3", y: "15" }, { b: [4, 2], r: [2, 8], q: ["Y=4X+2", "Y=2X+8"], x: "3", y: "14" }, { b: [6, 0], r: [2, 10], q: ["Y=6X", "Y=2X+10"], x: "2.5", y: "15" }],   // the ball's rule and the teammate's, as numbers and as written, and the one point that fits both
    bounce: [{ d: 90, b: 54, k: "0.6", x: 110, y: "66" }, { d: 60, b: 45, k: "0.75", x: 100, y: "75" }, { d: 80, b: 32, k: "0.4", x: 110, y: "44" }, { d: 50, b: 40, k: "0.8", x: 75, y: "60" }],   // from d inches it bounces b: k of the drop. So from x inches it bounces y
    coach: [{ s: 20, q: "4.5", a: "90" }, { s: 40, q: "3.5", a: "140" }, { s: 25, q: "3", a: "75" }, { s: 48, q: "2.5", a: "120" }],   // 1 inch on the map is s feet; the ball is q inches out; that is a feet
    keeper: [{ k: 12, of: 20, n: 60, a: "36" }, { k: 3, of: 10, n: 50, a: "15" }, { k: 1, of: 4, n: 80, a: "20" }, { k: 7, of: 25, n: 100, a: "28" }],   // saved k of the last so many; n more kicks; about how many saves
    field: [{ q: ["FLIP", "Y-AXIS"], p: [3, 2], t: [-3, 2] }, { q: ["TURN", "180"], p: [-3, 1], t: [3, -1] }, { q: ["SLIDE", "-4,+1"], p: [2, 1], t: [-2, 2] }, { q: ["GROW", "*2"], p: [1, -1], t: [2, -2] }],
    cove: [{ q: "9-3", pre: "=", a: "6" }, { q: "6/2", pre: "=", a: "3" }, { q: "3-3", pre: "=", a: "0" }, { q: "-4+4", pre: "=", a: "0" }],
    glass: [{ q: "6*7", pre: "=", a: "42" }, { q: "x+9=4", pre: "x=", a: "-5" }, { q: "3/4 OF 20", pre: "=", a: "15" }, { q: "-9-(-2)", pre: "=", a: "-7" }],
    stead: [{ q: "3x=27", pre: "x=", a: "9" }, { q: "-4*6", pre: "=", a: "-24" }, { q: "25% OF 80", pre: "=", a: "20" }, { q: "x-7=5", pre: "x=", a: "12" }],
    mast: [{ q: "7*(-6)", pre: "=", a: "-42" }, { q: "4x=36", pre: "x=", a: "9" }, { q: "30% OF 50", pre: "=", a: "15" }, { q: "-8+3", pre: "=", a: "-5" }],
    climb: [{ q: "3x+5=20", pre: "x=", a: "5" }, { q: "5-(-3)", pre: "=", a: "2", how: ["SAME AS", "5+3"], fix: "8" }, { q: "20% OF 45", pre: "=", a: "9" }, { q: "-6*(-7)", pre: "=", a: "42" }],
    signal: [["-6-7", -6, -13], ["5-(-9)", 5, 14], ["-12+8", -12, -4], ["9-14", 9, -5]],   // the question, where the drone waits, where the signal is
    slip: [{ l: ["3(x+4)=21", "3x+4=21", "3x=17"], bad: 1, fix: "3x+12=21" }, { l: ["10-2*3", "8*3", "24"], bad: 1, fix: "10-6" }, { l: ["2x+3x=20", "5x=20", "x=15"], bad: 2, fix: "x=4" }],
};
const hiker = (g, x, y, dir, step = 0, up = false) => {
    x = round(x); y = round(y); px(g, x - 3, y - 12, 7, 12, "#000"); px(g, x - (dir > 0 ? 4 : -3), y - 7, 2, 4, SKY); px(g, x, y - 13, 1, 1, "#fff"); px(g, x - 2, y - 12, 5, 3, "#FF6B5E"); px(g, x - 2, y - 10, 5, 1, "#fff"); px(g, x - 2, y - 9, 5, 2, "#C98D62"); px(g, x + dir, y - 9, 1, 1, "#1A0F08"); px(g, x - 2, y - 7, 5, 4, AMBER);
    if (up) { px(g, x - 4, y - 10, 2, 4, AMBER); px(g, x + 3, y - 10, 2, 4, AMBER); } const s = step % 2; px(g, x - 2, y - 3, 2, 3 - s, LIGHT); px(g, x + 1, y - 3, 2, 2 + s, LIGHT);
};
const ledge = (g, x, y, i, L, R, snow) => { const j = [0, 2, 3, 1, -1, 1, 4, 2][i % 8] * 0.6, a = round(i * L + j), b = round(i * R + j * 0.7), m = round(sin(i * 0.33) * min(3, i * 0.2)); px(g, x - a, y, a + m, 1, "#2F5DB4"); px(g, x + m, y, b - m, 1, "#17397E"); if (i < snow + 9) for (let k = -a; k < b; k++) if (i < snow + 4 * sin(k * 0.9 + 1) + 3 * sin(k * 0.37)) px(g, x + k, y, 1, 1, k < m ? "#fff" : "#A9C4EA"); };
function climb(c) {
    const WAY = [[70, 108], [84, 105], [101, 104], [119, 102], [135, 96], [122, 88], [104, 86], [98, 76], [112, 70], [124, 61], [114, 44]], LEN = 3.4, S = ASKED.climb, bg = page(W, H), small = page(92, 25);
    clear(bg); for (let i = 0; i < 26; i++) px(bg, (i * 61) % 157, 4 + ((i * 37) % 62), 1, 1, i % 4 ? "#24407E" : SKY); for (let i = 0; i < 46; i++) { px(bg, 66 - i * 0.9, 84 + i, i * 1.8, 1, "#0B1C44"); px(bg, 152 - i, 72 + i, i * 2, 1, "#0B1C44"); } for (let i = 0; i < 78; i++) ledge(bg, 116, 43 + i, i, 0.82, 0.74, 17); for (let i = 0; i < 25; i++) ledge(small, 46, i, i, 1.5, 1.45, 8);
    const hill = (g, u, k) => {   // the mountain with the climber k camps up
        g.drawImage(bg.canvas, 0, 0); for (let i = 1; i < 10; i++) { const [x, y] = WAY[i], on = k >= i - 0.02; px(g, x - 3, y - 3, 7, 5, "#040A1C"); px(g, x - 2, y - 2, 5, 3, on ? AMBER : "#8FB0E8"); px(g, x - 2, y - 2, 5, 1, on ? "#FFE3A6" : "#C6DAF8"); } px(g, 121, 30, 1, 14, "#fff");
        const i = min(9, floor(k)), f = k - i, a = WAY[i], b = WAY[i + 1], go = f > 0; hiker(g, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - (go ? abs(sin(k * PI * 3)) * 3 : 0), b[0] >= a[0] ? 1 : -1, floor(u * 9) * (go ? 1 : 0)); thin(g, "CAMP " + floor(k + 0.02) + " OF 10", 10, 101, c);
    };
    const art = (g, x, y, u) => { g.drawImage(small.canvas, x - 46, y - 4); const q = c01((u - 0.45) / 0.8), k = 1 - q; if (q >= 1) { pin(g, x + 4, y - 3, 4 + 9 * back((u - 1.25) / 0.3), u); sparks(g, x + 4, y - 10, u - 1.3, AMBER, 10, 20); } hiker(g, x - 2 - 30 * k, y - 2 + 20 * k - (q < 1 ? abs(sin(q * PI * 4)) * 3 : 0), 1, q < 1 ? floor(u * 9) : 0, u > 1.4); };
    return K.show(c, ["THE", "CLIMB"], art, (g, u, dt, n) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], base = 3 + S.slice(0, j).filter((x) => !x.how).length, ok = v - 1.1 - s.a.length * 0.2, up = s.how ? 0 : c01((ok - 0.2) / 0.6); hill(g, u, base + up); if (!s.how && up > 0) sparks(g, WAY[base + 1][0], WAY[base + 1][1] - 6, ok - 0.8, GREEN, 10, 14);
        big(g, s.q, 10, 11, 2, WHITE); const x = big(g, s.pre, 10, 32, 2, CLOUD) + 2, typed = floor((v - 0.8) / 0.2); if (typed < 0) { if (v % 0.5 < 0.32) px(g, x, 46, 10, 2, AMBER); } else big(g, s.a.slice(0, typed + 1), x, 32, 2, ok > 0 ? (s.how ? ROSE : MINT) : LEMON);
        if (ok > 0 && !s.how) big(g, "UP!", 10, 54, 2, MINT, 0, 2, (i) => (1 - back((ok - i * 0.06) / 0.3)) * 12); if (ok > 0 && s.how) { px(g, 8, 39, x + 9, 2, "#FF8A8A"); thin(g, "NOT YET", 10, 53, "#FF8A8A"); s.how.forEach((t, i) => { if (ok > 0.4 + i * 0.3) thin(g, t, 10, 63 + i * 9, PALE); }); if (ok > 1.1) big(g, s.pre + s.fix, 10, 82, 2, MINT); }
    }, LEN * 4, 2.8);
}

/* ---------- Signal Finder: work out where the signal is, and the drone goes where the answer says ---------- */
function signal(c) {
    const LEN = 4.4, S = ASKED.signal, Y = (n) => 60 - n * 2.4, p = pal(c), bg = page(W, H); clear(bg); px(bg, 0, 60, W, 60, "#04173C"); for (let y = 66; y < H; y += 9) for (let x = (y * 7) % 23; x < W; x += 23) px(bg, x, y, 5, 1, "#0B2A60"); for (let x = 0; x < W; x += 8) px(bg, x, 60 + (x % 16 ? 1 : 0), 8, 1, SKY);
    px(bg, 92, 12, 2, 97, LIGHT); for (let n = -20; n <= 20; n += 5) { px(bg, n % 10 ? 89 : 86, Y(n), n % 10 ? 5 : 8, 1, n ? LIGHT : AMBER); if (!(n % 10)) thin(bg, String(n), 83, Y(n) - 3, n ? LIGHT : AMBER, 1); }
    const drone = (g, x, y, u) => { x = round(x); y = round(y); px(g, x - 9, y - 4, 18, 8, AMBER); px(g, x - 8, y - 5, 16, 10, AMBER); px(g, x - 8, y - 5, 16, 1, "#FFE3A6"); px(g, x - 8, y + 4, 16, 1, "#9A6310"); px(g, x + 2, y - 2, 4, 4, "#0B2559"); px(g, x + 3, y - 2, 1, 1, "#fff"); px(g, x - 13, y - 4, 4, 8, "#D9982C"); const s = floor(u * 14) % 2; px(g, x - 7 + s * 2, y - 8, 12 - s * 4, 2, LIGHT); px(g, x - 1, y - 7, 2, 2, LIGHT); };
    const ping = (g, x, y, u) => { for (let i = 0; i < 3; i++) { const r = ((u * 16 + i * 8) % 24) + 3; soft(g, x, y, r, 2, r > 18 ? p.dim : p.lo); } px(g, x - 2, y - 2, 5, 5, "#fff"); px(g, x - 1, y - 1, 3, 3, c); };
    return K.show(c, ["SIGNAL", "FINDER"], (g, x, y, u) => { ping(g, x + 18, y + 4, u); drone(g, x - 34 + 26 * ease((u - 0.4) / 0.9), y + 4, u); }, (g, u, dt, n) => {
        const [q, from, to] = S[floor(u / LEN) % S.length], v = u % LEN, a = String(to), typed = floor((v - 0.9) / 0.24), sent = v - 1.35 - a.length * 0.24, k = ease(sent / 0.9), at = from + (to - from) * k; g.drawImage(bg.canvas, 0, 0);
        big(g, q, 10, 13, q.length > 5 ? 1 : 2, WHITE); const x = big(g, "=", 10, 33, 2, CLOUD) + 2; if (typed < 0) { if (v % 0.5 < 0.32) px(g, x, 47, 10, 2, AMBER); } else big(g, a.slice(0, typed + 1), x, 33, 2, sent > 0.9 ? MINT : LEMON);
        if (sent > 0.9) { for (let i = 96; i < 144; i += 4) px(g, i, Y(to), 2, 1, c); ping(g, 144, round(Y(to)), sent); sparks(g, 144, Y(to), sent - 0.9, "#fff", 10, 18); big(g, "FOUND", 10, 88, 1, MINT, 0, 2); big(g, "IT!", 10, 99, 1, MINT, 0, 2); } drone(g, 114, Y(at) + (k < 1 && k > 0 ? 0 : sin(u * 3)), u);
    }, LEN * 4, 4.6);
}

/* ---------- Spot the Slip: read down the work, find the line that goes wrong, fix it ---------- */
function slip(c) {
    const LEN = 5.4, S = ASKED.slip, Y = (i) => 34 + i * 24;
    const glass = (g, x, y, r) => { soft(g, x, y, r + 2, r + 2, "#000"); soft(g, x, y, r, 3, AMBER); for (let i = 0; i < 9; i++) px(g, x + r * 0.7 + i, y + r * 0.7 + i, 4, 3, i < 2 ? "#FFE3A6" : "#C98A22"); };
    return K.show(c, ["SPOT IT", "FIX IT"], (g, x, y, u) => { px(g, x - 26, y - 14, 38, 38, CREAM); for (let i = 0; i < 4; i++) px(g, x - 21, y - 8 + i * 8, [28, 20, 28, 14][i], 3, i === 1 && u > 1 ? "#E0457F" : "#8FA5C8"); const k = ease((u - 0.3) / 0.8); glass(g, round(x + 26 - 34 * k), round(y - 12 + 12 * k), 9); px(g, x - 21, y, 20, 3, u > 1.1 ? "#E0457F" : "#8FA5C8"); }, (g, u, dt, n) => {
        const s = S[floor(u / LEN) % S.length], v = u % LEN, on = min(s.bad, floor(max(0, v - 0.7) / 0.6)), hit = v - 0.9 - s.bad * 0.6, fix = hit - 1; clear(g, "#050B22"); px(g, 0, 26, W, 1, "#10224F"); px(g, 24, 0, 1, H, "#3A1F44");
        big(g, fix > 0.2 ? "FIXED!" : hit > 0 ? "A SLIP!" : "LINE " + (on + 1), 80, 9, fix > 0.2 || hit > 0 ? 2 : 1, fix > 0.2 ? MINT : hit > 0 ? ROSE : CLOUD, 0.5);
        s.l.forEach((t, i) => { const y = Y(i), bad = i === s.bad, box = i === on && v > 0.7; if (v < 0.12 * (i + 1)) return; if (box) { const k = bad && fix > 0 ? "#125C3A" : bad && hit > 0 ? "#6B1F3E" : "#1B3470"; px(g, 26, y - 3, 126, 20, k); } if (i < on || (fix > 0.2 && bad)) { px(g, 12, y + 7, 2, 2, GREEN); px(g, 14, y + 9, 2, 2, GREEN); px(g, 16, y + 6, 2, 3, GREEN); px(g, 18, y + 4, 2, 2, GREEN); } else if (bad && hit > 0) { for (let j = 0; j < 4; j++) { px(g, 12 + j * 2, y + 3 + j * 2, 2, 2, "#FF8A8A"); px(g, 18 - j * 2, y + 3 + j * 2, 2, 2, "#FF8A8A"); } } else thin(g, String(i + 1), 14, y + 4, DIM); if (i > s.bad && hit > 0) return; big(g, bad && fix > 0 ? s.fix : t, 32, y, 2, bad && fix > 0 ? MINT : bad && hit > 0 ? ROSE : WHITE, 0, 1); });
        if (hit > 0 && fix < 0.6) sparks(g, 80, Y(s.bad) + 6, hit, PINK, 12, 30); if (fix > 0) sparks(g, 80, Y(s.bad) + 6, fix, GREEN, 14, 36);
    }, LEN * 3, 4.4);
}
/* ---------- Crow's Nest (Dec 23): a right answer is jumps, and the jumps go up the ship ---------- */
function mast(c) {
    const LEN = 3.6, HOPS = 3, S = ASKED.mast, UP = 17, X = (i) => [116, 141, 122, 97][((i % 4) + 4) % 4], sky = [["#4A2B6B", 0], ["#A8456F", 34], ["#E8834F", 70]];
    const plank = (g, x, y) => { px(g, x - 12, y - 1, 24, 6, "#12060A"); px(g, x - 11, y, 22, 4, "#A8622F"); px(g, x - 11, y, 22, 1, "#FFD9A8"); px(g, x - 4, y + 1, 1, 3, "#6B3A1A"); px(g, x + 4, y + 1, 1, 3, "#6B3A1A"); };
    return K.show(c, ["TO THE", "NEST"], (g, x, y, u) => { const f = (u * 1.4) % 1, n = floor(u * 1.4) % 2; plank(g, x - 18, y + 8); plank(g, x + 18, y + 2); const a = n ? 18 : -18, b = -a, e = n ? 2 : 8, d = n ? 8 : 2; hiker(g, x + a + (b - a) * f, y + e + (d - e) * f - sin(f * PI) * 16, b > a ? 1 : -1, 0, true); }, (g, u, dt, n) => {
        const j = floor(u / LEN), v = u % LEN, s = S[j % S.length], ok = v - 1 - s.a.length * 0.2, go = c01((ok - 0.25) / 1.4) * HOPS, at = j * HOPS + go, i = floor(at), f = at - i, cam = at * UP;
        sky.forEach(([k, y0], z) => px(g, 0, y0, W, (sky[z + 1] ? sky[z + 1][1] : H) - y0, k)); px(g, 84, 0, W - 84, H, "#3B1B12"); for (let y = floor(cam % 12) - 12; y < H; y += 12) { px(g, 84, y, W - 84, 1, "#241008"); px(g, 84 + ((floor((cam - y) / 12) & 1) ? 22 : 52), y, 1, 12, "#241008"); } px(g, 82, 0, 2, H, "#C98A4B");
        for (let k = i - 3; k < i + 7; k++) { const y = round(86 - (k * UP - cam)); if (y > -6 && y < H + 6) plank(g, X(k), y); } const hop = f > 0 ? sin(f * PI) * 13 : 0; hiker(g, X(i) + (X(i + 1) - X(i)) * f, 86 - (at * UP - cam) - hop, X(i + 1) >= X(i) ? 1 : -1, 0, f > 0);
        px(g, 6, 6, 74, 52, "#0B1C44"); big(g, s.q, 10, 11, s.q.length > 6 ? 1 : 2, WHITE); const x = big(g, s.pre, 10, 34, 2, CLOUD) + 2, typed = floor((v - 0.7) / 0.2); if (typed < 0) { if (v % 0.5 < 0.32) px(g, x, 48, 10, 2, AMBER); } else big(g, s.a.slice(0, typed + 1), x, 34, 2, ok > 0 ? MINT : LEMON);
        if (ok > 0) { big(g, "+6", 10, 68, 2, LEMON, 0, 2); thin(g, "JUMPS", 11, 88, "#FFE3A6"); sparks(g, 30, 74, ok, AMBER, 10, 18); }
    }, LEN * 4, 2.6);
}
/* ---------- Cloudstead (Dec 23): a right answer is a crate, and the crate is blocks ---------- */
const HUT = []; { const s = "#EADBB6", r = "#5B82DA", w = "#A8622F", g = "#FFE08A"; for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) HUT.push([x, y, y < 2 && (x === 2) ? w : y === 2 && (x === 1 || x === 4) ? g : s]); for (let k = 0; k < 4; k++) for (let x = k - 1; x < 7 - k; x++) HUT.push([x, 4 + k, r]); }
function stead(c) {
    const LEN = 3.8, S = ASKED.stead, B = 7, X0 = 104, Y0 = 84, PER = HUT.length / S.length;
    const block = (g, x, y, k) => { px(g, x, y, B, B, k); px(g, x, y, B, 1, "#FFFFFF66"); px(g, x, y + B - 1, B, 1, "#00000055"); px(g, x + B - 1, y, 1, B, "#00000033"); }, isle = (g, x, y, w) => { px(g, x, y, w, 4, "#6CC05A"); px(g, x, y, w, 1, "#A6E88A"); for (let i = 0; i < 5; i++) px(g, x + 3 + i * 5, y + 4 + i * 3, w - 6 - i * 10, 3, i % 2 ? "#6B4F38" : "#8A6A4A"); };
    return K.show(c, ["BUILD", "IN THE SKY"], (g, x, y, u) => { isle(g, x - 28, y + 14, 56); const n = floor((u * 5) % 14); for (let i = 0; i < min(n, 9); i++) block(g, x - 11 + (i % 3) * B, y + 7 - floor(i / 3) * B, ["#EADBB6", "#5B82DA", "#FFE08A"][floor(i / 3)]); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], ok = v - 1 - s.a.length * 0.2, n = round((j + c01((ok - 0.5) / 1.5)) * PER);
        [["#2B57B8", 0], ["#4C86E0", 30], ["#8FC0F5", 62]].forEach(([k, y0], z) => px(g, 0, y0, W, [30, 32, H - 62][z], k)); for (const [x, y, w, q] of [[20, 70, 30, 5], [120, 14, 26, 8], [70, 96, 34, 4]]) { const X = floor((x + u * q) % (W + 40)) - 40; px(g, X, y, w, 5, "#FFFFFF99"); px(g, X + 6, y - 3, w - 14, 3, "#FFFFFF99"); }
        isle(g, X0 - 14, Y0 + B, 70); HUT.slice(0, n).forEach(([x, y, k], i) => block(g, X0 + x * B, Y0 - y * B - (i === n - 1 && ok > 0.5 && ok < 2 ? 3 : 0), k));
        px(g, 6, 6, 78, 52, "#0B1C44"); big(g, s.q, 10, 11, s.q.length > 6 ? 1 : 2, WHITE); const x = big(g, s.pre, 10, 34, 2, CLOUD) + 2, typed = floor((v - 0.7) / 0.2); if (typed < 0) { if (v % 0.5 < 0.32) px(g, x, 48, 10, 2, AMBER); } else big(g, s.a.slice(0, typed + 1), x, 34, 2, ok > 0 ? MINT : LEMON);
        if (ok > 0) { big(g, "+24", 10, 64, 2, LEMON, 0, 2); thin(g, "BLOCKS", 11, 84, "#FFFFFF"); sparks(g, 30, 70, ok, AMBER, 10, 18); }
    }, LEN * 4, 2.6);
}
/* ---------- Harbor Glass (Dec 23): a right answer repeats the drawing, and the fourth one lights the window ---------- */
/** One petal of the window, as dots: how far out, how far round, its color. */
const PETAL = []; for (let d = 6; d < 36; d += 0.8) { const half = 0.36 * sin(((d - 6) / 30) * PI); for (let a = -half; a <= half + 0.001; a += 0.8 / d) PETAL.push([d, a, abs(a) > half - 1.4 / d ? 0 : d < 16 ? 1 : d < 27 ? 2 : 3]); }
const petals = (g, x, y, n, spin, lit, k = 1) => { const C = lit ? ["#2B1420", "#FFF3B0", "#FF7FA0", "#7FE8FF"] : ["#0A1230", "#D9A23C", "#C23F63", "#2F8FC4"]; for (let i = 0; i < n; i++) { const t = spin + (i * 2 * PI) / n; for (const [d, a, c] of PETAL) px(g, round(x + cos(t + a) * d * k), round(y + sin(t + a) * d * k), 1, 1, C[c]); } };
const porthole = (g, x, y, r, lit) => { for (let i = -r - 4; i <= r + 4; i++) { const w = floor(Math.sqrt((r + 4.5) ** 2 - i * i)); px(g, x - w, y + i, w * 2 + 1, 1, "#12060A"); } for (const [q, k] of [[r + 3, "#B5752F"], [r + 1, "#E9B765"], [r - 1, "#12060A"], [r - 2, lit ? "#3F8BE8" : "#122C6E"]]) for (let i = -q; i <= q; i++) { const w = floor(Math.sqrt((q + 0.5) ** 2 - i * i)); px(g, x - w, y + i, w * 2 + 1, 1, k); } };
function glass(c) {
    const LEN = 3.6, S = ASKED.glass, N = [1, 2, 3, 6, 6], wall = page(W, H); clear(wall, "#0D1A40"); for (let y = 0, j = 0; y < H; y += 10, j++) for (let x = -(j % 2) * 9; x < W; x += 18) { px(wall, x + 1, y + 1, 16, 8, (x * 3 + j) % 5 ? "#15275A" : "#1B3170"); px(wall, x + 1, y + 1, 16, 1, "#23407F"); }
    return K.show(c, ["DRAW IT", "LIGHT IT"], (g, x, y, u) => { const n = [1, 2, 3, 6][min(3, floor(u * 1.6))]; petals(g, x, y + 4, n, -PI / 2, u > 1.9, 0.62); if (u > 1.9) sparks(g, x, y + 4, u - 1.9, AMBER, 12, 26); }, (g, u, dt, n) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], ok = v - 1 - s.a.length * 0.2, was = N[j], now = N[j + 1], last = j === 3, k = c01((ok - 0.2) / 0.8), lit = last && ok > 0.5; g.drawImage(wall.canvas, 0, 0);
        const X0 = 114, Y0 = 60; if (lit) for (let i = 0; i < 3; i++) soft(g, X0, Y0, 50 + ((u * 12 + i * 9) % 27), 2, "#2F62B8"); porthole(g, X0, Y0, 40, lit); if (ok > 0.2 && k < 1) for (let i = 0; i < now; i++) petals(g, X0, Y0, 1, -PI / 2 + ((i * 2 * PI) / now) * ease(k), lit); else petals(g, X0, Y0, ok > 0 ? now : was, -PI / 2, lit);
        px(g, 4, 8, 62, 50, "#0B1C44"); big(g, s.q, 8, 13, s.q.length > 5 ? 1 : 2, WHITE); const x = big(g, s.pre, 8, 34, 2, CLOUD) + 2, typed = floor((v - 0.7) / 0.2); if (typed < 0) { if (v % 0.5 < 0.32) px(g, x, 48, 10, 2, AMBER); } else big(g, s.a.slice(0, typed + 1), x, 34, 2, ok > 0 ? MINT : LEMON);
        if (ok > 0) { big(g, last ? "LIT!" : "*" + now, 10, 70, 2, LEMON, 0, 2); if (last) sparks(g, X0, Y0, ok - 0.5, AMBER, 16, 44); }
    }, LEN * 4, 2.6);
}
/* ---------- Lighthouse Defense (Dec 23): a balloon floats in, each hit brings its number down, and at zero it pops ---------- */
function cove(c) {
    const LEN = 3.2, S = ASKED.cove, fish = (g, x, y, k) => { px(g, x - 9, y - 13, 18, 20, "#12060A"); px(g, x - 11, y - 10, 22, 14, "#12060A"); px(g, x - 8, y - 12, 16, 18, k); px(g, x - 10, y - 9, 20, 12, k); px(g, x - 6, y - 10, 4, 4, "#FFFFFF"); px(g, x - 1, y + 7, 2, 3, k); px(g, x, y + 10, 1, 5, "#DCEBFF"); }, tower = (g, x, y) => { px(g, x - 9, y, 18, 6, "#6E4522"); px(g, x - 7, y - 5, 12, 6, "#F0573E"); px(g, x + 3, y - 7, 9, 4, "#39435A"); }, light = (g, x, y, on) => { for (let i = 0; i < 4; i++) px(g, x - 5 - i, y + i * 8, 10 + i * 2, 8, i % 2 ? "#FFF4DF" : "#F0573E"); px(g, x - 5, y - 8, 10, 8, on ? "#FFE98A" : "#8C93A8"); px(g, x - 7, y - 11, 14, 3, "#173F9A"); };
    return K.show(c, ["LIGHTHOUSE", "DEFENSE"], (g, x, y, u) => { px(g, x - 30, y + 14, 60, 5, "#2C9FD0"); const n = 3 - floor((u * 1.6) % 4), X = x - 20 + ((u * 14) % 40); if (n > 0) { fish(g, X, y + 6, "#1FA64A"); big(g, String(n), X - 4, y - 24, 2, WHITE); } else sparks(g, x, y + 4, (u * 1.6) % 1, AMBER, 12, 20); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], ok = v - 1.1, home = s.a === "0", cold = j === 3, from = s.q.match(/^-?\d+/)[0], X = 74 + ((v + (j % 3) * LEN) / (LEN * 3)) * 62;
        px(g, 0, 0, W, H, "#62A94A"); px(g, 0, 60, W, 34, "#EFD6A2"); px(g, 0, 64, W, 26, "#2C9FD0"); for (let i = 0; i < 7; i++) px(g, floor((i * 27 + u * 9) % (W + 10)) - 6, 69 + (i % 3) * 7, 7, 1, "#A9E6F2"); tower(g, 104, 48); light(g, W - 13, 28, true);
        if (!(home && ok > 0.7)) { fish(g, X, 76, cold ? "#D3222A" : "#1FA64A"); big(g, ok > 0 ? s.a : from, X - (ok > 0 ? 1 : from.length) * 4, 71, 1, WHITE, 0, 1); } else sparks(g, X, 74, ok - 0.7, AMBER, 14, 26); if (ok > -0.35 && ok < 0) { const f = (ok + 0.35) / 0.35; px(g, round(110 + (X - 110) * f), round(42 + 32 * f), 4, 4, "#FFE98A"); }
        px(g, 6, 6, 78, 46, "#0B1C44"); big(g, s.q, 10, 11, 2, WHITE); if (ok > -0.1) big(g, s.pre + s.a, 10, 31, 2, home ? LEMON : MINT);
    }, LEN * 4, 2.4);
}
/* ---------- Shot Range (Dec 24): the ball goes exactly as far as the number, and the number is the long side ---------- */
function hoop(c) {
    const LEN = 3.4, S = ASKED.hoop, ring = (g, x, y) => { px(g, x + 6, y - 20, 3, 24, CREAM); px(g, x - 8, y, 14, 2, "#FF6B3E"); for (let i = 0; i < 4; i++) px(g, x - 7 + i * 4, y + 2, 1, 7, "#DCEBFF"); }, ball = (g, x, y) => { px(g, x - 3, y - 4, 7, 9, "#D9702A"); px(g, x - 4, y - 3, 9, 7, "#D9702A"); px(g, x, y - 4, 1, 9, "#3A1A0A"); px(g, x - 4, y, 9, 1, "#3A1A0A"); };
    return K.show(c, ["SHOT", "RANGE"], (g, x, y, u) => { const k = (u * 0.8) % 1; ring(g, x + 22, y - 4); ball(g, x - 30 + 50 * k, y + 14 - 16 * k - sin(k * PI) * 26); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], X0 = 26, X1 = 122, Y0 = 98, Y1 = 40, ok = v - 1.7, k = c01((v - 1.05) / 0.65);
        px(g, 0, 0, W, H, "#0B1C44"); px(g, 0, 90, W, 30, "#2F6CA8"); for (let x = 10; x < W; x += 16) px(g, x, 90, 1, 30, "#5B93C7"); for (let x = X0; x <= X1; x += 5) px(g, x, Y0, 3, 2, SKY); for (let y = Y1; y < Y0; y += 5) px(g, X1, y, 2, 3, SKY); for (let i = 0; i <= 24; i++) px(g, X0 + ((X1 - X0) * i) / 24, Y0 + ((Y1 - Y0) * i) / 24, 2, 2, v > 0.9 ? AMBER : "#5C7CC0");
        big(g, String(s.a), (X0 + X1) / 2, Y0 + 6, 1, CLOUD, 0.5); big(g, String(s.b), X1 + 8, 64, 1, CLOUD); ring(g, X1 + 2, Y1 - 6); px(g, X0 - 5, Y0 - 16, 7, 7, "#C98D62"); px(g, X0 - 6, Y0 - 9, 9, 8, AMBER); px(g, X0 - 5, Y0 - 1, 3, 4, LIGHT); px(g, X0, Y0 - 1, 3, 4, LIGHT);
        const t = String(s.c); if (v < 0.75) { big(g, "?", 40, 44, 2, LEMON, 0.5); } else big(g, t, 40, 44, 2, ok > 0 ? MINT : LEMON, 0.5); if (k < 1) ball(g, X0 + 4 + (X1 - X0 - 4) * k, Y0 - 14 + (Y1 - 12 - Y0 + 14) * k - sin(k * PI) * 34); else { ball(g, X1 + 1, Y1 - 8 + min(40, ok * 90)); sparks(g, X1, Y1 - 6, ok, AMBER, 12, 24); } if (ok > 0.15) big(g, "SWISH!", 8, 12, 1, MINT, 0, 2);
    }, LEN * 4, 2.4);
}
/* ---------- Harbor Hoops (Dec 26): a right answer is your ball, and it goes up and in ---------- */
function hoops(c) {
    const LEN = 3.2, S = ASKED.hoops, rim = (g, x, y) => { px(g, x - 14, y - 22, 28, 18, CREAM); px(g, x - 12, y - 20, 24, 14, "#24468C"); px(g, x - 5, y - 13, 10, 7, CREAM); px(g, x - 4, y - 12, 8, 6, "#24468C"); px(g, x - 8, y, 16, 2, "#FF6B3E"); for (let i = 0; i < 4; i++) px(g, x - 7 + i * 4, y + 2, 1, 8, "#DCEBFF"); }, ball = (g, x, y, hot) => { if (hot) for (let i = 1; i < 5; i++) px(g, x - 2, y + i * 4, 5 - i, 4, i % 2 ? "#FF9A3C" : "#FFD23F"); px(g, x - 3, y - 4, 7, 9, "#D9702A"); px(g, x - 4, y - 3, 9, 7, "#D9702A"); px(g, x, y - 4, 1, 9, "#3A1A0A"); px(g, x - 4, y, 9, 1, "#3A1A0A"); }, kid = (g, x, y, k, up) => { px(g, x - 3, y - 22, 7, 7, "#C98D62"); px(g, x - 4, y - 24, 9, 3, "#3A1A0A"); px(g, x - 4, y - 15, 9, 9, k); px(g, x - 4, y - 6, 3, 7, "#C98D62"); px(g, x + 2, y - 6, 3, 7, "#C98D62"); if (up) { px(g, x + 4, y - 26, 3, 12, "#C98D62"); px(g, x - 6, y - 24, 3, 10, "#C98D62"); } else { px(g, x + 5, y - 14, 3, 8, "#C98D62"); px(g, x - 7, y - 14, 3, 8, "#C98D62"); } };
    return K.show(c, ["HARBOR", "HOOPS"], (g, x, y, u) => { const k = (u * 0.8) % 1; rim(g, x + 26, y - 2); kid(g, x - 26, y + 18, c, true); ball(g, x - 20 + 46 * k, y - 12 + 8 * k - sin(k * PI) * 22, true); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], ok = v - 1.05, k = c01(ok / 0.8), hot = j >= 2, jump = ok > -0.15 ? sin(c01((ok + 0.15) / 0.5) * PI) * 8 : 0, X = 34, R = 128, Y = 98;
        px(g, 0, 0, W, H, "#0B1C44"); for (let r = 0; r < 3; r++) for (let x = r % 2 ? 4 : 0; x < W; x += 8) px(g, x, 40 + r * 9 - (ok > 0.8 && (x + r) % 3 === 0 ? 3 : 0), 5, 6, ["#24468C", "#8E2C3C", "#2C3F77"][(x + r) % 3]); px(g, 0, 70, W, 50, "#D9A25E"); px(g, 92, 84, 68, 18, "#B3263A"); for (let y = 76; y < H; y += 9) px(g, 0, y, W, 1, "#C68F4E"); px(g, R + 13, 40, 3, 50, "#5C7CC0"); rim(g, R, 52);
        kid(g, 72 + (ok > 0 ? 5 : 0), Y - 2, "#1D4FB8", ok > 0); kid(g, X, Y - jump, c, ok > -0.3); if (ok < 0) ball(g, X + 9, ok > -0.3 ? Y - 28 - jump : Y - 8 + abs(sin(v * 9)) * 8, hot); else if (k < 1) ball(g, X + 7 + (R - X - 7) * k, Y - 30 + (50 - Y + 30) * k - sin(k * PI) * 34, hot); else { ball(g, R, 52 + min(44, (ok - 0.8) * 90), hot); sparks(g, R, 54, ok - 0.8, hot ? "#FF9A3C" : AMBER, 14, 26); }
        px(g, 6, 5, 92, 32, "#071536"); big(g, s.q, 10, 9, s.q.length > 7 ? 1 : 2, WHITE); if (ok > -0.4) big(g, s.pre + s.a, 10, 25, 1, MINT); if (hot && ok > 0.85) big(g, "ON FIRE", 104, 12, 1, flat("#FF9A3C"), 0, 2);
    }, LEN * 4, 2.4);
}
/* ---------- Harbor Kickoff (Dec 26): a right answer is your ball, and it ends up in the net ---------- */
function kick(c) {
    const LEN = 3.2, S = ASKED.kick, goal = (g, x, y) => { for (let i = 4; i < 24; i += 5) px(g, x + i, y, 1, 34, "#5C7CC0"); for (let j = 6; j < 34; j += 6) px(g, x, y + j, 26, 1, "#5C7CC0"); px(g, x, y, 2, 34, "#FFFFFF"); px(g, x + 24, y, 2, 34, "#FFFFFF"); px(g, x, y, 26, 2, "#FFFFFF"); }, ball = (g, x, y) => { px(g, x - 2, y - 3, 5, 7, "#FFFFFF"); px(g, x - 3, y - 2, 7, 5, "#FFFFFF"); px(g, x - 1, y - 1, 3, 3, "#0B1C44"); }, man = (g, x, y, k, kicking) => { x = round(x); y = round(y); px(g, x - 3, y - 22, 7, 7, "#C98D62"); px(g, x - 4, y - 24, 9, 3, "#3A2416"); px(g, x - 4, y - 15, 9, 9, k); px(g, x - 4, y - 6, 3, 7, "#C98D62"); if (kicking) px(g, x + 3, y - 6, 8, 3, "#C98D62"); else px(g, x + 2, y - 6, 3, 7, "#C98D62"); px(g, x - 7, y - 14, 3, 7, "#C98D62"); px(g, x + 5, y - 14, 3, 7, "#C98D62"); };
    return K.show(c, ["HARBOR", "KICKOFF"], (g, x, y, u) => { const k = (u * 0.8) % 1; goal(g, x + 14, y - 18); man(g, x - 30, y + 16, c, k < 0.2); ball(g, x - 20 + 52 * k, y + 13 - sin(k * PI) * 22); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], ok = v - 1.05, k = c01(ok / 0.75), X = 34, Y = 102;
        px(g, 0, 0, W, H, "#0B1C44"); for (let r = 0; r < 3; r++) for (let x = r % 2 ? 4 : 0; x < W; x += 8) px(g, x, 40 + r * 9 - (ok > 0.75 && (x + r) % 3 === 0 ? 3 : 0), 5, 6, ["#24468C", "#8E2C3C", "#2C3F77"][(x + r) % 3]); for (let i = 0; i < 10; i++) px(g, i * 16, 70, 16, 50, i % 2 ? "#3F8A46" : "#357A3D"); goal(g, 122, 64);
        man(g, 118, Y - (k >= 1 ? 0 : 2) + (ok > 0.3 ? 4 : 0), "#FFD23F"); man(g, X + (ok > -0.3 ? 4 : 0), Y, c, ok > -0.1 && ok < 0.35); if (ok < 0) ball(g, X + 12, Y - 2); else if (k < 1) ball(g, X + 14 + (138 - X - 14) * k, Y - 2 - (Y - 76) * k - sin(k * PI) * 16); else { ball(g, 138, min(95, 76 + (ok - 0.75) * 50)); sparks(g, 138, 76, ok - 0.75, AMBER, 14, 26); }
        px(g, 6, 5, 92, 32, "#071536"); big(g, s.q, 10, 9, s.q.length > 7 ? 1 : 2, WHITE); if (ok > -0.4) big(g, s.pre + s.a, 10, 25, 1, MINT); if (ok > 0.8) big(g, "GOAL!", 104, 12, 1, MINT, 0, 2);
    }, LEN * 4, 2.4);
}
/* ---------- Paint Pier (Dec 27): frozen until the answer, then back in and the paint flies ---------- */
function paint(c) {
    const LEN = 3.2, S = ASKED.paint, man = (g, x, y, k, face) => { x = round(x); y = round(y); px(g, x - 5, y - 20, 11, 17, k); px(g, x - 3, y - 23, 7, 4, k); px(g, x - (face < 0 ? 5 : 0), y - 17, 6, 5, "#FFF1DC"); px(g, x - (face < 0 ? 4 : -1), y - 16, 4, 2, "#152347"); px(g, x - 4, y - 3, 3, 3, "#152347"); px(g, x + 2, y - 3, 3, 3, "#152347"); px(g, x + (face < 0 ? -12 : 6), y - 9, 7, 3, "#24345E"); px(g, x + (face < 0 ? -9 : 7), y - 12, 3, 3, AMBER); }, blot = (g, x, y, k) => { px(g, x - 3, y - 2, 7, 5, k); px(g, x - 2, y - 3, 5, 7, k); px(g, x + 5, y - 4, 2, 2, k); px(g, x - 7, y + 3, 2, 2, k); };
    return K.show(c, ["PAINT", "PIER"], (g, x, y, u) => { const k = (u * 1.4) % 1; man(g, x - 28, y + 16, c, 1); man(g, x + 28, y + 16, "#14C2A8", -1); px(g, x - 18 + 38 * k, y + 6 - sin(k * PI) * 5, 3, 3, c); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], ok = v - 1.1, k = c01((ok - 0.25) / 0.45), Y = 104;
        px(g, 0, 0, W, H, "#0B1C44"); for (let i = 0; i < 10; i++) px(g, i * 16, 96, 16, 24, i % 2 ? "#C68F58" : "#B9834F"); px(g, 68, 76, 16, 30, "#8B5CF6"); px(g, 68, 86, 16, 4, "#E9DDFF"); for (let i = 0; i < j; i++) blot(g, 96 + i * 17, 44 + (i % 2) * 14, i % 2 ? "#E8489B" : "#F7C531");
        man(g, 38, Y - (ok > 0 && ok < 0.3 ? 4 : 0), c, 1); man(g, 130, Y, "#14C2A8", -1);
        if (ok < 0) { px(g, 29, Y - 27, 19, 1, "#BFEFFF"); px(g, 29, Y - 27, 1, 28, "#BFEFFF"); px(g, 47, Y - 27, 1, 28, "#BFEFFF"); px(g, 29, Y, 19, 1, "#BFEFFF"); }
        else if (ok > 0.25 && k < 1) px(g, 50 + 76 * k, Y - 10 - sin(k * PI) * 9, 4, 4, c); else if (k >= 1) { blot(g, 130, Y - 12, c); sparks(g, 130, Y - 12, ok - 0.7, c, 14, 24); }
        px(g, 6, 5, 92, 32, "#071536"); big(g, s.q, 10, 9, s.q.length > 7 ? 1 : 2, WHITE); if (ok > -0.4) big(g, s.pre + s.a, 10, 25, 1, MINT); if (ok > 0.85) big(g, "SPLAT!", 104, 12, 1, MINT, 0, 2);
    }, LEN * 4, 2.4);
}
/* ---------- Harbor Gridiron (Dec 27): a right answer is a long pass, caught in the end zone ---------- */
function snap(c) {
    const LEN = 3.2, S = ASKED.snap, ball = (g, x, y) => { px(g, x - 3, y - 1, 7, 3, "#B5652D"); px(g, x - 2, y - 2, 5, 5, "#B5652D"); px(g, x - 1, y, 3, 1, "#FFFFFF"); }, man = (g, x, y, k, hat, up) => { x = round(x); y = round(y); px(g, x - 4, y - 24, 9, 8, hat); px(g, x + 1, y - 21, 4, 4, "#C98D62"); px(g, x + 4, y - 19, 3, 1, "#DCEBFF"); px(g, x - 5, y - 15, 11, 9, k); px(g, x - 4, y - 6, 4, 7, "#F4F0E4"); px(g, x + 2, y - 6, 4, 7, "#F4F0E4"); if (up) { px(g, x - 7, y - 25, 3, 11, "#C98D62"); px(g, x + 6, y - 25, 3, 11, "#C98D62"); } else { px(g, x - 8, y - 14, 3, 7, "#C98D62"); px(g, x + 6, y - 14, 3, 7, "#C98D62"); } }, post = (g, x, y) => { px(g, x - 1, y, 3, 14, AMBER); px(g, x - 12, y, 25, 2, AMBER); px(g, x - 12, y - 20, 2, 20, AMBER); px(g, x + 11, y - 20, 2, 20, AMBER); };
    return K.show(c, ["HARBOR", "GRIDIRON"], (g, x, y, u) => { const k = (u * 0.8) % 1; post(g, x + 26, y + 2); man(g, x - 30, y + 16, c, CREAM, k < 0.2); ball(g, x - 20 + 46 * k, y - 2 - sin(k * PI) * 18); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], ok = v - 1.05, k = c01(ok / 0.8), X = 28, Y = 104, run = c01((v - 0.5) / 1.35), Z = 62 + 66 * run;
        px(g, 0, 0, W, H, "#0B1C44"); for (let r = 0; r < 3; r++) for (let x = r % 2 ? 4 : 0; x < W; x += 8) px(g, x, 40 + r * 9 - (ok > 0.8 && (x + r) % 3 === 0 ? 3 : 0), 5, 6, ["#24468C", "#8E2C3C", "#2C3F77"][(x + r) % 3]); for (let i = 0; i < 10; i++) { px(g, i * 16, 70, 16, 50, i % 2 ? "#3F8A46" : "#357A3D"); px(g, i * 16, 70, 1, 50, "#CFE3CF"); } px(g, 116, 70, 44, 50, "#1D4FB8"); px(g, 115, 70, 2, 50, "#FFFFFF"); post(g, 144, 66);
        man(g, Z - 18 + (ok > 0.5 ? -6 * c01((ok - 0.5) / 0.4) : 0), Y - 8 + (k >= 1 ? 0 : abs(sin(v * 12)) * 2), "#E8503A", "#E8503A"); man(g, Z, Y - (k >= 1 ? 2 : abs(sin(v * 12)) * 2), c, CREAM, ok > 0.55); man(g, X + (ok > -0.3 ? 3 : 0), Y, c, CREAM, ok > -0.5 && ok < 0.1);
        if (ok < 0) ball(g, X + (ok > -0.5 ? -7 : 11), Y - (ok > -0.5 ? 27 : 9)); else if (k < 1) ball(g, X + 6 + (Z - X - 4) * k, Y - 27 - sin(k * PI) * 26); else { ball(g, Z + 2, Y - 28); sparks(g, Z, Y - 30, ok - 0.8, AMBER, 14, 26); }
        px(g, 6, 5, 92, 32, "#071536"); big(g, s.q, 10, 9, s.q.length > 7 ? 1 : 2, WHITE); if (ok > -0.4) big(g, s.pre + s.a, 10, 25, 1, MINT); if (ok > 0.85) big(g, "SCORE!", 104, 12, 1, MINT, 0, 2);
    }, LEN * 4, 2.4);
}
/* ---------- Set the Play (Dec 24): do the move to the spot, and send the runner there ---------- */
function field(c) {
    const LEN = 3.4, S = ASKED.field, OX = 104, OY = 64, Q = 12, at = ([x, y]) => [OX + x * Q, OY - y * Q], runner = (g, [x, y], k, up) => { px(g, x - 3, y - 9 - up, 6, 5, "#C98D62"); px(g, x - 4, y - 5 - up, 8, 6, k); px(g, x - 3, y + 1 - up, 2, 3, "#fff"); px(g, x + 1, y + 1 - up, 2, 3, "#fff"); };
    return K.show(c, ["SET THE", "PLAY"], (g, x, y, u) => { const k = c01(((u * 0.7) % 1) * 1.6); px(g, x - 34, y + 13, 68, 3, "#3F8A46"); px(g, x, y - 12, 1, 26, "#DCEBFF"); runner(g, [x - 22, y + 8], AMBER, 0); runner(g, [x - 22 + 44 * k, y + 8], "#7FAEDD", abs(sin(k * 14)) * 3); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], k = c01((v - 1.1) / 0.8), ok = v - 1.9, a = at(s.p), b = at(s.t); px(g, 0, 0, W, H, "#0B1C44"); for (let i = 0; i < 8; i++) px(g, OX - 48 + i * Q, OY - 48, Q, 96, i % 2 ? "#3F8A46" : "#357A3D"); for (let i = -4; i <= 4; i++) { px(g, OX + i * Q, OY - 48, 1, 97, i ? "#5AA25F" : "#FFE3A3"); px(g, OX - 48, OY + i * Q, 97, 1, i ? "#5AA25F" : "#FFE3A3"); }
        s.q.forEach((t, i) => big(g, t, 3, 14 + i * 14, 1, i ? LEMON : WHITE, 0, 1)); px(g, a[0] - 2, a[1] - 2, 5, 5, AMBER); if (ok > 0) { for (let i = 1; i < 8; i++) px(g, a[0] + ((b[0] - a[0]) * i) / 8, a[1] + ((b[1] - a[1]) * i) / 8, 2, 2, "#fff"); px(g, b[0] - 3, b[1] - 3, 7, 7, SKY); sparks(g, b[0], b[1], ok, AMBER, 12, 20); }
        runner(g, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], AMBER, k > 0 && k < 1 ? abs(sin(k * 16)) * 3 : 0); big(g, "(" + s.p + ")", 3, 62, 1, CLOUD, 0, 1); if (ok > 0) { big(g, "(" + s.t + ")", 3, 78, 1, MINT, 0, 1); if (ok > 0.2) big(g, "GOAL!", 3, 100, 1, MINT, 0, 1); }
    }, LEN * 4, 2.4);
}
/* ---------- Pace Light (Dec 24): two places on the lane, the rule they make, and lights that run by it ---------- */
function pace(c) {
    const LEN = 3.6, S = ASKED.pace, X = (m) => 12 + m * 4.6, man = (g, x, y, k) => { px(g, x - 3, y - 9, 6, 5, "#C98D62"); px(g, x - 4, y - 4, 8, 6, AMBER); px(g, x - 4 + (k ? 1 : 0), y + 2, 3, 4, LIGHT); px(g, x + 1 - (k ? 1 : 0), y + 2, 3, 4, LIGHT); };
    return K.show(c, ["PACE", "LIGHT"], (g, x, y, u) => { const k = (u * 0.6) % 1; px(g, x - 36, y + 12, 72, 2, "#fff"); for (let i = 0; i < 9; i++) px(g, x - 34 + i * 8, y + 7, 4, 3, i / 9 < k ? MINT_ : "#5B2A22"); man(g, x - 34 + 68 * k, y - 2, floor(u * 9) % 2); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], go = c01((v - 1.5) / 1.5), at = s.b + (24 - s.b) * go; px(g, 0, 0, W, H, "#0B1C44"); px(g, 0, 78, W, 34, "#A84E3C"); for (const y of [78, 95, 111]) px(g, 0, y, W, 1, "#F0D8CF"); for (let m = 0; m <= 28; m += 5) px(g, X(m), 78, 1, 34, "#E7A92F");
        s.p.forEach(([a, b], i) => { if (v > 0.15 + i * 0.35) { px(g, X(b) - 1, 82, 3, 26, PALE); big(g, a + "S", X(b), 68, 1, CLOUD, 0.5, 1); } }); big(g, s.p.map((q) => "(" + q + ")").join(" "), 80, 12, 1, WHITE, 0.5, 1); big(g, "Y=" + (v > 0.8 ? s.m : "?") + "X+" + (v > 1.1 ? s.b : "?"), 80, 30, 2, go > 0 ? MINT : LEMON, 0.5);
        for (let m = 1; m <= 28; m++) px(g, X(m) - 1, 89, 3, 3, go > 0 && m <= at ? MINT_ : "#5B2A22"); man(g, X(at) + 2, 102, go > 0 && go < 1 && floor(u * 10) % 2); if (go >= 1) sparks(g, X(24), 90, v - 3, AMBER, 12, 22);
    }, LEN * 4, 2.6);
}
/* ---------- Paint the Key (Dec 24): the rectangle, half the circle, and just enough paint ---------- */
function key(c) {
    const LEN = 3.6, S = ASKED.key, shape = (g, x, y, w, l, k, col) => { const r = w / 2, all = l + r, n = round(all * k); for (let i = 0; i < n; i++) { const up = i - l, h = up < 0 ? r : Math.sqrt(max(0, r * r - up * up)); px(g, x - h, y - i, h * 2, 1, col); } }, rim = (g, x, y, w, l) => { const r = w / 2; for (let i = 0; i < l; i++) { px(g, x - r - 1, y - i, 1, 1, CREAM); px(g, x + r, y - i, 1, 1, CREAM); } for (let i = 0; i <= 40; i++) { const a = (i / 40) * PI; px(g, x + cos(a) * r - 0.5, y - l - sin(a) * r, 1, 1, CREAM); } px(g, x - r, y - l, w, 1, "#9BD6FF"); px(g, x - r, y, w, 1, CREAM); };
    return K.show(c, ["PAINT", "THE KEY"], (g, x, y, u) => { const k = c01(((u * 0.5) % 1) * 1.3); shape(g, x, y + 16, 26, 20, k, AMBER); rim(g, x, y + 16, 26, 20); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], q = min(7, 74 / (s.l + s.r)), w = s.w * q, l = s.l * q, k = c01((v - 1.7) / 1.2); px(g, 0, 0, W, H, "#2F6CA8"); for (let x = 6; x < 70; x += 10) px(g, x, 0, 1, H, "#4C86BE"); px(g, 76, 0, W, H, "#0B1C44"); shape(g, 38, 104, w, l, k, AMBER); rim(g, 38, 104, w, l);
        big(g, s.w + "*" + s.l, 82, 12, 1, CLOUD, 0, 1); if (v > 0.3) big(g, "=" + s.box, 82, 24, 1, WHITE, 0, 1); if (v > 0.6) big(g, "1/2 CIRCLE", 82, 42, 1, CLOUD, 0, 1); if (v > 0.9) big(g, "=" + s.half, 82, 54, 1, WHITE, 0, 1); if (v > 1.3) big(g, s.a, 82, 76, 1, k >= 1 ? MINT : LEMON, 0, 2); if (k >= 1) { sparks(g, 38, 104 - l, v - 2.9, AMBER, 12, 24); big(g, "SPOT ON", 82, 98, 1, MINT, 0, 1); }
    }, LEN * 4, 2.6);
}
/* ---------- Thread the Serve (Dec 24): put x in the rule, set the hoop there, and the serve goes through it ---------- */
function serve(c) {
    const LEN = 3.6, S = ASKED.serve, X = (m) => 12 + m * 8.6, Y = (m) => 106 - m * 14, ball = (g, x, y) => { px(g, x - 2, y - 3, 5, 7, "#FFF9EC"); px(g, x - 3, y - 2, 7, 5, "#FFF9EC"); px(g, x - 1, y - 3, 1, 7, STEP_); px(g, x - 3, y, 7, 1, STEP_); }, ring = (g, x, y, k) => { px(g, x - 1, y + 8, 2, max(0, 106 - y - 8), "#3E63B8"); px(g, x - 2, y - 8, 4, 2, k); px(g, x - 2, y + 6, 4, 2, k); px(g, x - 3, y - 6, 2, 12, k); px(g, x + 1, y - 6, 2, 12, k); };
    return K.show(c, ["THREAD", "THE SERVE"], (g, x, y, u) => { const k = (u * 0.7) % 1; px(g, x - 36, y + 14, 72, 3, "#E9CB8E"); px(g, x - 1, y - 2, 2, 16, "#DCEBFF"); ring(g, x + 20, y - 6, AMBER); px(g, x + 18, y + 17, 6, 90, "#000000"); ball(g, x - 32 + 66 * k, y + 8 - sin(k * PI) * 18 - k * 6); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], at = (x) => s.k[0] * x * x + s.k[1] * x + s.k[2], up = c01((v - 1.1) / 0.5), go = c01((v - 1.7) / 1.1), end = min(14, s.x + 5), bx = go * end, by = at(bx), past = bx >= s.x && go > 0;
        px(g, 0, 0, W, H, "#0B1C44"); px(g, 0, 101, W, 5, "#2C9FD0"); px(g, 0, 106, W, 14, "#E9CB8E"); for (let m = 0; m <= 16; m += 2) px(g, X(m), 108, 1, m % 4 ? 2 : 4, "#8A6A3A"); px(g, X(8), 75, 2, 31, "#DCEBFF"); px(g, X(8) - 1, 73, 4, 3, "#3E63B8");
        big(g, s.q, 80, 5, 1, WHITE, 0.5, 1); if (v > 0.35) big(g, "X=" + s.x, 24, 20, 1, CLOUD, 0, 1); if (v > 0.8) big(g, "H=" + s.h, 84, 20, 1, past ? MINT : LEMON, 0, 1);
        for (let x = 0; x <= bx; x += 0.45) px(g, X(x), Y(at(x)), 2, 1, "#FF8A4B"); const hy = Y(0.55 + (+s.h - 0.55) * back(up)); ring(g, X(s.x), hy, past ? MINT_ : AMBER); px(g, X(0) - 7, 91, 6, 5, "#C98D62"); px(g, X(0) - 8, 96, 8, 6, AMBER); px(g, X(0) - 7, 102, 3, 4, LIGHT); px(g, X(0) - 3, 102, 3, 4, LIGHT); ball(g, X(bx), Y(by)); if (past) sparks(g, X(s.x), Y(+s.h), v - 1.7 - (1.1 * s.x) / end, AMBER, 12, 20);
    }, LEN * 4, 2.75);
}
/* ---------- Stripe Pass (Dec 24): two parallel stripes, one angle given, and the pass that leaves at the other one ---------- */
function stripe(c) {
    const LEN = 3.6, S = ASKED.stripe, Y = [94, 44], wedge = (g, x, y, a0, a1, r, k) => { for (let i = -r; i <= r; i++) for (let j = 0; j <= r; j++) { const d = Math.atan2(j, i) * 180 / PI; if (i * i + j * j <= r * r && d >= a0 && d <= a1) px(g, x + i, y - j, 1, 1, k); } }, deg = (g, x, y, k) => { px(g, x + 1, y, 1, 1, k); px(g, x + 1, y + 2, 1, 1, k); px(g, x, y + 1, 1, 1, k); px(g, x + 2, y + 1, 1, 1, k); }, end = (t) => 7 + [...t].reduce((a, ch) => a + (ch === "1" ? 10 : 14), 0), ball = (g, x, y) => { px(g, x - 2, y - 3, 5, 7, "#FFFFFF"); px(g, x - 3, y - 2, 7, 5, "#FFFFFF"); px(g, x - 1, y - 1, 3, 3, "#0B1C44"); };
    return K.show(c, ["STRIPE", "PASS"], (g, x, y, u) => { const k = (u * 0.7) % 1; for (const d of [-8, 10]) px(g, x - 34, y + d, 68, 2, "#FFFFFF"); for (let i = 0; i < 12; i++) px(g, x - 14 + i * 2.6, y + 18 - i * 3.2, 2, 2, AMBER); ball(g, x - 14 + 30 * k, y + 18 - 37 * k); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], t = (s.a * PI) / 180, k = Math.cos(t) / sin(t), X0 = 108 - k * 25, X = (y) => X0 + (Y[0] - y) * k, go = c01((v - 1.6) / 0.9), ok = v - 2.5, same = s.why === "MATCH";
        px(g, 0, 0, W, H, "#0B1C44"); for (let i = 0; i < 6; i++) px(g, 64 + i * 16, 0, 16, H, i % 2 ? "#3F8A46" : "#357A3D"); wedge(g, X(Y[0]), Y[0], 0, s.a, 14, "#9BD6FF"); wedge(g, X(Y[1]), Y[1], same ? 0 : s.a, same ? s.a : 180, 14, v > 1.2 ? AMBER : "#C98D2A"); for (const y of Y) px(g, 68, y, 88, 2, "#FFFFFF");
        for (let y = 116; y > Y[1]; y -= 2) px(g, X(y), y, 2, 2, "#081B45"); for (let y = Y[1]; y > 14; y -= 5) px(g, X(y), y, 2, 2, go > 0 ? AMBER : "#DCEBFF"); ball(g, X(110 - 90 * go), 110 - 90 * go); if (go >= 1) sparks(g, X(20), 20, ok, AMBER, 12, 20);
        big(g, String(s.a), 6, 86, 2, flat("#9BD6FF")); deg(g, end(String(s.a)), 86, "#9BD6FF"); if (v > 0.4) big(g, s.why, 6, 61, 1, CLOUD, 0, 1); if (v > 0.85) { big(g, s.b, 6, 34, 2, go >= 1 ? MINT : LEMON); deg(g, end(s.b), 34, go >= 1 ? "#46D08A" : AMBER); } else big(g, "?", 6, 34, 2, LEMON); if (go >= 1) big(g, "GOAL!", 6, 12, 1, MINT, 0, 1);
    }, LEN * 4, 2.7);
}
/* ---------- Fast Break (Dec 25): the ball follows one rule, the teammate another; the catch is the point that fits both ---------- */
function fast(c) {
    const LEN = 3.8, S = ASKED.fast, X = (m) => 12 + m * 6.8, ball = (g, x, y) => { px(g, x - 2, y - 3, 5, 7, "#D9702A"); px(g, x - 3, y - 2, 7, 5, "#D9702A"); px(g, x, y - 3, 1, 7, "#3A1A0A"); px(g, x - 3, y, 7, 1, "#3A1A0A"); }, kid = (g, x, y, s, k) => { x = round(x); y = round(y); px(g, x - 3, y - 17, 7, 7, "#C98D62"); px(g, x - 3, y - 18, 7, 3, "#3A2416"); px(g, x - 4, y - 10, 9, 7, k); px(g, x - 3, y - 3, 3, 4 - (s % 2), LIGHT); px(g, x + 2, y - 3, 3, 3 + (s % 2), LIGHT); };
    return K.show(c, ["FAST", "BREAK"], (g, x, y, u) => { const k = (u * 0.6) % 1; for (let i = 0; i < 30; i++) { px(g, x - 34 + i * 2.3, y + 20 - i * 1.3, 2, 2, AMBER); px(g, x - 34 + i * 2.3, y + 6 - i * 0.42, 2, 2, "#9BD6FF"); } ball(g, x - 34 + 69 * k, y + 20 - 39 * k); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], go = c01((v - 1.7) / 1.3), t = go * +s.x, b = s.b[0] * t + s.b[1], r = s.r[0] * t + s.r[1], got = go >= 1, step = floor(t * 7);
        px(g, 0, 0, W, H, "#0B1C44"); px(g, 0, 78, W, 42, "#2F6CA8"); px(g, 0, 78, W, 1, "#9BD6FF"); for (let m = 0; m <= 20; m += 2) px(g, X(m), 108, 1, m % 10 ? 3 : 6, "#DCEBFF"); px(g, X(0), 107, 137, 1, "#DCEBFF"); big(g, s.q[0], 80, 6, 1, flat("#FFB45E"), 0.5); if (v > 0.3) big(g, s.q[1], 80, 22, 1, flat("#9BD6FF"), 0.5);
        if (v > 0.9) big(g, "(" + s.x + "," + s.y + ")", 80, 42, 1, got ? MINT : LEMON, 0.5, 1); if (v > 1.2) { const x = round(X(+s.y)), k = got ? MINT_ : AMBER; px(g, x - 7, 103, 15, 1, k); px(g, x - 8, 101, 1, 2, k); px(g, x + 8, 101, 1, 2, k); }
        kid(g, X(s.b[1]) - 7, 101, 0, AMBER); kid(g, X(r) + 4, 101, step, "#7FAEDD"); ball(g, X(b), got ? 90 : 94 - abs(sin(t * 5)) * 8); if (got) { sparks(g, X(+s.y), 88, v - 3, AMBER, 12, 22); if (v > 3.1) big(g, "CAUGHT!", 80, 60, 1, MINT, 0.5, 1); }
    }, LEN * 4, 3.1);
}
/* ---------- Read the Keeper (Dec 25): what the keeper has done says about how many of the next kicks are saved ---------- */
function keeper(c) {
    const LEN = 3.8, S = ASKED.keeper, goal = (g, x, y, w, h) => { for (let i = 6; i < w; i += 6) px(g, x + i, y, 1, h, "#5C7CC0"); for (let i = 6; i < h; i += 6) px(g, x, y + i, w, 1, "#5C7CC0"); px(g, x - 2, y - 2, w + 4, 3, "#FFFFFF"); px(g, x - 2, y, 3, h, "#FFFFFF"); px(g, x + w - 1, y, 3, h, "#FFFFFF"); }, ball = (g, x, y) => { px(g, x - 2, y - 3, 5, 7, "#FFFFFF"); px(g, x - 3, y - 2, 7, 5, "#FFFFFF"); px(g, x - 1, y - 1, 3, 3, "#0B1C44"); }, man = (g, x, y, d) => { x = round(x); if (!d) { px(g, x - 3, y - 18, 7, 7, "#E8B48C"); px(g, x - 4, y - 11, 9, 7, GREEN); px(g, x - 8, y - 11, 4, 3, AMBER); px(g, x + 5, y - 11, 4, 3, AMBER); px(g, x - 3, y - 4, 3, 4, LIGHT); px(g, x + 2, y - 4, 3, 4, LIGHT); } else { px(g, x + d * 9 - 3, y - 12, 7, 7, "#E8B48C"); px(g, x - 4, y - 11, 10, 7, GREEN); px(g, x + d * 16 - 2, y - 14, 5, 5, AMBER); px(g, x - d * 9 - 3, y - 9, 6, 3, LIGHT); } };
    return K.show(c, ["READ", "THE KEEPER"], (g, x, y, u) => { const s = floor(u * 1.4) % 3, k = (u * 1.4) % 1; goal(g, x - 28, y - 14, 56, 30); man(g, x + (s - 1) * 14 * min(1, k * 2), y + 16, k > 0.3 ? s - 1 : 0); ball(g, x + (1 - s) * 18 * k, y + 28 - 26 * k); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], p = s.k / s.of, go = v - 1.8, i = max(0, floor(go / 0.4)), k = go > 0 ? (go / 0.4) % 1 : 0, T = (i * 7 + j) % 3, save = ((i * 37 + j * 11) % 100) / 100 < p, D = save ? T : (T + 1 + (i % 2)) % 3, end = v > 3.4;
        px(g, 0, 0, W, H, "#0B1C44"); px(g, 0, 104, W, 16, "#357A3D"); goal(g, 78, 58, 74, 46); const on = go > 0 && !end; man(g, 115 + (on ? (D - 1) * 17 * min(1, k * 2.4) : 0), 104, on && k > 0.25 ? D - 1 : 0); if (on) ball(g, 115 + (T - 1) * 25 * k, 116 - 36 * k); else ball(g, 115, 114);
        big(g, "SAVED", 8, 6, 1, CLOUD); big(g, s.k + " OF " + s.of, 72, 6, 1, flat("#9BD6FF")); if (v > 0.5) { big(g, s.n + " KICKS", 8, 24, 1, CLOUD); } if (v > 1) { big(g, "ABOUT", 8, 43, 1, CLOUD); big(g, s.a, 8, 57, 2, end ? MINT : LEMON); big(g, "SAVES", 8, 87, 1, CLOUD); } if (end) sparks(g, 28, 68, v - 3.4, AMBER, 12, 22);
    }, LEN * 4, 1.6);
}
/* ---------- Bounce Test (Dec 25): the ball always bounces back the same share of its drop, so the bar goes where that share says ---------- */
function bounce(c) {
    const LEN = 3.9, S = ASKED.bounce, F = 111, Y = (v) => F - v * 0.8, ball = (g, x, y) => { px(g, x - 2, y - 7, 5, 7, "#D8E84A"); px(g, x - 3, y - 6, 7, 5, "#D8E84A"); px(g, x - 2, y - 5, 1, 3, "#FFFFFF"); px(g, x + 2, y - 5, 1, 3, "#FFFFFF"); }, fall = (d, k, s) => { const w = 0.055, t = s - w * sqrt(d); if (t <= 0) return d - (s / w) ** 2; let h = d * k, u = t; for (let i = 0; i < 4; i++) { const a = w * sqrt(h); if (u <= 2 * a) return max(0, h - ((u - a) / w) ** 2); u -= 2 * a; h *= i ? 0.3 : 0.5; } return 0; }, top = (d, k) => 0.055 * (sqrt(d) + sqrt(d * k));
    return K.show(c, ["BOUNCE", "TEST"], (g, x, y, u) => { px(g, x - 34, y + 24, 68, 2, "#E9A06B"); for (let i = 0; i < 20; i++) { const s = i * 0.11, h = fall(64, 0.6, s); px(g, x - 32 + i * 3.2, y + 21 - h * 0.6, 1, 1, "#FFFFFF"); } const s = (u * 0.8) % 2.1; ball(g, x - 32 + s * 29, y + 24 - fall(64, 0.6, s) * 0.6); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], k = +s.k, up = c01((v - 1.3) / 0.45), t = v - 2, T = top(s.x, k), hold = min(max(0, t), T) + max(0, t - T - 0.35), h = t > 0 ? fall(s.x, k, hold) : s.x, got = t >= T, by = Y(+s.y * back(up)); px(g, 0, 0, W, H, "#0B1C44"); px(g, 0, F, W, H - F, "#B5673F"); px(g, 0, F, W, 1, "#FFFFFF"); for (let i = 0; i < 11; i++) px(g, 8, Y((i + 1) * 10) + 1, 5, 8, i % 2 ? "#FFFFFF" : "#3E63B8"); for (let i = 1; i < 6; i++) px(g, 13, Y(i * 20), 44, 1, "rgba(185,211,238,.22)");
        if (v > 1.3) { px(g, 24, by, 9, 2, got ? MINT_ : AMBER); px(g, 43, by, 9, 2, got ? MINT_ : AMBER); } px(g, 34, Y(s.x) - 11, 9, 2, "#FFFFFF"); ball(g, 38, Y(h)); big(g, "DROP " + s.d, 108, 5, 1, CLOUD, 0.5); big(g, "BOUNCE " + s.b, 108, 16, 1, CLOUD, 0.5); if (v > 0.45) big(g, "K=" + s.k, 108, 31, 1, flat("#E9A06B"), 0.5, 1); if (v > 0.9) big(g, "DROP " + s.x, 108, 49, 1, WHITE, 0.5); if (v > 1.3) big(g, s.y, 108, 64, 2, got ? MINT : LEMON, 0.5, 1); if (got) { sparks(g, 38, Y(+s.y), t - T, AMBER, 12, 20); if (t > T + 0.1) big(g, "IT FITS!", 108, 92, 1, MINT, 0.5, 1); }
    }, LEN * 4, 3.3);
}
/* ---------- Coach's Map (Dec 25): inches on the map, times the feet in an inch, is where the ball comes down ---------- */
function coach(c) {
    const LEN = 3.8, S = ASKED.coach, dia = (g, x, y, r, grass, dirt) => { for (let i = 0; i <= r; i++) { const w = i < r * 0.72 ? i : floor(sqrt(max(0, r * r - i * i))); px(g, x - w, y - i, 2 * w + 1, 1, grass); } const d = round(r * 0.32); for (let i = 0; i <= 2 * d; i++) { const w = i <= d ? i : 2 * d - i; px(g, x - w, y - i, 2 * w + 1, 1, dirt); } for (const [a, b] of [[0, 0], [-d, d], [d, d], [0, 2 * d]]) px(g, x + a - 1, y - b - 1, 2, 2, "#FFFFFF"); }, kid = (g, x, y, s) => { x = round(x); y = round(y); px(g, x - 2, y - 12, 5, 5, "#C98D62"); px(g, x - 2, y - 13, 5, 2, "#3E63B8"); px(g, x - 3, y - 7, 7, 5, AMBER); px(g, x - 2, y - 2, 2, 3 - (s % 2), LIGHT); px(g, x + 1, y - 2, 2, 2 + (s % 2), LIGHT); };
    return K.show(c, ["COACH'S", "MAP"], (g, x, y, u) => { px(g, x - 30, y - 18, 60, 46, "#FFF9EC"); dia(g, x, y + 24, 38, "#CFE6B8", "#EBD3AE"); const k = (u * 0.5) % 1; px(g, x + 9 * k * 1.2, y + 24 - 30 * k, 3, 3, "#E2584C"); }, (g, u) => {
        const j = floor(u / LEN) % S.length, v = u % LEN, s = S[j], R = +s.a / 200, go = c01((v - 1.7) / 0.9), got = v > 2.9, way = [0.3, -0.35, -0.2, 0.32][j], P = (x, y, r, f) => [x + sin(way) * r * f, y - cos(way) * r * f], e = P(116, 112, 66, R); px(g, 0, 0, W, H, "#0B1C44"); px(g, 72, 40, 88, 80, "#357A3D"); dia(g, 116, 112, 66, "#5FA84E", "#C99866"); px(g, 5, 58, 60, 57, "#FFF9EC"); dia(g, 35, 111, 47, "#CFE6B8", "#EBD3AE");
        const m = P(35, 111, 47, R); for (let i = 0; i < 9; i++) px(g, 35 + (m[0] - 35) * (i / 9), 111 + (m[1] - 111) * (i / 9), 1, 1, "#0B1C44"); px(g, m[0] - 1, m[1] - 1, 4, 4, "#E2584C"); big(g, "1 IN=" + s.s + " FT", 80, 5, 1, CLOUD, 0.5, 1); if (v > 0.5) big(g, s.q + " IN", 35, 24, 1, flat("#FF9F94"), 0.5, 1); if (v > 1.1) big(g, s.a + " FT", 116, 24, 1, got ? MINT : LEMON, 0.5, 1); const at = P(116, 112, 66, R * go + 0.08 * (1 - go)); kid(g, at[0], at[1], go > 0 && go < 1 ? floor(v * 9) : 0); const b = c01((v - 2.2) / 0.7); if (v > 2.2) { const q = P(116, 112, 66, R * b); px(g, q[0] - 1, q[1] - 6 - sin(b * PI) * 26, 4, 4, "#FFFFFF"); } if (got) sparks(g, e[0], e[1] - 8, v - 2.9, AMBER, 12, 20);
    }, LEN * 4, 3.1);
}
export const SHOWS = { ...MAKERS, paint, snap, kick, hoops, bounce, coach, fast, keeper, hoop, field, pace, key, serve, stripe, climb, signal, slip, mast, glass, stead, cove };

/** A game's lit sign, painted w by h at 0, 0: here and on its stand in Harbor Park (js/parkLand.js). */
export const signOn = (g, w, h, id) => A.sign(g, w, h, { id, t: NAMES[id], c: CABS[id][0], room: ROOM[id] });

/* ---------- on the page ---------- */
const CALM = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false }, kept = new Map(), PXFONT = "https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap";
let fonts = null, box = null, timer = 0, turn = 0, busy = false, near = "", cost = 0, lag = 0, due = 0, seen = null; const inView = new Set();
/** The faces the pictures are painted with: ready, or not in time. */
const faces = () => fonts || (fonts = (() => { if (!document.querySelector("link[href*='Press+Start']")) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = PXFONT; document.head.append(l); } const all = ['800 40px "Bricolage Grotesque"', '8px "Press Start 2P"'].map((x) => document.fonts.load(x, "A×÷").catch(() => {})); return Promise.race([Promise.all(all), new Promise((r) => setTimeout(r, 2500))]); })());
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; c.setAttribute("aria-hidden", "true"); return c; };
function made(id) {
    let q = kept.get(id); if (q) return q; const c = CABS[id][0], sign = canvas(540, 166), glass = canvas(W * 2, H * 2), low = canvas(W, H), g = low.getContext("2d", { willReadFrequently: true }), run = SHOWS[id](c);
    signOn(sign.getContext("2d"), 540, 166, id); nearBy(false, true); for (let k = 0; k <= 4; k++) run(g, k * 0.4); nearBy(false);   // already going when it lights up
    q = { id, sign, glass, low, g, run, out: glass.getContext("2d"), t: 1.6 + kept.size * 0.001, at: 0 }; q.out.imageSmoothingEnabled = false; q.out.drawImage(low, 0, 0, W * 2, H * 2); kept.set(id, q);
    sign.toBlob((b) => { if (!b) return; const i = new Image(); i.alt = ""; i.onload = () => { sign.replaceWith(i); q.sign = i; }; i.src = URL.createObjectURL(b); });   // a plain picture costs the page less than ten more canvases
    return q;
}
function step(q, dt) { q.t += dt; nearBy(q.id === near, true); q.run(q.g, q.t); nearBy(false); q.out.drawImage(q.low, 0, 0, W * 2, H * 2); }
/** One beat: the machines in view take turns, the one they point at goes every time. On a computer that falls behind (its beats come late, or the
    pictures take long to paint) one machine plays at a time, five seconds each, and the rest hold still. */
function beat() {
    timer = 0; if (!box || !box.isConnected) return; const now = performance.now(); lag = due ? lag * 0.92 + min(200, max(0, now - due)) * 0.08 : 0; due = now + 84; timer = setTimeout(beat, 84); if (document.hidden || CALM.matches || document.querySelector(".hl, .mp, .cel")) return;
    const t0 = performance.now(), l = [...inView].map((id) => kept.get(id)).filter(Boolean), solo = floor(t0 / 5000) % (l.length || 1); turn++; busy = cost > 9 || lag > (busy ? 9 : 16); let n = 0;
    l.forEach((q, i) => { const mine = q.id === near; if (!mine && (busy ? i !== solo : (i + turn) % 3 === 0)) return; const dt = min(0.3, (t0 - (q.at || t0 - 84)) / 1000); q.at = t0; step(q, dt); n++; }); if (n) { cost = cost * 0.9 + (performance.now() - t0) * 0.1; }
}
export async function dress(lobby) {
    box = lobby; await faces(); if (box !== lobby || !lobby.isConnected) return;
    if (seen) seen.disconnect(); inView.clear(); seen = new IntersectionObserver((l) => l.forEach((e) => { const id = e.target.dataset.cab; if (e.isIntersecting) inView.add(id); else inView.delete(id); }), { rootMargin: "40px" });
    for (const a of lobby.querySelectorAll(".cb[data-cab]")) {
        const id = a.dataset.cab; if (!SHOWS[id]) continue; if (!kept.has(id)) await new Promise((r) => setTimeout(r)); if (box !== lobby || !lobby.isConnected) return;   // one machine at a time, so the page never stops answering
        const q = made(id); a.querySelector(".cb-sign").append(q.sign); a.querySelector(".cb-glass").replaceChildren(q.glass); a.classList.add("lit"); seen.observe(a);
        const on = () => { near = id; }, off = () => { if (near === id) near = ""; }; a.addEventListener("pointerenter", on); a.addEventListener("pointerleave", off); a.addEventListener("focusin", on); a.addEventListener("focusout", off);
    }
    if (!timer) { due = 0; timer = setTimeout(beat, 84); }
}
