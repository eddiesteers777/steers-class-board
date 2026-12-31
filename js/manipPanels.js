/* ==========================================
   Anchor Board — the six math manipulative panels (Eddie, 2026-11-24: "more manipulatives on the board for me
   and the kids"). The model is js/manipCore.js; this file draws them and handles touch.

   Each is an ordinary board panel (js/panels.js buildPanel): on the shelf, floating, minimized to a live chip, sized
   from its corners, styled from its gear. What it shows is shared (tools.mt.<key>), so the board and the Remote match;
   a tap or a drag changes it on every screen.

   Built for a Promethean and a Chromebook: everything is drawn in SVG that grows with the panel, every control is a
   finger-sized button, and nothing is redrawn under a finger. Like the Find panel, each panel's DOM is one node kept
   between redraws of the board's panels, so a redraw never drops a drag, a half-typed equation or a spin in flight.
   A drag only moves things on this screen; the shared state is written once, when the finger lifts.
========================================== */
import * as M from "./manipCore.js?v=32";
import { makeCalc } from "./calcPanel.js?v=1";
import { makeGraph } from "./graphPanel.js?v=1";
import { makeAngle } from "./anglePanel.js?v=1";
import { makeFn } from "./fnPanel.js?v=14";
import { makeArea } from "./areaPanel.js?v=2";
import { makeNl } from "./nlPanel.js?v=3";
import { makeSys } from "./sysPanel.js?v=4";
import { makeScat } from "./scatPanel.js?v=1";
import { makeTape } from "./tapePanel.js?v=2";
import { makeVol } from "./volPanel.js?v=2";
import { makeSol } from "./solidPanel.js?v=2";
import { makeCirc } from "./circPanel.js?v=1";
import { makeRatio } from "./ratioPanel.js?v=1";
import { makeStory } from "./storyPanel.js?v=2";
import { makeCmp } from "./cmpPanel.js?v=1";
import { makeTot } from "./totPanel.js?v=1";
import { makePlane } from "./planePanel.js?v=7";
import * as PL from "./planeCore.js?v=5";
import { makeNlz } from "./nlzPanel.js?v=3";
import * as NZ from "./nlzCore.js?v=3";
import { guessFor, checkGuess } from "./guessCore.js?v=19";

let api = null;
const panels = new Map();
const NS = "http://www.w3.org/2000/svg";

export const MT_TITLES = { balance: "Equation balance", chance: "Chance lab", line: "Line explorer", xform: "Transformations", pyth: "Pythagorean squares", counters: "Integer counters", angle: "Angle explorer", fn: "Function machine", area: "Expression area model", nl: "Rational number line", sys: "Systems graph", scat: "Scatter plot", tape: "Tape diagram", vol: "Volume shapes", sol: "3D solids", circ: "Circle lab", ratio: "Ratio lab", story: "Story graph", cmp: "Compare functions", tot: "This or That", calc: "Basic calculator", sci: "Scientific calculator", graph: "Graphing calculator" , plane: "Plane explorer", nlz: "Number line zoom" };
export function mtBody(a, k) {
    api = a;
    let p = panels.get(k); if (!p) { p = MAKE[k](k); panels.set(k, p); }
    if (a.student) guard(p, k, a);
    const sig = JSON.stringify(M.mtOf(a.S.tools, k));   // only redraw when this panel's own state changed
    if (!p.busy && sig !== p.sig) { p.sig = sig; p.sync(); }
    if (p.backBtn) p.backBtn.hidden = !hand.ok() || !M.mtOf(a.S.tools, k).pl;
    return p.root;
}

/* ---------- Predict, then check (a student's own copy) ----------
   On a student's copy the answer starts hidden and the switches that show it are gone (class mt-ans). The student
   types a guess and taps Check; a right guess, or "Show me" after a miss, opens the answer in the tool. A new
   problem (new numbers, a moved point) hides it again. In a check-in, "Use as my answer" copies the guess into the
   answer box, so it reaches the teacher like any answer. Nothing here is saved or sent on its own. */
function guard(p, k, a) {
    const T = M.mtOf(a.S.tools, k);
    // the function machine's mystery stops being one once it's solved; keep the solved question (and its "Yes!") on screen
    const g = guessFor(k, T) || (k === "fn" && p.g && p.g.open && T.m === "mach" ? p.g.spec : null), key = g ? k + "|" + g.q + "|" + g.show : "";
    if (!p.g) p.g = makeGuess(p, k);
    const G = p.g;
    if (key !== G.key) { G.key = key; G.open = false; G.tries = 0; G.inp.value = ""; G.res.textContent = ""; G.res.dataset.tone = ""; }
    if (g && !G.open) g.lock(T);
    G.spec = g; G.api = a;
    p.root.classList.add("mt-stu"); p.root.classList.toggle("mt-lock", !!g && !G.open);
    G.box.hidden = !g;
    if (g) { G.q.textContent = g.q; G.inp.placeholder = "Your guess, like " + (g.ans.eg || "12"); G.more.hidden = G.open || G.tries < 1; G.use.hidden = !a.use || !G.inp.value.trim(); }
}
function makeGuess(p, k) {
    const box = h("div", "mt-guess"), q = h("p", "mt-gq"), f = h("form", "mt-row mt-gf"), inp = h("input", "mt-in mt-gin"), res = h("p", "mt-gres");
    inp.type = "text"; inp.autocomplete = "off"; inp.spellcheck = false; inp.maxLength = 60; inp.setAttribute("aria-label", "Your guess"); inp.id = "mtGuess-" + k;
    res.setAttribute("role", "status");
    const G = { box, q, inp, res, key: null, open: false, tries: 0, spec: null, api: null };
    const reveal = (txt, tone) => { G.open = true; if (G.spec) G.spec.open(M.mtOf(G.api.S.tools, k)); G.res.textContent = txt; G.res.dataset.tone = tone; G.api.push(); };
    f.onsubmit = (e) => {
        e.preventDefault(); if (!G.spec) return;
        const r = checkGuess(G.spec.ans, inp.value);
        if (r.ok) { reveal("Yes! " + G.spec.show, "green"); return; }
        if (r.read) G.tries++;
        res.textContent = r.msg; res.dataset.tone = r.read ? "amber" : ""; G.api.push();
    };
    const go = btn("Check", "mt-go", () => f.requestSubmit(), "Check my guess");
    const more = btn("Show me", "mt-gmore", () => reveal("The answer: " + G.spec.show + ". Now find why in the picture.", ""), "Show the answer");
    const use = btn("Use as my answer", "mt-guse", () => { if (G.api && G.api.use) { G.api.use(inp.value.trim()); res.textContent = "Copied into your answer box."; res.dataset.tone = ""; } }, "Put my guess in the answer box");
    inp.addEventListener("input", () => { use.hidden = !G.api || !G.api.use || !inp.value.trim(); });
    f.append(inp, go); box.append(q, f, res, h("div", "mt-row mt-gfoot")); box.lastChild.append(more, use);
    G.more = more; G.use = use;
    p.root.prepend(box);
    return G;
}

/* ---------- small helpers ---------- */
const st = (k) => M.mtOf(api.S.tools, k);
const save = () => api.push();
function h(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function btn(label, cls, fn, aria) { const b = h("button", "mt-b" + (cls ? " " + cls : "")); b.type = "button"; b.innerHTML = label; if (aria) { b.setAttribute("aria-label", aria); b.title = aria; } b.onclick = (e) => { e.stopPropagation(); fn(e); }; return b; }
function s(tag, attrs, parent) { const e = document.createElementNS(NS, tag); if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
function txt(parent, x, y, t, cls, extra) { const e = s("text", Object.assign({ x, y, class: cls || "" }, extra || {}), parent); e.textContent = t; return e; }
function svgPt(svg, e) { const m = svg.getScreenCTM(); if (!m) return { x: 0, y: 0 }; const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: q.x, y: q.y }; }
const clear = (e) => { while (e.firstChild) e.removeChild(e.firstChild); };
/** A drag that lives on this screen only: move() redraws locally, up() saves. */
function drag(p, target, { down, move, up }) {
    target.addEventListener("pointerdown", (e) => {
        if (e.button) return; if (down && down(e) === false) return;
        e.preventDefault(); e.stopPropagation(); p.busy = true;
        const mv = (ev) => { if (move) move(ev); };
        const end = (ev) => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", end); window.removeEventListener("pointercancel", end); p.busy = false; if (up) up(ev, ev.type === "pointercancel"); };
        window.addEventListener("pointermove", mv); window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end);
    });
}
/** The shell every panel shares: a note line that says what just happened, on this screen. */
function shell(k) {
    const root = h("div", "mt mt-" + k); root.dataset.key = k;
    root.addEventListener("pointerdown", (e) => e.stopPropagation());   // a touch inside never starts a panel drag
    const note = h("p", "mt-note"); note.setAttribute("role", "status");
    let nt = 0;
    const say = (t, tone) => { note.textContent = t || ""; note.dataset.tone = tone || ""; note.classList.toggle("on", !!t); clearTimeout(nt); if (t) nt = setTimeout(() => note.classList.remove("on"), 3800); };
    const main = h("div", "mt-main"), side = h("div", "mt-side"); root.append(main, side);
    return { root, main, side, note, say, busy: false };
}
/** A row of − n + for a small number. */
function stepper(label, get, set, min, max) {
    const w = h("div", "mt-step"); w.appendChild(h("span", "mt-sl", label));
    const v = h("b", "mt-sv");
    const go = (d) => { const n = Math.min(max, Math.max(min, get() + d)); if (n !== get()) set(n); };
    w.append(btn("−", "mt-sb", () => go(-1), "Less " + label.toLowerCase()), v, btn("+", "mt-sb", () => go(1), "More " + label.toLowerCase()));
    w.refresh = () => { v.textContent = String(get()); };
    return w;
}
/* A coordinate grid in an SVG, R units each way. Returns the scale helpers. */
function grid(svg, R, px, label) {
    const u = px / (2 * R + 2), X = (x) => (x + R + 1) * u, Y = (y) => (R + 1 - y) * u, g = s("g", { class: "mt-grid" }, svg);
    for (let i = -R; i <= R; i++) {
        s("line", { x1: X(i), y1: Y(-R), x2: X(i), y2: Y(R), class: i ? "gl" : "ax" }, g);
        s("line", { x1: X(-R), y1: Y(i), x2: X(R), y2: Y(i), class: i ? "gl" : "ax" }, g);
        if (i && i % label === 0) { txt(g, X(i), Y(0) + u * 0.95, M.fracText([i, 1]), "tk", { "text-anchor": "middle" }); txt(g, X(0) - u * 0.35, Y(i) + u * 0.32, M.fracText([i, 1]), "tk", { "text-anchor": "end" }); }
    }
    txt(g, X(R) + u * 0.45, Y(0) + u * 0.3, "x", "axl"); txt(g, X(0), Y(R) - u * 0.4, "y", "axl", { "text-anchor": "middle" });
    return { u, X, Y, ux: (px) => px / u - R - 1, uy: (py) => R + 1 - py / u };
}

/* ================= Equation balance ================= */
const TILE = { x: [12, 34], u: [12, 12] }, PIV = { x: 220, y: 58 }, ARM = 128;
function makeBalance(k) {
    const p = shell(k);
    const work = h("div", "bal-work"), goal = h("p", "bal-goal", "Goal: get x alone on one side."), wl = h("div", "bal-wl"), eq = h("div", "mt-eq bal-cur"), chk = h("p", "bal-chk");
    wl.setAttribute("role", "log"); wl.setAttribute("aria-label", "Written work"); work.append(goal, wl, eq, chk);
    const svg = s("svg", { viewBox: "0 0 440 262", class: "mt-svg mt-scale", role: "img" });
    s("path", { d: "M220 62 L220 236 M178 248 L262 248 L244 232 L196 232 Z", class: "bal-stand" }, svg);
    const beam = s("g", { class: "bal-beam" }, svg);
    s("rect", { x: PIV.x - ARM - 6, y: PIV.y - 5, width: ARM * 2 + 12, height: 10, rx: 5, class: "bal-arm" }, beam);
    s("circle", { cx: PIV.x, cy: PIV.y, r: 9, class: "bal-pin" }, svg);
    const pans = { L: s("g", { class: "bal-pan" }, svg), R: s("g", { class: "bal-pan" }, svg) };
    const tiles = { L: null, R: null };
    ["L", "R"].forEach((sd) => {
        const g = pans[sd];
        s("path", { d: "M0 0 L-82 104 M0 0 L82 104", class: "bal-str" }, g);
        s("path", { d: "M-90 104 L90 104 L80 116 L-80 116 Z", class: "bal-plate" }, g);
        s("circle", { cx: 0, cy: 0, r: 4, class: "bal-hook" }, g);
        tiles[sd] = s("g", { class: "bal-tiles" }, g);
    });
    const state = h("p", "mt-state");
    /* inequality mode: a number line of the x's tried, and the solution */
    const nl = s("svg", { viewBox: "0 0 440 64", class: "mt-svg bal-nl", role: "img" }), nlG = s("g", null, nl);
    const sol = h("p", "bal-sol");
    const NX = (v) => 20 + (v + M.BAL_TRY) * 20;
    nl.addEventListener("pointerdown", (e) => e.stopPropagation());
    nl.addEventListener("click", (e) => { const v = Math.round((svgPt(nl, e).x - 20) / 20 - M.BAL_TRY); if (Math.abs(v) <= M.BAL_TRY) { M.balTry(st(k), v); save(); } });
    const modeRow = h("div", "mt-row");
    const bEq = btn("Equation", "mt-chip", () => { const B = st(k); if (M.isIneq(B)) { M.balSet(B, B.e, "="); p.say(""); save(); } });
    const bIn = btn("Inequality", "mt-chip", () => { const B = st(k); if (!M.isIneq(B)) { M.balSet(B, B.e, "<"); p.say("Now it's " + M.eqText(B.e, "<") + ". Try values of x and watch the scale."); save(); } });
    modeRow.append(bEq, bIn);
    const tryRow = h("div", "mt-row bal-try"); tryRow.appendChild(h("span", "mt-sl", "Try x"));
    const tryV = h("b", "mt-sv bal-tv");
    const tryGo = (d) => { const B = st(k), v = (B.t || 0) + d; if (Math.abs(v) <= M.BAL_TRY) { M.balTry(B, v); save(); } };
    const bShow = btn("Show the solution", "mt-chip", () => { const B = st(k); B.sh = !B.sh; save(); }, "Show every x that makes it true");
    tryRow.append(btn("−", "mt-sb", () => tryGo(-1), "Try a smaller x"), tryV, btn("+", "mt-sb", () => tryGo(1), "Try a bigger x"), bShow);
    /* the tray: drag a tile onto a pan */
    const tray = h("div", "mt-tray"); tray.appendChild(h("span", "mt-sl", "Drag onto a pan"));
    [["x", 1, "x"], ["x", -1, "−x"], ["u", 1, "1"], ["u", -1, "−1"]].forEach(([kind, sg, lab]) => {
        const t = h("span", "bal-chip " + kind + (sg < 0 ? " neg" : "")); t.textContent = lab; t.setAttribute("role", "button"); t.tabIndex = 0;
        t.setAttribute("aria-label", "Drag a " + lab + " tile onto a pan"); tray.appendChild(t);
        let ghost = null;
        drag(p, t, {
            down: (e) => { ghost = t.cloneNode(true); ghost.classList.add("bal-ghost"); document.body.appendChild(ghost); place(e); },
            move: (e) => place(e),
            up: (e, cancel) => {
                ghost.remove(); ghost = null; if (cancel) return;
                const r = svg.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top - 20 || e.clientY > r.bottom) { p.say("Drop it on a pan."); return; }
                const side = svgPt(svg, e).x < PIV.x ? "L" : "R", B = st(k), was = B.s.slice(), why = M.balAdd(B, side, kind, sg);
                if (why) { p.say(why, "amber"); return; }
                const i = (side === "R" ? 2 : 0) + (kind === "x" ? 0 : 1);
                if (Math.sign(was[i]) === -sg && was[i]) p.say("A zero pair: " + (kind === "x" ? "x and −x" : "1 and −1") + " cancel out."); else p.say("");
                save();
            },
        });
        function place(e) { ghost.style.left = e.clientX + "px"; ghost.style.top = e.clientY + "px"; }
    });
    /* both sides */
    let n = 1;
    const both = h("div", "mt-row mt-both"); both.appendChild(h("span", "mt-sl", "Both sides"));
    const nStep = stepper("", () => n, (v) => { n = v; drawBoth(); }, 1, 12); nStep.classList.add("mt-n");
    const opBtns = [["-", "u"], ["+", "u"], ["-", "x"], ["+", "x"], ["/", ""], ["/-", ""]].map(([op, kind]) => {
        const b = btn("", "mt-op", () => {
            const B = st(k), was = B.r || "=", why = M.balBoth(B, op, n, kind);
            if (why) { p.say(why, "amber"); return; }
            p.say(B.r !== was ? "Dividing by a negative flips the sign: " + was + " became " + B.r + ". The scale flips too." : ""); save();
        });
        b.dataset.op = op; b.dataset.kind = kind; return b;
    });
    both.append(nStep, ...opBtns);
    function drawBoth() {
        nStep.refresh();
        const ineq = M.isIneq(st(k));
        opBtns.forEach((b) => { const op = b.dataset.op, kind = b.dataset.kind, nx = kind === "x" ? (n === 1 ? "" : n) + "x" : String(n);
            if (op === "/-") { b.textContent = "÷ (−" + n + ")"; b.hidden = !ineq; b.setAttribute("aria-label", "Divide both sides by −" + n); return; }
            b.textContent = op === "/" ? "÷ " + n : (op === "-" ? "− " : "+ ") + nx; b.disabled = op === "/" && n < 2;
            b.setAttribute("aria-label", op === "/" ? "Divide both sides by " + n : (op === "-" ? "Take " : "Add ") + nx + (op === "-" ? " from" : " to") + " both sides"); });
    }
    /* set up */
    const form = h("form", "mt-row mt-set"); const inp = h("input", "mt-in"); inp.id = "mtIn-balance"; inp.type = "text"; inp.autocomplete = "off"; inp.spellcheck = false;
    inp.placeholder = "New equation, like 2x − 3 = x + 5"; inp.setAttribute("aria-label", "New equation");
    form.append(inp, btn("Set", "mt-go", () => form.requestSubmit()));
    form.onsubmit = (e) => { e.preventDefault(); const r = M.parseRel(inp.value); if (r.err) { p.say(r.err, "amber"); return; } M.balSet(st(k), r.e, r.r); inp.value = ""; inp.blur(); p.say(r.r === "=" ? "Set. The scale knows x; can the class find it?" : "Set. Try values of x: which ones make it true?"); save(); };
    const tools = h("div", "mt-row mt-foot");
    tools.append(btn("Undo", "", () => { if (M.balUndo(st(k))) save(); }, "Undo the last move"), btn("Start over", "", () => { const B = st(k); M.balSet(B, B.e, B.er); save(); }, "Back to the starting equation"));
    p.main.append(work, svg, state, nl, sol); p.side.append(modeRow, tryRow, tray, both, form, tools, p.note);
    const fracOf = (num, den) => { if (den < 0) { num = -num; den = -den; } const g = M.gcd(num, den); return M.fracText([num / g, den / g]); };
    const sg = (v) => (v < 0 ? "−" + Math.abs(v) : String(v));
    function drawNl(B) {
        clear(nlG);
        const R = M.BAL_TRY, e = B.e, Y = 26, truth = (x) => M.relHolds(e[0] * x + e[1], B.er, e[2] * x + e[3]);
        const S = M.ineqSol(B), solved = M.balSolved(B), showSol = B.sh || !!solved;
        s("line", { x1: NX(-R) - 10, x2: NX(R) + 10, y1: Y, y2: Y, class: "bal-nlax" }, nlG);
        for (let v = -R; v <= R; v++) { s("line", { x1: NX(v), x2: NX(v), y1: Y - (v % 5 ? 4 : 7), y2: Y + (v % 5 ? 4 : 7), class: "bal-nltk" }, nlG); if (v % 2 === 0) txt(nlG, NX(v), Y + 22, sg(v), "bal-nll", { "text-anchor": "middle" }); }
        if (showSol) {
            const left = S.r === "<" || S.r === "≤", bx = Math.max(NX(-R) - 10, Math.min(NX(R) + 10, NX(S.b))), end = left ? NX(-R) - 10 : NX(R) + 10, inR = Math.abs(S.b) <= R + 0.5;
            if ((left && bx > end) || (!left && bx < end)) {
                s("line", { x1: bx + (inR ? (left ? -7 : 7) : 0), x2: end, y1: Y, y2: Y, class: "bal-ray" }, nlG);
                s("path", { d: left ? "M" + (end - 6) + " " + Y + " l9 -6 v12 z" : "M" + (end + 6) + " " + Y + " l-9 -6 v12 z", class: "bal-rayh" }, nlG);
            }
            if (inR) s("circle", { cx: NX(S.b), cy: Y, r: 6.5, class: "bal-bd" + (S.r === "≤" || S.r === "≥" ? " shut" : "") }, nlG);
        }
        B.tr.forEach((x) => s("circle", { cx: NX(x), cy: Y, r: 4.6, class: "bal-dot " + (truth(x) ? "yes" : "no") }, nlG));
        s("circle", { cx: NX(B.t || 0), cy: Y, r: 9, class: "bal-cur " + (truth(B.t || 0) ? "yes" : "no") }, nlG);
        sol.hidden = !showSol;
        const e0 = e[0] - e[2];
        sol.textContent = showSol ? "The solution: x " + S.r + " " + fracOf(e[3] - e[1], e0) + ". Every x " + M.REL_WORDS[S.r] + " " + fracOf(e[3] - e[1], e0) + " makes it true" + (S.r === "<" || S.r === ">" ? ", but not " + fracOf(e[3] - e[1], e0) + " itself." : ".") : "";
        nl.setAttribute("aria-label", "Number line of the x's tried" + (showSol ? ", with the solution x " + S.r + " " + fracOf(e[3] - e[1], e0) : ""));
    }

    function tile(g, kind, neg, x, y, side) {
        const [w, hh] = TILE[kind], r = s("g", { class: "bal-t " + kind + (neg ? " neg" : ""), transform: "translate(" + x + " " + y + ")", tabindex: "0", role: "button", "aria-label": "Take " + (neg ? "−" : "") + (kind === "x" ? "x" : "1") + " off this pan" }, g);
        s("rect", { width: w, height: hh, rx: 2.5 }, r);
        txt(r, w / 2, kind === "x" ? hh / 2 + 4 : hh / 2 + 3.6, (neg ? "−" : "") + (kind === "x" ? "x" : ""), "tl", { "text-anchor": "middle" });
        r.addEventListener("click", (e) => { e.stopPropagation(); const why = M.balAdd(st(k), side, kind, neg ? 1 : -1); if (!why) { p.say("One side only: watch the scale."); save(); } });
    }
    function fill(sd, xs, us) {
        const g = tiles[sd]; clear(g);
        const nx = Math.abs(xs), nu = Math.abs(us), xw = Math.min(6, nx) * 14, uw = Math.min(6, nu) * 14, gap = nx && nu ? 8 : 0, left = -(xw + gap + uw) / 2;
        for (let i = 0; i < nx; i++) tile(g, "x", xs < 0, left + (i % 6) * 14, 102 - 34 - Math.floor(i / 6) * 36, sd);
        for (let i = 0; i < nu; i++) tile(g, "u", us < 0, left + xw + gap + (i % 6) * 14, 102 - 12 - Math.floor(i / 6) * 14, sd);
    }
    p.sync = () => {
        const B = st(k), tilt = M.balTilt(B), rad = tilt * Math.PI / 180, ok = tilt === 0, solved = M.balSolved(B);
        beam.style.transform = "rotate(" + tilt + "deg)";
        [["L", -1], ["R", 1]].forEach(([sd, dir]) => { const x = PIV.x + dir * ARM * Math.cos(rad), y = PIV.y + dir * ARM * Math.sin(rad); pans[sd].style.transform = "translate(" + x + "px," + y + "px)"; });
        fill("L", B.s[0], B.s[1]); fill("R", B.s[2], B.s[3]);
        const ineq = M.isIneq(B);
        bEq.setAttribute("aria-pressed", String(!ineq)); bIn.setAttribute("aria-pressed", String(ineq));
        tryRow.hidden = !ineq; nl.style.display = ineq ? "" : "none"; if (!ineq) sol.hidden = true;
        inp.placeholder = ineq ? "New inequality, like 3x + 7 < 22" : "New equation, like 2x − 3 = x + 5";
        eq.textContent = solved ? "x " + (ineq ? solved.r : "=") + " " + sg(solved.v) : M.eqText(B.s, B.r); eq.classList.toggle("done", !!solved);
        /* the written work: every step, with the move written under both sides */
        clear(wl);
        M.balWork(B).forEach((r) => {
            if (r.cur) return;
            if (r.k === "more") { wl.appendChild(h("div", "bal-wr more", "… earlier steps")); return; }
            const row = h("div", "bal-wr " + r.k);
            if (r.k === "eq") row.append(h("span", "l", r.L), h("span", "r", r.r), h("span", "rt", r.R));
            else if (r.k === "op") row.append(h("i", "l", r.l), h("span", "r"), h("i", "rt", r.l));
            else row.append(h("b", "warn", "Only the " + r.side + " side changed: the scale tips"));
            wl.appendChild(row);
        });
        wl.hidden = !B.h.length; goal.hidden = !!solved || B.h.length > 2;
        requestAnimationFrame(() => { wl.scrollTop = wl.scrollHeight; });
        const ck = M.balCheck(B);
        chk.hidden = !ck; chk.textContent = ck ? "Check x = " + ck.x + ": " + ck.text + " → " + ck.out + (ck.ok ? " ✓" : "") : "";
        if (ineq) {
            const W = M.balTryWeights(B), yes = M.balTrue(B);
            tryV.textContent = sg(W.x); bShow.setAttribute("aria-pressed", String(!!B.sh));
            state.textContent = "x = " + sg(W.x) + ": the left pan is " + sg(W.L) + " and the right pan is " + sg(W.R) + ". " + sg(W.L) + " " + B.r + " " + sg(W.R) + " is " + (yes ? "true, so " + sg(W.x) + " is a solution." : "false, so " + sg(W.x) + " is not a solution.");
            state.dataset.tone = yes ? "green" : "red";
            drawNl(B);
        } else {
            state.textContent = solved ? "Solved: x = " + sg(solved.v) + ". It checks in the starting equation." : ok ? "Balanced" : "Not balanced: do the same to both sides";
            state.dataset.tone = solved ? "green" : ok ? "" : "amber";
        }
        svg.setAttribute("aria-label", "Balance scale, " + (ok ? "level" : "tipped") + ": " + M.eqText(B.s, B.r));
        drawBoth();
    };
    return p;
}

/* ================= Chance lab ================= */
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function makeChance(k) {
    const p = shell(k);
    const modes = h("div", "mt-row mt-seg"); modes.setAttribute("role", "group"); modes.setAttribute("aria-label", "What to use");
    const modeBtns = [["spin", false, "Spinner"], ["coin", false, "Coin"], ["dice", false, "1 die"], ["dice", true, "2 dice"]].map(([m, d2, lab]) => {
        const b = btn(lab, "mt-chip", () => { const C = st(k); if (C.m === m && !!C.d2 === d2) return; M.chanceMode(C, m, d2); p.lastAt = 0; save(); }); b.dataset.m = m; b.dataset.d2 = String(d2); modes.appendChild(b); return b;
    });
    const stage = h("div", "ch-stage");
    /* the spinner */
    const spin = s("svg", { viewBox: "-110 -118 220 228", class: "mt-svg ch-spin", role: "img" });
    const wheel = s("g", { class: "ch-wheel" }, spin);
    s("circle", { r: 100, class: "ch-rim" }, spin);
    s("circle", { r: 9, class: "ch-hub" }, spin);
    s("path", { d: "M-11 -114 L11 -114 L0 -90 Z", class: "ch-ptr" }, spin);
    /* the coin and the dice */
    const coin = h("div", "ch-coin"); const coinIn = h("div", "ch-coin-in"); coinIn.append(h("b", "ch-face h", "H"), h("b", "ch-face t", "T")); coin.appendChild(coinIn);
    const dice = h("div", "ch-dice");
    stage.append(spin, coin, dice);
    const last = h("p", "ch-last");
    const acts = h("div", "mt-row ch-acts");
    const go1 = btn("Spin", "mt-go ch-go", () => run(1)), go10 = btn("×10", "", () => run(10), "Run it 10 times"), go100 = btn("×100", "", () => run(100), "Run it 100 times");
    acts.append(go1, go10, go100, btn("Clear", "", () => { M.chanceReset(st(k)); p.lastAt = 0; save(); }, "Clear the results"));
    const chart = s("svg", { class: "mt-svg ch-chart", role: "img" }); const legend = h("p", "ch-leg");
    legend.innerHTML = '<span><i class="ch-k obs"></i>What happened</span><span><i class="ch-k exp"></i>Expected</span>';
    const setup = h("div", "mt-row mt-setup ch-setup");
    const slices = stepper("Slices", () => st(k).w.length, (v) => { M.chanceSlices(st(k), v); save(); }, 2, 6);
    setup.append(slices, h("span", "mt-hint", "Tap a slice to make it bigger"));
    p.main.append(stage, last); p.side.append(modes, acts, chart, legend, setup, p.note);
    p.lastAt = 0; let revealAt = 0, revealT = 0;
    function run(n) { const C = st(k); M.chanceRun(C, n); save(); }
    function drawWheel(C) {
        clear(wheel); const tot = C.w.reduce((a, x) => a + x, 0); let a0 = 0;
        C.w.forEach((w, i) => {
            const a1 = a0 + w / tot * 360, r = 100, P = (a) => [Math.sin(a * Math.PI / 180) * r, -Math.cos(a * Math.PI / 180) * r];
            const [x0, y0] = P(a0), [x1, y1] = P(a1), big = a1 - a0 > 180 ? 1 : 0;
            const path = s("path", { d: C.w.length === 1 ? "" : "M0 0 L" + x0 + " " + y0 + " A100 100 0 " + big + " 1 " + x1 + " " + y1 + " Z", fill: M.SPIN_COLS[i][1], class: "ch-slice" + (i === C.last && C.at ? " hit" : ""), tabindex: "0", role: "button",
                "aria-label": M.SPIN_COLS[i][0] + " slice, " + M.fracText(M.fracOf(C, i)) + ". Tap to make it bigger" }, wheel);
            path.addEventListener("click", (e) => { e.stopPropagation(); const W = st(k); if (W.m !== "spin") return; W.w[i] = W.w[i] >= 4 ? 1 : W.w[i] + 1; M.chanceReset(W); p.lastAt = 0; p.say(M.SPIN_COLS[i][0] + " is now " + M.fracText(M.fracOf(W, i)) + " of the spinner."); save(); });
            const mid = (a0 + a1) / 2, [lx, ly] = [Math.sin(mid * Math.PI / 180) * 64, -Math.cos(mid * Math.PI / 180) * 64];
            txt(wheel, lx, ly + 5, M.fracText(M.fracOf(C, i)), "ch-sl", { "text-anchor": "middle" });
            a0 = a1;
        });
    }
    function drawDice(C, roll) {
        clear(dice); (C.dv || (C.d2 ? [3, 4] : [5])).forEach((v) => {
            const d = h("div", "ch-die" + (roll ? " roll" : "")); for (let i = 0; i < 9; i++) d.appendChild(h("i", (PIPS[v] || []).includes(i) ? "pip" : "")); d.setAttribute("aria-label", "Die showing " + v); dice.appendChild(d);
        });
    }
    function drawChart(C) {
        const os = M.outcomes(C), n = M.trials(C), W = 300, H = 128, base = 104, top = 10, bw = Math.min(40, (W - 20) / os.length - 6), step = (W - 20) / os.length;
        const maxP = Math.max(...os.map((o) => o[1]), ...C.t.map((x) => (n ? x / n : 0)), 0.01);
        chart.setAttribute("viewBox", "0 0 " + W + " " + H); clear(chart);
        s("line", { x1: 8, x2: W - 8, y1: base, y2: base, class: "ch-base" }, chart);
        os.forEach((o, i) => {
            const cx = 10 + step * i + step / 2, obs = n ? C.t[i] / n : 0, ho = obs / maxP * (base - top - 14), he = o[1] / maxP * (base - top - 14);
            s("rect", { x: cx - bw / 2, y: base - ho, width: bw, height: Math.max(0, ho), rx: 3, fill: C.m === "spin" ? o[2] : "", class: "ch-bar" + (C.m === "spin" ? "" : " plain") + (i === C.last && C.at ? " hit" : "") }, chart);
            s("line", { x1: cx - bw / 2 - 3, x2: cx + bw / 2 + 3, y1: base - he, y2: base - he, class: "ch-exp" }, chart);
            if (n) txt(chart, cx, base - ho - 4, Math.round(obs * 100) + "%", "ch-pct", { "text-anchor": "middle" });
            txt(chart, cx, base + 13, C.m === "spin" ? M.fracText(M.fracOf(C, i)) : o[0], "ch-lab", { "text-anchor": "middle" });
            if (os.length <= 6) txt(chart, cx, base + 24, C.m === "spin" ? o[0] : C.m === "coin" ? "1/2" : M.fracText(M.fracOf(C, i)), "ch-lab2", { "text-anchor": "middle" });
        });
        chart.setAttribute("aria-label", n ? n + " trials: " + os.map((o, i) => o[0] + " " + C.t[i]).join(", ") : "No trials yet");
    }
    function drawLast(C) {
        const os = M.outcomes(C), n = M.trials(C);
        last.textContent = C.last >= 0 && n ? (C.m === "dice" && C.d2 ? "Rolled " + (C.dv ? C.dv.join(" + ") + " = " : "") + os[C.last][0] : C.m === "dice" ? "Rolled " + os[C.last][0] : C.m === "coin" ? os[C.last][0] : "Landed on " + os[C.last][0]) + " · " + n + (n === 1 ? " trial" : " trials")
            : { spin: "Spin it, or run it 100 times to see the pattern.", coin: "Flip it, or run it 100 times.", dice: "Roll, or run it 100 times." }[C.m];
    }
    p.sync = () => {
        const C = st(k), fresh = C.at && C.at !== p.lastAt && Date.now() - C.at < 6000, single = fresh && M.trials(C) - (p.lastN || 0) === 1;
        modeBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === C.m && b.dataset.d2 === String(!!C.d2))));
        spin.style.display = C.m === "spin" ? "" : "none"; coin.style.display = C.m === "coin" ? "" : "none"; dice.style.display = C.m === "dice" ? "" : "none"; setup.hidden = C.m !== "spin";
        go1.textContent = { spin: "Spin", coin: "Flip", dice: "Roll" }[C.m]; slices.refresh();
        if (C.m === "spin") {
            drawWheel(C);
            if (fresh) { wheel.style.transition = "transform " + (single ? 2.6 : 1.2) + "s cubic-bezier(.12,.75,.18,1)"; requestAnimationFrame(() => { wheel.style.transform = "rotate(" + C.rot + "deg)"; }); }
            else { wheel.style.transition = "none"; wheel.style.transform = "rotate(" + (C.rot || 0) + "deg)"; }
        }
        if (C.m === "coin") { const face = C.last === 1 ? 180 : 0; if (fresh) { coinIn.style.transition = "none"; coinIn.style.transform = "rotateY(" + (face + 1080) + "deg)"; void coinIn.offsetWidth; coinIn.style.transition = "transform 1.1s cubic-bezier(.2,.7,.2,1)"; } else coinIn.style.transition = "none"; coinIn.style.transform = "rotateY(" + face + "deg)"; }
        if (C.m === "dice") drawDice(C, fresh);
        const wait = fresh ? (C.m === "spin" ? (single ? 2600 : 1200) : C.m === "coin" ? 1100 : 650) : 0;
        clearTimeout(revealT); const show = () => { drawChart(C); drawLast(C); stage.classList.remove("busy"); };
        if (wait) { stage.classList.add("busy"); revealAt = Date.now() + wait; revealT = setTimeout(show, wait); if (!chart.firstChild) drawChart(C); }
        else if (Date.now() >= revealAt) show();
        p.lastAt = C.at; p.lastN = M.trials(C);
    };
    return p;
}

/* ================= Line explorer ================= */
function makeLine(k) {
    const p = shell(k), R = M.LINE_R, PX = 300;
    const eq = h("div", "mt-eq ln-eq");
    const svg = s("svg", { viewBox: "0 0 " + PX + " " + PX, class: "mt-svg ln-svg", role: "img" });
    const G = grid(svg, R, PX, 3);
    const clip = s("clipPath", { id: "mtLnClip" }, s("defs", null, svg)); s("rect", { x: G.X(-R), y: G.Y(R), width: G.X(R) - G.X(-R), height: G.Y(-R) - G.Y(R) }, clip);
    const line = s("line", { class: "ln-line", "clip-path": "url(#mtLnClip)" }, svg);
    const tri = s("g", { class: "ln-tri" }, svg);
    const yint = s("circle", { r: 5, class: "ln-yint" }, svg);
    const pts = {};
    [["a", "A"], ["b", "B"]].forEach(([w, lab]) => {
        const g = s("g", { class: "ln-pt ln-" + w, tabindex: "0", role: "slider", "aria-label": "Point " + lab + ". Drag it, or use the arrow keys" }, svg);
        s("circle", { r: 15, class: "ln-hit" }, g); s("circle", { r: 7.5, class: "ln-dot" }, g);
        const t = txt(g, 11, -11, "", "ln-lab"); pts[w] = { g, t };
        let cur = null;
        drag(p, g, {
            down: () => { cur = st(k)[w].slice(); g.classList.add("drag"); },
            move: (e) => { const q = svgPt(svg, e), x = Math.round(G.ux(q.x)), y = Math.round(G.uy(q.y)), L = Object.assign({}, st(k)); L[w] = cur; const T = { a: L.a, b: L.b, tri: L.tri, eq: L.eq }; if (M.linePoint(T, w, x, y)) { cur = T[w]; draw(Object.assign({}, st(k), { [w]: cur })); } },
            up: (e, cancel) => { g.classList.remove("drag"); if (cancel) { draw(st(k)); return; } const L = st(k); if (L[w][0] !== cur[0] || L[w][1] !== cur[1]) { M.linePoint(L, w, cur[0], cur[1]); save(); } else draw(L); },
        });
        g.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!d) return; e.preventDefault(); const L = st(k); if (M.linePoint(L, w, L[w][0] + d[0], L[w][1] + d[1])) save(); });
    });
    const facts = h("div", "ln-facts");
    const prop = h("div", "ln-prop"), propH = h("b"), propW = h("span"); prop.append(propH, propW);
    const tbl = h("table", "ln-tbl"); tbl.setAttribute("aria-label", "Table of values");
    /* change the line by its numbers: rise and run move B, b slides the whole line */
    const nums = h("div", "mt-row ln-nums");
    const rr = () => M.lineRR(st(k)), setRR = (rise, run) => { const L = st(k); if (M.lineSetRR(L, rise, run)) { p.say(""); save(); } else p.say("That runs off the grid. Move point A first.", "amber"); };
    const sRise = stepper("Rise", () => rr().rise, (v) => setRR(v, rr().run), -2 * R, 2 * R), sRun = stepper("Run", () => rr().run, (v) => setRR(rr().rise, v), 0, 2 * R);
    const bOf = () => { const o = M.lineOf(st(k)); return o.vert ? 0 : o.b[0] / o.b[1]; };
    const sB = stepper("b", bOf, (v) => { const L = st(k); if (M.lineShift(L, Math.round(v - bOf()))) { p.say(""); save(); } else p.say("That runs off the grid.", "amber"); }, -3 * R, 3 * R);
    sB.title = "The y-intercept: slide the line up or down";
    nums.append(sRise, sRun, sB);
    const tog = h("div", "mt-row mt-setup");
    const tTri = btn("Slope triangle", "mt-chip", () => { const L = st(k); L.tri = !L.tri; save(); }), tEq = btn("Equation", "mt-chip mt-ans", () => { const L = st(k); L.eq = !L.eq; save(); });
    const tTb = btn("Table", "mt-chip", () => { const L = st(k); L.tb = !L.tb; save(); }, "Show a table of values");
    tog.append(tTri, tEq, tTb, btn("Start over", "", () => { Object.assign(st(k), M.lineDefault()); save(); }));
    p.main.append(svg, addBack(p, k)); p.side.append(eq, facts, prop, tbl, nums, tog, p.note);
    function draw(L) {
        const o = M.lineOf(L), [ax, ay] = L.a, [bx, by] = L.b;
        if (o.vert) { line.setAttribute("x1", G.X(ax)); line.setAttribute("x2", G.X(ax)); line.setAttribute("y1", G.Y(R + 2)); line.setAttribute("y2", G.Y(-R - 2)); }
        else { const m = o.m[0] / o.m[1], f = (x) => ay + m * (x - ax); line.setAttribute("x1", G.X(-R - 2)); line.setAttribute("y1", G.Y(f(-R - 2))); line.setAttribute("x2", G.X(R + 2)); line.setAttribute("y2", G.Y(f(R + 2))); }
        [["a", L.a], ["b", L.b]].forEach(([w, q]) => { pts[w].g.setAttribute("transform", "translate(" + G.X(q[0]) + " " + G.Y(q[1]) + ")"); pts[w].t.textContent = (w === "a" ? "A" : "B") + M.ptText(q); pts[w].g.setAttribute("aria-valuetext", M.ptText(q)); });
        clear(tri);
        if (L.tri && !o.vert && o.rise) {
            s("path", { d: "M" + G.X(ax) + " " + G.Y(ay) + " H" + G.X(bx) + " V" + G.Y(by), class: "ln-tri-p" }, tri);
            txt(tri, (G.X(ax) + G.X(bx)) / 2, G.Y(ay) + (by > ay ? 15 : -7), "run " + M.fracText([o.run, 1]), "ln-tl run", { "text-anchor": "middle" });
            txt(tri, G.X(bx) + (bx > ax ? 6 : -6), (G.Y(ay) + G.Y(by)) / 2 + 4, "rise " + M.fracText([o.rise, 1]), "ln-tl rise", { "text-anchor": bx > ax ? "start" : "end" });
        }
        const bVal = o.vert ? null : o.b[0] / o.b[1]; yint.style.display = L.eq && bVal != null && Math.abs(bVal) <= R ? "" : "none"; if (bVal != null) { yint.setAttribute("cx", G.X(0)); yint.setAttribute("cy", G.Y(bVal)); }
        eq.textContent = L.eq ? M.lineEq(L) : "y = ?x + ?"; eq.classList.toggle("hid", !L.eq);
        clear(facts);
        const fact = (lab, val) => { const d = h("div", "ln-f"); d.append(h("span", null, lab), h("b", null, val)); facts.appendChild(d); };
        if (o.vert) { fact("Slope", "undefined"); fact("A vertical line", "x = " + M.fracText([o.x, 1])); }
        else {
            fact("Slope", L.eq ? (o.rise && o.run ? M.fracText([o.rise, 1]) + "/" + M.fracText([o.run, 1]) + (o.m[1] !== Math.abs(o.run) || o.m[0] !== o.rise ? " = " + M.fracText(o.m) : "") : M.fracText(o.m)) : "rise ÷ run = ?");
            fact("y-intercept", L.eq ? M.ptText([0, +(o.b[0] / o.b[1]).toFixed(2)]).replace(/\.\d+/, (x) => x) : "(0, ?)");
        }
        const pr = M.lineProp(L, !L.eq); prop.dataset.ok = String(pr.ok); propH.textContent = "Proportional? " + (pr.ok ? "Yes" : "No"); propW.textContent = pr.why;
        clear(tbl); const T = M.lineTable(L); tbl.hidden = !L.tb || !T;
        if (T) {
            const row = (lab, cells, cls) => { const r = h("tr", cls); r.appendChild(h("th", null, lab)); cells.forEach((c) => r.appendChild(h("td", null, c))); tbl.appendChild(r); };
            row("x", T.map((r) => String(r.x)));
            row("y", T.map((r) => M.fracText(r.y)));
            row("y ÷ x", T.map((r) => (r.q ? (L.eq ? M.fracText(r.q) : "?") : "—")), "yx");
        }
        const RR = M.lineRR(L); sRise.refresh(); sRun.refresh(); sB.refresh(); sB.querySelector(".mt-sv").textContent = o.vert ? "none" : L.eq ? M.fracText(o.b) : "?";
        sB.querySelectorAll("button").forEach((b) => { b.disabled = !!o.vert; });
        sRise.querySelector(".mt-sv").textContent = M.fracText([RR.rise, 1]);
        svg.setAttribute("aria-label", "Line through " + M.ptText(L.a) + " and " + M.ptText(L.b));
        tTri.setAttribute("aria-pressed", String(L.tri)); tEq.setAttribute("aria-pressed", String(L.eq)); tTb.setAttribute("aria-pressed", String(L.tb));
    }
    p.sync = () => draw(st(k));
    return p;
}

/* ================= Transformations ================= */
function makeXform(k) {
    const p = shell(k), R = M.XF_R, PX = 300;
    const rule = h("div", "mt-eq xf-rule");
    const svg = s("svg", { viewBox: "0 0 " + PX + " " + PX, class: "mt-svg xf-svg", role: "img" });
    const G = grid(svg, R, PX, 5);
    const pre = s("g", { class: "xf-pre" }, svg), img = s("g", { class: "xf-img", tabindex: "0", role: "button", "aria-label": "The image. Drag it to slide it" }, svg);
    const L = "ABCDEF";
    const moves = h("div", "xf-moves");
    const group = (lab, list) => { const r = h("div", "mt-row xf-g"); r.appendChild(h("span", "mt-sl", lab)); list.forEach(([code, txtL, aria]) => r.appendChild(btn(txtL, "mt-chip", () => { if (M.xfDo(st(k), code)) { p.say(M.moveOf(code).n + "."); save(); } }, aria))); moves.appendChild(r); };
    group("Slide", [["t-1,0", "←", "Slide left 1"], ["t1,0", "→", "Slide right 1"], ["t0,1", "↑", "Slide up 1"], ["t0,-1", "↓", "Slide down 1"]]);
    group("Flip", [["rx", "x-axis", "Reflect over the x-axis"], ["ry", "y-axis", "Reflect over the y-axis"], ["rxy", "y = x", "Reflect over the line y = x"]]);
    group("Turn", [["r90", "90° ↺", "Rotate 90° counterclockwise about the origin"], ["r180", "180°", "Rotate 180° about the origin"], ["r270", "90° ↻", "Rotate 90° clockwise about the origin"]]);
    group("Dilate", [["d2", "× 2", "Dilate by 2 from the origin"], ["dh", "× ½", "Dilate by 1/2 from the origin"]]);
    const list = h("ol", "xf-list"), table = h("div", "xf-table");
    const foot = h("div", "mt-row mt-foot");
    foot.append(btn("Undo", "", () => { const X = st(k); if (X.ops.length) { X.ops = X.ops.slice(0, -1); save(); } }, "Undo the last move"),
        btn("New shape", "", () => { const X = st(k); X.sh = (X.sh + 1) % M.SHAPES.length; X.ops = []; save(); }, "Try another shape"),
        btn("Start over", "", () => { st(k).ops = []; save(); }, "Back to the starting shape"));
    p.main.append(svg); p.side.append(rule, table, moves, list, foot, p.note);
    let off = [0, 0];
    drag(p, img, {
        down: (e) => { off = [0, 0]; img.classList.add("drag"); img._s = svgPt(svg, e); },
        move: (e) => { const q = svgPt(svg, e); off = [Math.round((q.x - img._s.x) / G.u), Math.round(-(q.y - img._s.y) / G.u)]; img.style.transform = "translate(" + off[0] * G.u + "px," + -off[1] * G.u + "px)"; },
        up: (e, cancel) => { img.classList.remove("drag"); img.style.transform = ""; if (!cancel && (off[0] || off[1]) && M.xfDo(st(k), "t" + off[0] + "," + off[1])) { p.say(M.moveOf("t" + off[0] + "," + off[1]).n + "."); save(); } else draw(st(k)); },
    });
    function poly(g, vs, prime) {
        clear(g); s("polygon", { points: vs.map(([x, y]) => G.X(x) + "," + G.Y(y)).join(" ") }, g);
        vs.forEach(([x, y], i) => { s("circle", { cx: G.X(x), cy: G.Y(y), r: 3.4 }, g); txt(g, G.X(x) + 5, G.Y(y) - 5, L[i] + (prime ? "′" : ""), "xf-l"); });
    }
    function draw(X) {
        const pv = M.SHAPES[X.sh][1], iv = M.xfImage(X);
        poly(pre, pv, false); poly(img, iv, X.ops.length > 0);
        rule.textContent = X.ops.length ? M.xfRule(X) : "Pick a move, or drag the shape"; rule.classList.toggle("hid", !X.ops.length);
        clear(list); X.ops.forEach((c) => list.appendChild(h("li", null, M.moveOf(c).n)));
        clear(table); pv.forEach((q, i) => { const r = h("div", "xf-row"); r.append(h("span", null, L[i] + M.ptText(q)), h("i", null, "→"), h("b", null, X.ops.length ? L[i] + "′" + M.ptText(iv[i]) : "")); table.appendChild(r); });
        if (M.xfOff(X)) p.say("Part of the image is off the grid.", "amber");
        svg.setAttribute("aria-label", M.SHAPES[X.sh][0] + (X.ops.length ? ", moved: " + M.xfRule(X) : ""));
    }
    p.sync = () => draw(st(k));
    return p;
}

/* ================= Pythagorean squares ================= */
function makePyth(k) {
    const p = shell(k);
    const eq = h("div", "mt-eq py-eq");
    const svg = s("svg", { class: "mt-svg py-svg", role: "img" });
    const sqA = s("g", { class: "py-sq a" }, svg), sqB = s("g", { class: "py-sq b" }, svg), sqC = s("g", { class: "py-sq c" }, svg), triG = s("g", { class: "py-tri" }, svg);
    const hA = s("g", { class: "py-h", tabindex: "0", role: "slider", "aria-label": "Leg a. Drag sideways, or use the arrow keys" }, svg), hB = s("g", { class: "py-h", tabindex: "0", role: "slider", "aria-label": "Leg b. Drag up and down, or use the arrow keys" }, svg);
    [hA, hB].forEach((g) => { s("circle", { r: 1.1, class: "py-hit" }, g); s("circle", { r: 0.42, class: "py-hd" }, g); });
    const work = h("div", "py-work");
    const steps = h("div", "mt-row mt-setup");
    const sa = stepper("a", () => st(k).a, (v) => { st(k).a = v; save(); }, 1, M.PY_MAX), sb = stepper("b", () => st(k).b, (v) => { st(k).b = v; save(); }, 1, M.PY_MAX);
    const tC = btn("Show c", "mt-chip mt-ans", () => { const P = st(k); P.c = !P.c; save(); });
    steps.append(sa, sb, tC);
    p.main.append(svg, addBack(p, k)); p.side.append(eq, work, steps, p.note);
    let view = null;
    function fit(P) { const x0 = -P.b - 0.8, y0 = -(P.a + P.b) - 0.8, w = P.a + 2 * P.b + 1.6, hh = 2 * P.a + P.b + 1.6, side = Math.max(w, hh); return [x0 - (side - w) / 2, y0 - (side - hh) / 2, side, side]; }
    function sq(g, pts, n, cls, label, sub) {   // a square with its unit grid, n by n, its area and its side
        clear(g); const [p0, p1, , p3] = pts, d = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        s("polygon", { points: pts.map((q) => q.join(",")).join(" "), class: "py-fill" }, g);
        const gl = s("g", { class: "py-grid" }, g);
        if (Number.isInteger(n)) for (let i = 1; i < n; i++) { const a = d(p0, p1, i / n), b = d(p3, pts[2], i / n), c = d(p0, p3, i / n), e = d(p1, pts[2], i / n); s("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, gl); s("line", { x1: c[0], y1: c[1], x2: e[0], y2: e[1] }, gl); }
        const cx = pts.reduce((a, q) => a + q[0], 0) / 4, cy = pts.reduce((a, q) => a + q[1], 0) / 4;
        const side = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), fs = Math.max(0.7, Math.min(1.6, side * 0.32));
        const lt = txt(g, cx, cy + fs * 0.2, label, "py-area " + cls, { "text-anchor": "middle" }); lt.style.fontSize = fs + "px";
        const st2 = txt(g, cx, cy + fs * 0.2 + Math.max(0.55, fs * 0.55), sub, "py-sl " + cls, { "text-anchor": "middle" }); st2.style.fontSize = Math.max(0.42, fs * 0.36) + "px";
    }
    function draw(P, keepView) {
        const o = M.pyOf(P), a = P.a, b = P.b;   // the right angle at (0,0); leg a to the right, leg b up (SVG y runs down, so up is −)
        if (!keepView || !view) view = fit(P); svg.setAttribute("viewBox", view.join(" "));
        sq(sqA, [[0, 0], [a, 0], [a, a], [0, a]], a, "a", String(o.a2), "a = " + a);
        sq(sqB, [[0, 0], [0, -b], [-b, -b], [-b, 0]], b, "b", String(o.b2), "b = " + b);
        sq(sqC, [[a, 0], [0, -b], [b, -(a + b)], [a + b, -a]], o.whole ? Math.round(o.c) : null, "c", P.c ? String(o.c2) : "?", "c = " + (P.c ? o.cText : "?"));
        clear(triG); s("polygon", { points: "0,0 " + a + ",0 0," + -b, class: "py-t" }, triG); s("path", { d: "M0.7 0 V-0.7 H0", class: "py-ra" }, triG);
        hA.setAttribute("transform", "translate(" + a + " 0)"); hB.setAttribute("transform", "translate(0 " + -b + ")");
        hA.setAttribute("aria-valuetext", "a = " + a); hB.setAttribute("aria-valuetext", "b = " + b);
        eq.textContent = "a² + b² = c²";
        work.innerHTML = "";
        const line = (l, r) => { const d = h("div", "py-l"); d.append(h("span", null, l), h("b", null, r)); work.appendChild(d); };
        line(a + "² + " + b + "²", "= " + o.a2 + " + " + o.b2 + " = " + (P.c ? o.c2 : "?"));
        line("c", P.c ? "= " + (o.whole ? o.cText : o.cText + (o.simple ? " = " + o.simple : "") + " ≈ " + o.c.toFixed(2)) : "= ?");
        sa.refresh(); sb.refresh(); tC.setAttribute("aria-pressed", String(P.c)); tC.textContent = P.c ? "Hide c" : "Show c";
        svg.setAttribute("aria-label", "Right triangle with legs " + a + " and " + b + ", squares of area " + o.a2 + " and " + o.b2 + (P.c ? ", hypotenuse square " + o.c2 : ""));
    }
    [[hA, "a", 0], [hB, "b", 1]].forEach(([g, key, ax]) => {
        let v = 0;
        drag(p, g, {
            down: () => { v = st(k)[key]; g.classList.add("drag"); },
            move: (e) => { const q = svgPt(svg, e), n = Math.min(M.PY_MAX, Math.max(1, Math.round(ax ? -q.y : q.x))); if (n !== v) { v = n; draw(Object.assign({}, st(k), { [key]: v }), true); } },
            up: (e, cancel) => { g.classList.remove("drag"); const P = st(k); if (!cancel && v !== P[key]) { P[key] = v; save(); } else draw(P); },
        });
        g.addEventListener("keydown", (e) => { const d = ax ? { ArrowUp: 1, ArrowDown: -1 }[e.key] : { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const P = st(k); const n = Math.min(M.PY_MAX, Math.max(1, P[key] + d)); if (n !== P[key]) { P[key] = n; save(); } });
    });
    p.sync = () => draw(st(k));
    return p;
}

/* ================= Integer counters ================= */
function makeCounters(k) {
    const p = shell(k);
    const val = h("div", "mt-eq ct-val");
    const mat = h("div", "ct-mat"); mat.setAttribute("role", "group"); mat.setAttribute("aria-label", "Counter mat");
    const add = h("div", "mt-row ct-add");
    const act = (fn) => () => { const why = fn(st(k)); if (why) p.say(why, "amber"); else { p.say(""); save(); } };
    add.append(btn('<i class="ct-c p">+</i>Add +1', "", act((K) => M.ctAdd(K, "p")), "Add a positive counter"), btn('<i class="ct-c n">−</i>Add −1', "", act((K) => M.ctAdd(K, "n")), "Add a negative counter"),
        btn('<i class="ct-c p">+</i><i class="ct-c n">−</i>Zero pair', "", act((K) => { const w = M.ctPair(K); if (!w) p.say("A zero pair adds 0. Now there's something to take away."); return w; }), "Add a zero pair"));
    const take = h("div", "mt-row ct-take"); take.appendChild(h("span", "mt-sl", "Take away"));
    take.append(btn("+1", "", act((K) => M.ctTake(K, "p")), "Take away a positive counter"), btn("−1", "", act((K) => M.ctTake(K, "n")), "Take away a negative counter"));
    const tools = h("div", "mt-row mt-foot");
    const tPr = btn("Show zero pairs", "mt-chip", () => { const K = st(k); K.pr = !K.pr; save(); });
    tools.append(tPr, btn("Remove zero pairs", "", () => { const z = M.ctClear(st(k)); p.say(z ? z + (z === 1 ? " zero pair" : " zero pairs") + " removed. The value didn't change." : "No zero pairs to remove."); if (z) save(); }),
        btn("Clear", "", () => { const K = st(k); K.p = 0; K.n = 0; save(); }, "Clear the mat"));
    /* x tiles: (ax + b) ± (cx + d), one step at a time */
    const modes = h("div", "mt-row");
    const setMode = (m) => () => { const K = st(k); if (K.m !== m) { K.m = m; save(); } };
    const mInt = btn("Integers", "mt-chip", setMode("int"), "Counters for adding and subtracting integers"), mExp = btn("Expressions", "mt-chip", setMode("expr"), "x tiles for adding and subtracting expressions");
    modes.append(mInt, mExp);
    const xHead = h("div", "mt-eq xt-head"), xSub = h("p", "xt-sub"), xWork = h("ol", "xt-work");
    const xStep = (lab, i) => { const w = stepper(lab, () => st(k).e[i], (v) => { const K = st(k); if (M.xtStep(K, i, v - K.e[i])) save(); else p.say("Each expression needs something in it.", "amber"); }, -(i % 2 ? M.XT_N : M.XT_X), i % 2 ? M.XT_N : M.XT_X); return w; };
    const xS = [xStep("x", 0), xStep("ones", 1), xStep("x", 2), xStep("ones", 3)];
    const row = (lab, a, b) => { const r = h("div", "mt-row xt-set"); r.append(h("span", "mt-sl xt-rl", lab), a, b); return r; };
    const setOp = (o) => () => { const K = st(k); if (K.op !== o) { Object.assign(K, { op: o, s: 0, fl: 0, z: [0, 0] }); save(); } };
    const oAdd = btn("Add", "mt-chip", setOp("+"), "Add the second expression"), oSub = btn("Subtract", "mt-chip", setOp("−"), "Subtract the second expression");
    const opRow = h("div", "mt-row xt-set"); opRow.append(h("span", "mt-sl xt-rl", "Then"), oAdd, oSub);
    const xSet = h("div", "xt-sets mt-setup"); xSet.append(row("First", xS[0], xS[1]), opRow, row("Second", xS[2], xS[3]));
    const xGo = h("div", "mt-row");
    const bBack = btn("Back", "", () => { if (M.xtBack(st(k))) save(); }, "Back one step"), bNext = btn("Next step", "mt-go", () => { if (M.xtNext(st(k))) save(); }, "Show the next step");
    xGo.append(bBack, bNext, btn("New problem", "", () => { M.xtNew(st(k)); save(); }), btn("Start over", "", () => { Object.assign(st(k), { e: M.ctDefault().e, op: "−", s: 0, fl: 0, z: [0, 0] }); save(); }));
    const intEls = [add, take, tools], expEls = [xHead, xSub, xWork, xGo, xSet];
    p.main.append(val, mat); p.side.append(modes, add, take, tools, xHead, xSub, xWork, xGo, xSet, p.note);
    let was = null;   // what the mat held last time, so only new counters pop in
    /** One tile: an x tile (x or −x) or a 1 counter (+ or −), not tappable. */
    const tile = (x, neg, cls) => { const t = h("i", (x ? "xt-x" : "ct-c big") + (neg ? " n" : " p") + (cls ? " " + cls : "")); t.textContent = x ? (neg ? "−x" : "x") : neg ? "−" : "+"; t.setAttribute("aria-hidden", "true"); return t; };
    /** v tiles of one kind into box. */
    const tiles = (box, v, x, cls) => { for (let i = 0; i < Math.abs(v); i++) box.appendChild(tile(x, v < 0, cls)); };
    const group = (lab, kids) => { const g = h("div", "xt-grp"); g.appendChild(h("span", "xt-gl", lab)); const body = h("div", "xt-gb"); kids.forEach((c) => body.appendChild(c)); g.appendChild(body); return g; };
    function drawExpr(K) {
        const [a, b, c, d] = K.e, flip = K.s >= 1 && K.op === "−", C = flip ? -c : c, D = flip ? -d : d, ans = M.xtAns(K);
        clear(mat); mat.classList.add("xt-mat");
        const tap = (el, fn, lab) => { el.setAttribute("role", "button"); el.tabIndex = 0; el.removeAttribute("aria-hidden"); el.setAttribute("aria-label", lab); el.classList.add("xt-tap");
            el.onclick = (e) => { e.stopPropagation(); fn(); }; el.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } }; };
        if (K.s <= 1) {
            const m1 = h("div", "xt-line"); tiles(m1, a, true); tiles(m1, b, false); mat.appendChild(group(M.xtLin(a, b), [m1]));
            const tr = h("div", "xt-line" + (flip ? " flipped" : ""));
            if (K.s === 0 && K.op === "−") M.xtTray(K).forEach((t, i) => {   // tap each tile to flip it
                const f = M.xtFlipped(K, i), el = tile(t.x, t.neg !== f, f ? "flip" : ""); tr.appendChild(el);
                tap(el, () => { const r = M.xtFlip(st(k), i); if (!r) return; p.say(r === "all" ? "Every tile flipped: subtracting is adding the opposite." : ""); save(); }, "Flip this " + (t.x ? "x tile" : "1"));
            });
            else { tiles(tr, C, true, flip ? "flip" : ""); tiles(tr, D, false, flip ? "flip" : ""); }
            const lab = K.op === "+" ? "Add " + M.xtLin(c, d) : flip ? "Add the opposite: " + M.xtLin(C, D) : "Take away " + M.xtLin(c, d) + ": tap each tile to flip it";
            const g2 = group(lab, [tr]); g2.classList.add("xt-tray"); mat.appendChild(g2);
        } else if (K.s === 2) {
            /* one mat, hands on: drag a tile onto its opposite (or tap one, then its opposite) and the zero pair goes */
            const T = [], put = (v, x, inn) => { for (let i = 0; i < Math.abs(v); i++) T.push({ x, neg: v < 0, inn }); };
            put(a, true, false); put(C, true, true); put(b, false, false); put(D, false, true);
            const Z = K.z || [0, 0];
            [true, false].forEach((x, zi) => [false, true].forEach((neg) => { for (let n = 0; n < Z[zi]; n++) { const j = T.map((t) => t.x === x && t.neg === neg).lastIndexOf(true); if (j >= 0) T.splice(j, 1); } }));
            const m1 = h("div", "xt-line xt-free"); let sel = -1;
            const els = T.map((t, i) => { const el = tile(t.x, t.neg, t.inn ? "xt-in" : ""); el.dataset.ti = i; m1.appendChild(el); return el; });
            const drop = (i, j) => {
                const r = M.xtDrop(st(k), T[i], T[j]); sel = -1; els.forEach((e) => e.classList.remove("sel"));
                if (r.why !== null) { if (r.why) p.say(r.why, "amber"); return; }
                p.say(r.done ? "Every zero pair is gone. What's left is the answer." : (T[i].x ? "x and −x" : "+1 and −1") + ": a zero pair, worth 0."); save();
            };
            const pick = (i) => { if (sel === i) { sel = -1; els[i].classList.remove("sel"); return; } if (sel < 0) { sel = i; els[i].classList.add("sel"); return; } drop(sel, i); };
            els.forEach((el, i) => {
                tap(el, () => pick(i), (T[i].neg ? "Negative " : "Positive ") + (T[i].x ? "x tile" : "1") + ". Drag it onto its opposite");
                let x0 = 0, y0 = 0, ghost = null;
                drag(p, el, {
                    down: (e) => { x0 = e.clientX; y0 = e.clientY; ghost = null; },
                    move: (e) => { if (!ghost && Math.hypot(e.clientX - x0, e.clientY - y0) < 6) return; if (!ghost) { ghost = el.cloneNode(true); ghost.classList.add("bal-ghost", "xt-ghost"); document.body.appendChild(ghost); el.classList.add("lift"); } ghost.style.left = e.clientX + "px"; ghost.style.top = e.clientY + "px"; },
                    up: (e, cancel) => {
                        if (!ghost) { if (!cancel) pick(i); return; }
                        ghost.remove(); ghost = null; el.classList.remove("lift"); if (cancel) return;
                        const on = document.elementFromPoint(e.clientX, e.clientY), t = on && on.closest && on.closest("[data-ti]");
                        if (t && m1.contains(t) && t !== el) drop(i, +t.dataset.ti); else p.say("Drop it on its opposite.");
                    },
                });
                el.onclick = null;   // the drag's tap does it
            });
            mat.appendChild(group(T.length ? "All on one mat: drag a tile onto its opposite" : "All on one mat", [T.length ? m1 : h("span", "xt-zero", "0")]));
        } else {
            const L = M.xtLeft(K);
            const kind = (p1, p2, x, lab) => {
                const z = x ? L[0] : L[1], left = p1 + p2, kids = [];
                if (K.s === 3) for (let i = 0; i < z; i++) { const pr = h("div", "xt-pair"); pr.append(tile(x, false), tile(x, true)); kids.push(pr); }
                const rest = h("div", "xt-line"); tiles(rest, left, x); if (rest.firstChild) kids.push(rest);
                if (!kids.length) kids.push(h("span", "xt-zero", "0"));
                return group(lab + (K.s === 3 && z ? ": " + z + (z === 1 ? " zero pair" : " zero pairs") : ""), kids);
            };
            mat.append(kind(a, C, true, "x tiles"), kind(b, D, false, "Ones"));
        }
        val.innerHTML = ""; val.append(h("span", "ct-sum", K.s >= 4 ? "What's left" : "Step " + (K.op === "+" && K.s ? K.s : K.s + 1) + " of " + (K.op === "+" ? 4 : 5)), h("b", "ct-v xt-v", K.s >= 4 ? M.xtLin(...ans) : "?"));
        clear(xHead); xHead.textContent = M.xtSum(K); xHead.classList.toggle("done", K.s >= 4);
        clear(xWork); M.xtWork(K).forEach((w, i) => { const li = h("li", i === 0 ? "first" : ""); li.append(h("b", "", (i ? "= " : "") + w.t)); if (w.why) li.append(h("span", "xt-why", w.why)); xWork.appendChild(li); });
        xSub.textContent = [K.op === "−" ? "The first expression is on the mat. Subtracting the second? Tap each of its tiles to flip it to its opposite." : "The first expression is on the mat. Adding the second: its tiles go in as they are.",
            "Every tile flipped: x became −x and −x became x, + became − and − became +. That's −(" + M.xtLin(c, d) + ") = " + M.xtLin(-c, -d) + ".",
            "Everything is on one mat. Drag a tile onto its opposite to cancel a zero pair, or tap one and then its opposite.",
            M.xtLeft(K).some(Boolean) ? "Like terms side by side: each x with a −x is a zero pair, and so is each + with a −." : "Every zero pair is gone. What's left?",
            "Zero pairs are gone. What's left is the answer: " + M.xtLin(...ans) + "."][K.s];
        oAdd.setAttribute("aria-pressed", String(K.op === "+")); oSub.setAttribute("aria-pressed", String(K.op === "−"));
        xS.forEach((w) => w.refresh());
        bBack.disabled = K.s === 0; bNext.disabled = K.s >= 4; bNext.classList.toggle("mt-ans", K.s >= 3);
        mat.setAttribute("aria-label", "x tile mat: " + M.xtSum(K));
    }
    function counter(kind, i) {
        const fresh = was && i >= was[kind], c = h("button", "ct-c big " + kind + (fresh ? " new" : "")); c.type = "button"; c.textContent = kind === "p" ? "+" : "−"; if (fresh) c.style.setProperty("--d", ((i - was[kind]) * 0.04) + "s");
        c.setAttribute("aria-label", "Take away this " + (kind === "p" ? "positive" : "negative") + " counter");
        c.onclick = (e) => { e.stopPropagation(); const why = M.ctTake(st(k), kind); if (!why) save(); };
        return c;
    }
    p.sync = () => {
        const K = st(k), v = M.ctValue(K), z = Math.min(K.p, K.n), ex = K.m === "expr";
        mInt.setAttribute("aria-pressed", String(!ex)); mExp.setAttribute("aria-pressed", String(ex));
        intEls.forEach((e) => { e.hidden = ex; }); expEls.forEach((e) => { e.hidden = !ex; });
        if (ex) { drawExpr(K); return; }
        mat.classList.remove("xt-mat"); mat.setAttribute("aria-label", "Counter mat");
        clear(mat);
        if (K.pr && z) {
            const pairs = h("div", "ct-pairs"); for (let i = 0; i < z; i++) { const pr = h("div", "ct-pair"); pr.append(counter("p", i), counter("n", i)); pairs.appendChild(pr); } mat.appendChild(pairs);
            const rest = h("div", "ct-rest"); for (let i = z; i < K.p; i++) rest.appendChild(counter("p", i)); for (let i = z; i < K.n; i++) rest.appendChild(counter("n", i)); if (rest.firstChild) mat.appendChild(rest);
        } else {
            const ps = h("div", "ct-side"), ns = h("div", "ct-side"); for (let i = 0; i < K.p; i++) ps.appendChild(counter("p", i)); for (let i = 0; i < K.n; i++) ns.appendChild(counter("n", i));
            if (K.p) mat.appendChild(ps); if (K.n) mat.appendChild(ns);
        }
        if (!K.p && !K.n) mat.appendChild(h("p", "ct-empty", "Empty mat: the value is 0."));
        val.innerHTML = ""; val.append(h("span", "ct-sum", K.p + " positive, " + K.n + " negative"), h("b", "ct-v" + (v > 0 ? " pos" : v < 0 ? " neg" : ""), (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v)));
        tPr.setAttribute("aria-pressed", String(K.pr)); was = { p: K.p, n: K.n };
    };
    return p;
}

/* Hand-offs between the math panels (Dec 16, Plane explorer Phase 3). Plane explorer turns into Number line zoom, Line
   explorer or Pythagorean squares in its own spot (a math panel is as wide as the plane, so one never fits beside it on
   the board), with the same numbers; that panel's "Back to the plane" turns it back. pl marks a panel standing in for the
   plane; it goes whenever the panel is turned off (js/panels.js panelOff). Only where there is a board to change (the
   board, the Remote, the Board Builder): a student's own copy (js/follow.js) has none, so the buttons stay hidden there.
   Each hand-off is one save (js/boardApp.js mt.swap), carrying any change the panel itself still had waiting. */
const hand = {
    ok: () => !!(api && api.mt && !api.student),
    zoomX(carry) { NZ.nzFromPlane(M.mtOf(api.S.tools, "nlz"), carry, Date.now()); api.mt.swap("plane", "nlz"); },
    /** from the number line the pins rise back from the x-axis (hz); from the other panels the plane simply comes back */
    toPlane(from) { if (from === "nlz") M.mtOf(api.S.tools, "plane").hz = Date.now(); api.mt.swap(from, "plane"); },
    line(a, b) { const L = M.mtOf(api.S.tools, "line"); L.a = a.slice(); L.b = b.slice(); L.pl = true; api.mt.swap("plane", "line"); },
    pyth(a, b) { const Y = M.mtOf(api.S.tools, "pyth"); Y.a = a; Y.b = b; Y.pl = true; api.mt.swap("plane", "pyth"); },
};
/** "Back to the plane" on a panel the plane turned into (mtBody shows it while the panel's state has pl). */
function addBack(p, k) {
    const b = btn("Back to the plane", "mt-back", () => { if (hand.ok()) hand.toPlane(k); }, "Turn this panel back into Plane explorer");
    b.hidden = true; p.backBtn = b; return b;
}
const CTX = () => ({ shell, h, btn, st, save, s, txt, svgPt, drag, clear, grid, stepper, M, hand, api: () => api });
const MAKE = { balance: makeBalance, chance: makeChance, line: makeLine, xform: makeXform, pyth: makePyth, counters: makeCounters, angle: (k) => makeAngle(k, CTX()), fn: (k) => makeFn(k, CTX()), area: (k) => makeArea(k, CTX()), nl: (k) => makeNl(k, CTX()), sys: (k) => makeSys(k, CTX()), scat: (k) => makeScat(k, CTX()), tape: (k) => makeTape(k, CTX()), vol: (k) => makeVol(k, CTX()), sol: (k) => makeSol(k, CTX()), circ: (k) => makeCirc(k, CTX()), ratio: (k) => makeRatio(k, CTX()), story: (k) => makeStory(k, CTX()), cmp: (k) => makeCmp(k, CTX()), tot: (k) => makeTot(k, CTX()), plane: (k) => makePlane(k, CTX(), PL), nlz: (k) => makeNlz(k, CTX(), NZ),
    calc: (k) => makeCalc(k, CTX(), false), sci: (k) => makeCalc(k, CTX(), true), graph: (k) => makeGraph(k, CTX()) };
