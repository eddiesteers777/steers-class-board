/* ==========================================
   Anchor Board — Countdown Cove on a student's Chromebook (play.html and solo.html, loaded only for a Countdown Cove game). Dec 23 2026.
   Pick a tower, put it by the water, answer to let the next wave in, and watch the math happen. The rules are in js/coveCore.js,
   the wave itself in js/coveSim.js, the picture in js/coveDraw.js; js/soloGame.js keeps the game safe, saves it and asks the questions.
   A wave stands still while a question is up, so nobody pays for thinking.

   A duel (1v1 in class, or a race in the Arcade) shows both coves side by side. The other one is played here from the towers on
   its last short row, so nothing is sent while it moves. At set times on the shared clock a Big Question stops both: everyone right
   gets the same coins, and the quickest right answer also picks an extra.
   Saves: one every second wave, one after a Big Question, and one when time is up (never two within 15 seconds outside a duel's
   Big Question).
   js/arenaPlay.js or js/soloPage.js hands over the screen and lends U.
========================================== */
import * as R from "./coveCore.js?v=1";
import * as S from "./coveSim.js?v=1";
import * as MAP from "./coveMap.js?v=1";
import * as D from "./coveDraw.js?v=1";
import { soloGame, lineIcon } from "./soloGame.js?v=5";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), WARN_S = 3, WAIT_S = 7, PICK_S = 15, BOOST_S = 15;
const ICON = {
    coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7.500v9M9.500 9.500h3.500a1.600 1.600 0 0 1 0 3.200h-2a1.600 1.600 0 0 0 0 3.200h3.500"/>', lamp: '<path d="M9 21h6M10 21l.6-11h2.800L14 21M9 10h6V6l-3-3-3 3zM5 6 2.500 5M5 9l-2.500 1M19 6l2.500-1M19 9l2.500 1"/>', star: '<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>', wave: '<path d="M2 9c2.500-3 5-3 7.500 0s5 3 7.500 0c1.500-1.800 3-2.500 5-2M2 16c2.500-3 5-3 7.500 0s5 3 7.500 0c1.500-1.800 3-2.500 5-2"/>',
    sound: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', ask: '<path d="M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4"/>', door: '<path d="M14 4H6v16h8M10 12h10M17 8.500l3.500 3.500-3.500 3.500"/>', go: '<path d="M7 4.500v15l12-7.500z"/>', fast: '<path d="M4 5v14l8-7zM12.500 5v14l8-7z"/>', up: '<path d="M12 20V5M5.500 11.500 12 5l6.500 6.500"/>', back: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', bolt: '<path d="M13 2 5 14h6l-1 8 8-12h-6z"/>',
};
const icon = (k, cls) => lineIcon(ICON[k], cls);

/** One student's game. U: what js/arenaPlay.js lends. Returns { el, view(m), stop() }. */
export function mountCove(U, m0) {
    const { el, btn, ST } = U, root = el("div", "wickg coveg"); root.setAttribute("aria-live", "off");
    let art = null, sim = null, dead = false, raf = 0, last = 0, acc = 0, sel = -1, hand = "", ghost = null, want = null, board = null, rank = 0, big = null, banner = 0, drag = false, boost = 0, trayKey = "", rv = null, incoming = [], told = {}, tapAt = 0;
    const vs = () => !!U.race || (m().fmt === "duel" && !!(m().rv || []).length), S0 = () => G.S, m = () => G.m, say = (t, c) => { document.querySelectorAll(".ptoast").forEach((x) => x.remove()); U.toast(t, c); }, set = (e, x) => { if (e.textContent !== x) e.textContent = x; }, bump = (e) => { e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); }, coins = (n) => n + (n === 1 ? " coin" : " coins");

    const G = soloGame(U, m0, {
        key: "cove", rules: R, root,
        words: { loading: "Lighting the lamp…", back: () => "Back to the cove", backTip: "Back to your cove", right: (r) => "Right! +" + coins(r.add), streak: (n) => n + " in a row: +" + coins(R.worth(n)), lost: "Keep playing. Your cove is safe on this Chromebook.", over: "Time!", overSub: U.solo ? "Adding up everyone's points…" : "Your cove is on its way to your teacher." },
        flush() {}, reset() { sim = null; sel = -1; hand = ""; big = null; box.hidden = true; F.clear(); paint(); }, opened() { hand = ""; ghost = null; paint(); }, closed() { last = 0; paint(); try { cv.focus({ preventScroll: true }); } catch (e) { /* ok */ } },
        answered(r) { if (!r.ok) return; bump(co); const n = S0().wv + 1; say("Right! +" + coins(r.add) + (S0().on ? "." : ". Wave " + n + " is ready."), "good"); setTimeout(() => { if (G.asking && !G.big) G.close(); wish(); paint(); }, 0); },
        finish() { hand = ""; ghost = null; big = null; box.hidden = true; U.sfx("start"); }, paint: () => { beat(); paint(); }, heard: onBoard,
    });

    /* ---------- the parts of the screen ---------- */
    const bar = el("div", "wkbar"), mine = el("div", "wkglass wkmine"), co = el("span", "wkchip co"), coN = el("b", null, "0"); co.append(icon("coin"), coN); co.setAttribute("role", "img"); mine.append(co);
    const val = el("div", "wkglass wkval"), wt = el("span", "wkvt", ""), lm = el("span", "cvlamp"), lf = el("i"), lt = el("i", "wktrack"), ln = el("b"); lt.append(lf); lf.className = "wkfill"; lm.append(icon("lamp"), lt, ln); lm.setAttribute("role", "img"); val.append(icon("wave"), wt, lm);
    const side = el("div", "wkglass wkside"), pts = el("span", "wkpts"), tm = el("span", "wktime"), tmb = el("b", null, ""); tm.append(icon("clock"), tmb); const snd = btn("wksnd", null, () => { U.store.set("mute", U.store.get("mute") === "1" ? "" : "1"); sound(); U.sfx("tap"); }); side.append(pts, tm, snd); if (U.leave) { const x = btn("wksnd", null, U.leave); x.append(icon("door")); x.setAttribute("aria-label", "Back to the Arcade"); x.title = "Back to the Arcade"; side.append(x); } bar.append(mine, val, side);
    const fields = el("div", "cvfields"), one = el("div", "cvf mine"), cv = el("canvas"), tagA = el("div", "cvtag"), hint = el("div", "wkhint"), sign = el("div", "msign cvsign"); cv.tabIndex = 0; cv.setAttribute("role", "application"); cv.setAttribute("aria-label", "Your cove. Pick a tower, then a spot on the grass. Keys 1 to 5 pick a tower, E answers a question, Space lets the next wave in."); hint.setAttribute("role", "status"); sign.hidden = true; sign.setAttribute("role", "status"); one.append(cv, tagA, hint, sign); fields.append(one);
    const two = el("div", "cvf theirs"), cv2 = el("canvas"), tagB = el("div", "cvtag"); cv2.setAttribute("role", "img"); cv2.setAttribute("aria-label", "Your classmate's cove"); two.append(cv2, tagB); two.hidden = true; fields.append(two);
    const tray = el("div", "wkglass cvtray"), shop = el("div", "cvshop"), info = el("div", "cvinfo"), next = el("div", "cvnext"), acts = el("div", "cvacts"); tray.append(next, shop, info, acts); const box = el("section", "cvbox"); box.hidden = true; box.tabIndex = -1; box.setAttribute("role", "dialog");
    const main = el("div", "cvmain"); main.append(fields, tray); root.prepend(bar, main, box); root.append(G.cover); const F = D.makeField(cv), F2 = D.makeField(cv2); let sp = U.store.get("covespeed") === "2" ? 2 : 1;
    const buys = {}; R.kindsOf(S0()).forEach((k, i) => { const T = S.TOWERS[k], b = btn("cvbuy", null, () => { if (Date.now() - tapAt < 350) return; take(k); }); b.style.setProperty("--c", T.c); b.pic = el("span", "cvpic"); b.name = T.n; b.append(b.pic, el("b", null, T.n), el("em", null, S.signOf(k, 1).replace("×¾", "×¾ speed")), price(T.cost)); b.title = T.n + " (" + (i + 1) + ")"; b.addEventListener("pointerdown", (e) => { if (e.button > 0) return; try { b.releasePointerCapture(e.pointerId); } catch (x) { /* ok */ } drag = k; }); shop.append(b); buys[k] = b; });
    function price(n) { const s = el("span", "cvcost"); s.append(icon("coin"), el("i", null, String(n))); return s; }
    const ask = btn("pbtn go cvask", null, () => G.open()), go = btn("pbtn go cvgo", null, () => start()), quick = btn("pbtn ghost cvfast", null, () => { sp = sp === 2 ? 1 : 2; U.store.set("covespeed", String(sp)); U.sfx("tap"); paint(); }); ask.append(icon("ask"), el("span"), el("kbd", null, "E")); go.append(icon("go"), el("span")); quick.append(icon("fast"), el("span")); acts.append(go, ask, quick);
    function sound() { snd.hidden = !!(ST.room && ST.room.snd === false); const on = U.store.get("mute") !== "1"; snd.textContent = ""; snd.append(icon(on ? "sound" : "mute")); snd.setAttribute("aria-label", on ? "Sound is on. Tap to mute." : "Sound is off. Tap to turn it on."); snd.setAttribute("aria-pressed", String(on)); }
    function showSign(a, b, secs = 3.2) { sign.textContent = ""; sign.append(el("b", null, a), el("span", null, b)); sign.hidden = false; sign.classList.remove("in"); void sign.offsetWidth; sign.classList.add("in"); banner = secs; }

    /* ---------- what a student does ---------- */
    const can = () => !G.over && !G.paused() && !G.asking && !big;
    /** A tower in hand. Not enough coins: that is what the question is for. */
    function take(k) { if (!can()) return; const c = S.TOWERS[k].cost; if (S0().co < c) { need({ k: "b", t: k }, c); return; } sel = -1; hand = hand === k ? "" : k; ghost = null; U.sfx("tap"); paint(); }
    function need(w, c) { want = w; say(coins(c - S0().co) + " more for that. A right answer earns " + R.worth(S0().st) + "."); G.open(); }
    /** They answered to buy something: give it to them as soon as the coins are there. */
    function wish() { const w = want; if (!w) return; if (w.k === "b") { if (S0().co >= S.TOWERS[w.t].cost) { want = null; hand = w.t; sel = -1; } } else { const t = S0().tw[w.i], n = t && R.nextOf(t); if (!n || !n.to.includes(w.to)) want = null; else if (S0().co >= n.cost) { want = null; upgrade(w.i, w.to); } } }
    /** The nearest spot a tower fits, close to where they point. */
    function near(x, y) { const X = MAP.snap(x), Y = MAP.snap(y), m1 = R.coveOf(S0()); let best = null, bd = 1e9; for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) { const a = X + dx * 10, b = Y + dy * 10, d = (a - x) * (a - x) + (b - y) * (b - y); if (d < bd && MAP.canStand(m1, a, b, S0().tw)) { bd = d; best = [a, b]; } } return best ? { x: best[0], y: best[1], ok: true } : { x: X, y: Y, ok: false }; }
    function put(x, y) {
        const p = near(x, y); if (!p.ok) { say("Towers stand on land, with a little room around them."); return; }
        const r = G.happen(["b", hand, p.x, p.y]); if (!r) return; hand = ""; ghost = null; U.sfx("box"); if (vs()) G.saveSoon(); paint();
    }
    function upgrade(i, to) { const t = S0().tw[i], n = t && R.nextOf(t); if (!n) return; if (S0().co < n.cost) { need({ k: "u", i, to }, n.cost); return; } if (!G.happen(["u", i, to])) return; U.sfx("streak"); say(S.TOWERS[t[0]].n + ": now " + S.signOf(t[0], to), "good"); if (vs()) G.saveSoon(); paint(); }
    function pickUp(i) { const r = G.happen(["x", i]); if (!r) return; sel = -1; U.sfx("tap"); say("Picked up. " + coins(r.back) + " back."); paint(); }
    function start() { const s = S0(); if (!can() || s.on) return; if (!s.gt) { G.open(); return; } if (!G.happen(["s"])) return; begin(); U.sfx("start"); }
    function begin() { const s = S0(); sim = S.makeSim(R.coveOf(s), S.waveOf(s.wv + 1, !!s.ng), s.tw); if (boost) sim.boost = boost; boost = 0; incoming.forEach((x) => sim.send(x.v, x.k, x.by)); incoming = []; F.clear(); acc = 0; hand = ""; ghost = null; paint(); }
    /** The wave is over: held, or the lamp went out. */
    function finished() {
        const lost = sim.lost, was = R.coveName(S0().wv), r = G.happen(["w", lost]); sim = null; if (!r) return;
        if (r.out) { U.sfx("miss"); showSign("The lamp went out", "A right answer lights it. The same wave comes again.", 5); G.saveSoon(); }
        else if (r.level) { sel = -1; F.clear(); U.sfx("win"); U.confetti(150, 0.5, 0.3); showSign(was + " is safe!", "+" + R.LEVEL_PTS + " points. On to " + R.coveName(S0().wv) + ", with every coin you spent.", 5.5); G.saveSoon(); }
        else { U.sfx("crack"); say("Wave " + S0().wv + " held! +" + (R.HELD + (lost ? 0 : R.CLEAN)) + " points" + (lost ? "" : ", not one got by"), "good"); if (S0().wv % 2 === 0 || vs()) G.saveSoon(); }
        bump(pts); paint();
    }

    /* ---------- the Big Question ---------- */
    const rows = () => (board ? board.kd.filter((r) => r[0] !== m().no && (U.race || (m().rv || []).includes(r[0]))) : []), nextBig = () => Math.max(S0().bq, +G.extra.nb || 0);
    /** Twice a second: is it time? Everyone's page asks the same clock. */
    function beat() {
        if (dead || G.over || G.paused()) return; const left = G.leftMs(), s = S0(); if (left == null || !s.bg) return; const j = nextBig();
        if (!big) { if (j >= s.bg) return; const at = R.bigAt(s, j) * 1000; if (left > at) return; if (left < at - 12000) { G.extra.nb = j + 1; G.keep(); return; } big = { j, step: "warn", end: at - (WARN_S + R.BIG_S) * 1000, at }; G.close(); hand = ""; ghost = null; U.sfx("start"); }
        if (big.step === "warn") { const n = Math.ceil((left - big.at) / 1000 + WARN_S); if (n > 0) { boxOf("Big Question", vs() ? "Both coves stop. Same question, side by side." : "Every cove stops. Everyone gets the same question.", el("p", "cvcount", String(n))); return; } askBig(); return; }
        if (big.step === "ask") { const n = Math.max(0, Math.ceil((left - big.end) / 1000)); set(big.chip, "Big Question · " + n + " s"); if (left <= big.end) { G.close(); done(null); } return; }
        if (big.step === "wait") { const l = rows(), all = l.length && l.every((r) => { const b = R.readBig(r[5]); return b && b.j >= big.j; }); if (all || left < big.end - WAIT_S * 1000) judge(); return; }
        if (big.step === "pick" && Date.now() > big.until) choose("f");
    }
    function askBig() { const i = R.bigIx(S0(), big.j), q = G.qs[i]; G.extra.nb = big.j + 1; G.keep(); box.hidden = true; if (!q) { big = null; return; } big.step = "ask"; big.chip = el("span", "pchip cvchip", "Big Question"); const b = big; G.openBig({ k: big.j, q, chip: big.chip, send(text, ms) { if (big !== b) return; const r = G.happen(["q", b.j, text, Math.round(ms / 100)]); if (U.answered && r) U.answered(i, r.ok); done(r); } }); }
    /** Their answer is in (or time ran out: r is null). */
    function done(r) {
        big.mine = r; const q = G.qs[R.bigIx(S0(), big.j)]; big.ans = q ? String(q.a) : ""; if (r && r.ok) { bump(co); bump(pts); U.sfx("right"); } else U.sfx("miss"); if (r) { if (vs()) G.save(); else G.saveSoon(); }
        if (vs()) { big.step = "wait"; const l = rows(); boxOf(r && r.ok ? "Right! +" + coins(R.BIG_CO) : r ? "Not this time" : "Time", r && r.ok ? "You took " + (r.ds / 10).toFixed(1) + " seconds. Waiting for " + (l.length === 1 ? l[0][1] : "everyone else") + "…" : "Waiting for " + (l.length === 1 ? l[0][1] : "everyone else") + "…", ...answer(r)); beat(); return; }
        big.step = "show"; if (r && r.ok) fast(); boxOf(r && r.ok ? "Right! +" + coins(R.BIG_CO) : r ? "Not this time" : "Time", r && r.ok ? "And your towers work twice as fast for " + BOOST_S + " seconds." : "Read the answer, then go on. It costs nothing.", ...answer(r), btn("pbtn go", "Back to the cove", over));
    }
    const answer = (r) => (r && r.ok ? [] : [(() => { const a = el("p", "wkans"); a.append(el("small", null, "The answer"), U.mathEl("b", null, big.ans)); return a; })()]);
    /** Both are in: the quickest right answer picks an extra. A tie counts for both. */
    function judge() {
        const l = rows(), them = l.map((r) => ({ nm: r[1], b: R.readBig(r[5]) })).filter((x) => x.b && x.b.j === big.j && x.b.ok).sort((a, b) => a.b.ds - b.b.ds)[0], me = big.mine && big.mine.ok ? big.mine : null;
        if (me && (!them || me.ds <= them.b.ds)) { big.step = "pick"; big.until = Date.now() + PICK_S * 1000; const x = R.sentFor(l.length ? Math.max(...l.map((r) => +r[4] || 0)) : S0().wv), a = btn("cvpick", null, () => choose("s")), b = btn("cvpick", null, () => choose("f")); a.append(icon("wave"), el("b", null, "Send a " + x.v), el("span", null, "It swims into " + (l.length === 1 ? l[0][1] + "'s" : "every other") + " cove")); b.append(icon("bolt"), el("b", null, "Double speed"), el("span", null, "Your towers, for " + BOOST_S + " seconds")); const row = el("div", "cvpicks"); row.append(a, b); U.sfx("win"); boxOf("You got it first!", them ? them.nm + " took " + (them.b.ds / 10).toFixed(1) + " seconds, you took " + (me.ds / 10).toFixed(1) + ". Pick one:" : "Pick one:", row); try { a.focus({ preventScroll: true }); } catch (e) { /* ok */ } return; }
        big.step = "show"; boxOf(me ? "Right! +" + coins(R.BIG_CO) : them ? them.nm + " got this one" : "Nobody got this one", me ? them.nm + " was a little quicker, so " + them.nm + " picks an extra. Your coins are the same." : "Read the answer, then go on. It costs nothing.", ...answer(big.mine), btn("pbtn go", "Back to the cove", over));
    }
    function choose(w) { const j = big.j; if (!G.happen(["p", j, w])) { over(); return; } if (w === "f") fast(); else { say("On its way!", "good"); if (rv && rv.sim) { const x = R.sentFor(+rv.row[4] || 0); rv.sim.send(x.v, x.k); } } G.save(); over(); }
    function fast() { if (sim) sim.boost = BOOST_S; else boost = BOOST_S; }
    function over() { big = null; box.hidden = true; last = 0; paint(); try { cv.focus({ preventScroll: true }); } catch (e) { /* ok */ } }
    function boxOf(title, text, ...more) { const k = title + text + (more[0] ? more[0].textContent : ""); if (!box.hidden && box.dataset.k === k) return; box.dataset.k = k; box.textContent = ""; const c = el("div", "cvcard"); c.append(el("h2", null, title), el("p", null, text), ...more); box.setAttribute("aria-label", title); box.append(c); box.hidden = false; const b = c.querySelector("button"); try { (b || box).focus({ preventScroll: true }); } catch (e) { /* ok */ } }

    /* ---------- news from the class, and the cove across from mine ---------- */
    function onBoard(d) { board = d; rank = 1 + d.kd.filter((r) => r[0] !== m().no && r[3] > S0().sc).length; if (vs()) { rival(); sent(); } paint(); }
    /** The classmate on the other side: in a bigger race, whoever is in front. */
    function rival() {
        const r = rows().sort((a, b) => b[3] - a[3])[0]; if (!r) return; const key = r[0] + "|" + r[4] + "|" + r[7]; if (rv && rv.key === key) { rv.row = r; return; } const c = R.readCove(r[7]), m2 = MAP.mapOf(R.levelOf(+r[4] || 0));
        if (rv && rv.row[0] === r[0] && rv.row[4] === r[4]) { rv.c.lt = c.lt; rv.c.tw.length = 0; rv.c.tw.push(...c.tw); rv.key = key; rv.row = r; return; } rv = { row: r, key, c, m: m2, sim: null, rest: 1.5 }; F2.clear();
    }
    /** A number the other side sent me: once each. */
    function sent() { rows().forEach((r) => { const b = R.readBig(r[5]), k = r[0] + ":" + (b ? b.j : ""); if (!b || b.what !== "s" || (G.extra.got || []).includes(k)) return; G.extra.got = (G.extra.got || []).concat([k]); G.keep(); const x = R.sentFor(S0().wv); x.by = r[1]; if (sim) sim.send(x.v, x.k, x.by); else incoming.push(x); U.sfx("boing"); showSign(r[1] + " sent you a " + x.v + "!", "It comes in at the end of " + (sim ? "this" : "the next") + " wave.", 4); }); }

    /* ---------- the words and buttons ---------- */
    function paint() {
        if (dead) return; const s = S0(); set(coN, String(s.co)); { const n = "Coins: " + s.co; if (co.getAttribute("aria-label") !== n) co.setAttribute("aria-label", n); }
        set(wt, R.coveName(s.wv) + " · Wave " + (s.wv + 1)); const L = clamp(s.lt - (sim ? sim.lost : 0), 0, R.LIGHT), lit = s.dm ? 0 : L; lf.style.width = (100 * lit) / R.LIGHT + "%"; set(ln, String(lit)); lm.classList.toggle("low", lit <= 6); { const x = "Lamp: " + lit + " of " + R.LIGHT; if (lm.getAttribute("aria-label") !== x) { lm.setAttribute("aria-label", x); lm.title = x; } }
        const team = m().tm && board && board.teams ? board.teams.find((x) => x.t === m().tm.t) : null, place = team && team.sc > 0 ? 1 + board.teams.filter((x) => x.sc > team.sc).length : 0, key = s.sc + "|" + rank + "|" + (board ? board.np : 0) + "|" + place;
        if (pts.dataset.k !== key) { pts.dataset.k = key; pts.textContent = ""; pts.append(icon("star"), el("b", null, String(s.sc))); if (m().tm) pts.append(el("small", null, m().tm.ic + " " + m().tm.nm + (place ? ", " + U.ordinal(place) : ""))); else if (!vs() && rank && board.np > 1 && s.sc > 0) pts.append(el("small", null, U.ordinal(rank) + " of " + board.np)); }
        side.classList.toggle("notime", !(ST.room && ST.room.ends)); set(tmb, G.clockText()); const l = G.leftMs(); tm.classList.toggle("hot", l != null && l < 30000);
        const d = vs(); if (two.hidden === d) { two.hidden = !d; root.classList.toggle("duel", d); size(); } if (d) { set(tagA, "You · " + s.sc); set(tagB, rv ? rv.row[1] + " · " + rv.row[3] + (root.classList.contains("slim") ? "" : " · Wave " + ((+rv.row[4] || 0) + 1)) : "Waiting for your classmate"); } tagA.hidden = !d;
        drawTray(); drawHint();
    }
    function drawHint() {
        const s = S0(), n = s.wv + 1, T = s.tw.filter(Boolean), list = told.n === n ? told.l : ((told = { n, l: S.waveOf(n, !!s.ng) }), told.l), neg = list.some((c) => c.v < 0), pos = list.some((c) => c.v > 0), has = (k) => T.some((q) => q[0] === k); let x = "";
        if (G.over || big || G.paused()) x = ""; else if (hand) x = root.classList.contains("slim") ? "Tap a spot on the grass." : "Pick a spot on the grass by the water."; else if (!T.length) x = "Pick a tower to start. Everything it does is math."; else if (sim) x = ""; else if (s.dm) x = "Answer a question to light the lamp again."; else if (neg && !has("p") && !has("b")) x = "Numbers below zero are coming. A Plus Cannon brings them up to 0."; else if (pos && !has("m") && !has("b")) x = "Numbers above zero are coming. A Minus Cannon brings them down to 0."; else if (n === 5 && !has("d")) x = "Big even numbers are coming. A Divider cuts them in half."; else if (n === 11) x = "Some numbers come in disguise now. The first hit shows what they are."; else if (!s.gt && n < 3) x = "One right answer lets the next wave in.";
        if (hint.textContent !== x) hint.textContent = x; hint.hidden = !x;
    }
    function drawTray() {
        const s = S0(), t = sel >= 0 ? s.tw[sel] : null; if (sel >= 0 && !t) sel = -1; const key = JSON.stringify([s.co, s.gt, s.on, s.wv, sel, t, hand, sp, s.dm, G.over, !!big, G.paused(), !!art, s.st]); if (key === trayKey) return; trayKey = key;
        Object.entries(buys).forEach(([k, b]) => { b.classList.toggle("on", hand === k); b.classList.toggle("short", s.co < S.TOWERS[k].cost); b.setAttribute("aria-pressed", String(hand === k)); if (art && !b.pic.firstChild) b.pic.append(D.icon(k, 1, 60, art)); });
        shop.hidden = !!t; info.hidden = !t; if (t) panel(t); next.hidden = !!t; if (!t) coming();
        const primary = !s.gt && !s.on; go.hidden = s.on || !s.gt; quick.hidden = !s.on; ask.classList.toggle("ghosty", !primary); set(go.children[1], "Start wave " + (s.wv + 1)); set(ask.children[1], primary ? (s.dm ? "Answer to light the lamp" : "Answer to open wave " + (s.wv + 1)) : "Answer for " + R.worth(s.st) + " coins"); set(quick.children[1], sp === 2 ? "Normal speed" : "Double speed"); quick.setAttribute("aria-pressed", String(sp === 2)); quick.classList.toggle("on", sp === 2);
    }
    /** What the next wave brings, so a tower can be picked for it. */
    function coming() {
        const s = S0(), n = s.wv + 1; if (next.dataset.k === n + "|" + s.on) return; next.dataset.k = n + "|" + s.on; next.textContent = ""; const l = S.waveOf(s.on ? n + 1 : n, !!s.ng), count = new Map(); l.forEach((c) => { const k = c.x || S.numText(c.v), o = count.get(k) || { v: c.v, n: 0 }; o.n++; count.set(k, o); });
        next.append(el("b", "cvh", (s.on ? "After this, wave " + (n + 1) : "Wave " + n) + " brings")); const row = el("div", "cvnums"); [...count].slice(0, 12).forEach(([k, o]) => { const x = el("span", o.v < 0 ? "neg" : "pos"); x.append(el("b", null, k)); if (o.n > 1) x.append(el("small", null, "×" + o.n)); row.append(x); }); if (count.size > 12) row.append(el("i", null, "and more")); next.append(row);
    }
    /** The tower they tapped: what it does now, and what it could do. */
    function panel(t) {
        const T = S.TOWERS[t[0]], n = R.nextOf(t), i = sel, st = S.statOf(t[0], t[3]); info.textContent = ""; info.style.setProperty("--c", T.c); const h = el("div", "cvih"), pic = el("span", "cvpic"); if (art) pic.append(D.icon(t[0], t[3], 64, art)); const tx = el("div"); tx.append(el("b", null, st.n || T.n), el("span", null, ABOUT[t[0]](t[3]))); const x = btn("cvx", null, () => { sel = -1; paint(); }); x.append(icon("x")); x.setAttribute("aria-label", "Back to the towers"); h.append(pic, tx, x); info.append(h);
        if (n) { if (n.to.length > 1) info.append(el("b", "cvh", "Last upgrade: pick one")); const r = el("div", "cvups"); n.to.forEach((to) => { const q = S.statOf(t[0], to), b = btn("cvup" + (S0().co < n.cost ? " short" : ""), null, () => upgrade(i, to)); const y = el("span"); y.append(el("b", null, q.n || "Upgrade to " + S.signOf(t[0], to)), el("small", null, q.say || better(t[0], t[3], to))); b.append(icon("up"), y, price(n.cost)); r.append(b); }); info.append(r); } else info.append(el("p", "cvtop", "This one is at the top."));
        const p = btn("cvback", null, () => pickUp(i)); p.append(icon("back"), el("span", null, S0().on ? "You can pick it up between waves" : "Pick it up, " + R.spent(t) + " coins back")); p.disabled = !!S0().on; info.append(p);
    }
    const ABOUT = { m: (l) => "Takes up to " + S.statOf("m", l).k + " away from a number above zero", p: (l) => "Adds up to " + S.statOf("p", l).k + " to a number below zero", h: (l) => "Everything near swims at " + S.signOf("h", l) + " speed", d: (l) => "Divides when it comes out even: " + S.signOf("d", l), b: (l) => "Brings everything near it " + S.statOf("b", l).k + " closer to zero, above or below" };
    const better = (k, a, b) => { const x = S.statOf(k, a), y = S.statOf(k, b), out = []; if (y.rt && y.rt < x.rt) out.push("faster"); if (y.r > x.r) out.push("reaches farther"); return out.join(", ").replace(/^./, (c) => c.toUpperCase()) || "Stronger"; };

    /* ---------- mouse, touch and keys ---------- */
    const inside = (e) => { const r = cv.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
    const aim = (e) => { if (!hand) return; const [x, y] = F.toCove(e.clientX, e.clientY); ghost = Object.assign({ t: hand }, near(x, y)); };
    const onMove = (e) => { if (drag && !hand && can() && S0().co >= S.TOWERS[drag].cost && inside(e)) { hand = drag; sel = -1; paint(); } if (hand && (inside(e) || drag)) aim(e); }, onUp = (e) => { const was = drag; drag = false; if (was && hand && inside(e) && can()) { tapAt = Date.now(); const [x, y] = F.toCove(e.clientX, e.clientY); put(x, y); } };
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp); window.addEventListener("pointercancel", () => { drag = false; });
    cv.addEventListener("pointerdown", (e) => { if (!can() || e.button > 0) return; aim(e); cv.focus({ preventScroll: true }); });
    cv.addEventListener("click", (e) => {
        if (!can() || Date.now() - tapAt < 350) return; const [x, y] = F.toCove(e.clientX, e.clientY); if (hand) { put(x, y); return; }
        let best = -1, bd = 34 * 34; S0().tw.forEach((q, i) => { if (!q) return; const d = (q[1] - x) * (q[1] - x) + (q[2] - 10 - y) * (q[2] - 10 - y); if (d < bd) { bd = d; best = i; } }); sel = best === sel ? -1 : best; if (best >= 0) U.sfx("tap"); paint();
    });
    const typing = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); };
    const onKey = (e) => {
        if (dead || !root.isConnected || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (k === "escape") { if (G.big || big) { e.preventDefault(); return; } if (G.asking) { G.close(); e.preventDefault(); } else if (hand || sel >= 0) { hand = ""; ghost = null; sel = -1; want = null; paint(); e.preventDefault(); } return; }
        if (typing() || G.asking || big || G.over || e.repeat) return; const kinds = Object.keys(buys), i = "12345".indexOf(k); if (i >= 0 && kinds[i]) { sel = -1; take(kinds[i]); e.preventDefault(); } else if (k === "e") { G.open(); e.preventDefault(); } else if (k === " " && !(document.activeElement && document.activeElement.tagName === "BUTTON")) { start(); e.preventDefault(); } else if (k === "u" && sel >= 0) { const n = R.nextOf(S0().tw[sel]); if (n && n.to.length === 1) upgrade(sel, n.to[0]); e.preventDefault(); }
    }; document.addEventListener("keydown", onKey); const quiet = (e) => e.preventDefault(); root.addEventListener("contextmenu", quiet);
    function size() { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; const flat = w >= 600 && h < 540; root.classList.toggle("slim", w < 700 && !flat); root.classList.toggle("tall", w >= 700 && h > w * 1.1); root.classList.toggle("flat", flat); root.classList.toggle("short", h < 690); document.body.style.setProperty("--wkt", Math.round(root.getBoundingClientRect().top) + "px"); F.size(); if (!two.hidden) F2.size(); }
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(size) : null; if (ro) { ro.observe(root); ro.observe(one); }

    /* ---------- every frame ---------- */
    let paintAt = 0;
    function frame(ts) {
        raf = 0; if (dead) return; raf = requestAnimationFrame(frame); if (!root.isConnected || document.hidden) { last = 0; return; } if (last && ts - last < 15) return; const dt = last ? Math.min(0.08, (ts - last) / 1000) : 0; last = ts; if (G.asking) return;   // the whole screen is the question
        const stop = G.paused() || G.over || !!big, s = S0(); if (s.on && !sim && !stop) begin();   // a reload in the middle of a wave: it starts over
        if (!stop) { if (banner > 0) { banner -= dt; if (banner <= 0) sign.hidden = true; } if (sim) { acc = Math.min(acc + dt * sp, 0.2); while (acc >= S.DT && sim) { acc -= S.DT; sim.step(); if (sim.fx.length) { if (sim.fx.some((x) => x.k === "home")) U.sfx("hit", 0.9 + Math.random() * 0.3); if (sim.fx.some((x) => x.k === "leak")) { U.sfx("land"); bump(lm); } F.news(sim.fx, true); sim.fx = []; } if (sim.lost >= s.lt || sim.done()) finished(); } } if (rv && !two.hidden) { if (rv.sim) { rv.acc = Math.min((rv.acc || 0) + dt, 0.2); while (rv.acc >= S.DT) { rv.acc -= S.DT; rv.sim.step(); } if (rv.sim.fx.length) { F2.news(rv.sim.fx, false); rv.sim.fx = []; } if (rv.sim.done()) { rv.sim = null; rv.rest = 3; } } else if (rv.c.tw.length && (rv.rest -= dt) <= 0) rv.sim = S.makeSim(rv.m, S.waveOf((+rv.row[4] || 0) + 1, !!s.ng), rv.c.tw); } }
        F.draw({ m: R.coveOf(s), tw: s.tw, sim, dt: stop ? 0 : dt, lamp: s.dm ? 0 : clamp(s.lt - (sim ? sim.lost : 0), 0, R.LIGHT) / R.LIGHT, sel, ghost: hand ? ghost : null, signs: true });
        if (!two.hidden) F2.draw({ m: rv ? rv.m : R.coveOf(s), tw: rv ? rv.c.tw : [], sim: rv && rv.sim, dt: stop ? 0 : dt, lamp: rv ? rv.c.lt / R.LIGHT : 1, sel: -1, ghost: null, signs: true });
        if (ts - paintAt > 220) { paintAt = ts; paint(); }
    }
    sound(); paint();
    D.loadArt(U.site || "").then((a) => { if (dead) return; art = a; F.art(a); F2.art(a); D.loadMap(R.coveOf(S0()), a.base).catch(() => {}); G.ready(); size(); paint(); raf = requestAnimationFrame(frame); try { cv.focus({ preventScroll: true }); } catch (e) { /* ok */ } }, () => G.shade("The cove didn't load.", "Check the Wi-Fi, then reload. Your game is saved.", btn("pbtn go", "Reload", () => location.reload())));
    const api = {
        el: root, view: (v) => G.view(v), state: () => ({ S: S0(), sim, big, rv, board, sel, hand, asking: G.asking }), debug: { G, F, begin, put: (k, x, y) => { hand = k; put(x, y); } },
        stop() { if (dead) return; dead = true; if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); document.removeEventListener("keydown", onKey); window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); G.stop(); root.remove(); },
    };
    return api;
}
