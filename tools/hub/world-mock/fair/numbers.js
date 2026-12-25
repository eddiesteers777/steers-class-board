/* Mock-up only (Dec 24 2026): every number the three "how it could play" pictures show. check.mjs works each of them out a second way. */
export const NUM = {
    // Castaway Greens, the bank-shot hole: a grid in squares. The far rail is the line y = 5. (putt.js BANK draws exactly this.)
    bank: { ball: [1, 1], cup: [10, 3], rail: 5, image: [10, 7], hit: [7, 5], wrong: [10, 8], passes: 2 },
    // The kart track: the pit crew's card as a graph of distance (meters) over time (seconds)
    graph: { legs: [{ s: 4, rate: 6 }, { s: 3, rate: 0 }, { s: 5, rate: 4 }], times: [0, 4, 7, 12], right: [0, 24, 24, 44], wrong: [0, 24, 24, 20] },
    // The duck pond: scoop three that add up to the target
    ducks: { all: [5, -9, 3, -4, 8, -2, -7, 6], target: -6, right: [-9, 5, -2], wrong: [-9, 5, 8], sum: 4 },
};
