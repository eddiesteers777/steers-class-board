// Card check (Dec 9): which letter is up, steady reads, the tally, and the marker reader on made-up pictures.
// Run: node tools/board/cards.test.mjs
import * as C from "../../js/cardCore.js";
import { AR } from "../../js/vendor/aruco.js";
let fails = 0; const ok = (c, what) => { console.log((c ? "PASS " : "FAIL ") + what); if (!c) fails++; };

// a square of corners, marker top-left first, turned deg clockwise (picture y points down)
const sq = (deg) => { const r = deg * Math.PI / 180; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({ x: x * Math.cos(r) - y * Math.sin(r), y: x * Math.sin(r) + y * Math.cos(r) })); };
ok(C.answerOf(sq(0)).a === "A", "straight up reads A");
ok(C.answerOf(sq(90)).a === "D", "a quarter turn clockwise puts D on top");
ok(C.answerOf(sq(180)).a === "C", "upside down reads C");
ok(C.answerOf(sq(270)).a === "B", "a quarter turn the other way puts B on top");
ok(C.answerOf(sq(20)).a === "A" && C.answerOf(sq(-25)).a === "A", "a tilted card still reads");
ok(C.answerOf(sq(45)) === null && C.answerOf(sq(135)) === null, "a card held on the diagonal doesn't count");

const R = C.newRound();
ok(!C.see(R, 3, "B", 0), "one look doesn't count yet");
ok(C.see(R, 3, "B", 100), "two looks that agree count");
ok(!C.see(R, 3, "C", 200) && R.got[3].a === "B", "a card turning past C doesn't change the answer");
ok(C.see(R, 3, "C", 300) && R.got[3].a === "C", "a steady new answer replaces the old one");
ok(C.see(R, 5, "A", 0, { photo: true }), "a photo counts on one look");
ok(!C.see(R, 120, "A", 0, { photo: true }), "no card number past 100");
const t = C.tally(R, ["Ava R.", "Ben S.", "Cy T.", "Dee U.", "Eli V.", "Fay W."], "C");
ok(t.in === 2 && t.of === 6 && t.n.join() === "1,0,1,0" && t.missing.length === 4, "the tally counts letters and who's missing");
ok(t.right === 1 && t.pct === 50, "with a key set, right and percent");
ok(C.cardsFor(["a", "b", "c"]).map((c) => c.num).join() === "1,2,3" && C.cardsFor(["a", "b", "c"], [1])[0].name === "b", "cards number from 1 and can be printed one at a time");

// ---------- the marker reader on made-up pictures ----------
const det = new AR.Detector({ dictionaryName: C.DICT, maxHammingDistance: C.MAX_ERR }), dict = det.dictionary;
ok(dict.codeList.length === C.MAX_CARDS, "the marker set has 100 cards");
function picture(W, H, cards) {   // grey room, white cards (marker + a 2.5-square white edge), turned and a little squashed
    const g = new Float32Array(W * H).fill(120), n = dict.markSize, sz = n - 2;
    for (const c of cards) {
        const code = dict.codeList[c.id], q = 2.5, tot = n + 2 * q, r = c.deg * Math.PI / 180, cos = Math.cos(r), sin = Math.sin(r), s = c.side / tot;
        for (let y = Math.floor(c.y - c.side); y < c.y + c.side; y++) for (let x = Math.floor(c.x - c.side); x < c.x + c.side; x++) {
            if (x < 0 || y < 0 || x >= W || y >= H) continue;
            let sum = 0;
            for (let k = 0; k < 4; k++) {
                const dx = x + (k & 1 ? .75 : .25) - c.x, dy = y + (k & 2 ? .75 : .25) - c.y;
                const u = (dx * cos + dy * sin) / s / (c.squash || 1) + tot / 2, v = (-dx * sin + dy * cos) / s + tot / 2;
                if (u < 0 || v < 0 || u >= tot || v >= tot) { sum += 120; continue; }
                const gx = Math.floor(u - q), gy = Math.floor(v - q);
                const white = gx < 0 || gy < 0 || gx >= n || gy >= n ? 1 : gx === 0 || gy === 0 || gx === n - 1 || gy === n - 1 ? 0 : +(code[(gy - 1) * sz + (gx - 1)] === "1");
                sum += white ? 235 : 25;
            }
            g[y * W + x] = sum / 4;
        }
    }
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const data = new Uint8ClampedArray(W * H * 4);
    for (let i = 0; i < W * H; i++) { const v = g[i] + (rnd() * 2 - 1) * 10; data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v; data[i * 4 + 3] = 255; }
    return { width: W, height: H, data };
}
const turns = [0, 90, 180, 270], want = { 0: "A", 90: "D", 180: "C", 270: "B" }, cards = [];
for (let i = 0; i < 30; i++) cards.push({ id: i, x: 70 + (i % 6) * 210, y: 70 + Math.floor(i / 6) * 140, side: 60, deg: turns[i % 4] + ((i * 7) % 21) - 10, squash: 1 - (i % 3) * .1 });
const found = det.detect(picture(1280, 720, cards));
const read = new Map(found.map((m) => [m.id, C.answerOf(m.corners)]));
ok(found.every((m) => m.id < 30), "no made-up card numbers");
ok(cards.filter((c) => read.has(c.id)).length >= 29, "a class of 30 small cards is read in one picture (" + cards.filter((c) => read.has(c.id)).length + " of 30)");
ok(cards.filter((c) => read.get(c.id) && read.get(c.id).a === want[turns[c.id % 4]]).length === cards.filter((c) => read.has(c.id)).length, "every card read has the right letter");

console.log(fails ? fails + " failed" : "all passed");
process.exit(fails ? 1 : 0);
