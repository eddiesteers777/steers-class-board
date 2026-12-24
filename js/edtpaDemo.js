/* Anchor Board — the made-up class for edtpa.html?demo. No real students; nothing is saved. */
import week4 from "../data/week4.js?v=58";
import week5 from "../data/week5.js?v=58";
import { encode } from "./padWork.js?v=5";

export const WEEKS = [week4, week5];
export const PERIODS = [["1st", "8th"], ["2nd", "8th"]];
const Q = [
    ["8.13", "Which set of points is a function?", ["(1, 2), (1, 3)", "(1, 2), (2, 3)", "(4, 1), (4, 5)"], 1],
    ["8.14", "f(x) = 3x − 2. Find f(4).", ["10", "14", "5"], 0],
    ["8.14", "g(x) = x² + 1. Find g(−3).", ["−8", "10", "7"], 1],
    ["8.15", "Function A: y = 3x + 2. Function B goes through (0, 5) and (2, 9). Which has the greater rate of change?", ["Function A", "Function B", "They are the same"], 0],
    ["8.13", "Maya says every line is a function. Which line shows she is wrong?", ["y = 4", "x = 4", "y = x"], 1]
];
const NAMES = ["Avery B.", "Jordan C.", "Riley D.", "Mason E.", "Harper F.", "Logan G.", "Quinn H.", "Parker J."];
const PICKS = ["10010", "11110", "01001", "11111", "11100", "00010", "11011", "10110"];

/** Fill the tab's store and return the shared-room reader the page uses. */
export async function seed(store) {
    const day = 864e5, at = Date.UTC(2026, 10, 19, 16), docs = new Map(), skills = Q.map(([std, q, ch, a], k) => ({ k: "q" + k, name: std, std, w: 2, pin: 0, pool: [{ q, ch, a: ch[a] }] }));
    const test = { id: "t1", title: "Functions Test", type: "test", cls: "8th", periods: ["2nd"], code: "111111", status: "closed", opened: at, at, due: 0, fixId: "f1", fixCode: "222222", opts: { shuffle: false }, skills };
    const who = {}, line = (x, y) => ({ s: { p: [[x, y], [x + 60, y + 26], [x + 130, y - 8], [x + 190, y + 18]], w: 4, c: "#14213D" }, t: 100 });
    const ink = { o: encode([line(120, 100), line(120, 170), line(150, 240)]).o, at };
    const rows = NAMES.map((nm, ni) => {
        const ans = {}, miss = []; Q.forEach(([, , ch, a], k) => { const ok = PICKS[ni][k] === "1"; if (!ok) miss.push(k); if (ok || (ni + k) % 5) ans[k] = { i: 0, y: ok ? ch[a] : ch[(a + 1) % 3], at }; });
        docs.set("asg/111111/p/g" + ni, { per: "2nd", ni, nm, ans, done: true, sub: at, at }); docs.set("asg/111111/w/g" + ni, { w: { "2_0": ink } });
        const g = 1 - miss.length / Q.length; if (miss.length) who["2nd|#" + ni] = { q: miss, i: miss.map(() => 0), g, of: 10, l: miss.map(() => 2) };
        return { key: "2nd|#" + ni, per: "2nd", ni, nm, g, s: 1, fx: miss.length && ni % 2 === 0 ? g + (1 - g) / 2 : null };
    });
    docs.set("asg/111111/f/g0", { m: { "2_0": { t: "Avery, square the −3 first. A negative times a negative is positive.", at: at + day } } });
    docs.set("asg/111111/f/g2", { m: { "0_0": { t: "Check if any x repeats with a different y.", at: at + day } } });
    docs.set("asg/222222/p/g0", { per: "2nd", ni: 0, nm: NAMES[0], at: at + day, lg: [{ k: 2, i: 0, y: "10", o: 1, t: 60, at: at + day }], ans: { w2: { c: "sign", t: "square the negative before I add" } } });
    docs.set("asg/222222/f/g0", { sb: { 1: { t: "Show the step where you put 4 in for x.", at: at + day, off: 0 } } }); docs.set("asg/222222/w/g0", { w: { "2_0": ink } });
    const fix = { id: "f1", title: "Functions Test corrections", type: "fix", cls: "8th", periods: ["2nd"], code: "222222", status: "open", opened: at, at, due: 0, opts: { fixNeed: 1, back: 0.5 }, skills, fix: { who } };
    // some typed reflections, a later quiz on two of the same standards, and two after-class logs
    [[2, "2nd", 1, "check that each input has one output"], [5, "2nd", 0, "look for an input that repeats before I say it is a function"]].forEach(([ni, per, k, t]) => docs.set("asg/222222/p/g" + ni, { per, ni, nm: NAMES[ni], at: at + day, lg: [], ans: { ["w" + k]: { c: "sign", t } } }));
    const again = { id: "t2", title: "Functions Quiz 2", type: "quiz", cls: "8th", periods: ["2nd"], code: "333333", status: "closed", opened: at + 12 * day, at: at + 12 * day, due: 0, opts: { shuffle: false }, skills: skills.slice(0, 3) };
    NAMES.slice(0, 7).forEach((nm, ni) => { const ans = {}; Q.slice(0, 3).forEach(([, , ch, a], k) => { const ok = PICKS[ni][k] === "1" || ni % 3 !== 1; ans[k] = { i: 0, y: ok && !(ni === 3 && k === 1) ? ch[a] : ch[(a + 1) % 3], at }; }); docs.set("asg/333333/p/g" + ni, { per: "2nd", ni, nm, ans, done: true, sub: at + 12 * day, at }); });
    await store.save("asg/a_t2", again);
    await store.save("evidence/2026-11-20", { day: "2026-11-20", v: 1, ev: { log_2nd: { k: "log", at, p: "2nd", src: "me", topic: "Functions", std: "8.14", f: { reteach: "Squaring a negative number. Avery and two others came to the board.", when: "Next day", who: "Small group" } } } });
    test.res = { rows };
    await store.save("rosters/all", { periods: { "1st": [], "2nd": NAMES } });
    await store.save("asg/a_t1", test); await store.save("asg/a_f1", fix);
    await store.save("asg/index", { list: [test, fix, again].map((d) => ({ id: d.id, title: d.title, type: d.type, cls: d.cls, periods: d.periods, code: d.code, status: d.status, opened: d.opened, at: d.at })) });
    await store.save("plans/week5", { classes: { "8th": { standards: ["8.25"], day: [{ stds: ["8.25"] }] } } });
    return { get: async (p) => docs.get(p) || null, watchAll: (p, next) => { setTimeout(() => next([...docs].filter(([k]) => k.startsWith(p + "/")).map(([k, data]) => ({ id: k.slice(p.length + 1), data }))), 0); return () => {}; } };
}
