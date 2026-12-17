/* ==========================================
   Anchor Board — #15 Phase 3 (Dec 10): Claude reads one student's work.

   The teacher's Work replay (js/assignPage.js) sends a picture of the student's final pad (ink only, no name),
   the problem text, the answer key and the answer the student typed. Claude says whether the written work
   leads to that answer, and where it first goes wrong. It never grades: the teacher decides.
   Kept apart from index.js (no Firebase or SDK imports) so tools/assign/workcheck.test.mjs can test it.
========================================== */
export const LIMITS = { q: 600, key: 200, y: 240, img: 900000 };
export const MATCH = ["yes", "partly", "no", "unreadable"];
export const SURE = ["high", "medium", "low"];

export const WORK_TOOL = {
    name: "report_work",
    description: "Report whether the student's written work supports their answer, and where it first goes wrong.",
    strict: true,
    input_schema: {
        type: "object",
        properties: {
            matches: { type: "string", enum: MATCH, description: "yes: the work leads to the student's answer. partly: some steps are shown but there is a gap or a jump. no: the work does not lead to that answer. unreadable: the writing cannot be read." },
            summary: { type: "string", description: "One plain sentence for the teacher about what the work shows." },
            first_error: { type: "string", description: "The first step that goes wrong, quoted or described briefly, or an empty string if none is seen." },
            sure: { type: "string", enum: SURE, description: "How sure you are." },
        },
        required: ["matches", "summary", "first_error", "sure"],
        additionalProperties: false,
    },
};

const clip = (s, n) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n);

/** Check what the page sent. Returns { error } or { q, key, y, data } with data the bare base64. */
export function workInput(raw) {
    const d = raw && typeof raw === "object" ? raw : {};
    const q = clip(d.q, LIMITS.q), key = clip(d.key, LIMITS.key), y = clip(d.y, LIMITS.y);
    if (!q) return { error: "No problem was sent." };
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(typeof d.img === "string" ? d.img : "");
    if (!m || m[1].length > LIMITS.img) return { error: "The work must be one small JPEG." };
    return { q, key, y, data: m[1] };
}

/** The message content for Claude: the picture, then the problem, key and answer, then what to report. */
export function workContent(inp) {
    return [
        { type: "image", source: { type: "base64", media_type: "image/jpeg", data: inp.data } },
        { type: "text", text:
            "This is a middle school math student's handwritten work on one problem, drawn on a tablet pad.\n\n" +
            "Problem: " + inp.q + "\n" +
            "Answer key: " + (inp.key || "(not given)") + "\n" +
            "Student's typed answer: " + (inp.y || "(none typed)") + "\n\n" +
            "Read the work and tell the teacher whether it actually leads to the student's typed answer. " +
            "Use \"partly\" when steps are missing or the answer appears without the work that gets there, and \"unreadable\" when you cannot make out the writing. " +
            "If there is a mistake, name the first step where it goes wrong (for example a sign error, a wrong operation, or a copying slip). " +
            "Do not grade, do not give a score, and do not guess at writing you cannot read. Keep the summary to one short sentence. " +
            "Call report_work once." },
    ];
}

/** Clean what Claude returned so the page only ever shows known values and short text. */
export function workResult(input) {
    const p = input && typeof input === "object" ? input : {};
    return {
        matches: MATCH.includes(p.matches) ? p.matches : "unreadable",
        summary: clip(p.summary, 240),
        first_error: clip(p.first_error, 200),
        sure: SURE.includes(p.sure) ? p.sure : "low",
    };
}
