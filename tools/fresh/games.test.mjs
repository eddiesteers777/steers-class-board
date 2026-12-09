// Fresh numbers in review games (Phase 4a/4b, Dec 4, 2026). Every template, many times over: the game question the
// Question Maker saves (js/freshGames.js) and the exit question the Remote builds (js/liveRoom.js bankQ) go through
// Vault Raid's own code (vaultCore gameQuestion + checkAnswer): the right answer is taken, every wrong choice is turned
// down, the question fits the game's limits. Then whole sets: n per standard, no repeats, standards in order.
// Phase 6b (Dec 4): the picture types (js/freshPics.js) go through the same checks, and sets take them unless pics: false.
// node tools/fresh/games.test.mjs [per template, default 300]
import assert from "node:assert/strict";
const root = new URL("../../", import.meta.url).href;
const V = await import(root + "js/vaultCore.js"), T = await import(root + "js/fresh.js"), P = await import(root + "js/freshPics.js"), G = await import(root + "js/freshGames.js");
// Phase 6b: text and picture templates together (js/freshAll.js), as the Question Maker and the exit ticket use them
const F = await import(root + "js/freshAll.js"), ALL = T.TEMPLATES.concat(P.TEMPLATES);
const N = +(process.argv[2] || 300);
let checked = 0; const bad = [];
// the Remote's exit-question conversion (js/liveRoom.js bankQ), copied so this test needs no page
const bankText = (s) => String(s == null ? "" : s).replace(/(\d)\{([^{}/]+)\/([^{}/]+)\}/g, "$1 $2/$3").replace(/\{([^{}/]+)\/([^{}/]+)\}/g, "$1/$2").replace(/§/g, "$").trim();
const bankShown = (s) => String(s == null ? "" : s).replace(/(\d)\{([^{}/]+)\/([^{}/]+)\}/g, "$1 $2/$3").replace(/§/g, "$");
function exitQ(p) { const ch = p.ch.map(bankText).slice(0, 5); return { q: bankShown(p.q).slice(0, 400), a: bankText(p.a).slice(0, 200), al: [], ch, c: "AL " + p.std }; }
function check(q, tag) {
    if (!q.ch || q.ch.length !== 4) bad.push(tag + ": not 4 choices");
    else {
        if (!q.ch.includes(q.a)) bad.push(tag + ": the answer is not a choice: " + q.a);
        if (!V.checkAnswer(q, q.a)) bad.push(tag + ": right answer turned down: " + q.a);
        q.ch.filter((c) => c !== q.a).forEach((c) => { if (V.checkAnswer(q, c)) bad.push(tag + ": wrong choice taken: " + c + " (answer " + q.a + ")"); });
        if (new Set(q.ch).size !== q.ch.length) bad.push(tag + ": two choices the same");
    }
    if (/undefined|NaN|\[object/.test(q.q + q.a + (q.ch || []).join())) bad.push(tag + ": broken text");
    checked++;
}
for (const t of ALL) for (let i = 0; i < N; i++) {
    const p = F.build(t.id, "g|" + i); if (!p) { bad.push(t.id + " #" + i + ": no problem"); continue; }
    const g = G.gameQ(p);
    // as the Maker saves it (toDoc: ch trimmed, at most 5) and Vault Raid reads it (gameQuestion)
    const clue = { p: 100, q: g.q.trim(), a: g.a.trim(), ch: g.ch.map((c) => c.trim()).filter(Boolean).slice(0, 5), st: g.st };
    check(V.gameQuestion(clue, "AL " + p.std), t.id + " #" + i + " game");
    check(exitQ(p), t.id + " #" + i + " exit");
}
assert.deepEqual(bad.slice(0, 10), [], bad.slice(0, 10).join("\n"));
console.log("game and exit questions through Vault Raid's checker:", checked, "all right answers taken, all wrong choices turned down");

// whole sets
const sets = [["7th", 4], ["8th", 6], ["8th-acc", 5]];
for (const [cls, n] of sets) for (const levels of ["sub", "mixed", "stretch"]) for (let r = 0; r < 40; r++) {
    const codes = G.freshStdsFor(cls), list = G.freshQuestions({ codes, n, levels, seed: cls + levels + r });
    const tag = cls + " " + levels + " #" + r;
    codes.forEach((c) => {
        const mine = list.filter((x) => x.std === c);
        if (mine.length !== n) bad.push(tag + " " + c + ": " + mine.length + " questions, wanted " + n);
        if (new Set(mine.map((x) => x.q)).size !== mine.length || new Set(mine.map((x) => x.a)).size !== mine.length) bad.push(tag + " " + c + ": a repeat");
        if (mine.some((x) => !G.LEVELS[levels].includes(x.lvl))) bad.push(tag + " " + c + ": a level not asked for");
        if (mine.some((x, i) => i && x.lvl < mine[i - 1].lvl)) bad.push(tag + " " + c + ": not easiest first");
        if (n >= 4 && new Set(mine.map((x) => x.t)).size < Math.min(n, F.templatesFor(c, G.LEVELS[levels]).length)) bad.push(tag + " " + c + ": problem types repeat before all are used");
    });
    if (list.map((x) => x.std).join() !== [...list.map((x) => x.std)].sort((a, b) => codes.indexOf(a) - codes.indexOf(b)).join()) bad.push(tag + ": standards out of order");
}
// Phase 7A (Dec 4): every 7th and 8th standard that needs no picture has fresh numbers too
const S7 = ["7.1", "7.2", "7.3", "7.4", "7.5", "7.6", "7.7", "7.8", "7.9", "7.10", "7.11", "7.12", "7.13", "7.14", "7.15", "7.16", "7.17", "7.20", "7.21", "7.22"], S8 = ["8.1", "8.2", "8.3", "8.4", "8.5", "8.6", "8.7", "8.8", "8.9", "8.10", "8.11", "8.12", "8.13", "8.14", "8.15", "8.16", "8.17", "8.18", "8.19", "8.20", "8.21", "8.22", "8.23", "8.24", "8.25", "8.27", "8.28", "8.30"];   // Phase 7B: every standard but the explain ones (7.18, 7.19, 8.26, 8.29)
assert.deepEqual(G.freshStdsFor("7th"), S7); assert.deepEqual(G.freshStdsFor("8th"), S8); assert.deepEqual(G.freshStdsFor("8th-acc"), [...S8, ...["1", "2", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20"].map((n) => "Alg I." + n)]);   // Phase 7C, first half
const a = G.freshQuestions({ codes: ["7.5"], n: 4, levels: "sub", seed: "x" }), b = G.freshQuestions({ codes: ["7.5"], n: 4, levels: "sub", seed: "y" });
if (a.map((x) => x.q).join() === b.map((x) => x.q).join()) bad.push("Make another gives the same numbers");
// Phase 6b: picture questions in sets: on by default, off with pics: false, always multiple choice, the picture whole
let picQs = 0;
for (let r = 0; r < 60; r++) {
    const on = G.freshQuestions({ codes: ["7.4", "Alg I.11", "Alg I.13"], n: 8, levels: "mixed", seed: "p" + r }), off = G.freshQuestions({ codes: ["7.4", "Alg I.11", "Alg I.13"], n: 8, levels: "mixed", seed: "p" + r, pics: false });
    on.filter((x) => x.q.includes("[[")).forEach((x) => { picQs++; if (!/\[\[(graph|nline) \{.*\}\]\]$/.test(x.q) || x.q.length > 400 || x.ch.length !== 4) bad.push("picture question cut or without choices: " + x.q); });
    if (off.some((x) => x.q.includes("[["))) bad.push("pics: false still gave a picture");
}
if (picQs < 300) bad.push("too few picture questions in sets: " + picQs);
if (!G.freshHasPics("Alg I.13") || G.freshHasPics("8.11")) bad.push("freshHasPics");
assert.deepEqual(bad.slice(0, 10), [], bad.slice(0, 10).join("\n"));
console.log("sets: 360 made (7th, 8th, 8th Accelerated × 3 levels × 40), right counts, no repeats, easiest first, every type used before one repeats");
console.log("picture questions in sets:", picQs, "(whole picture, four choices); none with the box unticked");
console.log("fresh games: all checks passed");
