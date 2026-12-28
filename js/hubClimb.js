/* ==========================================
   Anchor Board — The Climb in the Student Hub's Arcade (Dec 22 2026; rules in js/climbCore.js).
   Ten fresh questions on the class's standards, now and before. The question is on the left; the mountain, with their
   character on it, is on the right. A right answer moves up a camp. A miss shows how and stays put.
   The problem templates (js/freshAll.js) load only when a climb opens, so the Arcade opens as fast as before.
   A finished climb (or the questions done when they leave) goes in the Arcade's one save, like every other round.

   makeClimb(ctx) -> { card(stds), open(), words(best), view(), active(), busy(), stop() }
   ctx: { key, lk(), cl() (their record, waiting rounds included), ft(), stds(), add(run), xpFor(rights), redraw() }
========================================== */
import * as C from "./climbCore.js?v=3";
import * as Buddy from "./buddy.js?v=2";
import * as Cel from "./hubCelebrate.js?v=4";
import { mathText } from "./vaultCore.js?v=80";
import { withFigures } from "./figures.js?v=4";
import { cabCard } from "./cabCard.js?v=27";

/* Used by js/hubHunt.js too: el, btn, ls, icon, math, today, listOf. */
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
export const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ok */ } } };
const NS = "http://www.w3.org/2000/svg";
const ICON = { back: '<path d="M20 12H5M11 5l-7 7 7 7"/>', play: '<path d="M7 4.5v15l12-7.5z"/>', star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>', up: '<path d="m3 19 6-10 4 6 3-4 5 8z"/>', del: '<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="m17 9-6 6M11 9l6 6"/>' };
export const icon = (k, cls) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); if (cls) s.setAttribute("class", cls); s.innerHTML = ICON[k]; return s; };
const dollars = (t) => String(t == null ? "" : t).replace(/§/g, "$");
export const math = (tag, cls, text) => { const e = el(tag, cls); e.append(withFigures(dollars(text), mathText)); return e; };
export const today = () => new Date().toISOString().slice(0, 10);   // the server counts the day the same way (UTC)
/** Where a game goes back to: "my games" when it was opened from their game work (Dec 25), else the Arcade. */
export const homeOf = (ctx) => (ctx.home && ctx.home()) || "", backTo = (ctx) => "Back to " + (homeOf(ctx) || "the Arcade"), homeBar = (ctx) => ({ "my games": "My games", "the hub": "Hub" }[homeOf(ctx)] || "Arcade");   // homeBar: the same, on the small button in a game's bar
export const listOf = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);

/* A question's answer, the same in The Climb and the puzzle games (js/hubBoards.js): a number typed on this pad, or one of its choices. */
/** What is typed after key k. */
export function typeNum(t, k) {
    if (k === "del") return t.slice(0, -1); if (k === "±") return t.startsWith("-") ? t.slice(1) : "-" + t;
    if (k === " ") return /^-?\d+$/.test(t) ? t + " " : t; if (k === "/") return /\d$/.test(t) && !/[/.]/.test(t) ? t + "/" : t; if (k === ".") return /[./ ]/.test(t) ? t : t + ".";
    return t.length < 12 ? t + k : t;
}
export function numKeys(type) {
    const w = el("div", "ar-keys bd-keys cl-keys");
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "±", "0", "del", ".", "/", " "].forEach((k) => {
        const b = btn("ar-key" + (k === " " ? " cl-mix" : ""), k === "del" ? null : k === "±" ? "−/+" : k === " " ? "1 ½" : k, () => type(k));
        if (k === "del") b.append(icon("del"));
        const say = { del: "Delete", "±": "Make it negative or positive", ".": "Decimal point", "/": "Fraction bar", " ": "Space, for a whole number and a fraction like 1 2/3" }[k]; if (say) b.setAttribute("aria-label", say);
        w.append(b);
    });
    return w;
}
/** The box their number goes in. ok: true or false once it is checked. */
export function typedBox(it, typed, ok) {
    const a = el("div", "cl-ans" + (ok == null ? "" : ok ? " ok" : " no"));
    if (it.how.pre) a.append(el("span", null, it.how.pre));
    a.append(el("b", null, typed === "" ? "?" : typed.replace("-", "−").replace(/ $/, " _")));
    if (it.how.unit) a.append(el("span", null, it.how.unit.trim()));
    a.setAttribute("aria-label", "Your answer: " + (typed || "empty")); return a;
}
/** The choices. pick: theirs; asking: false once it is checked, and the right one shows. */
export function choiceList(it, pick, asking, onPick) {
    const g = el("div", "cl-ch"); g.setAttribute("role", "group"); g.setAttribute("aria-label", "Choices");
    it.ch.forEach((x, k) => {
        const b = btn("cl-chb" + (!asking && x === it.a ? " ok" : !asking && x === pick ? " no" : ""), null, () => onPick(x));
        b.append(el("i", null, "ABCD"[k]), math("span", null, x)); b.setAttribute("aria-pressed", String(pick === x)); b.disabled = !asking; g.append(b);
    });
    return g;
}
/** The key a keyboard gives this question, or "": a key of the pad, or { pick } for a choice. */
export function keyFor(it, k) {
    if (it.how.typed) return /^[0-9./ ]$/.test(k) ? k : k === "-" ? "±" : k === "Backspace" ? "del" : "";
    const n = k.length === 1 ? "abcd".indexOf(k.toLowerCase()) : -1; return n >= 0 && it.ch[n] != null ? { pick: it.ch[n] } : "";
}

/* The way up: the start, then camps 1 to 10 (10 is the top), on a 320 x 400 picture. */
const CAMPS = [[52, 374], [118, 352], [196, 338], [244, 306], [184, 280], [116, 260], [146, 222], [204, 200], [178, 162], [138, 128], [164, 74]];
const HILL = '<path d="M0 400V318L58 262 92 288 164 62 214 150 238 132 320 284V400Z" fill="#17376F"/><path d="M164 62 214 150 238 132 320 284V400H176Z" fill="#102B5C"/><path d="M164 62 136 150 154 138 168 156 184 134 200 126Z" fill="#E8F0FA"/><path d="M0 400V356Q80 326 160 352T320 344V400Z" fill="#0C2149"/>';
function hill(camps, lk) {
    const box = el("div", "cl-hill"), s = document.createElementNS(NS, "svg"), d = "M" + CAMPS.map((p) => p.join(" ")).join("L");
    s.setAttribute("viewBox", "0 -44 320 444"); s.setAttribute("role", "img"); s.setAttribute("aria-label", camps >= 10 ? "You are at the top" : camps ? "You are at camp " + camps + " of 10" : "You are at the bottom of the mountain");
    s.innerHTML = HILL + '<path d="' + d + '" fill="none" stroke="rgba(185,211,238,.45)" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/><path d="M' + CAMPS.slice(0, camps + 1).map((p) => p.join(" ")).join("L") + '" fill="none" stroke="#F2B33D" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
        CAMPS.slice(1).map(([x, y], i) => '<circle cx="' + x + '" cy="' + y + '" r="' + (i === 9 ? 7 : 5) + '" fill="' + (i < camps ? "#F2B33D" : "#081B45") + '" stroke="' + (i < camps ? "#FFE3A6" : "#B9D3EE") + '" stroke-width="2"/>').join("") +
        '<path d="M164 74V40l24 9-24 9" fill="' + (camps >= 10 ? "#F2B33D" : "none") + '" stroke="#F2B33D" stroke-width="3" stroke-linejoin="round"/>';
    const [x, y] = CAMPS[camps], b = el("div", "cl-buddy"); b.style.left = (x / 320) * 100 + "%"; b.style.top = ((y + 44) / 444) * 100 + "%"; b.innerHTML = Buddy.svg(lk, { size: 78 });
    box.append(s, b); return box;
}
const cabArt = '<svg viewBox="0 0 320 124" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 124V92l48-34 34 24 72-66 44 50 26-16 96 60v14z" fill="#17376F"/><path d="m154 16 44 50 26-16 96 60v14H168z" fill="#102B5C"/><path d="m154 16-26 32 14-5 12 11 12-13 14 4z" fill="#E8F0FA"/><path d="M26 112 92 98l58-10-30-20 28-20 6-30" fill="none" stroke="#F2B33D" stroke-width="3.5" stroke-dasharray="1 8" stroke-linecap="round"/><path d="M154 16V-2" stroke="#F2B33D" stroke-width="3"/></svg>';

export function makeClimb(ctx) {
    const MEM = ctx.key + ":climb", R = el("section", "ar-game cl-game");
    let G = null, bank = null;   // G: { step: "load" | "fail" | "play" | "over", c, typed, pick, st: "ask" | "shown", sent }

    async function open() {
        const g = G = { step: "load" }; Cel.play("tap"); ctx.redraw();
        const stds = ctx.stds(true) || {};
        try { bank = await (await import("./gameBank.js?v=1")).bankFor(stds.now, stds.old); } catch (e) { if (G === g) { G.step = "fail"; ctx.redraw(); } return; }
        if (G !== g) return;   // they left while it loaded
        const m = ls.get(MEM), seed = Math.floor(Math.random() * 2147483646) + 1;
        const c = C.newClimb({ now: stds.now, old: stds.old, cl: ctx.cl(), miss: m && Array.isArray(m.miss) ? m.miss : [], seed, bank });
        G = c && c.item ? { step: "play", c, typed: "", pick: "", st: "ask", ft0: ctx.ft() } : { step: "fail", none: true };
        ctx.redraw(); window.scrollTo(0, 0);
    }
    /** The questions done go in the Arcade's waiting list, once. */
    function send() {
        if (!G || !G.c || G.sent || !G.c.log.length) return;
        G.sent = true; ls.set(MEM, { miss: Object.keys(G.c.miss).slice(-6) }); ctx.add(C.climbRound(G.c));
    }
    const leave = () => { send(); G = null; ctx.redraw(); };
    const ready = () => (G.c.item.how.typed ? !!C.readNum(G.typed) : !!G.pick);
    function check() {
        if (!G || G.step !== "play" || G.st !== "ask" || !ready()) return;
        G.c = C.climbAnswer(G.c, G.c.item.how.typed ? G.typed : G.pick, today()); G.st = "shown"; if (ctx.tick) ctx.tick(C.climbRound(G.c));
        const L = G.c.last; Cel.play(L.ok ? (L.up || L.top ? "win" : "in") : "miss"); paint();
        const b = R.querySelector(".cl-buddy"); if (b && L.ok) { try { Buddy.animate(b, { move: L.up || L.top ? "dance" : "cheer" }); } catch (e) { /* ok */ } }
        const m = R.querySelector(".cl-msg"); if (m && window.innerWidth < 900) m.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
    function nextQ() {
        if (!G || G.step !== "play" || G.st !== "shown") return;
        const n = C.climbNext(G.c, bank);
        if (n) { G.c = n; G.typed = ""; G.pick = ""; G.st = "ask"; paint(); window.scrollTo(0, 0); return; }
        G.xp = ctx.xpFor(G.c.camps); G.step = "over"; send(); Cel.play("win"); ctx.redraw(); window.scrollTo(0, 0);
        if (G.c.camps >= 7) setTimeout(() => { const h = R.querySelector(".cl-over"); if (h) Cel.confetti(h, 90); }, 50);
    }
    function type(k) {
        if (!G || G.st !== "ask" || !G.c.item.how.typed) return;
        const t = typeNum(G.typed, k);
        if (t !== G.typed) { G.typed = t; paint(); }
    }
    const paint = () => { if (R.isConnected) draw(); else ctx.redraw(); };

    /* ---------- drawing ---------- */
    function bar(sub) {
        const b = el("div", "ar-gbar"), back = btn("ar-gx", null, leave); back.append(icon("back"), el("span", null, homeBar(ctx))); back.setAttribute("aria-label", backTo(ctx));
        const t = el("div", "ar-gtitle"); t.append(el("b", null, "The Climb"), el("span", null, sub));
        const s = el("div", "ar-gstars"); s.append(icon("up", "on"), el("b", null, C.feet(G && G.c ? G.c.ft : 0))); s.setAttribute("aria-label", C.feet(G && G.c ? G.c.ft : 0) + " climbed");
        b.append(back, t, s); return b;
    }
    function draw() {
        R.replaceChildren();
        if (G.step === "load" || G.step === "fail") {
            const c = el("div", "bd-q cl-wait"); c.setAttribute("role", "status");
            c.append(el("h3", null, G.step === "load" ? "Getting your questions…" : G.none ? "No questions for this class yet" : "The questions didn't load"));
            if (G.step === "fail") c.append(el("p", "bd-ask", G.none ? "Your teacher hasn't marked a standard The Climb can use." : "Check the wifi and try again."), btn("pbtn go ar-act", G.none ? backTo(ctx) : "Try again", G.none ? leave : open));
            R.append(bar(""), c); return;
        }
        if (G.step === "over") { R.append(bar("Climb done"), over()); return; }
        const st = el("div", "cl-stage"), side = el("div", "cl-side bd-card"), total = G.ft0 + G.c.ft, pk = C.peakOf(total);
        side.append(hill(G.c.camps, ctx.lk()), el("p", "cl-tot", "Total climbed: " + C.feet(total)));
        if (pk.next) side.append(el("p", "cl-next", C.feet(pk.left) + " to go to the height of " + pk.next[0]));
        st.append(question(), side); R.append(bar("Question " + (G.c.i + 1) + " of " + C.CLIMB.len), st);
    }
    function question() {
        const c = G.c, it = c.item, L = c.last, asking = G.st === "ask", q = el("div", "bd-q cl-q"), head = el("div", "cl-qh");
        head.append(el("span", "cl-std", it.std), el("span", "cl-lv", "Level " + it.lvl));
        if (it.back) head.append(el("span", "cl-back", it.same ? "Back for another try" : "Back with new numbers"));
        q.append(head, math("div", "cl-text", it.q));
        if (it.how.typed) {
            q.append(typedBox(it, G.typed, asking ? null : L.ok));
        } else q.append(choiceList(it, G.pick, asking, (x) => { if (G.st === "ask") { G.pick = x; paint(); } }));
        if (asking) {
            const go = btn("pbtn go ar-act bd-check", "Check", check); go.disabled = !ready(); go.setAttribute("aria-label", "Check (Enter)");
            if (it.how.typed) q.append(numKeys(type)); q.append(go); return q;
        }
        const m = el("div", "ar-msg cl-msg " + (L.ok ? "good" : "show")); m.setAttribute("role", "status");
        if (L.ok) {
            m.append(el("b", null, "Right! Up " + C.feet(L.ft) + "."));
            if (L.up) m.append(el("span", "cl-lvup", "Level " + L.up + " on " + it.std + ". The next ones are harder and climb more."));
            else if (L.top) m.append(el("span", "cl-lvup", "Two in a row at level 3 on " + it.std + ". That's the top level."));
        } else {
            const how = it.st || []; m.append(el("b", null, how.length ? "Not yet. Here's how:" : "Not yet.")); const ol = el("ol", "cl-steps"); how.forEach((s) => ol.append(math("li", null, s))); if (how.length) m.append(ol);
            const an = el("span", "cl-was"); an.append("The answer is ", math("b", null, it.a), "."); m.append(an, el("span", null, !it.back && c.i + 1 < C.CLIMB.len ? (it.same ? "This one comes back soon." : "This kind comes back soon with new numbers.") : it.same ? "This one comes back in your next climb." : "This kind comes back in your next climb."));
        }
        q.append(m, btn("pbtn go ar-act bd-next", c.i + 1 < C.CLIMB.len ? "Next question" : "See your climb", nextQ));
        return q;
    }
    function over() {
        const c = G.c, w = el("div", "cl-stage cl-over"), q = el("div", "bd-q cl-q"), side = el("div", "cl-side bd-card"), total = G.ft0 + c.ft, a = C.peakOf(G.ft0), b = C.peakOf(total);
        q.append(el("h2", null, c.camps >= C.CLIMB.len ? "You made the top!" : "You reached camp " + c.camps + " of " + C.CLIMB.len));
        q.append(el("p", "cl-sum", C.feet(c.ft) + " climbed. " + c.camps + " of " + c.log.length + " right." + (G.xp ? " +" + G.xp + " XP." : "")));
        if (b.done && b.done !== a.done) q.append(el("p", "cl-peak", "Your total has passed the height of " + b.done[0] + ", about " + C.feet(b.done[1]) + "!"));
        const t = el("div", "cl-rows");
        [...new Set(c.log.map((x) => x[0]))].forEach((s) => {
            const mine = c.log.filter((x) => x[0] === s), r = el("div", "cl-row"), dots = el("span", "cl-dots"); mine.forEach((x) => dots.append(el("i", x[2] ? "on" : "")));
            dots.setAttribute("aria-label", mine.filter((x) => x[2]).length + " of " + mine.length + " right"); dots.setAttribute("role", "img");
            r.append(el("b", null, s), dots, el("span", null, "Level " + c.cl[s].lv + (c.cl[s].top ? ", top level" : ""))); t.append(r);
        });
        q.append(t);
        const miss = Object.entries(c.miss).slice(0, 4);
        if (miss.length) {
            const bx = el("div", "ar-msg show"); bx.append(el("b", null, "Coming back next climb"));
            miss.forEach(([id, s]) => { const x = bank.template(id); bx.append(el("span", null, s + (x && x.name ? ": " + x.name : ""))); }); q.append(bx);
        }
        const f = el("div", "cl-btns"); f.append(btn("pbtn go ar-act", "Climb again", open), btn("pbtn ghost", backTo(ctx), leave)); q.append(f);
        side.append(hill(c.camps, ctx.lk()), el("p", "cl-tot", "Total climbed: " + C.feet(total)));
        if (b.next) side.append(el("p", "cl-next", C.feet(b.left) + " to go to the height of " + b.next[0]));
        w.append(q, side); return w;
    }

    document.addEventListener("keydown", (ev) => {
        if (!G || !R.isConnected || ev.ctrlKey || ev.metaKey || ev.altKey || document.querySelector(".cel") || G.step !== "play") return;
        const tg = ev.target; if (tg && (tg.tagName === "INPUT" || tg.tagName === "TEXTAREA" || tg.isContentEditable)) return;
        const k = ev.key, hit = (fn) => { ev.preventDefault(); if (!ev.repeat || k === "Backspace") fn(); };
        if (G.st === "shown") { if (k === "Enter") hit(nextQ); return; }
        if (k === "Enter") return hit(check);
        const x = keyFor(G.c.item, k); if (x) hit(() => { if (x.pick != null) { G.pick = x.pick; paint(); } else type(x); });
    });

    const me = {
        view() { draw(); return R; }, open,
        active: () => !!G,
        busy: () => !!G && G.step !== "over",
        /** Leaving the Arcade: the questions done so far count. */
        stop() { send(); G = null; },
        /** What it is, in words (the Arcade's card, and its machine), or null when the class has no standards marked. */
        words(best) {
            const s = ctx.stds(); if (!s || !((s.now || []).length || (s.old || []).length)) return null; const now = (s.now || []).slice(0, 4);
            return { tag: "What you're learning", d: "Ten questions" + (now.length ? " on " + listOf(now) : "") + ((s.old || []).length && now.length ? ", mixed with ones from before" : "") + ". Take your time. Two right in a row moves you up a level.", best: best.n ? "camp " + best.hi + " · " + C.feet(ctx.ft()) + " in all" : "" };
        },
        /** The Arcade's cabinet, or null when the class has no standards marked. */
        card(hot, best) {
            const w = me.words(best); if (!w) return null;
            return cabCard({ id: "climb", cls: "cl-cab", t: "The Climb", tag: w.tag, d: w.d, best: w.best ? "Best: " + w.best : "", play: "Climb", say: "Play The Climb", art: cabArt, hot, ribbon: hot ? "Start here" : "", open });
        },
    };
    return me;
}
