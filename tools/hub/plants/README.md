# The plants outside the Arcade

Grass, leafy trees, palms, shrubs and flowers, as one piece of their own.

| File | What it is |
|---|---|
| `js/outsidePlants.js` | Draws them. `createPlants(T, o)` gives `{ group, update, through, setQuality, setCalm, info, dispose }`; every option is listed at the top of the file. |
| `js/outsidePlantSpots.js` | Where they stand: today's own spots, and where grass may grow. |
| `art/hall/plants.webp`, `plants-s.webp` | The leaf, frond, flower, grass and bark pictures (High; Medium and Low). |
| `tools/hub/plants/draw.py` | Draws those pictures from formulas. Nothing is a photo or came from anywhere else. |
| `tools/hub/plants/bench.html` | The plants on a bare lawn with three.js's own sun, shadows and sky. |
| `tools/hub/plants/plants.test.mjs` | Checks the spots: off the ways, the square and the buildings. |

## Plugging in
Branch `outside-plants-plugged` holds one small commit that shows it, in `js/coast3d.js`, `js/coastLand.js` and `js/pathIsles.js`:
make it once the light and the ground are there, add `plants.group` to the lighthouse's own map, call `plants.through(!at.here)` and
`plants.update(t, { x, z, yaw })` each frame, and `plants.dispose()` at the end. If its picture can't be fetched, `createPlants` fails, so catch it and go on without plants.
Draw a shadow picture made once before the first `update()`: after that only what is in view is in the lists (with `shadows: true` everything stays in).

## What it costs (everything the plants draw; measured Dec 23 2026, most of twenty views)
| Level | Draws | Triangles | Picture to fetch |
|---|---|---|---|
| High | 8 | up to 94,000 | 392 KB |
| Medium | 8 | up to 38,000 | 148 KB |
| Low | 7 | up to 14,000 | 148 KB |

From inside the hall, through the open door, only the trees are drawn: 2 draws.

## Ideas from, and nothing copied from
GPU Gems 3 ch. 16 (how Crysis bends its plants), Sucker Punch's GDC 2021 talk on the grass in Ghost of Tsushima, Codrops "How to make the fluffiest grass with three.js" (2025),
"Procedural Instanced Forest" on the three.js forum, Ben Golus on anti-aliased alpha test. Every line and picture here was written or drawn for this.
