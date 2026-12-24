/* Mock-up only (Dec 24 2026). The lighthouse's own ferry landing, in the 76-degree wedge js/pathMap.js keeps free (where the Arcade's long boardwalk was):
   a short lit boardwalk from the lighthouse's island to a round deck (js/pathLand.js way() and fork(), My Path's own), then a straight landing stage,
   open on the side where the ferry ties up. All on the lighthouse's own map (door toward -z). layout.js LIGHT_DOCK is (0, -640): the round deck. */
import * as G from "/js/shape3d.js?v=2";
import { flat, tube, ell, lathe } from "/js/coastSkin.js?v=2";
import { way, fork } from "/js/pathLand.js?v=1";
import { POST, ROPE, IRON, BRASS, CEDAR, timber } from "/js/coastWalk.js?v=4";
import { SEA } from "/js/pathIsles.js?v=4";
const { mul, dark, WORLD } = G;

export const DECK = { x: 0, z: -640, r: 84 }, STAGE = { x: 0, z0: -712, z1: -960, half: 40 }, GATE_AT = { x: 0, z: -398, half: 54 };
/** Where the ferry lies when it is tied up: alongside the stage, bow toward the lighthouse. */
export const MOORED = { x: 112, z: -846, yaw: 0 };
const sag = (a, b, d) => (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - d * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];

/** f: the ferry's shape numbers (ferry.js), for where its ropes go. */
export function landing(b, solid, f) {
    way(b, { a: [0, -414], mid: [0, -492], b: [0, DECK.z + DECK.r - 14] }, 50, { lit: true, tint: "#F2B33D" });
    fork(b, DECK.x, DECK.z, DECK.r, "#F2B33D", [0, Math.PI]);
    way(b, { a: [0, STAGE.z0 + 14], mid: [0, (STAGE.z0 + STAGE.z1) / 2], b: [0, STAGE.z1] }, STAGE.half, { lit: true, tint: "#F2B33D", skip: (x, z) => x > 10 && z < STAGE.z0 - 30 });
    // the end of the stage: a cluster of piles bound with rope, and two bollards on the open side
    { const k = flat(); for (const [x, z] of [[-34, STAGE.z1 - 10], [-16, STAGE.z1 - 18], [-28, STAGE.z1 - 28]]) { b.put("wood", tube([[x, SEA - 30, z], [x, 46 + (x > 0 ? 6 : 0), z]], 7, dark(POST, 0.8), { nu: 10, nv: 2 })); b.put("metal", ell([x, 47 + (x > 0 ? 6 : 0), z], [7.2, 3, 7.2], mul(IRON, 1.2), { nu: 10, nv: 6 })); } b.put("rope", ...[30, 24].map((y) => tube([[-34, y, STAGE.z1 - 2], [-8, y, STAGE.z1 - 18], [-28, y, STAGE.z1 - 38], [-44, y, STAGE.z1 - 14], [-34, y, STAGE.z1 - 2]], 2, ROPE, { nu: 5, nv: 24, caps: false }))); void k; }
    for (const z of [-728, -980 + 40]) { b.put("metal", lathe([STAGE.half - 8, 0, z], [[6.4, 0], [6.4, 1.6], [4.6, 3], [4.2, 9], [6.2, 11], [6.2, 13], [0, 13.5]], mul(IRON, 1.15), { nu: 12 })); solid.push([STAGE.half - 8, z, 8]); }
    // a short gangplank from the stage over the ferry's rail, with rope handrails
    { const y1 = SEA + f.sheer(0.5) + 2.6, x0 = STAGE.half - 2, x1 = MOORED.x - f.half(0.5) + 10, zc = MOORED.z + 6, k = flat(); timber(k, [x0, 0.6, zc], [x1, y1, zc], 15, 1.6, mul(CEDAR, 0.95), 0.5);
        for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, x = x0 + (x1 - x0) * t, y = 0.6 + (y1 - 0.6) * t + 1.7; timber(k, [x, y, zc - 14], [x, y, zc + 14], 1.2, 0.5, mul(POST, 0.8), 0.2); }
        b.put("wood", k); for (const s of [1, -1]) { const z = zc + s * 15; b.put("wood", tube([[x0, 0, z], [x0, 34, z]], 1.8, POST, { nu: 6, nv: 1 }), tube([[x1, y1, z], [x1, y1 + 30, z]], 1.6, POST, { nu: 6, nv: 1 })); b.put("rope", tube(sag([x0, 32, z], [x1, y1 + 28, z], 3), 1, ROPE, { nu: 4, nv: 6, caps: false })); } }
    // the ferry's lines: bow and stern to the bollards
    for (const [t, z] of [[0.9, -728], [0.06, -940]]) { const s = -1, w = f.half(t) - 6, p = [MOORED.x + s * w, SEA + f.deck + 3, MOORED.z + f.Z(t)], q = [STAGE.half - 8, 10, z]; b.put("rope", tube(sag(p, q, 6), 1.1, ROPE, { nu: 4, nv: 8, caps: false })); }
    void BRASS; void WORLD;
}
