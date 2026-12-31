/* Anchor Board — the pictures on the outside of Riptide Stadium (Dec 27 2026): the soccer stadium's (js/bowlArt.js), in brick red, orange and cream, with a football field and four banners of its own. One 1024 sheet.
   ridgeArt(names) -> name, crowd, led, b1 to b4 (full game, two minute drill, overtime, the club), tickets, plate, pitch: the same names and sizes as js/bowlArt.js bowlArt(). Used by js/ridgeHouse.js, js/ridgeBridge.js, js/ridgeIsle.js. */
import { FT } from "./townKit.js?v=9";
import { disc, shape, path, kid, ground, foot, swoosh } from "./arenaArt.js?v=3";
import { nameOf, crowdOf, ledOf, small, flag } from "./bowlArt.js?v=3";
const TAU = Math.PI * 2, WINE = "#4A1014", BRICK = "#A8321F", ORANGE = "#F0812B", CREAM = "#FFF3DC", GOLD = "#F6C43A", INK = "#24080A", LEATHER = "#8A4526";
/** A football r long each way from its middle, turned a: leather, two stripes, laces. */
export function football(g, x, y, r, a = 0) {
    g.save(); g.translate(x, y); g.rotate(a); const lens = () => { g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * 1.22, r, 0); g.quadraticCurveTo(0, r * 1.22, -r, 0); g.closePath(); }; g.fillStyle = LEATHER; lens(); g.fill(); g.save(); lens(); g.clip(); g.fillStyle = "rgba(255,190,130,.25)"; g.fillRect(-r, -r, 2 * r, r * 0.8); g.fillStyle = CREAM; for (const s of [-1, 1]) g.fillRect(s * r * 0.62 - r * 0.07, -r, r * 0.14, 2 * r); g.restore();
    g.strokeStyle = CREAM; g.lineWidth = Math.max(1.2, r * 0.07); g.beginPath(); g.moveTo(-r * 0.32, 0); g.lineTo(r * 0.32, 0); for (let i = -2; i <= 2; i++) { g.moveTo(i * r * 0.14, -r * 0.13); g.lineTo(i * r * 0.14, r * 0.13); } g.stroke(); g.restore();
}
/** A helmet over a kid's head: shell, stripe, face mask. s: 1 looking right, -1 left. */
function helmet(g, x, y, c, trim, s = 1, a = 0) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, 1); disc(g, -2, -4, 32, c); g.fillStyle = INK; g.beginPath(); g.roundRect(6, -10, 26, 24, 7); g.fill(); path(g, trim, 6, [[-30, -16], [-10, -33], [14, -31]]); for (const v of [-2, 8, 18]) path(g, trim, 3.4, [[8, v], [35, v]]); path(g, trim, 3.4, [[35, -4], [35, 18]]); g.restore(); }
/** The field from above: 120 yards by 53 of it, the colors of the two end zones, a line every five. */
function field(g, W, H) {
    const m = 8, k = (W - 2 * m) / 120, X = (y) => m + (y + 60) * k, hz = 26.67 * k, Z0 = H / 2 - hz, line = (x0, y0, x1, y1, w = 2) => path(g, "#FFFFFF", w, [[x0, y0], [x1, y1]]); g.fillStyle = "#357F38"; g.fillRect(0, 0, W, H); for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? "#46A84A" : "#3A9540"; g.fillRect(X(-50 + i * 10), Z0, 10 * k + 1, 2 * hz); }
    for (const [x, c, t, a] of [[-60, BRICK, "HARBOR", -1], [50, ORANGE, "RIPTIDE", 1]]) { g.fillStyle = c; g.fillRect(X(x), Z0, 10 * k, 2 * hz); g.save(); g.translate(X(x + 5), H / 2); g.rotate((a * Math.PI) / 2); g.fillStyle = CREAM; g.font = `800 ${8.5 * k}px ${FT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, 0, 1); g.restore(); }
    for (let y = -50; y <= 50; y += 5) { line(X(y), Z0, X(y), H - Z0, y % 50 ? 1.6 : 2.6); if (!(y % 10) && Math.abs(y) < 50) for (const s of [1, -1]) { g.fillStyle = "#FFFFFF"; g.font = `800 ${4.4 * k}px ${FT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(50 - Math.abs(y)), X(y), H / 2 + s * 17 * k); } } for (let y = -49; y < 50; y++) for (const s of [1, -1]) line(X(y), H / 2 + s * 6.67 * k - 1.5, X(y), H / 2 + s * 6.67 * k + 1.5, 1);
    g.strokeStyle = "#FFFFFF"; g.lineWidth = 3; g.strokeRect(X(-60), Z0, 120 * k, 2 * hz); football(g, W / 2, H / 2, 30, 0);
}
function game(g, W, H) {   // the runner, ball tucked away
    ground(g, W, H, { bg: BRICK, cut: "#6B1719", sun: ORANGE, foot: WINE, line: GOLD, words: ["FULL", "GAME"], x: 118, y: 156 }); for (const [y, a, b] of [[190, 2, 36], [216, 8, 46], [242, 0, 30]]) path(g, CREAM, 5, [[a, y], [b, y]]);
    kid(g, { head: [130, 104, 0.1], hair: "curl", no: "", body: [[116, 150], [92, 206]], armB: [[126, 150], [160, 162], [186, 138]], legB: [[90, 214], [56, 240], [26, 232]], footB: [22, 230, 1.2], legA: [[98, 216], [138, 234], [134, 282]], footA: [134, 292, 0.05], armA: [[106, 150], [92, 188], [124, 194]] }, { ink: INK, kit: CREAM, trim: ORANGE, shoe: GOLD }); football(g, 128, 186, 24, -0.4); helmet(g, 130, 104, CREAM, ORANGE); foot(g);
}
function drill(g, W, H) {   // the throw, the clock behind it
    ground(g, W, H, { bg: ORANGE, cut: "#C4551A", sun: CREAM, foot: WINE, line: GOLD, words: ["TWO MINUTE", "DRILL"], x: 120, y: 152 }); for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; path(g, BRICK, i % 3 ? 4 : 8, [[120 + Math.cos(a) * 84, 152 + Math.sin(a) * 84], [120 + Math.cos(a) * (i % 3 ? 91 : 76), 152 + Math.sin(a) * (i % 3 ? 91 : 76)]]); }
    kid(g, { head: [112, 112, -0.05], hair: "curl", no: "", body: [[104, 160], [102, 220]], armB: [[118, 160], [152, 158], [176, 134]], legB: [[96, 228], [78, 264], [58, 300]], footB: [54, 306, 0.2], legA: [[110, 228], [132, 262], [136, 304]], footA: [138, 310, 0], armA: [[88, 158], [58, 132], [66, 92]] }, { ink: INK, kit: BRICK, trim: CREAM, shoe: CREAM }); football(g, 66, 74, 25, -0.5); helmet(g, 112, 112, BRICK, CREAM); foot(g);
}
function extra(g, W, H) {   // the catch at the back of the end zone
    ground(g, W, H, { bg: WINE, cut: "#2C090C", sun: BRICK, foot: INK, line: ORANGE, words: ["OVERTIME"], x: 122, y: 156 }); path(g, GOLD, 8, [[34, 40], [34, 150], [206, 150], [206, 40]]); path(g, GOLD, 8, [[120, 150], [120, 300]]);
    kid(g, { head: [118, 126, -0.1], hair: "curl", no: "", body: [[114, 172], [110, 230]], armB: [[126, 170], [148, 126], [142, 84]], legB: [[104, 238], [74, 258], [56, 290]], footB: [54, 294, 0.9], legA: [[118, 238], [146, 262], [136, 300]], footA: [138, 306, 0.5], armA: [[100, 170], [94, 124], [112, 82]] }, { ink: "#120304", kit: GOLD, trim: BRICK, shoe: CREAM }); football(g, 128, 62, 27, -0.25); helmet(g, 118, 126, GOLD, BRICK); swoosh(g, CREAM, 4, 128, 62, 42, -2.6, -1.9); foot(g);
}
function club(g, W, H) {   // the ball between the posts
    ground(g, W, H, { bg: BRICK, cut: WINE, sun: CREAM, foot: WINE, line: GOLD, words: ["HARBOR", "GRIDIRON"], x: 120, y: 152, r: 100 }); for (let i = 0; i < 18; i++) { const a = (i * TAU) / 18, w = 0.032; shape(g, i % 2 ? ORANGE : BRICK, [[120 + Math.cos(a - w) * 72, 152 + Math.sin(a - w) * 72], [120 + Math.cos(a + w) * 72, 152 + Math.sin(a + w) * 72], [120 + Math.cos(a) * 98, 152 + Math.sin(a) * 98]]); }
    football(g, 120, 152, 78, -0.5); for (const [y, c, w] of [[256, ORANGE, 9], [276, GOLD, 7]]) path(g, c, w, Array.from({ length: 41 }, (_, i) => [i * 6, y + 7 * Math.sin(i * 0.62 + y)])); foot(g);
}
export function ridgeArt(names) {
    return { name: names.put(1000, 150, nameOf({ t: "RIPTIDE STADIUM", bg: ["#8E2A1C", "#4A1014", "#24080A"], halo: "#D9562A", sea: "255,150,70", line: GOLD, lit: "#FF9A3C", shade: "#5E1512", ball: football })), crowd: names.put(1000, 150, crowdOf({ bg: ["#2C090C", "#5A1618"], c: [ORANGE, "#C23B24", "#F7C99A", "#8E2A1C", "#E8604A"], flag: [WINE, ORANGE, CREAM] })), led: names.put(1000, 28, ledOf([["RIPTIDE STADIUM", WINE, "#FFFFFF"], ["HARBOR GRIDIRON", ORANGE, INK], ["SHOW YOUR WORK", "#0F6E54", "#FFFFFF"], ["MAKE SOME NOISE", CREAM, WINE]])),
        b1: flag(names, game), b2: flag(names, drill), b3: flag(names, extra), b4: flag(names, club), tickets: names.put(180, 40, small("SCARVES", WINE, ORANGE)), pitch: names.put(480, 300, field), plate: names.put(180, 27, small("RIPTIDE STADIUM", WINE, ORANGE)) };
}
