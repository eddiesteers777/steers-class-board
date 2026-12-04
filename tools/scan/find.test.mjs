// Paper finder (js/scanFind.js) on made-up pictures, in node: node tools/scan/find.test.mjs
import assert from "node:assert/strict";
import { findPaper, convex, paperGrey, pageThumb, thumbDiff } from "../../js/scanFind.js";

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
// Dec 3 camera check on the Chromebook's front camera: "not a clean page". A page held up to the screen: hands and arms
// (skin, darker than paper but much brighter than the room) join the paper at the first level tried.
ok("held up to the front camera: hands and arms join the paper, still the page's corners", () => {
    const g = picture(70), P = [[110, 12], [210, 18], [206, 150], [104, 146]];
    paint(g, [[60, 120], [112, 112], [118, 180], [40, 180]], 172);    // left hand and arm, off the bottom
    paint(g, [[200, 116], [252, 124], [280, 180], [196, 180]], 172);  // right hand and arm
    paint(g, P, 226);
    paint(g, [[100, 128], [116, 126], [117, 140], [101, 142]], 172);  // thumbs over the side edges
    paint(g, [[198, 130], [214, 131], [213, 145], [197, 144]], 172);
    noise(g, 10);
    const r = findPaper(g, W, H);
    assert.equal(r.why, "found", JSON.stringify({ ...r, mask: 0 })); assert.ok(near(r.corners, P, 3), JSON.stringify(r.corners));
});
ok("a pale wall behind the page, touching its top: still the page", () => {
    const g = picture(80); for (let i = 0; i < W * 60; i++) g[i] = 185;   // wall across the top third
    paint(g, TILT, 238); noise(g, 8);
    const r = findPaper(g, W, H);
    assert.equal(r.why, "found", JSON.stringify({ ...r, mask: 0 })); assert.ok(near(r.corners, TILT, 3), JSON.stringify(r.corners));
});
// Dec 3, front camera: the finder took Eddie's face as the page. In colour, skin is tinted and paper is not.
function rgbScene(face) {
    const d = new Uint8ClampedArray(W * H * 4), P = [[150, 14], [246, 20], [242, 166], [146, 160]];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let c = [60, 55, 50];                                                            // the room
        if (face && Math.hypot((x - 95) / 52, (y - 80) / 70) < 1) c = [208, 158, 128];   // a face beside the page, touching it
        if (face && y > 140 && x > 30 && x < 170) c = [196, 150, 122];                    // neck and shoulder
        if (inQuad(P, x + 0.5, y + 0.5)) c = [226, 226, 220];
        d.set([c[0], c[1], c[2], 255], (y * W + x) * 4);
    }
    return { d, P };
}
ok("a face touching the page (front camera): the page, not the face", () => {
    const { d, P } = rgbScene(true);
    const r = findPaper(paperGrey(d, W * H), W, H);
    assert.equal(r.why, "found", JSON.stringify({ ...r, mask: 0 })); assert.ok(near(r.corners, P, 3), JSON.stringify(r.corners));
});
ok("a face alone (no paper) is not taken as a page", () => {
    const d = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d.set(Math.hypot((x - 160) / 60, (y - 90) / 80) < 1 ? [208, 158, 128, 255] : [60, 55, 50, 255], (y * W + x) * 4);
    assert.equal(findPaper(paperGrey(d, W * H), W, H).corners, null);
});
ok("held so close the page runs off the top (Dec 3, saved 620 x 659): not found, so no part of the page is lost", () => {
    const g = picture(50), P = [[95, -60], [225, -55], [222, 172], [92, 168]];
    paint(g, P, 228); noise(g, 8);
    assert.equal(findPaper(g, W, H).why, "runs off the picture");
});
ok("close but all four edges showing: found", () => {
    const g = picture(50), P = [[112, 5], [222, 8], [220, 174], [110, 171]];
    paint(g, P, 228); noise(g, 8);
    const r = findPaper(g, W, H); assert.equal(r.why, "found", JSON.stringify({ ...r, mask: 0 })); assert.ok(near(r.corners, P, 3));
});
// Dec 3, Eddie's two-worksheet sheet: a hand or sleeve touching a corner joined the paper and that corner of the outline
// went out to it (the desk and an arm were saved with the page). The outline must stay on the paper's own corners.
ok("a hand or sleeve touching the page's corner: the page's own corners, not out to the hand", () => {
    for (const [v, hand] of [[140, [[30, 120], [70, 118], [72, 150], [34, 160]]], [190, [[20, 100], [64, 104], [70, 160], [26, 166]]], [170, [[40, 140], [110, 150], [110, 172], [44, 172]]]]) {
        const g = picture(45), P = [[40, 14], [290, 10], [296, 150], [72, 158]];
        paint(g, hand, v); paint(g, P, 226); noise(g, 8);
        const r = findPaper(g, W, H);
        assert.equal(r.why, "found", JSON.stringify({ ...r, mask: 0 })); assert.ok(near(r.corners, P, 4), v + " " + JSON.stringify(r.corners));   // within 4 px of 320 (before: 30 to 45 px out)
    }
});
ok("all white (paper fills the picture, or a white wall): not found", () => {
    const g = picture(235); noise(g, 8);
    assert.equal(findPaper(g, W, H).corners, null);
});
ok("paper wider than the picture: not found (falls back to the frame)", () => {
    const g = picture(); paint(g, [[2, 1], [318, 1], [318, 179], [2, 179]], 230);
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

// Dec 3, Teacher scan "expect the back": the camera waits until the paper in view changes, so the front still being
// held up is not taken again as its own back. The finder's 320 x 180 picture, a page about 100 x 135 px.
{
    const Q = [[110, 22], [212, 26], [208, 162], [104, 158]];
    // a worksheet: a name line, numbered problems of different lengths, work space; ox/oy = where it sits, seed = grain
    const sheet = (lines, ox = 0, oy = 0, seed = 7) => {
        const g = picture(); const q = Q.map(([x, y]) => [x + ox, y + oy]); paint(g, q, 220);
        for (const [y, x0, x1, v] of lines) for (let x = x0; x < x1; x++) for (let dy = 0; dy < 2; dy++) { const yy = y + oy + dy, xx = x + ox; if ((xx + yy) % 3) g[yy * W + xx] = v; }
        noise(g, 6, seed); return { g, c: q };
    };
    const FRONT = [[34, 120, 170, 120], [48, 116, 200, 150], [52, 116, 180, 150], [80, 116, 196, 150], [84, 116, 150, 150], [112, 116, 190, 150], [116, 116, 140, 150], [140, 116, 200, 130]];
    const BACK = [[40, 116, 200, 150], [44, 116, 200, 150], [70, 150, 200, 140], [100, 116, 160, 150], [104, 116, 200, 150], [130, 120, 160, 130], [150, 116, 200, 150]];
    const th = ({ g, c }) => pageThumb(g, W, H, c);
    const f0 = th(sheet(FRONT));
    const wob = Math.max(...[[1, 0], [0, 1], [-1, 1], [2, -1], [-2, 2]].map(([x, y], i) => thumbDiff(f0, th(sheet(FRONT, x, y, 11 + i)))));
    const dim = (() => { const s = sheet(FRONT, 1, 0, 3); for (let i = 0; i < s.g.length; i++) s.g[i] *= 0.8; return thumbDiff(f0, th(s)); })();
    const back = thumbDiff(f0, th(sheet(BACK, 1, 1, 5))), blank = thumbDiff(f0, th(sheet([], 0, 1, 9)));
    console.log("    (change scores: wobble " + wob.toFixed(3) + ", dimmer " + dim.toFixed(3) + ", the back " + back.toFixed(3) + ", a blank back " + blank.toFixed(3) + "; waits until over 0.03)");
    ok("the same paper wobbling in a hand (1-2 px, fresh grain) or the light dimming: not a change", () => { assert.ok(wob < 0.03 && dim < 0.03, wob + " " + dim); });
    ok("flipped to a back with different writing, or a blank back: a change", () => { assert.ok(back > 0.03 && blank > 0.03, back + " " + blank); });
}
console.log(pass + " checks passed");
