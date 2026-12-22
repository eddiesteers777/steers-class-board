/* ==========================================
   Anchor Board — Signal Finder and Spot the Slip in the Student Hub's Arcade (Dec 22 2026, phase 3 of the games audit).
   Both play by The Climb's rules (js/climbCore.js): a level that moves with the student, a miss that shows how and comes
   back with new numbers, no clock, one answer a question. Problems: js/signalCore.js, js/slipCore.js (loaded when a game opens).

   Signal Finder: ten signals on a number line up and down. Type where the signal is; the drone goes where the answer says.
   Spot the Slip: six worked problems. Find the first line that goes wrong (or say every line is right), then pick the line
   that fixes it. Both have to be right to count; after a miss the fix is still there to practise.

   makeHunt(ctx, "signal" | "slip") -> { card(best), view(), active(), busy(), stop() }
   ctx: { key, lk(), cl(), stds(), add(run), xpFor(rights), redraw() }
========================================== */
import * as C from "./climbCore.js?v=2";
import * as Cel from "./hubCelebrate.js?v=3";
import { el, btn, ls, icon, math, listOf, today } from "./hubClimb.js?v=4";

const NS = "http://www.w3.org/2000/svg", MAX = 20, SKILL = "Signal Finder";
/* Standards with worked problems (js/slipCore.js TEMPLATES; tools/hub/signal.test.mjs checks the list), so the Arcade can tell without loading them. */
export const SLIP_STDS = ["7.3", "7.4", "7.5", "7.6", "7.8", "7.9", "8.3", "8.4", "8.5", "8.6", "8.9", "8.11", "8.14", "8.16", "8.25", "8.28", "Alg I.8", "Alg I.11"];
const INFO = {
    signal: { t: "Signal Finder", tag: "Integers", len: 10, one: "Signal", d: "Work out how deep the signal is, then send the drone.", again: "Play again", load: () => import("./signalCore.js?v=1") },
    slip: { t: "Spot the Slip", tag: "Find the mistake", len: 6, one: "Problem", d: "", again: "Play again", load: () => import("./slipCore.js?v=1") },
};
const DRONE = '<g class="dv-dr"><rect x="-17" y="-8" width="34" height="16" rx="8" fill="#F2B33D"/><rect x="-6" y="-14" width="12" height="7" rx="2" fill="#F2B33D"/><circle cx="8" cy="0" r="4" fill="#081B45"/><path d="M-17-5l-7-4v18l7-4zM-9-16h18" stroke="#FFE3A6" stroke-width="2" fill="#FFE3A6"/></g>';
const ART = {
    signal: '<svg viewBox="0 0 200 110" aria-hidden="true"><path d="M0 40q12-7 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0V110H0z" fill="#17458F"/><path d="M52 8v94M46 20h12M46 40h12M46 60h12M46 80h12M46 100h12" stroke="#B9D3EE" stroke-width="2.5"/><path d="M118 40v40" stroke="#F2B33D" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/><g transform="translate(118 82)">' + DRONE + '</g><circle cx="160" cy="84" r="5" fill="#7FD8BE"/><path d="M150 84a10 10 0 0 1 20 0M143 84a17 17 0 0 1 34 0" fill="none" stroke="#7FD8BE" stroke-width="2.5"/></svg>',
    slip: '<svg viewBox="0 0 200 110" aria-hidden="true"><rect x="38" y="10" width="106" height="90" rx="9" fill="#E8F0FA"/><path d="M52 30h64M52 50h50M52 70h72M52 88h40" stroke="#5B7FB5" stroke-width="5" stroke-linecap="round"/><rect x="46" y="59" width="90" height="21" rx="6" fill="none" stroke="#F2B33D" stroke-width="4"/><circle cx="150" cy="70" r="19" fill="rgba(8,27,69,.55)" stroke="#F2B33D" stroke-width="5"/><path d="m164 84 14 14" stroke="#F2B33D" stroke-width="7" stroke-linecap="round"/></svg>',
};
const N = (n) => String(n).replace("-", "−");

/* ---------- Signal Finder's picture: 20 above to 20 below, 0 is the water ---------- */
const H = 440, Yof = (n) => 20 + ((MAX - Math.max(-MAX, Math.min(MAX, n))) / (2 * MAX)) * (H - 40);
function sea(p, at, shown) {
    const box = el("div", "dv-sea"), s = document.createElementNS(NS, "svg"), end = p && p.legs[p.legs.length - 1], w = Yof(0); let h = "";
    s.setAttribute("viewBox", "0 0 260 " + H); s.setAttribute("role", "img");
    s.setAttribute("aria-label", "Number line from −20 to 20. The drone is at " + N(at) + (shown ? ". The signal is at " + N(end) : "") + ".");
    h += '<rect width="260" height="' + w + '" fill="#2A5BB8"/><rect y="' + w + '" width="260" height="' + (H - w) + '" fill="#0B2559"/><path d="M78 ' + w + 'q11-7 23 0t23 0 23 0 23 0 23 0 23 0 23 0 23 0" fill="none" stroke="#7FAEDD" stroke-width="4"/>';
    h += '<path d="M64 20V' + (H - 20) + '" stroke="#B9D3EE" stroke-width="2.5"/>';
    for (let n = -MAX; n <= MAX; n++) { const five = n % 5 === 0, y = Yof(n); h += '<path d="M' + (five ? 54 : 59) + " " + y + "H" + (five ? 74 : 69) + '" stroke="#B9D3EE" stroke-width="' + (five ? 2.5 : 1.2) + '"/>'; if (five) h += '<text x="46" y="' + (y + 5) + '" text-anchor="end" font-size="16" font-weight="700" fill="#fff">' + N(n) + "</text>"; }
    if (shown) {   // the right path, one stop at a time, and the signal
        for (let i = 1; i < p.legs.length; i++) { const x = 100 + (i - 1) * 17, a = Yof(p.legs[i - 1]), b = Yof(p.legs[i]), d = b > a ? 1 : -1; h += '<path d="M' + x + " " + a + "V" + (b - d * 7) + '" stroke="#7FD8BE" stroke-width="3.5" fill="none"/><path d="M' + (x - 6) + " " + (b - d * 9) + "l6 " + d * 9 + " 6 " + -d * 9 + 'z" fill="#7FD8BE"/>'; }
        const y = Yof(end); h += '<path d="M74 ' + y + 'H236" stroke="#7FD8BE" stroke-width="1.5" stroke-dasharray="3 5"/><circle cx="236" cy="' + y + '" r="6" fill="#7FD8BE"/><path d="M225 ' + y + "a11 11 0 0 1 22 0M218 " + y + 'a18 18 0 0 1 36 0" fill="none" stroke="#7FD8BE" stroke-width="2.5"/>';
    }
    h += '<g class="dv-at" style="transform:translate(196px,' + Yof(at) + 'px)">' + DRONE + "</g>"; s.innerHTML = h; box.append(s); return box;
}

export function makeHunt(ctx, g) {
    const I = INFO[g], MEM = ctx.key + ":" + g, R = el("section", "ar-game cl-game hn-game hn-" + g);
    let G = null, bank = null;   // G: { step: load | fail | play | over, c, typed, pick, st: ask | fix | shown, line, found, fixed, at (the drone) }

    const mine = () => { const s = ctx.stds() || {}, f = (l) => (l || []).filter((x) => SLIP_STDS.includes(x)); return g === "signal" ? { now: [SKILL], old: [] } : { now: f(s.now), old: f(s.old) }; };
    async function open() {
        const me = G = { step: "load" }; Cel.play("tap"); ctx.redraw();
        try { bank = bank || await I.load(); } catch (e) { if (G === me) { G.step = "fail"; ctx.redraw(); } return; }
        if (G !== me) return;
        const s = mine(), m = ls.get(MEM), seed = Math.floor(Math.random() * 2147483646) + 1;
        const c = C.newClimb({ now: s.now, old: s.old, cl: ctx.cl(), miss: m && Array.isArray(m.miss) ? m.miss : [], seed, bank, len: I.len, pre: g === "slip" ? "Slip " : "" });
        if (c && c.item) { G = { step: "play", c }; fresh(); } else G = { step: "fail" };
        ctx.redraw(); window.scrollTo(0, 0);
    }
    function fresh() { const it = G.c.item; Object.assign(G, { st: "ask", typed: "", pick: null, line: null, found: false, fixed: "", at: g === "signal" && it.from != null ? it.from : 0 }); }
    function send() { if (!G || !G.c || G.sent || !G.c.log.length) return; G.sent = true; ls.set(MEM, { miss: Object.keys(G.c.miss).slice(-6) }); ctx.add(C.climbRound(G.c, g)); }
    const leave = () => { send(); G = null; ctx.redraw(); };
    const paint = () => { if (R.isConnected) draw(); else ctx.redraw(); };
    const ready = () => (g === "signal" ? !!C.readNum(G.typed) : G.st === "fix" ? G.fixed !== "" : G.line != null);
    function finish(given) {
        G.c = C.climbAnswer(G.c, given, today()); G.st = "shown"; const L = G.c.last; Cel.play(L.ok ? (L.up || L.top ? "win" : "in") : "miss"); paint();
        const m = R.querySelector(".cl-msg"); if (m && window.innerWidth < 900) m.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
    function check() {
        if (!G || G.step !== "play" || G.st === "shown" || !ready()) return;
        const it = G.c.item;
        if (g === "signal") {
            const n = C.readNum(G.typed), v = n.n / n.d, from = Yof(G.at); G.at = it.land(v); finish(G.typed);
            const d = R.querySelector(".dv-at"); if (d && d.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) d.animate([{ transform: "translate(196px," + from + "px)" }, { transform: "translate(196px," + Yof(G.at) + "px)" }], { duration: 700, easing: "ease-in-out" });
            return;
        }
        if (G.st === "ask") {
            G.found = G.line === it.at;
            if (it.at < 0) return finish(G.found ? "ok" : "no");   // nothing to fix
            G.st = "fix"; Cel.play(G.found ? "in" : "miss"); paint(); const f = R.querySelector(".sl-fix"); if (f) f.scrollIntoView({ block: "nearest", behavior: "smooth" }); return;
        }
        finish(G.found && G.fixed === it.good[it.at] ? "ok" : "no");
    }
    function nextQ() {
        if (!G || G.step !== "play" || G.st !== "shown") return;
        const n = C.climbNext(G.c, bank);
        if (n) { G.c = n; fresh(); paint(); window.scrollTo(0, 0); return; }
        G.xp = ctx.xpFor(G.c.camps); G.step = "over"; send(); Cel.play("win"); ctx.redraw(); window.scrollTo(0, 0);
        if (G.c.camps >= I.len * 0.7) setTimeout(() => { const h = R.querySelector(".cl-over"); if (h) Cel.confetti(h, 90); }, 50);
    }
    function type(k) {
        if (!G || g !== "signal" || G.st !== "ask") return; let t = G.typed;
        if (k === "del") t = t.slice(0, -1); else if (k === "±") t = t.startsWith("-") ? t.slice(1) : "-" + t; else if (t.length < 4) t += k;
        if (t !== G.typed) { G.typed = t; paint(); }
    }

    /* ---------- drawing ---------- */
    function bar(sub) {
        const b = el("div", "ar-gbar"), back = btn("ar-gx", null, leave); back.append(icon("back"), el("span", null, "Arcade")); back.setAttribute("aria-label", "Back to the Arcade");
        const t = el("div", "ar-gtitle"), s = el("div", "ar-gstars"), n = G && G.c ? G.c.camps : 0; t.append(el("b", null, I.t), el("span", null, sub));
        s.append(icon("star", "on"), el("b", null, String(n))); s.setAttribute("aria-label", n + " right"); b.append(back, t, s); return b;
    }
    function draw() {
        R.replaceChildren();
        if (G.step === "load" || G.step === "fail") {
            const c = el("div", "bd-q cl-wait"); c.setAttribute("role", "status"); c.append(el("h3", null, G.step === "load" ? "Getting your problems…" : "The problems didn't load"));
            if (G.step === "fail") c.append(el("p", "bd-ask", "Check the wifi and try again."), btn("pbtn go ar-act", "Try again", open)); R.append(bar(""), c); return;
        }
        if (G.step === "over") { R.append(bar("Round done"), over()); return; }
        const c = G.c, it = c.item, st = el("div", "cl-stage"), q = el("div", "bd-q cl-q"), head = el("div", "cl-qh");
        head.append(el("span", "cl-std", g === "signal" ? it.name || I.tag : it.std), el("span", "cl-lv", "Level " + it.lvl)); if (g === "signal") head.firstChild.remove();
        if (it.back) head.append(el("span", "cl-back", "Back with new numbers")); q.append(head);
        if (g === "signal") { diveQ(q, it); const side = el("div", "cl-side bd-card dv-side"); side.append(sea(it, G.at, G.st === "shown")); st.append(q, side); }
        else { slipQ(q, it); st.className += " sl-stage"; st.append(q); }
        R.append(bar(I.one + " " + (c.i + 1) + " of " + c.len), st);
    }
    const action = (q, text) => { const go = btn("pbtn go ar-act bd-check", text, check); go.disabled = !ready(); q.append(go); };
    function tail(q, m) { const c = G.c, L = c.last, it = c.item; if (!L.ok) m.append(el("span", null, !it.back && c.i + 1 < c.len ? "This kind comes back soon with new numbers." : "This kind comes back next time you play."));
        else if (L.up) m.append(el("span", "cl-lvup", "Level " + L.up + (g === "slip" ? " on " + it.std : "") + ". The next ones are harder.")); else if (L.top) m.append(el("span", "cl-lvup", "Two in a row at level 3. That's the top level."));
        q.append(m, btn("pbtn go ar-act bd-next", c.i + 1 < c.len ? "Next" : "See how you did", nextQ)); }
    function diveQ(q, it) {
        const asking = G.st === "ask", L = G.c.last;
        q.append(el("p", "hn-ask", it.ask || "Where is the signal?"), math("div", "cl-text dv-ex", it.q));
        const a = el("div", "cl-ans" + (asking ? "" : L.ok ? " ok" : " no")); a.append(el("b", null, G.typed === "" ? "?" : N(G.typed))); a.setAttribute("aria-label", "Your answer: " + (G.typed || "empty")); q.append(a);
        if (asking) { const w = el("div", "ar-keys bd-keys cl-keys"); ["1", "2", "3", "4", "5", "6", "7", "8", "9", "±", "0", "del"].forEach((k) => { const b = btn("ar-key", k === "del" ? null : k === "±" ? "−/+" : k, () => type(k)); if (k === "del") { b.append(icon("del")); b.setAttribute("aria-label", "Delete"); } if (k === "±") b.setAttribute("aria-label", "Make it negative or positive"); w.append(b); }); q.append(w); action(q, "Send the drone"); return; }
        const m = el("div", "ar-msg cl-msg " + (L.ok ? "good" : "show")); m.setAttribute("role", "status");
        if (L.ok) m.append(el("b", null, "Signal found!"), el("span", null, it.st[it.st.length - 1]));
        else { const n = C.readNum(L.given); m.append(el("b", null, bank.missed(it, n.n / n.d))); const ol = el("ol", "cl-steps"); it.st.forEach((x) => ol.append(math("li", null, x))); m.append(ol); const an = el("span", "cl-was"); an.append("The answer is ", el("b", null, it.a), "."); m.append(an); }
        tail(q, m);
    }
    function slipQ(q, it) {
        const ask = G.st === "ask", fix = G.st === "fix", shown = G.st === "shown", none = it.at < 0;
        q.append(math("div", "cl-text", it.q), el("p", "hn-ask", ask ? "Tap the first line that goes wrong. Some have no mistake." : none ? "Every line is right." : "The slip is in line " + (it.at + 1) + "."));
        const list = el("div", "sl-lines"); list.setAttribute("role", "group"); list.setAttribute("aria-label", "The worked problem");
        it.lines.forEach((x, i) => {
            const b = btn("sl-line" + (!ask && i === it.at ? " slip" : "") + (!ask && !G.found && i === G.line ? " mine" : ""), null, () => { if (G.st === "ask") { G.line = i; paint(); } });
            b.append(el("i", null, String(i + 1)), math("span", null, x)); b.setAttribute("aria-pressed", String(G.line === i)); b.disabled = !ask; if (!ask && !G.found && i === G.line) b.append(el("em", null, none ? "This line is right" : i < it.at ? "This one is right" : "Follows from the slip")); list.append(b);
        });
        q.append(list);
        if (ask) { const b = btn("sl-line sl-none", "Every line is right", () => { G.line = -1; paint(); }); b.setAttribute("aria-pressed", String(G.line === -1)); q.append(b); action(q, "Check"); return; }
        if (!none) {
            const w = el("div", "sl-fix"); w.append(el("p", "hn-ask", (shown ? "" : G.found ? "You found it. " : "Not that one. For practice: ") + "What should line " + (it.at + 1) + " say?"));
            const ch = el("div", "cl-ch"), right = it.good[it.at]; ch.setAttribute("role", "group"); ch.setAttribute("aria-label", "Choices");
            it.fix.forEach((x, k) => { const b = btn("cl-chb" + (shown && x === right ? " ok" : shown && x === G.fixed ? " no" : ""), null, () => { if (G.st === "fix") { G.fixed = x; paint(); } }); b.append(el("i", null, "ABCD"[k]), math("span", null, x)); b.setAttribute("aria-pressed", String(G.fixed === x)); b.disabled = shown; ch.append(b); });
            w.append(ch); q.append(w); if (fix) { action(q, "Check the fix"); return; }
        }
        const L = G.c.last, m = el("div", "ar-msg cl-msg " + (L.ok ? "good" : "show")); m.setAttribute("role", "status");
        m.append(el("b", null, L.ok ? (none ? "Right. No slip in this one." : "Found it and fixed it!") : none ? "This one had no mistake." : G.found ? "You found the slip. The fix was different." : G.fixed === it.good[it.at] ? "Your fix is right. Finding the line is the other half." : "Not yet. Here's the slip:"));
        if (!none) { m.append(math("span", null, it.why)); const r = el("div", "sl-good"); r.append(el("span", null, "Worked right:")); it.good.forEach((x) => r.append(math("b", null, x))); m.append(r); }
        tail(q, m);
    }
    function over() {
        const c = G.c, w = el("div", "cl-stage sl-stage cl-over"), q = el("div", "bd-q cl-q"), n = c.camps;
        q.append(el("h2", null, g === "signal" ? (n === c.len ? "You found every signal!" : "You found " + n + " of " + c.len + " signals") : n === c.len ? "You fixed every one!" : n + " of " + c.len + " found and fixed"));
        if (G.xp) q.append(el("p", "cl-sum", "+" + G.xp + " XP."));
        const t = el("div", "cl-rows");
        [...new Set(c.log.map((x) => x[0]))].forEach((s) => { const mine = c.log.filter((x) => x[0] === s), r = el("div", "cl-row"), dots = el("span", "cl-dots"); mine.forEach((x) => dots.append(el("i", x[2] ? "on" : ""))); dots.setAttribute("aria-label", mine.filter((x) => x[2]).length + " of " + mine.length + " right"); dots.setAttribute("role", "img");
            r.append(el("b", null, s === SKILL ? "Integers" : s.replace(/^Slip /, "")), dots, el("span", null, "Level " + c.cl[s].lv + (c.cl[s].top ? ", top level" : ""))); t.append(r); });
        q.append(t); const miss = Object.keys(c.miss).slice(0, 4);
        if (miss.length) { const bx = el("div", "ar-msg show"); bx.append(el("b", null, "Coming back next time")); miss.forEach((id) => { const x = bank.template(id); if (x) bx.append(el("span", null, x.name)); }); q.append(bx); }
        const f = el("div", "cl-btns"); f.append(btn("pbtn go ar-act", I.again, open), btn("pbtn ghost", "Back to the Arcade", leave)); q.append(f); w.append(q); return w;
    }

    document.addEventListener("keydown", (ev) => {
        if (!G || !R.isConnected || ev.ctrlKey || ev.metaKey || ev.altKey || document.querySelector(".cel") || G.step !== "play") return;
        const tg = ev.target; if (tg && (tg.tagName === "INPUT" || tg.tagName === "TEXTAREA" || tg.isContentEditable)) return;
        const k = ev.key, hit = (fn) => { ev.preventDefault(); if (!ev.repeat || k === "Backspace") fn(); };
        if (k === "Enter") return hit(G.st === "shown" ? nextQ : check);
        if (g === "signal") { if (/^[0-9]$/.test(k)) hit(() => type(k)); else if (k === "-") hit(() => type("±")); else if (k === "Backspace") hit(() => type("del")); return; }
        const it = G.c.item;
        if (G.st === "ask" && /^[1-9]$/.test(k) && +k <= it.lines.length) hit(() => { G.line = +k - 1; paint(); }); else if (G.st === "ask" && k === "0") hit(() => { G.line = -1; paint(); });
        else if (G.st === "fix" && k.length === 1) { const n = "abcd".indexOf(k.toLowerCase()); if (n >= 0 && it.fix[n] != null) hit(() => { G.fixed = it.fix[n]; paint(); }); }
    });

    return {
        view() { draw(); return R; },
        active: () => !!G, busy: () => !!G && G.step !== "over",
        stop() { send(); G = null; },
        /** The Arcade's cabinet, or null when none of the class's standards have worked problems. */
        card(best) {
            const s = mine(); if (!s.now.length && !s.old.length) return null;
            const c = el("article", "ar-cab hn-cab hn-cab-" + g), art = el("div", "ar-art"), t = el("div", "ar-cabt"), foot = el("div", "ar-cabf"), bl = el("span", "ar-best"); art.innerHTML = ART[g];
            const on = (s.now.length ? s.now : s.old).slice(0, 3);
            t.append(el("span", "ar-tag", I.tag), el("h3", null, I.t), el("p", null, g === "signal" ? I.d : "Someone's work on " + listOf(on) + " has a mistake. Find it and fix it."));
            bl.append(icon("star"), el("span", null, best.n ? "Best: " + best.hi + " of " + I.len : "New")); const play = btn("ar-play", null, open); play.append(icon("play"), el("span", null, "Play")); play.setAttribute("aria-label", "Play " + I.t);
            foot.append(bl, play); c.append(art, t, foot); return c;
        },
    };
}
