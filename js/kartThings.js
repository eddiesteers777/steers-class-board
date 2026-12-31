/* ==========================================
   Anchor Board — what stands in kart country (Dec 26 2026, QUEUE 404). Each part of the land has a file of its own that says what is there; this one asks them all, once, and tells the world what can't be driven
   through, what can be driven on, and what can be knocked over. Numbers only: the looks are made from the very same files by js/kartWorld3d.js.
     dress(world) -> { trees: [{ kind, x, y, z, h, turn }], loose: [{ id, kind, x, y, z, yaw, r, h }], areas }      asked twice it gives the same answer
   An area (js/kartHarborSide.js, js/kartWildSide.js, js/kartFun.js: the free drive's own places, js/kartRoadside.js: along the roads, and the woods) exports:
     things(world, put)      put.round({ x, z, r, h })  put.box({ x, z, yaw, w, l, h })            solid (w, l: half its width and length; h: how high; y0: where its foot is, if not on the ground)
                             put.ramp({ x, z, yaw, w, l, h, y0, shape })                            a wedge to jump from: l half its length, h its lip, driven up along yaw. shape: "wedge" | "kick" (steeper at the lip) | "table" (up, level, down)
                             put.deck({ x, z, r, at(x, z) -> height or null, kind })                 anything else to drive on
                             put.tree(kind, x, z, h, solid = true)                                  kinds: js/outsidePlants.js (palm, tree, oval, shrub, flower) and "pine"
                             put.loose(kind, x, z, yaw)                                             knocked over by a kart: kinds in LOOSE
                             put.clear(x, z, r) -> true when nothing solid or road is within r
     art(names) -> uv        its signs, drawn on the shared sheet (js/townKit.js signArt and friends)
     *pieces(uv) -> [kit]    its looks (js/townKit.js kit(): b, faces, flags, lights, shines), one big thing at a time
========================================== */
import * as harbor from "./kartHarborSide.js?v=1";
import * as wild from "./kartWildSide.js?v=1";
import * as fun from "./kartFun.js?v=1";
import * as road from "./kartRoadside.js?v=1";
/** In this order: what comes later can ask put.clear() about what came before. */
export const AREAS = { harbor, wild, fun, road };
/** What can be knocked over: how wide and tall it is, how heavy (1: a kart's own weight), how it flies. */
export const LOOSE = { crate: { r: 26, h: 48, m: 0.08 }, barrel: { r: 22, h: 60, m: 0.14 }, cone: { r: 15, h: 34, m: 0.02 }, tires: { r: 30, h: 44, m: 0.2 }, hay: { r: 38, h: 46, m: 0.25 }, sign: { r: 14, h: 84, m: 0.05 }, flag: { r: 7, h: 110, m: 0.02 }, pumpkin: { r: 22, h: 34, m: 0.06 }, buoy: { r: 24, h: 60, m: 0.06 }, plank: { r: 34, h: 40, m: 0.05 } };
/** A wedge of a ramp: how high its top is at (x, z), or null off it. */
export function rampAt({ x, z, yaw = 0, w, l, h, y0 = 0, shape = "kick" }) {
    const s = Math.sin(yaw), c = Math.cos(yaw); return (X, Z) => { const ox = X - x, oz = Z - z, along = ox * s + oz * c, side = ox * c - oz * s; if (Math.abs(side) > w || Math.abs(along) > l) return null; const u = (along + l) / (2 * l); return y0 + h * (shape === "wedge" ? u : shape === "table" ? Math.min(1, u * 3, (1 - u) * 3) : u * u * 0.55 + u * 0.45); };
}
let done = null;
export function dress(world) {
    if (done) return done; const trees = [], loose = [], { solids } = world;
    for (const [id, a] of Object.entries(AREAS)) {
        const put = {
            round: (q) => solids.add({ ...q }), box: (q) => solids.add({ ...q }),
            ramp(q) { const y0 = q.y0 != null ? q.y0 : world.ground(q.x, q.z), at = rampAt({ ...q, y0 }), s = Math.sin(q.yaw || 0), c = Math.cos(q.yaw || 0), R = Math.hypot(q.w, q.l); world.decks.push({ x: q.x, z: q.z, r: R, at, kind: "wood" });
                if (q.h > 46 && q.shape !== "table") { solids.add({ x: q.x + s * (q.l - 6), z: q.z + c * (q.l - 6), yaw: q.yaw, w: q.w - 4, l: 5, h: q.h - 52, y0: y0 - 60 }); for (const e of [1, -1]) solids.add({ x: q.x + s * q.l * 0.55 + c * e * (q.w - 4), z: q.z + c * q.l * 0.55 - s * e * (q.w - 4), yaw: q.yaw, w: 4, l: q.l * 0.4, h: q.h * 0.72 - 52, y0: y0 - 60 }); } return { ...q, y0, at }; },
            deck: (d) => { world.decks.push(d); return d; },
            tree(kind, x, z, h, solid = true) { trees.push({ kind, x, y: world.ground(x, z), z, h, turn: ((x * 0.317 + z * 0.771) % 6.283 + 6.283) % 6.283 }); if (solid && kind !== "shrub" && kind !== "flower") solids.add({ x, z, r: kind === "pine" ? 15 : 13, h: 400 }); },
            loose(kind, x, z, yaw = 0) { loose.push({ id: id + loose.length, kind, x, y: world.surface(x, z, 1e5).y, z, yaw, r: LOOSE[kind].r, h: LOOSE[kind].h }); },
            clear: (x, z, r) => { const l = world.roadsNear(x, z); return (!l.length || l[0].d > r) && !solids.hit(x, z, world.ground(x, z) + 30, r); },
        };
        a.things(world, put);
    }
    done = { trees, loose, areas: AREAS }; return done;
}
