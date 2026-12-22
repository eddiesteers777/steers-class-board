# Vault Raid board pictures

The 3D pictures the board shows during a Vault Raid (ocean, submarines, chest, vault, shield, podium) are drawn once here
and saved as small files in `art/raid`. The board only moves the finished pictures; it does no 3D work during a game.

    pip install bpy pillow            # Blender as a Python module (Python 3.13)
    cd tools/raidart
    RAID_Q=0.3 python subs.py steel   # a quick look, in /tmp/raidart (RAID_OUT changes the folder)
    python sea.py; python treasure.py; python subs.py
    python pack.py                    # writes art/raid/*.webp

- `subs.py`: a submarine for each vault skin (`SK` holds the colors), the window shine, propeller, crown, coin.
- `treasure.py`: chest (closed, ajar, open), vault room, a door for each skin, its back, wheel, bolt, shield, podium.
- `sea.py`: the backdrop, kelp, fish.
- A new vault skin in `js/vaultCore.js` needs its colors in `SK`, then `subs.py <key>` and `treasure.py <key>`.
- The page places a student's face in the window, and the words on the podium, by percent (css/games.css, `.vrport` and
  `.vrpod3`). If a camera or a size changes here, those numbers change too.

## The other modes (`modes/`, packed to `art/modes`)

    cd tools/raidart
    python modes/isles_map.py         # the map's shapes and neighbors: writes js/islandMap.js and isles.json
    python modes/isles.py base; python modes/isles.py deco; python modes/water.py   # the islands, then the painted sea around them
    python modes/critters.py; python modes/boss.py        # sea creatures and finds; Kraken, ship, storm, trench
    python sea.py reef                # the reef backdrop
    python modes/pack.py              # writes art/modes/*.webp and the five picker cards

The lands are rendered almost white on purpose: the page multiplies the team's color over them (css/modes.css, `.imsvg`)
and lays the trees and rocks (`isles-deco`) on top. If `isles_map.py` changes a shape, render the islands again.
