/* ==========================================
   Anchor Board — Cloudstead's Build Battle on the Remote: who has met which rule, then the judging. Dec 23 2026.
   While they build: each math rule, how many have met it, and what the misses were. When time is up, three steps:
     1. Look them over. Every island comes to this Remote first. Any can be left out, and nothing is on the board yet.
     2. Judge. One island at a time, here and on the board: its math rules, checked again from the finished island itself, and one to
        five stars for the look. The names are hidden on the board unless the teacher shows them. The board lists only rules that are met.
     3. The winners. Math first: more rules met comes before more stars, and stars before points. The teacher can change the three.
   The stars never touch a student's points. Each student sees their own stars on their own screen when the winners go up.
   As the last of several rounds (G.rds, js/steadRounds.js) the points already say who won the game, so here the teacher picks one best build,
   by the stars, and it changes nobody's points. Judging can be skipped.

   Kept with the game: G.jd = { st (0 looking, 1 judging, 2 winners up), at, l: [ids in order], hide, stars (on the board), win: [ids] }, and
   in G.ws each island's s (stars) and out (left out). Nothing here is saved anywhere else, and closing the room deletes it all.
========================================== */
import * as BT from "./steadBattle.js?v=7";
import * as R from "./steadCore.js?v=11";
import * as B from "./steadBlocks.js?v=2";

const cap = (x) => x.replace(/^./, (c) => c.toUpperCase());
export function makeJudge({ el, btn, mathEl, name, desk, changed }) {
    let open = -1, turn = 0, pick3 = false; const read = new Map();
    const ws = (G) => (G.ws || []).filter((w) => G.players[w.id] && (desk.text(w.id) || desk.shown(w.no))), of = (G, id) => ws(G).find((w) => w.id === id), jd = (G) => G.jd || (G.jd = { st: 0, at: 0, l: [], hide: 1, stars: 1, win: [] }), textOf = (w) => desk.shown(w.no) || desk.text(w.id);
    /** Every rule of a student's, looked at in their finished island: [{ n, ok, x }]. */
    function rules(G, w) {
        const s = G.players[w.id].b, t = textOf(w), k = w.id + "|" + s.en + "|" + t.length + "|" + t.slice(-60) + "|" + t.slice(20, 80); if (read.has(k)) return read.get(k); const o = B.read(t), l = o ? s.ks.map((_, i) => { const q = R.nowRule(s, i), v = BT.see(q, o.a), j = v.r ? BT.judge(q, v.r) : null, ok = !!(j && j.ok); return { n: BT.KINDS[q.k].n, ok, x: v.r ? cap(BT.inWords(q, v.r)) : v.wait, ask: q.say }; }) : []; if (read.size > 200) read.clear(); read.set(k, l); return l;
    }
    const right = (G, w) => rules(G, w).filter((x) => x.ok).length, score = (G, w) => [right(G, w), +w.s || 0, G.players[w.id].sc];
    /** Best first: rules met, then stars, then points. */
    const ranked = (G) => jd(G).l.map((id) => of(G, id)).filter((w) => w && !w.out).sort((a, b) => { const p = score(G, a), q = score(G, b); return G.rds ? q[1] - p[1] || q[0] - p[0] : q[0] - p[0] || q[1] - p[1] || q[2] - p[2]; }), most = (G) => (G.rds ? 1 : 3);
    const skip = (G) => btn("btn ghost sdallup", "Skip the stars and show the final scores", () => { const J = jd(G); J.win = []; J.st = 2; pick3 = false; changed(true); });
    const going = (G) => jd(G).l.map((id) => of(G, id)).filter((w) => w && !w.out), at = (G) => Math.max(0, Math.min(going(G).length - 1, jd(G).at));
    const stars = (n, say) => { const e = el("span", "sjstars"); e.setAttribute("role", "img"); e.setAttribute("aria-label", say || n + (n === 1 ? " star" : " stars")); for (let i = 1; i <= 5; i++) e.append(el("i", i <= n ? "on" : "", "★")); return e; };
    const ruleRows = (l) => { const g = el("div", "sjrules"); l.forEach((x) => { const r = el("div", "sjrule" + (x.ok ? " ok" : "")), t = el("span"); t.append(el("b", null, x.n), mathEl("small", null, x.x)); r.append(el("i", null, x.ok ? "✓" : "✗"), t); r.setAttribute("aria-label", x.n + (x.ok ? ", met. " : ", not met. ") + x.x); g.append(r); }); return g; };
    const flip = (label, on, fn, sub) => { const b = btn("sjflip" + (on ? " on" : ""), null, fn), t = el("span"); t.append(el("b", null, label)); if (sub) t.append(el("small", null, sub)); b.append(t, el("i")); b.setAttribute("role", "switch"); b.setAttribute("aria-checked", String(!!on)); return b; };
    const order = (G) => { const h = (id) => { let x = 7; for (const c of id + G.code) x = (Math.imul(x, 31) + c.charCodeAt(0)) >>> 0; return x; }; return ws(G).filter((w) => !w.out).sort((a, b) => h(a.id) - h(b.id)).map((w) => w.id); };

    /** An island nobody built on starts out left out, so a blank one never reaches the board by accident. */
    const empty = new Map(), bare = (w) => { const t = textOf(w), k = w.id + "|" + t.length + "|" + t.slice(-60); if (!empty.has(k)) { const o = B.read(t); empty.set(k, !o || B.changed(o.a, o.seed, o.stage) < 12); } return empty.get(k); };
    const sift = (G) => ws(G).forEach((w) => { const b = bare(w) ? 1 : 0; if (b !== (w.bk || 0)) { w.bk = b; w.out = b; } });

    /* ---------- step 1: look them over ---------- */
    function look(p, G, again) {
        sift(G); const l = ws(G), J = jd(G), n = Object.values(G.players).filter((x) => !x.tc).length, live = l.filter((w) => !w.out), g = el("div", "sdgrid");
        p.append(el("p", "gpnote", l.length ? l.length + " of " + n + " islands are in. Only you can see them. Leave out any you don't want on the board." : "The islands are coming in…"));
        l.slice().sort((a, b) => name(a.id).localeCompare(name(b.id))).forEach((w) => {
            const c = el("div", "sdcard" + (w.out ? " sjout" : "")), v = el("div", "sdsee"), k = right(G, w), t = G.players[w.id].b.ks.length; v.append(desk.pic(textOf(w), 0)); const nm = el("b", null, name(w.id)); nm.append(el("small", null, w.bk ? "Nothing built" : k + " of " + t + (t === 1 ? " rule" : " rules"))); const b = btn("btn ghost", w.out ? "Put back" : "Leave out", () => { w.out = w.out ? 0 : 1; if (w.out) desk.lower(G, w); again(); }); b.setAttribute("aria-label", (w.out ? "Put back " : "Leave out ") + name(w.id) + "'s island"); c.append(v, nm, b); g.append(c);
        }); p.append(g);
        const go = btn("btn go vrbig", J.l.length ? "Back to judging" : "Start judging", () => { const o = order(G); J.l = J.l.filter((id) => o.includes(id)).concat(o.filter((id) => !J.l.includes(id))); J.st = 1; J.at = Math.min(J.at, J.l.length - 1); desk.raise(G, going(G)); turn = 0; changed(); }); go.append(el("small", null, " · " + live.length + (live.length === 1 ? " island" : " islands"))); go.disabled = !live.length; p.append(go); if (G.rds) p.append(skip(G));
    }
    /* ---------- step 2: one at a time ---------- */
    function judge(p, G, again) {
        const J = jd(G), l = going(G), i = at(G), w = l[i]; if (!w) { J.st = 0; look(p, G, again); return; } const move = (d) => { J.at = i + d; turn = 0; pick3 = false; changed(); }, c = el("div", "sjcard");
        const h = el("div", "sjhead"); h.append(el("b", null, "Island " + (i + 1) + " of " + l.length), el("span", null, name(w.id))); const see = el("div", "sdseew sjpic"), v = el("div", "sdsee"); v.append(desk.pic(textOf(w), turn)); const spin = btn("sdspin", null, () => { turn = (turn + 1) % 4; again(); }); spin.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.300 6M20 5v6h-6"/></svg>'; spin.title = "See the next side"; spin.setAttribute("aria-label", "See the next side"); see.append(v, spin);
        const row = el("div", "sjpick"); row.setAttribute("role", "radiogroup"); row.setAttribute("aria-label", "Stars for the look"); for (let n = 1; n <= 5; n++) { const b = btn(n <= (+w.s || 0) ? "on" : "", "★", () => { w.s = w.s === n ? 0 : n; changed(); }); b.setAttribute("aria-label", n + (n === 1 ? " star" : " stars")); b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(w.s === n)); row.append(b); }
        c.append(h, see, ruleRows(rules(G, w)), el("p", "sjq", "How does it look?"), row, el("p", "gpnote", "Only you give stars. They never change math points."));
        const flips = [flip("Hide names on the board", J.hide, () => { J.hide = J.hide ? 0 : 1; changed(); }), flip("Show my stars on the board", J.stars, () => { J.stars = J.stars ? 0 : 1; changed(); })];
        const nav = el("div", "sjnav"), bk = btn("btn ghost", i ? "Back" : "All islands", () => { if (i) move(-1); else { J.st = 0; changed(); } }), nx = btn("btn go", i < l.length - 1 ? "Next island" : G.rds ? "Pick the best build" : "Pick the winners", () => { if (i < l.length - 1) move(1); else { pick3 = true; J.win = ranked(G).slice(0, most(G)).map((x) => x.id); again(); } }); nav.append(bk, nx); c.append(nav, ...flips); const late = ws(G).filter((x) => !x.out && !J.l.includes(x.id)).length; if (late) c.append(btn("btn ghost", late + (late === 1 ? " more island" : " more islands") + " just came in. Look", () => { J.st = 0; changed(); })); if (G.rds) c.append(skip(G)); p.append(c);
    }
    /* ---------- step 3: the winners ---------- */
    function winners(p, G, again) {
        const J = jd(G), l = ranked(G), up = J.st === 2, box = el("div", "sjwin"); p.append(el("p", "gpnote", G.rds ? (up ? "The final scores are on the board. Each student sees their own stars on their own screen." : "Most stars first. Tap another to change it. It gets its own spot on the board and never changes the points.") : up ? "The winners are on the board. Each student sees their own stars on their own screen." : "Math first, then your stars, then points. Tap to change the three."));
        l.slice(0, up ? most(G) : 12).forEach((w) => { const k = J.win.indexOf(w.id), t = G.players[w.id].b.ks.length, b = btn("sjrow" + (k >= 0 ? " on" : ""), null, () => { if (up) return; if (k >= 0) J.win.splice(k, 1); else if (G.rds) J.win = [w.id]; else if (J.win.length < 3) J.win.push(w.id); else return; J.win.sort((x, y) => l.findIndex((q) => q.id === x) - l.findIndex((q) => q.id === y)); again(); }), s = el("span"); s.append(el("b", null, name(w.id)), el("small", null, right(G, w) + " of " + t + (t === 1 ? " rule" : " rules") + " met · " + G.players[w.id].sc + " points")); b.append(el("i", null, k >= 0 ? (G.rds ? "★" : String(k + 1)) : ""), s, stars(+w.s || 0)); b.setAttribute("aria-pressed", String(k >= 0)); if (up && k < 0) return; box.append(b); });
        p.append(box); const nav = el("div", "sjnav"); nav.append(btn("btn ghost", "Back to judging", () => { pick3 = false; J.st = 1; changed(true); })); if (!up) { const go = btn("btn go", G.rds ? "Show the final scores" : "Show the winners", () => { J.st = 2; pick3 = false; changed(true); }); go.disabled = !J.win.length && !G.rds; nav.append(go); } p.append(nav);
    }

    /* ---------- while they build ---------- */
    function live(p, G, again) {
        const all = Object.entries(G.players).filter(([, x]) => !x.tc), fin = (G.ws || []).length, box = el("div", "sbdesk"); box.append(el("p", "gpnote", (fin ? fin + " of " + all.length + (fin === 1 ? " has" : " have") + " tapped I'm finished. " : "") + "Every island comes here when time is up, and you judge them then."));
        (G.opts.ks || []).forEach((k, i) => {
            const met = all.filter(([, x]) => x.b.ok && x.b.ok[i]).length, bad = all.flatMap(([, x]) => (x.lg || []).filter((q) => q.i === i && !q.ok && q.t).map((q) => ({ nm: x.nm, q }))).reverse(), first = all.filter(([, x]) => (x.lg || []).some((q) => q.i === i && q.ok)).length, on = open === i, b = btn("sbkind" + (on ? " on" : ""), null, () => { open = on ? -1 : i; again(); }), bar = el("i", "sbbar"), fill = el("u"), n = el("span", "sbname");
            fill.style.width = (100 * met) / Math.max(1, all.length) + "%"; bar.append(fill); n.append(el("b", null, BT.KINDS[k].n), el("small", null, BT.stdOf(k) + " · " + met + " of " + all.length + " met it" + (first ? ", " + first + " the first time" : ""))); b.append(n, bar); b.setAttribute("aria-expanded", String(on)); box.append(b); if (!on) return; const w = el("div", "sblist"); if (!bad.length) w.append(el("p", "gpnote", "No misses yet."));
            bad.slice(0, 30).forEach(({ nm, q }) => { const c = el("div", "sbmiss"), t = R.taskOf(q.t), top = el("p", "sbwho"); top.append(el("b", null, nm), el("span", q.fx ? "yes" : "", q.fx ? "✓ Fixed it on the second try" : q.fx === 0 ? "Missed twice" : "Trying again")); c.append(top, mathEl("p", "sbask", t.say), el("small", "sbtold", "Built"), mathEl("p", null, q.y || "Not saved"), el("small", "sbtold", "One that's right"), mathEl("p", null, cap(BT.inWords(t, t.want)))); w.append(c); }); box.append(w);
        }); p.append(box);
    }
    return {
        clear() { open = -1; turn = 0; pick3 = false; read.clear(); empty.clear(); },
        panel(p, G) { const box = el("div", "sjdesk"), again = () => { const q = el("div"); this.panel(q, G); box.replaceWith(q.firstChild); }; if (G.status === "play") live(box, G, again); else { const J = jd(G); box.append(el("p", "vrsec", J.st === 2 ? (G.rds ? (J.win.length ? "The best build" : "The final scores are up") : "The winners") : J.st === 1 ? (pick3 ? (G.rds ? "Pick the best build" : "Pick the winners") : "Judge the islands") : "Look them over first")); if (J.st === 2 || (J.st === 1 && pick3)) winners(box, G, again); else if (J.st === 1) judge(box, G, again); else look(box, G, again); } p.append(box); },
        /** For the board: the island being judged, or the winners. Only rules that are met are listed, and stars only when the teacher shows them. */
        stage(G, who) {
            const J = G.jd; if (G.status !== "done" || !J || !J.st) return { gi: [], gh: 0, gb: 0 }; const l = J.st === 2 ? J.win.map((id) => of(G, id)).filter(Boolean) : going(G), w = J.st === 1 ? l[at(G)] : null, gi = l.filter((x) => x.v && !x.off).map((x) => [x.no, J.st === 2 || !J.hide ? who(x.id) : "", x.v]);
            return w ? { gi, gh: 0, gb: w.no, jd: { i: at(G) + 1, n: l.length, nm: J.hide ? "" : who(w.id), s: J.stars ? +w.s || 0 : 0, ok: rules(G, w).filter((x) => x.ok).map((x) => [x.n, x.x]) } } : { gi, gh: 0, gb: 0, wn: l.map((x) => [x.no, who(x.id), J.stars ? +x.s || 0 : 0]) };
        },
        /** For one student, on their own screen: rules true at the end, and once the winners are up, their stars and place. */
        mine(G, id) { const w = of(G, id), n = (G.players[id].b.ks || []).length, J = G.jd; return { of: n, rm: w ? right(G, w) : G.players[id].b.bd, in: w ? 1 : 0, ...(J && J.st === 2 ? { up: 1, s: w && !w.out ? +w.s || 0 : 0, w: 1 + J.win.indexOf(id) } : {}) }; },
    };
}
