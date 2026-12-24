/* ==========================================
   Anchor Board — Cloudstead: going over a missed one with the class, on the Remote. Dec 24 2026.
   js/steadTeach.js has the rules: what the class missed most, the new numbers, the mistake, the steps. This draws the button, the card
   with the answer (only here) and the steps, and "Everyone tries one". js/steadTeachStage.js draws the board.

   Nothing here saves to Firestore or changes a score. Each tap is one small write to the room's live copy, which the board reads.
========================================== */
import * as TE from "./steadTeach.js?v=4";
import * as BP from "./steadPrints.js?v=7";
import { draw } from "./steadBuilds.js?v=7";
import { seed } from "./arenaCore.js?v=7";

/** changed(room): G.rt is different now. room: the students' pages have to hear it too. walks(q): how a question is worked out, { steps, cols } or null. */
export function makeTeach({ el, btn, ui, mathEl, changed, walks }) {
    let pick = false, looking = "";   // looking: the question whose steps are being looked for
    const many = (n, one, more) => n + " " + (n === 1 ? one : more || one + "s"), std = (g) => (g.std && !g.n.includes(g.std) ? " " + g.std : ""), row = (...l) => { const d = el("div", "rdtwo"); d.append(...l); return d; };
    function up(G, g, was) {
        const rt = G.rt = TE.begin(G, g, seed(), was); pick = false; changed(!was || was.e > 0);
        if (rt.w === "free" && !rt.lines && walks) { const key = looking = rt.r + "." + rt.i + "." + rt.q, still = () => G.rt === rt; walks({ q: rt.q, a: rt.a, c: rt.std }).then((w) => { if (still() && TE.setWalk(rt, w)) changed(false); }, () => {}).then(() => { if (looking === key) looking = ""; if (still()) changed(false); }); }
    }
    const side = (head, t, r) => { const d = el("div", "sbside"), w = BP.inWords(t, r), pic = draw(t, r, head + ": " + w); d.append(el("small", null, head)); if (pic) d.append(pic); d.append(mathEl("p", null, w)); return d; };
    /** What is on the board, what comes next, and what is behind us. */
    function steps(rt) {
        const l = TE.stepsOf(rt), at = TE.stepNow(rt).at, box = el("div", "rtst"), last = l.filter((s) => s.at === 2).length;
        TE.partsOf(rt).forEach((n, i) => { if (!n) return; const d = el("div", i < at ? "ok" : i === at ? "on" : ""); d.append(el("i", null, i < at ? "✓" : String(box.children.length + 1)), el("b", null, n + (i === 2 && last > 1 ? (rt.w === "print" ? ", one tower at a time" : ", one step at a time") : ""))); if (i === at) d.append(el("small", null, "On the board now")); box.append(d); }); return box;
    }
    function printCard(rt) {
        const t = TE.task(rt), c = el("div", "rtc"), two = el("div", "sbtwo"); c.append(mathEl("b", null, BP.asks(t))); two.append(side("Answer, only you see this", t, t.want)); if (rt.bad) two.append(side(rt.mn ? "Mistake most made, " + rt.mn + " of " + many(rt.mo, "miss", "misses") : "A common mistake", t, rt.bad)); c.append(two);
        if (rt.bad) { const p = mathEl("p", null, TE.whyOf(rt)); p.prepend(el("small", null, "What went wrong, for the board")); c.append(p); } { const h = mathEl("p", "rthow", t.how); h.prepend(el("small", null, "The math that goes up with the answer")); c.append(h); } return c;
    }
    function freeCard(rt) {
        const c = el("div", "rtc"); c.append(mathEl("b", null, rt.q)); if (rt.ch) { const l = el("ol", "rtch"); rt.ch.forEach((x) => l.append(mathEl("li", x === rt.a ? "ok" : "", x))); c.append(l); }
        { const p = mathEl("p", null, rt.a); p.prepend(el("small", null, "Answer, only you see this until you show it")); c.append(p); }
        if (rt.bad) { const p = mathEl("p", null, rt.bad); p.prepend(el("small", null, "Wrong answer given most, " + rt.mn + " of " + many(rt.mo, "miss", "misses"))); c.append(p); } else if (rt.mo) c.append(el("p", null, "No wrong answer came from " + TE.SAME + " or more students, so the board doesn't show one."));
        const w = rt.walk ? rt.walk.steps.map((s) => [s.title, s.why]) : (rt.lines || []).map((x) => ["", x]); if (w.length) { const l = el("ol", "rtwalk"); w.forEach(([a, b]) => { const i = el("li"); if (a) i.append(mathEl("b", null, a)); if (b) i.append(mathEl("span", null, b)); l.append(i); }); c.append(el("small", null, "The steps. Read them first: each one goes up when you tap."), l); } else if (looking) c.append(el("p", null, "Looking for worked steps…")); return c;
    }
    function chooser(p, G, rt) {
        const l = TE.open(G).filter((g) => !(g.r === rt.r && g.i === rt.i)); if (!l.length) return; const d = el("details", "gpopts vpmore rdmore"); d.dataset.id = "rt-pick"; d.append(el("summary", null, "Pick a different one")); d.open = pick; d.ontoggle = () => { pick = d.open; };
        l.slice(0, 20).forEach((g) => { const b = btn("rtpick", null, () => up(G, g, rt)); b.append(mathEl("b", null, g.n + std(g)), el("small", null, g.ok + " of " + g.of + " right the first time" + (Array.isArray(G.rds) && G.rds.length > 1 && G.status === "done" ? ", round " + (g.r + 1) : ""))); d.append(b); }); p.append(d);
    }
    const back = (G) => btn("btn ghost", G.status === "done" ? "Back to the scores" : "Back to the totals", () => { G.rt = null; Object.values(G.players).forEach((x) => { delete x.ty; }); pick = false; changed(true); });

    /** Everyone builds one. Who has it, and who still needs a look: only here. */
    function trying(p, G, rt) {
        const c = TE.countOf(G), bar = el("div", "rdbar" + (c.of && c.ok / c.of < 0.6 ? " low" : "")), i = el("i"), u = el("u"); ui().hero(p, "lobby", "Everyone tries one", { right: "Code " + G.code, title: rt.n0 + " " + rt.std, small: true, sub: "Their own numbers, one build. No points." });
        p.append(ui().sec("Got it now")); u.style.width = (c.of ? Math.round((100 * c.ok) / c.of) : 0) + "%"; i.append(u); bar.append(el("b", null, "Built it right"), el("span", null, c.ok + " of " + c.of), i); p.append(bar, el("p", "gpnote", "Before, " + rt.ok + " of " + rt.of + " were right the first time." + (c.once ? " Now " + c.once + (c.once === 1 ? " was." : " were.") : "")));
        const ty = TE.roomOf(rt), wait = c.need.filter((x) => !x.h), miss = c.need.filter((x) => x.h); if (!c.need.length) p.append(el("p", "gpnote", c.of ? "Everyone has it." : "Nobody is in the game."));
        if (miss.length) { p.append(ui().sec("Needs a look", String(miss.length))); miss.forEach((x) => { const t = BP.task(...TE.ownTask(ty, x.no)), d = el("div", "sbmiss"), top = el("p", "sbwho"), two = el("div", "sbtwo"); top.append(el("b", null, x.nm), el("span", null, x.h === 4 ? "Missed it twice" : "Missed once, trying again")); if (x.r) { two.append(side("Built", t, x.r), side("One that's right", t, t.want)); d.append(top, mathEl("p", "sbask", BP.asks(t)), two); } else d.append(top, mathEl("p", "sbask", x.y)); p.append(d); }); }
        if (wait.length) { const d = el("div", "rtc"); d.append(el("small", null, "Still building"), el("b", null, wait.map((x) => x.nm).join(", "))); p.append(d); }
        const go = btn("btn go vrbig", "Put another one on the board", () => { const g = TE.open(G).find((x) => x.r === rt.r && x.i === rt.i); if (g) up(G, g, rt); }); p.append(go, row(back(G)));
    }
    return {
        /** The button, on the break's screen and the final scores. Nothing when nobody missed anything. */
        button(p, G) { const l = TE.open(G); if (!l.length) return false; p.append(btn("btn vrsoft rtgo", "Put a missed one on the board", () => up(G, l[0]))); return true; },
        panel(p, G) {
            const rt = G.rt; if (rt.w === "print" && !rt.n0) rt.n0 = BP.KINDS[rt.k].n; if (rt.e) { trying(p, G, rt); return; } const l = TE.stepsOf(rt), end = TE.atEnd(rt), move = (n) => { rt.st = Math.max(0, Math.min(l.length - 1, n)); changed(false); };
            ui().hero(p, "lobby", "On the board", { right: "Code " + G.code, title: rt.w === "print" ? rt.n0 + " " + rt.std : rt.std || "A question", small: true, sub: rt.w === "free" ? rt.of < TE.SAME ? "Only " + rt.of + (rt.of === 1 ? " student" : " students") + " got to this one." : "Everyone gets this same question. " + rt.ok + " of " + rt.of + " were right the first time." : (rt.way === "battle" ? "The same idea as the " + rt.n + " rule. " : "") + (rt.nw ? "New numbers, so nobody sees their own problem." : "At least " + TE.SAME + " students had this one, so it can't point to anybody.") });
            p.append(rt.w === "print" ? printCard(rt) : freeCard(rt), steps(rt)); const next = l[rt.st + 1], tryB = () => btn(end ? "btn go vrbig" : "btn ghost", "Everyone tries one", () => { TE.startTry(G); changed(true); });
            if (next) p.append(btn("btn go vrbig", next.go, () => move(rt.st + 1))); else if (TE.canTry(rt)) p.append(tryB());
            const b = btn("btn ghost", "Back a step", () => move(rt.st - 1)); b.disabled = !rt.st; const r1 = row(b); if (rt.w === "print") r1.append(btn("btn ghost", "New numbers", () => { const g = TE.open(G).find((x) => x.r === rt.r && x.i === rt.i); if (g) up(G, g, rt); })); p.append(r1, row(...(next && TE.canTry(rt) ? [tryB()] : []), back(G))); chooser(p, G, rt);
        },
    };
}
