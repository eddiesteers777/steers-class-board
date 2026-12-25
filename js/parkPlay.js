/* ==========================================
   Anchor Board — the park games on a student's Chromebook (Dec 24 2026). The problems, the checking and the levels are js/parkMath.js, js/parkMore.js, js/parkAim.js and js/parkRead.js. The court and the
   field are js/parkScene.js (3D) or js/parkFlat.js (no 3D on this device). This file is the page: the card with the problem, the answer, the runners, and what happens after Shoot.

   Shot Range (hoop): they type how far, and the ball flies exactly that far. "Step back": they type how far back, they walk there, and their shot, always the same length, hits or misses.
   Set the Play (field): they send each runner to a square, then run the play. The passes go where the move says.
   Pace Light (pace) and Paint the Key (key): they type numbers too, and js/parkShows.js runs the light or puts the paint down by exactly those.
   Thread the Serve (serve) and Stripe Pass (stripe): js/parkShots.js sets the hoop, or sends the ball off, by exactly theirs.
   Fast Break (fast) and Read the Keeper (keeper): js/parkRuns.js runs the ball and the teammate to the second they say, or takes every kick beside the number they predicted.
   Until they press the button the picture says nothing about the answer: no triangle, no ghost, no color that changes. After a first miss it says what that answer was, and one more try. After a
   second it shows the right one and why. There is no clock and nothing is ever taken away.

   mountPark(U, m) -> { el, state(), view(), stop() }. U and m: js/soloPage.js. Nothing here saves to the network: S is kept on this Chromebook (U.store), and U.answered() hands each first
   try to the Arcade, whose one save carries it.
========================================== */
import * as R from "./parkMath.js?v=11";
import { typedMore } from "./parkMore.js?v=5";
import { typedAim } from "./parkAim.js?v=2";
import { typedRead } from "./parkRead.js?v=3";
import { typedBank } from "./fairBank.js?v=1";
import { SHOWS, tableOf } from "./parkShows.js?v=8";
import * as Buddy from "./buddy.js?v=2";
import { can } from "./char3d.js?v=4";
import { calm } from "./playKit.js?v=4";

const GAME = {
    hoop: { t: "Shot Range", at: "Basketball court", how: ["Work out how far the shot is. The ball flies exactly as far as you say.", "Two tries at each one. A miss never takes anything away.", "Right on the first try earns XP. There is no clock."] },
    field: { t: "Set the Play", at: "Soccer field", how: ["Do the move to each runner's spot, and send the runner to where it lands.", "Tap the field, or use the arrow keys and Enter. Then run the play.", "Two tries at each one. Right on the first try earns XP. There is no clock."] },
    pace: { t: "Pace Light", at: "Track", how: ["A runner never changes speed. Write the rule for where they are, and a light runs down the lane by your rule.", "The number with x is how many meters they run each second. The other one is where they were at 0 seconds.", "Two tries at each one. Right on the first try earns XP. There is no clock."] },
    key: { t: "Paint the Key", at: "Basketball court", how: ["Work out how much paint covers the shape, or how much tape goes around it.", "Exactly as much as you say goes down. Too little leaves bare floor. Too much runs over the lines.", "Use 3.14 for π. Two tries at each one. Right on the first try earns XP. There is no clock."] },
    serve: { t: "Thread the Serve", at: "Sand volleyball court", how: ["The rule tells how high the ball is at every distance. Work out how high it is when it gets to the hoop.", "The hoop goes exactly as high as you say. The serve always flies by the rule.", "Two tries at each one. Right on the first try earns XP. There is no clock."] },
    fast: { t: "Fast Break", at: "Basketball court", how: ["The ball follows one rule, and your teammate follows another. Say when and where they meet.", "x is seconds. y is meters from the end line. Only the point that fits both rules is a catch.", "Two tries at each one. Right on the first try earns XP. There is no clock."] },
    keeper: { t: "Read the Keeper", at: "Soccer field", how: ["Work out the chance, and predict what will happen. Then every kick is taken.", "A kick is saved when the keeper goes to the same spot as the ball. You score for your prediction, never for luck.", "Two tries at each one. Right on the first try earns XP. There is no clock."] },
    stripe: { t: "Stripe Pass", at: "Soccer field", how: ["Work out the angle for the pass. The ball leaves at exactly the angle you say.", "Use the angles you know: vertical angles, a straight line, a right angle, parallel stripes, a triangle.", "Two tries at each one. Right on the first try earns XP. There is no clock."] },
    bank: { t: "Bank Shot", at: "Castaway Greens", how: ["A crab blocks the straight putt, so bounce the ball off the amber rail.", "Type the point to aim at. The ball goes straight at it, and bounces off any rail in the way.", "Two tries at each one. Right on the first try earns XP. There is no clock."] },
};
/** Each game's own color, the keys on its number pad after the digits (first and second column), and what may be typed. */
const LOOK = {
    hoop: { c: "#FF9F4A", keys: ["√", "−"], ok: /[^\d.√−]/g, map: (s) => s.replace(/[rRsSqQ]/g, "√"), one: "√", back: "Back to the court", walk: "Walking out to the court…" }, field: { c: "#46D08A", walk: "Walking out to the field…" },
    pace: { c: "#FF9C8B", keys: ["/", "−"], ok: /[^\d.\/−]/g, map: (s) => s, one: "/", back: "Back to the track", walk: "Walking out to the track…" }, key: { c: "#F2B33D", keys: ["π", "+"], ok: /[^\d.π+−]/g, map: (s) => s.replace(/[pP]/g, "π"), one: "π", back: "Back to the court", walk: "Walking out to the court…" },
    serve: { c: "#FFD98A", keys: ["/", "−"], ok: /[^\d.\/−]/g, map: (s) => s, one: "/", back: "Back to the court", walk: "Walking out to the sand…" }, stripe: { c: "#7FD8FF", keys: ["°", "−"], ok: /[^\d.°−]/g, map: (s) => s, one: "°", back: "Back to the field", walk: "Walking out to the field…" },
    fast: { c: "#FFB45E", keys: ["/", "−"], ok: /[^\d.\/−]/g, map: (s) => s, one: "/", back: "Back to the court", walk: "Walking out to the court…" }, keeper: { c: "#8FE3B0", keys: ["/", "%"], ok: /[^\d.\/%]/g, map: (s) => s, one: "/", back: "Back to the goal", walk: "Walking out to the goal…" },
    bank: { c: "#6FE0A0", keys: ["", "−"], ok: /[^\d−]/g, map: (s) => s, one: "−", back: "Back to the green", walk: "Walking to the green…" },   // whole numbers only, so there is no decimal point
};
const AMB = "#F2B33D", SKY = "#9BD6FF", CORAL = "#FF8A70", WHITE = "#FFFFFF";
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], along = (a, b, s) => { const L = far(a, b) || 1; return [a[0] + ((b[0] - a[0]) * s) / L, a[1] + ((b[1] - a[1]) * s) / L]; };
const meters = (v) => R.num(Math.round(v * 10) / 10) + " m", ease = (u) => u * u * (3 - 2 * u), root = (s) => (Number.isInteger(Math.sqrt(s)) ? String(Math.sqrt(s)) : "√" + s);
/** A player in a team's colors, always the same one for a name. */
const kit = (seed, top, bottom) => { const o = Buddy.parse(Buddy.seedLook(seed)); return Buddy.stringify(Object.assign(o, { t: 3, u: top, b: 1, v: bottom, f: 0, w: 9, a: 0, g: 0, x: 0, e: 0, m: 0 })); };

export function mountPark(U, m) {
    const { el, btn, ST } = U, g = m.game, D = GAME[g], K0 = LOOK[g], chartBox = el("div", "pkchart"), quiet = calm(), root_ = el("div", "parkg " + g), view = el("div", "pkview"), tags = el("div", "pktags"), bar = el("header", "pkbar"), card = el("section", "pkcard"), work = el("section", "pkwork"), live = el("p", "pklive"), hover = el("div", "pkhover"), spot = el("i", "pkspot");
    let S = m.wk, t = null, stage = null, canvas = null, dead = false, busy = false, turn = 0, placed = [], sel = 0, cur = null, boxes = [], label = new Map(), people = new Map(), ro = null, shut = false;
    try { const k = JSON.parse(U.store.get("park") || "null"); if (k && k.id === ST.code && k.s && k.s.g === g && String(k.s.ks) === String(S.ks) && String(k.s.std) === String(S.std)) S = k.s; } catch (e) { /* a new visit */ }
    if (S.done) R.onward(S); const keep = () => U.store.set("park", JSON.stringify({ id: ST.code, s: S })), say = (x) => { live.textContent = ""; setTimeout(() => { live.textContent = x.replace(/[{}]/g, ""); }, 30); };
    root_.style.setProperty("--pk", K0.c); chartBox.hidden = true; live.setAttribute("role", "status"); card.setAttribute("aria-label", D.t); view.append(tags, spot, hover, chartBox); tags.setAttribute("aria-hidden", "true"); hover.hidden = spot.hidden = true; work.hidden = true;

    /* ---------- the bar ---------- */
    const icon = (d) => { const s = el("span", "pkic"); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>"; return s; };
    const LOUD = '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11"/>', MUTE = '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>';
    const name = el("div", "pkname pkglass"), logo = el("img"); logo.src = "favicon.svg"; logo.alt = ""; { const w = el("div"); w.append(el("b", null, D.t), el("span", null, D.at)); name.append(logo, w); }
    const dots = el("span", "pkdots"), row = el("span", "pkrow"), snd = btn("pksnd", null, () => { const off = U.store.get("mute") !== "1"; U.store.set("mute", off ? "1" : "0"); sound(); if (!off) U.sfx("tap"); }), out = btn("pkout", "Leave", () => U.leave()), chip = el("div", "pkchip pkglass"); chip.append(dots, row, snd, out); bar.append(name, chip);
    const sound = () => { const off = U.store.get("mute") === "1"; snd.replaceChildren(icon(off ? MUTE : LOUD)); snd.setAttribute("aria-label", off ? "Turn sound on" : "Turn sound off"); };
    function chips() { dots.replaceChildren(...Array.from({ length: R.SET }, (_, i) => el("i", S.set[i] == null ? (i === S.set.length ? "now" : "") : ["", "half", "full"][S.set[i]] || "none"))); dots.setAttribute("role", "img"); dots.setAttribute("aria-label", "Number " + Math.min(R.SET, S.set.length + (S.done ? 0 : 1)) + " of " + R.SET); row.textContent = S.st > 1 ? S.st + " in a row" : S.best > 1 ? "Best " + S.best + " in a row" : ""; }

    /* ---------- moving things: one loop for everything that is moving, and the picture is drawn once each time ---------- */
    const jobs = new Set(); let raf = 0, before = 0, hurry = 1, room = { x0: 0, y0: 0, x1: 9999, y1: 9999 };
    const where = (q, dx = q.dx, dy = q.dy) => { const [x, y] = q.head ? stage.head(q.p) : stage.project(q.p, q.h); return q.w ? [clamp(x + dx, room.x0 + q.w, room.x1 - q.w), clamp(y + dy, room.y0 + 16, room.y1 - 16)] : [x + dx, y + dy]; };   // the middle of a name, in pixels
    const draw = () => { if (!stage) return; stage.draw(); label.forEach((q) => { const [x, y] = where(q); q.e.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px) translate(-50%,-50%)"; }); };
    const loop = (now) => { raf = 0; if (dead) return; const dt = before ? Math.min(100, now - before) : 16; if (before && stage) stage.slow(now - before); before = now; for (const j of [...jobs]) { j.u = Math.min(1, j.u + (dt * hurry) / j.ms); j.fn(j.u); if (j.u >= 1) { jobs.delete(j); j.ok(); } } draw(); if (jobs.size) raf = requestAnimationFrame(loop); else before = 0; };
    /** fn(0 to 1) over ms milliseconds. key: a new one with the same key takes over from the old one. */
    const tween = (ms, fn, key) => new Promise((ok) => { if (key) for (const j of [...jobs]) if (j.key === key) { jobs.delete(j); j.ok(); } if (quiet || !stage) { fn(1); draw(); ok(); return; } jobs.add({ ms, fn, ok, key, u: 0 }); if (!raf) { before = 0; raf = requestAnimationFrame(loop); } });
    const wait = (ms) => tween(ms, () => {});
    /** Everything that is moving stops where it is, and whoever waits for it goes on: the 3D stopping in the middle of a shot must not leave the card waiting. */
    const halt = () => { const l = [...jobs]; jobs.clear(); l.forEach((j) => j.ok()); };

    /* ---------- people, words on the picture ---------- */
    const who = (id, look) => { let p = people.get(id); if (!p) { p = stage.person(look); people.set(id, p); } p.show(true); p.on = true; return p; };
    const crew = () => { people.forEach((p) => { p.on = false; p.show(false); }); };
    function tag(id, text, p, { h = 0, head = 0, dx = 0, dy = 0, cls = "", keep: inside = false } = {}) { let q = label.get(id); if (!text) { if (q) { q.e.remove(); label.delete(id); } return; } if (!q) { q = { e: el("span") }; label.set(id, q); tags.append(q.e); } q.e.className = "pktag " + cls; if (q.e.textContent !== text) { q.e.textContent = text; q.w = 0; } if (!inside) q.w = 0; else if (!q.w) q.w = Math.max(24, q.e.offsetWidth / 2) + 4; Object.assign(q, { p, h, head, dx, dy, at0: [dx, dy] }); }
    const untag = (re) => { [...label.keys()].forEach((k) => { if (!re || re.test(k)) tag(k, ""); }); };
    function ticks() { if (show) { show.ticks(); return; } if (g === "hoop") { for (const x of [-6, -4, -2, 2, 4, 6]) tag("tick x" + x, R.num(x), [x, 0], { cls: "tick", dy: 11 }); for (const y of [-4, -2, 2, 4, 6]) tag("tick y" + y, R.num(y), [0, y], { cls: "tick", dx: -11 }); } else { for (let x = -8; x <= 8; x += 2) if (x) tag("tick x" + x, R.num(x), [x, 0], { cls: "tick", dy: 11 }); for (const y of [-4, -2, 2, 4]) tag("tick y" + y, R.num(y), [0, y], { cls: "tick", dx: -11 }); } }

    /* ---------- the page's size: what nothing covers is where the place goes ---------- */
    function free() { const W = root_.clientWidth || innerWidth, H = root_.clientHeight || innerHeight, c = card.getBoundingClientRect(), r = root_.getBoundingClientRect(), b = bar.getBoundingClientRect(), top = b.bottom - r.top + 6; return root_.classList.contains("tall") ? { x0: 6, y0: top, x1: W - 6, y1: c.top - r.top - 6 } : { x0: 12, y0: top, x1: c.left - r.left - 12, y1: H - 10 }; }
    function fit() { if (dead) return; const W = root_.clientWidth || innerWidth, H = root_.clientHeight || innerHeight; root_.classList.toggle("tall", W < 820 && H > W * 0.9); root_.classList.toggle("low", H < 600); snug(); room = free(); if (!stage) return; const f = { ...room }; const tall = root_.classList.contains("tall"); if ((g === "pace" || g === "fast" || g === "keeper") && tall) f.y0 += Math.min(g === "fast" && stage.kind === "2d" ? 52 : 96, (f.y1 - f.y0) * 0.42); else if (g === "keeper") f.x0 += Math.min(H < 600 ? 240 : 330, W * (H < 600 ? 0.26 : 0.3));   /* the graph is over the place on a phone, and beside the goal on a wide screen, never on it */ stage.size(W, H, Math.min(1.5, window.devicePixelRatio || 1), f); if (show && show.refit) show.refit(); draw(); }
    /** A long problem on a short screen: smaller words before anything has to be scrolled to. */
    function snug() { card.classList.remove("snug", "tight"); const b = card.querySelector(".pkbody"); if (!b) return; for (const c of ["snug", "tight"]) if (b.scrollHeight > b.clientHeight + 2) card.classList.add(c); }

    async function open(flat) {
        const c = canvas = el("canvas", "pkcanvas"); c.tabIndex = g === "field" ? 0 : -1; if (g === "field") { c.setAttribute("role", "application"); c.setAttribute("aria-label", "The field. Arrow keys move the marker, Enter sends the runner there."); field(c); } else c.setAttribute("aria-hidden", "true"); view.querySelectorAll("canvas").forEach((x) => x.remove()); view.prepend(c);
        const lost = () => { if (dead || shut) return; const x = stage; stage = null; people.clear(); if (x) try { x.end(); } catch (e) { /* gone */ } turn++; halt(); open(true); };
        let s = null; if (!flat && can()) try { const X = await import("./parkScene.js?v=13"); s = await X.openPark(c, g, { lost, level: (navigator.hardwareConcurrency || 4) >= 8 ? 0 : 1 }); } catch (e) { console.warn("The 3D didn't start:", e); if (!dead) return open(true); } else { const X = await import("./parkFlat.js?v=10"); s = X.openPark(c, g); }
        if (dead) { if (s) s.end(); return; } stage = s; root_.classList.remove("wait"); root_.classList.toggle("flat", s.kind === "2d"); fit(); ticks(); set();
    }

    /* ---------- a problem ---------- */
    const YOU = m.lk || Buddy.seedLook("you"), AMBER = (n) => kit(n, 2, 0), BLUE = (n) => kit(n, 1, 9);
    function set() {   // put everyone where the problem starts
        if (!stage || !t) return; turn++; halt(); crew(); untag(/^(?!tick)/); stage.marks([]); hurry = 1; if (show) { show.set(); draw(); return; }
        if (g === "hoop") {
            const T = t.to, from = t.start || t.from, line = t.colX != null, me = who("you", YOU); me.at(line ? [t.colX + (t.colX > 0 ? 0.9 : -0.9) * (Math.abs(t.colX) > 5 ? -1 : 1), -4.2] : from, t.via || T).pose("hold"); stage.ball([...near(me.spot, t.via || T, 0.22), 62]);
            tag("you", line ? "You" : "You " + R.pt(from), me.spot, { head: 1, cls: "you" }); { const near = (sd) => Math.min(9, ...[from, t.via || T].filter((p) => p[1] > 4 && far(p, R.HOOP) > 0.1).map((p) => Math.abs(p[0] - sd * 2.2))); tag("hoop", "Hoop " + R.pt(R.HOOP), R.HOOP, { h: 0, dx: (near(1) >= near(-1) ? 1 : -1) * (root_.classList.contains("tall") ? 48 : 58), dy: 6, cls: "spot" }); }   // on the side with more room
            if (t.who) { const p = t.via || T, k = who(t.who, AMBER(t.who)); k.at(p, t.via ? from : line ? [t.colX, -3] : from).pose("catch"); tag("mate", t.who + " " + R.pt(p), p, { head: 1, cls: "mate" }); } if (line) { stage.marks([{ k: "dash", a: [t.colX, -4.4], b: [t.colX, T[1]], c: AMB }]); tag("col", "x = " + R.num(t.colX), [t.colX, -3], { cls: "mate", dx: t.colX > 0 ? 40 : -40 }); }
        } else {
            const L = t.names; t.from.forEach((p, i) => { who("run" + i, i ? AMBER(["", "Theo", "Mina"][i]) : YOU).at(placed[i] || p, [0, 0]).pose("ready"); tag("from" + i, L[i], p, { dy: 0, dx: -17, cls: "start" }); if (placed[i]) tag("to" + i, L[i] + "′", placed[i], { head: 1, cls: "you" }); }); who("keeper", kit("Rex", 4, 8)).at([7.75, 0], [0, 0]).pose("keep"); stage.ball([0, 0, 10]); marksNow();
            if (t.squad) squad(false);
        } draw();
    }
    /** The games with a show of their own (js/parkShows.js) get what they need of this page from here. */
    const show = SHOWS[g] ? SHOWS[g]({ stage: () => stage, t: () => t, S: () => S, person: (id) => people.get(id), who, hide(id) { const p = people.get(id); if (p) p.show(false); tag(id, ""); }, kit: AMBER, dress: kit, YOU, tag, untag, label, where, tween, wait, draw: () => draw(), sfx: (n) => U.sfx(n), chart(svg, asks) { chartBox.hidden = !svg; chartBox.classList.toggle("asks", !!asks); if (svg) chartBox.innerHTML = svg; } }) : null;
    const near = (p, q, d) => (far(p, q) < 0.05 ? p : along(p, q, d));
    const marksNow = (more = []) => stage && stage.marks([...(t.squad ? t.squad[0].map((p) => ({ k: "ring", a: p, c: SKY })) : []), ...t.from.map((p) => ({ k: "ring", a: p, c: AMB, dot: 1 })), ...more]);
    /** The blue squad runs its move: A, B, C to A′, B′, C′, each in a straight line. */
    async function squad(go) { const [a, b] = t.squad, my = turn; a.forEach((p, i) => { const k = who("blue" + i, BLUE(["Ivy", "Leo", "Nia"][i])); k.at(go ? p : b[i], [0, 0]).pose("ready"); tag("ba" + i, "ABC"[i], p, { dx: -17, cls: "blue start" }); tag("bb" + i, "ABC"[i] + "′", b[i], { head: 1, cls: "blue" }); }); draw(); if (go) { await Promise.all(a.map((p, i) => jogTo(people.get("blue" + i), p, b[i], "blue" + i))); if (my !== turn) return; } }
    /** Someone jogs from a to b. */
    function jogTo(k, a, b, key) { const L = far(a, b); if (L < 0.05) return Promise.resolve(); return tween(clamp(L * (g === "hoop" ? 190 : 210), 260, 1500), (u) => { const p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; k.at(p, b).pose("jog", L * u * (g === "hoop" ? 0.62 : 0.85)); if (u >= 1) k.pose("ready"); }, key); }

    const speak = (x) => { const b = U.RA && U.RA.speakBtn(() => ({ q: x })); return b || ""; }, glue = (z) => z.replace(/ /g, "\u00a0"), whole = (x) => String(x).replace(/\([^()]*\)( → \([^()]*\))*/g, glue).replace(/([xy])-axis/g, "$1\u2060-\u2060axis").replace(/−?[√\w².]+( [+−×÷=≈] −?[√\w².]+)+/g, (z) => (z.length < 21 ? glue(z) : z.replace(/[√\w².]+( [+−×÷≈] [√\w².]+)+/g, (q) => (q.length < 21 ? glue(q) : q)))), word = (tg, c, x) => U.mathEl(tg, c, whole(x));   // whole: a point, a rule, a short equation or the name of an axis stays on one line, and so does the right side of a long equation
    function ask(again = false) {
        t = R.now(S); if (dead) return; if (!again) { placed = t.g === "field" ? t.from.map(() => null) : []; sel = 0; cur = null; fixed = []; if (U.pad) U.pad.clear(); } busy = false; chips(); if (!again) set();
        const K = R.KINDS[t.k], head = el("div", "pkhead"), body = el("div", "pkbody"), foot = el("div", "pkfoot"), err = el("p", "pkerr"); head.append(el("span", "pklv", K.n), el("small", null, S.std[S.ks.indexOf(t.k)] + " · Level " + t.lv)); err.setAttribute("role", "alert"); err.hidden = true;
        if (S.tr) { const n = el("div", "pkmiss"); n.append(el("b", null, "Not yet. One more try."), word("p", null, S.say)); body.append(n); }
        const q = el("div", "pkq"); q.append(word("p", null, t.say)); { const b = speak(t.say + (t.aloud ? " " + t.aloud : "")); if (b) q.append(b); } body.append(q); { const x = U.RA && U.RA.esLine(t.say, (z) => word("p", null, z)); if (x) body.append(x); } if (t.table) { const x = el("table", "pktable"); tableOf(t).forEach((r) => { const o = el("tr"); r.forEach((v, i) => o.append(el(i ? "td" : "th", null, String(v)))); x.append(o); }); body.append(x); } if (t.hint) body.append(word("p", "pkhint", t.hint));
        const go = btn("pbtn go pkgo", t.go, () => fire(err, go)); boxes = [];
        if (t.g !== "field") {
            const rule = t.g === "pace" || t.form === "rule", f = el("div", "pkboxes" + ((t.boxes || []).some((b) => b[3]) ? " picks" : rule ? " rule" + (t.boxes.length > 2 ? " more" : "") : t.boxes ? (t.boxes.length > 2 ? " three" : " two") : "")); (t.boxes || [["n", t.box || (t.colX != null ? "y" : "How far")]]).forEach(([k, nm, un = t.unit, of], i, l) => { if (of) { f.append(choice(nm, of, i, again && S.tr && redo0 && !redo0.includes(i) ? x0[i] : "")); return; } const lb = el("label"), x = el("input"); x.type = "text"; x.inputMode = "none"; x.autocomplete = "off"; x.spellcheck = false; x.maxLength = 9; x.setAttribute("aria-label", rule ? ["Speed: the number with x", "Starting spot: the number by itself", "Seconds when they get to the flag"][i] : nm.replace(/ =$/, "") + (un === "m²" ? ", in square meters" : un === "°" ? ", in degrees" : un === "s" ? ", in seconds" : un === "%" ? ", as a percent" : un ? ", in meters" : "")); if (again && S.tr && x0[i] != null && (l.length > 1 ? (redo0 ? !redo0.includes(i) : bad0 !== i) : false)) x.value = x0[i]; x.addEventListener("input", () => { x.value = clean(x.value); err.hidden = true; }); x.addEventListener("focus", () => { at = i; }); x.addEventListener("keydown", (e) => { if (e.key !== "Enter") return; e.preventDefault(); const n = boxes.findIndex((b) => !b.value); if (n >= 0 && boxes[i].value) boxes[n].focus(); else if (n < 0) go.click(); }); if (rule) { if (i < 2) f.append(el("em", null, i ? "x +" : "y =")); lb.append(el("span", null, nm), x); } else lb.append(el("span", null, nm), x, el("i", null, un || "")); f.append(lb); boxes.push(x); }); let at = Math.max(0, boxes.findIndex((b) => !b.of)); foot.append(f);   // in the foot, so a long problem or a miss never pushes the answer out of sight
            const keys = el("div", "pkkeys"), press = (k) => { const x = boxes[at]; U.sfx("tap"); if (k === "back") x.value = x.value.slice(0, -1); else if (k === "next") do at = (at + 1) % boxes.length; while (boxes[at].of); else x.value = clean(x.value + k); err.hidden = true; boxes[at].focus({ preventScroll: true }); };
            const many = boxes.filter((b) => !b.of).length > 1, plain = g === "bank"; if (plain && !many) keys.classList.add("four"); for (const k of plain ? (many ? ["7", "8", "9", "−", "back", "4", "5", "6", "0", "1", "2", "3", "next"] : ["7", "8", "9", "back", "4", "5", "6", "−", "1", "2", "3", "0"]) : ["7", "8", "9", K0.keys[0], "back", "4", "5", "6", ".", K0.keys[1], "1", "2", "3", "0", ...(many ? ["next"] : [])]) { const b = btn("pkkey" + (k === "back" || k === "next" ? " act" : "") + ((plain ? many && (k === "0" || k === "next") : k === "0" && !many) ? " wide" : ""), k === "back" ? "⌫" : k === "next" ? "Next" : k, () => press(k)); b.setAttribute("aria-label", { back: "Delete", "√": "Square root", "π": "Pi", "/": "Divided by", "°": "Degrees", "%": "Percent", "+": "Plus", ".": "Decimal point", "−": "Negative", next: "Next box" }[k] || k); b.tabIndex = -1; b.addEventListener("pointerdown", (e) => e.preventDefault()); keys.append(b); } foot.append(keys);
        } else {
            const f = el("div", "pktiles"); t.from.forEach((p, i) => { const b = btn("pktile", null, () => { sel = i; cur = placed[i]; tiles(); if (canvas) canvas.focus({ preventScroll: true }); }); b.append(el("span", null, t.names[i] + " " + R.pt(p)), el("b")); f.append(b); }); body.append(el("p", "pkhint", t.ask)); foot.append(f); if (t.squad) body.append(btn("pkagain", "Watch the blue squad again", () => { if (!busy) squad(true); })); f.id = "pktiles";
        }
        const tool = el("div", "pktools"); if (t.g !== "field" && U.pad) tool.append(btn("pkpadb", "Work it out", () => paper())); tool.append(go); foot.append(err, tool); card.replaceChildren(head, body, foot); card.classList.toggle("again", !!S.tr); root_.classList.remove("end"); if (t.g === "field") tiles(); fit(); if (t.squad && !again && stage) squad(true);
        say((S.tr ? "Not yet. " + S.say + " One more try. " : "") + t.say + (t.aloud ? " " + t.aloud : "")); focusIn();
    }
    /** A box they fill by tapping one of a few words. It answers like an input: value is "" or the number of the word. */
    function choice(nm, words, i, was) { const x = el("div", "pkpick"), l = words.map((w, j) => { const b = btn("pkway", w, () => { x.value = String(j); U.sfx("tap"); const e = card.querySelector(".pkerr"); if (e) e.hidden = true; const n = boxes.find((q) => !q.value); if (n) n.focus({ preventScroll: true }); }); return b; }); let v = ""; Object.defineProperty(x, "value", { get: () => v, set(n) { v = String(n); l.forEach((b, j) => { b.setAttribute("aria-pressed", String(v === String(j))); }); } }); x.of = words; x.focus = (o) => l[Math.max(0, +v || 0)].focus(o); x.setAttribute("role", "group"); x.setAttribute("aria-label", nm); x.append(...l); x.value = was; boxes[i] = x; return x; }
    let x0 = [], bad0 = -1, redo0 = null, fixed = []; const clean = (v) => { const c = K0.one; let s = K0.map(String(v)).replace(/-/g, "−").replace(K0.ok, ""); if (g !== "key" && s.lastIndexOf("−") > 0) s = s[0] + s.slice(1).replace(/−/g, ""); const i = s.indexOf(c); if (i >= 0) s = s.slice(0, i + 1) + s.slice(i + 1).split(c).join(""); return s.slice(0, 9); };
    const focusIn = () => { if (!root_.isConnected || (matchMedia && matchMedia("(pointer: coarse)").matches && g !== "field")) return; try { (g !== "field" ? boxes.find((b) => !b.value) || boxes[0] : canvas).focus({ preventScroll: true }); } catch (e) { /* ok */ } };
    function paper(off) { const on = !off && work.hidden; work.hidden = !on; if (on) { if (!work.firstChild) { const h = el("div", "wbpaper ppaper"); h.id = "padhost"; h.append(el("p", "ptag", "Work it out here. Nobody grades this.")); work.append(h); U.pad.mount(h); } } const b = card.querySelector(".pkpadb"); if (b) { b.textContent = on ? K0.back : "Work it out"; b.setAttribute("aria-expanded", String(on)); } }

    /* ---------- the field: send the runners ---------- */
    function tiles() { const f = card.querySelector("#pktiles"); if (!f) return; [...f.children].forEach((b, i) => { b.classList.toggle("on", i === sel); b.classList.toggle("set", !!placed[i]); b.setAttribute("aria-pressed", String(i === sel)); b.lastChild.textContent = t.names[i] + "′ " + (placed[i] ? R.pt(placed[i]) : "(  ,  )"); }); const go = card.querySelector(".pkgo"); if (go) go.classList.toggle("off", placed.some((p) => !p)); }
    function send(p) {
        if (busy || !t || t.g !== "field" || S.done) return; const there = placed.findIndex((q, i) => i !== sel && q && far(q, p) < 0.1); if (there >= 0) { sel = there; tiles(); return; }
        const i = sel, k = people.get("run" + i), a = k ? k.spot : t.from[i]; placed[i] = p; U.sfx("tap"); say(t.names[i] + " prime, " + R.pt(p)); if (k) jogTo(k, a, p, "run" + i); tag("to" + i, t.names[i] + "′", p, { head: 1, cls: "you" }); fixed[i] = true; const n = placed.findIndex((q, j) => !q || (S.tr && !fixed[j])); if (n >= 0) sel = n; tiles(); draw();   // on to the next one: nobody sent yet, or, after a miss, one that was off
    }
    function field(c) {
        const spotAt = (e) => { if (!stage || busy || !t || S.done) return null; const r = c.getBoundingClientRect(), p = stage.pick(e.clientX - r.left, e.clientY - r.top); if (!p) return null; const q = [Math.round(p[0]), Math.round(p[1])]; return Math.abs(p[0]) > 8.6 || Math.abs(p[1]) > 5.6 || Math.abs(q[0]) > 8 || Math.abs(q[1]) > 5 ? null : q; };
        c.addEventListener("pointermove", (e) => point(spotAt(e))); c.addEventListener("pointerdown", (e) => { if (busy) { hurry = 4; return; } point(spotAt(e)); }); c.addEventListener("pointerleave", () => point(null)); c.addEventListener("pointerup", (e) => { const p = spotAt(e); if (p && e.button <= 0) { cur = p; send(p); } if (e.pointerType !== "mouse") point(null); });
        c.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (busy || !t || S.done) return; if (d) { e.preventDefault(); const b = cur || [0, 0]; cur = cur ? [clamp(b[0] + d[0], -8, 8), clamp(b[1] + d[1], -5, 5)] : b; point(cur); say(R.pt(cur)); } else if ((e.key === "Enter" || e.key === " ") && cur) { e.preventDefault(); if (placed.every(Boolean) && placed.some((p) => p && far(p, cur) < 0.1)) { const go = card.querySelector(".pkgo"); if (go) go.focus(); return; } send(cur); } }); c.addEventListener("blur", () => point(null));
    }
    /** Where the pointer is on the grid, and its coordinates. The same everywhere on the field, right or wrong. */
    function point(p) { hover.hidden = spot.hidden = !p || !stage; if (!p || !stage) return; const [x, y] = stage.project(p), [x1] = stage.project([p[0] + 0.36, p[1]]), [, y1] = stage.project([p[0], p[1] + 0.36]); spot.style.cssText = "left:" + x + "px;top:" + y + "px;width:" + (x1 - x) * 2 + "px;height:" + (y - y1) * 2 + "px"; hover.textContent = R.pt(p); hover.style.left = x + "px"; hover.style.top = y - 26 + "px"; }

    /* ---------- Shoot, or Run the play ---------- */
    async function fire(err, go) {
        if (busy || dead || S.done) return; const r = t.g !== "field" ? boxes.map((b) => b.value).join() : placed.map((p) => (p ? p.join() : "")).join(" ").trim(), lv0 = (S.cl[S.std[S.ks.indexOf(t.k)]] || {}).lv || 1, a = R.answer(S, r, new Date().toISOString().slice(0, 10));
        if (a.nudge) { err.textContent = a.say; err.hidden = false; U.sfx("tap"); focusIn(); return; }
        x0 = boxes.map((b) => b.value); bad0 = a.bad == null ? boxes.length - 1 : a.bad; redo0 = a.redo || null; keep(); if (a.first) { try { U.answered(a.i, a.ok, { first: true, lv: a.lv }); } catch (e) { console.error(e); } } if (U.send) U.send(); busy = true; point(null); paper(true); go.disabled = true; card.classList.add("off"); const my = turn;
        try { if (show) { if (stage) await show.act(a, g === "fast" || g === "keeper" ? typedRead(x0) : g === "serve" || g === "stripe" ? typedAim(x0) : g === "bank" ? typedBank(x0) : typedMore(t, x0)); } else if (t.g === "hoop") await shoot(a); else await run(a); } catch (e) { if (my === turn) console.error(e); } if (dead || (my !== turn && stage)) { if (dead) return; } card.classList.remove("off"); hurry = 1; if (!a.ok && !a.shown) { if (a.at) sel = Math.max(0, a.at.findIndex((x) => !x)); fixed = a.at || []; ask(true); return; } over(a, lv0);
    }
    /** What they typed, as a number. */
    const typed = () => { const v = R.read(x0[x0.length - 1]); return v ? v.v : 0; };
    /** The ball goes from a toward b, exactly len meters, starting h0 high and ending h1 high. */
    function fly(a, b, len, h0, h1) { const L = Math.min(len, 34), e = along(a, b, L), top = 70 + L * 17; return tween(clamp(480 + L * 62, 480, 1900), (u) => { stage.ball([a[0] + (e[0] - a[0]) * u, a[1] + (e[1] - a[1]) * u, h0 + (h1 - h0) * u + top * 4 * u * (1 - u)], u * L * 2.4); }); }
    async function bounce(p, h) { await tween(200, (u) => stage.ball([p[0], p[1], h + (11 - h) * u * u], 0)); await tween(330, (u) => stage.ball([p[0], p[1], 11 + 46 * 4 * u * (1 - u)], u * 2)); await tween(230, (u) => stage.ball([p[0], p[1], 11 + 16 * 4 * u * (1 - u)], u)); }
    async function shoot(a) {
        if (!stage) return; const me = people.get("you"), T = t.to, len = typed(), mate = t.who ? people.get(t.who) : null; let from = t.from; untag(/^(leg|land)/); stage.marks([]);
        if (a.bad === 0 || a.bad === 1) { me.pose("oops"); U.sfx("miss"); draw(); await wait(500); return; }
        if (t.fly) {   // walk to where they said, then the shot that is always as long
            const line = t.colX != null, want = line ? len : T[1] - len; from = [t.from[0], clamp(want, -4.6, line ? 10.6 : T[1])]; stage.ball(null); const s = me.spot; if (line && far(s, from) > 0.1) await jogTo(me, s, [t.colX, s[1]]); await jogTo(me, me.spot, from); tag("you", Math.abs(want - from[1]) < 0.01 ? youAt(from) : "You", from, { head: 1, cls: "you" }); me.at(from, T);
        }
        const path = t.via ? [from, t.via, T] : [from, T], go = t.fly || len; me.at(from, path[1]); await tween(260, (u) => { me.pose(["hold", "ready", ease(u)]); stage.ball([...near(from, path[1], 0.22), 62 - 14 * u]); }); await tween(190, (u) => { me.pose(["ready", "shoot", ease(u)]); stage.ball([...near(from, path[1], 0.2), 48 + 76 * u]); }); U.sfx("jump2");
        const seg = far(path[0], path[1]), first = t.via ? Math.min(go, seg) : go, whole = a.ok || (t.via && go >= seg - 1e-6), aim = path[1], hoop = !t.who;
        if (a.ok && !t.via) { await fly(from, aim, far(from, aim), 124, hoop ? R0 + 6 : 64); if (hoop) await swish(); else { mate.pose("cheer"); stage.ball([...near(aim, from, 0.2), 64]); U.sfx("right"); draw(); } me.pose("cheer"); }
        else if (t.via) {
            await fly(from, aim, first, 124, whole ? 64 : 11); if (!whole) { await land(along(from, aim, first), go); }
            else { mate.at(aim, T); await tween(200, (u) => { mate.pose(["catch", "ready", u]); stage.ball([...near(aim, T, 0.2), 64 - 12 * u]); }); await tween(190, (u) => { mate.pose(["ready", "shoot", ease(u)]); stage.ball([...near(aim, T, 0.2), 52 + 72 * u]); }); U.sfx("jump2"); if (a.ok) { await fly(aim, T, far(aim, T), 124, R0 + 6); await swish(); me.pose("cheer"); mate.pose("cheer"); } else { const rest = Math.max(0.2, go - seg); await fly(aim, T, rest, 124, 11); await land(along(aim, T, Math.min(rest, 34)), go); } }
        } else { await fly(from, aim, go, 124, 11); await land(along(from, aim, Math.min(go, 34)), t.fly || len); }
        if (!a.ok) { me.pose("oops"); if (mate) mate.pose("ready"); U.sfx("miss"); triangle(from, false); draw(); await wait(350); } else { me.pose("cheer"); triangle(t.from, true); draw(); await wait(420); }
        if (a.shown) { await wait(500); await showShot(me, mate); }
    }
    const R0 = 183, youAt = ([x, y]) => { const v = Math.round(y * 10) / 10; return "You " + (Math.abs(v - y) < 1e-9 ? "" : "≈ ") + "(" + R.num(x) + ", " + R.num(v) + ")"; };
    async function swish() { const [x, y] = R.HOOP; U.sfx(S.st > 2 ? "streak" : "right"); await tween(230, (u) => stage.ball([x, y, R0 + 6 - 60 * u], u)); await bounce([x, y], R0 - 54); }
    async function land(p, len) { tag("land", len > 34 ? meters(len) + ": gone!" : meters(len), p, { dy: 26, cls: "miss", keep: true }); draw(); await bounce(p, 11); }
    /** After the shot: the corner it was worked out from. all: with its lengths (only once the answer is known). */
    function triangle(from, all) {
        const M = [], leg = (P, Q, i, lens) => { const C = t.fly ? [P[0], Q[1]] : [Q[0], P[1]]; M.push({ k: all ? "line" : "dash", a: P, b: C, c: WHITE, w: 9 }, { k: all ? "line" : "dash", a: C, b: Q, c: WHITE, w: 9 }, { k: "dash", a: P, b: Q, c: AMB, w: 10 }, { k: "corner", a: C, b: P, d: Q, c: WHITE }); if (all) { const [ax, up, c] = lens, h = mid(P[1] === C[1] ? P : Q, C), v = mid(P[0] === C[0] ? P : Q, C); tag("leg a" + i, ax + " m", h, { cls: "leg", dy: 15 }); tag("leg b" + i, up + " m", v, { cls: "leg", dx: (C[0] >= (P[0] + Q[0]) / 2 ? 1 : -1) * 30 }); tag("leg c" + i, c + " m", mid(P, Q), { cls: "hyp" }); } };
        if (t.via) { const s = t.parts, [p, k, h] = [t.from, t.via, t.to]; leg(p, k, 0, [Math.abs(p[0] - k[0]), Math.abs(p[1] - k[1]), s[0]]); leg(k, h, 1, [Math.abs(k[0] - h[0]), Math.abs(k[1] - h[1]), s[1]]); } else if (Math.abs(from[1] - t.to[1]) > 0.2 && from[1] < t.to[1] + 20) leg(from, t.to, 0, t.fly ? [t.legs[0], root(Math.round(t.legs[1] ** 2)), t.fly] : [t.legs[0], t.legs[1], root(t.s || t.n * t.n)]); stage.marks(M); if (all) apart();
    }
    /** A side's length never sits on somebody's name: it slides away from it, the way it already leans. */
    function apart() {
        const box = (q) => { const [x, y] = q.head ? stage.head(q.p) : stage.project(q.p, q.h), w = (q.e.offsetWidth || 50) / 2 + 3, h = (q.e.offsetHeight || 26) / 2 + 2; return [x + q.dx - w, y + q.dy - h, x + q.dx + w, y + q.dy + h]; }, hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], all = [...label.entries()].filter(([k]) => !/^tick/.test(k)), still = all.filter(([k]) => !/^leg/.test(k)).map(([, q]) => box(q));
        for (const [k, q] of all.filter(([x]) => /^leg/.test(x)).sort()) { const d0 = [q.dx, q.dy], ways = /^leg a/.test(k) ? [[0, 1], [0, -1], [1, 0], [-1, 0]] : [[Math.sign(q.dx) || 1, 0], [-(Math.sign(q.dx) || 1), 0], [0, -1], [0, 1]]; let ok = !still.some((b) => hit(box(q), b)); for (let i = 1; i <= 9 && !ok; i++) for (const [x, y] of ways) { q.dx = d0[0] + x * i * 12; q.dy = d0[1] + y * i * 12; if (!still.some((b) => hit(box(q), b))) { ok = true; break; } } if (!ok) [q.dx, q.dy] = d0; still.push(box(q)); }
    }
    /** The second miss: this is how far it was. */
    async function showShot(me, mate) { untag(/^land/); stage.ball(null); if (t.fly) { await jogTo(me, me.spot, t.from); tag("you", youAt(t.from), t.from, { head: 1, cls: "you" }); me.at(t.from, t.to); } me.pose("stand"); if (mate) mate.pose("catch"); triangle(t.from, true); stage.ball([...near(t.from, t.via || t.to, 0.22), 62]); draw(); await wait(300); }

    async function run(a) {
        if (!stage) return; const L = t.names, kids = t.from.map((_, i) => people.get("run" + i)), keeper = people.get("keeper"); jobs.forEach((j) => { j.u = 1; j.fn(1); jobs.delete(j); j.ok(); }); kids.forEach((k, i) => k.at(placed[i], [0, 0]).pose("ready")); const pass = (p, q, h = 10) => tween(clamp(260 + far(p, q) * 95, 300, 1100), (u) => stage.ball([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, 10 + (h - 10) * u + 14 * Math.sin(Math.PI * u)], far(p, q) * u * 6));
        const kick = async (k, to) => { k.at(k.spot, to); await tween(150, (u) => k.pose(["ready", "kick", ease(u)])); U.sfx("jump2"); setTimeout(() => { if (!dead) { k.pose("ready"); } }, 260); };
        if (a.ok) {
            let b = [0, 0]; for (let i = 0; i < kids.length; i++) { await pass(b, kids[i].spot); b = kids[i].spot; await kick(kids[i], i + 1 < kids.length ? kids[i + 1].spot : [8, 0]); }
            const net = [8.6, b[1] >= 0 ? -1.1 : 1.1]; await Promise.all([pass(b, net, 62), tween(520, (u) => keeper.at([7.75, (b[1] >= 0 ? 0.9 : -0.9) * u], [0, 0]).pose("keep"))]); U.sfx(S.st > 2 ? "streak" : "right"); kids.forEach((k) => k.pose("cheer")); keeper.pose("oops"); marksNow(t.from.map((p, i) => ({ k: "arrow", a: p, b: placed[i], c: AMB }))); kids.forEach((k, i) => tag("to" + i, L[i] + "′ " + R.pt(placed[i]), placed[i], { head: 1, cls: "you" })); await wait(520); return;
        }
        U.sfx("miss"); kids.forEach((k) => k.pose("oops")); draw(); await wait(500); if (!a.shown) { kids.forEach((k) => k.pose("ready")); draw(); return; }
        let b = [0, 0]; for (const p of t.to) { await pass(b, p); b = p; await wait(140); } const M = []; t.stops.slice(1, -1).forEach((l) => l.forEach((p, i) => { M.push({ k: "ring", a: p, c: WHITE, r: 16 }, { k: "arrow", a: t.from[i], b: p, c: WHITE, w: 4 }); })); const last = t.stops[t.stops.length - 2]; t.to.forEach((p, i) => { M.push({ k: "ring", a: p, c: SKY }, { k: "arrow", a: last[i], b: p, c: SKY }); }); marksNow(M); await Promise.all(kids.map((k, i) => jogTo(k, placed[i], t.to[i], "run" + i))); kids.forEach((k, i) => { k.pose("stand"); tag("to" + i, L[i] + "′ " + R.pt(t.to[i]), t.to[i], { head: 1, cls: "blue" }); }); draw(); await wait(200);
    }

    /* ---------- how it went ---------- */
    function over(a, lv0) {
        busy = false; chips(); const ok = a.ok, first = ok && a.first, box = el("div", "pkover " + (ok ? "good" : "show")), lv = (S.cl[S.std[a.i]] || {}).lv || 1, set5 = S.set.length >= R.SET, n = S.set.filter((x) => x === 2).length;
        box.append(el("h2", null, ok ? ({ pace: "Right beside them!", key: t.tape ? "Taped!" : "Painted!", field: "Goal!", serve: t.hoops && t.hoops.length > 1 ? "Through every hoop!" : "Right through the hoop!", stripe: "What a pass!", fast: t.form !== "rule" ? "Caught!" : t.gap ? "Never caught!" : "Side by side!", keeper: "You read it right!", bank: "In the cup!" }[t.g] || (t.who && !t.via ? "Right on target!" : "Swish!")) : "Here's how it works")); if (!ok) box.append(word("p", "pkwas", a.say.replace(/ (Work out|Check) [^.]* again\.$/, ""))); if (ok && a.note) box.append(word("p", "pkwas", a.note)); t.how.forEach((h) => box.append(word("p", "pkhow", h)));
        box.append(el("p", "pknote", first ? (lv > lv0 ? "You moved up to level " + lv + "." : S.st > 1 ? S.st + " in a row on the first try." : "Right on the first try.") : ok ? "Got it on the second try. You'll see one more like it, with new numbers." : "Nothing is taken away. You'll get one like it with new numbers.")); if (set5) box.append(el("p", "pkset", "That's " + R.SET + ". " + n + " of " + R.SET + " on the first try."));
        const go = btn("pbtn go pkgo", set5 ? "Play " + R.SET + " more" : "Next", () => { R.onward(S); keep(); ask(); }), foot = el("div", "pkfoot"), tool = el("div", "pktools"); if (set5) tool.append(btn("pkpadb", "I'm done", () => U.leave())); tool.append(go); foot.append(tool); const b = el("div", "pkbody"); b.append(box); card.replaceChildren(b, foot); root_.classList.add("end"); say((ok ? "Right. " : "Not this time. " + a.say + " ") + t.how.join(" ")); try { go.focus({ preventScroll: true }); } catch (e) { /* ok */ } if (first && S.st > 0 && S.st % 5 === 0 && U.confetti && !quiet) U.confetti(40);
    }

    /* ---------- the first time here ---------- */
    function intro() { const c = el("section", "pkintro pkglass"), w = el("div"); c.setAttribute("role", "dialog"); c.setAttribute("aria-label", "How to play " + D.t); w.append(el("h1", null, D.t), ...D.how.map((x) => el("p", null, x))); const b = btn("pbtn go", "Start", () => { U.store.set("seen", "1"); c.remove(); card.inert = false; U.sfx("start"); focusIn(); if (t && t.squad) squad(true); }); w.append(b); c.append(w); card.inert = true; root_.append(c); setTimeout(() => { try { b.focus({ preventScroll: true }); } catch (e) { /* ok */ } }, 60); }

    root_.classList.add("wait"); root_.append(view, bar, card, work, live); sound(); view.addEventListener("pointerdown", () => { if (busy) hurry = 4; }); view.append(el("p", "pkload", K0.walk));
    setTimeout(() => { if (dead) return; ask(); if (typeof ResizeObserver === "function") { ro = new ResizeObserver(() => fit()); ro.observe(root_); } if (!U.store.get("seen")) intro(); open(false).catch((e) => { console.error(e); }); }, 0);
    return { el: root_, state: () => ({ S }), view() {}, stop() { if (dead) return; dead = shut = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); jobs.clear(); keep(); if (stage) stage.end(); stage = null; if (U.pad) U.pad.clear(); if (U.RA && U.RA.stop) U.RA.stop(); }, _: { get t() { return t; }, get S() { return S; }, get busy() { return busy; }, get stage() { return stage; } } };
}
