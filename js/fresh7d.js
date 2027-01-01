/* ==========================================
   Anchor Board — Fresh numbers templates, 7th grade: 7.18 (construct triangles from three measures).
   Pure; checked by tools/fresh/fresh.test.mjs with the separate solvers in tools/fresh/solve-fresh7d.mjs.
   Levels: 1 on-ramp, 2 on level, 3 stretch (ACAP: unfamiliar context, multi-step, error-fix — not bigger numbers).
   make(r) returns { q, a, ch, st } or null to try other numbers. Each wrong choice is a real mistake, named beside it.
   Answers stay short enough for printed worksheets (Practice + Answer Bank: 22 characters).
========================================== */
import { choices } from "./freshCore.js?v=2";

const NAMES = ["Jaylen", "Maya", "Luis", "Kara", "Devin", "Ana", "Theo", "Rosa", "Malik", "Ivy"];
const U = (n, u) => n + " " + u;
const sides = (a, b, c, u) => a + " " + u + ", " + b + " " + u + ", and " + c + " " + u;
const angs = (a, b, c) => a + "°, " + b + "°, and " + c + "°";
const okSides = (a, b, c) => a + b > c && a + c > b && b + c > a;
const sorted3 = (a, b, c) => [a, b, c].slice().sort((x, y) => x - y);

function pickSides(r, want) {
    for (let t = 0; t < 40; t++) {
        const a = r.int(3, 12), b = r.int(a, 14), c = r.int(b, a + b + 3);
        if (c > 24) continue;
        const ok = okSides(a, b, c);
        if (want === "yes" && ok && a + b !== c) return sorted3(a, b, c);
        if (want === "no" && !ok) return sorted3(a, b, c);
        if (want === "flat" && a + b === c) return sorted3(a, b, c);
        if (want == null) return sorted3(a, b, c);
    }
    return want === "yes" ? [5, 7, 9] : want === "flat" ? [4, 6, 10] : [3, 4, 9];
}

export const TEMPLATES = [
    { id: "7.18.g01", std: "7.18", lvl: 1, name: "Do three sides make a triangle?",
        make(r) {
            const kind = r.pick(["yes", "yes", "no", "flat"]), [a, b, c] = pickSides(r, kind), u = r.pick(["cm", "in", "ft"]);
            const yes = okSides(a, b, c), sum = a + b;
            const ans = yes ? "Closes: " + a + "+" + b + ">" + c : sum === c ? "Flat: " + a + "+" + b + "=" + c : "Open: " + a + "+" + b + "<" + c;
            const wrong = yes
                ? ["Open: " + a + "+" + b + "<" + c, "Closes: sides look different", "Needs a right angle"]
                : ["Closes: " + b + "+" + c + ">" + a, "Closes: short sides look close", "Open: sides are not equal"];
            return { q: "Can sticks of " + sides(a, b, c, u) + " make a triangle?", a: ans, ch: choices(r, ans, wrong),
                st: ["Add the two shorter sides: " + a + " + " + b + " = " + sum + ".", "That sum must be greater than the longest side, " + c + ". Equal is not enough: the sticks would lie flat."] };
        } },
    { id: "7.18.g02", std: "7.18", lvl: 1, name: "Do three angles make a triangle?",
        make(r) {
            const a = r.int(25, 80), b = r.int(25, 80), want = r.next() < 0.55, c = want ? 180 - a - b : 180 - a - b + r.pick([-20, -12, 12, 18, 25]);
            if (c < 20 || c > 130 || a + b + c === 180 && !want) return null;
            if (want && a + b + c !== 180) return null;
            const sum = a + b + c, ans = want ? "Closes: sum 180°" : "Open: sum " + sum + "°";
            return { q: "Can a triangle have angles of " + angs(a, b, c) + "?", a: ans,
                ch: choices(r, ans, [want ? "Open: sum " + sum + "°" : "Closes: sum 180°", "Closes: each under 180°", "Needs a 90° angle"]),
                st: ["The three angles of a triangle always add to 180°.", "Add " + a + " + " + b + " + " + c + " and compare with 180."] };
        } },
    { id: "7.18.g03", std: "7.18", lvl: 2, name: "How many triangles from three sides?",
        make(r) {
            const kind = r.pick(["one", "one", "none"]), [a, b, c] = pickSides(r, kind === "one" ? "yes" : r.pick(["no", "flat"]));
            const one = okSides(a, b, c), u = r.pick(["cm", "in", "m"]);
            const ans = one ? "One: sides " + a + ", " + b + ", " + c : "None: " + a + "+" + b + (a + b === c ? "=" : "<") + c;
            return { q: "How many different triangles can you make with sides " + sides(a, b, c, u) + "?", a: ans,
                ch: choices(r, ans, [one ? "None: " + a + "+" + b + "<" + c : "One: sides " + a + ", " + b + ", " + c, "Many: same sides, new sizes", one ? "Two: acute and obtuse" : "Many: any three lengths"], [one ? "None: sides are not equal" : "One: sides " + a + ", " + b + ", " + c]),
                st: ["Check the triangle inequality: the two shorter sides must add to more than the longest.", one ? "If they do, those three sides lock one triangle. You cannot change the size or the angles." : "If they do not, the sides cannot close."] };
        } },
    { id: "7.18.g04", std: "7.18", lvl: 2, name: "How many triangles from three angles?",
        make(r) {
            const a = r.int(30, 70), b = r.int(30, 75), ok = r.next() < 0.6, c = ok ? 180 - a - b : 180 - a - b + r.pick([10, 15, 20, -15]);
            if (c < 20 || c > 120) return null;
            const sum = a + b + c, good = sum === 180;
            const ans = good ? "Many sizes: " + a + "-" + b + "-" + c : "None: sum " + sum + "°";
            return { q: "Angles of " + angs(a, b, c) + " are given. How many triangles can you make?", a: ans,
                ch: choices(r, ans, [good ? "None: sum " + sum + "°" : "Many sizes: " + a + "-" + b + "-" + c, "Exactly one: size fixed", good ? "Exactly one: size fixed" : "Exactly one: size fixed"], ["Two: one small, one large"]),
                st: ["Add the three angles. They must add to 180°, or no triangle can close.", good ? "Three angles fix the shape, but not the size. You can draw a small one or a large one." : "These angles do not add to 180°, so they cannot be a triangle."] };
        } },
    { id: "7.18.g05", std: "7.18", lvl: 3, name: "Which length can be the third side?",
        make(r) {
            const a = r.int(5, 12), b = r.int(a + 1, 14), lo = b - a, hi = a + b, u = r.pick(["cm", "in", "ft"]);
            const good = r.int(lo + 1, hi - 1), tooSmall = lo, tooBig = hi;
            if (good === tooSmall || good === tooBig) return null;
            const ans = U(good, u);
            return { q: "Two sides of a triangular garden bed are " + a + " " + u + " and " + b + " " + u + ". Which length can the third side be?", a: ans,
                ch: choices(r, ans, [U(tooSmall, u) /* equal to the difference: flat */, U(tooBig, u) /* equal to the sum: flat */, U(hi + 2, u)], [U(lo > 1 ? lo - 1 : hi + 3, u), U(hi + 4, u)]),
                st: ["The third side must be greater than " + b + " − " + a + " = " + lo + " and less than " + a + " + " + b + " = " + hi + ".", "A length equal to " + lo + " or " + hi + " makes the sticks lie flat, not a triangle."] };
        } },
    { id: "7.18.g06", std: "7.18", lvl: 3, name: "Find and fix a triangle-construction mistake",
        make(r) {
            const who = r.pick(NAMES), kind = r.pick(["sides", "angles", "aaa"]);
            if (kind === "sides") {
                const [a, b, c] = pickSides(r, r.pick(["no", "flat"]));
                const ans = "Check " + a + "+" + b + " vs " + c;
                return { q: who + " says sides " + a + ", " + b + ", and " + c + " make a triangle because " + b + " + " + c + " > " + a + ". What is wrong?", a: ans,
                    ch: choices(r, ans, [who + " is right", "Sides must all be equal", "Needs a 90° angle"], ["Check " + a + "+" + c + " vs " + b]),
                    st: ["Check the two shorter sides against the longest, not a short side against the other two.", "Here the longest side is " + c + ". Compare " + a + " + " + b + " with " + c + "."] };
            }
            if (kind === "angles") {
                const a = r.int(40, 58), b = r.int(40, 58), c = 180 - a - b + r.pick([8, 12, 15]);
                if (c < 40 || c >= 90) return null;
                const sum = a + b + c, ans = "Sum is " + sum + "°, not 180°";
                return { q: who + " says angles " + angs(a, b, c) + " make a triangle because each angle is less than 90°. What is wrong?", a: ans,
                    ch: choices(r, ans, [who + " is right", "Needs a 90° angle", "Angles must all be equal"], ["Sum is 180°, so they work"]),
                    st: ["Acute angles are not enough. The three angles must add to 180°.", "Add them and compare with 180."] };
            }
            const a = r.int(35, 60), b = r.int(40, 70), c = 180 - a - b; if (c < 30 || c > 90) return null;
            const ans = "Many sizes: " + a + "-" + b + "-" + c;
            return { q: who + " says angles " + angs(a, b, c) + " make exactly one triangle. What is wrong?", a: ans,
                ch: choices(r, ans, [who + " is right", "These angles cannot close", "Exactly one: size is fixed"], ["Two: acute and obtuse"]),
                st: ["The three angles add to 180°, so a triangle can close.", "The angles fix the shape. You can still draw a small triangle or a large one."] };
        } },
];
