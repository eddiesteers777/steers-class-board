/* ==========================================
   Anchor Board — Lighthouse Defense's coves (Dec 23 2026; Dec 24: five, and a student picks one for the whole game): the channel the
   balloons float down, and where a defense can stand.
   No page, no database. A cove is 800 by 600. The pictures (art/cove/map1.webp…) are made from these same points by
   tools/raidart/cove.py, so what a student sees and what the rules allow are the same.
========================================== */
export const W = 800, H = 600, HALF = 27, FOOT = 26, GRID = 10;   // half the channel's width; how much room a tower needs; towers stand on a 10 by 10 grid
/** p: the channel, from the sea to the lamp. lamp: the lighthouse. deco: palms, rocks and the like: [kind, x, y, room it takes].
    say: one line for picking. hard: 1 easy to 3 hard, by how long the channel is and how much of it a spot can reach. */
export const MAPS = [
    { n: "Sandy Cove", say: "Lots of bends", hard: 1, p: [[-60, 110], [60, 104], [210, 92], [305, 140], [290, 235], [170, 270], [92, 345], [130, 455], [260, 500], [390, 462], [430, 350], [452, 225], [545, 140], [660, 165], [706, 262], [640, 345], [585, 420], [650, 492]], lamp: [712, 520],
      deco: [["palm", 40, 190, 26], ["palm", 745, 70, 26], ["rock", 385, 60, 22], ["palm", 40, 560, 26], ["rock", 520, 555, 22], ["shade", 200, 182, 22], ["palm", 770, 380, 24], ["crate", 460, 40, 18], ["hut", 600, 50, 32], ["boat", 300, 570, 24]] },
    { n: "Palm Reef", say: "One long loop", hard: 1, p: [[400, -60], [400, 40], [330, 112], [180, 100], [84, 170], [90, 330], [128, 470], [270, 522], [440, 520], [600, 505], [700, 410], [694, 260], [600, 160], [470, 180], [330, 230], [258, 320], [330, 402], [455, 372]], lamp: [530, 330],
      deco: [["palm", 40, 50, 26], ["palm", 760, 60, 26], ["palm", 640, 60, 24], ["rock", 30, 420, 22], ["palm", 780, 500, 24], ["shade", 190, 220, 22], ["crate", 560, 60, 18], ["rock", 180, 400, 20], ["hut", 680, 574, 32], ["boat", 770, 300, 24]] },
    { n: "Storm Point", say: "Twists on both sides", hard: 2, p: [[-60, 480], [70, 470], [200, 500], [292, 430], [262, 310], [150, 262], [90, 160], [170, 72], [320, 74], [396, 170], [392, 310], [430, 440], [540, 510], [668, 470], [712, 350], [640, 268], [540, 238], [530, 130], [610, 84]], lamp: [706, 160],
      deco: [["palm", 40, 40, 26], ["rock", 470, 60, 22], ["palm", 40, 350, 24], ["palm", 780, 260, 24], ["rock", 60, 560, 22], ["palm", 760, 555, 26], ["shade", 480, 340, 22], ["crate", 400, 555, 18], ["hut", 150, 390, 32], ["boat", 330, 20, 24]] },
    { n: "Lantern Bay", say: "A quick S after dark", hard: 3, p: [[860, 120], [740, 122], [610, 96], [500, 136], [474, 232], [560, 300], [690, 318], [734, 424], [640, 508], [480, 500], [386, 410], [330, 292], [250, 186], [134, 160], [74, 256], [112, 366], [184, 430]], lamp: [200, 512],
      deco: [["lantern", 390, 60, 18], ["lantern", 610, 200, 18], ["lantern", 560, 405, 18], ["lantern", 210, 330, 18], ["hut", 90, 60, 34], ["hut", 330, 545, 34], ["palm", 760, 220, 24], ["boat", 740, 550, 26], ["rock", 40, 470, 22]] },
    { n: "Frost Harbor", say: "Long and winding", hard: 2, p: [[400, 670], [400, 570], [300, 506], [160, 504], [80, 408], [120, 292], [250, 268], [380, 326], [510, 400], [650, 424], [734, 332], [690, 222], [560, 206], [440, 176], [380, 92], [250, 72], [150, 112]], lamp: [84, 172],
      deco: [["pine", 40, 560, 26], ["pine", 240, 390, 24], ["pine", 760, 60, 26], ["pine", 560, 540, 26], ["snowman", 600, 310, 18], ["hut", 720, 530, 34], ["rock", 520, 60, 22], ["pine", 30, 260, 22], ["crate", 660, 110, 18]] },
];
export const mapOf = (lv) => (((lv % MAPS.length) + MAPS.length) % MAPS.length);

const STEP = 4, lanes = [];
/** The channel as points every few pixels: { pts: [[x, y]…], len }. */
export function lane(m) {
    if (lanes[m]) return lanes[m]; const p = MAPS[m].p, raw = [];
    for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let k = 0; k < 24; k++) { const t = k / 24, u = t * t, v = u * t, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * v); raw.push([f(0), f(1)]); } }
    raw.push(p[p.length - 1]); const pts = [raw[0]]; let over = 0;
    for (let i = 1; i < raw.length; i++) { const [x0, y0] = raw[i - 1], [x1, y1] = raw[i], l = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)); let s = STEP - over; while (s <= l) { pts.push([x0 + ((x1 - x0) * s) / l, y0 + ((y1 - y0) * s) / l]); s += STEP; } over = l - (s - STEP); }
    return (lanes[m] = { pts, len: (pts.length - 1) * STEP });
}
/** Where something d along the channel is. */
export function at(m, d) { const { pts } = lane(m), k = Math.max(0, Math.min(pts.length - 1.001, d / STEP)), i = Math.floor(k), f = k - i, a = pts[i], b = pts[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
const free = [];
/** Land with room for a tower, the water and the scenery kept clear. */
export function onLand(m, x, y) {
    if (x < FOOT || y < FOOT + 6 || x > W - FOOT || y > H - FOOT + 6) return false; const g = free[m] || (free[m] = new Map()), k = x + "," + y; if (g.has(k)) return g.get(k);
    const M = MAPS[m], r = HALF + FOOT - 3, ok = !lane(m).pts.some(([a, b]) => (a - x) * (a - x) + (b - y) * (b - y) < r * r) && !M.deco.some(([, a, b, q]) => (a - x) * (a - x) + (b - y) * (b - y) < (q + FOOT - 6) * (q + FOOT - 6)) && !(Math.abs(x - M.lamp[0]) < 62 && y > M.lamp[1] - 96 && y < M.lamp[1] + 40);
    g.set(k, ok); return ok;
}
/** Can a tower stand here? tw: the towers already there ([type, x, y, …] or null). */
export const canStand = (m, x, y, tw) => Number.isInteger(x) && Number.isInteger(y) && x % GRID === 0 && y % GRID === 0 && onLand(m, x, y) && !tw.some((t) => t && (t[1] - x) * (t[1] - x) + (t[2] - y) * (t[2] - y) < (2 * FOOT - 2) * (2 * FOOT - 2));
export const snap = (v) => Math.round(v / GRID) * GRID;
