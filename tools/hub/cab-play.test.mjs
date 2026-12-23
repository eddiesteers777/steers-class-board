// tools/hub/cab-play.test.mjs : the machine round a game being played (js/cabPlay.js) fits every window: the glass, the deck, and keys big enough to press.
//   node tools/hub/cab-play.test.mjs
import assert from "node:assert/strict"; import test from "node:test";
import { planOf, zones } from "../../js/cabPlay.js";

const SIZES = []; for (let w = 320; w <= 2600; w += 95) for (let h = 300; h <= 1500; h += 60) SIZES.push([w, h]); SIZES.push([1366, 768], [1366, 641], [1152, 648], [1093, 520], [900, 520], [390, 844], [1920, 1080], [3840, 2160]);

test("the glass is always inside the window, and never small", () => {
    for (const [W, H] of SIZES) {
        const p = planOf(W, H), g = p.glass, at = W + "x" + H; assert.ok(g.x > 0 && g.y >= p.top && g.x + g.w < W && g.y + g.h < H, at);
        assert.ok(g.h >= Math.min(H * 0.5, 280), at + ": glass " + g.h + " tall"); assert.ok(g.w >= W * 0.85, at); if (p.deck) assert.ok(g.y + g.h < H - p.down, at + ": the deck starts below the glass");
    }
});

test("there is a deck only where there is room for one, and it stays under the glass and in the window", () => {
    assert.equal(planOf(899, 800).deck, null); assert.equal(planOf(1366, 519).deck, null); assert.equal(planOf(390, 844).deck, null); assert.ok(planOf(1366, 640).deck);
    for (const [W, H] of SIZES) {
        const p = planOf(W, H); if (!p.deck) continue; const { w, l, at } = p.deck, S = W + "x" + H, [ax, ay] = at(0, 0), [bx, by] = at(w, 0), [cx, cy] = at(0, l), [dx, dy] = at(w, l);
        assert.ok(Math.abs(ay - by) < 0.01 && Math.abs(cy - dy) < 0.01, S + ": level"); assert.ok(ay > p.glass.y + p.glass.h && cy <= H && cy > ay, S + ": back edge " + ay + ", front " + cy); assert.ok(Math.abs(ax + bx - W) < 0.01 && Math.abs(cx + dx - W) < 0.01, S + ": in the middle"); assert.ok(cx < ax && dx > bx, S + ": wider toward the player");
    }
});

test("the tilt CSS is given is the same one the paint is measured with", () => {
    const p = planOf(1366, 768), m = p.deck.css.match(/-?[\d.]+(?:e-?\d+)?/g).slice(1).map(Number); assert.equal(m.length, 16);
    for (const [x, y] of [[0, 0], [300, 40], [p.deck.w, p.deck.l]]) { const k = m[3] * x + m[7] * y + m[15], q = p.deck.at(x, y); assert.ok(Math.abs((m[0] * x + m[4] * y + m[12]) / k - q[0]) < 0.05 && Math.abs((m[1] * x + m[5] * y + m[13]) / k - q[1]) < 0.05); }
});

test("seven keys across, two rows, and the big button fit the plate, and a key is big enough for a finger", () => {
    for (const [W, H] of SIZES) {
        const p = planOf(W, H); if (!p.deck) continue; const { w, l, at } = p.deck, z = zones(w, l), S = W + "x" + H, gap = l * 0.05, big = Math.min(z.key * 3.5, z.x1 - z.x0 - z.key * 7 - l * 0.74);
        assert.ok(z.stick - l * 0.4 > 0 && z.x0 > z.stick + l * 0.4, S + ": the stick has its own room"); assert.ok(big >= z.key * 2.6, S + ": big button " + big / z.key + " keys wide");
        assert.ok(z.x0 + l * 0.13 + z.key * 7 + gap * 6 < z.x1 - l * 0.13 - big, S + ": no key under the big button"); assert.ok(l * 0.49 + z.key + gap / 2 < l * 0.945, S + ": both rows on the plate");
        const x = z.x0 + l * 0.13, y = l * 0.49 - z.key - gap / 2, tall = at(x, y + z.key)[1] - at(x, y)[1], wide = at(x + z.key, y)[0] - at(x, y)[0]; assert.ok(wide >= 44 && tall >= 26, S + ": a key is " + wide.toFixed(0) + " by " + tall.toFixed(0));
    }
});
