/* ==========================================
   Anchor Board — Arcade games, the rules only (no page). Dec 16 2026 (Eddie: "an arcade dashboard that are the math
   games ... make it immersive and fun"). Played alone on the student's own Chromebook in the Student hub
   (js/hubArcade.js); nothing here saves anything. Tested by tools/hub/arcade.test.mjs.

   Slope Golf: the ball and the hole sit on a grid; the student types the slope (like 3/4, -2/5 or 2) and the ball rolls
   along it. It drops in when the hole is on the line (6/8 counts as much as 3/4). Dec 19 (Eddie, "Just 1", after
   students said they could win without knowing slope): no more rise/run buttons with a dot that showed where the shot
   would land; nothing is drawn until they take the shot.
   Balance Bridge: an equation is a plank on a balance; the student types the x that makes both sides weigh the same.
   A wrong x tips the plank and shows both sides worked out, so they see which side is heavier.

   Both: 9 holes a round, three tries a hole (the third try shows a guide), stars for the try it took. Scores only go
   up: a round ends with what they got right; nothing is taken away for a miss (CLAUDE.md). No clocks: accuracy, not speed.
========================================== */
export const ROUND = 9, TRIES = 3;
export const GRID = { w: 12, h: 9 };

/** A small random number maker that gives the same holes for the same seed (tests, sample page). */
export function rng(seed) {
    let s = (Math.floor(+seed) || 1) % 2147483647; if (s <= 0) s += 2147483646;
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
const pick = (rand, a, b) => a + Math.floor(rand() * (b - a + 1));
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };

/* ---------- Slope Golf ---------- */
/** Hole i of a round (0-8): 0-2 uphill from the corner, 3-5 downhill, 6-8 from anywhere, either way. */
export function golfHole(i, rand) {
    for (let k = 0; k < 200; k++) {
        const up = i < 3 ? true : i < 6 ? false : rand() < 0.5;
        const run = pick(rand, 1, 5), rise = pick(rand, 1, 4) * (up ? 1 : -1), times = pick(rand, i < 3 ? 1 : 1, i < 6 ? 2 : 3);
        const dx = run * times, dy = rise * times;
        const x0 = i < 3 ? 0 : pick(rand, 0, 3), y0 = i < 3 ? 0 : up ? pick(rand, 0, 2) : pick(rand, 5, GRID.h - 1);
        const x1 = x0 + dx, y1 = y0 + dy;
        if (x1 > GRID.w - 1 || y1 < 0 || y1 > GRID.h - 1 || (dx === 0)) continue;
        if (Math.abs(dy) < 1 || dx + Math.abs(dy) < 4) continue;
        return { ball: [x0, y0], hole: [x1, y1] };
    }
    return { ball: [0, 0], hole: [4, 3] };
}
/** True when the ball's line through (rise, run) passes through the hole. Run must be positive (the hole is to the right). */
export function golfIn(h, rise, run) {
    if (!(run > 0) || !Number.isInteger(rise) || !Number.isInteger(run)) return false;
    const dx = h.hole[0] - h.ball[0], dy = h.hole[1] - h.ball[1];
    return dy * run === rise * dx;
}
/** What a student typed as a slope: "3/4", "-3/4", "−6/8", "2" or "-2" (a whole number is over 1). Gives
 *  { rise, run } with run positive, or null when it isn't a slope yet ("", "-", "3/", "3/0", "/4"). */
export function parseSlope(t) {
    const m = /^(-?)(\d{1,2})(?:\/(\d{1,2}))?$/.exec(String(t == null ? "" : t).replace(/[−–]/g, "-").replace(/\s+/g, ""));
    if (!m) return null;
    const run = m[3] === undefined ? 1 : +m[3];
    if (!(run > 0)) return null;
    return { rise: (m[1] ? -1 : 1) * +m[2], run };
}
/** One key on the slope pad: digits, "±" (negative or positive), "/" (the fraction bar, once, after a number), "del". */
export function typeSlope(v, k) {
    v = String(v || "");
    if (k === "del") return v.slice(0, -1);
    if (k === "±") return v.startsWith("-") ? v.slice(1) : "-" + v;
    if (k === "/") return /\d$/.test(v) && !v.includes("/") ? v + "/" : v;
    if (!/^\d$/.test(k)) return v;
    const part = v.includes("/") ? v.split("/")[1] : v.replace("-", "");
    if (part.length >= 2) return v;
    if (part === "0") return v.slice(0, -1) + k;   // no leading zero
    return v + k;
}
/** The slope in lowest terms, as words for the guide: { rise, run }. */
export function golfAnswer(h) {
    const dx = h.hole[0] - h.ball[0], dy = h.hole[1] - h.ball[1], g = gcd(dx, dy);
    return { rise: dy / g, run: dx / g, dx, dy };
}
/** Where the ball stops on the grid when it rolls along (rise, run): the last point inside the grid on that line. */
export function golfPath(h, rise, run) {
    const [x0, y0] = h.ball;
    if (!(run > 0)) return [[x0, y0], [x0, y0]];
    let t = (GRID.w - 1 - x0) / run;
    if (rise > 0) t = Math.min(t, (GRID.h - 1 - y0) / rise);
    if (rise < 0) t = Math.min(t, y0 / -rise);
    return [[x0, y0], [x0 + run * t, y0 + rise * t]];
}

/* ---------- Balance Bridge ---------- */
/** An equation as sides: each side is { a (x's), b (number), p (a(x+b) form: [k, c] or null) }. */
const side = (a, b, p) => ({ a, b, p: p || null });
export const sideValue = (s, x) => (s.p ? s.p[0] * (x + s.p[1]) : s.a * x + s.b);
const sideA = (s) => (s.p ? s.p[0] : s.a);

/** Plank i of a round (0-8): 0-2 one step, 3-5 two steps, 6-8 x on both sides or a(x + b). */
export function bridgeEq(i, rand) {
    for (let k = 0; k < 200; k++) {
        const x = pick(rand, -6, 12);
        if (i < 3) {
            const t = pick(rand, 0, 2);
            if (t === 0) { const b = pick(rand, 2, 15) * (rand() < 0.3 ? -1 : 1); return { x, L: side(1, b), R: side(0, x + b) }; }
            if (t === 1) { const a = pick(rand, 2, 9); if (x === 0) continue; return { x, L: side(a, 0), R: side(0, a * x) }; }
            const b = pick(rand, 2, 12); return { x, L: side(1, -b), R: side(0, x - b) };
        }
        if (i < 6) {
            const a = pick(rand, 2, 6) * (rand() < 0.2 ? -1 : 1), b = pick(rand, -9, 12); if (b === 0) continue;
            return { x, L: side(a, b), R: side(0, a * x + b) };
        }
        if (rand() < 0.5) {
            const a = pick(rand, 3, 8), c = pick(rand, 1, a - 1), b = pick(rand, -8, 10), d = a * x + b - c * x;
            if (Math.abs(d) > 40 || b === d) continue;
            return { x, L: side(a, b), R: side(c, d) };
        }
        const kk = pick(rand, 2, 5), c = pick(rand, -6, 8); if (c === 0) continue;
        return { x, L: side(0, 0, [kk, c]), R: side(0, kk * (x + c)) };
    }
    return { x: 3, L: side(2, 1), R: side(0, 7) };
}
/** "3x + 4", "-x - 2", "2(x + 5)", "12": the way a side is read. */
export function sideText(s, v = "x") {
    if (s.p) return s.p[0] + "(" + v + (s.p[1] < 0 ? " − " + -s.p[1] : " + " + s.p[1]) + ")";
    const parts = [];
    if (s.a) parts.push((s.a === 1 ? "" : s.a === -1 ? "−" : s.a < 0 ? "−" + -s.a : s.a) + v);
    if (s.b || !parts.length) parts.push(parts.length ? (s.b < 0 ? " − " + -s.b : " + " + s.b) : (s.b < 0 ? "−" + -s.b : String(s.b)));
    return parts.join("");
}
/** A side worked out for one x, for the tipped plank: "3(4) + 4 = 16", "4(10 + 2) = 48". */
export function sideWork(s, x) {
    const val = String(sideValue(s, x)).replace("-", "−");
    if (!s.a && !s.p) return val;
    const neg = x < 0, bare = String(Math.abs(x)), paren = "(" + (neg ? "−" : "") + bare + ")";
    const inner = s.p || s.a === 1 ? (neg ? paren : bare) : paren;
    const shown = s.p ? s.p[0] + "(" + inner + (s.p[1] < 0 ? " − " + -s.p[1] : " + " + s.p[1]) + ")" : sideText(s, "#").replace("#", inner).replace(/^−(?=\()/, "−1");
    return shown + " = " + val;
}
/** What a try shows: { ok, left, right, tip: -1 left down, 1 right down, 0 even, hint: "smaller" | "bigger" | "" }. */
export function bridgeTry(eq, x) {
    const left = sideValue(eq.L, x), right = sideValue(eq.R, x);
    if (left === right) return { ok: true, left, right, tip: 0, hint: "" };
    const slope = sideA(eq.L) - sideA(eq.R), diff = left - right;   // diff changes by `slope` for each 1 added to x
    return { ok: false, left, right, tip: diff > 0 ? -1 : 1, hint: slope === 0 ? "" : diff * slope > 0 ? "smaller" : "bigger" };
}
/** The steps that solve it, shown after the third try. */
export function bridgeSteps(eq) {
    const steps = [sideText(eq.L) + " = " + sideText(eq.R)];
    if (eq.L.p) steps.push(sideText({ a: 1, b: eq.L.p[1] }) + " = " + eq.R.b / eq.L.p[0]);
    else {
        const A = eq.L.a - eq.R.a, B = eq.L.b, D = eq.R.b;
        if (eq.R.a) steps.push(sideText({ a: A, b: B }) + " = " + D);
        if (B) steps.push(sideText({ a: A, b: 0 }) + " = " + (D - B));
    }
    steps.push("x = " + eq.x);
    return steps.filter((t, k, all) => all.indexOf(t) === k).map((t) => t.replace(/-(?=\d)/g, "−"));
}

/* ---------- a round ---------- */
/** Stars for the try it took: first 3, second 2, third 1, shown the answer 0. */
export const starsFor = (tries, ok) => (ok ? Math.max(1, TRIES + 1 - tries) : 0);
/** A round's result for the server (functions-hub/core.js cleanRuns): { g, n, r, st, hi }. */
export function roundResult(g, holes) {
    let st = 0, run = 0, r = 0;
    holes.forEach((h) => { if (h.ok && h.tries === 1) { r++; run++; st = Math.max(st, run); } else run = 0; });
    return { g, n: holes.length, r, st, hi: holes.filter((h) => h.ok).length };
}
/** XP the page shows for a round before it is saved (the server caps it per day). */
export const XP_RIGHT = 5, DAY_CAP = 60, SLOW_CAP = 1000;
/** Same rules as functions-hub/core.js arcadeXp. Dec 17 2026 (Eddie picked "Keep earning, slower after 60"): XP for a batch of Arcade right answers. Up to 60 XP a day
    at the full rate (5 a game right, 1 a Fact Blitz right); after that every right answer still earns 1 XP, up to a
    safety limit of 1,000 a day so a faked result stays small. full/slow: XP already earned today at each rate.
    Returns { xp, full, slow }: XP now, and how much of it is full rate and slow rate. */
export function arcadeXp(gameRights, blitzRights, full, slow) {
    let left = Math.max(0, DAY_CAP - (+full || 0)), f = 0;
    const slowLeft = Math.max(0, SLOW_CAP - (+slow || 0)), g = Math.max(0, Math.floor(+gameRights || 0)), b = Math.max(0, Math.floor(+blitzRights || 0));
    const g5 = Math.min(g, Math.floor(left / XP_RIGHT)); f += g5 * XP_RIGHT; left -= g5 * XP_RIGHT;
    let rest = g - g5; if (rest > 0 && left > 0) { f += left; left = 0; rest--; }
    const b1 = Math.min(b, left); f += b1; left -= b1;
    const s = Math.min(slowLeft, rest + (b - b1));
    return { xp: f + s, full: f, slow: s };
}

