/* ==========================================
   Anchor Board — what can be picked in the garage of kart country, and who drives against you (Dec 26 2026, QUEUE 393). Plain lists: the looks are js/kartCars3d.js, the words on the page js/kartPage.js.
   Everything is there from the start: nothing is bought, won, rare or locked. The four karts feel a little different and are as fast round a lap as each other (tools/hub/kart-race.test.mjs drives them all).
     BODIES   the karts: feel: { top, acc, turn, weight }, each about 1 (js/kartCore.js)
     TINTS    the color ways (the fair's own: js/fairKartParts.js WAYS)
     HATS     what the driver wears; WHEELS, FLAGS, TRAILS (the color of a drift's sparks at its best, and of the boost)
     RIVALS   the computer's drivers: name, kart, how they drive: { pace (skill against the others), brave (late braking), slide (how much they drift), rough (how close they pass) }
     START    what a kart looks like before anybody has picked
========================================== */
export const BODIES = [
    { id: "launch", t: "Harbor Launch", d: "Does everything well", feel: { top: 1, acc: 1, turn: 1, weight: 1 } },
    { id: "tug", t: "Little Tug", d: "Heavy: shoves the others, slower to get going", feel: { top: 1.02, acc: 0.88, turn: 0.97, weight: 1.25 } },
    { id: "hopper", t: "Dune Hopper", d: "Light and quick to turn", feel: { top: 0.985, acc: 1.12, turn: 1.05, weight: 0.82 } },
    { id: "woody", t: "Pine Wagon", d: "Quick away from a stop", feel: { top: 0.99, acc: 1.18, turn: 0.99, weight: 1.05 } },
];
export const TINTS = ["navy", "amber", "coral", "green", "sky", "violet", "cream"];
export const HATS = [{ id: "open", t: "Open helmet" }, { id: "goggles", t: "Helmet and goggles" }, { id: "none", t: "No helmet: your own hair and hat" }];
export const WHEELS = [{ id: "fat", t: "Fat tires" }, { id: "spoke", t: "Spoked wheels" }, { id: "white", t: "White walls" }];
export const FLAGS = [{ id: "pennant", t: "Pennant" }, { id: "wind", t: "Windsock" }, { id: "none", t: "None" }];
export const TRAILS = [{ id: "gold", t: "Gold", c: "#FFC94A" }, { id: "teal", t: "Teal", c: "#3FD6C2" }, { id: "rose", t: "Rose", c: "#FF7E9D" }, { id: "white", t: "White", c: "#F2F6FF" }];
export const RIVALS = [
    { id: "skipper", name: "Skipper", body: "launch", tint: "navy", number: 7, how: { pace: 1, brave: 0.6, slide: 0.8, rough: 0.3 } },
    { id: "biscuit", name: "Biscuit", body: "tug", tint: "cream", number: 3, how: { pace: 0.96, brave: 0.3, slide: 0.3, rough: 0.8 } },
    { id: "gizmo", name: "Gizmo", body: "hopper", tint: "violet", number: 11, how: { pace: 0.98, brave: 0.9, slide: 1, rough: 0.5 } },
    { id: "bramble", name: "Bramble", body: "woody", tint: "green", number: 5, how: { pace: 0.97, brave: 0.5, slide: 0.6, rough: 0.4 } },
    { id: "pepper", name: "Pepper", body: "hopper", tint: "coral", number: 9, how: { pace: 0.99, brave: 0.8, slide: 0.7, rough: 0.6 } },
    { id: "waffles", name: "Waffles", body: "tug", tint: "amber", number: 12, how: { pace: 0.95, brave: 0.4, slide: 0.4, rough: 0.7 } },
    { id: "breeze", name: "Breeze", body: "launch", tint: "sky", number: 2, how: { pace: 0.97, brave: 0.5, slide: 0.9, rough: 0.2 } },
];
export const START = { body: "launch", tint: "coral", number: 8, hat: "open", wheels: "fat", flag: "pennant", trail: "gold" };
/** A pick with anything unknown put right: what is saved may be old. */
export function fit(p = {}) { const has = (l, v, k = "id") => l.some((q) => (k ? q[k] : q) === v), n = Math.round(+p.number); return { body: has(BODIES, p.body) ? p.body : START.body, tint: has(TINTS, p.tint, "") ? p.tint : START.tint, number: n >= 1 && n <= 12 ? n : START.number, hat: has(HATS, p.hat) ? p.hat : START.hat, wheels: has(WHEELS, p.wheels) ? p.wheels : START.wheels, flag: has(FLAGS, p.flag) ? p.flag : START.flag, trail: has(TRAILS, p.trail) ? p.trail : START.trail }; }
