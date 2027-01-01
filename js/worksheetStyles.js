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
import { paperRich as rich } from "./weekSheets.js?v=70";
import { RIDDLES } from "../data/wsRiddles.js?v=1";
import { stripFigures } from "./figures.js?v=5";   // Phase 7B: a picture's point lists hold "]]", so only the real parser finds its end

export const STYLES = [
    { id: "maze", name: "Math Maze", blurb: "Find the path from Start to Finish. Each answer points to the next box; wrong answers lead to dead ends.", sub: true },
    { id: "riddle", name: "Secret Message", blurb: "Each answer gives a letter. The letters spell the answer to a math riddle.", sub: true },
    { id: "pixel", name: "Mystery Picture", blurb: "Answers tell which color each square gets. Get them right and a picture appears.", sub: true },
    { id: "bank", name: "Practice + Answer Bank", blurb: "Practice problems with a scrambled answer box, a few extra answers mixed in.", sub: true },
    { id: "quest", name: "Anchor Quest", blurb: "A choose-your-path adventure. Right answers move the story on; a wrong one lands on a Detour with a hint, then back to try again.", sub: true, phase: 2 },
    { id: "chart", name: "Chart the Course", blurb: "Connect the answers in order on a sea chart and the line draws a picture. Wrong answers are dots off the drawing.", sub: true, phase: 2 },
    { id: "vault", name: "Vault Code", blurb: "Each right answer gives one digit of the vault code. Type the code on the board and the vault opens.", sub: true, phase: 2 },
    { id: "truths", name: "Two Truths and a Lie", blurb: "Each round shows three worked answers. Two are right and one has a real mistake. Find the lie and fix it.", sub: true, phase: 3 },
    { id: "shootout", name: "Penalty Shootout", blurb: "Partners face each other across the desk. Each takes 5 shots; the keeper checks with the answers on their half.", sub: true, phase: 3 },
    { id: "mast", name: "Climb the Mast", blurb: "Each row has an on-ramp, on-level and stretch problem worth 1, 2 or 3 points. Pick your climb and reach 10.", sub: true, phase: 3 },
    { id: "spiral", name: "Spiral Tide", blurb: "Spiral review: standards you taught earlier in the year mixed with this week's, each problem tagged with its standard.", sub: true, phase: 3, spiral: true },
    { id: "gallery", name: "Graph Gallery", blurb: "Picture problems from your bank: graphs, tables and mapping diagrams, each with its answer choices to circle.", sub: true, phase: 3 },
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
const notEnough = (need, have, what, why) => ({ error: "Only " + have + " problem" + (have === 1 ? "" : "s") + " on these standards fit " + what + " (it needs " + need + (why ? " " + why : "") + "). Add another standard, or try Practice + Answer Bank." });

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
    if (probs.length < need) return notEnough(need, probs.length, "a Mystery Picture", "with short answers");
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
    return { sheet: make(false), key: make(true), count: probs.length, used: order.map((w) => w.p), picture: pic.name, data: { pic, cellsLabel, byColor, wrong } };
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

/* ---------- Phase 2 (Dec 1, Eddie: "lets continue to get creative with worksheet ideas that will be original to anchor board";
   "go with your phase 2"): Anchor Quest, Chart the Course, Vault Code, and the Lifeline and catch-up QR add-ons. ---------- */
const LETTERS = ["A", "B", "C", "D", "E"];
/** A multiple-choice item's choices as [label, text]; bank items whose options are written in the question have choices "A".."D". */
function mcOf(x) {
    const ch = (x.choices || []).filter((c) => c != null && String(c).trim() !== "");
    if (ch.length < 3 || !ch.some((c) => norm(c) === norm(x.a))) return null;
    const lettersOnly = ch.every((c, i) => String(c).trim() === LETTERS[i]);
    return { lettersOnly, list: ch.map((c, i) => [LETTERS[i], String(c)]), right: ch.findIndex((c) => norm(c) === norm(x.a)) };
}
const mcFits = (x, q) => { const m = x && x.q ? mcOf(x) : null; return !!m && (fits(x, { q, a: 30 }) || (m.lettersOnly && !/\[\[/.test(x.q) && plainLen(x.q) <= q)); };   // multiple choice only

/* Anchor Quest: stations in a story; each choice says which box to go to. */
const QUESTS = [
    { title: "The Lost Anchor", lines: ["Your ship's anchor slipped loose in the night. Solve the first clue to start the search.", "You spot the anchor chain in the shallow water.", "A friendly dolphin points you toward the reef.", "The tide is rising. Keep moving!", "Your map shows a sunken rowboat ahead.", "You can see something shining on the sand below.", "One more clue and the anchor is yours."], end: "You found the anchor! Your ship is ready to sail again." },
    { title: "Race to the Lighthouse", lines: ["A storm is coming and the lighthouse is dark. Solve the first clue to set sail.", "The wind picks up. Hold the wheel steady.", "You pass the rocky point safely.", "Thunder rolls in the distance. Faster!", "You can see the lighthouse on the cliff.", "You climb the winding stairs.", "One more clue to light the lamp."], end: "The lighthouse shines! Every ship makes it home safely." },
    { title: "Treasure of Anchor Cove", lines: ["An old map shows treasure buried in Anchor Cove. Solve the first clue to begin.", "You row past three palm trees.", "You follow the footprints in the sand.", "A parrot squawks the next direction.", "You find the big X carved in a rock.", "You dig until your shovel hits wood.", "One more clue opens the chest."], end: "The chest creaks open. The treasure is yours!" },
];
export function buildQuest(items, o) {
    const r = rng(o.seed), lv = LEVELS[o.levels] || LEVELS.sub, S = 6;
    const pool = byLevel(items.filter((x) => mcFits(x, 120) && (x.steps || []).length && mcOf(x).list.every(([, t]) => plainLen(t) <= 30)), lv, r);
    const st = distinct(pool, S); if (st.length < S) return notEnough(S, st.length, "an Anchor Quest", "multiple-choice problems with hints");
    const story = QUESTS[Math.floor(r() * QUESTS.length)];
    const nums = shuffle([...Array(2 * S + 1).keys()].map((i) => i + 1), r);   // stations, detours and the finish get mixed-up box numbers
    const sBox = st.map((_, i) => nums[i]), dBox = st.map((_, i) => nums[S + i]), fin = nums[2 * S];
    const boxes = [];
    st.forEach((x, i) => {
        const m = mcOf(x), next = i + 1 < S ? sBox[i + 1] : fin;
        boxes.push({ n: sBox[i], kind: "station", i, x, line: story.lines[i] || "", routes: m.list.map(([L, t], j) => ({ L, t: m.lettersOnly ? "" : t, go: j === m.right ? next : dBox[i], right: j === m.right })) });
        boxes.push({ n: dBox[i], kind: "detour", i, hint: x.steps[0], back: sBox[i] });
    });
    boxes.push({ n: fin, kind: "finish", line: story.end });
    boxes.sort((a, b) => a.n - b.n);
    const make = (key) => {
        const sh = sheetOf("quest", key);
        header(sh, Object.assign({}, o, { key }), "Anchor Quest: " + story.title, "Begin at Box " + sBox[0] + ". Solve the problem and follow your answer to the box it names. A Detour means try again. Write your route as you go.");
        if (!key) { const rt = el("p", "ws-route"); rt.appendChild(el("b", null, "My route: ")); rt.appendChild(document.createTextNode("Box " + sBox[0])); for (let i = 0; i < S; i++) { rt.appendChild(document.createTextNode(" → ")); rt.appendChild(el("span", "rule w3")); } sh.appendChild(rt); }
        const g = el("div", "ws-quest");
        boxes.forEach((b) => {
            const c = el("div", "ws-qbox " + b.kind + (key && b.kind !== "detour" ? " on" : "")); c.appendChild(el("span", "ws-qn", "Box " + b.n));
            if (b.kind === "station") {
                if (b.line) c.appendChild(el("p", "ws-qline", b.line));
                c.appendChild(R("p", "ws-qq", b.x.q));
                const ul = el("ul", "ws-qch");
                b.routes.forEach((rt) => { const li = el("li", key && rt.right ? "right" : ""); li.appendChild(el("b", null, rt.L + ". ")); if (rt.t) li.appendChild(rich(rt.t)); li.appendChild(el("span", "ws-go", " → Box " + rt.go)); ul.appendChild(li); });
                c.appendChild(ul);
                if (key) c.appendChild(el("p", "ws-mans", "Step " + (b.i + 1) + " of " + S + ". Answer: " + b.x.a));
            } else if (b.kind === "detour") {
                c.appendChild(el("p", "ws-qdet", "Detour!"));
                c.appendChild(R("p", "ws-qhint", "Hint: " + b.hint));
                c.appendChild(el("p", "ws-qback", "Go back to Box " + b.back + " and try again."));
            } else { c.appendChild(el("p", "ws-qdet fin", "Finish")); c.appendChild(el("p", "ws-qline", b.line)); }
            g.appendChild(c);
        });
        sh.appendChild(g);
        if (key) sh.appendChild(el("p", "ws-note", "Route: " + sBox.map((n) => "Box " + n).join(" → ") + " → Box " + fin + " (Finish). Every wrong choice goes to that problem's Detour box, which gives the bank's first hint and sends the student back."));
        return sh;
    };
    return { sheet: make(false), key: make(true), count: S, used: st, data: { boxes, sBox, dBox, fin } };
}

/* Chart the Course: answers as dots; joined in problem order they draw a shape. Points on a 100 x 100 chart. */
export const SHAPES = [
    { name: "Anchor", pts: [[40, 12], [60, 12], [58, 64], [72, 56], [80, 42], [90, 60], [72, 80], [50, 92], [28, 80], [10, 60], [20, 42], [28, 56], [42, 64]] },
    { name: "Sailboat", pts: [[50, 8], [64, 34], [78, 60], [88, 60], [76, 80], [24, 80], [12, 60], [30, 60], [50, 60]] },
    { name: "Lighthouse", pts: [[46, 8], [54, 8], [58, 20], [60, 50], [62, 80], [70, 90], [30, 90], [38, 80], [40, 50], [42, 20]] },
    { name: "Star", pts: [...Array(10).keys()].map((i) => { const a = -Math.PI / 2 + i * Math.PI / 5, R0 = i % 2 ? 17 : 40; return [Math.round(50 + R0 * Math.cos(a)), Math.round(54 + R0 * Math.sin(a))]; }) },
    { name: "Heart", pts: [[50, 30], [62, 16], [78, 16], [88, 30], [84, 50], [50, 86], [16, 50], [12, 30], [22, 16], [38, 16]] },
];
/** Math markup as plain text for a chart label: {3/4} -> 3/4, x^{2} -> x², § -> $. */
export function plainMath(t) {
    const sup = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻", "−": "⁻" };
    return String(t).replace(/\$/g, "").replace(/§/g, "$").replace(/\^\{([^}]*)\}|\^([−-]?\w+)/g, (m, a, b) => [...(a != null ? a : b)].map((c) => sup[c] || c).join("")).replace(/\{([^{}/]*)\/([^{}]*)\}/g, "$1/$2");
}
function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
export function buildChart(items, o) {
    const r = rng(o.seed), lv = LEVELS[o.levels] || LEVELS.sub;
    const pool = distinct(byLevel(items.filter((x) => fits(x, { q: 120, a: 10 })), lv, r), 20);
    const ok = SHAPES.filter((s) => s.pts.length <= pool.length);
    if (!ok.length) return notEnough(SHAPES.reduce((m, s) => Math.min(m, s.pts.length), 99), pool.length, "Chart the Course", "with answers up to 10 characters");
    const shape = ok[Math.floor(r() * ok.length)], n = shape.pts.length, probs = pool.slice(0, n);
    const used = new Set(probs.map((x) => norm(x.a))), decoy = [];
    for (const x of probs) for (const w of wrongsFor(x, items, r)) { if (decoy.length >= 6) break; if (!used.has(norm(w)) && plainLen(w) <= 10) { used.add(norm(w)); decoy.push(w); } }
    const spots = [];
    for (let t = 0; t < 900 && spots.length < decoy.length; t++) {   // decoy dots away from the drawing and from every other dot
        const p = [8 + r() * 84, 8 + r() * 84];
        const far = shape.pts.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 11) && spots.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 11)
            && shape.pts.every((q, i) => segDist(p, q, shape.pts[(i + 1) % n]) > 7);
        if (far) spots.push(p);
    }
    // labels: try right, left, above, below each dot; keep the first spot that hits no other dot, label or (on the key) line
    const allPts = shape.pts.concat(spots), lab = [], boxes = [];
    const vals = shape.pts.map((_, i) => probs[i].a).concat(spots.map((_, j) => decoy[j]));
    const hit = (b) => b.x < 1 || b.y < 1 || b.x + b.w > 99 || b.y + b.h > 99 || allPts.some((q) => q[0] > b.x - 1.6 && q[0] < b.x + b.w + 1.6 && q[1] > b.y - 1.6 && q[1] < b.y + b.h + 1.6) || boxes.some((o2) => b.x < o2.x + o2.w && b.x + b.w > o2.x && b.y < o2.y + o2.h && b.y + b.h > o2.y)
        || shape.pts.some((q, i) => { const e = shape.pts[(i + 1) % n], c = [b.x + b.w / 2, b.y + b.h / 2]; return segDist(c, q, e) < Math.min(b.w, b.h) / 2; });
    allPts.forEach((p, k) => {
        const w = plainMath(vals[k]).length * 1.75 + (k < n ? 4 : 0.6), h = 4;
        const tries = [[p[0] + 2.4, p[1] - 2.6, "start"], [p[0] - 2.4 - w, p[1] - 2.6, "end"], [p[0] - w / 2, p[1] - 7, "middle"], [p[0] - w / 2, p[1] + 2.4, "middle"], [p[0] + 2.4, p[1] + 1, "start"], [p[0] - 2.4 - w, p[1] + 1, "end"]];
        let pick = tries.map(([x, y, a]) => ({ x, y, w, h, a })).find((b) => !hit(b)) || { x: tries[0][0], y: tries[0][1], w, h, a: "start" };
        boxes.push(pick); lab.push(pick);
    });
    const dots = shape.pts.map((p, i) => ({ p, v: probs[i].a, i })).concat(spots.map((p, j) => ({ p, v: decoy[j], i: -1 })));
    const NS = "http://www.w3.org/2000/svg", svgEl = (t, a) => { const e = document.createElementNS(NS, t); Object.entries(a || {}).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
    const chart = (key) => {
        const svg = svgEl("svg", { viewBox: "0 0 100 100", class: "ws-chart", role: "img", "aria-label": key ? "Answer key: the picture is a " + shape.name : "Sea chart with answer dots" });
        svg.appendChild(svgEl("rect", { x: 0.5, y: 0.5, width: 99, height: 99, rx: 3, fill: "#F4F8FD", stroke: "#8EA9DB", "stroke-width": 0.6 }));
        for (let k = 10; k < 100; k += 10) { svg.appendChild(svgEl("line", { x1: k, y1: 1, x2: k, y2: 99, stroke: "#DCE6F3", "stroke-width": 0.3 })); svg.appendChild(svgEl("line", { x1: 1, y1: k, x2: 99, y2: k, stroke: "#DCE6F3", "stroke-width": 0.3 })); }
        if (key) { const pl = svgEl("polygon", { points: shape.pts.map((q) => q.join(",")).join(" "), fill: "rgba(242,179,61,.18)", stroke: "#1F3864", "stroke-width": 0.9, "stroke-linejoin": "round" }); svg.appendChild(pl); }
        dots.forEach((d) => {
            svg.appendChild(svgEl("circle", { cx: d.p[0], cy: d.p[1], r: 1.3, fill: key && d.i >= 0 ? "#1F3864" : "#222" }));
            const L = lab[dots.indexOf(d)], tx = L.a === "start" ? L.x : L.a === "end" ? L.x + L.w : L.x + L.w / 2;
            const t = svgEl("text", { x: tx, y: L.y + 3.1, "font-size": 3.4, "text-anchor": L.a, fill: "#111", "font-family": "Calibri, Carlito, Arial, sans-serif" });
            t.textContent = plainMath(d.v) + (key && d.i >= 0 ? "  (" + (d.i + 1) + ")" : ""); svg.appendChild(t);
        });
        return svg;
    };
    const make = (key) => {
        const sh = sheetOf("chart", key);
        header(sh, Object.assign({}, o, { key }), "Chart the Course" + (o.topic ? ": " + o.topic : ""), "Solve the problems in order. Find each answer on the chart and draw a straight line from the last answer to the new one. After the last problem, draw a line back to answer 1. If your answer is not on the chart, check your work. Your lines draw a picture.");
        const wrap = el("div", "ws-chartwrap");
        const list = el("ol", "ws-probs ws-chartprobs");
        probs.forEach((x) => { const li = el("li"); li.appendChild(rich(x.q)); const a = el("div", "ws-pa"); a.appendChild(el("span", null, "Answer: ")); if (key) a.appendChild(rich(x.a)); else a.appendChild(el("span", "rule w8")); li.appendChild(a); list.appendChild(li); });
        const box = el("div", "ws-chartbox"); box.appendChild(chart(key)); if (key) box.appendChild(el("p", "ws-note", "The picture: " + shape.name + ". " + decoy.length + " dots are wrong answers."));
        wrap.append(list, box); sh.appendChild(wrap);
        return sh;
    };
    return { sheet: make(false), key: make(true), count: n, used: probs, picture: shape.name, data: { shape, probs, decoy, dots } };
}

/* Vault Code: each choice carries a digit; the right ones, in order, open the vault (vaultcode.html, on the board). */
export function buildVault(items, o) {
    const r = rng(o.seed), lv = LEVELS[o.levels] || LEVELS.sub, N = 6;
    const pool = distinct(byLevel(items.filter((x) => mcFits(x, 160) && mcOf(x).list.every(([, t]) => plainLen(t) <= 30)), lv, r), N);
    if (pool.length < N) return notEnough(N, pool.length, "a Vault Code", "multiple-choice problems");
    const rows = pool.map((x) => { const m = mcOf(x), digits = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], r).slice(0, m.list.length); return { x, m, digits, code: digits[m.right] }; });
    const code = rows.map((w) => w.code).join("");
    const make = (key) => {
        const sh = sheetOf("vault", key);
        header(sh, Object.assign({}, o, { key }), "Vault Code" + (o.topic ? ": " + o.topic : ""), "Solve each problem. The number in the circle next to the right answer is one digit of the vault code. Write the digits in order, then try your code on the board. A wrong code means check your work.");
        const ol = el("ol", "ws-vault");
        rows.forEach((w, i) => {
            const li = el("li"); li.appendChild(R("p", "ws-qq", w.x.q));
            const ul = el("ul", "ws-vch");
            w.m.list.forEach(([L, t], j) => { const c = el("li", key && j === w.m.right ? "right" : ""); c.appendChild(el("span", "ws-dig", String(w.digits[j]))); c.appendChild(el("b", null, " " + L + ". ")); if (!w.m.lettersOnly) c.appendChild(rich(t)); ul.appendChild(c); });
            li.appendChild(ul); li.appendChild(el("span", "ws-vslot", key ? "Digit " + (i + 1) + ": " + w.code : "Digit " + (i + 1) + ": ___"));
            ol.appendChild(li);
        });
        sh.appendChild(ol);
        const lock = el("div", "ws-lock"); lock.appendChild(el("b", null, "VAULT CODE"));
        const boxes = el("div", "ws-lockdig"); [...code].forEach((d) => boxes.appendChild(el("span", null, key ? d : ""))); lock.appendChild(boxes); sh.appendChild(lock);
        if (key) sh.appendChild(el("p", "ws-note", "The code is " + code + ". Open the vault on the board from the Worksheets page (Open the vault)."));
        return sh;
    };
    return { sheet: make(false), key: make(true), count: N, used: pool, code, data: { rows, code } };
}

/* ---------- Phase 3 (Dec 1, Eddie: "lets try all of them") ---------- */
const answerBox = (key, list, rightSet, title) => {
    const ab = el("div", "ws-code"); ab.appendChild(el("b", null, title || "Answer bank"));
    const row = el("div", "ws-codes"); list.forEach((v) => { const x = el("span", "ws-cc" + (key && rightSet.has(norm(v)) ? " on" : "")); x.appendChild(rich(v)); row.appendChild(x); }); ab.appendChild(row); return ab;
};
function extrasFor(probs, items, r, n, maxLen) {
    const used = new Set(probs.map((p) => norm(p.a))), out = [];
    for (const p of shuffle(probs, r)) for (const w of wrongsFor(p, items, r)) { if (out.length >= n) break; if (!used.has(norm(w)) && plainLen(w) <= maxLen) { used.add(norm(w)); out.push(w); } }
    return out;
}

/* Two Truths and a Lie: rounds of three worked answers; one shows a real wrong answer from the bank. */
export function buildTruths(items, o) {
    const r = rng(o.seed), lv = LEVELS[o.levels] || LEVELS.sub, R0 = 4;
    const pool = distinct(byLevel(items.filter((x) => fits(x, { q: 110, a: 22 })), lv, r), 30);
    const ownWrong = (x) => (x.choices || []).filter((c) => norm(c) && norm(c) !== norm(x.a) && plainLen(c) <= 22 && !/^[A-E]$/.test(String(c).trim()));   // the problem's own wrong choices: real mistakes
    const liars = pool.filter((x) => ownWrong(x).length);
    if (liars.length < R0 || pool.length < R0 * 3) return notEnough(R0 * 3, Math.min(pool.length, liars.length * 3), "Two Truths and a Lie", "with wrong answers to show");
    const lies = liars.slice(0, R0), rest = pool.filter((x) => !lies.includes(x)).slice(0, R0 * 2);
    if (rest.length < R0 * 2) return notEnough(R0 * 3, R0 + rest.length, "Two Truths and a Lie");
    const rounds = lies.map((lie, i) => {
        const ow = ownWrong(lie), wrong = ow[Math.floor(r() * ow.length)], at = Math.floor(r() * 3);
        const three = [rest[i * 2], rest[i * 2 + 1]]; three.splice(at, 0, lie);
        return { cards: three.map((x) => ({ x, shown: x === lie ? wrong : x.a, lie: x === lie })), lieAt: at, wrong };
    });
    const make = (key) => {
        const sh = sheetOf("truths", key);
        header(sh, Object.assign({}, o, { key }), "Two Truths and a Lie" + (o.topic ? ": " + o.topic : ""), "In each round, two answers are right and one is a lie. Check all three. Circle the lie, then write the right answer and the mistake that was made.");
        rounds.forEach((rd, i) => {
            const box = el("div", "ws-round"); box.appendChild(el("b", "ws-rh", "Round " + (i + 1)));
            const g = el("div", "ws-cards");
            rd.cards.forEach((c, j) => { const card = el("div", "ws-tcard" + (key && c.lie ? " lie" : "")); card.appendChild(el("span", "ws-tl", LETTERS[j])); card.appendChild(R("p", null, c.x.q)); const a = el("p", "ws-tans"); a.appendChild(el("span", null, "Answer: ")); a.appendChild(rich(c.shown)); card.appendChild(a); g.appendChild(card); });
            box.appendChild(g);
            const line = el("p", "ws-tline");
            if (key) { line.appendChild(document.createTextNode("The lie is " + LETTERS[rd.lieAt] + ". The right answer is ")); line.appendChild(rich(rd.cards[rd.lieAt].x.a)); line.appendChild(document.createTextNode(".")); }
            else { line.appendChild(document.createTextNode("The lie is ")); line.appendChild(el("span", "rule w3")); line.appendChild(document.createTextNode(". The right answer is ")); line.appendChild(el("span", "rule w8")); line.appendChild(document.createTextNode(". The mistake: ")); line.appendChild(el("span", "rule w22")); }
            box.appendChild(line); sh.appendChild(box);
        });
        return sh;
    };
    return { sheet: make(false), key: make(true), count: R0 * 3, used: rounds.flatMap((rd) => rd.cards.map((c) => c.x)), data: { rounds } };
}

/* Penalty Shootout: two halves facing each other; each half has its player's shots and the answers to the partner's. */
export function buildShootout(items, o) {
    const r = rng(o.seed), lv = LEVELS[o.levels] || LEVELS.sub, N = 6;
    const pool = distinct(byLevel(items.filter((x) => fits(x, { q: 140, a: 22 })), lv, r), 2 * N);
    if (pool.length < 2 * N) return notEnough(2 * N, pool.length, "a Penalty Shootout");
    const A = pool.slice(0, N), B = pool.slice(N, 2 * N);
    const half = (key, mine, theirs, who, other, flip) => {
        const h = el("div", "ws-half" + (flip ? " flip" : ""));
        h.appendChild(el("p", "ws-hh", who + ": your shots" + (flip ? "" : "")));
        const ol = el("ol", "ws-shots");
        mine.forEach((x, i) => { const li = el("li", i === N - 1 ? "sd" : ""); if (i === N - 1) li.appendChild(el("b", "ws-sdl", "Sudden death: ")); li.appendChild(rich(x.q)); const a = el("div", "ws-pa"); a.appendChild(el("span", null, "Answer: ")); if (key) a.appendChild(rich(x.a)); else a.appendChild(el("span", "rule w8")); li.appendChild(a); ol.appendChild(li); });
        h.appendChild(ol);
        const kc = el("div", "ws-keeper"); kc.appendChild(el("b", null, "Keeper's card: the answers to " + other + "'s shots. Keep it covered!"));
        const kl = el("ol"); theirs.forEach((x) => { const li = el("li"); li.appendChild(rich(x.a)); kl.appendChild(li); }); kc.appendChild(kl); h.appendChild(kc);
        const sb = el("div", "ws-score"); sb.appendChild(el("b", null, who + " goals: ")); for (let i = 0; i < N; i++) sb.appendChild(el("span", "ws-ball", i === N - 1 ? "SD" : String(i + 1))); h.appendChild(sb);
        return h;
    };
    const make = (key) => {
        const sh = sheetOf("shootout", key);
        header(sh, Object.assign({}, o, { key }), "Penalty Shootout" + (o.topic ? ": " + o.topic : ""), "Sit across from your partner with this page between you. Take turns: the shooter solves the next shot, the keeper checks it on the Keeper's card. A right answer is a goal; color a ball. After 5 shots each, a tie goes to sudden death.");
        sh.appendChild(half(key, B, A, "Player 2", "Player 1", true));
        sh.appendChild(el("div", "ws-midline", "fold or sit here"));
        sh.appendChild(half(key, A, B, "Player 1", "Player 2", false));
        return sh;
    };
    return { sheet: make(false), key: make(true), count: 2 * N, used: A.concat(B), data: { A, B } };
}

/* Climb the Mast: a row per standard, on-ramp / on-level / stretch worth 1 / 2 / 3 points. */
export function buildMast(items, o) {
    const r = rng(o.seed), rows = [], seen = new Set();
    const codes = (o.codes || []).length ? o.codes : [...new Set(items.map((x) => x.std))];
    const order = codes.concat(codes);   // with 1-2 standards, a standard can take two rows
    for (const code of order) {
        if (rows.length >= 4) break;
        const mine = items.filter((x) => x.std === code && fits(x, { q: 120, a: 18 }));
        const row = [1, 2, 3].map((l) => { const c = shuffle(mine.filter((x) => (x.lvl || 2) === l && !seen.has(norm(x.a))), r)[0] || shuffle(mine.filter((x) => !seen.has(norm(x.a))), r).find((x) => Math.abs((x.lvl || 2) - l) <= 1); if (c) seen.add(norm(c.a)); return c; });
        if (row.every(Boolean)) rows.push({ code, row });
        else row.filter(Boolean).forEach((x) => seen.delete(norm(x.a)));
    }
    if (rows.length < 3) return notEnough(9, rows.length * 3, "Climb the Mast", "across on-ramp, on-level and stretch");
    const all = rows.flatMap((w) => w.row), box = shuffle(all.map((x) => x.a).concat(extrasFor(all, items, r, 3, 18)), r), right = new Set(all.map((x) => norm(x.a)));
    const make = (key) => {
        const sh = sheetOf("mast", key);
        header(sh, Object.assign({}, o, { key }), "Climb the Mast" + (o.topic ? ": " + o.topic : ""), "Pick one problem in each row: 1 point (on-ramp), 2 points (on level) or 3 points (stretch). Reach 10 points to get to the crow's nest. You may solve more than one in a row. Check each answer in the answer bank.");
        const t = el("table", "ws-mast"), hr = el("tr"); ["", "1 point", "2 points", "3 points"].forEach((h) => hr.appendChild(el("th", null, h))); t.appendChild(hr);
        rows.forEach((w, i) => {
            const tr = el("tr"); const lab = el("td", "ws-mrow"); lab.appendChild(el("b", null, "Rung " + (rows.length - i))); lab.appendChild(el("span", null, w.code)); tr.appendChild(lab);
            w.row.forEach((x) => { const td = el("td"); td.appendChild(rich(x.q)); const a = el("div", "ws-pa"); a.appendChild(el("span", null, "Answer: ")); if (key) a.appendChild(rich(x.a)); else a.appendChild(el("span", "rule w8")); td.appendChild(a); tr.appendChild(td); });
            t.appendChild(tr);
        });
        sh.appendChild(t);
        const tally = el("p", "ws-tally"); tally.appendChild(el("b", null, "My points: ")); tally.appendChild(document.createTextNode(key ? "Most students reach 10 with on-level problems." : "Rung 1 ___ + Rung 2 ___ + Rung 3 ___ + Rung 4 ___ = ___ (goal: 10)")); sh.appendChild(tally);
        sh.appendChild(answerBox(key, box, right));
        return sh;
    };
    return { sheet: make(false), key: make(true), count: all.length, used: all, data: { rows, box } };
}

/* Spiral Tide: earlier standards (o.spiral: { items, codes }) mixed with this week's; each problem tagged with its standard. */
export function buildSpiral(items, o) {
    const r = rng(o.seed), lv = LEVELS[o.levels] || LEVELS.sub, sp = (o.spiral && o.spiral.items) || [], spCodes = (o.spiral && o.spiral.codes) || [];
    if (!spCodes.length) return { error: "Spiral Tide needs standards taught earlier. Mark standards Taught on the Standards page (approved weeks mark them for you)." };
    const picks = [], seen = new Set();
    const take = (list, n) => { const out = distinct(byLevel(list.filter((x) => fits(x, { q: 150, a: 22 })), lv, r), n, seen); out.forEach((x) => { seen.add(norm(x.a)); picks.push(x); }); return out.length; };
    spCodes.slice(0, 8).forEach((c) => take(sp.filter((x) => x.std === c), 1));
    if (picks.length < 6) take(sp, 6 - picks.length);
    take(items, Math.max(3, 10 - picks.length));
    if (picks.length < 8) return notEnough(8, picks.length, "a Spiral Tide");
    const list = shuffle(picks, r), right = new Set(list.map((x) => norm(x.a))), box = shuffle(list.map((x) => x.a).concat(extrasFor(list, items.concat(sp), r, 3, 22)), r);
    const allCodes = [...new Set(list.map((x) => x.std))];
    const make = (key) => {
        const sh = sheetOf("spiral", key);
        header(sh, Object.assign({}, o, { key, codes: allCodes }), "Spiral Tide" + (o.topic ? ": " + o.topic : ""), "Review time: some problems are from earlier this year. The tag on each one tells you its standard. Solve each problem and check your answer in the answer bank.");
        sh.appendChild(answerBox(key, box, right));
        const ol = el("ol", "ws-probs ws-bank");
        list.forEach((x) => { const li = el("li"); const now = (o.codes || []).includes(x.std); li.appendChild(el("span", "ws-tag" + (now ? " now" : ""), x.std + (now ? " · this week" : " · earlier"))); li.appendChild(rich(x.q)); const a = el("div", "ws-pa"); a.appendChild(el("span", null, "Answer: ")); if (key) a.appendChild(rich(x.a)); else a.appendChild(el("span", "rule w8")); li.appendChild(a); ol.appendChild(li); });
        sh.appendChild(ol);
        return sh;
    };
    return { sheet: make(false), key: make(true), count: list.length, used: list, data: { list, spCodes } };
}

/* Graph Gallery: the bank's picture questions ([[graph]], [[table]], [[map]]; js/stdPictures.js) as cards; circle the answer. */
export function buildGallery(items, o) {
    const r = rng(o.seed), lv = LEVELS[o.levels] || LEVELS.sub, N = 6;
    const ok = (x) => x && x.q && /\[\[(graph|table|map|nline|dots|box|scatter|angle|solid)\b/.test(x.q) && mcOf(x) && plainLen(stripFigures(x.q)) <= 160;
    const seen = new Set(), all = byLevel(items.filter(ok), lv, r).filter((x) => { const k = x.id || x.q; if (seen.has(k)) return false; seen.add(k); return true; });
    // fresh numbers (Phase 5): spread the cards over the problem types first (bank problems have no type, so nothing changes for them)
    const types = new Set(all.map((x) => x.t || x.id)).size, cap = Math.ceil(N / Math.max(1, types)), per = {}, first = all.filter((x) => { const t = x.t || x.id; per[t] = (per[t] || 0) + 1; return per[t] <= cap; }).slice(0, N);
    const pics = first.concat(all.filter((x) => !first.includes(x))).slice(0, N).sort((a, b) => all.indexOf(a) - all.indexOf(b));   // then fill up, keeping the level order
    if (pics.length < 4) return notEnough(4, pics.length, "a Graph Gallery", "picture questions (a graph, table or mapping diagram in the question)");
    const make = (key) => {
        const sh = sheetOf("gallery", key);
        header(sh, Object.assign({}, o, { key }), "Graph Gallery" + (o.topic ? ": " + o.topic : ""), "Look closely at each picture. Answer its question and circle the letter of your answer. Show your thinking beside the picture.");
        const g = el("div", "ws-gallery");
        pics.forEach((x, i) => {
            const m = mcOf(x), c = el("div", "ws-gcard"); c.appendChild(el("span", "ws-qn", String(i + 1))); c.appendChild(R("div", "ws-gq", x.q));
            const ul = el("ul", "ws-vch"); m.list.forEach(([L, t], j) => { const li = el("li", key && j === m.right ? "right" : ""); li.appendChild(el("b", null, L + ". ")); if (!m.lettersOnly) li.appendChild(rich(t)); ul.appendChild(li); }); c.appendChild(ul);
            g.appendChild(c);
        });
        sh.appendChild(g);
        return sh;
    };
    return { sheet: make(false), key: make(true), count: pics.length, used: pics, data: { pics } };
}

/* ---------- add-ons ---------- */
/** Lifeline strip: the bank's first hint for each problem, upside down along the bottom, to fold under. */
function addLifelines(sheet, used) {
    const hints = used.map((x, i) => [i + 1, (x.steps || [])[0]]).filter(([, h]) => h).slice(0, 12); if (!hints.length) return;
    const strip = el("div", "ws-life"); strip.appendChild(el("b", null, "Lifelines: fold this strip under. Peek only when you are stuck."));
    const ol = el("ol"); hints.forEach(([n, h]) => { const li = el("li"); li.value = n; li.appendChild(rich(h)); ol.appendChild(li); }); strip.appendChild(ol);
    sheet.appendChild(strip);
}
/** A small QR code in the corner that opens the class page (catch-up: this week's plan, papers and videos). */
function addQr(sheet, url, qrcode) {
    if (!url || !qrcode) return;
    try {
        const q = qrcode(0, "M"); q.addData(url); q.make();
        const n = q.getModuleCount(), NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", "0 0 " + (n + 4) + " " + (n + 4)); svg.setAttribute("class", "ws-qr"); svg.setAttribute("shape-rendering", "crispEdges");
        let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += "M" + (x + 2) + " " + (y + 2) + "h1v1h-1z";
        const bg = document.createElementNS(NS, "rect"); bg.setAttribute("width", "100%"); bg.setAttribute("height", "100%"); bg.setAttribute("fill", "#fff");
        const path = document.createElementNS(NS, "path"); path.setAttribute("d", d); path.setAttribute("fill", "#000"); svg.append(bg, path);
        const box = el("div", "ws-qrbox"); box.appendChild(el("span", null, "Missed class? Scan for this week's notes, papers and catch-up videos.")); box.appendChild(svg);
        sheet.appendChild(box);
    } catch (e) { /* no QR: the sheet works without it */ }
}

/** "What fits": how many different-answer problems suit a style, how many it needs, and what helps (a guide for new bank questions). */
const FIT = {
    maze: [(x) => fits(x, { q: 100, a: 14 }), 19, "short questions and answers"],
    riddle: [(x) => fits(x, { q: 150, a: 14 }), 8, "answers up to 14 characters"],
    pixel: [(x) => fits(x, { q: 130, a: 6 }) && /[0-9a-z]/i.test(String(x.a)), 6, "very short answers (up to 6 characters)"],
    bank: [(x) => fits(x, { q: 170, a: 22 }), 8, "no graphs in the question"],
    quest: [(x) => mcFits(x, 120) && (x.steps || []).length > 0, 6, "multiple choice with a hint"],
    chart: [(x) => fits(x, { q: 120, a: 10 }), 9, "answers up to 10 characters"],
    vault: [(x) => mcFits(x, 160), 6, "multiple-choice problems"],
    truths: [(x) => fits(x, { q: 110, a: 22 }), 12, "short answers and wrong choices"],
    shootout: [(x) => fits(x, { q: 140, a: 22 }), 12, "short answers"],
    mast: [(x) => fits(x, { q: 120, a: 18 }), 9, "on-ramp, on-level and stretch problems on each standard"],
    spiral: [(x) => fits(x, { q: 150, a: 22 }), 3, "standards marked Taught earlier"],
    gallery: [(x) => x && x.q && /\[\[(graph|table|map|nline|dots|box|scatter|angle|solid)\b/.test(x.q) && !!mcOf(x), 4, "picture questions (a graph, table or mapping diagram in the question)"],
};
/** Fresh numbers (Phase 3, Dec 4): the exact test each style's builder puts a problem through, so a printed set can make
    sure every version's problem in a slot fits the style (then every version keeps the same problem types in the same order). */
const OWN_WRONG = (x) => (x.choices || []).some((c) => norm(c) && norm(c) !== norm(x.a) && plainLen(c) <= 22 && !/^[A-E]$/.test(String(c).trim()));
const MC30 = (x) => mcOf(x).list.every(([, t]) => plainLen(t) <= 30);
const STRICT = {
    maze: (x) => fits(x, { q: 100, a: 14 }),
    riddle: (x) => fits(x, { q: 150, a: 14 }),
    pixel: (x) => fits(x, { q: 130, a: 6 }) && /[0-9a-z]/i.test(String(x.a)),
    bank: (x) => fits(x, { q: 170, a: 22 }),
    quest: (x) => mcFits(x, 120) && (x.steps || []).length > 0 && MC30(x),
    chart: (x) => fits(x, { q: 120, a: 10 }),
    vault: (x) => mcFits(x, 160) && MC30(x),
    truths: (x) => fits(x, { q: 110, a: 22 }) && OWN_WRONG(x),
    shootout: (x) => fits(x, { q: 140, a: 22 }),
    mast: (x) => fits(x, { q: 120, a: 18 }),
    spiral: (x) => fits(x, { q: 150, a: 22 }),
    gallery: (x) => !!(x && x.q && /\[\[(graph|table|map|nline|dots|box|scatter|angle|solid)\b/.test(x.q) && mcOf(x) && plainLen(stripFigures(x.q)) <= 160),   // Phase 5: picture templates (js/freshPics.js)
};
export const styleFit = (style) => STRICT[style] || null;   // null: the style cannot use fresh numbers
/** Phase 5 (Dec 4): styles that take picture templates (js/freshPics.js) instead of text ones. */
export const stylePics = (style) => style === "gallery";
export const styleNeed = (style) => (FIT[style] || [])[1] || 0;
export function fitCount(style, items) {
    const f = FIT[style]; if (!f) return { n: 0, need: 0, ok: false, text: "" };
    const seen = new Set(); let n = 0; (items || []).forEach((x) => { const k = style === "gallery" ? (x.id || x.q) : norm(x.a); if (f[0](x) && !seen.has(k)) { seen.add(k); n++; } });   // gallery cards may share an answer ("Yes")
    return { n, need: f[1], ok: n >= f[1], text: n + " fit" + (n >= f[1] ? "" : " · needs about " + f[1] + " with " + f[2]) };
}

/** Build a style. items: bank problems for the chosen standards. o: { seed, levels, clsLabel, codes, ican, topic, week, lifeline, qrUrl, qrcode }. */
export function buildStyle(style, items, o) {
    const f = { maze: buildMaze, riddle: buildRiddle, pixel: buildPixel, bank: buildBank, quest: buildQuest, chart: buildChart, vault: buildVault, truths: buildTruths, shootout: buildShootout, mast: buildMast, spiral: buildSpiral, gallery: buildGallery }[style];
    if (!f) return { error: "Unknown style." };
    try {
        const b = f(items || [], o || {}); if (b.error) return b;
        if (o && o.lifeline && !["quest", "maze", "shootout", "mast", "truths"].includes(style)) addLifelines(b.sheet, b.used);   // only where problems are numbered in order   // numbered like the sheet; a quest has its hints in the Detours, a maze has no problem numbers
        if (o && o.qrUrl) addQr(b.sheet, o.qrUrl, o.qrcode);
        return b;
    } catch (e) { return { error: "Could not build this sheet (" + e.message + ")." }; }
}
