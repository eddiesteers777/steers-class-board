/* ==========================================
   Anchor Board — "Copy for Claude" (Dec 10, the free way to #15 Phase 3).
   The teacher's Work replay copies the student's work picture and this question; the teacher pastes both into
   their own Claude chat. No server, no API cost, no student name: only the problem, the key and the typed answer.
========================================== */
const clip = (s, n) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n);

/** Board notation to plain text Claude reads easily: 1{3/4} → 1 3/4, {5/8} → 5/8, § → $. */
export function plainMath(s) {
    return String(s == null ? "" : s)
        .replace(/(\d)\{(\d+)\/(\d+)\}/g, "$1 $2/$3")
        .replace(/\{([^{}\/]+)\/([^{}]+)\}/g, "$1/$2")
        .replace(/§/g, "$");
}

/** The question pasted under the picture. */
export function workPrompt({ q, key, y } = {}) {
    const Q = clip(plainMath(q), 600), K = clip(plainMath(key), 200), Y = clip(plainMath(y), 240);
    return [
        "The picture is a middle school math student's handwritten work on one problem.",
        "",
        "Problem: " + (Q || "(not given)"),
        "Answer key: " + (K || "(not given)"),
        "Student's typed answer: " + (Y || "(none typed)"),
        "",
        "Does the written work actually lead to the student's typed answer? Start with one of: Matches, Partly (steps missing, or the answer appears without the work that gets there), Doesn't match, or Couldn't read.",
        "Then give one short sentence on what the work shows, the first step where it goes wrong (a sign error, a wrong operation, a copying slip), if any, and how sure you are.",
        "Do not grade or score it, and do not guess at writing you can't read.",
    ].join("\n");
}
