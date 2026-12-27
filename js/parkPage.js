/* ==========================================
   Anchor Board — Harbor Park by itself, the page round the 3D (Dec 26 2026, QUEUE 400). Eddie: "you can walk around the park ... make it where they can only be in that specific area". The six courts and fields and the three stadiums over
   their bridges, with nothing of the town behind it but what can be seen. The page is js/areaPage.js, the same as the fair's; this is what is the park's own: its map, its places (js/parkPlaces.js) and its 3D (js/parkWalk.js, loaded only then).
   makeParkPage(o) -> as js/areaPage.js makeArea says.
========================================== */
import { makeArea } from "./areaPage.js?v=2";
import { PLACES, GROUPS, VIEW, INSET, HALF, lay } from "./parkPlaces.js?v=2";
import { PLOTS, WALKS, LOOKOUT, ARENA, PLAZA, isleD, BOWL, LANDING, TURF, bowlD, RIDGE, ridgeD, ridgeOf, placeOf, from, FIELD, COURT, DIAMOND } from "./parkMap.js?v=15";
import { landD, toTown, ARCADEBOX, BAYBOX, WARDBOX, LOBBYBOX } from "./townMap.js?v=19";
const NS = "http://www.w3.org/2000/svg", TAU = Math.PI * 2, r = Math.round;

/** The map, drawn from the same numbers as the park itself (js/parkMap.js). North is up. */
function drawMap() {
    const s = document.createElementNS(NS, "svg"), pts = (a, shut = true) => "M" + a.map((q) => r(q[0]) + "," + r(q[1])).join("L") + (shut ? "Z" : ""), box = (q, c, k = 0) => `<rect class="${c}" x="${r(q.x0)}" y="${r(q.z0)}" width="${r(q.x1 - q.x0)}" height="${r(q.z1 - q.z0)}" rx="${k}"/>`, disc = (x, z, q, c) => `<circle class="${c}" cx="${r(x)}" cy="${r(z)}" r="${r(q)}"/>`, line = (a, w, c) => `<path class="${c}" d="${pts(a, false)}" stroke-width="${w}"/>`;
    const shore = (D, x, z, d) => Array.from({ length: 180 }, (_, i) => { const a = (i / 180) * TAU, X = Math.sin(a), Z = Math.cos(a); let lo = 0, hi = 4200; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (D(x + X * m, z + Z * m) < d) lo = m; else hi = m; } return [x + X * lo, z + Z * lo]; }), isle = ARENA.isle, small = ([x, z], t) => `<g transform="translate(${x} ${z}) scale(${HALF}) translate(${-x} ${-z})">${t}</g>`;   // an island and its bridge, half size (js/parkPlaces.js lay)
    let h = [[90, "s2"], [0, "s1"], [-80, "g"]].map(([d, c]) => `<path class="${c}" d="${pts(shore(landD, 15, -1000, d))}"/>${small(INSET.east, `<path class="${c}" d="${pts(shore(isleD, isle.x, isle.z, d))}"/>`)}${small(INSET.west, `<path class="${c}" d="${pts(shore(bowlD, BOWL.isle.x, BOWL.isle.z, d))}"/>`)}${small(INSET.north, `<path class="${c}" d="${pts(shore(ridgeD, RIDGE.isle.x, RIDGE.isle.z, d))}"/>`)}`).join("");
    for (const w of WALKS) h += box(w, "pv"); h += disc(LOOKOUT.x, LOOKOUT.z, LOOKOUT.r, "q") + small(INSET.east, box({ x0: ARENA.span.x0, x1: ARENA.span.x1, z0: ARENA.span.z - 80, z1: ARENA.span.z + 80 }, "w") + disc(PLAZA.x, PLAZA.z, PLAZA.r, "q") + `<ellipse class="b" cx="${ARENA.x}" cy="${ARENA.z}" rx="${ARENA.rz}" ry="${ARENA.rx}"/><ellipse class="z" cx="${ARENA.x}" cy="${ARENA.z}" rx="${ARENA.rz * 0.5}" ry="${ARENA.rx * 0.6}"/>`);
    h += box({ x0: LANDING.x0, x1: LANDING.x1, z0: LANDING.z - LANDING.w, z1: LANDING.z + LANDING.w }, "q") + small(INSET.west, box({ x0: BOWL.span.x0, x1: BOWL.span.x1, z0: BOWL.span.z - 80, z1: BOWL.span.z + 80 }, "w") + box({ x0: TURF.x - TURF.hx - TURF.edge, x1: TURF.x + TURF.hx + TURF.edge, z0: TURF.z - TURF.hz - TURF.edge, z1: TURF.z + TURF.hz + TURF.edge }, "q", 40) + `<ellipse class="b" cx="${BOWL.x}" cy="${BOWL.z}" rx="${BOWL.rz}" ry="${BOWL.rx}"/>` + box({ x0: BOWL.x - BOWL.rz * 0.42, x1: BOWL.x + BOWL.rz * 0.42, z0: BOWL.z - BOWL.rx * 0.6, z1: BOWL.z + BOWL.rx * 0.6 }, "z", 20) + line([[BOWL.x - BOWL.rz * 0.42, BOWL.z], [BOWL.x + BOWL.rz * 0.42, BOWL.z]], 16, "k"));
    const turned = (x0, z0, x1, z1) => { const [a, b] = ridgeOf(x0, z0), [c, d] = ridgeOf(x1, z1); return { x0: Math.min(a, c), x1: Math.max(a, c), z0: Math.min(b, d), z1: Math.max(b, d) }; }, hx = TURF.hx + TURF.edge, hz = TURF.hz + TURF.edge, W = RIDGE.rx * 0.6, D = RIDGE.rz * 0.42, yard = (x) => line([[RIDGE.x + x, RIDGE.z - D], [RIDGE.x + x, RIDGE.z + D]], 12, "k");   // the football stadium behind the park: the soccer one turned a quarter, a field with its lines in it
    h += small(INSET.north, box({ x0: RIDGE.span.x - 80, x1: RIDGE.span.x + 80, z0: RIDGE.span.z0, z1: RIDGE.span.z1 }, "w") + box(turned(TURF.x - hx, TURF.z - hz, TURF.x + hx, TURF.z + hz), "q", 40) + `<ellipse class="b" cx="${RIDGE.x}" cy="${RIDGE.z}" rx="${RIDGE.rx}" ry="${RIDGE.rz}"/>` + box({ x0: RIDGE.x - W, x1: RIDGE.x + W, z0: RIDGE.z - D, z1: RIDGE.z + D }, "z", 20) + [-0.8, -0.4, 0, 0.4, 0.8].map((q) => yard(q * W)).join(""));
    for (const p of PLOTS) h += box(p, "z", 40); const soc = placeOf("soccer"), hoo = placeOf("hoops"), ball = placeOf("baseball");
    h += line([[soc.x, soc.z - FIELD.hz], [soc.x, soc.z + FIELD.hz]], 10, "k") + `<circle class="k" cx="${soc.x}" cy="${soc.z}" r="110" stroke-width="10"/>` + line([[hoo.x - COURT.hx, hoo.z], [hoo.x + COURT.hx, hoo.z]], 10, "k") + `<path class="k" d="${pts([[0, 0], [-DIAMOND.base * 0.707, -DIAMOND.base * 0.707], [0, -DIAMOND.base * 1.414], [DIAMOND.base * 0.707, -DIAMOND.base * 0.707]].map(([x, z]) => { const c = Math.SQRT1_2; return from(ball, x * c + z * c, -x * c + z * c); }))}" stroke-width="12"/>`;
    for (const b of [ARCADEBOX, BAYBOX, WARDBOX, LOBBYBOX]) h += box(b, "off", 16);   // the town, shut: there to find your way by
    s.setAttribute("viewBox", VIEW.join(" ")); s.setAttribute("aria-hidden", "true"); s.innerHTML = h; return s;
}
export const PARK = {
    id: "park", t: "Harbor Park", the: "the park", places: PLACES, groups: GROUPS, view: VIEW, map: drawMap, seen: "anchorboard-park-seen", rest: "anchor-3d-park", walk: "Walk the park in 3D",
    hello: "You're in Harbor Park. The soccer field is on the left and the basketball court on the right.", load: () => import("./parkWalk.js?v=4").then((m) => m.openPark),
    where: (q) => { const [x, z] = lay(...toTown(q.x, q.z)); return { x, z, yaw: q.yaw + Math.PI / 2 }; },   // the student stands on the hall's map
};
export const makeParkPage = (o) => makeArea(PARK, o);
