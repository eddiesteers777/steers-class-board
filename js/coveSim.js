/* ==========================================
   Anchor Board — Countdown Cove, one wave as it plays out (no page, no database). Dec 23 2026.
   Numbers swim down the channel on sea animals. Each tower does one piece of math to them, and a number that gets to exactly 0
   turns round and swims home. One that reaches the lamp dims it.
   js/covePlay.js steps this 30 times a second and draws it; tools/arena/cove-sim.mjs steps it with nobody watching, to keep the
   waves fair. Same towers, same wave: the same result every time (no luck in here).
========================================== */
import { lane, at } from "./coveMap.js?v=1";

export const DT = 1 / 30, SHOT = 520;
/** What a tower is. lv: levels 1 to 3, then the two last upgrades to choose from (4 and 5). k: how much, rt: seconds between, r: reach, x: how many at once. up: coins for each step. */
export const TOWERS = {
    m: { n: "Minus Cannon", c: "#FF7A62", cost: 10, up: [10, 20, 40], lv: [{ k: 1, rt: 0.62, r: 118 }, { k: 2, rt: 0.6, r: 126 }, { k: 3, rt: 0.5, r: 134 }, { k: 9, rt: 0.72, r: 150, n: "Big Minus", say: "Up to −9 a shot" }, { k: 3, rt: 0.5, r: 142, x: 3, n: "Triple Minus", say: "−3 to three at once" }] },
    p: { n: "Plus Cannon", c: "#5B9BFF", cost: 10, up: [10, 20, 40], lv: [{ k: 1, rt: 0.62, r: 118 }, { k: 2, rt: 0.6, r: 126 }, { k: 3, rt: 0.5, r: 134 }, { k: 9, rt: 0.72, r: 150, n: "Big Plus", say: "Up to +9 a shot" }, { k: 3, rt: 0.5, r: 142, x: 3, n: "Triple Plus", say: "+3 to three at once" }] },
    h: { n: "Fog Horn", c: "#3FD6C8", cost: 15, up: [15, 25, 35], lv: [{ k: [3, 4], r: 92 }, { k: [2, 3], r: 100 }, { k: [1, 2], r: 108 }, { k: [1, 3], r: 112, n: "Deep Fog", say: "One third of the speed" }, { k: [1, 2], r: 170, n: "Wide Fog", say: "Half speed, much farther" }] },
    d: { n: "Divider", c: "#B08CFF", cost: 20, up: [20, 30, 45], lv: [{ k: [2], rt: 2, r: 125 }, { k: [2], rt: 1.2, r: 135 }, { k: [3, 2], rt: 1.1, r: 145 }, { k: [5, 3, 2], rt: 0.8, r: 165, n: "By 5 too", say: "÷5, ÷3 or ÷2, and faster" }, { k: [3, 2], rt: 1.1, r: 150, x: 3, n: "Three at once", say: "Divides three at a time" }] },
    b: { n: "Zero Bell", c: "#F2B33D", cost: 20, up: [20, 30, 45], lv: [{ k: 1, rt: 1.7, r: 80 }, { k: 2, rt: 1.7, r: 86 }, { k: 3, rt: 1.6, r: 94 }, { k: 8, rt: 1.8, r: 100, n: "Great Bell", say: "8 closer to zero" }, { k: 3, rt: 0.85, r: 104, n: "Quick Bell", say: "Rings twice as often" }] },
};
export const KEYS = ["m", "p", "h", "d", "b"];
export const statOf = (t, lv) => TOWERS[t].lv[lv - 1];
const M = "−";
/** What a tower does at a level, as short as a sign: −3, ÷2 ÷3, ×½ speed, 2 closer to 0. */
export function signOf(t, lv) {
    const s = statOf(t, lv), x = s.x ? " ×" + s.x : ""; if (t === "m") return M + s.k; if (t === "p") return "+" + s.k; if (t === "d") return s.k.slice().reverse().map((k) => "÷" + k).join(" ");
    return t === "h" ? "×" + { "3/4": "¾", "2/3": "⅔", "1/2": "½", "1/3": "⅓" }[s.k.join("/")] : "|n| " + M + " " + s.k;
}
export const numText = (v) => (v < 0 ? M : "") + Math.abs(v);

/** The animals: speed, and how big one is drawn. */
export const KIND = { crab: { sp: 66, w: 46 }, clown: { sp: 104, w: 44 }, turtle: { sp: 48, w: 58 }, octo: { sp: 60, w: 54 }, dolphin: { sp: 116, w: 62 }, shark: { sp: 78, w: 70 }, whale: { sp: 44, w: 86 }, kraken: { sp: 35, w: 104 } };
/** How much a number dims the lamp when it gets there. */
export const biteOf = (v) => { const n = Math.abs(v); return n <= 5 ? 1 : n <= 15 ? 2 : n <= 40 ? 3 : 5; };

/* The first 16 waves by hand: [animal, seconds between, numbers…]. Then they are made up from the wave's number. */
const WAVES = [
    [["crab", 1.9, 2, 3, 2, 3, 2]],
    [["crab", 1.5, 3, 4, 3, 4, 3, 5]],
    [["clown", 1.2, 2, 2, 2, 2, 2], ["crab", 1.5, 5, 6, 5]],
    [["crab", 1.7, -3, -3, -4], ["crab", 1.5, 5, 4, 5, -4]],
    [["turtle", 2.6, 8, 12, 8, 16], ["clown", 1, 3, -3, 3]],
    [["crab", 1.1, 6, -6, 6, -6, 7, -7], ["clown", 0.9, 3, 3, -3, -3]],
    [["octo", 2.1, 12, -12, 14, -10], ["clown", 0.8, 4, 4, 4, -4, -4]],
    [["crab", 1.2, 5, -5, 6, -6], ["kraken", 1, 60], ["crab", 1.2, 4, -4]],
    [["dolphin", 1.4, 6, 8, -6, 8, -8, 9]],
    [["turtle", 2.2, 20, 24, -18, 30], ["crab", 0.9, 7, -7, 8, -8, 9]],
    [["crab", 1.2, 9, 8, -9, 16, -8, 12, -12], ["clown", 0.8, 5, 5, -5, -5]],
    [["shark", 1.9, 15, -15, 21, -20, 25], ["clown", 0.8, 6, -6, 6]],
    [["whale", 3, 72], ["octo", 1.4, -12, 14, -16, 18], ["dolphin", 1, 8, -8]],
    [["clown", 0.5, 5, 5, -5, 5, -5, 6, -6, 6, -6, 7, 7, -7], ["turtle", 1.8, 36, -24]],
    [["turtle", 1.7, 36, 48, -36, 40], ["dolphin", 0.9, 9, -9, 10, -10, 12]],
    [["shark", 1.6, 24, -24, 30], ["kraken", 1, -120], ["shark", 1.4, 27, -30]],
];
export const LEVEL = 8;   // waves in a level; the last one brings the kraken
/** Bigger numbers as the waves go on, kept easy to split when they are big. */
const grown = (v, n) => { const a = Math.abs(v), k = Math.round(a * (1 + 0.075 * Math.max(0, n - 4))); return Math.sign(v) * (a < 8 ? k : Math.round(k / (a % 3 ? 2 : 3)) * (a % 3 ? 2 : 3)); };
const mixer = (n) => { let r = (n * 2654435761) >>> 0; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216; }; };
/** A number written another way, for the ones that come in disguise: 9 as 3², −8 as −2³, 12 as 3·4. The first hit shows what it is. */
export function disguise(v, i) {
    const n = Math.abs(v), s = v < 0 ? M : "", sq = Math.round(Math.sqrt(n)), cu = Math.round(Math.cbrt(n)); if (n > 3 && cu * cu * cu === n && cu > 1) return s + cu + "³"; if (sq * sq === n && sq > 1) return s + sq + "²";
    if (i % 3 === 0) return v < 0 ? M + "|" + s + n + "|" : "|" + M + n + "|"; if (i % 3 === 1 && v > 0) return M + "(" + M + n + ")"; for (const k of [3, 4, 5, 2]) if (n % k === 0 && n / k > 1) return s + k + "·" + n / k; return (v < 0 ? M : "") + (n + 4) + (v < 0 ? " + 4" : " " + M + " 4");
}
/** Wave n (1 is the first): [{ t: seconds in, v, k: animal, x: how it is written, or "" }]. neg: numbers below zero come too. */
export function waveOf(n, neg) {
    let g = WAVES[n - 1];
    if (!g) {
        const r = mixer(n), L = Math.floor((n - 1) / LEVEL), last = n % LEVEL === 0; let left = 40 * n + 2.6 * n * n; g = []; const pick = (l) => l[Math.floor(r() * l.length)];
        if (last) { const v = 90 * (L + 1); g.push(["kraken", 1, r() < 0.5 ? -v : v]); left -= v; }
        while (left > 0 && g.length < 7) { const k = pick(["crab", "clown", "turtle", "octo", "dolphin", "shark", "shark", "whale"]), size = { crab: 10, clown: 7, turtle: 40, octo: 18, dolphin: 12, shark: 27, whale: 84 }[k] * (1.6 + (n - 16) * 0.05), c = { crab: 7, clown: 9, turtle: 4, octo: 5, dolphin: 6, shark: 5, whale: 2 }[k], row = [k, { crab: 0.8, clown: 0.5, turtle: 1.5, octo: 1.2, dolphin: 0.8, shark: 1.3, whale: 3 }[k]]; for (let i = 0; i < c && left > -20; i++) { const v = Math.max(3, Math.round((size * (0.75 + 0.5 * r())) / 2) * (r() < 0.7 ? 2 : 1)); row.push(r() < 0.45 ? -v : v); left -= v; } g.push(row); }
    }
    const out = []; let t = 0.4, i = 0; g.forEach(([k, gap, ...vs]) => { vs.forEach((v) => { const b = n <= WAVES.length ? grown(v, n) : v, w = neg ? b : Math.abs(b); out.push({ t, v: w, k, x: n > LEVEL + 2 && k !== "kraken" && (i * 7 + n) % 5 === 0 ? disguise(w, i) : "" }); t += gap; i++; }); t += 1.2; });
    return neg ? out : out.map((c) => (c.x.includes(M) && c.v > 0 && !/^\d/.test(c.x) ? { ...c, x: "" } : c));   // whole numbers only: no minus signs in a disguise either
}

/** What tower t (kind, level) would make of v, or null when it can't help. Division only when it comes out even. */
export function opOn(t, lv, v) {
    const s = statOf(t, lv); if (!v) return null;
    if (t === "m") { if (v < 0) return null; const k = Math.min(s.k, v); return { to: v - k, s: M + " " + k }; }
    if (t === "p") { if (v > 0) return null; const k = Math.min(s.k, -v); return { to: v + k, s: "+ " + k }; }
    if (t === "d") { const k = Math.abs(v) >= 4 ? s.k.find((d) => v % d === 0) : 0; return k ? { to: v / k, s: "÷ " + k } : null; }
    if (t === "b") { const k = Math.min(s.k, Math.abs(v)); return { to: v > 0 ? v - k : v + k, s: v > 0 ? M + " " + k : "+ " + k }; }
    return null;
}

/** One wave being played. m: which cove. tw: the towers ([kind, x, y, level] or null), read live, so one built halfway joins in. */
export function makeSim(m, list, tw) {
    const len = lane(m).len, S = { m, list: list.slice(), at: 0, t: 0, cs: [], shots: [], lost: 0, home: 0, boost: 0, fx: [], id: 0, tw, cool: [], aim: [], sum: 0 };
    const say = (o) => { if (S.fx.length < 80) S.fx.push(o); };
    function spawn(w) { const c = { id: ++S.id, v: w.v, pv: w.v, k: w.k, x: w.x || "", d: 0, slow: 1, p: at(m, 0), hit: -9, by: w.by || "" }; S.cs.push(c); return c; }
    function land(c, t, lv, i) {   // the math happens
        const o = opOn(t, lv, c.v); if (!o) return false; const was = c.v; c.v = o.to; c.x = ""; c.hit = S.t; S.sum += Math.abs(was) - Math.abs(c.v); say({ k: "hit", x: c.p[0], y: c.p[1], from: was, op: o.s, to: c.v, i, t }); if (c.v === 0) { S.home++; c.gone = true; say({ k: "home", x: c.p[0], y: c.p[1], a: c.k, id: c.id }); } return true;
    }
    S.step = () => {
        const dt = DT; S.t += dt; if (S.boost > 0) S.boost -= dt; while (S.at < S.list.length && S.list[S.at].t <= S.t) spawn(S.list[S.at++]);
        const T = S.tw, near = (x, y, r) => S.cs.filter((c) => !c.gone && c.d > 40 && (c.p[0] - x) * (c.p[0] - x) + (c.p[1] - y) * (c.p[1] - y) < r * r);
        S.cs.forEach((c) => { c.slow = 1; }); T.forEach((q) => { if (q && q[0] === "h") { const s = statOf("h", q[3]), f = s.k[0] / s.k[1]; near(q[1], q[2], s.r).forEach((c) => { c.slow = Math.min(c.slow, f); }); } });
        S.cs.forEach((c) => { if (c.gone) return; c.d += KIND[c.k].sp * c.slow * dt; if (c.d >= len) { c.gone = true; const b = biteOf(c.v); S.lost += b; say({ k: "leak", v: c.v, b, x: c.p[0], y: c.p[1] }); } else c.p = at(m, c.d); });
        T.forEach((q, i) => {
            if (!q || q[0] === "h") return; const [t, x, y, lv] = q, s = statOf(t, lv); S.cool[i] = Math.max(0, (S.cool[i] || 0) - dt * (S.boost > 0 ? 2 : 1)); if (S.cool[i] > 0) return;
            if (t === "b") { const l = near(x, y, s.r).filter((c) => c.v); if (!l.length) return; S.cool[i] = s.rt; say({ k: "ring", i, x, y, r: s.r }); l.forEach((c) => { if (land(c, t, lv, i) && !S.shots.some((z) => z.c === c)) c.pv = c.v; }); return; }
            let l = near(x, y, s.r).filter((c) => opOn(t, lv, c.pv)); if (!l.length) return; l.sort(t === "d" ? (a, b) => Math.abs(b.pv) - Math.abs(a.pv) || b.d - a.d : (a, b) => b.d - a.d); S.cool[i] = s.rt; S.aim[i] = Math.atan2(l[0].p[1] - y, l[0].p[0] - x); say({ k: "fire", i, t });
            l.slice(0, s.x || 1).forEach((c) => { c.pv = opOn(t, lv, c.pv).to; S.shots.push({ c, t, lv, i, x, y: y - 16 }); });
        });
        S.shots = S.shots.filter((z) => {
            const c = z.c, dx = c.p[0] - z.x, dy = c.p[1] - 8 - z.y, l = Math.sqrt(dx * dx + dy * dy), go = SHOT * dt; if (c.gone && c.v !== 0) return false; if (l > go) { z.x += (dx / l) * go; z.y += (dy / l) * go; return true; }
            if (!c.gone) land(c, z.t, z.lv, z.i); z.done = true; return false;
        });
        S.cs.forEach((c) => { if (!c.gone && c.pv !== c.v && !S.shots.some((z) => z.c === c)) c.pv = c.v; });
        S.cs = S.cs.filter((c) => !c.gone);
    };
    S.done = () => S.at >= S.list.length && !S.cs.length;
    /** One more number, sent by the other side: it follows the last one in. */
    S.send = (v, k, by) => { S.list.push({ t: Math.max(S.t + 0.5, S.list.length ? S.list[S.list.length - 1].t + 1 : 0), v, k, x: "", by }); };
    return S;
}
