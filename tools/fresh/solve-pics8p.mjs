// Answers for js/freshPics8p.js worked out again from the drawn squares (side length squared), never the template numbers.
const side = (pts) => Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
const areaOf = (pg) => { const s = side(pg.pts); return Math.round(s * s); };
const labeled = (g) => (g.poly || []).filter((pg) => pg.pts && pg.pts.length === 4).map((pg) => ({ area: areaOf(pg), t: pg.t }));

export const SOLVE = {
    "8.26.p01": (p, H) => {
        if (H.type !== "graph") return "not a graph";
        const sq = labeled(H.g); if (sq.length !== 3) return "not three squares";
        const areas = sq.map((s) => s.area).sort((a, b) => a - b), C = areas[2];
        if (areas[0] + areas[1] !== C) return "the drawn squares do not make a right triangle";
        if (parseInt(p.a, 10) !== C) return "answer " + p.a + " but the hypotenuse square is " + C;
        if (H.wrong.some((w) => parseInt(w, 10) === C)) return "a wrong choice is the hypotenuse square";
        return "";
    },
    "8.26.p02": (p, H) => {
        if (H.type !== "graph") return "not a graph";
        const sq = labeled(H.g); if (sq.length !== 3) return "not three squares";
        const labs = sq.map((s) => (s.t === "?" ? s.area : +s.t)).sort((a, b) => a - b);
        const right = labs[0] + labs[1] === labs[2];
        if (right && !/^Right triangle:/.test(p.a)) return "the labels make a right triangle";
        if (!right && !/^Not right:/.test(p.a)) return "the labels do not make a right triangle";
        return "";
    },
    "8.26.p03": (p, H) => {
        if (H.type !== "graph") return "not a graph";
        const sq = labeled(H.g); if (sq.length !== 3) return "not three squares";
        const miss = sq.find((s) => s.t === "?"); if (!miss) return "no missing label";
        if (parseInt(p.a, 10) !== miss.area) return "answer " + p.a + " but the ? square is " + miss.area;
        if (H.wrong.some((w) => parseInt(w, 10) === miss.area)) return "a wrong choice is the missing area";
        const known = sq.filter((s) => s.t !== "?").map((s) => +s.t).sort((a, b) => a - b);
        const all = sq.map((s) => s.area).sort((a, b) => a - b);
        if (all[0] + all[1] !== all[2]) return "drawn squares are not a right triangle";
        void known;
        return "";
    },
    "8.26.p04": (p, H) => {
        if (H.type !== "graph") return "not a graph";
        const sq = labeled(H.g); if (sq.length !== 3) return "not three squares";
        const areas = sq.map((s) => s.area).sort((a, b) => a - b), C = areas[2];
        if (areas[0] + areas[1] !== C) return "drawn squares are not a right triangle";
        if (parseInt(p.a, 10) !== C) return "the fix " + p.a + " is not the hypotenuse square " + C;
        return "";
    },
};
