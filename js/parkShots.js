/* ==========================================
   Anchor Board — what happens on the beach court and on the field in Thread the Serve and Stripe Pass (Dec 24 2026). js/parkPlay.js is the page they run on, js/parkShows.js has the
   other two games' shows and says what c is; js/parkAim.js makes and checks the problems. The student's own numbers move everything: how high the hoop stands, which way the ball leaves.

   Before the button nothing in the picture says the answer: the hoop is down on the sand (or as high as the coach's table has it), and an angle that is asked for has only its letter.
   After a first miss what they did is left there to look at. The path of the serve, and the sizes of the angles, show only once it is over.
========================================== */
import { heightAt, NET_X } from "./parkAim.js?v=4";
const AMB = "#F2B33D", SKY = "#A9DCFF", WHITE = "#FFFFFF", RED = "#E2584C", INK = "#0E2756", GREEN = "#46D08A", D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), r2 = (v) => Math.round(v * 100) / 100, num = (v) => (v < 0 ? "−" + -v : String(v)), ease = (u) => u * u * (3 - 2 * u), same = (a, b) => Math.abs(a - b) < 1e-6, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const right = (c) => c.sfx(c.S().st > 2 ? "streak" : "right");

/* ---------- Thread the Serve: x is meters from the server, a height is 60 to a meter, as the students are ---------- */
const M = 60, RING = 24, LOW = RING + 3, TOP = 5.6 * M;
export function serve(c) {
    let H = [], path = []; const YOU = [-0.45, 0], HAND = [-0.1, 0, 62], MATE = [16.3, 1.9], t = () => c.t(), slope = () => { const [a, b] = t().rule; return a ? 0 : (b * M) / 48; };
    const marks = () => c.stage().marks([...(t().rule[0] ? [] : [{ k: "machine", a: [0, 0], h: Math.max(16, t().rule[2] * M), up: slope() }]), ...H.map((q) => ({ k: "hoop", a: [q.x, 0], h: q.h, box: q.box, c: q.c || AMB })), ...(path.length ? [{ k: "arc", pts: path, c: "#FF6A2B" }] : [])]);
    /** What each hoop says, over it; when two stand close together the second one's words go higher. */
    const put = () => { const st = c.stage(), l = []; H.forEach((q, i) => { if (!q.t) return; const [x, y0] = st.project([q.x, 0], q.h + RING + 6), w = 14 + 4.2 * q.t.length; let dy = -15; while (dy > -120 && l.some(([a, b, v]) => Math.abs(a - x) < v + w && Math.abs(b - y0 - dy) < 28)) dy -= 4; l.push([x, y0 + dy, w]); c.tag("hoop" + i, q.t, [q.x, 0], { h: q.h + RING + 6, dy, cls: q.cls, keep: true }); }); };
    const words = (i, text, cls = "you") => { H[i].t = text; H[i].cls = cls; put(); }, before = (q, i) => (t().fof ? t().fof + "(" + q.x + ")" : t().table ? "x = " + q.x + ": " + num(t().table[i][1]) + " m" : q.x + " m out");
    const hold = () => { const me = c.person("you"), ball = t().rule[0]; me.at(ball ? YOU : [-1.05, 0.75], [8, 0]).pose(ball ? "hold" : "stand"); c.stage().ball(ball ? HAND : null); };
    function set() {
        const p = t(); path = []; H = p.hoops.map((x, i) => ({ x, box: p.pole ? p.box0 * M : 0, h: p.table ? p.table[i][1] * M : (p.pole ? p.box0 * M : 0) + LOW, c: "" })); c.who("you", c.YOU); c.who("mate", c.kit("Kai")).at(MATE, [0, 0]).pose("ready"); hold(); marks(); H.forEach((q, i) => words(i, before(q, i), "mate"));
        if (p.pole) c.tag("box", "Box: " + num(p.box0) + " m", [p.hoops[0], 0], { dx: -62, dy: -12, cls: "leg", keep: true });
    }
    /** The hoops go to where they said, and each says how high that is. */
    async function raise(list, cls) { const from = H.map((q) => q.h); if (list.some((v, i) => v != null && Math.abs(clamp(v * M, LOW, TOP) - from[i]) > 0.5)) { c.sfx("tap"); await c.tween(650, (u) => { list.forEach((v, i) => { if (v == null) return; H[i].h = from[i] + (clamp(v * M, LOW, TOP) - from[i]) * ease(u); words(i, num(r2(v)) + " m", cls); }); marks(); }, "raise"); } list.forEach((v, i) => { if (v == null) return; H[i].h = clamp(v * M, LOW, TOP); words(i, num(r2(v)) + " m", cls); }); marks(); }
    /** The serve flies by the rule, whatever they typed: through a hoop that stands where the ball goes, over or under one that doesn't. */
    async function fly(say, only) {
        const p = t(), me = c.person("you"), r = p.rule, h = (x) => (r[0] * x * x + r[1] * x + r[2]) * M, end = Math.max(NET_X, ...p.hoops) + 0.6, k = (2 * r[0] * end + r[1]) * M, hits = H.map((q) => Math.abs(q.h - heightAt(r, q.x) * M) < 0.35), done = H.map(() => false);
        if (r[0]) { await c.tween(200, (u) => { me.pose(["hold", "ready", ease(u)]); c.stage().ball([HAND[0] * (1 - u), 0, 62 + (h(0) - 62) * u]); }); c.tween(240, (u) => me.pose(["ready", "shoot", ease(u)])); } c.sfx("jump2");
        let last = end; const at = (x) => (x <= end ? h(x) : h(end) + k * (x - end) - 26 * (x - end) ** 2); while (at(last) > 12 && last < 24) last += 0.05;   // past the last hoop it drops to the sand
        await c.tween(clamp(last * 150, 1500, 3000), (u) => { const x = last * u; c.stage().ball([x, 0, Math.max(11, at(x))], x * 1.7); let more = false; H.forEach((q, i) => { if (done[i] || x < q.x) return; done[i] = more = true; q.c = hits[i] ? GREEN : RED; words(i, only || num(r2(say[i])) + " m", hits[i] ? "hyp" : "miss"); c.sfx(hits[i] ? "tap" : "miss"); }); if (more) marks(); }, "serve");
        await c.tween(300, (u) => c.stage().ball([last + 0.5 * u, 0, 11 + 60 * u * (1 - u)], u * 2)); me.pose("ready"); return hits.every(Boolean);
    }
    const dots = () => { const p = t(), end = Math.max(NET_X, ...p.hoops); path = []; for (let x = 0; x <= end + 0.01; x += 0.4) path.push([x, 0, (p.rule[0] * x * x + p.rule[1] * x + p.rule[2]) * M]); marks(); };
    async function act(a, v) {
        const p = t(), me = c.person("you"), all = H.map((q) => q.h / M), typed = H.map((q, i) => (p.table ? (same(v[0], q.x) ? v[1] : null) : p.pole ? p.box0 + v[0] : v[i])); H.forEach((q) => { q.c = ""; }); if (a.shown && p.table) { H.forEach((q, i) => { q.h = p.table[i][1] * M; words(i, before(q, i), "mate"); }); all.splice(0, 9, ...p.table.map((x) => x[1])); }
        const said = typed.map((x, i) => (x == null ? (p.table ? p.table[i][1] : all[i]) : x)); await raise(typed, "you"); if (p.pole) words(0, num(r2(v[0])) + " m pole"); await fly(said, p.pole ? num(r2(v[0])) + " m pole" : "");
        if (a.ok) { right(c); dots(); me.pose("cheer"); c.person("mate").pose("cheer"); c.draw(); await c.wait(500); return; }
        me.pose("oops"); c.draw(); await c.wait(500); if (!a.shown) { hold(); if (p.table) { H.forEach((q, i) => { q.c = ""; q.h = p.table[i][1] * M; words(i, before(q, i), "mate"); }); marks(); } c.draw(); return; }
        await c.wait(400); c.untag(/^box/); const T = p.hoops.map((x) => heightAt(p.rule, x)); H.forEach((q) => { q.c = ""; }); await raise(T, "you"); hold(); await fly(T); dots(); me.pose("stand"); c.draw(); await c.wait(200);
    }
    return { set, act, ticks() { for (let x = 0; x <= 16; x += 4) c.tag("tick" + x, x + (x ? "" : " m"), [x, -4.75], { cls: "tick", dy: 14 }); } };
}

/* ---------- Stripe Pass: angles are in degrees, counterclockwise from the right ---------- */
const go = ([x, y], d, l) => [x + l * Math.cos(d * D2R), y + l * Math.sin(d * D2R)], way = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) / D2R + 360) % 360, gap = (a, b) => Math.abs(((((a - b) % 360) + 540) % 360) - 180), MIDDLE = ["zig", "bend", "trio", "whole"];
export function stripe(c) {
    let L = null; const t = () => c.t();
    /** Where each angle's arc and its words go, and where everyone stands. Several angles share one point, so the places are tried out on the screen: the one where the least lies on something else wins. */
    function lay(p, stay = null) {
        const st = c.stage(), arcs = p.arcs.map((q) => ({ ...q, mid: (q.a + q.b) / 2, wide: q.b - q.a })), first = p.kicks[0], inside = MIDDLE.includes(p.k), at = inside || !p.chain ? first.at : p.start, from = inside ? go(p.start, way(first.at, p.start), 0.42) : null;
        arcs.forEach((q, i) => { const under = arcs.slice(0, i).some((o) => far(o.at, q.at) < 0.1 && gap(o.mid, q.mid) < (o.wide + q.wide) / 2 - 1); q.r = under ? 0.62 : 0.95; q.fill = !under; });
        const one = far(st.project([0, 0]), st.project([1, 0])), small = one < 40, taken = [], wide = (x) => (small ? 18 + 7.6 * x.length : 21 + 8 * x.length), high = 28, over = (a, b) => { const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return w > 0 && h > 0 ? 200 + w * h : 0; }, words = (x, y, t) => [x - wide(t) / 2, y - high / 2, x + wide(t) / 2, y + high / 2], body = (m, name) => { const [x, y] = st.project(m), [, h] = st.head(m); return name ? [[x - 15, Math.min(h, y - 24), x + 15, y + 8], words(st.head(m)[0], h - 11, name)] : [[x - 15, Math.min(h, y - 24), x + 15, y + 8]]; };
        const path = p.lines.map((l) => Array.from({ length: 41 }, (_, i) => st.project([l.a[0] + ((l.b[0] - l.a[0]) * i) / 40, l.a[1] + ((l.b[1] - l.a[1]) * i) / 40]))), on = (r) => path.reduce((s, l) => s + (l.some(([x, y]) => x > r[0] && x < r[2] && y > r[1] && y < r[3]) ? 1 : 0), 0), cost = (l) => l.reduce((s, r) => s + taken.reduce((k, o) => k + over(r, o), 0), 0);
        const mates = p.kicks.filter((k) => k.who).map((k) => ({ who: k.who, at: go(k.to, way(k.at, k.to), 0.32) })); mates.forEach((m) => taken.push(...body(m.at, m.who))); if (from) taken.push(...body(from)); if (stay) taken.push(...body(stay, "You"));
        const can = arcs.map((q) => { const l = [], t = q.ask >= 0 && q.t.length < 8 ? "A = 118°" : q.t; for (let d = 0.85; d <= 3.4; d += 0.15) for (const e of [0, 0.14, -0.14, 0.26, -0.26]) { const g = go(q.at, q.mid + e * q.wide, d), [x, y] = st.project(g), r = words(x, y, t); l.push([cost([r]) * 3 + on(r) * 130 + Math.abs(d - 1.35) * 120 + Math.abs(e) * 160 + (Math.abs(g[0]) > 6.3 || Math.abs(g[1]) > 4.3 ? 2000 : 0), g, r]); } return l.sort((a, b) => a[0] - b[0]); });
        let all = [1e9, []]; (function pick(i, sum, got) { if (sum >= all[0]) return; if (i === arcs.length) { all = [sum, got]; return; } for (const c of can[i].slice(0, 24)) { if (sum + c[0] >= all[0]) break; pick(i + 1, sum + c[0] + got.reduce((k, o) => k + over(c[2], o[2]) * 3, 0), [...got, c]); } })(0, 0, []);   /* all the words together: the set of places with the least on top of anything */
        arcs.forEach((q, i) => { q.put = all[1][i][1]; taken.push(all[1][i][2]); });
        const run = inside || !p.chain ? null : way(first.at, p.start); let best = [1e9]; if (stay) best = [0, stay]; else for (let d = 0; d < 360; d += 10) for (const l of run == null ? [0.75, 0.95, 1.2, 1.5, 1.8, 2.1] : [0.45, 0.65, 0.9, 1.2, 1.5]) { if (run != null && gap(d, run) > 95) continue; const g = go(at, d, l), b = body(g, "You"), s = cost(b) * 3 + on(b[0]) * 420 + on(b[1]) * 40 + l * 90 + (Math.abs(g[0]) > 6.4 || Math.abs(g[1]) > 4.3 ? 3000 : 0); if (s < best[0]) best = [s, g]; }
        if (!stay) taken.push(...body(best[1], "You")); const free = (m, t) => { const [x, y] = st.project(m); return cost([words(x, y, t)]); };
        return { p, arcs, you: best[1], at, mates, from, inside, free };
    }
    const base = () => { const p = t(); return [...L.arcs.map((q) => ({ k: "wedge", a: q.at, from: q.a, to: q.b, r: q.r, c: q.ask >= 0 ? "#8A5A00" : INK, fill: q.fill ? (q.ask >= 0 ? AMB : SKY) : "", w: 4, y: 3 })), ...p.lines.map((q) => (q.k === "stripe" ? { k: "line", a: q.a, b: q.b, c: WHITE, w: 13, y: 3.6 } : { k: q.k === "dash" ? "dash" : "line", a: q.a, b: q.b, c: INK, w: q.k === "dash" ? 6 : 8, y: 3.8 })), ...p.square.map((q) => ({ k: "corner", a: q.at, b: go(q.at, q.a, 1), d: go(q.at, q.b, 1), c: INK, y: 4 })), ...p.kicks.filter((q) => q.who).map((q) => ({ k: "ring", a: go(q.to, way(q.at, q.to), 0.32), r: 30, c: AMB, y: 3.4 }))]; };
    const name = (i, text) => { const q = L.arcs[i]; q.now = text; c.tag("arc" + i, text || q.t, q.put, { cls: q.ask >= 0 ? "you" : "leg" }); }, ball = (p) => c.stage().ball([p[0], p[1], 10]);
    function home() { const p = t(), me = c.person("you"); me.at(L.you, L.inside ? L.from : p.chain ? p.kicks[0].at : p.kicks[0].to).pose("ready"); L.mates.forEach((m) => c.person("to " + m.who).at(m.at, L.at).pose("ready")); if (L.from) c.person("from").at(L.from, L.at).pose("ready"); ball(L.inside ? p.start : p.chain ? p.start : L.at); }
    function set() { const p = t(); L = lay(p); c.who("you", c.YOU); L.mates.forEach((m) => { c.who("to " + m.who, c.kit(m.who)); c.tag("to " + m.who, m.who, m.at, { head: 1, dy: -11, cls: "mate" }); }); if (L.from) c.who("from", c.kit("Mia")); c.tag("you", "You", L.you, { head: 1, dy: -11, cls: "you" }); home(); c.stage().marks(base()); L.arcs.forEach((_, i) => name(i)); }
    /** The picture changed size (the card grew, the phone was turned): the words find their places again; nobody moves. */
    function refit() { const p = t(); if (!L || L.p !== p) return; const N = lay(p, L.you); L.free = N.free; N.arcs.forEach((q, i) => { L.arcs[i].put = q.put; name(i, L.arcs[i].now); }); if (L.off) wide(); }
    /** How far off the pass was: by the arrow's tip, or down its side when something is there. */
    function wide() { const [from, to, said] = L.off, a = way(from, to), d = far(from, to); let best = [1e9]; for (let k = 1.46; k > 0.3; k -= 0.08) for (const e of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) { const m = go(go(from, a, d * k), a + 90, e), s = L.free(m, said) * 3 + Math.abs(1.06 - k) * 400 + Math.abs(e) * 160 + (Math.abs(m[0]) > 6.7 || Math.abs(m[1]) > 4.5 ? 2000 : 0); if (s < best[0]) best = [s, m]; } c.tag("wide", said, best[1], { cls: "miss", keep: true }); }
    const roll = (a, b, fast = 1) => { const l = far(a, b); return c.tween(clamp((280 + l * 190) / fast, 260, 1500), (u) => c.stage().ball([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 10], l * u * 5), "roll"); };
    async function boot(p, to) { p.at(p.spot, to); await c.tween(150, (u) => p.pose(["ready", "kick", ease(u)])); c.sfx("jump2"); }
    /** The passes, each at the angle v says, until one goes wrong. */
    async function play(v, drawn) {
        const p = t(), me = c.person("you"), M2 = [], show = () => c.stage().marks([...base(), ...M2]); let good = true;
        if (L.inside) { await boot(c.person("from"), L.at); await roll(p.start, L.at); c.person("from").pose("ready"); } else if (p.chain) { await boot(me, p.kicks[0].at); await roll(p.start, p.kicks[0].at); }
        for (const q of p.kicks) {
            const a = q.ref + q.sgn * v[q.box], ok = same(v[q.box], q.want), l = far(q.at, q.to); let to = q.to; if (!ok) { let s = Math.max(l, 2.2); const E = (d) => go(q.at, a, d), off = ([x, y]) => Math.abs(x) > 6.7 || Math.abs(y) > 4.4; while (s > 0.6 && off(E(s))) s -= 0.1; to = E(s); }
            if (!p.chain || L.inside) await boot(me, to); if (!p.chain) ball(q.at); await roll(q.at, to); if (!p.chain || L.inside) me.pose("ready");
            if (!ok) { M2.push({ k: "arrow", a: q.at, b: to, c: RED, w: 9, y: 4.3 }); show(); L.off = [q.at, to, num(r2(v[q.box])) + "°"]; wide(); good = false; break; }
            if (drawn) { M2.push({ k: "arrow", a: q.at, b: q.who ? go(q.at, way(q.at, q.to), l - 0.12) : q.to, c: AMB, w: 9, y: 4.3 }); show(); } if (q.who) { c.person("to " + q.who).pose("cheer"); c.sfx("tap"); }
        } return good;
    }
    /** Every angle says how big it is. */
    const tell = () => L.arcs.forEach((q, i) => { const s = num(r2(q.wide)) + "°"; name(i, q.t === s ? s : q.ask >= 0 ? q.t.replace(/^([ABC]).*$/, "$1 = ") + s : s); });
    async function act(a, v) {
        const p = t(), me = c.person("you"), W = p.want.split(",").map(Number), odd = W.findIndex((w, i) => !same(v[i], w) && !p.kicks.some((q) => q.box === i)), kicked = p.kicks.every((q) => same(v[q.box], W[q.box])); L.off = null; c.untag(/^wide/); c.stage().marks(base()); home(); c.draw();
        if (!a.ok && kicked) c.tag("wide", p.boxes[odd][1].replace(/^Angle /, "").replace(/ =$/, "") + " = " + num(r2(v[odd])) + (odd || !p.xs ? "°" : "") + "?", L.you, { cls: "miss", dy: 22, keep: true }); else await play(v, a.ok);
        if (a.ok) { right(c); tell(); me.pose("cheer"); c.draw(); await c.wait(500); return; }
        c.sfx("miss"); me.pose("oops"); c.draw(); await c.wait(500); if (!a.shown) { home(); c.draw(); return; }
        await c.wait(400); L.off = null; c.untag(/^wide/); home(); tell(); await play(W, true); me.pose("stand"); c.draw(); await c.wait(200);
    }
    return { set, act, refit, ticks() {} };
}
