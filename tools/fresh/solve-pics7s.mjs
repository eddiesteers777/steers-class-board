// Answers for js/freshPics7s.js worked out again from the [[solid]] picture alone.
const CUT = {
    "cyl|par": "A circle", "cyl|perp": "A rectangle", "cyl|slant": "An oval",
    "cone|par": "A circle", "cone|perp": "A triangle",
    "sph|any": "A circle", "sph|par": "A circle", "sph|perp": "A circle",
    "cube|par": "A square", "cube|perp": "A square", "cube|corner": "A triangle",
    "prism|par": "A rectangle", "prism|perp": "A rectangle",
    "pyr|par": "A square", "pyr|perp": "A triangle",
    "tprism|par": "A triangle", "tprism|perp": "A rectangle",
};
const shape = (g) => CUT[g.k + "|" + g.cut] || "";

export const SOLVE = {
    "7.19.p01": (p, H) => {
        if (H.type !== "solid") return "not a solid picture";
        const want = shape(H.g); if (!want) return "unknown solid or cut";
        if (!p.a.startsWith(want)) return "answer " + p.a + " but the picture makes " + want;
        if (H.wrong.some((w) => w.startsWith(want))) return "a wrong choice is the cut shape";
        return "";
    },
    "7.19.p02": (p, H) => {
        if (H.type !== "solid" || H.g.k !== "sph") return "not a sphere";
        if (!p.a.startsWith("A circle")) return "a sphere cut is a circle";
        if (H.wrong.some((w) => w.startsWith("A circle"))) return "a wrong choice is a circle";
        return "";
    },
    "7.19.p03": (p, H) => {
        if (H.type !== "solid" || H.g.cut !== "perp") return "not a straight-down cut";
        const want = shape(H.g); if (!want) return "unknown solid";
        if (!p.a.startsWith(want)) return "answer " + p.a + " but the picture makes " + want;
        if (H.wrong.some((w) => w.startsWith(want))) return "a wrong choice is the cut shape";
        return "";
    },
    "7.19.p04": (p, H) => {
        if (H.type !== "solid" || H.g.k !== "pyr") return "not a pyramid";
        const want = shape(H.g);
        if (!p.a.startsWith(want)) return "answer " + p.a + " but the pyramid cut makes " + want;
        if (H.wrong.some((w) => w.startsWith(want))) return "a wrong choice is the cut shape";
        return "";
    },
    "7.19.p05": (p, H) => {
        if (H.type !== "solid") return "not a solid picture";
        const want = shape(H.g); if (!want) return "unknown cut";
        if (!p.a.startsWith(want)) return "answer " + p.a + " but the picture makes " + want;
        if (H.wrong.some((w) => w.startsWith(want))) return "a wrong choice is the cut shape";
        return "";
    },
    "7.19.p06": (p, H) => {
        if (H.type !== "solid") return "not a solid picture";
        const want = shape(H.g); if (!want) return "unknown solid";
        if (!p.a.startsWith(want)) return "the fix " + p.a + " is not the cut shape " + want;
        if (H.wrong.some((w) => w.startsWith(want + ":"))) return "a wrong choice names the right shape as the fix";
        return "";
    },
};
