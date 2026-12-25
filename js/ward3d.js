/* ==========================================
   Anchor Board — the Wardrobe (Dec 22 2026, QUEUE 346): its own building, across the square from the Arcade (Dec 24, QUEUE 375). Your character on a turning stage,
   a mirror with you in it, racks with the real pieces, and the Store. Trying on is the page's own Make it yours and Store (js/hubStyle.js,
   js/hubStore.js) beside this room instead of beside js/char3d.js's: nothing in here saves or fetches.

   js/hall3d.js loads this file the first time a student comes near its doors, or starts in here, and walks, looks and draws in it with the hall's own code.
   openWard(T, o) -> { scene, stops, land, dress(you), wear(v), shot(s, room, aspect), turn(d), play(name), tick(dt, t, P, at), dim(k), glass(P, on), tier(k), warm (meshes to
     load), info(), end() }
   o: { ren, env (what shiny things reflect), C, calm, you, store (is the Store here?), rest() (let the page breathe), ink(sheet) (paint a picture sheet a little at a time) }

   Each part gets x: { scene, glass (a group: what is put in here is only in the mirror, same coordinates as the room), C, mats, calm, sh and ns (picture sheet, neon sheet),
     put(kind, shape) and signs, lit, lamps, halos: [] (all joined into a few big shapes at the end), kit(stop) (js/hallKit.js stand), stops, land, you, rest(), ends: [],
     made: {} (once joined: for each kind, plus "signs" and "lit", its big shape g and where every piece starts in it (at, in the order they were put), and whether the
     room's light is baked into it (own)) and tone(shape) (bakes that light): js/wardRacks.js colors a piece in when a student earns it }.
   put's kinds are js/kid3d.js's (cloth, gloss, metal, glow...) plus "mat" (painted, never shaded) and "shelf" (as glow, but left out of the mirror).
========================================== */
import * as G from "./shape3d.js?v=2";
import { makeMats, geo } from "./kid3d.js?v=5";
import { sheet, ground, stand, seen, halos } from "./hallKit.js?v=5";
import { shade } from "./hallPlace.js?v=25";
import { W, wardrobe } from "./hallStops.js?v=13";
import { makeRoom } from "./wardRoom.js?v=23";
import { makeRacks } from "./wardRacks.js?v=11";
import { makeShow } from "./wardShow.js?v=23";
import { around, through, look } from "./wardSee.js?v=11";
const { merge, D2R, clamp } = G, tanD = (a) => Math.tan((a * D2R) / 2);
/** Everywhere a student's eyes can be in here, or looking in from the square (x, y, z), and the same places as the mirror sees them. */
const EYES = [[-W.X + 20, W.X - 20], [50, 190], [W.N - 260, W.S - 20]], BACK = [EYES[0], EYES[1], [2 * W.S - EYES[2][1], 2 * W.S - EYES[2][0]]];

export async function openWard(T, o) {
    const scene = new T.Scene(), glass = new T.Group(), { C, calm, rest } = o, kinds = makeMats(T), used = new Set(), ends = [], mats = (k, e) => { const m = kinds(k, e); used.add(m); return m; }, sh = sheet(2048), ns = sheet(1024);
    glass.scale.z = -1; glass.position.z = 2 * W.S; glass.visible = false; scene.add(glass); scene.environment = o.env; scene.environmentIntensity = 0.34;
    const key = new T.DirectionalLight("#FFF1DC", 1.9), back = new T.DirectionalLight("#B9A6FF", 0.7), warm = new T.DirectionalLight("#FFC98A", 0.7), sky = new T.HemisphereLight("#E6E4FF", "#8A7AA8", 1.15); key.position.set(-60, 160, -150); back.position.set(120, 90, 130); warm.position.set(-130, 40, 60); scene.add(key, back, warm, sky);
    const by = {}, stops = wardrobe({ store: o.store }), solids = [], x = { scene, glass, C, mats, calm, sh, ns, put: (k, g) => (by[k] = by[k] || []).push(g), signs: [], lit: [], lamps: [], halos: [], stops, you: o.you, rest, ends, made: {}, kit: (s, yaw = s.yaw) => stand(s, yaw, x) };
    let parts = [], dead = false; const end = () => { if (dead) return; dead = true; parts.forEach((p) => p.end && p.end()); ends.forEach((f) => { try { f(); } catch { /* already gone */ } }); used.forEach((m) => m.dispose()); };
    try {
        x.land = { stand: (a, b) => ({ x: a, z: b }), open: () => true, slide() {}, way: () => null };   // until the floor is known
        const room = await makeRoom(T, x); parts.push(room); await rest(); const racks = await makeRacks(T, x); parts.push(racks); await rest(); const show = await makeShow(T, x); parts.push(show); await rest();
        for (const p of parts) if (p.solid) solids.push(...p.solid); const land = Object.assign(x.land, ground(solids, { x1: W.X - 26, z0: W.N + 26, z1: W.S - 26, me: 16, safe: [0, W.N + 80] }));
        await o.ink(sh); await o.ink(ns); const paint = new T.MeshBasicMaterial({ map: sh.tex(), vertexColors: true, toneMapped: false }), lit = new T.MeshBasicMaterial({ map: ns.tex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }); ends.push(() => { paint.dispose(); lit.dispose(); sh.end(); ns.end(); });
        const walls = [[0, -W.X, 0.45, 26], [0, W.X, 0.45, 26], [2, W.N, 0.4, 26], [2, W.S, 0.4, 26], [1, 0, 0.5, 20], [1, W.TOP, 0.35, 40]];
        const ring = [], add = (list, mat, late) => { const g = geo(T, merge(list)), a = around(T, seen(T, g, EYES)); for (const q of a) { const m = new T.Mesh(q, mat); m.frustumCulled = false; if (late) m.renderOrder = late; scene.add(m); if (q.userData.bins) ring.push(m); } ends.push(() => { g.dispose(); a.forEach((q) => q.dispose()); }); return g; };
        const twin = (g, mat, late) => { const b = through(T, g, BACK), m = new T.Mesh(b, mat); m.frustumCulled = false; if (late) m.renderOrder = late; glass.add(m); ends.push(() => b.dispose()); };
        const note = (k, list, g, own) => { let n = 0; x.made[k] = { g, at: list.map((q) => { const a = n; n += q.p.length / 3; return a; }), own }; }; x.tone = (q) => shade(q, walls, x.lamps);   // where each piece ended up, so one can be changed later without making the room again
        for (const k of Object.keys(by)) { await rest(); const plain = k === "glow" || k === "mat" || k === "shelf", m = mats(k === "mat" || k === "shelf" ? "glow" : k), L = by[k]; if (!plain) { let t = performance.now(); for (let i = 0; i < L.length; i++) { L[i] = shade({ ...L[i], c: L[i].c.slice() }, walls, x.lamps); if (performance.now() - t > 8) { await rest(); t = performance.now(); } } }   // the light, a piece at a time
            const g = add(L, m, 0); note(k, L, g, !plain); await rest(); if (k !== "shelf") twin(g, m); }
        for (const [k, list, mat, late] of [["signs", x.signs, paint, 0], ["lit", x.lit, lit, 5]]) if (list.length) { await rest(); const g = add(list, mat, late); note(k, list, g, false); await rest(); twin(g, mat, late); }
        if (x.halos.length) { const h = halos(x.halos.length); x.halos.forEach((b, i) => h.put(i, ...b)); h.done(); scene.add(h.x); ends.push(() => h.end()); }
        if (o.you) for (const p of parts) if (p.dress) p.dress(o.you);

        const mine = { you: o.you, on: null }, sight = { on: false, go: false }; scene.onBeforeRender = (a, b, cam) => { if (sight.go) look(cam, ring, glass, sight.on); };   // only what this view can show, once the room is in use (before that the hall draws each shape once, by itself)
        return {
            scene, stops, land, warm: () => { const a = []; scene.traverse((q) => { if (q.isMesh) a.push(q); }); return a; },
            /** Something of theirs changed. */
            dress(v) { const you = (mine.you = Object.assign({}, mine.you, v)); if (!mine.on) for (const p of parts) if (p.dress) p.dress(you); else racks.dress(you); },
            /** Trying on: { look, pet, hd, hn, au, title, note }, or null: back to what is theirs. True: the view needs setting again (something tall). */
            wear(v) { mine.on = v; return show.dress(Object.assign({}, mine.you, v || {}), !!v); },
            /** Where the view goes to see the character while they try things on. room: the part of the window the page leaves clear. */
            shot(look, back, room, aspect) { const f = show.frame(look, back), need = Math.max(f.h / room.h, f.w / (room.w * aspect)) / 2, d = clamp(need / tanD(34), 60, W.STAGE.z - W.N - 34); return { x: W.STAGE.x, z: W.STAGE.z - d, y: f.y - d * Math.tan(f.pitch), yaw: Math.PI, pitch: f.pitch, fov: clamp((2 * Math.atan(need / d)) / D2R, 16, 84), sx: room.x, sy: room.y }; },
            turn: (d) => show.turn(d), play: (n) => show.play(n), dim(k) { room.dim(k); show.dim(k); },
            tick(dt, t, P, at) { room.tick(t, dt); racks.tick(t, dt, at); show.tick(dt, t, P, at); sight.go = true; sight.on = glass.visible; },   // js/wardShow.js says when the mirror is on; look() then leaves it out of a view it isn't in
            info: () => Object.assign({ glass: glass.visible, look: Object.assign({}, mine.you, mine.on || {}).look }, show.info()), end,
        };
    } catch (e) { end(); throw e; }
}
