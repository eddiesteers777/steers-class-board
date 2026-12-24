// The 3D solids panel's model (js/solidCore.js): slicing each solid and naming the slice, nets and surface area, filling
// and volume, cleaning saved state, and the student copy's "Predict, then check". Areas and volumes are measured here
// from the drawn faces themselves, not read back from the formulas.
// Run: node tools/board/solids.test.mjs
import assert from "node:assert/strict";
import * as C from "../../js/solidCore.js";
import * as G from "../../js/guessCore.js";
import * as M from "../../js/manipCore.js";
import { toolStart } from "../../js/pushCore.js";
import { camera } from "../../js/solidDraw.js";

let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAIL", name); throw e; } };
const at = (sh, cut, tt = 50) => { const S = C.solDefault(); C.solShape(S, sh); return Object.assign(S, { cut, t: tt }); };
const view = (sh, v, z) => { const S = C.solDefault(); C.solShape(S, sh); C.solView(S, v); if (z) S.z = z; return S; };
const nm = (sh, cut, tt) => C.solName(C.solSection(at(sh, cut, tt)).pts, sh).name;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const areaOf = (p) => { let s = [0, 0, 0]; for (let i = 1; i < p.length - 1; i++) { const c = cross(sub(p[i], p[0]), sub(p[i + 1], p[0])); s = s.map((x, j) => x + c[j]); } return Math.hypot(...s) / 2; };
const volOf = (F) => F.reduce((s, f) => { let v = 0; for (let i = 1; i < f.p.length - 1; i++) v += dot(f.p[0], cross(f.p[i], f.p[i + 1])); return s + v / 6; }, 0);
const sum = (F) => F.reduce((s, f) => s + areaOf(f.p), 0), close = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), m + ": " + a + " and " + b);
/* every size a teacher can set, a few hundred of them */
const some = (sh, k = 60) => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, z = C.SL_SHAPES[sh].z; return [z.map((q) => q[4]), z.map((q) => q[2]), z.map((q) => q[3]), ...Array.from({ length: k }, () => z.map((q) => q[2] + Math.floor(r() * (q[3] - q[2] + 1))))]; };
const curved = { cyl: 1, cone: 1, sph: 1 };

t("cube slices", () => {
    for (const tt of [5, 50, 95]) { assert.equal(nm("cube", "base", tt), "square"); assert.equal(nm("cube", "side", tt), "square"); }
    assert.equal(nm("cube", "tilt", 50), "rectangle");
    assert.equal(nm("cube", "corner", 10), "equilateral triangle");
    assert.equal(nm("cube", "corner", 50), "regular hexagon");
});
t("prism, pyramid slices", () => {
    assert.equal(nm("box", "base", 50), "rectangle"); assert.equal(nm("box", "corner", 50), "hexagon"); assert.match(nm("box", "corner", 8), /triangle$/);
    assert.match(nm("tri", "base", 50), /^right triangle$/); assert.equal(nm("tri", "side", 40), "rectangle");
    assert.equal(nm("pyr", "base", 50), "square");
    assert.match(nm("pyr", "side", 50), /triangle$/);
    assert.equal(nm("pyr", "side", 20), "trapezoid");
});
t("round solids", () => {
    assert.equal(nm("cyl", "base", 50), "circle");
    assert.match(nm("cyl", "side", 30), /rectangle$/);
    assert.equal(nm("cyl", "tilt", 50), "ellipse");
    assert.equal(nm("cone", "base", 50), "circle");
    assert.match(nm("cone", "side", 50), /triangle$/);
    assert.equal(C.solName(C.solSection(at("cone", "side", 20)).pts, "cone").kind, "curved");
    for (const cut of ["base", "tilt"]) for (const tt of [5, 50, 95]) assert.equal(nm("sph", cut, tt), "circle");
});
t("cuts per shape", () => {
    assert.deepEqual(C.slCuts("sph"), ["base", "tilt"]);
    assert.ok(!C.slCuts("cyl").includes("corner") && C.slCuts("cube").includes("corner"));
    assert.equal(C.slCutName("sph", "base"), "Straight across");
    assert.equal(C.slCutName("cube", "base"), "Parallel to the base");
});
t("a slice's two pieces make the whole solid, at every place", () => {
    for (const sh of C.SL_KEYS) for (const cut of C.slCuts(sh)) for (const tt of [0, 13, 50, 77, 100]) {
        const S = at(sh, cut, tt), sec = C.solSection(S), P = sec.P, { lo, hi } = C.solSplit(C.solSolid(S), P.n, P.d), cap = { p: sec.p3 }, back = { p: sec.p3.slice().reverse() }, V = volOf(C.solSolid(S).faces);
        assert.ok(dot(cross(sub(cap.p[1], cap.p[0]), sub(cap.p[2], cap.p[0])), P.n) > -1e-9, "the cap faces along the cut");
        close(volOf(lo.faces.concat(cap)) + volOf(hi.faces.concat(back)), V, 1e-6, sh + " " + cut + " " + tt); close(areaOf(cap.p), C.solArea(sec.pts), 1e-9, "flat slice is true size");
        assert.ok(volOf(lo.faces.concat(cap)) > 0 && volOf(hi.faces.concat(back)) > 0);
    }
});
t("surface area and volume match the solid drawn, at every size", () => {
    for (const sh of C.SL_KEYS) for (const z of some(sh)) {
        const tol = curved[sh] ? 0.006 : 0.002, F = C.solSolid(view(sh, "net", z)).faces;   // round solids are drawn with 64 flat strips; a rounded side is off by under a hundredth
        close(sum(F), C.solAnswer(view(sh, "net", z)).v, tol, sh + " " + z + " surface area");
        close(volOf(F), C.solAnswer(view(sh, "fill", z)).v, tol, sh + " " + z + " volume");
    }
});
t("a net keeps every face its true size the whole way, and starts as the solid", () => {
    for (const sh of C.SL_KEYS) for (const z of some(sh, 8)) {
        const S = view(sh, "net", z), whole = sum(C.solSolid(S).faces);
        for (const f of [0, 20, 45, 70, 100]) { S.f = f; close(sum(C.solNet(S).faces), whole, 0.006, sh + " " + z + " at " + f); }
        S.f = 0; const c = (F) => [0, 1, 2].map((j) => F.flatMap((q) => q.p).reduce((m, q) => [Math.min(m[0], q[j]), Math.max(m[1], q[j])], [9e9, -9e9])).flat(), a = c(C.solNet(S).faces), b = c(C.solSolid(S).faces);
        a.forEach((v, i) => close(v, b[i], 0.02, sh + " folded box side " + i));
        S.f = 100; const T = C.solTurn(S), flat = C.solNet(S).faces.flatMap((q) => q.p), y = (T.yaw * Math.PI) / 180, p = (T.pitch * Math.PI) / 180, dz = flat.map((q) => q[1] * Math.sin(p) + (-q[0] * Math.sin(y) + q[2] * Math.cos(y)) * Math.cos(p));
        const span = Math.max(...flat.map((q) => q[1])) - Math.min(...flat.map((q) => q[1])) + Math.max(...z); assert.ok(Math.max(...dz) - Math.min(...dz) < 0.012 * span + 1e-6, sh + " lies flat, facing front (the turn is kept in whole degrees)");
    }
});
t("flat faces of a net never lie over each other", () => {
    const inside = (q, P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], c = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); if (Math.abs(c) < 1e-6) return false; if (!s) s = Math.sign(c); else if (s !== Math.sign(c)) return false; } return true; };
    for (const sh of ["cube", "box", "tri", "pyr", "cyl", "cone"]) for (const z of some(sh, 25)) {
        const S = view(sh, "net", z); S.f = 100; const T = C.solTurn(S), p = Math.atan2(...(sh === "cone" ? [z[0], z[1]] : [T.pitch ? 1 : 0, T.pitch ? 0 : 1])), F = C.solNet(S).faces.map((f) => f.p.map((q) => [q[0], q[1] * Math.cos(p) - q[2] * Math.sin(p)]));
        F.forEach((A, i) => { const c = [0, 1].map((j) => A.reduce((s, q) => s + q[j], 0) / A.length), pts = [c, ...A.map((q) => [c[0] + (q[0] - c[0]) * 0.98, c[1] + (q[1] - c[1]) * 0.98])]; F.forEach((B, j) => { if (i !== j) pts.forEach((q) => assert.ok(!inside(q, B), sh + " " + z + " faces " + i + " and " + j)); }); });
    }
});
t("the steps' own arithmetic is right", () => {
    /* read each "a × b = c" back as a class would, with π as itself */
    const val = (x) => { const e = x.replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/").replace(/²/g, "**2").replace(/³/g, "**3").replace(/½/g, "0.5").replace(/√(\([^)]*\)|\d+)/g, "Math.sqrt($1)").replace(/\(([\d/]+)\)π/g, "($1)*Math.PI").replace(/([\d.]+)π/g, "$1*Math.PI").replace(/π/g, "Math.PI"); assert.match(e, /^[\d\s.()*+/\-MathsqrPI]+$/, "reads as math: " + x); return Function('"use strict";return (' + e + ")")(); };
    let seen = 0;
    for (const sh of C.SL_KEYS) for (const v of ["net", "fill"]) for (const z of some(sh)) for (const s of C.solSteps(view(sh, v, z))) {
        const body = s.t.replace(/[a-z]*(square|cubic)?\s*(units[²³]|cubes)\.?/g, "").replace(/\.$/, "").split(/: (?=[^:]*$)/).pop().replace(/^.*so V = /, "").replace(/^(V = Bh = |B = |V = )/, "").trim();
        const parts = body.split(/ ([=≈]) /); for (let i = 0; i + 2 < parts.length; i += 2) { const a = val(parts[i]), b = val(parts[i + 2]); seen++; if (parts[i + 1] === "=") close(a, b, 1e-9, sh + " " + z + ": " + s.t); else assert.ok(Math.abs(a - b) <= 0.0051 * (/π/.test(parts[i + 2]) ? Math.PI : 1) || Math.abs(a - b) / b < 0.003, sh + " " + z + ": " + s.t); }
    }
    assert.ok(seen > 2000, "read " + seen);
});
t("known answers", () => {
    const A = (sh, v, z) => C.solAnswer(view(sh, v, z)).text;
    assert.deepEqual(["cube", "box", "tri", "pyr", "cyl", "cone", "sph"].map((s) => A(s, "net")), ["96", "148", "84", "96", "48π", "24π", "144π"]);
    assert.deepEqual(["cube", "box", "tri", "pyr", "cyl", "cone", "sph"].map((s) => A(s, "fill")), ["64", "120", "36", "48", "45π", "12π", "288π"]);
    assert.equal(A("sph", "fill", [2]), "(32/3)π"); assert.equal(A("cone", "fill", [2, 5]), "(20/3)π"); assert.equal(A("pyr", "fill", [4, 5]), "26.67");
});
t("filling", () => {
    for (const sh of C.SL_KEYS) { const S = view(sh, "fill"); for (let k = 0; k <= C.solMax(S); k += 0.25) { S.n = k; const sc = C.solScene(S); assert.ok(sc.objs.every((o) => o.polys.every((p) => p.p.length > 2 && p.p.every((q) => q.every(Number.isFinite))))); } }
    const S = view("box", "fill"); S.n = 3; assert.equal(C.solFilled(S), "3 layers of 24 cubes: 72 so far."); S.n = 5; assert.equal(C.solFilled(S), "5 layers of 24 cubes: 120 so far.");
    for (const v of [0.1, 0.5, 0.9]) { const y = C.solLevel("cone", v), s = C.solLevel("sph", v); close(1 - (1 - y) ** 3, v, 1e-9, "cone level"); close(s * s * (3 - 2 * s), v, 1e-6, "sphere level"); }   // the volume under a level, as a share of the whole
    /* the pool in the container really is 1/3 for each pour (2/3 for the sphere) */
    for (const [sh, share] of [["pyr", 1 / 3], ["cone", 1 / 3], ["sph", 2 / 3]]) { const P = view(sh, "fill"); P.n = 1; const o = C.solDims(P), pool = C.solScene(P).objs[1].polys.filter((q) => q.c === "a"), ys = pool.flatMap((q) => q.p.map((v) => v[1])); close((Math.max(...ys) - Math.min(...ys)) / o.h, share, 1e-3, sh + " pour"); }
});
t("sizes", () => {
    const S = view("box", "fill"); assert.ok(C.solSize(S, 2, 1)); assert.equal(S.z[2], 6); S.z[2] = 12; assert.ok(!C.solSize(S, 2, 1)); assert.ok(!C.solSize(S, 5, 1)); S.n = 12; C.solSize(S, 2, -5); assert.equal(S.n, 7);
    for (const sh of C.SL_KEYS) for (let i = 0; i < 40; i++) { const q = view(sh, "net"), was = q.z.join(); q.s = 1; C.solNew(q); assert.notEqual(q.z.join(), was); assert.equal(q.s, 0); assert.deepEqual(C.cleanSol(q).z, q.z); const o = C.solDims(q); if (o.l) assert.ok(Number.isInteger(o.l), sh + " " + q.z); if (o.c) assert.ok(Number.isInteger(o.c)); }
});
t("everything stays in the frame, turned any way", () => {
    for (const sh of C.SL_KEYS) for (const v of C.SL_VIEW_KEYS) for (const z of some(sh, 3)) for (const [w, h] of [[500, 375], [170, 128]]) for (const [yaw, pitch] of [[-32, 24], [45, 80], [170, -60], [0, 0]]) {
        const S = view(sh, v, z); S.f = v === "net" ? (yaw + 200) % 101 : 0; S.lift = yaw > 0; S.n = C.solMax(S); const sc = C.solScene(S), cm = camera(sc, yaw, pitch, w, h);
        sc.objs.forEach((o, i) => o.polys.forEach((P) => P.p.forEach((q) => { const r = cm.put(i, q); assert.ok(r[0] > -2 && r[0] < w + 2 && r[1] > -2 && r[1] < h + 2, [sh, v, z, yaw, pitch, w, r[0] | 0, r[1] | 0].join(" ")); })));
    }
});
t("clean saved state", () => {
    assert.deepEqual(C.cleanSol(null), C.solDefault());
    const s = C.cleanSol({ sh: "nope", cut: "corner", t: 400, yaw: 9e9, pitch: -999, lift: 1, name: "x", vol: true });
    assert.equal(s.sh, "cube"); assert.equal(s.cut, "corner"); assert.equal(s.t, 100); assert.ok(s.pitch >= -90); assert.equal(s.v, "cut"); assert.ok(!("vol" in s));
    assert.deepEqual(C.cleanSol({ sh: "cyl", v: "fill", z: [99, "x"], n: 50, s: 9 }).z, [10, 5]); assert.equal(C.cleanSol({ sh: "cyl", v: "fill", n: 50 }).n, 5); assert.equal(C.cleanSol({ sh: "cyl", v: "fill", s: 50 }).s, 2);
    assert.equal(C.cleanSol({ sh: "sph", cut: "side" }).cut, "base");
    assert.equal(C.cleanSol({ sh: "cyl", cut: "corner" }).cut, "base");
    const old = C.cleanSol({ sh: "cone", cut: "side", t: 40, yaw: -32, pitch: 24, lift: true, name: true, vol: true });   // a board saved before Dec 22
    assert.equal(old.sh, "cone"); assert.equal(old.cut, "side"); assert.ok(old.lift && old.name); assert.deepEqual(old.z, [3, 4]);
    const S = C.solDefault(); S.name = true; assert.ok(C.solShape(S, "cone")); assert.equal(S.name, false);
    assert.ok(!C.solCut(S, "corner"));
    for (const sh of C.SL_KEYS) for (const v of C.SL_VIEW_KEYS) assert.deepEqual(C.cleanSol(JSON.parse(JSON.stringify(view(sh, v)))), view(sh, v));
    assert.ok(M.MT_KEYS.includes("sol"));
});
t("student copy starts hidden", () => {
    const S = at("cube", "base"); S.name = true;
    assert.equal(JSON.parse(toolStart("sol", { mt: { sol: S } })).name, false);
    const N = view("box", "net"); N.s = 4; N.f = 100; const c = JSON.parse(toolStart("sol", { mt: { sol: N } })); assert.equal(c.s, 0); assert.equal(c.f, 0); assert.deepEqual(c.z, N.z);
});
t("predict, then check", () => {
    let g = G.guessFor("sol", at("cube", "base"));
    assert.ok(G.checkGuess(g.ans, "square").ok); assert.ok(G.checkGuess(g.ans, "It's a square").ok);
    assert.ok(!G.checkGuess(g.ans, "rectangle").ok); assert.ok(!G.checkGuess(g.ans, "triangle").ok);
    g = G.guessFor("sol", at("pyr", "side")); assert.ok(G.checkGuess(g.ans, "triangle").ok);
    g = G.guessFor("sol", at("cyl", "tilt")); assert.ok(G.checkGuess(g.ans, "an oval").ok);
    assert.equal(G.guessFor("sol", at("cone", "side", 20)), null);
    g = G.guessFor("sol", view("box", "net")); assert.ok(G.checkGuess(g.ans, "148").ok); assert.ok(!G.checkGuess(g.ans, "120").ok);
    const S = view("box", "net"); S.s = 4; g.lock(S); assert.equal(S.s, 3); g.open(S); assert.equal(S.s, 4);
    g = G.guessFor("sol", view("cyl", "fill")); for (const a of ["45π", "141.3", "141.4", "141.37"]) assert.ok(G.checkGuess(g.ans, a).ok, a); assert.ok(!G.checkGuess(g.ans, "45").ok);
});
console.log(n, "passed");
