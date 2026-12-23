// Made-up students' islands for tests and the trial page: a plan or two stood on the land, in their own colors, partly built.
import * as B from "../../../js/steadBlocks.js?v=2"; import * as P from "../../../js/steadPlans.js?v=2";
const I = B.ID, SWAP = [[], [[I.white, I.sandst], [I.red, I.teal], [I.blue, I.purple]], [[I.white, I.pink], [I.red, I.blue], [I.sandst, I.brick]], [[I.white, I.brick], [I.field, I.marble], [I.red, I.yellow]], [[I.white, I.marble], [I.red, I.orange], [I.sandst, I.white]]];
/** The build student n sends: share (0 to 1) of it done. */
export function made(n, seed, stage, share = 1) {
  const a = B.island(seed, stage).slice(), swap = new Map(SWAP[n % SWAP.length]), list = P.planPlaces(n), W = B.W, g = B.GROUND;
  const spots = list.map(([i]) => i % (W * W)), foot = new Set(spots); foot.forEach((p) => { for (let y = g + 1; y < B.H; y++) a[y * W * W + p] = 0; if (!a[g * W * W + p] || a[g * W * W + p] === I.water) a[g * W * W + p] = I.plank; });
  list.slice(0, Math.ceil(list.length * share)).forEach(([i, id]) => { const b = B.BLOCKS[id]; a[i] = b.s === "stair" ? id : swap.get(id) || id; });
  if (share > 0.7) for (let k = 0; k < 9; k++) { const x = 7 + ((n * 5 + k * 3) % 14), z = 19 + (k % 2), p = B.at(x, g + 1, z); if (a[B.at(x, g, z)] && !a[p]) a[p] = [I.post, I.lamp, I.flowerr, I.post, I.flowerb, I.sun][(k + n) % 6]; }
  return a;
}
