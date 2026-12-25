/* The middle of the Wardrobe: your character on the round stage (js/wardStage.js), with their pet beside them, their aura round them and their title in
   lights on the rim; trying things on; and the mirror with you in it.
   makeShow(T, x) -> { solid, dress(v, trying), frame(look, back), turn(d), play(name), tick(dt, t, P, at), dim(k), info(), end() }. x: js/ward3d.js.
   dress: v is { look, pet, hd, hn, au, title } (js/hub.js hallYou). It may come many times a second: a call that changes nothing does nothing, only what
     changed is made again, and at most ten times a second (the last one wins). Gives back true when the view should be set again: a crown or a balloon
     needs more room.
   frame: what the view must hold while they try things on: { h, w, y (its middle), pitch }. look: "head", "body" or "feet". back: seen from behind.
   turn: a drag, in degrees. tick: once a picture. at: js/hall3d.js draw(). It turns x.glass (the room in the mirror) on and off by itself.
   A character is js/crowd3d.js's body: one shape that bends on the graphics card. There are three, of the same look, and you only ever see one at a
   time: the one on the stage; a finer one that takes its place while they try things on, up close; and you, in the mirror. Three things keep it
   cheap: the shaders are made once and kept, whatever they try on; what is behind you is not worked out or drawn; and nothing is drawn in the mirror
   that you couldn't see in it. */
import * as Buddy from "./buddy.js?v=3";
import * as G from "./shape3d.js?v=2";
import { geo, starPts } from "./kid3d.js?v=5";
import { makeCrowd, jog } from "./crowd3d.js?v=3";
import { AURA, BIT } from "./buddy3d.js?v=4";
import { has3d } from "./pets3d.js?v=4";
import { gather, coat, apart, softs, holding, onThem, LIFT } from "./hallCrew.js?v=5";
import { makeDoors } from "./hallDoors.js?v=12";
import { makeStage, makePane, STEP } from "./wardStage.js?v=18";
import { W, GLASS } from "./hallStops.js?v=13";
const { D2R, TAU, WORLD, rgb, plate, turned, smooth, clamp } = G, ST = W.STAGE, S = W.S;

/** How finely each is made: up close (wings are a lot of feathers, so a little less), on the stage, and in the mirror. PARTS: room for every moving part of a pet, a crown and a balloon, so nothing they pick needs a new shader. */
const FINE = (look) => (/x4/.test(look) ? 0.56 : 0.66), STAGE = () => 0.5, PLAIN = () => 0.32, PARTS = 14, TOP = ST.y + 0.5;
/** Where the pet waits (beside them, on the right as you see it from the doors), and how big it is. The ones that fly hang in the air. */
const PET = { x: -37, z: -12, k: 1.06 }, FLY = new Set(["pe-bot", "pe-ghost", "pe-dragon"]);
/** Facing the doors, then the way they stand while they try things on, from the front and from behind: a little to the side, as on their page (js/buddy3d.js). */
const DOORS = 180, FRONT = 160, BACK = 338;
/** Which letter of a look (js/buddy.js) is where on them, so the sparkle comes at what is new. SPIN: these are best shown with a turn; the rest get a small hop. */
const AT = { h: 80, c: 80, a: 90, k: 90, e: 74, m: 70, g: 76, s: 74, t: 50, u: 50, x: 54, b: 26, v: 26, f: 6, w: 6 }, SPIN = "haxbtf", TALL = "hax";
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), near = (d) => wrap(d * D2R) / D2R, own3d = (id, k) => (id && String(id).startsWith(k) && has3d(id) ? id : "");
const STILL = 1.2;   // the moment everybody stands at when less motion is wanted

export async function makeShow(T, x) {
    const { scene, glass, calm, rest } = x, stage = await makeStage(T, x), mine = [], O = [ST.x, TOP, ST.z];   // mine: what end() lets go of
    const mesh = (g, m, to = scene) => { const q = new T.Mesh(g, m); q.frustumCulled = false; to.add(q); mine.push(() => to.remove(q)); return q; };

    /* ---------- a character whose material stays: a new look only brings its shape, its small picture and its joints ---------- */
    const DITHER = "if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5)discard;";
    function person(look, fine, to, px) {
        const sets = {}, crowd = (v) => sets[fine(v)] || (sets[fine(v)] = makeCrowd(T)), b = crowd(look).body(look, fine(look), px), mat = b.mesh.material, uni = b.uni, me = { mat, uni, geo: b.mesh.geometry, tex: uni.uPic.value, set: b.set, o: b.look, look, clear: null, x: null, pane: null };
        { const was = mat.onBeforeCompile; mat.onBeforeCompile = (s) => { was(s); s.fragmentShader = s.fragmentShader.replace("outgoingLight*=uFade;", "outgoingLight*=uFade*vec3(1.13,1.1,1.05);"); }; mat.customProgramCacheKey = () => "ward-kid"; }   // in this room's light they come out as on their page
        mine.push(() => { me.geo.dispose(); if (me.clear) me.clear.dispose(); me.tex.dispose(); mat.dispose(); b.mesh.customDepthMaterial.dispose(); });
        const size = () => { let top = 0, wide = 0, brim = 0; const p = me.geo.attributes.position.array; for (let i = 0; i < p.length; i += 3) { top = Math.max(top, p[i + 1]); wide = Math.max(wide, Math.abs(p[i]), Math.abs(p[i + 2])); if (p[i + 1] > 60) brim = Math.max(brim, Math.abs(p[i]), Math.abs(p[i + 2])); } Object.assign(me, { top, wide, brim }); }; size();   // top: how tall. wide: how far anything reaches from the middle. brim: the same, from the neck up
        if (to === scene) {
            visor(me); const spec = new T.MeshStandardMaterial({ transparent: true, opacity: 0.6, depthWrite: false }), dress = mat.onBeforeCompile; spec.onBeforeCompile = (s) => { dress(s); s.fragmentShader = s.fragmentShader.replace(DITHER, ""); }; spec.customProgramCacheKey = () => "ward-visor"; me.pane = mesh(me.clear || me.geo, spec); me.pane.renderOrder = 4; me.pane.position.set(...O); me.pane.visible = false; mine.push(() => spec.dispose());
        }
        me.x = mesh(me.geo, mat, to); if (to === scene) me.x.position.set(...O); me.x.visible = false;
        me.show = (v) => { me.x.visible = v; if (me.pane) me.pane.visible = v && !!me.clear; };
        me.wear = (v) => {
            if (v === me.look) return;
            const n = crowd(v).body(v, fine(v), px), old = [me.geo, me.clear, me.tex]; me.geo = n.mesh.geometry; me.tex = n.uni.uPic.value; me.clear = null; for (const k of ["uJ", "uFace", "uPic"]) uni[k].value = n.uni[k].value; me.set = n.set; me.o = n.look; me.look = v; size(); if (me.pane) { visor(me); me.pane.geometry = me.clear || me.geo; } me.x.geometry = me.geo;
            old.forEach((q) => q && q.dispose()); n.mesh.material.dispose(); n.mesh.customDepthMaterial.dispose(); crowd(v).tidy();
        };
        return me;
    }
    /** Up close a clear visor is real tinted glass, not a pattern of dots (js/crowd3d.js): its triangles go into a shape of their own. */
    function visor(me) {
        if (me.o.g !== 3 || me.clear) return; const cell = me.geo.attributes.aCol.array, ix = me.geo.index.array, a = [], b = []; for (let i = 0; i < ix.length; i += 3) (cell[ix[i] * 4 + 3] === 5 ? b : a).push(ix[i], ix[i + 1], ix[i + 2]);
        const q = new T.BufferGeometry(), of = (L) => new T.BufferAttribute(new ix.constructor(L), 1); for (const k in me.geo.attributes) q.setAttribute(k, me.geo.attributes[k]); q.setIndex(of(b)); me.geo.setIndex(of(a)); me.clear = q;
    }
    const first = String((x.you && x.you.look) || Buddy.stringify(Buddy.parse(""))), hero = person(first, STAGE, scene, 512); await rest(); const star = person(first, FINE, scene, 512); await rest();
    const self = person(first, PLAIN, glass), all = [hero, star, self]; await rest();
    const who = () => (trying ? star : hero);

    /* ---------- what they wear, hold and keep, and the plate that turns under them: one shape with moving parts ---------- */
    const tmp = new T.Vector3(), M2 = new T.Matrix4(), root = new T.Matrix4(), petAt = new T.Group(); petAt.rotation.order = "YXZ";
    /** A pet is made at half detail: it is small here. */
    function bundle(hd, hn, pet, base) {
        const was = G.detail(base ? 0.6 : 0.45), Q = []; try { for (const id of [hd, hn, pet]) if (id) Q.push(Object.assign(apart(T, id), { id, held: id === hn, pet: id === pet, at: { matrix: new T.Matrix4() } })); } finally { G.detail(was); }
        const list = [...(base ? [[null, base]] : []), ...Q.flatMap((q) => q.list)], at = Array.from({ length: PARTS }, () => new T.Matrix4()), g = list.length ? gather(T, list.slice(0, PARTS)) : new T.BufferGeometry();
        return { g, at, Q, on: list.length > 0, pet: Q.find((q) => q.pet) || null, held: !!hn, hd, hn,
            /** Move every part: root is where they stand, b how (js/kid3d.js bones), pets where the pet is. */
            set(out, b, hop, t, pets) { let i = base ? 1 : 0; for (const q of Q) { q.tick(t); if (!q.pet) { onThem(q, b, hop, t); M2.multiplyMatrices(root, q.at.matrix); } for (const [part] of q.list) if (i < PARTS) out[i++].multiplyMatrices(q.pet ? pets : M2, part); } } };
    }
    const kept = (v, base, to) => { let b = bundle(v.hd, v.hn, v.pet, base); const at = b.at, m = coat(T, at), k = { get b() { return b; }, at, x: to.map((q) => mesh(b.g, m, q)), wear(n) { const old = b; b = bundle(n.hd, n.hn, n.pet, base); k.x.forEach((q) => { q.geometry = b.g; }); old.g.dispose(); } }; mine.push(() => { b.g.dispose(); m.dispose(); }); return k; };
    const things = kept({}, stage.dish, [scene]), dish = kept({}, stage.dish, [glass]), mySet = kept({}, null, [glass]);   // dish: the empty stage, as the mirror shows it

    /* ---------- the mirror: a pane of glass, and the shut doors behind you ---------- */
    const pane = makePane(T), dr = makeDoors(T, { C: x.C }); scene.add(pane.x); glass.add(dr.x); mine.push(() => { scene.remove(pane.x); pane.end(); dr.end(); });

    /* ---------- an aura's floating bits (js/buddy3d.js), round them, round them in the mirror and round you; and the sparkle of something new ---------- */
    const glow = x.mats("glow"), tone = new T.Color(), many = (n, to, twin) => { const q = new T.InstancedMesh(twin ? twin.geometry : geo(T, BIT.ball([1, 1, 1])), glow, n); q.frustumCulled = false; q.visible = false; if (twin) { q.instanceMatrix = twin.instanceMatrix; q.instanceColor = twin.instanceColor; } else for (let i = 0; i < n; i++) { q.setMatrixAt(i, M2.makeScale(0, 0, 0)); q.setColorAt(i, tone.setRGB(1, 1, 1)); } to.add(q); mine.push(() => { to.remove(q); if (!twin) q.geometry.dispose(); q.dispose(); }); return q; };
    const BITS = 12, bits = many(BITS, scene), bits3 = many(BITS, glass, bits), auras = [bits, bits3]; let aura = null; bits.position.set(...O);
    function halo(id) {
        const A = AURA[id]; aura = A ? { shape: A[0], up: A[2] === "rise", c: rgb(A[3]) } : null; const c = aura ? aura.c : [0, 0, 0]; all.forEach((q) => q.uni.uGlow.value.setRGB(c[0] * 0.3, c[1] * 0.3, c[2] * 0.3)); soft.shade(2, c, A ? 0.3 : 0); if (!A) return;
        const g = geo(T, BIT[A[0]]([1, 1, 1])); bits.geometry.dispose(); auras.forEach((q) => { q.geometry = g; }); A[1].map(rgb).forEach((k, i, L) => { for (let n = i; n < BITS; n += L.length) bits.setColorAt(n, tone.setRGB(...k)); }); bits.instanceColor.needsUpdate = true;
    }
    const put = (q, i, o, F, k) => { M2.set(F[0][0] * k, F[1][0] * k, F[2][0] * k, o[0], F[0][1] * k, F[1][1] * k, F[2][1] * k, o[1], F[0][2] * k, F[1][2] * k, F[2][2] * k, o[2], 0, 0, 0, 1); q.setMatrixAt(i, M2); };
    /** Where the bits are now: the same paths as on their page (js/buddy3d.js auraBits). */
    function float(t) {
        for (let i = 0; i < BITS; i++) {
            const p = i / BITS, q = ((i * 7) % BITS) / BITS, k = (t * (aura.up ? 0.22 + 0.1 * q : 0.07) + p) % 1, h = (p + t * 0.03) % 1, a = TAU * (q + (aura.up ? 0.1 * Math.sin(t + p * 9) : t * 0.16 + k * 0.5)), r = aura.up ? 27 + 6 * q : 34 + 4 * Math.sin(t * 0.8 + p * 20), y = aura.up ? 2 + 96 * k : 10 + 84 * h;
            put(bits, i, [r * Math.sin(a), y, r * Math.cos(a)], turned(WORLD, [0, t * 60 + p * 360, aura.shape === "flame" ? 0 : t * 40 * (q - 0.5)]), Math.max(0.01, 1.55 * (0.7 + 0.6 * q) * Math.sin(Math.PI * (aura.up ? k : h)) * (aura.shape === "star" || aura.shape === "bolt" ? 0.75 + 0.35 * Math.sin(t * 5 + p * 30) : 1)));
        }
        bits.instanceMatrix.needsUpdate = true;
    }
    const STARS = 30, stars = many(STARS, scene), live = Array.from({ length: STARS }, () => ({ on: false })); let next = 0, lastly = -9; { stars.geometry.dispose(); stars.geometry = geo(T, plate([0, 0, 0], WORLD, starPts(1.9, 0.34, 4), 0.6, [1, 1, 1])); const c = [rgb("#FFF1CF"), x.C.am, [1, 1, 1], x.C.lt]; for (let i = 0; i < STARS; i++) stars.setColorAt(i, tone.setRGB(...c[i % 4])); }
    /** A soft burst of small stars round a place, drifting out and up while they grow and fade. n: how many. wide: how far from the middle they start. Never when less motion is wanted. */
    function sparkle(o, wide, n = 14) {
        if (still || now - lastly < 0.22) return; lastly = now; const u = Math.random; for (let i = 0; i < n; i++) { const a = TAU * ((i + 0.4 * u()) / n), r = wide * (0.8 + 0.3 * u()); Object.assign(live[(next = (next + 1) % STARS)], { on: true, t: -0.16 * u(), life: 0.75 + 0.45 * u(), x: o[0] + Math.sin(a) * r, y: o[1] + (u() - 0.5) * 16, z: o[2] + Math.cos(a) * r, vx: Math.sin(a) * 17, vz: Math.cos(a) * 17, vy: 9 + 13 * u(), k: 0.75 + 0.7 * u(), spin: (u() - 0.5) * 220, a: u() * 90 }); }
    }
    function drift(dt, P) {
        if (!stars.visible && !live.some((q) => q.on)) return; let any = false; const F = turned(WORLD, [0, Math.atan2(P.x - O[0], P.z - O[2]) / D2R, 0]), e = Math.exp(-2.2 * dt);
        live.forEach((q, i) => { let k = 0; if (q.on) { q.t += dt; const u = q.t / q.life; if (u >= 1) q.on = false; else if (u > 0) { q.vx *= e; q.vz *= e; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; k = q.k * Math.sin(Math.PI * Math.sqrt(u)); } any = any || q.on; } put(stars, i, k ? [q.x, q.y, q.z] : O, k ? turned(F, [0, 0, q.a + q.spin * q.t]) : WORLD, k || 0.0001); }); stars.visible = any; stars.instanceMatrix.needsUpdate = true;
    }
    const soft = softs(T, scene, 3), soft2 = softs(T, glass, 1); mine.push(() => { soft.end(); soft2.end(); });   // 0 theirs, 1 the pet's, 2 the aura's light round their feet. In the mirror: 0 yours
    soft.flat(0, O[0], O[1] + 0.35, O[2], 44, 40, 0.75); soft.flat(2, O[0], O[1] + 0.3, O[2], 92, 92, 0);

    /* ---------- putting on what they have, or what they are trying ---------- */
    const on = { look: first, pet: "", hd: "", hn: "", au: "" }, own = { hd: "", hn: "" }, KEYS = Object.keys(on); let goal = null, trying = false, still = calm, now = 0, made = -9;
    const read = (v) => ({ look: String(v.look || on.look), pet: own3d(v.pet, "pe-"), hd: own3d(v.hd, "ex-"), hn: own3d(v.hn, "ex-"), au: AURA[v.au] ? v.au : "" }), same = (a, b) => KEYS.every((k) => a[k] === b[k]);
    const yaw = { at: DOORS, v: 0, to: null, touched: 0 }, act = { m: "", at: 0, next: 9, n: 0, neck: 0, nod: 0, met: false }, whirl = { at: -9 }, pop = { at: -9 }, lag = [0, 0, 0], lagV = [0, 0, 0]; let rest0 = FRONT, high = 0;
    /** Make what is different between what they have on and the goal. quiet: no turn, no sparkle. */
    function apply(quiet) {
        if (!goal) return; const v = goal, w = who(), p = Buddy.parse(on.look), q = Buddy.parse(v.look), news = Object.keys(AT).filter((k) => p[k] !== q[k]), is = (k) => on[k] !== v[k]; goal = null; made = now; let spot = null, spin = false;
        w.wear(v.look); if (!trying) self.wear(v.look); if (news.length) { spot = [O[0], O[1] + AT[news[0]], O[2]]; spin = news.some((k) => SPIN.includes(k)); }
        if (is("hd") || is("hn") || is("pet")) { if (is("pet") && v.pet && !quiet) { pop.at = now; if (!spot) spot = [O[0] + PET.x, O[1] + 14, O[2] + PET.z, 15]; } if ((is("hd") && v.hd) || (is("hn") && v.hn)) { spin = true; spot = v.hd && is("hd") ? [O[0], O[1] + 100, O[2]] : [...hand(), 10]; } things.wear(v); }
        if (is("au")) { halo(v.au); if (v.au && !spot) spot = [O[0], O[1] + 46, O[2], 34]; } if (!trying && (own.hd !== v.hd || own.hn !== v.hn)) { own.hd = v.hd; own.hn = v.hn; mySet.wear(own); } Object.assign(on, v); high = 0; if (quiet || still) return;
        if (spot) sparkle(spot, spot[3] || 21); if (spin && now - whirl.at > 0.5) whirl.at = now; if (spin || news.length) play("hop");
    }
    const hand = () => { const a = (yaw.at - 62) * D2R; return [O[0] + 25 * Math.sin(a), O[1] + 58, O[2] + 25 * Math.cos(a)]; };
    const play = (m) => { if (still || !Buddy.MOVES[m] || (act.m === m && now - act.at < 0.9)) return; act.m = m; act.at = now; act.next = now + 12; };
    /** Ease round to face a way, the short way. */
    const swing = (deg) => { const d = near(deg - yaw.at); yaw.v = 0; yaw.touched = 0; if (still) { yaw.at = deg; yaw.to = null; } else if (Math.abs(d) > 1) yaw.to = { t: now, a: yaw.at, b: yaw.at + d, dur: 0.5 + 0.0042 * Math.abs(d) }; };

    /* ---------- once a picture ---------- */
    let step = 0, stride = 0, cover = 1, lx = 0, lz = 0, begun = false; const pose = {}, half = (at) => { const k = at.aspect || 1.6; return Math.atan(Math.tan((k < 0.8 ? 43 : 37) * D2R) * k * 1.12) + 0.13; };
    /** Could you see something r wide at a, b from here? wide: half of how much you see, side to side. */
    const sees = (P, wide, a, b, r) => { const dx = a - P.x, dz = b - P.z, d = Math.hypot(dx, dz); return d < r + 30 || Math.abs(wrap(Math.atan2(-dx, -dz) - P.yaw)) < wide + Math.asin(Math.min(1, r / d)); };
    /** Does the line from your eyes to something in the mirror (a, b in the room) go through the glass? */
    const through = (P, a, b, r) => { const z = 2 * S - b, k = (S - P.z) / Math.max(1, z - P.z), c = P.x + (a - P.x) * k; return Math.abs(c - GLASS.x) < GLASS.w + r * k + 3; };
    /** How far their head turns toward you, side to side and up or down. look: the way their body faces. */
    const nick = (P, look, amount) => { const f = near(Math.atan2(P.x - O[0], P.z - O[2]) / D2R - look), k = smooth((140 - Math.abs(f)) / 45) * amount; return [clamp(f, -56, 56) * 0.82 * k, clamp(-Math.atan2(P.y - (O[1] + 78), Math.max(40, Math.hypot(P.x - O[0], P.z - O[2]))) / D2R, -18, 24) * 0.7 * k]; };
    /** On a phone you stand so far back from the Store that they would be in the way: they step out of it (0 gone, 1 here) while you stand there. */
    let here = 1, home = false; const blocks = (P, at) => { const s = at.aspect < 1 && at.dock && at.dock !== "me" && !trying ? x.stops.find((q) => q.id === at.dock) : null; if (!s) return false; const a = s.x - P.x, b = s.z - P.z, l = Math.hypot(a, b) || 1, u = ((O[0] - P.x) * a + (O[2] - P.z) * b) / l, off = Math.abs((O[0] - P.x) * b - (O[2] - P.z) * a) / l; return u > -40 && u < Math.min(l, 170) && off < 55; };
    function body(dt, t, P) {   // the one on the stage, with their pet and all they wear
        const m = Buddy.MOVES[act.m], mt = t - act.at, busy = !!m && mt <= m.dur; if (m && !busy) act.m = ""; const u = clamp((t - whirl.at) / 0.8, 0, 1), turn = yaw.at + (u < 1 ? 360 * (1 - Math.pow(1 - u, 3)) - 360 : 0), q = Buddy.poseAt(busy ? act.m : "", mt, still ? STILL : t);
        const [ny, nx] = nick(P, yaw.at, busy || u < 0.8 || still ? 0 : 1), e = still ? 1 : 1 - Math.exp(-5 * dt); act.neck += (ny - act.neck) * e; act.nod += (nx - act.nod) * e; q.neck = [q.neck[0] + act.nod, q.neck[1] + act.neck, q.neck[2]];
        if (!still && dt > 0) { const w = clamp(near(turn - (pose.turn == null ? turn : pose.turn)) / Math.max(dt, 0.01), -600, 600), v = pose.pos ? q.pos.map((k, i) => clamp((-(k - pose.pos[i]) / Math.max(dt, 0.01)) * 0.09, -5, 5)) : [0, 0, 0], d = Math.min(dt, 0.05); v[0] += clamp(w * 0.011, -5, 5); for (let i = 0; i < 3; i++) { lagV[i] += (60 * (v[i] - lag[i]) - 8 * lagV[i]) * d; lag[i] = clamp(lag[i] + lagV[i] * d, -7, 7); } } pose.pos = q.pos.slice(); pose.turn = turn;   // hair and capes trail behind a hop or a turn
        const w = who(), b = w.set(things.b.held ? holding(q) : q, still ? 0.4 : t, lag); for (const m of [w.x, w.pane]) { m.rotation.y = turn * D2R; m.scale.setScalar(here); } root.makeRotationY(turn * D2R).scale(tmp.setScalar(here)).setPosition(...O); things.at[0].makeRotationY(yaw.at * D2R).setPosition(ST.x, ST.y, ST.z); dish.at[0].copy(things.at[0]);
        const p = things.b.pet; if (!p) soft.flat(1, 0, -9, 0, 0.001, 0.001, 0); else {
            const fly = FLY.has(p.id), s = still ? 1 : clamp((t - pop.at) / 0.5, 0, 1), k = (home ? 1 : 0.001) * here * PET.k * (s < 1 ? 1.12 * Math.sin(s * 1.885) + 0.001 : 1), hops = !!(p.moves && p.moves.hop), y = still ? (fly ? 16 : 0) : fly ? 16 + 2.6 * Math.sin(t * 1.9) : (hops ? Math.pow(Math.abs(Math.sin(t * 2.3)), 0.8) * 5 : Math.max(0, Math.sin(t * 1.15)) ** 8 * 4), to = Math.atan2(P.x - (O[0] + PET.x), P.z - (O[2] + PET.z)); petAt.position.set(O[0] + PET.x, ST.y + 0.3 + y, O[2] + PET.z); petAt.rotation.set(0, Math.PI + clamp(wrap(to - Math.PI), -1.1, 1.1) + (still ? 0 : 0.14 * Math.sin(t * 0.9)), p.moves && p.moves.sway && !still ? 0.08 * Math.sin(t * 3) : 0); petAt.scale.setScalar(k); petAt.updateMatrix(); soft.flat(1, O[0] + PET.x, O[1] + 0.35, O[2] + PET.z, 27 * k, 25 * k, fly ? 0.4 : 0.7);
        }
        things.b.set(things.at, b, LIFT(w.o), still ? 0.6 : t, petAt.matrix); if (aura) float(still ? 0.6 : t);
    }
    function me(dt, t, P, far) {   // you, in the mirror: where you stand, the way you look, walking when you walk
        const go = still ? 0 : clamp(far / Math.max(dt, 0.008) / 150, 0, 1); stride += (go - stride) * (still ? 1 : 1 - Math.exp(-9 * dt)); step = (step + far / 82) % 1000; const q = Buddy.poseAt("", 0, still ? STILL : t); jog(q, step, smooth(stride)); q.neck[0] = clamp(q.neck[0] - (P.pitch / D2R) * 0.7, -32, 32);
        const b = self.set(mySet.b.held ? holding(q) : q, still ? 0.4 : t), r = P.yaw + Math.PI; self.x.position.set(P.x, 0, P.z); self.x.rotation.y = r; bits3.position.set(P.x, 0, P.z); soft2.flat(0, P.x, 0.9, P.z, 46, 42, 0.8); if (mySet.b.on) { root.makeRotationY(r).setPosition(P.x, 0, P.z); mySet.b.set(mySet.at, b, LIFT(self.o), still ? 0.6 : t, root); }
    }
    halo(""); act.next = 9;

    return {
        solid: [[ST.x, ST.z, STEP - 2, 1]],
        dress(v, tries) {
            if (!v) return false; const was = trying; trying = !!tries; stage.letter(v.title); const n = read(v), quiet = made < 0 || (was && !trying); if (trying !== was) { rest0 = FRONT; whirl.at = -9; swing(trying ? FRONT : DOORS); act.met = !trying; yaw.hold = trying ? 0 : 45; }
            const old = goal || on; if (same(n, on) && who().look === n.look && (trying || (own.hd === n.hd && own.hn === n.hn))) { goal = null; return false; } goal = n; const p = Buddy.parse(old.look), q = Buddy.parse(n.look), taller = n.hd !== old.hd || n.hn !== old.hn || [...TALL].some((k) => p[k] !== q[k]); if (made < 0 || now - made > 0.1) apply(quiet); return taller;
        },
        frame(look, back) {
            const to = back ? BACK : FRONT; if (goal && now - made > 0.1) apply(false); if (trying && to !== rest0) { rest0 = to; swing(to); } const pitch = -4 * D2R;
            if (!high) { high = who().top; if (on.hd) high = Math.max(high, 78 + 26 + LIFT(who().o) + (on.hd === "ex-crown" ? 17 : 3)); if (on.hn === "ex-balloon") high = Math.max(high, 121); }
            const top = O[1] + high + 5, of = (lo, w) => ({ h: top - lo, w, y: (top + lo) / 2, pitch });
            return look === "head" ? of(O[1] + 50, 2 * Math.min(44, who().brim + 5)) : look === "feet" ? { h: 33, w: 46, y: O[1] + 9, pitch: -17 * D2R } : of(2, 2 * Math.max(34, Math.min(who().wide, 48)));
        },
        turn(d) { if (!trying) return; yaw.to = null; yaw.at += d; yaw.v = still ? 0 : clamp(yaw.v * 0.6 + d * 14, -420, 420); yaw.touched = now; yaw.held = now; },
        play,
        tick(dt, t, P, at) {
            const jump = !begun; now = t; still = calm || !!at.calm; begun = true; if (goal && t - made > 0.1) apply(!trying); if (jump) { lx = P.x; lz = P.z; act.next = t + 9; } const far = Math.min(40, Math.hypot(P.x - lx, P.z - lz)); lx = P.x; lz = P.z;
            const wide = half(at), d = Math.hypot(P.x - O[0], P.z - O[2]), see = sees(P, wide, O[0], O[2], 62), toYou = Math.atan2(P.x - O[0], P.z - O[2]) / D2R, seeGlass = sees(P, wide, GLASS.x, S, GLASS.w);

            /* the way they face: a slow turn on their own; toward you when you come near; and when they try things on, the way that shows it best */
            if (yaw.to) { const u = (t - yaw.to.t) / yaw.to.dur; if (u >= 1) { yaw.at = near(yaw.to.b); yaw.to = null; } else yaw.at = yaw.to.a + (yaw.to.b - yaw.to.a) * (1 - Math.pow(1 - Math.max(0, u), 3)); }
            else if (trying) { if (t - (yaw.held || -9) > 0.05 && Math.abs(yaw.v) > 2) { yaw.at += yaw.v * dt; yaw.v *= Math.exp(-2.6 * dt); } else if (yaw.touched && t - yaw.touched > 9) swing(rest0); }
            else if (still) yaw.at = DOORS;
            else if (yaw.hold > 0) yaw.hold -= far;   // just back from trying things on: it faces the doors until you walk on
            else if (at.here && d < (act.met ? 290 : 235)) { const e = near(toYou - yaw.at), want = clamp(e * 2.2, -95, 95) * smooth((Math.abs(e) - 4) / 26); yaw.v += (want - yaw.v) * (1 - Math.exp(-5 * dt)); yaw.at = near(yaw.at + yaw.v * dt); if (!act.met && see && Math.abs(e) < 60) { act.met = true; play("wave"); } }
            else { yaw.v += ((at.here ? 12 : 0) - yaw.v) * (1 - Math.exp(-1.6 * dt)); yaw.at = near(yaw.at + yaw.v * dt); if (d > 330) act.met = false; if (!at.here) yaw.at += near(DOORS - yaw.at) * (1 - Math.exp(-2 * dt)); }
            if (!act.m && t > act.next && !trying && at.here) { if (see && d < 420) play(["hop", "wave", "dance", "cheer"][act.n++ % 4]); act.next = t + 12; }

            /* the mirror: covered while you try things on and from the hall, and only as much of it as you could see */
            const want = at.here && at.low < 0.02 ? 0 : 1; cover = still || jump ? want : clamp(cover + (want ? dt : -dt) / 0.45, 0, 1); pane.set(smooth(cover)); pane.x.visible = seeGlass; const g = seeGlass && cover < 1; glass.visible = g;
            const you = g && through(P, P.x, P.z, 34);   // the mirror shows you and an empty stage behind you: you stepped down to look, and there is never a second one of you in it
            dish.x[0].visible = g && through(P, O[0], O[2], 60); dr.x.visible = g && through(P, 0, W.N, 60);
            here = calm || still || jump ? (blocks(P, at) ? 0.001 : 1) : clamp(here + (blocks(P, at) ? -dt : dt) / 0.3, 0.001, 1); const show = see && here > 0.01;
            hero.show(show && !trying); star.show(show && trying); soft.x.visible = show; things.x[0].visible = see; bits.visible = show && !!aura; self.show(you); mySet.x[0].visible = you && mySet.b.on; bits3.visible = you && !!aura; soft2.x.visible = you;
            if (home !== !!at.here) { home = !!at.here; pop.at = t; }   // their pet is never in two places: out in the hall it is with them (js/hallCrew.js), and it hops up beside the stage as they come in
            const key = still && [home, trying, on.look, on.hd, on.hn, on.pet, on.au, yaw.at, Math.round(d)].join(); if ((see || dish.x[0].visible) && (!still || pose.key !== key)) { body(dt, t, P); pose.key = key; } if (you) me(dt, t, P, far); else { step += far / 82; stride = far > 0.5 ? 1 : 0; } drift(dt, P);
        },
        /** The lights go down while they try things on: the glass goes with them. */
        dim(k) { pane.x.material.color.setScalar(1 - 0.55 * k); },
        info: () => ({ look: on.look, pet: home && things.x[0].visible ? on.pet : "", trying, turned: Math.round(yaw.at), stars: live.filter((q) => q.on).length, cover: +cover.toFixed(2), shows: [pane.x, who().x, self.x].map((q) => +q.visible).join("") }),
        end() { mine.splice(0).reverse().forEach((f) => { try { f(); } catch { /* already gone */ } }); },
    };
}
