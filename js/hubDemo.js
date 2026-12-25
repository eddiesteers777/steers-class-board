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
export function demoBoard(me, day) {
    const mine = [["Maya", 240], ["Jordan", 195], ["Leo", 180], ["Avery B.", 155], ["Priya", 120], ["Sam", 90], ["Noah", 60], ["Zoe", 25]];
    const all = [["Rosa", "4th", 360], ["Kai", "6th", 300], ["Maya", "1st", 240], ["Eli", "5th", 230], ["Nina", "2nd", 210], ["Jordan", "1st", 195], ["Leo", "1st", 180], ["Omar", "6th", 175], ["Ivy", "2nd", 170], ["Theo", "4th", 160], ["Avery B.", "1st", 155]];
    const rank = (rows) => { const top = rows.map((r, i) => Object.assign(r, { n: i + 1 }, r.nm === "Avery B." ? { me: true } : {})); return { top: top.slice(0, 10), you: top.length > 10 ? top[10] : null, count: top.length + 23 }; };
    const pm = (rows) => rows.map(([nm, per, v], i) => Object.assign({ nm, pm: v, n: i + 1 }, per ? { per } : {}, nm === "Avery B." ? { me: true } : {}));
    const fbm = [["Jordan", "", 34.5], ["Avery B.", "", 31], ["Maya", "", 28.5], ["Leo", "", 22], ["Sam", "", 19.5], ["Priya", "", 17]];
    const fba = [["Rosa", "4th", 41], ["Kai", "6th", 37.5], ["Jordan", "1st", 34.5], ["Avery B.", "1st", 31], ["Nina", "2nd", 30], ["Maya", "1st", 28.5], ["Eli", "5th", 26], ["Omar", "6th", 24.5], ["Ivy", "2nd", 23], ["Leo", "1st", 22]];
    const fbi = [["Maya", "", 26], ["Avery B.", "", 24.5], ["Sam", "", 18]];
    const fbia = [["Kai", "6th", 33], ["Maya", "1st", 26], ["Avery B.", "1st", 24.5], ["Rosa", "4th", 21], ["Sam", "1st", 18]];
    const fb = { mul: { mine: { top: pm(fbm), you: null, count: 6 }, all: { top: pm(fba), you: null, count: 31 } }, ias: { mine: { top: pm(fbi), you: null, count: 3 }, all: { top: pm(fbia), you: null, count: 12 } } };
    // Dec 16: today's Fact Blitz (picked on the week plan), all-time XP and the grade boards
    const g7 = new Set(["4th", "6th"]), byGrade = (rows, g) => rows.filter((r) => (g === 7) === g7.has(r[1]));
    const xpAll = [["Rosa", "4th", 1820], ["Maya", "1st", 1640], ["Kai", "6th", 1515], ["Avery B.", "1st", 1390], ["Nina", "2nd", 1240], ["Jordan", "1st", 1105], ["Eli", "5th", 990], ["Omar", "6th", 870], ["Leo", "1st", 760], ["Ivy", "2nd", 655], ["Theo", "4th", 540]];
    const xpRank = (rows) => { const top = rows.map(([nm, per, xp], i) => Object.assign({ nm, xp, n: i + 1 }, per ? { per } : {}, nm === "Avery B." ? { me: true } : {})); return { top: top.slice(0, 10), you: null, count: top.length + 19 }; };
    const xp = { mine: xpRank(xpAll.filter((r) => r[1] === "1st").map(([nm, , v]) => [nm, "", v])), all: xpRank(xpAll), gr: { 7: xpRank(byGrade(xpAll, 7)), 8: xpRank(byGrade(xpAll, 8)) } };
    const fd = me && me.fd && me.fd.d === day && me.fd.s === "sq" ? me.fd : null, mineB = fd ? fd.b : 0;
    const tm = [["Jordan", "", 27], ["Maya", "", 24], ["Leo", "", 19.5]].concat(mineB ? [["Avery B.", "", mineB]] : []).sort((x, y) => y[2] - x[2]);
    const ta = [["Kai", "6th", 31], ["Jordan", "1st", 27], ["Nina", "2nd", 25], ["Maya", "1st", 24], ["Leo", "1st", 19.5]].concat(mineB ? [["Avery B.", "1st", mineB]] : []).sort((x, y) => y[2] - x[2]);
    const daily = { date: day, set: "sq", goal: 20, tries: 1, n: fd ? fd.n : 0, b: mineB, board: { mine: { top: pm(tm), you: null, count: tm.length }, all: { top: pm(ta), you: null, count: ta.length } } };
    const fbAll = {}; Object.keys(fb).forEach((k) => { fbAll[k] = Object.assign({}, fb[k], { gr: { 7: { top: fb[k].all.top.filter((r) => g7.has(r.per)), you: null, count: 9 }, 8: { top: fb[k].all.top.filter((r) => !g7.has(r.per)), you: null, count: 22 } } }); });
    return { wk: "", per: "1st", climb: { now: ["8.14", "8.16"], old: ["8.4", "8.9", "8.11", "8.28"].concat(new URLSearchParams(location.search).has("fair") ? ["8.22", "8.23"] : []) }, mine: rank(mine.map(([nm, wx]) => ({ nm, wx }))), all: rank(all.map(([nm, per, wx]) => ({ nm, per, wx }))), fb,
        daily: new URLSearchParams(location.search).has("noday") ? null : daily, xp, fbAll, grades: [7, 8], myGrade: 8 };
}
/** The same student before their latest lock and their last 120 XP (?demo&away shows what changed). */
export function demoBefore() { const m = demoMe(); m.xp = 140; m.t["8.5"].m = ""; m.b = []; return m; }
/** A made-up week for the main lobby's board: always a Tuesday, with a quiz on Thursday. */
function demoWeek() {
    const d = (l, tag, steps, lt, note) => ({ d: "", l, tag: tag || "", off: false, lt: lt || "", steps: steps || [], note: note || "" });
    const days = [d("Find unit rates", "", ["Bell ringer", "Guided notes", "Partner practice"], "I can find a unit rate."), d("Unit rates from tables and graphs", "", ["Bell ringer", "Guided notes: unit rates", "Partner practice", "Exit ticket"], "I can find the unit rate from a table or graph.", "Quiz on Thursday: unit rates"), d("Compare two rates", "", ["Bell ringer", "Stations"], "I can compare two rates."), d("Unit rate quiz", "Quiz", ["Quiz", "Fact Blitz"], "I can show what I know about unit rates."), d("Fix it Friday", "", ["Corrections", "Arcade"], "I can fix my mistakes.")];
    ["Mon", "Tue", "Wed", "Thu", "Fri"].forEach((x, i) => { days[i].d = x; }); return { id: "demo", monday: "2027-01-11", dates: "", days, h: "2027-01-11:3Q", demoDay: "2027-01-12" };
}
export function demoHub() {
    return {
        nm: "Avery B.", per: "1st", cls: "8th", uid: "", view: "lobby", ag: demoWeek(), seen: "",
        // Dec 17: made-up tokens, so the Store shows things bought, worn and still to save for
        tk: { n: 42, e: 87, own: ["ti-ninja", "au-glow", "pe-slime"], on: { ti: "ti-ninja", pe: "pe-slime" },
            h: [[at(0), 10, "boss", ""], [at(0), 4, "pb", "2"], [at(-1), 5, "good", "Exponent rules exit ticket"], [at(-2), 5, "give", "Helping others"], [at(-3), 5, "up", "Scientific notation check"], [at(-5), 10, "welcome", ""]] },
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

/** The bell ringer on the made-up page (js/bellPage.js): three problems and one for paper, marked right here. op start: { n already done }. */
const BELL = [["What is the unit rate? 150 miles in 3 hours", "50", []], ["Which one has the lowest price per ounce?", "12 oz for $3.00", ["8 oz for $2.40", "12 oz for $3.00", "16 oz for $4.80", "20 oz for $5.60"]], ["A table shows 4 tickets for $26. How much is 1 ticket, in dollars?", "6.50", []], ["Draw a table for y = 3x with x = 1, 2 and 3. Label what the 3 means.", "", []]], bellM = [null, null, null, null];
export function demoBell(d) {
    const own = (i) => !BELL[i][1], over = (m) => !!m && (m[2] === 1 || m[1] > 1), num = (s) => +String(s).replace(/[^\d.]/g, "");
    if (d.op === "start") { for (let i = 0; i < BELL.length; i++) bellM[i] = i < d.n ? (i === 1 ? [0, 2, 1] : [1, 1, 1]) : null; return { n: 4, done: bellM.filter(over).length, first: bellM.filter((m, i) => m && m[0] && !own(i)).length, of: 3 }; }
    if (d.op === "bell") return { day: "", items: BELL.map((x, i) => ({ id: "b" + i, n: i + 1, q: x[0], ch: x[2], own: own(i), m: bellM[i] })) };
    const i = +d.id.slice(1), x = BELL[i], ok = own(i) || (x[2].length ? d.y === x[1] : num(d.y) === num(x[1])), o = bellM[i]; bellM[i] = o ? [o[0], o[1] + 1, ok ? 1 : 0] : [ok ? 1 : 0, 1, ok ? 1 : 0]; return { ok, m: bellM[i], left: over(bellM[i]) ? 0 : 1 };
}
/** Dec 17: the Store on the made-up page: buy and wear change only this page (the same rules as the server). */
export async function demoStore(tk, d, lv) {
    const SC = await import("./storeCore.js?v=2"), it = SC.item(d.id), k = { n: tk.n, e: tk.e, own: tk.own.slice(), on: Object.assign({}, tk.on), h: tk.h };
    if (d.op === "buy") {
        if (!it) return { bad: "item", tk }; if (k.own.includes(it[0])) return { bad: "owned", tk }; if ((it[5] || 0) > (+lv || 0)) return { bad: "level", tk }; if (k.n < it[2]) return { bad: "short", tk };
        k.n -= it[2]; k.own.push(it[0]); k.on[it[1]] = it[0]; return { ok: true, tk: k };
    }
    if (d.id == null) delete k.on[d.kind]; else if (it && k.own.includes(it[0])) k.on[it[1]] = it[0];
    return { ok: true, tk: k };
}
