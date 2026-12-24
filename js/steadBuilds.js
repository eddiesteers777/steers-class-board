/* ==========================================
   Anchor Board — Cloudstead Blueprints on the Remote: what students built. Dec 23 2026.
   A blueprint has no typed answer to read, so this shows the build itself: for each kind of blueprint, how many were right the
   first time, then every miss with a small drawing of what that student built beside one that's right, and what it says about
   their thinking. Only the Remote shows this. The board never shows a miss or a name beside one.

   It reads the answers the Remote already keeps (js/arenaLive.js wickHear): { i: which kind, ok, y: in words, t: [kind, level,
   number], b: the build, fx: right on the second try }. Nothing extra is saved.
========================================== */
import * as BP from "./steadPrints.js?v=8";

const NS = "http://www.w3.org/2000/svg";
const S = (tag, at, text) => { const e = document.createElementNS(NS, tag); Object.entries(at || {}).forEach(([k, v]) => e.setAttribute(k, v)); if (text != null) e.textContent = text; return e; };
const svg = (w, h, label) => { const s = S("svg", { viewBox: "0 0 " + w + " " + h, class: "sbpic", role: "img", "aria-label": label.replace(/[{}]/g, "") }); s.append(S("rect", { width: w, height: h, rx: 7, class: "bg" })); return s; };
const HUE = { red: "#E0574F", blue: "#4B8BE8", white: "#EDF2FA", gold: "#F2C14B" }, ORANGE = "#F08A3C";

/** Towers from the front. Given ones are blue. */
function towers(t, r, label) {
    const h = r.split(",").map(Number), mine = t.slots.filter((s) => s.h == null), all = t.slots.map((s) => ({ t: s.t, v: s.h != null ? s.h : h[mine.indexOf(s)] || 0, up: s.h != null }));
    const lo = Math.min(0, ...all.map((x) => x.v)), hi = Math.max(1, ...all.map((x) => x.v)), W = 150, H = 104, tags = all.every((x) => String(x.t).length < 6), k = Math.min(11, 74 / (hi - lo)), y0 = 10 + hi * k, w = Math.min(20, 130 / all.length - 4), s = svg(W, H, label);
    all.forEach((x, i) => { const cx = (W * (i + 0.5)) / all.length; if (x.v) s.append(S("rect", { x: cx - w / 2, y: x.v > 0 ? y0 - x.v * k : y0, width: w, height: Math.abs(x.v) * k, rx: 1.5, fill: x.up ? HUE.blue : ORANGE })); s.append(S("text", { x: cx, y: x.v > 0 ? y0 - x.v * k - 2.5 : y0 + -x.v * k + 8.5, class: "n" }, BP.num(x.v))); if (tags) s.append(S("text", { x: cx, y: H - 4, class: "n tag" }, x.t)); });
    s.append(S("line", { x1: 6, x2: W - 6, y1: y0, y2: y0, class: "ax" })); return s;
}
/** A coordinate sheet from above. */
function plane(t, r, label) {
    const N = 6, c = 7.4, o = 50, s = svg(100, 100, label); for (let i = -N; i <= N; i++) { s.append(S("line", { x1: o + i * c, x2: o + i * c, y1: 5, y2: 95, class: i ? "gr" : "ax" }), S("line", { y1: o + i * c, y2: o + i * c, x1: 5, x2: 95, class: i ? "gr" : "ax" })); }
    const dot = (l, col) => l.forEach(([u, v]) => s.append(S("rect", { x: o + u * c - 2.8, y: o - v * c - 2.8, width: 5.6, height: 5.6, rx: 1.2, fill: col })));
    if (t.lines) t.lines.forEach(([n, d, b]) => { const y = (x) => (n / d) * x + b; s.append(S("line", { x1: 5, x2: 95, y1: o - y(-45 / c) * c, y2: o - y(45 / c) * c, class: "ln" })); }); if (t.from) dot(t.from, HUE.blue);
    if (/^[NS]$/.test(r)) s.append(S("text", { x: 50, y: 16, class: "n big" }, r === "N" ? "Never cross" : "Same line")); else dot(r.split(" ").map((p) => p.split(",").map(Number)), HUE.gold); return s;
}
/** Flat shapes, square by square. */
function flats(l, label) {
    const g = l.map((t) => t.split("/")), w = g.reduce((a, r) => a + r[0].length + 1.5, 0.5), h = Math.max(...g.map((r) => r.length)) + 1, k = Math.min(11, 150 / w, 90 / h), s = svg(w * k, h * k, label); let x = 1;
    g.forEach((rows) => { rows.forEach((row, v) => [...row].forEach((c, u) => { if (c === "1") s.append(S("rect", { x: (x + u) * k + 0.4, y: (rows.length - 1 - v + 0.5) * k + 0.4, width: k - 0.8, height: k - 0.8, rx: k * 0.14, fill: ORANGE })); })); x += rows[0].length + 1.5; }); return s;
}
/** Solid boxes, drawn on a slant with every block showing. */
function solids(l, label) {
    const c = 0.87, z = l.map((b) => b.split("x").map(Number)), W = z.reduce((a, [w, d]) => a + (w + d) * c + 1, 1), H = Math.max(...z.map(([w, d, h]) => (w + d) / 2 + h)) + 1, k = Math.min(12, 150 / W, 95 / H), s = svg(W * k, H * k, label); let x = 1;
    z.forEach(([w, d, h]) => { const ox = x + d * c, oy = H - 0.5, P = (u, v, y) => ((ox + (u - v) * c) * k).toFixed(1) + "," + ((oy - (u + v) / 2 - y) * k).toFixed(1), face = (p, fill) => s.append(S("polygon", { points: p.join(" "), fill, class: "ed" }));
        for (let y = 0; y < h; y++) { for (let v = 0; v < d; v++) face([P(0, v, y), P(0, v + 1, y), P(0, v + 1, y + 1), P(0, v, y + 1)], "#C9682A"); for (let u = 0; u < w; u++) face([P(u, 0, y), P(u + 1, 0, y), P(u + 1, 0, y + 1), P(u, 0, y + 1)], "#E57F35"); }
        for (let v = d - 1; v >= 0; v--) for (let u = w - 1; u >= 0; u--) face([P(u, v, h), P(u + 1, v, h), P(u + 1, v + 1, h), P(u, v + 1, h)], "#FFAA66"); x += (w + d) * c + 1; }); return s;
}
/** Red towers and gold ones from the front, one side or both. */
function sides(l, label) {
    const z = l.map((t) => { const [a, g] = t.split(";"); return { h: a ? a.split(",").map(Number) : [], g: +g || 0 }; }), hi = Math.max(5, ...z.flatMap((q) => q.h)), rows = Math.min(hi, 5), wide = (q) => q.h.length + (q.g ? Math.ceil(q.g / rows) + 0.5 : 0), W = z.reduce((a, q) => a + Math.max(2, wide(q)) + 2, 0), k = Math.min(11, 150 / W, 90 / (hi + 1)), s = svg(W * k, (hi + 1) * k, label); let x = 1;
    const cell = (u, y, fill) => s.append(S("rect", { x: u * k + 0.4, y: (hi + 0.5 - y - 1) * k + 0.4, width: k - 0.8, height: k - 0.8, rx: k * 0.14, fill }));
    z.forEach((q, i) => { if (i) s.append(S("line", { x1: (x - 1) * k, x2: (x - 1) * k, y1: 4, y2: (hi + 1) * k - 4, class: "ax" })); q.h.forEach((h, j) => { for (let y = 0; y < h; y++) cell(x + j, y, HUE.red); }); for (let n = 0; n < q.g; n++) cell(x + q.h.length + (q.h.length ? 0.5 : 0) + Math.floor(n / rows), n % rows, HUE.gold); x += Math.max(2, wide(q)) + 2; }); return s;
}
/** A floor of colors. */
function floor(t, r, label) {
    const a = t.areas[0], n = r.split(",").map(Number), l = n.flatMap((c, i) => Array(c).fill(["red", "blue", "white"][i])), k = Math.min(12, 150 / (a.w + 1), 90 / (a.d + 1)), s = svg((a.w + 1) * k, (a.d + 1) * k, label);
    l.forEach((c, i) => s.append(S("rect", { x: ((i % a.w) + 0.5) * k + 0.4, y: (Math.floor(i / a.w) + 0.5) * k + 0.4, width: k - 0.8, height: k - 0.8, rx: k * 0.14, fill: HUE[c] }))); return s;
}
const FREE = { shape: (t, r, l) => flats([r], l), shapes: (t, r, l) => flats(r.split("|"), l), box: (t, r, l) => solids([r], l), boxes: (t, r, l) => solids(r.split("|"), l), x: (t, r, l) => sides([r], l), xx: (t, r, l) => sides(r.split("|"), l), colors: floor };
/** A picture of one build, or null when the words say it all. */
export function draw(t, r, label) { try { return !r ? null : t.type === "tow" ? towers(t, r, label) : t.type === "pts" ? plane(t, r, label) : FREE[t.read] ? FREE[t.read](t, r, label) : null; } catch (e) { return null; } }

export function makeBuilds({ el, btn, mathEl }) {
    let open = -1;
    const seen = (G) => Object.values(G.players).filter((p) => !p.tc).flatMap((p) => (p.lg || []).map((x) => ({ nm: p.nm, x })));
    const side = (head, t, r, words) => { const d = el("div", "sbside"), pic = draw(t, r, head + ": " + words); d.append(el("small", null, head)); if (pic) d.append(pic); d.append(mathEl("p", null, words)); return d; };
    function miss({ nm, x }) {
        const c = el("div", "sbmiss"), t = BP.task(...x.t), top = el("p", "sbwho"); top.append(el("b", null, nm), el("span", x.fx ? "yes" : "", x.fx ? "✓ Fixed it on the second try" : x.fx === 0 ? "Missed twice" : "Trying again")); c.append(top, mathEl("p", "sbask", BP.asks(t)));
        const two = el("div", "sbtwo"); two.append(side("Built", t, x.b, x.y || "Not saved"), side("One that's right", t, t.want, BP.inWords(t, t.want))); c.append(two); if (x.b) { const say = BP.judge(t, x.b).say; if (say) { c.append(el("small", "sbtold", "What " + nm + " was told"), mathEl("p", "sbsay", say)); } } return c;
    }
    return {
        clear() { open = -1; },
        panel(p, G) {
            const box = el("div", "sbdesk"), all = seen(G), ks = G.opts.ks || [], again = () => { const q = el("div"); this.panel(q, G); box.replaceWith(q.firstChild); };
            if (!all.length) box.append(el("p", "gpnote", "Builds show here as students check them: what they built, beside one that's right."));
            ks.map((k, i) => { const l = all.filter((o) => o.x.i === i), ok = l.filter((o) => o.x.ok).length; return { k, i, l, ok, part: l.length ? ok / l.length : 2 }; }).sort((a, b) => a.part - b.part || a.i - b.i).forEach(({ k, i, l, ok }) => {
                const K = BP.KINDS[k], on = open === i, b = btn("sbkind" + (on ? " on" : ""), null, () => { open = on ? -1 : i; again(); }), bar = el("i", "sbbar"), fill = el("u"); b.setAttribute("aria-expanded", String(on)); b.disabled = !l.length; fill.style.width = (l.length ? (100 * ok) / l.length : 0) + "%"; bar.append(fill);
                const n = el("span", "sbname"); n.append(el("b", null, K.n), el("small", null, BP.stdOf(k, G.opts.stds) + (l.length ? " · " + ok + " of " + l.length + " right the first time" : " · nobody yet"))); b.append(n, bar); box.append(b);
                if (!on) return; const bad = l.filter((o) => !o.x.ok && o.x.t).reverse(), w = el("div", "sblist"); if (!bad.length) w.append(el("p", "gpnote", "Every one was right the first time.")); bad.slice(0, 30).forEach((o) => w.append(miss(o))); if (bad.length > 30) w.append(el("p", "gpnote", "Showing the newest 30 of " + bad.length + ".")); box.append(w);
            });
            p.append(box);
        },
    };
}
