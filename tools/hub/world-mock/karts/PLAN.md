# Kart country: the shared plan (Dec 26 2026, QUEUE 404)

Eddie, Dec 26: "I want the go karts to be great. Look up inspirations for go cart or racing games and go in depth on the details and mechanics to be high quality. Sellable game play. Racing games free play games like GTA 6 ... don't let it limit your creative freedom." "We can add math after the build." "It can have a larger space to itself behind all the caravel games."

So: a kart game that would hold its own in a shop. A big open land north of Fairwinds, behind the midway and the wheel. You drive out of the garage and you are free: roads, hills, beaches, a mountain with a road up it and a leap off the top. Three of the roads are race loops. Middle school students play it on 4 GB Chromebooks with a keyboard. **No math in this build**; the places where it will go are at the end.

## What makes it good (every builder keeps these)

1. **Fun in the first ten seconds.** No menu before driving. It opens rolling, pointed at a jump.
2. **The feel comes first.** 60 fixed steps a second, nothing between the key and the wheels. A drift is a hop, a slide, sparks in three colors, a boost. You can hear, see and feel which stage you are at.
3. **Something in reach every 3 to 5 seconds** anywhere on the land: a jump, a crate stack, a shortcut, a panel to find, a road that goes somewhere new.
4. **The land answers.** Crates fly, flags wave, birds go up, water splashes, sand flies, lanterns come on, the crowd cheers.
5. **One look.** A bright, late-afternoon seaside world that belongs to Fairwinds and Anchor Harbor: varnished wood, brass, rope, canvas, painted signs, warm lamps. Not a copy of anybody's game: no names, characters, items or shapes from Nintendo, Rockstar or anyone else.
6. **Calm words.** One message at a time, plain and short. American English. No "AMAZING!!!". No streaks, no countdown pressure outside a race, no rarity, no shop, no lucky boxes.
7. **Nothing mean.** No weapons, no items that hit others, no crime, no police, no running people over (people stand behind rails, or hop back in time). A crash costs a moment, never points already banked.
8. **It must run.** 30 pictures a second or better on a weak Chromebook at Low. See the limits.

## The numbers everyone shares

62 units to a meter; a student stands 97 tall; a kart is 115 long and 69 wide. x east, z south, y up. yaw 0 looks along +z; direction is `atan2(dx, dz)`. **Positive steer, a, curvature and turn are LEFT.** The sun is low in the south-east. Top speed is 27 m/s (1,674 units a second), 1.3 times that on a boost. Read the headers of `js/kartMap.js` (the land), `js/kartCore.js` (the driving), `js/kartThings.js` (what stands on it), `js/kartGarage.js` (karts, colors, rivals), `js/kartWorld3d.js` (the 3D's backbone). A lap is about 26 to 29 seconds; a race is 3 laps.

| Road | From start, s | |
|---|---|---|
| Harbor Loop, asphalt, 671 m | 0 start line at (911, 7800), driving east; bridge s 12,428 to 14,616; hump near s 21,800 | the easy one: paddock, beach, bridge, boatyard, field |
| Pine Run, dirt, 721 m | start (-6,917, 7,177); hump s 12,400; tunnel under the Kettle s 20,955 to 27,268; humps near s 33,100 and 41,600 | sliding, forest, canyon, tunnel |
| Kettle Climb, asphalt, 749 m | start (7,110, -7,719), driving west; hump s 1,300; spiral climb s 8,000 to 29,800; **the leap** s 29,805 to 31,793 (a gap over its own road); hump s 39,800 | the hard one |
| Orchard Lane, Mill Lane, Point Road, Tunnel Road, Ranger Road | links between them | |

Named places are in `PLACES` in `js/kartMap.js`. The map as a picture: `/tmp/claude-0/s/899447799423/scratchpad/kart/map.png` (north up; 1125 pixels for 27,000 units).

**Who has which ground.** Harbor side: the Paddock, Long Beach, the bridge and inlet, the Boatyard, the edge of Big Ball Field, the lagoon, and the view of the fair to the south. Wild side: the Kettle and its tunnel mouths, Pine Ridge, Lantern Cove, Windmill Point. Free drive's own ground: **the Meadow** (inside the Pine loop, x -7,600 to -4,700, z 500 to 5,300), the pitch on **Big Ball Field** (center (200, 5,350), 2,000 by 1,300), and the jump spots in `SITES` in `js/kartFun.js`, which the free drive's builder writes first of all. Within 260 of a road's edge: the roadside's. Everybody leaves the roads and 60 units on each side free of anything solid.

## The files and who makes them

| File | What | Builder |
|---|---|---|
| `js/kartMap.js`, `js/kartCore.js`, `js/kartGarage.js`, `js/kartThings.js`, `js/kartWorld3d.js`, `js/kartView.js`, `kart.html` joining | land, driving, lists, the 3D's backbone, the running game (clock, camera, keys) | lead |
| `js/kartLand3d.js`, `js/kartRoad3d.js`, `js/kartSea3d.js` | hills, beaches, rock, grass, roads, bridge, tunnel, water | Land |
| `js/kartHarborSide.js` (and `js/kartHarborParts.js`) | everything standing on the harbor side | Harbor |
| `js/kartWildSide.js` (and `js/kartWildParts.js`) | everything standing on the wild side | Wild |
| `js/kartRoadside.js`, `js/kartTrees3d.js` | along the roads: rails, tires, arrows, boost pads, banners, lamps; the woods and all trees | Roadside |
| `js/kartCars3d.js` | karts and drivers, seven at once | Cars |
| `js/kartRace.js`, `js/kartDrivers.js`, `js/kartGhost.js` | races, time trials, the computer's drivers, ghosts, medals | Race |
| `js/kartRoam.js`, `js/kartLoose.js`, `js/kartFun.js` | free drive: what there is to do, what can be knocked over | Free drive |
| `js/kartFx3d.js`, `js/kartFun3d.js` | sparks, smoke, dust, skids, splash, speed; the loose things, the big ball, the markers | Effects |
| `js/kartSound.js` | engines, tires, wind, hits, music | Sound |
| `js/kartPage.js`, `js/kartHud.js`, `js/kartMiniMap.js`, `css/kart.css`, `kart.html` | everything flat: the first screen, what you see while driving, race picking, garage, map, pause, results, touch buttons, saving | Page |

**Only edit your own files.** Need a change in somebody else's? Say exactly what in your report (or message the lead); don't make it. Nobody but the lead commits, pushes, or touches QUEUE.md.

## The contracts

### A mode (js/kartRace.js makeRace, js/kartRoam.js makeRoam)

Numbers only: no page, no 3D, no `Date`, no `Math.random` (take `o.rnd`, a function giving 0 to 1). It is stepped 60 times a second and never makes new objects in a step unless something happens.

```
makeRace({ world, dressed, road: "harbor", laps: 3, me: rider, rivals: [rider], level: 0|1|2, kind: "race"|"trial", ghost, best, rnd }) -> mode
makeRoam({ world, dressed, me: rider, found: [ids], best: {}, at: "paddock", rnd }) -> mode
rider: { id, name, body, tint, number, me: true|false, k: newKart(), input: { steer, gas, brake, drift, help, top } }
mode: {
  id: "race" | "trial" | "roam",
  riders: [rider ...]          me first; every kart that is on the land
  ghost: null | { x, y, z, yaw, on }         drawn see-through, touches nothing
  loose: [thing] | []          js/kartLoose.js's things, for drawing: { id, kind, x, y, z, q: [4] or yaw, up, moving }
  marks: [mark]                what stands on the ground to drive to or through: { id, kind: "gate"|"start"|"panel"|"target"|"pin", x, y, z, yaw, r, on, next }
  before(dt, input)            input: what the student holds. Fills in every rider.input (the student's too: held at the start)
  after(dt)                    the karts have moved (rider.k.ev says what happened): laps, places, points, loose things
  ev: []                       what happened, for the page, the sound and the effects; the lead empties it after each picture
  hud() -> h                   the same object every time, filled in again
  again()                      from the start, at once
  put()                        the student asked to be put back on the road
  shot: null | "grid" | "finish"     asks the camera for a special view
}
```

`h` always has `{ mode, speed (m/s, to show), top (0 to 1), tier (0-3), charge (0 to 1 toward the next tier), boost (0 to 1), tow (0 to 1), air (seconds, 0 on the ground), dots: [{ x, z, yaw, tint, me, ghost }] }` and then
- race and trial: `{ phase: "grid"|"count"|"go"|"done", count, lap, laps, place, of, time, lapTime, best, delta (against the ghost, seconds, or null), wrong, final, order: [{ id, name, tint, number, me, gap }], result: null | { place, time, laps: [], bestLap, medal: "gold"|"silver"|"bronze"|"", record: true|false, next: what is just ahead of you to beat } }`
- roam: `{ chain: { on, points, x, left (0 to 1), parts: [last few words] }, near: null | { id, t, d, kind, best }, doing: null | { id, kind, t, goal, now, of, left, time, best, medal }, found, panels, stamps: [{ id, t, got, of }], place (the PLACES id they are in) }`

Events (`mode.ev`), each `{ t, ... }`: `count {n}` (3, 2, 1, 0 is go), `start {good: 0|1|2}`, `lap {n, time, best}`, `final`, `place {now, was}`, `wrong {on}`, `finish {result}`, `near {id}`, `begin {id}`, `gate {n, of}`, `end {id, result: {score, unit, medal, record}}`, `quit {id}`, `jump {id, name, far (m), air (s), stars 1-3, record}`, `link {what, points, x}`, `bank {points}`, `find {id, n, of}`, `knock {kind, x, y, z, hard}`, `strike {n}`, `goal {side}`, `miss {what}`, `place-in {id}` (drove into a named place for the first time).

### Pictures of karts (js/kartCars3d.js)

```
await makeCars(T, M, { A, S, rank, rest, calm }) -> {
  group,
  car({ body, tint, number, hat, wheels, flag, look, name, main: true|false, ghost }) -> car     look: the student's character string (js/buddy.js) or null; main: the one the camera follows
  end(), tier(k), info() }
car: { set(p, k, dt, t), dress({...}), show(on), mood("cheer"|"drive"|"look"), end() }
   p: the smoothed place between two steps (js/kartCore.js between): { x, y, z, yaw, nx, ny, nz, steer, slip }; k: the kart itself (v, drift, tier, boost, up, air, vy, spin, spun, turn, kind, ev)
```

### Effects (js/kartFx3d.js, js/kartFun3d.js)

```
await makeFx(T, M, { A, S, rank, rest, calm }) -> { group, kart(id, p, k, trail, dt), burst(kind, x, y, z, more), step(dt, t, cam), tier(k), clear(), end(), info() }
await makeFun(T, M, { A, S, world, dressed, rank, rest, calm }) -> { group, set(mode, dt, t, cam), tier(k), end(), info() }
```

### Sound (js/kartSound.js)

```
makeKartSound({ ctx?, on, music, volume }) -> { unlock(), engine(id, { v, gas, boost, up, kind, drift, slip, tier, charge, pan, near }), quiet(id), hear(ev, near, pan), ambience({ place, high, water, wind }), music("roam"|"race"|"final"|"done"|"off"), set({ on, music, volume }), pause(on), end() }
```

### The running game (js/kartView.js, lead)

```
await openKart(box, { look, name, pick (js/kartGarage.js fit()), set (settings), calm, breathe(), held(fn), start: "roam", saved: { found, best },
                      on: { hud(h), ev(list), ready(), lost(why), pad(on) }, manual }) -> {
  play({ mode: "roam", at } | { mode: "race"|"trial", road, laps, level, rivals, ghost }), again(), put(), pause(on, still: the picture goes on but no key does anything, as behind the results), dress(pick), garage(on), touch({ steer, gas, brake, drift }), look(which), photo() -> Promise<Blob>,
  set(settings), map() -> { me: {x, z, yaw}, ... }, frame(ms, dt), state(), end() }
```

Settings: `{ sound: true, music: true, shake: true, help: 0|1 (steering help), auto: true (keeps going by itself), quality: null|0|1|2, near: false (camera) }`.

Keys: arrows or W A S D; **Space (or Shift) hops, and held in a bend drifts; pressed as you leave a ramp, a trick**; R back on the road; C camera; H horn; M map; F photo; Esc or P pause; Enter starts what you are standing at. The kart keeps going by itself once it is rolling (setting `auto`), because many Chromebook keyboards can't feel three keys at once. Down brakes, then backs up.

### Saving (Page)

`o.store: { get() -> object, set(object) }`, handed in by whoever opens the page; the sample keeps it in `localStorage["anchorboard-kart"]`: `{ v: 1, pick, set, best: { harbor: { race, box, lap, ghost }, ... , [activity id]: number }, found: [ids], seen: [PLACES ids] }`. No names, nothing sent anywhere.

## Limits

The whole picture, 1366 by 768, driver's view:

| | High | Medium | Low |
|---|---|---|---|
| triangles | 260,000 | 160,000 | 110,000 (90,000 was the plan; the view into the tunnel comes to 106,000, the average is 53,000) |
| draws | 90 | 90 | 80 |

Shares of it, at the worst place in view (Medium; High is 1.6 times that, Low 0.55 times; draws the same):

| Part | triangles | draws |
|---|---|---|
| Land, roads, water | 34,000 | 16 |
| Harbor side or Wild side | 42,000 | 16 |
| Roadside and trees | 34,000 | 14 |
| Karts and drivers, six | 32,000 | 16 |
| Effects, loose things, marks | 12,000 | 16 |
| Sky, lamps' glow, the rest | 4,000 | 5 |

No new objects each picture. Nothing compiled after the start (warm everything up). A step of building longer than about 50 ms on this computer gets a `yield` or `await rest()`. No see-through foliage close up filling the screen. Everything must still look right at Low.

## How to work here

- House style: plain ES modules, no libraries, three.js from `js/vendor/three.min.js?v=3` (and `three.more.min.js?v=1`), imports carry `?v=1` (the versions other files already use for older ones: copy them), one header comment per file saying what it is, what it exports and why; dense but readable lines; comments in plain English that say why. `js/kartThings.js` and the fair's files (`js/fairKart.js`, `js/fairKartParts.js`, `js/fairSkin.js`, `js/townKit.js`, `js/coastSkin.js`, `js/coastWalk.js`, `js/shape3d.js`) show the way. **Reuse them.**
- Code from elsewhere only if its license allows it (MIT, CC0, ISC, BSD), with its notice kept at the top of the file and a line in `SOURCES.md` in this folder. Ideas from anywhere. Nothing from a repository without a license, nothing GPL, no art or sounds from other games.
- Pictures: `tools/hub/kart/world.sh shoot OUT level names...`, `count`, `eval` (its header explains). It waits for one of three browser places on this computer; other builders are waiting too, so take several views in one run, and put them on one sheet: `node /tmp/claude-0/s/899447799423/scratchpad/gw/s3/sheet.mjs OUT.png COLS WIDTH images...`. **Look at your pictures**, judge them as a paying customer would, and fix what looks cheap.
- Your own working files go in `/tmp/claude-0/s/899447799423/scratchpad/kart/<your part>/`.
- Node tests that stay go in `tools/hub/kart-<part>.test.mjs` (node:test, run with `node --test`).
- Before you finish: `node --check` every file, your tests pass, `world.sh shoot` has no ERRORS.
- Report: what is there, what it costs (triangles, draws, ms to build), what you could not do or are not sure about, and what you need from others.

## The math: item boxes (Dec 26 2026, QUEUE 406)

One row of four boxes a lap on every road (`js/kartItems.js ROWS`). Driving through one **holds the whole race still**, everybody and the clock, and one question comes up on the whole screen with the whiteboard, as in every other game. A right answer is the item. A miss shows the answer and costs nothing. Then 3, 2, 1, with a little help at the wheel, from the same spot at the same speed.

Why then: nobody can read a problem at 60 miles an hour, and with the clock stopped a slow reader loses nothing and a fast guess wins nothing (a wrong answer within 4 seconds is a longer look at the right one). A boost gate or a question at the pits would have made reading speed part of the race.

- What is in a box goes by the place, never by luck, and is told before the question: first a **Life ring** (8 seconds nothing slows them), then **Bellows** (three puffs), a **Tow line** (up to the kart ahead), last **Twin sails** (10 seconds of strong wind). No item touches another kart.
- The computer's drivers use the same rule. They don't answer, so they open fewer: one box a race at Easy, two at Medium, three at Hard, each in laps of their own. A student can open three.
- A race with an item used keeps a best of its own and gets no medal; medals, laps, ghosts and time trials mean what they did. A race with every box left alone is the race it was.
- No questions for the class: the boxes open by themselves, and the race picker says so.
- The questions are solo.html's (`js/kartAsk.js`, `js/kartAskPlay.js`, `kart` in `js/soloGames.js`), fetched when a race is picked and never for a free drive. The answers go in the Arcade's one save, once a race, and close with the fair.
- What it does to the places: `node tools/hub/kart/items-balance.mjs`. In the browser: `PAGE=items-e2e.mjs tools/hub/kart/page.sh`.

## Where more math could go later (don't build it, leave room)

Gates in free drive that open to a right answer, a "Pit Crew" mode where right answers tune the kart. All of it adds something good; a wrong answer never slows anybody down.
