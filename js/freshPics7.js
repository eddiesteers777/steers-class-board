/* ==========================================
   Anchor Board — Fresh numbers with pictures, Phase 7B (Dec 4, 2026): 7.2, 7.10–7.12, 7.14, 7.15.
   Same shape and rules as js/freshPics.js (it gathers these): the same template and seed build the same problem; four
   choices whose wrong ones come from real mistakes. Tests: tools/fresh/pics.test.mjs with tools/fresh/solve-pics7.mjs
   (every answer worked out again from the picture alone).
========================================== */
import { F, frac, choices } from "./freshCore.js?v=2";

const tok = (type, spec) => "[[" + type + " " + JSON.stringify(spec) + "]]";

export const TEMPLATES = [
];
