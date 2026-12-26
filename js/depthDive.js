/* ==========================================
   Anchor Board — Depth Finder, the full screen dive (Dec 22 2026; Eddie: more immersive, on the full screen).
   The whole window is the ocean (js/depthSea.js). The words sit on the water, one thing at a time, and leave it while the
   sub falls. What a student types decides how far: js/depthCore.js judges it, this file only shows it.

   launch -> ask -> (dive) -> landed -> ask ... seven times -> end. A wrong answer stays on ask with what they typed.

   startDive(root, o) -> { stop(), over() }
   root: the fixed box over the page (js/hubDepth.js makes it and takes it away).
   Nothing in here may hold a student: a dive can be hurried, it ends even if the picture stalls, the words work with no
   picture at all, a prompt can be given up for its answers, and anything unforeseen ends in trouble(), which has the way out.
   o: { ctx (key, lk(), add(run), xpFor(n), cl()), stds() -> { now, old }, bank (js/freshAll.js, or null when it didn't load),
        bests() -> { <standard>: feet }, given() -> { std, done } or null (a dive their teacher gave them), full (the browser's
        full screen), best (feet), leave() }

   Round 2 (Dec 22): every other prompt has one right answer (typed, or picked from four). A right first try soon after
   reading adds a little depth; that clock only runs on the prompt itself, and stops while they work it out on the slate
   (js/depthSlate.js: a small one hung from the sub, and Bigger). A dive can be on one standard, with its own best.
========================================== */
import * as D from "./depthCore.js?v=3";
import { topicOf } from "./findCore.js?v=2";
import * as Buddy from "./buddy.js?v=2";
import { makeSea } from "./depthSea.js?v=3";
import { LIFE, draw as drawLife } from "./depthLife.js?v=1";
import { makeSound } from "./depthSound.js?v=2";
import { makeSlate } from "./depthSlate.js?v=27";
import { el, btn as plainBtn, ls, icon as hubIcon, math, listOf, backTo } from "./hubClimb.js?v=30";

const NS = "http://www.w3.org/2000/svg", MAX = 36000, num = (n) => Math.round(n || 0).toLocaleString("en-US"), FT = (n) => num(n) + " ft";
const ICON = { shut: '<path d="M6 6l12 12M18 6 6 18"/>', on: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>', off: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/>', full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', down: '<path d="M12 4v15M5 12l7 7 7-7"/>', next: '<path d="M4 12h15M12 5l7 7-7 7"/>', pen: '<path d="M4 20l1-4.2L16.6 4.2a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19z"/><path d="m14.5 6.5 3 3"/>', tick: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', swap: '<path d="M7 4v14M3 14l4 4 4-4M17 20V6M13 10l4-4 4 4"/>', book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2 2 0 0 0 6 22h14v-4"/>' };
const icon = (k) => { if (!ICON[k]) return hubIcon(k); const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICON[k]; return s; };
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** What they typed, the way it's written on paper. */
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", sup = (t) => [...t].map((c) => (c === "-" || c === "−" ? "⁻" : SUP[+c])).join("");
export const pretty = (t) => String(t || "").replace(/<=/g, "≤").replace(/>=/g, "≥").replace(/sqrt/gi, "√").replace(/\bpi\b/gi, "π").replace(/\^\(?([-−]?\d+)\)?/g, (_, n) => sup(n)).replace(/\*/g, "×").replace(/(^|[^\d.{}])(\d+)\/(\d+)(?![\d.⁰¹²³⁴-⁹])/g, "$1{$2/$3}").replace(/(^|[-−+×÷=<>≤≥,(])(\s*)\((\{\d+\/\d+\})\)(?![⁻⁰¹²³⁴-⁹])/g, "$1$2$3").replace(/-/g, "−").replace(/\s*([=<>≤≥])\s*/g, " $1 ").replace(/([\dxπ)}|⁰¹²³⁴-⁹])\s*([+−×÷])\s*/g, "$1 $2 ").replace(/,\s*/g, ", ").trim();
/* The zone's name inside a sentence. */
const inZone = (ft) => { const z = D.zoneOf(ft); return "the " + z.toLowerCase().replace(/^the /, ""); };
/* The keys a school keyboard has no plain key for. A Chromebook gets only these; a phone gets the whole pad. */
const AWKWARD = /[×÷^√π≤≥|]/, NAMES = { "^": "Power", "-": "Minus or negative", "/": "Fraction bar", "×": "Times", "÷": "Divided by", "√": "Square root", "π": "Pi", "≤": "Less than or equal to", "≥": "Greater than or equal to", "|": "Absolute value bar", x: "x", ",": "Comma", ".": "Decimal point", "(": "Open parenthesis", ")": "Close parenthesis", del: "Delete" };

export function startDive(root, o) {
    const ctx = o.ctx, still = () => matchMedia("(prefers-reduced-motion: reduce)").matches, touch = !matchMedia("(hover: hover) and (pointer: fine)").matches;
    const wideQ = matchMedia("(min-width: 820px) and (min-aspect-ratio: 1/1), (max-height: 520px) and (min-aspect-ratio: 1/1)"), LOG = ctx.key + ":depthlog", ids = new Set(LIFE.map((x) => x.id));
    let seen = new Set((ls.get(LOG) || []).filter((x) => ids.has(x))), best = +o.best || 0;
    let d = null, j = null, st = "launch", text = "", at = 0, dead = false, sent = false, fresh = [], met = [], xp = 0, scene = null, sea = null, timers = [], over = null, zoneName = "", oldBest = 0, capAt = 0, near = [], tried = [], blur = 0, hitAt = 0, landAt = 0, fallAt = 0, hurried = false, secs = 0, clockAt = 0, only = "", speed = 0, slowing = false, vw = 1, vh = 1, numW = 0, numT = 0, numB = 0;
    /* Every tap and key goes through this, so a fault shows a way out and not a frozen sea. */
    const safe = (f) => (...a) => { try { const r = f(...a); if (r && r.catch) r.catch(trouble); return r; } catch (e) { trouble(e); } }, btn = (cls, t, f) => plainBtn(cls, t, safe(f));

    /* ---------- the parts that stay up ---------- */
    root.removeAttribute("style"); root.className = "dive";
    const world = el("div", "dv-world"), veil = el("div", "dv-veil"), rail = el("div", "dv-rail"), top = el("div", "dv-top"), count = el("div", "dv-count"), caps = el("div", "dv-caps"), stage = el("div", "dv-stage"), said = el("p", "dv-said");
    [world, veil, rail, count, caps].forEach((n) => n.setAttribute("aria-hidden", "true")); said.setAttribute("role", "status"); said.setAttribute("aria-live", "polite");
    root.append(world, veil, rail, count, caps, stage, top, said);
    const snd = makeSound(), later = (f, ms) => { const t = setTimeout(() => { timers = timers.filter((x) => x !== t); if (!dead) try { f(); } catch (e) { console.error(e); } }, ms); timers.push(t); return t; };
    const say = (t) => { said.textContent = ""; later(() => { said.textContent = t; }, 60); };

    const shut = btn("dv-ib dv-shut", null, () => askLeave()), pips = el("div", "dv-pips"), tools = el("div", "dv-tools"), bigger = btn("dv-ib dv-full", null, () => { o.full.enter(); back(); }), noise = btn("dv-ib dv-snd", null, () => { snd.set(!snd.on()); snd.start(); snd.depth(at); snd.tap(); showSound(); back(); });
    shut.append(icon("shut"), el("span", null, "Leave")); shut.setAttribute("aria-label", "Leave the dive"); bigger.append(icon("full"), el("span", null, "Full screen")); tools.append(bigger, noise); top.append(shut, pips, tools);
    const showSound = () => { const on = snd.on(); noise.replaceChildren(icon(on ? "on" : "off"), el("span", null, on ? "Sound on" : "Sound off")); noise.setAttribute("aria-label", "Sound"); noise.setAttribute("aria-pressed", on ? "true" : "false"); };
    /* A button up here takes the typing place; it goes back so the next key is part of the answer. */
    const back = () => { if (!touch && st === "ask") { const i = root.querySelector(".dv-in"); if (i) i.focus({ preventScroll: true }); } };
    const showFull = () => { bigger.hidden = !o.full.can || o.full.on() || window.innerHeight >= screen.height - 2; };

    /* The rail: the whole ocean down the side, true to scale. */
    const line = el("i", "dv-rl"), done = el("i", "dv-rd"), here = el("i", "dv-rh"), rec = el("i", "dv-rb"), stops = el("div", "dv-rs"); rail.append(line, done);
    for (let f = 0; f <= 35000; f += 5000) { const k = el("i", "dv-rt" + (f % 10000 ? "" : " big"), f % 10000 ? null : f ? num(f) : "0 ft"); k.style.top = f / MAX * 100 + "%"; rail.append(k); }
    rec.append(el("span", null, "Best")); rail.append(rec, stops, here);
    /* The depth counter. One box a digit, so the number doesn't shake while it rolls, and only a digit that changed is written. */
    const cells = [..."00,000"].map((c) => el("i", c === "," ? "c" : "", c)), dig = el("div", "dv-dig"), zn = el("div", "dv-zn"); dig.append(...cells, el("em", null, "ft")); count.append(zn, dig);
    let railH = 0;
    function roll(ft) {
        const t = String(Math.max(0, Math.min(99999, Math.round(ft)))).padStart(5, "0"), s = t.slice(0, 2) + "," + t.slice(2), lead = 5 - String(+t).length;
        for (let i = 0, n = 0; i < 6; i++) { const c = cells[i], hide = i === 2 ? lead > 1 : n < lead; if (i !== 2) n++; if (c._t !== s[i]) c.textContent = c._t = s[i]; if (c._h !== hide) { c._h = hide; c.hidden = hide; numW = 0; } }
        const y = Math.min(1, ft / MAX); if (!ft !== !!count._0) { count._0 = !ft; count.classList.toggle("zero", !ft); } here.style.transform = "translateY(" + (y * railH).toFixed(1) + "px)"; done.style.transform = "scaleY(" + y.toFixed(4) + ")"; at = ft;
    }
    /** The shade behind the words is the color of the water they are in: blue near the top, black below, and fainter where the water is dark by itself. */
    function tint(ft) { const k = Math.min(1, ft / 2600), c = [[3, 44, 104], [3, 11, 30]], m = c[0].map((v, i) => Math.round(v + (c[1][i] - v) * k)); veil.style.setProperty("--w", m.join(",")); veil.style.setProperty("--shade", (1 - Math.min(1, ft / 4000) * 0.45).toFixed(2)); }
    const setBest = () => { rec.hidden = !mark(); rec.style.top = mark() / MAX * 100 + "%"; };
    function showPips() {
        const n = d ? d.plan.length : 7; pips.replaceChildren(); pips.setAttribute("role", "img"); pips.setAttribute("aria-label", d ? "Prompt " + Math.min(n, d.i + 1) + " of " + n : ""); stops.replaceChildren(); let sum = 0;
        for (let i = 0; i < n; i++) { const x = d && d.done && d.done[i], p = el("i", x ? (x.ft ? "got" : "none") : d && i === d.i ? "now" : ""); if (x && x.ft) p.style.setProperty("--k", Math.min(1, x.ft / 5000).toFixed(2)); pips.append(p); if (x) { sum += x.ft; const s = el("i"); s.style.top = sum / MAX * 100 + "%"; stops.append(s); } }
    }

    /* ---------- the sea ---------- */
    /* Stands in when the ocean can't be drawn at all: plain water, and every dive still arrives. */
    const noSea = () => ({ dive: () => new Promise((r) => later(r, 700)), look() {}, miss() {}, cheer() {}, destroy() {} });
    const tell = (k, ...a) => { try { if (sea) sea[k](...a); } catch (e) { console.error(e); } };   // the picture is never worth stopping for
    function newSea(ft) {
        if (sea) sea.destroy(); sea = null; world.replaceChildren();
        try {
            sea = makeSea(world, { ft, best: mark(), reduce: still(), seen: [...seen] }); sea.on("tick", (e) => { roll(e.ft); snd.depth(e.ft); const v = Math.abs(e.v) || 0; slowing = v < speed; speed = v; }); sea.on("meet", meet); sea.on("paint", () => { names(); slate.ropes(); });
            sea.on("zone", (e) => { zoneName = e.name; zn.textContent = e.name; numW = 0; if (st === "dive") { zn.classList.remove("new"); void zn.offsetWidth; zn.classList.add("new"); } });
        } catch (e) { console.error(e); world.replaceChildren(); sea = noSea(); }
        try { if (sea.buddy) sea.buddy(Buddy.svg(ctx.lk() || {}, { size: 150 })); } catch (e) { console.error(e); }
        zoneName = D.zoneOf(ft); zn.textContent = zoneName; roll(ft); tint(ft);
    }
    /** Something came into view. The first time ever it goes in their log. */
    function meet(e) {
        const x = LIFE.find((l) => l.id === e.id); if (!x || dead) return; if (!met.includes(x.id)) met.push(x.id);
        const isNew = !seen.has(x.id); if (isNew) { seen.add(x.id); fresh.push(x); ls.set(LOG, [...seen]); } if (st === "dive" && !still()) near.push({ x, isNew });
    }
    /* Names on the way down. A name belongs to its thing: it is carried along with it (sea.where), and goes when the thing
       does. Two at once at the most, never over the depth, the sub or each other, and only when it will be there long
       enough to read, which leaves out the fastest part of a long plunge. */
    const hits = (a, x, y, w, h) => a._x < x + w + 8 && x < a._x + a._w + 8 && a._y < y + h + 10 && y < a._y + a._h + 10;
    function clear(x, y, w, h, me) {
        if (x < (isWide() ? 34 : 24) || x + w > vw - 8 || y < 6 || y + h > vh - 6) return false; if (!numW) { numW = Math.max(count.offsetWidth, dig.offsetHeight / 0.92 * (0.62 * String(Math.round(total())).length + 0.85)) + 14; numT = count.offsetTop - 14; numB = count.offsetTop + count.offsetHeight + 14; }   // as wide as the number will be when it stops
        if (x + w > vw - numW - 14 && y + h > numT && y < numB) return false;
        for (let c = caps.firstChild; c; c = c.nextSibling) if (c !== me && !c._off && hits(c, x, y, w, h)) return false; return true;
    }
    const offSub = (x, y, w, h) => { const q = sea.where("sub"); return !q || Math.abs(x + w / 2 - q.x * vw) > (w + q.wide * vw) / 2 + 8 || y > q.bot * vh + 8 || y + h < q.top * vh - 8; };
    const drop = (c) => { if (c._off) return; c._off = true; c.style.transition = "opacity .16s"; c.style.opacity = "0"; later(() => c.remove(), 170); };
    function names() {
        if (st !== "dive" || !sea || !sea.where || !(caps.firstChild || near.length)) return; const v = Math.max(1, speed); let up = 0;
        for (let c = caps.firstChild, n; c; c = n) { n = c.nextSibling; if (c._off) continue; const p = sea.where(c._id), x = p && p.x * vw + c._dx, y = p && p.y * vh + c._dy; if (!p || !clear(x, y, c._w, c._h, c) || !offSub(x, y, c._w, c._h)) { drop(c); continue; } up++; c._x = x; c._y = y; c.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)"; }
        const now = performance.now(); if (up >= 2 || !near.length || now - capAt < 320) return;
        for (let i = near.length - 1; i >= 0; i--) { const p = sea.where(near[i].x.id); if (!p || p.y < 0.1) { near.splice(i, 1); continue; } if ((p.y - 0.06) * 1200 / v < (slowing ? 0.42 : 0.8)) continue; if (name(near[i], p)) { near.splice(i, 1); capAt = now; return; } }
    }
    /** Beside its thing where there is room, right or left, or just under it. */
    function name({ x, isNew }, p) {
        const c = el("div", "dv-cap"), t = el("div"), half = (p.wide || 0.1) * vw / 2 + 8, low = (p.bot - p.y) * vh + 4; t.append(el("b", null, x.name), el("span", null, FT(x.ft))); c.append(t); c.style.cssText = "left:0;top:0;visibility:hidden"; caps.append(c); const w = c.offsetWidth, h = c.offsetHeight, X = p.x * vw, Y = p.y * vh;
        const all = [[half, -h / 2], [-half - w, -h / 2], [-w / 2, low], [Math.max(40 - X, -w / 2), low], [Math.min(vw - 12 - w - X, -w / 2), low]], rise = (isWide() ? 1 : 0.5) * Math.min(speed * (slowing ? 0.45 : 0.8), 700) / 1200 * vh + vh * 0.03, good = ([a, b]) => clear(X + a, Y + b, w, h, c) && offSub(X + a, Y + b - rise, w, h + rise);   // rise: where the next moment takes it, so a name is not up for a blink
        const lone = ([a, b]) => !LIFE.some(({ id }) => { const q = id !== x.id && sea.where(id); return q && Math.abs(q.x * vw - X - a - w / 2) < (q.wide * vw + w) / 2 + 16 && q.top * vh < Y + b + h + 6 && q.bot * vh > Y + b - 6; });   // not across or right beside some other thing, met yet or not, or it names the wrong one
        const spot = all.findIndex((q) => good(q) && lone(q)); if (spot >= 0) [c._dx, c._dy] = all[spot];
        if (spot < 0) { c.remove(); return false; } c._id = x.id; c._w = w; c._h = h; c._x = X + c._dx; c._y = Y + c._dy; c.classList.toggle("r", spot === 1); c.style.cssText = "left:0;top:0;transform:translate(" + c._x.toFixed(1) + "px," + c._y.toFixed(1) + "px)"; if (isNew) snd.find(); later(() => { c._off = true; c.remove(); }, 2100); return true;
    }
    /** Where the sub hangs: the open water beside or above the words, whatever size the words turned out to be. */
    function aim(ms) {
        if (!sea || dead) return; const W = root.clientWidth, H = root.clientHeight, w = isWide(); let x = 0.5, y = 0.45, zoom = 1;
        if (st === "launch") { x = w ? 0.72 : 0.5; y = w ? 0.6 : 0.52; zoom = w ? 1.3 : 1.1; }   // css/depth.css sets the title on the sky and the words in the water by these
        else if (st === "dive") { x = w ? 0.44 : 0.5; y = w ? 0.42 : 0.44; zoom = w ? 1.1 : 1; }
        else if (slate.size() === "big") { const b = scene.querySelector(".sl-port"); if (b.offsetWidth) { x = (b.offsetLeft + b.offsetWidth / 2) / W; y = (b.offsetTop + b.offsetHeight / 2) / H; } zoom = w ? 0.62 : 0.4; }
        else if (slate.size() && w) { x = 0.73; y = 0.15; zoom = 0.62; }
        else {
            const pad = scene && scene.querySelector(".dv-pad"), first = scene && scene.querySelector(".dv-words");
            if (w && scene && scene.classList.contains("haspic")) { x = 0.86; y = 0.36; zoom = 0.72; }
            else if (w) { x = 0.76; y = pad ? Math.max(0.2, (pad.offsetTop / H) * 0.55) : 0.42; zoom = pad ? 0.8 : 1.12; }
            else { const free = (first ? first.getBoundingClientRect().top - root.getBoundingClientRect().top : H * 0.3); y = Math.max(0.12, (58 + free) / 2 / H); x = free < 190 ? 0.32 : 0.5; zoom = Math.max(0.55, Math.min(1, (free - 50) / 190)); veil.style.setProperty("--wt", Math.round(free) + "px"); }
        }
        tell("look", { x, y, zoom }, ms == null ? 900 : ms);
    }

    /** Words taller than the window scroll; the rest stay centered and never clip a glow. */
    const tall = () => { const w = scene && st === "ask" && scene.querySelector(".dv-words"), k = w && w.querySelector(".dv-k"); if (!w) return; w.classList.remove("tall"); if (k) { k.classList.remove("by"); if (!isWide() && at && k.offsetTop < 104) k.classList.add("by"); }   /* a long prompt on a small phone starts up beside the depth */ if (isWide() ? w.scrollHeight > w.clientHeight + 2 : w.offsetTop < 54) w.classList.add("tall"); };
    const slate = makeSlate({ root, touch, btn, wide: () => isWide(), tight: () => isWide() && root.dataset.pic === "1" && root.clientWidth < 1180, sub: () => (sea && sea.where ? sea.where("sub") : null), moved: () => { if (dead) return; vw = root.clientWidth; tall(); aim(500); const i = scene && scene.querySelector(".dv-in"); if (i && !touch) i.focus({ preventScroll: true }); } });

    /* ---------- the words ---------- */
    /** The words on now rise away with the water, and the next ones come up from below. */
    function show(name, node) {
        if (scene) { const was = scene; was.classList.add("out"); was.inert = true; later(() => was.remove(), still() ? 0 : 480); }
        if (name !== "ask") slate.off(); scene = node; root.dataset.st = st = name; if (!node) return; node.classList.add("dv-scene", "dv-" + name); stage.append(node); [...node.querySelectorAll("[data-i]")].forEach((n) => n.style.setProperty("--i", n.dataset.i)); fit(true);
    }
    const step = (n, i) => { n.dataset.i = i; return n; };
    const focus = (q) => { if (over) return; const n = scene && scene.querySelector(q); if (n) n.focus({ preventScroll: true }); };

    /* ---------- what a dive is on: everything the class has marked, or one standard with its own best ---------- */
    const bests = Object.assign({}, o.bests ? o.bests() : null), canGo = (x) => D.canDive(x, o.bank), given = () => { const g = o.given ? o.given() : null; return g && canGo(g.std) ? g : null; }, topic = (x) => topicOf(x) || x, one = !!(ctx.one && ctx.one());   // one: game work, their teacher's standard and no other
    /** The best to beat on what is picked now. */
    const mark = () => (only ? bests[only] || 0 : best);
    function pickOn(std) { const was = mark(); only = std; if (mark() !== was) newSea(0); launch(); }

    function launch() {
        d = null; showPips(); setBest(); const g = given(), theirs = g && g.std === only, m = mark();
        const s = el("section"), w = el("div", "dv-words"), h = el("h1", "dv-title"); h.append(el("span", null, "Depth"), " ", el("span", null, "Finder")); step(h, 0);
        const go = btn("dv-go", null, begin), f = el("div", "dv-row"), log = btn("dv-quiet dv-log", null, openLog), on = btn("dv-on" + (theirs ? " due" : ""), null, openPick), t = el("span"); go.append(el("span", null, "Dive"), icon("down")); log.append(icon("book"), el("span", null, "Field log"), el("em", null, seen.size + " of " + LIFE.length)); f.append(go, log);
        t.append(el("em", null, theirs ? (g.done ? "From your teacher, done" : "From your teacher") : "Diving on"), el("b", null, only ? topic(only) + " " : "Everything so far")); if (only) t.lastChild.append(el("small", null, only)); if (one) { on.disabled = true; on.append(t); } else { on.append(t, icon("swap"), el("span", "dv-onx", "Change")); on.setAttribute("aria-haspopup", "dialog"); }
        const kinds = only && !D.DEPTH_STDS.includes(only) ? 0 : !o.bank ? 2 : 1, lead = kinds === 0 ? "Seven questions. The harder the math, the deeper you go." : kinds === 2 ? "Seven prompts. Type any answer that works. The more math you put in it, the deeper you go." : "Seven prompts. Some have one right answer, some you make up. Harder math goes deeper.";
        w.append(step(el("p", "dv-lead", lead), 1), step(on, 2), step(f, 3), step(el("p", "dv-was" + (m ? "" : " dv-tip"), m ? (only ? "Your best on this: " : "Your deepest dive: ") + FT(m) : "A quick first try adds a little. The bonus waits while you work it out."), 4)); s.append(h, w); show("launch", s); aim(0); focus(".dv-go"); say("Depth Finder. " + lead + " Diving on " + (only ? topic(only) : "everything so far") + ".");
    }
    /** Pick a dive: the one from their teacher, everything, or any standard the class has marked, each with their best on it. */
    function openPick() {
        if (over) return; const w = el("div", "dv-over dv-book dv-list"), bar = el("div", "dv-bh"), t = el("div"), gone = btn("dv-ib", null, () => over.close()), l = o.stds(), g = given(); w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "Pick your dive"); gone.append(icon("shut"), el("span", null, "Close")); gone.classList.add("dv-bx");
        t.append(el("h2", null, "Pick your dive"), el("p", null, "Each one keeps its own best.")); bar.append(t, gone); w.append(bar); const all = [];
        const item = (std, name) => { const ft = std ? bests[std] || 0 : best, b = btn("dv-it" + (std === only ? " on" : ""), null, () => { over.close(); pickOn(std); }), x = el("span", "n"), bar2 = el("i"); x.append(el("b", null, name), el("em", null, std || "Mixed")); bar2.append(el("i")); bar2.style.setProperty("--k", (ft / MAX).toFixed(3)); b.append(x, el("span", "f", ft ? FT(ft) : "New"), bar2); b.setAttribute("aria-label", name + (std ? ", " + std : "") + ". " + (ft ? "Your best: " + FT(ft) : "New")); if (std === only) b.setAttribute("aria-current", "true"); const li = el("li"); li.append(b); all.push(std); return li; };
        const part = (name, items) => { if (!items.length) return; const s = el("section"), u = el("ul"); s.append(el("h3", null, name)); u.append(...items); s.append(u); w.append(s); };
        if (g) part("From your teacher" + (g.done ? " (done)" : ""), [item(g.std, topic(g.std))]); part("Mix it up", [item("", "Everything so far")]);
        const has = (x) => canGo(x) && !all.includes(x); part("What your class is on now", l.now.filter(has).map((x) => item(x, topic(x)))); part("From before", l.old.filter(has).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).map((x) => item(x, topic(x)))); lay(w, ".dv-it.on");
    }
    function begin() {
        const n = D.newDive(Object.assign(o.stds(true, only), { bank: o.bank, cl: ctx.cl ? ctx.cl() : {}, seed: Math.floor(Math.random() * 2147483646) + 1 }, only && { std: only })); if (!n) { if (only) { pickOn(""); return; } o.leave(); return; }
        d = n; j = null; text = ""; secs = 0; sent = false; fresh = []; met = []; near = []; tried = []; blur = 0; open = -1; slate.wipe(); slate.load(); snd.start(); snd.tap(); snd.depth(0); ask();
    }
    const total = () => D.depthNow(d);

    /* ---------- the words of a prompt: ones they make up are typed like code, one-answer ones are already set ---------- */
    const PIC = D.PIC, qText = (p) => (p.solo ? p.q.replace(PIC, "").replace(/\b([a-z])-(?=[a-z])/g, "$1\u2060-\u2060") : pretty(p.q)), qWords = (p) => qText(p).replace(/§/g, "$").replace(/[{}]/g, "");
    /** The picture of a question, if it has one: a tap makes it as big as the window. side: a square one, which sits beside the answers. */
    function figs(p) {
        const l = p.solo ? p.q.match(PIC) : null; if (!l) return null; const b = btn("dv-pic" + (/\[\[(graph|scatter|angle|map)/.test(l[0]) && l.length < 2 ? " side" : ""), null, () => { if (over) return; const w = el("div", "dv-over dv-zoom"), c = math("div", "dv-zoomed", l.join(" ")), x = btn("dv-go", "Close", () => over.close()); w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "The picture"); w.append(c, x); lay(w, ".dv-go"); }); b.setAttribute("aria-label", "Make the picture bigger"); b.append(math("div", null, l.join(" "))); return b;
    }
    const mine = (p, t) => (!t ? "" : !p.solo ? pretty(t) : p.how.typed ? p.how.pre + pretty(D.given(t)) + p.how.unit : t);

    /* ---------- the quick bonus: a right first try soon after reading. Only the prompt itself is on the clock: not the slate, not a pop-up, not another tab. ---------- */
    function clock(p) {
        if (dead || st !== "ask" || !d || d.plan[d.i] !== p || d.tries || d.best) return; const now = performance.now(), held = !!slate.size() || !!over || document.hidden || !!document.querySelector(".cel"); if (!held) secs += Math.min(1, (now - clockAt) / 1000); clockAt = now;
        const m = scene && scene.querySelector(".dv-quick"); if (m) { const left = D.quickLeft(p, secs), out = left <= 0; m.classList.toggle("held", held && !out); m.classList.toggle("out", out); m.style.setProperty("--left", left.toFixed(3)); const t = held && !out ? "Bonus waiting" : "Quick bonus"; if (m.firstChild.textContent !== t) m.firstChild.textContent = t; }
        later(() => clock(p), 200);
    }

    function ask() {
        const p = d.plan[d.i], again = !!d.best, solo = !!p.solo, picks = solo && !p.how.typed, s = el("section"), w = el("div", "dv-words"), k = el("p", "dv-k"), go = btn("dv-go", null, check), lineBox = el("div", "dv-line"), note = el("div", "dv-note"), foot = el("div", "dv-foot"), long = qWords(p).length, first = !d.tries && !again; s.setAttribute("aria-label", "Prompt " + (d.i + 1) + " of " + d.plan.length);
        j = null; showPips(); k.append(el("b", null, p.name), el("span", null, p.std)); go.append(el("span", null, again ? "Try it" : "Dive"), icon("down")); if (first) { const m = el("span", "dv-quick"), bar = el("i"); m.setAttribute("aria-hidden", "true"); bar.append(el("b")); m.append(el("span", null, "Quick bonus"), bar); m.style.setProperty("--left", D.quickLeft(p, secs)); k.append(m); }
        const worth = solo ? D.ONE[p.lvl] * D.DEPTH.ft : 0, plain = again ? "One try to go deeper. You keep the better one." : picks ? "Pick one. It's worth " + FT(worth) + ", and you get one try." : solo ? "One right answer, worth " + FT(worth) + "." : "Any answer that works counts.";
        note.append(el("span", null, plain)); if (again || (d.tries && !D.stuck(d))) note.append(wayOn()); note.id = "dvNote"; note.style.cssText = "flex:none;align-items:center;row-gap:6px" + (again ? ";margin-bottom:6px" : "");
        const q = math("h2", "dv-q" + (long > 170 ? " xxl" : long > 100 ? " xl" : long > 66 ? " l" : "") , qText(p)), pic = figs(p), side = !!pic && pic.classList.contains("side"), body = side ? step(el("div", "dv-body"), 1) : null; if (side) s.classList.add("haspic"); root.dataset.pic = side ? "1" : ""; let i = null, pre = null, pow = null, sym = null, pad = null, cho = null;
        if (picks) {
            cho = el("div", "dv-cho" + (Math.max(...p.ch.map((c) => c.length)) > 26 ? " long" : "")); cho.setAttribute("role", "group"); cho.setAttribute("aria-label", "Answers"); cho.setAttribute("aria-describedby", "dvNote");
            p.ch.forEach((c, n) => { const b = btn("dv-ch", null, () => choose(n)); b.append(el("i", null, "ABCD"[n]), math("span", null, c)); b.setAttribute("aria-pressed", String(text === c)); cho.append(b); }); go.disabled = !text; lineBox.append(go);
        } else {
            i = el("input", "dv-in"); pre = el("div", "dv-pre"); i.type = "text"; i.value = text; i.maxLength = 40; i.autocomplete = "off"; i.spellcheck = false; i.placeholder = "Your answer"; i.enterKeyHint = "go"; i.setAttribute("autocapitalize", "off"); i.setAttribute("autocorrect", "off"); i.setAttribute("aria-label", "Your answer" + (solo && p.how.unit ? " in" + p.how.unit : "")); if (touch) i.setAttribute("inputmode", "none"); i.setAttribute("aria-describedby", "dvNote");
            if (solo && p.how.pre) lineBox.append(el("span", "dv-fix", p.how.pre.trim())); lineBox.append(i); if (solo && p.how.unit.trim()) lineBox.append(el("span", "dv-fix", p.how.unit.trim()));
            /* Dive power: the ideas in what they have typed so far. It never says if the answer is right. */
            const lamps = {}; if (!solo) { const list = el("ul"); pow = el("div", "dv-pow"); pow.append(el("p", null, "Ways to go deeper"), list); D.ideasIn(p, "").forEach((x) => { const b = el("li", null, null); b.append(el("i"), el("span", null, x.t)); lamps[x.k] = b; list.append(b); }); }
            const showIn = () => { text = i.value; const any = !!text.trim(); go.disabled = !any; pre.replaceChildren(); if (any && (!solo || /[/^]/.test(text))) pre.append(math("span", null, mine(p, text))); i.classList.toggle("long", text.length > 20); if (solo) return; let lit = 0; D.ideasIn(p, text).forEach((x) => { const b = lamps[x.k], was = b.classList.contains("on"); if (x.on) lit++; if (was !== x.on) { b.classList.toggle("on", x.on); if (x.on && !still()) { b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); } } }); pow.style.setProperty("--n", lit); };
            i.oninput = showIn;
            const put = (c) => { let a = i.selectionStart, b = i.selectionEnd; if (a == null) a = b = i.value.length; if (c === "del") { if (a === b) a = Math.max(0, a - 1); c = ""; } if (i.value.length - (b - a) + c.length > 40) return; i.value = i.value.slice(0, a) + c + i.value.slice(b); i.setSelectionRange(a + c.length, a + c.length); showIn(); if (!touch) i.focus({ preventScroll: true }); };
            const key = (c) => { const b = btn("dv-key" + (/\d/.test(c) ? "" : " op") + (c === "del" ? " del" : ""), c === "del" ? null : c === "-" ? "−" : c, () => put(c)); if (c === "^") { const m = el("span", null, "x"); m.append(el("sup", null, "n")); b.replaceChildren(m); } if (c === "del") b.append(icon("del")); b.onpointerdown = (ev) => ev.preventDefault(); if (NAMES[c]) b.setAttribute("aria-label", NAMES[c]); return b; };   // pointerdown: the caret stays where it was
            if (touch) { pad = step(el("div", "dv-pad"), 3); const all = [..."1234567890", ...p.keys, "del"], left = 7 - all.length % 7; pad.append(...all.map(key)); if (left === 1) pad.lastChild.style.gridColumn = "span 2"; go.style.gridColumn = "span " + (left === 1 ? 7 : left); pad.append(go); }
            else { lineBox.append(go); const odd = [...p.keys].filter((c) => AWKWARD.test(c)); if (odd.length) { sym = step(el("div", "dv-sym"), 3); sym.setAttribute("role", "group"); sym.setAttribute("aria-label", "Symbols"); sym.append(...odd.map(key)); } }
            showIn();
        }
        step(lineBox, 2); if (cho) step(cho, 2); if (pre) step(pre, 2); if (pow) step(pow, touch ? 3 : 4); step(k, 0); step(q, 0); if (!side) step(note, 1); if (pic && !side) step(pic, 1);
        /* A square picture stands beside the answers, so both fit without scrolling. */
        const right = side ? el("div", "dv-right") : null, parts = [note, cho, lineBox, pre, sym, foot, pow].filter(Boolean), words = side ? [k, q, body] : [k, q, pic, ...parts].filter(Boolean); if (side) { right.append(...parts); body.append(pic, right); } w.append(...words); s.append(w); if (pad) s.append(pad);
        slate.ask({ s, foot: picks ? lineBox : foot, pad, sym, go, input: i, line: lineBox, cho, ft: FT(at), card: side ? [k, q, body] : [k, q, pic, note, cho, pow].filter(Boolean), home: [[w, words], ...(side ? [[right, parts]] : []), ...(pad ? [[s, [pad]]] : []), [pad || lineBox, [go]]] });
        show("ask", s); tall(); aim(); if (i) { i.focus({ preventScroll: true }); i.setSelectionRange(text.length, text.length); } else if (!touch) root.focus({ preventScroll: true }); say("Prompt " + (d.i + 1) + " of " + d.plan.length + ". " + qWords(p) + " " + plain); if (first) { clockAt = performance.now(); clock(p); }
        if (still()) root.classList.add("calm");
    }
    /** One of four: picked first, then sent with Dive, so a slip of the finger costs nothing. */
    function choose(n) { const p = d.plan[d.i]; if (st !== "ask" || over || !p.solo || p.how.typed || !p.ch[n]) return; text = p.ch[n]; snd.tap(); scene.querySelectorAll(".dv-ch").forEach((b, k) => b.setAttribute("aria-pressed", String(k === n))); scene.querySelector(".dv-go").disabled = false; }
    /** Always a way on. A second go can be let go; a prompt they are stuck on can be traded for its answers. */
    function wayOn() {
        const keep = !!d.best, b = btn("dv-quiet dv-way", keep ? "Keep my " + FT(d.best.ft) : d.plan[d.i].solo ? "Show me how" : "Show me answers", () => { if (st !== "ask") return; if (keep) { onward(); return; } d = Object.assign({}, d, { tries: Math.max(d.tries, D.DEPTH.tries) }); j = { ok: false, why: "", up: 0 }; landed(); });
        b.style.cssText = "min-height:44px;padding:6px 16px;margin-left:-2px;background:rgba(4,16,42,.42);box-shadow:inset 0 0 0 1.5px rgba(211,228,245,.55);font-size:.98rem"; return b;
    }
    /** Not yet: said where they are looking, with what they typed left alone. */
    function notYet() {
        const n = scene.querySelector(".dv-note"), i = scene.querySelector(".dv-in"), cantRead = j.ok === null, solo = !!d.plan[d.i].solo, left = D.triesOf(d.plan[d.i]) - d.tries; n.className = "dv-note say" + (cantRead ? "" : " miss"); n.style.marginBottom = "6px"; n.replaceChildren(math("b", null, pretty(j.why)));
        if (!cantRead) n.append(el("span", null, (at ? "You stay at " + FT(at) + ". " : "") + left + (solo ? " more try, for half the depth." : left === 1 ? " try left." : " tries left."))); if (d.best || d.tries || blur > 1) n.append(wayOn()); void n.offsetWidth; n.classList.add("in");
        say(n.textContent); if (!cantRead) { snd.miss(); tell("miss"); } if (i) { i.focus({ preventScroll: true }); i.setSelectionRange(i.value.length, i.value.length); } tall(); aim(400);
    }
    /* The same answer again is a slip of the Enter key, or a second go left as it was: it is pointed out, and costs nothing. */
    const plainText = (t) => D.tidy(t).replace(/\s+/g, "").toLowerCase();
    async function check() {
        if (st !== "ask" || !text.trim() || over) return; const had = !!d.best, old = had ? d.best.used : [], was = total(), now = plainText(text);
        if (had && now === plainText(d.best.text)) { j = { ok: null, why: "That's the answer you have. Add to it to go deeper." }; notYet(); return; }
        const before = tried.find((x) => x[0] === now); if (before) { j = { ok: null, why: "You tried that one. " + before[1] }; notYet(); return; }
        const r = D.answer(d, text, d.tries || had ? null : secs); d = r.d; j = Object.assign({ had, old, was: text, up: total() - was }, r.j); const m = scene.querySelector(".dv-quick"); if (m && d.tries) m.remove(); if (j.ok === null) blur++; else if (!j.ok) tried.push([now, j.why]);
        if (!j.ok && !(j.ok === false && (had || D.stuck(d)))) { notYet(); return; }
        if (!j.up) { if (!j.ok) { snd.miss(); tell("miss"); } hitAt = performance.now(); landed(); return; }
        const to = total(); tint(to); const ms = still() ? 500 : Math.round(1100 + j.up * 0.68), from = d; near = []; hurried = false; fallAt = performance.now(); capAt = fallAt + 230; if (document.activeElement && root.contains(document.activeElement)) root.focus({ preventScroll: true });
        show("dive", null); aim(700); snd.dive(ms, j.tier); say("Diving."); await fall(to, ms); if (dead || d !== from || st !== "dive") return;
        LIFE.forEach((x) => { if (x.ft > was && x.ft <= to && !met.includes(x.id)) meet(x); });   // a hurried dive, a slow laptop or less motion shows fewer of them, but they went by it all the same
        roll(to); tell("cheer", j.tier); snd.arrive(j.tier); landed();
    }
    /** The way down. It always ends: a picture that stalls (a very slow laptop, a fault) is not waited for. */
    async function fall(to, ms) {
        let there = false; const late = new Promise((r) => { let left = ms + 2200; const wait = () => { if (there) return; if (!document.hidden) left -= 200; if (left <= 0) r(); else later(wait, 200); }; later(wait, 200); });
        try { await Promise.race([sea.dive(to, { ms }), late]); } catch (e) { console.error(e); } there = true; if (dead || st !== "dive") return;
        try { if (sea.state && Math.abs(sea.state().ft - to) > 1) sea.set(to); } catch (e) { console.error(e); }
    }
    /** Enter, Space, a click or a tap on the way down: straight on to the end of this dive. The first half second is left alone, so a double click doesn't throw the dive away. */
    function hurry() {
        const now = performance.now(); hitAt = now; if (st !== "dive" || over || hurried || now - fallAt < 450) return; hurried = true; near = []; [...caps.children].forEach(drop);
        try { if (sea.hurry) sea.hurry(380); else sea.set(total()); } catch (e) { console.error(e); }
    }
    /* A key hit again and again carries on past a screen that has just come up; it waits until there was time to see it. */
    const tooSoon = () => landAt - hitAt < 450 && performance.now() - landAt < 350;

    /* ---------- landed: what it was worth, and why ---------- */
    const examples = (p) => p.ex.map((x) => ({ x, j: D.judge(p, D.typed(x)) })).filter((x) => x.j.ok).sort((a, b) => a.j.ft - b.j.ft);
    const exList = (p) => { const u = el("ul", "dv-ex"); examples(p).forEach((x) => { const r = el("li"); r.append(math("b", null, pretty(x.x)), el("span", null, FT(x.j.ft))); u.append(r); }); return u; };
    /** How a one-answer question is worked out, and what it comes to. */
    const how = (p) => { const b = el("div", "dv-how"), l = el("ol"), pic = figs(p); b.append(el("h2", "dv-h", p.st.length ? "Here's how" : "The answer")); if (pic) b.append(pic); b.append(l, math("p", "dv-ans", p.a)); if (pic && pic.classList.contains("side")) b.classList.add("haspic"); p.st.forEach((x) => { const i = el("li"); i.append(math("span", null, x)); l.append(i); }); return b; };
    function rankMark(pts) { const r = D.rankOf(pts), k = el("p", "dv-rank"), m = el("span", "dv-rk"); for (let i = 1; i <= D.RANKS.length; i++) m.append(el("i", i <= r.n ? "on" : "")); m.setAttribute("aria-hidden", "true"); k.append(m, el("b", null, r.name + " depth")); return k; }
    function thumb(x, w, dark) {
        const c = el("canvas"), k = Math.min(2, window.devicePixelRatio || 1), h = Math.round(w * 0.72); c.width = w * k; c.height = h * k; c.style.width = w + "px"; c.style.height = h + "px"; const g = c.getContext("2d"); g.scale(k, k); g.translate(w / 2, h / 2);
        try { drawLife(g, x.id, 1.2, w * 0.86, { dark: Math.min(1, x.ft / 3300), quality: 1, card: true }); } catch (e) { /* a picture is never worth stopping for */ }
        if (dark) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = dark; g.fillRect(0, 0, c.width, c.height); } c.setAttribute("aria-hidden", "true"); return c;
    }
    function landed() {
        [...caps.children].forEach((c) => c.remove()); landAt = performance.now(); const p = d.plan[d.i], b = d.best; if (ctx.tick) ctx.tick({ g: "depth", q: d.log.concat([["Depth " + p.std, 1, b && b.first ? 1 : 0]]) });   // this prompt counts as soon as they land (send below counts it the same way)
        const more = !!b && !p.solo && !d.deeper && b.pts < 100, last = d.i + 1 >= d.plan.length, s = el("section"), w = el("div", "dv-words"), f = el("div", "dv-row"), next = btn("dv-go", null, onward); next.append(el("span", null, last ? "See your dive" : "Next"), icon("next"));
        if (!b) { const kept = "You lost no depth. " + (at ? "You're still at " + FT(at) + "." : last ? "" : "The next one is a fresh start."); if (p.solo) w.append(step(math("p", "dv-was2", qWords(p)), 0), step(how(p), 1), step(el("p", "dv-fine", kept), 2)); else w.append(...(j.why ? [step(math("p", "dv-lead", pretty(j.why)), 0)] : []), step(el("h2", "dv-h", "These all work"), 0), step(exList(p), 1), step(el("p", "dv-fine", kept), 2)); }
        else {
            const up = j.up, h = el("h2", "dv-big"); h.append(el("b", null, num(up || b.ft)), el("span", null, up ? (j.had ? "ft deeper" : "ft down") : "ft kept")); w.append(step(rankMark(b.pts), 0), step(h, 0), step(math("p", "dv-ans", mine(p, b.text)), 1));
            const t = j.had && !j.ok ? pretty(j.why) + " You keep your first answer." : j.had && !up ? "That works too. Your first answer went deeper, so you keep it." : j.had ? "You added " + listOf(b.used.filter((x) => !j.old.includes(x))) + ". That makes " + FT(b.ft) + " for this prompt." : p.solo ? (b.half ? "Right on the second try, for half the depth." : p.lvl < 3 ? "Right on the first try. Keep that up and harder ones come, worth more." : "Right on the first try, and on a hard one.") : b.used.length ? "You used " + listOf(b.used) + "." : "It works. A short drop, with no extra ideas in it.";
            w.append(step(math("p", "dv-why", t), 1)); if (!j.had && b.quick) w.append(step(el("p", "dv-qb", "Quick bonus: +" + FT(b.quick)), 1));
        }
        f.append(next); if (more) { const m = btn("dv-ghost dv-more", "Go deeper", () => { if (st !== "landed" || tooSoon()) return; j = null; blur = 0; tried = []; text = d.best.text; ask(); }), hint = el("p", "dv-hint"); f.append(m); if (b.more.length) { hint.append(el("b", null, "To go deeper, "), b.more.join(", or ").replace(/(\d)-(?=\d)/g, "$1\u2060-\u2060") + "."); f.append(hint); } } w.append(step(f, 2));
        const news = fresh; fresh = []; if (news.length) w.append(step(newLine(news), 3)); s.append(w); show("landed", s); if (w.scrollHeight > w.clientHeight + 4) { const n = [...w.children].find((x) => x.matches(".dv-h,.dv-big,.dv-how")); if (n) w.insertBefore(f, n.matches(".dv-how") ? n : n.nextSibling); } /* a very short window: the button before the reading, so it is never below the edge */ aim(); focus(".dv-go"); setBest();
        say([...w.children].filter((n) => !n.classList.contains("dv-row")).map((n) => n.textContent).join(". ") + (b ? " You are at " + FT(at) + "." : ""));
    }
    /** New in the log: the deepest one of them, with its fact. */
    function newLine(list) { const x = list.slice().sort((a, b) => (b.fact ? 1 : 0) - (a.fact ? 1 : 0) || b.ft - a.ft)[0], n = el("div", "dv-new"), t = el("div"), h = el("p"); h.append(el("em", null, (list.length > 1 ? list.length + " new" : "New") + " in your log"), el("b", null, x.name)); t.append(h, el("p", null, x.fact || FT(x.ft) + " down.")); n.append(thumb(x, 112), t); return n; }
    function onward() {
        if ((st !== "landed" && st !== "ask") || tooSoon()) return; d = D.next(d); text = ""; secs = 0; slate.wipe(); j = null; blur = 0; tried = []; snd.tap(); if (!d.over) { ask(); return; }
        oldBest = mark(); try { xp = +ctx.xpFor(d.first) || 0; } catch (e) { xp = 0; } best = Math.max(best, d.ft); if (d.std) bests[d.std] = Math.max(bests[d.std] || 0, d.ft); send(); end();
    }
    /** The prompts done go in the Arcade's waiting list, once; one that's answered counts even if they leave before Next. */
    function send() { if (!d || sent) return; if (!d.over && (d.best || D.stuck(d))) d = D.next(d); if (!d.log.length) return; sent = true; try { ctx.add(D.round(d)); } catch (e) { console.error(e); } }

    /* ---------- the end: the whole ocean, and their way down it ---------- */
    /** The next thing down from here: the reason for another dive. */
    function goal(ft) {
        const all = D.ZONES.map((z) => [z[1], inZone(z[1])]).concat(D.MARKS.map((m) => [m[1], "the " + m[2]]), mark() > ft ? [[mark(), only ? "your best on this" : "your deepest dive"]] : [], [[D.DEPTH.floor, "the bottom of the deepest trench"]]).filter((x) => x[0] > ft).sort((a, b) => a[0] - b[0])[0];
        return all ? "Next down: " + all[1] + ", " + FT(all[0] - ft) + " deeper." : "That is the bottom of the deepest trench on Earth. Nothing goes deeper.";
    }
    function end() {
        st = "end"; const s = el("section"), w = el("div", "dv-words"), h = el("h2", "dv-big"), past = D.MARKS.filter((m) => d.ft >= m[1]).pop(), z = inZone(d.ft); h.tabIndex = -1; h.append(el("b", null, num(d.ft)), el("span", null, "ft"));
        const newBest = d.ft > oldBest; w.append(step(el("p", "dv-k2", (newBest ? (oldBest ? (only ? "New best" : "New deepest dive") : "Your first dive") : only ? "This dive" : "You reached") + (only ? ": " + topic(only) : "")), 0), step(h, 0), step(el("p", "dv-lead", !d.ft ? "Still at the surface. Open a stop to see how each one works, then go again." : cap(z) + (past ? ", past the " + past[2] : "") + "." + (newBest && oldBest ? " Your old best was " + FT(oldBest) + "." : "") + " " + goal(d.ft)), 1));
        if (xp) w.append(step(el("p", "dv-xp", "+" + xp + " XP for " + d.first + " right on the first try." + (xp < 5 * d.first ? " Full-speed XP is done for today." : "")), 1));   // fewer than 5 each: the day's full-rate XP ran out partway
        const f = el("div", "dv-row"), again = btn("dv-go", null, () => { newSea(0); begin(); }), log = btn("dv-ghost dv-log", null, openLog); again.append(el("span", null, "Dive again"), icon("down")); log.append(el("span", null, "Field log")); f.append(again, ...(one ? [] : [btn("dv-ghost", "Pick a dive", () => { newSea(0); launch(); openPick(); })]), log, btn("dv-ghost", backTo(ctx), () => o.leave())); w.append(step(f, 2)); s.append(profile(), w); if (newBest) s.classList.add("rec");
        show("end", s); showPips(); setBest(); snd.arrive(newBest ? 3 : 2); h.focus({ preventScroll: true }); say("You reached " + FT(d.ft) + ", " + z + ". " + (xp ? "+" + xp + " XP." : ""));
        later(() => { if (st === "end" && sea) { sea.destroy(); sea = null; } }, 1400);   // the picture covers it now
    }
    const shade = (stops) => "linear-gradient(" + stops.map(([y, c]) => c + " " + y.toFixed(1) + "px").join(",") + ")";
    /** The picture: every foot of the ocean to scale, the way down through it, and a stop for each prompt. Wide on a
        Chromebook (left to right, like a diver's own profile), tall on a phone. Drawn again when the window changes. */
    function profile() {
        const box = el("div", "dv-prof"), wide = isWide(), W = root.clientWidth, H = wide ? root.clientHeight : 0; let sum = 0;
        const list = d.done.map((x, i) => ({ x, i, p: d.plan[i], y: (sum += x.ft) }));
        const T = wide ? Math.max(84, H * 0.14) : 0, R = wide ? H - T - 74 : 1080, Y = (ft) => T + ft / MAX * R, dusk = wide ? [[0, "#081B45"], [T * 0.6, "#1E3D77"], [T - 11, "#4B5583"], [T - 2, "#D9A65A"], [T, "#F2C46D"]] : [[0, "#F2C46D"]];
        box.style.background = shade(dusk.concat([[T, "#2FA3BE"], [Y(660), "#146A9C"], [Y(3300), "#0B2F63"], [Y(9000), "#071B40"], [Y(19700), "#040D22"], [Y(MAX), "#02060F"]])); if (!wide) box.style.height = Y(MAX) + 26 + "px";
        const s = document.createElementNS(NS, "svg"), full = wide ? H : Y(MAX) + 26; s.setAttribute("viewBox", "0 0 " + W + " " + full); s.setAttribute("aria-hidden", "true"); let h = "";
        const txt = (x, y, t, c, end) => '<text x="' + x + '" y="' + y.toFixed(1) + '"' + (end ? ' text-anchor="end"' : "") + ' class="' + c + '">' + t + "</text>";
        const G0 = wide ? 26 : 14, gut = wide ? 138 : 62, side = wide ? 176 : 0;
        D.ZONES.forEach((z, i) => { if (!i) return; h += '<path d="M' + G0 + " " + Y(z[1]).toFixed(1) + "H" + (W - (side || G0)) + '" class="z"/>' + (wide ? txt(G0, Y(z[1]) + 15, z[0], "zt") : txt(W - G0, Y(z[1]) + 15, z[0], "zt", 1)); });
        if (wide) D.MARKS.forEach((m) => { h += '<circle cx="' + (W - G0 - 4) + '" cy="' + Y(m[1]).toFixed(1) + '" r="4" class="mk' + (d.ft >= m[1] ? " got" : "") + '"/>' + txt(W - G0 - 16, Y(m[1]) - 1, m[0], "mt", 1) + txt(W - G0 - 16, Y(m[1]) + 14, FT(m[1]), "mf", 1); });
        const fl = Y(MAX); h += '<path d="M0 ' + full + "V" + (fl - 8) + "Q" + W * 0.14 + " " + (fl - 22) + " " + W * 0.3 + " " + (fl + 4) + "T" + W * 0.62 + " " + (fl + 2) + "T" + W + " " + (fl - 6) + "V" + full + 'Z" class="fl"/>';
        if (oldBest) { const y = Y(oldBest); h += '<path d="M' + (wide ? gut : 14) + " " + y.toFixed(1) + "H" + (W - side - G0) + '" class="ob"/>' + (wide ? txt(W - side - G0, y - 6, "Old best", "ot", 1) : ""); }
        const step1 = wide ? (W - gut - side - 34) / 7 : 0, X = (i) => (wide ? gut + 34 + i * step1 : 34);
        let way = "M" + (wide ? gut - 10 : 34) + " " + Y(0).toFixed(1), px = wide ? gut - 10 : 34, py = Y(0); const seg = [];
        list.forEach((q) => { const x = X(q.i), y = Y(q.y); if (wide) { const m = (x - px) * 0.55; way += "C" + (px + m).toFixed(1) + " " + py.toFixed(1) + " " + (x - m).toFixed(1) + " " + y.toFixed(1) + " " + x.toFixed(1) + " " + y.toFixed(1); } else way += "V" + y.toFixed(1); seg.push([q.y - q.x.ft, q.y, px, x]); px = x; py = y; });
        h += '<path d="' + way + '" class="wg"/><path d="' + way + '" class="way" pathLength="1"/>';
        /* Phones: the labels keep a finger's height apart, with a line back to the true depth. */
        const lab = list.map((q) => Y(q.y)); if (!wide) { let y = -8; lab.forEach((v, i) => { y = Math.max(v - 24, y + 8); lab[i] = y; y += 50; }); lab.forEach((v, i) => { h += '<path d="M34 ' + Y(list[i].y).toFixed(1) + "H50V" + (v + 24).toFixed(1) + 'H74" class="ld"/>'; }); }
        s.innerHTML = h; if (wide && met.length) box.append(company(W, H, seg, Y)); box.append(s);
        const ul = el("ol", "dv-stops"); list.forEach((q) => {
            const li = el("li"), b = btn("dv-stop" + (q.x.ft ? "" : " none"), null, () => pick(q.i)), t = el("span", "t"); if (q.x.text) t.append(math("b", q.p.solo && q.x.text.length > 22 ? "cut" : null, mine(q.p, q.x.text))); else t.append(el("b", null, "Not this time")); t.append(el("em", null, q.x.ft ? "+" + FT(q.x.ft) : "0 ft"));
            b.append(el("i"), t); b.setAttribute("aria-label", "Prompt " + (q.i + 1) + ". " + qWords(q.p) + (q.x.text ? " Your answer: " + mine(q.p, q.x.text).replace(/[{}]/g, "") + ", " + FT(q.x.ft) + "." : " No answer this time.")); b.setAttribute("aria-describedby", "dvPick"); b.setAttribute("aria-expanded", "false"); b.onfocus = () => { if (b.matches(":focus-visible")) pick(q.i, true); };
            if (wide) { li.style.left = X(q.i) + "px"; li.style.top = Y(q.y) + "px"; const low = Y(q.y) - 13, tall = /\{|\//.test(q.x.text) ? 64 : 48; if (low - tall < T + 4 && low > T - 5) b.style.paddingBottom = 13 + low - T + 5 + "px"; let k = 1;   /* a label never sits across the bright line of the surface */ while (q.i + k < 7 && Y(list[q.i + k].y) - Y(q.y) > 62) k++; b.style.maxWidth = Math.floor((q.i + k > 6 ? W - side - G0 - X(q.i) : step1 * k) - 8) + "px"; } else { li.style.left = "72px"; li.style.top = lab[q.i] + "px"; b.style.maxWidth = W - 84 + "px"; } li.style.setProperty("--i", q.i);
            li.append(b); ul.append(li); if (!wide) { const dot = el("i", "dv-dot" + (q.x.ft ? "" : " none")); dot.style.top = Y(q.y) + "px"; box.append(dot); }
        });
        const me = el("div", "dv-me"); me.innerHTML = Buddy.svg(ctx.lk(), { size: 40, face: true }); me.style.left = (wide ? X(6) : 34) + "px"; me.style.top = Y(d.ft) + "px"; if (wide) box.append(me); box.append(ul); return box;
    }
    /** What they met on this dive, small, at its own depth beside the way down. */
    function company(W, H, seg, Y) {
        const c = el("canvas", "dv-co"), k = Math.min(1.5, window.devicePixelRatio || 1); c.width = W * k; c.height = H * k; const g = c.getContext("2d"); let last = -99, n = 0;
        met.map((id) => LIFE.find((x) => x.id === id)).filter((x) => x && x.ft <= d.ft && x.ft > 250).sort((a, b) => a.ft - b.ft).forEach((x) => {
            const s = seg.find((q) => x.ft > q[0] && x.ft <= q[1]), y = Y(x.ft), z = Math.max(46, Math.min(92, (x.w || 30) * 1.5)) * W / 1366; if (!s || y - last < z * 0.56 || y - Y(s[0]) < z * 0.36 || n > 9) return; const u = Math.max(0, Math.min(1, (x.ft - s[0]) / (s[1] - s[0]))), px = s[2] + (s[3] - s[2]) * (0.28 + u * 0.4) - z * 0.58 - 8; if (px - z / 2 < 118) return; last = y; n++;
            g.setTransform(k, 0, 0, k, px * k, (y + z * 0.1) * k); try { drawLife(g, x.id, 1.2, z, { dark: Math.min(1, x.ft / 3300), quality: 1, card: true }); } catch (e) { /* ok */ }
        }); return c;
    }
    /** One stop opened: the prompt, their answer and others that work. On a Chromebook it takes the headline's place. */
    let open = -1;
    function pick(i, keep) {
        if (st !== "end" || (keep && open === i)) return; const box = scene.querySelector(".dv-words"), was = box.querySelector(".dv-pick"); if (was) was.remove(); scene.querySelectorAll(".dv-stop").forEach((b, n) => b.setAttribute("aria-expanded", n === i && open !== i ? "true" : "false"));
        if (open === i) { open = -1; scene.classList.remove("open"); return; } open = i; const x = d.done[i], p = d.plan[i], c = el("div", "dv-pick"), h = el("div", "dv-ph"); c.id = "dvPick";
        const gone = btn("dv-ib", null, () => { const b = scene.querySelectorAll(".dv-stop")[i]; pick(i); if (b) b.focus({ preventScroll: true }); }); gone.append(icon("shut")); gone.setAttribute("aria-label", "Close"); h.append(math("p", "dv-pq", qText(p)), gone); c.append(h);
        if (x.text) { const m = el("p", "dv-pa"); m.append(el("em", null, "Yours"), math("b", null, mine(p, x.text)), el("span", null, FT(x.ft))); c.append(m); } if (p.solo) c.append(el("p", "dv-pk", "How it works"), how(p)); else c.append(el("p", "dv-pk", x.text ? "Others that work" : "Answers that work"), exList(p)); box.append(c); scene.classList.add("open");
        if (!isWide()) { const b = scene.querySelectorAll(".dv-stop")[i].getBoundingClientRect(), t = c.getBoundingClientRect().top; if (b.bottom > t - 10) scene.scrollBy({ top: b.bottom - t + 60, behavior: still() ? "auto" : "smooth" }); }   // the sheet never hides the stop it is about
    }

    /* ---------- on top: the field log, and the leave step ---------- */
    function lay(node, first) {
        const from = document.activeElement; over = { node, close() { if (!over) return; over = null; node.remove(); stage.inert = top.inert = false; if (st === "ask" && !touch) back(); else if (from && root.contains(from) && from !== root) from.focus({ preventScroll: true }); else { focus(".dv-go"); back(); } } };
        stage.inert = top.inert = true; root.append(node); const f = node.querySelector(first); if (f) f.focus({ preventScroll: true });
    }
    function askLeave() {
        const n = d && !sent ? d.log.length + (d.best || D.stuck(d) ? 1 : 0) : 0; if (st === "launch" || st === "end" || !d || (!n && !text.trim() && !d.tries)) { o.leave(); return; } if (over) return;
        const w = el("div", "dv-over dv-leave"), c = el("div", "dv-ask2"), f = el("div", "dv-row"), h = el("h2", null, "Leave the dive?"); w.setAttribute("role", "alertdialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "Leave the dive?");
        f.append(btn("dv-go", "Keep diving", () => over.close()), btn("dv-ghost dv-out", "Leave", () => o.leave())); c.append(h, el("p", null, n ? "Your finished prompts count. You have " + n + "." : "You haven't finished a prompt yet, so there is nothing to save."), f); w.append(c); lay(w, ".dv-go");
    }
    function openLog() {
        if (over) return; const w = el("div", "dv-over dv-book"), bar = el("div", "dv-bh"), t = el("div"), gone = btn("dv-ib", null, () => over.close()); w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "Field log"); gone.append(icon("shut"), el("span", null, "Close")); gone.classList.add("dv-bx");
        t.append(el("h2", null, "Field log"), el("p", null, seen.size ? seen.size + " of " + LIFE.length + " found. The rest are waiting at the depths shown." : "Nothing yet. Things you pass on a dive are kept here.")); bar.append(t, gone); w.append(bar);
        const draws = []; D.ZONES.forEach((z, i) => {
            const to = (D.ZONES[i + 1] || [0, 1e9])[1], list = LIFE.filter((x) => x.ft >= z[1] && x.ft < to); if (!list.length) return; const s = el("section", "dv-bz z" + i), h = el("h3"), g = el("ul"); h.append(el("b", null, z[0]), el("span", null, i ? "from " + FT(z[1]) : "the first 660 ft"));
            list.forEach((x) => { const got = seen.has(x.id), li = el("li", got ? "got" : ""), pic = el("div", "p"); li.append(pic, el("b", null, got ? x.name : FT(x.ft))); if (got) li.append(el("span", null, FT(x.ft)), el("p", null, x.fact)); else li.setAttribute("aria-label", "Not found yet, " + FT(x.ft)); g.append(li); draws.push(() => pic.append(thumb(x, 150, got ? "" : i < 2 ? "rgba(4,22,52,.5)" : "rgba(127,174,221,.17)"))); });
            s.append(h, g); w.append(s);
        });
        lay(w, ".dv-bx"); const some = () => { if (dead || !w.isConnected) return; const t0 = performance.now(); while (draws.length && performance.now() - t0 < 10) draws.shift()(); if (draws.length) requestAnimationFrame(some); }; some();   // a few pictures a frame, so opening it never stalls
    }

    /* ---------- the whole page ---------- */
    /** Side by side when there is room for it. The end picture also needs height: a phone on its side scrolls down it instead. */
    const isWide = () => wideQ.matches && !(st === "end" && root.clientHeight < 560);
    function fit(quick) {
        root.dataset.wide = isWide() ? "1" : ""; railH = rail.clientHeight; vw = root.clientWidth; vh = root.clientHeight; numW = 0; roll(at); if (quick === true) return; tall(); aim(250);
        if (st === "end" && scene) { const p = scene.querySelector(".dv-prof"); if (p) p.replaceWith(profile()); scene.classList.add("set"); }
    }
    let fitT = 0, fullAt = 0; const onSize = () => { clearTimeout(fitT); fitT = setTimeout(() => { if (!dead) { fit(); showFull(); } }, 80); }, onFull = () => { fullAt = Date.now(); showFull(); onSize(); };
    function onKey(ev) {
        if (dead || document.querySelector(".cel")) return; if (ev.key === "Enter" && ev.repeat) { ev.preventDefault(); return; }   // a held Enter would answer and go straight on
        if (ev.key === "Escape") { if (o.full.on() || Date.now() - fullAt < 700) return; ev.preventDefault(); if (over) over.close(); else if (slate.esc()) return; else if (st === "end" && open >= 0) pick(open); else askLeave(); return; }   // the Esc that ends full screen is the browser's, not ours
        if (ev.ctrlKey || ev.metaKey || ev.altKey) return; if (st === "dive" && !over) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); hurry(); } return; } const t = ev.target, on = (q) => !!(t && t.closest && t.closest(q)), inBox = on(".dv-in"); if (on(".sl-paper input,.sl-paper textarea,.sl-paper select")) return;   // words typed on the whiteboard are not the answer
        const p = st === "ask" && !over && d ? d.plan[d.i] : null; if (p && p.solo && !p.how.typed) { const n = /^[1-4]$/.test(ev.key) ? +ev.key - 1 : /^[a-d]$/i.test(ev.key) ? "abcd".indexOf(ev.key.toLowerCase()) : -1; if (n >= 0) { ev.preventDefault(); choose(n); } else if (ev.key === "Enter" && text && (!on("button") || on('.dv-ch[aria-pressed="true"]'))) { ev.preventDefault(); check(); } return; }
        if (ev.key === "Enter" && inBox) { ev.preventDefault(); check(); }
        else if (p && !inBox && ev.key.length === 1 && ev.key !== " ") { const i = scene.querySelector(".dv-in"); if (i) i.focus({ preventScroll: true }); }
    }
    const onDown = () => { if (st === "dive") hurry(); }, onEnd = (ev) => { if (!ev.persisted) send(); };   // the tab closed, or another page: the finished prompts are kept in this browser and go in next time
    /** Something nobody saw coming. Plain words, and the way out in reach; the finished prompts still count. */
    function trouble(e) {
        console.error(e); if (dead) return; if (over) { over.node.remove(); over = null; } stage.inert = top.inert = false; caps.replaceChildren();
        const s = el("section"), w = el("div", "dv-words"), f = el("div", "dv-row"), go = plainBtn("dv-go", backTo(ctx), () => o.leave()); f.append(go); if (d && !d.over) f.prepend(plainBtn("dv-ghost", "Keep diving", () => { try { if (D.stuck(d) || (d.best && d.deeper)) { st = "landed"; hitAt = 0; onward(); } else ask(); } catch (x) { trouble(x); } }));
        w.append(el("h2", "dv-h", "The sub hit a snag"), el("p", "dv-lead", "Something went wrong here, not in your math. Your finished prompts count."), f); s.append(w); stage.replaceChildren(); scene = null; show("landed", s); landAt = 0; go.focus({ preventScroll: true });
    }
    const keyed = safe(onKey); document.addEventListener("keydown", keyed); root.addEventListener("pointerdown", onDown); window.addEventListener("pagehide", onEnd); window.addEventListener("resize", onSize); document.addEventListener("fullscreenchange", onFull); document.addEventListener("webkitfullscreenchange", onFull);
    root.dataset.touch = touch ? "1" : ""; showSound(); showFull();
    const game = {
        over: () => st === "end",
        stop() { if (dead) return; send(); dead = true; timers.forEach(clearTimeout); clearTimeout(fitT); document.removeEventListener("keydown", keyed); root.removeEventListener("pointerdown", onDown); window.removeEventListener("pagehide", onEnd); window.removeEventListener("resize", onSize); document.removeEventListener("fullscreenchange", onFull); document.removeEventListener("webkitfullscreenchange", onFull); try { if (sea) sea.destroy(); } catch (e) { console.error(e); } sea = null; snd.stop(); },
    };
    try { const g = given(); if (g && !g.done) only = g.std; newSea(0); launch(); } catch (e) { game.stop(); throw e; }   // js/hubDepth.js says so and offers to try again
    return game;
}
