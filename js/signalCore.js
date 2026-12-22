/* ==========================================
   Anchor Board — Signal Finder, the problems (no page). Dec 22 2026 (Eddie: "Next", phase 3 of the games audit; integers
   were the weakest spot in the scores). A drone on a number line up and down: 0 is the water, above is positive, below is
   negative. The student works out where a signal is and types it; the drone goes where the answer says, so a sign mistake
   can be seen. The game's rounds, levels and record are js/climbCore.js (cl["Signal Finder"]).

   A problem: { q, a, how, from: where the drone waits (null at level 3's plain ones), legs: [the right path, stop by stop],
   land(n): where an answer of n puts the drone, st: [steps] }. Every stop is within ±MAX.
========================================== */
import { stream } from "./freshCore.js?v=2";
export const SKILL = "Signal Finder", MAX = 20;
const N = (n) => String(n).replace("-", "−"), P = (n) => (n < 0 ? "(" + N(n) + ")" : N(n));
const go = (by) => (by > 0 ? "up " + by : "down " + -by);
const KINDS = [
    { id: "np", lvl: 1, name: "Adding a positive", make(r) { const a = -r.int(3, 14), b = r.int(2, 14); return a + b === 0 ? null : two(a, "+", b); } },
    { id: "pn", lvl: 1, name: "Adding a negative", make(r) { return two(r.int(2, 9), "+", -r.int(3, 16)); } },
    { id: "sub", lvl: 1, name: "Subtracting past zero", make(r) { const a = r.int(1, 9), b = r.int(a + 1, 16); return two(a, "−", b); } },
    { id: "nn", lvl: 2, name: "Adding two negatives", make(r) { return two(-r.int(2, 9), "+", -r.int(2, 11)); } },
    { id: "nsub", lvl: 2, name: "Subtracting from a negative", make(r) { return two(-r.int(2, 9), "−", r.int(2, 11)); } },
    { id: "nsn", lvl: 2, name: "Subtracting a negative from a negative", make(r) { const a = -r.int(3, 15), b = -r.int(2, 15); return a === b ? null : two(a, "−", b); } },
    { id: "psn", lvl: 2, name: "Subtracting a negative", make(r) { return two(r.int(1, 9), "−", -r.int(2, 10)); } },
    { id: "three", lvl: 3, name: "Three numbers", make(r) {
        const a = r.signed(2, 9), b = -r.int(2, 9), c = -r.int(2, 9), m = a - b, e = m + c; if (e === 0 || m === 0) return null;
        return { q: N(a) + " − (" + N(b) + ") + (" + N(c) + ")", a: e, from: null, legs: [a, m, e], land: (n) => n, st: ["Start at " + N(a) + ".", "Subtracting " + N(b) + " goes up " + -b + ", to " + N(m) + ".", "Adding " + N(c) + " goes down " + -c + ", to " + N(e) + "."] }; } },
    { id: "miss", lvl: 3, name: "The missing number", make(r) {
        const a = r.signed(2, 11), e = r.signed(2, 11), b = e - a; if (!b || Math.abs(a - e) < 3) return null;
        return { q: N(a) + " + ? = " + N(e), ask: "What number takes the drone from " + N(a) + " to " + N(e) + "?", a: b, from: a, legs: [a, e], land: (n) => a + n, st: ["From " + N(a) + " to " + N(e) + " is " + go(b) + ".", "Going " + (b > 0 ? "up is a positive number" : "down is a negative number") + ", so it is " + N(b) + "."] }; } },
    { id: "gap", lvl: 3, name: "How far apart", make(r) {
        const lo = -r.int(2, 14), hi = r.next() < 0.6 ? r.int(1, 14) : lo + r.int(3, 12); if (hi === 0 || hi === lo || hi - lo > 26) return null;
        return { q: N(hi) + " − (" + N(lo) + ")", ask: "How many feet is it from " + N(lo) + " up to " + N(hi) + "?", a: hi - lo, from: lo, legs: [lo, hi], land: (n) => lo + n,
            st: [hi > 0 ? "From " + N(lo) + " up to 0 is " + -lo + ". From 0 up to " + hi + " is " + hi + "." : "Both are below zero. " + -lo + " deep and " + -hi + " deep are " + (hi - lo) + " apart.", N(hi) + " − (" + N(lo) + ") = " + N(hi) + " + " + -lo + " = " + (hi - lo) + "."] }; } },
    { id: "mul", lvl: 3, name: "Equal dives", make(r) {
        const k = r.int(2, 5), d = -r.int(2, 6), e = k * d; if (e < -MAX) return null;
        return { q: k + " × (" + N(d) + ")", ask: "The drone starts at 0 and makes " + k + " dives of " + N(d) + ". Where is it?", a: e, from: 0, legs: Array.from({ length: k + 1 }, (_, i) => i * d), land: (n) => n, st: [k + " dives of " + -d + " is " + -e + " in all.", "Every dive goes down, so it is " + N(e) + "."] }; } },
    { id: "div", lvl: 3, name: "One of the dives", make(r) {
        const k = r.int(2, 5), d = -r.int(2, 6), e = k * d; if (e < -MAX) return null;
        return { q: N(e) + " ÷ " + k, ask: "The drone went from 0 to " + N(e) + " in " + k + " equal dives. What number is one dive?", a: d, from: 0, legs: Array.from({ length: k + 1 }, (_, i) => i * d), land: (n) => n * k, st: [-e + " ÷ " + k + " is " + -d + ".", "Each dive goes down, so it is " + N(d) + ". Check: " + k + " × (" + N(d) + ") = " + N(e) + "."] }; } },
];
/** a + b or a − b, as a start and one move. */
function two(a, op, b) {
    const by = op === "+" ? b : -b, e = a + by, st = ["Start at " + N(a) + "."];
    if (op === "−" && b < 0) st.push("Subtracting a negative is the same as adding: " + N(a) + " + " + -b + ".");
    st.push((op === "+" ? "Adding " : "Subtracting ") + N(b) + " goes " + go(by) + ", to " + N(e) + ".");
    return { q: N(a) + " " + op + " " + P(b), a: e, from: a, legs: [a, e], land: (n) => n, st };
}
export const TEMPLATES = KINDS.map((k) => ({ id: "signal." + k.id, std: SKILL, lvl: k.lvl, name: k.name, make: k.make }));
export const template = (id) => TEMPLATES.find((t) => t.id === id) || null;
export const templatesFor = (std) => (std === SKILL ? TEMPLATES : []);
export function build(id, seed) {
    const t = template(id); if (!t) return null;
    for (let k = 0; k < 60; k++) {
        const p = t.make(stream(id + "|" + seed + "|" + k)); if (!p || !p.a || p.legs.some((x) => Math.abs(x) > MAX)) continue;
        const a = N(p.a); return Object.assign(p, { id: id + "#" + seed, t: id, std: SKILL, lvl: t.lvl, a, ch: [a], how: { typed: true, pre: "", unit: "", num: { n: p.a, d: 1 } } });
    }
    return null;
}
/** What a wrong answer did, in words: how far the drone ended up from the signal. */
export function missed(p, n) {
    const end = p.legs[p.legs.length - 1], at = p.land(n), off = at - end;
    if (at === -end && end !== 0) return "The drone went to " + N(at) + ". The signal is at " + N(end) + ": same distance from 0, other side.";
    return "The drone went to " + N(at) + ". The signal is at " + N(end) + ", " + Math.abs(off) + (off > 0 ? " lower." : " higher.");
}
