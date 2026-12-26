# Full Tide Stadium and Harbor Kickoff: the contract (Dec 26 2026)

Eddie wants a soccer stadium to the LEFT (west) of Harbor Park's soccer field, on its own island over a bridge, the way Tip Tide Arena sits to the right; and inside it a soccer match that plays
like a real sports video game: passing, through balls, crosses, power shots, tackles, skill moves, keepers, teammates who run. His words: "the biggest thing is to make sure that it can be loaded by a
student ... I just want all the graphics to be focused on the game being played." Reuse the arena's and Harbor Hoops' code wherever it fits.

Working names: **Full Tide Stadium** (the building), **Harbor Kickoff** (the game, key `kick`).

## Rules for everyone
- One shared working tree: `/home/user/steers-class-board`, branch `claude/project-thread-4hg7dh`. **Do not run git commands that change anything** (no commit, add, stash, checkout, reset). Reading git is fine.
- Touch only the files you own (below). Need something in another file? Say so in your report, or message; don't edit it.
- House style: ES modules, no build step, no libraries but `js/vendor/three.min.js?v=3`. Dense lines and plain-word comments that say WHY, a header comment on every new file (date, what it is, exports). Copy the feel of `js/hoops*.js`.
- Imports carry `?v=N`. New files: `?v=1`. An existing file: the same number the rest of `js/` already uses (two numbers would load two copies). Never raise a version; that is done at go-live.
- Public repo, children's site: no other game's, league's, club's, brand's or real player's name anywhere (code, comments, text). First names only. No personal data. No em-dashes in words a student reads; short, plain sentences.
- Nothing is taken away for a wrong answer. Scores only go up.
- Machine: 4 cores, 15 GB, no graphics chip; a browser draws in software and is slow. At most ONE Chromium at a time each, and hold a lock on it: `flock /tmp/kick-cam/N` as `tools/hub/hall/cam.sh` does. Playwright is installed (`import { chromium } from "playwright"`; launch as cam.sh does). Never `playwright install`. Never `sleep` in long loops. Kill only what you started.
- Look at your own pictures before you say something is done. Report what you did not check.
- Final report: under 400 words. Files made or changed, what was checked and the numbers, what is left, anything another part must know. No code in the report.

## Who owns what
| Part | Files |
|---|---|
| Lead | `js/kickField.js` (numbers), `js/kickCore.js` (the match: rules, ball, players' minds), `tools/arena/kick/core.test.mjs`, this file, QUEUE.md, git |
| Outside (the stadium in the world) | new `js/bowlHouse.js`, `js/bowlIsle.js`, `js/bowlBridge.js`, `js/bowlArt.js`; changes in `js/parkMap.js`, `townMap.js`, `parkLight.js`, `park3d.js`, `parkLand.js`, `parkPlace.js`, `town3d.js`, `townSquare.js`, `townFar.js`, `rideFar.js`, `arenaFar.js`, `arenaHouse/Isle/Bridge/Art.js`, `seaWater.js`; `tools/hub/**` |
| Picture (the match drawn) | new `js/kickMoves.data.js`, `kickAnim.js`, `kickKit.js`, `kickPitch.js`, `kickCam.js`, `kickScene.js`; `tools/arena/kick/moves.mjs`, `see.html`, `SOURCES.md` |
| Page (menus, controls, questions, sound, sign-up) | new `js/kickPlay.js`, `kickRules.js`, `kickSound.js`, `css/kick.css`; changes in `js/soloGames.js`, `solo.html`, `css/crest.css`, `functions-hub/core.js`, `js/gameWork.js`, `js/cabCard.js`, `js/cabScreens.js`; `tools/arena/kick/index.html`, `try.html`, `build.mjs`, `tools/arena/kick.test.mjs`, small edits to `tools/arena/park.test.mjs`, `tools/hub/game-work.test.mjs`, `cab-shows.test.mjs` |

## The pitch: `js/kickField.js`
Read it. x is the length (team 0, the student's, attacks +x the whole game), z the width, y up, 60 units to a meter. Main camera on the z > 0 side: screen right = +x, screen up = -z.

## The match: `js/kickCore.js` (pure, no page, no 3D)
`makeGame(o) -> G`
- `o = { mode: "walk" | "five" | "match" | "pens", seed, teams: [[man...], [man...]], secs, gap }`. A man: `{ nm, lk, no, skill 0..1 }`. In each list the first is a striker (team 0's first is the student) and the LAST is the keeper. five: 5 each, match: 11 each, pens: student and keeper against striker and keeper, walk: 4 and 1 (their keeper). `secs`: real seconds of play in each half (Infinity: one endless half, for a race). `gap`: `{ min: 22, max: 42 }` seconds of play between questions (5 v 5: 16 and 29).
- `G.step(dt, input)`; input `{ x, z, run, pass, shoot, lob, thru, skill }`: x, z the way to go on the pitch (length up to 1), the rest true while held. With the ball: pass (hold: harder), shoot (hold for power, let go), lob or cross (hold), thru a ball into space, skill. Without: shoot = tackle, lob = slide tackle, pass = switch player, thru = a mate presses too, skill = stay goal side (jockey).
- `G.take() -> [{ k, ... }]` what happened since last asked (below).
- `G.players`: `{ id, team, nm, lk, no, gk, role: "gk"|"df"|"mf"|"fw", x, y, z, vx, vz, ax, az, face, ball, act: null | { k, t, id, secs, hit, left, high, side, pow, n }, look: [x, y, z] | null, tired 0..1, jock, hands }`. `face`: 0 looks along +z, turns toward +x (as in Harbor Hoops: ahead is `[sin face, cos face]`). `act.k` is a key of `ACTS`; `act.left`: with the left foot or side; `act.side` -1 | 1 which way a dive or skill goes **in the player's own left(+1)/right(-1)**; `act.high` 0..1 how high the ball is met. `hands`: a keeper (or a throw-in) holding the ball. `pose`: written by the picture, not by the core.
- `G.ball = { x, y, z, vx, vy, vz, by: player | null, held: bool, hot: bool, spin }`.
- `G.score [a, b]`, `G.me` (the player the student moves now), `G.mode`, `G.pitch` (a PITCH), `G.t`, `G.fire [secs, secs]`, `G.heatOf [0..3, 0..3]`.
- `G.state`: `"live" | "set" | "goal" | "over"`. `"set"`: play is stopped and people walk to their places; `G.why`: `"kickoff" | "goal" | "half" | "throw" | "corner" | "goalkick" | "free" | "pen" | "break"`, `G.due`: whose ball it is by the rules, `G.spot [x, z]`, `G.ask`: **true means the match waits for a question**. The page then asks and calls `G.go(team)` (0 for a right answer, 1 for a miss). When `G.ask` is false the match restarts by itself.
- `G.heat(team, n)`: form up (three right in a row: on fire). `G.clock = { half: 1 | 2, left, min }` (min: the match minute to show, 0 to 90). `G.meter = null | { k: "shoot" | "lob" | "pass", v: 0..1 }` while a button is held. `G.aim = null | { x, z, to: player | null }` where a pass would go now. `G.next`: who a switch would go to.
- `G.pens = null | { turn: 0 | 1, shots: [[1, 0, ...], [...]], of: 5, phase: "aim" | "run" | "fly" | "done", aim: { z, y } }`. Kicks are always at the goal at x > 0, with the camera behind the kicker (screen right = +z, screen up = +x). On your kick x and z move the aim (x up), shoot is held for power. On theirs you are the keeper: hold a way and press shoot to dive.
- `G.off = null | { team, p, by, mine, kind, x, at: [x, z] }` an offside call, from the moment it is made until play goes on (11 v 11 only): p of `team` was past the line x at `at` when `by` kicked it (`mine`: the student did; `kind`: pass, thru, lob, shot, head). `G.why` is `"free"`. The page (js/kickPlay.js drawOff, offWords) puts the line and the words on; a picture that wants to draw its own line on the grass has everything it needs here. `G.stat.off [n, n]`.
- Events, `e.k`: `touch pass shot lob head trap tackle{won} slide{won} win{from} foul{on} save{kind:"catch"|"parry"} block post{hard} net goal{team,own,dist,kind} wide over board{hard} bounce{hard} whistle{n} set{why,due,ask} go{team,why} half end{team|-1} switch skill{n} beat{q} fire{team} pen{ok,team} offside{team,p,by,mine,kind,x,at}`. With a person in it: `e.p`.

## The picture: `js/kickScene.js`
Same shape as `js/hoopsScene.js`, so the page can be written the way `js/hoopsPlay.js` is:
`openKick(canvas, { rest, level, step, best, sharp, calm, force, home, away, w, h, lost, slow }) -> S`; `await S.warm(G, view)` before the first draw; `S.cast(G)` the players of a game (also puts up the right pitch); `S.draw(G, dt, view) -> drawn?`; `S.size(w, h)`; `S.project([x, y, z]) -> [px, py, in front]`; `S.way(sx, sy) -> [x, z]` a stick (sx right, sy up) as a way on the pitch for the camera in use; `S.keep(ms)`, `S.idle()`, `S.hit(n)`, `S.cut()`, `S.colors(home, away)`, `S.info()`, `S.end()`, `S.happened(e)` told every event (net shakes, crowd jumps).
`view = { cam: "play" | "walk" | "pens" | "goal" | "show" | "intro", hype: 0..1 }`. It runs `js/kickAnim.js` itself inside `draw`.
**Limits (the most important part of the job):** in any match view at most 45 draw calls and 70,000 triangles with ten players, 110,000 with twenty two; nothing downloaded but the code (move data under 60 KB); no shadow maps, no mirrors, no light beams, no post-processing; the stands are a few flat pieces with a painted crowd; opens plain and earns its way up exactly as Harbor Hoops does; never more than two pictures on the way to the chip.

- The ball is never lost: `ballSize`, `EDGE`, `SEEN` in js/kickScene.js, used by the light view too. In play only. Check: `node tools/arena/kick/ball.mjs 3d 2` and `light 2`; "lost" has to stay 0.

## The outside
`BOWL` in `js/parkMap.js`, the twin of `ARENA`. The stand that opens the game is `PLAY` entry `{ id: "kick", on: "bowl", t: "Harbor Kickoff", ... }` on the stadium's plaza.

## Keepers and offside (Dec 26, after the first day)
- **Keepers, what we aim for.** Real top division keepers save about 6 to 7 in 10 shots on target, and about 1 shot in 24 from outside the box goes in against 1 in 7 from inside. An arcade game wants more goals than that on a small pitch. So: level clubs, 5 v 5, about 9 goals a match and 6 in 10 saved; 11 v 11, 2 to 3 goals and 7 in 10 saved. From close in most still score, from distance it takes a corner. `saveNow()` holds the numbers: how far they stretch, how hard it is hit, how high, and how long they had to see it. They hold on to more, and push the rest round the post or over the bar instead of back in front.
- **Offside.** The real rule: judged when a mate kicks it (`judge`), called when the one who was past plays it (`called`); level is on; not in their own half, behind the ball, or straight from a throw-in, corner or goal kick. A save or a block by the other side doesn't clear it, a pass or a tackle of theirs does. Runners hold the line until the kick, now and then one goes early (`sly`), passers don't pick a mate who is past it, and mates who were past it leave the ball alone.
- Measured with tools/arena/kick-core.test.mjs, which also has a second referee that checks every call.

## Math from their own match (Dec 26)
- `G.stat` is what students are asked about (js/statMath.js, `numbers()` in js/kickRules.js), so it counts what a person watching would: `pass` when a pass, through ball or lob leaves the foot, `ok` when a mate gets it (not a header on), `shots` when one is struck, `on` once a shot at most and never for an own goal. Check: tools/arena/stat-math.test.mjs.
