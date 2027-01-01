/* ==========================================
   Anchor Board — Fresh numbers with pictures: 7.19 (plane sections of three-dimensional figures).
   Same shape and rules as js/freshPics.js. The question carries a [[solid]] picture: the solid and the cut.
   Tests: tools/fresh/pics.test.mjs with tools/fresh/solve-pics7s.mjs (the answer is read from the picture spec).
========================================== */
import { choices } from "./freshCore.js?v=2";

const tok = (type, spec) => "[[" + type + " " + JSON.stringify(spec) + "]]";
const NAMES = ["Jaylen", "Maya", "Luis", "Kara", "Devin", "Ana", "Theo", "Rosa", "Malik", "Ivy"];

/** What a straight cut makes. Kept here so the picture and the keyed answer stay in step; the test reads the picture. */
export const CUT = {
    "cyl|par": "A circle",
    "cyl|perp": "A rectangle",
    "cyl|slant": "An oval",
    "cone|par": "A circle",
    "cone|perp": "A triangle",
    "sph|any": "A circle",
    "cube|par": "A square",
    "cube|perp": "A square",
    "cube|corner": "A triangle",
    "prism|par": "A rectangle",
    "prism|perp": "A rectangle",
    "pyr|par": "A square",
    "pyr|perp": "A triangle",
    "tprism|par": "A triangle",
    "tprism|perp": "A rectangle",
};
const NAME = { cyl: "cylinder", cone: "cone", sph: "sphere", cube: "cube", prism: "rectangular prism", pyr: "square pyramid", tprism: "triangular prism" };
const fig = (k, cut, n) => tok("solid", n == null ? { k, cut } : { k, cut, n });
const tall = (r) => r.int(4, 12);
const shapeOf = (k, cut) => CUT[k + "|" + cut];

const L1 = [["cyl", "par"], ["cone", "par"], ["sph", "any"], ["cube", "par"], ["prism", "par"], ["tprism", "par"]];
const L2 = [["cyl", "perp"], ["cone", "perp"], ["cube", "perp"], ["prism", "perp"], ["pyr", "par"], ["pyr", "perp"], ["tprism", "perp"]];

export const TEMPLATES = [
    { id: "7.19.p01", std: "7.19", lvl: 1, pic: "solid", name: "A cut parallel to the base",
        make(r) {
            const [k, cut] = r.pick(L1), n = tall(r), ans = shapeOf(k, cut) + " (" + NAME[k] + ")";
            const wrong = r.shuffle(["A circle", "A rectangle", "A square", "A triangle", "An oval"].filter((s) => s !== shapeOf(k, cut)).map((s) => s + " (" + NAME[k] + ")")).slice(0, 3);
            return { q: (k === "sph" ? "A sphere of radius " + n + " cm" : "This " + NAME[k] + " is " + n + " cm tall") + ". The dashed plane cuts it. What shape is the cut face? " + fig(k, cut, n), a: ans, ch: choices(r, ans, wrong),
                st: [k === "sph" ? "Any flat cut through a sphere makes a circle." : "A cut parallel to the base copies the base.", "Read the solid, then name the flat face the cut makes."] };
        } },
    { id: "7.19.p02", std: "7.19", lvl: 1, pic: "solid", name: "Any slice of a sphere is a circle",
        make(r) {
            const cut = r.pick(["any", "par", "perp"]), n = tall(r), ans = "A circle (sphere, " + cut + " cut)";
            return { q: "A sphere of radius " + n + " cm is sliced by a plane. What shape is the cut face? " + fig("sph", cut === "any" ? "any" : cut, n), a: ans,
                ch: choices(r, ans, ["An oval (sphere, " + cut + " cut)", "A square (sphere, " + cut + " cut)", "A triangle (sphere, " + cut + " cut)"]),
                st: ["Every point on a sphere is the same distance from the center.", "A flat cut through a sphere always makes a circle."] };
        } },
    { id: "7.19.p03", std: "7.19", lvl: 2, pic: "solid", name: "A cut straight down through a solid",
        make(r) {
            const [k, cut] = r.pick(L2.filter((x) => x[1] === "perp")), n = tall(r), ans = shapeOf(k, cut) + " (" + NAME[k] + ", down)";
            return { q: "This " + NAME[k] + " is " + n + " cm tall. The dashed plane cuts straight down. What shape is the cut face? " + fig(k, cut, n), a: ans,
                ch: choices(r, ans, r.shuffle(["A circle", "A rectangle", "A square", "A triangle", "A trapezoid"].filter((s) => s !== shapeOf(k, cut)).map((s) => s + " (" + NAME[k] + ", down)")).slice(0, 3)),
                st: ["A cut straight down, perpendicular to the base, follows the height.", "Trace the edges the plane meets, then name that flat shape."] };
        } },
    { id: "7.19.p04", std: "7.19", lvl: 2, pic: "solid", name: "Two cuts of a square pyramid",
        make(r) {
            const cut = r.pick(["par", "perp"]), n = tall(r), ans = shapeOf("pyr", cut) + " (pyramid, " + cut + ")";
            return { q: "This square pyramid is " + n + " cm tall. The dashed plane cuts it. What shape is the cut face? " + fig("pyr", cut, n), a: ans,
                ch: choices(r, ans, r.shuffle(["A square", "A triangle", "A rectangle", "A circle", "A trapezoid"].filter((s) => s !== shapeOf("pyr", cut)).map((s) => s + " (pyramid, " + cut + ")")).slice(0, 3)),
                st: [cut === "par" ? "A cut parallel to the square base makes a smaller square." : "A cut straight down through the top vertex makes a triangle.", "Look at whether the cut is parallel to the base or through the apex."] };
        } },
    { id: "7.19.p05", std: "7.19", lvl: 3, pic: "solid", name: "A corner cut of a cube, or a slanted cylinder cut",
        make(r) {
            const kind = r.pick(["corner", "slant"]);
            if (kind === "corner") {
                const ans = "A triangle (cube corner cut)";
                const n = tall(r);
                return { q: "This cube has edges of " + n + " cm. The dashed plane cuts one corner, crossing three faces. What shape is the cut face? " + fig("cube", "corner", n), a: ans,
                    ch: choices(r, ans, ["A square (cube corner cut)", "A rectangle (cube corner cut)", "A hexagon (cube corner cut)"]),
                    st: ["The plane meets three faces of the cube.", "Three faces make three edges on the cut, so the face is a triangle."] };
            }
            const ans = "An oval (slanted cylinder cut)";
            const n = tall(r);
            return { q: "This cylinder is " + n + " cm tall. The dashed plane cuts it on a slant. What shape is the cut face? " + fig("cyl", "slant", n), a: ans,
                ch: choices(r, ans, ["A circle (slanted cylinder cut)", "A rectangle (slanted cylinder cut)", "A triangle (slanted cylinder cut)"]),
                st: ["A cut parallel to the circular base would make a circle.", "A slanted cut stretches that circle into an oval."] };
        } },
    { id: "7.19.p06", std: "7.19", lvl: 3, pic: "solid", name: "Find and fix a cross-section mistake",
        make(r) {
            const who = r.pick(NAMES), kind = r.pick(["cyl", "cone", "sph"]);
            if (kind === "cyl") {
                const ans = "A rectangle: " + who + " treated a down cut as a circle.";
                if (ans.length > 80) return null;
                const n = tall(r);
                return { q: who + " says the cut face of this " + n + " cm cylinder is a circle. What is the cut face, and what went wrong? " + fig("cyl", "perp", n), a: ans,
                    ch: choices(r, ans, [who + " is right: every cylinder cut is a circle.", "A circle: the cut is parallel to the base.", "A triangle: the cut goes through the side."]),
                    st: ["Look at the dashed plane: it stands straight up through the cylinder.", "That cut meets the curved side in two straight lines and the bases in two segments, so the face is a rectangle."] };
            }
            if (kind === "cone") {
                const ans = "A triangle: " + who + " treated a down cut as a circle.";
                if (ans.length > 80) return null;
                const n = tall(r);
                return { q: who + " says the cut face of this " + n + " cm cone is a circle. What is the cut face, and what went wrong? " + fig("cone", "perp", n), a: ans,
                    ch: choices(r, ans, [who + " is right: every cone cut is a circle.", "A circle: the cut is parallel to the base.", "A rectangle: the cone has straight sides."]),
                    st: ["A circle would come from a cut parallel to the base.", "This plane goes through the tip and straight down, so the face is a triangle."] };
            }
            const ans = "A circle: " + who + " read the tilt as an oval.";
            if (ans.length > 80) return null;
            const n = tall(r);
            return { q: who + " says the cut face of this sphere of radius " + n + " cm is an oval. What is the cut face, and what went wrong? " + fig("sph", "any", n), a: ans,
                ch: choices(r, ans, [who + " is right: a slanted look makes an oval.", "A square: the sphere sits in a box.", "An oval: the drawing is tilted."]),
                st: ["The drawing can look tilted. The cut itself is still a circle.", "Every plane section of a sphere is a circle."] };
        } },
];
