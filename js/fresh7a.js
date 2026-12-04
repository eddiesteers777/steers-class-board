/* ==========================================
   Anchor Board — Fresh numbers templates, 7th grade, Phase 7A part 1 (pure; checked by tools/fresh/fresh.test.mjs with
   the second solvers in tools/fresh/solve-fresh7a.mjs). Dec 4, 2026: 7.1 unit rates, 7.2 proportional relationships
   (text only: tables, equations, words), 7.3 percent problems, 7.6 linear expressions, 7.7 equivalent forms in context,
   7.8 multi-step rational numbers.
   Levels: 1 on-ramp (one step), 2 on level, 3 stretch (ACAP: error-fix, compare, multi-step — not bigger numbers).
   make(r) returns { q, a, ch, st } or null to try other numbers. Wrong choices are real mistakes, named beside each.
========================================== */
import { F, add, sub, mul, div, neg, abs, cmp, eq, isInt, frac, decimal, num, term, choices, coef, lin, plus, money, cash, gcd } from "./freshCore.js?v=2";

const I = (n) => F(n);
const NAMES = ["Jaylen", "Maya", "Luis", "Kara", "Devin", "Ana", "Theo", "Rosa", "Malik", "Ivy"];
/** Money if it is whole cents, else null (that wrong choice is skipped). */
const centsOr = (f) => { try { return cash(f); } catch (e) { return null; } };
const moneyOr = (f) => { try { return f.n < 0 ? null : money(f); } catch (e) { return null; } };
/** §2,400 with a comma for thousands (whole dollars). */
const bigCash = (n) => "§" + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
/** A percent written as a decimal coefficient: 75 → 0.75, 50 → 0.5, 105 → 1.05. */
const pdec = (p) => decimal(F(p, 100));
/** "x: 2, 4, 6 and y: 6, 12, 18" */
const table = (xs, ys) => "x: " + xs.map((v) => frac(I(v))).join(", ") + " and y: " + ys.map((v) => frac(I(v))).join(", ");
const plural = (f, one, many) => (cmp(f, I(1)) <= 0 ? one : many);

export const TEMPLATES = [
    /* ================= 7.1 unit rates ================= */
    { id: "7.1.g01", std: "7.1", lvl: 1, name: "Unit rate from a total",
        make(r) {
            const k = r.int(3, 25), b = r.int(2, 9), a = k * b; if (a > 150) return null;
            const ctx = r.pick([
                ["A car travels " + a + " miles in " + b + " hours.", "miles per hour"],
                ["A printer prints " + a + " pages in " + b + " minutes.", "pages per minute"],
                ["A pump fills " + a + " gallons in " + b + " minutes.", "gallons per minute"],
                [r.pick(NAMES) + " reads " + a + " pages in " + b + " days.", "pages per day"],
                ["A bamboo plant grows " + a + " centimeters in " + b + " weeks.", "centimeters per week"],
            ]);
            const u = (v) => v + " " + ctx[1], ans = u(k);
            return { q: ctx[0] + " What is the unit rate in " + ctx[1] + "?", a: ans,
                ch: choices(r, ans, [u(frac(F(b, a))) /* divided the wrong way */, u(a * b) /* multiplied */, u(a - b) /* subtracted */], [u(k + 1), u(k - 1)]),
                st: ["A unit rate is the amount for 1 of the second quantity.", "Divide the first amount by the second: " + a + " ÷ " + b + "."] };
        } },
    { id: "7.1.g02", std: "7.1", lvl: 1, name: "Price per item",
        make(r) {
            const it = r.pick([["pounds of apples", "pound"], ["notebooks", "notebook"], ["gallons of milk", "gallon"], ["bags of chips", "bag"], ["packs of gum", "pack"]]);
            const n = r.int(2, 8), p = r.int(45, 899), total = F(n * p, 100); if (total.n / total.d > 150) return null;
            const ans = money(F(p, 100));
            return { q: n + " " + it[0] + " cost " + money(total) + ". What is the price per " + it[1] + "?", a: ans,
                ch: choices(r, ans, [money(F(p * 10, 100)) /* decimal point slipped */, moneyOr(sub(total, I(n))) /* subtracted */, money(mul(total, I(n))) /* multiplied */], [money(F(p + 5, 100)), money(F(p + 10, 100))]),
                st: ["Price per " + it[1] + " means the cost of 1 " + it[1] + ".", "Divide the total cost by " + n + "."] };
        } },
    { id: "7.1.g03", std: "7.1", lvl: 2, name: "Unit rate with fractions",
        make(r) {
            const a = F(r.int(1, 9), r.pick([2, 3, 4, 5, 6, 8])), b = F(r.int(1, 3), r.pick([2, 3, 4, 6, 8]));
            if (cmp(b, I(1)) >= 0 || isInt(a) || eq(a, b)) return null;
            const who = r.pick(NAMES), ctx = r.pick([
                ["walks", plural(a, "mile", "miles"), "hour", "miles per hour"],
                ["mows", plural(a, "acre", "acres"), "hour", "acres per hour"],
                ["pours", plural(a, "liter", "liters"), "minute", "liters per minute"],
                ["bikes", plural(a, "mile", "miles"), "hour", "miles per hour"],
            ]);
            const rate = div(a, b), u = (f) => frac(f) + " " + (eq(f, I(1)) ? ctx[3].replace(/^(\w+)s /, "$1 ") : ctx[3]), ans = u(rate);
            return { q: who + " " + ctx[0] + " " + frac(a) + " " + ctx[1] + " in " + frac(b) + " " + ctx[2] + ". At this rate, how many " + ctx[3] + "?", a: ans,
                ch: choices(r, ans, [u(div(b, a)) /* divided the wrong way */, u(mul(a, b)) /* multiplied */, b.n !== 1 ? u(mul(a, I(b.d))) /* used only the bottom of the time */ : u(add(a, b)) /* added */], [u(add(rate, I(1))), u(sub(rate, F(1, 2)))]),
                st: ["Unit rate: divide the distance (or amount) by the time: " + frac(a) + " ÷ " + frac(b) + ".", "To divide by a fraction, multiply by its reciprocal, then simplify."] };
        } },
    { id: "7.1.g04", std: "7.1", lvl: 2, name: "Time for one unit of area",
        make(r) {
            const a = F(r.int(2, 11), r.pick([2, 3, 4])), b = F(r.int(1, 5), r.pick([4, 6, 8])); if (isInt(a) || cmp(b, I(1)) >= 0 || b.d === 1) return null;
            const who = r.pick(NAMES), wall = r.pick(["fence", "wall", "deck"]), t = div(b, a), u = (f) => frac(f) + plural(f, " hour", " hours"), ans = u(t);
            return { q: who + " paints " + frac(a) + plural(a, " square yard", " square yards") + " of " + wall + " in " + frac(b) + " hour. How many hours does it take " + who + " to paint 1 square yard?", a: ans,
                ch: choices(r, ans, [u(div(a, b)) /* square yards per hour: the other rate */, u(mul(a, b)) /* multiplied */, sub(a, b).n > 0 ? u(sub(a, b)) : null /* subtracted (never a negative time) */], [u(add(t, F(1, 2))), u(mul(t, I(2))), u(add(t, I(1)))]),
                st: ["The question asks for hours per 1 square yard, so time goes on top: hours ÷ square yards.", "Work out " + frac(b) + " ÷ " + frac(a) + " by multiplying by the reciprocal."] };
        } },
    { id: "7.1.g05", std: "7.1", lvl: 2, name: "Better buy: compare unit prices",
        make(r) {
            const it = r.pick([["pens", "pen"], ["granola bars", "bar"], ["cans of soup", "can"], ["markers", "marker"], ["bottles of water", "bottle"]]);
            const n1 = r.int(3, 9), n2 = r.int(3, 12), u1 = r.int(30, 150), u2 = r.int(30, 150);
            if (n1 === n2 || Math.abs(u1 - u2) < 3) return null;
            const t1 = n1 * u1, t2 = n2 * u2, best = u1 < u2 ? "A" : "B", other = best === "A" ? "B" : "A";
            if ((best === "A" ? t1 < t2 : t2 < t1)) return null;   // the better buy costs more in all: comparing totals is the trap
            const ub = Math.min(u1, u2), uo = Math.max(u1, u2), S = (s, c) => "Store " + s + ": " + money(F(c, 100)) + " each";
            const ans = S(best, ub);
            return { q: "Store A sells " + n1 + " " + it[0] + " for " + money(F(t1, 100)) + ". Store B sells " + n2 + " " + it[0] + " for " + money(F(t2, 100)) + ". Which is the better buy, and what is its price per " + it[1] + "?", a: ans,
                ch: choices(r, ans, [S(other, uo) /* compared the totals */, S(other, ub) /* right price, wrong store */, S(best, uo) /* mixed up the prices */]),
                st: ["Find the price of 1 " + it[1] + " at each store: total ÷ number of " + it[0] + ".", "The better buy has the lower price per " + it[1] + ", even if its total is higher."] };
        } },
    { id: "7.1.g06", std: "7.1", lvl: 3, name: "Who is faster? Compare fraction rates",
        make(r) {
            const [A, B] = r.shuffle(NAMES).slice(0, 2);
            // Dec 4 blind check: pick believable jogging speeds first (3 to 10 miles per hour, by halves), then the distance
            const t1 = F(1, r.pick([4, 6, 8, 3])), t2 = F(1, r.pick([4, 6, 8, 3])), d1 = mul(F(r.int(6, 20), 2), t1), d2 = mul(F(r.int(6, 20), 2), t2);
            if (isInt(d1) || isInt(d2) || eq(t1, t2)) return null;
            const r1 = div(d1, t1), r2 = div(d2, t2), c = cmp(r1, r2); if (c === 0) return null;
            // Dec 4 blind check: keep it a believable jog (3 to 10 miles per hour), not 20 mph
            if ([r1, r2].some((v) => cmp(v, I(3)) < 0 || cmp(v, I(10)) > 0)) return null;
            const fast = c > 0 ? A : B, slow = c > 0 ? B : A, diff = abs(sub(r1, r2)), u = (who, f) => who + ", by " + frac(f) + " miles per hour";
            const back = abs(sub(div(t1, d1), div(t2, d2))), dd = abs(sub(d1, d2));
            const mi = (d) => frac(d) + " " + plural(d, "mile", "miles");
            const ans = u(fast, diff);
            return { q: A + " jogs " + mi(d1) + " in " + frac(t1) + " hour. " + B + " jogs " + mi(d2) + " in " + frac(t2) + " hour. Who is faster, and by how many miles per hour?", a: ans,
                ch: choices(r, ans, [u(slow, diff) /* picked the longer distance */, dd.n ? u(fast, dd) /* compared distances only */ : null, back.n ? u(fast, back) /* divided time by distance */ : null], [u(fast, add(diff, I(1))), u(slow, add(diff, F(1, 2)))]),
                st: ["Find each runner's miles per hour: distance ÷ time.", "Compare the two rates, then subtract the smaller from the larger."] };
        } },

    /* ================= 7.2 proportional relationships (text only) ================= */
    { id: "7.2.g01", std: "7.2", part: "b", lvl: 1, name: "Constant of proportionality from a table",
        make(r) {
            const kd = r.pick([1, 1, 2]), k = F(r.int(2, 15), kd); if (kd === 2 && isInt(k)) return null;
            const st = kd * r.int(1, 3), s = kd * r.int(1, 3), xs = [s, s + st, s + 2 * st], ys = xs.map((x) => mul(k, I(x)));
            if (ys.some((y) => !isInt(y)) || ys[2].n > 150) return null;
            const ans = frac(k), ystep = sub(ys[1], ys[0]);
            return { q: "The table shows a proportional relationship. " + table(xs, ys.map((y) => y.n)) + ". What is the constant of proportionality?", a: ans,
                ch: choices(r, ans, [frac(div(I(1), k)) /* x ÷ y */, frac(ystep) /* how much y goes up */, frac(ys[0]) /* the first y */], [frac(add(k, I(1))), frac(add(k, I(2)))]),
                st: ["The constant of proportionality is y ÷ x, the same for every pair.", "Divide one y by its x: " + ys[0].n + " ÷ " + xs[0] + "."] };
        } },
    { id: "7.2.g02", std: "7.2", part: "a", lvl: 2, name: "Which table is proportional?",
        make(r) {
            const row = (xs, f) => "x: " + xs.join(", ") + " → y: " + xs.map(f).join(", ");
            const xsOf = () => { const s = r.int(1, 4), st = r.int(1, 3); return [s, s + st, s + 2 * st]; };
            const k = r.int(2, 9), b = r.int(1, 6), c = r.int(2, 12);
            const ans = row(xsOf(), (x) => k * x);
            const x2 = xsOf(), x3 = xsOf(), x4 = xsOf();
            return { q: "Which table shows a proportional relationship between x and y?", a: ans,
                ch: choices(r, ans, [row(x2, (x) => k * x + b) /* y = kx + b: a starting amount */, row(x3, (x) => x + c) /* adds the same number */, row(x4, (x, ) => k * x + (x === x4[2] ? 1 : 0)) /* one pair breaks the pattern */], [row(x2, (x) => (k + 1) * x - 1)]),
                st: ["In a proportional table, y ÷ x is the same for every pair.", "Divide each y by its x. If even one quotient is different, it is not proportional."] };
        } },
    { id: "7.2.g03", std: "7.2", part: "b", lvl: 2, name: "Write the equation y = kx from words",
        make(r) {
            const k = r.int(2, 25), b = r.int(2, 9), a = k * b; if (a > 400) return null;
            const ctx = r.pick([
                ["A printer prints " + a + " pages in " + b + " minutes.", "pages", "p", "minutes", "m"],
                [r.pick(NAMES) + " earns §" + a + " for " + b + " hours of work.", "pay in dollars", "d", "hours", "h"],
                ["A train travels " + a + " miles in " + b + " hours.", "miles", "y", "hours", "t"],
                ["A bakery uses " + a + " eggs for " + b + " batches of muffins.", "eggs", "e", "batches", "b"],
            ]);
            const [, , Y, , X] = ctx, E = (s) => s, ans = E(Y + " = " + k + X);
            return { q: ctx[0] + " The relationship is proportional. Which equation shows " + ctx[1] + " " + Y + " in terms of " + ctx[3] + " " + X + "?", a: ans,
                ch: choices(r, ans, [X + " = " + k + Y /* swapped the letters */, Y + " = " + a + X /* used the total, not the unit rate */, Y + " = " + X + " + " + (a - b) /* added the difference */], [Y + " = " + b + X, Y + " = " + (k + 1) + X]),
                st: ["Find the unit rate: " + a + " ÷ " + b + ".", "A proportional relationship is " + Y + " = k" + X + ", where k is the unit rate."] };
        } },
    { id: "7.2.g04", std: "7.2", part: "c", lvl: 2, name: "The point (1, r) on the graph",
        make(r) {
            const which = r.int(0, 3), k = F(r.int(...[[800, 2500], [150, 500], [250, 500], [600, 1500]][which]), 100), h = r.int(2, 9), y = mul(k, I(h)); if (y.n / y.d > 400 || !decimal(k)) return null;
            const m = money(k), n = num(k), ctx = ([
                ["hours worked", "pay in dollars", `1 hour of work pays ${m}`, `§1 pays for ${n} hours of work`, `0 hours of work pays ${m}`],
                ["pounds of grapes", "cost in dollars", `1 pound of grapes costs ${m}`, `§1 buys ${n} pounds of grapes`, `0 pounds of grapes cost ${m}`],
                ["gallons of gas", "cost in dollars", `1 gallon of gas costs ${m}`, `§1 buys ${n} gallons of gas`, `0 gallons of gas cost ${m}`],
                ["movie tickets", "cost in dollars", `1 movie ticket costs ${m}`, `§1 buys ${n} movie tickets`, `0 movie tickets cost ${m}`],
            ])[which];
            const ans = "(1, " + n + "): " + ctx[2];
            return { q: "The graph of a proportional relationship between " + ctx[0] + " (x) and " + ctx[1] + " (y) passes through (" + h + ", " + num(y) + "). Which point is also on the graph, and what does it mean?", a: ans,
                ch: choices(r, ans, ["(" + n + ", 1): " + ctx[2] /* swapped the coordinates */, "(1, " + n + "): " + ctx[3] /* read the point backward */, "(0, " + n + "): " + ctx[4] /* put the rate at x = 0 */]),
                st: ["Find the unit rate: " + num(y) + " ÷ " + h + ". That is r in the point (1, r).", "x is " + ctx[0] + " and y is the " + ctx[1].replace(" in dollars", "") + ". Read (1, r) as: when x is 1, y is r."] };
        } },
    { id: "7.2.g05", std: "7.2", part: "c", lvl: 1, name: "What does the point mean?",
        make(r) {
            const k = r.int(2, 30), x0 = r.int(2, 5), y0 = k * x0; if (y0 > 150) return null;
            const ctx = r.pick([
                ["cups of flour", "cookies", `1 cup of flour makes ${k} cookies`, `${k} cups of flour make 1 cookie`, `1 cup of flour makes ${y0} cookies`, `There are ${k} cookies before any flour is used`],
                ["hours", "miles biked", `In 1 hour, ${k} miles are biked`, `In ${k} hours, 1 mile is biked`, `In 1 hour, ${y0} miles are biked`, `The biker starts ${k} miles from home`],
                ["packs", "stickers", `1 pack has ${k} stickers`, `${k} packs have 1 sticker`, `1 pack has ${y0} stickers`, `There are ${k} stickers before any packs are bought`],
                ["boxes", "crayons", `1 box holds ${k} crayons`, `${k} boxes hold 1 crayon`, `1 box holds ${y0} crayons`, `There are ${k} loose crayons with no boxes`],
            ]);
            if (ctx[0] === "hours" && (k < 6 || k > 16)) return null;   // Dec 4 blind check: a believable bike speed, not 29 mph
            const ans = ctx[2];
            return { q: "A graph shows a proportional relationship between " + ctx[0] + " (x) and " + ctx[1] + " (y). It passes through (" + x0 + ", " + y0 + ") and (1, " + k + "). What does the point (1, " + k + ") mean?", a: ans,
                ch: choices(r, ans, [ctx[3] /* read x and y backward */, ctx[4] /* used the other point's y */, ctx[5] /* thought it was a starting amount */]),
                st: ["In a point (x, y), x comes first. Here x is " + ctx[0] + " and y is " + ctx[1] + ".", "Read (1, " + k + ") as: when x is 1, y is " + k + "."] };
        } },
    { id: "7.2.g06", std: "7.2", part: "a", lvl: 3, name: "Find the flaw: same jump is not proportional",
        make(r) {
            const who = r.pick(NAMES), d = r.int(2, 9), b = r.signed(1, 9), s = r.int(1, 3), xs = [s, s + 1, s + 2, s + 3], ys = xs.map((x) => d * x + b);
            if (ys[0] <= 0) return null;
            const ans = "No. y ÷ x changes, so the line does not pass through (0, 0).";
            return { q: who + " says this table shows a proportional relationship because y goes up by the same amount each time: " + table(xs, ys) + ". Is " + who + " right?", a: ans,
                ch: choices(r, ans, ["Yes. y goes up by " + d + " every time x goes up by 1." /* same jump taken as proportional */, "It is proportional, with constant " + d + "." /* took the jump as k */, "It is proportional, with constant " + frac(F(ys[0], xs[0])) + "." /* used only the first pair */], ["It is proportional, with constant " + ys[0] + "."]),
                st: ["Proportional means y ÷ x is the same for every pair (and (0, 0) fits).", "Work out y ÷ x for the first two pairs: " + ys[0] + " ÷ " + xs[0] + " and " + ys[1] + " ÷ " + xs[1] + ". Are they equal?"] };
        } },

    /* ================= 7.3 percent problems ================= */
    { id: "7.3.g01", std: "7.3", lvl: 1, name: "Sales tax: total cost",
        make(r) {
            const P = r.int(12, 120), t = r.int(4, 9), tax = F(P * t, 100), tot = add(I(P), tax), item = r.pick(["jacket", "pair of shoes", "video game", "backpack", "lamp"]);
            const ans = cash(tot);
            return { q: "A " + item + " costs " + cash(I(P)) + ". The sales tax is " + t + "%. What is the total cost?", a: ans,
                ch: choices(r, ans, [cash(tax) /* the tax only */, cash(I(P + t)) /* added the percent as dollars */, cash(sub(I(P), tax)) /* subtracted the tax */], [cash(add(tot, I(1)))]),
                st: ["Find the tax: " + t + "% of " + cash(I(P)) + " is 0.0" + t + " × " + P + ".", "Add the tax to the price."] };
        } },
    { id: "7.3.g02", std: "7.3", lvl: 1, name: "Markdown: sale price",
        make(r) {
            const P = r.int(8, 30) * 5, p = r.pick([10, 15, 20, 25, 30, 40, 50]), off = F(P * p, 100), sale = sub(I(P), off), item = r.pick(["game", "hoodie", "skateboard", "speaker", "pair of jeans"]);
            if (P > 150) return null;
            const ans = cash(sale);
            return { q: "A " + cash(I(P)) + " " + item + " is on sale for " + p + "% off. What is the sale price?", a: ans,
                ch: choices(r, ans, [cash(off) /* the discount only */, cash(add(I(P), off)) /* added the discount */, P - p > 0 ? cash(I(P - p)) : null /* took off dollars, not percent */], [cash(add(sale, I(5)))]),
                st: ["Find the discount: " + p + "% of " + cash(I(P)) + ".", "Subtract the discount from the price."] };
        } },
    { id: "7.3.g03", std: "7.3", lvl: 2, name: "Meal with tax and tip",
        make(r) {
            const who = r.pick(NAMES), B = r.int(18, 90), t = r.int(5, 9), g = r.pick([15, 18, 20, 25]);
            const tax = F(B * t, 100), tip = F(B * g, 100), tot = add(I(B), add(tax, tip)), ans = cash(tot);
            return { q: who + "'s meal costs " + cash(I(B)) + ". The tax is " + t + "%, and " + who + " leaves a " + g + "% tip on the meal price before tax. What is the total?", a: ans,
                ch: choices(r, ans, [cash(add(I(B), tax)) /* forgot the tip */, cash(add(I(B), tip)) /* forgot the tax */, cash(I(B + t + g)) /* added the percents as dollars */], [centsOr(mul(mul(I(B), F(100 + t, 100)), F(100 + g, 100))), cash(add(tot, I(2)))]),
                st: ["Tax: " + t + "% of " + cash(I(B)) + ". Tip: " + g + "% of " + cash(I(B)) + ".", "Add the meal, the tax and the tip."] };
        } },
    { id: "7.3.g04", std: "7.3", lvl: 2, name: "Percent increase or decrease",
        make(r) {
            const p = r.pick([10, 20, 25, 40, 50, 60, 75]), up = r.next() < 0.5, O = r.int(1, 12) * 20; if (!up && p >= 100) return null;
            const N = up ? O + O * p / 100 : O - O * p / 100, d = Math.abs(N - O), item = r.pick(["bike", "concert ticket", "pair of headphones", "tablet", "bookcase"]);
            const ans = p + "%", byNew = (d * 100) % N === 0 ? (d * 100) / N + "%" : null;
            return { q: "The price of a " + item + " changed from " + cash(I(O)) + " to " + cash(I(N)) + ". What is the percent " + (up ? "increase" : "decrease") + "?", a: ans,
                ch: choices(r, ans, [byNew /* divided by the new price */, d + "%" /* the change in dollars, not percent */, (up ? 100 + p : 100 - p) + "%" /* the new price as a percent of the old */], [(p + 5) + "%", (p - 5) + "%", (p + 10) + "%"]),
                st: ["Find the change: " + Math.max(N, O) + " − " + Math.min(N, O) + ".", "Divide the change by the ORIGINAL price, then write it as a percent."] };
        } },
    { id: "7.3.g05", std: "7.3", lvl: 2, name: "Simple interest",
        make(r) {
            const who = r.pick(NAMES), P = r.int(2, 9) * 100, rt = r.int(2, 8), t = r.int(2, 6), I0 = P * rt * t / 100, total = r.next() < 0.5;
            const ans = cash(I(total ? P + I0 : I0)), one = P * rt / 100;
            return { q: who + " puts " + cash(I(P)) + " in a savings account that earns " + rt + "% simple interest per year. " + (total ? "How much will be in the account" : "How much interest will it earn") + " after " + t + " years?", a: ans,
                ch: choices(r, ans, [cash(I(total ? P + one : one)) /* one year only */, cash(I(total ? I0 : P + I0)) /* interest and total mixed up */, cash(I(total ? P + P * rt * t : P * rt * t)) /* used " + rt + " instead of 0.0" + rt */], [cash(I(total ? P + I0 + one : I0 + one))]),
                st: ["Simple interest: I = P × r × t, with r as a decimal (" + rt + "% = " + pdec(rt) + ").", total ? "Find the interest, then add it to the " + cash(I(P)) + " deposit." : "Multiply " + P + " × " + pdec(rt) + " × " + t + "."] };
        } },
    { id: "7.3.g06", std: "7.3", lvl: 2, name: "Salary plus commission",
        make(r) {
            const who = r.pick(NAMES), B = r.int(4, 12) * 50, c = r.pick([3, 4, 5, 6, 8, 10]), S = r.int(10, 45) * 100, com = S * c / 100;
            const goods = r.pick(["shoes", "phones", "furniture", "car parts", "computers"]), ans = cash(I(B + com));
            return { q: who + " earns " + cash(I(B)) + " a week plus " + c + "% commission on sales. This week " + who + " sold " + bigCash(S) + " of " + goods + ". What did " + who + " earn this week?", a: ans,
                ch: choices(r, ans, [cash(I(com)) /* the commission only */, centsOr(add(I(B), F(S * c, 1000))) /* decimal point slipped */, cash(I(B + S)) /* added the sales */], [cash(I(B + com + 50))]),
                st: ["Commission: " + c + "% of " + bigCash(S) + ".", "Add the commission to the weekly pay of " + cash(I(B)) + "."] };
        } },
    { id: "7.3.g07", std: "7.3", lvl: 3, name: "Markup, then markdown",
        make(r) {
            const C = r.int(1, 10) * 20, m = r.pick([25, 40, 50, 60, 100]), d = r.pick([10, 20, 25, 30]), item = r.pick(["jacket", "watch", "lamp", "guitar", "pair of boots"]);
            const retail = mul(I(C), F(100 + m, 100)), sale = mul(retail, F(100 - d, 100)), ans = centsOr(sale); if (!ans) return null;
            return { q: "A store pays " + cash(I(C)) + " for a " + item + ". It marks the price up " + m + "%, then puts it on sale for " + d + "% off. What is the sale price?", a: ans,
                ch: choices(r, ans, [centsOr(mul(I(C), F(100 + m - d, 100))) /* combined the percents first */, centsOr(retail) /* forgot the sale */, centsOr(mul(I(C), F(100 - d, 100))) /* took the sale off the store's cost */], [cash(I(C))]),
                st: ["Markup first: add " + m + "% of " + cash(I(C)) + " to " + cash(I(C)) + ".", "The " + d + "% off is taken from the marked-up price, not from " + cash(I(C)) + "."] };
        } },
    { id: "7.3.g08", std: "7.3", lvl: 3, name: "Find the flaw: up and down the same percent",
        make(r) {
            const S = r.int(2, 20) * 20, p = r.pick([10, 20, 25, 50]), who = r.pick(NAMES), item = r.pick(["jacket", "bike", "phone", "coat", "lamp", "tablet"]), mid = mul(I(S), F(100 + p, 100)), end = mul(mid, F(100 - p, 100));
            const e = centsOr(end), dn = centsOr(mul(I(S), F(100 - p, 100))); if (!e || !dn || !centsOr(mid)) return null;
            const ans = "No. It ends at " + e + ": the " + p + "% drop is taken from " + cash(mid) + ".";
            return { q: "A " + cash(I(S)) + " " + item + "'s price goes up " + p + "%. Then the new price goes down " + p + "%. " + who + " says the price is back to " + cash(I(S)) + ". Is " + who + " right?", a: ans,
                ch: choices(r, ans, ["Yes. Up " + p + "% and down " + p + "% cancel out." /* thinks equal percents cancel */, "It ends above " + cash(I(S)) + ", because it went up first." /* the rise counts more */, "It ends at " + dn + ", because only the drop counts." /* ignored the rise */]),
                st: ["Find the price after the rise: " + cash(I(S)) + " plus " + p + "% of " + cash(I(S)) + ".", "Now take " + p + "% of THAT price off. Is the drop bigger or smaller than the rise?"] };
        } },

    /* ================= 7.6 linear expressions ================= */
    { id: "7.6.g01", std: "7.6", lvl: 1, name: "Combine like terms",
        make(r) {
            const a = r.signed(1, 9), c = r.signed(1, 9), b = r.signed(1, 12), d = r.signed(1, 12); if (a + c === 0 || b + d === 0 || a < 0 && b < 0) return null;
            const ex = lin(I(a), I(b)) + (c < 0 ? " − " : " + ") + coef(I(Math.abs(c))) + plus(I(d)), ans = lin(I(a + c), I(b + d));
            return { q: "Simplify: " + ex, a: ans,
                ch: choices(r, ans, [lin(I(a + Math.abs(c)), I(b + d)) /* ignored the sign of the x term */, lin(I(a + c), I(b - d)) /* sign of the number */, (a + b + c + d ? coef(I(a + b + c + d)) : null) /* combined every term */], [lin(I(a + c + 1), I(b + d)), lin(I(a + c), I(b + d + 2))]),
                st: ["Like terms: the x terms go together and the numbers go together. Keep each sign with its term.", "Add the x terms (" + coef(I(a)) + " and " + coef(I(c)) + "), then add the numbers (" + frac(I(b)) + " and " + frac(I(d)) + ")."] };
        } },
    { id: "7.6.g02", std: "7.6", lvl: 1, name: "Expand: distribute",
        make(r) {
            const k = r.signed(2, 9), a = r.int(1, 6), b = r.signed(1, 9);
            const ex = frac(I(k)) + "(" + lin(I(a), I(b)) + ")", ans = lin(I(k * a), I(k * b));
            return { q: "Expand: " + ex, a: ans,
                ch: choices(r, ans, [lin(I(k * a), I(b)) /* multiplied only the first term */, lin(I(k * a), I(-k * b)) /* sign of the second product */, lin(I(-k * a), I(k * b)) /* sign of the first product */], [lin(I(k * a), I(k * b + 1)), lin(I(k + a), I(k * b))]),
                st: ["Multiply " + frac(I(k)) + " by EACH term inside the parentheses.", frac(I(k)) + " × " + coef(I(a)) + " and " + frac(I(k)) + " × " + term(I(b)) + ". Watch the signs."] };
        } },
    { id: "7.6.g03", std: "7.6", lvl: 2, name: "Factor out the greatest common factor",
        make(r) {
            const g = r.int(2, 9), a = r.int(1, 9), b = r.signed(1, 9); if (gcd(a, b) !== 1) return null;
            const ex = lin(I(g * a), I(g * b)), ans = g + "(" + lin(I(a), I(b)) + ")";
            return { q: "Factor out the greatest common factor: " + ex, a: ans,
                ch: choices(r, ans, [g + "(" + lin(I(a), I(g * b)) + ")" /* divided only the first term */, g + "(" + lin(I(a), I(-b)) + ")" /* sign */, (g * a) + "(" + lin(I(1), I(b)) + ")" /* took out the whole first term */], [g + "(" + lin(I(a), I(b + 1)) + ")", g + "(" + lin(I(a + 1), I(b)) + ")"]),
                st: ["Find the greatest number that divides both " + g * a + " and " + Math.abs(g * b) + ".", "Divide each term by it and write what is left inside the parentheses. Check by distributing back."] };
        } },
    { id: "7.6.g04", std: "7.6", lvl: 2, name: "Combine terms with fraction coefficients",
        make(r) {
            const [p, q] = r.pick([[2, 4], [4, 2], [3, 6], [6, 3], [2, 3], [3, 4], [4, 8], [2, 6], [5, 10]]);
            const a = F(r.int(1, p - 1 || 1) * (r.next() < 0.75 ? 1 : -1), p), c = F(r.signed(1, Math.max(1, q - 1)), q);
            if (isInt(a) || isInt(c) || add(a, c).n === 0 || a.d !== p || c.d !== q) return null;
            const b = I(r.signed(1, 9)), d = I(r.signed(1, 9)); if (add(b, d).n === 0) return null;
            const ex = lin(a, b) + (c.n < 0 ? " − " : " + ") + coef(abs(c)) + plus(d), ans = lin(add(a, c), add(b, d));
            const across = F(Math.abs(a.n) * Math.sign(a.n) + c.n, a.d + c.d);   // added tops and bottoms
            return { q: "Simplify: " + ex, a: ans,
                ch: choices(r, ans, [across.n ? lin(across, add(b, d)) : null /* added tops and added bottoms */, lin(add(a, abs(c)), add(b, d)) /* ignored the sign of the second x term */, lin(add(a, c), sub(b, d)) /* sign of the number */], [lin(sub(a, c), add(b, d)), lin(add(a, c), add(add(b, d), I(1)))]),
                st: ["Add the x coefficients " + frac(a) + " and " + frac(c) + ": use a common denominator.", "Then add the numbers " + frac(b) + " and " + frac(d) + "."] };
        } },
    { id: "7.6.g05", std: "7.6", lvl: 2, name: "Subtract two expressions",
        make(r) {
            const a = r.int(2, 9), b = r.signed(1, 9), c = r.int(1, 8), d = r.signed(1, 9); if (a === c || b === d) return null;
            const ans = lin(I(a - c), I(b - d));
            return { q: "Simplify: (" + lin(I(a), I(b)) + ") − (" + lin(I(c), I(d)) + ")", a: ans,
                ch: choices(r, ans, [lin(I(a - c), I(b + d)) /* subtracted only the first term */, lin(I(a + c), I(b + d)) /* added instead */, lin(I(c - a), I(d - b)) /* subtracted the wrong way */], [lin(I(a - c), I(b - d + 1))]),
                st: ["Subtracting a group means subtracting EACH term: change the sign of " + coef(I(c)) + " and of " + frac(I(d)) + ".", "Now combine the x terms and the numbers."] };
        } },
    { id: "7.6.g06", std: "7.6", lvl: 3, name: "Find the flaw: order of operations",
        make(r) {
            const who = r.pick(NAMES), a = r.int(5, 12), b = r.int(2, 6), c = r.int(1, 7); if (a === b) return null;
            const ana = lin(I(a - b), I(-(a - b) * c)), right = lin(I(-b), I(a + b * c));
            const why = ". Multiply " + b + "(x − " + c + ") before subtracting.";
            const ans = right + why;
            return { q: who + " simplified " + a + " − " + b + "(x − " + c + ") and got " + ana + ". What is the correct simplified form?", a: ans,
                ch: choices(r, ans, [ana + ". " + who + "'s work is correct." /* subtracted " + a + " − " + b + " first */, lin(I(-b), I(a - b * c)) + why /* −" + b + " × −" + c + " taken as negative */, lin(I(b), I(a + b * c)) + why /* lost the minus on " + b + "x */]),
                st: ["Order of operations: multiply before you subtract. Distribute −" + b + " to x and to −" + c + ".", "Then combine " + a + " with the number you got."] };
        } },

    /* ================= 7.7 equivalent forms in context ================= */
    { id: "7.7.g01", std: "7.7", lvl: 1, name: "Percent off or added as one expression",
        make(r) {
            const d = r.int(1, 12) * 5, up = r.next() < 0.5, p = r.pick(["p", "c", "b", "m"]);
            const q = up ? r.pick(["A restaurant adds a " + d + "% service fee to every bill. Which expression shows the total for a bill of " + p + " dollars?", "A hotel adds a " + d + "% fee to every room price. Which expression shows the total for a room that costs " + p + " dollars?", "A shop marks up every item " + d + "%. Which expression shows the new price of an item that costs " + p + " dollars?"])
                : r.pick(["A store takes " + d + "% off every price. Which expression shows the sale price of an item that costs " + p + " dollars?", "A coupon gives " + d + "% off any meal. Which expression shows the price of a meal that costs " + p + " dollars?", "Every bike in a shop is marked down " + d + "%. Which expression shows the new price of a bike that costs " + p + " dollars?"]);
            const ans = pdec(up ? 100 + d : 100 - d) + p;
            return { q, a: ans,
                ch: choices(r, ans, [pdec(d) + p /* the percent part only */, p + (up ? " + " : " − ") + d /* the percent taken as dollars */, pdec(up ? 100 - d : 100 + d) + p /* the wrong direction */], [d + p, p + (up ? " − " : " + ") + pdec(d)]),
                st: [p + " " + (up ? "+" : "−") + " " + pdec(d) + p + " is the price " + (up ? "plus" : "minus") + " " + d + "% of it.", "Combine: 1" + p + " " + (up ? "+" : "−") + " " + pdec(d) + p + "."] };
        } },
    { id: "7.7.g02", std: "7.7", lvl: 2, name: "Two expressions for the same total",
        make(r) {
            const a = r.int(3, 15), b = r.int(2, 8); if (a === b) return null;
            const ans = a + "n + " + b + "n and " + (a + b) + "n";
            return { q: "Each friend at the fair buys a §" + a + " ticket and a §" + b + " snack. Let n be the number of friends. Which pair of expressions both show the total cost?", a: ans,
                ch: choices(r, ans, [a + "n + " + b + " and " + (a + b) + "n" /* the snack counted once */, a + "n + " + b + "n and " + (a * b) + "n" /* multiplied the prices */, (a + b) + "n and " + (a + b) + " + n" /* added n instead of multiplying */]),
                st: ["Tickets cost " + a + "n and snacks cost " + b + "n.", "Check a pair by trying n = 2 in both expressions: they must give the same total."] };
        } },
    { id: "7.7.g03", std: "7.7", lvl: 2, name: "What does 1.06a mean?",
        make(r) {
            const ctx = r.pick([
                [r.int(2, 9), (k) => "A price is a dollars. With " + k + "% tax", "total", "price", "tax"],
                [r.int(10, 25), (k) => "A restaurant bill is a dollars. With a " + k + "% tip", "total", "bill", "tip"],
                [r.int(4, 18) * 5, (k) => "A store pays a dollars for a shirt and marks it up " + k + "%. The price", "price", "cost", "markup"],
                [r.int(2, 15), (k) => "A worker earns a dollars an hour and gets a " + k + "% raise. The new pay", "new pay", "old pay", "raise"],
            ]);
            const [k, lead, tot, base, part] = ctx, big = pdec(100 + k), Tot = tot[0].toUpperCase() + tot.slice(1);
            const ans = "The " + tot + " is " + (100 + k) + "% of the " + base + ".";
            return { q: lead(k) + (lead(k).endsWith("pay") || lead(k).endsWith("price") ? " can be written a + " : ", the " + tot + " can be written a + ") + pdec(k) + "a or " + big + "a. What does " + big + "a tell you?", a: ans,
                ch: choices(r, ans, ["The " + tot + " is " + k + "% of the " + base + "." /* read the percent part as the whole */, "The " + part + " is " + big + " dollars." /* read the coefficient as dollars */, "The " + tot + " is §" + k + " more than the " + base + "." /* the percent taken as dollars */]),
                st: ["a + " + pdec(k) + "a is the " + base + " plus " + k + "% of it.", Tot + " = " + big + "a. Write " + big + " as a percent: " + big + " × 100%."] };
        } },
    { id: "7.7.g04", std: "7.7", lvl: 2, name: "Perimeter expression from a description",
        make(r) {
            const m = r.int(2, 5), k = r.int(1, 9), times = m === 2 ? "twice" : m === 3 ? "three times" : m === 4 ? "four times" : "five times";
            const ans = lin(I(2 + 2 * m), I(2 * k), "w");
            return { q: "The length of a rectangle is " + k + " more than " + times + " its width w. Which expression shows its perimeter?", a: ans,
                ch: choices(r, ans, [lin(I(1 + m), I(k), "w") /* added one length and one width */, lin(I(2 + 2 * m), I(k), "w") /* doubled only the w terms */, lin(I(1 + 2 * m), I(2 * k), "w") /* doubled the length but not the width */], [lin(I(2 + m), I(2 * k), "w")]),
                st: ["Length: " + lin(I(m), I(k), "w") + ". Perimeter = 2 × length + 2 × width.", "Write 2(" + lin(I(m), I(k), "w") + ") + 2w and combine like terms."] };
        } },
    { id: "7.7.g05", std: "7.7", lvl: 3, name: "Equivalent or not? Test and explain",
        make(r) {
            const who = r.pick(NAMES), k = r.int(2, 9), b = r.int(1, 9), same = r.next() < 0.5;
            const left = k + "(x + " + b + ")", right = same ? k + "x + " + k * b : k + "x + " + b;
            const v1 = k * (1 + b), v2 = same ? k + k * b : k + b;
            const ans = same ? "They are: " + k + " multiplies both x and " + b + "." : "They are not: at x = 1, they are " + v1 + " and " + v2 + ".";
            const wrongs = same
                ? ["They are not: " + right + " has no parentheses." /* thinks the look must match */, "They are not: at x = 1, they are " + v1 + " and " + (v2 + 1) + "." /* arithmetic slip */, "They are only equal when x = 0." /* tested one value */]
                : ["They are: both start with " + k + "x." /* compared only the first term */, "They are: at x = 0, both are " + k * b + "." /* worked out the second wrong */, "They are not: at x = 1, they are " + v1 + " and " + (v2 + 1) + "." /* arithmetic slip */];
            return { q: who + " says " + left + " and " + right + " are equivalent. Which statement is true?", a: ans,
                ch: choices(r, ans, wrongs),
                st: ["Distribute " + left + ": multiply " + k + " by x and by " + b + ".", "Or test it: put x = 1 into both expressions and compare."] };
        } },
    { id: "7.7.g06", std: "7.7", lvl: 3, name: "Up one percent, then down another",
        make(r) {
            const P = [5, 10, 15, 20, 25, 30, 40, 50, 60], A = r.pick(P), B = r.pick(P), down1st = r.next() < 0.5;
            const f1 = down1st ? 100 - A : 100 + A, f2 = down1st ? 100 + B : 100 - B;
            const co = (f) => { const s = decimal(f); return s === "1" ? "p" : s + "p"; };
            const ans = co(F(f1 * f2, 10000));
            return { q: "A price p goes " + (down1st ? "down" : "up") + " " + A + "%. Then the new price goes " + (down1st ? "up" : "down") + " " + B + "%. Which expression shows the final price?", a: ans,
                ch: choices(r, ans, [co(F(f1 + f2 - 100, 100)) /* added and subtracted the percents */, co(F(f2, 100)) /* only the second change */, co(F(f1, 100)) /* only the first change */], ["p", co(F(f1 * f2 + 100, 10000))]),
                st: ["After the first change the price is " + co(F(f1, 100)) + ".", "The second change is a percent of THAT price: multiply by " + pdec(f2) + "."] };
        } },

    /* ================= 7.8 multi-step rational numbers ================= */
    { id: "7.8.g01", std: "7.8", lvl: 1, name: "Decimal and fraction in one problem",
        make(r) {
            const d = F(r.signed(5, 95), 10), f = F(r.signed(1, 4) * 1, r.pick([2, 4, 5])), n = r.int(2, 8);
            if (isInt(f) || isInt(d)) return null;
            const v = add(d, mul(f, I(n))), ans = num(v); if (v.n === 0) return null;
            return { q: "Find: " + num(d) + " + " + term(f) + " × " + n, a: ans,
                ch: choices(r, ans, [num(mul(add(d, f), I(n))) /* added before multiplying */, num(sub(d, mul(f, I(n)))) /* sign slip */, num(neg(v)) /* wrong sign */], [num(add(v, I(1))), num(add(d, add(f, I(n))))]),
                st: ["Multiply first: " + term(f) + " × " + n + ". " + frac(f) + " is " + num(f) + " as a decimal.", "Then add " + num(d) + "."] };
        } },
    { id: "7.8.g02", std: "7.8", lvl: 1, name: "Money left after buying",
        make(r) {
            const who = r.pick(NAMES), H = r.int(10, 50), p = F(r.int(125, 899), 100), n = r.int(2, 5), cost = mul(p, I(n)), left = sub(I(H), cost);
            if (left.n <= 0) return null;
            const item = r.pick(["notebooks", "smoothies", "comic books", "bags of popcorn", "markers"]), ans = money(left);
            return { q: who + " has " + cash(I(H)) + " and buys " + n + " " + item + " at " + money(p) + " each. How much money does " + who + " have left?", a: ans,
                ch: choices(r, ans, [money(sub(I(H), p)) /* subtracted the price of one */, money(cost) /* the cost, not what is left */, moneyOr(sub(I(H), mul(p, I(n - 1)))) /* counted one too few */], [money(add(left, I(1)))]),
                st: ["Cost of the " + item + ": " + n + " × " + money(p) + ".", "Subtract that cost from " + cash(I(H)) + "."] };
        } },
    { id: "7.8.g03", std: "7.8", lvl: 2, name: "Temperature: rise and drop",
        make(r) {
            const T0 = F(r.int(3, 19) * -5, 10), rise = F(r.int(5, 13), 4), h = r.int(2, 5), D = F(r.int(3, 13) * 5, 10);
            if (isInt(rise)) return null;
            const v = sub(add(T0, mul(rise, I(h))), D), deg = (f) => num(f) + "°F", ans = deg(v); if (v.n === 0) return null;
            return { q: "At sunrise the temperature is " + deg(T0) + ". It rises " + frac(rise) + "°F each hour for " + h + " hours, then drops " + num(D) + "°F by evening. What is the temperature in the evening?", a: ans,
                ch: choices(r, ans, [deg(sub(add(T0, rise), D)) /* used one hour of rise */, deg(sub(add(abs(T0), mul(rise, I(h))), D)) /* dropped the negative sign */, deg(add(add(T0, mul(rise, I(h))), D)) /* added the drop */], [deg(add(v, I(1)))]),
                st: ["Total rise: " + frac(rise) + " × " + h + " (" + frac(rise) + " is " + num(rise) + ").", "Start at " + deg(T0) + ", add the rise, then subtract " + num(D) + "."] };
        } },
    { id: "7.8.g04", std: "7.8", lvl: 2, name: "Best estimate",
        make(r) {
            const divide = r.next() < 0.4, b0 = r.int(2, 9), a0 = divide ? b0 * r.int(3, 12) : r.int(2, 9) * 10;
            const A = F(-(a0 * 10 + r.signed(1, 3)), 10), B = F(b0 * 10 + r.signed(1, 3), 10);
            const est = divide ? -(a0 / b0) : -(a0 * b0), shown = (n) => "about " + frac(I(n));
            const exact = divide ? div(A, B) : mul(A, B), gap = abs(sub(exact, I(est)));
            if (cmp(gap, divide ? F(1, 2) : I(Math.abs(est) / 10)) >= 0) return null;   // the rounded answer really is the closest choice
            const ans = shown(est);
            return { q: "Which is the best estimate of " + num(A) + (divide ? " ÷ " : " × ") + num(B) + "?", a: ans,
                ch: choices(r, ans, [shown(-est) /* wrong sign */, shown(divide ? -(a0 - b0) : -(a0 + b0)) /* subtracted or added instead */, shown(est * 10) /* place value slip */], [shown(est - b0)]),
                st: ["Round each number: " + num(A) + " is close to " + frac(I(-a0)) + " and " + num(B) + " is close to " + b0 + ".", (divide ? "Divide" : "Multiply") + " the rounded numbers. A negative " + (divide ? "÷" : "×") + " a positive is negative."] };
        } },
    { id: "7.8.g05", std: "7.8", lvl: 2, name: "Least or greatest: fractions and decimals",
        make(r) {
            const pool = [];
            for (const d of [2, 3, 4, 5, 8]) for (let n = 1; n < 2 * d; n++) { const f = F(-n, d); if (f.d === d) pool.push(f); }
            const vals = r.shuffle(pool).slice(0, 4); if (new Set(vals.map((v) => v.n / v.d)).size < 4) return null;
            const least = r.next() < 0.5, sorted = vals.slice().sort((x, y) => cmp(x, y)), pickV = least ? sorted[0] : sorted[3];
            // gaps big enough to compare without a calculator
            for (let i = 1; i < 4; i++) if (cmp(sub(sorted[i], sorted[i - 1]), F(1, 40)) < 0) return null;
            const show = (f) => (decimal(f) && r.next() < 0.5 ? decimal(f) : frac(f)), shownV = vals.map(show), ans = shownV[vals.indexOf(pickV)];
            const others = shownV.filter((_, i) => vals[i] !== pickV);
            return { q: "Which number is the " + (least ? "least" : "greatest") + "? " + shownV.join(", "), a: ans,
                ch: choices(r, ans, others),
                st: ["Write each number as a decimal so they are easy to compare.", least ? "For negative numbers, the one farthest from 0 is the least." : "For negative numbers, the one closest to 0 is the greatest."] };
        } },
    { id: "7.8.g06", std: "7.8", lvl: 3, name: "Is it reasonable? Batches of a recipe",
        make(r) {
            const who = r.pick(NAMES), b = r.pick([F(3, 2), F(9, 4), F(7, 4), F(5, 2), F(4, 3), F(5, 3), F(11, 4)]), T = r.int(5, 14);
            const q0 = div(I(T), b), n = Math.floor(q0.n / q0.d), rem = sub(I(T), mul(b, I(n))); if (n < 2 || rem.n === 0) return null;
            const need = mul(b, I(n + 1)), short = sub(need, I(T)), cup = (f) => frac(f) + " " + plural(f, "cup", "cups");
            const ans = "No: " + (n + 1) + " batches need " + cup(need) + ". " + who + " can make " + n + ", with " + cup(rem) + " left.";
            if (ans.length > 80) return null;
            return { q: "A recipe needs " + cup(b) + " of flour per batch. " + who + " has " + T + " cups of flour and says that is enough for " + (n + 1) + " batches. Is " + who + " right?", a: ans,
                ch: choices(r, ans, ["Yes: " + T + " ÷ " + frac(b) + " is about " + (n + 1) + ", so " + (n + 1) + " batches." /* rounded up */, who + " can make " + n + " batches, with " + cup(short) + " left." /* used the shortfall as what is left */, who + " can make only " + (n - 1) + " batches." /* took one off twice */], [who + " can make " + (n + 2) + " batches."]),
                st: ["Divide: " + T + " ÷ " + frac(b) + ". Only whole batches can be made.", "Multiply the whole number of batches by " + frac(b) + " and subtract from " + T + " to see what is left."] };
        } },
];
