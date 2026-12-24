/* The 3D solids panel (Math tools, "sol"). One solid, three things to do with it (made over Dec 22):
     Slice    slide a cut through it, lift the top off, name the cross section (7.G.3)
     Unfold   open it flat into its net, then add up the surface area a step at a time (7.G.6)
     Fill     layers 1 unit tall (V = Bh), or pour a pyramid, cone or sphere into the prism or cylinder it fits (8.G.9)
   Drag it to turn it. The sizes can be set to match the problem on the page (Unfold and Fill).
   Every answer stays hidden until it is asked for, so the class says it first; a student's copy asks for it (js/guessCore.js).
   The model is js/solidCore.js and the drawing js/solidDraw.js: three.js (the one copy the whole site shares, loaded only when
   this panel opens), or a plain canvas on a screen with no 3D graphics. The state is S.tools.mt.sol. A move plays on every
   screen; a drag shows on this one and is saved once, when the finger lifts. */
import * as C from "./solidCore.js?v=2";
import { camera, colorsOf, makeGl, makeFlat } from "./solidDraw.js?v=1";

let threeP = null;
const loadThree = () => threeP || (threeP = import("./vendor/three.min.js?v=3"));
const ic = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>";
const ICON = {
    cube: ic('<path d="M12 3l8 4.2v9.6L12 21l-8-4.2V7.2z"/><path d="M4 7.2l8 4.3 8-4.3M12 11.5V21"/>'),
    box: ic('<path d="M2.5 9.5h14v9h-14zM2.5 9.5l5-4.5h14l-5 4.5M21.5 5v9l-5 4.5"/>'),
    tri: ic('<path d="M3 19L8 6l5 13zM8 6l8.5-2L21 16l-8 3"/>'),
    pyr: ic('<path d="M12 3L2.5 17 12 21l9.5-4zM12 3v18"/>'),
    cyl: ic('<ellipse cx="12" cy="5.8" rx="7" ry="2.8"/><path d="M5 5.8v12.4c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V5.8"/>'),
    cone: ic('<path d="M12 3L5 18M12 3l7 15"/><ellipse cx="12" cy="18" rx="7" ry="2.8"/>'),
    sph: ic('<circle cx="12" cy="12" r="9"/><path d="M3 12c0 1.7 4 3 9 3s9-1.3 9-3" /><path d="M3 12c0-1.7 4-3 9-3s9 1.3 9 3" stroke-dasharray="2 2.6"/>'),
    cut: ic('<path d="M12 3l7 3.7v10.6L12 21l-7-3.7V6.7z"/><path d="M2 14.5l20-5"/>'),
    net: ic('<path d="M8.5 3h5v18h-5zM2.5 9h17v6h-17zM13.5 9v6"/>'),
    fill: ic('<path d="M5 4v14.5c0 1 .8 1.5 1.5 1.5h11c.7 0 1.5-.5 1.5-1.5V4"/><path d="M5 11h14M5 15.5h14"/>'),
    back: ic('<path d="M4 5v5h5"/><path d="M4.6 10A8 8 0 1 1 4 13.5"/>'),
};
const NUMS = ["t", "f", "n", "lift", "yaw", "pitch"];
/** Can this screen draw real 3D at a good speed? localStorage "anchor-3d": "off" never, "force" always (previews). */
function can3d() {
    let m = ""; try { m = localStorage.getItem("anchor-3d") || ""; } catch { /* private window */ }
    if (m === "off") return false; if (m === "force") return true;
    try { const g = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }); if (!g) return false; const x = g.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); return true; } catch { return false; }
}

/** ctx: { shell, h, btn, st, save, s, txt, clear, drag, stepper } from js/manipPanels.js */
export function makeSol(k, ctx) {
    const { h, btn, s, txt, clear } = ctx;
    const st = () => ctx.st(k), save = ctx.save, p = ctx.shell(k);
    const q = h("div", "mt-eq sl-q"), stage = h("div", "sl-stage"), over = s("svg", { class: "sl-over", "aria-hidden": "true" }), tip = h("span", "sl-tip", "Drag to turn");
    let cv = null, pen = null, gaveUp = false;
    const act = (fn) => () => { if (fn(st())) { p.say(""); save(); } };
    const bTurn = btn(ICON.back, "sl-turn", act(C.solReset), "Turn it back to the start");
    stage.append(over, tip, bTurn);
    /* under the picture: the slice drawn flat, or the steps */
    const strip = h("div", "sl-strip"), fsvg = s("svg", { viewBox: "0 0 120 80", class: "mt-svg sl-fsvg", role: "img" }), nameP = h("p", "sl-name"), fact = h("p", "sl-fact"), words = h("div", "sl-words"), list = h("ol", "sl-steps");
    words.append(nameP, fact); strip.append(fsvg, words, list);

    /* ---- the side ---- */
    const tabs = h("div", "sl-tabs"), tabB = {}; tabs.setAttribute("role", "group"); tabs.setAttribute("aria-label", "What to do with the solid");
    C.SL_VIEW_KEYS.forEach((v) => { tabB[v] = btn(ICON[v] + "<span>" + C.SL_VIEWS[v] + "</span>", "sl-tab", act((S) => C.solView(S, v)), { cut: "Slice it", net: "Unfold it into a net", fill: "Fill it to find the volume" }[v]); tabs.appendChild(tabB[v]); });
    const shapes = h("div", "sl-shapes"), shB = {};
    C.SL_KEYS.forEach((sh) => { const nm = C.SL_SHAPES[sh].name; shB[sh] = btn(ICON[sh], "sl-shape", act((S) => C.solShape(S, sh)), nm); shapes.appendChild(shB[sh]); });
    const size = h("p", "sl-size");
    const cuts = h("div", "sl-cuts"), cutB = {};
    C.SL_CUT_KEYS.forEach((c) => { const nm = C.SL_CUTS[c]; cutB[c] = btn(nm, "mt-chip", act((S) => C.solCut(S, c)), "Cut " + nm.toLowerCase()); cuts.appendChild(cutB[c]); });
    const slide = h("label", "sl-slide"), slideT = h("span", "mt-sl"), range = document.createElement("input");
    range.type = "range"; range.min = "0"; range.step = "1"; range.className = "sl-range"; slide.append(slideT, range);
    range.addEventListener("pointerdown", (e) => { e.stopPropagation(); p.busy = true; });
    range.addEventListener("input", () => { const S = st(), x = +range.value; if (S.v === "cut") { S.t = x; S.name = false; } else if (S.v === "net") { S.f = x; Object.assign(S, C.solTurn(S)); } else S.n = x; draw(S, S.v !== "fill"); });
    range.addEventListener("change", () => { p.busy = false; p.say(""); save(); });
    const bGo = btn("", "sl-go", act((S) => {
        if (S.v === "net") { S.f = S.f >= 50 ? 0 : 100; Object.assign(S, C.solTurn(S)); return true; }
        S.n = S.n >= C.solMax(S) ? 0 : S.n + 1; return true;
    }));
    const bLift = btn("Lift the top off", "mt-chip", act((S) => { S.lift = !S.lift; return true; }), "Lift the top piece off to see the slice");
    const bName = btn("Name the slice", "mt-chip mt-ans", act((S) => { S.name = !S.name; return true; }), "Show the slice's name");
    const bNext = btn("Next step", "", act((S) => { const n = C.solSteps(S).length; if (S.s >= n) return false; S.s++; return true; }), "Show the next step");
    const bAll = btn("Show the answer", "mt-ans", act((S) => { S.s = C.solSteps(S).length; return true; }), "Show every step and the answer");
    const bHide = btn("Hide the steps", "mt-ans", act((S) => { S.s = 0; return true; }), "Hide the steps and the answer again");
    const doing = h("div", "mt-row sl-do"), rows = h("div", "sl-sizes"), sizeB = [0, 1, 2].map((i) => { const w = ctx.stepper("Size", () => st().z[i], (v) => { const S = st(); if (C.solSize(S, i, v - S.z[i])) { p.say(""); save(); } }, 1, 16); rows.appendChild(w); return w; });
    const bNew = btn("New sizes", "", act((S) => C.solNew(S)), "New sizes for this shape, answers hidden");
    rows.appendChild(bNew);
    doing.append(bGo, bLift, bName, bNext, bAll, bHide);
    p.main.append(q, stage, strip);
    p.side.append(tabs, shapes, size, cuts, slide, doing, rows, p.note);

    /* ---- the picture ---- */
    let D = null, view = null, same = "", anim = 0, sc = null, scKey = "", cols = null, soon = 0, turnedYet = false, was = [0, 0];
    const calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
    function canvas() {
        const c = document.createElement("canvas"); c.className = "sl-cv"; c.setAttribute("role", "img"); c.tabIndex = 0;
        if (cv) cv.replaceWith(c); else stage.prepend(c); cv = c;
        let from = null;
        ctx.drag(p, c, {
            down: (e) => { cancelAnimationFrame(anim); anim = 0; const S = st(); if (D) { S.yaw = Math.round(D.yaw); S.pitch = Math.round(D.pitch); D = now(S); } from = { x: e.clientX, y: e.clientY, yaw: S.yaw, pitch: S.pitch }; },
            move: (e) => { turnedYet = true; const S = st(); turn(S, from.yaw + (e.clientX - from.x) * 0.45, from.pitch + (e.clientY - from.y) * 0.35); },
            up: () => { const S = st(); S.yaw = ((S.yaw % 360) + 540) % 360 - 180; if (S.yaw !== from.yaw || S.pitch !== from.pitch) save(); },
        });
        c.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); turnedYet = true; const S = st(); turn(S, S.yaw + d[0], S.pitch + d[1]); clearTimeout(soon); soon = setTimeout(save, 500); });
    }
    const turn = (S, yaw, pitch) => { S.yaw = Math.round(yaw); S.pitch = Math.max(-90, Math.min(90, Math.round(pitch))); D = now(S); paint(); };
    const plain = () => { if (pen) pen.stop(); canvas(); pen = makeFlat(cv); stage.dataset.pen = "flat"; label(); paint(); };
    canvas();
    if (!can3d()) plain();
    else loadThree().then((T) => { try { pen = makeGl(T, cv, plain); stage.dataset.pen = "3d"; paint(); } catch (e) { console.warn("3D solids: drawing without 3D graphics.", e); plain(); } }).catch(plain);
    new ResizeObserver(() => paint()).observe(stage);

    const now = (S) => { const o = {}; NUMS.forEach((n) => { o[n] = +S[n]; }); return o; };
    function paint() {
        if (!pen || !view || !D) return;
        const w = stage.clientWidth || was[0], ht = stage.clientHeight || was[1]; if (w < 40 || ht < 40) return; was = [w, ht];   // the board syncs a panel while it is off the page, so the last size stands in
        const key = [view.v, view.sh, view.z, view.cut, view.s, D.t, D.f, D.n, D.lift].join("|");
        if (key !== scKey || !sc) { sc = C.solScene(Object.assign({}, view, { t: D.t, f: D.f, n: D.n, lift: D.lift })); scKey = key; }
        cols = colorsOf(stage);
        const cm = camera(sc, D.yaw, D.pitch, w, ht);
        pen.draw(sc, cm, cols, D.yaw, D.pitch); sizes(cm, w, ht);
    }
    /** The size labels, as real text over the picture: just outside their edge, always upright. */
    function sizes(cm, w, ht) {
        over.setAttribute("viewBox", "0 0 " + w + " " + ht); clear(over);
        const fs = Math.max(11, Math.min(ht * 0.058, w * 0.045)), boxOf = (i) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; sc.objs[i].polys.forEach((P) => P.p.forEach((v) => { const r = cm.put(i, v); a = Math.min(a, r[0]); b = Math.max(b, r[0]); c = Math.min(c, r[1]); d = Math.max(d, r[1]); })); return [a, b, c, d]; };
        sc.objs.forEach((ob, i) => {
            let box = null;
            ob.labels.forEach((l) => {
                if (l.o < 0.05) return; let x, y, an = "middle";
                if (l.k === "left" || l.k === "above" || l.k === "below") { box = box || boxOf(i); x = (box[0] + box[1]) / 2; y = l.k === "above" ? box[2] - fs * 0.9 : l.k === "below" ? box[3] + fs * 0.95 : (box[2] + box[3]) / 2; if (l.k === "left") { x = box[0] - fs * 0.5; an = "end"; } }
                else {
                    const a = cm.put(i, l.p); x = a[0]; y = a[1];
                    if (l.k !== "area") { const b = cm.put(i, l.from), dx = a[0] - b[0], dy = a[1] - b[1], L = Math.hypot(dx, dy) || 1; x += (dx / L) * fs * 1.0; y += (dy / L) * fs * 0.95; }
                }
                const wide = l.t.length * fs * 0.3; x = an === "end" ? Math.max(wide * 2 + 3, x) : Math.min(w - wide - 3, Math.max(wide + 3, x)); y = Math.min(ht - fs * 0.6, Math.max(fs * 0.7, y));
                if (l.k === "area") { const hh = fs * 1.55, ww = Math.max(hh, l.t.length * fs * 0.68 + fs * 0.8); s("rect", { x: (x - ww / 2).toFixed(1), y: (y - hh / 2).toFixed(1), width: ww.toFixed(1), height: hh.toFixed(1), rx: (hh / 2).toFixed(1), class: "sl-pill", opacity: Math.min(1, l.o).toFixed(2) }, over); }   // an area sits in a pill, a length doesn't
                txt(over, x.toFixed(1), y.toFixed(1), l.t, "sl-l " + (l.k === "area" || l.k === "ask" ? l.k : "dim"), { "text-anchor": an, "dominant-baseline": "central", "font-size": (l.k === "area" ? fs * 1.12 : fs).toFixed(1), opacity: Math.min(1, l.o).toFixed(2) });
            });
        });
    }
    /** Move from what's on the screen to the state, on every screen that shows it. */
    function go(V, at) {
        const to = now(V); let dy = to.yaw - D.yaw; dy = ((dy % 360) + 540) % 360 - 180;
        if (at || calm()) { D = to; paint(); return; }
        const from = Object.assign({}, D), far = Math.max(Math.abs(to.f - from.f) / 100, Math.abs(to.n - from.n) * 0.45, Math.abs(to.lift - from.lift) * 0.3, Math.min(0.3, Math.abs(dy) / 90), Math.abs(to.pitch - from.pitch) / 200, Math.abs(to.t - from.t) / 200);
        if (far < 0.004) { D = to; paint(); return; }
        const ms = Math.min(1900, 260 + 1500 * far), t0 = performance.now(); let n = 0, t2 = 0;
        const step = (t) => {
            const f = Math.min(1, Math.max(0, (t - t0) / ms)), e = f * f * (3 - 2 * f); NUMS.forEach((x) => { D[x] = x === "yaw" ? from.yaw + dy * e : from[x] + (to[x] - from[x]) * e; }); if (f >= 1) D = to;
            paint(); anim = f < 1 ? requestAnimationFrame(step) : 0;
            if (++n === 2) t2 = t; else if (n > 5 && pen && pen.gl && !gaveUp && (t - t2) / (n - 2) > 120 && !forced()) { gaveUp = true; console.warn("3D solids: this screen is slow in 3D, so it draws without it."); plain(); }   // the first two set the graphics up
        };
        cancelAnimationFrame(anim); anim = requestAnimationFrame(step);
    }
    const forced = () => { try { return localStorage.getItem("anchor-3d") === "force"; } catch { return false; } };
    function label() { if (view && cv) cv.setAttribute("aria-label", C.SL_SHAPES[view.sh].name + (view.v === "cut" ? " sliced " + C.slCutName(view.sh, view.cut).toLowerCase() : view.v === "net" ? (view.f > 50 ? ", unfolded flat" : "") : ". " + C.solFilled(view)) + ". " + C.solSizes(view) + ". Arrow keys turn it."); }

    function draw(V, local) {
        const id = [V.v, V.sh, V.z, V.cut].join("|"), first = !D || id !== same; same = id; view = V; if (!D) D = now(V);
        go(V, first || local);
        label();
        const cut = V.v === "cut", net = V.v === "net", fill = V.v === "fill", shp = C.SL_SHAPES[V.sh], max = C.solMax(V);
        q.textContent = C.solQ(V); tip.classList.toggle("off", turnedYet || (net && V.f > 60));
        Object.entries(tabB).forEach(([v, b]) => b.setAttribute("aria-pressed", String(v === V.v)));
        Object.entries(shB).forEach(([v, b]) => b.setAttribute("aria-pressed", String(v === V.sh)));
        clear(size); size.append(h("b", null, shp.name), h("span", null, C.solSizes(V)));
        /* the slider: the slice, the fold, or how full */
        slideT.textContent = cut ? "Move the slice" : net ? (V.sh === "sph" ? "Whole to flat" : "Folded to flat") : max === 1 ? "Pour" : V.sh === "pyr" || V.sh === "cone" ? "Pours" : "Layers";
        range.setAttribute("aria-label", cut ? "Where the slice is" : net ? "How far it is unfolded" : "How full it is"); range.max = String(fill ? max : 100); slide.hidden = fill && max === 1;
        if (document.activeElement !== range || !p.busy) range.value = String(cut ? V.t : net ? V.f : V.n);
        cuts.hidden = bLift.hidden = bName.hidden = !cut; rows.hidden = bGo.hidden = cut; if (cut) bNext.hidden = bAll.hidden = bHide.hidden = true;
        fsvg.style.display = cut ? "" : "none"; words.hidden = !cut && !(fill && !V.s) && !(net && !V.s);
        if (cut) slice(V);
        else {
            const all = C.solSteps(V), n = all.length, done = V.s >= n, full = net ? V.f >= 50 : V.n >= max;
            bGo.textContent = net ? (full ? (V.sh === "sph" ? "Wrap it back up" : "Fold it back up") : V.sh === "sph" ? "Peel it flat" : "Unfold it") : full ? "Empty it" : max === 1 ? "Pour it in" : V.sh === "pyr" || V.sh === "cone" ? "Pour one in" : "Add a layer";
            bGo.setAttribute("aria-label", bGo.textContent); bGo.title = bGo.textContent;
            bGo.classList.toggle("mt-go", !full); bNext.classList.toggle("mt-go", full);   // one amber button: move it first, then work the steps
            bNext.hidden = bAll.hidden = done; bHide.hidden = !done; bNext.classList.toggle("mt-ans", V.s >= n - 1);
            nameP.textContent = net ? (V.sh === "sph" ? "How many circles would the peel cover?" : full ? "Find the area of every face, then add." : "Which faces are the same size?") : C.solFilled(V); nameP.classList.remove("ok"); fact.hidden = true;
            clear(list); all.slice(0, V.s).forEach((x, i) => { const li = h("li", i === n - 1 ? "ok" : i === V.s - 1 ? "on" : "", x.t); if (x.more) li.appendChild(h("small", null, x.more)); list.appendChild(li); });
        }
        list.hidden = cut || !V.s;
        sizeB.forEach((w, i) => { const z = shp.z[i]; w.hidden = !z; if (z) { w.firstChild.textContent = z[1]; w.refresh(); const [lo, hi] = [z[2], z[3]]; const [a, , b] = [w.children[1], 0, w.children[3]]; a.disabled = V.z[i] <= lo; b.disabled = V.z[i] >= hi; a.setAttribute("aria-label", "Less " + z[1].toLowerCase()); b.setAttribute("aria-label", "More " + z[1].toLowerCase()); a.title = "Less " + z[1].toLowerCase(); b.title = "More " + z[1].toLowerCase(); } });
    }
    function slice(V) {
        const info = C.solInfo(V), name = info.name, pts = info.sec.pts, on = !!(V.name && name);
        clear(fsvg);
        if (pts.length >= 3) {
            let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; pts.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
            const R = C.solSolid(V).reach, kk = Math.min(56 / R, 36 / R), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
            s("path", { d: pts.map(([x, y], i) => (i ? "L" : "M") + (60 + (x - cx) * kk).toFixed(1) + " " + (40 - (y - cy) * kk).toFixed(1)).join(" ") + " Z", class: "sl-cut" }, fsvg);
        }
        fsvg.setAttribute("aria-label", on ? "The slice: " + C.aName(name) : "The slice, drawn flat");
        nameP.textContent = on ? C.capName(name) : "What shape is it?"; nameP.classList.toggle("ok", on);
        const f = on ? C.solFact(V, name) : ""; fact.textContent = f; fact.hidden = !f;
        const can = C.slCuts(V.sh);
        Object.entries(cutB).forEach(([c, b]) => { const nm = C.slCutName(V.sh, c); if (b.textContent !== nm) { b.textContent = nm; b.setAttribute("aria-label", "Cut " + nm.toLowerCase()); b.title = "Cut " + nm.toLowerCase(); } b.hidden = !can.includes(c); b.setAttribute("aria-pressed", String(c === V.cut)); });
        bLift.setAttribute("aria-pressed", String(V.lift)); bName.setAttribute("aria-pressed", String(V.name));
    }
    p.sync = () => draw(st());
    return p;
}
