// The clean scan (js/scanClean.js) on made-up pages, in node: node tools/scan/clean.test.mjs
// A page as the camera sees it (already straightened and enlarged): paper lit unevenly, camera grain, pencil marks of
// three darknesses, a decimal point, a minus sign. Checks: paper white everywhere (shadow included), every mark dark,
// faint pencil becomes clearly dark, small real marks kept, strokes not fattened much, blank paper stays clean.
import assert from "node:assert/strict";
import { cleanGrey, gentleGrey, textDirection } from "../../js/scanClean.js";

const W = 1000, H = 1300;
let pass = 0; const ok = (m, f) => { f(); pass++; console.log("ok  " + m); };
let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());

function page({ grain = 5, marks = true, shadow = true, marker = false, erased = false, dense = false, faint = 0.12, smudge = 0.05, filled = false, equals = false, print = false } = {}) {
    const paper = new Float32Array(W * H), y = new Float32Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) paper[j * W + i] = shadow ? 225 - 95 * (i / W) * (0.6 + 0.4 * j / H) : 220;   // lit from the left
    const drop = new Float32Array(W * H);   // how far below the paper each pixel is (ink)
    const line = (x0, y0, len, thick, d) => { for (let j = y0; j < y0 + thick; j++) for (let i = x0; i < x0 + len; i++) drop[j * W + i] = Math.max(drop[j * W + i], d); };
    const dot = (cx, cy, r, d) => { for (let j = cy - r; j <= cy + r; j++) for (let i = cx - r; i <= cx + r; i++) if (Math.hypot(i - cx, j - cy) <= r) drop[j * W + i] = Math.max(drop[j * W + i], d); };
    if (marks) {
        for (let k = 0; k < 8; k++) { line(80, 150 + k * 120, 360, 3, faint); line(560, 150 + k * 120, 360, 3, faint); }   // FAINT pencil, both sides (12% below the paper)
        for (let k = 0; k < 8; k++) { line(80, 200 + k * 120, 360, 3, 0.3); line(560, 200 + k * 120, 360, 3, 0.3); }    // ordinary pencil
        line(80, 1150, 840, 4, marker ? 0.75 : 0.5);                                                                    // dark (or marker)
        dot(300, 1230, 3, 0.3); dot(700, 1230, 3, 0.3);                                                                 // decimal points
        line(400, 1229, 12, 3, 0.3); line(800, 1229, 12, 3, 0.3);                                                       // minus signs
        if (equals) for (let k = 0; k < 10; k++) { const x0 = 120 + k * 70, y0 = 1080; line(x0, y0, 22, 3, 0.25); line(x0, y0 + 7, 22, 3, 0.25); for (let a = 0; a < 40; a++) { const t = a / 40 * 2 * Math.PI; dot(Math.round(x0 + 30 + 9 * Math.cos(t)), Math.round(y0 + 5 + 11 * Math.sin(t)), 1, 0.25); } }   // = signs and small o's
        if (filled) { for (let j = 300; j < 700; j++) for (let i = 420; i < 560; i++) drop[j * W + i] = 0.4; dot(800, 500, 60, 0.35); }   // a bar on a bar graph (140 px wide) and a filled-in circle
        if (print) {   // Dec 3 (Eddie's page): small typed print far from the camera. Letter stems 2 px wide, 3 px apart, softened
            const p = new Float32Array(W * H);   // by the camera and the enlarging (two light blurs): the gaps inside a word end up 13-20% dark
            for (let r = 0; r < 8; r++) for (let j = 300 + r * 40; j < 314 + r * 40; j++) for (let i = 600; i < 940; i++) { const q = (i - 600) % 60; if (q < 48 && q % 5 < 2) p[j * W + i] = 0.6; }
            const blur = (a) => { const o = new Float32Array(W * H); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { let t = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) t += a[(j + dj) * W + i + di]; o[j * W + i] = t / 9; } return o; };
            const b2 = blur(blur(p)); for (let i = 0; i < W * H; i++) drop[i] = Math.max(drop[i], b2[i]);
        }
        if (dense) for (let k = 0; k < 30; k++) line(600, 880 + k * 6, 300, 3, 0.12);                                 // a patch crowded with faint writing (half the pixels)
        if (erased) line(600, 1050, 200, 36, smudge);                                                                     // an erased answer: a solid smudge                                  // an erased answer: a wide smudge 5% below the paper
    }
    for (let i = 0; i < W * H; i++) y[i] = Math.max(0, Math.min(255, paper[i] * (1 - drop[i]) + gauss() * grain));
    return { y, drop };
}
const at = (o, x, y) => o[y * W + x];
const mean = (o, x0, y0, x1, y1) => { let s = 0, c = 0; for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { s += o[j * W + i]; c++; } return s / c; };

const P = page(), t0 = Date.now(), R = cleanGrey(P.y, W, H), ms = Date.now() - t0, o = R.out;
ok("paper is white on the bright side and in the shadow (" + mean(o, 20, 20, 70, 1290).toFixed(0) + ", " + mean(o, 940, 20, 990, 1290).toFixed(0) + ")", () => {
    assert.ok(mean(o, 20, 20, 70, 1290) > 250); assert.ok(mean(o, 940, 20, 990, 1290) > 250);
    let grey = 0, n = 0; for (let j = 20; j < 1130; j++) for (const i of [30, 50, 470, 500, 530, 950, 980])   /* rows above the long dark line at 1150 */ { n++; if (at(o, i, j) < 230) grey++; }
    assert.ok(grey / n < 0.002, "grey specks on paper " + grey + "/" + n);
});
ok("FAINT pencil (12% below the paper) becomes clearly dark on both sides", () => {
    const l = mean(o, 100, 151, 420, 152), r = mean(o, 580, 151, 900, 152);
    const before = [mean(P.y, 100, 151, 420, 152), mean(P.y, 580, 151, 900, 152)], pl = [mean(P.y, 100, 160, 420, 170), mean(P.y, 580, 160, 900, 170)];
    console.log("    faint line: camera " + before.map((v, i) => (pl[i] - v).toFixed(0) + " below paper").join(", ") + " -> cleaned " + l.toFixed(0) + ", " + r.toFixed(0));
    assert.ok(l < 90 && r < 90, "faint " + l.toFixed(0) + ", " + r.toFixed(0));
});
ok("ordinary and dark pencil become black", () => {
    assert.ok(mean(o, 100, 201, 420, 202) < 30 && mean(o, 580, 201, 900, 202) < 30); assert.ok(mean(o, 100, 1151, 900, 1153) < 20);
});
ok("decimal points and minus signs are kept (and dark)", () => {
    for (const [x, y] of [[300, 1230], [700, 1230], [405, 1230], [805, 1230]]) assert.ok(at(o, x, y) < 60, "mark at " + x + "," + y + " = " + at(o, x, y));
});
ok("strokes are not fattened much (3-px line: dark band at most 5 px)", () => {
    let dark = 0; for (let j = 140; j < 165; j++) if (at(o, 250, j) < 128) dark++;
    assert.ok(dark >= 3 && dark <= 5, "dark rows " + dark);
});
ok("a blank, grainy page stays blank (no grain turned into specks)", () => {
    const B = cleanGrey(page({ marks: false, grain: 7 }).y, W, H).out; let grey = 0; for (let i = 0; i < W * H; i++) if (B[i] < 200) grey++;
    assert.ok(grey / (W * H) < 0.0005, "grey pixels " + grey);
});
ok("marker and faint pencil on one page: the faint pencil still comes out dark", () => {
    const M = cleanGrey(page({ marker: true }).y, W, H).out;
    assert.ok(mean(M, 100, 151, 420, 152) < 110, "faint next to marker " + mean(M, 100, 151, 420, 152).toFixed(0));
});
ok("an erased answer (a smudge 5% below the paper) stays light, not a dark ghost", () => {
    const E = cleanGrey(page({ erased: true }).y, W, H).out, v = mean(E, 620, 1052, 780, 1080);
    assert.ok(v > 200, "erased smudge " + v.toFixed(0)); assert.ok(mean(E, 100, 151, 420, 152) < 90);
});
ok("a heavier erasure (7% below the paper) stays near white", () => {
    const E = cleanGrey(page({ erased: true, smudge: 0.07 }).y, W, H).out, v = mean(E, 620, 1052, 780, 1080);
    assert.ok(v > 215, "erased 7% " + v.toFixed(0));
});
ok("very faint pencil (8% below the paper) still shows clearly", () => {
    const F = cleanGrey(page({ faint: 0.08 }).y, W, H).out, l = mean(F, 100, 151, 420, 152), r = mean(F, 580, 151, 900, 152);
    console.log("    8% pencil -> " + l.toFixed(0) + ", " + r.toFixed(0));
    assert.ok(l < 170 && r < 170, "8% pencil " + l.toFixed(0) + ", " + r.toFixed(0));
});
ok("filled-in areas (a bar graph bar, a filled circle) stay solid, not hollowed out", () => {
    const F = cleanGrey(page({ filled: true }).y, W, H).out, bar = mean(F, 440, 320, 540, 680), circle = mean(F, 780, 480, 820, 520);
    assert.ok(bar < 40 && circle < 40, "inside bar " + bar.toFixed(0) + ", circle " + circle.toFixed(0));
    assert.ok(mean(F, 600, 330, 640, 380) > 245, "paper beside the bar");   // between the page's pencil lines
});
ok("a heavy erasure (18% below the paper, about half as dark as the writing) is light, never as dark as writing", () => {
    const E = cleanGrey(page({ erased: true, smudge: 0.18 }).y, W, H).out, v = mean(E, 620, 1052, 780, 1080);
    console.log("    18% erasure -> " + v.toFixed(0) + " (writing is near 0)");
    assert.ok(v > 150, "erased 18% " + v.toFixed(0));
});
ok("equals signs and small round letters (close strokes) keep their full darkness", () => {
    const Q = cleanGrey(page({ equals: true }).y, W, H).out;
    for (let k = 0; k < 10; k++) { const x0 = 120 + k * 70; assert.ok(mean(Q, x0 + 4, 1081, x0 + 18, 1082) < 40 && mean(Q, x0 + 4, 1088, x0 + 18, 1089) < 40, "equals sign " + k); assert.ok(Q[1085 * W + x0 + 30] > 200, "gap inside the o " + k); }
});
ok("small typed print (Dec 3: letters ran together into dashes): the gaps inside words stay light, the letters dark", () => {
    const T = cleanGrey(page({ print: true }).y, W, H).out;
    let core = 0, gap = 0, nc = 0, ng = 0;
    for (let r = 1; r < 7; r++) for (let j = 304 + r * 40; j < 310 + r * 40; j++) for (let i = 605; i < 640; i++) { const q = (i - 600) % 5; if (q < 2) { core += at(T, i, j); nc++; } else if (q === 3) { gap += at(T, i, j); ng++; } }
    console.log("    small print: letters " + (core / nc).toFixed(0) + ", gaps between them " + (gap / ng).toFixed(0));
    assert.ok(core / nc < 90, "letters " + (core / nc).toFixed(0)); assert.ok(gap / ng > 170, "gaps " + (gap / ng).toFixed(0));
});
ok("a patch crowded with faint writing (half its pixels) keeps its writing", () => {
    const D = cleanGrey(page({ dense: true }).y, W, H).out;
    let ink = 0, gap = 0, ni = 0, ng = 0; for (let k = 2; k < 28; k++) for (let i = 620; i < 880; i++) { ink += at(D, i, 881 + k * 6); ni++; gap += at(D, i, 884 + k * 6); ng++; }
    assert.ok(ink / ni < 100, "faint writing in the crowded patch " + (ink / ni).toFixed(0)); assert.ok(gap / ng > 150, "gaps between " + (gap / ng).toFixed(0));
});
ok("evenly lit page with little grain works the same", () => {
    const E = cleanGrey(page({ shadow: false, grain: 2 }).y, W, H).out;
    assert.ok(mean(E, 20, 20, 70, 1290) > 250 && mean(E, 100, 151, 420, 152) < 90);
});
// The gentle clean scan for a sharp camera (Dec 3, Eddie's iPhone: the strong one turned printed = - + into black squares)
ok("gentle (sharp camera): paper white in light and shadow, faint pencil darker than the camera saw it, blank stays blank", () => {
    const P = page(), G = gentleGrey(P.y, W, H).out;
    assert.ok(mean(G, 20, 20, 70, 1290) > 248 && mean(G, 940, 20, 990, 1290) > 248, "paper " + mean(G, 940, 20, 990, 1290).toFixed(0));
    const cam = mean(P.y, 580, 151, 900, 152) / mean(P.y, 580, 160, 900, 170) * 255, out = mean(G, 580, 151, 900, 152);
    console.log("    gentle: faint pencil " + cam.toFixed(0) + " (as the camera saw it, paper = 255) -> " + out.toFixed(0) + "; ordinary pencil -> " + mean(G, 100, 201, 420, 202).toFixed(0));
    assert.ok(out < cam - 60, "faint " + out.toFixed(0)); assert.ok(mean(G, 100, 201, 420, 202) < 90);
    const B = gentleGrey(page({ marks: false, grain: 7 }).y, W, H).out; let grey = 0; for (let i = 0; i < W * H; i++) if (B[i] < 200) grey++;
    assert.ok(grey / (W * H) < 0.0005, "grey " + grey);
});
ok("gentle (sharp camera): small printed equals signs keep a clear gap between their bars", () => {
    const y = new Float32Array(W * H).fill(225);
    for (let k = 0; k < 40; k++) { const x0 = 100 + (k % 10) * 80, y0 = 200 + Math.floor(k / 10) * 60; for (const yy of [y0, y0 + 4]) for (let j = yy; j < yy + 2; j++) for (let i = x0; i < x0 + 14; i++) y[j * W + i] = 70; }
    const soft = new Float32Array(W * H); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { let t = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) t += y[(j + dj) * W + i + di] * (di === 0 && dj === 0 ? 4 : 0.5); soft[j * W + i] = t / 8; }
    for (let i = 0; i < W * H; i++) soft[i] += gauss() * 3;
    const G = gentleGrey(soft, W, H).out; let gg = 0, gb = 0, n = 0;
    for (let k = 0; k < 40; k++) { const x0 = 100 + (k % 10) * 80, y0 = 200 + Math.floor(k / 10) * 60; for (let i = x0 + 2; i < x0 + 12; i++) { gg += G[(y0 + 2) * W + i] + G[(y0 + 3) * W + i]; gb += G[y0 * W + i] + G[(y0 + 5) * W + i]; n += 2; } }
    console.log("    equals signs: gap " + (gg / n).toFixed(0) + ", bars " + (gb / n).toFixed(0));
    assert.ok(gg / n > gb / n + 60, "gap " + (gg / n).toFixed(0) + " vs bars " + (gb / n).toFixed(0)); assert.ok(gb / n < 80, "bars " + (gb / n).toFixed(0));
});
// Which way the writing runs (Dec 3: a sheet of two worksheets side by side was turned as if it were a page on its side)
const sheet = (w, h, ink) => { const y = new Uint8ClampedArray(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) y[j * w + i] = Math.max(0, Math.min(255, (ink(i, j) ? 95 : 215 - 50 * i / w) + gauss() * 8)); return y; };
const words = (u, v, gap) => { const line = Math.floor(u / gap), vv = v + line * 23; return (u % gap) < 16 && (vv % 7) < 3 && ((vv + line * 17) % 70) < 58; };   
// lines of words: a band 16 px tall of letter strokes 3 px thick, broken into words; each line's letters and word gaps fall in different places
ok("two worksheets side by side on a wide sheet, desk in one corner: lines run across (not turned)", () => {
    const w = 1400, h = 1082, y = sheet(w, h, (i, j) => (i < 680 ? j > 120 && words(j - 4 + Math.round(i * 0.03), i, 34) : j > 200 && words(j + 9, i, 30)) && i > 60 && i < 1340 && j < 1000);
    for (let j = 0; j < 260; j++) for (let i = 0; i < 300 - j; i++) y[j * w + i] = 20;   // the desk and an arm in the top-left corner
    const r = textDirection(y, w, h); assert.equal(r.dir, "across", JSON.stringify(r));
});
ok("a tall page held sideways (handwriting lines run down the picture, a dark bar at its top): lines run down (turned)", () => {
    const w = 1400, h = 1082, y = sheet(w, h, (i, j) => (i < 120 && j > 300 && j < 800) || (i > 200 && i < 1300 && j > 60 && j < 1020 && words(i + Math.round(j * 0.03), j, 40)));
    const r = textDirection(y, w, h); assert.equal(r.dir, "down", JSON.stringify(r));
});
ok("a blank grainy page: could not tell (left as it is)", () => {
    const r = textDirection(sheet(1400, 1082, () => false), 1400, 1082); assert.equal(r.dir, "unsure", JSON.stringify(r));
});
console.log("    " + W + " × " + H + " page cleaned in " + ms + " ms (node); numbers " + JSON.stringify(R.stats));
console.log(pass + " checks passed");
