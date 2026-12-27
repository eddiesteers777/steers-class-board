# Riptide Stadium and Harbor Gridiron: the contract (Dec 27 2026)

Eddie, Dec 27: "I want to build a football stadium but I want to use the shell of the soccer stadium to not waste tokens. I want it to do directly behind the park. I want it to be build like NCAA (the new one) I don't want to
get to caught up in the graphics just the game play. Swarm it and make it great. You have creative freedom."

So: the soccer stadium's building again, in football dress, on an island straight behind (north of) Harbor Park; inside it, American football that PLAYS like the best current college football video game: pick a play from
cards, line up, read the defense, snap, throw to a numbered receiver (tap: touch, hold: bullet), hand off, read option, speed option, RPO, juke, spin, truck, hurdle, dive; on defense pick a coverage, chase, tackle, jump the
route; downs, a clock, momentum, a loud home crowd, field goals, going for two, college overtime from the 25. Gameplay first. Reuse; don't redraw.

Names: **Riptide Stadium** (the building), **Harbor Gridiron** (the game, key `snap`). Files: outside `js/ridge*.js`, game `js/snap*.js` + `css/snap.css`.

Read the twin first: `tools/arena/kick/BUILD.md` and the `js/kick*.js` (or `js/bowl*.js`) files of your part. Everything here is that, with football in it. Copy the feel of that code; import from it wherever it fits instead of copying.

## Rules for everyone
- One shared working tree: `/home/user/steers-class-board`, branch `claude/project-thread-du46tz`. **Run no git command that changes anything.** Reading git is fine.
- Touch only the files you own (below). Need something in another file? Say so in your report. Never edit `js/kick*.js`, `js/hoops*.js` (other people work on them). Exception: adding an `export` word is not worth it either; copy the few lines.
- House style: ES modules, no build step, no libraries but `js/vendor/three.min.js?v=3`. Dense lines, plain-word comments that say WHY, a header comment on every new file (date, what it is, exports).
- Imports carry `?v=N`. New files `?v=1`. An existing file: the number the rest of `js/` uses now (two numbers load two copies). Never raise a version; the lead does that at go-live.
- Public repo, children's site: no other game's, league's, college's, team's, brand's or real player's name anywhere (code, comments, text). First names only. Words a student reads: no em-dashes, short, plain.
- Nothing is taken away for a wrong answer. Scores only go up. No injuries, no fights, no taunting; helmets on.
- It must open and run on a student's Chromebook. That beats every look.
- Machine: 4 cores, 15 GB, no graphics chip; Chromium draws in software and is slow. At most ONE Chromium at a time each, under a lock (`flock /tmp/kick-cam/N`, see `tools/hub/hall/cam.sh`). Playwright is installed (`import { chromium } from "playwright"`). Never `playwright install`. Kill only what you started, by its pid. No long sleeps.
- Look at your own pictures before you say something is done. Be frugal: read what you need, not whole big files; no more than a few rounds of pictures. Don't start agents of your own.
- Final report: under 350 words. Which model you are, files made or changed, what was checked with numbers, what is left, what another part must know. No code.

## Who owns what
| Part | Files |
|---|---|
| Lead | `js/snapField.js` (numbers), `js/snapBook.js` (plays), `js/snapCore.js` (the game: rules, ball, minds), `tools/arena/snap-core.test.mjs`, this file, QUEUE.md, git |
| Outside | new `js/ridgeArt.js`, `ridgeBridge.js`, `ridgeHouse.js`, `ridgeIsle.js` (as thin as they can be, on top of `bowl*.js`, which you may change so it can be used twice); changes in `js/parkMap.js`, `townMap.js`, `parkLight.js`, `park3d.js`, `parkLand.js`, `parkPlace.js`, `parkPlaces.js`, `parkPage.js`, `parkWalk.js`, `parkWorld.js`, `town3d.js`, `townSquare.js`, `townFar.js`, `rideFar.js`, `arenaFar.js`, `seaWater.js`; `tools/hub/**` |
| Picture | new `js/snapPitch.js`, `snapAnim.js`, `snapMoves.js`, `snapKit.js`, `snapCam.js`, `snapScene.js`, `snapSoft.js`; `tools/arena/snap/see.html`, `shoot.mjs` |
| Page | new `js/snapPlay.js`, `snapRules.js`, `snapSound.js`, `snapCards.js` (the play cards), `css/snap.css`; changes in `js/soloGames.js`, `solo.html`, `css/crest.css`, `functions-hub/core.js`, `js/gameWork.js`, `js/cabCard.js`, `js/cabScreens.js`, `js/statMath.js` only if it must; `tools/arena/snap/index.html`, `build.mjs`, `try.html`, `fake/`, `tools/arena/snap.test.mjs`, small edits to `tools/arena/park.test.mjs`, `tools/hub/game-work.test.mjs`, `cab-shows.test.mjs` |

## The field: `js/snapField.js`, the plays: `js/snapBook.js`
Read both; they are done. x is the length: **the student's side always attacks +x**, z the width, y up, 60 units a meter, 55 a yard. The camera always stands behind the student's side looking along +x: screen up = +x, screen right = +z, on offense and on defense (then you look over your own defense at the other team coming toward you).

## The game: `js/snapCore.js` (pure, no page, no 3D)
`makeGame(o) -> G`
- `o = { mode: "walk" | "game" | "drill" | "ot", seed, teams: [[man x11], [man x11]], secs }`. A man: `{ nm, lk, no, skill 0..1 }`; the same eleven play offense and defense. Team 0's first is the student (quarterback, and a linebacker). `secs`: seconds on the clock in a quarter (Infinity: one endless quarter, for a race).
  `walk`: practice, plays against a slow defense, no score, no clock. `game`: four quarters. `drill`: two minute drill, your ball, down by 4, one drive after another gets no easier. `ot`: overtime, each side from the 25, again and again until somebody leads.
- `G.step(dt, input)`; input `{ x, z, run, act, f, e, r, q, n }`: x, z the way to go on the field (length up to 1; x is up the screen), `run` sprint, five buttons held or not, `n` 0 or the number (1 to 5) of the receiver button held. What each button does right now is in **`G.does`** `{ act, f, e, r, q }`, each null or a word: `snap flip keep pitch truck juke spin hurdle dive away catch tackle switch jump rush kick`. The page puts words and pictures on the buttons from that alone.
  Throw: press a receiver's number; let go quickly for a soft high ball, hold for a bullet (`G.meter`); the stick at that moment leads the receiver. Kick: the arrow swings by itself, hold act for power and let go.
- `G.take() -> [{ k, ... }]` what happened since last asked.
- **States, `G.state`:** `"call"` (waiting for `G.choose({ id, flip })`: an offense play id when `G.side === 0`, a defense call id when `G.side === 1`; `G.menu` is the list of ids to offer, best first; also `G.choose({ id: "fg" | "punt" | "xp" })` when in `G.kicks`), `"line"` (they walk to their places; `G.ready` once the ball can be snapped; the other side snaps by itself), `"live"`, `"dead"` (the whistle, a second or two), `"kick"` (a kick being aimed), `"break"` (after a score, a change of sides or a quarter), `"over"`.
- **`G.ask`** true (always in state `"break"` or `"call"`): the game waits for a question; `G.why`: `drive | score | quarter | half | third | overtime`. The page asks, then calls `G.go(ok)`. Right: a big return (your drive starts further up, or theirs further back) and momentum. A miss: the usual spot. Nothing is lost.
- `G.players` (22): `{ id, team, nm, lk, no, i (place in the list), pos (of OFF or DEF, for this play), off: is on offense, big: 1 to 1.14 how large to draw them, x, y, z, vx, vz, ax, az, face, ball, stance: null | "two" | "three" | "under" | "hands" | "down", back: true while running backwards or sideways watching the play, eng: the player they are blocking or being blocked by, or null, act: null | { k, t, id, secs, hit, side, left, high, pow, n, who }, look: [x, y, z] | null, tired 0..1, on: true while on fire }`. `face`: 0 looks along +z, turns toward +x (ahead is `[sin face, cos face]`). `act.k`: a key of `ACTS`. `act.side`: -1 | 1, in the player's own left(+1) / right(-1). `act.high` 0..1 how high the ball is met. `tackled`: `act.n` 0 forward, 1 back, 2 sideways, `act.who` the tackler (`wrap`, `hit`, `dive` with `act.who` the one hit). While `ball` is true they carry it: high in the chest for a quarterback behind the line (`G.pocket`), tucked under the arm otherwise. `pose` is written by the picture.
- `G.ball = { x, y, z, vx, vy, vz, by, kind: "snap" | "hand" | "pitch" | "pass" | "kick" | "loose" | "", spiral: 0..1, hot }`; draw it pointed along its way when it flies.
- `G.me` who the student moves, `G.next` who a switch would go to, `G.t`, `G.fire [s, s]`, `G.heatOf [0..3, 0..3]`, `G.heat(team, n)`, `G.mo` -1..1 (momentum, over 0: the student's side; the crowd follows it), `G.score [a, b]`, `G.field` (FIELD), `G.mode`.
- `G.drive = { team, down, togo, yard (0 own goal line, 100 the other), goal: goal to go }`, `G.side` = drive.team, `G.los` the line of scrimmage as x, `G.mark` the first-down line as x, or null with goal to go. `G.clock = { q: 1..4 (5 overtime), left, on: running }`. `G.play` the offense's play now, or null (on defense it stays null until the snap), `G.call` the defense's (null while the student is on offense and hasn't earned the look).
- `G.catchers`: before the snap and while the quarterback may throw, on the student's offense: `[{ n, p, pts: [[x, z], ...] the way they will run, open: 0..1 }]`, otherwise `[]`. The picture draws the ways on the grass before the snap (`G.state === "line"`), and the page puts the numbers over their heads (`S.project`), green when open > 0.6.
- `G.pocket`: true while the quarterback behind the line has the ball and may still throw. `G.menu`: ids to offer in state "call". `G.kicks`: which of `fg punt xp` can be chosen now (after a touchdown: `["xp"]`, and any play goes for two; `G.try` is true then).
- `G.aim = null | { x, z, p }` where a ball in the air comes down. `G.meter = null | { k: "throw" | "kick", v: 0..1, n }`.
- `G.kick = null | { k: "fg" | "xp" | "punt", team, dist: yards, swing: -1..1, pow: 0..1, phase: "aim" | "run" | "fly" | "done", good: null | bool, need: 0..1 the power it takes }`.
- `G.last = null | { k: "run" | "pass" | "sack" | "drop" | "pick" | "fumble" | "td" | "fg" | "punt" | "away" | "safety", yards, first: a first down, td, by, t: the play's name }` the play just over. `G.ot = null | { round, first, turn }`. `G.goal = null | { need: 4 }` (drill).
- `G.stat`, each `[ours, theirs]`: `att, cmp, passY, runs, runY, plays, firsts, third, thirdOk, sacks, picks, td, fg, fgTry, bigs`. `G.log`: the yards of each of the student's side's plays in order, minus for a loss (for questions made from their own game).
- Events, `e.k`: `call{side,id} ready snap{p} hand{p,to} fake{p} pitch{p,to} throw{p,to,n,bullet} catch{p,yac} drop{p} swat{p} pick{p} fumble{p} recover{p} juke{p} spin truck{p,won} stiff{p,won} hurdle{p} dive{p} broke{p,from} hit{p,on,hard 0..1} tackle{p,on} sack{p,on} block{p,on} out{p} first{team} turnover{team} td{team,p,yards} try{team,good,pts} fg{team,good,dist} punt{p,yards} safety{team} whistle{n} dead{last} score{team,n} quarter{q} half end{team|-1} fire{team} switch wide{p} (a receiver just came open)`.

## The picture: `js/snapScene.js`
Same shape as `js/kickScene.js` (read its header): `openSnap(canvas, {...}) -> S` with `warm, cast, draw, happened, size, project, way, keep, idle, hit, cut, colors, info, end, lens`, and `js/snapSoft.js` `openSoft` for a computer with no graphics chip, exactly as soccer has them. The recorded runs in `js/kickMoves.data.js` and `js/hoopsMoves.data.js` do for running, backing up and shuffling; what football adds is set by hand.
`view = { cam: "play" | "walk" | "kick" | "td" | "show" | "intro", hype }`. The play camera: behind and above the student's side, the whole formation and about 25 yards of field in the picture before the snap, following the ball afterwards, stepping back for a deep throw so ball and receiver are both seen; never inside a stand or behind a goal post.
On the grass: the line of scrimmage (blue) and the first-down line (amber) while a play is on; routes before the snap; the ring and arrow on the student's player; where a pass comes down.
The field: stripes, yard lines every 5, hash marks, big numbers, end zones in the two teams' colors with HARBOR and RIPTIDE, goal posts at the back. The stands, crowd and lamps are `js/kickPitch.js` `solids`' idea, sized for this field.
Players: `js/hoopsBody.js` bodies in jersey, pants and a **helmet with a face mask** (the face still shows), a little wider at the shoulders. Two teams of eleven in at most 14 different meshes' worth of building time; opens as fast as the soccer match does.
**Limits:** at most 45 draws and 110,000 triangles with all 22 in the picture; no downloads, no shadow maps, no post-processing.

## The page: `js/snapPlay.js`
`mountSnap(U, m)`, the twin of `mountKick`. Ways to play: **Full game** (four quarters of 75 seconds), **Two minute drill**, **Overtime**; practice behind the menu. In a race: endless, from "game".
- **Play cards** (`js/snapCards.js`): in state "call" three cards at a time, each a drawn play from `art()` with its name and one plain sentence; tabs Coach's picks, Runs, Options, Passes, Kicks (on defense: the six calls); arrow keys and Enter or 1, 2, 3 or a tap; Flip. Small enough that the field shows behind. It should take a student two seconds.
- **Keys:** arrows or W A S D move, Shift sprints, Space `act`, F, E, R, Q the other four, **1 to 5 throw** (also: click or tap the receiver's number on the field itself; on a touch screen that is how you throw). A gamepad too: sticks, cross act, and so on, and the four face buttons and right bumper throw while `G.pocket`.
- **The bug:** score, quarter and clock, "2nd & 7", where the ball is (`spotWords`), momentum as a bar that leans, heat flames as in soccer. Words shouted: "Touchdown!", "First down!", "Picked off!", "Sack!", "Broke it!", "Big hit!".
- Hints teach one thing at a time, at the moment it matters, three times at most, as in soccer.
- Questions work as in soccer (`G.ask`, the card, `soloGame`, a question from their own game out of `G.stat` and `G.log` at half time and once late: yards a carry, percent complete, a loss of yards as a negative number, first downs per drive).
- Points kept: touchdown 5, field goal 3, takeaway 2, sack 1, first down 1; same purse and same server limits as `kick`.
- Six made-up rivals, friendly to very good, each with a way they play (`style`), handed on as skill.
