# Harbor Kickoff: where the picture's parts come from

**How the players move, the recorded part** (`js/kickMoves.data.js`, made by `tools/arena/kick/moves.mjs`)
The Carnegie Mellon University Graphics Lab motion capture database, taken from github.com/meshula/cmu-mocap (the BVH version). Five short, trimmed clips:
the jog (subject 09, trial 01), running backward (141, 31), the pass (10, 01), the shot (11, 01) and the lob (10, 06). Standing, walking, running, the side steps
and the ready stance are the ones Harbor Hoops already has (`js/hoopsMoves.data.js`, see `tools/arena/run/SOURCES.md`). CMU: the data is free for use in research
and commercial projects worldwide; it may be used in products, but the data itself may not be resold as it is. They ask for this line:

> The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

**How the players move, the hand-made part**
Every other move is ours, set by hand as a few key poses in `tools/arena/kick/moves.mjs`: header, foot and chest trap, standing and slide tackle, step over, ball roll,
drag back, cut, stumble, fall, throw-in, block, the keeper's saves, dives, scoop, bowl and punt, the celebrations, and the sad ones.

**Everything else is ours**: the characters (`js/kid3d.js`, `js/hoopsBody.js`), the kits and the ball (`js/kickKit.js`), the pitch, goals, stands and boards
(`js/kickPitch.js`), the camera (`js/kickCam.js`) and the drawing (`js/kickScene.js`). All pictures are painted by the code when the game opens; nothing is downloaded.
No league, club, player, brand or other game's name, badge, kit or art is used.

Fonts on the boards are the site's own, with the browser's plain ones if they are not there yet. Three.js (MIT) is `js/vendor/three.min.js`, as in the rest of the site.
