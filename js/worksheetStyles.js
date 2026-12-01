/* ==========================================
   Anchor Board — Worksheet Styles (Dec 1, Eddie: "a bank of different style worksheets for sub days ... like a math maze ...
   I just use my question bank to automatically fill it and then things like standards and grade fill in"; "go with phase 1").

   Phase 1: four self-checking styles, each a one-page student sheet and a key, filled from the standards Question Bank:
     maze    Math Maze: boxes from Start to Finish; each answer points to the next box, wrong answers lead to dead ends
     riddle  Secret Message: each answer gives a letter; the letters spell the punchline to a math riddle
     pixel   Mystery Picture: answers tell which color each square gets; the right answers draw a picture
     bank    Practice + Answer Bank: practice problems with a scrambled answer box (with a few extra answers)
   Wrong answers come from the problem's own multiple-choice options, then from other bank answers on the same standards.
   Every answer is the bank's key; nothing here writes a problem or an answer. Picks are seeded, so the same seed builds
   the same sheet (New version = the next seed). Plain data in (items, codes, labels), page elements out.
========================================== */
import { paperRich as rich } from "./weekSheets.js?v=66";
import { RIDDLES } from "../data/wsRiddles.js?v=1";

export const STYLES = [
    { id: "maze", name: "Math Maze", blurb: "Find the path from Start to Finish. Each answer points to the next box; wrong answers lead to dead ends.", sub: true },
    { id: "riddle", name: "Secret Message", blurb: "Each answer gives a letter. The letters spell the answer to a math riddle.", sub: true },
    { id: "pixel", name: "Mystery Picture", blurb: "Answers tell which color each square gets. Get them right and a picture appears.", sub: true },
    { id: "bank", name: "Practice + Answer Bank", blurb: "Practice problems with a scrambled answer box, a few extra answers mixed in.", sub: true },
];

const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
const R = (tag, cls, text) => { const e = el(tag, cls); e.appendChild(rich(text)); return e; };

/* ---------- picking ---------- */
export function rng(seed) { let a = (seed >>> 0) || 1; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const shuffle = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** One answer's plain form, so "−3", "-3" and " −3 " count as the same answer. */
export const norm = (a) => String(a == null ? "" : a).replace(/[−–]/g, "-").replace(/\s+/g, "").replace(/\.$/, "").toLowerCase();
const plainLen = (s) => String(s).replace(/[{}^§$]/g, "").length;
/** Fits a style: no picture, short enough question and answer. */
const NEEDS_CHOICES = /\b(which of the following|the following|shown below|listed below|select all|choose (the|all|one)|which (one|graph|table|statement|expression|equation) (is|shows|could|best))\b/i;   // only makes sense with its choices on the page
export function fits(x, { q = 110, a = 16 } = {}) { return x && x.q && x.a != null && !/\[\[/.test(x.q) && !NEEDS_CHOICES.test(x.q) && plainLen(x.q) <= q && plainLen(x.a) <= a && !/\n/.test(x.q); }
/** Order a pool: levels in the asked order first (shuffled inside a level), so sub-day sheets lead with on-ramp and on-level. */
function byLevel(pool, levels, r) { const out = []; levels.forEach((l) => out.push(...shuffle(pool.filter((x) => (x.lvl || 2) === l), r))); return out; }
/** Up to n items with answers different from each other and from `avoid` (a Set of plain answers). */
function distinct(list, n, avoid) {
    const seen = new Set(avoid || []), out = [];
    for (const x of list) { const k = norm(x.a); if (!k || seen.has(k)) continue; seen.add(k); out.push(x); if (out.length >= n) break; }
    return out;
}
/** Tempting wrong answers for an item: its own choices first, then other answers from the pool. */
function wrongsFor(x, pool, r) {
    const right = norm(x.a), own = (x.choices || []).filter((c) => norm(c) && norm(c) !== right);
    const more = shuffle(pool.filter((y) => y !== x && y.std === x.std).map((y) => y.a), r);
    return own.concat(more).filter((v, i, a) => norm(v) !== right && a.findIndex((w) => norm(w) === norm(v)) === i);
}
const LEVELS = { sub: [1, 2], mixed: [2, 1, 3], stretch: [2, 3, 1] };

/* ---------- the page around every style ---------- */
function header(sheet, o, title, directions) {
    sheet.appendChild(el("h1", "sh-title", title));
    const sub = [o.clsLabel, o.codes && o.codes.length ? "Standards " + o.codes.join(", ") : "", o.week || ""].filter(Boolean).join(" · ");
    sheet.appendChild(el("p", "sh-sub", sub));
    if (!o.key) { const p = el("p", "sh-name"); [["Name:", "w24"], ["Date:", "w14"], ["Class/Period:", "w8"]].forEach(([t, w]) => { p.appendChild(el("b", null, t + " ")); p.appendChild(el("span", "rule " + w)); }); sheet.appendChild(p); }
    if (o.ican && o.ican.length) { const p = el("p", "ws-ican"); p.appendChild(el("b", null, "I can: ")); p.appendChild(rich(o.ican.slice(0, 2).map((t) => t.replace(/^I can\s*/i, "")).join(" · "))); sheet.appendChild(p); }
    if (directions) sheet.appendChild(R("p", "sh-dir", o.key ? "TEACHER KEY. " + directions : directions));
}
const sheetOf = (style, key) => el("section", "sheet ws ws-" + style + (key ? " key" : ""));
const notEnough = (need, have, what) => ({ error: "Only " + have + " problem" + (have === 1 ? "" : "s") + " on these standards fit " + what + " (it needs " + need + "). Add another standard, or try Practice + Answer Bank." });

/* ---------- Math Maze ---------- */
const MAZE = { rows: 5, cols: 4, min: 9, max: 12 };
function mazePath(rows, cols, min, max, r) {
    const id = (y, x) => y * cols + x, goal = id(rows - 1, cols - 1);
    for (let tries = 0; tries < 4000; tries++) {
        const path = [0], used = new Set([0]);
        while (path.length <= max) {
            const cur = path[path.length - 1]; if (cur === goal) break;
            const y = Math.floor(cur / cols), x = cur % cols;
            const next = shuffle([[y + 1, x], [y, x + 1], [y - 1, x], [y, x - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < rows && b < cols && !used.has(id(a, b))), r)
                .filter(([a, b]) => { const k = id(a, b), ny = [[a + 1, b], [a, b + 1], [a - 1, b], [a, b - 1]].filter(([c, d]) => c >= 0 && d >= 0 && c < rows && d < cols).map(([c, d]) => id(c, d)); return ny.filter((m) => used.has(m)).length === 1 || k === goal; });   // never touch an earlier box sideways (one clear route)
            if (!next.length) break;
            const [a, b] = next[0]; path.push(id(a, b)); used.add(id(a, b));
        }
        if (path[path.length - 1] === goal && path.length - 1 >= min && path.length - 1 <= max) return path;
    }
    return null;
}
export function buildMaze(items, o) {
    const r = rng(o.seed), lv = LEVELS[o.levels] || LEVELS.sub;
    const fit = items.filter((x) => fits(x, { q: 100, a: 14 }));
    const path = mazePath(MAZE.rows, MAZE.cols, MAZE.min, MAZE.max, r); if (!path) return { error: "Could not lay out a maze. Try New version." };
    const k = path.length - 1, cells = MAZE.rows * MAZE.cols;
    const onPath = distinct(byLevel(fit, lv, r), k);
    if (onPath.length < k) return notEnough(k, onPath.length, "a maze");
    const used = new Set(onPath.map((x) => norm(x.a)));
    // labels: Start, then each box shows the answer to the box before it
    const label = new Array(cells).fill(null), prob = new Array(cells).fill(null), step = new Array(cells).fill(0);
    path.forEach((c, i) => { label[c] = i === 0 ? "START" : onPath[i - 1].a; prob[c] = i < k ? onPath[i] : null; step[c] = i + 1; });
    const nb = (c) => { const y = Math.floor(c / MAZE.cols), x = c % MAZE.cols; return [[y + 1, x], [y, x + 1], [y - 1, x], [y, x - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < MAZE.rows && b < MAZE.cols).map(([a, b]) => a * MAZE.cols + b); };
    const taken = new Set(used);   // every label on the board, so no wrong box ever shows a right answer
    const off = [...Array(cells).keys()].filter((c) => label[c] === null);
    for (const c of off) {   // a wrong box next to a path box shows one of that box's tempting wrong answers
        const near = nb(c).filter((m) => prob[m]).map((m) => prob[m]);
        const pool = near.flatMap((x) => wrongsFor(x, fit.concat(items), r)).concat(shuffle(items.map((x) => x.a), r));
        const pick = pool.find((v) => !taken.has(norm(v)) && plainLen(v) <= 14);
        if (pick == null) return { error: "Not enough different answers for the wrong boxes. Add another standard." };
        label[c] = pick; taken.add(norm(pick));
    }
    // dead-end boxes get a problem too, whose answer is on no box at all (so it never opens a false path)
    const decoys = distinct(byLevel(items.filter((x) => fits(x, { q: 100, a: 40 }) && !onPath.includes(x)), lv, r), off.length, taken);
    if (decoys.length < off.length) return notEnough(k + off.length, k + decoys.length, "a maze");
    off.forEach((c, i) => { prob[c] = decoys[i]; });
    const make = (key) => {
        const sh = sheetOf("maze", key);
        header(sh, Object.assign({}, o, { key }), "Math Maze" + (o.topic ? ": " + o.topic : ""), "Start at START. Solve the problem in the box. Find a box touching it (up, down, left or right) whose top shows your answer, and go there. Keep going until you reach FINISH. Show your work on the back.");
        const t = el("table", "ws-maze");
        for (let y = 0; y < MAZE.rows; y++) {
            const tr = el("tr");
            for (let x = 0; x < MAZE.cols; x++) {
                const c = y * MAZE.cols + x, td = el("td", (key && step[c] ? "on" : "") + (c === path[0] ? " start" : "") + (c === path[k] ? " finish" : ""));
                const top = el("div", "ws-mlab"); top.appendChild(c === path[0] ? document.createTextNode("START") : rich(label[c])); td.appendChild(top);
                if (key && step[c]) td.appendChild(el("span", "ws-mstep", String(step[c])));
                if (c === path[k]) td.appendChild(el("div", "ws-mfin", "FINISH"));
                else if (prob[c]) { const q = el("div", "ws-mq"); q.appendChild(rich(prob[c].q)); td.appendChild(q); if (key && step[c]) { const a = el("div", "ws-mans"); a.appendChild(document.createTextNode("→ ")); a.appendChild(rich(prob[c].a)); td.appendChild(a); } }
                tr.appendChild(td);
            }
            t.appendChild(tr);
        }
        sh.appendChild(t);
        if (key) sh.appendChild(el("p", "ws-note", "The path takes " + k + " problems. Shaded boxes, in the order numbered, are the way through; a student on a white box took a wrong answer."));
        return sh;
    };
    return { sheet: make(false), key: make(true), count: k, used: onPath.concat(decoys), data: { rows: MAZE.rows, cols: MAZE.cols, path, label, prob, k } };
}

/* ---------- Secret Message ---------- */
export function buildRiddle(items, o) {
    const r = rng(o.seed), lv = LEVELS[o.levels] || LEVELS.sub;
    const pool = distinct(byLevel(items.filter((x) => fits(x, { q: 150, a: 14 })), lv, r), 40);
    const letters = (s) => [...new Set(s.replace(/[^A-Z]/g, "").split(""))];
    const ok = RIDDLES.filter((x) => { const n = letters(x.a).length; return n >= 6 && n <= Math.min(12, pool.length); });
    if (!ok.length) return notEnough(6, pool.length, "a Secret Message");
    const rd = ok[Math.floor(r() * ok.length)], L = shuffle(letters(rd.a), r), probs = pool.slice(0, L.length);
    const code = probs.map((p, i) => ({ v: p.a, l: L[i], n: i + 1 }));
    const used = new Set(code.map((c) => norm(c.v))), spare = "BCDFGHJKLMNPQRSTVWXYZ".split("").filter((x) => !L.includes(x));
    const extra = []; for (const p of probs) for (const w of wrongsFor(p, items, r)) { if (extra.length >= 5) break; if (!used.has(norm(w)) && plainLen(w) <= 14) { used.add(norm(w)); extra.push({ v: w, l: spare[extra.length % spare.length] }); } }
    const box = shuffle(code.concat(extra), r);
    const num = {}; code.forEach((c) => { num[c.l] = c.n; });
    const make = (key) => {
        const sh = sheetOf("riddle", key);
        header(sh, Object.assign({}, o, { key }), "Secret Message" + (o.topic ? ": " + o.topic : ""), "Solve each problem. Find your answer in the code box and write its letter on the line. Then write that letter in every blank below with the same problem number. A wrong answer gives a wrong letter.");
        sh.appendChild(el("p", "ws-riddle", rd.q));
        const msg = el("div", "ws-msg");
        rd.a.split(" ").forEach((w) => { const word = el("span", "ws-word"); [...w].forEach((ch) => { const c = el("span", "ws-ch"); c.appendChild(el("b", null, key ? ch : "")); c.appendChild(el("small", null, num[ch] ? String(num[ch]) : "")); word.appendChild(c); }); msg.appendChild(word); });
        sh.appendChild(msg);
        const grid = el("ol", "ws-probs");
        probs.forEach((p, i) => { const li = el("li"); li.appendChild(rich(p.q)); const a = el("div", "ws-pa"); a.appendChild(el("span", null, "Answer: ")); if (key) a.appendChild(rich(p.a)); else a.appendChild(el("span", "rule w8")); a.appendChild(el("span", "ws-gap", "Letter: ")); a.appendChild(key ? el("b", null, L[i]) : el("span", "rule w3")); li.appendChild(a); grid.appendChild(li); });
        sh.appendChild(grid);
        const cb = el("div", "ws-code"); cb.appendChild(el("b", null, "Code box"));
        const row = el("div", "ws-codes"); box.forEach((c) => { const x = el("span", "ws-cc" + (key && c.n ? " on" : "")); x.appendChild(rich(c.v)); x.appendChild(el("i", null, " = " + c.l)); row.appendChild(x); }); cb.appendChild(row); sh.appendChild(cb);
        if (key) sh.appendChild(el("p", "ws-note", "Punchline: " + rd.a + ". The code box also holds " + extra.length + " wrong answers with letters that are not in the punchline."));
        return sh;
    };
    return { sheet: make(false), key: make(true), count: probs.length, used: probs, data: { riddle: rd, code, extra, probs, letters: L } };
}

/* ---------- Mystery Picture ---------- */
export const PICTURES = [
    { name: "Anchor", colors: [["Yellow", "#F2B33D"], ["Dark blue", "#1F3864"]], grid: ["....11....", "...1..1...", "....11....", "..222222..", "....22....", "....22....", "2...22...2", "22..22..22", ".22.22.22.", "..222222.."] },
    { name: "Star", colors: [["Yellow", "#F2B33D"], ["Orange", "#E8772E"]], grid: ["....11....", "....11....", "...1221...", "1111221111", ".11122111.", "..111111..", "..111111..", ".111..111.", ".11....11.", "11......11"] },
    { name: "Heart", colors: [["Red", "#D93A3A"], ["Pink", "#F7A6B8"]], grid: [".11....11.", "1111..1111", "1221111111", "1211111111", "1111111111", ".11111111.", "..111111..", "...1111...", "....11....", ".........."] },
    { name: "Pi", colors: [["Green", "#2E9E5B"], ["Dark blue", "#1F3864"]], grid: ["..........", "2222222222", "2222222222", "..11...11.", "..11...11.", "..11...11.", "..11...11.", ".11....11.", ".11....111", "11......1."] },
    { name: "Soccer ball", colors: [["Black", "#222222"], ["Gray", "#9AA3AE"]], grid: ["...2222...", ".22.11.22.", ".2.1111.2.", "2..1111..2", "211.11.112", "2111..1112", "21.2222.12", ".2..11..2.", ".22.11.22.", "...2222..."] },
];
export function buildPixel(items, o) {
    const r = rng(o.seed), lv = LEVELS[o.levels] || LEVELS.sub;
    const pic = PICTURES[Math.floor(r() * PICTURES.length)];
    const sizes = pic.colors.map((_, ci) => pic.grid.join("").split(String(ci + 1)).length - 1);
    const counts = sizes.map((n) => Math.min(4, n)), need = counts.reduce((a, b) => a + b, 0);   // a color never gets more answers than it has squares
    const readable = (v) => /[0-9a-z]/i.test(String(v));   // "<" and "≥" look too alike on a coloring grid
    const probs = distinct(byLevel(items.filter((x) => fits(x, { q: 130, a: 6 }) && readable(x.a)), lv, r), need);
    if (probs.length < need) return notEnough(need, probs.length, "a Mystery Picture (answers must be short)");
    const used = new Set(probs.map((p) => norm(p.a)));
    const wrong = []; for (const p of probs) for (const w of wrongsFor(p, items, r)) { if (wrong.length >= 8) break; if (!used.has(norm(w)) && plainLen(w) <= 6 && readable(w)) { used.add(norm(w)); wrong.push(w); } }
    for (const x of shuffle(items, r)) { if (wrong.length >= 6) break; if (!used.has(norm(x.a)) && plainLen(x.a) <= 6 && readable(x.a)) { used.add(norm(x.a)); wrong.push(x.a); } }
    if (wrong.length < 3) return { error: "Not enough different short answers for the blank squares. Add another standard." };
    const starts = counts.map((_, ci) => counts.slice(0, ci).reduce((a, b) => a + b, 0));
    const byColor = pic.colors.map((_, ci) => probs.slice(starts[ci], starts[ci] + counts[ci]));
    // every answer shows up in its color's squares (dealt round-robin, then shuffled), and every wrong answer in the white ones
    const cellsLabel = pic.grid.map((row) => [...row].map(() => ""));
    const deal = (cells, vals) => { const order = shuffle(cells, r); order.forEach(([y, x], i) => { cellsLabel[y][x] = vals[i % vals.length]; }); };
    const where = (ch) => pic.grid.flatMap((row, y) => [...row].map((c, x) => (c === ch ? [y, x] : null)).filter(Boolean));
    pic.colors.forEach((_, ci) => deal(where(String(ci + 1)), shuffle(byColor[ci].map((p) => p.a), r)));
    deal(where("."), shuffle(wrong, r));
    const order = shuffle(byColor.flatMap((list, ci) => list.map((p) => ({ p, color: pic.colors[ci] }))), r);
    const make = (key) => {
        const sh = sheetOf("pixel", key);
        header(sh, Object.assign({}, o, { key }), "Mystery Picture" + (o.topic ? ": " + o.topic : ""), "Solve each problem. Color every square in the grid that shows your answer with that problem's color. Leave squares with other answers white. When you finish, a picture appears.");
        const wrap = el("div", "ws-pixwrap");
        const list = el("ol", "ws-probs ws-pixprobs");
        order.forEach(({ p, color }) => { const li = el("li"); li.appendChild(rich(p.q)); const a = el("div", "ws-pa"); a.appendChild(el("span", null, "Answer: ")); if (key) a.appendChild(rich(p.a)); else a.appendChild(el("span", "rule w8")); const sw = el("span", "ws-sw"); sw.appendChild(el("i", null, "")); sw.lastChild.style.background = color[1]; sw.appendChild(document.createTextNode(" " + color[0])); a.appendChild(sw); li.appendChild(a); list.appendChild(li); });
        const t = el("table", "ws-pix");
        pic.grid.forEach((row, y) => { const tr = el("tr"); [...row].forEach((ch, x) => { const td = el("td"); td.appendChild(rich(cellsLabel[y][x])); if (key && ch !== ".") { td.style.background = pic.colors[+ch - 1][1]; td.classList.add("on"); } tr.appendChild(td); }); t.appendChild(tr); });
        wrap.append(list, t); sh.appendChild(wrap);
        if (key) sh.appendChild(el("p", "ws-note", "The picture: " + pic.name + ". White squares hold wrong answers (" + wrong.length + " of them), so a colored white square shows a mistake."));
        return sh;
    };
    return { sheet: make(false), key: make(true), count: probs.length, used: probs, picture: pic.name, data: { pic, cellsLabel, byColor, wrong } };
}

/* ---------- Practice + Answer Bank ---------- */
export function buildBank(items, o) {
    const r = rng(o.seed), lv = LEVELS[o.levels] || LEVELS.sub, n = 12;
    const probs = distinct(byLevel(items.filter((x) => fits(x, { q: 170, a: 22 })), lv, r), n);
    if (probs.length < 8) return notEnough(8, probs.length, "Practice + Answer Bank");
    const used = new Set(probs.map((p) => norm(p.a))), extra = [];
    for (const p of shuffle(probs, r)) for (const w of wrongsFor(p, items, r)) { if (extra.length >= 4) break; if (!used.has(norm(w)) && plainLen(w) <= 22) { used.add(norm(w)); extra.push(w); } }
    const box = shuffle(probs.map((p) => p.a).concat(extra), r);
    const make = (key) => {
        const sh = sheetOf("bank", key);
        header(sh, Object.assign({}, o, { key }), "Practice" + (o.topic ? ": " + o.topic : ""), "Solve each problem and show your work. Every answer is in the answer bank, and the bank has " + extra.length + " extra answers that are not used. Cross each answer off when you use it.");
        const ab = el("div", "ws-code"); ab.appendChild(el("b", null, "Answer bank"));
        const row = el("div", "ws-codes"); box.forEach((v) => { const x = el("span", "ws-cc" + (key && probs.some((p) => norm(p.a) === norm(v)) ? " on" : "")); x.appendChild(rich(v)); row.appendChild(x); }); ab.appendChild(row); sh.appendChild(ab);
        const grid = el("ol", "ws-probs ws-bank");
        probs.forEach((p) => { const li = el("li"); li.appendChild(rich(p.q)); const a = el("div", "ws-pa"); a.appendChild(el("span", null, "Answer: ")); if (key) a.appendChild(rich(p.a)); else a.appendChild(el("span", "rule w8")); li.appendChild(a); grid.appendChild(li); });
        sh.appendChild(grid);
        return sh;
    };
    return { sheet: make(false), key: make(true), count: probs.length, used: probs, data: { box, probs, extra } };
}

/** Build a style. items: bank problems for the chosen standards. o: { seed, levels, clsLabel, codes, ican, topic, week }. */
export function buildStyle(style, items, o) {
    const f = { maze: buildMaze, riddle: buildRiddle, pixel: buildPixel, bank: buildBank }[style];
    if (!f) return { error: "Unknown style." };
    try { return f(items || [], o || {}); } catch (e) { return { error: "Could not build this sheet (" + e.message + ")." }; }
}
