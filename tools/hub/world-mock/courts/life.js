/* Mock-up only (Dec 24 2026): students playing on the four new places, made-up first names, the site's own characters (js/buddy.js). What they hold sits in their hands: the hand's place comes from the pose itself. */
import * as G from "/js/shape3d.js?v=2";
import * as Buddy from "/js/buddy.js?v=2";
import { kit } from "../town/bits.js";
import { onSand, onTennis, onDiamond, onTrack, BASEBALL } from "./plan.js";
import { volleyBall, tennisBall, baseBall, racket, bat, mitt } from "./courts.js";
/** Tops and shorts by js/buddy.js COLORS: 0 navy, 2 amber, 9 white. */
const look = (seed, top, bottom, hair, hat = 0) => { const o = Buddy.parse(Buddy.seedLook(seed)); Object.assign(o, { t: 3, u: top, b: 1, v: bottom, f: 0, w: 9, a: hat, k: top === 9 ? 0 : top, g: 0, x: 0, e: 0, m: 0 }); if (hair != null) o.h = hair; return Buddy.stringify(o); };
const amber = (n, h, hat) => look(n, 2, 0, h, hat), navy = (n, h, hat) => look(n, 0, 9, h, hat), pose = (d) => Object.assign(Buddy.poseAt("", 0, 1.2), d), toward = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const P = {
    run: (e = 1) => pose({ pos: [0, 1.5, 0], spine: [14, 0, 0], neck: [-10, 0, 0], lSh: [38 * e, 0, 12], lEl: [-70, 0, 0], rSh: [-42 * e, 0, -12], rEl: [-70, 0, 0], lFt: [5.1, e > 0 ? 7 : 13, 13 * e], lToe: e > 0 ? -10 : 50, rFt: [-5.1, e > 0 ? 13 : 7, -14 * e], rToe: e > 0 ? 50 : -10 }),
    ready: pose({ pos: [0, -2.6, 0], spine: [10, 0, 0], neck: [-8, 0, 0], lSh: [-22, 0, 22], rSh: [-22, 0, -22], lEl: [-40, 0, 0], rEl: [-40, 0, 0], lFt: [8, 4.2, 1], rFt: [-8, 4.2, 1] }),
    bump: pose({ pos: [0, -4.4, 0], spine: [16, 0, 0], neck: [-22, 0, 0], lSh: [-62, 0, -16], rSh: [-62, 0, 16], lEl: [-4, 0, 0], rEl: [-4, 0, 0], lFt: [9, 4.2, 5], rFt: [-9, 4.2, -5], mouth: 1 }),
    block: pose({ pos: [0, 17, 0], spine: [-3, 0, 0], neck: [-14, 0, 0], shr: 2.4, lSh: [-24, 0, 146], rSh: [-24, 0, -146], lEl: [-8, 0, -4], rEl: [-8, 0, 4], lFt: [5.1, 21, -4], rFt: [-5.1, 19, -7], lToe: 34, rToe: 38, mouth: 1 }),
    serve: pose({ pos: [0, 5, 0], spine: [-8, 14, 0], neck: [-16, 0, 0], shr: 2, lSh: [-40, 0, 112], lEl: [-10, 0, 0], rSh: [-26, 0, -140], rEl: [-10, 0, 8], lFt: [5.1, 8, 7], rFt: [-5.1, 8, -7], lToe: 24, rToe: 24, mouth: 1 }),
    racquet: pose({ pos: [0, -3.4, 0], spine: [12, 0, 0], neck: [-10, 0, 0], lSh: [-46, 0, 6], rSh: [-46, 0, -30], lEl: [-46, 0, 0], rEl: [-26, 0, 0], lFt: [9, 4.2, 2], rFt: [-9, 4.2, 2] }),
    batter: pose({ pos: [0, -2, 0], spine: [6, -10, 0], neck: [-4, 60, 0], lSh: [-23, 0, -91], lEl: [0, 0, 0], rSh: [10, 0, -40], rEl: [-148, 0, 44], lFt: [9, 4.2, 1], rFt: [-9, 4.2, 1] }),
    pitch: pose({ pos: [0, -1.4, 5], spine: [12, -12, 0], neck: [-10, 8, 0], lSh: [-62, 0, 24], lEl: [-20, 0, 0], rSh: [-28, 0, -8], rEl: [-6, 0, 0], lFt: [5.1, 4.2, 17], rFt: [-5.1, 7, -12], rToe: 34 }),
    field: pose({ pos: [0, -5, 0], spine: [18, 0, 0], neck: [-18, 0, 0], lSh: [-52, 0, 20], rSh: [-40, 0, -20], lEl: [-22, 0, 0], rEl: [-34, 0, 0], lFt: [10, 4.2, 2], rFt: [-10, 4.2, 2] }),
    cheer: Buddy.poseAt("cheer", 0.46, 1.2), wave: Buddy.poseAt("wave", 0.95, 1.2), stand: pose({}),
};
/** Where a hand (l or r) is in the world for a student standing at [x, z], turned yaw; turn(v) the same for a direction. */
const hand = (ps, side, [x, z], yaw) => { const h = Buddy.skeleton(ps).P[side + "Hd"], c = Math.cos(yaw), s = Math.sin(yaw); return [x + h[0] * c + h[2] * s, h[1] + 2, z - h[0] * s + h[2] * c]; };
const turn = ([a, b, d], yaw) => G.unit([a * Math.cos(yaw) + d * Math.sin(yaw), b, -a * Math.sin(yaw) + d * Math.cos(yaw)]);

export function life(L) {
    const k = kit(), at = (lk, ps, p, q, y = 1) => { const yaw = toward(p, q); L.kid(lk, ps, p[0], p[1], yaw, y); return yaw; };
    { // sand volleyball, two on two: a pass going up on the near side, a block waiting at the net
        const a = onSand(-0.9, -4.6), b = onSand(2.5, -3), c = onSand(0.6, 0.75), d = onSand(-1.9, 4.8), ball = onSand(-0.5, -3.4); at(amber("Priya", 4), P.bump, a, ball, 2); at(amber("Cole", 1), P.run(), b, onSand(0.7, -0.7), 2); at(navy("June", 3), P.block, c, onSand(0.6, -4), 7); at(navy("Marcus", 0), P.ready, d, ball, 2); volleyBall(k, ball[0], 226, ball[1], 13);
    }
    { // tennis: a serve from the south end, and the student waiting for it
        const a = onTennis(4, -40.6), b = onTennis(-14, 37), y1 = at(navy("Lena", 8), P.serve, a, onTennis(-8, 20), 2), h = hand(P.serve, "r", a, y1); racket(k, h, turn([-0.3, 1, 0.16], y1), turn([0, -0.2, 1], y1)); tennisBall(k, h[0] + 8, 166, h[2] - 16, 5.4);
        const y2 = at(amber("Owen", 7), P.racquet, b, a, 2), g = hand(P.racquet, "r", b, y2); racket(k, g, turn([-0.72, 0.5, 0.48], y2), turn([0.5, 0, 0.86], y2), rgbNavy);
    }
    { // baseball: the pitch on its way, a runner leading off first, the fielders set
        const hm = BASEBALL.home, p = onDiamond(60.5 * Math.SQRT1_2, 60.5 * Math.SQRT1_2), bt = [hm[0] - 14 - 30, hm[1] - 14 + 30], yb = Math.PI * 1.25 - Math.PI / 2; L.kid(amber("Tess", 8, 1), P.batter, bt[0], bt[1], yb, 3); const h = hand(P.batter, "r", bt, yb); bat(k, h, turn([-0.32, 0.72, -0.62], yb), G.rgb("#E9CFA0"));
        at(navy("Ruby", 3, 1), P.pitch, [p[0] + 3, p[1] + 3], hm, BASEBALL.top + 0.8); baseBall(k, p[0] + (hm[0] - p[0]) * 0.52, 62, p[1] + (hm[1] - p[1]) * 0.52, 6.5); const f1 = onDiamond(8, 105); at(amber("Sami", 2, 1), P.run(), onDiamond(17, 90), onDiamond(90, 90), 3); for (const [n, s, q, r] of [["Gus", 0, f1, 3], ["Noor", 5, onDiamond(56, 108), 3], ["Dex", 1, onDiamond(106, 58), 3], ["Theo", 0, onDiamond(100, 13), 3], ["Wren", 8, onDiamond(128, 118), 2.4]]) { const yaw = at(navy(n, s, 1), P.field, q, hm, r); mitt(k, hand(P.field, "l", q, yaw)); }
        const c = [hm[0] + 32, hm[1] + 32], yc = at(navy("Bo", 5, 1), P.field, c, p, 3); mitt(k, hand(P.field, "l", c, yc));
    }
    { // the track: four runners, a friend past the line
        const end = (i) => onTrack(40, i); [["Dev", 0, 17.6, 1], ["Faye", 3, 19.2, -1], ["Hugo", 7, 16.4, 1], ["Iris", 4, 18.1, -1]].forEach(([n, h, m, e], i) => at(i % 2 ? navy(n, h) : amber(n, h), P.run(e), onTrack(m, i + 1), end(i + 1), 3.4)); at(amber("Max", 2), P.cheer, [-128, -2196], onTrack(19, 2), 1);
    }
    at(navy("Ada", 6), P.stand, [790, -900], [1000, -905]); at(amber("Finn", 1), P.wave, [868, -920], [790, -900]); L.add(k);
}
const rgbNavy = G.mul(G.rgb("#1E3E7E"), 0.85);
