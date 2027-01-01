// Second, separate solvers for js/freshA1d.js.
const others = (p) => p.ch.filter((c) => c !== p.a);
const N = (s) => Number(String(s).replace(/−/g, "-").replace(/[^\d.\-]/g, ""));
const ints = (q) => [...String(q).matchAll(/−?\d+(?:\.\d+)?/g)].map((m) => Number(m[0].replace("−", "-")));
const hit = (p, want) => p.a === want && others(p).every((c) => c !== want);
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const expOf = (q) => { const m = /i(?![A-Za-z])([⁰¹²³⁴⁵⁶⁷⁸⁹]*)/.exec(q); if (!m) return null; if (!m[1]) return 1; return +[...m[1]].map((d) => SUP.indexOf(d)).join(""); };
const ipow = (e) => ["1", "i", "−1", "−i"][e % 4];
const setOf = (s) => (s.match(/\{([^}]*)\}/) || [, ""])[1].split(",").map((x) => x.trim()).filter(Boolean).map(Number).sort((a, b) => a - b);
const show = (xs) => "{" + xs.join(", ") + "}";

export const SOLVE = {
    "AlgI.3.g01": (p) => hit(p, ipow(expOf(p.q))),
    "AlgI.3.g02": (p) => { const n = Math.abs(ints(p.q)[0]); return hit(p, Math.sqrt(n) + "i"); },
    "AlgI.3.g03": (p) => hit(p, ipow(expOf(p.q))),
    "AlgI.3.g04": (p) => { const [a, b] = ints(p.q); return hit(p, "−" + a * b); },
    "AlgI.3.g05": (p) => { const n = Math.abs(ints(p.q)[0]); return p.a.includes(Math.sqrt(n) + "i"); },
    "AlgI.3.g06": (p) => hit(p, "So that i² = −1."),

    "AlgI.22.g01": (p) => { const xs = ints(p.q.split("…")[0]); const d = xs[1] - xs[0]; return N(p.a) === xs[xs.length - 1] + d; },
    "AlgI.22.g02": (p) => { const xs = ints(p.q.split("…")[0]); return N(p.a) === xs[xs.length - 1] * (xs[1] / xs[0]); },
    "AlgI.22.g03": (p) => { const m = /a\(1\) = (\d+) and a\(n\) = a\(n − 1\) \+ (\d+)\. What is a\((\d+)\)/.exec(p.q); return N(p.a) === +m[1] + (+m[3] - 1) * +m[2]; },
    "AlgI.22.g04": (p) => { const m = /starts at (\d+) and adds (\d+)/.exec(p.q); return hit(p, "a(n) = " + m[1] + " + " + m[2] + "(n − 1)"); },
    "AlgI.22.g05": (p) => { const m = /a\(1\) = (\d+) and a\(n\) = a\(n − 1\) \+ (\d+) give a\(4\) = (\d+)/.exec(p.q); const right = +m[1] + 3 * +m[2]; return p.a.includes("a(4) = " + right) && +m[3] !== right; },
    "AlgI.22.g06": (p) => { const m = /a\(n\) = (\d+) \+ (\d+)\(n − 1\).*a\((\d+)\)/.exec(p.q); return N(p.a) === +m[1] + +m[2] * (+m[3] - 1); },

    "AlgI.24.g01": (p) => { const ys = ints(p.q.split("for")[0]); const d = ys[1] - ys[0], r = ys[1] / ys[0]; const lin = ys.every((y, i) => i === 0 || y - ys[i - 1] === d); return lin ? p.a === "Linear: it adds " + d + " each step." : p.a === "Exponential: it multiplies by " + r + " each step."; },
    "AlgI.24.g02": (p) => /grows \d+ cm each week/.test(p.a),
    "AlgI.24.g03": (p) => /ˣ/.test(p.a) && others(p).every((c) => !/ˣ/.test(c)),
    "AlgI.24.g04": (p) => { const m = /starts with (\d+) cells and multiplies by (\d+)/.exec(p.q); return hit(p, "Exponential: start " + m[1] + ", multiply by " + m[2]); },
    "AlgI.24.g05": (p) => /exponential/.test(p.a),
    "AlgI.24.g06": (p) => hit(p, "The exponential amount eventually grows faster."),

    "AlgI.25.g01": (p) => { const [m, b] = ints(p.q); return hit(p, "y = " + m + "x + " + b); },
    "AlgI.25.g02": (p) => { const [a, b] = ints(p.q); return hit(p, "y = " + a + " × " + b + "ˣ"); },
    "AlgI.25.g03": (p) => { const m = /\(1, (\d+)\) and \(3, (\d+)\)/.exec(p.q); const slope = (+m[2] - +m[1]) / 2, b = +m[1] - slope; return hit(p, "y = " + slope + "x + " + b); },
    "AlgI.25.g04": (p) => { const ys = ints(p.q.split("and y =")[1]); return hit(p, "y = " + ys[0] + " × " + ys[1] / ys[0] + "ˣ"); },
    "AlgI.25.g05": (p) => { const m = /slope (\d+) and y-intercept (\d+)/.exec(p.q); return p.a.includes("y = " + m[1] + "x + " + m[2]); },
    "AlgI.25.g06": (p) => { const xs = ints(p.q.split("…")[0]); const d = xs[1] - xs[0], c0 = xs[0] - d; const want = "a(n) = " + d + "n" + (c0 === 0 ? "" : c0 > 0 ? " + " + c0 : " − " + -c0); return hit(p, want); },

    "AlgI.26.g01": (p) => hit(p, "y = 2ˣ"),
    "AlgI.26.g02": (p) => { const m = /x = (\d+), which is larger: (\d+)x/.exec(p.q); const x = +m[1], k = +m[2]; const exp = 2 ** x, lin = k * x; return hit(p, exp > lin ? "2ˣ is larger at x = " + x + "." : k + "x is larger at x = " + x + "."); },
    "AlgI.26.g03": (p) => { const m = /compare 2ˣ with (\d+)x/.exec(p.q); const k = +m[1]; const first = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find((x) => 2 ** x > k * x); return hit(p, "x = " + first); },
    "AlgI.26.g04": (p) => { const m = /y = (\d+)ˣ and y = ([^?]+)\?/.exec(p.q); return hit(p, "y = " + m[1] + "ˣ eventually exceeds y = " + m[2] + "."); },
    "AlgI.26.g05": (p) => { const k = ints(p.q)[0]; return p.a.includes("2ˣ eventually exceeds " + k + "x"); },
    "AlgI.26.g06": (p) => { const m = /exceeds (\d+)x/.exec(p.q); const k = +m[1]; const x = +(/At x = (\d+)/.exec(p.a) || [])[1]; return x && hit(p, "At x = " + x + ", 2ˣ = " + 2 ** x + " and " + k + "x = " + k * x + ", so 2ˣ is ahead.") && 2 ** x > k * x; },

    "AlgI.27.g01": (p) => { const m = /C = (\d+)x/.exec(p.q); return hit(p, "The cost rises §" + m[1] + " for each extra mile."); },
    "AlgI.27.g02": (p) => { const b = ints(p.q).slice(-1)[0]; return hit(p, "The starting fee is §" + b + "."); },
    "AlgI.27.g03": (p) => { const a = ints(p.q)[0]; return hit(p, "The starting amount is " + a + "."); },
    "AlgI.27.g04": (p) => { const b = /× (\d+)ˣ/.exec(p.q)[1]; return hit(p, "The amount is multiplied by " + b + " each hour."); },
    "AlgI.27.g05": (p) => { const m = /C = (\d+)x \+ (\d+)/.exec(p.q); return p.a.includes(m[1] + " is dollars per hour") && p.a.includes(m[2] + " is the starting fee"); },
    "AlgI.27.g06": (p) => { const b = /× (0\.\d+)ˣ/.exec(p.q)[1]; return hit(p, "The amount is multiplied by " + b + " each year, so it shrinks."); },

    "AlgI.29.g01": (p) => { const m = /\((\d+), (\d+)\) and \((\d+), (\d+)\)/.exec(p.q); return N(p.a) === (+m[4] - +m[2]) / (+m[3] - +m[1]); },
    "AlgI.29.g02": (p) => { const ys = ints(p.q.split("and y =")[1]); return N(p.a) === ys[1] - ys[0]; },
    "AlgI.29.g03": (p) => { const [x1, x2] = ints(p.q).slice(-2); return N(p.a) === (x2 * x2 - x1 * x1) / (x2 - x1); },
    "AlgI.29.g04": (p) => { const m = ints(p.q)[0]; return hit(p, "The height grows " + m + " cm per week on average."); },
    "AlgI.29.g05": (p) => { const m = /\((\d+), (\d+)\) to \((\d+), (\d+)\) is (\d+)/.exec(p.q); const rate = (+m[4] - +m[2]) / (+m[3] - +m[1]); return p.a.includes("rate is " + rate) && +m[5] !== rate; },
    "AlgI.29.g06": (p) => hit(p, "The rate is greater on the second interval."),

    "AlgI.31.g01": (p) => hit(p, "Identify the question and the quantities."),
    "AlgI.31.g02": (p) => { const m = /§(\d+) to join and §(\d+) per visit/.exec(p.q); return hit(p, "C = " + m[2] + "x + " + m[1]); },
    "AlgI.31.g03": (p) => { const m = /C = (\d+)x \+ (\d+)\. What is the cost of (\d+)/.exec(p.q); return hit(p, "§" + (+m[1] * +m[3] + +m[2])); },
    "AlgI.31.g04": (p) => { const unit = /x = −\d+ (\w+)/.exec(p.q)[1]; return hit(p, "A person cannot make a negative number of " + unit + "."); },
    "AlgI.31.g05": (p) => /skipped checking/.test(p.a),
    "AlgI.31.g06": (p) => { const m = /C = (\d+)x \+ (\d+)\. A budget of §(\d+)/.exec(p.q); return hit(p, (+m[3] - +m[2]) / +m[1] + " visits"); },

    "AlgI.33.g01": (p) => { const m = /To see if (.+) are associated/.exec(p.q); return hit(p, "Collect both " + m[1] + " from the same people."); },
    "AlgI.33.g02": (p) => { const m = /about (.+) and (.+)\?$/.exec(p.q); return hit(p, "Is " + m[1] + " associated with " + m[2] + "?"); },
    "AlgI.33.g03": (p) => { const m = /whether (.+) are associated/.exec(p.q); return hit(p, "Pick students at random to study " + m[1] + "."); },
    "AlgI.33.g04": (p) => { const m = /data about (.+), what/.exec(p.q); return hit(p, "The " + m[1] + " data, the percents, and a claim they support."); },
    "AlgI.33.g05": (p) => /two different groups/.test(p.a),
    "AlgI.33.g06": (p) => { const m = /(\d+)% of \w+ graders and (\d+)%/.exec(p.q); return Math.abs(+m[1] - +m[2]) <= 3 && /do not show an association/.test(p.a); },

    "AlgI.34.g01": (p) => { const quant = /height|number of pets|test score|minutes of sleep|pages read|steps walked|quiz score|book length|practice minutes|lap time|water ounces|plant height|jump height|bag weight/.test(p.q); return hit(p, quant ? "Quantitative" : "Categorical"); },
    "AlgI.34.g02": (p) => !/Number|Weight|Age|Height|Score/.test(p.a) && p.ch.includes(p.a),
    "AlgI.34.g03": (p) => hit(p, "A bar graph of counts in each category"),
    "AlgI.34.g04": (p) => /Mean and standard deviation/.test(p.a),
    "AlgI.34.g05": (p) => /categorical/.test(p.a),
    "AlgI.34.g06": (p) => hit(p, "Two-way table for two categorical variables"),

    "AlgI.37.g01": (p) => { const kind = /"([^"]+)"/.exec(p.q)[1]; const faces = [1, 2, 3, 4, 5, 6]; const want = faces.filter((n) => kind === "even" || kind === "multiple of 2" ? n % 2 === 0 : kind === "odd" ? n % 2 === 1 : kind === "greater than 4" ? n > 4 : kind === "less than 3" ? n < 3 : kind === "prime" ? [2, 3, 5].includes(n) : kind === "multiple of 3" ? n % 3 === 0 : kind === "greater than 2" ? n > 2 : kind === "at most 2" || kind === "1 or 2" ? n <= 2 : kind === "less than 4" || kind === "at most 3" ? n <= 3 : kind === "greater than 3" || kind === "at least 4" ? n >= 4 : kind === "at least 5" || kind === "5 or 6" ? n >= 5 : kind === "not 6" || kind === "less than 6" ? n < 6 : kind === "greater than 1" ? n > 1 : kind === "not prime" ? ![2, 3, 5].includes(n) : kind === "square numbers" ? n === 1 || n === 4 : kind === "greater than 5" ? n > 5 : kind === "odd and greater than 2" ? n > 2 && n % 2 === 1 : kind === "even and greater than 2" ? n > 2 && n % 2 === 0 : kind === "less than 2" ? n < 2 : kind === "less than 5" ? n < 5 : false); return hit(p, show(want)); },
    "AlgI.37.g02": (p) => { const A = setOf(/A = (\{[^}]+\})/.exec(p.q)[1]), B = setOf(/B = (\{[^}]+\})/.exec(p.q)[1]); return hit(p, show([...new Set(A.concat(B))].sort((a, b) => a - b))); },
    "AlgI.37.g03": (p) => { const A = setOf(/A = (\{[^}]+\})/.exec(p.q)[1]), B = setOf(/B = (\{[^}]+\})/.exec(p.q)[1]); return hit(p, show(A.filter((x) => B.includes(x)))); },
    "AlgI.37.g04": (p) => { const A = setOf(/A = (\{[^}]+\})/.exec(p.q)[1]); return hit(p, show([1, 2, 3, 4, 5, 6].filter((x) => !A.includes(x)))); },
    "AlgI.37.g05": (p) => { const A = setOf(/A = (\{[^}]+\})/.exec(p.q)[1]), B = setOf(/B = (\{[^}]+\})/.exec(p.q)[1]); return p.a.includes(show([...new Set(A.concat(B))].sort((a, b) => a - b))); },
    "AlgI.37.g06": (p) => { const m = /intersection of "([^"]+)" and "([^"]+)"/.exec(p.q); return hit(p, "Students who play " + m[1] + " and are in " + m[2]); },

    "AlgI.40.g01": (p) => { const m = /P\(([^|]+) \| ([^)]+)\)/.exec(p.q); const art = (w) => (/^[aeiou]/.test(w) ? "an " : "a ") + w; return hit(p, "The chance a student has " + art(m[1]) + ", given that the student has " + art(m[2]) + "."); },
    "AlgI.40.g02": (p) => hit(p, "Knowing one event happened does not change the chance of the other."),
    "AlgI.40.g03": (p) => /^If a student is in /.test(p.a),
    "AlgI.40.g04": (p) => /does not change the chance of the second/.test(p.a),
    "AlgI.40.g05": (p) => /swapped the condition/.test(p.a),
    "AlgI.40.g06": (p) => /^Not independent/.test(p.a),
};
