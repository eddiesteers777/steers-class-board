/* ==========================================
   Anchor Board — lists inside lists, for Firestore.
   Firestore refuses a document with a list directly inside a list ("invalid-argument"), and refuses the whole save.
   Dec 22, 2026: opening Angle explorer, Systems graph, Scatter plot, Ratio lab or Story graph put one in the board state
   (points as [x, y]), so every later board change failed to save until the Remote was reloaded.
   pack wraps each inner list as { _a: [...] } on the way in; unpack puts it back. Same shape as js/publish.js, which
   does this for posted weeks. A document saved before this reads the same: unpack leaves it as it is.
========================================== */
export function packLists(x, inList) {
    if (Array.isArray(x)) { const a = x.map((y) => packLists(y, true)); return inList ? { _a: a } : a; }
    if (x && typeof x === "object") { const o = {}; Object.keys(x).forEach((k) => { o[k] = packLists(x[k], false); }); return o; }
    return x;
}
export function unpackLists(x) {
    if (Array.isArray(x)) return x.map(unpackLists);
    if (x && typeof x === "object") {
        const k = Object.keys(x);
        if (k.length === 1 && k[0] === "_a" && Array.isArray(x._a)) return x._a.map(unpackLists);
        const o = {}; k.forEach((n) => { o[n] = unpackLists(x[n]); }); return o;
    }
    return x;
}
