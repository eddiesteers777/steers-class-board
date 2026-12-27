/* ==========================================
   Anchor Board — Fairwinds in 3D (Dec 24 2026, QUEUE 387): the fair's island, walked with the student's own character. The walking itself is js/walk3d.js (Dec 26, QUEUE 400: Harbor Park alone uses it too); this says what is
   the fair's own. The world is js/fairWorld.js, where you can walk js/fairFloor.js, the places js/fairPlaces.js, the numbers of the ride js/fairRide.js, the page round it js/fairPage.js.
   openFair(box, o) -> walk: js/walk3d.js openWalk says what both are.
========================================== */
import { openWalk } from "./walk3d.js?v=2";
import { ZIP } from "./fairPlan.js?v=1";
import { when, climb, chase, on as spotOn, BOARD, ASHORE, LEAVE, ARRIVE, CLIMB } from "./fairRide.js?v=1";
import { SIT } from "./fairZip.js?v=7";
import { openFairWorld } from "./fairWorld.js?v=15";
import { openFloor } from "./fairFloor.js?v=13";
import { PLACES } from "./fairPlaces.js?v=3";

export const FAIR = {
    open: openFairWorld, far: 22000, floor: (w) => openFloor(w.solid), places: PLACES,
    start: { x: 4, z: 1204, yaw: Math.PI }, turn: 0.045, to: [0, -528], see: [[4, 1204], [0, 960]], flag: { y: 190, out: 60, big: 1.8 },   // a few steps on from where the line lets you off, up the pier: there the picture behind them has come through the hoop and past the posts too, and has the whole way to the gate in it
    /** How big a place is to a tap: tapping the thing itself walks up to it, like tapping the ground in front of it. [how high its middle is, how far round]. The track and the course: their gates. */
    bulk: { carousel: [120, 140], wheel: [260, 250], swings: [150, 170], slide: [180, 110], band: [90, 90], bell: [130, 60], zip: [220, 90] }, half: [110, 105], gates: ["kart", "putt"],
    ride: { ZIP, SIT, when, climb, chase, spotOn, BOARD, ASHORE, LEAVE, ARRIVE, CLIMB },
};
export const openFair = (box, o) => openWalk(box, FAIR, o);
