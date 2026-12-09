/* ==========================================
   Anchor Board — Spanish under each problem, translated on this device (Aa menu > Language > Español).
   - Uses Mozilla's Firefox Translations engine (js/vendor/bergamot, MPL-2.0) and its English-to-Spanish
     model (models/es, MPL-2.0). Nothing is sent to any translation service: the words never leave the device.
   - The model (about 25 MB) downloads once per device and is kept in the browser's cache storage.
     Each file is checked against its SHA-256 before it is used.
   - The math stays exactly as written (js/mathGuard.js). When any number or expression would not come back
     exactly once, that problem shows no Spanish rather than a wrong one.
   - status(fn) tells a page how the first download is going; toSpanish(text) gives the Spanish or null.
========================================== */
import { guard, unguard } from "./mathGuard.js?v=1";
import { before, after } from "./spanishFix.js?v=1";
import { stripFigures } from "./figures.js?v=4";

const BASE = new URL("../models/es/", import.meta.url);
const CACHE = "anchorboard-es-1";
// part: [file, SHA-256 of the unzipped file, size of the .gz]
const FILES = {
    model: ["model.enes.intgemm.alphas.bin.gz", "3b1c399511c01c84c36fae5c0524df44096288efdc8236e182b5c97d7ad2244c", 22686120],
    lex: ["lex.50.50.enes.s2t.bin.gz", "7d51237c0a07027dcd61643cfbbb0f8c48597d19907ef53d2cae9d6bec2cf25c", 2211747],
    vocab: ["vocab.enes.spm.gz", "5ae254fa9b15aa182e70fd2a6186b1333c63a29a48043a9224c6aa4fcac058ad", 410710],
};
const TOTAL = Object.values(FILES).reduce((n, f) => n + f[2], 0);

/** Can this browser run it at all (workers, WebAssembly, unzipping, hashing)? */
export const canTranslate = () => typeof window !== "undefined" && typeof Worker !== "undefined" && typeof WebAssembly !== "undefined"
    && typeof DecompressionStream !== "undefined" && !!(window.crypto && crypto.subtle);

/* ---------- first-time setup, with progress ---------- */
const STATE = { phase: "idle", got: 0, total: TOTAL };   // phase: idle, loading, ready, failed
const watchers = new Set();
const tell = () => watchers.forEach((fn) => { try { fn({ ...STATE }); } catch (e) { /* a page's own problem */ } });
/** fn({phase, got, total}) now and on every change; returns a function that stops it. */
export function status(fn) { watchers.add(fn); fn({ ...STATE }); return () => watchers.delete(fn); }

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
async function getFile([name, sha, size]) {
    const url = new URL(name, BASE).href;
    let cache = null, buf = null, counted = 0;
    try { cache = await caches.open(CACHE); const hit = await cache.match(url); if (hit) buf = await hit.arrayBuffer(); } catch (e) { cache = null; }
    if (!buf) {
        const r = await fetch(url, { credentials: "omit" });
        if (!r.ok) throw new Error("Spanish file " + name + ": " + r.status);
        const parts = [], rd = r.body.getReader();
        for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); counted += value.length; STATE.got += value.length; tell(); }
        buf = await new Blob(parts).arrayBuffer();
        if (cache) { try { await cache.put(url, new Response(buf.slice(0))); } catch (e) { /* full or blocked: it downloads again next time */ } }
    }
    STATE.got += Math.max(0, size - counted); tell();
    let raw = buf; const head = new Uint8Array(buf, 0, 2);
    if (head[0] === 0x1f && head[1] === 0x8b) raw = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    if (hex(await crypto.subtle.digest("SHA-256", raw)) !== sha) { if (cache) cache.delete(url); throw new Error("Spanish file " + name + " did not check out"); }
    return raw;
}

let ENGINE = null;
function engine() {
    if (ENGINE) return ENGINE;
    STATE.phase = "loading"; STATE.got = 0; tell();
    ENGINE = (async () => {
        const B = await import("./vendor/bergamot/translator.js");
        class Backing extends B.TranslatorBacking {
            async loadModelRegistery() { return [{ from: "en", to: "es", files: Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, { name: f[0] }])) }]; }
            async loadTranslationModel() {
                const [model, lex, vocab] = await Promise.all([getFile(FILES.model), getFile(FILES.lex), getFile(FILES.vocab)]);
                return { model, shortlist: lex, vocabs: [vocab], qualityModel: null, config: {} };
            }
        }
        const backing = new Backing({ pivotLanguage: null, downloadTimeout: 0 });   // options go to the worker as a message, so no functions here
        backing.onerror = () => fail();
        const T = new B.LatencyOptimisedTranslator({}, backing);
        await T.translate({ from: "en", to: "es", text: "Ready.", html: false });   // loads the model now, so the first problem is quick
        STATE.phase = "ready"; STATE.got = TOTAL; tell();
        return T;
    })();
    ENGINE.catch(() => fail());
    return ENGINE;
}
function fail() { if (STATE.phase !== "failed") { STATE.phase = "failed"; tell(); } }

/* ---------- one problem at a time ---------- */
const DONE = new Map();   // English -> Spanish (or null), for this visit
let QUEUE = Promise.resolve();
const PH = /\[(\d+)\]/g;
/** The Spanish for a problem's text: "" when it has no words to translate (12 + 7), null when the engine can't run
    or the math would not come back exactly. */
export function toSpanish(text) {
    const src = before(stripFigures(text));
    if (!/[A-Za-z]{2}/.test(src)) return Promise.resolve("");
    if (DONE.has(src)) return Promise.resolve(DONE.get(src));
    if (!canTranslate()) return Promise.resolve(null);
    const job = QUEUE.then(async () => {
        if (DONE.has(src)) return DONE.get(src);
        const g = guard(src, (i) => "[" + i + "]");
        if (!/[A-Za-z]{2}/.test(g.text.replace(PH, ""))) { DONE.set(src, ""); return ""; }
        const T = await engine();
        const out = (await T.translate({ from: "en", to: "es", text: g.text, html: false })).target.text;
        const back = unguard(after(src, out), g.keep, PH);
        const es = back.ok ? back.text.trim() : null;
        DONE.set(src, es); return es;
    });
    QUEUE = job.catch(() => null);   // one bad problem doesn't stop the next
    return job.catch(() => null);
}
/** Starts the first-time download without waiting for a problem (the moment Español is picked). */
export function warmUp() { if (canTranslate()) engine().catch(() => null); }
