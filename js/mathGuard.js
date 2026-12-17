/* Anchor Board — keeps the math in a question exactly as written while the words go to Spanish (js/spanish.js).
   guard(text, ph): each run of math (numbers, fractions {1/2}, money §4, x², (2, 3), 3x + 5 = 20) becomes a
   placeholder ph(i) and is kept in keep[i]. unguard() puts it back; ok is true only when every placeholder
   came back exactly once, so a question never shows Spanish with a number missing or doubled. */
const SUP = "²³⁰¹⁴⁵⁶⁷⁸⁹⁻";
const BR = String.raw`\{(?:[^{}]|\{[^{}]*\})*\}`;
const POW = String.raw`(?:[${SUP}]+|\^${BR})`;
const ATOM = new RegExp([
    String.raw`[A-Za-z]'?\((?:[^()]|\([^()]*\))*\)${POW}?`,                  // f(x), A(1, 1), P'(2, 3)
    String.raw`\([A-Za-z]\)`,                                                 // (b)
    String.raw`\((?=[^)]*[\d=<>+×÷^²³{−-])(?:[^()]|\([^()]*\))*\)${POW}?`,   // (2x + 10), (4a − 3)²
    String.raw`[−-]?§?\d+(?:,\d{3})*(?:\.\d+)?(?:${BR})?(?:%|°|st|nd|rd|th)?(?:[A-Za-z]{1,2}(?![a-z]))?${POW}?`,   // 7{1/2}, §42.50, 2x, 10³, 7th
    String.raw`[−-]?${BR}${POW}?`,                                            // {3/4}, −{1/4}
    String.raw`\|[^|]+\|`,                                                    // |x + 7|
    String.raw`√\S+`,
    String.raw`\b[A-Za-z]{1,2}${POW}`,                                        // x², a^{r}
    String.raw`[=<>≤≥+×÷·]|(?<=\s)[−-](?=\s)|(?<![\w)\]])[−-](?=[A-Za-z(])`,   // operators, and a minus sign before a letter
    String.raw`(?<![\w'’])[A-Za-z]'?(?![\w'’])`,                                         // a lone letter: x, y, B, P'
].join("|"), "g");
const OP = /^([=<>≤≥+×÷·−-])$/;
export function guard(text, ph) {
    const s = String(text), atoms = [];
    for (const m of s.matchAll(ATOM)) atoms.push({ a: m.index, b: m.index + m[0].length, t: m[0] });
    // a lone letter counts only next to an operator or other math, or when it is not "a", "A" or "I"
    const isOp = (x) => x && OP.test(x.t);
    const keepAt = atoms.filter((x, i) => {
        if (!/^[A-Za-z]'?$/.test(x.t)) return true;
        if (!/^(a|A|I)$/.test(x.t)) return true;
        const gapL = i > 0 ? s.slice(atoms[i - 1].b, x.a) : "x", gapR = i < atoms.length - 1 ? s.slice(x.b, atoms[i + 1].a) : "x";
        return (isOp(atoms[i - 1]) && /^\s*$/.test(gapL)) || (isOp(atoms[i + 1]) && /^\s*$/.test(gapR));
    });
    // merge atoms separated only by spaces
    const spans = [];
    keepAt.forEach((x) => {
        const last = spans[spans.length - 1];
        if (last && /^\s*$/.test(s.slice(last.b, x.a)) && (isOp(x) || isOp(last.end) || /^\s*$/.test(s.slice(last.b, x.a)) && s.slice(last.b, x.a) === "")) { last.b = x.b; last.end = x; }
        else if (last && /^ $/.test(s.slice(last.b, x.a)) && /[=<>≤≥+×÷·−-]$/.test(s.slice(last.a, last.b).trim())) { last.b = x.b; last.end = x; }
        else spans.push({ a: x.a, b: x.b, end: x });
    });
    // an operator left on its own is not worth keeping apart
    const keep = [], out = [];
    let at = 0;
    spans.forEach((sp) => {
        const t = s.slice(sp.a, sp.b);
        out.push(s.slice(at, sp.a)); out.push(ph(keep.length)); keep.push(t); at = sp.b;
    });
    out.push(s.slice(at));
    return { text: out.join(""), keep };
}
export function unguard(text, keep, re) {
    const seen = keep.map(() => 0); let stray = false;
    const s = text.replace(re, (all, n) => { const k = keep[+n]; if (k == null) { stray = true; return all; } seen[+n]++; return k; });
    return { text: s, ok: !stray && seen.every((c) => c === 1) };
}
