# Harbor Park: four more courts (mock-up and plan only)

Dec 24 2026. Eddie: "Can you get a side agent to build some other courts for other sports?" The diamond is baseball, as he asked.
Nothing here is on the site. `tools/` is never hosted. These are pictures, not games you can play yet.

## What was added, and where
The soccer field and basketball court stay where they are. So do the lobby, square, Arcade, Wardrobe, dock and gate.

| Place | Where | How you walk there |
|---|---|---|
| Sand volleyball | On a new beach, past the basketball benches | The walk behind the lobby now runs on to the sand |
| Tennis | Right of the lobby, just behind the Wardrobe | A short path off the right-hand lane |
| Baseball | Behind the Arcade | A short path off the left-hand lane; home plate is nearest the Arcade |
| Track | Along the back shore, behind the soccer benches | From the lookout; the finish line is at that end |

- **New land:** only the beach. The shore moves out about 9 meters (at student size) beside the volleyball court and nowhere else.
- **Taken out:** five palm trees from the park mock-up, because the new places stand there. Some other plants land in different spots.

## Sizes
Every court keeps its real shape, shrunk to fit. Nets, bases and the height of the mound are student size so the players look right. Balls are drawn bigger than real so you can see them.

| Place | Real numbers used | Shrunk to | Not real |
|---|---|---|---|
| Sand volleyball | 8 by 16 m court, net top 2.24 m, net 8.5 m long | 80% | Less open sand around the lines |
| Tennis | 78 by 36 ft, singles lines 27 ft apart, service lines 21 ft from the net, net 3 ft in the middle | 52% | Less room behind the baselines |
| Baseball | 90 ft bases, 60 ft 6 in from the pitcher's plate to home, mound 18 ft across, dirt out to 95 ft from the pitcher's plate | 21% | Fence at 200 ft; the rules like 320 ft or more down the lines. Batter's boxes drawn double, and the dirt at home a little big, so a student fits |
| Track | 1.22 m lanes | 83% | 4 lanes, and 25 m of a 100 m straight |

## One math game for each
Same rule as the first six: what the student enters **is** the answer, and the ball or runner does exactly that. No question tacked on after.

**Tennis: Bounce Test (7.2)**
Two drops are shown: from 40 in it bounces 22 in, from 60 in it bounces 33 in. The next bounce has to just touch a line at 44 in. The student types the drop height, and the ball falls from there.
Answer: 80 in. A student who adds 18 types 62, and it bounces only 34.1 in.
Standard: "Identify the constant of proportionality (unit rate)..."

**Baseball: Coach's Map (7.17)**
On the coach's map, home to first is 2 1/4 in. On the field it is 90 ft. The ball will land 4 1/4 in from home on the map. The student types the real distance, and the outfielder runs to exactly that spot.
Answer: 170 ft. A student who just adds the extra 2 types 92 ft, and the ball goes far over the fielder's head.
After a miss, a new map: the pitcher's plate to home, 60 1/2 ft, is 2 3/4 in, and the ball lands 7 1/2 in out. Answer: 165 ft.
Standard: "...computation of actual lengths and areas from a scale drawing..."

**Sand volleyball: Thread the Serve (8.14)**
The serve follows h = −0.05x² + 0.65x + 1 (meters; x is the distance from the server). A practice hoop stands 12 m out. The student types its height, then the ball is served.
Answer: 1.6 m. Doubling 12 instead of squaring it gives 7.6 m, and the ball goes far under the hoop.
Standard: "Evaluate functions defined by a rule or an equation, given values for the independent variable."

**Track: Pace Light (8.16)**
A runner is at 8 m after 2 seconds and 17 m after 5 seconds. The student types the speed and the starting spot, and lights run down the lane by that rule beside the runner.
Answer: 3 m each second, starting at 2 m. Using 8 ÷ 2 = 4 matches at 2 seconds but is 3 m ahead at 5 seconds.
Standard: "Interpret the rate of change (slope) and initial value of the linear function from... two points in a table or graph."

**Could a student get by without the math?** Each one is typed once, nothing moves while they type, and no height or distance marks are shown. A miss brings new numbers. No timer; speed earns nothing. Before any of these goes live it gets the same test as the others: pretend students who don't know the standard play it, and they must not be able to score.

## Not decided yet
- Whether Eddie wants all four, or fewer. Each one can be left out without changing the others.
- Pickleball instead of tennis. It could take the same spot.
- Which game to build first. None is built.
- The tennis court sits in the Wardrobe's shadow at this time of day. It could be made lighter.
- More places mean more to draw on a Chromebook. That has not been tested.

## Files
`plan.js` places and sizes; `courts.js` the four places; `life.js` the students playing; `flat.js` the 2D map; `numbers.js` the example numbers; `check.mjs` proves the places, sizes, standards and answers (`node check.mjs`); `courts.html`, `shots.js`, `shoot.mjs` the pictures (`node shoot.mjs pictures 2 volleyball tennis baseball baseball-mound track aerial`, and `node ../map/shoot.mjs ../courts/pictures 2 courts`).
They sit on top of the park mock-up. To run them, add this folder and apply `town-map.patch` after the park's own (small changes to `town/scene.js`, `map/draw.js` and `map/shoot.mjs`).
