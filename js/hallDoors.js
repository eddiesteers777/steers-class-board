/* Double doors, for any wall (Dec 22 2026, QUEUE 346; Dec 24, QUEUE 375: any wall, because the town's three buildings all have them). Each pair is one pair for both sides:
   js/hall3d.js draws the Arcade's front door and the Wardrobe's with the room you are standing in, and the lobby (js/lobbyRoom.js) has three of its own.
   makeDoors(T, { C, calm, id (which pair: LOOK), at: { x, z, yaw }, sub (a small second line on the sign), day (its windows show daylight, for a door to the outside) }) ->
     { x (a group: put it in the room you are in), k (0 shut .. 1 wide open), want (where they are going), quick (at once), step(dt), shut(on) (their teacher closed what is
     behind them: a sign hangs on them), end() }.
   at: the middle of the doorway in the wall's face on the side that has the sign, and the way that face looks (degrees, 0 is +z). The wall is THICK, the leaves hang in its
   middle, and they swing away from the sign's side. Without it: the hall's south wall, looking into the hall.
   They are painted, not lit, so they look the same in both rooms' light. Both leaves are one shape, the same on its two faces: turn it half round and it is the other
   leaf, so the pair is one draw. The sign's side also has its bulbs and the light on the floor; they go quiet when the place is closed, and nobody on the other side can
   see them, so they are only there while you are in the room the doors were first put in, or home(room) says is theirs.
   porch(K, C, lamps, id, at): what holds the sign and the bulbs, for that side's wall. portal(): a frame round a doorway or a mirror. pairOf(C, id, day): the shut pair as one
   still shape, its middle at 0, 0, 0, looking to +z (and the same from behind). */
import * as G from "./shape3d.js?v=2";
import { geo } from "./kid3d.js?v=5";
import { flat } from "./hallKit.js?v=5";
import { sweep, slab, edge, along, bulb } from "./hallShapes.js?v=3";
import { Z } from "./hallStops.js?v=11";
const { rgb, tint, mul, merge, place, turned, tube, smooth, clamp, lerp, D2R, TAU, WORLD } = G;
export const HALF = 53, HIGH = 155, THICK = 16;   // half the doorway, its height, and the wall it is in
/** Everything below is made for a wall whose face is at z 0 and looks to -z; at() turns and stands it where it goes. MID: where the leaves hang. */
const F0 = 0, MID = THICK / 2, HERE = { x: 0, z: Z, yaw: 180 };
/** A leaf: how far its hinge is from the middle, how wide, how tall, half as thick. How far the doors swing, in radians. */
const HX = 50.7, WD = 50.4, TALL = 152.4, TH = 2, WIDE = 88 * D2R;
/** The sign over the doors: its middle, its size and its corners. Where the bulbs run round the doorway, and how far all of it stands out from the wall. */
const SIGN = { y: 205, w: 158, h: 62, r: [9, 25, 25, 9], z: 15 }, ROW = 8.6, FRONT = 11.2;
const FT = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif', BRASS = ["#5A3510", "#D99A35", "#FFE9B0"].map(rgb), CREAM = rgb("#FFF3D6"), PLUM = rgb("#2C1C52");
/** What is on the sign over each pair and its color, and the paint: the frame of a leaf, the dark behind its window, its panels. port: round windows. bed: what the sign's bulbs sit in. shut: what hangs on them when closed. */
const LOOK = {
    town: { name: "Town square", c: "#F2B33D", soft: "#FFF0CC", face: "#7A3F14", deep: "#2A1206", pan: "#6A3410", bed: rgb("#3A1D08") },   // the Arcade's front door, from inside: the same amber doors the lobby has for the Arcade
    arcade: { name: "Arcade", c: "#F2B33D", soft: "#FFF0CC", face: "#7A3F14", deep: "#2A1206", pan: "#6A3410", bed: rgb("#3A1D08") },
    ward: { name: "Wardrobe", c: "#A98BFF", soft: "#E3D9FF", face: "#4A3698", deep: "#1E1548", pan: "#403088", bed: PLUM },
    ferry: { name: "Ferry", shut: "Not running today", c: "#3FD6C8", soft: "#D6FFF8", face: "#17667A", deep: "#0B2E44", pan: "#145A6E", bed: rgb("#12384F"), port: true },
    work: { name: "My work", c: "#46D08A", soft: "#DFFFEE", face: "#1D6B4A", deep: "#0A2A20", pan: "#185A3E", bed: rgb("#0E3526") },
    lobby: { name: "Main Lobby", c: "#7FC4FF", soft: "#E3F2FF", face: "#1E3E7E", deep: "#081B45", pan: "#1A3670", bed: rgb("#0B2150") },
};
LOOK.mypath = LOOK.ferry;

/** A shape without its triangles that have no area (the poles of round things, the joins between hard edges): it looks the same and costs less. */
export function lean(q) { const i = [], { p, i: t } = q; for (let k = 0; k < t.length; k += 3) { const a = t[k] * 3, b = t[k + 1] * 3, c = t[k + 2] * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], u = p[c] - p[a], v = p[c + 1] - p[a + 1], w = p[c + 2] - p[a + 2]; if (Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) > 1e-5) i.push(t[k], t[k + 1], t[k + 2]); } return { ...q, i: new Uint32Array(i) }; }

/* ---------- painted light: from above and in front, the same for both faces ---------- */
const dab = (q, f) => { const c = new Float32Array(q.c.length); for (let i = 0; i < c.length; i += 3) { const v = f([q.c[i], q.c[i + 1], q.c[i + 2]], q.n[i], q.n[i + 1], Math.abs(q.n[i + 2]), q.p[i + 1]); c[i] = v[0]; c[i + 1] = v[1]; c[i + 2] = v[2]; } return { p: q.p, n: q.n, c, t: q.t, i: q.i }; };
const done = (q) => (q.done ? q.done() : q), wood = (q, k = 1) => dab(done(q), (c, a, b, d, y) => mul(c, k * (0.42 + 0.34 * b + 0.42 * d) * (0.66 + 0.34 * smooth(y / 150))));
const brass = (q) => dab(done(q), (c, a, b, d) => { const t = clamp(0.3 + 0.42 * b + 0.34 * d - 0.12 * Math.abs(a), 0, 1); return mul(t < 0.5 ? lerp(BRASS[0], BRASS[1], t * 2) : lerp(BRASS[1], BRASS[2], (t - 0.5) * 2), c[1]); }), ONE = [1, 1, 1], sheen = (h) => (a, b) => mul(ONE, 0.8 + 0.42 * smooth((b + h / 2) / h) - 0.012 * a);
/** Painted brass for a room that has its own light: hand it a shape whose color is only how bright. */
export const gilt = brass;
/** The same shape on the back. */
const behind = (q) => { const p = q.p.slice(), n = q.n.slice(), i = q.i.slice(); for (let a = 2; a < p.length; a += 3) { p[a] = -p[a]; n[a] = -n[a]; } for (let a = 0; a < i.length; a += 3) { const t = i[a]; i[a] = i[a + 1]; i[a + 1] = t; } return { p, n, c: q.c, t: q.t, i }; };

/** One leaf, from its hinge at x 0 to its free edge, standing on the floor. dark: no light behind its window. */
function leaf(C, dark, look = LOOK.ward, day = false) {
    const q = [], f = flat(), face = rgb(look.face), deep = rgb(look.deep), port = !!look.port, L = 8, R = 40.4, m = (L + R) / 2, w = R - L, at = (g, x, y, z = 0) => place(g, [x, y, z]);
    // the stiles and rails, with two openings: a deep panel below, a window above
    for (const [x0, x1, y0, y1] of [[0, L, 0.7, TALL], [R, WD - 1.3, 0.7, TALL], [L, R, 0.7, 25], [L, R, 63, 77], [L, R, 146, TALL]]) f.quad([x0, y0, TH], [x1, y0, TH], [x1, y1, TH], [x0, y1, TH], face, { out: [0, 0, 1] });
    q.push(wood(f)); const nar = [[0, TH], [-2, 0.2], [-2, 0.2]], pan = (h, y, rows, c) => q.push(wood(at(sweep(w, h, 0.01, [...nar, ...rows], (a, b, z, k) => (k < 2 ? mul(face, 0.8) : c), { n: 1 }), m, y)));
    pan(38, 44, [[-4.6, 0.2], [-4.6, 0.2], [-8, 2.2], [-8, 2.2], [null, 2.2]], rgb(look.pan)); pan(69, 111.5, port ? [[-1.4, 0.2], [-1.4, 0.2], [-3, 1.2], [-3, 1.2], [null, 1.2]] : [[null, 0.2]], port ? rgb(look.pan) : deep);
    // the window: an arch of warm glass in a brass frame, thin bars across it
    const gw = port ? 26.6 : 25.4, gh = port ? 26.6 : 61.5, gy = port ? 115 : 111.5, r = port ? gw / 2 : [1.6, gw / 2, gw / 2, 1.6], gz = port ? 1.35 : 1, A = day ? rgb("#5C93CF") : rgb("#A8541B"), B = day ? rgb("#BFDDF8") : rgb("#FFB650"), D = day ? rgb("#FFF4DA") : rgb("#FFEBC0"), glow = (a, b) => { const t = smooth(1.08 - (port ? Math.hypot(a, b + 3) / 19 : Math.hypot(a / 17, (b + 7) / 40))); return dark ? lerp(mul(C.nv, 0.62), tint(C.nv, C.bl, 0.42), smooth((b + a * 0.9 + 26) / 62)) : t < 0.5 ? lerp(A, B, t * 2) : lerp(B, D, (t - 0.5) * 2); };
    q.push(at(sweep(gw, gh, r, [[0, gz], [-4, gz], [-8.5, gz], [null, gz]], glow, { n: port ? 7 : 5 }), m, gy)); for (const [a, b, s, k] of port ? [[-5, 3.4, 2.6, 0.26], [5.4, -4, 2, 0.32]] : [[-6.2, 5, 3.4, 0.24], [6.2, -3, 2.6, 0.34], [5.8, 17, 2.2, 0.26], [-5.8, -20, 2.8, 0.3]]) q.push(at(sweep(s * 2, s * 2, s, [[0, gz + 0.1], [null, gz + 0.1]], dark ? glow(a, b) : lerp(glow(a, b), [1, 0.95, 0.8], k), { n: 3 }), m + a, gy + b));   // lamps on the other side, out of focus
    q.push(brass(at(edge(gw, gh, r, 0.5, 1.4, port ? 2 : 1.25, ONE, port ? 8 : 5, 5), m, gy)));
    if (port) for (let i = 0; i < 8; i++) { const a = (TAU * (i + 0.5)) / 8, s = gw / 2 + 0.6; q.push(brass(at(bulb([0, 0, 0], 0.95, ONE), m + s * Math.sin(a), gy + s * Math.cos(a), 3))); }   // a ship's window: a heavy ring, and the bolts round it
    else { const b = flat(); b.box(m - 0.5, 81, 1, m + 0.5, 142.6, 1.9, ONE); for (const y of [99, 124]) b.box(m - gw / 2, y - 0.5, 1, m + gw / 2, y + 0.5, 1.8, ONE); q.push(brass(b)); }
    // brass: a kick plate, a push plate, and a pull you can take hold of
    q.push(brass(at(slab(43, 15, 0.5, 1.6, sheen(15), 0.4, 2), WD / 2, 13, TH)), brass(at(slab(6.6, 30, 0.5, 3.2, (a, b) => mul(ONE, 0.62 + 0.3 * smooth((b + 15) / 30)), 0.4, 3), 45.4, 84, TH)), brass(tube([[45.4, 72, TH + 0.3], [45.4, 72.6, 5.6], [45.4, 77, 6.6], [45.4, 91, 6.6], [45.4, 95.4, 5.6], [45.4, 96, TH + 0.3]], 1.25, ONE, { nu: 6, nv: 8, caps: false })));
    const both = [...q, ...q.map(behind)], e = flat(), a = WD - 1.3, b = WD + 0.2; e.quad([0, 0.7, -TH], [0, 0.7, TH], [0, TALL, TH], [0, TALL, -TH], face, { out: [-1, 0, 0] }); e.quad([0, TALL, TH], [a, TALL, TH], [a, TALL, -TH], [0, TALL, -TH], face, { out: [0, 1, 0] });
    for (const s of [1, -1]) e.quad([a, 0.7, s * TH], [b, 0.7, 0], [b, TALL, 0], [a, TALL, s * TH], face, { out: [0.8, 0, s * 0.6] }); both.push(wood(e, 0.7));   // its edges: where the two leaves meet they come to a point, so from straight in front there is no face seen exactly from its side
    const s = flat(); s.box(WD - 1.6, 0.7, TH, WD + 1.5, TALL - 0.6, TH + 1.1, face); both.push(wood(s, 1.08)); return lean(merge(both));   // the strip that covers the gap between the two: this side of one leaf, the other side of the other
}
const spot = (T, M, s, a) => M.makeRotationY(s > 0 ? Math.PI + a : -a).setPosition(s * HX, 0, MID);
/** Both leaves, shut, as one still shape. */
export const pairOf = (C, id = "ward", day = false) => { const q = leaf(C, false, LOOK[id], day); return merge([place(q, [-HX, 0, 0]), place(q, [HX, 0, 0], turned(WORLD, [0, 180, 0]))]); };

/* ---------- the frame round a hole that stands on the floor: up one side, over the top, down the other ---------- */
/** K: js/hallKit.js stand. half: half as wide as the hole. high: its top. rows: [how far out from the hole, how far forward], from the hole outward. col(x, y, z, row). */
export function portal(K, kind, half, high, rows, col, { y0 = 0, n = 6 } = {}) {
    const L = rows.length - 1, at = (v) => rows[Math.round(v * L)], c = typeof col === "function" ? (u, v, p) => col(p[0], p[1], p[2], Math.round(v * L)) : col;
    for (const s of [1, -1]) K.put(kind, G.surf(n, L, (u, v) => { const [d, z] = at(v); return [s * (half + d), y0 + (high + d - y0) * u, z]; }, c, { round: false, flip: s > 0, keep: "all" }));
    K.put(kind, G.surf(n, L, (u, v) => { const [d, z] = at(v); return [(2 * u - 1) * (half + d), high + d, z]; }, c, { round: false, flip: false, keep: "all" }));
}
/** Where bulbs go up, over and down round a hole: [x, y]. gap: about how far apart. */
export function round(half, y0, high, gap) { const n = Math.round((high - y0) / gap), m = Math.round((2 * half) / gap), out = []; for (let i = 0; i < n; i++) out.push([-half, y0 + ((high - y0) * i) / n]); for (let i = 0; i <= m; i++) out.push([-half + (2 * half * i) / m, high]); for (let i = n - 1; i >= 0; i--) out.push([half, y0 + ((high - y0) * i) / n]); return out; }
const turn0 = (at) => (at.yaw - 180) * D2R;
/** Every bulb on the sign's side, as you see them from there: [x, y, how far out from the wall]. */
const BULBS = [...round(HALF + ROW, 9, HIGH + ROW, 12.2).map(([a, b]) => [a, b, FRONT]), ...along(SIGN.w, SIGN.h, SIGN.r, -4.2, 12.4).map(([a, b]) => [a, SIGN.y + b, SIGN.z])];

/** The sign's side of the wall: the frame the bulbs sit in, and the board behind the name. K: stand() at the doorway, facing that way. lamps: js/hallPlace.js shade. */
export function porch(K, C, lamps, id = "ward", at = HERE) {
    const look = LOOK[id], gold = rgb("#C98F34"), bed = mul(look.bed, 0.55), back = tint(C.nv, C.bl, 0.5);
    const rim = (x, y) => mul(gold, 0.6 + 0.4 * smooth(y / 90)), o7 = { n: 7 }; portal(K, "gloss", HALF, HIGH, [[0, 9], [1.2, FRONT + 2], [3.2, FRONT + 2], [4.4, FRONT]], rim, o7); portal(K, "gloss", HALF, HIGH, [[12.8, FRONT], [14, FRONT + 2.4], [16.4, FRONT + 2.4], [17.6, 9]], rim, o7);
    portal(K, "cloth", HALF, HIGH, [[4.4, FRONT], [12.8, FRONT]], tint(bed, rgb("#8A5A30"), 0.16), o7); portal(K, "cloth", HALF, HIGH, [[17.6, 9], [17.6, 0]], (x, y) => mul(back, 0.55 + 0.45 * smooth(y / 60)), o7); portal(K, "cloth", HALF, HIGH, [[0, 0], [0, 9]], (x, y) => mul(back, 0.5 + 0.5 * smooth(y / 60)), { n: 7 });
    for (const s of [1, -1]) { const f = flat(); f.box(Math.min(s * (HALF - 0.4), s * (HALF + 19)), 0, 0, Math.max(s * (HALF - 0.4), s * (HALF + 19)), 4, FRONT + 4, [mul(gold, 0.45), gold]); K.put("gloss", f); }
    const o = [0, SIGN.y, 0], { w, h, r, z } = SIGN; K.put("gloss", sweep(w, h, r, [[0, 0], [0, z - 1.2], [0, z - 1.2], [-1, z + 0.8], [-2, z + 0.8], [-2.6, z - 0.2], [-2.6, z - 0.2], [-5.8, z - 0.2], [-5.8, z - 0.2], [-6.4, z + 0.8], [-7.2, z + 0.8], [-8, z - 0.6], [-8, z - 0.6], [null, z - 0.6]], (a, b, c, k) => (k < 3 ? mul(back, 0.7) : k < 6 || (k > 8 && k < 12) ? gold : k < 9 ? bed : mul(look.bed, 0.42)), { n: 7 }), o);
    const from = lamps.length; for (const s of [1, -1]) lamps.push({ a: [s * (HALF + ROW), 14, F0 - 22], b: [s * (HALF + ROW), HIGH, F0 - 22], c: C.am, r: 17, k: 0.75 }); lamps.push({ a: [-54, SIGN.y, F0 - 30], b: [54, SIGN.y, F0 - 30], c: rgb(look.c), r: 30, k: 0.6 }, { a: [-60, SIGN.y + 24, F0 - 20], b: [60, SIGN.y + 24, F0 - 20], c: C.am, r: 15, k: 0.8 });
    const t = turn0(at), c = Math.cos(t), s = Math.sin(t), put = ([x, y, z]) => [x * c + z * s + at.x, y, z * c - x * s + at.z]; for (const l of lamps.slice(from)) { l.a = put(l.a); l.b = put(l.b); }   // stood in its own wall, like the doors
}

/** The pictures: the name in light, a bulb's glow, light on the floor, and the board for when the room is closed. All on one small canvas of the doors' own. */
function pictures(T, look, line) {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 768; const g = c.getContext("2d"), at = (x, y, w, h, draw) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(w, h); g.restore(); return { u0: x / 1024, u1: (x + w) / 1024, v1: 1 - y / 768, v0: 1 - (y + h) / 768 }; };
    g.fillStyle = "#000"; g.fillRect(0, 0, 1024, 512); const center = (t, w, h) => { g.textAlign = "center"; g.textBaseline = "alphabetic"; const m = g.measureText(t); return [w / 2, h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2]; };
    const soft = (q, list) => { list.forEach(([o, v]) => q.addColorStop(o, "rgba(255,184,84," + v + ")")); return q; }, out = {
        name: at(0, 0, 1024, 368, (w, h0) => { const sub = line || "", h = sub ? 262 : h0; let s = sub ? 196 : 214; do { g.font = "700 " + s + "px " + FT; s -= 4; } while (g.measureText(look.name).width > w - 96); const [x, y] = center(look.name, w, h), say = (how) => g[how](look.name, x, y + (sub ? 14 : 0)); g.lineJoin = g.lineCap = "round"; g.strokeStyle = g.shadowColor = look.c; for (const [b, a, l] of [[56, 0.55, 10], [26, 0.75, 10]]) { g.shadowBlur = b; g.globalAlpha = a; g.lineWidth = l; say("strokeText"); } g.shadowBlur = 0; g.globalAlpha = 1; g.lineWidth = 12; say("strokeText"); g.fillStyle = look.soft; say("fillText"); g.globalAlpha = 0.6; g.fillStyle = "#FFFFFF"; say("fillText"); g.globalAlpha = 1;
            if (sub) { let q = 70; do { g.font = "600 " + q + "px \"Instrument Sans\", system-ui, sans-serif"; q -= 2; } while (g.measureText(sub).width > w - 150); const [sx, sy] = center(sub, w, 90); g.shadowColor = look.c; g.shadowBlur = 18; g.fillStyle = "#FFF3D6"; g.globalAlpha = 0.92; g.fillText(sub, sx, 262 + sy - 6); g.shadowBlur = 0; g.globalAlpha = 1; } }),
        bulb: at(0, 376, 96, 96, (w) => { g.fillStyle = soft(g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2 - 2), [[0, 0.66], [0.22, 0.32], [0.55, 0.09], [1, 0]]); g.fillRect(0, 0, w, w); }),
        floor: at(104, 376, 256, 128, (w, h) => { g.translate(w / 2, 0); g.scale(w / 2 - 2, h - 3); g.fillStyle = soft(g.createRadialGradient(0, 0, 0, 0, 0, 1), [[0, 0.95], [0.25, 0.6], [0.6, 0.18], [1, 0]]); g.fillRect(-1, 0, 2, 1); }),
        board: at(376, 376, 640, 224, (w, h) => { const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, "#1B4897"); a.addColorStop(1, "#0A1F4F"); g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = "#F2B33D"; g.lineWidth = 11; g.beginPath(); g.roundRect(17, 17, w - 34, h - 34, 34); g.stroke(); g.fillStyle = "#FFF6DF"; const cw = look.shut || "Closed for now"; let s = 92; do { g.font = "800 " + s + "px " + FT; s -= 2; } while (g.measureText(cw).width > w - 80); g.fillText(cw, ...center(cw, w, h)); }),
        cord: at(4, 610, 24, 24, (w) => { g.fillStyle = "#E8C98A"; g.fillRect(0, 0, w, w); }),
    }, t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return Object.assign(out, { t });
}

export function makeDoors(T, { C, calm, id = "ward", at = HERE, sub = "", day = false }) {
    const look = LOOK[id], x = new T.Group(), front = new T.Group(), ends = [], P = pictures(T, look, sub), own = (shape, m, to = x) => { const g = geo(T, shape), q = new T.Mesh(g, m); q.frustumCulled = false; to.add(q); ends.push(() => g.dispose()); return q; }, paint = (o) => { const m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...o }); ends.push(() => m.dispose()); return m; }, plain = paint({}); x.rotation.y = turn0(at); x.position.set(at.x, 0, at.z); x.add(front); ends.push(() => P.t.dispose());
    // the two leaves
    const lg = geo(T, leaf(C, false, look, day)), pair = new T.InstancedMesh(lg, plain, 2), M = new T.Matrix4(); pair.frustumCulled = false; x.add(pair); ends.push(() => { lg.dispose(); pair.dispose(); }); const lc = lg.attributes.color, warm = lc.array.slice(); let dull = null;
    // what they hang in: the sides and top of the hole in the wall, a brass sill with a line of light along each edge
    {
        const f = flat(), a = F0 - 0.4, b = THICK + 0.4, side = tint(C.nv, C.bl, 0.5), lo = mul(side, 0.4), hi = mul(side, 0.8), am = rgb("#FFC76A"); for (const s of [1, -1]) { f.quad([s * HALF, 0, a], [s * HALF, 0, b], [s * HALF, HIGH, b], [s * HALF, HIGH, a], [lo, lo, hi, hi], { out: [-s, 0, 0] }); f.box(Math.min(s * HX, s * HALF), 0, a, Math.max(s * HX, s * HALF), HIGH, MID - TH - 1.6, [lo, hi]); }
        f.quad([-HALF, HIGH, a], [HALF, HIGH, a], [HALF, HIGH, b], [-HALF, HIGH, b], lo, { out: [0, -1, 0] }); f.box(-HALF, TALL - 0.6, a, HALF, HIGH, MID - TH - 1.6, mul(side, 0.7)); const top = { out: [0, 1, 0] }, sill = (z0, z1, c, y = 0.75) => f.quad([-HALF, y, z0], [HALF, y, z0], [HALF, y, z1], [-HALF, y, z1], c, top); sill(F0 - 7, THICK + 3, [BRASS[1], BRASS[1], mul(BRASS[1], 0.6), mul(BRASS[1], 0.6)]); f.quad([-HALF, 0, F0 - 7], [HALF, 0, F0 - 7], [HALF, 0.75, F0 - 7], [-HALF, 0.75, F0 - 7], BRASS[1], { out: [0, 0, -1] }); f.quad([-HALF, 0, THICK + 3], [HALF, 0, THICK + 3], [HALF, 0.75, THICK + 3], [-HALF, 0.75, THICK + 3], BRASS[1], { out: [0, 0, 1] }); for (const z of [F0 - 4.4, THICK - 1.6]) sill(z, z + 2, am, 0.95); own(f.done(), plain);
    }
    // the sign's side: bulbs, their glow, the name, light on the floor, and the board
    const F = turned(WORLD, [0, 180, 0]), O = [0, 0, F0], bulbs = BULBS.map(([a, b, c]) => place(bulb([a, b, c], 2.35, (u, v) => lerp(rgb("#FFC25E"), CREAM, v)), O, F)), nB = bulbs[0].p.length, bm = own(lean(merge(bulbs)), plain, front), bc = bm.geometry.attributes.color, b0 = bc.array.slice();
    const lf = flat(), white = [1, 1, 1], pic = (uv, a, b, c, w, h) => lf.quad([a - w / 2, b - h / 2, c], [a + w / 2, b - h / 2, c], [a + w / 2, b + h / 2, c], [a - w / 2, b + h / 2, c], white, { uv }); pic(P.name, 0, SIGN.y, SIGN.z + 0.6, 139, 50.0); lf.quad([-104, 1.1, 124], [104, 1.1, 124], [104, 1.1, 5], [-104, 1.1, 5], white, { uv: P.floor, out: [0, 1, 0] }); BULBS.forEach(([a, b, c]) => pic(P.bulb, a, b, c + 2.4, 17, 17));
    const glow = own(place(lf.done(), O, F), paint({ map: P.t, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), front), gc = glow.geometry.attributes.color; glow.renderOrder = 5;
    const B = [look.shut ? slabOf(84, 29.4, P.board) : slabOf(56, 19.6, P.board)], tan = (q) => { for (let i = 0; i < q.t.length; i += 2) { q.t[i] = (P.cord.u0 + P.cord.u1) / 2; q.t[i + 1] = (P.cord.v0 + P.cord.v1) / 2; } return q; }, cord = (a) => tan(tube([[a * 22, 104, 9.2], [a * 0.2, 122, 6.6]], 0.55, white, { nu: 5, nv: 1, caps: false })), hook = () => tan(G.ell([0, 122.4, 6], [2, 2, 1.8], rgb("#E0A64A"), { nu: 9, nv: 5 }));
    const board = own(place(merge([place(B[0], [0, 94.6, 8.2]), cord(1), cord(-1), hook()]), [0, 0, MID], F), paint({ map: P.t }), front); board.visible = false;
    function slabOf(w, h, uv) { return sweep(w, h, 3.4, [[0, 0], [0, 1.3], [0, 1.3], [-0.5, 1.9], [-0.5, 1.9], [null, 1.9]], (a, b, z, k) => mul(white, k < 2 ? 0.55 : 1), { n: 3, uv }); }

    /** How bright each light is now. on: 1 lit, 0.12 closed. A slow wave of light runs round, never a flash; with less motion they just shine. */
    let t = 0, on = 1, wait = 0, home = null, ang = 0, vel = 0; const lit = () => {
        BULBS.forEach((_, i) => { const k = on * (calm || on < 0.99 ? 0.95 : 0.76 + 0.24 * Math.cos(TAU * (i / 6 - t / 3))); for (let a = i * nB; a < (i + 1) * nB; a++) bc.array[a] = b0[a] * (0.1 + 0.9 * k); gc.array.fill(k * k, (8 + i * 4) * 3, (12 + i * 4) * 3); }); gc.array.fill(0.03 + 0.97 * on * on, 0, 12); gc.array.fill(on * (0.7 + 0.3 * smooth(me.k)), 12, 24); bc.needsUpdate = gc.needsUpdate = true; };
    const me = {
        x, k: 0, want: 0, closed: false, home(room) { home = room; },
        quick() { me.k = me.want; ang = smooth(me.k) * WIDE; vel = 0; on = me.closed ? 0.12 : 1; turn(); lit(); },
        shut(closed) { me.closed = !!closed; if (closed) me.want = 0; board.visible = me.closed; if (closed && !dull) dull = leaf(C, true, look, day).c; lc.array.set(closed ? dull : warm); lc.needsUpdate = true; },
        step(dt) {
            home = home || x.parent; front.visible = x.parent === home; t += dt; if (me.k !== me.want) { const d = dt / (me.want ? 0.9 : 0.8); me.k = me.want > me.k ? Math.min(me.want, me.k + d) : Math.max(me.want, me.k - d); }
            // a door has weight: it follows a moment behind, goes a touch too far, and settles
            const goal = smooth(me.k) * WIDE; if (ang !== goal || vel) { const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { vel += (230 * (goal - ang) - 15 * vel) * h; ang += vel * h; if (ang < 0) { ang = 0; vel *= -0.3; } } if (Math.abs(goal - ang) < 0.0006 && Math.abs(vel) < 0.006) { ang = goal; vel = 0; } turn(); }
            if (!front.visible) return; const go = me.closed ? 0.12 : 1, was = on; if (on !== go) on = go > on ? Math.min(go, on + dt / 0.6) : Math.max(go, on - dt / 0.6); wait += dt; if (on !== was || (wait > 0.045 && !calm && on > 0.99)) { wait = 0; lit(); }
        },
        end() { ends.forEach((f) => f()); if (x.parent) x.parent.remove(x); },
    };
    function turn() { for (const [i, s] of [[0, 1], [1, -1]]) pair.setMatrixAt(i, spot(T, M, s, ang)); pair.instanceMatrix.needsUpdate = true; }
    turn(); lit(); return me;
}
