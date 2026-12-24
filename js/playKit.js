/* ==========================================
   Anchor Board — the parts a game on a student's screen shares (Dec 23 2026): the answer box, how a question fits the
   screen, sounds, confetti and the short messages. They were written for js/play.js and moved here word for word, so the
   same question works the same in class (play.html) and in the Student hub's Arcade (js/soloPage.js). Looks: css/play.css.
========================================== */
import { mathText } from "./vaultCore.js?v=80";
import { withFigures } from "./figures.js?v=4";

export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
export const mathEl = (tag, cls, text) => { const e = el(tag, cls); e.append(withFigures(text, mathText)); return e; };   // Phase 6b: a graph or number line in a question is drawn

/* ---------- sounds ---------- */
let AC = null;
export const SOUNDS = {   // [frequency, start s, length s, wave, volume, slide to]
    right: [[660, 0, .12], [880, .1, .2]],
    streak: [[660, 0, .1], [880, .08, .1], [1175, .16, .26]],
    miss: [[330, 0, .26, "triangle", .1, 220]],
    box: [[1047, 0, .08], [1319, .07, .08], [1568, .14, .08], [2093, .21, .24]],
    crack: [[523, 0, .12, "square", .05], [659, .11, .12, "square", .05], [784, .22, .12, "square", .05], [1047, .33, .4, "square", .06]],
    hit: [[440, 0, .45, "sawtooth", .05, 130]],
    bonus: [[220, 0, .35, "square", .04, 880], [880, .36, .18, "square", .04]],
    start: [[523, 0, .12], [784, .12, .22]],
    win: [[523, 0, .14], [659, .14, .14], [784, .28, .14], [1047, .42, .5]],
    tap: [[880, 0, .06, "sine", .06]],
    jump: [[330, 0, .1, "sine", .07, 560]], jump2: [[470, 0, .12, "sine", .07, 840]], boing: [[190, 0, .28, "sine", .11, 720]], land: [[150, 0, .09, "sine", .1, 80]], place: [[250, 0, .05, "triangle", .13, 150], [620, 0, .02, "square", .02]], dig: [[170, 0, .05, "triangle", .12, 90], [95, .03, .06, "sine", .1, 60]],   // Dec 23: Crow's Nest
    // Dec 23: Cloudstead. hit: while digging; crack: it comes loose; step: walking on it. "noise" is a puff of air through a filter
    hitsoft: [[270, 0, .07, "noise", .2, 180]], outsoft: [[320, 0, .17, "noise", .32, 130], [120, 0, .1, "sine", .08, 60]], stepsoft: [[250, 0, .07, "noise", .07, 170]],
    hitsand: [[900, 0, .08, "noise", .14, 560]], outsand: [[1000, 0, .22, "noise", .22, 420]], stepsand: [[820, 0, .09, "noise", .05, 520]],
    hitleaf: [[2500, 0, .07, "noise", .1, 1700]], outleaf: [[2700, 0, .16, "noise", .16, 1500]], stepleaf: [[2200, 0, .06, "noise", .04, 1600]],
    hitwood: [[330, 0, .05, "triangle", .1, 240], [900, 0, .04, "noise", .1, 600]], outwood: [[300, 0, .1, "triangle", .15, 170], [800, 0, .13, "noise", .2, 380]], stepwood: [[260, 0, .05, "triangle", .045, 190], [700, 0, .04, "noise", .03, 500]],
    hitstone: [[1700, 0, .05, "noise", .15, 1200], [210, 0, .03, "triangle", .06, 150]], outstone: [[1500, 0, .19, "noise", .26, 500], [140, 0, .1, "triangle", .1, 80]], stepstone: [[1500, 0, .05, "noise", .05, 1000]],
    hitglass: [[2100, 0, .05, "triangle", .06, 2300]], outglass: [[2300, 0, .12, "triangle", .08, 1700], [3100, .03, .16, "triangle", .06, 2300], [4200, 0, .12, "noise", .1, 3000]], stepglass: [[1900, 0, .04, "triangle", .025, 1800]],
    hitwool: [[430, 0, .07, "noise", .15, 300]], outwool: [[460, 0, .16, "noise", .24, 220]], stepwool: [[400, 0, .06, "noise", .05, 280]],
    // Dec 24: Lighthouse Defense
    cvpop: [[520, 0, .06, "triangle", .13, 1250], [2400, 0, .05, "noise", .26, 900]], cvrip: [[1500, 0, .07, "noise", .1, 700]], cvshot: [[190, 0, .09, "triangle", .09, 70], [700, 0, .06, "noise", .09, 300]], cvboom: [[120, 0, .32, "sine", .2, 38], [480, 0, .3, "noise", .26, 110]], cvburst: [[900, 0, .4, "noise", .2, 260], [2600, .05, .3, "noise", .07, 4200]], cvbell: [[523, 0, .7, "sine", .07], [1046, 0, .5, "sine", .04], [1570, 0, .3, "sine", .02]], cvice: [[2300, 0, .25, "sine", .035, 3100], [1800, 0, .3, "noise", .06, 700]], cvzap: [[1700, 0, .1, "sawtooth", .035, 240]], cvwind: [[400, 0, .9, "noise", .22, 1500]], cvbig: [[90, 0, .7, "sine", .24, 30], [600, 0, .6, "noise", .3, 90], [523, .18, .14], [784, .32, .3]], cvcoin: [[1319, 0, .06, "sine", .05], [1760, .05, .12, "sine", .05]],
    pickup: [[520, 0, .07, "sine", .09, 1040]], toss: [[500, 0, .1, "noise", .12, 1300]], splash: [[1000, 0, .38, "noise", .24, 320], [240, 0, .16, "sine", .07, 110]], pour: [[560, 0, .48, "noise", .2, 1150], [300, .05, .28, "sine", .05, 170]], scoop: [[380, 0, .28, "noise", .2, 1250], [200, .1, .14, "sine", .05, 330]],
};
let puff = null; const airOf = () => { if (!puff) { puff = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = puff.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const b = AC.createBufferSource(); b.buffer = puff; b.loop = true; return b; };
/** The sound player. on(): whether sound is on right now. rate: a little higher or lower, so the same sound twice isn't the same. */
export const makeSfx = (on) => function sfx(k, rate = 1) {
    if (typeof rate !== "number" || !(rate > 0)) rate = 1;
    if (!on() || !SOUNDS[k]) return;
    try {
        AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume();
        const t = AC.currentTime + 0.01;
        SOUNDS[k].forEach(([f, at, len, wave, vol, to]) => {
            const air = wave === "noise", o = air ? airOf() : AC.createOscillator(), g = AC.createGain(), z = air ? AC.createBiquadFilter() : o; if (air) { z.type = "bandpass"; z.Q.value = 0.8; o.connect(z); } else o.type = wave || "sine"; z.frequency.setValueAtTime(f * rate, t + at);
            if (to) z.frequency.exponentialRampToValueAtTime(to * rate, t + at + len);
            g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(vol || 0.12, t + at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + at + len);
            z.connect(g).connect(AC.destination); if (air) o.start(t + at, Math.random() * 0.4); else o.start(t + at); o.stop(t + at + len + 0.03);
        });
    } catch (e) { /* no sound on this device */ }
};
// Browsers only allow sound after a tap, so wake the sound up on the first one.
if (typeof document !== "undefined") document.addEventListener("pointerdown", () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch (e) { /* ok */ } }, { once: true });

/* ---------- the answer box ----------
   A plain box, a fraction (top and bottom boxes over a bar) and a mixed number, plus a ready-made
   shape when the answer needs one: tap a choice for how many solutions, a base and an exponent
   (3³), scientific notation (8 × 10⁵) or one box per number (6 and 7). The Remote says which one
   fits the question (V.answerKind); a student can still switch to a plain box. */
const KINDS = [["", "Number"], ["frac", "Fraction"], ["mixed", "Mixed number"]];
/** About how many letters a choice shows: {3/4} reads as a short fraction, a picture token counts as a long choice. */
const plainLen = (t) => { const s = String(t || ""); return /\[\[/.test(s) ? 60 : s.replace(/\{([^{}\/]*)\/([^{}]*)\}/g, "$1$2").replace(/[§^]/g, "").length; };
const SPECIAL = { sol: ["Choose", "✓"], mc: ["Choose", "✓"], ms: ["Select all", "✓✓"], ord: ["Order", "1 2 3"], pow: ["Exponent", "xⁿ"], sci: ["Sci. notation", "×10ⁿ"], list: ["Boxes", "□ □"] };
const SOLS = ["One solution", "No solution", "Infinitely many solutions"];
export function answerBox(kind, options) {
    if ((kind === "mc" || kind === "ms" || kind === "ord") && !(Array.isArray(options) && options.length >= 2)) kind = "";   // multiple choice needs its choices
    const many = kind === "ms" || kind === "ord", tapped = [];   // ACAP formats (js/acapFormats.js): select all, or tap the steps in order
    const ineq = kind === "ineq"; if (ineq || (kind && !SPECIAL[kind] && !/^list[2-4]$/.test(kind) && !KINDS.some((k) => k[0] === kind))) kind = "";   // an inequality (or a shape this page doesn't know) goes in the plain box
    const lm = /^list([2-4])$/.exec(kind || ""), sk = lm ? "list" : SPECIAL[kind] ? kind : "", count = lm ? +lm[1] : 0;
    const kinds = sk === "mc" || many ? [[sk, SPECIAL[sk][0]]] : (sk ? [[sk, SPECIAL[sk][0]]] : []).concat(KINDS);   // multiple choice: tap a choice, no other box
    const wrap = el("div", "pabox"); let mode = kinds.some((k) => k[0] === kind || k[0] === sk) ? (sk || kind) : "", neg = false, choice = "";
    const tabs = el("div", "patabs"); tabs.setAttribute("role", "radiogroup"); tabs.setAttribute("aria-label", "Answer type");
    const field = el("div", "pafield");
    const num = (label, cls) => { const i = el("input", "pnum" + (cls ? " " + cls : "")); i.inputMode = "numeric"; i.autocomplete = "off"; i.maxLength = 7; i.setAttribute("aria-label", label); i.oninput = () => { i.value = i.value.replace(/[^\d.]/g, "").slice(0, 7); }; return i; };
    // A box in a ready-made shape: numbers with a minus sign or decimal point (and letters for a base like x).
    const cell = (label, cls, letters) => { const i = el("input", "pnum" + (cls ? " " + cls : "")); i.autocomplete = "off"; i.maxLength = 8; i.inputMode = letters ? "text" : "decimal"; i.setAttribute("aria-label", label); i.oninput = () => { i.value = i.value.replace(/[−–]/g, "-").replace(letters ? /[^\da-zA-Z.\-]/g : /[^\d.\-]/g, "").slice(0, 8); }; return i; };
    const text = el("input", "ptext"); text.maxLength = 80; text.autocomplete = "off"; text.placeholder = ineq ? "Like x > 3" : "Your answer"; text.setAttribute("aria-label", "Your answer");
    // Inequality answers get buttons for the signs a Chromebook keyboard doesn't have (≤ ≥), plus the rest.
    const syms = el("div", "pasyms"); syms.setAttribute("aria-label", "Math symbols");
    if (ineq) ["x", "<", ">", "≤", "≥", "−", "or", "and"].forEach((sy) => {
        const b = btn("pasym", sy, () => {
            const put = sy === "or" || sy === "and" ? " " + sy + " " : sy === "−" ? "-" : sy, a = text.selectionStart != null ? text.selectionStart : text.value.length, z = text.selectionEnd != null ? text.selectionEnd : a;
            text.value = (text.value.slice(0, a) + put + text.value.slice(z)).slice(0, 80); const c = Math.min(80, a + put.length); text.focus(); try { text.setSelectionRange(c, c); } catch {}
        });
        b.onmousedown = (e) => e.preventDefault();   // keep the cursor in the box
        b.setAttribute("aria-label", { "<": "less than", ">": "greater than", "≤": "less than or equal to", "≥": "greater than or equal to", "−": "negative", x: "x", or: "or", and: "and" }[sy]);
        syms.append(b);
    });
    const whole = num("Whole number", "whole"), top = num("Top number (numerator)"), bot = num("Bottom number (denominator)");
    top.onkeydown = (e) => { if (e.key === "/" || (e.key === "Enter" && top.value && !bot.value)) { e.preventDefault(); bot.focus(); } };
    whole.onkeydown = (e) => { if (e.key === " " || (e.key === "Enter" && whole.value && !top.value)) { e.preventDefault(); top.focus(); } };
    const sign = btn("pasign", "+/−", () => { neg = !neg; sign.classList.toggle("on", neg); sign.setAttribute("aria-pressed", String(neg)); sign.textContent = neg ? "−" : "+/−"; });
    sign.setAttribute("aria-label", "Make it negative"); sign.setAttribute("aria-pressed", "false");
    const frac = el("span", "pafrac"); frac.append(top, el("i"), bot);
    // The ready-made shapes.
    const base = cell(kind === "pow" ? "Base" : "Number", "base", kind === "pow"), exp = cell("Exponent", "exp");
    exp.maxLength = 4;
    // Only one of these shapes is ever offered for a question, so they can share the two boxes.
    const powEl = el("span", "papow" + (sk === "sci" ? " sci" : ""));
    if (sk === "sci") powEl.append(base, el("span", "pax", "× 10"), exp); else powEl.append(base, exp);
    const boxes = Array.from({ length: count }, (_, i) => cell("Answer " + (i + 1) + " of " + count, "item"));
    const listEl = el("span", "palist"); boxes.forEach((b, i) => { if (i) listEl.append(el("span", "pajoin", i === count - 1 ? (count > 2 ? ", and" : "and") : ",")); listEl.append(b); });
    boxes.forEach((b, i) => { b.onkeydown = (e) => { if ((e.key === "," || e.key === " " || (e.key === "Enter" && b.value)) && boxes[i + 1] && !boxes[i + 1].value) { e.preventDefault(); boxes[i + 1].focus(); } }; });
    base.onkeydown = (e) => { if ((e.key === "^" || (e.key === "Enter" && base.value && !exp.value))) { e.preventDefault(); exp.focus(); } };
    const listy = sk === "mc" || many;
    const choiceEl = el("div", "pachoices" + (listy ? " mc" : "") + (many ? " " + sk : "")); choiceEl.setAttribute("role", many ? "group" : "radiogroup"); choiceEl.setAttribute("aria-label", sk === "ms" ? "Tap every true one" : sk === "ord" ? "Tap the steps, first to last" : sk === "mc" ? "Answer choices" : "How many solutions?");
    // Order: each tapped step shows its place (1, 2, 3…); tap a step again to take it back out.
    const marks = () => [...choiceEl.children].forEach((x, i) => { const at = tapped.indexOf(i), on = at >= 0; x.classList.toggle("on", on); x.setAttribute(sk === "ord" ? "aria-pressed" : "aria-checked", String(on)); const b = x.querySelector(".pachl"); if (b) b.textContent = sk === "ord" && on ? String(at + 1) : "ABCDE"[i]; });
    (listy ? options : SOLS).forEach((label, k) => {
        const c = btn("pachoice", listy ? null : label, () => {
            if (many) { const at = tapped.indexOf(k); if (at >= 0) tapped.splice(at, 1); else tapped.push(k); marks(); return; }
            choice = label; [...choiceEl.children].forEach((x) => { const on = x === c; x.classList.toggle("on", on); x.setAttribute("aria-checked", String(on)); });
            if (sk === "mc" && mode !== "mc") { mode = "mc"; show(); }   // back from the typed box (a circled answer) to the choices
        });
        if (listy) { c.append(el("b", "pachl", "ABCDE"[k]), mathEl("span", "pacht", label)); c.setAttribute("aria-label", "ABCDE"[k] + ": " + label); }
        if (sk === "ms") c.setAttribute("role", "checkbox"); else if (sk === "ord") c.setAttribute("aria-pressed", "false"); else c.setAttribute("role", "radio");
        if (sk !== "ord") c.setAttribute("aria-checked", "false"); choiceEl.append(c);
    });
    // Dec 10: multiple choice sits full width under the question too, laid out by how long the choices are (fitQ picks the columns).
    if (listy) { const len = Math.max(...options.map((o) => plainLen(o))); choiceEl.dataset.len = len <= 14 ? "s" : len <= 44 ? "m" : "l"; }
    const help = many ? el("p", "pamany", sk === "ms" ? "Tap every one that is true. Tap again to undo." : "Tap the steps in order: first step first. Tap again to undo.") : null;
    const first = () => mode === "" ? text : mode === "mixed" ? whole : mode === "frac" ? top : mode === "list" ? boxes[0] : mode === "sol" || mode === "mc" || mode === "ms" || mode === "ord" ? choiceEl.firstChild : base;
    function show() {
        field.textContent = ""; field.classList.toggle("choices", mode === "sol" || mode === "mc" || many);
        if (mode === "") { field.append(text); if (syms.childNodes.length) field.append(syms); }
        else if (mode === "sol") field.append(choiceEl);
        else if (mode === "mc") { /* the choices sit under the question (wide), see box.wide */ }
        else if (mode === "ms" || mode === "ord") field.append(help);   // the choices go under the question (wide), see box.wide
        else if (mode === "pow" || mode === "sci") field.append(powEl);
        else if (mode === "list") field.append(listEl);
        else { field.append(sign); if (mode === "mixed") field.append(whole); field.append(frac); }
        [...tabs.children].forEach((b) => { const on = b.dataset.k === mode; b.classList.toggle("on", on); b.setAttribute("aria-checked", String(on)); });
        field.hidden = mode === "mc"; wrap.classList.toggle("mc", mode === "mc");
    }
    kinds.forEach(([k, n]) => {
        const b = btn("patab", null, () => { mode = k; show(); first().focus(); });
        b.dataset.k = k; b.setAttribute("role", "radio"); b.title = n; b.setAttribute("aria-label", n);
        if (k === "") b.append(el("b", null, "123"));
        else if (SPECIAL[k]) b.append(el("b", null, SPECIAL[k][1]));
        else { const f = el("span", "frac"); f.append(el("span", null, "a"), el("span", null, "b")); if (k === "mixed") b.append(el("b", null, "1")); b.append(f); }
        b.append(el("small", null, n.replace(" number", "").replace(" notation", ""))); tabs.append(b);   // Dec 15: short words so the tab never runs into its border; the full name stays in title and aria-label
    });
    if (sk === "mc" || many) tabs.hidden = true;   // only one way to answer
    wrap.append(tabs, field); show();
    return {
        el: wrap,
        wide: listy ? choiceEl : null,
        focus() { first().focus(); },
        /** Put an answer read from the work pad into the box: into the fraction or exponent boxes when it fits them, otherwise the plain box. */
        fill(t) {
            t = String(t || "").trim(); if (!t || many) return;
            let m;
            if (sk === "mc") {   // a circled letter or choice picks that choice
                const norm = (x) => String(x).toLowerCase().replace(/\s+/g, "").replace(/[−–]/g, "-");
                const k = /^[a-e]$/i.test(t) ? "ABCDE".indexOf(t.toUpperCase()) : options.findIndex((o) => norm(o) === norm(t));
                if (k >= 0 && choiceEl.children[k]) { choiceEl.children[k].click(); return; }
            }
            if ((mode === "frac" || mode === "mixed") && (m = /^(-?)(?:(\d+) )?(\d+)\/(\d+)$/.exec(t))) { if (neg !== !!m[1]) sign.click(); whole.value = m[2] || ""; top.value = m[3]; bot.value = m[4]; if (m[2] && mode === "frac") { mode = "mixed"; show(); } return; }
            if (mode === "pow" && (m = /^(-?[\da-z.]+)\^(-?\d+)$/i.exec(t))) { base.value = m[1]; exp.value = m[2]; return; }
            if (mode === "list") { const parts = t.split(/\s*(?:,|and|&)\s*|\s+/).filter(Boolean); if (parts.length === count) { boxes.forEach((b, i) => { b.value = parts[i]; }); return; } }
            mode = ""; text.value = t.slice(0, 80); show();
        },
        /** The answer as text ("3/4", "-1 1/2", "12", "3^3", "8 × 10^5", "6, 7"), or an error message to show. */
        read() {
            if (mode === "") return { t: text.value.trim() };
            if (mode === "sol" || mode === "mc") return choice ? { t: choice } : { err: "Tap one of the choices." };
            if (mode === "ms") return tapped.length ? { t: tapped.slice().sort((a, b) => a - b).map((i) => "ABCDE"[i]).join(", ") } : { err: "Tap every one that is true." };
            if (mode === "ord") return tapped.length === options.length ? { t: tapped.map((i) => "ABCDE"[i]).join(", ") } : { err: "Tap every step, first to last (" + tapped.length + " of " + options.length + " so far)." };
            if (mode === "pow" || mode === "sci") {
                const x = base.value.trim(), e = exp.value.trim();
                if (!x || !e) return { err: mode === "pow" ? "Fill in the base and the exponent." : "Fill in the number and the power of 10." };
                return { t: mode === "pow" ? x + "^" + e : x + " × 10^" + e };
            }
            if (mode === "list") { const v = boxes.map((b) => b.value.trim()); if (v.some((x) => !x)) return { err: "Fill in every box." }; return { t: v.join(", ") }; }
            const w = whole.value.trim(), a = top.value.trim(), b = bot.value.trim(), s = neg ? "-" : "";
            if (mode === "mixed" && w && !a && !b) return { t: s + w };
            if (!a || !b) return { err: mode === "mixed" ? "Fill in the whole number, the top and the bottom." : "Fill in the top and the bottom of the fraction." };
            if (+b === 0) return { err: "The bottom number can't be 0." };
            return { t: s + (mode === "mixed" && w ? w + " " : "") + a + "/" + b };
        }
    };
}


/* ---------- celebrations ---------- */
export const calm = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
/** A burst of paper confetti from a point on the screen (x, y as 0 to 1). */
export function confetti(n, x0, y0, colors) {
    if (calm()) return;
    const c = el("canvas", "pconfetti"), d = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    c.width = W * d; c.height = H * d; document.body.append(c); const x = c.getContext("2d"); x.scale(d, d);
    const cols = colors || ["#F2B33D", "#7FAEDD", "#1F9D61", "#FFFFFF", "#F6D58A", "#1552D6"];
    const ps = Array.from({ length: n }, () => { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 7 + Math.random() * 9; return { x: W * x0, y: H * y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, w: 6 + Math.random() * 6, h: 4 + Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)] }; });
    const t0 = performance.now();
    (function frame(t) {
        const age = t - t0; x.clearRect(0, 0, W, H);
        ps.forEach((p) => { p.vy += 0.32; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.globalAlpha = Math.max(0, 1 - age / 2200); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, Math.abs(Math.cos(p.r * 2)) * p.h + 1); x.restore(); });
        if (age < 2200) requestAnimationFrame(frame); else c.remove();
    })(t0);
}
export function toast(text, cls) {
    const t = el("div", "ptoast" + (cls ? " " + cls : ""), text); t.setAttribute("role", "status"); document.body.append(t);
    setTimeout(() => t.classList.add("out"), 3600); setTimeout(() => t.remove(), 4200);
}
export const ordinal = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");

/* Dec 10: the whole question fits on the screen with no scrolling: the problem, every choice and Submit.
   The question card takes the room it needs, up to what leaves the work pad a usable strip, and its words get
   a little smaller (to about two thirds) when that isn't enough. Choices go in as many columns as fit their length:
   short ones side by side, long ones two across, one across on a phone. Runs again when the screen or the words change. */
const COLW = { s: 120, m: 230, l: 330 };
export function fitQ() {
    const card = document.querySelector(".pcard.qview"), qc = card && card.querySelector(".pqcard"); if (!qc || !qc.isConnected) return;
    const ch = qc.querySelector(".pqleft .pachoices.mc"), left = qc.querySelector(".pqleft");
    const cols = () => {
        if (!ch || !left) return;
        const n = ch.children.length, w = ch.clientWidth, gap = 6, minW = COLW[ch.dataset.len] || COLW.l;
        let c = Math.max(1, Math.min(n, Math.floor((w + gap) / (minW * fitQ.z + gap))));
        if (c < n && c > 1) c = Math.ceil(n / Math.ceil(n / c));   // even rows: 4 as 2 + 2, 5 as 3 + 2, never 3 + 1
        ch.style.setProperty("--c", String(c));
    };
    { const dc = card.querySelector(".pvch .pachoices"); if (dc) {   // the strip's choices: all in one row when they fit, else even rows
        const n = dc.children.length, w = dc.clientWidth, minW = COLW[dc.dataset.len] || COLW.l;
        let c = Math.max(1, Math.min(n, Math.floor((w + 8) / (minW + 8)))); if (c < n && c > 1) c = Math.ceil(n / Math.ceil(n / c));
        dc.style.setProperty("--c", String(c)); } }
    // Dec 14: the problem floats over the pad (a phone stacks it above the pad), so it fits the pad's area, not the card's.
    const stg = card.querySelector(".pvstage"), float = !!stg && window.innerWidth >= 700;
    const room = (stg || card).clientHeight, gap = 8;
    if (room < 50) return;
    if (qc.classList.contains("folded")) { qc.style.maxHeight = ""; zoomTo(qc, 1); return; }
    // The pad keeps a good strip (190 to 240 px) when it can, and never less than 150 px. Words shrink to 88% for the good
    // strip, and to 76% (about 12 px on a phone) before the pad gives up more room. Only a question too long even then scrolls.
    const padGood = float ? 24 : room < 480 ? 150 : room < 700 ? 190 : 240, capGood = Math.max(120, room - padGood - gap), capMost = float ? capGood : Math.max(120, room - 150 - gap);
    const aim = Math.min(capGood, Math.round(room * (float ? 0.7 : 0.58)));
    const fits = (h) => qc.scrollHeight <= Math.min(h, qc.clientHeight) + 1;
    const zoom = (z) => { fitQ.z = Math.round(z * 100) / 100; qc.style.setProperty("--qz", String(fitQ.z)); cols(); };
    qc.style.maxHeight = capGood + "px"; zoom(1);
    while (!fits(aim) && fitQ.z > 0.88) zoom(fitQ.z - 0.04);
    while (!fits(capGood) && fitQ.z > 0.76) zoom(fitQ.z - 0.04);
    if (!fits(capGood)) { qc.style.maxHeight = capMost + "px"; zoom(fitQ.z); while (!fits(capMost) && fitQ.z > 0.7) zoom(fitQ.z - 0.03); }
    if (!fitQ.ro && window.ResizeObserver) {   // the screen turned or resized, the reading font changed, a step strip came in
        let t = 0; fitQ.ro = new ResizeObserver(() => { cancelAnimationFrame(t); t = requestAnimationFrame(() => { const v = document.querySelector(".pcard.qview"), c = v && v.querySelector(".pqcard"); if (c && (c.dataset.w !== v.clientWidth + "x" + v.clientHeight || c.dataset.h !== String(c.querySelector(".pqleft").scrollHeight))) fitQ(); }); });
    }
    if (fitQ.ro) { fitQ.ro.disconnect(); fitQ.ro.observe(card); if (left) fitQ.ro.observe(left); }
    qc.dataset.w = card.clientWidth + "x" + card.clientHeight; if (left) qc.dataset.h = String(left.scrollHeight);
}
fitQ.z = 1;
function zoomTo(qc, z) { fitQ.z = z; qc.style.setProperty("--qz", String(z)); }
if (typeof document !== "undefined" && document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitQ());
