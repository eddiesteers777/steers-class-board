// A simple player for Crow's Nest: looks at where it is and where the next block is, and says which keys to hold. Used by the
// tests to climb the whole course the way a student does (not from recorded jumps). node tools/arena/mast-pilot.mjs [lap]
export function pilot(a, C, ROUTE, M) {   // a: js/mastCourse.js climber, M: the course module. Returns (t, broke) => { x, jump, hold }
    let goal = 1, was = false, waitT = 0;
    return (t, broke) => {
        if (a.on >= 0) { const at = ROUTE.lastIndexOf(a.on); if (at >= 0) goal = at + 1; else { const y = a.y; goal = ROUTE.findIndex((b) => C.blocks[b].y > y + 0.5); } }
        if (a.on < 0 && a.vy > 20 && a.hit != null && ROUTE.includes(a.hit)) goal = ROUTE.lastIndexOf(a.hit) + 1;   // off a striped sail
        const b = C.blocks[ROUTE[Math.min(goal, ROUTE.length - 1)]], from = a.on >= 0 ? C.blocks[a.on] : null, ahead = a.on >= 0 ? 0.75 : 0.25, p = M.placeAt(b, t + ahead), floor = b.k === "f", mid = floor ? Math.max(p[0] + 1.2, Math.min(p[0] + b.w - 1.2, a.x)) : p[0] + b.w / 2, dx = mid - a.x, half = floor ? 1.2 : b.w / 2, wide = floor ? 0.1 : Math.max(0.2, b.w / 2 - 0.5); let x = 0, jump = false, hold = true;
        if (from) {
            const q = M.placeAt(from, t), dir = Math.sign(dx), edge = dir > 0 ? q[0] + from.w - a.x : a.x - q[0], gap = Math.max(0, Math.abs(dx) - half), up = p[1] - a.y, there = M.thereAt(b, t, broke) && (b.k !== "k" || M.blinkLeft(b, t) > 0.5 || !M.thereAt(b, t + 1.0, broke) === false), far = b.k === "m" && (up > 5.2 || gap > 7.5);
            const near = C.winds.some((w) => w.z === b.z && a.y < w.y + w.h && b.y > a.y + 5.4);
            if (gap > (up > 3 ? 3.4 : 4.2) && edge > 0.55) x = dir; else if (Math.abs(dx) > wide && gap > 0) x = dir;
            const ready = there && !far && (gap <= (up > 3 ? 3.4 : 4.2) || edge <= 0.7); if (!ready && edge <= 0.5) x = 0; if (b.k === "k" && !M.thereAt(b, t + 0.9)) { x = edge < 0.8 ? 0 : x; } else if (ready && !was) jump = true;
        } else {
            const wind = C.winds.find((w) => a.x > w.x - 0.3 && a.x < w.x + w.w + 0.3 && a.y < w.y + w.h && a.y > w.y - 1); const need = p[1] + 0.25 - a.y; if (Math.abs(dx - a.vx * 0.12) > wide * 0.6) x = Math.sign(dx - a.vx * 0.12) || x; if (a.vy < 2 && !a.again && (need > 0 || (Math.abs(dx) > half + 1.5 && a.vy < -3 && need > -2))) jump = !was; void wind;
        }
        was = jump; return { x, jump, hold };
    };
}
if (process.argv[1] && process.argv[1].endsWith("mast-pilot.mjs")) {
    const M = await import("../../js/mastCourse.js"), { ROUTE, NEED } = await import("../../js/mastRoute.js"), lap = +(process.argv[2] || 0), C = M.courseOf(lap), res = [];
    for (let seed = 0; seed < 24; seed++) {
        const a = M.climber(lap % 2 ? 27 - seed * 0.2 : 3 + seed * 0.2, 0, 0), go = pilot(a, C, ROUTE, M), broke = {}; let t = seed * 0.37, used = 0, hi = 0, n = 0; const decks = [], stuck = {}; let last = 0;
        while (n++ < 120 * 400 && hi < C.top) { t += M.STEP; const k = go(t, broke), on0 = a.on, e = M.step(a, { ...k, can: true }, t, C, broke); if (/J/.test(e)) last = on0; for (const c of e) if (c === "J" || c === "A") used++; if (/L/.test(e)) { if (a.y > hi) { if (Math.floor(a.y / 25) > Math.floor(hi / 25)) decks.push(used); hi = a.y; } else if (a.y < hi - 2) stuck[last] = (stuck[last] || 0) + 1; } }
        res.push({ hi, used, secs: Math.round(n / 120), decks, stuck });
    }
    const all = {}; res.forEach((r) => Object.entries(r.stuck).forEach(([k, v]) => { all[k] = (all[k] || 0) + v; })); console.log("reached the top: " + res.filter((r) => r.hi >= C.top).length + " of " + res.length, "jumps", res.map((r) => r.used).join(" "), "secs", res.map((r) => r.secs).join(" ")); console.log("heights", res.map((r) => r.hi).join(" ")); console.log("falls by block", JSON.stringify(all), "fewest", NEED.at(-1));
}
