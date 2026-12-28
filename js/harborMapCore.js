/* ==========================================
   Anchor Board — the harbor map, its numbers and words (Dec 27 2026, QUEUE 414). Eddie: "something that shows the full map to me and students & then you can click where [you] want to spawn in and go (that they can)".
   PLACES: { id, t (its name), d (one line), c (its color), x, y (where its pin points, % of the picture art/harbor/map.webp), s (how long the pin's stem is), dn (its name hangs under the point), pic (art/harbor/at/),
             key: which door it goes with, area: [middle x, y, how wide, how tall] in % (the fog over it), games: the ones played there (js/gameWork.js ids),
             spots: [{ id, t, x, y, pic, at, games }] where in it they can start, at: what the 3D world calls it (js/hallPage.js at, js/parkPlaces.js, js/fairPlaces.js) }
   The picture is the real town, park, stadiums and fair seen from above. My Path's lighthouse and the fair are really a boat ride and a zip line farther out, so the map says it is not to scale.
   Numbers only: tools/hub/harbor-map.test.mjs runs this in node and checks every place against the world's own maps.
========================================== */
const park = (id, t, x, y, pic, at, games) => ({ id, t, x, y, pic, at, games });
export const PLACES = [
    { id: "lobby", t: "Main Lobby", d: "Your work, the week and every way out.", c: "#F2B33D", x: 49.27, y: 46.5, s: 46, pic: "lobby", key: "", area: [49.3, 48, 13, 17] },
    { id: "arcade", t: "Arcade", d: "Walk the hall and play any machine.", c: "#FF8A3D", x: 39.77, y: 50.76, s: 16, pic: "arcade", key: "arcade", area: [39.8, 51, 15, 16] },
    { id: "ward", t: "Wardrobe", d: "Change your character's look.", c: "#B98CFF", x: 57.16, y: 50.91, s: 16, pic: "ward", key: "ward", area: [57.4, 52, 10, 14] },
    { id: "art", t: "Art Studio", d: "Draw and paint with a view of the water.", c: "#FF7FA8", x: 39.38, y: 63.12, s: 14, dn: true, pic: "paint", key: "art", area: [39.4, 62, 9, 11] },
    { id: "path", t: "My Path", d: "Take the ferry to your lighthouse and islands.", c: "#58D5C1", x: 16.6, y: 65.5, s: 26, pic: "path", key: "path", area: [16.8, 74, 35, 42] },
    { id: "park", t: "Harbor Park", d: "Walk the fields and play the sports games.", c: "#7AD15A", x: 47.6, y: 35.5, s: 12, pic: "soccer", key: "park", area: [49, 37, 27, 21], spots: [
        park("soccer", "Soccer field", 44.09, 37.32, "soccer", "keeper", ["field", "stripe", "keeper"]), park("hoops", "Basketball court", 53.06, 35.96, "hoops", "key", ["hoop", "key", "fast"]), park("volley", "Sand volleyball", 59.39, 37.78, "volley", "serve", ["serve"]),
        park("tennis", "Tennis court", 40.66, 44.73, "tennis", "bounce", ["bounce"]), park("baseball", "Baseball diamond", 57.7, 45.6, "baseball", "coach", ["coach"]), park("track", "Track", 43.68, 29.48, "track", "pace", ["pace"])] },
    { id: "arena", t: "Tip Tide Arena", d: "Play Harbor Hoops, the basketball game.", c: "#FF9B45", x: 74.07, y: 38.94, s: 30, pic: "arena", key: "park", at: "hoops", games: ["hoops"], area: [73, 42, 21, 30] },
    { id: "bowl", t: "Full Tide Stadium", d: "Play Harbor Kickoff, the soccer game.", c: "#4FD07B", x: 24.37, y: 34.53, s: 26, pic: "bowl", key: "park", at: "kick", games: ["kick"], area: [26.5, 37, 21, 29] },
    { id: "ridge", t: "Riptide Stadium", d: "Play Harbor Gridiron, the football game.", c: "#FF6B5B", x: 49.79, y: 10.1, s: 16, dn: true, pic: "ridge", key: "park", at: "snap", games: ["snap"], area: [49.8, 12, 17, 26] },
    { id: "fair", t: "The fair", d: "Go-karts, putt-putt, the midway and the rides.", c: "#5CC4FF", x: 83.93, y: 70, s: 26, pic: "gate", key: "fair", area: [84, 81, 31, 42], spots: [
        park("gate", "Main gate", 83.9, 84, "gate", "", []), park("kart", "Kart track", 76.85, 76.97, "kart", "kart", []), park("putt", "Mini golf", 91.15, 81.08, "putt", "putt", ["bank"])] },
];
/** The doors a teacher opens and closes: [the map's word, the server's (functions-hub/lobby.js), its name, what else goes with it]. */
export const KEYS = [["arcade", "arc", "Arcade", "The Art Studio goes with it"], ["ward", "wd", "Wardrobe", ""], ["path", "mp", "My Path", ""], ["park", "pk", "Harbor Park", "And the three stadiums"], ["fair", "fr", "The fair", ""]];
export const placeOf = (id) => PLACES.find((p) => p.id === id) || null;
export const spotOf = (p, id) => (p && p.spots && (p.spots.find((s) => s.id === id) || p.spots[0])) || null;
/** What the 3D world calls where they land, or "". */
export const landing = (id, spot) => { const p = placeOf(id); return !p ? "" : p.spots ? spotOf(p, spot).at : p.at || ""; };
/** home: { t, d } what the first place is called where a class has no lobby to walk in.
    now: { shut: { arcade, ward, art, path, park, fair: "" or why it is closed }, path: does this class have a My Path, gs: games that count for their game work, home } -> each place as this student has it: { p, why, star } */
export function shown(now) {
    const gs = (now && now.gs) || [], shut = (now && now.shut) || {}, has = (l) => (l || []).some((g) => gs.includes(g));
    return PLACES.filter((p) => p.id !== "path" || now.path !== false).map((p) => (p.id === "lobby" && now.home ? Object.assign({}, p, now.home) : p)).map((p) => ({ p, why: p.key ? shut[p.key] || "" : "", star: !(p.key && shut[p.key]) && (has(p.games) || (p.spots || []).some((s) => has(s.games))) }));
}
/** A period's doors as the server says them ({ arc, mp, wd, pk, fr }) and where the class can walk ("" "arc" "pk" "fr" "go" "all") -> shut, as above, with the words a teacher reads. The park and the fair are closed whenever the Arcade is, and so is the Art Studio. */
export function shutOf(d, ar) {
    const no = "Closed for this class.", with_ = "Closed with the Arcade."; if (/^(arc|pk|fr)$/.test(ar)) return { arcade: ar === "arc" ? "" : no, ward: no, art: no, path: no, park: ar === "pk" ? "" : no, fair: ar === "fr" ? "" : no };
    return { arcade: d.arc ? "" : no, ward: d.wd ? "" : no, art: d.arc ? "" : with_, path: d.mp ? "" : no, park: d.pk === false ? no : d.arc ? "" : with_, fair: d.fr !== true ? no : d.arc ? "" : with_ };
}
