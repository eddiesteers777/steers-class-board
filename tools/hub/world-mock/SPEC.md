# Mock-up brief: the Student hub around the main lobby (Dec 23 2026)

MOCK-UPS ONLY. Nothing here changes the live site. Work only under tools/hub/world-mock/ (your own subfolder) and write pictures to the output folder you are given.
Do not edit js/, css/, *.html at the repo root, QUEUE.md or anything else. Do not commit or push. Import the site's real modules from /js/... (read-only reuse).

## Eddie's ask (his words)
"I added a main lobby. It needs to be brought into this but the layout of the doors can be changed a bit and the exterior for the main lobby to be there and then
everything come from it and it all make sense. So the arcade have the doors for the wardrobe and the my path won't make sense anymore ... pushing the lighthouse and all
the small islands for the my path away and then when they walk out of the lobby there is a boat that takes them to the lighthouse ... use what we have but don't let it
limit your creativity ... Make it great."

## The vision ("Anchor Harbor": one town, one front door)
- Students still start INSIDE the main lobby (js/lobbyRoom.js today: curved wall, the week's board in the middle, a door each side). The lobby now has a real outside:
  a grand harbor-hall building (navy siding, white columns and trim like the Arcade, a portico, a clock tower with the gold ring-anchor logo, warm windows, a "Main Lobby" sign).
- Out the lobby's big front doors is the TOWN SQUARE (today's compass-rose plaza, grander: lamps, benches, flags, palms, flower beds, a notice kiosk).
  - Arcade: its own building on the WEST side of the square, ONE front door facing the square (no more doors to the Wardrobe or to the lighthouse inside the hall).
  - Wardrobe: its own shop front on the EAST side of the square (purple, striped awning, display window).
  - Harbor: straight ahead (south) past a seaside promenade: a dock with a gateway arch, a ticket kiosk "Ferry to My Path", and the FERRY at its berth
    (a small, friendly harbor launch: wooden hull, white cabin/awning, lantern, flag, navy and gold, the anchor ring on the bow; today's rowboat in js/coastWalk.js grown up).
  - My work: stays inside the lobby (an "assignment desk"/mail slots) because it is a list, not a place, and it never closes.
- The LIGHTHOUSE + every My Path island are pushed far out to sea (LIGHT_Z = 6200 town units). From town you see the lighthouse small on the horizon, beam turning.
  The ferry ride (~10 s, skippable) crosses open water: the town shrinks behind, the lighthouse and its islands grow ahead. The lighthouse's doors face its own landing.
  Coming back: the ferry back to the harbor, then walk into the lobby (or straight to another building).
- Teacher control stays obvious and physical: a closed building has its doors shut with a navy "Closed for now" board hung on them; the ferry shows "Not running today"
  and stays tied up; "Now: Join live notes" hangs as a glowing banner over the lobby doors.
- Speed: the town and the lighthouse world are never drawn in full at the same time. From town the lighthouse is a cheap far shape; the islands are only built during the ride.

Places, in numbers: tools/hub/world-mock/layout.js. Use them.

## Look
Match what is live now (pictures: /mnt/project-files/steers-class-board/arcade-outside-2026-12-23/final/, /mnt/project-files/steers-class-board/my-path-new-look-2026-12-23/):
the coast's own light, sea, sky, beach, grass, palms, boardwalk wood, lanterns, bunting. Brand: navy #081B45, amber #F2B33D, light blue #B9D3EE. Fonts: Bricolage Grotesque / Instrument Sans.
Golden-hour / late-afternoon light reads best. Premium, warm, clear. Kids are 12-14: inviting, not babyish.

## Reuse (read these before making anything)
js/coast3d.js (the outside world, openCoast), js/coastMap.js, js/coastLand.js (island(), building()), js/coastTower.js (tower()), js/coastWalk.js (walkway, decks, lookout,
arches, gateway, rowboat, lights), js/coastLight.js, js/coastSkin.js, js/seaWater.js, js/outsidePlants.js + js/outsidePlantSpots.js, js/coastLife.js, js/hallDoors.js,
js/lobbyRoom.js, js/lobby3d.js, js/pathMap.js, js/pathWorld.js, js/pathLand.js, js/pathIsles.js, js/path3d.js, js/shape3d.js, js/stage3d.js, js/vendor/three*.js.
How pictures are taken today: tools/hub/hall/cam.mjs + cam.sh (Chromium with SwiftShader; ONLY 3 browsers at a time on this 4-core machine: always go through a
flock like cam.sh does, lock dir /tmp/hall-cam), tools/hub/hall/bench.html, tools/path/page.html. Playwright and Chromium are installed: require('playwright') works,
chromium.launch() with the args cam.mjs uses. Serve the repo root with a tiny static server as cam.mjs does.

## Pictures
1600 x 900 (a Chromebook-ish 16:9), JPEG quality ~85, deviceScaleFactor 1 for checks you look at yourself, 2 only for finals if it renders in reasonable time.
Look at every final picture yourself (Read tool) before reporting; redo anything that looks broken, floating, clipped, empty or ugly. No students' real names anywhere:
use the made-up names the benches already use. No text in pictures except signs that belong in the world.
Report back: the list of final picture paths, one line each on what it shows, and anything you could not make work.
