/* ==========================================
   Anchor Board — every fresh-number template, text and picture (Phase 6a, Dec 4, 2026). Pure: no page code.
   Assignments use this one list, so a practice skill can mix both kinds and a quiz or test question can be a picture
   type. Text templates live in js/fresh.js; picture templates (a graph or a number line in the question) in
   js/freshPics.js. Their ids never clash (tools/fresh/assign-pics.test.mjs checks), so an id alone says which builds it.
   Vault Raid, the Question Maker and exit tickets still use js/fresh.js only (they show text, not pictures).
========================================== */
import * as TEXT from "./fresh.js?v=2";
import * as PICS from "./freshPics.js?v=1";

export const template = (id) => TEXT.template(id) || PICS.template(id);
export const build = (id, seed) => (TEXT.template(id) ? TEXT.build(id, seed) : PICS.template(id) ? PICS.build(id, seed) : null);
/** A standard's templates at these levels: the text ones first, then the picture ones. */
export const templatesFor = (std, levels = [1, 2, 3]) => TEXT.templatesFor(std, levels).concat(PICS.templatesFor(std, levels));
export const isPic = (id) => !!PICS.template(id);
