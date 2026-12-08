/* ==========================================
   Anchor Board — Week mix for Slides (Dec 6, Eddie: "a way on the slides page to do a mass background and theme selection...
   put a ton of photos and themes on all the different pages Monday-Friday... different selections for what type of generation
   you want... a randomization selection inside of look for each photos, color, and gradient", and "a way for people to create
   unique and personalized generations").

   One model, no page and no Firebase, so it runs in the browser and in Node (tools/board/slidemix.test.mjs).
   A mix is a recipe: which photo groups, gradients, colors and themes it may use, and how often the look changes
   (each slide, each day, or one look all week). The ready-made mixes below are recipes too; a teacher's own are saved
   the same way (settings/slidemix). Nothing new is drawn: every look is one of the photos, gradients, colors and themes
   the slides already have (DESIGN.md: no new colors).

   Readable first: a theme is only put on a background it reads on (dark glass or solid blocks on photos and dark
   backgrounds, light or solid blocks on light ones), and a slide with its own fixed text color keeps its background
   when the new one would hide its words. A slide marked kl ("keep this look") is never changed.
========================================== */
import { THEMES, GRADS, PALETTE, inkFor, lum, cleanTheme, themeDark, cleanBg } from "./slides.js?v=10";

/** A small seeded random number source (mulberry32), so the preview and the fill are the same mix. */
export function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pickOne = (r, list) => list[Math.floor(r() * list.length) % list.length];
function shuffled(r, list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const GRAD_IDS = GRADS.map((g) => g[0]), COLOR_IDS = PALETTE.map((c) => c[0]), THEME_IDS = THEMES.map((t) => t[0]);
/** Whether words on this background are light (photos, the board, dark gradients and colors). */
export const darkBg = (bg) => inkFor(bg) !== "#14213d";
const themeOf = (id) => THEMES.find((t) => t[0] === id) || THEMES[0];

/** Whether a theme's blocks read on a background: dark or well-filled glass on a dark one, light or solid on a light one. */
export function themeFits(id, bg) {
    const t = themeOf(id), th = cleanTheme(t[2]);
    if (!th) return true;   // Match my panels: the frosted default, which is filled enough for either
    const dark = themeDark(th);
    return darkBg(bg) ? (dark || th.o >= 55) : (!dark || th.o >= 88);
}

/** A color family for each day ("A color for each day"): all from the colors, gradients and themes the slides already have. */
export const FAMILIES = [
    ["blue", "Blue", { g: ["sky", "navy"], c: ["#1552d6", "#eaf2fb", "#10358a"], th: ["ocean", "frost", "navy", "board"] }],
    ["green", "Green", { g: ["mint", "forest", "chalk"], c: ["#1b7f3b", "#0f8b8d"], th: ["forest", "mint", "frost"] }],
    ["purple", "Purple", { g: ["grape", "berry"], c: ["#6b3fa0", "#d63384"], th: ["plum", "lilac", "neonberry", "berry"] }],
    ["warm", "Warm", { g: ["sunset", "peach", "lemon"], c: ["#f2b33d", "#e8710a", "#fff3b0"], th: ["sunny", "rose", "candy"] }],
    ["night", "Night", { g: ["aurora", "night", "navy"], c: ["#14213d"], th: ["neon", "night", "aurora"] }],
];
/** The photo groups for this time of year. */
export function seasonGroups(when) {
    const m = (when || new Date()).getMonth();
    return m <= 1 || m === 11 ? ["win"] : m <= 4 ? ["spr"] : m <= 7 ? ["bch", "wtr"] : ["fal"];
}
const PLACES = ["mtn", "bch", "wtr", "dsr", "cty", "sky"];
const LIGHT_GRADS = GRADS.filter((g) => !darkBg({ t: "grad", g: g[0] })).map((g) => g[0]);
const DARK_GRADS = GRADS.filter((g) => darkBg({ t: "grad", g: g[0] })).map((g) => g[0]);

/* The ready-made mixes: [id, name, what it does, recipe]. A recipe: ph photo groups, g gradients, c colors, th themes
   ("fit" = any theme that reads well), per "slide" | "day" | "week", fam = a color family for each day. */
export const MIXES = [
    ["photos", "Photo week", "A different place behind every slide", { ph: PLACES, th: "fit", per: "slide" }],
    ["season", "This season", "Photos for this time of year", { ph: "season", th: "fit", per: "slide" }],
    ["days", "A color each day", "Each day its own color family", { fam: true, per: "day" }],
    ["calm", "Calm and light", "Soft gradients, light glass", { g: LIGHT_GRADS, c: ["#eaf2fb", "#fff3b0", "#ffffff"], th: ["frost", "candy", "mint", "sunny", "rose", "lilac", "outline"], per: "slide" }],
    ["bold", "Bold and dark", "Deep colors, glowing glass", { g: DARK_GRADS, c: ["#14213d", "#10358a", "#6b3fa0"], th: ["neon", "neonberry", "night", "ocean", "plum", "forest", "navy"], per: "slide" }],
    ["all", "Mix everything", "Any photo, color or gradient", { ph: "all", g: GRAD_IDS, c: COLOR_IDS, th: "fit", per: "slide" }],
    ["one", "One look all week", "The same fresh look Monday to Friday", { ph: "all", g: GRAD_IDS, th: "fit", per: "week" }],
];
export const MAX_MIXES = 12;
const PER = ["slide", "day", "week"];

/** A teacher's own mix, cleaned: a name, the groups, gradients, colors and themes it may use, and how often it changes. */
export function cleanMix(o, groups) {
    if (!o || typeof o !== "object") return null;
    const okGroups = new Set(groups || []);
    const list = (v, ok, n) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && ok(x)))].slice(0, n) : []);
    const m = {
        id: typeof o.id === "string" && /^[\w-]{1,16}$/.test(o.id) ? o.id : "m" + Math.random().toString(36).slice(2, 9),
        n: String(o.n || "").replace(/[<>]/g, "").trim().slice(0, 24) || "My mix",
        ph: list(o.ph, (x) => okGroups.has(x), 24),
        g: list(o.g, (x) => GRAD_IDS.includes(x), GRAD_IDS.length),
        c: list(o.c, (x) => COLOR_IDS.includes(x), COLOR_IDS.length),
        th: o.th === "fit" ? "fit" : list(o.th, (x) => THEME_IDS.includes(x), THEME_IDS.length),
        per: PER.includes(o.per) ? o.per : "slide",
    };
    if (Array.isArray(m.th) && !m.th.length) m.th = "fit";
    return m;
}
export function cleanMixes(o, groups) {
    const out = [], seen = new Set();
    (o && Array.isArray(o.mixes) ? o.mixes : []).forEach((x) => { const m = cleanMix(x, groups); if (m && !seen.has(m.id) && out.length < MAX_MIXES) { seen.add(m.id); out.push(m); } });
    return out;
}
/** The recipe for a ready-made mix id, or a teacher's own mix. */
export function recipeOf(id, mine) {
    const r = MIXES.find((x) => x[0] === id); if (r) return r[3];
    return (mine || []).find((x) => x.id === id) || MIXES[0][3];
}

/** The photo ids a recipe may use: photos is [[id, group], ...] (js/panels.js LOOK_PHOTOS). */
function photoPool(rec, photos, when) {
    const g = rec.ph === "all" ? null : rec.ph === "season" ? seasonGroups(when) : rec.ph;
    if (g && !g.length) return [];
    return photos.filter((p) => !g || g.includes(p[1])).map((p) => p[0]);
}
/**
 * The looks for a week. opts: { days: [true × 5], counts: [slides each day], photos, seed, what: "both" | "bg" | "th", per (overrides the recipe), when }
 * Returns 5 lists (an empty list for a day that is off); each look is { bg?, th?, tid? } where th null means Match my panels.
 * Each day's list is at least `counts[d]` long (and 12 at most beyond it), so other classes with more slides still vary.
 */
export function makeWeek(rec, opts) {
    const o = opts || {}, r = rng(o.seed || 1), what = o.what || "both", per = PER.includes(o.per) ? o.per : rec.per || "slide";
    const days = o.days || [true, true, true, true, true], counts = o.counts || [1, 1, 1, 1, 1];
    const photos = photoPool(rec, o.photos || [], o.when);
    const fams = rec.fam ? shuffled(r, FAMILIES).slice(0, 5) : null;
    // a fresh order of the photos for the whole week, so none repeats until every one has had a turn
    let deck = shuffled(r, photos), at = 0;
    const nextPhoto = () => { if (!deck.length) return ""; if (at >= deck.length) { deck = shuffled(r, photos); at = 0; } return deck[at++]; };
    let lastBg = "", lastTh = "";
    const oneLook = (d) => {
        const f = fams ? fams[d % fams.length][2] : rec;
        const kinds = [];
        if (!fams && photos.length) kinds.push("ph", "ph");   // photos lead when a mix has them
        if (f.g && f.g.length) kinds.push("g");
        if (f.c && f.c.length) kinds.push("c");
        let bg = null;
        if (what !== "th" && kinds.length) {
            for (let tries = 0; tries < 6; tries++) {
                const k = pickOne(r, kinds);
                bg = k === "ph" ? { t: "photo", ph: nextPhoto() } : k === "g" ? { t: "grad", g: pickOne(r, f.g) } : { t: "color", c: pickOne(r, f.c) };
                const sig = JSON.stringify(bg); if (sig !== lastBg || tries === 5) { lastBg = sig; break; }
            }
            bg = cleanBg(bg);
        }
        const look = {};
        if (bg) look.bg = bg;
        if (what !== "bg") {
            const on = bg || o.under || { t: "board" };
            const wanted = f.th === "fit" || !f.th || !f.th.length ? THEME_IDS.filter((id) => id !== "panels") : f.th;
            let ok = wanted.filter((id) => themeFits(id, on));
            if (!ok.length) ok = THEME_IDS.filter((id) => id !== "panels" && themeFits(id, on));
            const pool = ok.length > 1 ? ok.filter((id) => id !== lastTh) : ok;
            const tid = pickOne(r, pool); lastTh = tid;
            look.tid = tid; look.th = cleanTheme(themeOf(tid)[2]);
        }
        return look;
    };
    const week = per === "week" ? oneLook(0) : null;
    return [0, 1, 2, 3, 4].map((d) => {
        if (!days[d]) return [];
        const n = Math.max(1, Math.min(40, counts[d] || 1)), len = per === "slide" ? Math.min(40, n + 12) : 1;
        if (week) return [week];
        const day = per === "day" ? oneLook(d) : null;
        const out = []; for (let i = 0; i < len; i++) out.push(day || oneLook(d));
        return out;
    });
}

/** Whether a slide's own fixed text colors would be hard to read on a background (a box with no fill of its own). */
export function wordsClash(slide, bg) {
    const dark = darkBg(bg);
    return (slide.els || []).some((e) => e.k === "bx" && !e.gl && !e.fill && e.fc && e.html && ((lum(e.fc) <= 0.36) === dark));
}
/** Put a look on a slide. Returns "kept" (the slide keeps its look), "words" (its background stayed so its words read), or "" (changed). */
export function putLook(slide, look) {
    if (!slide || slide.kl || !look) return "kept";
    let res = "";
    if (look.bg) { if (wordsClash(slide, look.bg)) res = "words"; else slide.bg = JSON.parse(JSON.stringify(look.bg)); }
    if (look.th !== undefined) {
        // the theme goes on when it reads on the background the slide ends up with
        if (!look.th) delete slide.th;
        else if (!res || themeFits(look.tid || "", slide.bg || { t: "board" })) slide.th = JSON.parse(JSON.stringify(look.th));
    }
    return res;
}
/** Put a week of looks on one day's slides: slide i wears look i (going round the list). Returns { changed, kept, words }. */
export function putDay(deck, looks) {
    const out = { changed: 0, kept: 0, words: 0 };
    if (!deck || !deck.slides || !looks || !looks.length) return out;
    deck.slides.forEach((s, i) => { const r = putLook(s, looks[i % looks.length]); if (r === "kept") out.kept++; else { out.changed++; if (r === "words") out.words++; } });
    return out;
}
