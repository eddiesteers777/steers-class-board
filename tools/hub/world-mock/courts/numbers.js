/* Mock-up only: the example numbers in PLAN.md's four game ideas, each worked out by its rule. check.mjs works them out again another way. */
const t = (n) => Math.round(n * 1e6) / 1e6;
export const NUM = {
    /** Tennis, "Bounce Test": two drops and how high each bounced (inches), and the line the next bounce must just touch. */
    bounce: { std: "7.2", drops: [[40, 22], [60, 33]], line: 44, answer: t(44 / (22 / 40)), wrong: 44 + (40 - 22) },
    /** Baseball, "Coach's Map": one real distance and its length on the map (inches), and how far from home the ball lands on the map. again: the new numbers after a miss, on a map at another scale. */
    map: { std: "7.17", known: { inch: 2 + 1 / 4, feet: 90 }, onMap: 4 + 1 / 4, answer: t((4.25 / 2.25) * 90), wrong: t(90 + (4.25 - 2.25)), again: { known: { inch: 2 + 3 / 4, feet: 60.5 }, onMap: 7 + 1 / 2, answer: t((7.5 / 2.75) * 60.5), wrong: t(60.5 + (7.5 - 2.75)) } },
    /** Sand volleyball, "Thread the Serve": height = a x^2 + b x + c, meters; x is meters from the server. The net is at 8, the hoop at 12. */
    serve: { std: "8.14", a: -0.05, b: 0.65, c: 1, net: 8, x: 12, answer: t(-0.05 * 144 + 0.65 * 12 + 1), wrong: [t(-0.05 * 24 + 7.8 + 1), t((-0.05 * 12) ** 2 + 7.8 + 1)] },
    /** Track, "Pace Light": where a runner is at two times [seconds, meters]. */
    pace: { std: "8.16", at: [[2, 8], [5, 17]], answer: { m: (17 - 8) / (5 - 2), b: 8 - 3 * 2 }, wrong: { m: 8 / 2, b: 0 } },
};
