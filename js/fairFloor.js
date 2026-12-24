/* ==========================================
   Anchor Board — where you can walk on Fairwinds, the fair's island (Dec 24 2026, QUEUE 383): the pier and its wide end, the gate, the midway, both plazas, the walks, the ride corner's boardwalk, the grass and
   the beach down to near the water. Not into anything that stands there, the sea, the kart road or the putt-putt course: those two aren't open, so you come up to their gate or their rail and see in.
   Numbers only (tools/hub/fair-floor.test.mjs runs it in node, and holds it against the real shapes of every place). On the fair's map (js/fairPlan.js); a student stands 97 tall.

   openFloor(solid, me) -> floor      solid: [[x, z, r]] more to walk round (js/fairWorld.js solid); me: how far from a wall the middle of a student stays
     ok(x, z)                can you stand there
     slide(p, dx, dz)        moves p { x, z } that way, along whatever is in it
     stand(x, z)             the nearest place to stand that can be walked to -> { x, z, d (how far off it is) }
     way(ax, az, bx, bz)     the way on foot -> [[x, z], ...], the points to walk through (the last one is where it ends)
     room(x, z, sx, sz, far) how far the picture can back off from a student at x, z along (sx, sz) before something tall is in between
========================================== */
import { PIER, END, ISLE, landD, onPier, CAROUSEL, WHEEL, ZIP } from "./fairPlan.js?v=1";
import { on, ASHORE } from "./fairRide.js?v=1";
import { TRACK } from "./fairKart.js?v=1";
import { SLIDE, SWINGS, BAND } from "./fairRides.js?v=1";
/** How far down the beach you can go: the ground is 24 under the grass there, and the sea starts at 46. */
export const SHORE = -16;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), D2R = Math.PI / 180;

/* ---------- what stands there and is wide: straight-sided [x0, x1, z0, z1, tall], round [x, z, r, tall], and long and thin [half its thickness, [x, z], [x, z], ...]. tall: the picture stays on this side of it ---------- */
const both = (l) => l.flatMap(([a, b, ...m]) => [[a, b, ...m], [-b, -a, ...m]]);
const BOXES = [
    // the booths, west and east of the walk: each with its counter, and the crates behind
    [-396, -190, 654, 906, 1], [190, 382, 654, 906, 1], [212, 384, 430, 638, 1], [-350, -220, 380, 488, 1], [-382, -210, -178, 20, 1], [212, 384, -178, 20, 1], [-392, -186, -452, -190, 1], [186, 384, -452, -190, 1],
    [382, 450, 676, 740], [382, 430, 842, 906], [-430, -382, 842, 906], [-430, -382, 684, 742], [-430, -376, -54, 20], [376, 430, -48, 16], [382, 448, -266, -206], [-430, -386, -396, -334],
    [-168, -114, 608, 692], [114, 166, 450, 526],                                                   // the two carts
    [-272, 272, -976, -606, 1],                                                                     // the big wheel, inside its fence
    [-880, -478, -230, 326], [-486, -466, 130, 158], [-486, -466, 278, 306],                        // the karts' pit and garage, and the posts of its gate
    [478, 702, -172, 58], [700, 1424, -172, 902], [484, 702, 306, 902], [672, 702, 50, 310],        // the course
    [ZIP.x - 124, ZIP.x - 20, ZIP.z - 78, END.z1],                                                  // the deck the line lands on
];
const ROUNDS = [
    [CAROUSEL.x, CAROUSEL.z, 154, 1], ...both([[-108, -92]]).slice(0, 0), [-100, 30, 12], [100, 30, 12], [-100, 398, 12], [100, 398, 12],
    [WHEEL.x - 206, -562, 22], [WHEEL.x + 118, -576, 24], [WHEEL.x + 204, -552, 20],
    [SWINGS.x, SWINGS.z, 190], [SLIDE.x, SLIDE.z, 118, 1], [BAND.x, BAND.z, BAND.r + 8, 1],
    [ZIP.x + ZIP.off, ZIP.z, 66], [ZIP.x + ZIP.off + 124, ZIP.z - 26, 62],
];
const LINES = [];
void BOXES; void ROUNDS; void LINES; void onPier; void ISLE; void PIER; void TRACK; void landD; void on; void ASHORE; void clamp; void D2R;
