/* ==========================================
   Anchor Board — the places of Fairwinds, the fair's island (Dec 24 2026, QUEUE 387): what each is called, what it is, and where you stand to look at it. Numbers and words only (no page, no 3D):
   tools/hub/fair-floor.test.mjs walks to every one of them in node, and checks each name against the one painted on its sign.

   PLACES [{ id, t (the name on its sign), d (one plain line), g (the part of the fair it is in, GROUPS), c (its color), at: { x, z, yaw (radians: which way you look) }, r (this near counts as there),
             pin: [x, z] (its middle), dot: [x, z] (where its number goes on the map), kind: "zip" (the way home) | "game" (something is played there: one of js/soloGames.js, the one whose fair is this id, or at "kart" Kart Country) | "soon" (nothing to play there yet) }]    everything on the fair's map (js/fairPlan.js)
   placeOf(id) -> one of them, or null
========================================== */
import { on, BOARD } from "./fairRide.js?v=1";
import { CAROUSEL, WHEEL, ZIP } from "./fairPlan.js?v=1";
const W = -Math.PI / 2, E = Math.PI / 2, N = Math.PI, [bx, , bz] = on("fair", BOARD.x, 0, BOARD.z);
const NAVY = "#7FC4FF", GOLD = "#F2B33D", CORAL = "#FF9B6A", GREEN = "#5FE3A1", VIOLET = "#B79BFF";
/** The parts of the fair, in the order the list has them. */
export const GROUPS = [["home", "The way home"], ["midway", "The midway"], ["rides", "Rides"], ["play", "Track and course"]];
/** Two that stand close together, moved apart on the map. */
const DOT = { bell: [-168, 566], prize: [-312, 392] };
const soon = (id, g, t, c, d, x, z, yaw, pin, r = 84) => ({ id, t, d, g, c, at: { x, z, yaw }, r, pin, dot: DOT[id] || pin, kind: "soon" });
export const PLACES = [
    { id: "zip", t: "To Town", d: "The zip line back to Anchor Harbor.", g: "home", c: GOLD, at: { x: bx, z: bz, yaw: BOARD.yaw }, r: 78, pin: [ZIP.x + ZIP.off, ZIP.z], dot: [ZIP.x + ZIP.off, ZIP.z], kind: "zip" },
    soon("ring", "midway", "Ring a Buoy", NAVY, "Toss rings onto rows of buoys.", -118, 780, W, [-292, 780]),
    soon("port", "midway", "Porthole Toss", CORAL, "Toss bean bags through a ship's round windows.", 118, 780, E, [292, 780]),
    soon("bell", "midway", "Ship's Bell", GOLD, "Swing the mallet and ring the bell at the top.", -188, 586, -1.65, [-276, 574], 60),
    soon("tide", "midway", "Rising Tide", GREEN, "Aim the water and send your boat up its ladder.", 142, 566, E, [298, 534], 72),
    soon("prize", "midway", "Prize Locker", GOLD, "The midway's prize booth.", -134, 440, -1.38, [-285, 434], 72),
    soon("jugs", "midway", "Galley Bottles", CORAL, "Knock down stacks of bottles.", -132, -84, W, [-298, -79]),
    soon("pop", "midway", "Balloon Bay", VIOLET, "Pop balloons on a big wall.", 132, -84, E, [298, -79]),
    soon("pond", "midway", "Duck Harbor", NAVY, "Scoop up floating ducks with numbers on them.", -122, -322, W, [-287, -322]),
    soon("roll", "midway", "Roll-a-Ring", GOLD, "Roll a ball up the ramp and into a ring.", 122, -322, E, [287, -322]),
    soon("carousel", "rides", "Sea Carousel", GREEN, "Ride a sea creature round and round.", 20, 422, N, [CAROUSEL.x, CAROUSEL.z], 90),
    soon("wheel", "rides", "The Big Wheel", GOLD, "See the whole island and the harbor from the top.", 0, -528, N, [WHEEL.x, WHEEL.z], 96),
    soon("swings", "rides", "Wave Swings", NAVY, "Swings that fly out in a circle.", 815, -524, 3.076, [830, -752], 80),
    soon("slide", "rides", "Lighthouse Slide", CORAL, "A slide that winds down a lighthouse.", 1040, -556, 1.85, [1205, -610], 80),
    soon("band", "rides", "Bandstand", GREEN, "A stage for class awards.", 890, -310, 1.77, [1012, -334], 64),
    { ...soon("kart", "play", "Crosstide Kart Track", CORAL, "Karts to race, and a whole country to drive in.", -436, 215, W, [-950, 0], 92), kind: "game" },   // Dec 26 (QUEUE 395): the way into Kart Country (js/kartPage.js), which js/hub.js opens
    { ...soon("putt", "play", "Castaway Greens", GREEN, "Mini golf. Bank Shot is played at the crab's hole.", 548, 215, E, [950, 400], 92), kind: "game" },
];
export const placeOf = (id) => PLACES.find((p) => p.id === id) || null;
