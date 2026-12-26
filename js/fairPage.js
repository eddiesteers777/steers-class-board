/* ==========================================
   Anchor Board — Fairwinds, the page round the 3D (Dec 24 2026, QUEUE 387): the fair on its own island, one zip line away from Anchor Harbor. The island, its places, and (Dec 25, QUEUE 389) the game at Castaway Greens.
   js/hub.js loads this file and css/fair.css only when a student goes there. The page itself is js/areaPage.js (Dec 26, QUEUE 400: Harbor Park alone has the same); this is what is the fair's own: its map, its places
   (js/fairPlaces.js) and its 3D (js/fair3d.js, loaded only then).
   makeFair(o) -> as js/areaPage.js makeArea says.
========================================== */
import { makeArea } from "./areaPage.js?v=1";
import { PLACES, GROUPS } from "./fairPlaces.js?v=2";
import * as P2 from "./fairPlan.js?v=1";
const NS = "http://www.w3.org/2000/svg", TAU = Math.PI * 2;
/** What of the island the map shows: [west, north, how wide, how tall], in the fair's own units. */
const VIEW = [-1770, -1330, 3540, 3100];

/** The map, drawn from the same numbers as the island (js/fairPlan.js). The track and the course come when their files do; without them the map is only plainer. */
function drawMap() {
    const s = document.createElementNS(NS, "svg"), r = Math.round, pts = (a, shut = true) => "M" + a.map((q) => r(q[0]) + "," + r(q[1])).join("L") + (shut ? "Z" : ""), disc = (x, z, q, c) => `<circle class="${c}" cx="${x}" cy="${z}" r="${q}"/>`, box = (x0, z0, x1, z1, c, q = 0) => `<rect class="${c}" x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" rx="${q}"/>`, line = (a, w, c) => `<path class="${c}" d="${pts(a, false)}" stroke-width="${w}"/>`;
    const shore = (d) => Array.from({ length: 160 }, (_, i) => { const a = (i / 160) * TAU, x = Math.sin(a), z = Math.cos(a); let lo = 0, hi = 3000; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (P2.landD(x * m, z * m) < d) lo = m; else hi = m; } return [x * lo, z * lo]; });
    const { PIER, END, ZIP, WALKS, MIDWAY, CAROUSEL, WHEEL, GATE, BOOTHS, BOOTH, ZONES } = P2, spokes = (x, z, q, n) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return line([[x, z], [x + q * Math.sin(a), z + q * Math.cos(a)]], 9, "k"); }).join("");
    let h = `<path class="s2" d="${pts(shore(90))}"/><path class="s1" d="${pts(shore(0))}"/>` + box(-PIER.w, PIER.z0 - 60, PIER.w, PIER.z1, "w") + box(END.x0, END.z0, END.x1, END.z1, "w") + `<path class="g" d="${pts(shore(-80))}"/>`;
    for (const { a, b, w } of WALKS) h += line([a, b], w * 2, "p"); h += line([[0, MIDWAY.z0], [0, MIDWAY.z1]], MIDWAY.half * 2, "p") + disc(CAROUSEL.x, CAROUSEL.z, CAROUSEL.plaza, "q") + disc(WHEEL.x, WHEEL.z, WHEEL.plaza, "q") + `<g class="more">${box(ZONES.kart.x[0], ZONES.kart.z[0], ZONES.kart.x[1], ZONES.kart.z[1], "z", 90)}${box(ZONES.putt.x[0], ZONES.putt.z[0], ZONES.putt.x[1], ZONES.putt.z[1], "z", 90)}</g>`;
    for (const b of BOOTHS) h += box(b.x - BOOTH.d / 2, b.z - BOOTH.w / 2, b.x + BOOTH.d / 2, b.z + BOOTH.w / 2, "b", 16);
    h += disc(CAROUSEL.x, CAROUSEL.z, CAROUSEL.r, "b") + spokes(CAROUSEL.x, CAROUSEL.z, CAROUSEL.r, 12) + box(-WHEEL.r, WHEEL.z - 50, WHEEL.r, WHEEL.z + 50, "b", 24) + disc(830, -752, 162, "b") + spokes(830, -752, 162, 10) + disc(1205, -610, 112, "b") + disc(1012, -334, 84, "b") + disc(-276, 574, 46, "b");
    h += line([[-GATE.half, GATE.z], [GATE.half, GATE.z]], 26, "l") + disc(-GATE.half, GATE.z, 44, "a") + disc(GATE.half, GATE.z, 44, "a"); for (const o of [-ZIP.off, ZIP.off]) h += line([[ZIP.x + o, ZIP.z], [ZIP.x + o, 1900]], 12, "l"); h += disc(ZIP.x + ZIP.off, ZIP.z, 66, "a") + disc(ZIP.x - ZIP.off, ZIP.z + 40, 48, "l2");
    s.setAttribute("viewBox", VIEW.join(" ")); s.setAttribute("aria-hidden", "true"); s.innerHTML = h;
    Promise.all([import("./fairKart.js?v=10"), import("./fairPutt.js?v=7")]).then(([{ TRACK }, { HOLES }]) => {
        const n = 150, road = Array.from({ length: n + 1 }, (_, i) => TRACK.at((i % n) / n)), up = []; let run = []; for (const p of [...road, null]) if (p && p[1] > 60) run.push(p); else { if (run.length > 1) up.push(run); run = []; }
        const way = (a, w, c) => line(a.map((p) => [p[0], p[2]]), w, c), W = TRACK.half * 2; s.querySelector(".more").innerHTML = way(road, W + 44, "l2o") + way(road, W, "r") + up.map((a) => way(a, W + 44, "l2o") + way(a, W, "r")).join("") + way(road, 9, "d") + HOLES.map((o) => `<path class="o" d="${pts(o.edge)}"/>` + (o.cup ? disc(r(o.cup[0]), r(o.cup[1]), 15, "a") : "")).join("");
    }).catch((e) => { console.warn("The map stays plain:", e); });
    return s;
}

export const FAIR = {
    id: "fair", t: "Fairwinds", the: "the fair", places: PLACES, groups: GROUPS, view: VIEW, map: drawMap, seen: "anchorboard-fair-seen", rest: "anchor-3d-fair", walk: "Walk the island in 3D",
    hello: "You're at the fair. The gate is straight ahead, up the pier.", load: () => import("./fair3d.js?v=13").then((m) => m.openFair),
};
export const makeFair = (o) => makeArea(FAIR, o);
