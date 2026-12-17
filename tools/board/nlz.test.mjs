// Number line zoom (js/nlzCore.js): every value the panel can show, checked against answers worked by hand, and every
// comparison checked again with BigInt arithmetic.
// Run: node tools/board/nlz.test.mjs
import assert from "node:assert/strict";
import * as P from "../../js/nlzCore.js";
import * as M from "../../js/manipCore.js";

let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAIL", name); throw e; } };
const Q = 10000, L = (id) => P.nzNum(id);
const fresh = (o) => Object.assign(P.nlzDefault(), o || {});
const rows = (V) => P.nlzRows(V).rows.map((r) => (r[0] ? r[0] + " | " : "") + r[1]);
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

t("numbers as text", () => {
    assert.equal(P.qText(37500), "3.75"); assert.equal(P.qText(-27500), "−2.75"); assert.equal(P.qText(0), "0"); assert.equal(P.qText(-10), "−0.001");
    assert.equal(P.qText(1000000), "100"); assert.equal(P.qText(54772), "5.4772"); assert.equal(P.qText(50000), "5");
    assert.equal(P.decText(2999752900, 8), "29.997529"); assert.equal(P.decText(-5, 1), "−0.5");
    assert.equal(P.places(37500), 2); assert.equal(P.places(30000), 0); assert.equal(P.places(1), 4); assert.equal(P.places(-4000), 1);
    assert.equal(P.fracText(-275, 100), "−11/4"); assert.equal(P.fracText(6, 3), "2"); assert.equal(P.mixedText(-11, 4), "−2 3/4");
    assert.equal(P.mixedText(3, 4), "3/4"); assert.equal(P.mixedText(8, 4), "2"); assert.equal(P.mixedText(-1, 2), "−1/2");
});
t("long division: ends or repeats", () => {
    assert.deepEqual(P.longDiv(5, 8), { neg: false, w: 0, pre: "625", rep: "", end: true });
    assert.deepEqual(P.longDiv(1, 3), { neg: false, w: 0, pre: "", rep: "3", rem: 1, end: false });
    assert.deepEqual(P.longDiv(1, 6), { neg: false, w: 0, pre: "1", rep: "6", rem: 4, end: false });   // 10 = 6 + 4, 40 = 36 + 4
    assert.deepEqual(P.longDiv(11, 9), { neg: false, w: 1, pre: "", rep: "2", rem: 2, end: false });
    assert.deepEqual(P.longDiv(1, 7), { neg: false, w: 0, pre: "", rep: "142857", rem: 1, end: false });
    assert.deepEqual(P.longDiv(-11, 4), { neg: true, w: 2, pre: "75", rep: "", end: true });
    assert.equal(P.barText(P.longDiv(1, 6)), "0.16̅"); assert.equal(P.barText(P.longDiv(-11, 4)), "−2.75"); assert.equal(P.barText(P.longDiv(4, 2)), "2");
    assert.equal(P.dotText(P.longDiv(1, 6)), "0.1666…"); assert.equal(P.dotText(P.longDiv(1, 3)), "0.333…"); assert.equal(P.dotText(P.longDiv(11, 9)), "1.222…");
    assert.equal(P.dotText(P.longDiv(1, 7)), "0.142857…");
    // every fraction up to /30: the digits found are the real digits of p/q (BigInt long division to 60 places)
    for (let q = 1; q <= 30; q++) for (let p = -3 * q; p <= 3 * q; p++) {
        const D = P.longDiv(p, q), big = (BigInt(Math.abs(p)) * 10n ** 60n) / BigInt(q), s = big.toString().padStart(61, "0");
        const want = s.slice(-60); let got = D.pre; while (got.length < 60) got += D.rep || "0";
        assert.equal(got.slice(0, 60), want, p + "/" + q); assert.equal(D.w, Math.floor(Math.abs(p) / q));
    }
});
const big = (L, x) => {   // the comparison again, in BigInt (π from 30 digits)
    const X = BigInt(x);
    if (L.kind === "frac") { const d = BigInt(L.p) * 10000n - X * BigInt(L.q); return d > 0n ? 1 : d < 0n ? -1 : 0; }
    const s = L.s, Y = s < 0 ? -X : X;
    let c;
    if (Y <= 0n) c = 1;
    else if (L.kind === "pi") { const PI = 3141592653589793238462643383279n; const d = PI - Y * 10n ** 26n; c = d > 0n ? 1 : -1; }
    else { const d = BigInt(L.n) * 100000000n - Y * Y; c = d > 0n ? 1 : d < 0n ? -1 : 0; }
    return s < 0 ? -c : c;
};
t("comparisons are exact (BigInt check)", () => {
    const nums = [...P.NZ_SETS["8"], ...P.NZ_SETS["7"], ...P.NZ_FIND["8"], ...P.NZ_FIND["7"]];
    for (const N of nums) {
        const c = Math.round(P.numVal(N) * Q);
        for (let x = c - 40; x <= c + 40; x++) assert.equal(P.cmpNum(N, x), big(N, x), P.numName(N) + " vs " + x);
        for (let i = 0; i < 300; i++) { const x = Math.round((rnd() * 2 - 1) * P.NZ_LIM); assert.equal(P.cmpNum(N, x), big(N, x)); }
    }
    assert.equal(P.cmpNum(L("r30"), 54772), 1); assert.equal(P.cmpNum(L("r30"), 54773), -1);   // 5.4772² = 29.99971984, 5.4773² = 30.00081529
    assert.equal(P.cmpNum(L("r16"), 40000), 0); assert.equal(P.cmpNum(L("pi"), 31415), 1); assert.equal(P.cmpNum(L("pi"), 31416), -1);
    assert.equal(P.cmpNum(L("-r5"), -22360), -1); assert.equal(P.cmpNum(L("-r5"), -22361), 1);   // −√5 = −2.23606…
    assert.equal(P.cmpNum(L("f5/8"), 6250), 0);
});
t("brackets: the two ticks it sits between", () => {
    assert.deepEqual(P.bracket(L("r30"), 10000), { lo: 50000, hi: 60000, exact: false });
    assert.deepEqual(P.bracket(L("r30"), 1000), { lo: 54000, hi: 55000, exact: false });
    assert.deepEqual(P.bracket(L("r30"), 100), { lo: 54700, hi: 54800, exact: false });
    assert.deepEqual(P.bracket(L("pi"), 10), { lo: 31410, hi: 31420, exact: false });
    assert.deepEqual(P.bracket(L("-r5"), 1000), { lo: -23000, hi: -22000, exact: false });
    assert.deepEqual(P.bracket(L("-pi"), 100), { lo: -31500, hi: -31400, exact: false });
    assert.deepEqual(P.bracket(L("f5/8"), 10), { lo: 6250, hi: 6260, exact: true });
    assert.deepEqual(P.bracket(L("f-11/4"), 1000), { lo: -28000, hi: -27000, exact: false });
    for (const N of [...P.NZ_SETS["8"], ...P.NZ_SETS["7"], ...P.NZ_FIND["8"], ...P.NZ_FIND["7"]]) for (const S of [10000, 1000, 100, 10, 1]) {
        const B = P.bracket(N, S);
        assert.equal(Math.abs(B.lo % S), 0); assert.ok(big(N, B.lo) >= 0 && big(N, B.hi) < 0, P.numName(N) + " " + S); assert.equal(B.exact, big(N, B.lo) === 0);
    }
});
t("the squeeze, line by line", () => {
    assert.equal(P.squeezeLine(L("r30"), 10000), "5 < √30 < 6, because 5² = 25 < 30 < 36 = 6²");
    assert.equal(P.squeezeLine(L("r30"), 1000), "5.4 < √30 < 5.5, because 5.4² = 29.16 < 30 < 30.25 = 5.5²");
    assert.equal(P.squeezeLine(L("r30"), 10), "5.477 < √30 < 5.478, because 5.477² = 29.997529 < 30 < 30.008484 = 5.478²");
    assert.equal(P.squeezeLine(L("r30"), 1), "5.4772 < √30 < 5.4773, because 5.4772² = 29.99971984 < 30 < 30.00081529 = 5.4773²");
    assert.equal(P.squeezeLine(L("-r5"), 1000), "−2.3 < −√5 < −2.2, because 2.2² = 4.84 < 5 < 5.29 = 2.3²");
    assert.equal(P.squeezeLine(L("r2"), 100), "1.41 < √2 < 1.42, because 1.41² = 1.9881 < 2 < 2.0164 = 1.42²");
    assert.equal(P.squeezeLine(L("pi"), 100), "3.14 < π < 3.15");
    assert.equal(P.squeezeLine(L("-pi"), 1000), "−3.2 < −π < −3.1");
    assert.equal(P.squeezeLine(L("f5/8"), 100), "0.62 < 5/8 < 0.63");
    assert.equal(P.squeezeLine(L("f5/8"), 10), "5/8 = 0.625 exactly: it lands on a tick");
    assert.equal(P.squeezeLine(L("f1/3"), 1), "0.3333 < 1/3 < 0.3334");
    assert.equal(P.squeezeLine(L("f-11/4"), 10000), "−3 < −2 3/4 < −2");
    // every "because" is true: the squares written are the real squares, and they sit either side of n
    for (const N of P.NZ_FIND["8"].filter((x) => x.kind === "root")) for (const S of [10000, 1000, 100, 10, 1]) {
        const m = P.squeezeLine(N, S).match(/because (\S+)² = (\S+) < (\d+) < (\S+) = (\S+)²$/); assert.ok(m, P.numName(N));
        const a = Number(m[1]) * Q, b = Number(m[5]) * Q;
        assert.equal(m[2], P.decText(Math.round(a) ** 2, 8)); assert.equal(m[4], P.decText(Math.round(b) ** 2, 8));
        assert.ok(Math.round(a) ** 2 < N.n * Q * Q && Math.round(b) ** 2 > N.n * Q * Q); assert.equal(Math.round(b - a), S);
    }
});
t("a repeating decimal as a fraction (8.1b)", () => {
    assert.deepEqual(P.repSteps(L("f11/9r")).rows, ["x = 1.2̅", "10x = 12.2̅", "10x − x = 12.2̅ − 1.2̅ = 11", "9x = 11", "x = 11/9"]);
    assert.deepEqual(P.repSteps({ kind: "frac", p: 1, q: 6 }).rows, ["x = 0.16̅", "10x = 1.6̅", "100x = 16.6̅", "100x − 10x = 16.6̅ − 1.6̅ = 15", "90x = 15", "x = 15/90 = 1/6"]);
    assert.deepEqual(P.repSteps({ kind: "frac", p: 1, q: 3 }).rows, ["x = 0.3\u0305", "10x = 3.3\u0305", "10x − x = 3.3\u0305 − 0.3\u0305 = 3", "9x = 3", "x = 3/9 = 1/3"]);
    assert.equal(P.repSteps({ kind: "frac", p: 5, q: 8 }), null);   // it ends: nothing to undo
    for (let q = 2; q <= 40; q++) for (let p = 1; p < 4 * q; p++) {   // the method always gives back the fraction it came from
        const R = P.repSteps({ kind: "frac", p, q }); if (!R) continue;
        const [a, b] = P.reduce(p, q); assert.deepEqual([R.p, R.q], [a, b], p + "/" + q);
    }
});
t("the view: snap, zoom ×10, pan, home", () => {
    const V = fresh();
    assert.deepEqual(P.view(V), { A: 0, B: 100000, U: 10000, m: 1000 });   // 0 to 10, small ticks every 0.1
    assert.equal(P.snapTap(V, 37512), 38000); assert.equal(P.snapTap(V, 37499), 37000); assert.equal(P.snapTap(V, -5000), 0); assert.equal(P.snapTap(V, 123456), 100000);
    P.nzTap(V, 37000); assert.ok(P.nzZoom(V, 1)); assert.deepEqual([V.z, V.k], [2, 32]); assert.deepEqual(P.view(V), { A: 32000, B: 42000, U: 1000, m: 100 });   // 3.2 to 4.2, 3.7 in the middle
    assert.ok(P.nzZoom(V, -1)); assert.deepEqual([V.z, V.k], [1, -1]);   // −1 to 9: the old view is inside
    assert.ok(P.nzZoom(V, -1)); assert.deepEqual([V.z, V.k], [0, -5]);   // tens: −50 to 50 (the middle, 4, is 0 tens to the nearest ten)
    assert.equal(P.nzZoom(V, -1), false);
    V.z = 4; V.k = 0; assert.equal(P.nzZoom(V, 1), false);
    const W = fresh({ lm: "r30" }); assert.ok(P.nzZoom(W, 1)); assert.deepEqual(P.view(W), { A: 50000, B: 60000, U: 1000, m: 100 });   // around √30: 5 to 6
    P.nzZoom(W, 1); assert.deepEqual([P.view(W).A, P.view(W).B], [54300, 55300]);   // around 5.4772: 5.43 to 5.53
    const E = fresh({ z: 0, k: 0 }); assert.equal(P.nzPan(E, 1), false); assert.ok(P.nzPan(E, -1)); assert.equal(E.k, -5); assert.ok(P.nzPan(E, -1)); assert.equal(E.k, -10); assert.equal(P.nzPan(E, -1), false);
    const H = fresh({ z: 3, k: 7 }); assert.ok(P.nzHome(H)); assert.deepEqual([H.z, H.k], [1, 0]); assert.equal(P.nzHome(H), false);
    const S = fresh(); assert.ok(P.nzSetLand(S, "7", rnd)); assert.deepEqual([S.z, S.k], [1, -5]);   // 7th opens on −5 to 5
    // a long random walk never leaves −100..100, and a zoom in always keeps its focus in view
    const R = fresh();
    for (let i = 0; i < 4000; i++) {
        const r = rnd();
        if (r < 0.3) { const f = P.focusOf(R), ok = P.nzZoom(R, 1); if (ok) { const w = P.view(R); assert.ok(f >= w.A && f <= w.B); } }
        else if (r < 0.55) P.nzZoom(R, -1);
        else if (r < 0.8) P.nzPan(R, rnd() < 0.5 ? -1 : 1);
        else { const w = P.view(R); P.nzTap(R, P.snapTap(R, w.A + rnd() * (w.B - w.A))); if (R.pins.length > 6) P.nzClear(R); }
        const w = P.view(R), [k0, k1] = P.kRange(R.z);
        assert.ok(R.k >= k0 && R.k <= k1 && w.A >= -P.NZ_LIM && w.B <= P.NZ_LIM && w.B - w.A === 10 * w.U);
        assert.deepEqual(P.cleanNlz(JSON.parse(JSON.stringify(R))), R);
    }
});
t("taps drop lettered pins; two picks at most", () => {
    const V = fresh();
    P.nzTap(V, 37000); assert.deepEqual(V.pins, [{ id: "A", v: 37000 }]); assert.deepEqual(V.sel, ["A"]); assert.equal(V.last, 37000);
    P.nzTap(V, -12000); P.nzTap(V, 5000); assert.deepEqual(V.sel, ["B", "C"]);   // the oldest pick drops off
    P.nzTap(V, 37000); assert.deepEqual(V.sel, ["C", "A"]);
    P.nzTap(V, 37000); assert.deepEqual(V.sel, ["C"]);   // tap a picked pin to unpick it
    for (const v of [1000, 2000, 3000, 4000, 6000]) P.nzTap(V, v);
    assert.equal(V.pins.length, 8); assert.equal(P.nzTap(V, 7000), "full"); assert.equal(V.pins.length, 8);
    P.nzRemove(V); assert.equal(V.pins.length, 6); assert.deepEqual(V.sel, []);
    P.nzTap(V, 9000); assert.equal(V.pins.at(-1).id, "G");   // the first free letter (G and H were the picked pins removed)
    assert.ok(P.nzTapLand(V, "r30")); assert.equal(V.lm, "r30"); P.nzTap(V, 9000); assert.equal(V.lm, null);
    assert.equal(P.nzTapLand(V, "f5/8"), false);   // not an 8th landmark
    P.nzClear(V); assert.deepEqual([V.pins, V.sel, V.last], [[], [], null]);
});
t("one pin: fraction, between, from 0, squared, nearest landmark", () => {
    const V = fresh(); P.nzTap(V, 37500);
    assert.equal(P.nlzRows(V).big, "A = 3.75");
    assert.deepEqual(rows(V), ["As a fraction | 3.75 = 375/100 = 15/4 = 3 3/4", "Between | 3 and 4", "From 0 | |3.75| = 3.75", "Squared | 3.75² = 14.0625", "Landmark | √16 (= 4), 0.25 away"]);
    assert.deepEqual(P.showKeys(V), ["btw", "frac", "o"]);
    const r = P.nlzRows(V).rich; assert.equal(r[0].extra[0][0], "From 3 to 4 split into 4 equal parts: 3 of them");
    assert.equal(r[2].extra[0][0], "Its opposite −3.75 is the same distance on the other side: 3.75 + (−3.75) = 0");
    const S = fresh({ set: "7", k: -5 }); P.nzTap(S, -27500);
    assert.deepEqual(rows(S), ["As a fraction | −2.75 = −275/100 = −11/4 = −2 3/4", "Between | −3 and −2", "From 0 | |−2.75| = 2.75", "Squared | (−2.75)² = 7.5625", "Landmark | −2 3/4: this is it"]);
    assert.equal(P.nlzRows(S).rich[0].extra[0][0], "From −2 to −3 split into 4 equal parts: 3 of them");
    const W = fresh(); P.nzTap(W, 30000); assert.deepEqual(P.showKeys(W), ["o"]);
    assert.equal(rows(W)[0], "As a fraction | 3 = 3/1 (a whole number is a fraction too)"); assert.equal(rows(W)[1], "Between | it is the whole number 3");
    const Z = fresh(); P.nzTap(Z, 0); assert.deepEqual(P.showKeys(Z), []); assert.equal(rows(Z)[2], "From 0 | 0 is its own opposite");
    const O = fresh({ set: "off" }); P.nzTap(O, 3000); assert.equal(rows(O).length, 4);   // no landmarks: no nearest one
    const N = fresh(); P.nzTap(N, 3000); assert.equal(rows(N)[4], "Landmark | 1.2̅ (≈ 1.2222), about 0.9222 away");   // 11/9 − 0.3 = 0.92…
    const F = fresh({ z: 4, k: 1410 }); P.nzTap(F, 14142); assert.deepEqual(P.showKeys(F), ["btw", "o"]);   // 7071/5000: too many parts to draw
    assert.equal(rows(F)[4], "Landmark | √2 (≈ 1.4142), less than 0.0001 away");   // √2 = 1.41421356…
});
t("two pins: which is greater, and the distance as |B − A| (7.4d)", () => {
    const V = fresh({ z: 1, k: -5 }); P.nzTap(V, -12000); P.nzTap(V, 37000);
    assert.equal(P.nlzRows(V).big, "A = −1.2 to B = 3.7");
    assert.deepEqual(rows(V), ["Greater | 3.7 > −1.2: B is farther right", "Distance | 4.9"]);
    const d = P.nlzRows(V).rich[1]; assert.equal(d.parts[0][0], "|3.7 − (−1.2)| = |4.9| = 4.9"); assert.equal(d.extra[0][0], "The same either way: |−1.2 − 3.7| = |−4.9| = 4.9");
    const W = fresh(); P.nzTap(W, 50000); P.nzTap(W, 12500); assert.deepEqual(rows(W), ["Greater | 5 > 1.25: A is farther right", "Distance | 3.75"]);
    assert.equal(P.nlzRows(W).rich[1].parts[0][0], "|1.25 − 5| = |−3.75| = 3.75");
    // the distance is always the absolute value of the difference, in exact decimals
    for (let i = 0; i < 500; i++) {
        const a = Math.round((rnd() * 2 - 1) * 1e6), b = Math.round((rnd() * 2 - 1) * 1e6); if (a === b) continue;
        const X = fresh({ pins: [{ id: "A", v: a }, { id: "B", v: b }], sel: ["A", "B"] });
        assert.equal(P.nlzRows(X).rows[1][1], P.qText(Math.abs(b - a)));
    }
});
t("a landmark: rational or not, and the squeeze down to the small ticks", () => {
    const V = fresh({ lm: "r30" });
    assert.equal(P.nlzRows(V).big, "√30 ≈ 5.4772");
    assert.deepEqual(rows(V), ["Rational? | No: 30 is not a perfect square, so √30 is irrational. Its decimal never ends or repeats.",
        "Whole numbers | 5 < √30 < 6, because 5² = 25 < 30 < 36 = 6²", "Tenths | 5.4 < √30 < 5.5, because 5.4² = 29.16 < 30 < 30.25 = 5.5²", "Zoom in ×10 to squeeze it between hundredths."]);
    P.nzZoom(V, 1); P.nzZoom(V, 1); P.nzZoom(V, 1);   // ten-thousandths in view: every line, no more zooming
    assert.deepEqual(rows(V).slice(1).map((r) => r.split(" | ")[0]), ["Whole numbers", "Tenths", "Hundredths", "Thousandths", "Ten-thousandths"]);
    assert.equal(P.nlzRows(V).rows.length, 6);
    assert.deepEqual(rows(fresh({ lm: "r16" })), ["Rational? | Yes: 16 is a perfect square, 4² = 16, so √16 = 4 exactly."]); assert.equal(P.nlzRows(fresh({ lm: "r16" })).big, "√16 = 4");
    assert.equal(rows(fresh({ lm: "-r5" }))[0], "Rational? | No: 5 is not a perfect square, so √5 and its opposite −√5 are irrational. Its decimal never ends or repeats.");
    assert.equal(rows(fresh({ lm: "-r5" }))[1], "Whole numbers | −3 < −√5 < −2, because 2² = 4 < 5 < 9 = 3²");
    assert.deepEqual(rows(fresh({ lm: "pi", z: 2, k: 26 })), ["Rational? | No: π is irrational. Its decimal 3.14159265… never ends or repeats.", "Circles | π is the distance around any circle divided by the distance across it.",
        "Whole numbers | 3 < π < 4", "Tenths | 3.1 < π < 3.2", "Hundredths | 3.14 < π < 3.15", "Zoom in ×10 to squeeze it between thousandths."]);
    const R = fresh({ lm: "f11/9r" }); assert.equal(P.nlzRows(R).big, "1.2̅ = 11/9");
    assert.equal(rows(R)[0], "As a fraction | x = 1.2̅; 10x = 12.2̅; 10x − x = 12.2̅ − 1.2̅ = 11; 9x = 11; x = 11/9");
    const S = fresh({ set: "7", k: -5, z: 3, lm: "f5/8" }); S.k = 60;
    assert.equal(P.nlzRows(S).big, "5/8 = 0.625");
    assert.deepEqual(rows(S), ["Long division | 5 ÷ 8 = 0.625: the division ends, so the decimal ends.", "Whole numbers | 0 < 5/8 < 1", "Tenths | 0.6 < 5/8 < 0.7",
        "Hundredths | 0.62 < 5/8 < 0.63", "Thousandths | 5/8 = 0.625 exactly: it lands on a tick"]);
    assert.equal(rows(fresh({ set: "7", lm: "f1/3" }))[0], "Long division | 1 ÷ 3 = 0.333…: the remainder 1 keeps coming back, so the 3 repeats forever: 0.3̅.");
    assert.equal(rows(fresh({ set: "7", lm: "f1/6" }))[0], "Long division | 1 ÷ 6 = 0.1666…: the remainder 4 keeps coming back, so the 6 repeats forever: 0.16̅.");
    assert.equal(P.nlzRows(fresh({ set: "7", lm: "f1/3" })).big, "1/3 = 0.3̅");
    const H = fresh({ set: "7", lm: "f-3/2" });
    assert.deepEqual(rows(H), ["Long division | 3 ÷ 2 = 1.5: the division ends, so the decimal ends. So −1 1/2 = −1.5.", "Opposite | −1 1/2 and 1 1/2 are opposites: (−1 1/2) + 1 1/2 = 0",
        "Whole numbers | −2 < −1 1/2 < −1", "Tenths | −1 1/2 = −1.5 exactly: it lands on a tick"]);
    assert.equal(P.nlzRows(fresh({ set: "7", lm: "f-11/4" })).big, "−2 3/4 = −2.75");
});
t("Find it: within one small tick counts, counted once", () => {
    seed = 11; const V = fresh(); assert.ok(P.nzMode(V, "find", rnd)); assert.ok(V.t); assert.deepEqual(P.nzPicked(V), []);
    V.t = "r30"; V.z = 1; V.k = 0; V.a = null; V.got = false;
    assert.equal(P.nlzRows(V).big, "Tap √30"); assert.deepEqual(rows(V), ["Tap the line where √30 is. Within one small tick (0.1) counts."]);
    P.nzTap(V, 53000); assert.equal(P.findHit(V), false); assert.equal(V.hit, 0); assert.equal(V.tries, 1);
    assert.deepEqual(rows(V), ["You tapped | 5.3", "The number | √30 ≈ 5.4772", "Off by | about 0.1772", "Hint | 5 < √30 < 6, because 5² = 25 < 30 < 36 = 6²."]);
    P.nzTap(V, 56000); assert.equal(P.findHit(V), false);   // 5.6 − 5.4772 = 0.1228
    P.nzTap(V, 54000); assert.equal(P.findHit(V), true); assert.equal(V.hit, 1);   // 0.0772 ≤ 0.1
    assert.equal(P.nlzRows(V).big, "Found it: √30"); assert.equal(P.nlzRows(V).tone, "green"); assert.equal(rows(V)[2], "Off by | about 0.0772: within one small tick (0.1)");
    P.nzTap(V, 55000); assert.equal(V.hit, 1); assert.equal(V.tries, 4);   // the same number found again is not counted again
    P.nzTap(V, -55000); assert.equal(rows(V)[3], "Hint | Check the sign: √30 is right of 0 (positive).");
    const S = fresh({ m: "find", set: "7", t: "f-11/4d", z: 1, k: -5 });
    P.nzTap(S, -26000); assert.equal(rows(S)[2], "Off by | 0.15"); assert.equal(rows(S)[1], "The number | −2.75");
    P.nzTap(S, -26500); assert.equal(P.findHit(S), true);   // exactly one small tick away counts
    S.z = 2; S.k = -32; S.a = -27300; assert.equal(P.findHit(S), false); S.a = -27400; assert.equal(P.findHit(S), true);
    const T = fresh({ m: "find", set: "7", t: "f1/3", z: 1, k: -5 }); P.nzTap(T, 4000); assert.equal(rows(T)[1], "The number | 1/3 = 0.333…"); assert.equal(rows(T)[2], "Off by | about 0.0667: within one small tick (0.1)");
    // Next: never the same number twice in a row, and always in view
    seed = 3; const X = fresh({ m: "find" }); P.nzNext(X, rnd);
    for (let i = 0; i < 400; i++) {
        const was = X.t; if (rnd() < 0.3) P.nzZoom(X, rnd() < 0.5 ? 1 : -1); P.nzNext(X, rnd); assert.notEqual(X.t, was);
        const w = P.view(X), v = Math.round(P.numVal(P.nzNum(X.t)) * Q); assert.ok(v > w.A && v < w.B, X.t + " in " + w.A + ".." + w.B);
    }
    // a guess on the right tick always counts (the tap snaps to the small tick nearest the number)
    for (const N of [...P.NZ_FIND["8"], ...P.NZ_FIND["7"]]) for (let z = 0; z < 5; z++) {
        const Y = fresh({ m: "find", set: N.kind === "frac" ? "7" : "8", t: N.id, z });
        const w = P.view(Y); Y.k = Math.max(P.kRange(z)[0], Math.min(P.kRange(z)[1], Math.round(P.numVal(N) * Q / w.U) - 5));
        Y.a = P.snapTap(Y, P.numVal(N) * Q); assert.ok(P.findHit(Y), P.numName(N) + " at zoom " + z);
    }
});
t("clean: junk in, a good state out, and cleaning twice changes nothing", () => {
    assert.deepEqual(P.cleanNlz(null), P.nlzDefault()); assert.deepEqual(P.cleanNlz("x"), P.nlzDefault());
    const c = P.cleanNlz({ m: "zz", set: "9", z: 9, k: 99999, pins: [{ id: "A", v: 1.5 }, { id: "A", v: 2 }, { id: "Q", v: 3 }, { id: "B", v: 2 }, { id: "C", v: 2 }, { id: "D", v: 3e9 }, null],
        sel: ["B", "B", "Z"], last: "x", lm: "f5/8", sh: "frac", t: "r30", a: 5, hit: -3, tries: 1e9 });
    assert.deepEqual(c, { m: "map", set: "8", z: 4, k: 99990, pins: [{ id: "A", v: 2 }], sel: [], last: null, lm: null, sh: null, t: null, a: null, got: false, hit: 0, tries: 9999 });
    assert.equal(P.cleanNlz({ sel: ["A", "B", "C"], pins: [{ id: "A", v: 1 }, { id: "B", v: 2 }, { id: "C", v: 3 }] }).sel.join(), "B,C");
    assert.equal(P.cleanNlz({ m: "find", t: "r30", lm: "r30", a: 54000, got: true }).lm, null);
    assert.equal(P.cleanNlz({ set: "off", lm: "r30" }).lm, null);
    assert.equal(P.cleanNlz({ pins: [{ id: "A", v: 0 }], sel: ["A"], sh: "o" }).sh, null);   // 0 has no opposite to draw
    for (let i = 0; i < 600; i++) {
        const junk = { m: rnd() < 0.5 ? "find" : "map", set: ["7", "8", "off", "x"][Math.floor(rnd() * 4)], z: Math.floor(rnd() * 7) - 1, k: Math.round((rnd() - 0.5) * 3e5),
            pins: Array.from({ length: Math.floor(rnd() * 12) }, () => ({ id: "ABCDEFGHIJ"[Math.floor(rnd() * 10)], v: Math.round((rnd() - 0.5) * 2.4e6) })),
            sel: ["A", "B", "C", "D"].filter(() => rnd() < 0.5), last: rnd() < 0.5 ? Math.round((rnd() - 0.5) * 2e6) : null,
            lm: ["r30", "pi", "f5/8", "zz"][Math.floor(rnd() * 4)], sh: ["btw", "frac", "o", "dist", "x"][Math.floor(rnd() * 5)],
            t: ["r30", "f-11/4d", "pi", "q"][Math.floor(rnd() * 4)], a: Math.round((rnd() - 0.5) * 2e6), got: rnd() < 0.5, hit: Math.floor(rnd() * 20), tries: Math.floor(rnd() * 40) };
        const once = P.cleanNlz(junk); assert.deepEqual(P.cleanNlz(JSON.parse(JSON.stringify(once))), once);
        assert.ok(once.sh === null || P.showKeys(once).includes(once.sh));
        P.nlzRows(once); P.nlzChip(once);   // never throws
    }
});
t("the header chip", () => {
    assert.equal(P.nlzChip(P.nlzDefault()), "Number line zoom");
    const V = fresh(); P.nzTap(V, 37500); assert.equal(P.nlzChip(V), "A = 3.75");
    P.nzTap(V, -12000); assert.equal(P.nlzChip(V), "A to B: 4.95");
    P.nzUnpick(V); assert.equal(P.nlzChip(V), "2 pins");
    assert.equal(P.nlzChip(fresh({ lm: "r30" })), "√30 ≈ 5.4772"); assert.equal(P.nlzChip(fresh({ lm: "f11/9r" })), "1.222… ≈ 1.2222");
    assert.equal(P.nlzChip(fresh({ m: "find", t: "r30", tries: 3, hit: 2 })), "Find √30 · found 2");
});
t("registered as a Math tools panel", () => {
    assert.ok(M.MT_KEYS.includes("nlz"));
    const T = {}; assert.deepEqual(M.mtOf(T, "nlz"), P.nlzDefault()); assert.equal(M.mtChip("nlz", T).v, "Number line zoom");
    assert.deepEqual(M.cleanMt({ nlz: { pins: [{ id: "A", v: 37500 }], sel: ["A"], junk: 1 } }).nlz.pins, [{ id: "A", v: 37500 }]);
});
/* ---------- Phase 3: from the plane (Dec 16) ---------- */
const AB34 = { pins: [{ id: "A", x: 0 }, { id: "B", x: 3 }], sel: ["A", "B"], root: { n: 34, t: "AB", w: "A (0, 0) to B (3, 5): √(3² + 5²) = √34" }, same: [] };
t("from the plane: the pins, the picks and the distance, squeezed at once", () => {
    const V = P.nlzDefault(); V.hit = 2; V.tries = 5;
    P.nzFromPlane(V, AB34, 1765900000000);
    assert.deepEqual(V.pins, [{ id: "A", v: 0 }, { id: "B", v: 30000 }]); assert.deepEqual(V.sel, ["A", "B"]); assert.equal(V.last, 30000);
    assert.deepEqual(V.cx, { n: 34, t: "AB", w: AB34.root.w }); assert.equal(V.lm, "c34"); assert.equal(V.pl, true); assert.equal(V.hz, 1765900000000);
    assert.equal(V.z, 1); assert.equal(V.k, -2);   // 0, 3 and √34 ≈ 5.83 fit in one view: −2 to 8, around their middle
    assert.equal(V.hit, 2); assert.equal(V.tries, 5); assert.equal(V.set, "8");   // the count and the landmarks stay
    assert.equal(P.landLabel(V, P.nzLand(V)), "AB = √34");
    const R = P.nlzRows(V);
    assert.equal(R.big, "√34 ≈ 5.831");   // √34 = 5.83095…
    assert.deepEqual(rows(V), ["From the plane | A (0, 0) to B (3, 5): √(3² + 5²) = √34",
        "Rational? | No: 34 is not a perfect square, so √34 is irrational. Its decimal never ends or repeats.",
        "Whole numbers | 5 < √34 < 6, because 5² = 25 < 34 < 36 = 6²",
        "Tenths | 5.8 < √34 < 5.9, because 5.8² = 33.64 < 34 < 34.81 = 5.9²",
        "Zoom in ×10 to squeeze it between hundredths."]);
    P.nzZoom(V, 1);   // around √34: 5.83 to the hundredths, 5.83² = 33.9889 < 34 < 34.1056 = 5.84²
    assert.equal(rows(V)[4], "Hundredths | 5.83 < √34 < 5.84, because 5.83² = 33.9889 < 34 < 34.1056 = 5.84²");
    assert.equal(P.nlzChip(V), "√34 ≈ 5.831");
    P.nzTapLand(V, "c34");   // put it away: the two pins' facts, the distance between their x's is the run
    assert.equal(P.nlzRows(V).big, "A = 0 to B = 3"); assert.ok(rows(V).includes("Distance | 3"));
    assert.equal(P.nearestLand(V, 60000).text, "√34 (≈ 5.831), about 0.169 away");   // 6 − 5.83095… = 0.16905…
});
t("from the plane: the set's own root, perfect squares, no set, no root", () => {
    const V = P.nlzDefault(); P.nzFromPlane(V, { pins: [{ id: "A", x: 0 }, { id: "B", x: 5 }], sel: ["A", "B"], root: { n: 30, t: "AB", w: "w" } }, 5);
    assert.equal(V.lm, "r30"); assert.equal(P.landsOf(V).length, P.nzLands("8").length);   // the 8th set has √30: no second √30
    assert.equal(P.landLabel(V, P.nzLand(V)), "AB = √30"); assert.equal(rows(V)[0], "From the plane | w");
    P.nzSetLand(V, "7"); assert.equal(V.lm, null); assert.equal(P.landsOf(V).at(-1).id, "c30"); assert.equal(P.landLabel(V, P.landsOf(V).at(-1)), "AB = √30");
    P.nzSetLand(V, "off"); assert.deepEqual(P.landsOf(V).map((L) => L.id), ["c30"]);   // the distance stays with the landmarks off
    const sq = P.nlzDefault(); P.nzFromPlane(sq, { pins: [{ id: "A", x: 0 }, { id: "B", x: 3 }], sel: ["A", "B"], root: { n: 25, t: "AB", w: "A (0, 0) to B (3, 4): √(3² + 4²) = √25 = 5" } }, 5);
    assert.equal(P.nlzRows(sq).big, "√25 = 5"); assert.equal(rows(sq)[1], "Rational? | Yes: 25 is a perfect square, 5² = 25, so √25 = 5 exactly."); assert.equal(rows(sq).length, 2);
    const none = P.nlzDefault(); P.nzFromPlane(none, { pins: [{ id: "A", x: 0.5 }, { id: "B", x: 2 }], sel: ["A", "B"], root: null }, 5);
    assert.equal(none.lm, null); assert.equal("cx" in none, false); assert.equal(P.nlzRows(none).big, "A = 0.5 to B = 2"); assert.equal(none.k, -4);   // 0.5 to 2: middle 1.25 → −3.75 → −4
    const empty = P.nlzDefault(); empty.m = "find"; empty.t = "r30"; P.nzFromPlane(empty, null, 9);
    assert.equal(empty.m, "map"); assert.equal(empty.t, null); assert.deepEqual(empty.pins, []); assert.equal(empty.k, -5); assert.equal(empty.pl, true);
});
t("from the plane: letters to L, 8 pins, spread-out views", () => {
    const V = P.nlzDefault(); P.nzFromPlane(V, { pins: "IJKLABCDEF".split("").map((id, i) => ({ id, x: i - 4 })), sel: ["L", "J"] }, 5);
    assert.equal(V.pins.length, 8); assert.equal(V.pins.map((q) => q.id).join(""), "IJKLABCD"); assert.deepEqual(V.sel, ["L", "J"]);
    assert.equal(V.k, -7);   // the picks L at −1 and J at −3: middle −2, so the view runs −7 to 3
    const far = P.nlzDefault(); P.nzFromPlane(far, { pins: [{ id: "A", x: -9 }, { id: "B", x: 9 }], sel: ["A", "B"] }, 5);
    assert.equal(far.k, 4);   // −9 to 9 is wider than a view: around the last pick, B at 9
    assert.equal(P.nzTap(V, 50000), "full");   // still 8 pins at most
    const c = P.cleanNlz(JSON.parse(JSON.stringify(V))); assert.deepEqual(c.pins, V.pins);
});
t("from the plane: what is saved, made safe", () => {
    const V = P.nlzDefault(); P.nzFromPlane(V, AB34, 1765900000000);
    const once = P.cleanNlz(JSON.parse(JSON.stringify(V))); assert.deepEqual(once, V);
    assert.equal("cx" in P.nlzDefault(), false); assert.equal("pl" in P.cleanNlz({}), false); assert.equal("hz" in P.cleanNlz({}), false);
    assert.equal(P.cleanNlz({ lm: "c34" }).lm, null);   // a carried landmark needs its cx
    assert.equal(P.cleanNlz({ cx: { n: 34 }, lm: "c34" }).lm, "c34");
    const bad = P.cleanNlz({ cx: { n: 34, t: "ZZ", w: "x".repeat(400) }, pl: "yes", hz: -1 });
    assert.deepEqual(bad.cx, { n: 34, t: "", w: "x".repeat(160) }); assert.equal("pl" in bad, false); assert.equal("hz" in bad, false);
    [0, 10001, 2.5, "34", null].forEach((n) => assert.equal("cx" in P.cleanNlz({ cx: { n } }), false, String(n)));
    P.nzClear(V); assert.equal("cx" in V, false); assert.equal(V.lm, null); assert.equal(V.pl, true);   // Clear takes the distance too; Back to the plane stays
});
console.log("number line zoom: " + n + " checks passed");
