/* ==========================================
   Anchor Board — Cloudstead's Blueprints on a student's Chromebook (loaded only for a Blueprint game). Dec 23 2026.
   js/steadPlay.js still does the walking, pointing, placing and saving; this is what a blueprint adds: the drawing on the grass, where
   blocks may go, reading what they built, the card with the problem, and Check my build. The problems and what counts as right are
   js/steadPrints.js; the points are js/steadCore.js.

   Nothing here tells a student they are getting closer. The card, the drawing and the blocks look the same for a right build and a
   wrong one until they press Check my build. The lines, corners and cuts a problem is about are drawn only once it is finished.
========================================== */
import * as BP from "./steadPrints.js?v=8";
import * as B from "./steadBlocks.js?v=2";

const { W, ID, BLOCKS, SOLID, at, inside, MID, GROUND } = B, X0 = MID - 6, Z0 = MID + 6, Y0 = GROUND + 1, SIDE = 17, U0 = X0 - 2, V0 = Z0 + 2, HARD = 1e6;
const SOIL = [ID.soil, ID.sandst], WAIT_S = 8;
const LAMPS = (() => { const l = []; for (let i = 0; i < 7; i++) l.push([5, 11 + i]); for (let i = 0; i < 7; i++) l.push([11 + i, 5]); return l; })();

/** host: the island in js/steadPlay.js: a (its blocks), lay(list, sound), show(fn: change a, then draw), burst, reset (lay out the next one), done, paint. */
export function drafting({ U, G, S, icon, host }) {
    const { el, btn } = U; let t = null, hold = null, sheet = null, ctx = null, tex = null, plane = null, lastR = "", waitT = 0, folded = false, view = null, T3 = null, shownFor = "", note = null;
    const cell = (u, v, h) => (t.type === "pts" ? [MID + u, Y0 + h, MID - v] : [X0 + u, Y0 + h, Z0 - v]), put = (u, v, h) => { const [x, y, z] = cell(u, v, h); return at(x, y, z); };
    const mySlots = () => t.slots.filter((s) => s.h == null), areaAt = (u, v) => t.areas.find((q) => u >= q.u && v >= q.v && u < q.u + q.w && v < q.v + q.d), uv = (x, z) => (t.type === "pts" ? [x - MID, MID - z] : [x - X0, Z0 - z]);

    /* ---------- the blueprint on the island ---------- */
    /** Lay out the problem on a fresh island: lanterns for what's built so far, what's given, and their blocks from before a reload. */
    function set(a) {
        t = hold ? hold.t : BP.task(S().ks[S().tk[0]], S().tk[1], S().tk[2]); const lit = Math.min(LAMPS.length * 2, S().bd); for (let i = 0; i < lit; i++) { const [x, z] = LAMPS[i % LAMPS.length], y = Y0 + Math.floor(i / LAMPS.length); if (a[at(x, GROUND, z)]) a[at(x, y, z)] = ID.lamp; }
        if (t.dig) { for (let x = X0 - 1; x <= X0 + 13; x++) for (let z = Z0 - 8; z <= Z0 - 1; z++) for (let y = Y0 + BP.LOW - 1; y < Y0; y++) a[at(x, y, z)] = y === GROUND ? ID.turf : SOIL[(y - GROUND + 20) % 2]; for (let x = X0; x < X0 + 13; x++) for (let z = Z0 - 6; z <= Z0 - 2; z++) for (let y = Y0 + BP.LOW; y < Y0; y++) a[at(x, y, z)] = 0; }
        if (t.type === "tow") for (const s of t.slots) if (s.h != null) for (let h = 0; h < s.h; h++) a[put(s.u, s.v, h)] = ID.blue;
        for (const [u, v, h, id] of t.given || []) a[put(u, v, h)] = id;
        const k = G.extra.bq; lastR = ""; if (!hold && k && k.tn === S().tn) { lastR = k.last || ""; if (Array.isArray(k.c)) fillIn(a, k.c); } card(); draw();
    }
    /** Put a whole build in place: heights, or [u, v, h, block]. */
    function fillIn(a, c) {
        if (t.type === "tow") mySlots().forEach((s, i) => { const n = c[i] || 0; for (let h = 0; h < n; h++) a[put(s.u, s.v, h)] = t.blocks[0]; for (let h = -1; h >= n; h--) a[put(s.u, s.v, h)] = 0; }); else for (const q of c) { const [u, v, h, id] = q; if (inside(...cell(u, v, h))) a[put(u, v, h)] = id; }
    }
    /** For the board (js/steadTeachStage.js): lay the problem out with nothing built. last: a build with a mistake in it, so the line it makes is drawn. done: the right one is going up, so the lines, corners and cuts the problem is about are drawn too. */
    function pose(a, { last = "", done = false } = {}) { G.extra.bq = last ? { tn: S().tn, last } : null; hold = done ? { t: BP.task(S().ks[S().tk[0]], S().tk[1], S().tk[2]), until: 0 } : null; set(a); if (done && t.cut) cut(a); }
    /** What they have built: heights for towers, else their blocks. */
    function mine(a = host.a) {
        if (t.type === "tow") return mySlots().map((s) => { let h = 0; while (h < BP.TOP && a[put(s.u, s.v, h)]) h++; if (!h && t.dig) while (h > BP.LOW && !a[put(s.u, s.v, h - 1)]) h--; return h || null; });
        const l = [], look = (u, v, h) => { const id = a[put(u, v, h)]; if (id && t.blocks.includes(id)) l.push([u, v, h, id]); }; if (t.type === "pts") { for (let u = -BP.HALF; u <= BP.HALF; u++) for (let v = -BP.HALF; v <= BP.HALF; v++) look(u, v, 0); (t.extra || []).forEach((q) => look(q.u, q.v, 0)); } else for (const q of t.areas) for (let u = q.u; u < q.u + q.w; u++) for (let v = q.v; v < q.v + q.d; v++) for (let h = 0; h < q.h; h++) look(u, v, h); return l;
    }
    const keep = () => { if (t && !hold) G.extra.bq = { tn: S().tn, c: mine(), last: lastR }; };

    /* ---------- where blocks may go ---------- */
    /** Their tower at a spot. near: its label and the grass right around it will do too, when no other tower is that close. */
    function slotAt(u, v, near) { const l = mySlots(), s = l.find((k) => k.u === u && k.v === v); if (s || !near || t.slots.some((k) => k.u === u && k.v === v)) return s; const gap = Math.min(...t.slots.slice(1).map((k, i) => k.u - t.slots[i].u)), r = gap > 2 ? 1 : 0; return l.find((k) => Math.abs(k.u - u) <= r && v <= k.v && v >= (t.dig ? 0 : k.v - 2)); }
    /** The place a click would change: { x, y, z, to: the block there after }. Null: nothing happens here. */
    function where(hit, dig, id) {
        if (!hit || hold) return null; const a = host.a, spots = [[hit.x, hit.y, hit.z], hit.p], res = (q, to) => ({ x: q[0], y: q[1], z: q[2], to });
        if (t.type === "tow") { for (const q of spots) { const s = slotAt(...uv(q[0], q[2]), q === hit.p); if (!s) continue; const { u, v } = s, h = mine()[mySlots().indexOf(s)] || 0; if (dig) return h > 0 ? res(cell(u, v, h - 1), 0) : t.dig && h > BP.LOW ? res(cell(u, v, h - 1), 0) : null; return h < 0 ? res(cell(u, v, h), h === -1 ? ID.turf : SOIL[(h + 20) % 2]) : h < BP.TOP ? res(cell(u, v, h), id) : null; } return null; }
        const own = inside(...spots[0]) && a[at(...spots[0])] && t.blocks.includes(a[at(...spots[0])]) && open(...spots[0]) ? a[at(...spots[0])] : 0; if (dig) return own ? res(spots[0], 0) : null;
        if (own && t.type === "pts") return t.one ? null : res(spots[0], 0); if (own && t.paint) return own === id ? null : res(spots[0], id); return open(...hit.p) && !a[at(...hit.p)] ? res(hit.p, id) : null;
    }
    /** Is this a place their blocks may be? */
    function open(x, y, z) { if (!inside(x, y, z)) return false; const [u, v] = uv(x, z), h = y - Y0; if (h < 0) return false; if (t.type === "pts") return h === 0 && ((Math.abs(u) <= BP.HALF && Math.abs(v) <= BP.HALF) || (t.extra || []).some((q) => q.u === u && q.v === v)); if (t.type !== "free") return false; const q = areaAt(u, v); return !!q && h < q.h; }
    /** One click. The list to change, for js/steadPlay.js to lay. */
    function click(hit, dig, id) { const q = where(hit, dig, id); if (!q) return null; const l = [[at(q.x, q.y, q.z), q.to]]; if (t.one && q.to) for (const [u, v, h] of mine()) l.push([put(u, v, h), 0]); return l; }
    /** The Fill tool's box: every place in it their blocks may be. */
    function box(b, id) { const l = [], a = host.a; for (let y = b[1]; y <= b[4]; y++) for (let z = b[2]; z <= b[5]; z++) for (let x = b[0]; x <= b[3]; x++) if (open(x, y, z)) { const o = a[at(x, y, z)]; if (id ? !o || (t.paint && o !== id && t.blocks.includes(o)) : t.blocks.includes(o)) l.push([[x, y, z], id]); } return l; }
    /** A few words about what they point at: how tall it is. Never whether it's right. */
    function tag(hit) {
        if (!hit || !t || hold) return ""; const tall = (n) => (n < 0 ? -n + " below 0" : n + (t.dig ? " above 0" : " tall"));
        if (t.type === "tow") for (const q of [[hit.x, hit.z], [hit.p[0], hit.p[2]]]) { const [u, v] = uv(...q), s = t.slots.find((k) => k.u === u && k.v === v); if (!s) continue; const h = s.h != null ? s.h : mine()[mySlots().indexOf(s)] || 0; return h ? tall(h) : ""; }
        if (t.read === "x" || t.read === "xx") { const [u, v] = uv(hit.x, hit.z); if (!areaAt(u, v)) return ""; let h = 0; while (h < 12 && host.a[put(u, v, h)]) h++; return h > 1 ? tall(h) : ""; } return "";
    }

    /* ---------- Check my build ---------- */
    function check() {
        if (hold || G.over || G.paused()) return; const r = BP.readBuild(t, mine()); if (r.no) { tell(r.no, "soft"); U.sfx("tap"); return; } if (r.r === lastR) { tell("That's the same build you just checked. Change something first.", "soft"); U.sfx("tap"); return; }
        const was = t, v = G.happen(["b", S().tn, r.r]); if (!v) return; if (U.answered) U.answered(v.q, v.ok, { std: was.std, lv: was.lv, first: v.first, r: r.r, t: was });
        if (!v.ok && !v.shown) { lastR = r.r; keep(); G.keep(); tell(v.say, "miss", "Not yet."); draw(); U.sfx("miss"); host.paint(); return; }
        hold = { t: was, ok: v.ok, gain: v.gain, until: v.ok ? 0 : Date.now() + WAIT_S * 1000 }; G.extra.bq = null; G.keep(); counted(); tell(was.how, v.ok ? "yes" : "miss", v.ok ? (v.first ? "Right!" : "You fixed it!") + (U.trial ? "" : !S().of ? " +" + v.gain : v.pts ? " +" + v.pts : " This one was extra practice.") : "Here's one that's right.");
        if (v.ok) { U.sfx(S().st >= 3 ? "streak" : "right"); shine(); } else { if (G.saveSoon) G.saveSoon();   /* missed twice: the teacher can see it now, not in a minute and a half */ U.sfx("miss"); host.show((a) => { clear(a); fillIn(a, was.type === "tow" ? was.want.split(",").map(Number) : was.cells); }); } if (was.cut) host.show(cut); draw(); buttons(); host.done(v.ok); host.paint();
    }
    /** Take their blocks away (and fill their holes in). */
    function clear(a) { if (t.type === "tow") mySlots().forEach((s) => { for (let h = 0; h < BP.TOP; h++) a[put(s.u, s.v, h)] = 0; if (t.dig) for (let h = -1; h >= BP.LOW; h--) a[put(s.u, s.v, h)] = h === -1 ? ID.turf : SOIL[(h + 20) % 2]; }); else for (const [u, v, h] of mine(a)) a[put(u, v, h)] = 0; }
    /** Color the solid where the two cuts went, so they see the slices they built inside it. */
    function cut(a) { const [h, way, n] = t.cut; for (const [u, v, k] of t.given) { if (k === h) a[put(u, v, k)] = ID.orange; else if ((way === "v" ? v : u) === n) a[put(u, v, k)] = ID.yellow; } }
    const shine = () => { const l = t.type === "tow" ? mySlots().map((s, i) => [s.u, s.v, Math.max(0, mine()[i])]) : mine(); l.filter((_, i) => i % Math.ceil(l.length / 14) === 0).forEach(([u, v, h]) => { const [x, y, z] = cell(u, v, h); host.burst(x + 0.5, y + 0.8, z + 0.5, 5, [[1, 0.85, 0.4], [1, 1, 0.9], [0.55, 0.8, 1]], { up: 4, out: 1.6, life: 0.9 }); }); };
    function next() { if (!hold || U.trial || Date.now() < hold.until) return; hold = null; lastR = ""; folded = false; host.reset(); }
    function wipe() { if (hold) return; const l = []; if (t.type === "tow") mySlots().forEach((s, i) => { const n = mine()[i] || 0; for (let h = 0; h < n; h++) l.push([put(s.u, s.v, h), 0]); for (let h = -1; h >= n; h--) l.push([put(s.u, s.v, h), h === -1 ? ID.turf : SOIL[(h + 20) % 2]]); }); else for (const [u, v, h] of mine()) l.push([put(u, v, h), 0]); if (l.length) host.lay(l, "crack"); }

    /* ---------- the card ---------- */
    const box0 = el("section", "wkglass sdplan"), head = el("div", "sdplh"), body = el("div", "sdplb"), fb = el("div", "sdplf"), foot = el("div", "sdplg"); box0.setAttribute("aria-label", "Blueprint"); fb.setAttribute("role", "status"); box0.append(head, body, fb, foot);
    const cnt = el("p", "sdplc"), counted = () => { if (t && t.count) { const n = mine().length, x = "You have put down " + n + (n === 1 ? " block" : " blocks"); if (cnt.textContent !== x) cnt.textContent = x; } };   // only where counting blocks isn't the math
    const go = btn("pbtn go sdplgo", null, () => (hold ? next() : check())), clr = btn("pbtn ghost sdplx", "Clear", () => { wipe(); U.sfx("tap"); }); foot.append(clr, go);
    const HOW = { tow: "Click a tower to add a block. Dig takes one off.", dig: "Click a column to build up. Dig to go down.", pts: "Click a point to put a block on it. Click it again to take it back.", one: "Click a point. Click another to move your block.", free: "Click to place a block. Fill makes a whole box: pick two corners, then how tall.", flat: "Click to place a block. Fill does a whole rectangle: pick two corners." };
    /** With a mouse, where the right button puts down and the left takes away. */
    const MOUSE = { tow: "Right-click a tower to add a block. Click to take one off.", dig: "Right-click a column to build up. Click to dig down.", pts: "Right-click a point to put a block on it. Click the block to take it back.", one: "Right-click a point. Right-click another to move your block.", free: "Right-click to place a block, click to take one off. Fill makes a whole box: pick two corners, then how tall.", flat: "Right-click to place a block, click to take one off. Fill does a whole rectangle: pick two corners." }, KEYS = " Two fingers on a trackpad, or C, is a right-click.";
    const kindOf = () => (t.type === "tow" ? (t.dig ? "dig" : "tow") : t.type === "pts" ? (t.one ? "one" : "pts") : t.areas.every((q) => q.h === 1) ? "flat" : "free");
    function card() {
        const k = S().tn + "|" + (hold ? 1 : 0); if (shownFor !== k) { shownFor = k; fb.textContent = ""; fb.className = "sdplf"; note = null; } head.textContent = ""; body.textContent = ""; const name = el("b", null, t.n), dots = el("span", "sdpld"); for (let i = 1; i <= 3; i++) dots.append(el("i", i <= t.lv ? "on" : "")); dots.title = "Level " + t.lv + " of 3"; dots.setAttribute("role", "img"); dots.setAttribute("aria-label", dots.title); head.append(name, dots);
        { const s = U.RA && U.RA.speakBtn(() => ({ q: t.say + (note ? " " + note : ""), choices: null })); if (s) head.append(s); } const f = btn("sdplq", null, () => { folded = !folded; box0.classList.toggle("folded", folded); f.setAttribute("aria-expanded", String(!folded)); f.setAttribute("aria-label", folded ? "Show the problem" : "Hide the problem"); }); f.append(icon("up")); f.setAttribute("aria-expanded", "true"); f.setAttribute("aria-label", "Hide the problem"); head.append(f); box0.classList.toggle("folded", folded);
        body.append(U.mathEl("p", "sdplt", t.say)); { const x = U.RA && U.RA.esLine && U.RA.esLine(t.say, (q) => U.mathEl("p", null, q)); if (x) body.append(x); } if (t.count) body.append(cnt); const hands = host.hands ? host.hands() : "", how = !hands ? HOW[kindOf()].replace(/Click/g, "Tap") : hands === "mouse" ? MOUSE[kindOf()] + KEYS : HOW[kindOf()]; if (S().n < 6) body.append(el("p", "sdplw", how)); if (lastR) tell("You checked this build already. One more try.", "soft"); buttons();
    }
    function tell(x, cls, title) { note = x; fb.textContent = ""; fb.className = "sdplf " + cls; if (title) fb.append(el("b", null, title)); fb.append(U.mathEl("p", null, x)); if (cls === "miss" && !hold) fb.append(el("p", "sdplw", "One more try.")); if (hold && U.trial && cls !== "soft") fb.append(el("p", "sdplw", "That's all for this one. Look up when you're ready.")); if (folded) { folded = false; box0.classList.remove("folded"); } box0.scrollTop = 1e4; }
    function buttons() { clearTimeout(waitT); clr.hidden = !!hold; foot.hidden = !!(hold && U.trial); if (foot.hidden) return; if (!hold) { go.disabled = false; go.textContent = "Check my build"; return; } const n = Math.ceil((hold.until - Date.now()) / 1000); go.disabled = n > 0; go.textContent = n > 0 ? "Next blueprint in " + n : "Next blueprint"; if (n > 0) waitT = setTimeout(buttons, 250); }

    /* ---------- the drawing on the grass ---------- */
    const C = 72, INK = "rgba(233,243,255,", FONT = '"Instrument Sans",system-ui,sans-serif';
    /** view: js/steadView.js. The sheet is one flat picture, drawn again only when the problem changes. */
    function attach(v) {
        view = v; T3 = v.T; sheet = document.createElement("canvas"); sheet.width = sheet.height = SIDE * C; ctx = sheet.getContext("2d"); tex = new T3.CanvasTexture(sheet); tex.colorSpace = T3.SRGBColorSpace; tex.anisotropy = 8;
        const g = new T3.BufferGeometry(), k = SIDE / 2; g.setAttribute("position", new T3.BufferAttribute(new Float32Array([-k, 0, k, k, 0, k, k, 0, -k, -k, 0, -k]), 3)); g.setAttribute("uv", new T3.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); plane = new T3.Mesh(g, new T3.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); plane.position.set(U0 + SIDE / 2, Y0 + 0.012, V0 + 1 - SIDE / 2); plane.renderOrder = 1; v.scene.add(plane); if (t) draw(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => t && draw());
    }
    /** As light as the time of day. */
    function light(now) { if (plane && now) { const k = Math.max(0.42, Math.min(1, 0.36 + now.sun[1] * 0.42 + now.sky[1] * 0.42)); plane.material.color.setRGB(k, k, k); } }
    const px = (x) => (x - U0) * C, pz = (z) => (z - (V0 + 1 - SIDE)) * C, center = (u, v) => { const [x, , z] = cell(u, v, 0); return [px(x) + C / 2, pz(z) + C / 2]; };
    function text(x, u, v, { size = 0.6, most = 3.8, col = "#FFFFFF", back = true, bold = 800, align = "center" } = {}) { let s = size * C; const [cx, cy] = center(u, v); ctx.font = bold + " " + s + "px " + FONT; const w = ctx.measureText(x).width; if (w > most * C) { s *= (most * C) / w; ctx.font = bold + " " + s + "px " + FONT; } const w2 = ctx.measureText(x).width; ctx.textAlign = align; ctx.textBaseline = "middle"; if (back) { ctx.fillStyle = "rgba(16,53,138,.92)"; const x0 = align === "left" ? cx - 4 : cx - w2 / 2 - 8; ctx.beginPath(); ctx.roundRect(x0, cy - s * 0.62, w2 + 14, s * 1.24, 10); ctx.fill(); } ctx.fillStyle = col; ctx.fillText(x, cx, cy + s * 0.04); }
    const seg = (a, b, col, w, dash) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.lineCap = dash ? "butt" : "round"; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); ctx.setLineDash([]); };
    function draw() {
        if (!ctx || !t) return; ctx.clearRect(0, 0, sheet.width, sheet.height); const [x0, z0] = [px(X0), pz(Z0 - 12)], s = 13 * C, m = t.type === "pts" ? C * 0.95 : C * 0.3; ctx.fillStyle = "#1D55AE"; ctx.beginPath(); ctx.roundRect(x0 - m, z0 - m, s + 2 * m, s + 2 * m + (t.type === "free" && t.areas.some((q) => q.t && !q.v) ? C : 0), 22); ctx.fill(); ctx.strokeStyle = INK + ".85)"; ctx.lineWidth = 4; ctx.stroke();
        if (t.type === "pts") axes(); else { for (let i = 0; i <= 13; i++) { seg([x0 + i * C, z0], [x0 + i * C, z0 + s], INK + ".26)", 2); seg([x0, z0 + i * C], [x0 + s, z0 + i * C], INK + ".26)", 2); } if (t.type === "tow") marks(); else areas(); }
        tex.needsUpdate = true;
    }
    function axes() {
        const H = BP.HALF, e = H + 0.45, P = (u, v) => center(u, v); for (let i = -H; i <= H; i++) { seg(P(i, -e), P(i, e), INK + ".3)", 2); seg(P(-e, i), P(e, i), INK + ".3)", 2); } seg(P(0, -e), P(0, e), "#FFFFFF", 7); seg(P(-e, 0), P(e, 0), "#FFFFFF", 7);
        for (let i = -H; i <= H; i++) if (i) { text(BP.num(i), i, -0.36, { size: 0.36, back: true }); text(BP.num(i), -0.36, i, { size: 0.36, back: true }); text(BP.num(i), i, -H - 0.86, { size: 0.4, back: false, col: INK + ".8)" }); text(BP.num(i), -H - 0.86, i, { size: 0.4, back: false, col: INK + ".8)" }); } text("x", H + 0.82, 0, { size: 0.6, back: false }); text("y", 0, H + 0.82, { size: 0.6, back: false });
        for (const q of t.extra || []) { const [cx, cy] = P(q.u, q.v); ctx.fillStyle = "#1D55AE"; ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(cx - C / 2, cy - C / 2, C, C, 8); ctx.fill(); ctx.stroke(); text(q.t, q.u, q.v, { size: 0.66, back: false }); text(q.s, q.u + 0.72, q.v, { size: 0.5, back: true, align: "left", most: 3 }); }
        const L = (n, d, b, col, w, dash) => { const y = (x) => (n * x) / d + b; let a = -e, c = e; const cutTo = (v) => ((v - b) * d) / n; if (n) { const p = [cutTo(-e), cutTo(e)].sort((i, j) => i - j); a = Math.max(a, p[0]); c = Math.min(c, p[1]); } if (a < c) seg(P(a, y(a)), P(c, y(c)), col, w, dash); };
        if (hold) { (t.lines || []).forEach(([n, d, b], i) => L(n, d, b, i ? "#8FE3C0" : "#F2B33D", 9)); if (t.to) t.from.forEach((p, i) => seg(P(...p), P(...t.to[i]), "rgba(242,179,61,.75)", 5, [14, 10])); }
        else if (lastR && t.line) { const l = BP.lineOf(lastR.split(" ").map((p) => p.split(",").map(Number))); if (l && !l.up) { L(l.n, l.d, l.b, "#FF9F8E", 7, [18, 12]); const p = lastR.split(" ").map((q) => q.split(",").map(Number)); for (let i = 0; i + 1 < p.length; i++) if (p[i + 1][0] - p[i][0] === l.d) { seg(P(...p[i]), P(p[i + 1][0], p[i][1]), "#FF9F8E", 5); seg(P(p[i + 1][0], p[i][1]), P(...p[i + 1]), "#FF9F8E", 5); break; } } }   // the line they built, not the one it should be
    }
    function marks() {
        const row = Math.min(...t.slots.map((s) => s.v)) - 1, gap = t.slots.length > 1 ? Math.min(...t.slots.slice(1).map((s, i) => s.u - t.slots[i].u)) : 4; if (t.dig) ctx.clearRect(px(X0), pz(Z0 - 6), 13 * C, 5 * C);
        for (const s of t.slots) { const [cx, cy] = center(s.u, s.v); ctx.strokeStyle = s.h == null ? "#FFFFFF" : INK + ".6)"; ctx.lineWidth = 6; ctx.strokeRect(cx - C / 2 + 3, cy - C / 2 + 3, C - 6, C - 6); text(s.t, s.u, t.dig ? 0.6 : row - 0.15, { size: gap > 1 ? 0.95 : 0.66, most: gap > 3 ? 3.7 : gap > 1 ? 1.7 : 0.9 }); }
    }
    function areas() {
        for (const q of t.areas) { const [a, b] = center(q.u, q.v), w = q.w * C, d = q.d * C, x = a - C / 2, y = b + C / 2 - d; ctx.fillStyle = "rgba(255,255,255,.09)"; ctx.fillRect(x, y, w, d); ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 5; ctx.setLineDash([22, 14]); ctx.strokeRect(x + 3, y + 3, w - 6, d - 6); ctx.setLineDash([]); if (q.t) { const n = q.t.replace(/^the (.)/, (_, c) => c.toUpperCase()); text(n, q.u + q.w / 2 - 0.5, q.v - 0.82, { size: 0.62, back: false, most: 6 }); } }
        if (t.cut) { const u = t.given.map((c) => c[0]), v = Math.min(...t.given.map((c) => c[1])); text("front", (Math.min(...u) + Math.max(...u)) / 2, v - 1, { size: 0.46, col: INK + ".9)" }); }
        if (t.tri) { ctx.fillStyle = "#1D55AE"; ctx.fillRect(px(X0) - 4, pz(Z0 - 12) - 4, 8 * C + 2, 13 * C + 8); triangle(t.tri); }
    }
    /** The right triangle with the square on each side. Only the first level shows the small squares inside the two they can count. */
    function triangle({ a, b, ta, tb, tc, squares }) {
        const k = Math.min(7.6 / (a + 2 * b), 12.4 / (2 * a + b)) * C, [l, r] = [px(X0) + 0.2 * C, pz(Z0) + C - 0.3 * C], O = [l + b * k, r - a * k], A = [O[0] + a * k, O[1]], Q = [O[0], O[1] - b * k], poly = (p, fill, line, w) => { ctx.beginPath(); p.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.strokeStyle = line; ctx.lineWidth = w; ctx.stroke(); }, at0 = (x, y, s, big) => { ctx.font = "800 " + big * C + "px " + FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle"; const w = ctx.measureText(s).width; ctx.fillStyle = "rgba(16,53,138,.9)"; ctx.beginPath(); ctx.roundRect(x - w / 2 - 8, y - big * C * 0.6, w + 16, big * C * 1.2, 9); ctx.fill(); ctx.fillStyle = "#FFFFFF"; ctx.fillText(s, x, y + 2); };
        const sA = [O, A, [A[0], A[1] + a * k], [O[0], O[1] + a * k]], sB = [O, Q, [Q[0] - b * k, Q[1]], [O[0] - b * k, O[1]]], sC = [A, Q, [Q[0] + b * k, Q[1] - a * k], [A[0] + b * k, A[1] - a * k]]; poly(sA, "rgba(255,255,255,.1)", INK + ".8)", 4); poly(sB, "rgba(255,255,255,.1)", INK + ".8)", 4); poly(sC, "rgba(242,179,61,.2)", "#F2B33D", 5);
        if (squares) { for (let i = 1; i < a; i++) { seg([O[0] + i * k, O[1]], [O[0] + i * k, O[1] + a * k], INK + ".6)", 2); seg([O[0], O[1] + i * k], [A[0], O[1] + i * k], INK + ".6)", 2); } for (let i = 1; i < b; i++) { seg([O[0] - i * k, O[1]], [O[0] - i * k, Q[1]], INK + ".6)", 2); seg([O[0], O[1] - i * k], [O[0] - b * k, O[1] - i * k], INK + ".6)", 2); } }
        poly([O, A, Q], "#F4F7FB", "#FFFFFF", 5); const n = Math.min(0.3 * C, k * 0.6); ctx.strokeStyle = "#1D55AE"; ctx.lineWidth = 4; ctx.strokeRect(O[0] + 2, O[1] - n - 2, n, n); at0((O[0] + A[0]) / 2, O[1] + 0.04 * C, ta, 0.52); at0(O[0], (O[1] + Q[1]) / 2, tb, 0.52); at0((A[0] + Q[0]) / 2 + 0.1 * C, (A[1] + Q[1]) / 2 - 0.1 * C, tc, 0.56);
    }

    /** Where to stand: in front of the sheet, or above it. free: how much of the screen's width the card leaves; on a phone held upright, room and mid: how tall the space between the card and the buttons is, and how far below the middle it sits. */
    function stand(from, fov, aspect, free, high, up, room, mid) {
        const half = Math.tan((fov * Math.PI) / 360), wide = half * aspect * free; if (from === "top") { const low = t.extra ? 9.2 : 7.6, h = Math.max((7.5 + low) / 2 / half / Math.max(0.3, room / high), 7.7 / wide), one = high / 2 / half / h; return { x: MID + 0.5, y: Y0 + h - 1.5, z: MID + 0.5 + (low - 7.5) / 2 - (up + mid) / one + h * Math.tan(Math.PI / 2 - 1.54), yaw: 0, pitch: -1.54 }; }
        const tall = t.type === "tow" && !t.dig, box = t.type === "free" && !t.count && t.areas.some((x) => x.h > 1), q = tall ? 0.36 : box ? 0.66 : t.dig ? 0.74 : 0.8, far = Math.max(tall ? 20 : box ? 15.4 : t.dig ? 14 : 12.6, 8.2 / wide), aim = tall ? 6.4 : box ? 2 : t.dig ? 0 : 0.4; return { x: MID + 0.5, y: Y0 + aim + Math.sin(q) * far - 1.5, z: MID + (tall ? 0.5 : t.dig ? 0.8 : t.extra ? 1.6 : 0.9) + Math.cos(q) * far, yaw: 0, pitch: -q };
    }
    return { el: box0, set, pose, fill: fillIn, attach, light, where, click, box, tag, check, next, wipe, keep, mine, stand, draw, buttons, get t() { return t; }, get hold() { return hold; }, get fills() { return t.type === "free"; }, get flat() { return t.type === "free" && kindOf() === "flat"; }, counted, held: HARD, stop() { clearTimeout(waitT); if (plane) { plane.geometry.dispose(); plane.material.dispose(); tex.dispose(); } } };
}
