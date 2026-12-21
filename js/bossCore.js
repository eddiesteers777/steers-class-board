/* ==========================================
   Anchor Board — the class boss (Dec 16, 2026; Eddie, phase 2 of making the Student hub a game).

   One boss a week for each period. The teacher sets its HP per period on the board's Class boss panel. Every right
   Fact Blitz answer in the Student hub's Arcade is one hit (the hub server counts them, functions-hub/core.js bossHit,
   up to 120 a student a day). It shows live only on the teacher's board: a health bar that drains and a feed of names
   and hits, never ranks. Not beaten by Friday: it heals a fifth of its HP and comes back Monday. Beaten: the next boss
   comes Monday at full HP.

   Saved by the hub server at teacher/{uid}/boss/{period}; the HP the teacher set at teacher/{uid}/settings/boss.
   bossNow here is the same as bossNow in functions-hub/core.js (tools/hub/hub.test.mjs checks they agree).
   Pure: no page, no Firebase.
========================================== */

export const BOSS = { hpMin: 50, hpMax: 100000, heal: 0.2, feed: 8, kidDay: 120 };
/** HP the teacher can pick with one tap; the panel also suggests about 100 for each student on the roster. */
export const HP_CHOICES = [1000, 2500, 5000, 10000];
export const PER_STUDENT = 100;

/** The bosses, in turn: a new one each time a period beats the last. Looks are student character looks (js/buddy.js)
 *  plus boss parts: skin, horns, glowing eyes, a crown of fire, an aura. Names are made up for Anchor Board. */
export const BOSSES = [
    { name: "The Remainder", lk: "s0h9c0e4m0t4u8b2v8f2w8a0k0g0x2", boss: { skin: "#8E6BE8", horns: "#F3E7C9", eyes: "#FFD84A", aura: "#8E6BE8", fangs: 1 } },
    { name: "Baron Fraction", lk: "s0h1c6e4m0t1u4b0v4f1w0a6k0g0x2", boss: { skin: "#3FB07B", eyes: "#FF5A4E", aura: "#2E9A69", fangs: 1 } },
    { name: "Lord Exponent", lk: "s0h1c0e4m0t3u3b2v8f4w3a0k0g0x3", boss: { skin: "#E0605A", horns: "#F3E7C9", eyes: "#FFE066", aura: "#F28C28", fangs: 1 } },
    { name: "Queen Zero", lk: "s0h3c6e4m0t4u1b3v1f2w9a6k1g0x4", boss: { skin: "#86C4EE", eyes: "#E7F6FF", aura: "#3A7BD5", fangs: 0 } },
];
/** The teacher boss (Dec 17; Eddie asked for a boss that looks like him). Each teacher dresses their own on the Class
 *  boss panel (Boss settings, Teacher boss), so nobody's look is built in. Saved in settings/boss as
 *  me: { on, lk (a character look string), tie (a COLORS index), nm (its name, up to 24 letters) }. */
export const TEACHER_LOOK = "s1h0c2e0m3t4u0b0v8f2w8a0k0g2x0";
export const TIES = ["#D94848", "#10358A", "#2E9A69", "#7B5CD6", "#F2B33D", "#2A3346"];
const LOOK_RE = /^(?:[a-z][0-9a-z]){15}$/;
export const cleanName = (s) => String(s == null ? "" : s).replace(/[<>&"\\]/g, "").replace(/\s+/g, " ").trim().slice(0, 24);
/** The teacher's own boss from settings/boss, or null when it's off. */
export function teacherBoss(cfg) {
    const me = cfg && typeof cfg === "object" && cfg.me && typeof cfg.me === "object" ? cfg.me : null;
    if (!me || !me.on) return null;
    const lk = typeof me.lk === "string" && LOOK_RE.test(me.lk) ? me.lk : TEACHER_LOOK;
    const tie = TIES[Math.floor(+me.tie)] || TIES[0];
    // Boss parts on top of the teacher's own look: a long cape, glowing glasses (when they wear glasses), angry brows.
    const look = lk.replace(/x[0-9a-z]/, "x2");
    return { name: cleanName(me.nm) || "The Teacher", lk: look, teacher: true, boss: { own: true, tie, aura: "#F2B33D", fangs: 0, brow: -34, math: true, glare: true, cape: "#6E1423" } };
}
/** The boss for level lv: with the teacher boss on, it comes first, then the four in turn. */
export function bossOf(lv, cfg) {
    const t = teacherBoss(cfg), list = t ? [t].concat(BOSSES) : BOSSES;
    return list[(Math.max(1, Math.floor(+lv) || 1) - 1) % list.length];
}

export const dayUTC = (t) => new Date(t).toISOString().slice(0, 10);
/** "2026-12-16" -> its Monday, "2026-12-14" (the hub server's week, in UTC). */
export function weekOf(day) {
    const t = Date.parse(day + "T00:00:00Z"); if (!isFinite(t)) return "";
    const dow = (new Date(t).getUTCDay() + 6) % 7;
    return new Date(t - dow * 864e5).toISOString().slice(0, 10);
}

const whole = (v, lo, hi) => { const n = Math.floor(+v); return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo; };
/** The HP the teacher set for a period, or 0 (no boss). cfg: teacher/{uid}/settings/boss. */
export function bossHpFor(cfg, per) {
    const h = cfg && typeof cfg === "object" && cfg.hp && typeof cfg.hp === "object" ? Math.floor(+cfg.hp[per]) : 0;
    return isFinite(h) && h >= BOSS.hpMin ? Math.min(BOSS.hpMax, h) : 0;
}
const weeksApart = (a, b) => Math.max(1, Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / (7 * 864e5)));
// Dec 21: the database keeps each [name, hits, ms] as { "~": [...] } (functions-hub/store.js pack)
const cleanFeed = (f) => (Array.isArray(f) ? f : []).map((x) => (x && !Array.isArray(x) && Array.isArray(x["~"]) ? x["~"] : x)).filter((x) => Array.isArray(x) && typeof x[0] === "string").slice(-BOSS.feed).map((x) => [x[0].slice(0, 40), whole(x[1], 0, 9999), whole(x[2], 0, 9e15)]);
/** The period's boss this week (see functions-hub/core.js bossNow, the same). */
export function bossNow(b, hp, wk) {
    const H = Math.floor(+hp) || 0; if (!(H > 0) || typeof wk !== "string") return null;
    const was = b && typeof b === "object" && typeof b.w === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.w) ? b : null;
    if (!was) return { w: wk, lv: 1, max: H, dmg: 0, down: 0, feed: [], kd: {}, healed: 0 };
    const lv = whole(was.lv, 1, 9999), max0 = whole(was.max, 1, BOSS.hpMax), dmg0 = whole(was.dmg, 0, max0), down = whole(was.down, 0, 9e15);
    if (was.w >= wk) {
        const max = down ? max0 : H, dmg = down ? max0 : Math.min(dmg0, H - 1);
        const kd = was.kd && typeof was.kd === "object" && !Array.isArray(was.kd) ? was.kd : {};
        return { w: was.w, lv, max, dmg, down, feed: cleanFeed(was.feed), kd, healed: whole(was.healed, 0, BOSS.hpMax) };
    }
    if (down) return { w: wk, lv: lv + 1, max: H, dmg: 0, down: 0, feed: [], kd: {}, healed: 0 };
    const heal = Math.min(dmg0, Math.round(max0 * BOSS.heal * weeksApart(was.w, wk)));
    return { w: wk, lv, max: H, dmg: Math.max(0, Math.min(dmg0 - heal, H - 1)), down: 0, feed: [], kd: {}, healed: heal };
}

/** How the fight looks: "fresh", "angry" (half its HP gone), "last" (a fifth left), "down". */
export function phaseOf(b) {
    if (!b) return "fresh";
    if (b.down) return "down";
    const left = (b.max - b.dmg) / Math.max(1, b.max);
    return left <= 0.2 ? "last" : left <= 0.5 ? "angry" : "fresh";
}
/** School days left to beat it, counting today, Monday to Friday of the boss's week (0 on the weekend). */
export function daysLeft(wk, day) {
    const i = Math.round((Date.parse(day + "T00:00:00Z") - Date.parse(wk + "T00:00:00Z")) / 864e5);
    return i < 0 ? 5 : i > 4 ? 0 : 5 - i;
}
/** The HP to suggest for a period: about PER_STUDENT a student, rounded to 100. */
export const suggestHp = (n) => Math.max(BOSS.hpMin * 10, Math.round((Math.max(1, n) * PER_STUDENT) / 100) * 100);
/** The feed entries that are new since the last look (by time), oldest first. */
export function newHits(feed, since) { return (Array.isArray(feed) ? feed : []).filter((x) => x[2] > since); }
export const fmt = (n) => Math.max(0, Math.round(n)).toLocaleString("en-US");
