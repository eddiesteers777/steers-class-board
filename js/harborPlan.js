/* ==========================================
   Anchor Board — where the harbor and the ferry's way are (Dec 24 2026, QUEUE 375, Anchor Harbor piece 2). The town's numbers are js/townMap.js's own and are only passed on;
   here is what the ferry needs besides: where the kiosk and the chain stand, the lighthouse's landing, and the way across. Everything js/harbor.js and js/ride.js know about
   places comes through this file. Units: a student is 97 tall. Town map: +z is out to sea, toward the lighthouse. Numbers only (tools/hub/harbor/course.test.mjs).
========================================== */
import { DOCK, BERTH, LIGHT, LANDED, PROMENADE, SQUARE, ISLE, LOBBYBOX, ARCADEBOX, BAYBOX, WARDBOX, BOWED, COLUMNS, landD, heightAt, fromPath, toPath, toHall, toTown, toHallYaw } from "./townMap.js?v=10";
export { DOCK, BERTH, LIGHT, LANDED, PROMENADE, SQUARE, ISLE, LOBBYBOX, ARCADEBOX, BAYBOX, WARDBOX, BOWED, COLUMNS, landD, heightAt, fromPath, toPath, toHall, toTown, toHallYaw };
/** The height of the water on every map of the outside (js/pathIsles.js SEA). The dock's boards and the ground are at 0. */
export const SEA = -46;
/** The ticket kiosk's middle, on its own deck on the dock's west side; the two arches of lanterns; and the chain, hung in the second of them, when the ferry isn't running. */
export const BOOTH = { x: -DOCK.w - 37, z: DOCK.gate + 86 }, ARCHWAYS = [DOCK.gate + 144, BERTH.z - 42], CHAINED = ARCHWAYS[1];
/** The lighthouse's landing, on My Path's own map (the tower at 0, 0, its door toward -z, which is toward the town), inside the wedge js/pathMap.js keeps free of islands:
    a round deck, then a straight stage toward the town, open on its +x side, where the ferry lies with its bow to the lighthouse. js/coast*.js and js/path*.js build it. */
export const LANDING = { deck: { x: 0, z: -640, r: 84 }, stage: { x: 0, z0: -712, z1: -960, half: 40 }, gate: { x: 0, z: -398, half: 54 } }, MOORED = { x: 112, z: -846, yaw: 0 };
