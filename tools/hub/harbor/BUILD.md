# Anchor Harbor: how it is built (Dec 23 2026)

Eddie wants the Student hub's 3D world to come from the main lobby. His words: "I added a main lobby. It needs to be brought into this but the lay out of the doors can
be change a bit and the exterior for the main lobby to be there and then everything come from it and it all make sense ... pushing the lighthouse and all the small islands
for the my path away and then when they walk out of the lobby there is a boat that takes them to the lighthouse ... use what we have but don't let it limit your creativity ...
be detail. Make it great." He saw the mock-up pictures and said: "Go. Also, the inside of where doors and such should make sense to the exterior. It should all make sense."

Pictures he approved: `/mnt/project-files/steers-class-board/lobby-hub-mockups-2026-12-23/*.jpg` (exact paths: town-1-aerial, town-2-out-the-doors, town-3-the-lobby, town-4-the-dock,
town-5-closed, town-6-ferry-off, lobby-2-new, ride-1-boarding, ride-2-halfway, ride-4-landing, ride-5-aerial). The real thing must look at least that good.
Mock code to reuse freely: `tools/hub/world-mock/` (town/, lobby/, ride/). It is thrown away at the end, so nothing in js/ may import from it.

## The one rule: `js/townMap.js`
Every number shared by an inside and an outside is there, tested by `node tools/hub/town-map.test.mjs`. Read it first, whole. Never copy a number out of it; import it.
If a number in it is wrong for you, do not work round it: change it only if you must, keep the test green, and say so in your report.
What changed from the mock-ups because of his note:
- The curved wall you face in the lobby IS the front of the building. BAYS is its seven pieces, inside and out. You look out of the front, toward the harbor.
  Inside, left to right: Wardrobe door, window, My work desk, the week's board, Ferry door, window, Arcade door. Outside the same pieces stand mirrored: Arcade side west, Wardrobe side east.
- So from outside the lobby has a BOWED front with three doors, two tall windows, a navy panel with a brass letter slot where the My work desk is, and the clock tower and the
  big MAIN LOBBY sign over the middle (the board's back). A ring of white columns (COLUMNS) carries its roof. No door anywhere else, because there is none inside.
- The Arcade building IS the hall: same width, length and rooms; its one front door (hall stop "town", was "ward") opens on the square. The lighthouse door is gone. Its high windows
  (js/hallWins.js) are the same ones inside and out and really look over the harbor.
- The Wardrobe is the same room moved FAR along the same map, its own door facing the Arcade's across the square, two windows by the door (WARD_WINS) inside and out.
- The lighthouse is 6200 out to sea (LIGHT), straight ahead of the square. A ferry goes there.

## Rooms and how you get about
- Main lobby: its own page and canvas (js/lobbyPage.js, js/lobbyRoom.js). Tap a door.
- The walking engine js/hall3d.js: rooms `hall`, `town`, `ward` on ONE map (the hall's). `ROOMS` and `WAYS` in js/hallStops.js. The town is in the middle; both pairs of doors open onto it and
  what is behind an open door is drawn live, as today.
- My Path: its own page and canvas (js/pathPage.js, js/path3d.js), the lighthouse, its landing, the ferry, the islands, and the town as a low skyline far off.
- One 3D canvas at a time. Between pages a picture card covers the change (the coordinator of this build makes that: hub.js).

## Contracts
**Town room** `js/town3d.js`: `openTown(T, o)`, o as js/hall3d.js gives rooms today (`{ ren, rank, env, C, calm, you, store, rest, ink, hear }`), resolves to the same room contract js/coast3d.js
gives the hall now (`{ scene, only, tier(k), stops, land, crew, tick(dt, t, P, at), dim, end, warm(), dress(you), under(x, z), info() }`), everything on the HALL's map (a world group turned and
moved like coast3d's, town map inside it). `land` = townMap `floor(solids)`. `stops` = `ROOMS.town.stops` (drop "ferry" and "lob-ferry" when `you.sea === false`: a class with no My Path).
`at.open`: a list of the ids in WAYS whose doors are open now (["town"], ["ward"], ...); `at.here`: you stand in the town. The town keeps a colour-less "hole" mesh for each of the two doorways
(as coast3d's `hole`) and shows the one whose door is open. While `!at.here` it draws only what can be seen through that door, cheaply.
`you.live` (words or ""): the "Now" banner on the lobby. `you.walk` (falsy: the ferry is not running today: board, rope over the gangway, lamps out). `you.shut` (the Wardrobe is closed; the doors show it).
`board(k)`: k 0..1 of the ferry leaving with you on it: moves the ferry and returns the camera `{ x, y, z, yaw, pitch }` on the hall's map. `board(null)` puts it all back.
**Building kits**: `js/townLobby.js` `townLobby(uv, { sea })` and `js/townFronts.js` `townFronts(uv)` return a `kit()` (js/townKit.js) on the TOWN's map: `{ b (bag), faces, flags, rooms, shines, lights, solid, plants? , far? }`.
Each file also exports `art(names, o)` that paints its signs on a js/hallKit.js `sheet` and returns the uv map the kit wants. No scene, no lights, no T needed.
**Ferry** `js/ferry.js`: `ferry()` -> kit with its middle at 0,0,0 on the waterline, bow to +z, plus `{ deck: { x, y, z } (where a passenger stands), gang (which side) }`; and `makeWake(...)`. Shared by town3d and path3d: ONE mesh for solids if at all possible.
**Doors** `js/hallDoors.js` (DONE, see its header): `makeDoors(T, { C, calm, id, at: { x, z, yaw }, sub, day })`: at = the middle of the doorway in the wall face on the SIGN's side, and the way that face looks; the wall is 16 thick, the leaves hang
in its middle and swing away from the sign's side. `porch(K, C, lamps, id, at)`, `pairOf(C, id, day)` (a shut pair as one still shape, middle at 0,0,0, looking to +z). LOOK ids: `town` (in the hall, sign "Town square"), `ward`, `arcade`, `ferry`, `work`, `lobby`.
The lobby's signs have a small second line (`sub`, e.g. "across the square \u203A") and `day: true` (daylight in their windows). Colours of a door are the same on both of its sides.
**Engine** js/hall3d.js: WAYS-driven. `openHall` option `start: { room, x, z, yaw }` (hall's map) begins in any room, loading it first; `api.sail()` -> promise: walks you aboard and plays `board(k)` over 3 s (skipped with less motion).
`api.shut(on, id)`, `api.room` ("hall" | "town" | "ward").
**My Path**: `openPath` option `arrive: true` begins on the ferry coming in (about 4 s, `skip()` ends it), then you stand on the landing facing the lighthouse; spot kind `ferry` at the landing replaces `arcade`;
`depart()` -> promise (3 s) then the page calls `left("ferry")`. The room's big doors look at the landing, and its sign says "Ferry to town".

## Who builds what (Dec 24, 12:35 AM CST)
The anchor-board-build channel, each on its own branch off `claude/project-thread-4nsajh`:
- Piece 1, branch `harbor-town`: js/town3d.js, js/townLobby.js, js/townFronts.js, js/townSquare.js, js/townKit.js (small builders, already here for you). Town room, square, and the outsides of all three buildings.
- Piece 2, branch `harbor-ferry`: js/ferry3d.js (called js/ferry.js above), js/harbor.js, js/ride.js. Dock, kiosk, ferry, wake, `board(k)`, the crossing.
- Piece 3, branch `harbor-lobby`: js/lobbyRoom.js, js/lobbyBoard.js, js/lobbyDesk.js if wanted, css/lobby.css.
The hub-around-the-lobby thread, on `claude/project-thread-4nsajh`:
- Piece 0: js/townMap.js, js/hallStops.js, js/hallWins.js, js/hallDoors.js (everyone else reads these; say what you need changed).
- 4 and 6: js/hall3d.js, all other js/hall*.js and js/ward*.js. 5: js/coast*.js, js/path*.js, js/seaWater.js, js/outside*.js (additive changes from pieces 1 and 2 are fine: say so). 7 and 8: js/hub.js, js/lobbyPage.js, tests, the one version bump.
The lobby room's inside shape is agreed with its outside: every bay has the same high strip of glass (sill y 262, head y 356), and so do the side walls; the two window bays also have a tall window y 44 to 236, 104 wide,
in their middle; the back wall has no door and no window. Inside is piece 3, outside is piece 1, so neither changes this alone.
What piece 3 gives js/lobbyPage.js: `openLobby` as today with bays by townMap's ids (arcade, ferry, work, ward, board), option `from: id` and call `enter(id)` (start at that door looking in, then swing round to the home view),
`path: false` (the ferry bay is a plain wall), and `export const VIEW` (where the picture in its windows is taken from; it loads art/harbor/lobbyview.webp, or seaview.webp until there is one).

## House rules
- Edit ONLY the files you own. No edits to js/hub.js or hub.html on a piece branch.
- Never change a `?v=` number. Import an existing module with exactly the number the rest of js/ uses for it now (`grep -rhn "name.js?v=" js`): two numbers make two copies of it. New files are `?v=1`.
- Pure ES modules, no build step, no new libraries, no fetches, nothing saved. Match the way these files are written: dense lines, plain-word comments that say why. A header comment on each new file (date, QUEUE 374, what it is).
- Students are 11 to 14 on slow Chromebooks. Limits at eye level in the town: 100 draws, 420k triangles High, 320k Medium, 220k Low; through an open door on top of the room you're in: 45 draws, 110k triangles. My Path: no more than today + 10%.
  Merge what stands still; use js/onlySeen.js; leave out what is far (userData.reach); `rank`/`tier` for detail.
- Words students read: short, plain, no names of other games or products, no student data. Less motion (`calm`) is honoured everywhere. Colour is never the only sign.
- No browser without the queue: three Chromium at once on this machine, everyone shares them. Copy how `tools/hub/hall/cam.sh` waits (flock on /tmp/hall-cam/1..3) and use the args in cam.mjs. `require('playwright')` works; Chromium is installed.
  Software rendering is slow: take only pictures you will look at, 1280x720, dpr 1. Look at every picture yourself (Read), up close and from far, day-to-day eye level first. Fix what looks wrong.
- Your bench page and shot script go in `tools/hub/harbor/<your piece>/`. Pictures go in /tmp/harbor/<your piece>/, never in the repo.
- Done means: it runs with no console errors, you looked at the pictures, the numbers are under the limits, and your tests pass. Say plainly what is not done or not checked.
- Report (under 350 words): files, what each exports, numbers measured, picture paths worth seeing, anything another piece must know, anything unfinished.
