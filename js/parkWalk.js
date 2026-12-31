/* ==========================================
   Anchor Board — Harbor Park by itself, walked with the student's own character (Dec 26 2026, QUEUE 400). The walking is js/walk3d.js, the same as at the fair; the world js/parkWorld.js; the places js/parkPlaces.js; where you
   can walk js/townMap.js floor(), the very floor the park has in the town, with its two lanes shut. The page round it is js/parkPage.js.
   openPark(box, o) -> walk: js/walk3d.js openWalk says what both are. Its places and its student are on the hall's map (js/townMap.js toHall), as the world is.
========================================== */
import { openWalk } from "./walk3d.js?v=2";
import { openParkWorld, solid } from "./parkWorld.js?v=6";
import { floor, toHall, toTown, ARCADEBOX, BAYBOX, WARDBOX, LOBBYBOX } from "./townMap.js?v=20";
import { ARENA, BOWL, RIDGE } from "./parkMap.js?v=16";
import { BANNERS } from "./bowlIsle.js?v=4";
import { BANNERS as NORTH } from "./ridgeIsle.js?v=1";
import { PLACES, START } from "./parkPlaces.js?v=3";

/** What is tall enough to come between the student and the picture behind them, on the town's map. */
const HIGH = [ARCADEBOX, BAYBOX, WARDBOX, LOBBYBOX, { x0: ARENA.x - ARENA.door.out - 6, x1: ARENA.x, z0: ARENA.z - 184, z1: ARENA.z + 184 }, { x0: BOWL.x, x1: BOWL.x + BOWL.door.out + 6, z0: BOWL.z - BOWL.door.w - 60, z1: BOWL.z + BOWL.door.w + 60 }, ...BANNERS.map(([, x, z]) => ({ x0: x - 14, x1: x + 14, z0: z > BOWL.z ? z - 6 : z - 106, z1: z > BOWL.z ? z + 106 : z + 6 })), { x0: RIDGE.x - RIDGE.door.w - 60, x1: RIDGE.x + RIDGE.door.w + 60, z0: RIDGE.z, z1: RIDGE.z + RIDGE.door.in + 20 }, ...NORTH.map(([, x, z]) => ({ x0: x > RIDGE.x ? x - 6 : x - 106, x1: x > RIDGE.x ? x + 106 : x + 6, z0: z - 14, z1: z + 14 }))], ROUND = [...[ARENA, BOWL].map((q) => [q.x, q.z, q.rz + 20, q.rx + 20]), [RIDGE.x, RIDGE.z, RIDGE.rx + 20, RIDGE.rz + 20]], IN = 12;
/** js/townMap.js floor() as js/fairFloor.js says one. */
export function parkFloor() {
    const F = floor(solid, 20), town = F.town;
    return {
        slide: (p, dx, dz) => F.slide(p, dx, dz), town, ok: (x, z) => F.open(x, z),
        stand(x, z) { const q = F.stand(x, z); return { ...q, d: Math.hypot(q.x - x, q.z - z) }; },
        way(ax, az, bx, bz) { const b = F.stand(bx, bz); return town.route(toTown(ax, az), toTown(b.x, b.z)).slice(1).map(([x, z]) => toHall(x, z)); },
        /** How far the picture can back off from (x, z) along (sx, sz) before something tall is in between. */
        back(hx, hz, hsx, hsz, far) {
            const [x, z] = toTown(hx, hz), sx = hsz, sz = -hsx; let d = far;
            for (const b of HIGH) { let lo = -Infinity, hi = Infinity; for (const [p, s, u, v] of [[x, sx, b.x0 - IN, b.x1 + IN], [z, sz, b.z0 - IN, b.z1 + IN]]) { if (Math.abs(s) < 1e-6) { if (p < u || p > v) lo = Infinity; continue; } const q = (u - p) / s, r = (v - p) / s; lo = Math.max(lo, Math.min(q, r)); hi = Math.min(hi, Math.max(q, r)); } if (lo > 0 && lo < hi) d = Math.min(d, lo); }
            for (const [cx, cz, rx, rz] of ROUND) { const a = [(x - cx) / rx, (z - cz) / rz], e = [sx / rx, sz / rz], q = e[0] * e[0] + e[1] * e[1], w = a[0] * e[0] + a[1] * e[1], c = w * w - q * (a[0] * a[0] + a[1] * a[1] - 1); if (c > 0) { const u = (-w - Math.sqrt(c)) / q; if (u > 0) d = Math.min(d, u); } } return d;
        },
    };
}
const turned = (yaw) => yaw - Math.PI / 2, here = ([x, z]) => toHall(x, z);
export const PARK = {
    open: openParkWorld, floor: () => parkFloor(), start: { x: here([START.x, START.z])[0], z: here([START.x, START.z])[1], yaw: turned(START.yaw) }, turn: START.turn, to: here([81, -2400]), see: [here([START.x, START.z])], flag: { y: 176, out: -4, big: 1.4 }, ride: null,
    places: PLACES.map((p) => { const [x, z] = here([p.at.x, p.at.z]); return { ...p, at: { x, z, yaw: turned(p.at.yaw) }, pin: here(p.pin) }; }), bulk: { hoops: [150, 190], kick: [150, 190], snap: [150, 190] }, half: [80, 84], gates: [],
};
export const openPark = (box, o) => openWalk(box, PARK, o);
