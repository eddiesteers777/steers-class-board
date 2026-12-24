# Piece 2: the harbor and the ferry, and how to join them

Branch `harbor-ferry`, with `claude/project-thread-4nsajh` 0ce0045c merged in. **0ce0045c took this branch at b455beac, where js/rideFar.js is missing an import, so the ride never opens there. Merge this branch again.** Nothing here is on any page yet, and no `?v=` number was raised: every new file is `?v=1`.

| File | What it is |
| --- | --- |
| js/harborPlan.js | the numbers of this piece, read from js/townMap.js |
| js/harbor.js | the dock, the gateway, two arches, the kiosk, the gangway, the mooring lines, the chain and board for a closed day |
| js/ferry3d.js | the ferry. **It replaces the interim file of the same name.** `ferry()` and `makeWake()` are kept as js/coast3d.js calls them |
| js/ferryWake.js | how it floats, its foam, and `makeBoat()`: both together |
| js/rideCourse.js | where it is and where the picture is taken from, at every moment, both ways |
| js/harborFerry.js | `makePort()`: the harbor with the ferry in it, `board(k)`, `land(k)` |
| js/ride.js, css/ride.css | the crossing, a small 3D world of its own, with "Next stop" and Skip |
| js/rideFar.js | the town and My Path as seen from the water |

## js/town3d.js (piece 1)
```js
const port = await makePort(T, { S, names, level, rest, calm, home, running: !!you.walk });   // names: a sheet() you paint
port.sign(S.paint(names.tex())); world.add(port.group);          // before the bake
sea = await makeSea(T, A, { ..., shapes: [land, ...port.foam] }); port.water(sea);
await A.bake(ren, scene, world, [...yours, ...port.hide]);       // what moves is left out
const land = floor([...yours, ...blocks(running)]);              // js/harbor.js blocks(): make the floor again when you.walk changes
port.tick(dt, t);            // after sea.tick
board: (k) => port.board(k)  // null puts it all back
```
- `port.moves` goes to js/onlySeen.js as things that move. `port.lights`, `port.shines` as in every kit; `port.lamp()` is one more place in the halos (the ferry's own lantern).
- `you.sea === false` (a class with no My Path): don't make the port at all.
- `home: true` when they came back on the ferry (it lies bow to the land), then `port.aboard(theirBody)` and `port.land(k)` over ARRIVE seconds, ending at js/townMap.js LANDED.
- `port.tall(true)` on a picture taller than wide.

## js/hallPage.js and js/pathPage.js (pieces 4, 5, 7)
```js
let ok; const ready = new Promise((f) => (ok = f)), who = "a short id";
const r = await openRide(root, { way: "out", look, cls, lamps, next: { code, name }, ready, skip: rode(who), hold: true, on: { done } });   // when they reach the gangway or ask to go
if (await hall.sail()) { r.start(); hall.stop(); openPath({ arrive: true, rest: r.breathe, ... }).then(ok, ok); }
function done() { rode(who, true); /* show My Path */ r.end(); }        // "there", "skip" or "slow": the same thing happens
```
- If openRide throws (no 3D), or with a class or device in the flat view: go straight on as today.
- Skip before My Path is ready ends the ride at once, so the page needs its own "Opening My Path" for that moment.
- Home is the same with `way: "home"`: `await path.depart()`, `r.start()`, then the hall opened with `at: "in:dock"`.
- Less motion: one still picture with "Go ashore"; it goes on by itself after 4 seconds once the place is ready.
- Two 3D pictures are open at once while the crossing is being made at the dock, and again while My Path is made. Only one is drawn at a time. If that is too much for a Chromebook, leave out `hold` and `ready`: then it is one after the other, with a wait at each end.
- It saves nothing and asks no server for anything. The one thing kept is on the device (`anchor-ferry-day`: the day, and a scrambled mark for who has ridden), so Skip can come after the first ride of the day.
- My Path closed while they are at sea: nothing special happens in js/ride.js. Let it end and do as when My Path closes today.

## Asked of the other pieces
- js/crossing.js: `skip: true` shows Skip on the first ride too. The pick was Skip after the first ride each day: `skip: rode(who)` before, `rode(who, true)` after (js/ride.js). And `hold: true` with `r.start()` lets the ride be made while the ferry leaves, so the picture card is hardly seen.
- js/coastMap.js MARKS: the pair of lit posts nearest to town (z -5000) puts one post at 90, 1200 on the town's map, 30 in front of the ferry's bow at its berth. Move the pair to z -4700 or take it out. js/rideFar.js leaves it out for now.
- js/coast3d.js: the real ferry is narrower (44 to each side, not 60) and its deck is higher (30, not 16). The gangplank still meets it; its foot would look better at SEA + 32.
- js/townMap.js needed no change.

## What it costs
Triangles, High / Medium / Low: harbor 47,800 / 31,100 / 15,900 in 7 draws (8 on a closed day); ferry 18,900 / 11,600 / 5,000 in 4, its foam 2 more. The crossing: at most 150,000 / 118,000 / 92,000 in 15 draws or fewer.

## Try it and test it
- Bench: tools/hub/harbor/ferry/index.html (serve the repo). One file of it: `node tools/hub/harbor/ferry/build.mjs out.html` (esbuild).
- `node tools/hub/harbor/course.test.mjs`, `harbor.test.mjs`, `ferry3d.test.mjs`; tools/hub/coast-map.test.mjs passes with the real ferry.
- Not tried: a real browser, Chromebook, Promethean or phone. The pictures and the run through every button were made in plain node by software.
