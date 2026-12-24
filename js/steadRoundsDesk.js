/* ==========================================
   Anchor Board — Cloudstead's Rounds on the Remote: picking the rounds, and the stop between two of them. Dec 23 2026.
   js/steadRounds.js has the rules and the points; js/arenaLive.js runs the game and starts and ends each round. This only draws.

   Set-up keeps a short list on this device (draft.rds): { way, mins, of (how many count, 0: worked out from the minutes), ks (kinds
   for both grades, in one string), lv, build, sets: { period: question set } }. While the game is on each round is
   { way, mins, of, ks: [for this grade], lv, build, set, title, from, n }: from and n say which lines of the whole game's list are its own.

   Between rounds nothing moves until the teacher taps Start: the break shows what the class missed the first time, weakest first, so
   there is time to go over it. No name shows on the board beside a miss.
========================================== */
import * as RD from "./steadRounds.js?v=6";

/** kinds(way, ks, grade): the ones in this grade. set: { ready(), of(id), pick(p), use(id) }. pickers: { kinds(p, r, save), theme(p, r, save) }, js/arenaLive.js's own. */
export function makeRounds({ el, btn, ui, mathEl, redraw, kinds, set, pickers }) {
    let on = null, lent = null;   // on: the round being changed. lent: the question set the page's own picker was last given for it
    const STD = 0.6;
    /** A new round, with the same picks as the last time that game was played on its own. */
    const fresh = (way, d) => ({ way, mins: way === "free" ? 8 : way === "print" ? 10 : 12, of: 0, ks: way === "battle" ? d.wrs : way === "print" ? d.bps : "", lv: way === "battle" ? d.wlv : d.blv, build: "", sets: {} });
    const setOf = (r, per) => { const id = r.sets && r.sets[per]; return (id && set.of(id)) || set.of(); }, picks = (r, gr) => kinds(r.way, r.ks, gr);
    const counts = (r, per, gr) => { if (r.way === "battle") return picks(r, gr).length; const n = r.of || RD.countFor(r.way, r.mins), m = r.way === "free" ? setOf(r, per) : null; return m && +m.clues ? RD.fitTo(n, +m.clues) : n; };
    /** What has to be picked before this round can be played, or "". */
    const needs = (r, per, gr) => (r.way === "free" ? (setOf(r, per) ? "" : "Pick a question set") : picks(r, gr).length ? "" : r.way === "battle" ? "Pick the math rules" : "Pick what to build");
    /** One line on what's in it. */
    function inside(r, per, gr) {
        const n = counts(r, per, gr); if (r.way === "free") return RD.say(n, "free") + " from " + ((setOf(r, per) || {}).title || "your set") + (r.build ? ". Build: " + r.build : ""); const k = RD.kindsIn(r.way, picks(r, gr));
        return r.way === "print" ? n + (n === 1 ? " build: " : " builds: ") + k : (r.build || "Build anything") + ", " + n + (n === 1 ? " rule: " : " rules: ") + k;
    }
    /** One round's card. more: buttons, or the parts to change it. */
    function card(i, name, mins, text, bad, more) { const c = el("div", "rdc" + (bad ? " bad" : "")); c.append(el("i", null, String(i + 1)), el("b", null, name), el("em", null, mins + " min"), el("p", null, bad || text)); if (more) c.append(more); return c; }
    const small = (t, fn, say) => { const b = btn("rdb", t, fn); if (say) b.setAttribute("aria-label", say); return b; };

    /** Change one round. battle: may it be a Build Battle? done: the button at the end. */
    function editor(p, r, i, { per, gr, battle, save, done, off }) {
        const box = el("div", "rded"), U = ui(), put = () => { save(); redraw(); }, auto = RD.countFor(r.way, r.mins), ways = Object.keys(RD.WAYS).filter((k) => k !== "battle" || battle);
        box.append(U.sec("Round " + (i + 1)), U.seg(ways.map((k) => [k, RD.nameOf(k)]), r.way, (v) => { const f = fresh(v, off); if (v === r.way) return; Object.assign(r, f, { mins: f.mins, sets: r.sets || {} }); save(); }, "arwaysw", "What round " + (i + 1) + " is"), el("p", "gpnote", RD.WAYS[r.way].tip));
        if (r.way === "free") {   // the picker is the one every game uses, with one choice for the whole page: give it this round's, and take back what the teacher picks
            const own = (id) => { if ((r.sets || {})[per] !== id) { r.sets = Object.assign({}, r.sets, { [per]: id }); save(true); } }, now = set.of(); if (now && lent && lent.r === r && lent.per === per && lent.id !== now.id) own(now.id); else { const m = setOf(r, per); if (m) set.use(m.id); }
            if (set.pick(box)) { const m = set.of(); if (m) { own(m.id); lent = { r, per, id: m.id }; } }
        } else lent = null;
        if (r.way !== "print") pickers.theme(box, r, put); if (r.way !== "free") pickers.kinds(box, r, put);
        box.append(U.sec("Length"), U.chips(RD.MINS.map((m) => [m, m === r.mins ? m + " min" : String(m), m + " minutes"]), r.mins, (v) => { r.mins = +v; save(); }, "How long round " + (i + 1) + " is"));
        if (r.way === "battle") box.append(el("p", "gpnote", "The rules share the round's 100 points evenly. Right after a miss earns 40% of that rule's share."));
        else { const n = r.of || auto, l = RD.COUNTS[r.way].includes(n) ? RD.COUNTS[r.way] : RD.COUNTS[r.way].concat(n).sort((a, b) => a - b), c = counts(r, per, gr), each = Math.round(RD.WORTH / c); box.append(U.sec("How many count"), U.chips(l.map((k) => [k, k === n ? RD.say(k, r.way) : String(k)]), n, (v) => { r.of = +v === RD.countFor(r.way, r.mins) ? 0 : +v; save(); }, "How many count toward the score"), el("p", "gpnote", (c < n ? "That set only has " + c + ". " : "") + "Each one is worth " + (100 % c ? "about " : "") + each + (each === 1 ? " point" : " points") + ", or " + Math.round(each * RD.AGAIN) + " right after a miss. Extra ones still raise the class tower, for no more points.")); }
        const bad = needs(r, per, gr); if (bad) box.append(el("p", "gpnote bad", bad + " first.")); box.append(done); p.append(box);
    }

    return {
        fresh, counts, needs, picks, setOf, close() { on = lent = null; }, get open() { return !!on; },
        /** The whole list on the set-up page. l: draft.rds. */
        list(p, l, { per, gr, off, save }) {
            const U = ui(); if (on && !l.includes(on)) on = null; if (l.some((r) => r.way === "free") && !set.ready()) p.append(el("p", "gpnote", "Getting your question sets…")); p.append(U.sec("Rounds", l.length ? l.length + " of up to " + RD.MOST : ""));
            { let new1 = false; if (set.of()) l.forEach((r) => { if (r.way === "free" && !(r.sets || {})[per]) { r.sets = Object.assign({}, r.sets, { [per]: set.of().id }); new1 = true; } }); if (new1) save(l); }   // each round keeps its own set, so changing one never changes another
            const put = (q) => { save(q); redraw(); }, free = l.filter((r) => r.way !== "battle").length;
            l.forEach((r, i) => {
                if (r === on) { const go = btn("btn go rddone", "Done", () => { on = lent = null; put(RD.inOrder(l)); }); editor(p, r, i, { per, gr, off, battle: r.way === "battle" || !l.some((x) => x.way === "battle"), save: () => save(l), done: go }); return; }
                const t = el("div", "rdt"); t.append(small("Change", () => { on = r; redraw(); }, "Change round " + (i + 1))); if (r.way !== "battle" && free > 1) t.append(small("Move", () => put(RD.moved(l, i)), i === free - 1 ? "Move round " + (i + 1) + " to the front" : "Move round " + (i + 1) + " later")); if (l.length > 1) t.append(small("Remove", () => put(l.filter((x) => x !== r)), "Remove round " + (i + 1)));
                p.append(card(i, RD.nameOf(r.way), r.mins, inside(r, per, gr), needs(r, per, gr), t));
            });
            if (l.length < RD.MOST) p.append(btn("rdadd", "Add a round", () => { const r = fresh(["free", "print", "battle"].find((k) => !l.some((x) => x.way === k)) || "print", off); on = r; put(RD.inOrder(l.concat([r]))); }));
            const tot = el("div", "rdtot"); tot.append(el("span", null, l.some((r) => r.way === "battle") ? "Whole game, with time to judge" : "Whole game"), el("b", null, "About " + RD.wholeTime(l) + " min")); p.append(tot, el("p", "gpnote", "Every round is worth 100. Each problem counts once, so rushing doesn't help." + (l.some((r) => r.way === "battle") ? " Build Battle always goes last, because you judge it." : "")));
        },
        /** The first round that isn't ready, in words, or "". */
        problem(l, per, gr) { if (!l.length) return "Add at least one round first."; const i = l.findIndex((r) => needs(r, per, gr)); return i < 0 ? "" : "Round " + (i + 1) + ": " + needs(l[i], per, gr).replace(/^P/, "p") + " first."; },
        /** The rounds of a game that is on, to read. */
        plan(p, rds, from = 0) { rds.slice(from).forEach((r, i) => p.append(card(from + i, RD.nameOf(r.way), r.mins, r.way === "free" ? RD.say(r.of, "free") + " from " + r.title + (r.build ? ". Build: " + r.build : "") : inside({ ...r, ks: r.ks.join(",") }, "", r.gr), ""))); },
        /** How the first tries went, weakest first. extra: more to show under them (js/steadBuilds.js's drawings). */
        first(p, l) {
            l.forEach((g) => { const b = el("div", "rdbar" + (g.ok / g.of < STD ? " low" : "")), i = el("i"), u = el("u"); u.style.width = Math.round((100 * g.ok) / g.of) + "%"; i.append(u); b.append(mathEl("b", null, g.n), el("span", null, g.ok + " of " + g.of), i); if (g.q) { const q = el("small"); q.append(document.createTextNode("Missed most (" + g.q.n + "): "), mathEl("span", null, g.q.t)); b.append(q); } p.append(b); });
            if (!l.length) p.append(el("p", "gpnote", "Nobody answered this round."));
        },
        /** One line for the teacher: is anything worth a look before going on? */
        advice(l) { const w = l.find((g) => g.of >= 3 && g.ok / g.of < STD); return w ? ((/ (\S*\d\S*)$/.exec(w.n) || [0, w.n])[1]) + " is worth a quick look before you go on. The round is stopped, so take the time you need." : l.length ? "Most of the class had these the first time. Start the next round when you're ready." : "The round is stopped, so take the time you need."; },
        /** Change the next round during the break. nx: the round as the set-up keeps it. */
        change(p, nx, i, o) { editor(p, nx, i, o); },
    };
}
