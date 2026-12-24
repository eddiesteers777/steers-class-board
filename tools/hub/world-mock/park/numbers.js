/* Mock-up only: every number the park's games show, in one place, so check.mjs can work each one out again on its own. */
const rad = Math.PI / 180, m = -4, n = 0, from = [-6, -3.2], k = Math.cos(62 * rad) / Math.sin(62 * rad), y = (x) => from[1] + (x - from[0]) * k;
export const NUM = {
    play: { rule: "reflect-y", start: [[-6, 1], [-4, 4], [-2, 1]], end: [[6, 1], [4, 4], [2, 1]], wrongPut: [[6, 1], [-4, -4], [2, 1]] },
    stripe: { given: 62, answer: 118, wrong: 62, m, n, from, my: y(m), ny: y(n), to: [5, y(5)] },
    keeper: { data: [10, 3, 7], last: 20, kicks: 60, answer: 51, wrong: 9, went: 49, dots: Array.from({ length: 49 }, (_, i) => [((i * 37) % 86) - 43, 14 + ((i * 53) % 104)]) },
    range: { hoop: [6, 18], you: [9, 14], dx: 3, dy: 4, answer: 5, wrong: 7 },
    brk: { head: 6, run: 4, ball: 7, t: 2, d: 14, wrong: [1, 10] },
    paint: { w: 4, l: 6, r: 2, pi: 3.14, answer: 30.28, wrong: 36.56 },
};
