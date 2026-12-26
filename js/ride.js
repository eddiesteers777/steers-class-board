/* ==========================================
   Anchor Board — the crossing (Dec 24 2026, QUEUE 375, Anchor Harbor piece 2): open water between the town and the lighthouse, with the student at the ferry's bow. A small
   world of its own: the ferry, its wake, the sea and the sky, and the two ends of the way as low shapes (js/rideFar.js). So neither the town nor My Path is ever drawn along
   with it, and My Path can be made while it plays: if that takes longer, the ferry eases off on the open water and waits. Nothing here saves or fetches anything.

   await openRide(box, o) -> ride, once its first picture is up (it fills box). It throws when there is no 3D here: go on without it.
     o: { way: "out" | "home", look (the student's look string), cls ("7th" | "8th"), lamps ({ code: 0 to 3 }), next ({ code, name } or null: the stop shown on the way out),
          ready (a promise: the ferry doesn't come in before it is settled; left out: nothing to wait for), skip (true: the Skip button shows; js/ride.js rode() says when),
          hold (true: made and drawn once, but unseen and standing still until start(). So it can be made while they walk to the gangway, and nobody waits at the dock),
          calm (less motion: one still picture and a button; left out: the device's own setting), on: { done(why) }, parts (left out: ["cross"]; "leave" before it or "arrive"
          after it plays that part out here too, for when the place itself can't: js/rideCourse.js has the three), manual (a test calls frame(ms, step) itself) }
     done(why): "there" it came across, "skip" they skipped it, "slow" too slow to be worth watching. Once. The picture stays up, the water moving, until end().
     ride: { start() (after hold), end(), skip(), pause(on) (another window is over it), breathe() (a promise for after the next picture: give it to whatever is being made meanwhile, so it takes turns
          with the ride), canvas, info(), ... }
   rode(who, set) -> has this student (any short id) ridden today on this device? set: true marks it. Kept on the device only: a day and a scrambled number, never a name.
========================================== */
import * as T from "./vendor/three.min.js?v=3";
import * as M from "./vendor/three.more.min.js?v=1";
import * as G from "./shape3d.js?v=2";
import * as Buddy from "./buddy.js?v=3";
import { makeStage } from "./stage3d.js?v=2";
import { makeCrowd } from "./crowd3d.js?v=3";
import { halos, sheet } from "./hallKit.js?v=5";
import { makeLight, heaven3, AIR, SUNNY, SUN2, LAMPS } from "./coastLight.js?v=8";
import { skins } from "./coastSkin.js?v=10";
import { makeSea } from "./seaWater.js?v=4";
import { makeLevel } from "./outLevel.js?v=1";
import { mapFor } from "./pathMap.js?v=4";
import { makeBoat } from "./ferryWake.js?v=19";
import { skyline, lightland, posts } from "./rideFar.js?v=20";
import { at, camera, LEAVE, CROSS, ARRIVE, TURN } from "./rideCourse.js?v=18";
import { SEA, LIGHT, LOBBYBOX, ARCADEBOX, WARDBOX } from "./harborPlan.js?v=18";
const { rgb, mul, light, clamp } = G;

/* ---------- once a day the whole ride, then it can be skipped ---------- */
const SLOT = "anchor-ferry-day", today = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }, mark = (s) => { let h = 5381; for (const c of String(s)) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
export function rode(who = "", set = false) {
    let v = null; try { v = JSON.parse(localStorage.getItem(SLOT)); } catch { /* none, or not allowed */ } const list = v && v.day === today() && Array.isArray(v.who) ? v.who : [], m = mark(who), was = list.includes(m);
    if (set && !was) try { localStorage.setItem(SLOT, JSON.stringify({ day: today(), who: [...list, m].slice(-40) })); } catch { /* it only means Skip comes a ride later */ }
    return was;
}

/* ---------- what lies over the picture ---------- */
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const ICON = { skip: '<path d="M5 5l8 7-8 7zM17 5v14"/>', light: '<path d="M9 21l1.2-11h3.6L15 21zM9.6 10V6.6L12 4l2.4 2.6V10M8 21h8M4 7l2.6 1M20 7l-2.6 1"/>', town: '<path d="M4 21V11l8-6 8 6v10M4 21h16M10 21v-6h4v6"/>', boat: '<path d="M3 14h18l-3 6H6zM7 14V9h7l3 5M10 9V5"/>', go: '<path d="M5 12h14M13 6l6 6-6 6"/>' };
const icon = (k) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICON[k]; return s; };
/** The words and the button. o as openRide's. -> { box, wait(on), go(k), skip (the button) } */
export function overlay(o, press) {
    if (document.querySelector && !document.querySelector('link[href*="css/ride.css"],style[data-css="ride"]')) { const l = el("link"); l.rel = "stylesheet"; l.href = new URL("../css/ride.css?v=3", import.meta.url).href; document.head.append(l); }
    const out = o.way !== "home", box = el("div", "rd-ui"), card = el("div", "rd-card"), top = el("div", "rd-kick", out ? "Next stop" : "Ferry home"), name = el("div", "rd-name"), way = el("div", "rd-way"), dot = el("i", "rd-dot"), note = el("div", "rd-note"), n = o.next;
    if (out && n && n.code) name.append(el("b", null, n.code), " " + (n.name || "")); else name.textContent = out ? "The lighthouse. You pick the way from there." : "Back to the harbor";
    const line = el("span", "rd-line"); dot.append(icon("boat")); line.append(dot); way.append(...(out ? [icon("town"), line, icon("light")] : [icon("light"), line, icon("town")])); way.setAttribute("aria-hidden", "true"); note.setAttribute("role", "status"); card.append(top, name, way, note);
    const skip = el("button", "rd-skip"); skip.type = "button"; skip.append(el("span", null, o.calm ? "Go ashore" : "Skip"), icon(o.calm ? "go" : "skip")); skip.hidden = !(o.skip || o.calm); skip.addEventListener("click", press); box.append(card, skip);
    return { box, skip, go(k) { dot.style.left = (clamp(k, 0, 1) * 100).toFixed(1) + "%"; }, wait(on) { const w = on ? (out ? "Getting your islands ready" : "Getting the town ready") : ""; if (note.textContent !== w) note.textContent = w; box.classList.toggle("wait", !!on); } };
}

/** The lighthouse's beam, turning. */
function ray() {
    const g = new T.BufferGeometry(), L = 2600, w = 330, P = [], U = []; for (const s of [1, -1]) for (const [a, b] of [[1, 0], [0, 1]]) { P.push(0, 0, 0, s * L, b * w, a * w, s * L, -b * w, -a * w); U.push(0, 0.5, 1, 0, 1, 1); } g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: "varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;void main(){float e=1.-abs(p.y-.5)*2./max(p.x,.02);if(e<0.)discard;gl_FragColor=vec4(vec3(1.,.78,.45)*.26*e*e*pow(1.-p.x,1.7),1.);}" }), x = new T.Mesh(g, m); x.frustumCulled = false; x.renderOrder = 6; return x;
}

const less = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
/** While My Path isn't ready the ferry goes no farther than this, slower and slower. */
const HOLD = 0.93, TAKES = { leave: LEAVE, cross: CROSS, arrive: ARRIVE };
export async function openRide(box, o = {}) {
    const way = o.way === "home" ? "home" : "out", calm = o.calm != null ? !!o.calm : less(), on = o.on || {}, parts = o.parts && !calm ? o.parts : ["cross"], canvas = document.createElement("canvas"), ends = []; canvas.className = "rd-c"; canvas.setAttribute("aria-hidden", "true");
    let dead = false, told = false, raf = 0, last = 0, t = 0, k = calm ? 0.8 : 0, part = parts[0], rate = 1, settled = !o.ready, waited = 0, paused = !!o.hold, W = 2, H = 2, poor = 0, breaths = [], since = 0;
    const end = () => { if (dead) return; dead = true; cancelAnimationFrame(raf); breaths.splice(0).forEach((f) => f()); ends.reverse().forEach((f) => { try { f(); } catch { /* already gone */ } }); }, rest = () => (dead ? Promise.reject(new Error("stopped")) : o.manual ? Promise.resolve() : new Promise((go) => setTimeout(go, 0)));
    const done = (why) => { if (told || dead) return; told = true; if (on.done) try { on.done(why); } catch (e) { console.error(e); } }, skip = () => done(calm && settled ? "there" : "skip");
    if (o.ready) Promise.resolve(o.ready).then(() => { settled = true; }, () => { settled = true; });
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); done("slow"); end(); });
    try {
        const S0 = makeStage(T, canvas, { shadows: false }), { renderer: ren, scene: lit } = S0, scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, 8, 24000), lost = canvas.getContext("webgl2"); ends.push(() => { ren.dispose(); const x = lost && lost.getExtension && lost.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); canvas.remove(); });
        const level = makeLevel({ gl: ren.getContext() }), rank = o.level != null ? o.level : level.k; ends.push(level.end); if (o.level != null) level.set(o.level);
        const words = overlay({ ...o, calm }, skip); box.append(words.box); ends.push(() => words.box.remove()); const seen = (y) => { canvas.style.visibility = words.box.style.visibility = y ? "" : "hidden"; }; if (o.hold) seen(false);
        const keys = (e) => { if (e.key === "Escape" && !words.skip.hidden && !paused) { e.preventDefault(); skip(); } }; addEventListener("keydown", keys); ends.push(() => removeEventListener("keydown", keys));
        /* the light, the sky, the ferry and the sea */
        const map = mapFor(o.cls), codes = map ? map.isles.map((i) => i.code) : [], lamps = o.lamps || {}, dawn = 0.35 + 0.55 * (codes.reduce((n, c) => n + clamp(+lamps[c] || 0, 0, 3), 0) / Math.max(1, codes.length * 3));
        const A = await makeLight(T, M, dawn, { flat: true }); ends.push(() => A.end()); A.lvl.value = rank; A.haze.value = 8200; await rest(); const S = await skins(T, M, A, rest); ends.push(() => S.end()); S.tier(rank); await rest();
        const sky = heaven3(T, A); scene.add(sky.x); ends.push(sky.end); const names = sheet(1024); ends.push(() => names.end()); const boat = makeBoat(T, { S, names, level: rank, calm }); ends.push(boat.end); names.work(Infinity); boat.sign(S.paint(names.tex())); scene.add(boat.group); await rest();
        const sea = await makeSea(T, A, { y: SEA, rest, shapes: [], calm, air: { AIR, SUNNY }, close: [0, 0, 60, 60], towers: [{ x: LIGHT.x, z: LIGHT.z, top: 790, r0: 140, r1: 84, wall: rgb("#EDE6DA"), band: rgb("#16306E"), bands: [[124, 260], [400, 530]], lamp: light(rgb("#F2B33D"), 0.4), lampY: 676 }],
            blocks: [[LOBBYBOX, 408, "#22427E", [262, 350]], [ARCADEBOX, 336, "#2F5296", [210, 282]], [WARDBOX, 292, "#5A3E9A", [70, 180]]].map(([b, top, wall, panes]) => ({ x: [b.x0, b.x1], z: [b.z0, b.z1], top, wall: rgb(wall), glass: rgb("#FFC470"), panes, every: 150 })) }); scene.add(sea.x); ends.push(sea.end); sea.tier(rank); await rest();
        /* the two ends of the way, each only drawn while it is the one in the picture */
        const shines = [], put = (q, z) => { const g = new T.Group(); g.position.z = z; for (const [s, m] of [[q.b.solid(), S.solid], [q.b.lamp(), S.lamp]]) if (s) g.add(S.mesh(s, m)); g.updateMatrixWorld(true); scene.add(g); const l = q.shines.map(([x, y, c, s, v]) => [x, y, c + z, s, v]); shines.push(l); return g; }, town = put(skyline(), 0); await rest();
        const far = map ? lightland({ map, lamps, level: rank }) : { b: { solid: () => null, lamp: () => null }, shines: [] }, isles = put(far, LIGHT.z); put(posts(), LIGHT.z); const beam = ray(); beam.position.set(LIGHT.x, 676, LIGHT.z); scene.add(beam); ends.push(() => { beam.geometry.dispose(); beam.material.dispose(); }); shines[1].push([LIGHT.x, 679, LIGHT.z, 460, mul(rgb("#FFC766"), 0.46)]); await rest();
        const MOST = Math.max(shines[0].length, shines[1].length) + shines[2].length + 1, glow = halos(MOST); scene.add(glow.x); ends.push(glow.end);
        /* the student, lit by the stage's own lights as everywhere out here (js/path3d.js scenery) */
        scene.environment = lit.environment; scene.environmentIntensity = 0.5; const sun = S0.key, sky2 = lit.children.find((x) => x.isHemisphereLight); sun.castShadow = false; sun.color.setRGB(...rgb("#FFD2A0")); sun.intensity = 3; sky2.intensity = 1.5; sky2.color.setRGB(...rgb("#B9CBF2")); sky2.groundColor.setRGB(...rgb("#8A6A5C")); scene.add(sun, sun.target, sky2);
        const crowd = makeCrowd(T), kid = o.look ? crowd.body(o.look, 0.4) : null; if (kid) { kid.mesh.castShadow = kid.mesh.receiveShadow = false; boat.aboard(kid.mesh); ends.push(() => kid.dispose()); }

        /* ---------- one moment ---------- */
        const size = () => { const r = box.getBoundingClientRect(); W = Math.max(2, Math.round(r.width)); H = Math.max(2, Math.round(r.height)); const px = Math.min(level.is.sharp, globalThis.devicePixelRatio || 1, Math.sqrt(level.is.dots / (W * H))); ren.setPixelRatio(1); ren.setSize(Math.round(W * px), Math.round(H * px), false); ren.setViewport(0, 0, Math.round(W * px), Math.round(H * px)); ren.setScissorTest(false); cam.aspect = W / H; };
        /** Draw the crossing k of the way through, at time t. */
        function draw() {
            { const p = at(way, part, k); sea.tick(0, t, { x: p.x, y: 100, z: p.z }, { here: true }); } const q = boat.at(way, part, k, sea, t, part === "cross" ? 0.35 + 0.65 * rate : null); S.flag.uniforms.wt.value = calm ? 1.7 : t;
            const c = camera(way, part, k, q, { tall: W < H }); cam.position.set(...c.p); cam.up.set(0, 1, 0); cam.lookAt(...c.t); if (cam.fov !== c.fov || cam.aspect !== W / H) cam.fov = c.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
            const ahead = part === "cross" ? (way === "out") === (k >= TURN) : (way === "out") === (part === "arrive"); town.visible = !ahead; isles.visible = beam.visible = ahead; beam.rotation.y = calm ? 0.6 : 0.5 + t * 0.22;
            let i = 0; for (const s of [...shines[ahead ? 1 : 0], ...shines[2]]) glow.put(i++, s[0], s[1], s[2], s[3], s[4]); const [lx, ly, lz, ...lit2] = boat.lamp(); glow.put(i++, lx, ly, lz, ...lit2); while (i < MOST) glow.put(i++, 0, 0, 0, 0, [0, 0, 0]); glow.done();
            A.lampP.value[0].set(lx, ly, lz); A.lampK.value[0] = 0.5; for (let j = 1; j < LAMPS; j++) A.lampK.value[j] = 0;
            sun.position.set(q.x + SUN2[0] * 500, SUN2[1] * 500 + 120, q.z + SUN2[2] * 500); sun.target.position.set(q.x, 60, q.z); sun.target.updateMatrixWorld(); if (kid) { const p = Buddy.poseAt("", 0, calm ? 1.2 : t); kid.set(p, calm ? 1.2 : t, [0, 0, calm ? 0 : -1.6 * rate - 0.8 * Math.sin(t * 5)]); }
            ren.setClearColor(0x9AA6C4, 1); ren.render(scene, cam);
        }
        /** How it goes on: at the pace of the ride, and slower and slower at HOLD while the place it goes to isn't ready. */
        function step(dt) {
            t += dt; const to = settled ? 1 : clamp((HOLD - k) / 0.3, 0, 1); rate += (to - rate) * (1 - Math.exp(-2.4 * dt)); if (calm) since += dt; else if (part === "cross") k = Math.min(settled ? 1 : HOLD, k + (dt / CROSS) * rate); else k += dt / TAKES[part];
            waited = !settled && (calm ? since > 3 : part === "cross" && k > 0.72) ? waited + dt : 0; words.wait(waited > 0.8); words.go(part === "cross" ? 0.12 + 0.76 * k : part === "leave" ? 0.12 * k : 0.88 + 0.12 * k);
            if (calm) { if (settled && since > 4) done("there"); } else if (k >= 1) { const next = parts[parts.indexOf(part) + 1]; if (next) { k = 0; part = next; } else { k = 1; done("there"); } }
        }
        function frame(ts, by) {
            if (dead) return; const dt = by != null ? by : last ? Math.min(0.06, (ts - last) / 1000) : 0; last = ts; if (told) t += dt; else step(dt); if (!calm || since === 0 || by != null || frame.again) { frame.again = false; draw(); } breaths.splice(0).forEach((f) => f());
        }
        ends.push(level.on((n) => { size(); if (n !== rank) { A.lvl.value = n; S.tier(n); sea.tier(n); boat.tier(n); } })); size(); const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => { size(); frame.again = true; if (o.manual) draw(); }) : null; if (ro) { ro.observe(box); ends.push(() => ro.disconnect()); }
        // every shape and program goes to the graphics chip before the first picture shows, both ends of the way with it
        { const was = k; for (const q of calm ? [0.8] : [0, TURN + 0.01]) { part = "cross"; k = q; draw(); await rest(); } k = was; part = parts[0]; draw(); } box.prepend(canvas);
        const loop = (ts) => { if (dead) return; raf = requestAnimationFrame(loop); if (paused || document.hidden) { last = 0; level.pause(); breaths.splice(0).forEach((f) => f()); return; } const gap = last ? ts - last : 0; frame(ts); if (gap && !calm && settled) { if (!level.frame(gap, ts)) poor++; if (poor > 1) done("slow"); } };   // only judged once nothing else is being made beside it
        if (!o.manual) raf = requestAnimationFrame(loop);
        return { end, skip, frame, canvas, start() { seen(true); paused = false; last = 0; size(); draw(); }, pause(yes) { paused = !!yes; }, breathe: () => (dead || paused || document.hidden ? new Promise((f) => setTimeout(f, 0)) : new Promise((f) => breaths.push(f))), info: () => ({ part, k, rate, settled, level: level.k, calls: ren.info.render.calls, tris: ren.info.render.triangles }), debug: { scene, cam, ren, set(q) { part = q.part || part; k = q.k != null ? q.k : k; t = q.t != null ? q.t : t; rate = q.rate != null ? q.rate : rate; draw(); }, words } };
    } catch (e) { end(); throw e; }
}
