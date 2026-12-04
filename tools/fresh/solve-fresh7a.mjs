// Second, separate solvers for js/fresh7a.js (Phase 7A: 7.1, 7.2, 7.3, 7.6, 7.7, 7.8). Each takes (p, H) with H = the
// helpers from fresh.test.mjs (BigInt fractions, a number reader, an algebra evaluator). Nothing here calls template code:
// every solver reads the numbers back out of the question text and works the answer out again.

const $ = (s) => String(s).replace(/§/g, "").replace(/,/g, "");
const money = (H, s) => H.readNum($(s));
const listOf = (H, s) => s.split(", ").map((v) => H.readNum(v));
/** Same value at several x (or another letter): the two expressions are equivalent. */
const equiv = (H, a, b, L = "x") => [0, 1, 7, -3, 5].every((v) => H.qeq(H.algebra(a, { [L]: H.Q(v) }), H.algebra(b, { [L]: H.Q(v) })));
const eqvSolve = (prefix, L = "x") => (p, H) => {
    const ex = p.q.slice(p.q.indexOf(prefix) + prefix.length);
    const ok = (c) => { try { return equiv(H, ex, c, L); } catch { return false; } };
    return ok(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !ok(c));
};
const dollars = (H, v) => { const c = H.qm(v, H.Q(100)); if (c.d !== 1n) return null; const n = c.n < 0n ? -c.n : c.n; return (c.n < 0n ? "−" : "") + "§" + (n / 100n) + (n % 100n ? "." + String(n % 100n).padStart(2, "0") : ""); };
const sameMoney = (H, text, v) => { const t = money(H, text); return !!t && H.qeq(t, v); };
const tableOf = (H, q) => { const m = /x: ([^a-z]+?) and y: ([^a-z]+?)(?:\. |$)/.exec(q); return { xs: listOf(H, m[1]), ys: listOf(H, m[2]) }; };
const constant = (H, xs, ys) => { const k = H.qd(ys[0], xs[0]); return ys.every((y, i) => H.qeq(H.qd(y, xs[i]), k)) ? k : null; };

export const SOLVE = {
    /* ---- 7.1 ---- */
    "7.1.g01": (p, H) => { const [a, b] = H.ints(p.q); return H.eqNum(p.a, H.qd(a, b)); },
    "7.1.g02": (p, H) => { const [, n, t] = /^(\d+) .* cost §([\d.]+)\. What is the price per/.exec(p.q); return sameMoney(H, p.a, H.qd(H.readNum(t), H.Q(n))); },
    "7.1.g03": (p, H) => { const [, a, b] = /(?:walks|mows|pours|bikes) (\S+) \w+ in (\S+) (?:hour|minute)\./.exec(p.q); return H.eqNum(p.a, H.qd(H.readNum(a), H.readNum(b))); },
    "7.1.g04": (p, H) => { const [, a, b] = /paints (\S+) square yards? of \w+ in (\S+) hour\./.exec(p.q); return H.eqNum(p.a, H.qd(H.readNum(b), H.readNum(a))) && (H.num(p.a).n > H.num(p.a).d ? / hours$/ : / hour$/).test(p.a); },
    "7.1.g05": (p, H) => {
        const [, n1, t1, n2, t2] = /Store A sells (\d+) .* for §([\d.]+)\. Store B sells (\d+) .* for §([\d.]+)\./.exec(p.q);
        const u1 = H.qd(H.readNum(t1), H.Q(n1)), u2 = H.qd(H.readNum(t2), H.Q(n2)), c = u1.n * u2.d - u2.n * u1.d; if (c === 0n) return false;
        const [best, u] = c < 0n ? ["A", u1] : ["B", u2], m = /^Store ([AB]): §([\d.]+) each$/.exec(p.a);
        return !!m && m[1] === best && H.qeq(H.readNum(m[2]), u);
    },
    "7.1.g06": (p, H) => {
        const [, A, d1, t1, B, d2, t2] = /^(\w+) jogs (\S+) miles? in (\S+) hour\. (\w+) jogs (\S+) miles? in (\S+) hour\./.exec(p.q);
        const r1 = H.qd(H.readNum(d1), H.readNum(t1)), r2 = H.qd(H.readNum(d2), H.readNum(t2)), d = H.qabs(H.qs(r1, r2)), fast = r1.n * r2.d > r2.n * r1.d ? A : B;
        const m = /^(\w+), by (\S+) miles per hour$/.exec(p.a); return !!m && m[1] === fast && H.qeq(H.readNum(m[2]), d);
    },
    /* ---- 7.2 ---- */
    "7.2.g01": (p, H) => { const { xs, ys } = tableOf(H, p.q), k = constant(H, xs, ys); return !!k && H.eqNum(p.a, k); },
    "7.2.g02": (p, H) => {
        const ok = (c) => { const m = /^x: (.+) → y: (.+)$/.exec(c); return !!m && !!constant(H, listOf(H, m[1]), listOf(H, m[2])); };
        return ok(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !ok(c));
    },
    "7.2.g03": (p, H) => {
        const [, Y, X] = /shows [\w ]+ (\w) in terms of [\w ]+ (\w)\?$/.exec(p.q), [a, b] = H.ints(p.q);
        const ok = (c) => { try { const e = H.relation(c); return [[a, b], [H.Q(0), H.Q(0)], [H.qm(a, H.Q(2)), H.qm(b, H.Q(2))]].every(([y, x]) => H.holds(e, { [Y]: y, [X]: x })); } catch { return false; } };
        return ok(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !ok(c));
    },
    "7.2.g04": (p, H) => {
        const [, h, y] = /passes through \((\d+), ([\d.]+)\)/.exec(p.q), k = H.qd(H.readNum(y), H.readNum(h)), d = dollars(H, k);
        const ok = (c) => { const m = /^\(1, ([\d.]+)\): 1 \w/.exec(c); return !!m && H.qeq(H.readNum(m[1]), k) && c.includes(d.length && d.includes(".") ? d : d) && /(pays|costs) §/.test(c); };
        return ok(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !ok(c));
    },
    "7.2.g05": (p, H) => {
        const [, x0, y0, k] = /passes through \((\d+), (\d+)\) and \(1, (\d+)\)/.exec(p.q); if (+k * +x0 !== +y0) return false;
        const ok = (c) => (/^1 /.test(c) || /^In 1 hour/.test(c)) && c.includes(" " + k + " ") && !c.includes(" " + y0 + " ");
        return ok(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !ok(c));
    },
    "7.2.g06": (p, H) => { const { xs, ys } = tableOf(H, p.q); return !constant(H, xs, ys) && /^No\. y ÷ x changes/.test(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !/^No/.test(c)); },
    /* ---- 7.3 ---- */
    "7.3.g01": (p, H) => { const [, P, t] = /costs §(\d+)\. The sales tax is (\d+)%/.exec(p.q); return sameMoney(H, p.a, H.qm(H.Q(P), H.Q(100n + BigInt(t), 100))); },
    "7.3.g02": (p, H) => { const [, P, d] = /^A §(\d+) .* is on sale for (\d+)% off/.exec(p.q); return sameMoney(H, p.a, H.qm(H.Q(P), H.Q(100n - BigInt(d), 100))); },
    "7.3.g03": (p, H) => { const [, B, t, g] = /meal costs §(\d+)\. The tax is (\d+)%, and \w+ leaves a (\d+)% tip/.exec(p.q); return sameMoney(H, p.a, H.qm(H.Q(B), H.Q(100n + BigInt(t) + BigInt(g), 100))); },
    "7.3.g04": (p, H) => {
        const [, O, N, w] = /from §(\d+) to §(\d+)\. What is the percent (increase|decrease)/.exec(p.q), o = H.Q(O), n = H.Q(N);
        if ((w === "increase") !== (n.n > o.n)) return false;
        return H.eqNum(p.a.replace("%", ""), H.qm(H.qd(H.qabs(H.qs(n, o)), o), H.Q(100))) && p.a.endsWith("%");
    },
    "7.3.g05": (p, H) => {
        const [, P, r, t] = /puts §(\d+) in .* earns (\d+)% simple interest .* after (\d+) years/.exec(p.q), I = H.qd(H.Q(BigInt(P) * BigInt(r) * BigInt(t)), H.Q(100));
        return sameMoney(H, p.a, /will be in the account/.test(p.q) ? H.qa(I, H.Q(P)) : I);
    },
    "7.3.g06": (p, H) => { const [, B, c, S] = /earns §(\d+) a week plus (\d+)% commission .* sold §([\d,]+) of/.exec(p.q); return sameMoney(H, p.a, H.qa(H.Q(B), H.qd(H.Q(BigInt($(S)) * BigInt(c)), H.Q(100)))); },
    "7.3.g07": (p, H) => { const [, C, m, d] = /pays §(\d+) for .* marks the price up (\d+)%, then .* for (\d+)% off/.exec(p.q); return sameMoney(H, p.a, H.qm(H.qm(H.Q(C), H.Q(100n + BigInt(m), 100)), H.Q(100n - BigInt(d), 100))); },
    "7.3.g08": (p, H) => {
        const [, S, a, b] = /^A §(\d+) \w+'s price goes up (\d+)%\. Then the new price goes down (\d+)%/.exec(p.q); if (a !== b) return false;
        const end = H.qm(H.qm(H.Q(S), H.Q(100n + BigInt(a), 100)), H.Q(100n - BigInt(a), 100)), m = /^No\. It ends at (§[\d.]+):/.exec(p.a);
        return !!m && sameMoney(H, m[1], end) && end.n * 1n < BigInt(S) * end.d && p.ch.filter((c) => c !== p.a).every((c) => !/^No/.test(c));
    },
    /* ---- 7.6 ---- */
    "7.6.g01": eqvSolve("Simplify: "),
    "7.6.g02": eqvSolve("Expand: "),
    "7.6.g03": (p, H) => {
        const ex = p.q.split(": ")[1];
        const ok = (c) => {
            const m = /^(\d+)\((.+)\)$/.exec(c); if (!m) return false;
            try {
                if (!equiv(H, ex, c)) return false;
                const b = H.algebra(m[2], { x: H.Q(0) }), a = H.qs(H.algebra(m[2], { x: H.Q(1) }), b);   // inside: a·x + b
                const g = (u, v) => { u = u < 0n ? -u : u; v = v < 0n ? -v : v; while (v) [u, v] = [v, u % v]; return u; };
                return a.d === 1n && b.d === 1n && g(a.n, b.n) === 1n;   // nothing more can come out
            } catch { return false; }
        };
        return ok(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !ok(c));
    },
    "7.6.g04": eqvSolve("Simplify: "),
    "7.6.g05": eqvSolve("Simplify: "),
    "7.6.g06": (p, H) => {
        const [, a, b, c, ana] = /simplified (\d+) − (\d+)\(x − (\d+)\) and got (.+)\. What is/.exec(p.q), ex = a + " − " + b + "(x − " + c + ")";
        const ok = (t) => { try { return equiv(H, ex, t.split(". ")[0]); } catch { return false; } };
        return !ok(ana) && ok(p.a) && p.ch.filter((t) => t !== p.a).every((t) => !ok(t));
    },
    /* ---- 7.7 ---- */
    "7.7.g01": (p, H) => {
        const d = BigInt(/(\d+)%/.exec(p.q)[1]), up = /adds|marks up/.test(p.q), right = H.Q(100n + (up ? d : -d)), L = / ([a-z]) dollars\?$/.exec(p.q)[1];
        if (up === /off|marked down/.test(p.q)) return false;
        const ok = (c) => { try { return [0, 1, 40, 100].every((v) => H.qeq(H.algebra(c, { [L]: H.Q(v) }), H.qd(H.qm(right, H.Q(v)), H.Q(100)))); } catch { return false; } };
        return ok(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !ok(c));
    },
    "7.7.g02": (p, H) => {
        const [, a, b] = /buys a §(\d+) ticket and a §(\d+) snack/.exec(p.q), tot = BigInt(a) + BigInt(b) + "n";
        const ok = (c) => { const parts = c.split(" and "); try { return parts.length === 2 && parts.every((e) => equiv(H, e, tot, "n")); } catch { return false; } };
        return ok(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !ok(c));
    },
    "7.7.g03": (p, H) => {
        const k = +/(\d+)%/.exec(p.q)[1], [, shown] = /What does ([\d.]+)a tell you/.exec(p.q), [, part] = /a \+ ([\d.]+)a or/.exec(p.q);
        const base = /tax/.test(p.q) ? "price" : /tip/.test(p.q) ? "bill" : /marks it up/.test(p.q) ? "cost" : "old pay";
        return H.qeq(H.readNum(shown), H.Q(100 + k, 100)) && H.qeq(H.readNum(part), H.Q(k, 100)) && new RegExp("^The [a-z ]+ is " + (100 + k) + "% of the " + base + "\\.$").test(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !c.includes((100 + k) + "%"));
    },
    "7.7.g04": (p, H) => {
        const W = { twice: 2, "three times": 3, "four times": 4, "five times": 5 }, [, k, t] = /is (\d+) more than (twice|three times|four times|five times) its width/.exec(p.q);
        const per = "2(w + " + W[t] + "w + " + k + ")";
        const ok = (c) => { try { return equiv(H, c, per, "w"); } catch { return false; } };
        return ok(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !ok(c));
    },
    "7.7.g05": (p, H) => {
        const [, L, R] = /says (.+) and (.+) are equivalent\./.exec(p.q), same = equiv(H, L, R), at1 = (e) => H.algebra(e, { x: H.Q(1) }).n;
        const ok = (c) => same ? /^They are: /.test(c) : c === "They are not: at x = 1, they are " + at1(L) + " and " + at1(R) + ".";
        return ok(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !ok(c));
    },
    "7.7.g06": (p, H) => {
        const [, d1, a, d2, b] = /goes (up|down) (\d+)%\. Then the new price goes (up|down) (\d+)%/.exec(p.q); if (d1 === d2) return false;
        const f = (d, k) => H.Q(100n + (d === "up" ? 1n : -1n) * BigInt(k), 100), right = H.qm(f(d1, a), f(d2, b));
        const ok = (c) => { try { return H.qeq(H.algebra(c, { p: H.Q(1) }), right) && H.qeq(H.algebra(c, { p: H.Q(0) }), H.Q(0)); } catch { return false; } };
        return ok(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !ok(c));
    },
/* ---- 7.8 ---- */
    "7.8.g02": (p, H) => { const [, h, n, c] = /has §(\d+) and buys (\d+) .* at §([\d.]+) each/.exec(p.q); return sameMoney(H, p.a, H.qs(H.Q(h), H.qm(H.Q(n), H.readNum(c)))); },
    "7.8.g03": (p, H) => {
        const [, t0, r, h, d] = /temperature is (−?[\d.]+)°F\. It rises (\S+)°F each hour for (\d+) hours, then drops ([\d.]+)°F/.exec(p.q);
        return H.eqNum(p.a.replace("°F", ""), H.qs(H.qa(H.readNum(t0), H.qm(H.readNum(r), H.Q(h))), H.readNum(d))) && p.a.endsWith("°F");
    },
    "7.8.g04": (p, H) => {
        const [, A, op, B] = /estimate of (−?[\d.]+) (×|÷) ([\d.]+)\?/.exec(p.q), v = op === "×" ? H.qm(H.readNum(A), H.readNum(B)) : H.qd(H.readNum(A), H.readNum(B));
        const dist = (c) => { const x = H.readNum(c.replace("about ", "")); const g = H.qabs(H.qs(x, v)); return Number(g.n) / Number(g.d); };
        const best = Math.min(...p.ch.map(dist)); return dist(p.a) === best && p.ch.filter((c) => dist(c) === best).length === 1;
    },
    "7.8.g05": (p, H) => {
        const [, w, list] = /the (least|greatest)\? (.+)$/.exec(p.q), vals = listOf(H, list), key = (v) => Number(v.n) / Number(v.d);
        const want = w === "least" ? Math.min(...vals.map(key)) : Math.max(...vals.map(key));
        return key(H.readNum(p.a)) === want && p.ch.every((c) => list.split(", ").includes(c));
    },
    "7.8.g06": (p, H) => {
        const [, b, T, claim] = /needs (\S+) cups? of flour per batch\. \w+ has (\d+) cups of flour and says that is enough for (\d+) batches/.exec(p.q);
        const B = H.readNum(b), q = H.qd(H.Q(T), B), n = q.n / q.d, rem = H.qs(H.Q(T), H.qm(B, H.Q(n))), need = H.qm(B, H.Q(n + 1n));
        const m = /^No: (\d+) batches need (\S+) cups?\. \w+ can make (\d+), with (\S+) cups? left\.$/.exec(p.a);
        return BigInt(claim) === n + 1n && !!m && BigInt(m[1]) === n + 1n && H.qeq(H.readNum(m[2]), need) && BigInt(m[3]) === n && H.qeq(H.readNum(m[4]), rem) && p.ch.filter((c) => c !== p.a).every((c) => !/^No/.test(c));
    },
};
