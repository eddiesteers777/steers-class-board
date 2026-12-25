/* ==========================================
   Anchor Board — Cloudstead: going over a missed one with the class, on the board. Dec 24 2026.
   Loaded only when the teacher puts one up. js/steadTeach.js decides what the board may know at each step (d.rt); this draws it:
   a blueprint is the same 3D sheet the students build on (js/steadDraft.js), beside the words; a question from Build anything is a big
   card with its choices or its steps (js/stepPlayer.js). The sheet floats above the class's own islands, and the camera flies up to it.

   Nobody is named here, and a build with a mistake in it is always the game's own. js/steadStage.js owns the picture and the camera.
========================================== */
import * as BP from "./steadPrints.js?v=8";
import * as TE from "./steadTeach.js?v=5";
import * as B from "./steadBlocks.js?v=2";
import { planIsland } from "./steadPlans.js?v=2";
import { drafting } from "./steadDraft.js?v=10";
import { withFigures } from "./figures.js?v=4";
import { createStepPlayer } from "./stepPlayer.js?v=6";

const { W, H, MID, GROUND } = B, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, CALM = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const AT = [0, 64, 40], X0 = MID - 6, Z0 = MID + 6, Y0 = GROUND + 1, UP_S = 1.1;   // where the sheet's middle floats; how long a build takes to go up, in seconds
const tall = (t, n) => (t.dig ? (n ? Math.abs(n) + (n < 0 ? " below 0" : " above 0") : "0") : n ? n + " tall" : "empty"), cap = (s) => (/^[a-z]{2}/.test(s) ? s[0].toUpperCase() + s.slice(1) : s);   // a word, never the y of an equation

/** The sheet in the sky. view: js/steadView.js. box: the board's picture, which the height labels sit on. */
export function makeSheet(view, box) {
    const { T } = view, all = new T.Group(), world = view.world({ w: W, h: H }, { bare: true }), island = planIsland(20), G = { extra: {}, over: false, paused: () => false }, st = { ks: ["fn"], tk: [0, 1, 1], tn: 0, bd: 0, n: 99, of: 0 }, tags = el("div", "rttags");
    all.position.set(AT[0] - MID, AT[1] - GROUND, AT[2] - MID); view.scene.add(all); all.add(world.group); box.append(tags); const plain = (t, c, x) => el(t, c, x), bp = drafting({ U: { el, btn: (c, x) => el("button", c, x), mathEl: plain, RA: null, sfx() {} }, G, S: () => st, icon: () => el("i"), host: { a: null } }); bp.attach({ T, scene: all }); view.ren.outputColorSpace = T.SRGBColorSpace;   // as on a Chromebook, so the sheet is the same blue
    let key = "", t = null, laid = null, goal = [], drawn = -1, went = 0, cam = null, list = [], tops = 0;
    const put = (u, v, h) => (t.type === "pts" ? [MID + u, Y0 + h, MID - v] : [X0 + u, Y0 + h, Z0 - v]), mine = () => t.slots.filter((s) => s.h == null);
    /** How much of a build there is to do: heights count each block. */
    const size = () => (t.type === "tow" ? goal.reduce((a, h) => a + Math.abs(h || 0), 0) : goal.length), done0 = () => (t.type === "tow" ? Math.max(0, ...goal.map((h, i) => Math.abs((h || 0) - (had[i] || 0)))) : goal.length); let had = [];
    /** The build so far: towers all rise together, blocks go down one after another. */
    const part = (n) => (t.type === "tow" ? goal.map((h, i) => { const w = had[i] || 0; if (h == null) return null; const k = Math.min(Math.abs(h - w), n); return w + Math.sign(h - w) * k; }) : goal.slice(0, n));
    function lay(n) { drawn = n; const a = laid.slice(); if (size()) bp.fill(a, part(n)); world.set(a); }
    /** d: what the board was told (js/steadTeach.js boardOf). */
    function set(d) {
        const fin = d.w === "try", k = [d.w, d.k, d.lv, d.sd, d.at, d.bad || "", d.up == null ? "" : d.up].join("|"); if (k === key) return; const same = t && key.split("|").slice(1, 4).join() === [d.k, d.lv, d.sd].join(); key = k;
        st.ks = [d.k]; st.tk = [0, d.lv, d.sd]; st.tn++; const T1 = BP.task(d.k, d.lv, d.sd), up = d.at === 2, l = up ? TE.cellsOf(T1, T1.want) : null, was = same && up && had.up ? goal : []; t = T1; const right = fin ? TE.cellsOf(T1, T1.want) : d.bad ? TE.cellsOf(T1, d.bad) : l;
        goal = (d.at || fin ? right : null) || []; if (up && d.up && t.type === "tow") goal = goal.map((h, i) => (i < d.up ? h : null)); had = t.type === "tow" ? was : []; had.up = up;
        laid = island.slice(); bp.pose(laid, { last: d.bad || "", done: fin || (up && !d.up) }); went = CALM || fin || !size() ? 1 : 0; lay(went ? 1e6 : 0); label();
        tops = Math.max(t.type === "tow" ? 4 : 1, ...(t.type === "tow" ? goal.concat(t.slots.map((s) => s.h || 0)) : goal.map((c) => c[2] + 1).concat((t.given || []).map((c) => c[2] + 1))));
    }
    /** How tall each tower is, over the tower: the ones that were given, and the ones built so far. */
    function label() {
        tags.textContent = ""; list = []; if (t.type !== "tow") return; const m = mine(); t.slots.forEach((s) => { const h = s.h != null ? s.h : goal[m.indexOf(s)]; if (h == null) return; const e = el("b", "rtn" + (s.h != null ? " gv" : ""), BP.num(h)); tags.append(e); list.push({ e, s, h, i: s.h != null ? -1 : m.indexOf(s) }); });
    }
    /** The corners of everything that has to be in the picture. */
    function corners() {
        const l = [], box = (u0, v0, u1, v1, h) => { for (const u of [u0, u1]) for (const v of [v0, v1]) for (const y of [0, h]) { const [x, , z] = put(u, v, 0); l.push([x, Y0 + y, z + 1]); } };
        if (t.type === "pts") box(-BP.HALF - 1.2, -BP.HALF - (t.extra ? 2.6 : 0.8), BP.HALF + 2, BP.HALF + 2, 0);
        else if (t.type === "tow") { const u = t.slots.map((s) => s.u), v = t.slots.map((s) => s.v); box(Math.min(0, ...u) - 0.3, (t.dig ? 0.1 : Math.min(...v) - 3.4), Math.max(12, ...u) + 1.3, Math.max(...v) + 1.5, Math.max(t.dig ? 4 : 7, tops) + (t.dig ? 0.8 : 1.6)); if (t.dig) for (const x of [0, 12]) { const [a, , z] = put(x, Math.min(...v) - 1, 0); l.push([a, Y0 - 5, z]); } }
        else { box(-0.3, -0.6, 13.3, 13.3, 0.2); box(1, 1, 12, 10, Math.max(1, tops)); } return l;
    }
    /** Where the camera goes so all of that just fits between the title and the steps. */
    function look(dt) {
        const w = box.clientWidth || 1, h = box.clientHeight || 1, q = t.type === "tow" ? (t.dig ? 0.7 : 0.4) : t.type === "pts" ? 1.12 : t.areas.every((x) => x.h === 1) ? 1.02 : 0.7, ty = Math.tan((view.cam.fov * Math.PI) / 360), tx = (ty * w) / h, f = [0, -Math.sin(q), -Math.cos(q)], u = [0, Math.cos(q), -Math.sin(q)];
        const strip = box.querySelector(".rdstrip"), ttl = box.querySelector(".sdttl"), hi = 1 - (2 * (ttl && !ttl.hidden ? ttl.offsetTop + ttl.offsetHeight * (t.type === "tow" ? 0.7 : 1) : 12)) / h, lo = -1 + (2 * (strip && !strip.hidden ? h - strip.offsetTop + 10 : 16)) / h; let L = 1e9, R = -1e9, D = 1e9, U = -1e9;
        for (const [px, py, pz] of corners()) { const x = px, y = py * u[1] + pz * u[2], z = py * f[1] + pz * f[2]; R = Math.max(R, x - 0.95 * tx * z); L = Math.min(L, x + 0.95 * tx * z); U = Math.max(U, y - hi * ty * z); D = Math.min(D, y - lo * ty * z); }
        const cz = Math.min((L - R) / (1.9 * tx), (D - U) / ((hi - lo) * ty)), cx = (R + 0.95 * tx * cz + L - 0.95 * tx * cz) / 2, cy = (U + hi * ty * cz + D + lo * ty * cz) / 2, p = [cx + all.position.x, cy * u[1] + cz * f[1] + all.position.y, cy * u[2] + cz * f[2] + all.position.z];
        const k = cam ? 1 - Math.exp(-dt * 3.4) : 1; if (!cam) cam = { p, q }; else { cam.p = cam.p.map((v, i) => v + (p[i] - v) * k); cam.q += (q - cam.q) * k; } return { p: cam.p, l: [cam.p[0], cam.p[1] - Math.sin(cam.q) * 10, cam.p[2] - Math.cos(cam.q) * 10] };
    }
    const v3 = new T.Vector3();
    return {
        set, look, show(on) { all.visible = on; tags.hidden = !on; if (!on) { cam = null; key = ""; } }, get up() { return all.visible; }, get done() { return went >= 1; }, get t() { return t; },
        /** One frame: the build goes up, and the labels stay over their towers. here: the camera has arrived. */
        frame(dt, here) {
            bp.light(view.now); if (went < 1 && here) { went = Math.min(1, went + dt / UP_S); const n = Math.ceil(done0() * went); if (n !== drawn) lay(n); if (went >= 1) burst(); }
            for (const x of list) { const now = x.i < 0 ? x.h : (part(went >= 1 ? 1e6 : drawn)[x.i] || 0), [a, b, c] = put(x.s.u, x.s.v, Math.max(0, now)); v3.set(a + 0.5, b + 0.25, c + 0.5).add(all.position).project(view.cam); const s = "translate(-50%,-100%) translate(" + (((v3.x + 1) / 2) * box.clientWidth).toFixed(1) + "px," + (((1 - v3.y) / 2) * (box.querySelector("canvas").clientHeight || 1)).toFixed(1) + "px)"; if (x.at !== s) x.e.style.transform = x.at = s; const on = here && (x.i < 0 || went >= 1 || !!had[x.i]); if (x.on !== on) { x.on = on; x.e.classList.toggle("on", on); } }
        },
        world, stop() { bp.stop(); world.stop(); view.scene.remove(all); tags.remove(); },
    };
    function burst() { const l = t.type === "tow" ? mine().map((s, i) => (goal[i] ? [s.u, s.v, Math.max(0, goal[i])] : null)).filter((x, i) => x && !had[i]) : goal; if (key.split("|")[4] !== "2") return; l.filter((_, i) => i % Math.ceil(l.length / 10) === 0).forEach(([u, v, h]) => { const [x, y, z] = put(u, v, h); view.burst(x + 0.5 + all.position.x, y + 0.7 + all.position.y, z + 0.5 + all.position.z, 5, [[1, 0.85, 0.4], [1, 1, 0.9], [0.55, 0.8, 1]], { up: 4, out: 1.6, life: 0.9 }); }); }
}

/* ---------- the words beside it ---------- */
/** What a tower is called beside the picture: its label on the sheet, said in full. */
const called = (k, x) => (k === "rate" ? "x = " + x : k === "prop" ? "Tower " + x : /^[AB]$/.test(x) ? "Tower " + x : x);
const MADE = "Made by the game, not by a student.";
/** Words that are too long for the space get a little smaller, never cut off. */
/** An equation stays on one line: the headline gets smaller until it fits, and "x = 5" inside a sentence never breaks in two. */
function oneLine(box) {
    const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const x = n.data.replace(/(^|\s)([a-z]) = (?=\S)/gi, "$1$2\u00a0=\u00a0"); if (x !== n.data) n.data = x; }
    box.querySelectorAll(".rtf").forEach((e) => { const base = e.classList.contains("sm") ? 1.75 : 2.35; let k = 1; e.style.whiteSpace = "nowrap"; while (k > 0.6 && e.scrollWidth > e.clientWidth + 1) { k -= 0.05; e.style.fontSize = (base * k).toFixed(2) + "em"; } if (e.scrollWidth > e.clientWidth + 1) e.style.whiteSpace = ""; });
}
function fitIn(box, most) { Promise.resolve().then(() => { if (!box.isConnected) return; oneLine(box); let k = 1; while (k > most && (box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1)) { k -= 0.05; box.style.fontSize = k.toFixed(2) + "em"; } }); }
/** "f(1) = 2 × 1 + 3 = 5" in two parts, so the answers line up. */
const halves = (x) => { const i = x.lastIndexOf(" = "); return i < 0 ? [x, ""] : [x.slice(0, i), x.slice(i + 1)]; };
/** The right-hand side of the board. mathText: js/vaultCore.js. */
export function teachSide(d, mathText) {
    const s = el("div", "rtside"), M = (t, c, x) => { const e = el(t, c); e.append(withFigures(x, mathText)); return e; }, row = (a, b, cls) => { const r = el("p", cls || ""); r.append(M("span", null, a)); if (b) r.append(M("b", null, b)); return r; }, rows = (...l) => { const e = el("div", "rtl"); e.append(...l); return e; }, kind = (n) => M("p", "rtk", n + (d.std && !n.includes(d.std) ? " " + d.std : ""));
    if (d.w === "free") {
        s.append(kind("Question")); if (d.id === "ask") s.append(el("p", "rtbig", d.ch ? "Which one is right?" : "What's the answer?"), el("p", "rtsm", "Work it out first. Then we'll look at it together."));
        else if (d.at === 1) s.append(el("p", "rtbig", "This answer is wrong. What went wrong?"), rows(row(d.bad, "", "bad")), el("p", "rtsm", "More than one of us gave this answer."));
        else { s.append(el("p", "rtbig", d.a ? "The answer" : "Work it out")); if (d.a) s.append(M("p", "rtans", d.a)); else s.append(el("p", "rtq", "What comes next?")); } fitIn(s, 0.6); return s;
    }
    const t = BP.task(d.k, d.lv, d.sd), [big, rest] = TE.headOf(t), head = () => { s.append(kind(t.n)); big.forEach((x) => s.append(M("p", "rtf" + (big.length > 1 || x.length > 15 ? " sm" : ""), x))); }, mine = t.type === "tow" ? t.slots.filter((x) => x.h == null) : [];
    if (d.w === "try") {
        s.append(el("p", "rtk", "Your turn"), el("p", "rtbig", "Build one on your Chromebook."), el("p", "rtq", "It's the same idea with your own numbers. No points, so take your time.")); const c = el("div", "rtcount"), i = el("i"), u = el("u"); u.style.width = (d.of ? Math.round((100 * d.ok) / d.of) : 0) + "%"; i.append(u); c.append(el("b", null, d.ok + " of " + d.of), el("span", null, d.ok === 1 ? "has it" : "have it"), i); s.append(c);
        s.append(el("p", "rtk rtwas", "The one we did")); big.forEach((x) => s.append(M("p", "rtf sm", x))); t.how.split("\n").forEach((x) => s.append(M("p", "rtq q2", x))); fitIn(s, 0.6); return s;
    }
    head();
    if (d.id === "ask") s.append(M("p", "rtq", rest), el("p", "rtbig", TE.askOf(d.k)), el("p", "rtsm", "Work it out first. We'll build it together."));
    else if (d.at === 1) {
        if (!big.length) s.append(M("p", "rtq q2", rest)); s.append(el("p", "rtbig", d.why ? "What went wrong" : "This build has a mistake. What went wrong?")); if (d.why) s.append(M("p", "rtsay", d.why)); const h = t.type === "tow" ? TE.cellsOf(t, d.bad) : null;
        s.append(h ? rows(...mine.map((x, i) => row(called(d.k, x.t), tall(t, h[i])))) : rows(row(cap(BP.inWords(t, d.bad)), "")), el("p", "rtsm", MADE));
    } else {
        if (!big.length) s.append(M("p", "rtq q2", rest)); const l = d.how || [];
        if (d.up) { s.append(rows(...mine.map((x, i) => (i < l.length ? row(...halves(l[i]), i === l.length - 1 && l.length < mine.length ? "now" : "") : row(x.t, "?", "x"))))); } else { const h = t.type === "tow" ? TE.cellsOf(t, t.want) : null; s.append(M("p", "rtsay", l.join(" ")), rows(...(h ? mine.map((x, i) => row(called(d.k, x.t), tall(t, h[i]))) : [row(cap(BP.inWords(t, t.want)), "")]))); }
    }
    fitIn(s, 0.6); return s;
}

/* ---------- a question from Build anything ---------- */
let SP = null;   // the step player that is up: { k, n, host }. Kept while the board redraws, so a step isn't drawn twice
/** The card over the picture. */
export function teachCard(d, mathText) {
    const c = el("div", "rtcard"), M = (t, k, x) => { const e = el(t, k); e.append(withFigures(x, mathText)); return e; }, steps = d.walk || (d.lines && d.lines.length); c.append(M("div", "rtqq" + (steps ? " sm" : String(d.q).length < 70 && !/\[\[/.test(d.q) ? " lone" : ""), d.q));
    if (d.walk) {
        const n = d.walk.steps.length, k = d.q; if (!SP || SP.k !== k || SP.n !== n) { const host = el("div", "rtwork"), fresh = !!SP && SP.k === k && SP.n === n - 1, p = createStepPlayer(host, { steps: d.walk.steps, cols: d.walk.cols }, { big: true, controls: false }); SP = { k, n, host }; Promise.resolve().then(() => { if (fresh && n > 1 && !CALM) { p.go(n - 2, false); p.go(n - 1, true); } else p.go(n - 1, false); }); } c.append(SP.host); return c;
    }
    if (steps) { const l = el("div", "rtl big"); d.lines.forEach((x, i) => { const r = M("p", i === d.lines.length - 1 && !d.a ? "now" : "", x); r.prepend(el("i", null, String(i + 1))); l.append(r); }); c.append(l); fitIn(c, 0.5); return c; }
    if (d.ch) { const l = el("div", "rtchs"); d.ch.forEach((x, i) => { const r = M("p", d.a === x ? "ok" : d.at && d.bad === x ? "bad" : d.a ? "dim" : "", x); const L = "ABCDE"[i]; if (x.trim() !== L) r.prepend(el("i", null, L)); l.append(r); }); c.append(l); } fitIn(c, 0.5); return c;
}
