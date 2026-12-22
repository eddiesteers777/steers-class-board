/* Anchor Board — Wickwood's map (Dec 21 2026): where everything stands, in map pixels. One place for it, so the pictures
   (tools/wickart), the student's game (js/wickPlay.js) and the board's map (js/wickStage.js) always agree. No page in here. */
export const W = 2400, H = 1600;
/** The camera looks down at 42 degrees: a step north is this much of a step east on screen, and a thing's height shows this much. */
export const SY = Math.sin((42 * Math.PI) / 180), SH = Math.cos((42 * Math.PI) / 180);
export const CAMP = { x: 1200, y: 830, rx: 330, ry: 235 };
/** The four areas (js/wickCore.js AREAS, same order). */
export const ZONES = [
    { x: 470, y: 1165, rx: 385, ry: 295 },
    { x: 500, y: 395, rx: 380, ry: 265 },
    { x: 1935, y: 1175, rx: 385, ry: 290 },
    { x: 1900, y: 395, rx: 380, ry: 260 },
];
export const BEACON = { x: 1200, y: 770, r: 150 }, SHOP = { x: 945, y: 800, r: 125 };
export const STONES = [{ x: 1430, y: 905 }, { x: 735, y: 1090 }, { x: 760, y: 520 }, { x: 1650, y: 1080 }, { x: 1640, y: 520 }, { x: 1200, y: 1330 }];
/** The 20 lamps, in the order the class lights them: from the Beacon outward. */
export const LAMPS = [[1050, 640], [1350, 640], [1010, 985], [1395, 1040], [830, 960], [1575, 1150], [850, 680], [1560, 690], [1080, 1250], [1330, 1250], [620, 1050], [690, 330], [1770, 960], [1710, 330], [330, 1330], [300, 560], [2090, 1360], [2110, 560], [1000, 320], [1410, 320]];
export const START = [[1130, 905], [1270, 905], [1200, 950], [1080, 870], [1320, 870], [1150, 1000], [1250, 1000]];
export const PATHS = [
    [[1200, 850], [1000, 930], [860, 1040], [700, 1075], [520, 1165], [360, 1180]],
    [[1200, 820], [1020, 720], [900, 610], [760, 560], [590, 430], [420, 395]],
    [[1200, 850], [1400, 945], [1530, 1050], [1680, 1050], [1800, 1100]],
    [[1200, 820], [1385, 720], [1500, 610], [1650, 560], [1820, 430], [2000, 400]],
    [[1200, 850], [1180, 1070], [1222, 1220], [1200, 1390]],
    [[1200, 780], [1222, 600], [1180, 450], [1205, 320]],
    [[520, 1165], [440, 1010], [455, 790], [500, 600], [590, 430]],
    [[1820, 430], [1920, 600], [1905, 800], [1880, 950], [1800, 1100]],
];
/** The pond in Moonwater (shallow: students wade through it). */
export const POND = { x: 2010, y: 1215, rx: 250, ry: 155 };

let r = 20261221; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
const inE = (x, y, e, k = 1) => Math.hypot((x - e.x) / (e.rx * k), (y - e.y) / (e.ry * k));
/** How far a place is from the nearest path. */
export function offPath(x, y) {
    let m = 1e9; for (const p of PATHS) for (let i = 0; i + 1 < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(x - ax - dx * t, (y - ay - dy * t) * 1.35)); }
    return m;
}
/* Things that stand up: { k: picture, x, y, s: size, f: mirrored, r: how wide its foot is (0: walk through) }. */
export const PROPS = [];
const put = (k, x, y, s = 1, rr = 0, f = false) => PROPS.push({ k, x: Math.round(x), y: Math.round(y), s: Math.round(s * 100) / 100, f, r: rr });
put("beacon", BEACON.x, BEACON.y, 1, 58); put("shop", SHOP.x, SHOP.y, 1, 74);
STONES.forEach((q) => put("stone", q.x, q.y, 1, 30)); LAMPS.forEach(([x, y]) => put("lamp", x, y, 1, 11));
const FOOT = { oak: 24, teal: 24, plum: 24, pine: 20, frost: 20, bush: 20, rock: 26, crag: 36, bigcap: 20, spire: 30, ruin: 24, reeds: 0, stump: 20, fern: 0, scope: 34, log: 26 };
const busy = [[BEACON.x, BEACON.y, 190], [SHOP.x, SHOP.y, 165], ...STONES.map((q) => [q.x, q.y, 105]), ...LAMPS.map(([x, y]) => [x, y, 62])];
/** Scatter n of these where ok(x, y) says so, never on a path or too close to something. */
function scatter(n, kinds, box, ok, gap, clear = 62) {
    for (let i = 0, t = 0; i < n && t < 4000; t++) {
        const x = box[0] + rnd() * box[2], y = box[1] + rnd() * box[3]; if (!ok(x, y) || offPath(x, y) < clear || busy.some(([a, b, q]) => Math.hypot(x - a, (y - b) * 1.25) < Math.max(q, gap))) continue;
        const k = kinds[Math.floor(rnd() * kinds.length)]; put(k, x, y, 0.85 + rnd() * 0.4, FOOT[k] || 0, rnd() < 0.5); busy.push([x, y, gap]); i++;
    }
}
const open = (x, y) => inE(x, y, CAMP) > 1.02 && ZONES.every((z) => inE(x, y, z) > 1.03);
put("scope", 2010, 300, 1, 34); busy.push([2010, 300, 110]); put("spire", 330, 300, 1.15, 34); busy.push([330, 300, 100]); put("spire", 610, 250, 0.95, 30, true); busy.push([610, 250, 90]); put("bigcap", 250, 1080, 1.2, 24); busy.push([250, 1080, 100]); put("bigcap", 560, 1370, 1, 20, true); busy.push([560, 1370, 90]);
// the woods round the edge, thick, then trees between the areas
for (let x = 20; x < W; x += 74) { for (const [y, k] of [[38 + rnd() * 34, 1], [H - 6 - rnd() * 14, 1.05]]) { const z = x < 950 && y < 800 ? ["frost", "pine"] : x > 1450 && y < 800 ? ["plum", "pine"] : x > 1450 ? ["teal", "oak"] : ["oak", "pine", "teal"]; put(z[Math.floor(rnd() * z.length)], x + rnd() * 40 - 20, y, k * (0.95 + rnd() * 0.35), 26, rnd() < 0.5); } }
for (let y = 130; y < H - 40; y += 66) for (const x of [26 + rnd() * 30, W - 26 - rnd() * 30]) { const z = y < 760 ? (x < 900 ? ["frost", "pine"] : ["plum", "pine"]) : x < 900 ? ["oak", "pine"] : ["teal", "oak"]; put(z[Math.floor(rnd() * z.length)], x, y, 0.95 + rnd() * 0.35, 26, rnd() < 0.5); }
PROPS.slice(-200).forEach((p) => busy.push([p.x, p.y, 40]));
scatter(20, ["oak", "teal", "pine"], [90, 600, 760, 320], open, 92); scatter(16, ["teal", "oak", "pine"], [1560, 600, 760, 320], open, 92); scatter(20, ["oak", "pine", "teal"], [830, 1080, 760, 460], open, 90); scatter(18, ["pine", "frost", "plum"], [830, 90, 720, 480], open, 90);
scatter(26, ["bush", "fern", "stump", "rock", "fern", "log"], [90, 100, 2220, 1420], open, 64, 48);
const inside = (i) => (x, y) => { const d = inE(x, y, ZONES[i]); return d < 0.97 && d > 0.3; };
scatter(9, ["bigcap", "fern", "oak", "fern", "stump"], [80, 860, 790, 610], inside(0), 96); scatter(8, ["crag", "spire", "rock", "frost"], [110, 120, 790, 550], inside(1), 104); scatter(9, ["reeds", "reeds", "rock", "teal"], [1540, 880, 790, 590], (x, y) => inside(2)(x, y) && inE(x, y, POND) > 1.12, 92); scatter(9, ["ruin", "crag", "plum", "rock", "ruin"], [1510, 130, 790, 530], inside(3), 104);
PROPS.sort((a, b) => a.y - b.y);
export const WALLS = PROPS.filter((p) => p.r).map((p) => ({ x: p.x, y: p.y - 2, r: p.r * p.s }));
/** Which area a place is in: 0-3, or -1 for the camp and the fields. */
export function zoneAt(x, y) { for (let i = 0; i < 4; i++) if (inE(x, y, ZONES[i]) < 1) return i; return -1; }
export const inZone = (x, y, i, k = 1) => inE(x, y, ZONES[i], k) < 1;
/** Where a find can lie in area i, given a random function: clear of anything that stands there. */
export function spotIn(i, rand, k = 0.86) {
    const z = ZONES[i]; for (let t = 0; t < 40; t++) { const a = rand() * 6.2832, d = Math.sqrt(rand()) * k, x = z.x + Math.cos(a) * d * z.rx, y = z.y + Math.sin(a) * d * z.ry; if (!WALLS.some((w) => Math.hypot(x - w.x, (y - w.y) * 1.3) < w.r + 30)) return [x, y]; } return [z.x, z.y];
}
/** Slide out of anything solid, and stay on the map. shut(i): true for an area this student can't enter yet. Returns [x, y, the shut area touched or -1]. */
export function settle(x, y, shut, R = 13) {
    let hit = -1;
    for (let n = 0; n < 2; n++) for (const w of WALLS) { const dx = x - w.x, dy = (y - w.y) / SY, d = Math.hypot(dx, dy), m = w.r + R; if (d < m) { const k = d > 0.01 ? m / d : 0; x = w.x + (k ? dx * k : m); y = w.y + (k ? dy * k * SY : 0); } }
    if (shut) for (let i = 0; i < 4; i++) if (shut(i)) { const z = ZONES[i], d = inE(x, y, z); if (d < 1.03) { const k = 1.03 / Math.max(d, 0.05); x = z.x + (x - z.x) * k; y = z.y + (y - z.y) * k; hit = i; } }
    return [Math.max(46, Math.min(W - 46, x)), Math.max(120, Math.min(H - 60, y)), hit];
}
