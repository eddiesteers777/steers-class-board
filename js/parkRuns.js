/* ==========================================
   Anchor Board — what happens on the basketball court in Fast Break and in front of the goal in Read the Keeper (Dec 25 2026). js/parkPlay.js is the page they run on, js/parkShows.js has
   the first shows and says what c is; js/parkRead.js makes and checks the problems.

   Fast Break        a ring lies on the floor where they said the catch is, and the ball and the teammate each go by their own rule until the second they said. Only the right point has all three in one place.
                     When they write the teammate's rule, the teammate runs by it beside the ball. The graph of both lines shows only once it is over (or when the problem is about the graph).
   Read the Keeper   they have said how many. Then every kick is taken: a few to watch, the rest quicker, while the share that go in (or are saved) is drawn kick by kick beside the line they said.
                     The kicks are js/parkRead.js kicksOf(): the keeper's real chances, and never a reason for a point.

     paper(T, Y, o) -> { X, V, l, svg() }     graph paper, T across and Y up; put more into l. js/parkShows.js draws the track's graph on it too.
========================================== */
import { COURT_M, yAt, kicksOf } from "./parkRead.js?v=3";
const AMB = "#F2B33D", WHITE = "#FFFFFF", RED = "#E2584C", GREEN = "#46D08A", INK = "#0E2756", BLUE = "#2B5BA8", ORANGE = "#E08A00", CORAL = "#D2492F", LEAF = "#2F8F5B";
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), r2 = (v) => Math.round(v * 100) / 100, r1 = (v) => Math.round(v * 10) / 10, num = (v) => (v < 0 ? "−" + -v : String(v)), ease = (u) => u * u * (3 - 2 * u);
const right = (c) => c.sfx(c.S().st > 2 ? "streak" : "right");

/* ---------- graph paper ---------- */
const W = 320, HT = 216, PL0 = 34, PB = 34, PR = 12;
/** o: { top (room over it), label, xt, yt (the words along the sides), xs, ys (a number every so many), fine (a line every so many up the side) } */
export function paper(T, Y, o = {}) {
    const PT = o.top || 10, PL = o.left || PL0, X = (x) => PL + (x * (W - PL - PR)) / T, V = (y) => HT - PB - (y * (HT - PB - PT)) / Y, l = [], xs = o.xs || 1, ys = o.ys || (Y > 14 ? 4 : 2), fine = o.fine || 1, unit = o.unit || "";
    for (let x = 0; x <= T; x += xs) l.push('<path d="M' + X(x) + " " + PT + "V" + V(0) + '" stroke="' + (x ? "#D5DEEA" : INK) + '" stroke-width="' + (x ? 1 : 2) + '"/>' + '<text x="' + X(x) + '" y="' + (HT - PB + 14) + '" text-anchor="middle">' + x + "</text>");
    for (let y = 0; y <= Y; y += fine) { const m = y % ys === 0; l.push('<path d="M' + PL + " " + V(y) + "H" + (W - PR) + '" stroke="' + (y ? (m ? "#B4C3D6" : "#E3EAF2") : INK) + '" stroke-width="' + (y ? 1 : 2) + '"/>' + (m ? '<text x="' + (PL - 6) + '" y="' + (V(y) + 4) + '" text-anchor="end">' + y + unit + "</text>" : "")); }
    /** The line of a rule, as much of it as is on the paper, from 0 to `to` across. */
    const seg = ([m, b], to, c, w, dash = "") => { let x0 = 0, x1 = to; const at = (x) => m * x + b; if (m) { const a = (0 - b) / m, z = (Y - b) / m; x0 = Math.max(x0, Math.min(a, z)); x1 = Math.min(x1, Math.max(a, z)); } else if (b < 0 || b > Y) return ""; return x1 > x0 ? '<path d="M' + r2(X(x0)) + " " + r2(V(at(x0))) + "L" + r2(X(x1)) + " " + r2(V(at(x1))) + '" stroke="' + c + '" stroke-width="' + w + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + ' stroke-linecap="round" fill="none"/>' : ""; };
    return { X, V, PL, l, seg, svg: () => '<svg viewBox="0 0 ' + W + " " + HT + '" role="img" aria-label="' + (o.label || "A graph of meters by seconds.") + '" font-family="inherit" font-size="12" font-weight="700" fill="' + INK + '"><rect width="' + W + '" height="' + HT + '" rx="10" fill="#fff"/>' + l.join("") + '<text x="' + (PL + (W - PL - PR) / 2) + '" y="' + (HT - 5) + '" text-anchor="middle">' + (o.xt || "Seconds") + '</text><text transform="translate(10 ' + (PT + (HT - PT - PB) / 2) + ') rotate(-90)" text-anchor="middle">' + (o.yt || "Meters") + "</text></svg>" };
}

/* ---------- Fast Break: x is seconds, y is meters down the court; two lanes, the ball goes down the middle ---------- */
const LANE = 0.75, OFF = COURT_M + 1.3, AT0 = -0.9;
/** The ball's line and the teammates'. end: it is over, so the point they share is on it too. */
export function linesOf(t, end) {
    const rules = [["Ball", t.ball, ORANGE], ...t.mates.map(([w, r], i) => [w, r, i ? LEAF : BLUE])], X = t.form === "point" ? t.meet[0] : t.form === "aim" ? t.time : 4, T = Math.max(t.room ? t.room[0] : Math.ceil(X) + 1, t.form === "rule" ? 5 : 3), to = end || !t.graph ? T : t.graph, high = Math.max(t.room ? t.room[1] : 0, ...(t.form === "rule" ? rules.map(([, r]) => yAt(r, T)) : [yAt(t.ball, X), ...rules.map(([, r]) => r[1])])), Y = Math.min(28, Math.ceil((high + 1) / 2) * 2), P = paper(T, Y, { top: 27, label: end ? "A graph of meters by seconds, with a line for the ball and one for each teammate." : t.aloud || "" }), twin = t.gap === 0;
    rules.forEach(([, r, c], i) => P.l.push(P.seg(r, to, c, twin ? (i ? 3.4 : 9) : 4))); let at = P.PL; rules.forEach(([w, , c]) => { P.l.push('<path d="M' + at + " 14h16" + '" stroke="' + c + '" stroke-width="4" stroke-linecap="round"/><text x="' + (at + 22) + '" y="18.5" font-size="13">' + w + "</text>"); at += 40 + 7.6 * w.length; });
    if (end && t.form !== "rule") { const [x, y] = t.form === "aim" ? [t.time, yAt(t.ball, t.time)] : t.meet, s = "(" + num(x) + ", " + num(y) + ")", left = P.X(x) > W * 0.6, w = 10 + 7.4 * s.length, cx = left ? P.X(x) - 12 - w : P.X(x) + 12, cy = clamp(P.V(y) + 6, 32, HT - PB - 26); P.l.push('<circle cx="' + r2(P.X(x)) + '" cy="' + r2(P.V(y)) + '" r="6" fill="' + AMB + '" stroke="' + INK + '" stroke-width="2"/><rect x="' + r2(cx) + '" y="' + r2(cy) + '" width="' + r2(w) + '" height="21" rx="6" fill="' + INK + '"/><text x="' + r2(cx + w / 2) + '" y="' + r2(cy + 15) + '" text-anchor="middle" font-size="13" fill="#fff">' + s + "</text>"); }
    return P.svg();
}
export function fast(c) {
    let ring = null; const t = () => c.t(), lane = (i) => (i ? -LANE : LANE), id = (i) => "mate" + i, me = () => c.person("you"), on = (y) => clamp(y, AT0, OFF), hop = (d) => 13 + 50 * Math.abs(Math.cos((Math.PI * d) / 2.7)), ahead = (r, i) => [r[0] < 0 ? -90 : 90, lane(i)];
    const marks = () => c.stage().marks(ring ? [{ k: "ring", a: [on(ring.y), 0], c: ring.c, r: 34, y: 4.4 }, { k: "line", a: [on(ring.y), -1.3], b: [on(ring.y), 1.3], c: ring.c, w: 5, y: 4.2 }] : []), put = (y, col) => { ring = y == null ? null : { y, c: col }; marks(); c.tag("ring", y == null ? "" : "Catch: " + num(r2(y)) + " m", [on(y || 0), -1.62], { cls: col === RED ? "miss" : "you", dy: 36, keep: true }); };
    const name = (i, text, cls = "mate") => { const p = c.person(id(i)), q = !i && t().mates[1] && c.person(id(1)), up = q && q.spot ? 24 * clamp(7 - Math.abs(p.spot[0] - q.spot[0]), 0, 1) : 0; c.tag("name" + i, text, p.spot, { head: 1, dy: -up, cls, keep: true }); };   /* two close together: the far one's name goes over the near one's */
    /** Before the throw: you with the ball where its rule starts, everyone else where theirs does. A teammate whose rule isn't written yet waits beside you. */
    function home() { const p = t(), s = p.ball[1]; me().at([s - 0.5, 0], [90, 0]).pose("hold"); c.stage().ball([s - 0.26, 0, 62]); p.mates.forEach(([w, r], i) => { const q = c.person(id(i)); if (p.form === "rule") q.at([s - 0.6, 1.7], [90, 1.7]); else q.at([r[1], lane(i)], ahead(r, i)); q.pose(r[0] === 0 ? "catch" : "ready"); name(i, w); }); c.untag(/^(clock|gap)/); }
    function set() { ring = null; c.who("you", c.YOU); t().mates.forEach(([w], i) => c.who(id(i), c.kit(w))); c.tag("ring", ""); home(); c.chart(t().graph ? linesOf(t()) : "", true); }
    /** Everyone goes by the rules in R from 0 to T seconds, or until the ball is past the end of the court. */
    async function run(T, R, gap) {
        const p = t(), B = p.ball, last = Math.max(0, Math.min(T, B[0] > 0 ? (OFF - B[1]) / B[0] : T)); if (last > 0) { await c.tween(170, (u) => { me().pose(["hold", "shoot", ease(u) * 0.55]); c.stage().ball([B[1] - 0.26 + 0.26 * u, 0, 62 + u]); }); c.sfx("jump2"); }
        if (last > 0) await c.tween(clamp(last * 640, 700, 4200), (u) => {
            const x = last * u, y = yAt(B, x); c.stage().ball([on(y), 0, hop(y - B[1])], y * 1.5); c.tag("clock", r1(x).toFixed(1) + " s", [on(y), -0.15], { cls: "you", dy: 16, keep: true }); if (x > 0.35) me().pose("ready");
            R.forEach((r, i) => { const q = c.person(id(i)), z = r[0] * x + r[1]; q.at([on(z), lane(i)], ahead(r, i)).pose(r[0] === 0 ? "catch" : "jog", Math.abs(r[0]) * x * 0.42); if (z !== on(z)) q.pose("ready"); name(i, p.mates[i][0]); });
            if (gap) { const d = r1(yAt(R[0], x) - y); c.tag("gap", d ? num(Math.abs(d)) + " m " + (d > 0 ? "ahead" : "behind") : "Side by side", [on((yAt(R[0], x) + y) / 2), LANE], { head: 1, cls: "leg", dy: -27, keep: true }); }
        }, "run"); R.forEach((r, i) => { const q = c.person(id(i)); q.pose(r[0] === 0 ? "catch" : "ready"); }); return last;
    }
    /** Where the ball and each of them are at x seconds, in words. */
    const told = (R, x, all) => { const p = t(), y = yAt(p.ball, x); c.tag("clock", num(r2(x)) + " s" + (all ? " · Ball " + (y > OFF ? "past the end line" : num(r2(y)) + " m") : ""), [on(y), -0.15], { cls: "you", dy: 16, keep: true }); R.forEach((r, i) => name(i, p.mates[i][0] + ": " + num(r2(yAt(r, x))) + " m")); };
    async function take() { const q = c.person(id(0)), [x] = q.spot, d = t().mates[0][1][0] < 0 ? -1 : 1, from = t().form === "aim" ? t().time : t().meet[0], h = hop(yAt(t().ball, from) - t().ball[1]); await c.tween(200, (u) => { q.pose(["ready", "catch", u]); c.stage().ball([x + 0.12 * d * u, LANE * 0.72 * u, h + (66 - h) * u]); }); }
    async function act(a, v) {
        const p = t(), W2 = p.want.split(",").map(Number); if (p.form === "rule") return beside(a, v, W2); const rules = (w) => p.mates.map(([, r], i) => (p.form === "aim" && !i ? [w[0], r[1]] : r)), at = (w) => (p.form === "aim" ? p.time : w[0]); home(); c.untag(/^ring/); put(v[1], AMB); c.sfx("tap"); c.draw(); await c.wait(350);
        const x = await run(at(v), rules(v)); if (a.ok) { put(v[1], GREEN); await take(); right(c); me().pose("cheer"); c.person(id(0)).pose("cheer"); told(rules(v), x); c.chart(linesOf(p, true)); c.draw(); await c.wait(550); return; }
        told(rules(v), Math.max(0, x), true); put(v[1], RED); c.sfx("miss"); me().pose("oops"); c.draw(); await c.wait(700); if (!a.shown) return; await c.wait(500);   // a first miss is left there to look at
        home(); put(W2[1], AMB); await run(at(W2), rules(W2)); put(W2[1], GREEN); await take(); c.sfx("tap"); told(rules(W2), at(W2)); me().pose("stand"); c.chart(linesOf(p, true)); c.draw(); await c.wait(250);
    }
    /** They wrote the teammate's rule: the teammate goes to where it starts, and runs by it beside the ball. */
    async function beside(a, v, w) {
        const p = t(), T = 5, go = async (r) => { home(); const q = c.person(id(0)), from = q.spot, to = [on(r[1]), LANE]; await c.tween(420, (u) => { q.at([from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u], u < 1 ? to : [90, LANE]).pose("jog", u * 1.6); name(0, p.mates[0][0]); }); q.pose("ready"); name(0, p.mates[0][0] + ": " + num(r2(r[1])) + " m"); c.draw(); await c.wait(350); await run(T, [r], true); };
        await go(v); if (a.ok) { right(c); me().pose("cheer"); c.person(id(0)).pose("cheer"); c.chart(linesOf(p, true)); c.draw(); await c.wait(550); return; } c.sfx("miss"); me().pose("oops"); c.draw(); await c.wait(700); if (!a.shown) return; await c.wait(400); await go(w); c.sfx("tap"); me().pose("stand"); c.chart(linesOf(p, true)); c.draw(); await c.wait(250);
    }
    return { set, act, ticks() { for (let x = 0; x <= COURT_M; x += 5) c.tag("tick" + x, x + " m", [x, -1.62], { cls: "tick", dy: 12 }); } };
}

/* ---------- Read the Keeper: x to the right, y toward the goal, 5 away ---------- */
const SX = [-1.6, 0, 1.6], LINE_Y = 4.72, OFFB = [-1.05, -0.95], ON = [-0.5, -0.45], KICKS = { goals: "went in", saves: "saved" };
/** What the kicks have come to after i of them. said: [{ v, c, t }], the lines they are held against. */
export function tally(t, q, i, said) {
    const PL = t.form === "fair" || t.form === "until" ? 42 : 50, top = (s) => '<text x="' + PL + '" y="19" font-size="15">' + s + "</text>", save = (k) => (k[0] === k[1]) === (t.asks === "saves"), sofar = q.list.slice(0, i), hits = sofar.filter(save).length;
    if (t.form === "fair") {   // three bars, and what the model says for one of them
        const n = [0, 1, 2].map((s) => sofar.filter((k) => k[1] === s).length), Y = Math.ceil((Math.max(...t.odds, ...said.map((x) => Math.min(x.v, t.kicks))) + 3) / 10) * 10, P = paper(3, Y, { left: PL, top: 28, xs: 9, ys: Y > 40 ? 20 : 10, fine: Y > 40 ? 10 : 5, xt: "Where the keeper went", yt: "Kicks", label: "Bars for how many times the keeper went left, middle and right." }); P.l.splice(0, 1);
        n.forEach((k, s) => P.l.push('<rect x="' + r2(P.X(s + 0.2)) + '" y="' + r2(P.V(k)) + '" width="' + r2(P.X(0.6) - P.X(0)) + '" height="' + r2(P.V(0) - P.V(k)) + '" rx="3" fill="' + (s === t.to ? BLUE : "#A9BBD2") + '"/><text x="' + r2(P.X(s + 0.5)) + '" y="' + (HT - PB + 14) + '" text-anchor="middle">' + ["Left", "Middle", "Right"][s] + '</text><text x="' + r2(P.X(s + 0.5)) + '" y="' + r2(P.V(k) - 5) + '" text-anchor="middle" font-size="13">' + (k || "") + "</text>"));
        said.forEach((x) => { if (x.v <= Y && x.v >= 0) P.l.push('<path d="M' + r2(P.X(t.to + 0.06)) + " " + r2(P.V(x.v)) + "H" + r2(P.X(t.to + 0.94)) + '" stroke="' + x.c + '" stroke-width="4" stroke-dasharray="8 5"/>'); }); P.l.push(top(i + " kicks. " + said.map((x) => '<tspan fill="' + x.c + '">' + x.t + "</tspan>").join(" "))); return P.svg();
    }
    const until = t.form === "until", n = q.n, step = [1, 2, 5, 10, 20, 25, 30, 50, 100, 200, 500, 1000].find((s) => n / s <= 6) || 1000, high = until ? Math.max(t.goal * 1.3, q.hits * 1.08, 4) : 100, ys = until ? [2, 5, 10, 20, 50, 100, 200, 500, 1000].find((s) => high / s <= 5) || 1000 : 50, Y = until ? Math.ceil(high / ys) * ys : 100, P = paper(n, Y, { left: PL, top: 28, xs: step, ys, fine: until ? ys : 25, unit: until ? "" : "%", xt: "Kicks", yt: until ? (t.asks === "saves" ? "Saves" : "Goals") : t.asks === "saves" ? "Saved" : "Went in", label: "How the kicks came out: " + hits + " of " + i + " " + KICKS[t.asks] + "." });
    let k = 0; const pts = [], every = Math.max(1, Math.floor(n / 150)); sofar.forEach((x, j) => { if (save(x)) k++; if (j % every === 0 || j === i - 1) pts.push(r2(P.X(j + 1)) + " " + r2(P.V(until ? k : (100 * k) / (j + 1)))); }); if (until && pts.length) pts.unshift(r2(P.X(0)) + " " + r2(P.V(0)));
    said.forEach((x) => { const v = until ? x.v : (100 * x.v) / n; if (v < 0 || v > Y) return; P.l.push('<path d="M' + PL + " " + r2(P.V(v)) + "H" + (W - PR) + '" stroke="' + x.c + '" stroke-width="3" stroke-dasharray="9 6"/>'); }); if (pts.length > 1) P.l.push('<path d="M' + pts.join("L") + '" stroke="' + BLUE + '" stroke-width="3" stroke-linejoin="round" fill="none"/>'); if (pts.length) { const [x, y] = pts[pts.length - 1].split(" "); P.l.push('<circle cx="' + x + '" cy="' + y + '" r="5" fill="' + BLUE + '" stroke="#fff" stroke-width="1.6"/>'); }
    P.l.push(top('<tspan fill="' + BLUE + '">' + hits + " of " + i + " " + KICKS[t.asks] + '</tspan><tspan dx="12" font-size="13" fill="' + (said[0] || {}).c + '">' + ((said[0] || {}).t || "") + "</tspan>")); return P.svg();
}
export function keeper(c) {
    const t = () => c.t(), me = () => c.person("you"), K = () => c.person("keeper"), DIVE = ["diveL", "catch", "diveR"];
    function home() { me().at(OFFB, [0, 5]).pose("ready"); K().at([0, LINE_Y], [0, 0]).pose("keep"); c.stage().ball([0, 0, 10]); c.untag(/^(call|digit)/); }
    function set() { c.who("you", c.YOU); c.who("keeper", c.dress("Rex", 4, 8)); c.stage().marks([{ k: "ring", a: [0, 0], c: WHITE, r: 15 }]); home(); c.chart(""); }
    /** One kick, s from 0 (standing) to 1 (it is over). */
    function kick([to, dive, digit], s, loud) {
        const saved = to === dive, run = clamp(s / 0.2, 0, 1), f = clamp((s - 0.2) / 0.34, 0, 1), e = ease(clamp((s - 0.24) / 0.28, 0, 1)), after = clamp((s - 0.54) / 0.46, 0, 1), X = SX[to], end = saved ? LINE_Y - 0.25 : 5.85, h = saved && to === 1 ? 62 : 56; me().at([OFFB[0] + (ON[0] - OFFB[0]) * run, OFFB[1] + (ON[1] - OFFB[1]) * run], [0, 5]).pose(f <= 0 ? ["ready", "kick", ease(run)] : ["kick", "ready", clamp((s - 0.3) / 0.3, 0, 1)]);
        K().at([SX[dive] * 0.78 * e, LINE_Y], [SX[dive] * 0.78 * e, 0]).pose(["keep", DIVE[dive], e]); const back = saved ? after : 0; c.stage().ball(f <= 0 ? [0, 0, 10] : [X * f * (1 - 0.35 * back), end * f - 2.1 * back, Math.max(10, 10 + (h - 10) * f * (saved ? 1 - back : 1 - 0.8 * after) + 26 * Math.sin(Math.PI * f))], f * 9 + back * 4);
        if (digit != null) c.tag("digit", "Digit " + digit, [SX[dive] * 0.78 * e, LINE_Y], { cls: "leg", dy: 15 }); c.tag("call", s > 0.54 ? (saved ? "Saved" : "Goal") : "", [X, 5], { h: 150, cls: saved ? "miss" : "you" }); if (loud && s > 0.54) loud(saved);
    }
    /** All of them: the first three to watch, then quicker and quicker, with every one counted. */
    async function play(q, said) {
        const p = t(), list = q.list, slow = Math.min(3, q.n), show = (i) => c.chart(tally(p, q, i, said)); let drew = -1; show(0); for (let j = 0; j < slow; j++) { let done = false; await c.tween(940, (s) => { if (s < 0.2) done = false; kick(list[j], s, (saved) => { if (done) return; done = true; c.sfx(saved ? "miss" : "tap"); show(j + 1); }); if (s >= 1) show(j + 1); }, "kick"); }
        const rest = q.n - slow; if (rest > 0) { const N = Math.min(rest, 9), at = (u) => slow + Math.max(1, Math.round(rest * u)); await c.tween(clamp(1500 + rest * 34, 1900, 4600), (u) => { const f = Math.min(N - 1e-6, N * u), j = Math.floor(f); kick(list[at((j + 1) / N) - 1], u >= 1 ? 1 : f - j); const i = Math.max(slow, Math.min(q.n, at(u))); if (i !== drew) { drew = i; show(i); } }, "kick"); } show(q.n);
    }
    async function act(a, v) {
        const p = t(), w = p.want.split(",").map(Number), over = a.ok || a.shown, q = kicksOf(p, over ? w : v, !over), i = p.form === "fair" ? 0 : v.length - 1, line = (x, col, who) => ({ v: p.form === "until" ? p.goal : x[i], c: col, t: p.form === "until" ? "You want " + p.goal : (who || "You said") + " " + num(r2(x[i])) }); home();
        const said = p.form === "fair" ? [{ v: over ? w[0] : v[0], c: over ? ORANGE : CORAL, t: "Model: " + num(r2(over ? w[0] : v[0])) }] : over && !a.ok ? [line(w, ORANGE, "Expect")] : [line(v, a.ok || p.form === "until" ? ORANGE : CORAL)]; await play(q, said);
        if (a.ok) { right(c); me().pose("cheer"); c.draw(); await c.wait(600); return; } c.sfx("miss"); me().pose(a.shown ? "stand" : "oops"); c.draw(); await c.wait(a.shown ? 300 : 700); if (!a.shown) { home(); c.draw(); }
    }
    return { set, act, ticks() { ["Left", "Middle", "Right"].forEach((s, i) => c.tag("tick" + i, s, [SX[i], 5], { h: 151, cls: "tick", dy: 2 })); } };
}
