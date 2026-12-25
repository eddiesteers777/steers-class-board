/* ==========================================
   Anchor Harbor — a stand-in for the town's square (Dec 24 2026, QUEUE 375), for tests of the walking engine only. Never hosted.
   js/town3d.js is the real one. This keeps the same contract (tools/hub/harbor/BUILD.md) with flat ground, plain boxes for the buildings, the two doorways, the dock and a
   box for the ferry, so js/hall3d.js, its page and its tests can be tried without it. Every number comes from js/townMap.js, as in the real one.
   window.TOWN_FAILS = true: it won't open (what a student sees then is tested too). window.TOWN_SLOW = ms: it takes that long.
========================================== */
import { flat } from "/js/hallKit.js?v=5";
import { geo } from "/js/kid3d.js?v=5";
import { rgb } from "/js/shape3d.js?v=2";
import { makeCrew } from "/js/hallCrew.js?v=5";
import { ROOMS, WAYS, WALL, W } from "/js/hallStops.js?v=13";
import { HALF, HIGH } from "/js/hallDoors.js?v=12";
import * as M from "/js/townMap.js?v=13";

export async function openTown(T, o) {
    if (window.TOWN_SLOW) await new Promise((r) => setTimeout(r, window.TOWN_SLOW)); if (window.TOWN_FAILS) throw new Error("the stand-in town was told not to open");
    const { C, calm } = o, scene = new T.Scene(), ends = [], you = Object.assign({}, o.you), world = new T.Group(), H = M.toHall; scene.add(world, new T.HemisphereLight("#FFFFFF", "#8899AA", 2.4));
    const add = (f, mat = {}) => { const g = geo(T, f.done()), m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...mat }), x = new T.Mesh(g, m); world.add(x); ends.push(() => { g.dispose(); m.dispose(); }); return x; };
    // the sky is a shape drawn after the "holes" (below), never scene.background: that would cover what js/hall3d.js has already drawn behind an open door
    const sky = add((() => { const f = flat(), R = 6500, c = rgb("#F4B98A"), q = (a, b, d, e) => f.quad(a, b, d, e, c); for (const s of [1, -1]) { q([-R, -R, s * R], [R, -R, s * R], [R, R, s * R], [-R, R, s * R]); q([s * R, -R, -R], [s * R, -R, R], [s * R, R, R], [s * R, R, -R]); q([-R, s * R, -R], [R, s * R, -R], [R, s * R, R], [-R, s * R, R]); } return f; })(), { side: T.DoubleSide, depthWrite: false }); sky.renderOrder = -9; sky.frustumCulled = false; sky.onBeforeRender = (a, b, cam) => { sky.position.set(cam.position.x, cam.position.y, cam.position.z); sky.updateMatrixWorld(); sky.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, sky.matrixWorld); };
    /** On the town's map: a box, and a flat piece on the ground. */
    const at = (x, y, z) => { const [a, b] = H(x, z); return [a, y, b]; }, box = (f, x0, x1, y0, y1, z0, z1, c) => { const [a, b] = H(x0, z0), [d, e] = H(x1, z1); f.box(Math.min(a, d), y0, Math.min(b, e), Math.max(a, d), y1, Math.max(b, e), c); }, slab = (f, x0, x1, z0, z1, y, c) => f.quad(at(x0, y, z1), at(x1, y, z1), at(x1, y, z0), at(x0, y, z0), c, { out: [0, 1, 0] });
    const land = flat(), stone = rgb("#D8CBB4"), I = M.ISLE; slab(land, -9000, 9000, -3000, 14000, -46, rgb("#2F6E9E")); slab(land, I.x - I.hx, I.x + I.hx, I.z - I.hz, I.z + I.hz, 0, rgb("#6F9A5A")); slab(land, -M.FRONT, M.FRONT, -330, M.DOCK.z0, 0.4, stone); slab(land, M.PROMENADE.x0, M.PROMENADE.x1, M.PROMENADE.z0, M.PROMENADE.z1, 0.8, rgb("#C9A77A")); slab(land, M.DOCK.x - M.DOCK.w, M.DOCK.x + M.DOCK.w, M.DOCK.z0, M.DOCK.z1, 1, rgb("#A8845E")); add(land);
    // the two buildings on the square: a front with its doorway in it, and three plain sides
    const house = (b, x, s, wall, top, names) => { const f = flat(), z = M.DOORS, back = x + s * WALL; for (const [z0, z1, y0] of [[b.z0, z - HALF, 0], [z + HALF, b.z1, 0], [z - HALF, z + HALF, HIGH]]) f.quad(at(x, y0, z1), at(x, y0, z0), at(x, top, z0), at(x, top, z1), wall, { out: [0, 0, s < 0 ? 1 : -1] }); const far = s < 0 ? b.x0 : b.x1; for (const e of [b.z0, b.z1]) f.quad(at(x, 0, e), at(far, 0, e), at(far, top, e), at(x, top, e), names, { out: [e === b.z0 ? 1 : -1, 0, 0] }); for (const e of [-1, 1]) f.quad(at(x, 0, z + e * HALF), at(back, 0, z + e * HALF), at(back, HIGH, z + e * HALF), at(x, HIGH, z + e * HALF), names, { out: [e, 0, 0] }); return add(f, { side: T.DoubleSide }); };
    house(M.ARCADEBOX, -M.FRONT, -1, rgb("#2F5296"), 320, rgb("#1E3E7E")); house(M.WARDBOX, M.FRONT, 1, rgb("#5A3E9A"), 280, rgb("#403088"));
    // the lobby: its bowed front from the same bays its inside has, the doors and windows only as colors
    const lob = flat(), B = M.LOBBYBOX; box(lob, B.x0, B.x1, 0, 384, B.z0, B.z1, rgb("#EDE6DA")); for (const b of M.BAYS) { const q = M.outside(b.id), a = (q.yaw * Math.PI) / 180, side = [Math.cos(a), -Math.sin(a)], p = (k, y, d = 0) => at(q.x + side[0] * k + Math.sin(a) * d, y, q.z + side[1] * k + Math.cos(a) * d), [ox, , oz] = p(0, 0, 1), [cx, , cz] = p(0, 0), out = { out: [ox - cx, 0, oz - cz] }; lob.quad(p(-q.l, 0), p(q.r, 0), p(q.r, 384), p(-q.l, 384), rgb("#F6EFE0"), out); const c = { door: "#1E3E7E", window: "#FFD27A", desk: "#081B45" }[b.kind]; if (c) lob.quad(p(-HALF, b.kind === "window" ? 44 : 0, 1), p(HALF, b.kind === "window" ? 44 : 0, 1), p(HALF, HIGH, 1), p(-HALF, HIGH, 1), rgb(c), out); } add(lob, { side: T.DoubleSide });
    // the lighthouse far out, and posts along the dock
    const far = flat(), L = M.LIGHT; box(far, L.x - 90, L.x + 90, -46, 700, L.z - 90, L.z + 90, rgb("#EDE6DA")); for (const s of [1, -1]) for (let z = M.DOCK.z0; z < M.DOCK.z1; z += 88) box(far, s * (M.DOCK.w - 3) - 3, s * (M.DOCK.w - 3) + 3, 0, 44, z, z + 6, rgb("#5A3E22")); add(far);
    // the ferry: a white box with a deck you stand on
    const boat = flat(); box(boat, -46, 46, -30, 6, -130, 130, rgb("#F4F7FB")); box(boat, -34, 34, 6, 90, -90, -20, rgb("#3FD6C8")); const ferry = add(boat), [z0x, z0z] = H(0, 0), sail = (d) => { const [a, b] = H(M.BERTH.x, M.BERTH.z + d); ferry.position.set(a - z0x, 0, b - z0z); }; sail(0); const board0 = add((() => { const f = flat(); box(f, M.DOCK.w - 2, M.DOCK.w, 40, 80, M.BERTH.z - 30, M.BERTH.z + 30, rgb("#B8463C")); return f; })());
    // what keeps each open doorway clear: no color, only depth, so what js/hall3d.js drew behind it shows
    const holes = Object.fromEntries(WAYS.map((w) => { const f = flat(), z = w.id === "town" ? H(0, 0)[1] - M.FRONT - WALL + 2 : W.N - 2, s = w.id === "town" ? 1 : -1, q = z + s * (WALL - 4), c = [0, 0, 0]; f.quad([-HALF, 0.4, z], [HALF, 0.4, z], [HALF, HIGH, z], [-HALF, HIGH, z], c, { out: [0, 0, s] }); f.quad([-HALF, HIGH, z], [HALF, HIGH, z], [HALF, HIGH, q], [-HALF, HIGH, q], c, { out: [0, -1, 0] }); for (const e of [1, -1]) f.quad([e * HALF, 0.4, z], [e * HALF, 0.4, q], [e * HALF, HIGH, q], [e * HALF, HIGH, z], c, { out: [-e, 0, 0] }); const x = add(f, { colorWrite: false }); x.renderOrder = -100; x.visible = false; x.frustumCulled = false; return [w.id, x]; }));

    const floor = M.floor([[M.DOCK.x - M.DOCK.w, M.DOCK.gate, 8], [M.DOCK.x + M.DOCK.w, M.DOCK.gate, 8]]), home = H(-620, 230), crew = o.you ? makeCrew(T, { scene, calm, land: floor, home: { x: home[0], z: home[1] }, C }) : null; if (crew) { ends.push(() => crew.end()); crew.shine(false); crew.dress(Object.assign({}, you, { sign: "" })); }
    const stops = ROOMS.town.stops.filter((s) => !(you.sea === false && (s.id === "ferry" || s.id === "lob-ferry"))); let dimmed = 0, tier = o.rank || 0, seen = [], out = null; const dress = (v) => { Object.assign(you, v); board0.visible = !you.walk; ferry.visible = you.sea !== false; if (crew) crew.dress(Object.assign({}, you, { sign: "" })); }; dress(you);
    return {
        scene, only: null, stops, land: floor, crew, tier(k) { tier = k; }, dim(k) { dimmed = k; sky.material.color.setScalar(1 - 0.5 * k); }, dress, warm: () => { const a = []; scene.traverse((q) => { if (q.isMesh) a.push(q); }); return a; },
        tick(dt, t, P, at) { seen = at.open.slice(); for (const w of WAYS) holes[w.id].visible = !!at.here && at.open.includes(w.id); if (crew) crew.step(dt, t, P, at.aspect, !at.here || !!at.inside || !!at.dock, { on: false }, null); },
        under: (x, z) => { const [a, b] = M.toTown(x, z); return Math.abs(a) < M.DOCK.w && b > M.DOCK.z0 ? "wood" : "stone"; },
        board(k) { out = k; if (k === null) { sail(0); return null; } const e = k * k * (3 - 2 * k), d = 900 * e; sail(d); const [x, z] = H(M.BERTH.x, M.BERTH.z + 40 + d); return { x, y: 100, z, yaw: ((M.toHallYaw(0) + 180) * Math.PI) / 180, pitch: 0.02 }; },
        info: () => ({ open: seen, holes: WAYS.filter((w) => holes[w.id].visible).map((w) => w.id), tier, dim: dimmed, board: out, walk: !!you.walk, live: you.live || "", pet: crew ? crew.info() : null }), end() { ends.forEach((f) => f()); ends.length = 0; },
    };
}
