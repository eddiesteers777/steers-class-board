/* Mock-up only (Dec 24 2026): six games for Harbor Park, each drawn on the real field or court. Every number in here is worked out from the others below and checked again by
   check.mjs. state: ask (what the student sees), right, wrong (a common mistake, and what it does). */
import * as G from "/js/shape3d.js?v=2";
import * as Buddy from "/js/buddy.js?v=3";
import { flat, tube, ell, lathe } from "/js/coastSkin.js?v=10";
import { kit } from "../town/bits.js";
import { SQ, MT, FIELD, COURT, onField, onCourt } from "./plan.js";
import { paintLine, paintArc, paintDisc, soccerBall, basketBall, RIM } from "./park.js";
import { NUM } from "./numbers.js";
const { rgb, mul, tint, TAU, D2R } = G, AMB = rgb("#F2B33D"), SKY = rgb("#8FD0FF"), WHT = rgb("#FFFFFF"), RED = rgb("#FF6B5E"), GRN = rgb("#46D08A");

/* ---------- players: a jersey, shorts and sneakers in a team's colors ---------- */
const look = (seed, top, bottom, hair) => { const o = Buddy.parse(Buddy.seedLook(seed)); Object.assign(o, { t: 3, u: top, b: 1, v: bottom, f: 0, w: 9, a: 0, g: 0, x: 0, e: 0, m: 0 }); if (hair != null) o.h = hair; return Buddy.stringify(o); };
const GOLDS = ["Ana", "Theo", "Mina", "Omar"].map((n, i) => look(n, 2, 0, [0, 3, 6, 8][i])), KEEPER = look("Rex", 4, 8, 1), YOU = look("Avery", 2, 0, 4);
const pose = (d, t = 1.2) => Object.assign(Buddy.poseAt("", 0, t), d);
const P = {
    stand: pose({}), ready: pose({ pos: [0, -2.6, 0], spine: [10, 0, 0], neck: [-8, 0, 0], lSh: [-22, 0, 22], rSh: [-22, 0, -22], lEl: [-40, 0, 0], rEl: [-40, 0, 0], lFt: [8, 4.2, 1], rFt: [-8, 4.2, 1] }),
    run: pose({ pos: [0, 1.5, 0], spine: [14, 0, 0], neck: [-10, 0, 0], lSh: [38, 0, 12], lEl: [-70, 0, 0], rSh: [-46, 0, -12], rEl: [-70, 0, 0], lFt: [5.1, 7, 13], lToe: -10, rFt: [-5.1, 13, -14], rToe: 50 }),
    kick: pose({ pos: [0, 0.6, -1], spine: [-6, 10, 0], neck: [6, 0, 0], lSh: [-30, 0, 46], lEl: [-20, 0, 0], rSh: [30, 0, -40], rEl: [-20, 0, 0], lFt: [5.1, 4.2, -2], rFt: [-4, 14, 17], rToe: 24 }),
    shoot: pose({ pos: [0, 5, 0], spine: [-4, 0, 0], neck: [-12, 0, 0], shr: 2, lSh: [-150, 0, 16], lEl: [-24, 0, 0], rSh: [-160, 0, -10], rEl: [-14, 0, 0], lFt: [5.1, 9, 0], rFt: [-5.1, 9, 0], lToe: 26, rToe: 26, mouth: 1 }),
    keep: pose({ pos: [0, -4, 0], spine: [12, 0, 0], neck: [-10, 0, 0], lSh: [-20, 0, 74], rSh: [-20, 0, -74], lEl: [-24, 0, 20], rEl: [-24, 0, -20], lFt: [11, 4.2, 1], rFt: [-11, 4.2, 1] }),
    throw: pose({ pos: [0, 0, 2], spine: [12, 0, 0], neck: [-8, 0, 0], lSh: [-84, 0, 10], rSh: [-84, 0, -10], lEl: [-6, 0, 0], rEl: [-6, 0, 0], lFt: [5.1, 4.2, 8], rFt: [-5.1, 6, -8], rToe: 20 }),
    cheer: Buddy.poseAt("cheer", 0.46, 1.2), oops: Buddy.poseAt("oops", 0.6, 1.2), catch: pose({ spine: [4, 0, 0], lSh: [-78, 0, 16], rSh: [-78, 0, -16], lEl: [-34, 0, 0], rEl: [-34, 0, 0], lFt: [5.1, 7, 12], rFt: [-5.1, 12, -12], rToe: 46, mouth: 1 }),
};
const toward = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);

/* ---------- marks: a dotted trail, an arrow on the ground, soft shadows under what stands on it ---------- */
function shade(L, x, z, r, y = 3.2, a = 0.42) { const T = L.T; if (!shade.t) { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, "rgba(5,12,30,1)"); q.addColorStop(1, "rgba(5,12,30,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); shade.t = new T.CanvasTexture(c); } const q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute([-r, -r, 0, r, -r, 0, r, r, 0, -r, r, 0], 3)); q.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); q.setIndex([0, 1, 2, 0, 2, 3]); const m = new T.Mesh(q, new T.MeshBasicMaterial({ map: shade.t, transparent: true, depthWrite: false, opacity: a })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); L.g.add(m); }
const person = (L, lk, ps, [x, z], yaw, y = 1) => { shade(L, x, z, 34); return L.kid(lk, ps, x, z, yaw, y); };
const dots = (k, pts, r, c, gap = 24) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(d / gap)); for (let j = 0; j < n; j++) { const p = G.lerp(a, b, j / n); k.b.put("lamp", ell(p, [r, r, r], c, { nu: 10, nv: 8 })); } } };
const arrow = (f, a, b, c, w = 7, y = 3.4) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], e = [b[0] - u[0] * 26, b[1] - u[1] * 26], n = [-u[1], u[0]]; paintLine(f, a[0], a[1], e[0], e[1], w, y, c); f.quad([e[0] + n[0] * 15, y, e[1] + n[1] * 15], [e[0] - n[0] * 15, y, e[1] - n[1] * 15], [b[0], y, b[1]], [b[0], y, b[1]], c, { out: [0, 1, 0] }); };
const spot = (f, [x, z], c, r = 27) => { paintDisc(f, x, z, r, 3.1, mul(c, 0.36)); paintArc(f, x, z, r, 0, TAU, 6, 3.3, c); };
const arcTo = (a, b, top, n = 34) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, m = G.lerp(a, b, t); return [m[0], m[1] + top * 4 * t * (1 - t), m[2]]; });

/* ---------- the grids ---------- */
function fieldGrid(f) { const c = mul(tint(rgb("#7DB457"), WHT, 0.5), 0.8); for (let x = -8; x <= 8; x++) { const [a, z0] = onField(x, -5), [, z1] = onField(x, 5); paintLine(f, a, z0, a, z1, x ? 2.2 : 8, x ? 2.3 : 2.8, x ? c : AMB); } for (let y = -5; y <= 5; y++) { const [x0, z] = onField(-8, y), [x1] = onField(8, y); paintLine(f, x0, z, x1, z, y ? 2.2 : 8, y ? 2.3 : 2.8, y ? c : AMB); } }
const fieldTicks = () => [...[-8, -6, -4, -2, 2, 4, 6, 8].map((x) => ({ at: [...onField(x, 0)], t: x, k: "tick", dy: 15 })), ...[-4, -2, 2, 4].map((y) => ({ at: [...onField(0, y)], t: y, k: "tick", dx: -17 }))].map((q) => ({ ...q, at: [q.at[0], 3, q.at[1]], t: String(q.t).replace("-", "−") }));
function courtGrid(f, y0 = 10, y1 = 20) { const c = tint(rgb("#4C86BE"), WHT, 0.55); for (let x = 0; x <= 12; x++) { const [a, z0] = onCourt(x, y0), [, z1] = onCourt(x, y1); paintLine(f, a, z0, a, z1, 1.7, 3, c); } for (let y = y0; y <= y1; y++) { const [x0, z] = onCourt(0, y), [x1] = onCourt(12, y); paintLine(f, x0, z, x1, z, 1.7, 3, c); } }
const g3 = ([x, z], y = 3) => [x, y, z];

/** A few students in the park, for the pictures of the place itself. */
export function life(L) {
    const k = kit(), at = (lk, ps, p, q, y) => person(L, lk, ps, p, toward(p, q), y); const b = [-560, -1420], c = onCourt(8.6, 13.6), h = onCourt(6, 18);
    at(YOU, P.run, [-640, -1395], b); at(GOLDS[1], P.run, [-420, -1590], b); at(GOLDS[2], P.ready, [-330, -1330], b); at(GOLDS[0], P.run, [-930, -1560], b); at(KEEPER, P.keep, [FIELD.x[1] - 34, FIELD.cz], [-900, FIELD.cz]); soccerBall(k, b[0], 12, b[1], 11); shade(L, b[0], b[1], 17);
    at(GOLDS[3], P.shoot, c, h); at(look("Kai", 0, 9, 5), P.ready, onCourt(4.4, 15.2), c); at(look("Ivy", 0, 9, 2), P.cheer, onCourt(9.9, 15.6), c); { const m = [(c[0] + h[0]) / 2, 226, (c[1] + h[1]) / 2]; basketBall(k, ...m, 11); }
    at(look("Nia", 0, 9, 7), P.run, [18, -1130], [30, -1500]); at(look("Eli", 5, 0, 3), P.stand, [74, -1190], [18, -1130]); L.add(k);
}
export const GAMES = {
    /* ===== soccer field ===== */
    play: {
        title: "Set the Play", place: "Soccer field", cam: { p: [-750, 1010, -690], t: [-750, 0, -1420], fov: 60 },
        build(L, st) {
            const k = kit(), f = flat(), N = NUM.play, S = N.start, E = N.end, put = st === "wrong" ? N.wrongPut : E; fieldGrid(f); void L;
            S.forEach(([x, y], i) => { const p = onField(x, y), q = onField(...S[(i + 1) % 3]); paintLine(f, p[0], p[1], q[0], q[1], 3.6, 3, SKY); }); S.forEach((s) => spot(f, onField(...s), SKY));
            if (st === "ask") { S.forEach((s, i) => person(L, GOLDS[i], P.ready, onField(...s), Math.PI / 2)); E.slice(0, 2).forEach((s) => spot(f, onField(...s), AMB)); person(L, YOU, P.ready, onField(-0.55, -0.35), 0.6); }
            else { put.forEach((s, i) => { const p = onField(...s); spot(f, p, AMB); person(L, GOLDS[i], st === "right" ? (i ? P.run : P.kick) : i === 1 ? P.oops : P.run, p, i === 1 && st === "wrong" ? 0.2 : Math.PI / 2); }); person(L, YOU, st === "right" ? P.cheer : P.stand, onField(-0.55, -0.35), 0.6); }
            const path = [[0, 0], E[2], E[1], E[0]], hop = (a, b) => { const p = onField(...a), q = onField(...b); return [[p[0], 12, p[1]], [q[0], 12, q[1]]]; };
            if (st === "right") { for (let i = 1; i < 4; i++) dots(k, hop(path[i - 1], path[i]), 5, WHT, 26); const a = onField(...E[0]), b = onField(8.35, 0.9); dots(k, [[a[0], 12, a[1]], [b[0], 46, b[1]]], 5, AMB, 26); soccerBall(k, b[0] + 12, 52, b[1], 17); }
            else if (st === "wrong") { for (let i = 1; i < 3; i++) dots(k, hop(path[i - 1], path[i]), 5, WHT, 26); const o = onField(4.75, 4.86); dots(k, [g3(onField(...E[1]), 12), g3(o, 12)], 5, RED, 26); paintArc(f, ...onField(...E[1]), 32, 0, TAU, 7, 3.4, RED); soccerBall(k, o[0], 18, o[1], 17); shade(L, o[0], o[1], 24); }
            else { const o = onField(0, 0); soccerBall(k, o[0] + 22, 18, o[1] - 6, 16); shade(L, o[0] + 22, o[1] - 6, 24); }
            k.b.put("paint", f); L.add(k);
        },
        labels(st) {
            const N = NUM.play, up = (p, t, k, dy = -64) => ({ at: g3(onField(...p), 60), t, k, dy }), S = ["A", "B", "C"], out = fieldTicks();
            if (st === "ask") return [...out, ...N.start.map((p, i) => up(p, S[i], "sky")), up(N.end[0], "A′", "amb", 0), up(N.end[1], "B′", "amb", 0)];
            if (st === "right") return [...out, ...N.start.map((p, i) => up(p, S[i], "sky", 24)), ...N.end.map((p, i) => up(p, S[i] + "′ " + pt(p), "amb"))];
            return [...out, ...N.start.map((p, i) => up(p, S[i], "sky", 24)), ...N.wrongPut.map((p, i) => up(p, S[i] + "′ " + pt(p), i === 1 ? "red" : "amb")), { at: g3(onField(...N.end[1]), 3), t: "The pass went to " + pt(N.end[1]), k: "note", dy: -30 }];
        },
        ui: (st) => ({ step: "Play 2 of 5", task: "Reflect the play across the <b>y-axis</b>.", sub: st === "ask" ? "Tap the grass where each runner should go." : "", tiles: st === "ask" ? [["A′", "placed"], ["B′", "placed"], ["C′", "tap the field"]] : null, go: "Run the play", wait: st === "ask",
            end: st === "right" ? ["GOAL!", "Across the y-axis, <b>x changes sign</b> and y stays the same.", "(x, y) → (−x, y)"] : st === "wrong" ? ["Nobody was there", "B went to (−4, −4). That flips it over the <b>x-axis</b>.", "Which number changes sign across the y-axis?"] : null }),
    },
    stripe: {
        title: "Stripe Pass", place: "Soccer field", cam: { p: [-660, 820, -760], t: [-660, 0, -1470], fov: 52 },
        build(L, st) {
            const k = kit(), f = flat(), N = NUM.stripe, M = onField(N.m, N.my), Q = onField(N.n, N.ny), A = onField(N.from[0], N.from[1]), B = onField(N.to[0], N.to[1]);
            for (const x of [N.m, N.n]) { const [a, z0] = onField(x, -4.7), [, z1] = onField(x, 4.7); paintLine(f, a, z0, a, z1, 8, 3, SKY); for (const y of [3.5, 3.8]) { const [, z] = onField(x, y); paintLine(f, a - 13, z + 9, a, z - 5, 5, 3.1, SKY); paintLine(f, a, z - 5, a + 13, z + 9, 5, 3.1, SKY); } }
            dots(k, [g3(A, 10), g3(Q, 10)], 5, WHT, 24); paintArc(f, M[0], M[1], 74, Math.PI - N.given * D2R, Math.PI, 7, 3.3, AMB); paintArc(f, Q[0], Q[1], 74, 0, N.answer * D2R, 7, 3.3, st === "wrong" ? RED : AMB);
            person(L, GOLDS[0], P.stand, [A[0] - 10, A[1] + 6], toward(A, Q)); person(L, YOU, st === "ask" ? P.ready : P.kick, [Q[0] - 34, Q[1] + 18], toward(Q, B)); person(L, GOLDS[2], st === "right" ? P.cheer : st === "ask" ? P.ready : P.oops, B, toward(B, Q));
            if (st === "ask") { soccerBall(k, Q[0], 17, Q[1], 15); shade(L, Q[0], Q[1], 22); } else { const w = st === "right", a = (w ? N.answer : N.wrong) * D2R, len = w ? Math.hypot(B[0] - Q[0], B[1] - Q[1]) - 42 : 400, e = [Q[0] + Math.sin(a) * len, Q[1] + Math.cos(a) * len]; dots(k, [g3(Q, 10), g3(e, 10)], 5.4, w ? AMB : RED, 24); soccerBall(k, e[0], 17, e[1], 15); shade(L, e[0], e[1], 22); if (!w) paintLine(f, Q[0], Q[1], B[0], B[1], 3, 3, tint(rgb("#7DB457"), WHT, 0.6)); }
            k.b.put("paint", f); L.add(k);
        },
        labels(st) { const N = NUM.stripe, on = (x, y, a, r) => { const [p, q] = onField(x, y); return [p + Math.sin(a) * r, 4, q + Math.cos(a) * r]; }; return [{ at: on(N.m, N.my, Math.PI - (N.given / 2) * D2R, 118), t: N.given + "°", k: "big" }, { at: on(N.n, N.ny, (N.answer / 2) * D2R, 122), t: st === "ask" ? "?" : (st === "right" ? N.answer : N.wrong) + "°", k: st === "wrong" ? "big red" : "big amb" }, { at: g3(onField(N.m, 4.35)), t: "stripe 1", k: "tick" , dx: -46 }, { at: g3(onField(N.n, 4.35)), t: "stripe 2", k: "tick", dx: -46 }]; },
        ui: (st) => ({ step: "Pass 3 of 5", task: "The stripes are <b>parallel</b>. Keep the ball going in a straight line to your teammate.", sub: st === "ask" ? "What angle do you kick, measured from stripe 2?" : "", field: ["Kick angle", st === "wrong" ? "62" : "118", "°"], pad: st === "ask", go: "Pass",
            end: st === "right" ? ["Right to your teammate!", "The matching angle at stripe 2 is <b>62°</b>. Yours is next to it on a straight line.", "180° − 62° = 118°"] : st === "wrong" ? ["Wrong way", "62° is the angle on the <b>other side</b> of the pass.", "Two angles on a straight line add up to what?"] : null }),
    },
    keeper: {
        title: "Read the Keeper", place: "Soccer field", cam: { p: [-1004, 112, -1485], t: [-1430, 70, -1485], fov: 50 },
        build(L, st) {
            const k = kit(), X = FIELD.x[0], Z = FIELD.cz; person(L, KEEPER, P.keep, [X + 26, Z + (st === "ask" ? 0 : -88)], Math.PI / 2);
            const b = [X + 238, Z]; soccerBall(k, b[0], 12, b[1], 11); shade(L, b[0], b[1], 17, 3.2);
            if (st !== "ask") { const e = [X - 40, 62, Z]; void e; const spots = NUM.keeper.dots; spots.forEach(([a, y]) => soccerBall(k, X - 26 - (a * a) / 400, y, Z + a, 6.4)); }
            L.add(k);
        },
        labels(st) { const N = NUM.keeper, X = FIELD.x[0], Z = FIELD.cz, w = 100; return [["LEFT", N.data[0], 1], ["MIDDLE", N.data[1], 0], ["RIGHT", N.data[2], -1]].map(([t, n, s], i) => ({ box: [[X, 128, Z + s * w + w / 2], [X, 4, Z + s * w - w / 2]], t: "", k: "zone" + (i === 1 ? " on" : "") })).concat(st === "ask" ? [["LEFT", N.data[0], 1], ["MIDDLE", N.data[1], 0], ["RIGHT", N.data[2], -1]].map(([t, n, s]) => ({ at: [X, 128, Z + s * w], t: `${t}<b>${n}</b><u>${tally(n)}</u>`, k: "cnt", dy: -50 })).concat({ at: [X, 128, Z], t: "Where the keeper went, last 20 kicks", k: "note", dy: -112 }) : [{ at: [X, 128, Z], t: N.went + " in", k: "big amb", dy: -34 }, { at: [X, 128, Z - w], t: N.kicks - N.went + " saved", k: "big", dy: -34 }]); },
        ui: (st) => ({ step: "Round 1 of 4", task: "The board shows where the keeper went on the <b>last 20 kicks</b>.", sub: "Pick one spot for all 60 of your kicks. Predict how many go in.", field: ["Aim: Middle. Goals out of 60", st === "wrong" ? "9" : "51", ""], pad: st === "ask", go: "Take 60 kicks",
            end: st === "right" ? ["49 of 60 went in", "Your model: 17 out of 20 is <b>85%</b>, so 51 goals. The kicks: 49 out of 60 is about <b>82%</b>.", "Full points. You score for the prediction, not for luck."] : st === "wrong" ? ["You predicted the saves", "The keeper stays in the middle 3 times out of 20. That is 9 <b>saves</b> in 60 kicks.", "So how many kicks go in?"] : null }),
    },
    /* ===== basketball court ===== */
    range: {
        title: "Shot Range", place: "Basketball court", cam: { p: [500, 560, -1290], t: [560, 60, -2010], fov: 56 },
        build(L, st) {
            const k = kit(), f = flat(), N = NUM.range, H = onCourt(...N.hoop), A = onCourt(...N.you), yaw = toward(A, H), len = Math.hypot(H[0] - A[0], H[1] - A[1]); courtGrid(f); spot(f, A, AMB, 25); paintArc(f, H[0], H[1], 23, 0, TAU, 5, 3.3, AMB); person(L, YOU, st === "ask" ? P.ready : P.shoot, A, yaw); 
            const from = [A[0] + Math.sin(yaw) * 14, 118, A[1] + Math.cos(yaw) * 14];
            if (st === "ask") { basketBall(k, A[0] + Math.sin(yaw) * 26, 48, A[1] + Math.cos(yaw) * 26, 14); }
            else { const C = onCourt(N.hoop[0], N.you[1]); paintLine(f, A[0], A[1], C[0], C[1], 6, 3.4, SKY); paintLine(f, C[0], C[1], H[0], H[1], 6, 3.4, SKY); paintLine(f, A[0], A[1], H[0], H[1], 7, 3.5, st === "right" ? AMB : WHT); { const s = Math.sign(A[0] - C[0]) * 20; paintLine(f, C[0] + s, C[1], C[0] + s, C[1] - 20, 4, 3.4, SKY); paintLine(f, C[0], C[1] - 20, C[0] + s, C[1] - 20, 4, 3.4, SKY); }
                if (st === "right") { const e = [H[0], RIM + 6, H[1]]; dots(k, arcTo(from, e, 96), 4.6, AMB, 99); basketBall(k, H[0], RIM + 4, H[1], 14); } else { const q = (N.wrong * MT) / len, e = [A[0] + (H[0] - A[0]) * q, 14, A[1] + (H[1] - A[1]) * q]; dots(k, arcTo(from, e, 176, 40), 4.6, RED, 99); basketBall(k, e[0], 16, e[2], 14); shade(L, e[0], e[2], 22); paintArc(f, e[0], e[2], 28, 0, TAU, 5, 3.4, RED); } }
            k.b.put("paint", f); L.add(k);
        },
        labels(st) { const N = NUM.range, t = [...[0, 2, 4, 6, 8, 10, 12].map((x) => ({ at: g3(onCourt(x, 20)), t: x, k: "tick", dy: -15 })), ...[12, 14, 16, 18, 20].map((y) => ({ at: g3(onCourt(0, y)), t: y, k: "tick", dx: -15 }))], H = onCourt(...N.hoop), A = onCourt(...N.you), C = onCourt(N.hoop[0], N.you[1]); t.push({ at: [H[0], RIM + 76, H[1]], t: "Hoop " + pt(N.hoop), k: "amb", dy: -10 }, { at: g3(A), t: "You " + pt(N.you), k: "sky", dy: st === "ask" ? 34 : 6, dx: st === "ask" ? 0 : 92 }); if (st !== "ask") t.push({ at: g3([(A[0] + C[0]) / 2, A[1]]), t: N.dx + " m", k: "big sky", dy: 22 }, { at: g3([C[0], (C[1] + H[1]) / 2]), t: N.dy + " m", k: "big sky", dx: -36 }); return t; },
        ui: (st) => ({ step: "Shot 2 of 5", task: "Each square is <b>1 meter</b>. Your aim is set. You choose how far the ball flies.", sub: "How far is it, in a straight line, from you to the hoop?", field: ["Shot distance", st === "wrong" ? "7" : "5", "m"], pad: st === "ask", go: "Shoot",
            end: st === "right" ? ["Swish!", "3 meters across, 4 meters up. The shot is the <b>hypotenuse</b>.", "3² + 4² = 25, and √25 = 5"] : st === "wrong" ? ["Too long", "Your shot flew 7 meters. 3 + 4 is the walk <b>around the corner</b>.", "What gives you the straight line?"] : null }),
    },
    brk: {
        title: "Fast Break", place: "Basketball court", cam: { p: [1290, 470, -1630], t: [520, 20, -1630], fov: 62 },
        build(L, st) {
            const k = kit(), f = flat(), N = NUM.brk, X = 7.4, Y = 5, at = (d, x = X) => onCourt(x, d), R0 = at(N.head), B0 = at(0); void Y; for (let d = 0; d <= 20; d++) { const [x, z] = onCourt(0, d); paintLine(f, x + (d % 5 ? 20 : 40), z, x, z, d % 5 ? 3 : 5, 3, WHT); }
            person(L, YOU, st === "ask" ? P.ready : P.throw, B0, Math.PI); spot(f, R0, SKY, 25);
            if (st === "ask") { person(L, GOLDS[3], P.run, R0, Math.PI); basketBall(k, B0[0], 48, B0[1] - 26, 14); arrow(f, [R0[0], R0[1] - 40], [R0[0], R0[1] - 200], SKY, 7); }
            else { const t = st === "right" ? N.t : N.wrong[0], r = at(N.head + N.run * t), b = at(N.ball * t); paintLine(f, R0[0], R0[1], r[0], r[1], 5, 3.2, SKY); person(L, GOLDS[3], st === "right" ? P.catch : P.run, r, st === "right" ? 0.5 : Math.PI); const e = [b[0], st === "right" ? 56 : 30, b[1] + (st === "right" ? 24 : 0)]; const a = [B0[0], 62, B0[1] - 30], m = [(a[0] + e[0]) / 2, 14, a[2] + (e[2] - a[2]) * 0.6]; dots(k, [a, m, e], 4.8, st === "right" ? AMB : RED, 24); basketBall(k, ...e, 14); shade(L, e[0], e[2], 20); if (st === "wrong") { paintLine(f, b[0], b[1], r[0], r[1], 4, 3.3, RED); } spot(f, r, st === "right" ? AMB : SKY, 25); }
            k.b.put("paint", f); L.add(k);
        },
        labels(st) { const N = NUM.brk, X = 7.4, up = (d, t, k, y = 122, o = {}) => ({ at: g3(onCourt(X, d), y), t, k, ...o }), T = [0, 5, 10, 15, 20].map((d) => ({ at: g3(onCourt(0, d)), t: d + " m", k: "tick", dy: -15 })); if (st === "ask") return [...T, up(0, "Pass: 7 m each second", "amb", 132), up(N.head, "Teammate: 4 m each second", "sky", 132)]; const t = st === "right" ? N.t : N.wrong[0]; return [...T, up(N.head + N.run * t, "Teammate: " + (N.head + N.run * t) + " m", "sky", 132), up(N.ball * t, "Ball: " + N.ball * t + " m", st === "right" ? "amb" : "red", st === "right" ? 176 : 66, { dy: st === "right" ? 0 : -14 })]; },
        ui: (st) => ({ step: "Break 1 of 5", task: "Your teammate is <b>6 m ahead</b> and running. Throw the pass so it meets them.", sub: "When will they meet, and where?", fields: [["Time", st === "wrong" ? "1" : "2", "s"], ["Place", st === "wrong" ? "10" : "14", "m"]], pad: st === "ask", go: "Throw", graph: st === "right",
            end: st === "right" ? ["Caught in stride!", "Ball: d = 7t. Teammate: d = 4t + 6. They are <b>equal</b> at t = 2.", "7t = 4t + 6, so t = 2 and d = 14"] : st === "wrong" ? ["Behind them", "At 1 second your teammate is at 10 m, but the ball is only at <b>7 m</b>.", "When are both distances the same?"] : null }),
    },
    paint: {
        title: "Paint the Key", place: "Basketball court", cam: { p: [550, 640, -1330], t: [550, 10, -1990], fov: 50 },
        build(L, st) {
            const k = kit(), f = flat(), N = NUM.paint, bare = rgb("#A9A7A0"), wet = rgb("#F0A92B"), kw = N.w / 2, top = 20 - N.l, [cx, cz] = onCourt(6, top), r = N.r * MT, q = (x0, y0, x1, y1, c, y) => { const [a, z0] = onCourt(x0, y0), [b, z1] = onCourt(x1, y1), n = 6; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const u = (i2) => a + ((b - a) * i2) / n, v = (j2) => z0 + ((z1 - z0) * j2) / n; f.quad([u(i), y, v(j)], [u(i + 1), y, v(j)], [u(i + 1), y, v(j + 1)], [u(i), y, v(j + 1)], c, { out: [0, 1, 0], at: [u(i), -v(j)] }); } }, half = (rad, c, y) => { const n = 40; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, b = a + Math.PI / n; f.quad([cx + Math.sin(a) * rad, y, cz + Math.cos(a) * rad], [cx + Math.sin(b) * rad, y, cz + Math.cos(b) * rad], [cx, y, cz], [cx, y, cz], c, { out: [0, 1, 0] }); } };
            const c = st === "ask" ? bare : wet; q(6 - kw, top, 6 + kw, 20, c, 2.25); half(r, c, 2.25);
            // the spill is drawn to size: its area is the extra paint
            if (st === "wrong") { const extra = (N.wrong - N.answer) * MT * MT, n = 120, bump = (a) => Math.pow(Math.max(0, Math.cos(a)), 0.45) * (1 + 0.16 * Math.sin(a * 5 + 1) + 0.09 * Math.sin(a * 9)), area = (h) => { let s = 0; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + ((i + 0.5) * Math.PI) / n, R = r + h * bump(a); s += ((R * R - r * r) / 2) * (Math.PI / n); } return s; }; let lo = 0, hi = 400; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (area(m) < extra) lo = m; else hi = m; } const at = (a) => r + lo * bump(a), c2 = mul(rgb("#FFB52E"), 1.25); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, b = a + Math.PI / n; f.quad([cx + Math.sin(a) * at(a), 3.4, cz + Math.cos(a) * at(a)], [cx + Math.sin(b) * at(b), 3.4, cz + Math.cos(b) * at(b)], [cx + Math.sin(b) * r, 3.4, cz + Math.cos(b) * r], [cx + Math.sin(a) * r, 3.4, cz + Math.cos(a) * r], c2, { out: [0, 1, 0] }); } paintArc(f, cx, cz, r, -Math.PI / 2, Math.PI / 2, 5, 3.8, WHT); }
            const you = onCourt(9.6, 13.2); person(L, YOU, st === "right" ? P.cheer : st === "wrong" ? P.oops : P.stand, you, -0.5); for (let i = 0; i < 3; i++) { const [x, z] = onCourt(10.4 + i * 0.42, 13.3 + (i % 2) * 0.3); k.b.put("metal", lathe([x, 2, z], [[10, 0], [10, 21], [10.6, 22], [9, 22], [9, 20], [0, 20]], rgb("#D9DEE5"), { nu: 18 })); k.b.put("paint", lathe([x, 7, z], [[10.3, 0], [10.3, 11]], wet, { nu: 18 })); k.b.put("smooth", ell([x, 22, z], [8.6, 0.8, 8.6], wet, { nu: 16, nv: 4 })); }
            k.b.put("paint", f); L.add(k);
        },
        labels(st) { const N = NUM.paint; return [{ at: g3(onCourt(6, 19.4)), t: N.w + " m", k: "big", dy: 0 }, { at: g3(onCourt(6 - N.w / 2, 17)), t: N.l + " m", k: "big", dx: -40 }, { at: g3(onCourt(6, 13.2)), t: "half circle", k: "note" }, ...(st === "wrong" ? [{ at: g3(onCourt(8.75, 12.2)), t: "6.28 m² too much", k: "red", dx: 40 }] : [])]; },
        ui: (st) => ({ step: "Job 1 of 4", task: "The key is a <b>rectangle</b> with a <b>half circle</b> on the end. Order just enough paint to cover it.", sub: "How many square meters? Use 3.14 for π.", field: ["Paint", st === "wrong" ? "36.56" : "30.28", "m²"], pad: st === "ask", go: "Pour it",
            end: st === "right" ? ["Covered, with none left over!", "Rectangle: 6 × 4 = 24. Half circle: ½ × 3.14 × 2² = 6.28.", "24 + 6.28 = 30.28 m²"] : st === "wrong" ? ["It spilled over", "You ordered 6.28 m² too much. That is a <b>whole</b> circle.", "How much of a circle is on the key?"] : null }),
    },
};
const pt = ([x, y]) => "(" + String(x).replace("-", "−") + ", " + String(y).replace("-", "−") + ")", tally = (n) => "<s></s>".repeat(0) + Array.from({ length: Math.floor(n / 5) }, () => "<em class=five></em>").join("") + "<em class=one></em>".repeat(n % 5);
