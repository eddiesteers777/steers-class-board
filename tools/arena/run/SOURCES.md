# Harbor Hoops: where its parts come from

**How the players move** (`js/hoopsMoves.data.js`, made by `tools/arena/run/moves.mjs`)
The Carnegie Mellon University Graphics Lab motion capture database, basketball and walking clips (subjects 06, 78, 102 and 124), taken from
github.com/meshula/cmu-mocap (the BVH version). CMU: the data is free for use in research and commercial projects worldwide; it may be used in
products, but the data itself may not be resold as it is. We keep short, trimmed poses inside the game. They ask for this line:

> The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

**How a possession flows** (ideas and a few numbers in `js/hoopsCore.js`: a timed release, contests, crossovers that beat a leaning defender)
Vibe Basketball, github.com/mike007jd/vibebasketball, MIT License:

> Copyright (c) 2026 mike007jd
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the
> "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish,
> distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the
> following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
> Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
> MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
> CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
> SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

**How much a defender matters** (`GUARD` in `js/hoopsCore.js`): two published figures, used as facts to aim at, no text or data copied. NBA.com tracking for 2022-23, as reported by
breakthroughbasketball.com ("Shot Selection"): threes went in 29.4% of the time with the defender 2 to 4 feet away and 38.6% at 6 to 8 feet. The game's gap is wider on purpose, so that getting open pays.
The step back and the hesitation (`js/hoopsAnim.js` fooling()) are our own poses over the recorded stances: no new motion was added.

**Everything else is ours**: the characters (`js/kid3d.js`), the arena, the ball, the sounds (made in the browser), the rules and the pages.
No league, team, player or other game's name, logo, court design or art is used. Looked at and left out: ezshine/threejs-basketball (AGPL) and projects with no licence.
