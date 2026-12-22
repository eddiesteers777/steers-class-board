/* ==========================================
   Anchor Board — Depth Finder in the Student Hub's Arcade (Dec 22 2026; prompts and judging in js/depthCore.js).
   Seven prompts, each with many right answers. The student types any one that works; the more ideas it uses, the deeper
   the sub goes. No clock. A wrong answer says what it came to; three tries, then examples. After a right answer they can
   try once for a deeper one and keep the better of the two.

   makeDepth(ctx) -> { card(best), view(), active(), busy(), stop() }
   ctx: { key, stds(), add(run), xpFor(rights), redraw() }
========================================== */
import * as Cel from "./hubCelebrate.js?v=3";
import { el, btn, icon, math, listOf } from "./hubClimb.js?v=2";

/* Standards with prompts (js/depthCore.js DEPTH_STDS; tools/hub/depth.test.mjs checks the list), so the Arcade can tell without loading them. */
export const DEPTH_STDS = ["7.2", "7.3", "7.4", "7.5", "7.6", "7.7", "7.8", "7.9", "8.1", "8.2", "8.3", "8.4", "8.5", "8.6", "8.7", "8.9", "8.11", "8.14", "8.16", "8.26", "8.28", "Alg I.5", "Alg I.8", "Alg I.11", "Alg I.17"];
const NS = "http://www.w3.org/2000/svg", FT = (n) => Number(n || 0).toLocaleString("en-US") + " ft";
const SUB = '<g class="dv-dr"><ellipse rx="21" ry="12" fill="#F2B33D"/><rect x="-7" y="-20" width="13" height="10" rx="3" fill="#F2B33D"/><path d="M2-20v-7h7" stroke="#F2B33D" stroke-width="3" fill="none"/><circle cx="9" cy="-1" r="5.5" fill="#081B45" stroke="#FFE3A6" stroke-width="2"/><path d="m-20 0-9-8v16z" fill="#FFE3A6"/></g>';
const ART = '<svg viewBox="0 0 200 110" aria-hidden="true"><path d="M0 18q12-7 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0V110H0z" fill="#2A5BB8"/><path d="M0 44H200V110H0z" fill="#17458F"/><path d="M0 74H200V110H0z" fill="#0B2559"/><path d="M0 110V96l40-10 30 8 34-14 40 12 56-10v28z" fill="#081B45"/><path d="M100 22v26" stroke="#F2B33D" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/><g transform="translate(100 62)">' + SUB + '</g><path d="m124 60 58-14v32z" fill="rgba(255,227,166,.28)"/></svg>';

/** What they typed, the way it's written on paper. */
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", sup = (t) => [...t].map((c) => (c === "-" || c === "−" ? "⁻" : SUP[+c])).join("");
export const pretty = (t) => String(t || "").replace(/<=/g, "≤").replace(/>=/g, "≥").replace(/sqrt/gi, "√").replace(/\bpi\b/gi, "π").replace(/\^\(?([-−]?\d+)\)?/g, (_, n) => sup(n)).replace(/\*/g, "×").replace(/(^|[^\d.{}])(\d+)\/(\d+)(?![\d.⁰¹²³⁴-⁹])/g, "$1{$2/$3}").replace(/-/g, "−").replace(/\s*([=<>≤≥])\s*/g, " $1 ").replace(/([\dxπ)}|⁰¹²³⁴-⁹])\s*([+−×÷])\s*/g, "$1 $2 ").replace(/,\s*/g, ", ").trim();

/* ---------- the picture: the ocean to 36,000 feet, true to scale ---------- */
const H = 470, TOP = 46, Yof = (ft) => TOP + (Math.max(0, Math.min(36000, ft)) / 36000) * (H - TOP - 14);
function sea(D, at, from) {
    const box = el("div", "dv-sea dp-sea"), s = document.createElementNS(NS, "svg"), tone = ["#2F66C4", "#1F4F9E", "#143A7C", "#0C2760", "#071940"]; let h = '<rect width="260" height="' + H + '" fill="#A9CBEE"/>';
    const near = window.innerWidth <= 980, V = 128; s.setAttribute("viewBox", near ? "0 " + Math.max(0, Math.min(H - V, Yof(at) - V / 2)) + " 260 " + V : "0 0 260 " + H);   // narrow screens: a window around the sub s.setAttribute("role", "img"); s.setAttribute("aria-label", "The ocean to 36,000 feet. Your sub is at " + FT(at) + ", in the " + D.zoneOf(at).toLowerCase().replace(/^the /, "") + ".");
    D.ZONES.forEach((z, i) => { h += '<rect y="' + Yof(z[1]) + '" width="260" height="' + (H - Yof(z[1])) + '" fill="' + tone[i] + '"/>'; });
    D.ZONES.forEach((z, i) => { if (i > 1) h += '<text x="250" y="' + (Yof(z[1]) + 15) + '" text-anchor="end" font-size="11.5" font-weight="600" fill="#B9D3EE">' + z[0] + "</text>"; });
    for (let f = 0; f <= 35000; f += 5000) h += '<path d="M0 ' + Yof(f) + 'h9" stroke="#fff" stroke-width="2"/><text x="13" y="' + (Yof(f) + 4) + '" font-size="12" font-weight="700" fill="#fff">' + f.toLocaleString("en-US") + "</text>";
    D.MARKS.forEach((m) => { const y = Yof(m[1]), got = at >= m[1]; h += '<circle cx="247" cy="' + y + '" r="4" fill="' + (got ? "#F2B33D" : "none") + '" stroke="#F2B33D" stroke-width="2"/><text x="238" y="' + (y + 4) + '" text-anchor="end" font-size="11.5" font-weight="600" fill="#FFE3A6">' + m[0] + "</text>"; });
    h += '<path d="M92 ' + TOP + "V" + Yof(at) + '" stroke="#F2B33D" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/><g class="dv-at" style="transform:translate(92px,' + Yof(at) + 'px)">' + SUB + "</g>"; s.innerHTML = h; box.append(s);
    const g = s.querySelector(".dv-at"); if (from != null && from !== at && g.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) g.animate([{ transform: "translate(92px," + Yof(from) + "px)" }, { transform: "translate(92px," + Yof(at) + "px)" }], { duration: 1100, easing: "ease-in-out" });
    return box;
}

export function makeDepth(ctx) {
    const R = el("section", "ar-game cl-game hn-game dp-game");
    let G = null, D = null;   // G: { step: load | fail | play | over, d (the dive), text, j (the last verdict), st: ask | shown, at }

    const mine = () => { const s = ctx.stds() || {}, f = (l) => (l || []).filter((x) => DEPTH_STDS.includes(x)); return { now: f(s.now), old: f(s.old) }; };
    async function open() {
        const me = G = { step: "load" }; Cel.play("tap"); ctx.redraw();
        try { D = D || await import("./depthCore.js?v=1"); } catch (e) { if (G === me) { G.step = "fail"; ctx.redraw(); } return; }
        if (G !== me) return; const d = D.newDive(Object.assign(mine(), { seed: Math.floor(Math.random() * 2147483646) + 1 }));
        G = d ? { step: "play", d, text: "", j: null, st: "ask", at: 0 } : { step: "fail" }; ctx.redraw(); window.scrollTo(0, 0); focus();
    }
    /** The prompts done go in the Arcade's waiting list, once; one that's answered counts even if they leave before Next. */
    function send() { if (!G || !G.d || G.sent) return; if (!G.d.over && (G.d.best || D.stuck(G.d))) G.d = D.next(G.d); if (!G.d.log.length) return; G.sent = true; ctx.add(D.round(G.d)); }
    const leave = () => { send(); G = null; ctx.redraw(); };
    const paint = (from) => { if (R.isConnected) draw(from); else ctx.redraw(); };
    const focus = () => { const i = R.querySelector(".dp-in"); if (i && matchMedia("(hover: hover) and (pointer: fine)").matches) { i.focus({ preventScroll: true }); i.setSelectionRange(i.value.length, i.value.length); } };
    const total = () => G.d.ft + (G.d.best ? G.d.best.ft : 0);
    function check() {
        if (!G || G.step !== "play" || G.st !== "ask" || !G.text.trim()) return;
        const had = !!G.d.best, was = total(), r = D.answer(G.d, G.text); G.d = r.d; G.j = Object.assign({ had, was: G.text, up: total() - was }, r.j);
        if (r.j.ok || (r.j.ok === false && (had || D.stuck(G.d)))) G.st = "shown";
        Cel.play(r.j.ok ? (r.j.tier === 3 ? "win" : "in") : "miss"); G.at = total(); paint(was);
        const m = R.querySelector(".cl-msg"); if (m && window.innerWidth < 900) m.scrollIntoView({ block: "nearest", behavior: "smooth" }); if (G.st === "ask") focus();
    }
    function deeper() { if (!G || G.st !== "shown" || !G.d.best || G.d.deeper) return; G.st = "ask"; G.j = null; paint(); focus(); }
    function nextQ() {
        if (!G || G.step !== "play" || G.st !== "shown") return; G.d = D.next(G.d); G.text = ""; G.j = null; G.st = "ask";
        if (!G.d.over) { paint(); window.scrollTo(0, 0); focus(); return; }
        G.xp = ctx.xpFor(G.d.first); G.step = "over"; send(); Cel.play("win"); ctx.redraw(); window.scrollTo(0, 0);
        if (G.d.first >= 5) setTimeout(() => { const h = R.querySelector(".cl-over"); if (h) Cel.confetti(h, 90); }, 50);
    }

    /* ---------- drawing ---------- */
    function bar(sub) {
        const b = el("div", "ar-gbar"), back = btn("ar-gx", null, leave); back.append(icon("back"), el("span", null, "Arcade")); back.setAttribute("aria-label", "Back to the Arcade");
        const t = el("div", "ar-gtitle"), s = el("div", "ar-gstars dp-ft"); t.append(el("b", null, "Depth Finder"), el("span", null, sub)); s.append(el("b", null, FT(G && G.d ? G.at : 0))); s.setAttribute("aria-label", "Depth " + FT(G && G.d ? G.at : 0)); b.append(back, t, s); return b;
    }
    function draw(from) {
        R.replaceChildren();
        if (G.step === "load" || G.step === "fail") { const c = el("div", "bd-q cl-wait"); c.setAttribute("role", "status"); c.append(el("h3", null, G.step === "load" ? "Getting your sub ready…" : "The prompts didn't load")); if (G.step === "fail") c.append(el("p", "bd-ask", "Check the wifi and try again."), btn("pbtn go ar-act", "Try again", open)); R.append(bar(""), c); return; }
        if (G.step === "over") { R.append(bar("Dive done"), over()); return; }
        const st = el("div", "cl-stage"), side = el("div", "cl-side bd-card dv-side"), q = el("div", "bd-q cl-q"); prompt(q); side.append(sea(D, G.at, from)); st.append(q, side); R.append(bar("Prompt " + (G.d.i + 1) + " of " + G.d.plan.length), st);
    }
    function prompt(q) {
        const d = G.d, p = d.plan[d.i], ask = G.st === "ask", head = el("div", "cl-qh"); head.append(el("span", "cl-std", p.std), el("span", "cl-lv", p.name)); q.append(head, math("div", "cl-text", pretty(p.q)));
        if (ask) {
            q.append(el("p", "hn-ask", d.best ? "One try for a deeper answer. You keep the better one." : "Any answer that works counts. The more math you put in it, the deeper you go."));
            const i = el("input", "dp-in"), pre = el("div", "dp-pre"), go = btn("pbtn go ar-act bd-check", d.best ? "Try it" : "Dive", check);
            i.type = "text"; i.value = G.text; i.maxLength = 40; i.autocomplete = "off"; i.spellcheck = false; i.setAttribute("inputmode", "none"); i.setAttribute("autocapitalize", "off"); i.setAttribute("aria-label", "Your answer"); i.placeholder = "Your answer";
            const show = () => { G.text = i.value; go.disabled = !i.value.trim(); pre.replaceChildren(); if (i.value.trim()) pre.append(math("span", null, pretty(i.value))); };
            i.oninput = show; i.onkeydown = (ev) => { if (ev.key === "Enter") { ev.preventDefault(); ev.stopPropagation(); if (!ev.repeat) check(); } };
            const put = (k) => { let a = i.selectionStart, b = i.selectionEnd; if (a == null) a = b = i.value.length; if (k === "del") { if (a === b) a = Math.max(0, a - 1); k = ""; } if (i.value.length - (b - a) + k.length > 40) return; i.value = i.value.slice(0, a) + k + i.value.slice(b); i.setSelectionRange(a + k.length, a + k.length); show(); };
            const w = el("div", "ar-keys dp-keys"), names = { "^": "Power", "-": "Minus or negative", "/": "Fraction bar", "√": "Square root", "|": "Absolute value bar", x: "x", ",": "Comma", ".": "Decimal point", del: "Delete" };
            [..."1234567890", ...p.keys, "del"].forEach((k) => { const b = btn("ar-key" + (/\d/.test(k) ? "" : " op"), k === "del" ? null : k === "^" ? "aⁿ" : k === "-" ? "−" : k, () => put(k === "×" ? "×" : k)); b.onpointerdown = (ev) => ev.preventDefault(); if (k === "del") { b.append(icon("del")); b.style.gridColumn = "span " + (7 - ((10 + p.keys.length) % 7)); } if (names[k]) b.setAttribute("aria-label", names[k]); w.append(b); });
            q.append(i, pre); show();
            if (G.j) { const m = el("div", "ar-msg cl-msg " + (G.j.ok === null ? "" : "show")); m.setAttribute("role", "status"); m.append(math("b", null, pretty(G.j.why))); if (G.j.ok === false) { const left = D.DEPTH.tries - d.tries; m.append(el("span", null, "You're still at " + FT(G.at) + ". Fix it and go again. " + left + (left === 1 ? " try left." : " tries left."))); } q.append(m); }
            q.append(w, go); const tip = "On a keyboard: " + [/×/.test(p.keys) && "* for times", /\^/.test(p.keys) && "^ for a power", /√/.test(p.keys) && "sqrt for a root", /≤/.test(p.keys) && "<= for ≤"].filter(Boolean).join(", "); if (/for/.test(tip)) q.append(el("p", "dp-tip", tip + ".")); return;
        }
        const j = G.j, b = d.best, m = el("div", "ar-msg cl-msg " + (b ? "good" : "show")), more = b && !d.deeper && b.pts < 100; m.setAttribute("role", "status");
        const a = el("div", "cl-ans " + (b ? "ok" : "no")); a.append(math("b", null, pretty(b ? b.text : j.was))); q.append(a);
        if (!b) m.append(math("b", null, pretty(j.why)));
        else if (j.had && !j.ok) m.append(math("b", null, pretty(j.why)), el("span", null, "You keep your first answer: " + FT(b.ft) + "."));
        else if (j.had) m.append(el("b", null, j.up ? "Deeper! " + FT(j.up) + " more." : "That works too. It isn't deeper, so you keep your first."));
        else m.append(el("b", null, FT(b.ft) + " down!"));
        if (b) m.append(el("span", null, b.used.length ? "Your answer used " + listOf(b.used) + "." : "It works. It's a shallow one: no extra ideas in it."));
        if (more && b.more.length) m.append(el("span", "cl-lvup", "To go deeper, " + b.more.join(", or ") + "."));
        q.append(m);
        if (!more) { const e = el("div", "dp-ex"); e.append(el("b", null, "Other answers that work")); p.ex.map((x) => ({ x, j: D.judge(p, D.typed(x)) })).sort((x, y) => x.j.ft - y.j.ft).forEach((x) => { const r = el("div"); r.append(math("span", null, pretty(x.x)), el("em", null, FT(x.j.ft))); e.append(r); }); q.append(e); }
        const f = el("div", "cl-btns"); f.append(btn("pbtn go ar-act bd-next", d.i + 1 < d.plan.length ? "Next" : "See your dive", nextQ)); if (more) f.append(btn("pbtn ghost dp-more", "Try for deeper", deeper)); q.append(f);
    }
    function over() {
        const d = G.d, w = el("div", "cl-stage cl-over"), side = el("div", "cl-side bd-card dv-side"), q = el("div", "bd-q cl-q"), z = D.zoneOf(d.ft); q.append(el("h2", null, "You reached " + FT(d.ft)));
        const past = D.MARKS.filter((m) => d.ft >= m[1]).pop(); q.append(el("p", "cl-sum", (z === "The abyss" || z === "The trenches" ? z : "The " + z.toLowerCase()) + (past ? ", past the " + past[2] : "") + "." + (G.xp ? " +" + G.xp + " XP for " + d.first + " right on the first try." : "")));
        const t = el("div", "cl-rows"); d.done.forEach((x) => { const r = el("div", "cl-row dp-row"); r.append(el("b", null, x.std), x.text ? math("span", "dp-a", pretty(x.text)) : el("span", "dp-a", x.name), el("span", null, x.ft ? FT(x.ft) : "Next time")); t.append(r); }); q.append(t);
        const f = el("div", "cl-btns"); f.append(btn("pbtn go ar-act", "Dive again", open), btn("pbtn ghost", "Back to the Arcade", leave)); q.append(f); side.append(sea(D, d.ft)); w.append(q, side); return w;
    }
    document.addEventListener("keydown", (ev) => {
        if (!G || !R.isConnected || ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat || document.querySelector(".cel") || G.step !== "play" || (ev.target && /^(INPUT|TEXTAREA|BUTTON)$/.test(ev.target.tagName))) return;
        if (ev.key === "Enter") { ev.preventDefault(); if (G.st === "shown") nextQ(); else check(); }
    });

    return {
        view() { draw(); return R; }, active: () => !!G, busy: () => !!G && G.step !== "over", stop() { send(); G = null; },
        /** The Arcade's cabinet, or null when none of the class's standards have prompts. ft: their deepest dive. */
        card(ft) {
            const s = mine(); if (!s.now.length && !s.old.length) return null;
            const c = el("article", "ar-cab hn-cab hn-cab-depth"), art = el("div", "ar-art"), t = el("div", "ar-cabt"), foot = el("div", "ar-cabf"), bl = el("span", "ar-best"); art.innerHTML = ART;
            t.append(el("span", "ar-tag", "Many right answers"), el("h3", null, "Depth Finder"), el("p", null, "Seven prompts, and you make up the answers. The more math in yours, the deeper you go."));
            bl.append(icon("star"), el("span", null, ft ? "Deepest: " + FT(ft) : "New")); const play = btn("ar-play", null, open); play.append(icon("play"), el("span", null, "Play")); play.setAttribute("aria-label", "Play Depth Finder"); foot.append(bl, play); c.append(art, t, foot); return c;
        },
    };
}
