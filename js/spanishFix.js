/* Anchor Board — small fixes for machine translation of math questions, English to Spanish (js/spanish.js).
   before(): spells out unit shorthand (4 in, 3 ft) so the engine sees whole words.
   after(): swaps words the engine often gets wrong in math class (miles as kilómetros, Solve as Resolar,
   table as mesa, right prism as prisma derecho). Each swap runs only when the English shows it is needed. */
const UNITS = { in: "inches", ft: "feet", yd: "yards", mi: "miles", lb: "pounds", lbs: "pounds", oz: "ounces", gal: "gallons", hr: "hours", hrs: "hours", min: "minutes" };
const NUM = String.raw`(\d|\})`;
export function before(t) {
    // "4 in", "4 ft", "{1/2} in" -> whole words. "in" only when it clearly ends a measure.
    t = t.replace(new RegExp(NUM + String.raw`\s+in\b(?=\s*(?:[,.;:?)=]|$|by\b|and\b|or\b|x\b|×|:|\d|\{|long\b|wide\b|tall\b|high\b|deep\b))`, "g"), "$1 inches");
    t = t.replace(new RegExp(NUM + String.raw`\s+(ft|yd|mi|lbs?|oz|gal|hrs?|min)\b`, "g"), (m, d, u) => d + " " + UNITS[u]);
    return t;
}
const RULES = [
    // [test on the English, pattern in the Spanish, replacement]
    [/\bmiles?\b/i, /kil[oó]metros/g, "millas", /\bkm\b|kilomet/i],
    [/\bmiles?\b/i, /kil[oó]metro/g, "milla", /\bkm\b|kilomet/i],
    [/\bmiles?\b/i, /\b(cu[aá]nt|l|un|est|es|much|poc|tod)os (millas)\b/gi, "$1as $2"],   // millas is feminine
    [/^\s*Solve\b/, /^\s*(Resolar|Resolver|Soluci[oó]n)\b/, "Resuelve"],
    [/\bSolve\b/, /\bResolar\b/g, "Resuelve"],
    [/two-way table/i, /\b(tabla|mesa) (bidireccional|de dos v[ií]as)\b/g, "tabla de doble entrada"],
    [/\btables?\b/, /\bmesa(s?)\b/g, "tabla$1", /picnic|patio|dining|kitchen|lunch|cafeteria|chairs?\b|seats?\b|desk|tablecloth|round table|table top|tabletop/i],
    [/\bright\b/, /\b(prismas?|cilindros?|conos?)((?: (?:circular|rectangular|triangular|cuadrad[oa]|pentagonal|hexagonal)(?:es)?)?) derech(o|a)(s?)\b/g, "$1$2 recto$4"],
    [/\bright\b/, /\b(pir[aá]mides?)((?: (?:cuadrada|rectangular|triangular|pentagonal|hexagonal)(?:s|es)?)?) derecha(s?)\b/g, "$1$2 recta$3"],
    [/scatter/i, /\bparcela(s?) (?:de dispersi[oó]n|dispersas?)\b/g, "gráfica$1 de dispersión"],
    [/hypotenuse/i, /\bhipotensa\b/g, "hipotenusa"],
    [/\btip\b/, /\b(sugerencia|punta|pronuncia)\b/g, "propina", /pencil|arrow|finger|iceberg|cone|tip of/i],
    [/\bbill\b/, /\bbillete\b/g, "cuenta", /dollar bills?|\$?\d+ bills?|bills? of/i],
    [/\bbill\b/, /\b(?:(el|un|del|al|este|ese) )?proyecto de ley\b/gi, (m, d) => ({ el: "la ", un: "una ", del: "de la ", al: "a la ", este: "esta ", ese: "esa " }[(d || "").toLowerCase()] || "") + "factura", /congress|senate|law\b/i],
    [/\bbalance\b/, /\bequilibrio\b/g, "saldo", /scale|seesaw|beam|weigh/i],
    [/\(Boys\)/, /\(Muchos\)/g, "(Niños)"],
    [/\(Girls\)/, /\(Muchas\)/g, "(Niñas)"],
];
export function after(src, es) {
    for (const [test, pat, rep, unless] of RULES) {
        if (!test.test(src) || (unless && unless.test(src))) continue;
        es = es.replace(pat, rep);
    }
    return es;
}
