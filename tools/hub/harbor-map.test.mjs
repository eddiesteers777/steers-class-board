// The harbor map's places (js/harborMapCore.js, QUEUE 414) against the world's own maps: every place a student can pick is somewhere they can really stand, and what is closed is closed for the right reason.   node tools/hub/harbor-map.test.mjs
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { PLACES, KEYS, landing, shown, shutOf } from "../../js/harborMapCore.js";
import { PLAY } from "../../js/parkMap.js";
import { PLACES as YARD } from "../../js/parkPlaces.js";
import { PLACES as FAIR } from "../../js/fairPlaces.js";
import { TOWN } from "../../js/townMap.js";
let n = 0; const ok = (t, f) => { f(); n++; console.log("ok " + t); };
ok("every place and spot in the park and the fair is one the 3D world has", () => { for (const p of PLACES.filter((q) => q.key === "park" || q.key === "fair")) for (const s of p.spots || [{ id: "" }]) { const at = landing(p.id, s.id); if (p.key === "fair") { assert(!at || FAIR.some((q) => q.id === at), at); continue; } assert(at, p.id); assert(PLAY.some((q) => q.id === at) && YARD.some((q) => q.id === at) && TOWN.some((q) => q.id === at && q.kind === "pitch"), at); } });
ok("each spot in the park stands by its own field, and its games are that field's", () => { const on = { arena: "arena", bowl: "bowl", ridge: "ridge" }; for (const p of PLACES.filter((q) => q.key === "park")) for (const s of p.spots || [p]) { const field = on[p.id] || s.id, own = PLAY.filter((q) => q.on === field).map((q) => q.id).sort(); assert.deepEqual([...s.games].sort(), own, field); assert(own.includes(s.at)); } });
ok("every picture is there, and every pin is on the map", () => { for (const p of PLACES) for (const s of [p, ...(p.spots || [])]) { assert(existsSync(new URL("../../art/harbor/at/" + s.pic + ".webp", import.meta.url)), s.pic); assert(s.x > 0 && s.x < 100 && s.y > 0 && s.y < 100); } for (const f of ["map", "map-s", "mapfog"]) assert(existsSync(new URL("../../art/harbor/" + f + ".webp", import.meta.url))); });
const all = { arc: true, mp: true, wd: true, pk: true, fr: true }, shut = (d, ar = "all") => shown({ shut: shutOf({ ...all, ...d }, ar) }).filter((x) => x.why).map((x) => x.p.id).sort().join();
ok("closed doors close the right places", () => {
    assert.equal(shut({}), ""); assert.equal(shut({ arc: false }), "arcade,arena,art,bowl,fair,park,ridge"); assert.equal(shut({ pk: false }), "arena,bowl,park,ridge"); assert.equal(shut({ fr: false }), "fair"); assert.equal(shut({ fr: undefined }), "fair"); assert.equal(shut({ wd: false }), "ward"); assert.equal(shut({ mp: false }), "path");
    assert.equal(shut({}, "pk"), "arcade,art,fair,path,ward"); assert.equal(shut({}, "arc"), "arena,art,bowl,fair,park,path,ridge,ward");
});
ok("a star stands only on an open place whose game counts, and a class with no My Path has none on its map", () => {
    const st = (gs, s = {}) => shown({ gs, shut: s }).filter((x) => x.star).map((x) => x.p.id).join(); assert.equal(st(["pace"]), "park"); assert.equal(st(["hoops"]), "arena"); assert.equal(st(["pace"], { park: "Closed" }), ""); assert.equal(st(["climb"]), ""); assert(!shown({ path: false }).some((x) => x.p.id === "path"));
});
ok("the switches are the hub server's five", () => assert.deepEqual(KEYS.map((k) => k[1]).sort(), ["arc", "fr", "mp", "pk", "wd"]));
console.log(n + " checks passed");
