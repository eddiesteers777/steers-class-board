/* ==========================================
   Anchor Board — Cloudstead: going over a missed one with the class (rules only: no page, no database, no 3D). Dec 24 2026.
   Between rounds, and once a game is over, the teacher taps "Put a missed one on the board" and moves through it from the Remote:
     1. The problem, with no answer, so students work it out first.
     2. A build with a mistake in it. What went wrong? The reason comes with a second tap.
     3. The right one, built, with the math beside it.
   Then "Everyone tries one": each student builds one with their own numbers, for no points.

   Who is on the board: nobody. Every student gets their own numbers in Blueprints, so a real miss could point to one student. The
   board gets the same kind of problem with NEW numbers, that nobody in the game had, and the game builds the mistake too: the one
   the class made most (steadPrints.js names every common mistake, so it can be found again with other numbers). In Build anything the
   whole class had the same questions, so the question itself goes up, and a wrong answer only when at least three students gave it.

   G.rt is the one that is up, kept with the rest of the game (js/arenaLive.js), so a reloaded Remote carries on:
     { r: round, w: "print" or "free", i: which kind or question of that round, st: the step, e: Everyone tries one (its number) }
     print: k, lv, sd (the blueprint), m (the mistake), bad (its reading), mn of mo (how many of the misses were that one), nw (nobody had it)
     free:  q, a, ch, bad, mn, mo, lines or walk (how it's worked out)
   The board is only ever sent what the step it is on shows (boardOf). Nothing here saves to Firestore or changes a score.
========================================== */
import * as BP from "./steadPrints.js?v=8";
import * as BT from "./steadBattle.js?v=7";
import * as RD from "./steadRounds.js?v=6";
import { rnd } from "./arenaCore.js?v=8";
import { ID as I } from "./steadBlocks.js?v=2";

export const SAME = 3;   // a real wrong answer goes on the board only when this many gave it
const norm = (x) => String(x == null ? "" : x).trim().toLowerCase().replace(/\s+/g, " ");

/* ---------- what the class missed ---------- */
/** The rounds of a game; a game that isn't Rounds is one round. */
export const roundsOf = (G) => (Array.isArray(G.rds) ? G.rds : [{ way: G.opts.way || "free", from: 0, n: G.qs.length, ks: G.opts.ks || [], lv: G.opts.blv || 1 }]);
/** Round k's first tries: [{ i: which of the round's problems, ok, y, t, b, no: the student's number }]. */
function tries(G, k, who) {
    const r = roundsOf(G)[k], now = !Array.isArray(G.rds) || k === G.rd, out = [];
    for (const p of Object.values(G.players)) { if (p.tc) continue; const seen = new Set(), l = now ? p.lg || [] : (p.old || []).filter((x) => x.i >= r.from && x.i < r.from + r.n).map((x) => ({ ...x, i: x.i - r.from })); for (const x of l) { if (r.way !== "print") { if (seen.has(x.i)) continue; seen.add(x.i); } out.push(x); if (who) (who[x.i] = who[x.i] || new Set()).add(p); } }
    return out;
}
/** The blueprint that teaches a Build Battle rule's standard, or "". */
export const printFor = (rule) => (BT.KINDS[rule] ? BP.kindsFor([BT.stdOf(rule)])[0] || "" : "");
const low = (g) => (g.by < SAME ? 1 : 0) + (g.ok + 1) / (g.of + 2), weak = (a, b) => low(a) - low(b) || b.of - a.of || a.r - b.r || a.i - b.i;   // what only one or two students got to comes after everything else
/** What can go up from round k, the one the class missed most first: [{ r, w, i, k, n, std, ok, of }]. Problems nobody missed aren't in it. */
export function topics(G, k) {
    const r = roundsOf(G)[k], by = new Map(); if (!r) return [];
    const who = {}; for (const x of tries(G, k, who)) { const g = by.get(x.i) || by.set(x.i, { r: k, w: r.way === "free" ? "free" : "print", way: r.way, i: x.i, ok: 0, of: 0 }).get(x.i); g.of++; if (x.ok) g.ok++; }
    const out = []; for (const g of by.values()) {
        g.by = who[g.i].size; if (g.ok >= g.of) continue; const q = G.qs[r.from + g.i]; if (!q) continue;
        if (g.w === "free") Object.assign(g, { n: q.q, std: q.c || "" }); else { const key = (r.ks || [])[g.i], b = r.way === "battle" ? printFor(key) : key; if (!BP.KINDS[b]) continue; Object.assign(g, { k: b, n: r.way === "battle" ? BT.KINDS[key].n : BP.KINDS[b].n, std: r.way === "battle" ? BT.stdOf(key) : BP.stdOf(b) }); }
        out.push(g);
    }
    return out.sort(weak);
}
/** A box counts the same whichever way round it lies (and lying down too, when the blueprint doesn't say how tall). */
const free3 = (t) => t.lv > 1 && !t.given, laid = (t, r) => { if (t.read === "boxes") return r.split("|").map((x) => x.split("x").map(Number).sort((a, b) => a - b).join("x")).join("|"); if (t.read !== "box") return r; const z = r.split("x").map(Number); return (free3(t) ? z.sort((a, b) => a - b) : z.slice(0, 2).sort((a, b) => a - b).concat(z[2])).join("x"); };
/** Everything that can go up now: the round that just ended, or once the game is over every round's, weakest first. While a Build Battle still has to be judged there is nothing yet: one job at a time. */
export function open(G) {
    const rds = roundsOf(G), now = Array.isArray(G.rds) ? G.rd : 0; if (rds[now] && rds[now].way === "battle" && !(G.status === "done" && G.jd && G.jd.st === 2)) return [];
    return G.status !== "done" ? topics(G, now) : rds.flatMap((r, k) => (k <= now ? topics(G, k) : [])).sort(weak);
}
/** Which of the game's named mistakes a wrong build was, or "". js/arenaLive.js keeps it with the miss (m), since a finished round keeps a build only in words. */
export function nameIt(tk, r) { const t = tk && tk.length === 3 ? BP.task(...tk) : null; if (!t || !r) return ""; const w = laid(t, r), hit = t.traps.find((q) => laid(t, q.r) === w); return hit ? hit.m : ""; }
const mistakeOf = (x) => (x.m != null ? x.m : nameIt(x.t, x.b));
const most = (l) => { const m = new Map(); l.forEach((x) => m.set(x, (m.get(x) || 0) + 1)); return [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0] || null; };

/* ---------- a build, block by block ---------- */
const stack = (r, u0, v0) => { const [a, g] = r.split(";"), l = []; (a ? a.split(",").map(Number) : []).forEach((x, i) => { for (let h = 0; h < x; h++) l.push([u0 + i, v0 + 4, h, I.red]); }); for (let i = 0; i < +g; i++) l.push([u0 + (i % 4), v0 + 1, Math.floor(i / 4), I.gold]); return l; };
const brick = (w, d, h, u0, v0, id) => { const l = []; for (let k = 0; k < h; k++) for (let v = 0; v < d; v++) for (let u = 0; u < w; u++) l.push([u0 + u, v0 + v, k, id]); return l; };
/** In the middle of where they may build, lying down when any way round will do. */
const inside = (q, z, id) => { let [w, d, h] = z; if (w > q.w || d > q.d) [w, d] = [d, w]; return brick(w, d, h, q.u + Math.max(0, Math.floor((q.w - w) / 2)), q.v + Math.max(0, Math.floor((q.d - d) / 2)), id); };
/**
 * Where the blocks of a build go: heights for towers, else [[u, v, h, block]]. Null when it can't be built on the sheet (a tower taller than the sky).
 * r: the right build, or one of the task's mistakes.
 */
export function cellsOf(t, r) { try { return place(t, String(r)); } catch (e) { return null; } }
function place(t, r) {
    if (t.type === "tow") { const h = String(r).split(",").map(Number), n = t.slots.filter((s) => s.h == null).length; return h.length === n && h.every((x) => Number.isInteger(x) && x < BP.TOP && x >= (t.dig ? BP.LOW : 0)) ? h : null; }
    if (r === t.want) return t.cells; const hit = t.traps.find((x) => x.r === r), id = t.blocks[0], A = t.areas, z = (x) => x.split("x").map(Number); let l = null;
    if (hit && hit.c) l = hit.c;
    else if (t.type === "pts") { const s = (t.extra || []).find((q) => q.t === r); l = s ? [[s.u, s.v, 0, id]] : r.split(" ").map((p) => p.split(",").map(Number).concat(0, id)); }
    else if (t.read === "x") l = stack(r, 4, 3);
    else if (t.read === "xx") { const [p, q] = r.split("|"); l = stack(p, 1, 3).concat(stack(q, 8, 3)); }
    else if (t.read === "colors") { const c = r.split(",").map(Number), q = A[0]; l = c.flatMap((n, i) => Array(n).fill(t.blocks[i])).map((b, i) => [q.u + (i % q.w), q.v + Math.floor(i / q.w), 0, b]); }
    else if (t.read === "count") l = Array.from({ length: +r }, (_, i) => [A[0].u + (i % A[0].w), A[0].v + Math.floor((i % (A[0].w * A[0].d)) / A[0].w), Math.floor(i / (A[0].w * A[0].d)), id]);
    else if (t.read === "box") l = inside(A[0], free3(t) ? z(r).reverse() : z(r), id);
    else if (t.read === "boxes") l = r.split("|").flatMap((x, i) => { const b = z(x); return inside(A[i], b[0] < b[1] ? [b[1], b[0], b[2]] : b, id); });
    if (!l || !l.length) return null;
    return l.every(([u, v, h]) => (t.type === "pts" ? (Math.abs(u) <= BP.HALF && Math.abs(v) <= BP.HALF) || (t.extra || []).some((q) => q.u === u && q.v === v) : A.some((q) => u >= q.u && v >= q.v && u < q.u + q.w && v < q.v + q.d && h < q.h))) ? l : null;
}

/* ---------- choosing what goes up ---------- */
/** One blueprint's own problem: the words, and the picture that goes with them. Two students with the same one see the same thing. */
export const idOf = (t) => BP.asks(t) + "#" + t.want + "#" + (t.given ? JSON.stringify(t.given) : "");
/** Everything the class was given in this kind: the problem, and how many students had it. */
function given(G, k) {
    const m = new Map(); for (const p of Object.values(G.players)) {
        const mine = new Set(), add = (t) => { if (t && t.length === 3 && t[0] === k) mine.add(idOf(BP.task(...t))); }; (p.lg || []).concat(p.old || []).forEach((x) => add(x.t)); const s = p.b; if (s && s.md === "print" && s.tk) add([s.ks[s.tk[0]], s.tk[1], s.tk[2]]); mine.forEach((x) => m.set(x, (m.get(x) || 0) + 1));
    } return m;
}
/**
 * New numbers for a kind and level, with mistake m in it when there is one like that. Best is a problem nobody in the game had. A few kinds only have a handful of problems (a floor
 * with a chance of 1 in 4 is one of four), so next best is one that at least three students had: it can't point to anybody. nw says which it was.
 */
function fresh(k, lv, m, had, old, o) {
    let best = null; for (let i = 0; i < 700 && !(best && best.at === 0); i++) {
        const sd = 1 + Math.floor(rnd(o) * 2e9), t = BP.task(k, lv, sd), id = idOf(t), n = had.get(id) || 0, can = t.traps.filter((q) => q.why && cellsOf(t, q.r)), x = can.find((q) => q.m === m) || can[0]; if (!x) continue;
        const at = (old.includes(id) ? 8 : 0) + (n && n < SAME ? 4 : 0) + (m && x.m !== m ? 2 : 0) + (n ? 1 : 0); if (!best || at < best.at) best = { at, sd, m: x.m, bad: x.r, nw: n ? 0 : 1 };
    } return best || { sd: 1 + Math.floor(rnd(o) * 2e9), m: "", bad: "", nw: 1 };   // steadTeach.test.mjs: every kind and level finds one long before this
}
/** Put a topic up. seed: any number. was: the one that is up now, for "New numbers". */
export function begin(G, g, seed, was) {
    const l = tries(G, g.r).filter((x) => x.i === g.i && !x.ok), rt = { r: g.r, w: g.w, i: g.i, n: g.n, std: g.std, ok: g.ok, of: g.of, st: 0, e: 0 };
    if (g.w === "free") {
        const q = G.qs[roundsOf(G)[g.r].from + g.i], top = most(l.map((x) => norm(x.y)).filter(Boolean)), y = top && l.find((x) => norm(x.y) === top[0]).y;
        Object.assign(rt, { q: q.q, a: String(q.a), ch: q.ch || null, mo: l.length, mn: top ? top[1] : 0, bad: top && top[1] >= SAME ? wholeOf(q, y) : "" }); if ((q.st || []).length) rt.lines = q.st.slice(0, 8); return rt;
    }
    const o = { r: (Math.imul(seed >>> 0, 2654435761) ^ 0x9e3779b9) >>> 0 }, mine = g.way === "print" ? l.filter((x) => x.t && x.t.length === 3) : [], named = mine.map(mistakeOf), top = most(named.filter(Boolean)), m = top ? top[0] : "";
    const lv = +(most((top ? mine.filter((_, i) => named[i] === m) : l.filter((x) => x.t)).map((x) => String(x.t[1]))) || [roundsOf(G)[g.r].lv || 1])[0], old = was && was.k === g.k ? (was.old || []).concat(idOf(BP.task(was.k, was.lv, was.sd))).slice(-8) : [];
    const f = fresh(g.k, lv, m, given(G, g.k), old, o); return Object.assign(rt, { k: g.k, lv, way: g.way, sd: f.sd, m: f.m, bad: f.bad, nw: f.nw, mn: top && f.m === m ? top[1] : 0, mo: l.length, old });
}
/** A choice is kept cut short in a student's list: the whole one. */
const wholeOf = (q, y) => (Array.isArray(q.ch) && q.ch.find((c) => norm(String(c).slice(0, 40)) === norm(y))) || y;
/** How a question is worked out, when js/walk.js can: { steps, cols }. It comes a moment after the question goes up. */
export function setWalk(rt, w) { if (rt.w === "free" && w && Array.isArray(w.steps) && w.steps.length && rt.st < stepsOf(rt).findIndex((x) => x.at === 2)) { rt.walk = { steps: w.steps, cols: w.cols || 3 }; return true; } return false; }

/* ---------- the steps ---------- */
export const task = (rt) => (rt.w === "print" ? BP.task(rt.k, rt.lv, rt.sd) : null);
/** The lines of math, one for each tower to build, or null when it all goes up at once with its reason. */
const lines = (t) => { const l = t.how.split("\n"); return t.type === "tow" && l.length > 1 && l.length === t.slots.filter((s) => s.h == null).length ? l : null; };
/** [{ id, n: how many are up, at: 0 the problem, 1 the mistake, 2 the answer, go: the button that gets there }] */
export function stepsOf(rt) {
    const out = [{ id: "ask", at: 0 }];
    if (rt.w === "free") {
        if (rt.bad) out.push({ id: "bad", at: 1, go: "Show a wrong answer" });
        if (rt.walk) rt.walk.steps.forEach((_, i) => out.push({ id: "walk", n: i + 1, at: 2, go: i ? "Show the next step" : "Show the first step" })); else (rt.lines || []).forEach((_, i) => out.push({ id: "line", n: i + 1, at: 2, go: i ? "Show the next step" : "Show the first step" }));
        if (!rt.walk) out.push({ id: "ans", at: 2, go: "Show the answer" }); return out;
    }
    if (rt.bad) out.push({ id: "bad", at: 1, go: "Show the mistake" }, { id: "why", at: 1, go: "Show what went wrong" });
    const l = lines(task(rt)); if (l) l.forEach((_, i) => out.push({ id: "up", n: i + 1, at: 2, go: i ? "Build the next one" : "Build the first one" })); else out.push({ id: "up", n: 0, at: 2, go: "Build it" }); return out;
}
export const stepNow = (rt) => { const l = stepsOf(rt); return l[Math.max(0, Math.min(l.length - 1, rt.st))]; };
export const atEnd = (rt) => rt.st >= stepsOf(rt).length - 1;
/** The three parts of it, for the strip along the bottom of the board and the list on the Remote. */
export const partsOf = (rt) => (rt.w === "free" ? ["The problem", rt.bad ? "Find the mistake" : "", "Work it out"] : ["The problem", rt.bad ? "Find the mistake" : "", "Build it"]);

/** What a blueprint asks, for the side of the board: the math on its own when it can stand on its own. [[big lines], the rest] */
export function headOf(t) {
    const m = /^(f\(x\) = .+?)\. (.+)$/.exec(t.say) || /^Build (?:both sides of )?([^.]*? = [^.]+)\. (.+)$/.exec(t.say) || /^(x² = .+?)\. (.+)$/.exec(t.say); if (m) return [[m[1]], m[2]];
    const two = /^Two lines: (.+?) and (.+?)\. (.+)$/.exec(t.say); return two ? [[two[1], two[2]], two[3]] : [[], t.say];
}
const ASK = { int: "How far up or down?", prop: "How tall is each one?", pct: "How tall is each one?", sol: "What is x?", chance: "How many of each color?", scale: "How long is each side?", box: "What size box works?", skin: "What size box works?", slice: "What shape is each slice?", line: "Where do the blocks go?", cross: "Where do they cross?", fn: "How tall is each one?", rate: "How tall is each one?", move: "Where does it land?", roots: "How long is each side?", pyth: "How many blocks is that?", bal: "What is x?" };
export const askOf = (k) => ASK[k] || "What do you build?";

/** What the board may know at the step it is on: never the answer, or that there is a mistake coming, before the teacher shows it. */
export function boardOf(G) {
    const rt = G.rt; if (!rt) return null; const s = stepNow(rt), parts = partsOf(rt), d = { w: rt.w, id: s.id, at: s.at, parts: parts.map((x, i) => [i, x]).filter((x) => x[1]), n: rt.n, std: rt.std };
    if (rt.e) { const c = countOf(G); return { w: "try", k: rt.k, lv: rt.lv, sd: rt.sd, n: BP.KINDS[rt.k].n, std: rt.std, ok: c.ok, of: c.of }; }
    if (rt.w === "free") {
        Object.assign(d, { q: rt.q, ch: rt.ch }); if (s.at) d.bad = rt.bad || ""; if (s.id === "ans" || (s.id === "walk" && atEnd(rt))) d.a = rt.a; if (s.id === "walk") d.walk = { steps: rt.walk.steps.slice(0, s.n), cols: rt.walk.cols };
        if (s.at === 2 && rt.lines && !rt.walk) d.lines = rt.lines.slice(0, s.id === "line" ? s.n : undefined); return d;
    }
    const t = task(rt); Object.assign(d, { k: rt.k, lv: rt.lv, sd: rt.sd, n: t.n }); if (s.at === 1) { d.bad = rt.bad; if (s.id === "why") d.why = whyOf(rt); }
    if (s.at === 2) { const l = lines(t); d.up = s.n; d.how = l ? l.slice(0, s.n) : [t.how]; } return d;   // never the mistake's sentence here: beside the right build it reads as if that build were wrong
}
export const whyOf = (rt) => { const l = task(rt).traps.filter((q) => q.r === rt.bad), x = l.find((q) => q.m === rt.m) || l[0]; return x ? x.why : ""; };

/* ---------- everyone tries one ---------- */
/** Start one, or another one. The kind the class just went over; after a question (Build anything) there is nothing to build. */
export const canTry = (rt) => !!rt && rt.w === "print";
export function startTry(G) { G.rt.e = (+G.te || 0) + 1; G.te = G.rt.e; G.rt.sd2 = (Math.imul(G.rt.sd ^ (G.rt.e * 7919), 48271) >>> 0) || 1; Object.values(G.players).forEach((p) => { delete p.ty; }); }
/** What every student's page is told: 1 for eyes on the board, or the kind to build. Each works out its own numbers. */
export const roomOf = (rt) => (!rt ? 0 : rt.e ? { e: rt.e, k: rt.k, lv: rt.lv, sd: rt.sd2, b: rt.sd } : 1);
/** How much of one problem's answer another gives away: 1 for each tower that has the same name and height, or 9 for the very same build. */
const alike = (a, b) => (a.want === b.want || idOf(a) === idOf(b) ? 9 : a.type !== "tow" ? 0 : pairs(a).filter((x) => pairs(b).includes(x)).length), pairs = (t) => { const h = t.want.split(","); return t.slots.filter((s) => s.h == null).map((s, i) => s.t + "=" + h[i]); };
/** Student number no's own blueprint: [kind, level, number]. Nothing on the board can be copied into it: not the build, and not one of its towers. */
export function ownTask(ty, no) {
    const up = BP.task(ty.k, ty.lv, ty.b); let best = 0, low = 99; for (let i = 0; i < 80 && low; i++) { const sd = 1 + (Math.imul((ty.sd ^ Math.imul((+no || 0) + 1 + i * 997, 2654435761)) >>> 0, 48271) >>> 0) % 2e9, n = alike(BP.task(ty.k, ty.lv, sd), up); if (n < low) { low = n; best = sd; } } return [ty.k, ty.lv, best];
}
const LONG = 78;
/** One check of a build, small enough for the room's rules (80 letters): how it went, then the build, or its words when it's too long. how: 1 right, 2 right the second time, 3 missed once, 4 missed twice. */
export const pack = (how, r, words) => (r.length <= LONG ? how + "|" + r : how + "~" + String(words || "").slice(0, LONG));
/** The Remote hears it. Judged again here, from the student's own numbers. True when it was news. */
export function hear(G, p, a) {
    const rt = G.rt; if (!rt || !rt.e || !a || +a.q !== rt.e) return false; const s = String(a.t || ""), how = +s[0], long = s[1] === "~", r = s.slice(2); if (!(how >= 1 && how <= 4) || (s[1] !== "|" && !long)) return false;
    const was = p.ty && p.ty.e === rt.e ? p.ty.h : 0; if (was === 1 || was === 2 || was === 4 || (was === 3 && how !== 2 && how !== 4)) return false; let h = how, y = r;
    if (!long) { if (!BP.isReading(r)) return false; const t = BP.task(...ownTask(roomOf(rt), p.no)), ok = BP.judge(t, r).ok; h = ok ? (was || how === 2 ? 2 : 1) : was || how === 4 ? 4 : 3; y = BP.inWords(t, r).slice(0, 90); } p.ty = { e: rt.e, h, y, ...(long ? {} : { r }) }; return true;
}
/** How it's going: ok right, of everyone here, once right the first time, and who still needs a look. */
export function countOf(G) {
    const l = Object.values(G.players).filter((p) => !p.tc), at = (p) => (p.ty && p.ty.e === G.rt.e ? p.ty.h : 0), ok = l.filter((p) => at(p) === 1 || at(p) === 2).length;
    return { ok, of: l.length, once: l.filter((p) => at(p) === 1).length, need: l.filter((p) => ![1, 2].includes(at(p))).map((p) => ({ nm: p.nm, no: p.no, h: at(p), y: p.ty && at(p) ? p.ty.y : "", r: p.ty && at(p) ? p.ty.r || "" : "" })).sort((a, b) => b.h - a.h) };
}
export const nameOf = (G, rt) => (rt.w === "print" ? BP.KINDS[rt.k].n : RD.nameOf(roundsOf(G)[rt.r].way));
