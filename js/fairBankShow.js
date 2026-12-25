/* ==========================================
   Anchor Board — what happens on the green in Bank Shot (Dec 25 2026, QUEUE 388). js/parkPlay.js is the page it runs on, js/fairBank.js makes and checks the problems, and its roll() says where a putt goes:
   the same numbers that decide it are what is drawn here. js/fairBankPlace.js (3D) and js/fairBankFlat.js (flat) are the hole.

   Before the button the picture shows only what the card says. After a first miss, the way the ball went and the point it was sent at stay, so they can be looked at. Only a right answer, or the second miss,
   shows the mirror image, with the squares on each side of the rail.
     bank(c) -> { set(), act(a, values), ticks(), refit() }     c: what js/parkPlay.js hands a show (js/parkShows.js)
========================================== */
import { roll, flip, laid } from "./fairBank.js?v=1";
const AMB = "#F2B33D", SKY = "#9BD6FF", WHITE = "#FFFFFF", RED = "#FF8A70", LOW = 8, UP = 5, SIDE = 27 / 56, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), num = (v) => (v < 0 ? "−" + -v : String(v)), pt = (p) => "(" + num(p[0]) + ", " + num(p[1]) + ")", far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], lineOf = (r) => (r.v === 0 ? (r.ax === "y" ? "x-axis" : "y-axis") : r.ax + " = " + num(r.v)), J = (r) => (r.ax === "y" ? 1 : 0);
const ENDS = { crab: "The crab stopped it", barrel: "A barrel stopped it", sand: "Into the sand" };

export function bank(c) {
    let off = [0, 0]; const M = (p) => [p[0] - off[0], p[1] - off[1]], B = (b) => [b[0] - off[0], b[1] - off[1], b[2] - off[0], b[3] - off[1]], outOf = (t, r) => (r.v >= (t.hole[J(r)] + t.hole[J(r) + 2]) / 2 ? 1 : -1), railAt = (r, out) => ({ ax: r.ax, v: r.v - off[J(r)], a: r.a - off[1 - J(r)], b: r.b - off[1 - J(r)], out });
    const shooter = () => c.person(c.t().who ? "pal" : "you"), marks = (l) => c.stage().marks(l.map((m) => ({ y: UP, ...m, ...(m.a ? { a: M(m.a) } : {}), ...(m.b ? { b: M(m.b) } : {}), ...(m.p ? { p: m.p.map(M) } : {}) })));

    /* ---------- where things start ---------- */
    function ticks() {
        const t = c.t(), s = c.stage(); if (!t || !t.look || !s) return; c.untag(/^tick/); const [x0, y0, x1, y1] = t.look, wide = Math.abs(s.project([1, 0])[0] - s.project([0, 0])[0]), step = wide >= 27 ? 1 : 2, up = Math.abs(s.project([0, 1])[1] - s.project([0, 0])[1]) >= 17 ? 1 : 2, put = (k, x, p) => c.tag("tick " + k, x, M(p), { cls: "tick" });
        for (let x = x0; x <= x1; x++) if (x > x0 && x < x1 && x % step === 0) put("x" + x, num(x), [x, y0 + 0.34]); for (let y = y0; y <= y1; y++) if (y > y0 && y < y1 && y % up === 0) put("y" + y, num(y), [x0 + 0.34, y]); put("x", "x", [x1 - 0.2, y0 + 0.34]); put("y", "y", [x0 + 0.34, y1 - 0.15]);
    }
    /** Someone stands at the ball, ready to send it at q: beside it, on the side away from us, so the ball is never behind them. */
    function stand(q) { const t = c.t(), b = t.tee, L = far(b, q) || 1, d = [(q[0] - b[0]) / L, (q[1] - b[1]) / L]; let s = d[0] >= 0 ? 1 : -1; if (Math.abs(d[0]) < 0.2) s = b[0] <= (t.hole[0] + t.hole[2]) / 2 ? (d[1] > 0 ? 1 : -1) : d[1] > 0 ? -1 : 1; const p = [b[0] - s * d[1] * SIDE, b[1] + s * d[0] * SIDE], me = shooter(); me.at(M(p), M(b)); me.how = s > 0 ? "" : "2"; me.pose("putt" + me.how); return me; }
    const cupTag = (p, x = "Cup " + pt(p)) => { const t = c.t(), s = c.stage(), low = s.project(M([0, t.look[1] + 0.34]))[1] - s.project(M(p))[1] < 48 || t.rails.some((r) => r.ax === "y" && outOf(t, r) < 0 && !t.flag && Math.abs(p[1] - r.v) <= 1); c.tag("cup", x, M(p), low ? { h: 74, dy: -16, cls: "you", keep: true } : { dy: 25, cls: "you", keep: true }); };
    function railTag(r) { const t = c.t(), out = outOf(t, r), k = 1 - J(r), busy = [t.cup[k], t.image[k], t.tee[k]], near = (v) => Math.min(...busy.map((z) => Math.abs(z - v))), v = [0.14, 0.3, 0.5, 0.7, 0.86].map((u) => r.a + (r.b - r.a) * u).reduce((m, x) => (near(x) > near(m) + 0.01 ? x : m)); c.tag("rail" + r.ax, "Rail: " + lineOf(r), M(k ? [r.v, v] : [v, r.v]), k ? { dx: out * 54, cls: "leg", keep: true } : { dy: -out * 19, cls: "leg", keep: true }); }
    function set() {
        const t = c.t(), s = c.stage(), [x0, y0, x1, y1] = t.look; off = [(x0 + x1) / 2, (y0 + y1) / 2]; s.hole({ ...t, hole: B(t.hole), look: B(t.look), tee: M(t.tee), cup: M(t.cup), to: t.to ? M(t.to) : null, flag: t.flag ? M(t.flag) : null, rails: t.rails.map((r) => railAt(r)), blocks: t.blocks.map((b) => ({ ...b, at: M(b.at) })) }, M([0, 0]));
        s.ball([...M(t.tee), LOW]); if (t.who) c.who("pal", c.kit(t.who)); else c.who("you", c.YOU); stand(t.flag || t.cup); c.tag("who", t.who || "You", shooter().spot, { head: 1, cls: t.who ? "mate" : "you", keep: true }); if (!t.flag) t.rails.forEach(railTag);
        cupTag(t.cup); if (t.flag) c.tag("flag", "Flag " + pt(t.flag), M(t.flag), { dy: 24, cls: "blue", keep: true }); ticks(); names();
    }

    /**
     * Every name on the picture, moved as little as it takes: it never sits on a number of the grid, on another name, or on the ball, the cup or a point in more, and it keeps off the lines when it can.
     * The ones that say the problem choose first, so they stay where they are when an aim or a miss is added. lines: [from, to], in squares.
     */
    const ORDER = ["cup", "flag", "rail", "aim", "end", "who", "sq"], REACH = { rail: 30, sq: 16, end: 44 };
    function names(lines = [], more = []) {
        const t = c.t(), s = c.stage(); if (!t || !s || !t.look) return; const px = (p) => s.project(M(p)), size = (q) => [q.e.offsetWidth / 2 + 1, q.e.offsetHeight / 2 + 1], box = ([x, y], [w, h]) => [x - w, y - h, x + w, y + h], cut = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
        const all = [...c.label.entries()], taken = all.filter(([k]) => /^tick/.test(k)).map(([, q]) => box(c.where(q), size(q))), dots = [t.tee, t.cup, ...(t.to ? [t.to] : []), ...(t.flag ? [t.flag] : []), ...more].map((p) => box(px(p), [9, 9])), on = lines.flatMap(([a, b]) => { const p = px(a), q = px(b), n = Math.ceil(far(p, q) / 8); return Array.from({ length: n + 1 }, (_, i) => lerp(p, q, n ? i / n : 0)); }), rank = (k) => ORDER.findIndex((x) => k.startsWith(x));
        for (const [k, q] of all.filter(([x]) => rank(x) >= 0).sort((a, b) => rank(a[0]) - rank(b[0]))) {
            const wh = size(q), [ax, ay] = c.where({ ...q, w: 0 }, 0, 0), id = ORDER[rank(k)], reach = REACH[id] || 34, r = id === "rail" ? t.rails.find((x) => k === "rail" + x.ax) : null, ends = r && !t.flag ? (J(r) ? [px([r.a, r.v]), px([r.b, r.v])] : [px([r.v, r.a]), px([r.v, r.b])]) : null; let best = null;
            for (let i = -12; i <= 12; i++) for (let j = -8; j <= 8; j++) {
                const dx = q.at0[0] + i * 12, dy = q.at0[1] + j * 10, m = c.where(q, dx, dy), b = box(m, wh); let gx = Math.max(0, b[0] - ax, ax - b[2]), gy = Math.max(0, b[1] - ay, ay - b[3]); if (ends) { const [e, f] = ends, near = (lo, hi, z0, z1) => Math.max(0, lo - z1, z0 - hi); gx = near(b[0], b[2], Math.min(e[0], f[0]), Math.max(e[0], f[0])); gy = near(b[1], b[3], Math.min(e[1], f[1]), Math.max(e[1], f[1])); }
                if (Math.hypot(gx, gy) > reach) continue; let cost = Math.hypot(i * 12, j * 10) * 0.5; for (const x of taken) { const o = cut(b, x); if (o) cost += 900 + o; } for (const x of dots) { const o = cut(b, x); if (o) cost += 500 + o; } for (const p of on) if (p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3]) cost += 9; if (!best || cost < best[0]) best = [cost, dx, dy, b];
            }
            if (best) { [, q.dx, q.dy] = best; taken.push(best[3]); } else taken.push(box(c.where(q), wh));
        }
    }

    /* ---------- the putt ---------- */
    /** Where the straight way from the ball to q leaves the picture, or q. */
    function seen(q) { const t = c.t(), [x0, y0, x1, y1] = t.look, b = t.tee; let u = 1; for (const [j, lo, hi] of [[0, x0, x1], [1, y0, y1]]) { const d = q[j] - b[j]; if (d > 0 && q[j] > hi) u = Math.min(u, (hi - b[j]) / d); if (d < 0 && q[j] < lo) u = Math.min(u, (lo - b[j]) / d); } return u < 1 ? lerp(b, q, u) : q; }
    const upTo = (pts, s) => { const l = [pts[0]]; for (let i = 1; i < pts.length; i++) { const L = far(pts[i - 1], pts[i]); if (s <= L) { l.push(lerp(pts[i - 1], pts[i], L ? s / L : 0)); break; } l.push(pts[i]); s -= L; } return l; };
    /** Sends the ball at q, off the rails rs. col: the color of its way. */
    async function putt(q, rs, { col = AMB, aim = "" } = {}) {
        const t = c.t(), s = c.stage(), R = roll(t, q, rs), L = R.pts.slice(1).reduce((m, p, i) => m + far(R.pts[i], p), 0), me = stand(q), k = me.how, z = seen(q), whole = z === q, line = [{ k: "dash", a: t.tee, b: z, c: SKY, w: 5 }, ...(whole && !t.flag ? [{ k: "ring", a: q, c: SKY, r: 15, w: 6, n: 24 }] : [])]; c.untag(/^(end|sq|aim)/); s.ball([...M(t.tee), LOW]); if (t.to) { s.cup(M(t.cup)); cupTag(t.cup); } marks(line);
        if (aim) c.tag("aim", (small() ? "Aim" : aim) + " " + pt(q), M(z), { ...by(z), cls: "blue", keep: true }); names([[t.tee, z]], whole ? [z] : []); c.draw(); await c.wait(350); await c.tween(300, (u) => { me.pose(["putt" + k, "back" + k, u]); }); const slide = t.to ? (u) => { const p = lerp(t.cup, t.to, u); s.cup(M(p)); c.tag("cup", "Cup", M(p), { dy: 25, cls: "you", keep: true }); } : null;
        await c.tween(110, (u) => { me.pose(["back" + k, "putt" + k, u]); }); c.sfx("jump2"); const corners = []; R.pts.slice(1, 1 + R.hits.length).reduce((m, p, i) => { const e = m + far(R.pts[i], p); corners.push(e); return e; }, 0); let hit = 0;
        await c.tween(clamp(560 + L * 125, 900, 2600), (u) => { const d = L * (1 - Math.pow(1 - u, 1.35)), way = upTo(R.pts, d), p = way[way.length - 1]; s.ball([...M(p), LOW], d * 9); me.pose(["putt" + k, "thru" + k, Math.min(1, u * 6)]); if (slide) slide(Math.min(1, u * 2.2)); while (hit < corners.length && d >= corners[hit] - 1e-6) { hit++; c.sfx("tap"); } marks([...line, ...(way.length > 1 ? [{ k: "path", p: way, c: col, w: 6 }] : [])]); });
        if (slide) cupTag(t.to); if (R.end === "cup") { const e = t.to || t.cup; await c.tween(190, (u) => s.ball([...M(e), LOW - 17 * u])); s.ball(null); } else c.tag("end", ENDS[R.end], M(R.pts[R.pts.length - 1]), { dy: 28, cls: "miss", keep: true });
        names([[t.tee, z], ...R.pts.slice(1).map((q, i) => [R.pts[i], q])], whole ? [z] : []); c.draw(); return { R, line };
    }
    /** How big a square is on the screen; on a phone the words are shorter. A point's name goes past it, away from the green, but never over the numbers along the bottom. */
    const square = () => { const s = c.stage(); return Math.abs(s.project([1, 0])[0] - s.project([0, 0])[0]); }, small = () => square() < 40;
    const by = (p) => { const t = c.t(), s = c.stage(), low = p[1] < (t.hole[1] + t.hole[3]) / 2; return { dy: low && s.project(M([0, t.look[1] + 0.34]))[1] - s.project(M(p))[1] > 54 ? 30 : -30 }; };
    /** The mirror image, and as many squares on this side of the rail as on that one. */
    function why(line, way) {
        const t = c.t(), l = [], C = t.to || t.cup, sq = square(); if (small()) c.untag(/^rail/); let p = C; t.rails.forEach((r, i) => { const m = flip(p, r), j = J(r), foot = j ? [p[0], r.v] : [r.v, p[1]], n = Math.abs(p[j] - r.v), side = j ? { dx: p[0] >= off[0] ? -17 : 17 } : { dy: -17 }; l.push({ k: "line", a: p, b: foot, c: WHITE, w: 5 }, { k: "dash", a: foot, b: m, c: WHITE, w: 5 }); if (n * sq > 40) { c.tag("sq a" + i, String(n), M(lerp(p, foot, 0.5)), { cls: "part", ...side }); c.tag("sq b" + i, String(n), M(lerp(foot, m, 0.5)), { cls: "part", ...side }); } p = m; });
        if (t.to) l.push({ k: "arrow", a: t.cup, b: t.to, c: SKY, w: 5 }); if (!t.flag) { l.push({ k: "ring", a: t.image, c: AMB, r: 15, w: 6, n: 24 }); c.tag("aim", (small() ? "Image " : "Mirror image ") + pt(t.image), M(t.image), { ...by(t.image), cls: "hyp", keep: true }); } marks([...line.filter((m) => m.k === "dash"), { k: "path", p: way, c: AMB, w: 6 }, ...l]); names([...way.slice(1).map((q, i) => [way[i], q]), ...l.filter((m) => m.b).map((m) => [m.a, m.b])], t.flag ? [] : [t.image]); c.draw();
    }
    async function act(a, v) {
        const t = c.t(), s = c.stage(), me = shooter(), lay = (x) => { const [r] = laid(t, x); s.rail(railAt(r, t.tee[J(r)] < x ? 1 : -1)); c.tag("rail" + r.ax, "Rail: " + lineOf(r), M(J(r) ? [r.a + (r.b - r.a) * 0.12, x] : [x, r.a + (r.b - r.a) * 0.12]), { dy: J(r) ? -18 : 0, dx: J(r) ? 0 : 52, cls: "leg", keep: true }); c.sfx("tap"); };
        if (t.flag) lay(v[0]); const q = t.flag || v.slice(-2), x = await putt(q, t.flag ? laid(t, v[0]) : t.rails, { col: a.ok ? AMB : RED, aim: t.flag ? "" : "Your aim" });
        if (a.ok) { c.sfx(c.S().st > 2 ? "streak" : "right"); me.pose("cheer"); why(x.line, x.R.pts); await c.wait(650); return; }
        c.sfx("miss"); me.pose("oops"); c.draw(); await c.wait(650); if (a.shown) { await c.wait(500); if (t.flag) lay(+t.want); const y = await putt(t.flag || t.image, t.rails); me.pose("stand"); why(y.line, y.R.pts); await c.wait(300); return; }
        stand(q); s.ball([...M(t.tee), LOW]); if (t.to) { s.cup(M(t.cup)); cupTag(t.cup); } names([], small() || t.flag ? [] : [q]); c.draw();
    }
    return { set, act, ticks, refit() { ticks(); names(); } };
}
