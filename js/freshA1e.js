/* ==========================================
   Anchor Board — Fresh numbers templates, Algebra I: Alg I.21, I.23, I.28, I.30, I.32, I.35, I.36, I.38, I.39, I.41.
   Pure; checked by tools/fresh/fresh.test.mjs with tools/fresh/solve-freshA1e.mjs.
   Levels: 1 on-ramp, 2 on level, 3 stretch (ACAP: interpret, compare, error-fix — not bigger numbers).
========================================== */
import { choices } from "./freshCore.js?v=2";

const NAMES = ["Ava", "Ben", "Mia", "Lee", "Zoe", "Kai", "Ana", "Eli", "Ivy", "Sam"];
const pct = (k, t) => Math.round((100 * k) / t);
const S = (n) => (n < 0 ? "−" + Math.abs(n) : String(n));

export const TEMPLATES = [
    /* ===== Alg I.21: compare functions in different forms ===== */
    { id: "AlgI.21.g01", std: "Alg I.21", lvl: 1, name: "Which form shows a function?",
        make(r) {
            const m = r.int(2, 6), b = r.int(1, 8), ans = "y = " + m + "x + " + b;
            return { q: "Which representation is a function with a constant rate of change?", a: ans,
                ch: choices(r, ans, ["A circle on a graph", "A table where one x has two y-values", "x = " + b]),
                st: ["A function gives one output for each input.", "A constant rate of change is linear: y = mx + b."] };
        } },
    { id: "AlgI.21.g02", std: "Alg I.21", lvl: 1, name: "Match a table to a linear rule",
        make(r) {
            const m = r.int(2, 7), b = r.int(1, 6), ans = "y = " + m + "x + " + b;
            return { q: "A table shows x = 0, 1, 2 and y = " + b + ", " + (m + b) + ", " + (2 * m + b) + ". Which equation matches?", a: ans,
                ch: choices(r, ans, ["y = " + b + "x + " + m, "y = " + m + "x", "y = " + (m + b) + "x"]),
                st: ["At x = 0, y is the starting value " + b + ".", "Each step of 1 in x adds " + m + " to y."] };
        } },
    { id: "AlgI.21.g03", std: "Alg I.21", lvl: 2, name: "Compare a table and an equation",
        make(r) {
            const m = r.int(2, 5), b = r.int(1, 6), x = r.int(3, 6), match = r.next() < 0.5, y = m * x + b + (match ? 0 : 1), ans = match ? "Both give y = " + y + " when x = " + x + "." : "The equation gives y = " + (m * x + b) + ", not " + y + ".";
            return { q: "A table has (x, y) = (" + x + ", " + y + "). Does y = " + m + "x + " + b + " match that row?", a: ans,
                ch: choices(r, ans, [match ? "The equation gives y = " + (y + 1) + ", not " + y + "." : "Both give y = " + y + " when x = " + x + ".", "It matches only because x = " + x + " is even.", "A table cannot match an equation."]),
                st: ["Put " + x + " into the equation.", "Compare that output with the table's y."] };
        } },
    { id: "AlgI.21.g04", std: "Alg I.21", lvl: 2, name: "Which function has the greater rate?",
        make(r) {
            const a = r.int(2, 12), b = a + r.int(1, 6), ans = "y = " + b + "x has the greater rate.";
            return { q: "Which function has the greater rate of change: y = " + a + "x or y = " + b + "x?", a: ans,
                ch: choices(r, ans, ["y = " + a + "x has the greater rate.", "They have the same rate.", "y = " + a + "x, because it is written first."]),
                st: ["The rate of change is the coefficient of x.", "Compare " + a + " and " + b + "."] };
        } },
    { id: "AlgI.21.g05", std: "Alg I.21", lvl: 3, name: "Find the mistake comparing two forms",
        make(r) {
            const who = r.pick(NAMES), m = r.int(2, 5), b = r.int(2, 6);
            const ans = who + " compared the constants. The rates are " + m + " and " + (m + 1) + ".";
            return { q: who + " says y = " + m + "x + " + b + " grows faster than y = " + (m + 1) + "x + 1 because " + b + " > 1. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The functions have the same rate.", "The first function is not linear."]),
                st: ["A larger starting value does not mean a faster rate.", "Compare the coefficients of x."] };
        } },
    { id: "AlgI.21.g06", std: "Alg I.21", lvl: 3, name: "Same function in two forms?",
        make(r) {
            const m = r.int(2, 5), b = r.int(1, 5), same = r.next() < 0.5;
            const y2 = same ? 2 * m + b : 2 * m + b + 1;
            const ans = same ? "Yes. The table and the equation match." : "No. At x = 2 the table has " + y2 + ", but the equation gives " + (2 * m + b) + ".";
            return { q: "A table shows x = 0, 1, 2 and y = " + b + ", " + (m + b) + ", " + y2 + ". Is this the same function as y = " + m + "x + " + b + "?", a: ans,
                ch: choices(r, ans, [same ? "No. At x = 2 the table has " + y2 + ", but the equation gives " + (2 * m + b) + "." : "Yes. The table and the equation match.", "They match only because both use x.", "Tables cannot show functions."]),
                st: ["Check each table row in the equation.", "One mismatch means they are not the same function."] };
        } },

    /* ===== Alg I.23: transformations of functions ===== */
    { id: "AlgI.23.g01", std: "Alg I.23", lvl: 1, name: "Shift a graph up",
        make(r) {
            const k = r.int(2, 28), ans = "y = f(x) + " + k;
            return { q: "The graph of y = f(x) is shifted up " + k + " units. Which equation matches?", a: ans,
                ch: choices(r, ans, ["y = f(x) − " + k, "y = f(x + " + k + ")", "y = " + k + "f(x)"]),
                st: ["Adding outside the function moves the graph up or down.", "Up " + k + " means add " + k + " to the output."] };
        } },
    { id: "AlgI.23.g02", std: "Alg I.23", lvl: 1, name: "Shift a graph right",
        make(r) {
            const k = r.int(2, 28), ans = "y = f(x − " + k + ")";
            return { q: "The graph of y = f(x) is shifted right " + k + " units. Which equation matches?", a: ans,
                ch: choices(r, ans, ["y = f(x + " + k + ")", "y = f(x) − " + k, "y = f(x) + " + k]),
                st: ["A change inside the function moves the graph left or right.", "Right " + k + " uses x − " + k + "."] };
        } },
    { id: "AlgI.23.g03", std: "Alg I.23", lvl: 2, name: "Reflect over the x-axis",
        make(r) {
            const m = r.int(2, 6), b = r.int(1, 6), ans = "y = −" + m + "x − " + b;
            return { q: "The graph of y = " + m + "x + " + b + " is reflected over the x-axis. Which equation matches?", a: ans,
                ch: choices(r, ans, ["y = " + m + "x − " + b, "y = −" + m + "x + " + b, "y = " + m + "x + " + b]),
                st: ["A reflection over the x-axis changes the sign of every y-value.", "Multiply the whole rule by −1."] };
        } },
    { id: "AlgI.23.g04", std: "Alg I.23", lvl: 2, name: "Vertical stretch",
        make(r) {
            const k = r.int(2, 28), ans = "y = " + k + "f(x)";
            return { q: "The graph of y = f(x) is stretched vertically by a factor of " + k + ". Which equation matches?", a: ans,
                ch: choices(r, ans, ["The graph shifts left " + k + ".", "The graph shifts up " + k + ".", "The graph shifts right " + k + "."]),
                st: ["A vertical stretch multiplies the outputs.", "Multiply f(x) by " + k + "."] };
        } },
    { id: "AlgI.23.g05", std: "Alg I.23", lvl: 3, name: "Find the mistake in a shift",
        make(r) {
            const who = r.pick(NAMES), k = r.int(2, 7);
            const ans = who + " shifted the wrong way. Right " + k + " is y = f(x − " + k + ").";
            return { q: who + " says a shift right " + k + " is y = f(x + " + k + "). What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "It should be y = f(x) + " + k + ".", "It should be y = " + k + "f(x)."]),
                st: ["Inside changes move the graph opposite the sign.", "x + " + k + " shifts left, not right."] };
        } },
    { id: "AlgI.23.g06", std: "Alg I.23", lvl: 3, name: "Name two transformations",
        make(r) {
            const k = r.int(2, 6), h = r.int(1, 5), ans = "Shift right " + h + ", then up " + k + ".";
            return { q: "How does y = f(x − " + h + ") + " + k + " move the graph of y = f(x)?", a: ans,
                ch: choices(r, ans, ["Shift left " + h + ", then up " + k + ".", "Shift right " + h + ", then down " + k + ".", "Stretch by " + k + " and shift up " + h + "."]),
                st: ["x − " + h + " inside shifts right " + h + ".", "Adding " + k + " outside shifts up " + k + "."] };
        } },

    /* ===== Alg I.28: key features of functions ===== */
    { id: "AlgI.28.g01", std: "Alg I.28", lvl: 1, name: "Find the y-intercept of a linear function",
        make(r) {
            const m = r.int(2, 6), b = r.int(1, 8), ans = String(b);
            return { q: "What is the y-intercept of y = " + m + "x + " + b + "?", a: ans,
                ch: choices(r, ans, [String(m), String(m + b), "0"], [String(b + 1)]),
                st: ["The y-intercept is the y-value when x = 0.", "In y = mx + b, that value is b."] };
        } },
    { id: "AlgI.28.g02", std: "Alg I.28", lvl: 1, name: "Find the vertex of a square function",
        make(r) {
            const h = r.int(1, 6), k = r.int(1, 7), ans = "(" + h + ", " + k + ")";
            return { q: "What is the vertex of y = (x − " + h + ")² + " + k + "?", a: ans,
                ch: choices(r, ans, ["(" + k + ", " + h + ")", "(−" + h + ", " + k + ")", "(0, " + k + ")"], ["(" + h + ", 0)"]),
                st: ["In y = (x − h)² + k, the vertex is (h, k).", "Read h from inside and k from outside."] };
        } },
    { id: "AlgI.28.g03", std: "Alg I.28", lvl: 2, name: "Find a zero of a linear function",
        make(r) {
            const m = r.int(2, 6), z = r.int(2, 8), ans = String(z);
            return { q: "What is the zero of y = " + m + "x − " + m * z + "?", a: ans,
                ch: choices(r, ans, [String(m * z), String(m), "0"], [String(z + 1), S(-z)]),
                st: ["A zero is an x-value where y = 0.", "Solve " + m + "x − " + m * z + " = 0."] };
        } },
    { id: "AlgI.28.g04", std: "Alg I.28", lvl: 2, name: "Maximum or minimum of a parabola",
        make(r) {
            const k = r.int(2, 16), h = r.int(1, 6), up = r.next() < 0.5, ans = up ? "Minimum " + k : "Maximum " + k;
            return { q: "Does y = " + (up ? "" : "−") + "(x − " + h + ")² + " + k + " have a maximum or a minimum, and what is that value?", a: ans,
                ch: choices(r, ans, [up ? "Maximum " + k : "Minimum " + k, "Minimum 1", "Maximum 1"]),
                st: ["A positive square opens up: minimum.", "A negative square opens down: maximum. The value is k."] };
        } },
    { id: "AlgI.28.g05", std: "Alg I.28", lvl: 3, name: "Find the mistake reading a vertex",
        make(r) {
            const who = r.pick(NAMES), h = r.int(2, 5), k = r.int(1, 4);
            const ans = who + " swapped the coordinates. The vertex is (" + h + ", " + k + ").";
            return { q: who + " says the vertex of y = (x − " + h + ")² + " + k + " is (" + k + ", " + h + "). What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The vertex is (0, " + k + ").", "The vertex is (−" + h + ", " + k + ")."]),
                st: ["The x-coordinate of the vertex comes from inside the square.", "The y-coordinate is the added constant."] };
        } },
    { id: "AlgI.28.g06", std: "Alg I.28", lvl: 3, name: "Interpret a key feature in context",
        make(r) {
            const h = r.int(2, 12), peak = r.pick([8, 10, 12, 14, 16, 18]), ans = "The ball is highest after " + h + " seconds.";
            return { q: "A ball's height is h(t) = −(t − " + h + ")² + " + peak + ". What does the vertex tell you?", a: ans,
                ch: choices(r, ans, ["The ball starts at " + h + " feet.", "The ball lands after " + h + " seconds.", "The ball is highest at " + peak + " seconds."]),
                st: ["The vertex of a downward parabola is the highest point.", "The t-coordinate is the time of that highest point."] };
        } },

    /* ===== Alg I.30: graph functions ===== */
    { id: "AlgI.30.g01", std: "Alg I.30", lvl: 1, name: "Which point is on the graph?",
        make(r) {
            const m = r.int(2, 5), b = r.int(1, 6), x = r.int(1, 4), y = m * x + b, ans = "(" + x + ", " + y + ")";
            return { q: "Which point is on the graph of y = " + m + "x + " + b + "?", a: ans,
                ch: choices(r, ans, ["(" + x + ", " + (y + 1) + ")", "(" + y + ", " + x + ")", "(0, " + (b + 1) + ")"], ["(" + (x + 1) + ", " + y + ")"]),
                st: ["Put the x-value into the equation.", "The point is on the graph when the y-value matches."] };
        } },
    { id: "AlgI.30.g02", std: "Alg I.30", lvl: 1, name: "End behavior of a line",
        make(r) {
            const m = r.int(2, 16), b = r.int(1, 8), ans = "As x increases, y increases.";
            return { q: "What is the end behavior of y = " + m + "x − " + b + " as x goes to the right?", a: ans,
                ch: choices(r, ans, ["As x increases, y decreases.", "y stays at −3.", "The graph stops at x = " + m + "."]),
                st: ["A positive slope rises to the right.", "As x gets larger, y gets larger."] };
        } },
    { id: "AlgI.30.g03", std: "Alg I.30", lvl: 2, name: "Which graph shape matches the equation?",
        make(r) {
            const kind = r.pick(["linear", "quadratic", "absolute"]), m = r.int(2, 6), b = r.int(1, 5), ans = kind === "linear" ? "A straight line" : kind === "quadratic" ? "A parabola" : "A V shape";
            const eq = kind === "linear" ? "y = " + m + "x + " + b : kind === "quadratic" ? "y = " + m + "x²" : "y = |" + m + "x|";
            return { q: "What shape is the graph of " + eq + "?", a: ans,
                ch: choices(r, ans, ["A straight line", "A parabola", "A V shape", "A circle"].filter((x) => x !== ans).slice(0, 3)),
                st: ["Linear graphs are lines.", "x² makes a parabola; |x| makes a V."] };
        } },
    { id: "AlgI.30.g04", std: "Alg I.30", lvl: 2, name: "Plot the intercepts of a line",
        make(r) {
            const a = r.int(2, 7), b = r.int(2, 8), ans = "(0, " + b + ") and (" + a + ", 0)";
            return { q: "A line has y-intercept " + b + " and x-intercept " + a + ". Which intercepts should the graph show?", a: ans,
                ch: choices(r, ans, ["(0, " + a + ") and (" + b + ", 0)", "(" + a + ", " + b + ") only", "(0, 0) and (" + a + ", " + b + ")"]),
                st: ["The y-intercept is on the y-axis: x = 0.", "The x-intercept is on the x-axis: y = 0."] };
        } },
    { id: "AlgI.30.g05", std: "Alg I.30", lvl: 3, name: "Find the mistake graphing a function",
        make(r) {
            const who = r.pick(NAMES), m = r.int(2, 6), b = r.int(2, 7); if (m === b) return null;
            const ans = who + " plotted the intercepts swapped. The y-intercept is (0, " + b + ").";
            return { q: who + " graphs y = " + m + "x + " + b + " and puts the y-intercept at (" + b + ", 0). What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The y-intercept is (0, " + m + ").", "The line has no intercepts."]),
                st: ["The y-intercept has x = 0.", "The point (" + b + ", 0) is on the x-axis."] };
        } },
    { id: "AlgI.30.g06", std: "Alg I.30", lvl: 3, name: "Which feature must the graph show?",
        make(r) {
            const h = r.int(1, 6), k = r.int(2, 7), ans = "A lowest point at (" + h + ", " + k + ")";
            return { q: "What key feature must the graph of y = (x − " + h + ")² + " + k + " show?", a: ans,
                ch: choices(r, ans, ["A highest point at (" + h + ", " + k + ")", "A y-intercept at (0, " + h + ")", "A straight line with slope " + k]),
                st: ["A positive square opens upward.", "The vertex (" + h + ", " + k + ") is the lowest point."] };
        } },

    /* ===== Alg I.32: bivariate categorical data ===== */
    { id: "AlgI.32.g01", std: "Alg I.32", lvl: 1, name: "Read a joint count",
        make(r) {
            const a = r.int(4, 15), grade = r.pick(["6th", "7th", "8th"]), sport = r.pick(["soccer", "band", "art"]), ans = String(a);
            return { q: "In a survey, " + a + " students are in " + grade + " grade and play " + sport + ". How many students are in that joint group?", a: ans,
                ch: choices(r, ans, [String(a + 3), String(Math.max(1, a - 1)), "7"], [String(a + 1)]),
                st: ["A joint group meets both categories.", "Read the count for " + grade + " grade and " + sport + "."] };
        } },
    { id: "AlgI.32.g02", std: "Alg I.32", lvl: 1, name: "Find a row total",
        make(r) {
            const a = r.int(5, 14), b = r.int(4, 13), ans = String(a + b);
            return { q: "In one grade, " + a + " students walk and " + b + " ride the bus. What is the row total?", a: ans,
                ch: choices(r, ans, [String(a), String(b), String(Math.abs(a - b))], [String(a + b + 1)]),
                st: ["A row total adds every count in that row.", "Add walk and bus."] };
        } },
    { id: "AlgI.32.g03", std: "Alg I.32", lvl: 2, name: "Compare risk with percents",
        make(r) {
            const a = r.int(8, 14), t1 = 20, b = r.int(2, 7), t2 = 20; if (a <= b) return null;
            const p1 = pct(a, t1), p2 = pct(b, t2), ans = "Group A has the higher risk: " + p1 + "% vs " + p2 + "%.";
            return { q: "Group A: " + a + " of " + t1 + " had the outcome. Group B: " + b + " of " + t2 + ". Which group has the higher risk?", a: ans,
                ch: choices(r, ans, ["Group B has the higher risk: " + p2 + "% vs " + p1 + "%.", "The risks are equal.", "Group A, because 20 > " + b + "."]),
                st: ["Risk is a percent of each group, not a raw count alone.", "Compare " + a + "/" + t1 + " with " + b + "/" + t2 + "."] };
        } },
    { id: "AlgI.32.g04", std: "Alg I.32", lvl: 2, name: "Relative frequency in a group",
        make(r) {
            const k = r.pick([4, 5, 6, 8, 10, 12, 15, 16, 18, 20]), t = r.pick([20, 25, 40, 50]), ans = pct(k, t) + "%"; if ((100 * k) % t) return null;
            return { q: "In a group of " + t + " students, " + k + " chose art. What percent of the group chose art?", a: ans,
                ch: choices(r, ans, [k + "%", t + "%", pct(t - k, t) + "%"], [(pct(k, t) + 5) + "%"]),
                st: ["Percent is the part divided by the group total.", "Then multiply by 100."] };
        } },
    { id: "AlgI.32.g05", std: "Alg I.32", lvl: 3, name: "Find the mistake comparing counts",
        make(r) {
            const who = r.pick(NAMES), a = r.pick([8, 9]), b = r.pick([10, 12]), t = r.pick([40, 50]);
            const ans = who + " compared counts. " + a + " of 10 is a higher risk than " + b + " of " + t + ".";
            return { q: who + " says " + b + " of " + t + " is a higher risk than " + a + " of 10 because " + b + " > " + a + ". What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The risks are equal.", "Risk cannot be compared."]),
                st: ["Risk is a rate, not a raw count.", "Compare 8/10 with 10/40."] };
        } },
    { id: "AlgI.32.g06", std: "Alg I.32", lvl: 3, name: "Draw a conclusion from two groups",
        make(r) {
            const p = r.pick([55, 60, 65, 70, 75, 80]), q = r.pick([10, 15, 20, 25, 30, 35]), ans = "The outcome is more common in Group A.";
            return { q: "Group A has the outcome " + p + "% of the time. Group B has it " + q + "% of the time. What conclusion is supported?", a: ans,
                ch: choices(r, ans, ["The outcome is more common in Group B.", "The groups have the same risk.", "Group A has fewer people, so the percents do not matter."]),
                st: ["Compare the percents, not just the group sizes.", p + "% is greater than " + q + "%."] };
        } },

    /* ===== Alg I.35: association in categorical data ===== */
    { id: "AlgI.35.g01", std: "Alg I.35", lvl: 1, name: "What does association mean?",
        make(r) {
            const pair = r.pick(["grade and sport", "club and lunch", "period and bus", "team and instrument", "grade and club", "lunch and bus", "sport and period", "homeroom and club", "grade and bus", "sport and lunch", "team and lunch", "instrument and period", "homeroom and sport", "bus and club", "grade and instrument", "club and period", "team and bus", "sport and homeroom", "lunch and period", "instrument and lunch", "grade and period", "club and team", "bus and instrument", "homeroom and lunch", "grade and team", "club and sport"]), ans = "The percents for " + pair + " differ across groups.";
            return { q: "What would show an association between " + pair + "?", a: ans,
                ch: choices(r, ans, ["The percents are about the same across groups.", "One group has more people.", "The table has totals."]),
                st: ["Association means the distribution of one variable changes with the other.", "Compare percents, not just counts."] };
        } },
    { id: "AlgI.35.g02", std: "Alg I.35", lvl: 1, name: "No association when percents match",
        make(r) {
            const p = r.pick([20, 25, 30, 35, 40, 45, 50, 55, 60, 65]), g1 = r.pick(["6th", "7th"]), g2 = r.pick(["8th", "9th"]), act = r.pick(["walk", "ride", "carpool"]), ans = "Both groups are " + p + "%, so the percents are the same.";
            return { q: p + "% of " + g1 + " graders and " + p + "% of " + g2 + " graders " + act + " to school. Is there an association?", a: ans,
                ch: choices(r, ans, ["Any walkers show an association.", "There are two grades, so there is an association.", "Percents cannot be used."]),
                st: ["If the percents match, the groups look alike.", "That is no association."] };
        } },
    { id: "AlgI.35.g03", std: "Alg I.35", lvl: 2, name: "Association when percents differ",
        make(r) {
            const a = r.int(15, 30), b = a + r.int(25, 40), ans = a + "% and " + b + "% differ a lot.";
            return { q: a + "% of Group A and " + b + "% of Group B chose art. Is there an association?", a: ans,
                ch: choices(r, ans, ["The percents are close.", "Both groups chose art, so there is no association.", "Association needs the groups to be the same size."]),
                st: ["Compare the two percents.", "A large gap supports an association."] };
        } },
    { id: "AlgI.35.g04", std: "Alg I.35", lvl: 2, name: "Which comparison shows association?",
        make(r) {
            const pair = r.pick(["grade and sport", "club and lunch", "period and bus", "team and instrument", "grade and club", "lunch and bus", "sport and period", "homeroom and club", "grade and bus", "sport and lunch", "team and lunch", "instrument and period", "homeroom and sport", "bus and club", "grade and instrument", "club and period", "team and bus", "sport and homeroom", "lunch and period", "instrument and lunch", "grade and period", "club and team", "bus and instrument", "homeroom and lunch"]), ans = "Compare the row percents for " + pair + ".";
            return { q: "Which comparison checks association between " + pair + " in a two-way table?", a: ans,
                ch: choices(r, ans, ["Compare only the largest count.", "Compare the two grand totals.", "Add all the cells and stop."]),
                st: ["Association is about how the percents change from group to group.", "Row or column percents make that comparison."] };
        } },
    { id: "AlgI.35.g05", std: "Alg I.35", lvl: 3, name: "Find the mistake claiming association",
        make(r) {
            const who = r.pick(NAMES), a = r.int(12, 18), b = a + 20;
            const ans = who + " compared counts. The groups have different sizes, so use percents.";
            return { q: who + " says " + a + " walkers in a class of 20 and " + b + " walkers in a class of 40 show no association because the counts differ. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "Association is only about totals.", "Counts and percents always say the same thing."]),
                st: ["Different group sizes make raw counts misleading.", "Compare the percent who walk in each class."] };
        } },
    { id: "AlgI.35.g06", std: "Alg I.35", lvl: 3, name: "Does a small gap show association?",
        make(r) {
            const a = r.int(30, 60), b = a + 1, act = r.pick(["band", "art", "choir", "soccer"]), ans = "No strong association: the percents are almost the same.";
            return { q: a + "% of one group and " + b + "% of the other chose " + act + ". What is the best conclusion?", a: ans,
                ch: choices(r, ans, ["A strong association, because the percents are not equal.", "The groups must be the same size.", "Band is associated with every group."]),
                st: ["A 1-point gap is tiny.", "The groups look alike, so there is no strong association."] };
        } },

    /* ===== Alg I.36: two-way tables ===== */
    { id: "AlgI.36.g01", std: "Alg I.36", lvl: 1, name: "Find a missing cell from a total",
        make(r) {
            const a = r.int(4, 10), tot = a + r.int(5, 12), ans = String(tot - a);
            return { q: "A row has counts " + a + " and ?. The row total is " + tot + ". What is the missing count?", a: ans,
                ch: choices(r, ans, [String(tot), String(a), String(tot + a)], [String(tot - a + 1)]),
                st: ["The cells in a row add to the row total.", "Subtract the known cell from the total."] };
        } },
    { id: "AlgI.36.g02", std: "Alg I.36", lvl: 1, name: "Find the grand total",
        make(r) {
            const a = r.int(5, 10), b = r.int(4, 9), c = r.int(3, 8), d = r.int(4, 9), ans = String(a + b + c + d);
            return { q: "A two-way table has cells " + a + ", " + b + ", " + c + ", and " + d + ". What is the grand total?", a: ans,
                ch: choices(r, ans, [String(a + b), String(a + c), String(a + b + c)], [String(a + b + c + d + 1)]),
                st: ["The grand total adds every inside cell.", "Add all four counts."] };
        } },
    { id: "AlgI.36.g03", std: "Alg I.36", lvl: 2, name: "Find a joint relative frequency",
        make(r) {
            const a = r.pick([4, 5, 6, 8, 10, 12, 15, 16, 18, 20]), tot = r.pick([20, 25, 40, 50]), ans = pct(a, tot) + "%"; if ((100 * a) % tot) return null;
            return { q: "A cell has " + a + " students. The grand total is " + tot + ". What joint relative frequency is that?", a: ans,
                ch: choices(r, ans, [a + "%", tot + "%", pct(tot - a, tot) + "%"], [(pct(a, tot) + 10) + "%"]),
                st: ["A joint relative frequency uses the grand total.", "Divide the cell by the grand total."] };
        } },
    { id: "AlgI.36.g04", std: "Alg I.36", lvl: 2, name: "Find a conditional relative frequency",
        make(r) {
            const a = r.pick([4, 5, 6, 8, 10, 12, 15]), row = r.pick([20, 25, 40, 50]), sport = r.pick(["soccer", "band", "art"]), ans = pct(a, row) + "%"; if ((100 * a) % row) return null;
            return { q: "In one row of " + row + " students, " + a + " play " + sport + ". What percent of that row play " + sport + "?", a: ans,
                ch: choices(r, ans, [a + "%", row + "%", pct(row - a, row) + "%"], [(pct(a, row) + 5) + "%"]),
                st: ["A conditional percent uses the row (or column) total, not the grand total.", "Divide the cell by the row total."] };
        } },
    { id: "AlgI.36.g05", std: "Alg I.36", lvl: 3, name: "Find the mistake with a relative frequency",
        make(r) {
            const who = r.pick(NAMES), a = r.pick([4, 5, 6, 8, 10]), row = r.pick([20, 25]), tot = r.pick([40, 50, 60, 80]); if ((100 * a) % row) return null;
            const ans = who + " used the grand total. The row percent is " + pct(a, row) + "%.";
            return { q: who + " says " + a + " of " + row + " in a row is " + pct(a, tot) + "% because the table has " + tot + " students. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The percent is " + a + "%.", "The percent is " + row + "%."]),
                st: ["A row percent uses the row total.", a + " ÷ " + row + ", not " + a + " ÷ " + tot + "."] };
        } },
    { id: "AlgI.36.g06", std: "Alg I.36", lvl: 3, name: "Marginal vs joint frequency",
        make(r) {
            const a = r.int(4, 10), b = r.int(5, 12), ans = "Marginal: " + (a + b) + ". Joint: " + a + ".";
            return { q: "A row has " + a + " walkers and " + b + " riders. Which numbers are the marginal total and the joint count of walkers?", a: ans,
                ch: choices(r, ans, ["Marginal: " + a + ". Joint: " + (a + b) + ".", "Marginal: " + b + ". Joint: " + a + ".", "Both are " + (a + b) + "."]),
                st: ["A marginal total is a row or column total.", "A joint count is one inside cell."] };
        } },

    /* ===== Alg I.38: independent events ===== */
    { id: "AlgI.38.g01", std: "Alg I.38", lvl: 1, name: "Probability of two independent events",
        make(r) {
            const face = r.pick(["heads", "tails"]), n = r.pick([2, 3, 4]), obj = r.pick(["coin", "fair coin", "two-sided chip", "token", "disk", "tile", "bead", "chip"]), ans = n === 2 ? "{1/4}" : n === 3 ? "{1/8}" : "{1/16}";
            return { q: "A " + obj + " is tossed " + n + " times. What is P(all " + face + ") if the tosses are independent?", a: ans,
                ch: choices(r, ans, ["{1/2}", "1", n === 2 ? "{1/3}" : n === 3 ? "{1/6}" : "{1/8}"], [n === 2 ? "{3/4}" : "{1/4}"]),
                st: ["Independent: multiply the probabilities.", "Each toss has probability {1/2}."] };
        } },
    { id: "AlgI.38.g02", std: "Alg I.38", lvl: 1, name: "When are events independent?",
        make(r) {
            const pair = r.pick(["two coin tosses", "two spinner spins", "two dice rolls", "two card draws with replacement", "two marble draws with replacement", "two number-cube rolls", "two fair spins", "two independent draws", "two wheel spins", "two token draws with replacement", "two chip draws with replacement", "two bead draws with replacement", "two cube rolls", "two fair coins", "two separate spins", "two replaced draws", "two independent rolls", "two spinner turns", "two dice throws", "two marble draws put back", "two card draws put back", "two number cubes", "two fair wheels", "two independent spins", "two tile draws with replacement", "two disk draws with replacement"]), ans = "P(A and B) = P(A) × P(B)";
            return { q: "Which equation shows that " + pair + " are independent?", a: ans,
                ch: choices(r, ans, ["P(A and B) = P(A) + P(B)", "P(A and B) = 0", "P(A) = P(B) = 1"]),
                st: ["Independence means the joint probability is the product.", "Check P(A and B) against P(A) × P(B)."] };
        } },
    { id: "AlgI.38.g03", std: "Alg I.38", lvl: 2, name: "Test independence with numbers",
        make(r) {
            const a = r.pick([2, 3, 4, 5, 6]), b = r.pick([3, 4, 5, 6, 7, 8, 9]), ans = "{1/" + a + "} × {1/" + b + "} = {1/" + a * b + "}."; if (a === b) return null;
            return { q: "P(A) = {1/" + a + "}, P(B) = {1/" + b + "}, and P(A and B) = {1/" + a * b + "}. Are A and B independent?", a: ans,
                ch: choices(r, ans, ["{1/2} + {1/" + b + "} is not {1/" + 2 * b + "}.", "Independent events cannot both happen.", "{1/" + 2 * b + "} is less than {1/2}, so they are independent."]),
                st: ["Multiply P(A) by P(B).", "If the product equals P(A and B), the events are independent."] };
        } },
    { id: "AlgI.38.g04", std: "Alg I.38", lvl: 2, name: "Dependent because the product fails",
        make(r) {
            const a = r.pick([2, 3, 4, 5]), joint = r.pick(["{1/2}", "{1/3}", "{2/5}", "{1/5}", "{3/8}", "{1/6}", "{2/7}", "{1/7}"]), ans = "{1/" + a + "} × {1/" + a + "} = {1/" + a * a + "}, not " + joint + "."; if (joint === "{1/" + a * a + "}") return null;
            return { q: "P(A) = {1/" + a + "}, P(B) = {1/" + a + "}, and P(A and B) = " + joint + ". Are A and B independent?", a: ans,
                ch: choices(r, ans, ["Both probabilities are {1/2}, so they are independent.", "{1/2} is greater than {1/4}, so they are independent.", "Probabilities cannot be equal."]),
                st: ["Compute P(A) × P(B).", "If that product is not P(A and B), the events are not independent."] };
        } },
    { id: "AlgI.38.g05", std: "Alg I.38", lvl: 3, name: "Find the mistake testing independence",
        make(r) {
            const who = r.pick(NAMES), b = r.pick(["{1/2}", "{1/3}", "{1/4}"]);
            const ans = who + " added the probabilities. Independence uses the product.";
            return { q: who + " says P(A) = {1/2} and P(B) = " + b + " are independent because the probabilities add to a whole. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The events are independent because 1 is certain.", "Probabilities cannot be added or multiplied."]),
                st: ["Adding is for mutually exclusive \"or\" cases, not independence.", "Independence checks P(A) × P(B) against P(A and B)."] };
        } },
    { id: "AlgI.38.g06", std: "Alg I.38", lvl: 3, name: "With replacement vs without",
        make(r) {
            const item = r.pick(["marbles", "tiles", "cards", "cubes", "chips", "beads", "disks", "tokens", "blocks", "buttons", "rings", "stars", "shells", "pebbles", "stickers", "stamps", "tickets", "keys", "pins", "badges", "coins", "crayons", "erasers", "magnets"]), ans = "With replacement the draws are independent; without replacement they are not.";
            return { q: "A bag has red and blue " + item + ". How does replacement affect independence?", a: ans,
                ch: choices(r, ans, ["Both ways are independent.", "Neither way is independent.", "Without replacement the draws are independent."]),
                st: ["With replacement, the bag is the same on the second draw.", "Without replacement, the first draw changes the second probability."] };
        } },

    /* ===== Alg I.39: conditional probability ===== */
    { id: "AlgI.39.g01", std: "Alg I.39", lvl: 1, name: "Conditional probability from counts",
        make(r) {
            const a = r.pick([2, 3, 4, 5, 6, 7, 8, 9]), row = r.pick([10, 20]), act = r.pick(["soccer", "band", "art"]), ans = pct(a, row) + "%";
            return { q: "Of " + row + " students who play " + act + ", " + a + " are in 8th grade. What is P(8th | " + act + ")?", a: ans,
                ch: choices(r, ans, [a + "%", row + "%", pct(row - a, row) + "%"], [(pct(a, row) + 10) + "%"]),
                st: ["The given group is the students who play soccer.", "Divide the 8th-grade soccer count by the soccer total."] };
        } },
    { id: "AlgI.39.g02", std: "Alg I.39", lvl: 1, name: "Which total belongs in the denominator?",
        make(r) {
            const act = r.pick(["soccer", "band", "art", "choir", "track", "drama", "tennis", "chess", "robotics", "swim", "volleyball", "yearbook", "debate", "coding", "garden", "photo", "dance", "newspaper", "quiz bowl", "student council", "library club", "math club", "science club", "art club"]), ans = "The number of students in the " + act + " group";
            return { q: "To find P(8th | " + act + "), what goes in the denominator?", a: ans,
                ch: choices(r, ans, ["The number of 8th graders", "The whole school", "The number of 8th graders who do not play " + act]),
                st: ["The event after the bar is the given group.", "Here the given group is the " + act + " group."] };
        } },
    { id: "AlgI.39.g03", std: "Alg I.39", lvl: 2, name: "P(A|B) vs P(B|A)",
        make(r) {
            const act = r.pick(["soccer", "band", "choir", "art", "track", "drama", "tennis", "chess", "robotics", "swim", "volleyball", "yearbook", "debate", "coding", "garden", "photo", "dance", "newspaper", "quiz bowl", "student council", "library club", "math club", "science club", "art club"]), ans = "They are usually different.";
            return { q: "Are P(8th | " + act + ") and P(" + act + " | 8th) the same?", a: ans,
                ch: choices(r, ans, ["They are always the same.", "They match whenever both are percents.", "One of them is not a probability."]),
                st: ["The given group changes.", "Soccer players and 8th graders are different denominators."] };
        } },
    { id: "AlgI.39.g04", std: "Alg I.39", lvl: 2, name: "Compute a conditional probability as a fraction",
        make(r) {
            const a = r.int(2, 6), b = a + r.int(2, 6), g = (x, y) => { while (y) [x, y] = [y, x % y]; return x; }, d = g(a, a + b), ans = "{" + a / d + "/" + (a + b) / d + "}";
            return { q: "In a group, " + a + " students walk and " + b + " ride. What is P(walk | this group)?", a: ans,
                ch: choices(r, ans, ["{" + a + "/" + b + "}", "{" + b + "/" + (a + b) + "}", "{" + a + "/" + a + "}"], ["{" + (a + 1) + "/" + (a + b) + "}"]),
                st: ["The given group is the whole row or column.", "Divide walkers by walkers plus riders."] };
        } },
    { id: "AlgI.39.g05", std: "Alg I.39", lvl: 3, name: "Find the mistake in a conditional probability",
        make(r) {
            const who = r.pick(NAMES), a = r.pick([4, 5, 6, 8]), soccer = r.pick([10, 12, 15]), school = r.pick([40, 50, 60]);
            const ans = who + " used the whole school. P(8th | soccer) uses the soccer total.";
            return { q: who + " says P(8th | soccer) = " + a + "/" + school + " because the school has " + school + " students. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "The probability is " + soccer + "/" + school + ".", "Conditional probability cannot be computed."]),
                st: ["The given condition restricts the group.", "Use the " + soccer + " soccer players, not all " + school + " students."] };
        } },
    { id: "AlgI.39.g06", std: "Alg I.39", lvl: 3, name: "Interpret a conditional probability",
        make(r) {
            const p = r.pick([20, 25, 30, 35, 40, 45, 50, 55, 60]), act = r.pick(["soccer", "band", "art", "choir", "track"]), ans = p + "% of " + act + " players are in 8th grade.";
            return { q: "P(8th | " + act + ") = " + p + "%. What does that mean?", a: ans,
                ch: choices(r, ans, [p + "% of 8th graders play " + act + ".", p + "% of the school plays " + act + ".", p + "% of students are in 8th grade."]),
                st: ["The given group is " + act + " players.", "The percent is about 8th grade inside that group."] };
        } },

    /* ===== Alg I.41: interpret conditional probability and independence ===== */
    { id: "AlgI.41.g01", std: "Alg I.41", lvl: 1, name: "Independence means the conditional equals the overall",
        make(r) {
            const p = r.pick([15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70]), pair = r.pick(["A and B", "walk and 8th", "band and lunch", "bus and grade"]), ans = "P(A | B) equals P(A).";
            return { q: "For " + pair + ", P(A) = " + p + "% and P(A | B) = " + p + "%. Are A and B independent?", a: ans,
                ch: choices(r, ans, ["Equal percents mean dependence.", "Independence requires 100%.", "They are independent only if P(B) = 0."]),
                st: ["Independent events: knowing B does not change P(A).", "Compare P(A | B) with P(A)."] };
        } },
    { id: "AlgI.41.g02", std: "Alg I.41", lvl: 1, name: "Dependence when the conditional changes",
        make(r) {
            const p = r.pick([15, 20, 25, 30, 35]), q = p + r.pick([15, 20, 25]), pair = r.pick(["A and B", "walk and 8th", "band and lunch"]), ans = "P(A | B) is not equal to P(A).";
            return { q: "For " + pair + ", P(A) = " + p + "% and P(A | B) = " + q + "%. Are A and B independent?", a: ans,
                ch: choices(r, ans, ["Both percents are less than 100%, so they are independent.", "A larger conditional percent means independence.", "Probabilities cannot differ."]),
                st: ["If knowing B changes the chance of A, the events are not independent.", "Compare the two percents."] };
        } },
    { id: "AlgI.41.g03", std: "Alg I.41", lvl: 2, name: "Interpret independence in a survey",
        make(r) {
            const p = r.pick([30, 35, 40, 45, 50, 55, 60]), act = r.pick(["soccer", "band", "art", "choir", "track"]), grade = r.pick(["7th", "8th"]), ans = "Playing " + act + " does not change the chance of being in " + grade + " grade.";
            return { q: "In a survey, " + p + "% of all students and " + p + "% of " + act + " players are in " + grade + " grade. What does that say?", a: ans,
                ch: choices(r, ans, ["Every " + act + " player is in 8th grade.", act[0].toUpperCase() + act.slice(1) + " and 8th grade cannot both happen.", "The survey must have an error."]),
                st: ["The overall percent and the conditional percent match.", "That is independence in context."] };
        } },
    { id: "AlgI.41.g04", std: "Alg I.41", lvl: 2, name: "Interpret dependence in a survey",
        make(r) {
            const p = r.pick([15, 20, 25, 30]), q = r.pick([40, 45, 50, 55]), act = r.pick(["soccer", "band", "art"]), ans = "Knowing a student plays " + act + " changes the chance of being in 8th grade.";
            return { q: p + "% of all students and " + q + "% of " + act + " players are in 8th grade. What does that say?", a: ans,
                ch: choices(r, ans, [act[0].toUpperCase() + act.slice(1) + " and grade are independent.", "No 8th grader plays " + act + ".", "The two percents cannot be compared."]),
                st: ["The conditional percent is not the overall percent.", "The events are not independent."] };
        } },
    { id: "AlgI.41.g05", std: "Alg I.41", lvl: 3, name: "Find the mistake interpreting independence",
        make(r) {
            const who = r.pick(NAMES), n = r.pick([6, 8, 10]), act = r.pick(["soccer", "band"]);
            const ans = who + " treated equal counts as independence. Compare percents, not counts.";
            return { q: who + " says " + n + " " + act + " players in 8th grade and " + n + " in 7th grade means grade and " + act + " are independent. What is the mistake?", a: ans,
                ch: choices(r, ans, [who + " is right.", "Independence requires the counts to be 0.", "Independence cannot be checked with a survey."]),
                st: ["Equal joint counts do not prove independence.", "Compare P(8th | soccer) with P(8th)."] };
        } },
    { id: "AlgI.41.g06", std: "Alg I.41", lvl: 3, name: "Use both conditional and overall percents",
        make(r) {
            const p = r.pick([20, 25, 30, 35, 40]), q = r.pick([50, 55, 60, 65, 70]), act = r.pick(["walk", "ride", "carpool"]), ans = "Not independent: " + q + "% is not " + p + "%.";
            return { q: "P(" + act + ") = " + p + "% and P(" + act + " | 8th) = " + q + "%. What conclusion is supported?", a: ans,
                ch: choices(r, ans, ["Independent: both percents are under 100%.", "Independent: walking causes 8th grade.", "Not independent: the percents add to 100%."]),
                st: ["Independence needs P(walk | 8th) = P(walk).", "Here the percents differ, so the events are not independent."] };
        } },
];
