/* ==========================================
   Anchor Board — bring grades in from a gradebook file (PowerSchool or any other).
   No page, no sign-in, no network: tested in Node (tools/grades/import.test.mjs). Used by Grades > Add scores (js/gradesPage.js).

   Reads the rows of an Excel sheet or a CSV (js/xlsxRead.js, js/classData.js parseTable) and finds:
     - the student name column (one "Name" column in "Last, First" or "First Last", or First and Last columns)
     - the grade columns (scores, "8/10", "85%", or Missing / Exempt codes). Columns that are IDs, periods,
       term grades, averages or letters are left out.
     - each grade's points possible and date, from the column name ("Quiz 4 (20)", "HW 15 12/03/2026 10 pts")
       or from "Points Possible" / "Due Date" lines under the column names.
   Two known PowerSchool (PowerTeacher Pro) layouts, both still unconfirmed against a real export:
     - the Scoresheet report saved as Excel: one row per student, one column per assignment
     - one assignment's Export Score Template (CSV): "Assignment Name:", "Points Possible:" lines above a
       Student Number / Student Name / Score table
   Any other gradebook (Infinite Campus, Skyward, a sheet) works the same way when it has one row per student.

   Names: a file's names are used only to find the roster line. Full names and student numbers are never saved:
   scores go in gb/s_<id> under "<period>|<roster name>" (first name + last initial), as typed scores do.
========================================== */
import { matchRoster } from "./progress.js?v=7";

const T = (c) => String(c == null ? "" : c).replace(/\s+/g, " ").trim();
const NAME = /^(student( full)?|(full |student )?name|learner|pupil|student name|last\s*,\s*first( name)?|lastfirst)$/i;
const FIRST = /^(student )?first( name)?$/i, LAST = /^(student )?last( name)?$/i;
// Columns that are never one assignment: who the student is, which class, and term or overall grades.
const NOT_GRADE = /^(#|no\.?|num(ber)?|(student )?(id|number|num|no\.?)|state id|lunch( id)?|grade level|grade|gr\.?|gender|period|per\.?|section|class|course|teacher|homeroom|expression|term|track|email|(first|last|middle) name|middle|team|sped|ell|504|q[1-4]|s[12]|t[1-3]|e[12]|f[1-9]|y[1-9]|x[1-9])$/i;
const TERM_GRADE = /\b(final|current|overall|term|quarter|semester|nine weeks|ytd|year)\b.*\b(grade|%|percent|average|avg|score|mark)\b|^(grade|average|avg|percent|percentage|%|letter( grade)?|gpa|total|total points|points earned|citizenship|comments?|standard|missing( count)?|missing assignments)$/i;
const META_ROW = /^(points? possible|possible( points)?|pts possible|out of|max(imum)?( points| score)?|total points|worth|value|due( date)?|date( assigned| due)?|assigned|category|weight|score type|assignment( name)?|description|standards?)\s*:?$/i;
const SKIP_ROW = /^(class |section )?(average|mean|median|high|low|count|total|summary)s?\s*:?$/i;
const MISSING = /^(m|mi|mis|miss|missing|\/|zero|z)$/i, EXEMPT = /^(ex|exe|exempt|exempted|exc|excused)$/i;
const BLANKISH = /^(-+|—|n\/?a|na|abs|ab|absent|inc|in|incomplete|co|collected|\.|\*|la|late|pending|not graded|ng)$/i;
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** A date in a cell or column name -> "YYYY-MM-DD", or "". year: the school year to use when only month and day are given. */
export function readDate(s, today = new Date()) {
    const t = T(s); let m;
    const pad = (n) => ("0" + n).slice(-2);
    const ok = (y, mo, d) => (mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? y + "-" + pad(mo) + "-" + pad(d) : "");
    const guessYear = (mo) => { const y = today.getFullYear(), now = today.getMonth() + 1; return mo - now > 4 ? y - 1 : now - mo > 7 ? y + 1 : y; };
    if ((m = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t))) return ok(+m[1], +m[2], +m[3]);
    if ((m = /\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/.exec(t))) return ok(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[1], +m[2]);
    if ((m = /(?:^|\s)(\d{1,2})\/(\d{1,2})(?![\d/])/.exec(t)) && +m[1] <= 12 && +m[2] <= 31) return ok(guessYear(+m[1]), +m[1], +m[2]);
    if ((m = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?/i.exec(t))) { const mo = MONTHS.indexOf(m[1].toLowerCase()) + 1; return ok(m[3] ? +m[3] : guessYear(mo), mo, +m[2]); }
    return "";
}

/** A column name -> { title, pts, date }: "Quiz 4.3 (20)" -> pts 20, "HW 15 - 12/03/2026 - 10 pts" -> pts 10 and the date. */
export function readHeader(h, today) {
    let s = T(h), pts = 0, m;
    const date = readDate(s, today);
    s = s.replace(/\b\d{4}-\d{1,2}-\d{1,2}\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b|(^|\s)(0?[1-9]|1[0-2])\/([12]?\d|3[01])(?![\d/])|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(,?\s+\d{4})?\b/gi, " ");
    if ((m = /(?:out of|\/|possible:?|max:?)\s*(\d+(?:\.\d+)?)\s*(pts?|points?)?/i.exec(s))) { pts = +m[1]; s = s.replace(m[0], " "); }
    else if ((m = /\(\s*(\d+(?:\.\d+)?)\s*(pts?|points?)?\s*\)/i.exec(s))) { pts = +m[1]; s = s.replace(m[0], " "); }
    else if ((m = /\b(\d+(?:\.\d+)?)\s*(pts?|points?)\b/i.exec(s))) { pts = +m[1]; s = s.replace(m[0], " "); }
    const title = s.replace(/[()[\]]/g, " ").replace(/(\s*[-–|,]\s*){2,}/g, " - ").replace(/\s+/g, " ").trim().replace(/^[-–|:,\s]+|[-–|:,\s]+$/g, "");
    return { title: title || T(h), pts, date };
}

/** One cell -> { p: number | null, pct: bool, of: number (for "8/10"), x: "" | "m" | "ex" } or null when it is not a grade at all. */
export function readCell(c) {
    const s = T(c); if (!s) return { p: null, x: "" };
    if (MISSING.test(s)) return { p: null, x: "m" };
    if (EXEMPT.test(s)) return { p: null, x: "ex" };
    if (BLANKISH.test(s)) return { p: null, x: "" };
    let m;
    if ((m = /^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\b/.exec(s))) return { p: +m[1], of: +m[2], x: "" };
    if ((m = /^(-?\d+(?:\.\d+)?)\s*%/.exec(s))) return { p: +m[1], pct: true, x: "" };
    // a score with a flag after it: "18 *", "18 (Late)", "18 L", "18.5 Collected"
    if ((m = /^(-?\d+(?:\.\d+)?)(\s*[*.]|\s+\(?[a-z ]{1,12}\)?)?$/i.exec(s))) return { p: +m[1], x: "" };
    return null;
}

const NICE = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 75, 80, 100, 150, 200];
/** Points possible when the file does not say: the smallest round number at or above the best score. */
export function guessPts(vals) { const top = Math.max(0, ...vals); return NICE.find((n) => n >= top) || Math.ceil(top); }

/** "Rivera, Ana M." -> "Ana Rivera"; "Ana Rivera" stays. */
export function flipName(s) {
    const t = T(s).replace(/\s*\(.*?\)\s*/g, " ").trim();
    const m = /^([^,]+),\s*(.+)$/.exec(t); if (!m) return t;
    const first = m[2].split(" ")[0]; return (first + " " + m[1]).trim();
}

/** The best header row in the first 30 lines: the one with a name column and the most filled cells after it. */
function headerRow(rows) {
    let best = -1, score = -1;
    rows.slice(0, 30).forEach((r, i) => {
        const cells = r.map(T), hasName = cells.some((c) => NAME.test(c) || /student/i.test(c)) || (cells.some((c) => FIRST.test(c)) && cells.some((c) => LAST.test(c)));
        if (!hasName) return; const n = cells.filter(Boolean).length;
        if (n > score) { score = n; best = i; }
    });
    return best;
}

/** Key/value lines above the table ("Assignment Name:,Quiz 4"), lowercased keys. */
function metaAbove(rows, upto) {
    const meta = {};
    rows.slice(0, upto).forEach((r) => { const c = r.map(T).filter(Boolean); if (c.length >= 2 && /:?$/.test(c[0]) && c[0].length < 40) meta[c[0].replace(/:$/, "").toLowerCase()] = c[1]; else if (c.length === 1) { const m = /^([^:]{2,40}):\s*(.+)$/.exec(c[0]); if (m) meta[m[1].toLowerCase()] = m[2]; } });
    return meta;
}

/**
 * Read a gradebook file's rows. Returns
 *   { ok, why, layout: "ps-one" | "sheet", students: [{ name, row }], cols: [{ title, pts, ptsFrom: "file" | "guess", date, cells: [{ p, x }] }], skipped: [column names] }
 * cells line up with students. p is in points (a percent or "8/10" is turned into points of pts).
 */
export function readGradeFile(rows, today = new Date()) {
    rows = (rows || []).map((r) => (r || []).map(T));
    const h = headerRow(rows);
    if (h < 0) return { ok: false, why: "I could not find a column of student names. The file needs a Name or Student column (or First and Last)." };
    const head = rows[h], meta = metaAbove(rows, h);
    let nameCol = head.findIndex((c) => NAME.test(c)); if (nameCol < 0) nameCol = head.findIndex((c) => /student/i.test(c) && !/(id|number|num|no\.?)$/i.test(c));
    const firstCol = head.findIndex((c) => FIRST.test(c)), lastCol = head.findIndex((c) => LAST.test(c));
    const useFL = firstCol >= 0 && lastCol >= 0 && (nameCol < 0 || nameCol === firstCol || nameCol === lastCol);
    if (!useFL && nameCol < 0) return { ok: false, why: "I could not find a column of student names." };
    const nameOf = (r) => useFL ? T((r[firstCol] || "") + " " + (r[lastCol] || "")) : flipName(r[nameCol]);

    // lines under the column names that hold points possible or dates, then the students
    const metaRows = {}, students = [];
    rows.slice(h + 1).forEach((r) => {
        const label = useFL ? T(r[firstCol] || r[lastCol]) : T(r[nameCol]);
        const anyLabel = META_ROW.test(label) ? label : (r.find((c) => META_ROW.test(c)) || "");
        if (anyLabel && (!label || META_ROW.test(label))) { metaRows[anyLabel.replace(/:$/, "").toLowerCase()] = r; return; }
        if (!label || SKIP_ROW.test(label)) return;
        const nm = nameOf(r); if (!nm || !/[a-z]/i.test(nm)) return;
        students.push({ name: nm, row: r });
    });
    if (!students.length) return { ok: false, why: "I found the name column but no students under it." };
    const ptsRow = Object.entries(metaRows).find(([k]) => /possible|out of|max|total points|worth|value/.test(k)), dateRow = Object.entries(metaRows).find(([k]) => /date|due|assigned/.test(k));

    const skip = new Set([nameCol, firstCol, lastCol].filter((i) => i >= 0)), cols = [], skipped = [];
    const width = Math.max(...rows.slice(h).map((r) => r.length));
    // one assignment (PowerSchool Export Score Template): a single Score column, its name and points in the lines above
    const scoreOnly = head.map((c, i) => [c, i]).filter(([c, i]) => !skip.has(i) && /^(score|points?|points earned|grade|mark|result)$/i.test(c));
    const oneTitle = meta["assignment name"] || meta["assignment"] || meta["name"] || "";
    const onePts = +(String(meta["points possible"] || meta["points"] || meta["total points"] || meta["max score"] || "").replace(/[^\d.]/g, "")) || 0;
    const oneDate = readDate(meta["due date"] || meta["date"] || meta["assigned"] || "", today);
    for (let i = 0; i < width; i++) {
        if (skip.has(i)) continue;
        const raw = head[i] || "";
        const isOne = oneTitle && scoreOnly.length === 1 && scoreOnly[0][1] === i;
        if (!isOne && (!raw || NOT_GRADE.test(raw) || TERM_GRADE.test(raw))) { if (raw) skipped.push(raw); continue; }
        const read = students.map((s) => readCell(s.row[i]));
        const filled = read.filter((c, k) => T(students[k].row[i]) !== ""), bad = filled.filter((c) => c === null).length, nums = filled.filter((c) => c && c.p != null);
        if (!filled.length || !nums.length && !filled.some((c) => c && c.x) || bad > filled.length * 0.2) { skipped.push(raw || "Column " + (i + 1)); continue; }
        const hd = isOne ? { title: oneTitle, pts: onePts, date: oneDate } : readHeader(raw, today);
        if (!hd.pts && nums.length && nums.every((c) => Number.isInteger(c.p) && c.p >= 1000)) { skipped.push(raw); continue; }   // an ID column with an unusual name
        let pts = hd.pts || +((ptsRow && ptsRow[1][i]) || "").replace(/[^\d.]/g, "") || 0, ptsFrom = pts ? "file" : "guess";
        const date = hd.date || (dateRow ? readDate(dateRow[1][i], today) : "");
        const ofs = nums.filter((c) => c.of).map((c) => c.of);
        if (!pts && ofs.length) { pts = Math.max(...ofs); ptsFrom = "file"; }
        const allPct = nums.length && nums.every((c) => c.pct);
        if (!pts && allPct) { pts = 100; ptsFrom = "guess"; }
        if (!pts) pts = guessPts(nums.map((c) => c.p));
        const cells = read.map((c) => {
            if (!c) return { p: null, x: "" };
            if (c.p == null) return { p: null, x: c.x };
            let p = c.of ? (c.of > 0 ? (c.p / c.of) * pts : null) : c.pct ? (c.p / 100) * pts : c.p;
            p = p == null ? null : Math.max(0, Math.round(p * 100) / 100);
            return { p, x: "" };
        });
        cols.push({ title: hd.title.slice(0, 80), pts, ptsFrom, date, cells });
    }
    if (!cols.length) return { ok: false, why: "I found the students but no grade columns. Grades need to be numbers (18, 18/20 or 90%) or Missing / Exempt." };
    const ps = /score type|assignment name|teacher name/.test(Object.keys(meta).join("|")) || !!oneTitle;
    return { ok: true, layout: ps && cols.length === 1 ? "ps-one" : "sheet", students: students.map((s) => ({ name: s.name })), cols, skipped };
}

/** File names -> roster lines. picks: { fileIndex: rosterIndex | -1 } chosen by the teacher win. Returns { map: [rosterIndex | -1], misses: [fileIndex] }. */
export function matchStudents(students, roster, picks = {}) {
    const map = students.map((s, k) => (picks[k] != null ? +picks[k] : matchRoster(s.name, roster)));
    // two file names on one roster line: keep neither until the teacher picks
    const seen = new Map(); map.forEach((r, k) => { if (r >= 0 && picks[k] == null) { if (!seen.has(r)) seen.set(r, []); seen.get(r).push(k); } });
    seen.forEach((ks) => { if (ks.length > 1) ks.forEach((k) => { map[k] = -1; }); });
    // a roster line the teacher picked for one file name is not also filled by another
    const picked = new Set(Object.entries(picks).filter(([, r]) => +r >= 0).map(([, r]) => +r));
    map.forEach((r, k) => { if (r >= 0 && picks[k] == null && picked.has(r)) map[k] = -1; });
    return { map, misses: map.map((r, k) => (r < 0 && picks[k] == null ? k : -1)).filter((k) => k >= 0) };
}

const sameTitle = (a, b) => T(a).toLowerCase() === T(b).toLowerCase();

/**
 * What loading this file would do in one period. items: gb/items list; hand: Map itemId -> gb/s_ doc.
 * Returns one plan line per file column: { col, item (an existing typed column with the same title, or null),
 *   linked (an Assignments / Class Data column with the same title, or null), changes: [{ key, p, x }], add: number of new scores,
 *   change: number of scores that differ, status: "new" | "upd" | "same" }
 */
export function planImport(file, map, roster, per, items, hand) {
    return file.cols.map((col) => {
        const typed = items.filter((it) => (it.src || {}).k === "hand" && sameTitle(it.title, col.title));
        const item = typed.find((it) => (it.periods || []).includes(per) && (!col.date || it.date === col.date)) || typed.find((it) => !col.date || it.date === col.date) || null;
        const linked = item ? null : items.find((it) => (it.src || {}).k !== "hand" && sameTitle(it.title, col.title) && (it.periods || []).includes(per)) || null;
        const sc = (item && (hand.get(item.id) || {}).sc) || {};
        const changes = []; let add = 0, change = 0;
        col.cells.forEach((cell, k) => {
            const r = map[k]; if (r < 0 || r == null) return;
            if (cell.p == null && !cell.x) return;   // blank in the file never erases a score
            const key = per + "|" + roster[r], cur = sc[key] || {};
            const curP = cur.p == null || cur.p === "" ? null : +cur.p, curX = cur.x || "";
            if (curP === cell.p && curX === cell.x) return;
            if (curP == null && !curX) add++; else change++;
            changes.push({ key, p: cell.p, x: cell.x });
        });
        const status = !item ? "new" : changes.length ? "upd" : "same";
        return { col, item, linked, changes, add, change, status };
    });
}

/**
 * Apply the chosen plan lines. choices: [{ use, cat, pts, title?, date? }] lining up with plan. makeItem: gradeCore.makeItem. newId: () => id.
 * Returns { items: the new full list, docs: Map itemId -> new gb/s_ doc, made: count of new columns, updated: count of changed columns }.
 * A teacher's note on a score is kept. Points possible changed on an existing column changes that column.
 */
export function applyImport(plan, choices, per, items, hand, makeItem, newId, today) {
    const list = items.slice(), docs = new Map(); let made = 0, updated = 0;
    plan.forEach((line, k) => {
        const ch = choices[k] || {}; if (!ch.use) return;
        let it = line.item;
        if (!it) {
            it = makeItem({ title: ch.title || line.col.title, date: ch.date || line.col.date || today, cat: ch.cat, pts: ch.pts || line.col.pts, periods: [per], src: { k: "hand" } }, newId());
            list.push(it); made++;
        } else {
            const i = list.findIndex((x) => x.id === it.id), next = Object.assign({}, it);
            if (!(next.periods || []).includes(per)) next.periods = (next.periods || []).concat(per);
            if (ch.cat) next.cat = ch.cat; if (ch.pts > 0) next.pts = +ch.pts;
            list[i] = next; it = next; if (line.changes.length) updated++;
        }
        const sc = Object.assign({}, ((hand.get(it.id) || {}).sc) || {});
        line.changes.forEach((c) => { const cur = sc[c.key] || {}; sc[c.key] = Object.assign({}, cur, { p: c.p, x: c.x }); if (!sc[c.key].n) delete sc[c.key].n; });
        docs.set(it.id, { sc });
    });
    return { items: list, docs, made, updated };
}
