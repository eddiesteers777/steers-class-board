/* Anchor Board — the Art Studio (Dec 27 2026): checks for the plain parts. node tools/art/art.test.mjs */
import assert from "node:assert/strict";
import { mixPaint, hexRgb, rgbHex, hsvRgb, rgbHsv, toLin, fromLin, hueName } from "../../js/artColor.js";
import { floodMask, growMask, History, symmetry, apply, findShape, shapePoints, paperHeight, tileNoise, rng } from "../../js/artPixels.js";
let n = 0; const ok = (m) => { n++; console.log("ok " + n + " - " + m); };
const mix = (a, b, t = 0.5) => mixPaint(hexRgb(a), hexRgb(b), t);

/* color */
assert.deepEqual(hexRgb("#10358a"), [16, 53, 138]); assert.deepEqual(hexRgb("fff"), [255, 255, 255]); assert.deepEqual(hexRgb("junk"), [0, 0, 0]); assert.equal(rgbHex([16, 53, 138]), "#10358a");
for (const h of ["#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#f2b33d", "#10358a", "#888888", "#c2356b"]) assert.equal(rgbHex(hsvRgb(...rgbHsv(hexRgb(h)))), h);
for (let v = 0; v < 256; v += 5) assert.ok(Math.abs(fromLin(toLin(v)) - v) < 0.01);
ok("hex, hue-shade-light and linear light go there and back");

for (const [a, b, want] of [["#0000ff", "#ffff00", "green"], ["#1e62d0", "#fdd835", "green"], ["#1565c0", "#ffd600", "green"], ["#ff0000", "#ffff00", "orange"], ["#e53935", "#fdd835", "orange"], ["#ff0000", "#0000ff", "purple"], ["#e53935", "#1e62d0", "purple"]]) {
    const m = mix(a, b), [, s] = rgbHsv(m); assert.equal(hueName(m), want, a + " + " + b + " = " + rgbHex(m)); assert.ok(s > 0.4, "not muddy: " + rgbHex(m));
}
ok("paint mixes like paint: blue+yellow green, red+yellow orange, red+blue purple");
for (const c of ["#0000ff", "#ff0000", "#1b7f3b", "#5e35b1"]) {
    const m = mix(c, "#ffffff"), [, s0, v0] = rgbHsv(hexRgb(c)), [, s, v] = rgbHsv(m); assert.ok(v > v0 || v > 0.9, "lighter " + rgbHex(m)); assert.ok(s > 0.25 && s < s0, "still colorful " + rgbHex(m));
}
ok("white lightens without going grey");
assert.deepEqual(mix("#123456", "#abcdef", 0), hexRgb("#123456")); assert.deepEqual(mix("#123456", "#abcdef", 1), hexRgb("#abcdef"));
for (const c of ["#e53935", "#10358a", "#fdd835", "#777777"]) mix(c, c).forEach((v, i) => assert.ok(Math.abs(v - hexRgb(c)[i]) <= 3, c + " with itself " + rgbHex(mix(c, c))));
for (let i = 0; i <= 20; i++) assert.ok(mix("#0000ff", "#ffff00", i / 20).every((v) => v >= 0 && v <= 255 && Number.isFinite(v)));
ok("the ends of the mixing stick are exactly the two paints; a color with itself stays put");

/* fill bucket: a 7x5 picture with a wall down the middle that has no gap */
const W = 7, H = 5, px = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) px.set([0, 0, 0, 255], (y * W + 3) * 4);
let hit = floodMask(px, W, H, 1, 2, 30);
assert.equal(hit.mask.reduce((a, b) => a + b, 0), 15); assert.deepEqual(hit.box, [0, 0, 2, 4]);
assert.equal(growMask(hit.mask, W, H).reduce((a, b) => a + b, 0), 20);
px.fill(0, (2 * W + 3) * 4, (2 * W + 4) * 4);   // a hole in the wall
assert.equal(floodMask(px, W, H, 1, 2, 30).mask.reduce((a, b) => a + b, 0), 31);
assert.equal(floodMask(px, W, H, 3, 0, 30).mask.reduce((a, b) => a + b, 0), 2);
assert.equal(floodMask(px, W, H, -1, 0, 30), null); assert.equal(floodMask(px, W, H, 7, 0, 30), null);
ok("fill stops at the lines, goes through a gap, and grows one pixel");

/* undo budget */
const log = [], step = (name, size) => ({ px: size, swap: (fwd) => log.push((fwd ? "redo " : "undo ") + name) });
const h = new History(3, 100);
["a", "b", "c", "d"].forEach((s) => h.push(step(s, 10))); assert.equal(h.done.length, 3); assert.equal(h.px, 30);
h.undo(); h.undo(); h.redo(); assert.deepEqual(log, ["undo d", "undo c", "redo c"]);
h.push(step("e", 10)); assert.equal(h.redone.length, 0); assert.equal(h.redo(), null);
h.push(step("big", 95)); assert.equal(h.done.length, 1); h.push(step("huge", 500)); assert.equal(h.done.length, 1, "the newest step is always kept");
h.clear(); assert.equal(h.undo(), null);
assert.equal(new History().maxSteps, 20);
ok("undo keeps 20 steps and a pixel budget; a new line forgets redo");

/* mirror and mandala */
const at = (ms, x, y) => ms.map((m) => apply(m, x, y).map((v) => Math.round(v * 1000) / 1000 + 0));
assert.deepEqual(at(symmetry("none", 6, true, 100, 80), 10, 20), [[10, 20]]);
assert.deepEqual(at(symmetry("mirror", 6, true, 100, 80), 10, 20), [[10, 20], [90, 20]]);
assert.deepEqual(at(symmetry("mandala", 4, false, 100, 80), 60, 40), [[60, 40], [50, 50], [40, 40], [50, 30]]);
const flip = at(symmetry("mandala", 6, true, 100, 80), 63, 47);
assert.equal(flip.length, 12); assert.equal(new Set(flip.map(String)).size, 12);
flip.forEach(([x, y]) => assert.ok(Math.abs(Math.hypot(x - 50, y - 40) - Math.hypot(13, 7)) < 0.01));
assert.deepEqual(flip[1], [37, 47]);
assert.equal(symmetry("mandala", 99, false, 10, 10).length, 12);
ok("mirror and mandala put every copy where it belongs");

/* shapes */
const r = rng(3), wob = (x, y) => [x + (r() - 0.5) * 4, y + (r() - 0.5) * 4];
assert.equal(findShape(Array.from({ length: 40 }, (_, i) => wob(i * 8, i * 3))).type, "line");
const circ = findShape(Array.from({ length: 61 }, (_, i) => wob(200 + Math.cos(i / 60 * 6.283) * 90, 200 + Math.sin(i / 60 * 6.283) * 96)));
assert.equal(circ.type, "circle"); assert.equal(circ.rx, circ.ry);
const oval = findShape(Array.from({ length: 61 }, (_, i) => wob(200 + Math.cos(i / 60 * 6.283) * 160, 200 + Math.sin(i / 60 * 6.283) * 60))); assert.equal(oval.type, "circle"); assert.ok(oval.rx > oval.ry);
const box = []; [[0, 0, 200, 0], [200, 0, 200, 120], [200, 120, 0, 120], [0, 120, 0, 0]].forEach(([a, b, c, d]) => { for (let i = 0; i < 20; i++) box.push(wob(a + (c - a) * i / 20, b + (d - b) * i / 20)); });
assert.equal(findShape(box).type, "rect");
assert.equal(findShape(Array.from({ length: 80 }, (_, i) => [i * 5, Math.sin(i / 6) * 70])), null); assert.equal(findShape([[0, 0], [1, 1]]), null);
for (const s of [circ, findShape(box), { type: "line", a: [0, 0], b: [100, 0] }]) { const p = shapePoints(s); assert.ok(p.length > 10); p.forEach((q, i) => { if (i) assert.ok(Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) <= 14); }); }
ok("hold still snaps to a line, circle, oval or box, and leaves a scribble alone");

/* paper */
const t = tileNoise(256, 8, 5); let seam = 0, inner = 0;
for (let y = 0; y < 256; y++) { seam = Math.max(seam, Math.abs(t[y * 256] - t[y * 256 + 255])); inner = Math.max(inner, Math.abs(t[y * 256 + 100] - t[y * 256 + 101])); }
assert.ok(seam <= inner * 1.6, "no seam " + seam + " " + inner);
for (const k of ["smooth", "water", "canvas", "rough", "kraft"]) { const p = paperHeight(k); assert.equal(p.length, 65536); assert.ok(p.every((v) => v >= 0 && v <= 1)); }
const a = rng(9), b = rng(9); assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
ok("paper tiles join edge to edge; the same seed draws the same line");
console.log("all " + n + " passed");
