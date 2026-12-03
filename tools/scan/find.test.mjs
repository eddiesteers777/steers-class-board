// Paper finder (js/scanFind.js) on made-up pictures, in node: node tools/scan/find.test.mjs
import assert from "node:assert/strict";
import { findPaper, convex } from "../../js/scanFind.js";

const W = 320, H = 180;   // a 1280 x 720 camera picture, shrunk to the finder's size
let pass = 0;
const ok = (name, f) => { f(); pass++; console.log("ok  " + name); };

function picture(bg = 40) { return new Uint8ClampedArray(W * H).fill(bg); }
function inQuad(q, x, y) {
    for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) return false; }
    return true;
}
function paint(g, q, v) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inQuad(q, x + 0.5, y + 0.5)) g[y * W + x] = v; }
function noise(g, amt, seed = 7) { let s = seed; for (let i = 0; i < g.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; g[i] = g[i] + ((s % 1000) / 1000 - 0.5) * 2 * amt; } }
const near = (got, want, tol) => got.every((p, i) => Math.hypot(p[0] - want[i][0], p[1] - want[i][1]) <= tol);

const TILT = [[112, 22], [214, 32], [205, 165], [98, 156]];   // a page held a little crooked

ok("tilted page on a dark desk: corners found within 2 px", () => {
    const g = picture(); paint(g, TILT, 225); noise(g, 12);
    const r = findPaper(g, W, H);
    assert.equal(r.why, "found", JSON.stringify(r));
    assert.ok(near(r.corners, TILT, 2), JSON.stringify(r.corners));
    assert.ok(convex(r.corners));
});
ok("pencil writing on the page does not matter", () => {
    const g = picture(); paint(g, TILT, 225);
    for (let k = 0; k < 14; k++) for (let x = 120; x < 195; x++) { const y = 45 + k * 8; if (x % 9 < 6) g[y * W + x] = 70; }
    const r = findPaper(g, W, H);
    assert.equal(r.why, "found"); assert.ok(near(r.corners, TILT, 2));
});
ok("one side in shadow still found", () => {
    const g = picture(30); paint(g, TILT, 0);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inQuad(TILT, x + 0.5, y + 0.5)) g[y * W + x] = 150 + (x - 98) * 0.8;
    const r = findPaper(g, W, H);
    assert.equal(r.why, "found", JSON.stringify(r)); assert.ok(near(r.corners, TILT, 3), JSON.stringify(r.corners));
});
ok("fingers holding the edges: still the page's corners", () => {
    const g = picture(); paint(g, TILT, 225);
    paint(g, [[100, 80], [116, 80], [116, 96], [100, 96]], 90);   // a thumb over the left edge
    paint(g, [[200, 90], [216, 90], [216, 104], [200, 104]], 90);
    const r = findPaper(g, W, H);
    assert.equal(r.why, "found", JSON.stringify(r)); assert.ok(near(r.corners, TILT, 3), JSON.stringify(r.corners));
});
ok("a page lying flat (sideways, wider than tall) is found too", () => {
    const q = [[60, 30], [260, 30], [260, 150], [60, 150]], g = picture(); paint(g, q, 230);
    const r = findPaper(g, W, H);
    assert.equal(r.why, "found"); assert.ok(near(r.corners, q, 2));
});
ok("light wood-look desk (school laminate) with grain: still found", () => {
    const g = new Uint8ClampedArray(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g[y * W + x] = 150 + 18 * Math.sin(y * 0.9 + Math.sin(x * 0.05) * 3);
    paint(g, TILT, 228); noise(g, 10);
    const r = findPaper(g, W, H);
    assert.equal(r.why, "found", JSON.stringify(r)); assert.ok(near(r.corners, TILT, 3), JSON.stringify(r.corners));
});
ok("glare on the desk beside the page: the page, not the glare", () => {
    const g = picture(120); paint(g, TILT, 228);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - 40, y - 40) < 18) g[y * W + x] = 240;
    const r = findPaper(g, W, H);
    assert.equal(r.why, "found", JSON.stringify(r)); assert.ok(near(r.corners, TILT, 3), JSON.stringify(r.corners));
});
ok("glare touching the page's edge: falls back rather than cutting wrong", () => {
    const g = picture(120); paint(g, TILT, 228);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - 240, y - 90) < 34) g[y * W + x] = 235;
    const r = findPaper(g, W, H);
    assert.ok(r.why !== "found" || near(r.corners, TILT, 3), JSON.stringify(r));
});
ok("all white (paper fills the picture, or a white wall): not found", () => {
    const g = picture(235); noise(g, 8);
    assert.equal(findPaper(g, W, H).corners, null);
});
ok("paper wider than the picture: not found (falls back to the frame)", () => {
    const g = picture(); paint(g, [[4, 3], [316, 3], [316, 177], [4, 177]], 230);
    assert.equal(findPaper(g, W, H).why, "fills the picture");
});
ok("a round bright thing is not a page", () => {
    const g = picture();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - 160, y - 90) < 70) g[y * W + x] = 230;
    const r = findPaper(g, W, H);
    assert.equal(r.corners, null, JSON.stringify(r)); assert.equal(r.why, "not a clean page");
});
ok("a small scrap is not a page", () => {
    const g = picture(); paint(g, [[150, 80], [180, 80], [180, 110], [150, 110]], 230);
    assert.equal(findPaper(g, W, H).why, "too small");
});
ok("a thin strip is not page-shaped", () => {
    const g = picture(); paint(g, [[20, 60], [300, 60], [300, 115], [20, 115]], 230);
    assert.equal(findPaper(g, W, H).why, "not page-shaped");
});
ok("a dark, flat picture (no contrast): not found", () => {
    const g = picture(60); noise(g, 6);
    assert.equal(findPaper(g, W, H).why, "no contrast");
});
console.log(pass + " checks passed");
