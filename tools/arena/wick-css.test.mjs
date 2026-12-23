// Wickwood's styles load on the board, the Remote and the Board Builder too (Dec 22: its full-screen ".wk" rule also hit the
// board's This Week card, class "card wk", and covered Today). So: every class wick.css styles on its own must be the game's.
// node tools/arena/wick-css.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8"), css = read("css/wick.css").replace(/\/\*[\s\S]*?\*\//g, ""), board = read("js/boardApp.js");
const roots = new Set();   // the first class of every selector that isn't tied to body.wkon
css.replace(/@media[^{]*\{|@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, "").split("}").forEach((r) => r.split("{")[0].split(",").forEach((s) => { const m = /^\.([\w-]+)/.exec(s.trim()); if (m) roots.add(m[1]); }));
assert.ok(roots.has("wickg"), "the game's own root is there");
const clash = [...roots].filter((c) => new RegExp("[\"' ]" + c + "[\"' ]").test(board));
assert.deepEqual(clash, [], "wick.css styles a class the board uses for something else: " + clash.join(", "));
console.log("wick.css: " + roots.size + " classes of its own, none shared with the board");
