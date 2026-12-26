/* For tests only: stands karts of js/kartCars3d.js in a plain yard (or, with &world, in kart country) and lets cars.mjs take pictures and count. window.kc: { shot(name), V, cars, count(), alloc(), build }. */
import * as T from "/js/vendor/three.min.js?v=3";
import * as M from "/js/vendor/three.more.min.js?v=1";
import * as G from "/js/shape3d.js?v=2";
import { makeStage } from "/js/stage3d.js?v=2";
import { makeLight, heaven3 } from "/js/coastLight.js?v=8";
import { skins, made, join } from "/js/coastSkin.js?v=10";
import { makeCars } from "/js/kartCars3d.js?v=1";
import { newKart } from "/js/kartCore.js?v=1";
import { ROADS, U } from "/js/kartMap.js?v=1";
import { BODIES, TINTS, RIVALS } from "/js/kartGarage.js?v=1";
const q = new URLSearchParams(location.search), rank = +(q.get("rank") || 0), inWorld = q.has("world"), calm = q.has("calm"), IDS = BODIES.map((b) => b.id), t0 = performance.now(); let worst = 0, at = t0;
const steps = [], rest = async () => { steps.push(Math.round(performance.now() - at)); worst = Math.max(worst, performance.now() - at); await new Promise((r) => setTimeout(r, 0)); at = performance.now(); };
try {
    await Promise.all(['800 40px "Bricolage Grotesque"', '700 30px "Instrument Sans"'].map((x) => document.fonts.load(x, "A")));
    const stage = makeStage(T, document.getElementById("c"), { shadows: false }), ren = stage.renderer, cam = new T.PerspectiveCamera(60, 1, 8, 60000); ren.setPixelRatio(1); let w;
    if (inWorld) { const { openKartWorld } = await import("/js/kartWorld3d.js?v=1"); w = await openKartWorld(T, { ren, calm: true, rank, rest, ink: async (s) => { while (!s.work(8)) await rest(); } }); }
    else {
        const scene = new T.Scene(), group = new T.Group(), A = await makeLight(T, M, 0.82, { sun: [0.56, 0.42, 0.7], box: [[-1600, -20, -1600], [1600, 600, 1600]], ao: 1024, off: 4, own: true }); A.lvl.value = rank; A.haze.value = 17000; scene.add(group); const S = await skins(T, M, A, rest);
        const g = G.surf(60, 60, (u, v) => { const x = (u - 0.5) * 6400, z = (v - 0.5) * 6400; return [x, z < -900 ? -(z + 900) * 0.25 : 0, z]; }, [0.2, 0.2, 0.21], { flip: true }); if (g.n[1] < 0) { for (let i = 0; i < g.n.length; i++) g.n[i] *= -1; for (let i = 0; i < g.i.length; i += 3) { const a = g.i[i]; g.i[i] = g.i[i + 1]; g.i[i + 1] = a; } }
        const put = (g2, kind) => group.add(S.mesh(join([made(kind, g2)]), S.solid)); put(g, "stone"); put(G.ell([-520, 90, 260], [60, 180, 60], [0.5, 0.45, 0.4]), "stone");
        const sky = heaven3(T, A); sky.x.renderOrder = 9; scene.add(sky.x); group.updateMatrixWorld(true); A.lvl.value = rank > 1 ? 2 : 0; await A.bake(ren, scene, group, [sky.x], rest); A.lvl.value = rank; w = { scene, A, S, M, tick() {} };
    }
    await rest(); worst = 0; steps.length = 0; const t1 = performance.now(), cars = await makeCars(T, w.M, { A: w.A, S: w.S, rank, rest, calm, world: w.world }); w.scene.add(cars.group); worst = Math.max(worst, performance.now() - at); const build = { ms: Math.round(performance.now() - t1), worst: Math.round(worst), info: cars.info().built, steps };
    const tint = (i) => TINTS[i % TINTS.length].id || TINTS[i % TINTS.length], RUN = { v: 1500, up: true, kind: "asphalt", turn: 0 }, my = "s1.h2.c3.u4"; let list = [], spent = 0;
    /** A picture: cars [{ o, p, k, mood, ev, secs }], cam { p, t, fov }. Each car is run for a while first, so its springs and hands are where they would be. */
    function scene2(v) {
        list.forEach((c) => c.end()); list = v.cars.map((c) => { const x = cars.car({ body: "launch", tint: "navy", number: 7, hat: "open", wheels: "fat", flag: "pennant", ...c.o }), p = { x: 0, y: 0, z: 0, yaw: 0, nx: 0, ny: 1, nz: 0, steer: 0, slip: 0, ...c.p }, k = Object.assign(newKart(), { up: true, gy: p.y }, c.k); if (c.mood) x.mood(c.mood); const n = Math.round((c.secs || 0.8) * 60), a = performance.now(); for (let i = 0; i < n; i++) { k.ev = i === Math.round(n - (c.ago || 0) * 60) - 1 && c.ev ? c.ev : []; if (k.spin > 0) { k.spun += 9 / 60; k.spin -= 1 / 60; } x.set(p, k, 1 / 60, 3 + i / 60); } spent = (performance.now() - a) / Math.max(1, n); return x; });
    }
    const look = (c, W, H) => { ren.setSize(W, H, false); cam.fov = c.fov || 60; cam.aspect = W / H; cam.position.set(...c.p); cam.lookAt(...c.t); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); w.tick(0.02, 1, { x: c.p[0], y: c.p[1], z: c.p[2], look: 0 }); ren.render(w.scene, cam); const a = [ren.info.render.triangles, ren.info.render.calls]; cars.group.visible = false; ren.render(w.scene, cam); const b = [ren.info.render.triangles, ren.info.render.calls]; cars.group.visible = true; ren.render(w.scene, cam); return [a[0] - b[0], a[1] - b[1]]; };
    const HOME = inWorld ? { p: ROADS.harbor.place(300, 0), d: ROADS.harbor.dir(300) } : null, put = (v) => { if (!HOME) return v; const a = Math.atan2(HOME.d[0], HOME.d[1]), c = Math.cos(a), s = Math.sin(a), m = (p) => [HOME.p[0] + p[0] * c + p[2] * s, HOME.p[1] + p[1], HOME.p[2] - p[0] * s + p[2] * c]; return { cam: { ...v.cam, p: m(v.cam.p), t: m(v.cam.t) }, cars: v.cars.map((x) => { const [a1, b1, c1] = m([x.p?.x || 0, x.p?.y || 0, x.p?.z || 0]); return { ...x, p: { ...x.p, x: a1, y: b1, z: c1, yaw: (x.p?.yaw || 0) + a }, k: { ...x.k, gy: HOME.p[1] + (x.k?.gy || 0) } }; }) }; };
    const one = (o, p, k, cam2, more = {}) => ({ cars: [{ o: { main: true, ...o }, p, k: { ...RUN, ...k }, ...more }], cam: cam2 }), BACK = { p: [0, 140, -348], t: [0, 66, 160], fov: 60 }, NEAR = { p: [150, 105, 190], t: [0, 42, 0], fov: 40 }, REAR = { p: [120, 105, -190], t: [0, 42, 0], fov: 40 };
    const V = {
        row: () => ({ cars: IDS.flatMap((b, i) => TINTS.map((t, j) => ({ o: { body: b, tint: t.id || t, number: j + 1, name: "k" + i + j, hat: ["open", "goggles", "none"][j % 3], wheels: ["fat", "spoke", "white"][j % 3], flag: ["pennant", "wind", "none"][(j + i) % 3] }, p: { x: (j - 3) * 115, z: i * -150, yaw: 0.45 }, k: { up: true }, secs: 0.1 }))), cam: { p: [0, 420, 620], t: [0, 0, -170], fov: 46 } }),
        far: () => ({ cars: IDS.map((b, i) => ({ o: { body: b, tint: tint(i * 2), id: RIVALS[i].id }, p: { x: (i - 1.5) * 160, z: 1900 }, k: RUN })), cam: { p: [0, 330, -580], t: [0, 60, 1900], fov: 16 } }),
        rivals: () => ({ cars: RIVALS.map((r, i) => ({ o: { ...r, hat: "goggles" }, p: { x: (i % 4 - 1.5) * 150, z: i < 4 ? 0 : -190, yaw: 0.35 }, k: { up: true }, mood: i % 2 ? "look" : "cheer", secs: 1.2 })), cam: { p: [40, 210, 470], t: [0, 40, -60], fov: 50 } }),
        drift: () => ({ cars: [[0, 0.5, 1], [1, -0.5, -1], [2, 0.5, 1]].map(([i, sl, d]) => ({ o: { body: IDS[i], tint: tint(i + 1), main: true, id: RIVALS[i].id }, p: { x: (i - 1) * -190, yaw: sl, steer: d * 0.6, slip: -sl }, k: { ...RUN, drift: d, turn: d * 1.1, tier: i + 1, charge: 1 }, ev: [{ t: "tier", n: i + 1 }], ago: 0.15 })), cam: { p: [0, 170, -430], t: [0, 50, 100], fov: 62 } }),
        air: () => ({ cars: [0, 1, 2, 3].map((i) => ({ o: { body: IDS[i], tint: tint(i + 3), id: RIVALS[i].id }, p: { x: (i - 1.5) * -190, y: 60 + 40 * i }, k: { ...RUN, up: false, air: 0.4, vy: 300 - 200 * i, gy: 0 }, ev: i > 1 ? [{ t: "trick" }] : null, ago: 0.2 })), cam: { p: [250, 190, -520], t: [0, 80, 60], fov: 62 } }),
        boost: () => ({ cars: [0, 1, 2, 3].map((i) => ({ o: { body: IDS[i], tint: tint(i + 5), id: RIVALS[i].id }, p: { x: (i - 1.5) * -150 }, k: { ...RUN, boost: 1 }, ev: [{ t: "boost" }], ago: 0.4 })), cam: { p: [0, 150, -430], t: [0, 50, 100], fov: 55 } }),
        ghost: () => ({ cars: [{ o: { ghost: true, body: "launch", name: "Sam" }, p: { x: 60 }, k: { v: 0 } }, { o: { main: true }, p: { x: -60, z: -40 }, k: RUN }], cam: BACK }),
        slope: () => ({ cars: [{ o: { main: true, body: "woody", tint: "teal" }, p: { z: -1500, y: 150, ny: 0.970, nz: 0.2425 }, k: RUN }], cam: { p: [150, 300, -1850], t: [0, 180, -1500], fov: 55 } }),
    };
    IDS.forEach((b, i) => { const o = { body: b, tint: tint(i * 3 % TINTS.length), name: "Sam" + i, hat: ["open", "goggles", "none", "open"][i], wheels: ["white", "fat", "spoke", "white"][i], number: 3 + i * 3 }; V["back-" + b] = () => one(o, {}, {}, BACK); V["front-" + b] = () => one(o, { steer: 0.35 }, { v: 0 }, NEAR, { mood: "look", secs: 3.1 }); V["rear-" + b] = () => one(o, {}, { v: 0 }, REAR); V["side-" + b] = () => one(o, {}, {}, { p: [230, 60, 0], t: [0, 42, 0], fov: 36 }); V["turn-" + b] = () => one(o, { steer: 1 }, { turn: 0.9 }, { p: [-90, 130, 200], t: [0, 45, 0], fov: 45 }); });
    /** Numbers: six karts with drivers as a race has them, one followed; near, middle and far. */
    function count() { const v = { cars: [0, 1, 2, 3, 4, 5].map((i) => ({ o: { main: !i, body: IDS[i % 4], name: "a" + i, hat: i ? "goggles" : "open" }, p: { x: i % 2 ? 90 : -90, z: [0, 260, 420, 700, 1300, 2700][i] }, k: RUN })), cam: BACK }; scene2(v); const spread = look(v.cam, 1366, 700); v.cars.forEach((c, i) => { c.p.z = i * 130; }); scene2(v); const close = look(v.cam, 1366, 700); return { spread, close, each: cars.info().cars.map((c) => c.tris + "@" + c.far), versions: cars.info().cars.slice(0, 4).map((c) => c.versions), setMs: +spent.toFixed(3) }; }
    /** How long changing clothes takes. */
    function dress() { const c = cars.car({ main: true, name: "z" }), out = {}; for (const [k, o] of Object.entries({ tint: { tint: TINTS[4].id }, body: { body: "tug" }, wheels: { wheels: "spoke" }, hat: { hat: "none" }, body2: { body: "woody" }, look: { look: my, name: "q" } })) { const a = performance.now(); c.dress(o); out[k] = +(performance.now() - a).toFixed(1); } c.end(); return out; }
    function shot(n, W = 1280, H = 720) { const v = put(typeof n === "string" ? V[n]() : n); scene2(v); look(v.cam, W, H); const [tris, calls] = look(v.cam, W, H); return { tris, calls, url: document.getElementById("c").toDataURL("image/jpeg", 0.92) }; }
    window.kc = { T, w, cars, shot, scene2, look, V, count, dress, ren, cam, build, get list() { return list; } };
} catch (e) { console.error(e.stack || String(e)); }
document.body.classList.add("ready");
