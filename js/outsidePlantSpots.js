/* Where the plants outside the Arcade stand (Dec 23 2026), for js/outsidePlants.js: the very spots where today's palms, trees, bushes and flowers stand on the Arcade's
   island (js/coastLand.js island()) and on the lighthouse's (js/pathIsles.js lighthouse()), and where grass can grow round them. On the lighthouse's own map (js/coastMap.js).
   Numbers only. spots(cats) -> the list for createPlants. meadow() -> its lawn. solids(cats) -> [[x, z, r]], what nobody walks through: the same as now. */
import { landD, heightAt, HALLBOX, WARDBOX, PLAZA, PIER, WALKS, WALK2, LONG } from "./coastMap.js?v=5";
import { onWalk, HOME_R } from "./pathMap.js?v=1";
/** How far either side of the door the island can be seen through it (js/coastLand.js SIDE). */
const SIDE = 240, TAU = Math.PI * 2;
/** Palms: [x, z, how tall, which way it leans]. Trees: [x, z, how tall, 0 the yellower green or 1 the bluer]. Tall: the ones that were pines. Bushes: [x, z, r, how high they stand], in the planters and under the Wardrobe's mirror. Flowers: [x, z, which color]. */
const PALMS = [[675,-2264,208,1.72],[599,-2288,180,1.97],[-533,-2263,205,-2.32],[-954,-2120,151,-1.6],[-917,-1660,158,-1.61],[792,-1916,182,1.34],[-159,-2239,203,-2.65],[-944,-1896,181,-2.05],[345,-2217,173,1.82],[787,-1992,182,1.23],[857,-1635,201,1.49],[-250,-2296,151,-3.04],[305,-2279,151,2.8],[533,-2264,195,2.22],[17,-2290,156,2.98],[-396,-1449,169,-0.8],[659,-1501,198,0.67],[-877,-1533,185,-0.81],[-786,-2257,170,-2.08],[826,-2076,172,1.5]],
    TREES = [[350,-2142,107,0],[699,-1737,95,0],[-622,-2227,140,0],[764,-1682,122,0],[-898,-2183,144,0],[745,-2227,133,0],[448,-2191,119,0],[-255,-2207,130,0],[745,-2054,137,0],[-84,-2199,91,1],[-713,-2244,138,1],[-892,-2031,138,1],[-344,-2221,123,1],[768,-1839,95,1]],
    TALL = [[153,-2197,134],[722,-2135,162],[-768,-2179,142],[624,-2119,174],[-882,-1829,140],[231,-2172,167],[539,-2180,151],[702,-1901,120],[744,-1603,118]],
    PLANTERS = [[150,-1287,12.5,17],[255,-1392,12.5,17],[-305,-1411,12.5,17],[-209,-1299,12.5,17],[404,-1534,13,0]],
    BOX = [[180,-1306,4],[200,-1327,2],[216,-1340,3],[234,-1364,1],[272,-1422,1],[284,-1450,0],[289,-1469,3],[297,-1498,1],[-331,-1470,0],[-320,-1443,2],[-289,-1380,0],[-271,-1356,1],[-256,-1343,4],[-237,-1320,1],[-179,-1282,1],[-152,-1268,3],[-134,-1259,3],[-106,-1249,1]],
    WILD = [[259,-2132,0],[-890,-1959,2],[766,-1753,2],[-916,-1746,1],[-28,-2265,4],[-835,-2223,0],[-558,-2176,0],[-357,-2161,3],[599,-1490,3],[109,-2146,2],[-541,-2189,0],[-880,-1581,3],[-612,-1452,3],[-917,-2100,1],[709,-2192,2],[-892,-1974,0],[695,-1987,4],[106,-2214,2],[-872,-1592,4],[486,-2267,2],[-381,-2149,3],[689,-2070,0],[-43,-2159,2],[-908,-1708,3],[-835,-2179,1],[-412,-2222,4],[-79,-2257,4],[-427,-2228,1],[722,-1815,1],[301,-2117,3],[812,-1522,0],[410,-1480,2],[146,-2129,0],[-886,-1770,4],[-863,-1607,4],[-179,-2175,4],[649,-2230,1],[-852,-2117,3],[677,-1950,0],[-868,-1934,3],[305,-2232,1],[615,-1487,4],[-418,-2234,1],[343,-2093,2],[-552,-2144,3],[-157,-2177,4],[449,-1524,1],[298,-2177,3],[-614,-2154,1],[486,-2236,0],[842,-1588,4],[682,-1998,3],[-931,-1969,2],[515,-1490,0],[672,-1942,0],[236,-2264,1],[673,-1995,0],[-887,-1887,0],[-807,-2143,1],[791,-1535,2]];
/** How much taller than today's toy shapes the real ones are: a palm by a two-story building, and on the lighthouse's island, where you can walk among them, crowns over your head. */
export const GROW = { palm: 1.35, tree: 1.35, oval: 1.25, home: 1.6 };
const spin = (x, z) => (((x * 12.9898 + z * 78.233) % TAU) + TAU) % TAU, part = (x, z) => (((x * 0.317 + z * 0.771) % 1) + 1) % 1, inDoor = (x, z) => Math.abs(x) <= SIDE && z >= -LONG;
/** The lighthouse's island: the same numbers js/pathIsles.js draws, so its trees stand clear of the ways out and the bowls of light. cats: [{ yaw }], the sections of the student's class. */
function home(cats) {
    let a = 0; for (const c of "home") a = (a * 31 + c.charCodeAt(0)) >>> 0; const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const all = [...cats, { yaw: 0 }], at = (b, d) => [Math.sin(b) * d, -Math.cos(b) * d], bowls = all.map((c) => at(c.yaw + 0.27, HOME_R - 62)), clear = (x, z) => all.every((c) => { const w = c.yaw, t = x * Math.sin(w) - z * Math.cos(w); return t < 0 || Math.abs(x * Math.cos(w) + z * Math.sin(w)) > 92; }), trees = [], flowers = []; rnd(); rnd(); rnd();
    for (let i = 0, k = 0; i < 11 && k < 90; k++) { const [x, z] = at(rnd() * TAU, HOME_R * (0.68 + 0.22 * rnd())); if (!clear(x, z) || bowls.some((q) => Math.hypot(q[0] - x, q[1] - z) < 60)) continue; trees.push([x, z, 74 + rnd() * 46, i % 3 ? 0 : 1]); i++; }
    for (let i = 0; i < 40; i++) { const [x, z] = at(rnd() * TAU, HOME_R * (0.6 + 0.34 * rnd())); if (clear(x, z)) { flowers.push([x, z, i % 5]); rnd(); } }
    return { trees, flowers, clear, bowls };
}
export function spots(cats = []) {
    const out = [], h = home(cats), add = (kind, x, z, tall, o) => out.push(Object.assign({ kind, x, y: 0, z, h: tall, turn: spin(x, z), hue: part(x, z), door: inDoor(x, z) }, o)), ground = (x, z) => heightAt(landD(x, z));
    for (const [x, z, t, lean] of PALMS) add("palm", x, z, t * GROW.palm, { y: ground(x, z), turn: lean });
    for (const [x, z, t, c] of TREES) add(c ? "oval" : "tree", x, z, t * (c ? GROW.oval : GROW.tree), { y: ground(x, z) });
    for (const [x, z, t] of TALL) add("oval", x, z, t * GROW.oval, { y: ground(x, z), hue: 0.75 + 0.25 * part(x, z) });
    for (const [x, z, r, y] of PLANTERS) add("shrub", x, z, r * 1.25, { y });
    for (const [x, z, c] of BOX) add("flower", x, z, 17 + 5 * part(z, x), { y: 17, hue: (c % 4) / 4 + 0.1 });
    for (const [x, z, c] of WILD) add("flower", x, z, 16 + 7 * part(z, x), { y: ground(x, z), hue: (c % 4) / 4 + 0.1 });
    for (const [x, z, t, c] of h.trees) add(c ? "oval" : "tree", x, z, t * GROW.home, { door: true }); for (const [x, z, c] of h.flowers) add("flower", x, z, 15 + 7 * part(z, x), { hue: (c % 4) / 4 + 0.1, door: true });
    return out;
}
export const solids = (cats = []) => [...PALMS.map(([x, z]) => [x, z, 10]), ...[...TREES, ...TALL].map(([x, z]) => [x, z, 14]), ...home(cats).trees.map(([x, z]) => [x, z, 14])];
/** Grass on both islands: thinner toward the beach, none on the square, the ways, under a building, or behind them where nobody can see it. */
export function meadow(cats = [], soil) {
    const h = home(cats), W = WALKS.flatMap((w) => Array.from({ length: 41 }, (_, i) => onWalk(w, i / 40))), box = [HALLBOX, WARDBOX], step = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
    return { soil, boxes: [[-1060, -2300, 960, -1230], [-HOME_R, -HOME_R, HOME_R, HOME_R]], floor: (x, z) => (Math.hypot(x, z) < HOME_R ? 0 : heightAt(landD(x, z))),
        thick(x, z) {
            const d0 = Math.hypot(x, z); if (d0 < HOME_R) { const k = Math.min(step(236, 250, d0), 1 - step(HOME_R * 0.84, HOME_R * 0.95, d0)); return k > 0 && h.bowls.every((q) => Math.hypot(q[0] - x, q[1] - z) > 30) && !(Math.abs(x) < 72 && z < 0) ? k : 0; }
            const d = landD(x, z), k = 1 - step(-142, -98, d); if (k <= 0 || (z < -1600 && x > -850 && x < 660) || box.some(([X, Z]) => x > X[0] - 20 && x < X[1] + 20 && z > Z[0] - 20 && z < Z[1] + 20)) return 0;
            const p = Math.hypot(x - PLAZA.x, z - PLAZA.z) - PLAZA.r - 37; if (p < 0 || Math.hypot(x - PIER.x, z - PIER.z) < PIER.r + 8 || W.some((q) => Math.hypot(q[0] - x, q[1] - z) < WALK2 + 12)) return 0; return k;
        } };
}
