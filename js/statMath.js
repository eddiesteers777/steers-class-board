/* ==========================================
   Anchor Board — math made from the student's own game (Dec 26 2026). Eddie: "Can we find ways to incorporate math into soccer and basketball now". No page, no game: rules only.
   A sport hands over what has really happened so far (numbers() in js/hoopsRules.js and js/kickRules.js) and this turns it into one question: "You took 8 shots and made 3. What percent of your shots did you make?"
   It takes the place of a class question that was coming anyway. Nothing is made up: when there is too little to ask about, make() gives null and the class question comes as usual.

   Who gets one (planFor):
     a teacher's own set of questions: never. Game work on one standard: only a kind that tests that very standard, so every answer still counts for the work.
     otherwise: a kind that tests a standard the class has now or had before, and review from the grades below. A kind from the class's own grade or above has to be marked first.
   What it counts for: XP like any right answer. A kind that tests one of the class's standards goes on that standard; review goes on a line of its own, "Game stats" (js/climbView.js), and on no standard.

   numbers: what a sport hands over. Everything is a plain count, and every sentence is the sport's own:
     { tiles: [[word, number], ...] the stat board beside the question,
       shares: [{ n tries, k of them good, fact, pct, miss, ratio, scale(N), more(p), chance, cry, tiles }],     a share leaves out the ones that make no sense for it
       rates: [{ a, b, fact, per, one ("points per shot"), eq, at: [[how many, sentence], ...] }],     a for every b
       goal: { have, to, each, fact, ask, part (what to say to half a one) },     line: { have, each, xs, most, fact, eq, rule(eq), x(n) },     tables: [{ cols, rows: [[who, good, not], ...], fact, ask: [a question for each row, or ""] }] }
   make(N, plan, seed) -> { k, std, lv, q, a (as shown after a miss), why, c, ch, f, chk } or null      chk: how it is checked, plain data, so a game that is reopened still has it
   right(q, text) -> is it right?      nudge(q, text) -> a word before it counts (the right number in the wrong form), or ""
   Tested by tools/arena/stat-math.test.mjs, with whole games of both sports.
========================================== */
export const OWN = "Game stats", CHIP = "From your game";
/** Every kind of question. lv: 1 to 3. on: the one standard it tests, in the class's own words for it. g: the grade that is. */
export const KINDS = {
    pct: { lv: 1, on: "6.3", g: 6 }, ratio: { lv: 1, on: "6.1", g: 6 }, rate: { lv: 1, on: "6.2", g: 6 }, miss: { lv: 2, on: "6.3", g: 6 }, scale: { lv: 2, on: "6.3", g: 6 },
    chance: { lv: 1, on: "7.14", g: 7 }, prop: { lv: 2, on: "7.2", g: 7 }, win: { lv: 2, on: "7.9", g: 7 }, more: { lv: 3, on: "7.3", g: 7 },
    line: { lv: 2, on: "8.16", g: 8 }, rule: { lv: 1, on: "8.14", g: 8 }, table: { lv: 2, on: "8.21", g: 8 },
};
const gradeOf = (s) => { const m = /^(\d+)\.\d/.exec(String(s)); return m ? +m[1] : /^Alg/.test(String(s)) ? 9 : 0; }, codeOf = (l, on) => (l || []).find((s) => String(s) === on || String(s).startsWith(on + " ")) || "";
/** Which kinds this class can be asked. o: { now, old: its standards, cl: the student's record, sets: the teacher's own questions, work: it is game work }. -> { kinds: [{ k, std, w }], cl } or null: none. w: 0 what they are on now, 1 from before, 2 review. */
export function planFor(o) {
    if (!o || (Array.isArray(o.sets) && o.sets.length)) return null; const all = [...(o.now || []), ...(o.old || [])], top = Math.max(0, ...all.map(gradeOf)), kinds = [];
    for (const [k, x] of Object.entries(KINDS)) { const a = codeOf(o.now, x.on), b = codeOf(o.old, x.on); if (a) kinds.push({ k, std: a, w: 0 }); else if (b) kinds.push({ k, std: b, w: 1 }); else if (!o.work && x.g < top) kinds.push({ k, std: OWN, w: 2 }); }
    return kinds.length ? { kinds, cl: o.cl || {} } : null;
}

/* ---------- exact numbers ---------- */
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a || 1; }, frac = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };
/** How many places n/d needs as a decimal, or -1 when it never ends. */
export const places = (n, d) => { [n, d] = frac(n, d); let t = 0, f = 0; while (d % 2 === 0) { d /= 2; t++; } while (d % 5 === 0) { d /= 5; f++; } return d === 1 ? Math.max(t, f) : -1; };
/** n/d rounded to p places, halves up, as a whole number of the last place: no floating point, so 37.5 never turns into 37.4999. */
const units = (n, d, p) => Math.floor((2 * n * 10 ** p + d) / (2 * d));
/** n/d as it is written: every place when it ends within most, else rounded to p. */
const dec = (n, d, p) => { const s = String(units(n, d, p)).padStart(p + 1, "0"); return p ? s.slice(0, -p) + "." + s.slice(-p) : s; }, trim = (s) => (s.includes(".") ? s.replace(/\.?0+$/, "") : s);
const show = (n, d, most, p) => { const e = places(n, d); return e >= 0 && e <= most ? trim(dec(n, d, e)) : dec(n, d, p); };
const list = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const tok = (spec) => "[[table " + JSON.stringify(spec) + "]]", one = (l, rand) => l[Math.floor(rand() * l.length)], mixed = (l, rand) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- the questions ---------- */
/** Part of a whole as a percent. It comes out to one place or less, or the question says to round. */
function percent(q, k, n) { const p = places(100 * k, n), even = p >= 0 && p <= 1, a = show(100 * k, n, 1, 0) + "%"; return { q: q + (even ? "" : " Round to the nearest whole percent."), a, chk: { t: "pct", n: 100 * k, d: n, p: even ? -1 : 0 }, why: k + " ÷ " + n + (places(k, n) >= 0 && places(k, n) <= 3 ? " = " + show(k, n, 3, 3) : " is about " + dec(k, n, 3)) + ". Times 100, that is " + (even ? "" : "about ") + a + "." }; }
const pickShare = (N, rand, has) => { const l = (N.shares || []).filter((s) => s.n >= 3 && s.k > 0 && s.k < s.n && s[has]); return l.length ? one(l, rand) : null; };
/** A share with a stat board of its own (threes, goals): the numbers in the question are always the ones on the board. */
const seen = (s) => (s.tiles ? { tiles: s.tiles } : {});
const MAKE = {
    pct(N, r) { const s = pickShare(N, r, "pct"); return s && Object.assign(percent(s.fact + " " + s.pct, s.k, s.n), seen(s), s.cry ? { cry: s.cry } : {}); },
    miss(N, r) { const s = pickShare(N, r, "miss"); if (!s) return null; const x = percent(s.fact + " " + s.miss, s.n - s.k, s.n); x.why = s.n + " − " + s.k + " = " + (s.n - s.k) + ". " + x.why; return Object.assign(x, seen(s)); },
    ratio(N, r) {
        const s = pickShare(N, r, "ratio"); if (!s) return null; const a = s.k, b = s.n - s.k, g = gcd(a, b);
        return { ...seen(s), q: s.fact + " " + s.ratio + (g > 1 ? " Write it in simplest form." : ""), a: a / g + " to " + b / g, chk: { t: "ratio", a, b, s: g > 1 ? 1 : 0 }, why: (s.two ? "" : s.n + " − " + a + " = " + b + ", so ") + (s.two ? "In that order, it is " : "it is ") + a + " to " + b + (g > 1 ? ". Divide both by " + g + "." : ".") };
    },
    chance(N, r) { const s = pickShare(N, r, "chance"); if (!s) return null; const [a, b] = frac(s.k, s.n); return { ...seen(s), q: s.fact + " " + s.chance, a: "{" + a + "/" + b + "}", f: "frac", chk: { t: "prob", n: s.k, d: s.n }, why: s.k + " out of " + s.n + " is " + s.k + "/" + s.n + (b !== s.n ? ", the same as " + a + "/" + b : "") + ". " + (places(s.k, s.n) >= 0 && places(100 * s.k, s.n) <= 1 ? show(s.k, s.n, 3, 3) + " or " + show(100 * s.k, s.n, 1, 1) : dec(s.k, s.n, 2) + " or " + dec(100 * s.k, s.n, 0)) + "% is right too." }; },
    scale(N, r) {
        const l = []; (N.shares || []).filter((s) => s.n >= 3 && s.k > 0 && s.k < s.n && s.scale).forEach((s) => { const [a, b] = frac(s.k, s.n), T = [10, 12, 15, 16, 18, 20, 21, 24, 25, 28, 30, 36, 40, 45, 50, 60].filter((t) => t % b === 0 && t > s.n); if (T.length) { const t = one(T.slice(0, 4), r); l.push({ ...seen(s), q: s.fact + " " + s.scale(t), n: (t / b) * a, why: (b === s.n ? "" : s.k + " out of " + s.n + " is " + a + " out of every " + b + ". ") + t + " ÷ " + b + " = " + t / b + ", and " + t / b + " × " + a + " = " + (t / b) * a + "." }); } });
        (N.rates || []).forEach((s) => (s.at || []).forEach(([t, ask]) => { if (s.a > 0 && s.b >= 3 && t !== s.b && (s.a * t) % s.b === 0) { const v = (s.a * t) / s.b; l.push({ q: s.fact + " " + ask, n: v, why: t + " is " + show(t, s.b, 2, 2) + " times " + s.b + (places(t, s.b) >= 0 && places(t, s.b) <= 2 ? ", and " + show(t, s.b, 2, 2) + " × " + s.a + " = " + v : ". " + s.a + " × " + t + " ÷ " + s.b + " = " + v) + "." }); } }));
        if (!l.length) return null; const x = one(l, r); return { ...seen(x), q: x.q, a: String(x.n), chk: { t: "num", n: x.n, d: 1, p: -1 }, why: x.why };
    },
    rate(N, r) {
        const l = (N.rates || []).filter((s) => s.a > 0 && s.b >= 3 && s.a !== s.b && 10 * s.a >= s.b); if (!l.length) return null; const s = one(l, r), p = places(s.a, s.b), even = p >= 0 && p <= 2, a = show(s.a, s.b, 2, 1);
        return { q: s.fact + " " + s.per + (even ? "" : " Round to the nearest tenth."), a, chk: { t: "num", n: s.a, d: s.b, p: even ? -1 : 1, div: 1 }, why: s.a + " ÷ " + s.b + (even ? " = " : " is about ") + a + "." };
    },
    prop(N, r) {
        const l = (N.rates || []).filter((s) => s.eq && s.a > 1 && s.b >= 3 && s.a !== s.b && places(s.a, s.b) >= 0 && places(s.a, s.b) <= 2); if (!l.length) return null; const s = one(l, r), m = show(s.a, s.b, 2, 2), d = s.a - s.b, a = "y = " + m + "x";
        const ch = [a, "y = " + s.a + "x", "y = " + s.b + "x", "y = x " + (d > 0 ? "+ " + d : "− " + -d)]; if (new Set(ch).size < 4) return null; return { q: s.fact + " " + s.eq, a, ch: mixed(ch, r), f: "mc", chk: { t: "mc" }, why: s.a + " ÷ " + s.b + " = " + m + " " + s.one + ", so y is " + m + " times x." };
    },
    more(N, r) {
        const l = []; (N.shares || []).filter((s) => s.n >= 3 && s.k > 0 && s.k < s.n && s.more).forEach((s) => [[1, 2, 50], [3, 5, 60], [3, 4, 75], [4, 5, 80]].forEach(([a, b, p]) => { const top = a * s.n - b * s.k, x = top / (b - a); if (top > 0 && Number.isInteger(x) && x <= 8) l.push([s, x, p]); })); if (!l.length) return null;
        const [s, x, p] = one(l, r); return { ...seen(s), q: s.fact + " " + s.more(p + "%"), a: String(x), chk: { t: "num", n: x, d: 1, p: -1 }, why: x + " more makes " + (s.k + x) + " out of " + (s.n + x) + ", and " + (s.k + x) + " ÷ " + (s.n + x) + " = " + p + "%." };
    },
    win(N) {
        const g = N.goal; if (!g || g.have < 0 || g.to <= g.have || !(g.each > 0)) return null; const need = g.to - g.have, x = Math.ceil(need / g.each); if (x < 2) return null; const over = need % g.each;
        return { q: g.fact + " " + g.ask, a: String(x), chk: { t: "num", n: x, d: 1, p: -1, up: over ? [need, g.each] : 0, say: g.part }, why: g.to + " − " + g.have + " = " + need + " to go. " + need + " ÷ " + g.each + (over ? " is a little more than " + (x - 1) + ", so it takes " + x + "." : " = " + x + ".") };
    },
    line(N, r) { const s = N.line; if (!s || !(s.have > 0) || s.have === s.each || s.have + s.each === s.each * s.have) return null; const a = "y = " + s.each + "x + " + s.have, ch = [a, "y = " + s.have + "x + " + s.each, "y = " + (s.have + s.each) + "x", "y = " + s.each + "x"]; if (new Set(ch).size < 4) return null; return { q: s.fact + " " + s.eq, a, ch: mixed(ch, r), f: "mc", chk: { t: "mc" }, why: "Start at " + s.have + ", then " + s.each + " more each time: " + s.each + "x + " + s.have + "." }; },
    rule(N, r) { const s = N.line; if (!s || !(s.have > 0)) return null; const xs = (s.xs || []).filter((x) => x >= 2 && x <= s.most); if (!xs.length) return null; const x = one(xs, r), v = s.each * x + s.have; return { q: s.fact + " " + s.rule("y = " + s.each + "x + " + s.have) + " " + s.x(x), a: String(v), chk: { t: "num", n: v, d: 1, p: -1 }, why: "Put " + x + " in for x: " + s.each + " × " + x + " + " + s.have + " = " + v + "." }; },
    table(N, r) {
        const l = (N.tables || []).flatMap((t) => t.rows.map((w, i) => ({ t, w, i })).filter((x) => x.t.ask[x.i] && x.w[1] + x.w[2] >= 3 && x.w[1] > 0 && x.w[2] > 0)).filter((x) => x.t.rows.every((w) => w[1] + w[2] > 0)); if (!l.length) return null; const { t, w, i } = one(l, r), n = w[1] + w[2], x = percent(t.fact + " " + t.ask[i], w[1], n);
        x.q += " " + tok({ cols: ["", ...t.cols], rows: t.rows }); x.why = w[1] + " + " + w[2] + " = " + n + " in that row. " + x.why; return x;
    },
};
/** One question from these numbers, or null. last: the kinds asked lately, newest first, so they take turns. */
export function make(N, plan, seed, last = []) {
    if (!N || !plan) return null; const r = list(seed), l = [];
    for (const c of plan.kinds) { const x = MAKE[c.k](N, r); if (!x) continue; const K = KINDS[c.k], lv = (plan.cl[c.std] || {}).lv || 1, ago = last.indexOf(c.k); l.push([c.w * 0.45 + Math.abs(K.lv - lv) * 0.35 + (ago < 0 ? 0 : 3 - ago * 0.5) + r() * 0.9, Object.assign({ f: "", ch: null, c: CHIP, k: c.k, std: c.std, lv: K.lv, tiles: c.k === "table" ? [] : N.tiles || [] }, x)]); }
    l.sort((a, b) => a[0] - b[0]); return l.length ? l[0][1] : null;
}
/** One of every kind these numbers can make (tests, and the list for a teacher). */
export const every = (N, plan, seed) => plan.kinds.map((c) => { const x = MAKE[c.k](N, list(seed)); return x && Object.assign({ f: "", ch: null, k: c.k, std: c.std, lv: KINDS[c.k].lv }, x); }).filter(Boolean);

/* ---------- checking ---------- */
const clean = (t) => String(t == null ? "" : t).trim().toLowerCase().replace(/[−–—]/g, "-").replace(/(\d),(?=\d{3}(\D|$))/g, "$1").replace(/\s+/g, " ");
/** What they typed, as a number: { n, d, p: places typed (-1: a fraction), raw: just a/b, pc: with a percent sign }, or null. */
function read(text) {
    let t = clean(text), pc = false, m; if (/(%| ?percent)$/.test(t)) { pc = true; t = t.replace(/ ?(%|percent)$/, ""); } t = t.replace(/^[xy] ?= ?/, "");
    if ((m = /^(\d{0,7})(?:\.(\d{0,6}))?$/.exec(t)) && (m[1] || m[2])) { const f = m[2] || ""; return { n: +(m[1] + f), d: 10 ** f.length, p: f.length, pc }; }
    if ((m = /^(\d{1,6}) ?\/ ?(\d{1,6})$/.exec(t)) && +m[2]) return { n: +m[1], d: +m[2], p: -1, raw: true, pc }; if ((m = /^(\d{1,6}) (\d{1,6}) ?\/ ?(\d{1,6})$/.exec(t)) && +m[3]) return { n: +m[1] * +m[3] + +m[2], d: +m[3], p: -1, pc }; return null;
}
const same = (a, n, d) => a.n * d === n * a.d;
/** Is a the number n/d, exactly, or rounded the right way to at least p places? p under 0: exactly. */
const fits = (a, n, d, p) => same(a, n, d) || (p >= 0 && a.p >= p && a.n === units(n, d, a.p));
const readRatio = (text) => { const m = /^(\d{1,6}) ?(?::|to|\/) ?(\d{1,6})$/.exec(clean(text)); return m ? [+m[1], +m[2]] : null; };
/** Three out of eight, as they may write it: 3/8, 3 out of 8, 0.375, 37.5%. */
function prob(text) { const m = /^(\d{1,6}) (?:out of|in) (\d{1,6})$/.exec(clean(text)); return m && +m[2] ? { n: +m[1], d: +m[2], p: -1 } : read(text); }
export function right(q, text) {
    const c = q.chk; if (c.t === "mc") return clean(text) === clean(q.a);
    if (c.t === "ratio") { const r = readRatio(text); return !!r && r[0] > 0 && r[0] * c.b === r[1] * c.a && (!c.s || gcd(r[0], r[1]) === 1); }
    if (c.t === "prob") { const a = prob(text); return !!a && (a.pc ? fits(a, 100 * c.n, c.d, 0) : fits(a, c.n, c.d, 2)); }
    const a = read(text); if (!a) return false; if (c.t === "pct") return !(a.raw && !a.pc) && fits(a, c.n, c.d, c.p); return !a.pc && !(a.raw && c.div) && fits(a, c.n, c.d, c.p);
}
/** The right number in the wrong form is a slip, not a miss: say so, and let them type it again. */
export function nudge(q, text) {
    const c = q.chk; if (c.t === "mc" || right(q, text)) return "";
    if (c.t === "ratio") { const r = readRatio(text); return !r ? "Write it as two numbers, like 2 to 5 or 2:5." : r[0] > 0 && r[0] * c.b === r[1] * c.a ? "That ratio is right. Now write it in simplest form." : ""; }
    const a = c.t === "prob" ? prob(text) : read(text); if (!a) return c.t === "prob" ? "Type a fraction, a decimal or a percent." : "Type a number.";
    if (c.t === "pct") { if (!a.pc && fits(a, c.n, c.d * 100, 2)) return "Now write it as a percent."; if (c.p < 0 && a.p === 0 && a.n === units(c.n, c.d, 0)) return "This one comes out exactly, so there's no need to round."; return ""; }
    if (c.t === "num") { if (c.div && a.raw && same(a, c.n, c.d)) return "Now divide it out."; if (c.up && !a.pc && (a.n * c.up[1] === c.up[0] * a.d || (a.p > 0 && a.n === units(c.up[0], c.up[1], a.p)))) return c.say || ""; if (c.p > 0 && a.p >= 0 && a.p < c.p && a.n === units(c.n, c.d, a.p)) return "Round to the nearest tenth: one number after the point."; if (c.p < 0 && c.d > 1 && a.p >= 0 && a.n === units(c.n, c.d, a.p)) return "This one comes out exactly, so there's no need to round."; }
    return "";
}

/* ---------- on the page ---------- */
/** The stat board beside the question. */
export function board(el, q) { if (!q.tiles || !q.tiles.length) return null; const d = el("dl", "statb"); d.setAttribute("aria-label", "Your numbers so far"); q.tiles.forEach(([t, v]) => { const x = el("div"); x.append(el("dt", null, t), el("dd", null, String(v))); d.append(x); }); return d; }
/** An answer to one of these, on the game's own list: ["m", 1 or 0]. For a sport's apply(). */
export function count(s, ev) { if (ev[1] !== 0 && ev[1] !== 1) return null; s.en++; s.n++; if (ev[1]) { s.r++; s.st++; } else s.st = 0; return { k: "a", ok: !!ev[1], q: -1, add: 0, typed: "", again: false, shown: false }; }
/** What a sport's page asks for its question: next(numbers) -> a question or null. U: js/soloPage.js. It remembers the last few kinds on this Chromebook, so a new game doesn't open with the same one. */
export function teller(U) {
    const plan = U.math ? planFor(U.math) : null; let last = []; try { last = JSON.parse(U.store.get("statlast") || "[]") || []; } catch (e) { last = []; } if (!Array.isArray(last)) last = [];
    return { plan, next(N) { const q = make(N, plan, (Math.random() * 2147483646 + 1) | 0, last); if (q) { last = [q.k, ...last.filter((k) => k !== q.k)].slice(0, 5); U.store.set("statlast", JSON.stringify(last)); } return q; } };
}
