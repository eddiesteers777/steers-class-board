/* ==========================================
   Anchor Board — Student hub, "Make it yours" (Eddie, Dec 16 2026: "make a spot for kids to personalize things. You could
   just pull from the board builder with all the images, color change, texture changes to let them customize their page as
   much as they want to").

   The Board Builder's own looks, colours, backgrounds (patterns and every photo), falling effects and stickers, for one
   student's hub page. It all comes from the same lists the board uses (js/lookData.js, js/effects.js, js/stickers.js) and
   draws with the same CSS (css/look.css), so a new photo or pattern added for the board shows up here too.
   Plus two things only the hub has: card style (white, glass, night) and an accent colour.

   Saved on the server with the kid's code (functions-hub "style" op, cleaned there by core.js cleanStyle), so it follows
   them to any Chromebook. This browser keeps a copy so the page paints in their look straight away.
   No uploads, no typing: stickers are pictures, math symbols and a fixed list of words (KID_WORDS, same list on the server).
========================================== */
import { LOOK_THEMES, LOOK_BGS, PHOTO_SECTIONS, LOOK_PHOTOS, DAILY_PHOTOS, dailyPhoto, LOOK_PRESETS, gradOf } from "./lookData.js?v=1";
import { EFFECTS, FX_AMOUNTS, applyEffect, effectSample } from "./effects.js?v=3";
import { STICKER_SETS } from "./stickers.js?v=1";
import * as Hl from "./hubLook.js?v=4";   // the Character tab (their Vault Raid character)

/* Same list as functions-hub/core.js KID_WORDS (tools/hub/hub-style.test.mjs checks they match). */
export const KID_WORDS = ["Let's go!", "Math is my thing", "Keep going", "I've got this", "Level up", "Mistakes help me learn", "Never give up",
    "Work hard, be kind", "One step at a time", "Proud of my work", "Future engineer", "Game on"];
export const ACCENTS = [["amber", "Amber", "#F2B33D", "#3A2A00"], ["sky", "Sky", "#8EC1F0", "#081B45"], ["green", "Green", "#4CC38A", "#04261A"],
    ["pink", "Pink", "#F59BB4", "#3A0A18"], ["purple", "Purple", "#B69CF5", "#1E0B47"], ["coral", "Coral", "#FF8E6E", "#3A1200"]];
export const CARDS = [["white", "Classic", "Bright white cards"], ["glass", "Glass", "See-through, the background shows"], ["night", "Night", "Dark cards, easy on the eyes"]];
export const MAX_STK = 12;
// Every picture and math set from the board; the board's teacher words ("Quiet please") are swapped for KID_WORDS.
const SETS = STICKER_SETS;

const ID = /^[a-z0-9-]{1,32}$/;
const BG_OK = new Set(LOOK_BGS.map((b) => b[0]).concat(LOOK_PHOTOS.map((p) => p[0]), DAILY_PHOTOS.map((p) => p[0])));
const TH_OK = new Set(LOOK_THEMES.map((t) => t[0])), FX_OK = new Set(EFFECTS.map((e) => e[0]));
const STK_OK = new Set(STICKER_SETS.flatMap(([, t, list]) => list.map((v) => t + v)).concat(KID_WORDS.map((w) => "w" + w)));
const clamp = (v, a, b, d) => { const n = +v; return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };
const r1 = (n) => Math.round(n * 10) / 10;

export const blank = () => ({ v: 1, pre: "", th: "navy", bg: "", fx: "none", fxn: 2, card: "white", acc: "amber", stk: [] });
/** What the page will draw: only ids this site knows (the server already cleaned the shape). Pure. */
export function cleanLocal(o) {
    const d = blank(); if (!o || typeof o !== "object" || Array.isArray(o)) return d;
    if (ID.test(o.pre || "") && LOOK_PRESETS.some((p) => p[0] === o.pre)) d.pre = o.pre;
    if (TH_OK.has(o.th)) d.th = o.th;
    if (BG_OK.has(o.bg)) d.bg = o.bg;
    if (FX_OK.has(o.fx)) d.fx = o.fx;
    if ([1, 2, 3].includes(+o.fxn)) d.fxn = +o.fxn;
    if (CARDS.some((c) => c[0] === o.card)) d.card = o.card;
    if (ACCENTS.some((c) => c[0] === o.acc)) d.acc = o.acc;
    d.stk = (Array.isArray(o.stk) ? o.stk : []).filter((s) => s && STK_OK.has(s.t + s.v)).slice(0, MAX_STK)
        .map((s) => ({ t: s.t, v: s.v, x: r1(clamp(s.x, 0, 100, 50)), y: r1(clamp(s.y, 0, 100, 50)), s: r1(clamp(s.s, 0.5, 2.5, 1)), r: Math.round(clamp(s.r, -45, 45, 0)) }));
    return d;
}
export const same = (a, b) => JSON.stringify(cleanLocal(a)) === JSON.stringify(cleanLocal(b));
const isPhotoBg = (bg) => /^(ph|pd)-/.test(bg || "");

/* ---------- painting the page ---------- */
let dayT = 0;
/** Put a look on the page: colours, background, effect, cards, accent. Stickers are drawn by drawStickers into the hero. */
export function applyStyle(st) {
    const s = cleanLocal(st), b = document.body, t = LOOK_THEMES.find((x) => x[0] === s.th) || LOOK_THEMES[0];
    b.classList.toggle("hb-custom", s.bg !== "");   // their own background; with none the hub's photo of the day stays
    if (s.th !== "navy") { b.style.setProperty("--ring-grad", gradOf(t[0])); b.style.setProperty("--look-out", t[2][2]); b.style.setProperty("--look-mid", t[2][1]); b.style.setProperty("--look-hi", t[2][0]); b.dataset.theme = t[0]; }
    else { ["--ring-grad", "--look-out", "--look-mid", "--look-hi"].forEach((v) => b.style.removeProperty(v)); delete b.dataset.theme; }
    const shown = /^pd-/.test(s.bg) ? dailyPhoto(s.bg) : s.bg;
    if (/^pd-/.test(s.bg)) b.style.setProperty("--ph-day", 'url("photos/' + shown.slice(3) + '.webp")'); else b.style.removeProperty("--ph-day");
    if (shown) b.dataset.bg = shown; else delete b.dataset.bg;
    b.classList.toggle("hb-photo", isPhotoBg(shown));
    applyEffect(s.fx, s.fxn);
    CARDS.forEach(([k]) => b.classList.toggle("hb-card-" + k, s.card === k && k !== "white"));
    const a = ACCENTS.find((x) => x[0] === s.acc) || ACCENTS[0];
    if (a[0] === "amber") { b.style.removeProperty("--amber"); b.style.removeProperty("--amber-ink"); }
    else { b.style.setProperty("--amber", a[2]); b.style.setProperty("--amber-ink", a[3]); }
    clearTimeout(dayT);
    if (/^pd-/.test(s.bg)) { const n = new Date(), next = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 30); dayT = setTimeout(() => applyStyle(s), Math.min(next - n, 2147483000)); }
    return s;
}

/* ---------- stickers on the hero ---------- */
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn, title) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; if (title) { b.title = title; b.setAttribute("aria-label", title); } return b; };
function face(s) { const f = el("span", "hs-face hs-" + s.t + (s.t === "m" && s.v.length > 3 ? " long" : ""), s.v); return f; }
/**
 * Draw the stickers into a layer (the hero). opts.edit: drag to move, tap to pick; opts.sel, opts.onPick(i), opts.onMove(i, x, y).
 */
export function drawStickers(layer, list, opts = {}) {
    layer.replaceChildren();
    (list || []).forEach((s, i) => {
        const w = el("span", "hs-stk" + (opts.edit ? " edit" : "") + (opts.sel === i ? " sel" : ""));
        w.style.left = s.x + "%"; w.style.top = s.y + "%"; w.style.setProperty("--s", s.s); w.style.setProperty("--r", s.r + "deg");
        w.append(face(s));
        if (opts.edit) {
            w.tabIndex = 0; w.setAttribute("role", "button"); w.setAttribute("aria-label", "Sticker " + s.v + ". Drag to move.");
            w.addEventListener("pointerdown", (e) => {
                e.preventDefault();
                const box = layer.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, sx = s.x, sy = s.y; let moved = false;
                const me = w;   // nothing redraws during a drag; the pick (and its redraw) comes on release
                try { me.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
                const mv = (ev) => {
                    const nx = r1(clamp(sx + ((ev.clientX - x0) / box.width) * 100, 0, 100, sx)), ny = r1(clamp(sy + ((ev.clientY - y0) / box.height) * 100, 0, 100, sy));
                    if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) > 3) moved = true;
                    s.x = nx; s.y = ny; me.style.left = nx + "%"; me.style.top = ny + "%";
                };
                const up = () => { me.removeEventListener("pointermove", mv); me.removeEventListener("pointerup", up); me.removeEventListener("pointercancel", up); if (moved && opts.onMove) opts.onMove(i, s.x, s.y); if (opts.onPick) opts.onPick(i); };
                me.addEventListener("pointermove", mv); me.addEventListener("pointerup", up); me.addEventListener("pointercancel", up);
            });
            w.addEventListener("keydown", (e) => {
                const k = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key]; if (!k) return;
                e.preventDefault(); s.x = r1(clamp(s.x + k[0], 0, 100, s.x)); s.y = r1(clamp(s.y + k[1], 0, 100, s.y)); w.style.left = s.x + "%"; w.style.top = s.y + "%"; opts.onMove && opts.onMove(i, s.x, s.y);
            });
        }
        layer.append(w);
    });
}

/* ---------- the studio ---------- */
const ICON = {
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    bigger: '<circle cx="11" cy="11" r="7"/><path d="M11 8v6M8 11h6M20 20l-4-4"/>',
    smaller: '<circle cx="11" cy="11" r="7"/><path d="M8 11h6M20 20l-4-4"/>',
    turn: '<path d="M20 12a8 8 0 1 1-2.3-5.6L20 8.5"/><path d="M20 3.5v5h-5"/>',
    del: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
};
const svgI = (k) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICON[k]; return s; };
const TABS = [["char", "Character"], ["looks", "Quick looks"], ["colors", "Colors"], ["bg", "Background"], ["fx", "Effects"], ["stk", "Stickers"], ["cards", "Cards"]];
/** The tabs that are about the page, not the character (the 3D Wardrobe's easel opens these). */
export const PAGE_TABS = TABS.map((t) => t[0]).filter((k) => k !== "char");
const PRESET_GROUPS = [...new Set(LOOK_PRESETS.map((p) => p[6]))];

/**
 * Open the studio. ctx: { style (saved), preview(style, opts) (draws the page with it and edit marks),
 * char: { lk (their look now), me (Hl.earnedOf) } or none, previewLook(lk, { back }) (shows it on their character),
 * With char: true the Character tab is open (the dressing room shows it, looking closer at part).
 * save(style, lk) → Promise of { style, lk } (lk null: the character didn't change), onClose(), tab }.
 * Every tap previews on the page at once; Save keeps it, Cancel puts it back.
 */
export function openStudio(ctx) {
    const saved = cleanLocal(ctx.style), cur = cleanLocal(ctx.style);
    const ch = ctx.char ? { saved: ctx.char.lk, lk: ctx.char.lk, me: ctx.char.me, part: ctx.part || 0 } : null;   // part: which tab of the character to open at
    const tabs0 = ctx.only ? TABS.filter((t) => ctx.only.includes(t[0])) : ch ? TABS : TABS.filter((t) => t[0] !== "char");   // only: the Wardrobe's racks are about the character, and its easel about the page
    const st = { tab: ctx.tab && tabs0.some((t) => t[0] === ctx.tab) ? ctx.tab : tabs0[0][0], group: "", sel: -1, set: SETS[0][0], busy: false, msg: "" };
    const lookNow = () => ch && ctx.previewLook && ctx.previewLook(ch.lk, { back: st.tab === "char" && Hl.isBack(ch.part), char: st.tab === "char", part: Hl.PART_VIEW[ch.part] });
    const wrap = el("div", "hs-wrap"), panel = el("aside", "hs-panel"); panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Make it yours");
    wrap.append(panel); document.body.append(wrap); document.body.classList.add("hs-open");
    const preview = () => { applyStyle(cur); ctx.preview(cur, { edit: st.tab === "stk", sel: st.sel, onPick, onMove }); lookNow(); };
    const onPick = (i) => { st.sel = i; if (st.tab !== "stk") st.tab = "stk"; draw(); preview(); };
    const onMove = () => draw();   // the sticker already moved in place; this wakes up Save
    const set = (k, v) => { cur[k] = v; if (k !== "stk" && k !== "card" && k !== "acc") cur.pre = ""; preview(); draw(); };

    let closed = false;
    /** force: signing out or a lost sign-in closes it even mid-save (the late answer is then ignored). */
    function close(keep, force) {
        if (closed || (st.busy && !force)) return;
        closed = true;
        if (!keep) { applyStyle(saved); ctx.preview(saved, {}); if (ch && ctx.previewLook) ctx.previewLook(ch.saved, {}); }
        else if (ch && ctx.previewLook) ctx.previewLook(ch.saved, {});
        wrap.classList.add("out"); document.body.classList.remove("hs-open");
        document.removeEventListener("keydown", esc);
        setTimeout(() => wrap.remove(), 220);
        ctx.onClose && ctx.onClose();
    }
    const esc = (e) => { if (e.key === "Escape") close(false); };
    document.addEventListener("keydown", esc);

    async function doSave() {
        if (st.busy) return; st.busy = true; st.msg = ""; draw();
        try {
            const out = await ctx.save(cleanLocal(cur), ch && ch.lk !== ch.saved ? ch.lk : null); if (closed) return;
            Object.assign(saved, cleanLocal(out && out.style)); if (ch && out && out.lk) ch.saved = ch.lk = out.lk;
            st.busy = false; close(true);
        }
        catch (e) { if (closed) return; st.busy = false; st.msg = (e && e.message) || "Couldn't save. Try again."; draw(); }
    }

    function draw() {
        const sc = panel.querySelector(".hs-body"), keep = sc ? sc.scrollTop : 0, keepTab = panel.dataset.tab;
        panel.replaceChildren(); panel.dataset.tab = st.tab;
        const top = el("div", "hs-top");
        top.append(el("h2", null, "Make it yours"), btn("hs-x", null, () => close(false), "Close without saving"));
        top.lastChild.append(svgI("close"));
        const tabs = el("div", "hs-tabs"); tabs.setAttribute("role", "tablist");
        tabs0.forEach(([k, label]) => { const b = btn("hs-tab", label, () => { st.tab = k; if (k !== "stk") st.sel = -1; draw(); preview(); }); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(st.tab === k)); tabs.append(b); });
        const body = el("div", "hs-body");
        ({ char: charTab, looks, colors, bg: bgTab, fx: fxTab, stk: stkTab, cards: cardTab })[st.tab](body);
        const foot = el("div", "hs-foot"), changed = !same(cur, saved) || !!(ch && ch.lk !== ch.saved);
        if (st.msg) foot.append(el("p", "hs-msg", st.msg));
        const fresh = btn("hs-ghost", "Start fresh", () => { Object.assign(cur, blank()); st.sel = -1; preview(); draw(); });
        fresh.disabled = same(cur, blank()); if (st.tab === "char") fresh.hidden = true;   // Start fresh is for the page look
        const cancel = btn("hs-ghost", "Cancel", () => close(false));
        const save = btn("hs-save", st.busy ? "Saving…" : changed ? "Save my look" : "Saved", doSave); save.disabled = st.busy || !changed;
        foot.append(fresh, el("span", "hs-sp"), cancel, save);
        panel.append(top, ...(tabs0.length > 1 ? [tabs] : []), body, foot);
        if (keepTab === st.tab) body.scrollTop = keep;
        const at = body.querySelector(".hl-parts [aria-selected=true]"); if (at) { const row = at.parentElement, r = row.getBoundingClientRect(), q = at.getBoundingClientRect(); row.scrollLeft += q.left - r.left - (r.width - q.width) / 2; }   // on a phone the row of parts slides: the picked one is always in sight
    }

    const h = (box, t, hint) => { box.append(el("h3", "hs-h", t)); if (hint) box.append(el("p", "hs-hint", hint)); };
    const tile = (on, label, fn, kids) => { const b = btn("hs-tile" + (on ? " on" : ""), null, fn); b.setAttribute("aria-pressed", String(on)); kids.forEach((k) => b.append(k)); b.append(el("span", "hs-tn", label)); return b; };
    const pv = (theme, bg, fx) => {
        const p = el("span", "lpv hs-pv"); p.style.background = gradOf(theme || "navy");
        if (bg) p.append(el("span", "stagebg pv-" + bg));
        if (fx && fx !== "none") p.append(el("span", "hs-pvfx", effectSample(fx).split(" ")[0]));
        return p;
    };

    function charTab(box) {
        Hl.charTab(box, ch, { me: ch.me,
            pick(lk) { ch.lk = lk; lookNow(); draw(); },
            part(i) { ch.part = i; draw(); lookNow(); } });
    }
    function looks(box) {
        h(box, "Quick looks", "One tap sets the colors, background and effect together. Change any part after.");
        PRESET_GROUPS.forEach((g) => {
            box.append(el("p", "hs-sub", g));
            const grid = el("div", "hs-grid");
            LOOK_PRESETS.filter((p) => p[6] === g).forEach((p) => grid.append(tile(cur.pre === p[0], p[1], () => { Object.assign(cur, { pre: p[0], th: p[2], bg: p[3], fx: p[5] }); preview(); draw(); }, [pv(p[2], /^pd-/.test(p[3]) ? "pd-all" : p[3], p[5])])));
            box.append(grid);
        });
    }
    function colors(box) {
        h(box, "Page colors", "The color behind everything.");
        const g = el("div", "hs-swatches");
        LOOK_THEMES.forEach(([k, name]) => { const b = btn("hs-sw" + (cur.th === k ? " on" : ""), null, () => set("th", k), name); b.setAttribute("aria-pressed", String(cur.th === k)); const d = el("span", "hs-dot"); d.style.background = gradOf(k); b.append(d, el("span", "hs-swn", name)); g.append(b); });
        box.append(g);
        h(box, "Accent", "Buttons, tabs and highlights.");
        const a = el("div", "hs-swatches");
        ACCENTS.forEach(([k, name, c]) => { const b = btn("hs-sw" + (cur.acc === k ? " on" : ""), null, () => set("acc", k), name); b.setAttribute("aria-pressed", String(cur.acc === k)); const d = el("span", "hs-dot"); d.style.background = c; b.append(d, el("span", "hs-swn", name)); a.append(b); });
        box.append(a);
    }
    function bgTab(box) {
        h(box, "Background", "Patterns and real photos, the same ones as the class board.");
        const first = el("div", "hs-grid");
        first.append(tile(cur.bg === "", "Photo of the day (hub)", () => set("bg", ""), [pv("navy", "", "")]));
        first.lastChild.querySelector(".lpv").classList.add("hs-pvday");
        DAILY_PHOTOS.slice(0, 1).forEach(([k, n]) => first.append(tile(cur.bg === k, n + " (board)", () => set("bg", k), [pv(cur.th, "pd-all", "")])));
        box.append(first);
        box.append(el("p", "hs-sub", "Patterns"));
        const pat = el("div", "hs-grid");
        LOOK_BGS.forEach(([k, n]) => pat.append(tile(cur.bg === k, n, () => set("bg", k), [pv(cur.th, k, "")])));
        box.append(pat);
        box.append(el("p", "hs-sub", "Photos"));
        const chips = el("div", "hs-chips");
        const groups = PHOTO_SECTIONS.flatMap((s) => s[1]);
        if (!st.group) { const g = (LOOK_PHOTOS.find((p) => p[0] === cur.bg) || [])[2]; st.group = g || groups[0][0]; }
        groups.forEach(([k, n]) => { const b = btn("hs-chip", n, () => { st.group = k; draw(); }); b.setAttribute("aria-pressed", String(st.group === k)); chips.append(b); });
        box.append(chips);
        const ph = el("div", "hs-grid photos");
        LOOK_PHOTOS.filter((p) => p[2] === st.group).forEach((p) => ph.append(tile(cur.bg === p[0], p[1], () => set("bg", p[0]), [pv(cur.th, p[0], "")])));
        box.append(ph);
        box.append(el("p", "hs-credit", "Photos from Unsplash, Pexels and Wikimedia Commons. Photographers are named in the Board Builder."));
    }
    function fxTab(box) {
        h(box, "Falling effect", "A few slow shapes drift down behind your page.");
        const g = el("div", "hs-grid fx");
        EFFECTS.forEach(([k, n]) => { const t = tile(cur.fx === k, n, () => set("fx", k), [el("span", "hs-fxs", k === "none" ? "—" : effectSample(k))]); g.append(t); });
        box.append(g);
        if (cur.fx !== "none") {
            h(box, "How many");
            const a = el("div", "hs-chips");
            FX_AMOUNTS.forEach(([n, label]) => { const b = btn("hs-chip", label, () => { cur.fxn = n; preview(); draw(); }); b.setAttribute("aria-pressed", String(cur.fxn === n)); a.append(b); });
            box.append(a);
        }
    }
    function stkTab(box) {
        h(box, "Stickers", "Tap one to add it to the top of your page, then drag it where you want. " + cur.stk.length + " of " + MAX_STK + ".");
        if (st.sel >= 0 && cur.stk[st.sel]) {
            const s = cur.stk[st.sel], bar = el("div", "hs-selbar");
            bar.append(el("span", "hs-selv", s.v));
            const act = (ic, title, fn) => { const b = btn("hs-act", null, () => { fn(); preview(); draw(); }, title); b.append(svgI(ic)); return b; };
            bar.append(act("smaller", "Smaller", () => { s.s = r1(Math.max(0.5, s.s - 0.25)); }), act("bigger", "Bigger", () => { s.s = r1(Math.min(2.5, s.s + 0.25)); }),
                act("turn", "Turn", () => { s.r = s.r >= 30 ? -30 : s.r + 15; }), act("del", "Remove", () => { cur.stk.splice(st.sel, 1); st.sel = -1; }));
            const done = btn("hs-chip", "Done", () => { st.sel = -1; preview(); draw(); }); bar.append(done);
            box.append(bar);
        }
        const chips = el("div", "hs-chips");
        SETS.concat([["Words", "w", KID_WORDS]]).forEach(([name]) => { const b = btn("hs-chip", name, () => { st.set = name; draw(); }); b.setAttribute("aria-pressed", String(st.set === name)); chips.append(b); });
        box.append(chips);
        const [, t, list] = SETS.concat([["Words", "w", KID_WORDS]]).find((x) => x[0] === st.set) || SETS[0];
        const g = el("div", "hs-stkgrid" + (t === "w" ? " words" : ""));
        const full = cur.stk.length >= MAX_STK;
        list.forEach((v) => {
            const b = btn("hs-stkpick", null, () => {
                if (cur.stk.length >= MAX_STK) return;
                const n = cur.stk.length;
                cur.stk.push({ t, v, x: r1(8 + ((n * 37) % 84)), y: r1(14 + ((n * 23) % 62)), s: t === "w" ? 1 : 1.2, r: t === "w" ? -4 : 0 });
                st.sel = cur.stk.length - 1; preview(); draw();
            }, "Add " + v);
            b.disabled = full; b.append(face({ t, v })); g.append(b);
        });
        box.append(g);
        if (full) box.append(el("p", "hs-hint", "That's the most. Pick one on your page and remove it to add another."));
    }
    function cardTab(box) {
        h(box, "Card style", "How your assignment and stats cards look.");
        const g = el("div", "hs-cards");
        CARDS.forEach(([k, n, how]) => {
            const b = btn("hs-cardpick c-" + k + (cur.card === k ? " on" : ""), null, () => set("card", k)); b.setAttribute("aria-pressed", String(cur.card === k));
            const m = el("span", "hs-cardmini"); m.append(el("i"), el("b"), el("u"));
            b.append(m, el("span", "hs-tn", n), el("small", null, how)); g.append(b);
        });
        box.append(g);
    }

    draw(); preview();
    requestAnimationFrame(() => wrap.classList.add("in"));
    const f = panel.querySelector(".hs-tab, [role=tab][aria-selected=true]"); if (f) f.focus({ preventScroll: true });
    return { close, redraw: () => { if (!closed) { draw(); lookNow(); } } };
}
