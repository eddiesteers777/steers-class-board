/* ==========================================
   Anchor Board — the Arcade Hall (Dec 22 2026, QUEUE 328): the 3D itself. A walk-around, first-person lobby for one student.
   Built on the class waiting room's code (its floor is js/lobby3d.js's) and the Student hub's 3D shapes. What stands where:
   js/hallStops.js. The page around it (panels, prompt, Game list): js/hallPage.js. Nothing in here saves or fetches.

   openHall(box, o) -> the hall, or an error when 3D won't start.
   o: { data: { pick (the machine under the spotlight), games }, board (js/hallBoard.js), free() (the part of the window the page leaves clear),
        progress(0..1), quit() (true: the student left while it was opening), tier, force, manual (tests),
        near(stop | null), leaving(id), docked(id), undocked(), diving(on), dockKey(e, id), blink(), gone("lost" | "slow") }
========================================== */
import * as T from "./vendor/three.min.js?v=3";
import * as G from "./shape3d.js?v=2";
import { makeStage } from "./stage3d.js?v=2";
import { makeMats, geo } from "./kid3d.js?v=4";
import { floor } from "./lobby3d.js?v=3";
import { flat, sheet } from "./hallKit.js?v=1";
import { tv } from "./hallTube.js?v=1";
import { STOPS, stop, facing, isCab, X, Z, TOP, EYE, WALK, TURN } from "./hallStops.js?v=1";
import { cabinet, topper } from "./hallCabs.js?v=1";
import { furnish } from "./hallThings.js?v=1";
import { MAKERS, ready, won, at as atCab, W as SW, H as SH } from "./hallScreens.js?v=1";
import { cabArts } from "./hallArt.js?v=1";
import { posters } from "./hallSigns.js?v=1";
import { makePlaces } from "./hallPlace.js?v=1";
import { makeRig } from "./hallRig.js?v=1";
import { makeGlow } from "./hallGlow.js?v=1";
import { makeTickets } from "./hallTickets.js?v=1";
import { makeParty } from "./hallParty.js?v=1";
const { rgb, ring, WORLD, mul, merge, D2R, smooth, clamp, mixN } = G;

export const HOME = { x: 0, z: 392, yaw: 0, pitch: 0.01 };
/** How long the slow push into a screen takes, in seconds. */
const SLOW = 3.1;

export async function openHall(box, o) {
    const canvas = document.createElement("canvas"); canvas.className = "h3d"; canvas.setAttribute("aria-hidden", "true");
    const S = makeStage(T, canvas), ren = S.renderer, scene = S.scene, cam = S.cam, mats = makeMats(T), ends = [], C = { nv: rgb("#081B45"), bl: rgb("#173F86"), lt: rgb("#B9D3EE"), am: rgb("#F2B33D") };
    for (const [k, q] of [["navy", "nv"], ["blue", "bl"], ["light", "lt"], ["amber", "am"]]) C[k] = new T.Color(...C[q]);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, fine = o.force || false;
    let dead = false, raf = 0, last = 0, drawn = 0, t = 0, W = 0, H = 0, px = 0, tier = o.tier || 0, asleep = false;
    /** Let the page breathe between the heavy steps, so "Opening the hall" keeps moving on a slow Chromebook. */
    const breathe = async (k) => { if (o.progress) o.progress(k); if (!o.manual) await new Promise((r) => setTimeout(r, 0)); if (dead || (o.quit && o.quit())) { stopAll(); throw new Error("left before the hall opened"); } };
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (!dead) { stopAll(); o.gone && o.gone("lost"); } });
    const add = (p) => { scene.add(p.x); ends.push(p.end); return p; };

    /* ---------- a cabinet can squash and stretch: only the machines' own materials know how ---------- */
    const BN = new Float32Array(8), bouncy = (m) => {
        const was = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : ""; m.onBeforeCompile = (s, r) => { if (was) was.call(m, s, r); s.uniforms.bn = { value: BN }; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform vec4 bn[2];").replace("#include <begin_vertex>", "#include <begin_vertex>\nfor(int i=0;i<2;i++){vec2 bq=transformed.xz-bn[i].xy;if(dot(bq,bq)<bn[i].z){transformed.y*=1.+bn[i].w;transformed.xz=bn[i].xy+bq*(1.-bn[i].w*.6);}}"); }; m.customProgramCacheKey = () => key + "-bn" + m.type; return m; };

    /* ---------- the picture sheet, the cabinets, the furniture ---------- */
    const sh = sheet(2048), csh = sheet(2048), ns = sheet(1024), solid = {}, put = (k, g) => (solid[k] = solid[k] || []).push(g), cabSolid = {}, cabPut = (k, g) => (cabSolid[k] = cabSolid[k] || []).push(g), signs = [], cabSigns = [], glowSigns = [], out = { sign: (g) => cabSigns.push(g) }, screens = [];
    const CABS = STOPS.filter(isCab), arts = cabArts(csh, CABS); await breathe(0.1);
    for (const [i, s] of CABS.entries()) {
        await breathe(0.15 + (0.5 * i) / CABS.length); const c = cabinet(s, arts[s.id], cabPut, out), cv = document.createElement("canvas"); cv.width = SW; cv.height = SH;
        const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.magFilter = 1003; tex.anisotropy = 4; const m = tv(T, tex, SH, BN), f = flat(); f.quad(...c.quad, [1, 1, 1]); const g = geo(T, f.done()), mesh = new T.Mesh(g, m); mesh.frustumCulled = false; scene.add(mesh); ends.push(() => { g.dispose(); m.dispose(); tex.dispose(); });
        const run = MAKERS[s.id](s.c), q = cv.getContext("2d", { willReadFrequently: true }); for (let i = 0; i < (calm ? 12 : 60); i++) run(q, i * 0.13, 1);   // already mid-game when you walk in
        const tg = geo(T, topper(s.id, s.c)), top = new T.Mesh(tg, mats("gloss")); top.position.set(c.o[0] + facing(s.yaw)[0] * -8, 145, c.o[2] + facing(s.yaw)[1] * -8); top.frustumCulled = false; scene.add(top); ends.push(() => tg.dispose());
        screens.push({ s, mesh, m, tex, run, g: q, quad: c.quad, top, wait: 0, mode: "", m0: 0, n: 0, awake: false, amp: 0, bt: 9, spin: Math.random() * 6, lit: 0.8 });
    }
    const scrOf = (id) => screens.find((x) => x.s.id === id);
    /** A knock or a hop: the cabinet squashes, stretches and settles. */
    const bump = (id, a) => { const q = scrOf(id); if (!q || calm) return; q.amp = a; q.bt = 0; };

    await breathe(0.68); const F = furnish(T, { scene, mats, C, sh, ns, put, signs, glowSigns, board: o.board, data: o.data, calm, ends }), { lbX } = F; await breathe(0.76);
    const posterRects = posters(sh), paint = new T.MeshBasicMaterial({ map: sh.tex(), vertexColors: true, toneMapped: false }), cabPaint = bouncy(new T.MeshBasicMaterial({ map: csh.tex(), vertexColors: true, toneMapped: false })), lit = new T.MeshBasicMaterial({ map: ns.tex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }); ends.push(() => { paint.dispose(); cabPaint.dispose(); lit.dispose(); sh.end(); csh.end(); ns.end(); });

    /* ---------- the floor and its shine ---------- */
    const tiles = add(floor(C, { COLS: 11, ROWS: 17, FZ: 0 })), fm = tiles.x.material, was = fm.onBeforeCompile; fm.onBeforeCompile = (s) => { was(s); s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "float fz=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.);diffuseColor.a=opacity<1.?mix(.93,.62,fz):1.;\n#include <opaque_fragment>"); }; fm.customProgramCacheKey = () => "hall-tile";
    const ug = geo(T, G.surf(1, 1, (u, v) => [(u - 0.5) * X * 2, -TOP - 4, (0.5 - v) * Z * 2], mul(C.nv, 0.3), { round: false, flip: false })), under = new T.Mesh(ug, mats("glow")); under.frustumCulled = false; scene.add(under); ends.push(() => ug.dispose());
    const twins = []; function mirrorAll(list, own) { list.forEach((m) => { const q = new T.Mesh(m.geometry, m.material); q.scale.y = -1; q.frustumCulled = false; q.renderOrder = -1; q.visible = tier === 0 && tiles.x.visible; scene.add(q); twins.push(q); own.push(() => { scene.remove(q); twins.splice(twins.indexOf(q), 1); }); }); }
    /* ---------- what you can't walk through, tickets, confetti ---------- */
    const party = makeParty(T, { scene, C, calm }), hue = (id) => rgb(stop(id).c), SOLID = [];   // [x, z, how round]
    STOPS.forEach((s) => { if (s.kind === "board") for (const k of [-36, 0, 36]) SOLID.push([k, s.z + 38, 34]); else if (isCab(s)) SOLID.push([s.x, s.z, 46]); }); (F.solid || []).forEach((q) => SOLID.push(q));
    const tickets = makeTickets(T, { scene, mats, C, calm, on: { tick() {}, done() { const q = scrOf(dock); if (q) { bump(q.s.id, 0.04); glow.flash(q.s.id, 1); const [a, b] = facing(q.s.yaw); party.burst([q.s.x + a * 10, 150, q.s.z + b * 10], { n: 60, colors: [hue(q.s.id), C.am, [1, 1, 1]], up: 170, wide: 130 }); } } } }); ends.push(() => { tickets.end(); party.end(); });

    /* ---------- join the still things into a few big shapes ---------- */
    const stills = [], join = (set, how) => Object.keys(set).forEach((k) => { const g = geo(T, merge(set[k])), m = new T.Mesh(g, how(k)); m.castShadow = k !== "glow"; m.receiveShadow = k !== "glow"; m.frustumCulled = false; scene.add(m); stills.push(m); ends.push(() => g.dispose()); }), cabMats = {};
    join(solid, (k) => mats(k)); join(cabSolid, (k) => cabMats[k] || (cabMats[k] = bouncy(mats(k, { cab: 1 }))));
    for (const [list, mat, late] of [[signs, paint, 0], [cabSigns, cabPaint, 0], [glowSigns, lit, 5]]) { const g = geo(T, merge(list)), m = new T.Mesh(g, mat); m.frustumCulled = false; if (late) m.renderOrder = late; scene.add(m); stills.push(m); ends.push(() => g.dispose()); }
    screens.forEach((s) => stills.push(s.mesh)); stills.push(lbX); mirrorAll(stills, []);
    const glow = makeGlow(T, { scene, C, calm, pick: o.data.pick, bn: BN }); ends.push(() => glow.end());

    await breathe(0.84); ren.shadowMap.autoUpdate = false; const places = makePlaces(T, { scene, ren, C, mats, paint, posterRects, tiles, under, mirrorAll, calm, tier: () => tier }); ends.push(() => places.end()); places.build("hall"); const rig = makeRig(T, { S, scene, ren, C }); rig.look("hall"); await breathe(0.94);

    /* ---------- where you are ---------- */
    const P = { x: HOME.x, z: HOME.z, y: EYE, yaw: HOME.yaw, pitch: HOME.pitch, vx: 0, vz: 0, fov: 0, sx: 0, sy: 0 }, keys = new Set(), stick = { x: 0, y: 0 }, set = { look: 1, wide: 66, jump: calm };
    let go = null, dock = null, near = null, mark = null, stand = "spot", inside = "", low = 0;   // inside: "" out in the hall, "in" moving into a screen, "on" the page has it, "out" coming back
    const cv = canvas, ME_R = 16, block = (p) => { p.x = clamp(p.x, -X + 34, X - 34); p.z = clamp(p.z, -Z + 40, Z - 30); for (const [x, z, r] of SOLID) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), R = r + ME_R; if (d < R) { const k = d > 0.01 ? R / d : 1; p.x = x + (d > 0.01 ? dx * k : R); p.z = z + dz * k; } } return p; };
    const room = () => (o.free ? o.free() : { w: 1, h: 1, x: 0, y: 0 }), tanD = (a) => Math.tan((a * D2R) / 2);
    /** Where to stand for a stop, and how to look at it so it fills the space the page leaves free (stepping back if it has to). */
    function spotOf(s) {
        const [a, b] = facing(s.yaw), cab = isCab(s), off = cab ? 2 : 0, ly = cab ? 103 : s.fit[2], fw = cab ? 78 : s.fit[0], fh = cab ? 86 : s.fit[1], q = room(), need = Math.max(fh / q.h, fw / q.w / (W / H)), d = clamp(need / 2 / tanD(74), s.at || 92, 560), dist = d - off;
        return { x: s.x + a * d, z: s.z + b * d, y: cab ? 106 : ly, yaw: Math.atan2(a, b), pitch: cab ? -0.03 : 0, fov: clamp((2 * Math.atan(need / 2 / dist)) / D2R, 20, 88), sx: q.x, sy: q.y };
    }
    /** Back far enough to see the whole machine and the floor in front of it. */
    function winOf(s) { const [a, b] = facing(s.yaw), q = room(), w = 104, h = 196, need = Math.max(h / q.h, w / q.w / (W / H)), d = clamp(need / 2 / tanD(56), 222, 340); return { x: s.x + a * d, z: s.z + b * d, y: 112, yaw: Math.atan2(a, b), pitch: Math.atan2(56 - 112, d - 20), fov: clamp((2 * Math.atan(need / 2 / Math.hypot(d - 20, 56))) / D2R, 24, 74), sx: q.x, sy: q.y }; }
    /** Right up against a machine's screen, square on, so its picture fills the whole view. */
    function intoOf(s) {
        const F = 36, as = W / H, q = scrOf(s.id).quad, c = [0, 1, 2].map((k) => (q[0][k] + q[1][k] + q[2][k] + q[3][k]) / 4), e = [0, 1, 2].map((k) => q[1][k] - q[0][k]), u = [0, 1, 2].map((k) => q[3][k] - q[0][k]), w = Math.hypot(...e), h = Math.hypot(...u);
        const n = [(e[1] * u[2] - e[2] * u[1]) / w / h, (e[2] * u[0] - e[0] * u[2]) / w / h, (e[0] * u[1] - e[1] * u[0]) / w / h], d = Math.min(h * 0.93, (w * 0.93) / as) / 2 / tanD(F);
        return { x: c[0] + n[0] * d, y: c[1] + n[1] * d, z: c[2] + n[2] * d, yaw: Math.atan2(n[0], n[2]), pitch: -Math.asin(clamp(n[1], -1, 1)), fov: F, sx: 0, sy: 0 };
    }
    const turnTo = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)), smoother = (u) => { const x = clamp(u, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
    /** A smooth path that goes round things instead of through them. */
    function route(ax, az, bx, bz) { const pts = [[ax, 0, az]], L = Math.hypot(bx - ax, bz - az) || 1; const hits = []; for (const [x, z, r] of SOLID) { const u = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L); if (u <= 0.04 || u >= 0.96) continue; const cx = ax + (bx - ax) * u, cz = az + (bz - az) * u, d = Math.hypot(cx - x, cz - z), R = r + 30; if (d < R) { let nx = cx - x, nz = cz - z; if (d < 1) { nx = -x || 1; nz = 0; } if (Math.abs(x) > 120 && Math.sign(nx) === Math.sign(x)) nx = -nx; const l = Math.hypot(nx, nz) || 1; hits.push([u, x + (nx / l) * R, z + (nz / l) * R]); } } hits.sort((p, q) => p[0] - q[0]).forEach((h) => pts.push([h[1], 0, h[2]])); pts.push([bx, 0, bz]); return pts; }
    const full = (q) => ({ x: q.x, z: q.z, y: q.y || EYE, yaw: q.yaw, pitch: q.pitch || 0, fov: q.fov || 0, sx: q.sx || 0, sy: q.sy || 0 }), snap = (q) => Object.assign(P, full(q), { vx: 0, vz: 0 });
    /** Walk somewhere along the floor. pull: how fast. */
    function travel(to, done, pull = 330) {
        keys.clear(); P.vx = P.vz = 0; to = full(to); if (set.jump) { o.blink && o.blink(); snap(to); go = null; done && done(); return; }
        const pts = route(P.x, P.z, to.x, to.z), f = G.curve(pts); let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]);
        go = { path: f, len, to, from: full(P), k: 0, dur: clamp(len / pull + 0.35, 0.5, pull < 300 ? 4.6 : 2.4), done };
    }
    /** Move the view itself: into a screen, or back out of one. */
    function glide(to, dur, done, more) { keys.clear(); P.vx = P.vz = 0; go = Object.assign({ to: full(to), from: full(P), k: 0, dur, done, wait: 0 }, more); }
    function mode(id, m, n = 0) { screens.forEach((q) => { if (q.s.id === id || q.mode) { q.mode = q.s.id === id ? m : ""; q.m0 = t; q.n = n; q.wait = 9; } }); }

    const api = {
        el: canvas, P, set, STOPS, tickets,
        /** Walk up to a stop (from anywhere) and face it. how: { fast (no walking), then (instead of telling the page) }. */
        visit(id, how = {}) {
            const s = STOPS.find((q) => q.id === id); if (!s || inside) return; if (dock === id && !go) return; dock = id; stand = "spot"; mark = null; near = null; o.near && o.near(null); const was2 = set.jump; if (how.fast) set.jump = true;
            if (o.leaving) o.leaving(id); travel(spotOf(s), () => { if (how.then) how.then(); else o.docked && o.docked(id); }); set.jump = was2;
        },
        back() { if (!dock || inside) return; const s = stop(dock), [a, b] = facing(s.yaw), p = block(isCab(s) ? { x: s.x + a * 140, z: s.z + b * 140 } : { x: P.x + a * 46, z: P.z + b * 46 }); dock = null; mode("", ""); o.undocked && o.undocked(); travel({ x: p.x, z: p.z, yaw: P.yaw }); },
        /** The slow push into a machine's screen, then tell the page. Walks there first if you are somewhere else. */
        dive(id, cb) {
            if (inside) return; const s = stop(id); if (dock !== id) { api.visit(id, { then: () => api.dive(id, cb) }); return; } if (go) { go.done = () => api.dive(id, cb); return; }
            tickets.clear(); if (set.jump) { inside = "on"; low = 1; cb(); return; } inside = "in"; o.diving && o.diving(true); mode(id, "ready"); bump(id, -0.05); glow.flash(id, 1);
            glide(intoOf(s), SLOW, () => { inside = "on"; cb(); }, { wait: calm ? 0 : 0.32, into: true });
        },
        /** Any key or tap during the push: finish it now. */
        hurry() { if (inside !== "in" || !go || go.fast === 6) return; go.fast = 6; const q = scrOf(dock); if (q && q.mode === "ready") q.m0 = Math.min(q.m0, t - (SLOW + 0.3) * 0.72); },
        /** Back out of the screen. n: XP just earned, paid out as tickets. */
        surface(n = 0, done) {
            if (!dock) { inside = ""; low = 0; return; } const s = stop(dock), pay = n > 0 && isCab(s); stand = pay ? "win" : "spot"; mode(dock, pay ? "won" : "", n); const to = pay ? winOf(s) : spotOf(s); inside = "out"; o.diving && o.diving(false);
            const end = () => { inside = ""; done && done(); if (pay) tickets.print(s, n); }; if (set.jump) { snap(to); low = 0; end(); return; } snap(intoOf(s)); glide(to, pay ? 1.9 : 1.5, end, {});
        },
        refit() { if (!dock || go) return; const s = stop(dock); snap(inside === "on" ? intoOf(s) : stand === "win" ? winOf(s) : spotOf(s)); },
        /** The leaderboard turns over to what is picked now. quiet: new scores for the same board, painted in place. */
        flip(quiet) { if (quiet) F.paintLb(); else F.flipLb(); }, get dock() { return dock; }, get near() { return near; }, get busy() { return !!go; }, get inside() { return inside; },
        stick(x, y) { stick.x = x; stick.y = y; if ((x || y) && go && !dock) go = null; },
        /** Asleep: a game has the page. The clock stops, so the hall costs nothing until it wakes. */
        sleep(on) { if (dead || asleep === on) return; asleep = on; keys.clear(); stick.x = stick.y = 0; cancelAnimationFrame(raf); last = since = 0; if (!on && !o.manual) raf = requestAnimationFrame(tick); },
        /** Stroll to a place on the floor. */
        walk(x, z) { const p = block({ x, z }); travel({ x: p.x, z: p.z, yaw: Math.atan2(-(p.x - P.x), -(p.z - P.z)) }, null, 190); },
        place(x, z, yaw, pitch = 0) { go = null; dock = null; inside = ""; low = 0; snap({ x, z, yaw, pitch }); },
        info: () => ({ tier, calls: ren.info.render.calls, tris: ren.info.render.triangles, px, W, H, dock, near: near && near.id, inside, fed: tickets.fed, awake: screens.filter((q) => q.awake).map((q) => q.s.id) }),
        /** One moment by hand (tests). quiet: move everything on, draw nothing. */
        frame(ts = 1000, dt = 0.033, quiet = false) { step(dt); draw(ts, dt, quiet); }, tierTo(k) { tier = k; settle(); }, stop: stopAll,
    };

    /* ---------- hands: keys, drag to look, tap to go, trackpad ---------- */
    const KEY = { ArrowUp: "f", KeyW: "f", ArrowDown: "b", KeyS: "b", ArrowLeft: "tl", ArrowRight: "tr", KeyA: "l", KeyD: "r" };
    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !["range", "checkbox"].includes(e.target.type);
    const down = (e) => {
        if (asleep || typing(e) || e.metaKey || e.ctrlKey || e.altKey || (e.target.type === "range" && /^Arrow/.test(e.code))) return; const k = KEY[e.code];
        if (inside) { if (inside === "in" && !e.repeat && e.code !== "Tab") { e.preventDefault(); api.hurry(); } return; }
        if (dock) { if (o.dockKey && o.dockKey(e, dock)) { e.preventDefault(); return; } if (e.code === "Escape" || k === "b") { e.preventDefault(); api.back(); } return; }
        if (k) { e.preventDefault(); if (go) go = null; mark = null; keys.add(k); } else if ((e.code === "KeyE" || e.code === "Enter" || e.code === "Space") && near && !(e.target.closest && e.target.closest("button,a,input"))) { e.preventDefault(); api.visit(near.id); }
    }, up = (e) => { keys.delete(KEY[e.code]); }, blur = () => { keys.clear(); stick.x = stick.y = 0; };
    addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", blur); ends.push(() => { removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", blur); });
    const V = new T.Vector3(); let drag = null;
    const rayOf = (cx, cy) => { const r = cv.getBoundingClientRect(); V.set(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2, 0.5).unproject(cam).sub(cam.position).normalize(); return [V.x, V.y, V.z]; };
    const HIT = { cab: [40, 0, 168], board: [160, 40, 276], wall: [70, 40, 160] };
    /** What is under the pointer: a stop, or a place on the floor. */
    function hit(cx, cy) {
        const d = rayOf(cx, cy), p = [cam.position.x, cam.position.y, cam.position.z]; let best = null;
        for (const s of STOPS) { const [hw, y0, y1] = HIT[s.kind], [a, b] = facing(s.yaw), nd = d[0] * a + d[2] * b; for (const off of [0, 24]) { if (nd > -0.05) continue; const k = ((s.x + a * off - p[0]) * a + (s.z + b * off - p[2]) * b) / nd; if (k <= 0) continue; const y = p[1] + d[1] * k, side = (p[0] + d[0] * k - s.x) * b - (p[2] + d[2] * k - s.z) * a; if (y >= y0 && y <= y1 && Math.abs(side) <= hw && (!best || k < best.k)) best = { k, stop: s }; } }
        const fk = d[1] < -0.02 ? -p[1] / d[1] : Infinity; if (best && best.k < fk + 30) return best; if (fk < 1400) return { x: p[0] + d[0] * fk, z: p[2] + d[2] * fk }; return null;
    }
    cv.addEventListener("pointerdown", (e) => { if (inside === "in") { api.hurry(); return; } if (drag || inside) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, far: 0 }; try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ } });
    cv.addEventListener("pointermove", (e) => {
        if (!drag) { if (e.pointerType === "mouse" && !dock) { const h = hit(e.clientX, e.clientY); cv.style.cursor = h && h.stop ? "pointer" : "grab"; } return; } if (e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy)); if (drag.far < 7 || dock || go) return; cv.style.cursor = "grabbing"; P.yaw += dx * 0.0042 * set.look; P.pitch = clamp(P.pitch + dy * 0.0034 * set.look, -0.62, 0.62);
    });
    const release = (e) => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; cv.style.cursor = "grab"; if (d.far >= 7 || e.type === "pointercancel" || dock || inside) return; const h = hit(e.clientX, e.clientY); if (!h) return; if (h.stop) api.visit(h.stop.id); else { const p = block({ x: h.x, z: h.z }), y = Math.atan2(-(p.x - P.x), -(p.z - P.z)); if (Math.hypot(p.x - P.x, p.z - P.z) < 14) return; mark = { x: p.x, z: p.z, a: 0 }; travel({ x: p.x, z: p.z, yaw: turnTo(P.yaw, y), pitch: P.pitch * 0.4 }); } };
    cv.addEventListener("pointerup", release); cv.addEventListener("pointercancel", release);
    cv.addEventListener("wheel", (e) => { e.preventDefault(); if (dock || go || inside) return; const u = e.deltaMode ? 24 : 1; P.yaw += e.deltaX * 0.0022 * u * set.look; const q = block({ x: P.x + Math.sin(P.yaw) * e.deltaY * 0.55 * u, z: P.z + Math.cos(P.yaw) * e.deltaY * 0.55 * u }); P.x = q.x; P.z = q.z; }, { passive: false });
    // a ring on the floor where a tap sends you
    const rg = geo(T, merge([ring([0, 0, 0], WORLD, 16, 1.2, C.am, { nu: 5, nv: 32 }), ring([0, 0, 0], WORLD, 8, 0.9, C.lt, { nu: 5, nv: 24 })])), rm = new T.Mesh(rg, mats("glow")); rm.visible = false; scene.add(rm); ends.push(() => rg.dispose());

    /* ---------- one moment ---------- */
    const wideOf = () => (W / H < 0.8 ? clamp(set.wide + 12, 60, 88) : set.wide);
    function step(dt) {
        if (go) {
            if (go.wait > 0) go.wait -= dt * (go.fast || 1); else go.k = Math.min(1, go.k + (dt * (go.fast || 1)) / go.dur);
            const k = go.k, A = go.from, B = go.to, w = wideOf(); let e, r, m;
            if (go.path) { e = smooth(k); const q = go.path(e); P.x = q[0]; P.z = q[2]; r = smooth(clamp(k * 1.15, 0, 1)); m = smooth(clamp(k * 1.6 - 0.6, 0, 1)); P.y = mixN(A.y, B.y, e); }
            else { e = go.into ? mixN(smoother(k), smooth(k), 0.5) : smoother(k); r = go.into ? smooth(clamp(k * 1.35, 0, 1)) : e; m = e; P.x = mixN(A.x, B.x, e); P.y = mixN(A.y, B.y, e); P.z = mixN(A.z, B.z, e); }
            P.yaw = A.yaw + (turnTo(A.yaw, B.yaw) - A.yaw) * r; P.pitch = mixN(A.pitch, B.pitch, r); P.fov = mixN(A.fov || w, B.fov || w, m); P.sx = mixN(A.sx, B.sx, m); P.sy = mixN(A.sy, B.sy, m);
            if (k >= 1) { const g = go; go = null; mark = null; P.fov = B.fov; if (g.done) g.done(); }
        } else if (!dock) {
            const f = (keys.has("f") ? 1 : 0) - (keys.has("b") ? 1 : 0) - stick.y, r = (keys.has("r") ? 1 : 0) - (keys.has("l") ? 1 : 0), tr = (keys.has("tl") ? 1 : 0) - (keys.has("tr") ? 1 : 0) - stick.x * 0.85; P.yaw += tr * TURN * dt * (0.55 + 0.45 * set.look);
            const l = Math.max(1, Math.hypot(f, r)), wx = ((-Math.sin(P.yaw) * f + Math.cos(P.yaw) * r) / l) * WALK, wz = ((-Math.cos(P.yaw) * f - Math.sin(P.yaw) * r) / l) * WALK, e = 1 - Math.exp(-11 * dt); P.vx += (wx - P.vx) * e; P.vz += (wz - P.vz) * e; if (Math.hypot(P.vx, P.vz) < 1) P.vx = P.vz = 0;
            const q = block({ x: P.x + P.vx * dt, z: P.z + P.vz * dt }); P.x = q.x; P.z = q.z;
            // what is close enough, and in front of you
            let best = null; for (const s of STOPS) { const [a, b] = facing(s.yaw), d0 = s.kind === "board" ? 120 : 60, tx = s.x + a * d0, tz = s.z + b * d0, d = Math.hypot(tx - P.x, tz - P.z), hx = s.x - P.x, hz = s.z - P.z, ang = Math.abs(Math.atan2(Math.sin(Math.atan2(-hx, -hz) - P.yaw), Math.cos(Math.atan2(-hx, -hz) - P.yaw))); if (d < (s.kind === "board" ? 170 : 96) && ang < 0.95) { const w = d + ang * 60; if (!best || w < best.w) best = { w, s }; } }
            const n = best ? best.s : null; if (n !== near) { near = n; o.near && o.near(n); }
        }
        // the machines wake up as you come near, and doze off again behind you
        for (const q of screens) { const d = Math.hypot(q.s.x - P.x, q.s.z - P.z), on = dock === q.s.id || d < (q.awake ? 262 : 205); if (on !== q.awake) { q.awake = on; glow.level(q.s.id, on ? 1 : 0); if (on && drawn > 2 && !inside) { bump(q.s.id, 0.05); glow.flash(q.s.id, 0.9); } } }
        tickets.step(dt); if (tickets.fed && !dock && !inside && !tickets.busy) { const q = tickets.stop; if (!q || Math.hypot(q.x - P.x, q.z - P.z) > 330) tickets.clear(); } party.step(dt);
        const want = inside === "in" || inside === "on" ? 1 : 0; if (low !== want) { low = want > low ? Math.min(want, low + dt / 1.6) : Math.max(want, low - dt / 0.9); rig.dim(smooth(low)); }
    }
    function draw(ts, dt, quiet) {
        size(); if (!W) return; t += dt; const still = calm;
        cam.fov = P.fov || wideOf(); cam.aspect = W / H; cam.near = 5; cam.far = 3400; glow.at(dock || ""); glow.step(dt); cam.position.set(P.x, P.y, P.z); cam.rotation.order = "YXZ"; cam.rotation.set(P.pitch, P.yaw, 0); cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] = -P.sx; cam.projectionMatrix.elements[9] = -P.sy; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
        // the tiles under you light up, like the waiting room
        if (tiles.x.visible) { tiles.spot(tiles.at(P.x, P.z), C.am, 0.5); tiles.tick(dt, t, still); }
        places.tick(t);
        // squash, stretch, settle; and the little sculpture on top goes along with it
        BN.fill(0); let slot = 0; for (const q of screens) {
            q.bt += dt; const a = q.bt < 1.4 ? q.amp * Math.exp(-4.6 * q.bt) * Math.sin(17 * q.bt) : 0; if (Math.abs(a) > 0.0006 && slot < 2) { BN.set([q.s.x, q.s.z, 2900, a], slot * 4); slot++; }
            const want = q.mode === "ready" ? 1.12 : q.awake ? 1.06 : 0.8; q.lit += (want - q.lit) * (1 - Math.exp(-8 * dt)); q.m.uniforms.k.value = q.lit; q.spin += still ? 0 : dt * (q.awake ? 1.7 : 0.55); q.top.rotation.y = still ? 0.5 : q.spin; const h = q.bt < 1.6 ? q.amp * 5 * Math.exp(-3.4 * q.bt) * Math.sin(12 * q.bt) : 0; q.top.position.y = 145 * (1 + a) + (still ? 0 : (q.awake ? 2.2 : 0.8) * Math.sin(t * 1.9 + q.s.x)) + Math.max(0, h * 42); q.top.scale.set(1 - h * 0.5, 1 + h, 1 - h * 0.5);
        }
        // the nearest cabinets keep playing; far ones take turns, one picture a frame
        let one = null; for (const s of screens) { const d = Math.hypot(s.s.x - P.x, s.s.z - P.z), hot = dock === s.s.id, gap = s.mode ? 0.04 : hot ? 0.05 : d < 260 ? 0.1 : 0.3; s.wait += dt; const late = s.wait - gap; if (late > 0 && (!one || late > one.late)) one = { s, late }; }
        if (one && !(still && dock !== one.s.s.id && !one.s.mode)) { const s = one.s; atCab(dock === s.s.id || (near && near.id === s.s.id)); if (s.mode === "ready") ready(s.g, clamp((t - s.m0) / (SLOW + 0.3), 0, 1), s.s.t, s.s.c, t); else if (s.mode === "won") won(s.g, t - s.m0, s.n, Math.round(tickets.fed), s.s.c); else s.run(s.g, t, Math.max(1, Math.min(4, Math.round(s.wait / 0.13)))); s.wait = 0; s.tex.needsUpdate = true; }
        F.tick(dt);
        rm.visible = !!mark && !dock; if (mark) { mark.a += dt; rm.position.set(mark.x, 1.6, mark.z); rm.scale.setScalar(1 + 0.12 * Math.sin(mark.a * 7)); }
        drawn++; if (quiet) return; ren.setViewport(0, 0, canvas.width, canvas.height); ren.setScissorTest(false); ren.render(scene, cam);
    }
    function size() { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; const k = Math.min([2, 1.5, 1, 0.75][tier], devicePixelRatio || 1, Math.sqrt([22e5, 12e5, 8e5, 5e5][tier] / (w * h))); if (W !== w || H !== h || px !== k) { const moved = W && (W !== w || H !== h); W = w; H = h; px = k; ren.setSize(Math.round(w * k), Math.round(h * k), false); if (moved) api.refit(); } }

    /* ---------- the clock, and keeping up (the waiting room's steps: shine, then sharpness, then shadows) ---------- */
    let n = 0, sum = 0, bad = 0, since = 0;
    function settle() { const on = tier === 0 && tiles.x.visible; twins.forEach((q) => { q.visible = on; }); tiles.see(tier === 0); under.visible = on; if (tier >= 2) S.setShadows(false); px = 0; }
    function pace(gap, ts) { if (fine) return; if (!since) since = ts; if (ts - since < 2500 || gap > 1500) return; n++; sum += gap; if (gap > 42) bad++; if (n < 40) return; const slow = bad > n * 0.5; n = sum = bad = 0; if (slow && tier < 3) { tier++; since = ts - 1200; settle(); } else if (slow && tier === 3 && !api.told) { api.told = true; o.gone && o.gone("slow"); } }
    function tick(ts) {
        raf = requestAnimationFrame(tick); if (document.hidden) { last = 0; return; } const gap = last ? ts - last : 16; last = ts; const live = go || dock || drag || inside || keys.size || stick.x || stick.y || P.vx || P.vz || F.busy || tickets.busy || party.busy || screens.some((q) => q.bt < 1.6);
        const dt = Math.min(0.1, gap / 1000); step(dt); acc += dt; if (!live && ts - lastDraw < 31) return; draw(ts, acc); acc = 0; lastDraw = ts; if (live) pace(gap, ts); else since = 0;
    }
    let acc = 0, lastDraw = 0;
    function stopAll() { if (dead) return; dead = true; cancelAnimationFrame(raf); ends.forEach((f) => { try { f(); } catch { /* already gone */ } }); try { ren.dispose(); ren.forceContextLoss(); } catch { /* gone */ } canvas.remove(); }
    box.prepend(canvas); size(); settle(); step(0.001); draw(0, 0.016); if (o.progress) o.progress(1); if (!o.manual) raf = requestAnimationFrame(tick);
    return api;
}
