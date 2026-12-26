/* ==========================================
   Anchor Board — the standards a Depth Finder dive can be on (Dec 22 2026). Only the lists, so the Arcade's cabinet
   (js/hubDepth.js) and the teacher's Codes page (js/codesPage.js) can tell without loading the game.
========================================== */
/* Standards with prompts to make up answers to (js/depthCore.js DEPTH_STDS; tools/hub/depth.test.mjs checks the list), so the Arcade can tell without loading them. */
export const DEPTH_STDS = ["7.2", "7.3", "7.4", "7.5", "7.6", "7.7", "7.8", "7.9", "7.21", "8.1", "8.2", "8.3", "8.4", "8.5", "8.6", "8.7", "8.9", "8.11", "8.12", "8.13", "8.14", "8.16", "8.17", "8.25", "8.26", "8.27", "8.28", "Alg I.5", "Alg I.8", "Alg I.9", "Alg I.11", "Alg I.17"];
const G = (g, l) => l.split(" ").map((n) => g + n);
/* Standards with no fresh questions: a game asks them from the question bank (js/gameBank.js; tools/hub/game-bank.test.mjs checks the list). */
export const BANK_STDS = ["7.18", "7.19", "8.26", "8.29", ...G("Alg I.", "3 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41")];
/* Every standard a dive can be on: those with prompts, with fresh questions (js/freshAll.js) or with bank ones, which is all of them. The same test checks it. */
export const DIVE_STDS = [...G("7.", "1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22"), ...G("8.", "1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30"), ...Array.from({ length: 41 }, (_, i) => "Alg I." + (i + 1))];
