/* ==========================================
   Anchor Board — the names of a number (Dec 23 2026; the last part of the Student Hub games audit): 1/2, 0.5, 50% and 2/4 are
   one number. Number Merge (js/arcadeBoards.js) writes its tiles this way, so a pair joins when the values match, not
   when the tiles look alike. Pure: whole numbers only, nothing rounded, nothing saved.

   A tile is kept as its points: 2, 4, 8, ... (each join doubles it). A board's family says what the smallest tile (2) is
   worth, so in the first family 2 is 1/8, 4 is 1/4, 8 is 1/2, 16 is 1. A join is true math: 1/8 + 12.5% = 1/4.

   A name is plain text: "3/8", "1 3/5" (a mixed number), "0.375", "37.5%", "2^4" and "√16". Tested in
   tools/hub/same-value.test.mjs, which works every name out again on its own.
========================================== */
/** What the smallest tile is worth, as [top, bottom]. A new board takes the next one. */
export const FAMILIES = [[1, 8], [1, 5], [3, 8], [1, 20], [3, 20]];
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** What a tile is worth, in lowest terms: [top, bottom]. */
export function worth(fam, points) {
    const [n, d] = FAMILIES[fam] || FAMILIES[0], p = n * (points / 2), g = gcd(p, d);
    return [p / g, d / g];
}
/** p / q written as a decimal. Every bottom here divides a power of 10, so it always ends. */
function decimal(p, q) {
    let whole = Math.floor(p / q), r = p % q, out = "";
    while (r) { r *= 10; out += Math.floor(r / q); r %= q; }
    return whole + (out ? "." + out : "");
}
/** Every name a tile can wear. roots: square roots too (8th grade). */
export function namesOf(fam, points, roots) {
    const [p, q] = worth(fam, points), out = [];
    if (q === 1) {
        out.push(String(p));
        for (const m of [2, 3, 4]) if (p * m < 100 || (m === 2 && p < 500)) out.push(p * m + "/" + m);
        if (p <= 12) out.push(p * 100 + "%");
        for (let b = 2; b <= 12; b++) for (let e = 2; e <= 10; e++) if (b ** e === p) out.push(b + "^" + e);
        if (roots && p > 1 && p <= 16) out.push("√" + p * p);
        return out;
    }
    out.push(p + "/" + q);
    for (const m of [2, 3]) if (p * m < 100) out.push(p * m + "/" + q * m);
    if (p > q) out.push(Math.floor(p / q) + " " + (p % q) + "/" + q);
    out.push(decimal(p, q));
    if (p <= 10 * q) out.push(decimal(p * 100, q) + "%");
    return out;
}
/** A name in words, for a screen reader: "3 over 8", "37.5 percent". */
export function sayName(t) {
    return t.replace(/%/, " percent").replace(/√/, "the square root of ").replace(/\^(\d+)/, " to the power of $1").replace(/ (\d+)\/(\d+)/, " and $1 over $2").replace(/(\d+)\/(\d+)/, "$1 over $2");
}
