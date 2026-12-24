# Harbor Park: a soccer field and a basketball court (mock-up and plan only)

Dec 24 2026. Eddie: "build a soccer field and basketball court and create mock ups of where it will go and what games can be played in them. This will be on the opposite side of the dock."
Nothing here is on the site. `tools/` is never hosted.

## Where it goes
Behind the Main Lobby, on the back of the island. The dock is in front, so the park is on the opposite side. Only the island's back shore moves out. The lobby, square, Arcade, Wardrobe, dock and lighthouse stay where the island plan has them.
Way in: from the square, down either side of the lobby, through the Harbor Park gate. Field on the left, court on the right, a lookout at the end.

## The six games
| Game | Place | Standards | The move is the math | What a wrong answer does |
|---|---|---|---|---|
| Set the Play | Field | 8.23, 8.22 | Tap where each runner goes after a transformation; the pass goes where the play really lands | Nobody is there |
| Stripe Pass | Field | 8.25 (7.21 version) | Type the kick angle where the pass crosses two parallel stripes | The ball leaves at the angle typed |
| Read the Keeper | Field | 7.14, 7.15 | Build a probability from 20 kicks, predict 60, then watch 60 | Prediction and result don't match; luck never scores |
| Shot Range | Court | 8.27, 8.28 | Type the distance; the ball flies exactly that far | Adding the legs overshoots |
| Fast Break | Court | 8.12 | Set when and where a pass meets a runner | The ball is behind or ahead |
| Paint the Key | Court | 7.20, 7.22 | Order the paint for a rectangle and a half circle; it is poured | It stops short or spills |

**Could a student get by without the math?**
- Set the Play is the one to watch: one flip over an axis can be done by eye. So flips are only the first level. After that: slides given as a rule, turns about the origin, dilations, and two moves in a row, always with no preview.
- The typed games need the exact answer, a missed problem comes back with new numbers, and guessing on repeat earns nothing.
- Before any game goes live it gets the same test as Blueprints: pretend students who don't know the standard play it, and they must not be able to score.

## Rules they follow
XP only, no coins. Scores only go up. No timer. No new database saves: results go in the save the Arcade already makes. First names only. The teacher can close the park like the other buildings. All names, art and rules are our own.

## Steps (each on the branch first, live only when Eddie says so)
1. The park itself, once the island is live: the field, court, gate and walk. Whoever builds the island should add it, so two threads don't change the same files.
2. First two games: **Shot Range** and **Set the Play**. They can be built before the island, as Arcade games, and move to the park later.
3. Stripe Pass and Fast Break.
4. Read the Keeper and Paint the Key.

## Files
`plan.js` places and sizes; `park.js` the field and court; `games.js`, `games.html` the six screens; `numbers.js` every number shown; `check.mjs` works each answer out a second way (`node check.mjs`); `shoot.mjs`, `sheet.mjs` the pictures.
They sit on top of the island mock-up on branch `claude/project-thread-4nsajh`. To run them, start from that branch, add this folder, and apply `town-map.patch` (small changes to its `town/scene.js`, `map/draw.js` and `map/shoot.mjs`).
