/* Mock-up only (Dec 24 2026, not hosted, not used by the site). Fairwinds: a separate island that looks like a seaside fair. Eddie: "add a go cart and put put place that is a
   separate island ... Maybe it can have carnival games too. It could look like a fair."
   Units as everywhere in the hub's 3D: a student stands about 97 tall (so about 62 to a meter). The fair's own map: 0, 0 is the middle of the island, x right on a map (east), z toward its pier (south).
   Every piece reads its places from here, so they fit together. Zones are boxes { x: [west, east], z: [north, south] }: a piece stays inside its own. */
export const NAME = "Fairwinds";
/** The island's block of land: middle, half sizes, how round its corners are. landD: how far (x, z) is from its shore, under 0 on it; the beach is the last 78. */
export const ISLE = { x: 0, z: 0, hx: 1620, hz: 1220, r: 420 };
/** The way in: a zip line from the end of the town's seaside walk (Eddie: "make the way you get to it a zip line"). It lands on the wide end of a pier in the south; the gate is at the top of it. */
export const PIER = { x: 0, w: 74, z0: 1090, z1: 1420 }, GATE = { x: 0, z: 960, half: 150 };
/** The zip line's two stations (zip.js), one at the pier's end and one in town, facing each other. x: right of the pier, so the gate is straight ahead as you fly in. z: this one; far: the town's, on the fair's map (far.js TOWNSTOP says where that is in town). off: how far each line
    is from the middle. high, low: the launch deck and the landing deck. hang: the line over a rider's feet. sag: how far it dips in the middle. END: the wide end of the pier the station stands on. */
export const ZIP = { x: 170, z: 1540, far: 2719, off: 72, high: 300, low: 30, hang: 150, sag: 44 }, END = { x0: -76, x1: 432, z0: 1410, z1: 1690 };
/** The midway: one wide walk from the gate north to the big wheel, round the carousel. Booths stand along both sides with their counters facing the walk. */
export const MIDWAY = { x: 0, half: 165, z0: -420, z1: 960 }, BOOTH = { w: 250, d: 190, front: 185, z: [780, 500, -40, -320] };
export const CAROUSEL = { x: 0, z: 215, r: 150, plaza: 330 };
export const WHEEL = { x: 0, z: -760, r: 345, hub: 410, plaza: 340 };
/** Go-karts take the west side, putt-putt the south-east, the lighthouse slide and the swings the north-east. */
export const ZONES = {
    kart: { x: [-1420, -480], z: [-900, 900] },
    putt: { x: [480, 1420], z: [-160, 900] },
    rides: { x: [480, 1420], z: [-960, -230] },
};
/** Side walks off the midway to each zone's way in: { a, b, w: half as wide }. */
export const WALKS = [
    { a: [-300, 215], b: [-490, 215], w: 62, to: "kart" }, { a: [300, 215], b: [490, 215], w: 62, to: "putt" },
    { a: [250, -600], b: [560, -560], w: 58, to: "rides" }, { a: [0, 900], b: [0, 1100], w: 120, to: "pier" },
];
export const DOORS = { kart: [-490, 215], putt: [490, 215], rides: [560, -560] };
const smooth = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
export function landD(x, z) {
    const qx = Math.abs(x - ISLE.x) - (ISLE.hx - ISLE.r), qz = Math.abs(z - ISLE.z) - (ISLE.hz - ISLE.r), b = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - ISLE.r, calm = 1 - 0.8 * smooth((z - 900) / 200) * smooth((420 - Math.abs(x)) / 160);
    return b + calm * (17 * Math.sin(x * 0.0071 + z * 0.0052) + 9 * Math.sin(x * 0.019 - z * 0.015 + 1.3));
}
/** Paved by the base (stone): the midway, the two plazas and the side walks. */
export const onPave = (x, z, pad = 0) => (Math.abs(x) < MIDWAY.half + pad && z > MIDWAY.z0 - pad && z < MIDWAY.z1 + pad) || Math.hypot(x - CAROUSEL.x, z - CAROUSEL.z) < CAROUSEL.plaza + pad || Math.hypot(x - WHEEL.x, z - WHEEL.z) < WHEEL.plaza + pad
    || WALKS.some(({ a, b, w }) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < w + pad; });
/** The booths: { id, x, z, yaw (degrees: the way the counter faces) }. */
export const BOOTHS = BOOTH.z.flatMap((z, i) => [{ id: "w" + i, x: -(BOOTH.front + BOOTH.d / 2), z, yaw: 90 }, { id: "e" + i, x: BOOTH.front + BOOTH.d / 2, z, yaw: -90 }]);
export const onPier = (x, z, pad = 0) => (Math.abs(x - PIER.x) < PIER.w + pad && z > PIER.z0 - pad && z < PIER.z1 + pad) || (x > END.x0 - pad && x < END.x1 + pad && z > END.z0 - pad && z < END.z1 + pad);
