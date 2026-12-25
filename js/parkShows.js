/* ==========================================
   Anchor Board — what happens on the track and on the court in Pace Light and Paint the Key (Dec 24 2026). js/parkPlay.js is the page they run on; js/parkMore.js makes and checks the
   problems; js/parkShapes.js lays the shapes out. Everything that moves here is moved by the student's own numbers.

   Before the button the picture shows only what the card says: the photos of the runner, or the shape with the lengths that are given. After a first miss the light (or the paint) has done
   what they told it to and is left there to look at. Only a right answer, or the second miss, shows the runner beside the light, or the shape filled to its lines.

     SHOWS[g](c) -> { set(), act(a, values), ticks() }     c: what js/parkPlay.js hands over (stage(), t(), who, tag, untag, tween, wait, jogTo, draw, sfx, chart(svg), names...)
     chartOf(t, { mine, truth, upto }) -> an SVG: meters by seconds.     tableOf(t) -> rows for the card.
========================================== */
import { LANE, TRACK_M } from "./parkMore.js?v=5";
import * as H from "./parkShapes.js?v=3";
import { serve, stripe } from "./parkShots.js?v=2";   // Thread the Serve and Stripe Pass
import { bank } from "./fairBankShow.js?v=1";   // Bank Shot, at the fair
const AMB = "#F2B33D", SKY = "#9BD6FF", WHITE = "#FFFFFF", RED = "#E2584C", TAPE = "#2F7FD6", PAINT = "#E9A92F", INK = "#0E2756", clamp = (v, a, b) => Math.min(b, Math.max(a, v)), r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, num = (v) => (v < 0 ? "−" + -v : String(v));
const LIGHT = LANE - 0.62, last = (l) => l[l.length - 1];

/* ---------- meters by seconds ---------- */
const W = 320, HT = 216, PL = 34, PB = 34, PT = 10, PR = 12;
export function chartOf(t, o = {}) {
    const shown = t.graph || t.seen, T = Math.max(last(t.seen)[0] + 1, o.upto || 0, t.goal ? Math.min(12, last(t.seen)[0] + 5) : 0), top = Math.max(...t.seen.map((p) => p[1]), t.rule[1] > last(t.seen)[1] ? t.rule[1] : 0, t.goal || 0), Y = Math.min(26, Math.ceil((top + 1) / 2) * 2), X = (x) => PL + (x * (W - PL - PR)) / T, V = (y) => HT - PB - (y * (HT - PB - PT)) / Y, l = [], big = Y > 14 ? 4 : 2;
    for (let x = 0; x <= T; x++) l.push('<path d="M' + X(x) + " " + PT + "V" + V(0) + '" stroke="' + (x ? "#D5DEEA" : INK) + '" stroke-width="' + (x ? 1 : 2) + '"/>' + '<text x="' + X(x) + '" y="' + (HT - PB + 14) + '" text-anchor="middle">' + x + "</text>");
    for (let y = 0; y <= Y; y++) { const m = y % big === 0; l.push('<path d="M' + PL + " " + V(y) + "H" + (W - PR) + '" stroke="' + (y ? (m ? "#B4C3D6" : "#E3EAF2") : INK) + '" stroke-width="' + (y ? 1 : 2) + '"/>' + (m ? '<text x="' + (PL - 6) + '" y="' + (V(y) + 4) + '" text-anchor="end">' + y + "</text>" : "")); }
    const seg = ([m, b], to, c, w) => { let x0 = 0, x1 = to; const at = (x) => m * x + b; if (m) { const a = (0 - b) / m, z = (Y - b) / m; x0 = Math.max(x0, Math.min(a, z)); x1 = Math.min(x1, Math.max(a, z)); } else if (b < 0 || b > Y) return ""; return x1 > x0 ? '<path d="M' + r2(X(x0)) + " " + r2(V(at(x0))) + "L" + r2(X(x1)) + " " + r2(V(at(x1))) + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" fill="none"/>' : ""; };
    if (t.graph) { const [[a, b], [c, d]] = shown; l.push('<path d="M' + X(a) + " " + V(b) + "L" + X(c) + " " + V(d) + '" stroke="#2B5BA8" stroke-width="4" fill="none"/>'); } if (o.truth) l.push(seg(o.truth, T, "#2B5BA8", 7)); if (o.mine) l.push(seg(o.mine, Math.min(T, o.at == null ? T : o.at), "#E08A00", 3.4));
    shown.forEach(([x, y]) => l.push('<circle cx="' + X(x) + '" cy="' + V(y) + '" r="5" fill="#2B5BA8" stroke="#fff" stroke-width="1.6"/>'));
    return '<svg viewBox="0 0 ' + W + " " + HT + '" role="img" aria-label="' + (o.label || "A graph of meters by seconds.") + '" font-family="inherit" font-size="12" font-weight="700" fill="' + INK + '"><rect width="' + W + '" height="' + HT + '" rx="10" fill="#fff"/>' + l.join("") + '<text x="' + (PL + (W - PL - PR) / 2) + '" y="' + (HT - 5) + '" text-anchor="middle">Seconds</text><text transform="translate(10 ' + (PT + (HT - PT - PB) / 2) + ') rotate(-90)" text-anchor="middle">Meters</text></svg>';
}
export const tableOf = (t) => [[(t.heads || ["Seconds"])[0], ...t.table.map((p) => p[0])], [(t.heads || ["", "Meters"])[1], ...t.table.map((p) => p[1])]];

function pace(c) {
    const at = (r, x) => r[0] * x + r[1], on = (d) => [clamp(d, -1.3, TRACK_M + 0.9), LIGHT], photo = ([x, d]) => x + " s: " + d + " m";
    const high = (t, i) => (i && Math.abs(t.seen[i][1] - t.seen[i - 1][1]) < 3.4 && !(i > 1 && high(t, i - 1)) ? -27 : 0);   // two photos close together: the second one's words go over the first's
    function photos(t, all) { if (!t.graph || all) t.seen.forEach((p, i) => { c.who("seen" + i, c.kit(t.who)).at([p[1], LANE], t.rule[0] > 0 ? [30, LANE] : [-30, LANE]).pose("jog", 0.32 + i * 0.5); c.tag("seen" + i, photo(p), [p[1], LANE], { head: 1, cls: "mate", dy: high(t, i) }); }); }
    const base = (t) => (t.goal ? [{ k: "line", a: [t.goal, 2.4], b: [t.goal, -2.4], c: SKY, w: 9 }] : []);
    function set() { const t = c.t(); c.stage().ball(null); photos(t); c.who("you", c.YOU).at([-0.8, -2.5], [4, LANE]).pose("ready"); c.tag("you", "You", [-0.8, -2.5], { head: 1, cls: "you" }); if (t.goal) c.tag("goal", "Flag: " + t.goal + " m", [t.goal, 2.44], { h: 120, cls: "blue", keep: true }); c.stage().marks(base(t)); c.chart(t.graph ? chartOf(t) : "", true); }
    /** The light runs by the rule r for T seconds, and at each photo's time it leaves a lamp where it was. With: the runner, going the right way beside it. */
    async function go(r, T, { run = false, say = true } = {}) {
        const t = c.t(), marks = base(t), stops = t.seen.map((p) => ({ x: p[0], d: p[1], done: false })), me = run ? c.who("run", c.kit(t.who)) : null, ms = clamp(T * 520, 1700, 5200); if (run) t.seen.forEach((_, i) => { c.hide("seen" + i); });
        const chart = (x) => c.chart(chartOf(t, { mine: r, at: x, truth: run ? t.rule : null, upto: T })); let drew = -9; await c.tween(ms, (u) => {
            const x = T * u, d = at(r, x), p = on(d); c.stage().ball([...p, 5], 0); c.tag("clock", r1(x).toFixed(1) + " s", [p[0], p[1] - 0.1], { cls: "you", dy: 14 + 27 * stops.filter((s) => s.done).length, keep: true }); if (me) { const q = at(t.rule, x); me.at([clamp(q, -1, TRACK_M + 0.9), LANE], [t.rule[0] > 0 ? 40 : -40, LANE]).pose("jog", Math.abs(t.rule[0]) * x * 0.42); }
            let more = false; stops.forEach((s, i) => { if (s.done || x + 1e-9 < s.x) return; s.done = more = true; const q = at(r, s.x), z = on(q), off = Math.abs(q - s.d) > 1e-6; if (q > -1.3 && q < TRACK_M + 0.9) marks.push({ k: "ring", a: z, c: off ? RED : AMB, r: 13 }); if (off) { marks.push({ k: "line", a: [s.d, LIGHT], b: z, c: RED, w: 6 }); c.sfx("tap"); } if (say) c.tag("lit" + i, s.x + " s: light at " + num(r1(q)) + " m" + (q > TRACK_M + 0.9 || q < -1.3 ? ", off the track" : ""), [z[0], LIGHT - 0.55], { cls: off ? "miss" : "you", dy: 14 + i * 27, keep: true }); if (run) c.tag("seen" + i, photo([s.x, s.d]), [s.d, LANE], { head: 1, cls: "mate", dy: high(t, i) }); });
            if (more) c.stage().marks(marks); if (x - drew > 0.12 || u >= 1) { drew = x; chart(x); }
        }, "light"); c.tag("clock", ""); if (me) me.pose("ready"); return marks;
    }
    async function act(a, v) {
        const t = c.t(), r = [v[0], v[1]], T = Math.max(last(t.seen)[0], a.ok && t.goal ? v[2] : 0, 1), me = c.person("you"); if (t.graph) photos(t, true); me.pose("ready");
        if (!a.ok && a.bad === 2) { await go(r, clamp(v[2], 0.5, 14)); const d = at(r, v[2]); c.tag("late", num(r2(v[2])) + " s: light at " + num(r1(d)) + " m", [clamp(d, 0, TRACK_M), LIGHT - 0.55], { cls: "miss", dy: 14, keep: true }); } else await go(r, T, { run: a.ok });
        if (a.ok) { c.sfx(c.S().st > 2 ? "streak" : "right"); c.person("run").pose("cheer"); me.pose("cheer"); c.draw(); await c.wait(500); return; }
        c.sfx("miss"); me.pose("oops"); c.draw(); await c.wait(500); if (!a.shown) return; await c.wait(500); c.untag(/^(lit|late)/); me.pose("stand"); await go(t.rule, Math.max(T, t.goal ? +t.want.split(",")[2] : 0), { run: true, say: false }); c.draw(); await c.wait(200);
    }
    return { set, act, ticks() {} };
}

function key(c) {
    let L = null; const SIDE = { up: { dy: -17 }, top: { dy: -17 }, down: { dy: 18 }, left: { dx: -30 }, right: { dx: 30 } }, path = (p, col, w, y, shut) => ({ k: "path", p: shut ? [...p, p[0]] : p, c: col, w, y });
    const base = () => [...(L.table ? [{ k: "quads", l: [L.table], c: "#5B6B85", y: 3.4 }] : []), path(L.out, INK, 5, 3.9, true), ...(L.hole ? [path(L.hole, INK, 5, 3.9, true)] : []), ...(L.keep ? L.cuts.map((q) => ({ k: "dash", ...q, c: INK, w: 4, y: 4 })) : []), ...L.rules.map((q) => ({ k: "dash", a: q.a, b: q.b, c: "#7A3E00", w: 5, y: 4.3 })), ...L.rules.filter((q) => q.corner).map((q) => ({ k: "corner", a: q.b, b: q.a, d: q.corner, c: "#7A3E00", y: 4.3 })), ...(L.dot ? [{ k: "ring", a: L.dot, r: 5, c: "#7A3E00", y: 4.3 }] : [])];
    const beside = (y) => [Math.max(-5.75, L.left - 0.75), clamp(y, -0.6, 9.6)], amount = (t, v) => num(r2(v)) + (t.tape ? " m" : " m²");
    function set() { const t = c.t(); L = H.lay(t.shape); c.stage().ball(null); c.stage().marks(base()); L.dims.forEach(([x, p, s], i) => c.tag("dim" + i, x, p, { cls: "leg", ...SIDE[s] })); if (L.table) c.tag("table", "Table", [(L.table[0][0] + L.table[1][0]) / 2, (L.table[0][1] + L.table[2][1]) / 2], { cls: "tick" }); c.who("you", c.YOU).at(beside(9.4), [0, 5]).pose("ready"); }
    /** Exactly so much goes down, a share of what the shape needs. */
    async function put(share) {
        const t = c.t(), me = c.person("you"), ms = clamp(share * 2100, 700, 3000); if (t.tape) { let s = 0, was = L.out[0]; await c.tween(ms, (u) => { const q = H.tape(L, share * u), p = q.at, out = [p[0] + (p[0] < 0 ? -0.75 : 0.75), p[1]]; s += Math.hypot(p[0] - was[0], p[1] - was[1]); was = p; c.stage().marks([...base(), ...(q.path.length > 1 ? [path(q.path, TAPE, 13, 4.1)] : []), ...(q.tail.length ? [path(q.tail, RED, 13, 4.2)] : [])]); me.at([clamp(out[0], -5.9, 5.9), out[1]], p).pose(u < 1 ? "jog" : "ready", s * 0.7); }, "put"); return H.tape(L, share); }
        await c.tween(ms, (u) => { const q = H.pour(L, share * u), y = share * u > 1 ? L.out.reduce((m, p) => Math.min(m, p[1]), 99) : q.at; c.stage().marks([{ k: "quads", l: q.fill, c: PAINT, y: 3.5 }, ...(q.spill.length ? [{ k: "quads", l: q.spill, c: RED, y: 3.45 }] : []), ...base()]); me.at(beside(y), [0, y]).pose(u < 1 ? "jog" : "ready", (9.6 - y) * 0.6); }, "put"); return H.pour(L, share);
    }
    async function act(a, v) {
        const t = c.t(), me = c.person("you"), share = a.ok ? 1 : v[0] / t.full, low = L.out.reduce((m, p) => Math.min(m, p[1]), 99); c.untag(/^(got|part)/); if (t.boxes && a.bad !== 0 && !a.ok) c.tag("cans", num(r2(v[1])) + " cans", [4.6, 1], { cls: "miss", keep: true });
        const q = await put(clamp(share, 0, 40)); c.tag("got", amount(t, v[0]) + (q.all || share <= 1 ? "" : ": far too much"), t.tape ? (q.tail.length ? [(q.tail[0][0] + q.tail[1][0]) / 2, q.at[1]] : q.at) : [0, share < 1 ? Math.max(low + 0.4, q.at - 0.1) : low], { cls: Math.abs(share - 1) < 0.006 ? "hyp" : "miss", dy: t.tape && share > 1 ? 20 : share < 1 ? 22 : 40, keep: true });
        const done = async () => { c.stage().marks([...(t.tape ? [path(L.out, TAPE, 13, 4.1, true)] : [{ k: "quads", l: H.pour(L, 1).fill, c: PAINT, y: 3.5 }]), ...base(), ...(L.keep ? [] : L.cuts.map((x) => ({ k: "dash", ...x, c: INK, w: 5, y: 4.3 })))]); if (!t.tape) L.parts.forEach(([x, p, s], i) => c.tag("part" + i, x, p, { cls: "part", ...SIDE[s] })); else (L.edges || []).forEach(([x, p, s], i) => c.tag("part" + i, x, p, { cls: "part", ...SIDE[s] })); c.tag("got", amount(t, t.full) + (t.boxes ? ", " + t.want.split(",")[1] + " cans" : ""), [0, low], { cls: "hyp", dy: L.dims.some((d) => d[2] === "down") || L.edges ? 46 : 24, keep: true }); };
        if (a.ok) { c.sfx(c.S().st > 2 ? "streak" : "right"); me.pose("cheer"); await done(); c.draw(); await c.wait(500); return; }
        c.sfx("miss"); me.pose("oops"); c.draw(); await c.wait(500); if (!a.shown) return; await c.wait(600); c.untag(/^(got|cans)/); await put(1); me.pose("stand"); await done(); c.draw(); await c.wait(200);
    }
    return { set, act, ticks() {} };
}
export const SHOWS = { pace, key, serve, stripe, bank };
