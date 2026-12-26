/* Mock-up only (Dec 24 2026): how a game at each of the three places could look to a student. Pictures, not games: the details come later, with Eddie. Every number is from numbers.js (check.mjs).
   piece(id, state): what the moment adds to the island (scene.js takes it as one more piece). GAMES[id]: its words, labels and view. state: ask | right | wrong. */
import * as G from "/js/shape3d.js?v=2";
import { flat, tube, ell, lathe, ring } from "/js/coastSkin.js?v=10";
import { kit } from "/js/townKit.js?v=9";
import { NUM as N } from "./numbers.js";
import { BANK } from "/js/fairPutt.js?v=8";
import { TRACK, driver } from "/js/fairKart.js?v=12";
import { kart } from "/js/fairKartParts.js?v=7";
import { POND } from "/js/fairMidway.js?v=7";
const { rgb, mul, WORLD, turned, D2R } = G, AMBER = rgb("#F2B33D"), GOOD = rgb("#46D08A"), BAD = rgb("#FF6B5E"), SKY = rgb("#8FD0FF"), WHITE = rgb("#FFFFFF"), num = (n) => String(n).replace("-", "−");

/* ---------- the bank shot ---------- */
const B = N.bank, sq = ([x, y], h = 3) => [BANK.o[0] + (BANK.ax[0] * x + BANK.ay[0] * y) * BANK.u, h, BANK.o[1] + (BANK.ax[1] * x + BANK.ay[1] * y) * BANK.u];
/** The ball's way as dots of light, from p to q. */
const dots = (k, p, q, c, gap = 13, r = 3.2) => { const L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.floor(L / gap); for (let i = 1; i < n; i++) { const t = i / n; k.b.put("lamp", ell(G.lerp(p, q, t), [r, r, r], c, { nu: 8, nv: 6 })); } };
const dashes = (k, p, q, c, on = 14, off = 10) => { const L = Math.hypot(q[0] - p[0], q[2] - p[2]), F = turned(WORLD, [0, Math.atan2(q[0] - p[0], q[2] - p[2]) / D2R, 0]), f = flat(); for (let s = 0; s < L - on; s += on + off) f.beam(G.lerp(p, q, (s + on / 2) / L), F, [1.6, 0.6, on / 2], c, 0); k.b.put("lamp", f); };
function bank(st) {
    const k = kit(), Y = 9; if (st === "ask") { k.b.put("lamp", ring(sq(B.ball, 5), WORLD, 13, 1.6, AMBER, { nu: 6, nv: 28 })); return k; }
    const aim = st === "right" ? B.image : B.wrong, col = st === "right" ? GOOD : BAD, hx = B.ball[0] + ((B.rail - B.ball[1]) * (aim[0] - B.ball[0])) / (aim[1] - B.ball[1]), hit = [hx, B.rail], end = st === "right" ? B.cup : [B.cup[0], B.passes];
    dots(k, sq(B.ball, Y), sq(hit, Y), col); dots(k, sq(hit, Y), sq(end, Y), col); dashes(k, sq(hit, 26), sq(aim, 26), SKY); k.b.put("lamp", ell(sq(end, 11), [8, 8, 8], WHITE, { nu: 14, nv: 10 }));
    // the mirror image of the cup, standing past the rail: a ring and a flag of light
    k.b.put("lamp", ring(sq(aim, 26), WORLD, 15, 2, SKY, { nu: 6, nv: 28 }), tube([sq(aim, 26), sq(aim, 92)], 1.4, SKY, { nu: 6, nv: 1 })); { const f = flat(), p = sq(aim, 92), a = BANK.ax; f.quad(p, [p[0] + a[0] * 30, 82, p[2] + a[1] * 30], [p[0], 72, p[2]], [p[0], 72, p[2]], SKY, { out: [0, 0, 1] }).quad(p, [p[0] + a[0] * 30, 82, p[2] + a[1] * 30], [p[0], 72, p[2]], [p[0], 72, p[2]], SKY, { out: [0, 0, -1] }); k.b.put("lamp", f); }
    return k;
}

/* ---------- drive the graph ---------- */
const g = N.graph, M = 30, road = (m, side = 0, up = 0) => { const t = TRACK.along(m * M), p = TRACK.at(t), d = TRACK.dir(t); return [p[0] - d[1] * side, p[1] + up, p[2] + d[0] * side]; }, facing = (m) => { const d = TRACK.dir(TRACK.along(m * M)); return Math.atan2(d[0], d[1]); };
const whereIs = (st) => (st === "ask" ? 0 : st === "right" ? g.right[3] : g.wrong[3]);
function drive(st) {
    const k = kit(), at = whereIs(st), col = st === "right" ? GOOD : BAD; kart(k, ...road(Math.max(at, 0.01), 0), facing(Math.max(at, 0.01)), "#F2B33D", 7);
    if (st !== "ask") { for (let m = 1; m < g.right[1]; m += 1) k.b.put("lamp", ell(road(m, -34, 3), [4, 2, 4], st === "right" ? GOOD : AMBER, { nu: 8, nv: 5 })); for (let m = Math.min(at, g.right[1]) + 1; m < Math.max(at, g.right[1]); m += 1) k.b.put("lamp", ell(road(m, -34, 3), [4, 2, 4], col, { nu: 8, nv: 5 }));
        const post = (m, c) => { const a = road(m, -96), b = road(m, 96); k.b.put("lamp", tube([[a[0], a[1] + 2, a[2]], [b[0], b[1] + 2, b[2]]], 2.4, c, { nu: 5, nv: 1 })); }; post(g.right[1], AMBER); post(g.right[3], st === "right" ? GOOD : SKY); }
    return k;
}

/* ---------- the duck pond ---------- */
const D = N.ducks, duck = (n) => POND.ducks.find((d) => d.n === n).at;
function pond(st) { const k = kit(), pick = st === "wrong" ? D.wrong : D.right, c = st === "ask" ? AMBER : st === "right" ? GOOD : BAD; for (const n of pick) { const [x, y, z] = duck(n); k.b.put("lamp", ring([x, y - 13, z], WORLD, 21, 1.8, c, { nu: 6, nv: 28 })); } return k; }
void lathe; void mul;

export const piece = (id, st) => ({ build: () => ({ bank, drive, pond })[id](st), life(L) { if (id === "drive") driver(L, { nm: "Avery", s: Math.max(whereIs(st), 0.01) * M, a: 0, hat: "navy" }); } });
const step = "2 of 5", pad = ["7", "8", "9", "⌫", "4", "5", "6", "−", "1", "2", "3", ".", "0", "/", "√", "π"];
export const GAMES = {
    bank: { title: "Bank Shot", place: "Castaway Greens", view: { p: [1240, 380, 1260], t: [1240, 0, 740], fov: 44 }, only: "putt", step: "Putt " + step,
        labels: (st) => [...[0, 2, 4, 6, 8, 10].map((x) => ({ at: sq([x, 0], 6), t: x, k: "tick", dy: 15 })), ...[1, 2, 3, 4, 5].map((y) => ({ at: sq([0, y], 6), t: y, k: "tick", dx: -44 })), { at: sq([2.6, 5], 10), t: "Rail: y = 5", k: "note", dy: -20 }, { at: sq(B.ball, 8), t: st === "ask" ? "Ball (1, 1)" : "Start (1, 1)", k: "sky", dy: 34 }, ...(st === "ask" ? [{ at: sq(B.cup, 8), t: "Cup (10, 3)", k: "amb", dx: 78, dy: 8 }] : st === "right" ? [{ at: sq(B.image, 92), t: "Mirror image (10, 7)", k: "sky", dy: -20 }, { at: sq(B.hit, 20), t: "(7, 5)", k: "note", dy: -30 }] : [{ at: sq(B.wrong, 92), t: "Your point (10, 8)", k: "sky", dy: -20 }, { at: sq(B.cup, 8), t: "Cup", k: "amb", dx: 50, dy: -10 }])],
        ui: (st) => ({ ask: { task: "The crab is in the way, so bank the ball off the far rail. <b>Aim at the cup's mirror image.</b>", sub: "Reflect the cup over the line y = 5. Where is its mirror image?", fields: [["x", B.image[0], ""], ["y", B.image[1], ""]], pad, go: "Putt" },
            right: { end: ["In the cup!", "The cup is <b>2 squares</b> in front of the rail, so its mirror image is <b>2 squares</b> behind it.", "(10, 3) reflects over y = 5 to (10, 7)"] }, wrong: { end: ["Close, but it rolled by", "You aimed 3 squares behind the rail. The ball missed the cup by <b>1 square</b>.", "Tip: count the squares from the cup to the rail. Go the same number past it."] } })[st], },
    drive: { title: "Drive the Graph", place: "Kart track", view: "kartRun", only: "kart", step: "Lap " + step, graph: true,
        labels: (st) => [{ at: road(0.01, 0, 0), t: "Start: 0 m", k: "sky", dx: -86, dy: 26 }, ...(st === "ask" ? [] : [{ at: road(g.right[1], 100, 4), t: "24 m: wait 3 s", k: "note", dy: -8 }, { at: road(g.right[3], 100, 4), t: "44 m", k: "amb", dy: 24 }, ...(st === "wrong" ? [{ at: road(g.wrong[3], 0, 110), t: "Your kart: 20 m", k: "red", dy: -14 }] : [])])],
        ui: (st) => ({ ask: { task: "<b>Your crew's plan:</b> drive 6 meters each second for 4 seconds. Wait 3 seconds. Then drive 4 meters each second for 5 seconds.", sub: "How far along the track is the kart at each time? It drives exactly what you enter.", fields: [["At 4 s", g.right[1], "m"], ["At 7 s", g.right[2], "m"], ["At 12 s", g.right[3], "m"]], pad, go: "Drive", line: g.right },
            right: { end: ["Right on the plan!", "It drove 24 m, stood still while the line was <b>flat</b>, then drove 20 m more.", "24 + 5 × 4 = 44 meters along the track"], line: g.right }, wrong: { end: ["The kart backed up", "Your line went <b>down</b> from 24 to 20, so the kart rolled back 4 m. 5 × 4 is only the last part.", "Tip: the last part starts at 24, not at 0."], line: g.wrong } })[st], },
    pond: { title: "Duck Harbor", place: "The midway", view: "midwayPond", only: "midway", step: "Scoop " + step,
        labels: () => [], ui: (st) => ({ ask: { task: "Scoop <b>3 ducks</b> that add up to <b class='n'>−6</b>.", sub: "Tap your ducks, then scoop to see the total.", picks: D.right, go: "Scoop" },
            right: { end: ["That's −6!", "Start at −9. Go up 5 to −4. Go down 2 more.", "−9 + 5 + (−2) = −6"], picks: D.right }, wrong: { end: ["Those add up to 4", "If you got −14 for −9 + 5: start at −9 and go <b>up</b> 5. That lands on <b>−4</b>.", "Tip: from −4, go down 2 more to reach −6."], picks: D.wrong } })[st], },
};
void num;
