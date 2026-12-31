/* ==========================================
   Anchor Board — what can be picked in the garage of kart country, and who drives against you (Dec 26 2026, QUEUE 404). Plain lists: the looks are js/kartCars3d.js, the words on the page js/kartPage.js.
   Everything is there from the start: nothing is bought, won, rare or locked. A kart is a body, tires and an engine (QUEUE 410): each one is better at something and worse at something else, and which kart is best depends on the road.
     BODIES, WHEELS, ENGINES   pts: the points each gives and takes (STATS); pointsOf(pick), feelOf(pick): what that makes of a kart (js/kartCore.js)
     TINTS    the color ways (the fair's own: js/fairKartParts.js WAYS)
     HATS     what the driver wears; FLAGS, TRAILS (the color of a drift's sparks at its best, and of the boost)
     RIVALS   the computer's drivers: name, kart, its tires and engine, how they drive: { pace (skill against the others), brave (late braking), slide (how much they drift), rough (how close they pass) }
     START    what a kart looks like before anybody has picked
========================================== */
/** What a kart can be good at: [id, name, short]. Every kart starts at 5 in each. A body, tires and an engine add and take away points, and each part's own points add up to nothing: more of one thing is always less of another. */
export const STATS = [["speed", "Speed", "Speed"], ["acc", "Acceleration", "Accel"], ["turn", "Turning", "Turn"], ["boost", "Drift boost", "Boost"], ["rough", "Dirt and grass", "Dirt"], ["weight", "Weight", "Weight"]], EVEN = 5;
export const BODIES = [
    { id: "launch", t: "Harbor Launch", d: "Even at everything", pts: {} },
    { id: "tug", t: "Little Tug", d: "Heavy and fast, slow to get going", pts: { speed: 1, acc: -1, turn: -2, weight: 2 } },
    { id: "hopper", t: "Dune Hopper", d: "Light and quick to turn", pts: { speed: -2, acc: 1, turn: 2, rough: 1, weight: -2 } },
    { id: "woody", t: "Pine Wagon", d: "Leaps away, wide in the bends", pts: { speed: -1, acc: 2, turn: -2, rough: 1 } },
];
export const WHEELS = [
    { id: "fat", t: "Fat tires", d: "Fine anywhere", pts: {} },
    { id: "spoke", t: "Thin spokes", d: "Fast on pavement, less grip", pts: { speed: 2, turn: -1, rough: -1 } },
    { id: "white", t: "White walls", d: "Drifts charge faster", pts: { boost: 2, speed: -1, rough: -1 } },
    { id: "mud", t: "Mud tires", d: "Dirt and grass hardly slow them", pts: { speed: -1, boost: -2, rough: 3 } },
];
export const ENGINES = [
    { id: "ferry", t: "Ferry engine", d: "Steady all the way", pts: {} },
    { id: "long", t: "Long pipes", d: "High top speed, slow to reach it", pts: { speed: 2, acc: -3, weight: 1 } },
    { id: "spring", t: "Spring motor", d: "Quick off the line, light", pts: { speed: -1, acc: 2, weight: -1 } },
    { id: "boiler", t: "Big boiler", d: "Bigger boosts, a little lazy", pts: { boost: 2, acc: -1, turn: -1 } },
];
const partsOf = (p) => [[BODIES, p.body], [WHEELS, p.wheels], [ENGINES, p.engine]].map(([l, id]) => l.find((q) => q.id === id) || l[0]);
/** The points of a kart with these parts: { speed, acc, turn, boost, rough, weight }, 5 is even. */
export function pointsOf(p = {}) { const o = {}; for (const [k] of STATS) o[k] = EVEN + partsOf(p).reduce((n, q) => n + (q.pts[k] || 0), 0); return o; }
/** What one point is worth on the road (js/kartCore.js). Set with tools/hub/kart/builds.mjs, so that no kart is best everywhere. */
export const WORTH = { speed: 0.006, acc: 0.17, turn: 0.025, boost: 0.035, rough: 1, weight: 0.09 };
/** How that kart drives: { top, acc, turn, weight, boost: each about 1; rough: points over or under even }. */
export function feelOf(p = {}) { const q = pointsOf(p), x = (k) => 1 + (q[k] - EVEN) * WORTH[k]; return { top: x("speed"), acc: x("acc"), turn: x("turn"), weight: x("weight"), boost: x("boost"), rough: q.rough - EVEN }; }
/** Which loop a kart like that is at its best on, or "" when none stands out: what a point more is worth there against the other loops, in hundredths of the race time (tools/hub/kart/builds.mjs). */
const LIKES = { harbor: { acc: 0.13, boost: 0.3, rough: -0.38 }, pine: { speed: -0.11, turn: -0.1, boost: -0.36, rough: 0.36, weight: 0.28 }, kettle: { speed: 0.18, turn: 0.12, weight: -0.33 } };
export function suits(p = {}) { const q = pointsOf(p), l = Object.entries(LIKES).map(([id, w]) => [Object.entries(w).reduce((n, [k, v]) => n + v * (q[k] - EVEN), 0), id]).sort((a, b) => b[0] - a[0]); return l[0][0] > 0.3 && l[0][0] - l[1][0] > 0.3 ? l[0][1] : ""; }
for (const b of BODIES) b.feel = feelOf({ body: b.id });
export const TINTS = ["navy", "amber", "coral", "green", "sky", "violet", "cream"];
export const HATS = [{ id: "open", t: "Open helmet" }, { id: "goggles", t: "Helmet and goggles" }, { id: "none", t: "No helmet: your own hair and hat" }];
export const FLAGS = [{ id: "pennant", t: "Pennant" }, { id: "wind", t: "Windsock" }, { id: "none", t: "None" }];
export const TRAILS = [{ id: "gold", t: "Gold", c: "#FFC94A" }, { id: "teal", t: "Teal", c: "#3FD6C2" }, { id: "rose", t: "Rose", c: "#FF7E9D" }, { id: "white", t: "White", c: "#F2F6FF" }];
export const RIVALS = [
    { id: "skipper", name: "Skipper", body: "launch", tint: "navy", number: 7, wheels: "spoke", engine: "long", how: { pace: 1, brave: 0.6, slide: 0.8, rough: 0.3 } },
    { id: "biscuit", name: "Biscuit", body: "tug", tint: "cream", number: 3, wheels: "fat", engine: "boiler", how: { pace: 0.96, brave: 0.3, slide: 0.3, rough: 0.8 } },
    { id: "gizmo", name: "Gizmo", body: "hopper", tint: "violet", number: 11, wheels: "white", engine: "boiler", how: { pace: 0.98, brave: 0.9, slide: 1, rough: 0.5 } },
    { id: "bramble", name: "Bramble", body: "woody", tint: "green", number: 5, wheels: "mud", engine: "long", how: { pace: 0.97, brave: 0.5, slide: 0.6, rough: 0.4 } },
    { id: "pepper", name: "Pepper", body: "hopper", tint: "coral", number: 9, wheels: "spoke", engine: "spring", how: { pace: 0.99, brave: 0.8, slide: 0.7, rough: 0.6 } },
    { id: "waffles", name: "Waffles", body: "tug", tint: "amber", number: 12, wheels: "white", engine: "long", how: { pace: 0.95, brave: 0.4, slide: 0.4, rough: 0.7 } },
    { id: "breeze", name: "Breeze", body: "launch", tint: "sky", number: 2, wheels: "white", engine: "ferry", how: { pace: 0.97, brave: 0.5, slide: 0.9, rough: 0.2 } },
];
export const START = { body: "launch", tint: "coral", number: 8, hat: "open", wheels: "fat", engine: "ferry", flag: "pennant", trail: "gold" };
/** A pick with anything unknown put right: what is saved may be old. */
export function fit(p = {}) { const has = (l, v, k = "id") => l.some((q) => (k ? q[k] : q) === v), n = Math.round(+p.number); return { body: has(BODIES, p.body) ? p.body : START.body, tint: has(TINTS, p.tint, "") ? p.tint : START.tint, number: n >= 1 && n <= 12 ? n : START.number, hat: has(HATS, p.hat) ? p.hat : START.hat, wheels: has(WHEELS, p.wheels) ? p.wheels : START.wheels, engine: has(ENGINES, p.engine) ? p.engine : START.engine, flag: has(FLAGS, p.flag) ? p.flag : START.flag, trail: has(TRAILS, p.trail) ? p.trail : START.trail }; }
