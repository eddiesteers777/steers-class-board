/* ==========================================
   Anchor Board — what happens on the tennis court in Bounce Test and on the baseball field in Coach's Map (Dec 25 2026). js/parkPlay.js is the page they run on, js/parkShows.js has the first
   shows and says what c is; js/parkScale.js makes and checks the problems.

   Bounce Test   each ball hangs from an arm at its drop height, over a bar at the height it should come up to. The student's number sets the arm, or the bar, and the ball falls and bounces as that ball
                 really does. Only the right number has it just reach the bar. A first miss where they set the bar says "over" or "under", not how high it went.
   Coach's Map   the map is drawn to scale beside the field. The fielder goes exactly as many feet from home plate as they said (or as their pin on the map says), and the ball lands where it lands.
                 A tarp covers exactly the square feet they said. A first miss never says how far it was.

     mapOf(t, o) -> the coach's map, an SVG.     bounces(t, o) -> the graph of bounce by drop, an SVG.
========================================== */
import { TALL, bounceOf, rigsOf, spotOf, ruler } from "./parkScale.js?v=4";
import { paper } from "./parkRuns.js?v=3";
const AMB = "#F2B33D", SKY = "#3FA9FF", WHITE = "#FFFFFF", RED = "#E2584C", GREEN = "#46D08A", INK = "#0E2756", BLUE = "#2B5BA8", ORANGE = "#E08A00", D2R = Math.PI / 180, DARK = { "#E2584C": "#C23B2E", "#3F86E0": "#2B5BA8", "#D8E84A": "#6B8E00" };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), r2 = (v) => Math.round(v * 100) / 100, r1 = (v) => Math.round(v * 10) / 10, num = (v) => (v < 0 ? "−" + -v : String(v)), ease = (u) => u * u * (3 - 2 * u), same = (a, b) => Math.abs(a - b) < 0.006;
const right = (c) => c.sfx(c.S().st > 2 ? "streak" : "right"), inch = (v) => num(r2(v)) + " in.";

/* ---------- Bounce Test: a step of the grid is 60 units, an inch of height is IN. Every height is to the bottom of the ball. ---------- */
export const IN = 1.6, BALL = 11; const TOP = 124, FALL = 0.085, over = (h) => clamp(h, 0, TOP) * IN;
/** Where the balls are, left to right, for this many of them. */
const row = (n) => (n < 2 ? [-0.2] : n === 2 ? [-1.8, 1.4] : n === 3 ? [-2.6, -0.2, 2.2] : [-3.3, -1.25, 0.8, 2.85]);
/** How high a ball is s seconds after it is let go: tops is [the drop, its first bounce, its second...], inches. */
const heightAt = (tops, s) => { let t = s - FALL * Math.sqrt(tops[0]); if (t <= 0) return tops[0] - (s / FALL) ** 2; for (const h of tops.slice(1)) { const w = FALL * Math.sqrt(h); if (t <= 2 * w) return Math.max(0, h - ((t - w) / FALL) ** 2); t -= 2 * w; } return 0; };
/** When it is at the top of its nth bounce. */
const topAt = (tops, n) => FALL * (Math.sqrt(tops[0]) + tops.slice(1, n).reduce((s, h) => s + 2 * Math.sqrt(h), 0) + Math.sqrt(tops[n] || 0));

/** end: it is over, so the right line and what they needed are on it. */
export function bounces(t, end) {
    const asked = !!t.chart, P = paper(120, 100, { left: 40, top: asked ? 28 : 12, xs: 20, ys: 20, fine: 10, xt: "Drop (inches)", yt: "Bounce (inches)", label: end ? "A graph of bounce by drop. The proportional ball is a straight line through 0, 0." : t.aloud || "" }), w = t.want.split(",").map(Number), right_ = t.form === "pick" ? w[0] : -1, dot = (x, y, c, r = 5) => '<circle cx="' + r2(P.X(x)) + '" cy="' + r2(P.V(y)) + '" r="' + r + '" fill="' + c + '" stroke="#fff" stroke-width="1.6"/>', col = (i) => (t.balls.length > 1 ? DARK[t.balls[i][1]] : BLUE);
    const words = (x, y, s, c = INK, up = 1) => { const W = 10 + 7 * s.length, X = clamp(P.X(x) + (up > 0 ? -W - 8 : 9), P.PL + 2, 318 - W), Y = clamp(P.V(y) - (up > 0 ? 24 : -5), 28, 160); return '<rect x="' + r2(X) + '" y="' + r2(Y) + '" width="' + W + '" height="19" rx="5" fill="' + c + '"/><text x="' + r2(X + W / 2) + '" y="' + r2(Y + 14) + '" text-anchor="middle" font-size="12.5" fill="#fff">' + s + "</text>"; }, pt = (p) => "(" + num(r2(p[0])) + ", " + num(r2(p[1])) + ")";
    t.balls.forEach(([, , f], i) => { if (end && right_ >= 0 && i !== right_ && !asked) return; const l = []; for (let x = 0; x <= 120; x += typeof f === "number" ? 120 : 4) { const y = bounceOf(f, x); if (y > 100 || (typeof f !== "number" && x > 100)) break; l.push(r2(P.X(x)) + " " + r2(P.V(y))); } if (typeof f === "number" && l.length < 2) l.push(r2(P.X(100 / f)) + " " + r2(P.V(100))); P.l.push('<path d="M' + l.join("L") + '" stroke="' + col(i) + '" stroke-width="' + (end && i === right_ ? 6 : 4) + '" stroke-linejoin="round" stroke-linecap="round" fill="none"' + (end && right_ >= 0 && i !== right_ ? ' opacity=".35"' : "") + "/>"); });
    if (asked) { let x = P.PL; t.balls.forEach(([n], i) => { P.l.push('<path d="M' + x + ' 14h14" stroke="' + col(i) + '" stroke-width="5" stroke-linecap="round"/><text x="' + (x + 19) + '" y="18.5" font-size="13">' + n + "</text>"); x += 78; }); t.points.forEach((p, i) => { if (end && i !== right_) return; P.l.push(dot(...p, col(i)), words(...p, pt(p), col(i), bounceOf(t.balls[i][2], p[0]) / p[0] > 0.55 ? 1 : -1)); }); }
    if (end) {
        const bar = t.T, need = t.form === "drop" && !t.nth ? [[w[0], bar, 0]] : t.form === "two" ? [[w[0], bar, 0], [w[1], bar, 1]] : t.form === "bar" ? [[t.D, w[w.length - 1], 0]] : t.form === "pick" ? [[t.bar ? t.D : w[1], t.bar ? w[1] : bar, right_]] : []; if (bar && !t.nth) P.l.push('<path d="M' + P.PL + " " + r2(P.V(bar)) + "H" + 308 + '" stroke="' + ORANGE + '" stroke-width="2.5" stroke-dasharray="8 5"/>'); (t.seen || (t.form === "rule" ? t.table : t.form === "wrong" ? t.table.map(([d]) => [d, bounceOf(t.balls[0][2], d)]) : [])).forEach((p) => P.l.push(dot(...p, BLUE)));
        if (t.point) P.l.push(dot(1, t.point, INK, 4), words(1, t.point, pt([1, t.point]), INK, -1).replace(/y="[\d.]+" width/, 'y="' + (P.V(0) - 21) + '" width').replace(/y="[\d.]+" text/, 'y="' + (P.V(0) - 7) + '" text')); if (t.form === "wrong") { const [d, b] = t.table[w[0]]; P.l.push(dot(d, b, RED)); } need.forEach(([x, y, i], j) => P.l.push(dot(x, y, ORANGE, 6), words(x, y, pt([x, y]), INK, need.length > 1 && need[j][0] > need[1 - j][0] ? -1 : 1), void i || ""));
    } return P.svg();
}

export function bounce(c) {
    let L = [], X = [], tapes = []; const YOU = [4.75, -0.2], t = () => c.t(), me = () => c.person("you"), at = (i, h) => [X[i], 0, over(h) + BALL], color = (q) => t().balls[q.x][1];
    /** The arms and the bars. */
    const marks = () => c.stage().marks([...L.flatMap((q, i) => [{ k: "pole", a: [X[i], 0], h: over(q.d == null ? TOP : q.d) + 2 * BALL, top: (TOP + 14) * IN }, ...(q.bar == null ? [] : [{ k: "bar", a: [X[i], 0], h: over(q.bar), c: q.seen || t().form === "wrong" && !q.mine ? WHITE : q.fixed ? SKY : AMB, w: 46 }])]), ...tapes.map(([i, h, col]) => ({ k: "bar", a: [X[i], 0], h: over(h), c: col, w: 34, tape: 1 }))]);
    const hang = () => c.stage().balls(L.map((q, i) => ({ p: q.d == null ? [X[i], 0, BALL] : at(i, q.d), c: color(q) })));
    /** Pixels for a step of the grid; and how far beside a ball its words go: past the bar if there is room, or else on the bar's end, never on the ball. */
    const step = () => c.stage().project([1, 0])[0] - c.stage().project([0, 0])[0], side = () => { const s = step(), bar = (46 / 60) * s, gap = (X.length > 1 ? X[1] - X[0] : 9) * s - 2 * bar; return Math.round(bar + clamp(gap - 30, -8, 36)); };
    /** How far apart two heights are, in pixels. */
    const apart = (a, b) => Math.abs(c.stage().project([0, 0], over(a))[1] - c.stage().project([0, 0], over(b))[1]);
    /** What each one says: its drop over the arm, its bar beside or under it, its ball's name at the foot. */
    function words() {
        L.forEach((q, i) => {
            c.tag("arm" + i, q.d == null ? "" : inch(q.d) + (q.d > TOP ? " is over the top" : ""), [X[i], 0], { h: over(q.d || 0) + 2 * BALL + 12, dy: -14, cls: q.seen || q.given ? "mate" : "you", keep: true }); c.tag("bar" + i, q.bar == null ? "" : inch(q.bar), [X[i], 0], { h: over(q.bar), cls: q.seen || q.fixed ? "leg" : "you", dx: side(), keep: true });
            if (q.said == null) return; const ok = same(q.up, q.bar), one = q.n > 1 || L.length < 2, near = ok || one ? 99 : apart(q.up, q.bar), off = near < 27 ? (q.up >= q.bar ? -1 : 1) * Math.ceil((27 - near) / 2) : 0;   // two numbers close together move apart
            if (q.n > 1) c.tag("first" + i, "First: " + inch(q.tops[1]), [X[i], 0], { h: over(q.tops[1]), dx: -side() - 12, dy: -Math.max(0, 27 - apart(q.tops[1], q.up)), cls: "mate", keep: true }); c.tag("up" + i, q.said, [X[i], 0], { h: over(q.up), dx: one ? -side() : side(), dy: off, cls: ok ? "hyp" : "miss", keep: true }); if (ok || off) c.tag("bar" + i, ok ? "" : inch(q.bar), [X[i], 0], { h: over(q.bar), dx: side(), dy: -off, cls: q.fixed ? "leg" : "you", keep: true });
        });
        L.forEach((q, i) => {
            c.tag("name" + i, t().balls.length > 1 ? t().balls[q.x][0] : "", [X[i], 0], { dy: 20, cls: "tick" });
        });
    }
    /** Everything where the numbers v put it (v: null, before they have said any). */
    function lay(v) { const p = t(); L = rigsOf(p, v); X = row(L.length); tapes = []; L.forEach((q) => { q.said = null; q.given = v == null || p.form === "rule" || p.form === "wrong" || p.form === "bar" || !!p.bar; q.fixed = p.T != null || (p.form === "wrong" && !q.mine); q.tops = q.d == null ? null : tops(p, q); }); marks(); hang(); c.untag(/^(up|first)/); words(); }
    const tops = (p, q) => { const l = [Math.max(0, q.d)]; for (let i = 0; i < q.n; i++) l.push(bounceOf(p.balls[q.x][2], l[i])); for (let i = 0; i < 3; i++) l.push(l[l.length - 1] * 0.42); return l; };
    function set() { c.who("you", c.YOU).at(YOU, [2, -4]).pose("ready"); lay(null); const p = t(); c.chart(p.chart ? bounces(p) : "", true); }
    /** The ones in `go` fall, stop for a moment at the top of the bounce that counts, and settle. say(q): what to write there. */
    async function drop(go, say) {
        const st = c.stage(), all = (fn) => st.balls(L.map((q, i) => ({ p: go.includes(i) ? at(i, fn(q)) : q.d == null ? [X[i], 0, BALL] : at(i, q.d), c: color(q) }))), ends = go.map((i) => topAt(L[i].tops, L[i].n)), last = Math.max(0.01, ...ends); let hit = false; await c.tween(220, (u) => me().pose(["ready", "shoot", ease(u) * 0.8])); c.sfx("jump2");
        await c.tween(last * 1000, (u) => { const s = last * u; all((q) => heightAt(q.tops, Math.min(s, topAt(q.tops, q.n)))); if (!hit && s > FALL * Math.sqrt(L[go[0]].tops[0])) { hit = true; c.sfx("tap"); } }, "drop"); me().pose("ready");
        go.forEach((i) => { const q = L[i], ok = same(q.up, q.bar); tapes.push([i, q.up, ok ? GREEN : RED]); q.said = say(q, ok); if (q.n > 1) tapes.push([i, q.tops[1], WHITE]); }); marks(); words(); c.draw(); await c.wait(850);
        await c.tween(1100, (u) => all((q) => heightAt(q.tops, topAt(q.tops, q.n) + 2.6 * u)), "drop"); all(() => 0); c.draw();
    }
    async function act(a, v) {
        const p = t(), w = p.want.split(",").map(Number), pick = p.form === "pick" || p.form === "wrong", mine = (z) => L.map((_, i) => i).filter((i) => { const q = L[i]; return q.d != null && q.d <= TOP && !q.seen && (p.form === "pick" ? i === z[0] : p.form === "wrong" ? q.mine : true); }), whole = () => L.map((_, i) => i).filter((i) => L[i].d != null && !L[i].off);
        lay(v); c.sfx("tap"); c.draw(); await c.wait(500); const bar = p.form === "bar" || !!p.bar || p.form === "wrong", go = a.ok ? whole() : mine(v);
        if (go.length) await drop(go, (q, ok) => (ok || a.ok ? inch(q.up) : !bar ? inch(q.up) : q.up > q.bar ? "Over the bar" : "Under the bar")); if (a.ok) { right(c); me().pose("cheer"); c.chart(bounces(p, true)); c.draw(); await c.wait(500); return; }
        c.sfx("miss"); me().pose("oops"); c.draw(); await c.wait(600); if (!a.shown) return; await c.wait(600); void pick;   // a first miss is left there to look at
        lay(w); c.draw(); await c.wait(400); await drop(whole(), (q) => inch(q.up)); me().pose("stand"); c.sfx("tap"); c.chart(bounces(p, true)); c.draw(); await c.wait(250);
    }
    return { set, act, refit() { if (L.length) words(); }, ticks() { for (let h = 20; h <= TALL; h += 20) c.tag("tick" + h, h + " in.", [-4.3, 0], { h: h * IN, cls: "tick", dx: -25 }); } };
}

/* ---------- Coach's Map: a step of the grid is a foot; home plate is at 0, 0, second base straight ahead ---------- */
const FENCE = 200, S2 = Math.SQRT1_2, toward = (w, r) => [Math.sin(w * D2R) * r, Math.cos(w * D2R) * r], onBase = (a, b) => [(a - b) * S2, (a + b) * S2], TARP = "#2F6FC4";

/** Words on the map, "4{1/4} in." with a stacked fraction, on a white tab. ax: which part of it is at x (0 its left end, 1 its right). */
function tab(x, y, s, { c = INK, ink = "#fff", ax = 0.5, size = 13, W = 300, H = 210 } = {}) {
    const m = /^(\d*)(?:\{(\d+)\/(\d+)\})?(.*)$/.exec(s), k = size * 0.6, w1 = m[1].length * k, w2 = m[2] ? Math.max(m[2].length, m[3].length) * k * 0.78 + 3 : 0, w3 = m[4].length * size * (m[4].length > 5 ? 0.44 : 0.38), w = w1 + w2 + w3 + 11, h = m[2] ? size * 1.85 : size * 1.5, X = clamp(x - w * ax, 2, W - w - 2), Y = clamp(y - h / 2, 2, H - h - 2); let q = X + 5.5; const T = (a, b, z, v) => '<text x="' + r2(a) + '" y="' + r2(b) + '" font-size="' + r2(z) + '" fill="' + ink + '" text-anchor="' + (v === true ? "middle" : "start") + '">', mid = Y + h / 2;
    let out = '<rect x="' + r2(X) + '" y="' + r2(Y) + '" width="' + r2(w) + '" height="' + r2(h) + '" rx="5" fill="' + c + '"/>'; if (m[1]) { out += T(q, mid + size * 0.36, size) + m[1] + "</text>"; q += w1; } if (m[2]) { const f = size * 0.8, cx = q + w2 / 2; out += T(cx, mid - 2, f, true) + m[2] + "</text>" + '<path d="M' + r2(q + 1) + " " + r2(mid) + "h" + r2(w2 - 2) + '" stroke="' + ink + '" stroke-width="1.3"/>' + T(cx, mid + f * 0.86, f, true) + m[3] + "</text>"; q += w2; } if (m[4]) out += T(q, mid + size * 0.36, size) + m[4].replace(/^ /, "\u00a0") + "</text>"; return out;
}
/** One map: home plate at hx, hy on the paper, px across for every inch of map, s feet to an inch. */
function oneMap(hx, hy, px, s, o, W, H) {
    const F = (ft) => (ft / s) * px, at = ([x, y]) => [hx + F(x), hy - F(y)], P = (p) => { const [x, y] = at(p); return r2(x) + " " + r2(y); }, R = F(FENCE), e = R * S2, l = [], line = (a, b, c, w, d) => '<path d="M' + P(a) + "L" + P(b) + '" stroke="' + c + '" stroke-width="' + w + '"' + (d ? ' stroke-dasharray="' + d + '"' : "") + ' stroke-linecap="round" fill="none"/>', base = (p, q = 3.4) => { const [x, y] = at(p); return '<rect x="' + r2(x - q) + '" y="' + r2(y - q) + '" width="' + 2 * q + '" height="' + 2 * q + '" transform="rotate(45 ' + r2(x) + " " + r2(y) + ')" fill="#fff" stroke="' + INK + '" stroke-width="1.2"/>'; };
    l.push('<path d="M' + r2(hx) + " " + r2(hy) + "L" + r2(hx - e) + " " + r2(hy - e) + "A" + r2(R) + " " + r2(R) + " 0 0 1 " + r2(hx + e) + " " + r2(hy - e) + 'Z" fill="#CFE6B8" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/><path d="M' + [[0, 0], onBase(90, 0), onBase(90, 90), onBase(0, 90)].map(P).join("L") + 'Z" fill="#EBD3AE" stroke="' + INK + '" stroke-width="1.4"/>'); { const [x, y] = at([0, 60.5]); l.push('<circle cx="' + r2(x) + '" cy="' + r2(y) + '" r="3.2" fill="#fff" stroke="' + INK + '" stroke-width="1.2"/>'); }
    if (o.rect) { const [w, h] = o.rect; l.push('<path d="M' + [[0, 0], onBase(w, 0), onBase(w, h), onBase(0, h)].map(P).join("L") + 'Z" fill="rgba(47,111,196,.55)" stroke="' + INK + '" stroke-width="2"/>'); }
    for (const p of [onBase(90, 0), onBase(90, 90), onBase(0, 90)]) l.push(base(p)); const K = o.known; if (K) { const to = K[0] === "base" ? onBase(90, 0) : K[0] === "plate" ? [0, 60.5] : onBase(0, 200); l.push(line([0, 0], to, BLUE, 3.4)); }
    if (o.way != null) { const far = Math.max(...o.pins.map((p) => p.ft), 0); if (far) l.push(line([0, 0], toward(o.way, far), INK, 2.2, "5 4")); o.pins.forEach((p) => { const [x, y] = at(toward(o.way, p.ft)); l.push('<circle cx="' + r2(x) + '" cy="' + r2(y) + '" r="5.4" fill="' + p.c + '" stroke="' + INK + '" stroke-width="1.6"/>'); }); }
    l.push(base([0, 0], 4)); const tabs = []; if (K && K[2] != null) { const [x, y] = K[0] === "base" ? at(onBase(45, 0)) : K[0] === "plate" ? at([0, 30]) : at(onBase(0, 130)); tabs.push(K[0] === "fence" ? tab(x - 6, y + 8, ruler(K[2]) + " in.", { c: BLUE, ax: 1, W, H }) : K[0] === "base" ? tab(x + 6, y + 9, ruler(K[2]) + " in.", { c: BLUE, ax: 0, W, H }) : tab(x + (o.way >= 0 ? -7 : 7), y, ruler(K[2]) + " in.", { c: BLUE, ax: o.way >= 0 ? 1 : 0, W, H })); }
    if (o.rect && o.ab) { const [w, h] = o.rect, a = at(onBase(w / 2, 0)), b = at(onBase(0, h / 2)); tabs.push(tab(a[0] + 5, a[1] + 9, ruler(o.ab[0]) + " in.", { ax: 0, W, H }), tab(b[0] - 5, b[1] + 9, ruler(o.ab[1]) + " in.", { ax: 1, W, H })); } if (o.rect && o.A) { const m = at(onBase(o.rect[0] / 2, o.rect[1] / 2)); tabs.push(tab(m[0], m[1], ruler(o.A) + " sq in.", { W, H })); }
    if (o.way != null) o.pins.forEach((p) => { if (!p.t) return; const [x, y] = at(toward(o.way, p.ft)), left = p.side || (o.way > 0 ? -1 : 1); tabs.push(tab(x + left * 9, y - (p.up || 0), p.t, { c: p.dark || INK, ax: left < 0 ? 1 : 0, W, H })); }); return l.join("") + tabs.join("");
}
/** o.pin: the inches they typed for the pin (a red or a green one: o.c). o.end: it is over, so where the ball lands is on it. */
export function mapOf(t, o = {}) {
    const old = t.old, W = 300, H = 210, two = !!old, q = t.K, know = q && [q[0], q[1], q[2]], ball = (ft, s, c, dark) => ({ ft, c, dark, t: ruler(s) + " in." }), mine = o.pin == null ? [] : [{ ft: clamp(o.pin * t.per, 0, 212), c: o.c || RED, dark: o.c === GREEN ? "#1F7A4B" : "#C23B2E", t: num(r2(o.pin)) + " in." }]; let body = "", foot = "";
    if (two) { const R1 = FENCE / old.s, R2 = FENCE / t.per, px = Math.min((W - 26) / (Math.SQRT2 * (R1 + R2)), 166 / Math.max(R1, R2)), x1 = 9 + R1 * px * S2, x2 = W - 9 - R2 * px * S2, y = H - 24, head = (x, s) => '<text x="' + r2(x) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="13">' + s + "</text>"; body = oneMap(x1, y, px, old.s, { way: t.way, pins: [ball(t.land, old.q, AMB)], known: old.m ? ["base", 0, old.m] : null }, W, H) + oneMap(x2, y, px, t.per, { way: t.way, pins: o.end ? [ball(t.land, t.q, GREEN, "#1F7A4B")] : mine, known: old.m ? ["base", 0, t.m] : null }, W, H) + head(x1, "Old map") + head(x2, "New map"); }
    else {
        const px = (184 / FENCE) * t.per, y = H - 12, pins = t.rect ? [] : t.form === "pin" ? (o.end ? [ball(t.land, t.q, GREEN, "#1F7A4B")] : mine) : [...(t.p ? [{ ...ball(t.start, t.p, "#9BD6FF"), up: 7 }] : []), ball(t.land, t.q, AMB)]; body = oneMap(W / 2, y, px, t.per, { way: t.rect ? null : t.way, pins, known: know, rect: t.rect, ab: t.A ? null : t.ab, A: t.A }, W, H);
        if (!q) { const u = t.u || 1, w = px / u; foot = '<path d="M10 ' + (H - 32) + "v8h" + r2(w) + 'v-8" stroke="' + INK + '" stroke-width="2.4" fill="none"/>' + tab(10, H - 46, (u === 1 ? "1" : ruler(1 / u)) + " in.", { ax: 0, W, H }) + '<text x="10" y="' + (H - 8) + '" font-size="13">' + t.per / u + " feet</text>"; }
    }
    return '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + (two ? "The old map and the new map of the baseball field, drawn to scale." : "The coach's map of the baseball field, drawn to scale.") + '" font-family="inherit" font-weight="800" fill="' + INK + '"><rect width="' + W + '" height="' + H + '" rx="10" fill="#FBF6E9"/>' + body + foot + "</svg>";
}

export function coach(c) {
    const t = () => c.t(), YOU = [-17, -5], me = () => c.person("you"), run = () => c.person("run"), COLD = 22, ft = (v) => num(r2(v)) + " ft", mate = () => t().who || "Kai"; let spill = [], fill = [], ring = null, ball = null;
    const box = ([w, h]) => [[0, 0], onBase(w, 0), onBase(w, h), onBase(0, h)];
    /** The far end of the length they are told. It is blue on the map, and the same line is blue on the field. */
    const known = (p) => (p.K[0] === "base" ? onBase(90, 0) : p.K[0] === "plate" ? [0, 60.5] : onBase(0, FENCE - 2));
    const marks = () => { const p = t(); c.stage().marks([...(p.K ? [{ k: "line", a: [0, 0], b: known(p), c: "#3F86E0", w: 7, y: 4.2 }] : []), ...(p.rect ? [] : [{ k: "machine", a: [0, 0], h: 40, up: 1, yaw: 90 - p.way }, { k: "dash", a: toward(p.way, 12), b: toward(p.way, FENCE - 3), c: WHITE, w: 5, y: 4.4 }]), ...(fill.length ? [{ k: "quads", l: fill, c: TARP, y: 5.2 }] : []), ...(spill.length ? [{ k: "quads", l: spill, c: RED, y: 5.1 }] : []), ...(p.rect ? [{ k: "path", p: [...box(p.rect), [0, 0]], c: AMB, w: 7, y: 5.6 }] : []), ...(ring ? [{ k: "ring", a: ring.p, c: ring.c, r: 34, y: 4.8 }] : [])]); };
    /** How far down the line they are, and what it says over them. */
    const stand = (r, text, cls = "you", face = -1) => { const p = t(), at = toward(p.way, clamp(r, 7, FENCE + 7)); run().at(at, toward(p.way, face < 0 ? 0 : 400)); c.tag("run", text, at, { head: 1, cls, keep: true }); };
    const start = () => { const p = t(); return p.start || COLD; }, hide = () => { ball = null; c.stage().ball(null); };
    function home() { const p = t(); fill = []; spill = []; ring = null; c.untag(/^(ball|tarp|side|far)/); hide(); if (p.rect) { const [w, h] = p.rect; me().at(onBase(-9, 12), onBase(60, 60)).pose("ready"); run().at(onBase(-9, h - 6), onBase(60, 60)).pose("ready"); c.tag("run", "", [0, 0]); void w; } else { me().at(YOU, toward(p.way, 60)).pose("ready"); stand(start(), mate(), "mate"); run().pose("ready"); } marks(); }
    function set() { const p = t(); c.who("you", c.YOU); c.who("run", c.kit(mate())); home(); c.chart(mapOf(p), true); if (p.K) { const [x, y] = known(p).map((v) => v * (p.K[0] === "fence" ? 0.66 : 0.5)); c.tag("known", { base: "90 ft", plate: "60 1/2 ft", fence: "200 ft" }[p.K[0]], [x, y], { cls: "blue", ...(p.K[0] === "base" ? { dx: p.rect ? 42 : 34, dy: p.rect ? 14 : 10 } : p.K[0] === "plate" ? { dx: p.way >= 0 ? -44 : 44 } : { dx: p.way > 0 ? 30 : -34, dy: p.way > 0 ? -9 : 10 }), keep: true }); } }
    /** The fielder goes from r0 to r1 feet out. */
    async function go(r0, r1, text) { const d = Math.abs(clamp(r1, 7, FENCE + 7) - clamp(r0, 7, FENCE + 7)); if (d > 0.4) await c.tween(clamp(d * 15, 380, 2100), (u) => { stand(r0 + (r1 - r0) * u, mate(), "you", r1 > r0 ? 1 : -1); run().pose("jog", d * u * 0.15); }, "run"); stand(r1, text); run().pose("ready"); }
    async function hit(caught) {
        const p = t(), end = toward(p.way, p.land), T = 100 + p.land * 1.25, st = c.stage(); me().pose("cheer"); c.sfx("jump2"); let up = false; await c.tween(clamp(700 + p.land * 6, 900, 1900), (u) => { const h1 = caught ? 70 : 11; ball = [end[0] * u, end[1] * u, 52 + (h1 - 52) * u + 4 * T * u * (1 - u)]; st.ball(ball, u * 12); if (caught && u > 0.7 && !up) { up = true; run().pose("catch"); } }, "hit"); me().pose("ready");
        if (caught) return; c.sfx("tap"); await c.tween(260, (u) => st.ball([end[0], end[1], 11 + 120 * u * (1 - u)], 12 + u)); st.ball([end[0], end[1], 11]); ring = { p: end, c: RED }; marks(); c.tag("ball", "The ball", end, { dy: 24, cls: "miss", keep: true });
    }
    async function cover(share, area, ok) {
        const p = t(), [w, h] = p.rect, lim = Math.sqrt(FENCE ** 2 - h * h) - 2, W1 = Math.min(share * w, lim); c.sfx("tap"); await c.tween(clamp(700 + W1 * 14, 700, 2800), (u) => { const x = W1 * u, a = Math.min(x, w), strip = (x0, x1) => { const n = Math.max(1, Math.ceil((x1 - x0) / 30)), l = []; for (let i = 0; i < n; i++) { const e = x0 + ((x1 - x0) * i) / n, f = x0 + ((x1 - x0) * (i + 1)) / n; l.push([onBase(e, 0), onBase(f, 0), onBase(f, h), onBase(e, h)]); } return l; }; fill = a > 0.2 ? strip(0, a) : []; spill = x > w + 0.2 ? strip(w, x) : []; marks(); me().at(onBase(x + 7, 5), onBase(400, 5)).pose(u < 1 ? "jog" : "ready", x * 0.15); run().at(onBase(x + 7, h - 5), onBase(400, h - 5)).pose(u < 1 ? "jog" : "ready", x * 0.15); }, "tarp");
        c.tag("tarp", num(r2(area)) + " sq ft" + (share * w > lim ? ": far too much" : ""), onBase(Math.max(12, W1 / 2), h / 2), { cls: ok ? "hyp" : "miss", keep: true });
    }
    async function act(a, v) {
        const p = t(), w = p.want.split(",").map(Number), z = v[v.length - 1]; home(); if (p.rect) { const full = p.rect[0] * p.rect[1]; await cover(clamp(z / full, 0, 40), z, a.ok); if (!a.ok) { c.sfx("miss"); me().pose("oops"); c.draw(); await c.wait(700); if (!a.shown) return; await c.wait(500); home(); await cover(1, full, true); } else { right(c); me().pose("cheer"); run().pose("cheer"); } sides(); if (a.shown) me().pose("stand"); c.draw(); await c.wait(450); return; }
        const pin = p.form === "pin" || p.form === "new", say = (x) => (p.form === "run" ? "Runs in " + ft(x[x.length - 1]) : ft(spotOf(p, x))); if (pin) { c.sfx("tap"); c.chart(mapOf(p, { pin: z, c: a.ok ? GREEN : RED }), true); await c.wait(500); }
        await go(start(), spotOf(p, v), say(v)); await c.wait(200); await hit(a.ok); if (a.ok) { ring = { p: toward(p.way, p.land), c: GREEN }; marks(); right(c); run().pose("cheer"); me().pose("cheer"); c.tag("run", p.form === "run" ? "Ran in " + ft(p.start - p.land) : ft(p.land), run().spot, { head: 1, cls: "hyp", keep: true }); c.chart(mapOf(p, { end: true }), true); c.draw(); await c.wait(500); return; }
        c.sfx("miss"); run().pose("oops"); me().pose("oops"); c.draw(); await c.wait(700); if (!a.shown) return; await c.wait(500); const from = p.form === "run" ? p.start : spotOf(p, v); c.untag(/^ball/); ring = null; hide(); marks(); run().pose("ready"); await go(clamp(from, 7, FENCE + 7), p.land, say(w)); await hit(true); ring = { p: toward(p.way, p.land), c: GREEN }; marks(); me().pose("stand"); c.sfx("tap"); c.tag("run", p.form === "run" ? "Ran in " + ft(p.start - p.land) : ft(p.land), run().spot, { head: 1, cls: "hyp", keep: true }); c.chart(mapOf(p, { end: true }), true); c.draw(); await c.wait(250);
    }
    function sides() { const [w, h] = t().rect; c.tag("known", ""); c.tag("side0", ft(w), onBase(w / 2, 0), { cls: "leg", dx: 34, dy: 10, keep: true }); c.tag("side1", ft(h), onBase(0, h / 2), { cls: "leg", dx: -34, dy: 10, keep: true }); }
    return { set, act, ticks() {} };
}
void r1;
