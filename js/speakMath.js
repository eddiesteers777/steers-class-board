/* ==========================================
   Anchor Board — say a problem out loud (pure, no page needed; tested in tools/board/readaloud.test.mjs).
   speakable("Solve 3/4x + 2 <= 10") -> "Solve 3 over 4 x plus 2 is less than or equal to 10"
   Works on the same notation the question cards draw (js/vaultCore.js mathText):
   {a/b} and 3/4 fractions, ^2 / ^{...} / ^(...) exponents, <= >= !=, sqrt(, 4 x 10^-3,
   and [[graph{...}]] pictures (said as "look at the picture").
   Dec 15: § money (the board's dollar sign) said as dollars and cents, mixed numbers "2 and 1 over 2",
   → "goes to", 0.777… "and so on", ___ "blank", ≅ / ~ congruent / similar, m∠A "the measure of angle A",
   x/4 with letters "x over 4", ratios 3:4 "3 to 4" (clock times like 7:00 AM stay).
========================================== */
import { parseFigure } from "./figures.js?v=4";

const SUP = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "ⁿ": "n" };
const WORDS = [
    [/≤|<=/g, " is less than or equal to "], [/≥|>=/g, " is greater than or equal to "], [/≠|!=/g, " is not equal to "],
    [/≈/g, " is about "], [/±/g, " plus or minus "], [/</g, " is less than "], [/>/g, " is greater than "],
    [/(^|[^=])=(?!=)/g, "$1 equals "],
    [/[×·*]/g, " times "], [/÷/g, " divided by "], [/\+/g, " plus "],
    [/π/g, " pi "], [/(\w)_(?=\w)/g, "$1 "], [/°/g, " degrees "], [/%/g, " percent "], [/∛\s*/g, " the cube root of "], [/(√|sqrt)\s*/gi, " the square root of "],
    [/≅/g, " is congruent to "], [/(\w)\s*[~∼]\s*(?=[\w△∠])/g, "$1 is similar to "], [/→|->/g, " goes to "],
    [/∠\s*/g, " angle "], [/△\s*/g, " triangle "], [/∥/g, " is parallel to "], [/⊥/g, " is perpendicular to "],
];

/** The words for an exponent. */
function power(e) {
    const t = e.replace(/^[{(]|[})]$/g, "").trim();
    if (t === "2") return " squared ";
    if (t === "3") return " cubed ";
    return " to the power of " + say(t) + " ";
}

/** §15.50 -> "15 dollars and 50 cents", §0.75 -> "75 cents", §1 -> "1 dollar". */
function money(m, whole, cents) {
    const w = whole.replace(/,/g, "");
    if (cents != null && cents.length !== 2) return " " + whole + "." + cents + " dollars ";
    const c = cents ? +cents : 0, d = +w;
    const cw = c ? c + (c === 1 ? " cent" : " cents") : "";
    if (d === 0 && c) return " " + cw + " ";
    return " " + whole + (d === 1 ? " dollar" : " dollars") + (cw ? " and " + cw : "") + " ";
}

function say(text) {
    let s = String(text == null ? "" : text);
    // money: § is the board's dollar sign (js/vaultCore.js mathText); $ too
    s = s.replace(/[§$]\s*(\d[\d,]*)(?:\.(\d+))?/g, money).replace(/§/g, "$");
    // blanks, "and so on", the measure of an angle
    s = s.replace(/_{2,}/g, " blank ").replace(/∞/g, "infinity");
    s = s.replace(/(\d)\s*(?:…|\.{3})/g, "$1 and so on ").replace(/…|\.{3}/g, ", ");
    s = s.replace(/\bm\s*∠\s*/g, " the measure of angle ");
    // ratios 3:4 and a:b (not clock times like 7:00 AM)
    s = s.replace(/(^|[^\w:])(\d+(?:\.\d+)?|[A-Za-z]):(\d+(?:\.\d+)?|[A-Za-z])(?![\w:])(?!\s*[AaPp]\.?[Mm]\b)/g, "$1$2 to $3");
    // mixed numbers: 2{1/2} and 2 1/2 -> 2 and 1/2
    s = s.replace(/(\d)\s*(?=\{\d+\/\d+\})/g, "$1 and ").replace(/(^|[^\w.\/])(\d+)\s+(?=\d+\s*\/\s*\d+(?![\d\/.]))/g, "$1$2 and ");
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻ⁿ]+/g, (m) => "^{" + [...m].map((c) => SUP[c]).join("") + "}");
    // 4 x 10^-3: scientific notation
    s = s.replace(/(\d)\s*[xX×]\s*10\s*\^/g, "$1 times 10^");
    // exponents, innermost first
    s = s.replace(/\^\s*(\{(?:[^{}]|\{[^{}]*\})*\}|\([^()]*\)|-?[A-Za-z0-9.]+)/g, (m, e) => power(e));
    // stacked fractions {a/b}, then plain 3/4
    for (let k = 0; k < 3; k++) s = s.replace(/\{([^{}/]+)\/([^{}/]+)\}/g, (m, a, b) => " " + say(a) + " over " + say(b) + " ");
    s = s.replace(/(^|[^\w/.])(\d+)\s*\/\s*(\d+)(?![\d/.])/g, "$1$2 over $3 ");
    // a slash with a letter: x/4, 1/x, (x+1)/2 (not words like and/or)
    s = s.replace(/(\b[A-Za-z]\b|\d|\))\s*\/\s*(?=\(|\d|\b[A-Za-z]\b)/g, "$1 over ");
    s = s.replace(/\|([^|]+)\|/g, " the absolute value of $1 ");
    // minus or negative: "5 - 3" and "x-3" are minus; "-4" at the start or after a sign is negative
    s = s.replace(/−/g, "-");
    s = s.replace(/(\w|\))(?:\s+-\s+|-)(?=[\d(.]|[a-zA-Z](?![a-zA-Z]))/g, "$1 minus ");   // "x - 3" and "x-3", but not "of -8"
    s = s.replace(/(^|[\s(\[=,:<>≤≥+×÷*])-\s*(?=[\d(.a-zA-Z])/g, "$1 negative ");
    for (const [re, w] of WORDS) s = s.replace(re, w);
    return s;
}

/** A problem's text as words a speech voice reads well. */
export function speakable(text) {
    let s = String(text == null ? "" : text), out = "", i = 0, pics = 0;
    while (i < s.length) {
        const f = s[i] === "[" && s[i + 1] === "[" ? parseFigure(s, i) : null;
        if (f) { out += " (look at the picture) "; i = f.end; pics++; continue; }
        out += s[i++];
    }
    return say(out).replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/\s+([.,?!;:])/g, "$1").replace(/\s{2,}/g, " ").trim();
}

/** The question plus its answer choices, ready to read. */
export function speakQuestion(q, choices) {
    let t = speakable(q);
    if (t && !/[.?!:]$/.test(t)) t += ".";
    const ch = (choices || []).map(speakable).filter(Boolean);
    if (ch.length) t += " Choices: " + ch.map((c) => c + (/[.?!]$/.test(c) ? "" : ".")).join(" ");
    return t;
}
