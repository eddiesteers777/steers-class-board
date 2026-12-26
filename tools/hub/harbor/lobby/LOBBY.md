# The lobby's new look (QUEUE 399, Dec 26 2026)

Eddie: "it's not premium", "it didn't look good like from afar when you're looking at the agenda for the day", "Avoid using the typical blue color for the thing. Just use whatever color you want to". He likes that they have to pick the day and see the agenda: that is as it was.
Branch `lobby-look`, a preview until he says to put it live. Hosting only. js/lobbyPage.js, js/hub.js and js/lobbyCore.js were not touched.

- js/lobbyBoard.js: today is big and on the left, the week on the right, on dark lacquer. js/lobbyShell.js: the board's walnut and brass cabinet (its bulbs are gone), the desk under it, a honey glass dome in place of the night sky, bottle green walls, green and bronze in the floor. js/lobbySkin.js: what shiny things mirror is warm. css/lobby.css, last block: the cards, buttons and loading page in the same colors, over css/crest.css.
- **art/harbor/lobbyopen.webp** (21 KB): the room out of focus, there at once while the real one is made, and behind Simple view. To make it again: `OPTS='{"agenda":{"blank":true},"todo":" ","pet":""}' KIT=folder node room.mjs OUT open=1366x768=room`, then 960 wide, a 3 px blur, webp 60.
- js/townLobby.js: the ceiling, floor and back wall you see through the glass from the square are painted to match.
- lobbypoints.png and lobbyreef.png are saved without their empty fourth channel: the same numbers, 143 KB less. light.mjs and reef.mjs still write it, so save them again (`python3 -c "from PIL import Image;..."`, RGB, optimize) after they run.

| | Live today | New |
| --- | --- | --- |
| Draws, coming in | 48 | 48 |
| Triangles, coming in | 191,514 | 187,999 |
| Texture memory | 63.3 MB | 63.3 MB |
| Fetched | | about 120 KB less |

---

# The main lobby you walk about in (QUEUE 385, Dec 24 2026)

Eddie: "I want the main lobby area that they start in to be walkable and to get grander and better graphics and detailed", and "Make sure the aquarium is detailed and looks realistic. Use outside resources if need".
Branch `lobby-walk`. A preview until he says to put it live. Going live: merge `main`, `node tools/bump.mjs origin/main --write`, Hosting only (no rules, no server).

| File | What it is |
| --- | --- |
| js/lobbyRoom.js | puts the room together, draws it, looks and walks; what the page talks to |
| js/lobbyShell.js | every shape in it, its lamps, and what can't be walked through. Pure |
| js/lobbySkin.js | what things are made of (marble, wood, leather, brass ...) and the light looked up for them |
| js/lobbyWalk.js | keys, drag, taps, the pad, what is in front of you |
| js/lobbyTank.js | the fish tank |
| js/lobbyPage.js, css/lobby.css | the page: the prompt, the pad, the phone's sheet. Simple view is as it was |
| art/harbor/lobbyskin.webp | eight surfaces, made by skins.py |
| art/harbor/lobbylight.webp, lobbypoints.png | the room's light, made by light.mjs and light.c. **Make it again after anything in lobbyShell.js or lobbyDesk.js moves** (the test says so); 150 a point took five minutes |
| art/harbor/lobbyreef.png, lobbyreefskin.webp | the reef and its light, made by reef.py then reef.mjs |
| art/harbor/lobbyfish.webp | the fish, made by fish.py |

## Not ours
The big fish in the tank is **"Barramundi Fish" by Microsoft**, from the Khronos glTF sample models (github.com/KhronosGroup/glTF-Sample-Assets, Models/BarramundiFish), **CC0 1.0**: anyone may use it, for money too, with no credit asked. fish.py redraws it from the side and thins it. Everything else in the room is made from numbers by the scripts here.

## The picture scripts
- `KIT=folder node tools/hub/harbor/lobby/room.mjs OUT NAME=WxH=WHAT` draws the room to a file and counts what it costs.
- `ESBUILD=... node tools/hub/harbor/lobby/build.mjs OUT` puts the trial page in one folder.
- After the reef changes: `python3 reef.py WORK; GLB=BarramundiFish.glb python3 fish.py WORK; node reef.mjs WORK 160`.

## What it costs (exact counts, drawn by software; speed on a real Chromebook was not measured)
| | Before | After |
| --- | --- | --- |
| Draws, coming in | 55 | 48 |
| Triangles, coming in | 130,918 | 191,514 |
| Triangles, facing the tank from the middle | | 248,884 |
| Triangles, at the glass | | 168,073 |
| Texture memory | 70 MB | 63 MB |
| Pictures fetched | 0.13 MB | 1.1 MB before it shows, then 1.4 MB for the reef |

If moving is slow it first draws softer and flatter, then drops the reflections, then goes softer still, then gives way to Simple view.

---

# Before that: piece 3 of Anchor Harbor, the inside of the main lobby

Branch `harbor-lobby`, made from `claude/project-thread-4nsajh` 04433c88. It is a preview: nothing here is on `main`, and no `?v=` number was raised. New files are `?v=1`.

| File | What it is |
| --- | --- |
| js/lobbyRoom.js | the room, made again from js/townMap.js: BAYS, LOBBY, CORNER, SIDE, COLUMNS |
| js/lobbyDesk.js (new) | the My work desk, against the wall that has the brass letter slot outside |
| js/lobbyView.js (new) | what the windows look out on, and where the sun falls on the floor |
| art/harbor/lobbyview.webp (new, 130 KB) | a picture of the real town, all the way round, from inside the lobby |
| tools/hub/harbor/lobby/ | this note, the test, the picture scripts, the trial page |

js/lobbyPage.js, js/hub.js, hub.html, css/lobby.css, js/lobbyBoard.js and js/townMap.js were not touched.

## What js/lobbyPage.js gets
`openLobby(canvas, o)` as before, with the door ids `ward`, `work`, `ferry`, `arcade` and `board`.
- `o.from` or `enter(id)`: they come in at that door (or at the desk) and turn round to where `look()` last said.
- `through("work", done)` goes up to the desk. It never closes, whatever `shut` says.
- `path: false`: a plain wall where the Ferry door is. Checked, as is changing it while the room is open.
- `shut`: ward, ferry, arcade. `mypath` is ignored, so the page can stop sending it, and the `at.mypath` and `"mypath"` fallbacks can go.
- The room moves every place you stand 28 back (NEARER in js/lobbyRoom.js), because the wall is nearer than in the old room. If the page gets places of its own for this room, take NEARER out.

## To do when it is joined
1. **The self-start bell ringer is live on `main` (539f1eb3).** It changed js/lobbyPage.js, js/hub.js and one line of css/lobby.css (`.lb-today .lb-bell`). The room itself has nothing to do for it: it only gets `live` words. Merge `main` under the page here and keep `now.live.self`, `now.bell` and `ctx.join`.
2. Take the window picture again if the look of the town changes: `KIT=folder node tools/hub/harbor/lobby/view.mjs` (js/lobbyView.js VIEW is where it is taken from). It works in a throwaway copy and stops if js/town3d.js no longer reads as it did.
3. js/townLobby.js `floor` paints boards; the floor inside is navy tiles with a gold ring. The ceiling inside is now the honey squares that `ceil` paints. Changing `floor` to navy would finish the match.
4. Run the tests that need a browser. They were **not** run here: tools/hub/lobby-e2e.mjs (the room) and tools/hub/harbor/tour.mjs (the whole trip). lobby-e2e may name the old doors.

## What it costs
| | Before (live) | After |
| --- | --- | --- |
| Draws, room view | 61 | 55 |
| Triangles, room view | 101,910 | 130,918 |
| Texture memory | 65 MB | 70 MB |

Exact counts, from software drawing. Speed on a real Chromebook was not measured. If moving is slow the room first draws softer, then drops the reflections, then gives way to Simple view, as before.

## Checked
- `node --test tools/hub/harbor/lobby/lobby.test.mjs` (8), tools/hub/lobby.test.mjs, tools/hub/hub-style.test.mjs, tools/hub/town-map.test.mjs.
- The real page with this room in a pretend browser (jsdom): the question, a wrong and a right answer, a closed door, live notes, the board up close, a class without My Path, out by the Arcade door and back in, the desk, Simple view and back. No errors.
- Pictures at 1366x650, 1920x960 and 390x760, and going through each door.

## Not checked
A real browser, a real Chromebook, the Promethean or a phone; signed in; the join with the bell ringer.
