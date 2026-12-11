/* The 3D solids panel (Math tools, "sol"), for slicing solids (7.G.3) and seeing them whole (8.G.9).
   A cube, rectangular prism, triangular prism, square pyramid, cylinder, cone or sphere, drawn in 3D with three.js
   (js/vendor/three.min.js, MIT, loaded only when this panel opens). Drag it to turn it. Pick a cut (parallel to the base,
   perpendicular, slanted or across a corner) and slide it through the solid; the slice shows in the solid and flat
   beside it, and "Lift the top off" pulls the two pieces apart. The slice's name stays hidden until "Name the slice", so
   the class says it first; a student's copy asks for it (js/guessCore.js).
   The model is js/solidCore.js; the state is S.tools.mt.sol. Turning saves once the finger lifts, like every drag. */
import * as C from "./solidCore.js?v=1";

const DEG = Math.PI / 180;
const FW = 240, FH = 150;   // the flat slice's drawing
let threeP = null;
const loadThree = () => threeP || (threeP = import("./vendor/three.min.js"));

/** ctx: { shell, h, btn, st, save, s, txt, clear, drag } from js/manipPanels.js */
export function makeSol(k, ctx) {
    const { h, btn, s, txt, clear } = ctx;
    const st = () => ctx.st(k), save = ctx.save;
    const p = ctx.shell(k);
    const q = h("div", "mt-eq sl-q");
    const stage = h("div", "sl-stage"), cv = document.createElement("canvas"), msg = h("p", "sl-msg"), tip = h("span", "sl-tip", "Drag to turn");
    cv.className = "sl-cv"; cv.setAttribute("role", "img");
    stage.append(cv, msg, tip);
    const flat = h("div", "sl-flat"), fsvg = s("svg", { viewBox: "0 0 " + FW + " " + FH, class: "mt-svg sl-fsvg", role: "img" });
    const nameP = h("p", "sl-name"), fact = h("p", "sl-fact");
    flat.append(fsvg, nameP);

    /* ---- the side ---- */
    const act = (fn) => () => { if (fn(st())) { p.say(""); save(); } };
    const shapes = h("div", "mt-row sl-shapes"), shB = {};
    C.SL_KEYS.forEach((sh) => { const nm = C.SL_SHAPES[sh].name; shB[sh] = btn(nm, "mt-chip", act((S) => C.solShape(S, sh)), nm); shapes.appendChild(shB[sh]); });
    const cuts = h("div", "mt-row sl-cuts"), cutB = {};
    C.SL_CUT_KEYS.forEach((c) => { const nm = C.SL_CUTS[c]; cutB[c] = btn(nm, "mt-chip", act((S) => C.solCut(S, c)), "Cut " + nm.toLowerCase()); cuts.appendChild(cutB[c]); });
    const slide = h("label", "sl-slide"), range = document.createElement("input");
    range.type = "range"; range.min = "0"; range.max = "100"; range.step = "1"; range.className = "sl-range"; range.setAttribute("aria-label", "Where the slice is");
    slide.append(h("span", "mt-sl", "Move the slice"), range);
    range.addEventListener("pointerdown", (e) => { e.stopPropagation(); p.busy = true; });
    range.addEventListener("input", () => { const S = st(); S.t = +range.value; S.name = false; draw(S, true); });
    range.addEventListener("change", () => { p.busy = false; p.say(""); save(); });
    const opts = h("div", "mt-row");
    const bLift = btn("Lift the top off", "mt-chip", act((S) => { S.lift = !S.lift; return true; }), "Lift the top piece off to see the slice");
    const bName = btn("Name the slice", "mt-chip mt-ans", act((S) => { S.name = !S.name; return true; }), "Show the slice's name");
    const bVol = btn("Volume", "mt-chip", act((S) => { S.vol = !S.vol; return true; }), "Show the volume");
    opts.append(bLift, bName, bVol);
    const size = h("p", "sl-size"), vol = h("p", "sl-vol");
    const tools = h("div", "mt-row");
    tools.append(btn("Reset the turn", "", act((S) => { const D = C.solDefault(); if (S.yaw === D.yaw && S.pitch === D.pitch) return false; S.yaw = D.yaw; S.pitch = D.pitch; return true; }), "Turn it back to the start"));
    p.main.append(q, stage, flat, fact);
    p.side.append(shapes, cuts, slide, opts, size, vol, tools, p.note);

    /* ---- the 3D view ---- */
    let G = null, failed = false, liftNow = 0, anim = 0, view = null;
    loadThree().then((T) => {
        try { G = build3d(T, cv); } catch (e) { failed = true; }
        if (!G) failed = true;
        draw(view || st());
    }).catch(() => { failed = true; draw(view || st()); });
    new ResizeObserver(() => { if (G) { G.size(); paint(); } }).observe(stage);

    /* turning: on this screen while the finger is down, saved when it lifts */
    let from = null;
    ctx.drag(p, cv, {
        down: (e) => { if (!G) return false; from = { x: e.clientX, y: e.clientY, yaw: st().yaw, pitch: st().pitch }; tip.classList.add("off"); },
        move: (e) => { const S = st(); S.yaw = Math.round(from.yaw + (e.clientX - from.x) * 0.45); S.pitch = Math.max(-80, Math.min(80, Math.round(from.pitch + (e.clientY - from.y) * 0.35))); paint(); },
        up: () => { const S = st(); S.yaw = ((S.yaw % 360) + 540) % 360 - 180; save(); },
    });

    function paint() {
        const V = view; if (!G || !V) return;
        G.show(V, liftNow);
    }
    function draw(V, local) {
        view = V;
        const info = C.solInfo(V), name = info.name, sh = C.SL_SHAPES[V.sh];
        /* the 3D view, lifting the top piece smoothly */
        if (G) {
            const goal = V.lift ? 1 : 0;
            cancelAnimationFrame(anim);
            if (local || Math.abs(goal - liftNow) < 0.01) { liftNow = goal; paint(); }
            else { const a = liftNow, t0 = performance.now(); const step = (t) => { const f = Math.min(1, (t - t0) / 320); liftNow = a + (goal - a) * (1 - Math.pow(1 - f, 3)); paint(); if (f < 1) anim = requestAnimationFrame(step); }; anim = requestAnimationFrame(step); }
        }
        msg.hidden = !failed; msg.textContent = failed ? "This screen can't draw 3D, so the slice is shown flat below." : "";
        cv.hidden = failed; tip.hidden = failed;
        cv.setAttribute("aria-label", sh.name + " sliced " + C.slCutName(V.sh, V.cut).toLowerCase());
        /* the slice, flat */
        clear(fsvg);
        const pts = info.sec.pts;
        if (pts.length >= 3) {
            let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
            pts.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
            const R = solidReach(V.sh), kk = Math.min((FW - 24) / (2 * R), (FH - 20) / (2 * R)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
            const d = pts.map(([x, y], i) => (i ? "L" : "M") + (FW / 2 + (x - cx) * kk).toFixed(1) + " " + (FH / 2 - (y - cy) * kk).toFixed(1)).join(" ") + " Z";
            s("path", { d, class: "sl-cut" }, fsvg);
        }
        const g = s("g", null, fsvg);
        if (!pts.length) txt(g, FW / 2, FH / 2, "Move the slice into the solid", "sl-none", { "text-anchor": "middle" });
        fsvg.setAttribute("aria-label", V.name && name ? "The slice: " + C.aName(name) : "The slice, drawn flat");
        const shown = V.name;
        nameP.textContent = shown && name ? C.capName(name) : "What shape is it?";
        nameP.classList.toggle("ok", !!(shown && name));
        q.textContent = "Slice the " + sh.name.toLowerCase() + " " + C.slCutName(V.sh, V.cut).toLowerCase() + ". What shape is the slice?";
        const f = V.name && name ? C.solFact(V, name) : "";
        fact.textContent = f; fact.hidden = !f;
        /* the side */
        Object.entries(shB).forEach(([k2, b]) => b.setAttribute("aria-pressed", String(k2 === V.sh)));
        const can = C.slCuts(V.sh);
        Object.entries(cutB).forEach(([c, b]) => { const nm = C.slCutName(V.sh, c); if (b.textContent !== nm) { b.textContent = nm; b.setAttribute("aria-label", "Cut " + nm.toLowerCase()); b.title = "Cut " + nm.toLowerCase(); } b.hidden = !can.includes(c); b.setAttribute("aria-pressed", String(c === V.cut)); });
        if (document.activeElement !== range || !p.busy) range.value = String(V.t);
        bLift.setAttribute("aria-pressed", String(V.lift)); bName.setAttribute("aria-pressed", String(V.name)); bVol.setAttribute("aria-pressed", String(V.vol));
        size.textContent = C.solSizes(V.sh);
        const v = C.solVolume(V.sh);
        vol.innerHTML = ""; vol.hidden = !V.vol;
        if (V.vol) { vol.append(h("span", "sl-vf", v.f), h("span", null, " = " + v.w + " = "), h("b", null, v.v + " units³")); }
    }
    p.sync = () => draw(st());
    return p;
}

/** How far the solid reaches from its centre (for fitting the camera and the flat slice). */
function solidReach(sh) {
    const M = C.solMesh(sh); let r = 0;
    for (let i = 0; i < M.pos.length; i += 3) r = Math.max(r, Math.hypot(M.pos[i], M.pos[i + 1], M.pos[i + 2]));
    return r;
}

/** The three.js scene: one solid as two pieces (below and above the cut), the slice on each, and the knife's plane. */
function build3d(T, cv) {
    const gl = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
    gl.localClippingEnabled = true;
    gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    gl.outputColorSpace = T.SRGBColorSpace;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 4 / 3, 0.5, 200);
    scene.add(new T.HemisphereLight(0xffffff, 0x445066, 1.6));
    const sun = new T.DirectionalLight(0xffffff, 1.7); sun.position.set(4, 9, 7); scene.add(sun);
    const rim = new T.DirectionalLight(0xffffff, 0.5); rim.position.set(-6, -2, -5); scene.add(rim);
    const root = new T.Group(); root.rotation.order = "XYZ"; scene.add(root);
    const lowClip = new T.Plane(), highClip = new T.Plane(), cache = {};
    const colors = () => {
        const cs = getComputedStyle(cv), rgb = (v, d) => { const m = String(cs.getPropertyValue(v) || "").match(/[\d.]+/g); return m && m.length >= 3 ? new T.Color(+m[0] / 255, +m[1] / 255, +m[2] / 255) : new T.Color(d); };
        return { acc: rgb("--mt-acc", 0x3f7fe0), amber: rgb("--mt-amber", 0xf2b33d), ink: rgb("color", 0xf4f8ff) };
    };
    function pieces(sh) {
        if (cache[sh]) return cache[sh];
        const M = C.solMesh(sh), geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.Float32BufferAttribute(M.pos, 3)); geo.setIndex(M.idx); geo.computeVertexNormals();
        const edges = new T.EdgesGeometry(geo, 25);
        const mk = (clip, top) => {
            const mat = new T.MeshStandardMaterial({ roughness: 0.55, metalness: 0.05, side: T.DoubleSide, clippingPlanes: [clip], transparent: top, opacity: top ? 0.5 : 1, depthWrite: !top, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
            const m = new T.Mesh(geo, mat), e = new T.LineSegments(edges, new T.LineBasicMaterial({ clippingPlanes: [clip], transparent: true, opacity: top ? 0.45 : 0.85 }));
            const g = new T.Group(); g.add(m, e); g.userData = { mat, line: e.material }; return g;
        };
        const low = mk(lowClip, false), high = mk(highClip, true);
        const capGeo = new T.BufferGeometry(), capLow = new T.Mesh(capGeo, new T.MeshBasicMaterial({ side: T.DoubleSide })), capHigh = new T.Mesh(capGeo, new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, opacity: 0.55 }));
        const ringGeo = new T.BufferGeometry(), ringLow = new T.LineSegments(ringGeo, new T.LineBasicMaterial()), knifeGeo = new T.BufferGeometry();
        const knife = new T.Mesh(knifeGeo, new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, opacity: 0.16, depthWrite: false }));
        const all = new T.Group(); all.add(low, high, capLow, capHigh, ringLow, knife);
        return (cache[sh] = { all, low, high, capLow, capHigh, capGeo, ringGeo, ringLow, knife, knifeGeo, reach: solidReach(sh), key: "" });
    }
    let shown = null, W = 0, H = 0;
    function size() {
        const r = cv.parentElement.getBoundingClientRect(); W = Math.max(40, Math.round(r.width)); H = Math.max(40, Math.round(r.height));
        gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    }
    size();
    function show(V, lift) {
        const P = pieces(V.sh);
        if (shown !== P) { if (shown) root.remove(shown.all); root.add(P.all); shown = P; }
        const col = colors();
        P.low.userData.mat.color.copy(col.acc); P.high.userData.mat.color.copy(col.acc);
        P.low.userData.line.color.copy(col.ink); P.high.userData.line.color.copy(col.ink);
        P.capLow.material.color.copy(col.amber); P.capHigh.material.color.copy(col.amber); P.ringLow.material.color.copy(col.amber); P.knife.material.color.copy(col.amber);
        const sec = C.solSection(V), Pl = sec.P, n = new T.Vector3(...Pl.n), L = lift * P.reach * 0.55;
        /* the slice's faces and outline, made again only when the cut moves */
        const key = V.cut + "|" + V.t;
        if (P.key !== key) {
            P.key = key;
            const p3 = sec.p3, pos = [], line = [];
            if (p3.length >= 3) {
                const c = p3.reduce((a, q) => [a[0] + q[0] / p3.length, a[1] + q[1] / p3.length, a[2] + q[2] / p3.length], [0, 0, 0]);
                p3.forEach((q, i) => { const r = p3[(i + 1) % p3.length]; pos.push(...c, ...q, ...r); line.push(...q, ...r); });
            }
            P.capGeo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); P.capGeo.computeBoundingSphere();
            P.ringGeo.setAttribute("position", new T.Float32BufferAttribute(line, 3)); P.ringGeo.computeBoundingSphere();
            /* the knife: a square sheet in the plane, a little bigger than the solid */
            const R = P.reach * 1.25, o = Pl.n.map((x) => x * Pl.d), u = Pl.u, w = Pl.v, cn = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [0, 1, 2].map((j) => o[j] + (u[j] * a + w[j] * b) * R));
            P.knifeGeo.setAttribute("position", new T.Float32BufferAttribute([...cn[0], ...cn[1], ...cn[2], ...cn[0], ...cn[2], ...cn[3]], 3)); P.knifeGeo.computeBoundingSphere();
        }
        P.high.position.copy(n).multiplyScalar(L); P.capHigh.position.copy(P.high.position);
        P.capHigh.visible = lift > 0.02; P.knife.visible = lift < 0.02;
        /* turn it, then clip in world space (three.js clips with world planes) */
        root.rotation.set(V.pitch * DEG, V.yaw * DEG, 0);
        root.updateMatrixWorld(true);
        lowClip.set(n.clone().negate(), Pl.d).applyMatrix4(root.matrixWorld);
        highClip.set(n.clone(), -(Pl.d + L)).applyMatrix4(root.matrixWorld);
        /* the camera fits the solid, with room for the lifted piece */
        const R = P.reach * (1 + 0.32 * lift), dist = R / Math.sin((cam.fov * DEG) / 2) * (cam.aspect < 1 ? 1.25 / cam.aspect : 1.08);
        cam.position.set(0, R * 0.12 * lift, dist); cam.lookAt(0, R * 0.12 * lift, 0);
        gl.render(scene, cam);
    }
    return { size, show };
}
