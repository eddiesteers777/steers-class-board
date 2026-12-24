# Fairwinds: a fair on its own island (mock-up and plan only)

Dec 24 2026. Eddie: "add a go cart and put put place that is a separate island ... Maybe it can have carnival games too. It could look like a fair. Give me mock ups and make this great." Then: "make the way you get to it a zip line."

Nothing here is on the site. `tools/` is never hosted. These are pictures, not games you can play yet. Fairwinds is a working name.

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
1. **The island by itself.** Zip line there and back, walk around, no games. The same way Harbor Park started. It includes your open and closed switch.
2. **Castaway Greens: Bank Shot.** The strongest math of the three, and it reuses the most.
3. **Kart track: Drive the Graph.**
4. **Midway booths, one at a time.** Duck Harbor first, for 7th grade.

## What a build would touch
- **Your Remote:** one more door on the hub's open and closed list.
- **The hub's server:** step 1 needs a new switch key, and each game's name has to be on the server's list or its XP is dropped. Those go live when you say "push it", not before.
- **The end of the seaside walk** in town, for the tower. The town's sheet of sign lettering is full, so the new signs need a small sheet of their own.
- **Not touched:** the lesson board, Vault Raid, week files, grades, the database rules.

## The biggest job: making it light enough for Chromebooks
The mock-up draws everything at full detail. That is fine for pictures and too heavy for class.

| | Mock-up, heaviest view | The town's limit |
|---|---|---|
| Triangles | about 1,570,000 | 420,000 on High, 320,000 on Medium, 220,000 on Low |
| Draws | 95 | 100 |

- **On the island:** draws are already inside the limit. Triangles have to come down to about a quarter on High and a seventh on Low: plainer shapes for anything far away, the way the town's buildings already do it. That work belongs in step 1.
- **In town:** the tower and the far-off island add about 31,000 to 35,000 triangles and 1 or 2 draws on Low in the two views measured. The town's heaviest view on Low is already at 216,500 of 220,000, so they must be trimmed, or left out of that view.
- **The island is its own page**, like My Path, so its full detail never loads while students are in town.
- **Not tested on a real Chromebook.** Step 1 isn't done until it is.

## Not decided yet
- The names. Searches on Dec 24 found no fair, park or kids' game called Fairwinds, no kart track called Crosstide and no mini golf called Castaway Greens. Official trademark records were not checked.
- Whether the fair is always in late sun, always evening, or changes.
- Whether karts are ever driven by hand. A free lap is fun but isn't math, so it could be something they earn.
- Real students driving or putting together at once. Everyone would be on their own to begin with.

## Files
`scene.js` the island and all its pieces, `plan.js` the shared places and sizes, `zip.js`, `gate.js`, `midway.js`, `kart.js`, `putt.js`, `wheel.js`, `rides.js` the places (`...Parts.js` their parts), `far.js` the island seen from town, `games.js` and `map.js` the game screens and maps, `check.mjs` the numbers, `shoot.sh`, `town.sh`, `games.sh` and `sheet.mjs` the pictures.
