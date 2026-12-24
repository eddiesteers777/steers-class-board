# Piece 1: the town, and how to join it

Branch `harbor-town`, with `claude/project-thread-4nsajh` 0ce0045c and `harbor-ferry` 63ee94b8 merged in: **merging `harbor-town` brings both**. Nothing here is on any live page. No `?v=` number was raised: every new file is `?v=1`.

| File | What it is |
| --- | --- |
| js/town3d.js | the room: `openTown(T, o)`. It makes the dock and the ferry itself, with no option for it |
| js/townLobby.js | the Main Lobby from outside |
| js/townFronts.js | the Arcade and the Wardrobe from outside |
| js/townSquare.js, js/townKit.js | the island, square, walk, hedges, map board, way sign, benches; shared small parts |

## How js/hall3d.js uses it
- It works with the engine as it stands on 0ce0045c: in by the Arcade's doors, across the square, into the Wardrobe, aboard and away were all run through `visit()` and `sail()`.
- The engine keeps hanging both pairs of doors (Arcade and Wardrobe). The Wardrobe's name, lights and "Closed for now" on the town side are the engine's too. The Arcade's sign on the town side and the lobby's three shut pairs are the town's.
- `you.walk` falsy: no ferry today (chain, boards, and the floor closes at the gangway). `you.sea === false`: no dock, no ferry door, no sign or map label for it.
- `you.live`: the words on the banner under the lobby's name. Empty: no banner.
- `o.home: true` when they came back on the ferry. Then `room.port.aboard(theirBody)` and `room.port.land(k)`, as in ../FERRY.md. `room.board(k)` for leaving; `board(null)` puts it back.
- The detail of the shapes is worked out once, for the level the device starts at (`rank`). `tier(k)` later only draws less.

## What it costs, all of it with the dock and the ferry in
| | High | Medium | Low | Limit |
| --- | --- | --- | --- | --- |
| Most triangles at eye level | 367,792 | 268,358 | 198,896 | 420k / 320k / 220k |
| Most draws at eye level | 62 | 60 | 59 | 100 |
| Through the open Arcade door, 320 back | 102k in 31 | 87k in 31 | 73k in 31 | 110k in 45 |
| 150 back | 128k in 34 | 109k in 34 | 93k in 34 | |
| standing in the doorway | 181k in 48 | 148k in 48 | 116k in 47 | |

Through the Wardrobe's door it is about 15k more. **Close to an open door High and Medium are over the 110k asked for**; the old outside was about 253k there.

## Asked of the other pieces
- ../FERRY.md has the ferry's own list: the pair of lit posts at z -5000 in js/coastMap.js to move, Skip after the first ride, the gangplank's foot.
- js/townMap.js needed no change.

## Try it and test it
- tools/hub/harbor/town/index.html (serve the repo), or `node tools/hub/harbor/town/build.mjs OUT` (esbuild) for a folder that stands alone.
- `node tools/hub/harbor/town/town.test.mjs`.
- Not tried: a real browser, Chromebook, Promethean or phone. The pictures and the run through every button were made in plain node by software.
