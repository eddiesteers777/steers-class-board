/* ==========================================
   Anchor Board — the harbor with its ferry in it (Dec 24 2026, QUEUE 375, Anchor Harbor piece 2): the one thing js/town3d.js adds for the dock (js/harbor.js), the kiosk, the
   ferry, its wake (js/ferryWake.js) and the ride off and back (js/rideCourse.js). On the town's map.

   await makePort(T, { S, names, level, rest, calm, home }) -> { everything js/harbor.js makeHarbor() gives (group, moves, hide, lights, shines, foam, set, sign, tier, end), and
     water(sea)     the sea, once it is made (js/seaWater.js; give makeSea port.foam). Before that the ferry lies still.
     tick(dt, t)    every picture, after the sea's own tick
     set({ running, home })   running: false on a day My Path is closed: the ferry tied up, no gangway, the chain across the dock. home: it has come back, so it lies bow to the land
     board(k, from) k 0 to 1 of the ferry leaving with you on it (js/rideCourse.js LEAVE s): moves the ferry and gives the camera { x, y, z, yaw, pitch, fov } on the hall's map, as js/hall3d.js
                    wants it. from: where you looked from, the same kind of camera (left out: beside the gangway). board(null): all back at the dock
     land(k, to)    the same for coming in (ARRIVE s); to: where you will stand (left out: js/townMap.js LANDED, looking at the town). Leave it at 1, or land(null), and it is moored
     aboard(mesh)   the student's own body on the foredeck, seen while coming in (null: nobody)
     lamp()         the ferry's lantern now, [x, y, z, size, color], for one more place in the halos (it moves)
     tall(yes)      a picture taller than it is wide: the cameras stand elsewhere }
========================================== */
import { makeHarbor, BOARD } from "./harbor.js?v=14";
import { makeBoat } from "./ferryWake.js?v=14";
import { camera, toHallView } from "./rideCourse.js?v=14";
import { BERTH, LANDED, SEA, toTown } from "./harborPlan.js?v=14";
const still = { lift: () => SEA }, clamp = (v) => Math.min(1, Math.max(0, v)), soft = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
/** A camera on the hall's map as a place and what it looks at, on the town's. */
function townView(c) { const [x, z] = toTown(c.x, c.z), d = 300 * Math.cos(c.pitch || 0), [tx, tz] = toTown(c.x - Math.sin(c.yaw) * d, c.z - Math.cos(c.yaw) * d); return { p: [x, c.y, z], t: [tx, c.y + 300 * Math.sin(c.pitch || 0), tz], fov: c.fov }; }
export async function makePort(T, { S, names, level = 0, rest = async () => {}, calm = false, home = false, running = true }) {
    const H = await makeHarbor(T, { S, names, level, rest }), boat = makeBoat(T, { S, names, level, calm }); H.group.add(boat.group); H.moves.push(boat.group); H.hide.push(boat.group); await rest();
    let sea = still, t = 0, ride = null, inn = home, high = false;
    function lie() { const q = ride ? boat.at(ride.way, ride.part, ride.k, sea, t) : boat.tie({ ...BERTH, yaw: inn ? Math.PI : 0 }, sea, t); return q; }
    const states = () => { const k = ride ? ride.k : 0; H.set(!ride ? { away: false, up: 0 } : ride.part === "leave" ? { away: k > 0.04, up: soft((k - 0.12) / 0.2) } : { away: k < 0.985, up: 1 - soft((k - 0.72) / 0.26) }); };
    const show = (way, part, k, o) => { ride = { way, part, k: clamp(k) }; states(); const q = lie(); H.tick(0, t, q.y - SEA); return toHallView(camera(way, part, ride.k, q, { tall: high, ...o })); };
    H.set({ running }); lie();
    return {
        ...H, boat, water(s) { sea = s || still; lie(); }, sign(m) { H.sign(m); boat.sign(m); }, aboard: boat.aboard, lamp: boat.lamp, tall(yes) { high = !!yes; },
        set(s = {}) { if (s.home != null) inn = !!s.home; if (s.running != null) H.set({ running: !!s.running }); lie(); },
        tick(dt, now) { t = now; const q = lie(); H.tick(dt, now, q.y - SEA); },
        board(k, from) { if (k == null) { ride = null; states(); lie(); return null; } return show("out", "leave", k, { from: from ? townView(from) : { p: [BOARD.x - 6, 97, BOARD.z], t: [BERTH.x + 40, 62, BERTH.z + 20] } }); },
        land(k, to) { inn = true; if (k == null) { ride = null; states(); lie(); return null; } return show("home", "arrive", k, { via: [6, 97, BERTH.z + 24], to: to ? townView(to) : { p: [LANDED.x, 97, LANDED.z], t: [LANDED.x, 92, LANDED.z - 300] } }); },
        tier(k) { H.tier(k); boat.tier(k); }, end() { boat.end(); H.end(); },
    };
}
