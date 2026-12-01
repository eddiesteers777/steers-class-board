/* ==========================================
   Anchor Board — the standards bank's picture questions (Dec 1, 2026): questions with a [[graph]], [[table]] or [[map]]
   (js/figures.js), built by tools/stdbank/build.py from tools/stdbank/pictures_*.json into the "pics" list of
   data/stdbank/<course>.js. They are kept out of "items" (js/stdBank.js) because Vault Raid, assignments and the board's
   Find panel do not draw pictures; Worksheets' Graph Gallery reads them here. Same shape as stdBank items.
========================================== */
import { STANDARDS } from "../data/standards.js?v=60";

const FILES = ["g7", "g8", "alg1"];
const classesFor = (std) => Object.keys(STANDARDS).filter((c) => STANDARDS[c].standards.some((s) => s.code === std));
let cache = null;
/** Every picture question, with cls and for (the classes that teach its standard), like stdBank's items. */
export function loadPictures() {
    if (cache) return cache;
    cache = Promise.all(FILES.map((f) => import("../data/stdbank/" + f + ".js?v=5").then((m) => m.default, () => null))).then((files) => {
        const out = [];
        files.filter(Boolean).forEach((file) => (file.pics || []).forEach((x) => { const o = Object.assign({}, x, { cls: file.cls, for: classesFor(x.std), pic: true }); if (!o.for.length) o.for = [file.cls]; out.push(o); }));
        return out;
    });
    return cache;
}
