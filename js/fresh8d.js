/* ==========================================
   Anchor Board — Fresh numbers templates, 8th grade: 8.26 (justify the Pythagorean Theorem and its converse) and
   8.29 (derive cone and sphere volume by comparing with a cylinder).
   Pure; checked by tools/fresh/fresh.test.mjs with the separate solvers in tools/fresh/solve-fresh8d.mjs.
   Levels: 1 on-ramp, 2 on level, 3 stretch (ACAP: unfamiliar context, multi-step, error-fix — not bigger numbers).
   8.28 already finds missing sides; 8.30 already uses the volume formulas. These ask why the rules work.
   Answers stay short enough for printed worksheets (Practice + Answer Bank: 22 characters).
========================================== */
import { F, frac, choices } from "./freshCore.js?v=2";

const NAMES = ["Jaylen", "Maya", "Luis", "Kara", "Devin", "Ana", "Theo", "Rosa", "Malik", "Ivy"];
const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25], [12, 16, 20], [15, 20, 25]];
const NOT = [[4, 5, 6], [5, 6, 7], [6, 7, 9], [7, 8, 10], [8, 9, 12], [9, 10, 12], [5, 8, 10], [6, 9, 12], [4, 6, 8], [5, 7, 9], [7, 9, 12], [8, 10, 13]];
const sq = (n) => n * n;
const U2 = (n) => n + " square units";
const U3 = (n, u) => n + " " + u + "³";

export const TEMPLATES = [
    /* ===== 8.26 ===== */
    { id: "8.26.g01", std: "8.26", lvl: 1, maxNum: 700, name: "Squares on the legs add to the square on the hypotenuse",
        make(r) {
            const [a, b, c] = r.pick(TRIPLES), A = sq(a), B = sq(b), C = sq(c), place = r.pick(["garden", "poster", "window", "tile", "flag", "sign"]);
            const [p, q] = r.next() < 0.5 ? [A, B] : [B, A];
            const ans = U2(C);
            return { q: "A right triangle on a " + place + " has squares on its sides. The leg squares are " + p + " and " + q + ". What is the square on the hypotenuse?", a: ans,
                ch: choices(r, ans, [U2(A + B + C) /* added all three */, U2(Math.abs(B - A)) /* subtracted */, U2(c) /* gave the side, not the square */], [U2(A + B + 1), U2(A * B)]),
                st: ["The Pythagorean Theorem says the two small squares fill the big square: a² + b² = c².", "Add the two given areas: " + A + " + " + B + "."] };
        } },
    { id: "8.26.g02", std: "8.26", lvl: 1, name: "Which side is c in a² + b² = c²?",
        make(r) {
            const [a, b, c] = r.pick(TRIPLES), order = r.shuffle([a, b, c]);
            const ans = c + " (the longest side)";
            return { q: "A right triangle has sides " + order.join(", ") + ". Which length is c in a² + b² = c²?", a: ans,
                ch: choices(r, ans, [a + " (a leg)", b + " (a leg)", a + b - c + " (added, then a leg)"]),
                st: ["c is the hypotenuse: the side across from the right angle, and the longest side.", "The two shorter sides are the legs, a and b."] };
        } },
    { id: "8.26.g03", std: "8.26", lvl: 2, maxNum: 700, name: "Use the converse: is this a right triangle?",
        make(r) {
            const right = r.next() < 0.55, [a, b, c] = r.pick(right ? TRIPLES : NOT), A = sq(a), B = sq(b), C = sq(c), S = A + B, order = r.shuffle([a, b, c]);
            const ans = right ? "Right: " + A + "+" + B + "=" + C : "Not right: " + A + "+" + B + "≠" + C;
            return { q: "A triangle has sides " + order.join(", ") + ". Use the converse of the Pythagorean Theorem. What do you find?", a: ans,
                ch: choices(r, ans, [right ? "Not right: " + a + "+" + b + "≠" + c : "Right: " + A + "+" + B + "=" + C, "Right: " + a + "+" + b + ">" + c, "Not a 3-4-5 multiple"], [right ? "Not right: sides unequal" : "Right: " + a + "+" + b + ">" + c]),
                st: ["Put the longest side in c. Here c = " + c + ".", "Check whether " + a + "² + " + b + "² equals " + c + "². Equal means a right triangle; not equal means it is not."] };
        } },
    { id: "8.26.g04", std: "8.26", lvl: 2, name: "Why the squares justify a² + b² = c²",
        make(r) {
            const [a, b] = r.pick([[3, 4], [5, 12], [6, 8], [8, 15], [7, 24], [9, 12], [12, 16], [15, 20], [12, 5], [8, 6]]), place = r.pick(["poster", "tile", "window", "flag"]);
            const c2 = sq(a) + sq(b);
            const ans = "Legs " + a + "," + b + " fill " + c2;
            return { q: "A right triangle on a " + place + " has legs " + a + " and " + b + ". Squares are drawn on all three sides. Why does this show a² + b² = c²?", a: ans,
                ch: choices(r, ans, ["All three squares match", "Big square is " + a + "+" + b, "Any triangle with " + a + "," + b], ["Squares show " + a + "+" + b + "=c"]),
                st: ["Each square's area is a side length times itself.", "On a right triangle, the two squares on the legs together have the same area as the square on the hypotenuse."] };
        } },
    { id: "8.26.g05", std: "8.26", lvl: 3, maxNum: 1200, name: "Fix a corner that is not 90°",
        make(r) {
            const [a, b, c] = r.pick(TRIPLES.slice(0, 6)), off = r.pick([-2, -1, 1, 2]), shown = c + off, who = r.pick(NAMES);
            if (shown <= b || shown === c) return null;
            const A = sq(a), B = sq(b), S = A + B;
            const ans = (off > 0 ? "Shorten " : "Lengthen ") + shown + " to " + c;
            return { q: who + " cuts boards " + a + ", " + b + ", and " + shown + " to make a 90° corner between the " + a + " and " + b + " sides. What should change?", a: ans,
                ch: choices(r, ans, ["Nothing: " + a + "+" + b + ">" + shown, (off > 0 ? "Lengthen" : "Shorten") + " " + shown + " to " + c, "Shorten " + shown + " to " + (a + b)], ["Nothing: already 90°"]),
                st: ["The corner between the " + a + " and " + b + " sides is 90° only if " + a + "² + " + b + "² equals the third side squared.", A + " + " + B + " = " + S + ", so the third side should be " + c + ", not " + shown + "."] };
        } },
    { id: "8.26.g06", std: "8.26", lvl: 3, maxNum: 700, name: "Find and fix a converse mistake",
        make(r) {
            const who = r.pick(NAMES), [a, b, c] = r.pick(NOT), A = sq(a), B = sq(b), C = sq(c), S = A + B;
            const ans = "Not right: " + A + "+" + B + "≠" + C;
            return { q: who + " says sides " + a + ", " + b + ", and " + c + " make a right triangle because " + a + " + " + b + " > " + c + ". What is the correct check?", a: ans,
                ch: choices(r, ans, [who + " is right", "Right: " + A + "+" + B + "=" + C, "Not right: sides unequal"], ["Right: " + a + "+" + b + "=" + (a + b)]),
                st: ["The triangle inequality only says the sides can close. It does not say the corner is 90°.", "Use the converse: compare " + a + "² + " + b + "² with " + c + "²."] };
        } },

    /* ===== 8.29 ===== */
    { id: "8.29.g01", std: "8.29", lvl: 1, maxNum: 400, name: "A cone holds one third of the matching cylinder",
        make(r) {
            const v = r.pick([24, 30, 36, 42, 45, 48, 54, 60, 72, 90, 96, 108]), u = r.pick(["cm", "in", "m"]);
            if (v % 3) return null;
            const ans = U3(v / 3, u) + " (cone)";
            return { q: "A cylinder holds " + v + " " + u + "³. A cone has the same radius and height. What is the cone's volume?", a: ans,
                ch: choices(r, ans, [U3(v, u) + " (cone)" /* same as the cylinder */, U3(v / 2, u) + " (cone)" /* half, not a third */, U3(v * 3, u) + " (cone)"], [U3(v / 3 + 3, u) + " (cone)", U3(v - 3, u) + " (cone)"]),
                st: ["A cone holds {1/3} of a cylinder with the same base and height.", "Divide the cylinder's volume by 3."] };
        } },
    { id: "8.29.g02", std: "8.29", lvl: 1, name: "Three cones fill the matching cylinder",
        make(r) {
            const who = r.pick(NAMES), thing = r.pick(["can", "jar", "tank", "cup"]);
            const ans = "3 pours fill the " + thing;
            return { q: who + " fills a cone and pours it into a " + thing + " with the same radius and height. How many full cones fill the " + thing + "?", a: ans,
                ch: choices(r, ans, ["1 pour fills the " + thing, "2 pours fill the " + thing, "4 pours fill the " + thing], ["6 pours fill the " + thing]),
                st: ["The cone holds one third of the cylinder.", "It takes 3 full cones to fill the cylinder exactly."] };
        } },
    { id: "8.29.g03", std: "8.29", lvl: 2, name: "A sphere is two thirds of the cylinder around it",
        make(r) {
            const ask = r.pick(["frac", "vol"]), v = r.pick([36, 45, 54, 60, 72, 90, 108, 120, 135, 144]), u = r.pick(["cm", "in", "m"]);
            if (ask === "frac") {
                const rad = r.int(2, 12), ans = "{2/3} of cylinder r=" + rad;
                return { q: "A sphere of radius " + rad + " fits snugly in a cylinder: same radius, height " + (2 * rad) + ". What part of the cylinder does the sphere fill?", a: ans,
                    ch: choices(r, ans, ["{1/3} of cylinder r=" + rad, "{1/2} of cylinder r=" + rad, "{3/4} of cylinder r=" + rad], ["{4/3} of cylinder r=" + rad]),
                    st: ["The cylinder around the sphere has height 2r.", "The sphere holds {2/3} of that cylinder."] };
            }
            if ((2 * v) % 3) return null;
            const ans = U3((2 * v) / 3, u) + " (sphere)";
            return { q: "A cylinder that just fits around a sphere holds " + v + " " + u + "³. What is the sphere's volume?", a: ans,
                ch: choices(r, ans, [U3(v / 3, u) + " (sphere)" /* used {1/3} */, U3(v / 2, u) + " (sphere)", U3(v, u) + " (sphere)"], [U3((2 * v) / 3 + 4, u) + " (sphere)"]),
                st: ["The sphere holds {2/3} of the cylinder that just fits around it.", "Take two thirds of " + v + "."] };
        } },
    { id: "8.29.g04", std: "8.29", lvl: 2, name: "Where the cone formula comes from",
        make(r) {
            const rad = r.int(2, 7), h = r.int(3, 10);
            const ans = "{1/3}πr²h, r=" + rad + " h=" + h;
            return { q: "A cylinder has radius " + rad + " and height " + h + ", so V = πr²h. How do you get the matching cone's volume?", a: ans,
                ch: choices(r, ans, ["{1/2}πr²h, r=" + rad + " h=" + h, "πr²h, r=" + rad + " h=" + h, "{4/3}πr³, r=" + rad], ["{2/3}πr²h, r=" + rad + " h=" + h]),
                st: ["Three cones of water fill the matching cylinder.", "So the cone is one third of πr²h."] };
        } },
    { id: "8.29.g05", std: "8.29", lvl: 3, maxNum: 400, name: "Empty space around a sphere in its cylinder",
        make(r) {
            const v = r.pick([36, 45, 54, 72, 90, 108, 135, 150]), u = r.pick(["cm", "in"]), who = r.pick(NAMES);
            if (v % 3) return null;
            const ans = U3(v / 3, u) + " empty";
            return { q: "A sphere fits tightly in a cylinder that holds " + v + " " + u + "³. " + who + " wants the empty space around the sphere. How much is that?", a: ans,
                ch: choices(r, ans, [U3((2 * v) / 3, u) + " empty" /* gave the sphere */, U3(v / 2, u) + " empty", U3(v, u) + " empty"], [U3(v / 3 + 5, u) + " empty"]),
                st: ["The sphere fills {2/3} of the cylinder, so the empty space is the leftover {1/3}.", "Divide the cylinder's volume by 3."] };
        } },
    { id: "8.29.g06", std: "8.29", lvl: 3, maxNum: 400, name: "Find and fix a cone-volume mistake",
        make(r) {
            const who = r.pick(NAMES), v = r.pick([36, 48, 54, 60, 72, 90, 96]), u = r.pick(["cm", "in"]);
            if (v % 3 || v % 2) return null;
            const his = v / 2, right = v / 3;
            const ans = U3(right, u) + ": use {1/3}";
            return { q: "A cylinder holds " + v + " " + u + "³. " + who + " used half and got " + his + " " + u + "³ for the matching cone. What is the cone, and what went wrong?", a: ans,
                ch: choices(r, ans, [U3(his, u) + ": work is correct", U3(v, u) + ": matches cylinder", U3(right, u) + ": use {1/2}"], [U3(right, u) + ": use {2/3}"]),
                st: ["Pouring shows it takes 3 cones, not 2, to fill the cylinder.", "The cone holds {1/3} of " + v + ", which is " + right + "."] };
        } },
];
