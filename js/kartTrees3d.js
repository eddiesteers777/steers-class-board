/* Anchor Board (Dec 26 2026, QUEUE 393): the trees and bushes of kart country (js/kartThings.js trees), each kind one shape drawn many times.
     makeTrees(T, M, { A, S, world, dressed, rank, calm, rest }) -> { group, tick(dt, t, P), tier(k), end(), info() } */
export async function makeTrees(T) { return { group: new T.Group(), tick() {}, tier() {}, end() {}, info: () => ({}) }; }
