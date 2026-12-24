/* ==========================================
   Anchor Board — the world of My Path (Dec 23 2026). Eddie: "I want there to be more cohesion ... everything's connected in some way ... all the new realistic features
   we've added, bring that to life in the actual My Path area". It is the very place outside the Arcade (js/coast3d.js: its sun, sea, sky, plants, the Arcade and the Wardrobe
   on their island, the boardwalk, the lighthouse), with the islands of the student's own class standing round it in full. So from anywhere on the path you can look back and see
   the Arcade, and walk to it.

   openWorld(T, o) -> the coast's own world, and: isles (code -> { i, s, p (js/pathLand.js plan), lamps, tint, mill }), solid, gates, tick(dt, t, P), lit(code, s), near(k)
   o: { map (js/pathMap.js mapFor), state(code) -> { st, lamps }, share() -> [{ id, yaw, tint, lit }], ready, ren, C, calm, rank (0 High, 1 Medium, 2 Low), rest, ink }

   Every island comes with the boardwalk that leads to it, as one piece: a plain one for far off, and a full one that is made in a quiet moment and shown from up close.
   Units: a student is 97 tall. Nothing in here saves or fetches a thing about the student.
========================================== */
import * as G from "/js/shape3d.js?v=2";
import { sheet } from "/js/hallKit.js?v=5";
import { openCoast } from "./coast3dRide.js";
import { bag, place, join } from "/js/coastSkin.js?v=2";
import { gateway, WARM } from "/js/coastWalk.js?v=4";
import { longOf } from "/js/coastMap.js?v=8";
import { onWalk, HOME_R, WALK_W } from "/js/pathMap.js?v=2";
import { plan, isle, way, fork, stones, sails, turfAt, waysAt } from "/js/pathLand.js?v=1";
const { rgb, mul, turned, WORLD, TAU, D2R } = G;
/** How close (to its shore) an island is shown in full, at each level of detail. */
const FULL = [1050, 760, 460], FT = "'Bricolage Grotesque','Instrument Sans',system-ui,sans-serif";
/** What the sun's shadows cover: every island and the Arcade's. */
const BOX = [[-2950, -60, -2440], [3300, 790, 2900]];
const part = (x, z) => (((x * 0.317 + z * 0.771) % 1) + 1) % 1, KIND = { tree: "tree", pine: "oval", bush: "shrub", flowers: "flower" };

export async function openWorld(T, o) {
    const { map, state, rest } = o, isles = new Map(), chunks = [], gates = [], gateLamps = [], mills = [], moves = [], lights = []; let kit = null, rank = o.rank || 0, queue = [], wait = 0;
    const lively = (w) => w.codes.some((c) => { const s = state(c); return s.lamps > 0 || s.st === "secure" || s.st === "developing"; }), cat = (id) => map.cats.find((c) => c.id === id);
    const slide = (l, x, z) => l.map((g) => { for (let i = 0; i < g.p.length; i += 3) { g.p[i] += x; g.p[i + 2] += z; } return g; });
    /** The shapes of one piece, near or far, standing in their place on the map. */
    function shapes(c, far) {
        const b = bag(), lamp = [], flags = []; if (c.w) way(b, c.w, WALK_W, { far, lit: lively(c.w), tint: c.tint }); if (c.deck) { fork(b, c.deck.x, c.deck.z, c.deck.r, c.tint, c.open, far); if (!far) { stones(b, 0, 0, Math.PI - c.yaw, 246, HOME_R - 12, 4, 11); if (c.first) stones(b, 0, 0, Math.PI, 216, HOME_R - 8, 6, 12); } }   // first: and from the big doors to the Arcade's boardwalk
        if (c.isle) { const q = c.isle, r = isle({ r: q.i.r, kind: q.i.kind, tint: c.tint, lamps: q.s.lamps, walks: q.walks }, q.p, far); b.by.solid.push(...slide(r.b.by.solid, q.i.x, q.i.z)); lamp.push(...slide([...r.b.by.lamp, ...r.lit], q.i.x, q.i.z)); flags.push(...slide(r.flags, q.i.x, q.i.z)); q.lamps = r.lamps; q.mill = r.mill; }
        lamp.push(...b.by.lamp); return { solid: join(b.by.solid), lamp: lamp.length ? G.merge(lamp) : null, flag: flags.length ? G.merge(flags) : null };
    }
    const drop = (g) => { if (g) { kit.world.remove(g); g.children.forEach((x) => x.geometry.dispose()); } };
    /** Make one side of a piece, or make it again. */
    function make(c, far) {
        const q = shapes(c, far), g = new T.Group(), S = kit.S; g.matrixAutoUpdate = false; for (const [s, m] of [[q.solid, S.solid], [q.lamp, S.lamp], [q.flag, S.flag]]) if (s) { const x = S.mesh(s, m); x.matrixAutoUpdate = false; if (m === S.flag) { x.geometry.boundingSphere.radius += 30; } g.add(x); }
        const k = far ? "far" : "full"; drop(c[k]); c[k] = g; kit.world.add(g); moves.push(g); g.updateMatrixWorld(true); return q;
    }
    const show = (c) => { const full = c.near && !!c.full; if (c.far) c.far.visible = !full; if (c.full) c.full.visible = full; if (c.on.near !== c.near) { c.on.near = c.near; return true; } return false; };
    const off = (c, x, z) => Math.min(...c.at.map(([a, b, r]) => Math.hypot(a - x, b - z) - r));

    async function build(k) {
        kit = k; const { S, A, world, stood } = k, spots = [];
        for (const i of map.isles) { const w = waysAt(map, i), s = Object.assign({}, state(i.code)), t = cat(i.cat).tint, p = plan({ r: i.r, kind: i.kind, st: s.st, seed: map.key + i.code, walks: w }); isles.set(i.code, { i, s, walks: w, p, tint: rgb(t), lamps: [], mill: null }); }
        for (const w of map.walks) {   // each piece: a boardwalk and what stands at its end
            const q = map.isles.find((i) => Math.hypot(w.b[0] - i.x, w.b[1] - i.z) < i.r + 6), d = q ? null : map.decks.find((e) => Math.hypot(w.b[0] - e.x, w.b[1] - e.z) < e.r + 6), e = q || d, on = { near: false };
            const c = { w, tint: cat(w.cat).tint, isle: q ? isles.get(q.code) : null, deck: d, at: [[e.x, e.z, e.r], [...w.a, 0], [...onWalk(w, 0.5), 0]], near: false, on, far: null, full: null }; if (q) c.isle.c = c;
            if (d) { c.yaw = cat(w.cat).yaw; c.first = !chunks.some((q) => q.deck); } if (d) c.open = map.walks.flatMap((v) => [v.a, v.b]).filter((v) => Math.hypot(v[0] - d.x, v[1] - d.z) < d.r + 6).map((v) => Math.atan2(v[0] - d.x, v[1] - d.z));
            if (q) for (const [kind, x, z, h] of c.isle.p.plants) spots.push({ kind: KIND[kind], x: q.x + x, y: 0.6, z: q.z + z, h: h * (kind === "tree" || kind === "pine" ? 1.3 : 1), turn: part(x, z) * TAU, hue: part(z, x), on });
            chunks.push(c); stood.push([make(c, true).solid, 0, 0]); await rest();
        }
        for (const c of chunks) if (c.deck) { make(c, false); await rest(); }   // the first stretch out of the lighthouse, so it is there at once
        // the names over each path out; on the way back they say where you are going
        const names = sheet(1024), board = (words, tint, big) => names.put(500, 154, (g, w, h) => { const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, "#14387E"); b.addColorStop(1, "#081B45"); g.fillStyle = b; g.fillRect(0, 0, w, h); g.fillStyle = tint; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h); g.fillStyle = "#F4F7FB"; g.textAlign = "center"; g.textBaseline = "middle"; const ws = words.split(" "), n = Math.ceil(ws.length / 2), l = words.length > 22 ? [ws.slice(0, n).join(" "), ws.slice(n).join(" ")] : [words]; let px = l.length > 1 ? 46 : big; do { g.font = "700 " + px + "px " + FT; px -= 2; } while (px > 20 && l.some((q) => g.measureText(q).width > w - 60)); l.forEach((q, i) => g.fillText(q, w / 2, h / 2 + (i - (l.length - 1) / 2) * (px + 10))); });
        const uv = map.cats.map((c) => board(c.name, c.tint, 52)), home = board("Lighthouse", "#F2B33D", 64); await k.ink(names); const paint = S.paint(names.tex(), 0.95); names.tex().anisotropy = 8; k.onEnd(() => names.end());
        map.cats.forEach((c, n) => {
            const w = map.walks.find((q) => q.cat === c.id && Math.hypot(...q.a) < HOME_R + 30), at = 210 / longOf(w), p = onWalk(w, at), q = onWalk(w, at + 0.01), a = Math.atan2(q[0] - p[0], q[1] - p[1]), b = bag(), g = gateway(b, uv[n], WALK_W + 4), F = turned(WORLD, [0, a / D2R, 0]), box = new T.Group();
            for (let i = 0; i < 8; i += 2) { g.face.t[i] = home.u0 + ((g.face.t[i] - uv[n].u0) / (uv[n].u1 - uv[n].u0)) * (home.u1 - home.u0); g.face.t[i + 1] = home.v0 + ((g.face.t[i + 1] - uv[n].v0) / (uv[n].v1 - uv[n].v0)) * (home.v1 - home.v0); }
            box.position.set(p[0], 0, p[1]); for (const [s, m] of [[b.solid(), S.solid], [G.merge(b.by.lamp.map((e) => ({ ...e, c: e.c.map((_, i) => WARM[i % 3]) }))), S.lamp], [g.face, paint]]) { const e = place(s, [0, 0, 0], F), x = S.mesh(e, m); box.add(x); } world.add(box); moves.push(box);
            gates.push({ x: p[0], z: p[1], nx: Math.sin(a), nz: Math.cos(a), g: box, k: 1 }); g.lamps.forEach(([x, y, z]) => gateLamps.push([p[0] + Math.cos(a) * x + Math.sin(a) * z, y, p[1] - Math.sin(a) * x + Math.cos(a) * z, rgb(c.tint), gates.length - 1]));
        }); await rest();
        const by = [...isles.values()].filter((q) => q.mill); if (by.length) { const g = sails("#7FC4FF"), first = S.mesh(g, S.solid); by.forEach((q, n) => { const x = n ? new T.Mesh(first.geometry, S.solid) : first; x.position.set(q.i.x + q.mill[0], q.mill[1], q.i.z + q.mill[2]); x.rotation.set(0, q.mill[3], 0, "YXZ"); world.add(x); moves.push(x); mills.push({ x, q, n }); }); }
        glow(); chunks.forEach((c) => { c.near = !!c.full; show(c); }); void A;
        const at = (x, z) => { for (const q of isles.values()) if (Math.abs(q.i.x - x) < q.i.r && Math.abs(q.i.z - z) < q.i.r) return q; return null; };
        return { spots, lights, moves, air: [], lawn: (base) => ({ soil: base.soil, boxes: [...base.boxes.filter((q) => q[3] > -1000), ...[...isles.values()].filter((q) => q.p.g > 0).map(({ i }) => [i.x - i.r, i.z - i.r, i.x + i.r, i.z + i.r])], floor: (x, z) => (at(x, z) ? 0.8 : base.floor(x, z)), thick: (x, z) => { const q = at(x, z); return q ? turfAt(q.p, q.walks, q.i.r, x - q.i.x, z - q.i.z) : Math.hypot(x, z) < HOME_R && ((z < 0 && Math.abs(x) < 60) || map.cats.some((c) => { const u = x * Math.sin(c.yaw) - z * Math.cos(c.yaw); return u > 0 && Math.abs(x * Math.cos(c.yaw) + z * Math.sin(c.yaw)) < 44; })) ? 0 : base.thick(x, z); } }) };
    }
    /** The real light the lit lamps throw. */
    function glow() { lights.length = 0; isles.forEach((q) => { if (q.s.lamps) lights.push([q.i.x, 104, q.i.z, 0.45 + 0.3 * q.s.lamps]); }); }

    const coast = await openCoast(T, { ren: o.ren, C: o.C, calm: o.calm, rank, rest, ink: o.ink, you: null, path: { map, share: o.share, ready: o.ready, box: BOX, build } });
    /** Which pieces are shown in full from x, z, and make the ones that will be needed. Nearest first, one at a time. */
    let from = null; function look(x, z, dt) {
        if (!from || Math.hypot(x - from[0], z - from[1]) > 40) { from = [x, z]; let moved = false; for (const c of chunks) { const d = off(c, x, z); c.d = d; c.near = d < (globalThis.RIDE_FULL || FULL[rank]) * (c.near ? 1.08 : 1); if (show(c)) moved = true; } queue = chunks.filter((c) => !c.full && c.d < (globalThis.RIDE_FULL || FULL[rank]) + 700).sort((a, b) => a.d - b.d); if (moved) coast.plants.again(); }
        wait -= dt; if (queue.length && (wait <= 0 || queue[0].d < 420)) { wait = 0.35; const c = queue.shift(); make(c, false); show(c); }
    }
    return Object.assign(Object.create(coast), {
        isles, gates, gateLamps, chunks, lights,
        /** One moment. P: { x, y, z, look }, the camera's place on the map. folk: false while they are in the lighthouse's room, where nothing changes by itself out here. */
        tick(dt, t, P) { const high = P.y > (globalThis.RIDE_HIGH || 1100); if (coast.air[0].visible === high) { coast.air[0].visible = !high; o.ren.setClearColor(high ? 0x1f526b : 0x9aa6c4, 1); }   // the map looks straight down: past the edge of the water there is more of it, not sky
            if (high) look(1e6, 1e6, dt); else look(P.x, P.z, dt); coast.tick(dt, t, P, { here: true }); mills.forEach(({ x, q, n }) => { x.rotation.z = o.calm ? 0.4 : t * (0.35 + 0.25 * q.s.lamps) + n; }); },
        /** Everything as it looks from close by, for the shadows. */
        tier(k) { rank = k; from = null; coast.tier(k); },
        /** A lamp was lit on this island (what grows there stays as it is until they come back: the shadows and the plants are already in place). */
        lit(code, s) { const q = isles.get(code); if (!q) return; Object.assign(q.s, s); const again = new Set([q.c, ...chunks.filter((c) => c.w && c.w.codes.includes(code))]); again.forEach((c) => { make(c, true); if (c.full) make(c, false); show(c); }); glow(); },
        info: () => ({ full: chunks.filter((c) => c.full).length, shown: chunks.filter((c) => c.near && c.full).length, of: chunks.length, ...coast.info() }),
    });
}
void mul;
