/* ==========================================
   Anchor Board — Student hub, Fact Blitz in the Arcade (Dec 16 2026). Eddie: "the arcade, I want those two to be
   merged ... store those inside of the Student Hub ... so that they don't bog down the assignment page. And kids can do
   it ... whenever they're on the board". Plus new quick-recall sets: perfect squares, square roots, perfect cubes, cube
   roots, fractions as percents (js/factCore.js SETS).
   Second batch (Dec 16, picked from a list drawn from the 7th and 8th grade standards): one-step equations, plug in a
   number, exponent rules, powers of ten. The answer is always one whole number, so a run still takes seconds a fact.

   A one-minute run on the student's own Chromebook, the same facts and answer check as the Fact Blitz page
   (js/factCore.js deck, answerLen, isRight, logItem). The answer checks itself once it is long enough. Nothing is saved
   during a run: the finished run's log goes into the Arcade's waiting list (js/hubArcade.js) and is sent with the
   Arcade's one save when the student leaves the Arcade. The server scores it from the log (functions-hub/core.js
   scoreBlitz) and adds it to the same Fact Blitz record the teacher's Fact Blitz page writes, so a student's old scores
   and new ones are one list, their My stats card and the leaderboards show it, and no assignment is made.
   1 XP for each right answer (Dec 17: still 1 each after the Arcade's 60 a day).

   Fact Blitz of the day (Dec 16, Eddie on a call: pick the day's Fact Blitz on the week plan, with a goal and how many
   tries count, "one good try a day"). ctx.daily() gives today's pick; a run started from it is marked dy and, while
   tries are left, its score goes on today's leaderboard (the server counts the tries again). It shows first in the
   set list, and the run's end says whether the goal was met.

   Start together (Dec 17, Eddie: phase 4): together(set, goAt, daily) starts a run whose countdown ends at goAt (this
   page's performance clock, worked out from the server's), so every Chromebook that joined starts the same second. The
   run saves as soon as it ends, so the class's hits land on the boss together. cancel() drops it if the teacher stops
   the game before it starts.

   makeBlitz(ctx) -> { view(), active(), stop(), open(set?, daily?), together(set, goAt, daily?), duel(set, goAt, done), cancel() }
   ctx: { me(), lk(), redraw(), add(run), xpFor(rights) (XP those right answers earn now), pending() -> [{ set, pm }],
          daily() -> { set, goal, tries, left } | null, dailyDone(run) }
========================================== */
import * as F from "./factCore.js?v=3";
import * as Buddy from "./buddy.js?v=2";
import * as Cel from "./hubCelebrate.js?v=3";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const NS = "http://www.w3.org/2000/svg";
const ICON = {
    back: '<path d="M20 12H5M11 5l-7 7 7 7"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    del: '<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="m17 9-6 6M11 9l6 6"/>',
    on: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>',
    off: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/>',
};
/** Dec 21: answers as the finger lands. A tap waits for the finger to lift, and the keypad is drawn again after every
    answer, so with two fingers the second tap was lost. A press from the keyboard or a screen reader still clicks. */
const fast = (b, fn) => { b.style.touchAction = "manipulation"; b.onpointerdown = (e) => { if (e.button) return; e.preventDefault(); fn(); }; b.onclick = (e) => { if (e.detail === 0) fn(); }; return b; };
const icon = (k, cls) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); if (cls) s.setAttribute("class", cls); s.innerHTML = ICON[k]; return s; };
const minus = (n) => String(n).replace("-", "−");

export const SECS = 60;
export const GROUPS = [
    ["Multiply and divide", ["mul", "div"]],
    ["Integers", ["ias", "imd", "int"]],
    ["Squares, cubes and roots", ["sq", "sqr", "cu", "cur"]],
    ["Exponents and powers of ten", ["exr", "p10"]],
    ["Equations", ["eq1", "fx"]],
    ["Percents", ["pct"]],
    ["Everything", ["mix"]],
];
const SHORT = { mul: "Multiplication", div: "Division", ias: "Integers + −", imd: "Integers × ÷", int: "Integers, all four", mix: "Mixed", sq: "Perfect squares", sqr: "Square roots", cu: "Perfect cubes", cur: "Cube roots", pct: "Fractions as percents", eq1: "One-step equations", fx: "Plug in a number", exr: "Exponent rules", p10: "Powers of ten" };
export const shortName = (k) => SHORT[k] || F.setName(k);

/** "Goal 20 · 1 try counts", "Your try is in", "2 of 3 tries left" ... for today's pick. */
export function dailyWords(dl) {
    const goal = dl.goal ? "Goal " + dl.goal + " a min" : "", tries = !dl.tries ? "Play as much as you like" : dl.left <= 0 ? (dl.tries === 1 ? "Your try is in" : "Your tries are in") : dl.tries === 1 ? "1 try counts" : dl.left + " of " + dl.tries + " tries left";
    return [goal, tries].filter(Boolean).join(" · ");
}
export function makeBlitz(ctx) {
    let B = null, raf = 0;
    const one = (x) => Math.round(x * 10) / 10;
    function bestOf(set) {
        const rec = ((ctx.me() || {}).fl || {})[set];
        return Math.max(rec ? +rec.b || 0 : 0, ...ctx.pending().filter((r) => r.set === set).map((r) => r.pm), 0);
    }

    /* ---------- a run ---------- */
    function start(set, dy, goAt) {
        const seed = (Date.now() % 2147483646) || 7, tg = goAt > 0;
        B = { step: "run", tok: seed, set, dy: !!dy, tg, duel: null, goAt: tg ? goAt : 0, deck: F.deck(set, 12, seed, 200), i: 0, lg: [], typed: "", streak: 0, top: 0, right: 0, t0: 0, shown: 0, flash: null, count: tg ? Math.max(1, Math.ceil((goAt - performance.now()) / 1000)) : 3 };
        Cel.play("tap"); ctx.redraw(); window.scrollTo(0, 0); if (tg) countTo(); else countdown();
    }
    // Start together: count down to the shared start second
    function countTo() {
        const tok = B.tok, tick = () => {
            if (!B || B.step !== "run" || B.tok !== tok) return;
            const left = Math.ceil((B.goAt - performance.now()) / 1000);
            if (left > 0) { if (left !== B.count) { B.count = left; if (left <= 3) Cel.play("tap"); ctx.redraw(); } setTimeout(tick, 100); return; }
            B.count = 0; B.t0 = performance.now(); B.shown = B.t0; Cel.play("in"); ctx.redraw(); loop();
        };
        setTimeout(tick, 100);
    }
    function countdown() {
        const tok = B.tok, tick = () => {
            if (!B || B.step !== "run" || B.tok !== tok) return;
            if (B.count > 1) { B.count--; Cel.play("tap"); ctx.redraw(); setTimeout(tick, 700); return; }
            B.count = 0; B.t0 = performance.now(); B.shown = B.t0; ctx.redraw(); loop();
        };
        setTimeout(tick, 700);
    }
    function loop() {
        cancelAnimationFrame(raf);
        const step = () => {
            if (!B || B.step !== "run" || !B.t0) return;
            const left = Math.max(0, SECS - (performance.now() - B.t0) / 1000);
            const c = document.querySelector(".fbz-clock b"), bar = document.querySelector(".fbz-time i");
            if (c) c.textContent = String(Math.ceil(left)); if (bar) bar.style.width = (left / SECS) * 100 + "%";
            if (left <= 0) { finish(); return; }
            raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
    }
    const fact = () => B.deck[B.i % B.deck.length];
    /* The answer checks itself once it is as long as the right one, the sign included. Dec 17 fix: typing 7 and then −/+
       for −42 ÷ 6 showed "−7" and waited forever (only a digit checked), with no Enter to send it. Now −/+ checks a
       finished answer too, and Enter (keyboard or the Check key) checks whatever is typed, like the Fact Blitz page. */
    function type(k) {
        if (!B || B.step !== "run" || !B.t0 || B.flash) return;
        if (k === "go") { if (/\d/.test(B.typed)) check(); return; }
        let v = B.typed;
        if (k === "del") v = v.slice(0, -1);
        else if (k === "±") v = v.startsWith("-") ? v.slice(1) : "-" + v;
        else if (v.replace("-", "").length < 5) v += k;
        B.typed = v;
        if (k !== "del" && /\d/.test(v) && v.length >= F.answerLen(fact())) return check();
        ctx.redraw();
    }
    function check() {
        const f = fact(), now = performance.now(), ok = F.isRight(f, B.typed);
        const ms = ok ? Math.max(150, now - B.shown) : now - B.shown;   // Dec 21: the server throws out a whole run with a right answer under 150 ms, so a quick key can't cost them the minute
        B.lg.push(F.logItem(f, B.typed, ms));
        if (ok) { B.right++; B.streak++; B.top = Math.max(B.top, B.streak); Cel.play(B.streak % 5 === 0 ? "in" : "tap"); next(); }
        else { B.streak = 0; Cel.play("miss"); B.flash = { f, a: F.answerOf(f) }; ctx.redraw(); const tok = B.tok; setTimeout(() => { if (B && B.step === "run" && B.tok === tok) { B.flash = null; next(); } }, 700); }
    }
    function next() { B.i++; B.typed = ""; B.shown = performance.now(); ctx.redraw(); }
    function finish(early) {
        cancelAnimationFrame(raf);
        if (!B || B.step !== "run") return;
        const sc = F.scoreRun({ s: SECS, b: SECS, lg: B.lg }), was = bestOf(B.set), pm = one(sc.pm);
        const xp = Math.max(0, ctx.xpFor(sc.r));
        const dy = B.dy && sc.n > 0, dl = dy && ctx.daily ? ctx.daily() : null;
        const run = { set: B.set, id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36), lg: B.lg.slice(0, 200), pm, r: sc.r };
        if (dy) { run.dy = 1; run.dd = dl ? dl.date : ""; }
        if (sc.n) ctx.add(run);
        if (B.duel) { const cb = B.duel; B = null; Cel.play("win"); cb(run); ctx.redraw(); return; }   // Dec 18: a room game shows the room's results
        B = { step: "over", early: !!early, set: B.set, sc, pm, xp, best: sc.r > 0 && pm > was, was, top: B.top, dy, goal: dl ? dl.goal : 0, tg: !!B.tg };
        const tg = !!B.tg;
        B.tgDone = tg;
        if ((dy || tg) && ctx.dailyDone) ctx.dailyDone(run);   // today's board shows it right away; a class game's hits go to the boss now
        Cel.play("win"); ctx.redraw();
        setTimeout(() => { const h = document.querySelector(".fbz-over"); if (h && B && B.best) Cel.confetti(h, 90); }, 50);
    }
    function stop() { cancelAnimationFrame(raf); if (B && B.step === "run" && B.t0 && B.lg.length) finish(true); else quitDuel(); B = null; }
    /** Leaving a room game before any answer: the room hears about it, so nobody waits on them (Dec 21). */
    function quitDuel() { if (!(B && B.duel && B.step === "run")) return false; const cb = B.duel; B = null; cb(null); return true; }

    /* ---------- the screens ---------- */
    function bar(sub) {
        const b = el("div", "ar-gbar");
        const back = btn("ar-gx", null, () => {
            if (B && B.step === "run" && B.t0 && B.lg.length) { finish(true); return; }   // stopped early: what they answered still counts
            cancelAnimationFrame(raf); if (quitDuel()) { ctx.redraw(); return; } B = B && B.step !== "pick" ? { step: "pick" } : null; ctx.redraw();
        });
        back.append(icon("back"), el("span", null, B && B.step !== "pick" ? "Fact Blitz" : "Arcade")); back.setAttribute("aria-label", B && B.step !== "pick" ? "Back to Fact Blitz" : "Back to the Arcade");
        const tt = el("div", "ar-gtitle"); tt.append(el("b", null, B && B.set && B.step !== "pick" ? shortName(B.set) : "Fact Blitz"), el("span", null, sub));
        const snd = btn("ar-gsnd", null, () => { Cel.setSound(!Cel.soundOn()); Cel.play("tap"); ctx.redraw(); });
        snd.append(icon(Cel.soundOn() ? "on" : "off")); snd.setAttribute("aria-label", Cel.soundOn() ? "Sound on. Tap to turn it off" : "Sound off. Tap to turn it on");
        b.append(back, tt, snd); return b;
    }
    function pick() {
        const box = el("section", "ar-game fbz");
        box.append(bar("One minute. Type the answer and it checks itself."));
        const wrap = el("div", "fbz-pick"), dl = ctx.daily ? ctx.daily() : null;
        if (dl) {   // today's pick, first
            const s = F.SETS.find((x) => x[0] === dl.set), g = el("div", "fbz-group fbz-today"); g.append(el("h3", null, "Today's Fact Blitz"));
            const row = el("div", "fbz-sets"), b = btn("fbz-set hot", null, () => start(dl.set, dl.left > 0));
            b.append(el("span", "fbz-sym" + (s[2].replace(/\s/g, "").length > 2 ? " long" : ""), s[2]), el("b", null, shortName(dl.set)), el("small", null, dailyWords(dl)));
            b.setAttribute("aria-label", "Today's Fact Blitz, " + shortName(dl.set) + ". " + dailyWords(dl) + ". Start a one-minute run");
            row.append(b); g.append(row); wrap.append(g);
        }
        GROUPS.forEach(([title, sets]) => {
            const g = el("div", "fbz-group"); g.append(el("h3", null, title));
            const row = el("div", "fbz-sets");
            sets.forEach((k) => {
                const s = F.SETS.find((x) => x[0] === k); if (!s) return;
                const b = btn("fbz-set", null, () => start(k)), best = bestOf(k);
                b.append(el("span", "fbz-sym" + (s[2].replace(/\s/g, "").length > 2 ? " long" : ""), s[2]), el("b", null, shortName(k)), el("small", null, best ? "Best " + one(best) + " a min" : "New"));
                b.setAttribute("aria-label", shortName(k) + (best ? ", best " + one(best) + " right a minute" : "") + ". Start a one-minute run");
                row.append(b);
            });
            g.append(row); wrap.append(g);
        });
        box.append(wrap);
        return box;
    }
    function run() {
        const box = el("section", "ar-game fbz");
        box.append(bar(B.t0 ? "Right on the first try: " + B.right : "Get ready"));
        const main = el("div", "ar-gmain fbz-run"), card = el("div", "fbz-card");
        const top = el("div", "fbz-top"), clk = el("div", "fbz-clock"); clk.append(el("b", null, String(SECS)), el("span", null, "seconds"));
        const st = el("div", "fbz-streak"); st.append(icon("bolt"), el("b", null, String(B.streak)), el("span", null, "in a row"));
        top.append(clk, st);
        const tm = el("div", "fbz-time"), ti = el("i"); tm.append(ti);
        card.append(top, tm);
        if (!B.t0) { if (B.tg) card.append(el("p", "fbz-tgnote", B.duel ? "Room game: everyone starts together" : "Class game: everyone starts together")); const c = el("div", "fbz-count" + (B.tg && B.count > 3 ? " fbz-wait" : ""), String(B.count)); c.setAttribute("aria-live", "assertive"); card.append(c); main.append(card); box.append(main); return box; }
        const f = fact(), q = el("div", "fbz-q" + (B.flash ? " miss" : ""));
        q.append(el("span", "fbz-f", F.showFact(f)));
        const ans = el("span", "fbz-a", B.flash ? minus(B.flash.a) : B.typed === "" ? "?" : minus(B.typed));
        q.append(el("span", "fbz-eq", "="), ans);
        const len = F.showFact(f).length;   // longer questions (percents, equations, powers of ten) get a smaller size
        if (len > 16) q.classList.add("xlong"); else if (len > 6) q.classList.add("pct");
        card.append(q, el("p", "fbz-hint", B.flash ? "The answer is " + minus(B.flash.a) + ". Next one!" : "Type it. It checks itself."));
        const side = el("div", "ar-side fbz-side"), pad = el("div", "ar-keys");
        ["1", "2", "3", "4", "5", "6", "7", "8", "9", "±", "0", "del"].forEach((k) => {
            const b = fast(btn("ar-key", k === "del" ? null : k === "±" ? "−/+" : k), () => type(k));
            if (k === "del") { b.append(icon("del")); b.setAttribute("aria-label", "Delete"); }
            if (k === "±") b.setAttribute("aria-label", "Make it negative or positive");
            pad.append(b);
        });
        const go = fast(btn("ar-key fbz-go", "Check"), () => { if (!go.disabled) type("go"); }); go.disabled = !/\d/.test(B.typed);
        go.setAttribute("aria-label", "Check my answer (Enter)"); pad.append(go);
        const buddy = el("div", "fbz-buddy"); buddy.innerHTML = Buddy.svg(ctx.lk(), { size: 110 });
        side.append(pad, buddy);
        main.append(card, side); box.append(main);
        return box;
    }
    function over() {
        const box = el("section", "ar-game fbz");
        box.append(bar("Run done"));
        const sc = B.sc, c = el("div", "ar-over fbz-over"), ch = el("div", "ar-overchar");
        ch.innerHTML = Buddy.svg(ctx.lk(), { size: 160 }); setTimeout(() => { if (ch.isConnected) Buddy.animate(ch, { move: B && B.best ? "dance" : "cheer" }); }, 30);
        const t = el("div", "ar-overt");
        const goalMet = B.dy && B.goal && B.pm >= B.goal;
        // Dec 16 (Eddie, on a call): their own best comes first, not their place on a board
        const kick = B.best ? (B.was ? "New best!" : "First score!") : B.was ? "Your best: " + one(B.was) + " a minute" : "Run done";
        t.append(el("p", "hb-kick" + (B.best ? " fbz-pb" : ""), kick), el("h2", null, B.early ? sc.r + " right before you stopped" : sc.r + " right in one minute"));
        const facts = el("div", "ar-facts");
        [["Your best", String(one(Math.max(B.was, B.pm)))], ["This run", String(B.pm)], ["XP", "+" + B.xp]].forEach(([k, v], i) => { const f = el("div", "ar-fact" + (i === 0 && B.best ? " pb" : "")); f.append(el("b", null, v), el("span", null, k)); facts.append(f); });
        const note = !sc.n ? "No answers that time. Try again!" : B.tg ? (B.dy ? "It counts as today's try too. " : "") + "Your hits are on their way to the boss." : B.dy
            ? (B.goal ? (goalMet ? "Goal met: today's goal was " + B.goal + " a minute. " : "Today's goal is " + B.goal + " a minute. ") : "") + "It goes on today's leaderboard when it saves."
            : (B.best && B.was ? "Up from " + one(B.was) + " a minute. " : "") + "It saves when you leave the Arcade.";
        t.append(facts, el("p", "ar-overnote", note));
        const b = el("div", "ar-overbtns"), set = B.set, dl = B.dy && ctx.daily ? ctx.daily() : null;
        b.append(btn("pbtn ghost", "Pick facts", () => { B = { step: "pick" }; ctx.redraw(); }), btn("pbtn go", dl && dl.left > 0 ? "Try again" : B.dy ? "Practice" : "Play again", () => start(set, !!(dl && dl.left > 0))));
        t.append(b); c.append(ch, t); box.append(c);
        return box;
    }

    document.addEventListener("keydown", (ev) => {
        if (!B || B.step !== "run" || !B.t0 || ev.ctrlKey || ev.metaKey || ev.altKey) return;
        if (ev.repeat && ev.key !== "Backspace") { ev.preventDefault(); return; }   // Dec 21: a held key is one press
        if (/^[0-9]$/.test(ev.key)) { ev.preventDefault(); type(ev.key); }
        else if (ev.key === "-") { ev.preventDefault(); type("±"); }
        else if (ev.key === "Backspace") { ev.preventDefault(); type("del"); }
        else if (ev.key === "Enter") { ev.preventDefault(); type("go"); }
    });

    return {
        open(set, dy) { if (set) { start(set, dy); return; } B = { step: "pick" }; ctx.redraw(); },
        together(set, goAt, dy) { cancelAnimationFrame(raf); start(set, dy, Math.max(goAt, performance.now() + 1000)); },
        /** Dec 18 kid rooms: the same synced start; when the minute ends, done(run) gets the run instead of the end screen. */
        duel(set, goAt, done) { cancelAnimationFrame(raf); start(set, false, Math.max(goAt, performance.now() + 1000)); B.duel = done; },
        cancel() { if (B && B.tg && B.step === "run" && !B.t0) { B = null; ctx.redraw(); return true; } return false; },
        inDuel: () => !!(B && B.duel),
        waitingTg: () => !!(B && B.tg && B.step === "run" && !B.t0),
        view: () => (!B ? null : B.step === "pick" ? pick() : B.step === "run" ? run() : over()),
        active: () => !!B,
        running: () => !!(B && B.step === "run"),
        stop,
        bestOf,
    };
}
