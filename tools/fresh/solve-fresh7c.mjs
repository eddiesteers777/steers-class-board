// Second, separate solvers for js/fresh7c.js (Phase 7A: 7.13, 7.16, 7.17, 7.20, 7.22). Each takes (p, H) with H = the
// helpers from fresh.test.mjs (BigInt fractions). They read the numbers back out of the question and work the answer out
// their own way: sample spaces are listed out here, circle and solid formulas are written out again here.
const pi = (H) => H.Q(314, 100);
/** The leading number of a choice, or of a percent ("35%" → {35/100}). */
const val = (H, s) => { const t = String(s).trim(); const m = /^(\d+)%$/.exec(t); return m ? H.Q(m[1], 100) : H.num(t); };
const lt = (H, a, b) => a.n * b.d < b.n * a.d;
const ofCube = (ev) => {
    let m;
    if ((m = /less than (\d)/.exec(ev))) return (v) => v < +m[1];
    if ((m = /greater than (\d)/.exec(ev))) return (v) => v > +m[1];
    return { "an even number": (v) => v % 2 === 0, "an odd number": (v) => v % 2 === 1, "a multiple of 3": (v) => v % 3 === 0, "a factor of 6": (v) => 6 % v === 0, "a prime number": (v) => v === 2 || v === 3 || v === 5 }[ev];
};
/** Probability words from the value, written out here. */
const wordOf = (H, v) => (v.n === 0n ? "impossible" : v.n === v.d ? "certain" : 2n * v.n === v.d ? "equally likely" : 2n * v.n < v.d ? "unlikely" : "likely");
/** The answer is right and is the only choice that is. */
const only = (p, ok) => ok(p.a) && p.ch.filter((c) => c !== p.a).every((c) => !ok(c));
/** "number unit" with exactly this number and unit. */
const isNU = (H, s, v, unit) => { const m = /^(\S+) (.+)$/.exec(s); return !!m && m[2] === unit && H.qeq(H.readNum(m[1]), v); };

export const SOLVE = {
    /* ---- 7.13 ---- */
    "7.13.g01": (p, H) => {
        const w = /an event that is (.+)\?$/.exec(p.q)[1].replace(" to happen or not happen", ""), half = H.Q(1, 2);
        const ok = (c) => { const v = val(H, c); return wordOf(H, v) === w; };
        return only(p, ok);
    },
    "7.13.g02": (p, H) => { const v = val(H, /event is (\S+)\. Which/.exec(p.q)[1]); return p.a.toLowerCase() === wordOf(H, v); },
    "7.13.g03": (p, H) => {
        const m = /has (\d+) (\w+), (\d+) (\w+), and (\d+) (\w+) marbles\. .* it is (\w+)\?$/.exec(p.q), cnt = { [m[2]]: +m[1], [m[4]]: +m[3], [m[6]]: +m[5] };
        return H.eqNum(p.a, H.Q(cnt[m[7]], +m[1] + +m[3] + +m[5]));
    },
    "7.13.g04": (p, H) => {
        const vals = p.ch.map((c) => val(H, c)), most = /MOST/.test(p.q);
        const best = vals.reduce((b, v) => ((most ? lt(H, b, v) : lt(H, v, b)) ? v : b));
        return H.qeq(val(H, p.a), best) && vals.filter((v) => H.qeq(v, best)).length === 1;
    },
    "7.13.g05": (p, H) => {
        const [, R, B, n, d] = /has (\d+) red and (\d+) blue .* is \{(\d+)\/(\d+)\}\?$/.exec(p.q).map(Number), k = +p.a;
        // try every count from 0 to 200 here: exactly one works, and it is the key
        const works = []; for (let x = 0; x <= 200; x++) if ((R + x) * d === n * (R + B + x)) works.push(x);
        return works.length === 1 && works[0] === k;
    },
    "7.13.g06": (p, H) => {
        const ev = /probability of rolling (.+) is \d+, because/.exec(p.q)[1], test = ofCube(ev);
        const c = [1, 2, 3, 4, 5, 6].filter(test).length, v = H.Q(c, 6), m = /^(\S+), so it is (.+)$/.exec(p.a);
        return !!m && H.qeq(H.readNum(m[1]), v) && m[2] === wordOf(H, v);
    },
    /* ---- 7.16 ---- */
    "7.16.g01": (p, H) => { const [, a, b] = /pick 1 of (\d+) .* and 1 of (\d+) /.exec(p.q).map(Number); let c = 0; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) c++; return H.eqNum(p.a, H.Q(c)); },
    "7.16.g02": (p, H) => {
        const m = /has (\d+) equal sections numbered 1 to \d+\. Spinner B has (\d+) equal sections: (\d+) red and (\d+) blue\. .* probability of (.+) on A and (red|blue) on B\?$/.exec(p.q);
        const M = +m[1], k = +m[3], ev = m[5];
        let t; if ((t = /greater than (\d+)/.exec(ev))) t = ((x) => (v) => v > x)(+t[1]); else if ((t = /less than (\d+)/.exec(ev))) t = ((x) => (v) => v < x)(+t[1]); else t = ev === "an even number" ? (v) => v % 2 === 0 : (v) => v % 2 === 1;
        const B = []; for (let i = 0; i < +m[2]; i++) B.push(i < k ? "red" : "blue");
        let fav = 0, all = 0; for (let a = 1; a <= M; a++) for (const b of B) { all++; if (t(a) && b === m[6]) fav++; }
        return H.eqNum(p.a, H.Q(fav, all));
    },
    "7.16.g03": (p, H) => {
        const [, N, k] = /numbered 1 to (\d+) .* a multiple of (\d+)\?$/.exec(p.q).map(Number);
        let c = 0; for (let v = 1; v <= N; v++) if (v % k === 0) c++;
        return H.eqNum(p.a, H.Q(c, N));
    },
    "7.16.g04": (p, H) => {
        const ev = /probability that (.+)\?$/.exec(p.q)[1]; let m, t;
        if (ev === "both cubes show the same number") t = (x, y) => x === y;
        else if ((m = /^the sum is greater than (\d+)$/.exec(ev))) t = (x, y) => x + y > +m[1];
        else if ((m = /^the sum is less than (\d+)$/.exec(ev))) t = (x, y) => x + y < +m[1];
        else { m = /^the sum is (\d+)$/.exec(ev); t = (x, y) => x + y === +m[1]; }
        let c = 0; for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) if (t(x, y)) c++;
        return H.eqNum(p.a, H.Q(c, 36));
    },
    "7.16.g05": (p, H) => {
        const m = /(tossed two coins|tossed a coin and rolled a number cube) (\d+) times\. (\d+) times, .* probability of (.+), and what/.exec(p.q), T = +m[2], k = +m[3], ev = m[4];
        const space = []; if (m[1] === "tossed two coins") { for (const a of "HT") for (const b of "HT") space.push([a, b]); } else { for (const a of "HT") for (let b = 1; b <= 6; b++) space.push([a, b]); }
        const test = {
            "both heads": ([a, b]) => a === "H" && b === "H", "one head and one tail": ([a, b]) => a !== b,
            "heads and a 6": ([a, b]) => a === "H" && b === 6, "tails and an even number": ([a, b]) => a === "T" && b % 2 === 0,
            "heads and a number less than 3": ([a, b]) => a === "H" && b < 3,
        }[ev];
        const th = H.Q(space.filter(test).length, space.length), mm = /^Experimental (\S+), theoretical (\S+)$/.exec(p.a);
        return !!mm && H.qeq(H.readNum(mm[1]), H.Q(k, T)) && H.qeq(H.readNum(mm[2]), th);
    },
    "7.16.g06": (p, H) => {
        const [, n, kind, k] = /tosses (\d) coins\. .* getting (exactly|at least) (\d) heads? is/.exec(p.q);
        let c = 0, tot = 0; for (let b = 0; b < 2 ** +n; b++) { tot++; let h = 0; for (let i = 0; i < +n; i++) if (b >> i & 1) h++; if (kind === "exactly" ? h === +k : h >= +k) c++; }
        return H.eqNum(p.a, H.Q(c, tot));
    },
    /* ---- 7.17 ---- */
    "7.17.g01": (p, H) => { const [, M, D] = /1 inch represents (\d+) miles\. Two towns are (\S+) inches/.exec(p.q); return isNU(H, p.a, H.qm(H.readNum(M), H.readNum(D)), "miles"); },
    "7.17.g02": (p, H) => { const [, k, L] = /1 cm : (\d+) m\. A room is (\d+) m long/.exec(p.q); return isNU(H, p.a, H.qd(H.readNum(L), H.readNum(k)), "cm"); },
    "7.17.g03": (p, H) => { const [, u, f, len] = /blueprint, (\S+) inch represents (\d+) feet\. A wall is (\S+) inches/.exec(p.q); return isNU(H, p.a, H.qm(H.qd(H.readNum(len), H.readNum(u)), H.readNum(f)), "feet"); },
    "7.17.g04": (p, H) => { const [, s, w, h] = /1 inch : (\d+) feet\. .* rectangle (\d+) inches by (\d+) inches/.exec(p.q).map(Number); return isNU(H, p.a, H.Q(w * s * h * s), "ft²"); },
    "7.17.g05": (p, H) => { const [, s1, L, s2] = /1 inch : (\d+) feet\. A wall is (\d+) inches long on it\. \w+ redraws it at 1 inch : (\d+) feet/.exec(p.q).map(Number); return isNU(H, p.a, H.Q(s1 * L, s2), "inches"); },
    "7.17.g06": (p, H) => {
        const [, k, s] = /1 cm : (\d+) m\. A square garden is (\d+) cm/.exec(p.q).map(Number), A = (s * k) ** 2;
        return only(p, (c) => c.startsWith(A + " m²:")) && /×/.test(p.a);
    },
    /* ---- 7.20 ---- */
    "7.20.g01": (p, H) => { const d = H.readNum(/diameter of (\d+) inches/.exec(p.q)[1]); return isNU(H, p.a, H.qm(pi(H), d), "in"); },
    "7.20.g02": (p, H) => { const [, r, u] = /radius of (\d+) (\w+)\./.exec(p.q), R = H.readNum(r); return isNU(H, p.a, H.qm(pi(H), H.qm(R, R)), u + "²"); },
    "7.20.g03": (p, H) => { const [, d, u] = /diameter of (\d+) (feet|meters)/.exec(p.q), r = H.qd(H.readNum(d), H.Q(2)); return isNU(H, p.a, H.qm(pi(H), H.qm(r, r)), u === "feet" ? "ft²" : "m²"); },
    "7.20.g04": (p, H) => { const C = H.readNum(/circumference of (\S+) meters/.exec(p.q)[1]); return isNU(H, p.a, H.qd(H.qd(C, pi(H)), H.Q(2)), "m"); },
    "7.20.g05": (p, H) => {
        const UN = { centimeters: "cm", inches: "in", feet: "ft", meters: "m" }; let m;
        if ((m = /area of (\d+)π square (\w+)\./.exec(p.q))) { const A = +m[1], r = Math.sqrt(A); return Number.isInteger(r) && p.a === 2 * r + "π " + UN[m[2]]; }
        m = /circumference of (\d+)π (\w+)\./.exec(p.q); const r = H.qd(H.readNum(m[1]), H.Q(2)), A = H.qm(r, r);
        return A.d === 1n && p.a === A.n + "π " + UN[m[2]] + "²";
    },
    "7.20.g06": (p, H) => {
        const [, W, Hh] = /rectangle (\d+) feet wide and (\d+) feet tall/.exec(p.q).map(Number), r = H.Q(W, 2);
        return isNU(H, p.a, H.qa(H.Q(W * Hh), H.qd(H.qm(pi(H), H.qm(r, r)), H.Q(2))), "ft²");
    },
    /* ---- 7.22 ---- */
    "7.22.g01": (p, H) => { const [, l, w, h] = /is (\d+) cm long, (\d+) cm wide, and (\d+) cm tall/.exec(p.q).map(Number); return isNU(H, p.a, H.Q(l * w * h), "cm³"); },
    "7.22.g02": (p, H) => { const [, b, h] = /base of (\d+) inches and a height of (\d+) inches/.exec(p.q).map(Number); return isNU(H, p.a, H.Q(b * h, 2), "in²"); },
    "7.22.g03": (p, H) => { const [, l, w, h] = /is (\d+) in long, (\d+) in wide, and (\d+) in tall/.exec(p.q).map(Number); return isNU(H, p.a, H.Q(l * w * 2 + l * h * 2 + w * h * 2), "in²"); },
    "7.22.g04": (p, H) => { const [, A, B, C, D] = /is (\d+) ft by (\d+) ft\. A closet (\d+) ft by (\d+) ft/.exec(p.q).map(Number); return isNU(H, p.a, H.Q(A * B - C * D), "ft²"); },
    "7.22.g05": (p, H) => {
        const d = [...p.q.matchAll(/(\d+) in long, (\d+) in wide, and (\d+) in tall/g)].map((m) => m.slice(1).map(Number));
        return d.length === 2 && isNU(H, p.a, H.Q(d[0][0] * d[0][1] * d[0][2] + d[1][0] * d[1][1] * d[1][2]), "in³");
    },
    "7.22.g06": (p, H) => { const [, l, w, h] = /is (\d+) in long, (\d+) in wide, and (\d+) in tall/.exec(p.q).map(Number); return isNU(H, p.a, H.Q(l * w + 2 * l * h + 2 * w * h), "in²"); },
};
