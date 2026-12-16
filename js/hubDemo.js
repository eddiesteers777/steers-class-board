/* ==========================================
   Anchor Board — Student hub sample page (hub.html?demo). Made-up student, work and path; no server, nothing saved.
   For previews and for showing a teacher what students see.
========================================== */
const day = 864e5, at = (d, h = 15) => { const t = new Date(Date.now() + d * day); t.setHours(h, 0, 0, 0); return t.getTime(); };
export function demoHub() {
    return {
        nm: "Avery B.", per: "1st", cls: "8th", uid: "", me: null, view: "path",
        items: [
            { code: "", t: "Scientific notation check", ty: "Quiz", type: "quiz", st: "new", due: at(1) },
            { code: "", t: "Practice: 8.11 Multi-step equations", ty: "Practice", type: "practice", st: "go", pct: 0.4, due: at(3) },
            { code: "", t: "Exponent rules exit ticket", ty: "Assignment", type: "assignment", st: "done", g: 0.9 },
        ],
        path: {
            paused: false,
            steps: [
                { k: "back", code: "8.3", name: "Develop and apply properties of integer exponents to generate equivalent numerical and algebraic expressions", lv: [1, 2], for: "8.5", c: "", st: "go", pct: 0.4 },
                { k: "practice", code: "8.5", name: "Estimate and compare very large or very small numbers in scientific notation", lv: [1, 2] },
                { k: "practice", code: "8.2", name: "Locate rational approximations of irrational numbers on a number line, compare their sizes, and estimate the values of the irrational numbers", lv: [1, 2] },
            ],
            done: [
                { k: "practice", code: "8.1", name: "Define the real number system as composed of rational and irrational numbers" },
                { k: "floor", code: "", name: "Multiplication facts" },
            ],
        },
    };
}
