/* ==========================================
   Anchor Board — the bridge to the football stadium's island (Dec 27 2026): from the park's lookout, north over the water, to Riptide Stadium. It is the soccer stadium's bridge (js/bowlBridge.js) turned a quarter, its deck
   a football field's yard lines and its two masts a pair of tall yellow goal posts.
     bridge(k, uv)     everything, on the town's map, into the town's kit (js/townKit.js). uv.name: the name's picture (js/ridgeArt.js)
     bridgeSolid       what stops you: [x, z, r]
========================================== */
import { kit, into } from "./townKit.js?v=9";
import { ridgeOf, RIDGE_TURN } from "./parkMap.js?v=15";
import { paintLine } from "./parkPlace.js?v=17";
import { bridge as deckOf, bridgeSolid as twin } from "./bowlBridge.js?v=2";
import { football, RED } from "./ridgeHouse.js?v=1";
const [OX, OZ] = ridgeOf(0, 0);
export const bridgeSolid = twin.map(([x, z, r]) => [...ridgeOf(x, z), r]);
const lines = (f, x, z, c) => { for (let i = -5; i <= 5; i++) { paintLine(f, x + i * 50, z - 44, x + i * 50, z + 44, 3.4, 0.95, c); if (i < 5) for (const s of [15, -15]) paintLine(f, x + i * 50 + 25, z + s - 4, x + i * 50 + 25, z + s + 4, 3, 0.95, c); } };
export function bridge(k, uv) { const q = kit(); deckOf(q, uv, { top: 350, nets: false, ball: football, lines, colors: { SNOW: RED.post, NV: RED.dark, FLAGS: [RED.orange, RED.cream] } }); into(k, q, [OX, 0, OZ], RIDGE_TURN); }
