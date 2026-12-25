# Fairwinds: a fair on its own island

Dec 24 2026. Eddie: "add a go cart and put put place that is a separate island ... Maybe it can have carnival games too. It could look like a fair. Give me mock ups and make this great." Then: "make the way you get to it a zip line."

**Where it stands.** Step 1 (the island, the zip line, walking around, your open and closed switch) is live since Dec 25, closed for every class until you open it. Step 2 (Bank Shot at Castaway Greens) is live since Dec 25 too. Every booth, the rides and the karts still say "Not open yet", and their game pictures below are still mock-ups. Fairwinds is a working name.

## What is on the island
| Place | Where | What is there |
|---|---|---|
| Zip line and gate | The side facing town | The landing at the end of a pier, the tower for the ride home, then the fair gate |
| The midway | Straight up the middle, from the gate to the big wheel | Seven game booths and a prize booth, four on each side, a Ship's Bell to ring, and the carousel between them |
| Crosstide Kart Track | The whole left side as you walk in | A figure eight that crosses itself on a wooden bridge, with a pit and a start gate |
| Castaway Greens | The right side as you walk in, near the gate | Nine holes of putt-putt, each with its own prop: whale, clock tower, crab, windmill, treasure chest |
| Rides | The far end and the corner past the course | The big wheel, lighthouse slide, swings and a bandstand |

**Where it lies:** open water off the Wardrobe end of the seaside walk (the map shows it). Its pier points at the town square, so students see the big wheel from the square and the seaside walk. It is clear of the ferry's way and My Path's islands (`check.mjs` measures all three gaps). The park and My Path don't change at all. In town, one lamp, one hedge and the last stretch of railing at the end of the walk make way for the tower.

## The zip line
- **In town**, the tower stands at the end of the seaside walk, past the Wardrobe.
- **The ride:** students climb up, sit in a swing seat and ride across the water, then fly through a hoop of lights onto a painted target. A second line brings them home the same way.
- **They sit, they don't hang.** The characters' arms don't reach above their heads.
- **It doesn't use the dock**, so closing My Path won't shut the fair.
- **A Skip button**, like the ferry has. Students who have motion turned down on their computer get a short card in place of the ride.
- **Closed until you open it.** Each class has its own switch on the Remote. If you close it while they are there, they go back to town and are told why.

## How it could play (three pictures)
Same rule as the park games: what the student enters **is** the move. There's no question tacked on after.

**Castaway Greens: Bank Shot (8.22, 8.23).** The crab blocks the straight putt. The hole is a grid; the cup is at (10, 3) and the far rail is y = 5. Students reflect the cup over the rail and aim there: (10, 7). The ball hits the rail at (7, 5) and drops in. A student who adds 5 to the 3 aims at (10, 8), and the ball rolls by one square off. Any other point on the same line, like (7, 5) or (4, 3), also sends the ball into the cup. I'd count those: the putt really works.

**Kart track: Drive the Graph (8.16, 8.17).** The crew's plan in words: 6 meters each second for 4 seconds, wait 3 seconds, then 4 meters each second for 5 seconds. Students enter how far along the track the kart is at 4, 7 and 12 seconds (24, 24, 44). The site draws the graph and the kart drives exactly that. A student who enters 5 × 4 = 20 at the end sees the kart back up 4 meters.

**The midway: Duck Harbor (7.4).** Every duck's number is face up. Students scoop three that add to −6. Only 3 of the 56 picks work. −9, 5 and 8 make 4: the pick of a student who thinks −9 + 5 is −14.

**Could a student get by without the math?** The straight putt is blocked. The total stays hidden until they scoop, and nothing shows where a putt will end up. A miss brings new numbers. No timer, and speed earns nothing. Before any game goes live it gets the same test as the others: pretend students who don't know the standard play it, and they must not be able to score.

## More game ideas, for when we do the details
| Idea | Place | Standard |
|---|---|---|
| Fair or Not? Work out a booth's real chances, then watch 200 plays run and judge it | Midway | 7.14, 7.15 |
| Snow Cones: how much syrup fills the cone, how many cones one tub fills | Midway | 8.30 |
| Prize Locker: price a prize after a markup and a sale | The prize booth | 7.3 |
| Once Around: how far a car on the wheel travels in one turn | Big wheel | 7.20 |
| Catch-Up: one kart starts ahead, one is faster; when and where they meet | Kart track | 8.12 |
| Course Builder: build a hole from the pro's scale drawing | Castaway Greens | 7.17 |

## What we can reuse
| Need | We have |
|---|---|
| Sky, sea, light, plants, students, signs, lamps | The harbor's own code; the mock-up already runs on it |
| Riding along a set path, waiting for the page to load, Skip | The ferry's code (`js/ride.js`, `js/rideCourse.js`), with a new path |
| Kart following a track | The mock-up's own track code (`kart.js`): it already gives the place, direction and slope at any distance |
| Putting | Slope Golf's roll and miss messages (`js/arcadeCore.js`); bounces off rails are new |
| Tossing at a booth | The park games' throw and bounce (`js/parkPlay.js`) |
| XP, daily limits, saving | The Arcade's own rounds (`js/hubSolo.js`) |
| Your on and off switch | The Remote's doors list, with one more door |

Outside code and models were looked at and left out; the reasons and the real fairs, tracks and courses we took ideas from are in `SOURCES.md`.

## Suggested order
1. **The island by itself (live Dec 25, closed).** Zip line there and back, walk around, no games. The same way Harbor Park started. It includes your open and closed switch.
2. **Castaway Greens: Bank Shot (live Dec 25, the fair still closed).** The strongest math of the three, and it reuses the most. Six kinds of problem on three levels: count to the rail, a rail on an axis; any rail, lay the rail; two rails, a cup that slides first.
3. **Kart track: Drive the Graph.**
4. **Midway booths, one at a time.** Duck Harbor first, for 7th grade.

## What a build would touch
- **Your Remote:** one more door on the hub's open and closed list. (Done in step 1.)
- **The hub's server:** the new switch went live with step 1. Each game's name also has to be on the server's list or its XP is dropped, so every game needs its own push.
- **The end of the seaside walk** in town, for the tower. The town's sheet of sign lettering is full, so the new signs need a small sheet of their own.
- **Not touched:** the lesson board, Vault Raid, week files, grades, the database rules.

## Light enough for Chromebooks
The mock-up drew everything at full detail: about 1,570,000 triangles in its heaviest view. The built island draws plainer shapes for anything far away, and a guard makes a view plainer still before it can go over. Counted from 439 standing places looking 8 ways, in wide and tall windows, and along both zip line rides (`tools/hub/fair/world.sh count 0,1,2`):

| | Most triangles | Limit | Most draws (limit 100) |
|---|---|---|---|
| High | 384,000 | 420,000 | 83 |
| Medium | 285,000 | 320,000 | 86 |
| Low | 192,000 | 220,000 | 88 |

- **The island is its own page**, like My Path, so its detail never loads while students are in town.
- **A computer that can't keep up** gets the fair as a map and a list, and can go back to the 3D.
- **Not tested on a real Chromebook.** Step 1 isn't done until it is.

## Not decided yet
- The names. Searches on Dec 24 found no fair, park or kids' game called Fairwinds, no kart track called Crosstide and no mini golf called Castaway Greens. Official trademark records were not checked.
- Whether the fair is always in late sun, always evening, or changes.
- Whether karts are ever driven by hand. A free lap is fun but isn't math, so it could be something they earn.
- Real students driving or putting together at once. Everyone would be on their own to begin with.

## Files
**On the site:** `js/fairPage.js` the page, `js/fair3d.js` walking and riding, `js/fairWorld.js` the whole island, `js/fairSkin.js` the plainer shapes, `js/fairFloor.js` where you can walk, `js/fairPlaces.js` the 17 places and their words, `js/fairRide.js` the ride's numbers, `js/fairPlan.js` places and sizes, `js/fairLand.js`, `fairZip.js`, `fairGate.js`, `fairMidway.js`, `fairKart.js`, `fairPutt.js`, `fairWheel.js`, `fairRides.js` the parts, `js/townZip.js` and `js/fairFar.js` the tower and the far-off island in town.
**Tests:** `tools/hub/fair.test.mjs`, `fair-floor.test.mjs`, `lobby.test.mjs` (the switch), `fair-trip-e2e.mjs` (the whole trip), `fair-town-e2e.mjs`, `fair/page.sh`, `fair/world.sh`.
**The mock-up, in this folder:** `scene.js` puts the same parts together at full detail for pictures, `games.js` and `map.js` the game screens and maps, `check.mjs` the numbers, `shoot.sh`, `town.sh`, `games.sh` and `sheet.mjs` the pictures.
