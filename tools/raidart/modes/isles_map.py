"""Island Grab's map: 6 islands of 4 lands each and 8 harbors, drawn once here so the picture (isles.py) and the tap
areas (js/islandMap.js) always line up. Coordinates are picture units, 1000 x 560, y down.
Run: python isles_map.py   (writes js/islandMap.js and isles.json beside the renders)"""
import json, math, os, random
import numpy as np
from shapely.geometry import Polygon, Point, MultiPoint, LineString
from shapely.ops import voronoi_diagram, polylabel, transform
W, H = 1000, 560
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get("RAID_OUT", "/tmp/raidart"); os.makedirs(OUT, exist_ok=True)
ISLES = [  # key, name, center, radii, the four lands (placed top-left, top-right, bottom-left, bottom-right)
    ("palm", "Palm Keys", (205, 168), (122, 88), ["Palm Point", "Conch Cove", "Driftwood", "Hammock Bay"]),
    ("frost", "Frost Rocks", (500, 138), (124, 84), ["Icicle Pass", "Snowcap", "Penguin Bay", "Blizzard Point"]),
    ("ember", "Ember Isle", (797, 170), (122, 90), ["Smoke Ridge", "The Crater", "Ash Beach", "Lava Flow"]),
    ("vine", "Vine Island", (207, 400), (124, 90), ["Fern Valley", "Toucan Top", "Monkey Falls", "Vine Hollow"]),
    ("fort", "Old Fort Isle", (500, 416), (126, 86), ["Cannon Hill", "Lighthouse", "Shipwreck", "The Ruins"]),
    ("dune", "Dune Island", (795, 398), (124, 90), ["Cactus Flat", "Sun Temple", "Mirage", "Scorpion Pass"])]
HARBORS = [(52, 58), (948, 500), (948, 58), (52, 500), (352, 44), (648, 516), (648, 44), (352, 516)]   # filled in this order, so teams start far apart
def warp(x, y):
    x, y = np.asarray(x, float), np.asarray(y, float)
    return x + 6 * np.sin(y / 17 + x / 60) + 3 * np.sin(y / 7.3), y + 6 * np.sin(x / 19 + 1.3 + y / 50) + 3 * np.sin(x / 8.1)
def blob(c, r, seed):
    rnd = random.Random(seed); ph = [rnd.random() * 6.28 for _ in range(4)]; pts = []
    for i in range(160):
        a = i / 160 * math.tau; k = 1 + .07 * math.sin(2 * a + ph[0]) + .06 * math.sin(3 * a + ph[1]) + .035 * math.sin(5 * a + ph[2]); sq = (abs(math.cos(a)) ** 2.6 + abs(math.sin(a)) ** 2.6) ** (-1 / 2.6)
        pts.append((c[0] + r[0] * k * sq * .93 * math.cos(a), c[1] + r[1] * k * sq * .93 * math.sin(a)))
    return Polygon(pts)
lands, isles = [], []
for gi, (key, name, c, r, names) in enumerate(ISLES):
    b = blob(c, r, gi + 3); rnd = random.Random(gi * 7 + 1); seeds = [(c[0] + sx * r[0] * .48 + rnd.uniform(-9, 9), c[1] + sy * r[1] * .48 + rnd.uniform(-7, 7)) for sy in (-1, 1) for sx in (-1, 1)]
    for _ in range(3):   # even them out
        cells = [g.intersection(b) for g in voronoi_diagram(MultiPoint(seeds), envelope=b.buffer(80)).geoms]
        cells = [next(q for q in cells if q.contains(Point(s))) for s in seeds]; seeds = [((s[0] * .5 + q.centroid.x * .5), (s[1] * .5 + q.centroid.y * .5)) for s, q in zip(seeds, cells)]
    isles.append({"k": key, "nm": name})
    for nm, q in zip(names, cells): lands.append({"nm": nm, "g": gi, "raw": transform(warp, q.segmentize(3))})
for l in lands:
    p = l["raw"].buffer(-2.1, join_style=1).simplify(.45); l["poly"] = p; c = polylabel(p, 1); l["x"], l["y"] = round(c.x, 1), round(c.y, 1)
    c2 = p.centroid; l["x"], l["y"] = round(c.x * .5 + c2.x * .5, 1), round(c.y * .5 + c2.y * .5, 1)
nb = [set() for _ in lands]; sea = []
def link(a, b, over=True):
    nb[a].add(b); nb[b].add(a)
    if over: sea.append([a, b])
for i, a in enumerate(lands):
    for j in range(i):
        b = lands[j]
        if a["g"] == b["g"] and a["raw"].buffer(.6).intersection(b["raw"].buffer(.6)).area > 14: link(i, j, False)
def nearest(ga, gb, skip=()):
    return min(((lands[i]["poly"].distance(lands[j]["poly"]), i, j) for i in range(24) for j in range(24) if lands[i]["g"] == ga and lands[j]["g"] == gb and (i, j) not in skip))[1:]
for ga, gb in ((0, 1), (1, 2), (3, 4), (4, 5), (0, 3), (1, 4), (2, 5)): link(*nearest(ga, gb))
harb = []
for x, y in HARBORS:
    near = sorted(range(24), key=lambda i: lands[i]["poly"].distance(Point(x, y))); harb.append({"x": x, "y": y, "nb": near[:2]})
def path(p): return "M" + "L".join("%.1f %.1f" % c for c in list(p.exterior.coords)[:-1]) + "Z"
from shapely.ops import nearest_points
def lane(pa, pb):
    a, b = nearest_points(pa, pb); mx, my = (a.x + b.x) / 2, (a.y + b.y) / 2; dx, dy = b.x - a.x, b.y - a.y; return "M%.1f %.1fQ%.1f %.1f %.1f %.1f" % (a.x, a.y, mx - dy * .14, my + dx * .14, b.x, b.y)
lanes = [lane(lands[a]["poly"], lands[b]["poly"]) for a, b in sea]
hl = [[lane(Point(h["x"], h["y"]).buffer(22), lands[i]["poly"]) for i in h["nb"]] for h in harb]
js = "/* Made by tools/raidart/modes/isles_map.py: Island Grab's map (picture units, 1000 x 560). Change it there, not here. */\n"
js += "export const W = 1000, H = 560;\n/** The islands: hold all 4 lands of one for a bonus. */\nexport const ISLES = " + json.dumps(isles) + ";\n"
js += "/** nm: name; g: island; x, y: where its number sits; nb: the lands it touches (by land or by a sea lane); d: its outline. */\nexport const LANDS = [\n" + ",\n".join("    " + json.dumps({"nm": l["nm"], "g": l["g"], "x": l["x"], "y": l["y"], "nb": sorted(nb[i]), "d": path(l["poly"])}) for i, l in enumerate(lands)) + "\n];\n"
js += "/** A team's home harbor (never taken), the two lands it reaches, and the lanes to them. */\nexport const HARBORS = [\n" + ",\n".join("    " + json.dumps({**h, "l": hl[i]}) for i, h in enumerate(harb)) + "\n];\n/** Sea lanes between islands. */\nexport const LANES = " + json.dumps(lanes) + ";\n"
open(os.path.join(HERE, "../../../js/islandMap.js"), "w").write(js)
json.dump({"lands": [{"g": l["g"], "nm": l["nm"], "x": l["x"], "y": l["y"], "p": [list(c) for c in list(l["poly"].exterior.coords)[:-1]]} for l in lands], "harb": harb}, open(os.path.join(OUT, "isles.json"), "w"))
print([len(n) for n in nb], sea, [h["nb"] for h in harb], [round(l["poly"].area) for l in lands])
