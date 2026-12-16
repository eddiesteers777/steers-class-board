/* ==========================================
   Anchor Board — Student hub sample page (hub.html?demo). Made-up student, work, path, game and Arcade record; no server,
   nothing saved (a saved look only lasts until the page is reloaded).
   For previews and for showing a teacher what students see.
========================================== */
const day = 864e5, at = (d, h = 15) => { const t = new Date(Date.now() + d * day); t.setHours(h, 0, 0, 0); return t.getTime(); };
function demoMe() {
    return { xp: 260, bank: 140, sp: 20, g: 6, ld: "", fx: 4, tr: 1, b: ["lock1"], best: { c: 220, acc: 0.86, st: 5 }, lk: "",
        t: { "8.5": { l: "Scientific notation", a: 14, r: 11, h: "11011110", d: 3, m: "2026-12-09" }, "8.11": { l: "Multi-step equations", a: 6, r: 4, h: "101101", d: 1, m: "" } }, fl: {},
        ar: { d: new Date().toISOString().slice(0, 10), dx: 15, g: { golf: { b: 4, hi: 8, n: 3, r: 14 } } } };   // the Arcade: 15 XP today, a Slope Golf best
}
/** Made-up leaderboards for the sample page (made-up first names; Avery is 4th in 1st period, 7th of all classes). */
export function demoBoard() {
    const mine = [["Maya", 240], ["Jordan", 195], ["Leo", 180], ["Avery B.", 155], ["Priya", 120], ["Sam", 90], ["Noah", 60], ["Zoe", 25]];
    const all = [["Rosa", "4th", 360], ["Kai", "6th", 300], ["Maya", "1st", 240], ["Eli", "5th", 230], ["Nina", "2nd", 210], ["Jordan", "1st", 195], ["Leo", "1st", 180], ["Omar", "6th", 175], ["Ivy", "2nd", 170], ["Theo", "4th", 160], ["Avery B.", "1st", 155]];
    const rank = (rows) => { const top = rows.map((r, i) => Object.assign(r, { n: i + 1 }, r.nm === "Avery B." ? { me: true } : {})); return { top: top.slice(0, 10), you: top.length > 10 ? top[10] : null, count: top.length + 23 }; };
    const pm = (rows) => rows.map(([nm, per, v], i) => Object.assign({ nm, pm: v, n: i + 1 }, per ? { per } : {}, nm === "Avery B." ? { me: true } : {}));
    const fbm = [["Jordan", "", 34.5], ["Avery B.", "", 31], ["Maya", "", 28.5], ["Leo", "", 22], ["Sam", "", 19.5], ["Priya", "", 17]];
    const fba = [["Rosa", "4th", 41], ["Kai", "6th", 37.5], ["Jordan", "1st", 34.5], ["Avery B.", "1st", 31], ["Nina", "2nd", 30], ["Maya", "1st", 28.5], ["Eli", "5th", 26], ["Omar", "6th", 24.5], ["Ivy", "2nd", 23], ["Leo", "1st", 22]];
    const fbi = [["Maya", "", 26], ["Avery B.", "", 24.5], ["Sam", "", 18]];
    const fbia = [["Kai", "6th", 33], ["Maya", "1st", 26], ["Avery B.", "1st", 24.5], ["Rosa", "4th", 21], ["Sam", "1st", 18]];
    return { wk: "", per: "1st", mine: rank(mine.map(([nm, wx]) => ({ nm, wx }))), all: rank(all.map(([nm, per, wx]) => ({ nm, per, wx }))),
        fb: { mul: { mine: { top: pm(fbm), you: null, count: 6 }, all: { top: pm(fba), you: null, count: 31 } }, ias: { mine: { top: pm(fbi), you: null, count: 3 }, all: { top: pm(fbia), you: null, count: 12 } } } };
}
/** The same student before their latest lock and their last 120 XP (?demo&away shows what changed). */
export function demoBefore() { const m = demoMe(); m.xp = 140; m.t["8.5"].m = ""; m.b = []; return m; }
export function demoHub() {
    return {
        nm: "Avery B.", per: "1st", cls: "8th", uid: "", view: "path",
        // a made-up game record, so the Character tab shows some pieces earned and some still locked
        me: demoMe(),
        items: [
            { code: "", t: "Scientific notation check", ty: "Quiz", type: "quiz", st: "new", due: at(1) },
            { code: "", t: "Practice: 8.11 Multi-step equations", ty: "Practice", type: "practice", st: "go", pct: 0.4, due: at(3) },
            { code: "", t: "Exponent rules exit ticket", ty: "Assignment", type: "assignment", st: "done", g: 0.9 },
        ],
        path: {
            paused: false,
            steps: [
                { k: "back", code: "8.3", name: "Develop and apply properties of integer exponents to generate equivalent numerical and algebraic expressions", lv: [1, 2], for: "8.5", c: "", st: "go", pct: 0.4 },
                { k: "practice", code: "8.5", name: "Estimate and compare very large or very small numbers in scientific notation", lv: [1, 2] },
                { k: "practice", code: "8.2", name: "Locate rational approximations of irrational numbers on a number line, compare their sizes, and estimate the values of the irrational numbers", lv: [1, 2] },
            ],
            done: [
                { k: "practice", code: "8.1", name: "Define the real number system as composed of rational and irrational numbers" },
                { k: "floor", code: "", name: "Multiplication facts" },
            ],
        },
    };
}
