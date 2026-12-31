/* ==========================================
   Anchor Board — Lighthouse Defense on a student's Chromebook (play.html and solo.html, loaded only for a Lighthouse Defense game). Dec 23 2026.
   Dec 24: made over (balloons, eight defenses with two upgrade paths each, five coves, coins from popping, two powers).
   Pick a cove, put defenses by the water, and pop every balloon before it gets to the lamp. One right answer opens two waves and
   pays coins; popping pays the rest. The rules are in js/coveCore.js,
   the wave itself in js/coveSim.js, the picture in js/coveDraw.js; js/soloGame.js keeps the game safe, saves it and asks the questions.
   A wave stands still while a question is up, so nobody pays for thinking.

   A duel (1v1 in class, or a race in the Arcade) shows both coves side by side. The other one is played here from the towers on
   its last short row, so nothing is sent while it moves. At set times on the shared clock a Big Question stops both: everyone right
   gets the same coins, and the quickest right answer also picks an extra.
   Saves: one every second wave, one after a Big Question, and one when time is up (never two within 15 seconds outside a duel's
   Big Question).
   js/arenaPlay.js or js/soloPage.js hands over the screen and lends U.
========================================== */
import * as R from "./coveCore.js?v=3";
import * as S from "./coveSim.js?v=2";
import * as MAP from "./coveMap.js?v=2";
import * as D from "./coveDraw.js?v=2";
import { soloGame, lineIcon } from "./soloGame.js?v=10";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), WARN_S = 3, WAIT_S = 7, PICK_S = 15, BOOST_S = 15, AUTO_S = 3, POWERS = { g: { n: "Gust", need: 45, say: "Blows every balloon back" }, n: { n: "Pin rain", need: 60, say: "Every number closer to 0" } };
const ICON = {
    coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7.500v9M9.500 9.500h3.500a1.600 1.600 0 0 1 0 3.200h-2a1.600 1.600 0 0 0 0 3.200h3.500"/>', lamp: '<path d="M9 21h6M10 21l.6-11h2.800L14 21M9 10h6V6l-3-3-3 3zM5 6 2.500 5M5 9l-2.500 1M19 6l2.500-1M19 9l2.500 1"/>', star: '<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>', wave: '<path d="M2 9c2.500-3 5-3 7.500 0s5 3 7.500 0c1.500-1.800 3-2.500 5-2M2 16c2.500-3 5-3 7.500 0s5 3 7.500 0c1.500-1.800 3-2.500 5-2"/>',
    sound: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', ask: '<path d="M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4"/>', door: '<path d="M14 4H6v16h8M10 12h10M17 8.500l3.500 3.500-3.500 3.500"/>', go: '<path d="M7 4.500v15l12-7.500z"/>', fast: '<path d="M4 5v14l8-7zM12.500 5v14l8-7z"/>', up: '<path d="M12 20V5M5.500 11.500 12 5l6.500 6.500"/>', back: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7"/>', pins: '<path d="M6 3v8M12 8v8M18 3v8"/><circle cx="6" cy="14" r="2"/><circle cx="12" cy="19" r="2"/><circle cx="18" cy="14" r="2"/>', aim: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>', auto: '<path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/>', lock: '<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>', bolt: '<path d="M13 2 5 14h6l-1 8 8-12h-6z"/>',
};
const icon = (k, cls) => lineIcon(ICON[k], cls);

/** One student's game. U: what js/arenaPlay.js lends. Returns { el, view(m), stop() }. */
export function mountCove(U, m0) {
    const { el, btn, ST } = U, root = el("div", "wickg coveg"); root.setAttribute("aria-live", "off");
    let art = null, sim = null, dead = false, raf = 0, last = 0, acc = 0, sel = -1, hand = "", ghost = null, board = null, rank = 0, big = null, banner = 0, drag = false, boost = 0, trayKey = "", rv = null, incoming = [], told = {}, tapAt = 0, autoT = 0, popAt = 0, shotAt = 0, met = {};
    const vs = () => !!U.race || (m().fmt === "duel" && !!(m().rv || []).length), S0 = () => G.S, m = () => G.m, say = (t, c) => { document.querySelectorAll(".ptoast").forEach((x) => x.remove()); U.toast(t, c); }, set = (e, x) => { if (e.textContent !== x) e.textContent = x; }, bump = (e) => { e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); }, coins = (n) => n + (n === 1 ? " coin" : " coins");
    /** Coins, with what popping has paid since the last time it went on the list. */
    const owed = () => (sim ? Math.max(0, Math.min(sim.coins - (sim.paid || 0), S.purse(S0().wv + 1) - S0().pc)) : 0), have = () => S0().co + owed(), cash = () => { const n = owed(); if (n > 0 && G.happen(["c", n])) sim.paid = (sim.paid || 0) + n; };

    const G = soloGame(U, m0, {
        key: "cove", rules: R, root,
        words: { loading: "Lighting the lamp…", back: () => "Back to the cove", backTip: "Back to your cove", right: (r) => "Right! +" + coins(r.co), streak: (n) => n + " in a row: more coins each time", lost: "Keep playing. Your cove is safe on this Chromebook.", over: "Time!", overSub: U.solo ? "Adding up everyone's points…" : "Your cove is on its way to your teacher." },
        flush: () => cash(), reset() { R.up(S0()); sim = null; sel = -1; hand = ""; big = null; box.hidden = true; F.clear(); paint(); }, opened() { hand = ""; ghost = null; paint(); }, closed() { last = 0; paint(); try { cv.focus({ preventScroll: true }); } catch (e) { /* ok */ } },
        answered(r) { if (!r.ok) return; bump(co); U.sfx("cvcoin"); const n = S0().gt; say("Right! +" + coins(r.co) + ". " + (n === 1 ? "A wave is ready." : n + " waves are ready."), "good"); setTimeout(() => { if (G.asking && !G.big) G.close(); paint(); }, 0); },
        finish() { cash(); hand = ""; ghost = null; big = null; box.hidden = true; U.sfx("start"); }, paint: () => { beat(); paint(); }, heard: onBoard,
    });

    R.up(S0());   // a game from before Dec 24 comes along with its points and waves

    /* ---------- the parts of the screen ---------- */
    const bar = el("div", "wkbar"), mine = el("div", "wkglass wkmine"), co = el("span", "wkchip co"), coN = el("b", null, "0"); co.append(icon("coin"), coN); co.setAttribute("role", "img"); mine.append(co);
    const val = el("div", "wkglass wkval"), wt = el("span", "wkvt", ""), lm = el("span", "cvlamp"), lf = el("i"), lt = el("i", "wktrack"), ln = el("b"); lt.append(lf); lf.className = "wkfill"; lm.append(icon("lamp"), lt, ln); lm.setAttribute("role", "img"); val.append(icon("wave"), wt, lm);
    const side = el("div", "wkglass wkside"), pts = el("span", "wkpts"), tm = el("span", "wktime"), tmb = el("b", null, ""); tm.append(icon("clock"), tmb); const snd = btn("wksnd", null, () => { U.store.set("mute", U.store.get("mute") === "1" ? "" : "1"); sound(); U.sfx("tap"); }); side.append(pts, tm, snd); if (U.leave) { const x = btn("wksnd", null, U.leave); x.append(icon("door")); x.setAttribute("aria-label", "Back to the Arcade"); x.title = "Back to the Arcade"; side.append(x); } bar.append(mine, val, side);
    const fields = el("div", "cvfields"), one = el("div", "cvf mine"), cv = el("canvas"), tagA = el("div", "cvtag"), hint = el("div", "wkhint"), sign = el("div", "msign cvsign"); cv.tabIndex = 0; cv.setAttribute("role", "application"); cv.setAttribute("aria-label", "Your cove. Pick a defense, then a spot on the land. Keys 1 to 8 pick a defense, U and I upgrade the one you tapped, Q and W use a power, E answers a question, Space lets the next wave in."); hint.setAttribute("role", "status"); sign.hidden = true; sign.setAttribute("role", "status"); one.append(cv, tagA, hint, sign); fields.append(one);
    const two = el("div", "cvf theirs"), cv2 = el("canvas"), tagB = el("div", "cvtag"); cv2.setAttribute("role", "img"); cv2.setAttribute("aria-label", "Your classmate's cove"); two.append(cv2, tagB); two.hidden = true; fields.append(two);
    const tray = el("div", "wkglass cvtray"), shop = el("div", "cvshop"), info = el("div", "cvinfo"), next = el("div", "cvnext"), acts = el("div", "cvacts"); tray.append(next, shop, info, acts); const box = el("section", "cvbox"); box.hidden = true; box.tabIndex = -1; box.setAttribute("role", "dialog");
    const main = el("div", "cvmain"); main.append(fields, tray); root.prepend(bar, main, box); root.append(G.cover); const F = D.makeField(cv), F2 = D.makeField(cv2); let sp = Math.max(1, Math.min(3, +U.store.get("covespeed") || 1)), auto = U.store.get("coveauto") === "1";
    const buys = {}; R.kindsOf(S0()).forEach((k, i) => { const T = S.TOWERS[k], b = btn("cvbuy", null, () => { if (Date.now() - tapAt < 350) return; take(k); }); b.style.setProperty("--c", T.c); b.pic = el("span", "cvpic"); b.append(b.pic, el("b", null, T.n), price(T.cost)); b.title = T.n + ": " + T.say + " (" + (i + 1) + ")"; b.setAttribute("aria-label", T.n + ", " + T.cost + " coins. " + T.say); b.addEventListener("pointerdown", (e) => { if (e.button > 0) return; try { b.releasePointerCapture(e.pointerId); } catch (x) { /* ok */ } drag = k; }); shop.append(b); buys[k] = b; });
    function price(n) { const s = el("span", "cvcost"); s.append(icon("coin"), el("i", null, String(n))); return s; }
    const ask = btn("pbtn go cvask", null, () => G.open()), go = btn("pbtn go cvgo", null, () => start()), quick = btn("pbtn ghost cvfast", null, () => { sp = (sp % 3) + 1; U.store.set("covespeed", String(sp)); U.sfx("tap"); paint(); }), auton = btn("pbtn ghost cvfast", null, () => { auto = !auto; autoT = 0; U.store.set("coveauto", auto ? "1" : ""); U.sfx("tap"); paint(); }), pair = el("div", "cvpair"), pows = el("div", "cvpows"), pow = {};
    ask.append(icon("ask"), el("span"), el("kbd", null, "E")); go.append(icon("go"), el("span")); quick.append(icon("fast"), el("span")); auton.append(icon("auto"), el("span", null, "Auto")); auton.title = "The next wave comes in by itself when one is ready"; pair.append(quick, auton);
    Object.entries(POWERS).forEach(([k, P]) => { const b = btn("cvpow", null, () => power(k)); b.fill = el("i", "cvpf"); b.append(b.fill, icon(k === "g" ? "wind" : "pins"), el("span", null, P.n)); b.title = P.say + ". Popping balloons fills it."; pow[k] = b; pows.append(b); }); acts.append(pows, go, ask, pair);
    function sound() { snd.hidden = !!(ST.room && ST.room.snd === false); const on = U.store.get("mute") !== "1"; snd.textContent = ""; snd.append(icon(on ? "sound" : "mute")); snd.setAttribute("aria-label", on ? "Sound is on. Tap to mute." : "Sound is off. Tap to turn it on."); snd.setAttribute("aria-pressed", String(on)); }
    function showSign(a, b, secs = 3.2, pic = null) { sign.textContent = ""; if (pic) sign.append(pic); sign.append(el("b", null, a), el("span", null, b)); sign.hidden = false; sign.classList.remove("in"); void sign.offsetWidth; sign.classList.add("in"); banner = secs; }

    /* ---------- what a student does ---------- */
    const can = () => !G.over && !G.paused() && !G.asking && !big;
    /** A defense in hand. */
    function take(k) { if (!can()) return; const c = S.TOWERS[k].cost; if (have() < c) { need(c); return; } sel = -1; hand = hand === k ? "" : k; ghost = null; U.sfx("tap"); paint(); }
    /** Not enough coins yet: say what brings more, and let them choose. */
    function need(c) { U.sfx("tap"); say(coins(c - have()) + " more for that. Pop more balloons, or answer for " + R.pay(S0()) + "."); bump(co); }
    /** The nearest spot a tower fits, close to where they point. */
    function near(x, y) { const X = MAP.snap(x), Y = MAP.snap(y), m1 = R.coveOf(S0()); let best = null, bd = 1e9; for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) { const a = X + dx * 10, b = Y + dy * 10, d = (a - x) * (a - x) + (b - y) * (b - y); if (d < bd && MAP.canStand(m1, a, b, S0().tw)) { bd = d; best = [a, b]; } } return best ? { x: best[0], y: best[1], ok: true } : { x: X, y: Y, ok: false }; }
    function put(x, y) {
        const p = near(x, y); if (!p.ok) { say("Defenses stand on land, with a little room around them."); return; }
        cash(); const r = G.happen(["b", hand, p.x, p.y]); if (!r) return; if (have() < S.TOWERS[hand].cost || S0().tw.filter(Boolean).length >= R.TOWERS_MAX) hand = ""; ghost = null; U.sfx("place"); if (vs()) G.saveSoon(); paint();
    }
    /** One step up path w ("a" or "b"). */
    function upgrade(i, w) { const t = S0().tw[i], n = t && R.nextOf(t, w); if (!n || !can()) return; if (have() < n[2]) { need(n[2]); return; } cash(); if (!G.happen(["u", i, w])) return; const top = Math.max(t[3], t[4]) === S.TOP; U.sfx(top ? "win" : "streak"); if (top) { U.confetti(70, 0.4, 0.4); showSign(n[0] + "!", n[1], 2.6); } if (vs()) G.saveSoon(); paint(); }
    function pickUp(i) { const r = G.happen(["x", i]); if (!r) return; sel = -1; U.sfx("tap"); say("Picked up. " + coins(r.back) + " back."); paint(); }
    function aimAt(i) { const t = S0().tw[i]; if (!t || !G.happen(["g", i, (t[5] + 1) % 4])) return; U.sfx("tap"); if (vs()) G.saveSoon(); paint(); }
    /* The two powers fill as balloons pop, and are kept with the game. */
    const full = (k) => (+(G.extra.pw || {})[k] || 0) >= POWERS[k].need;
    function power(k) { if (!can() || !sim || !full(k)) { if (can()) say(full(k) ? "Use it during a wave." : POWERS[k].n + ": " + POWERS[k].say.toLowerCase() + ". Popping fills it."); return; } G.extra.pw[k] = 0; G.keep(); sim.power(k, 4 + Math.floor(S0().wv / 2)); U.sfx(k === "g" ? "cvwind" : "cvburst"); paint(); }
    function start() { const s = S0(); autoT = 0; if (!can() || s.on) return; if (!s.gt || s.dm) { G.open(); return; } if (!G.happen(["s"])) return; begin(); U.sfx("start"); }
    function begin() { const s = S0(); sim = S.makeSim(R.coveOf(s), S.waveOf(s.wv + 1, !!s.ng), s.tw, !!s.ng); if (boost) sim.boost = boost; boost = 0; incoming.forEach((x) => sim.send(x.v, x.k, x.by)); incoming = []; F.clear(); acc = 0; ghost = null; greet(s.wv + 1); paint(); }
    /** The first time a new kind of balloon comes: a card that says what it does. */
    function greet(n) { const k = [...new Set(S.waveOf(n, !!s0ng()).map((c) => c.k))].find((x) => S.KIND[x].n && !(G.extra.met || []).includes(x)); if (!k) return; G.extra.met = (G.extra.met || []).concat([k]); G.keep(); showSign("New: " + S.KIND[k].n, S.KIND[k].say, 4.2, art ? D.chip(k, 9, 74, art, false) : null); }
    const s0ng = () => S0().ng;
    /** The wave is over: held, or the lamp went out. */
    function finished() {
        const lost = sim.lost; cash(); const r = G.happen(["w", lost]); sim = null; if (!r) return; autoT = 0;
        if (r.out) { U.sfx("miss"); showSign("The lamp went out", "A right answer lights it. The same wave comes again.", 5); G.saveSoon(); }
        else if (r.level) { U.sfx("win"); U.confetti(150, 0.5, 0.3); showSign("Wave " + S0().wv + " cleared!", "+" + R.LEVEL_PTS + " points, and your lamp is bright again.", 4.5); G.saveSoon(); }
        else { U.sfx("crack"); say("Wave " + S0().wv + " held! +" + (R.HELD + (lost ? 0 : R.CLEAN)) + " points" + (lost ? "" : ", not one got by"), "good"); if (S0().wv % 2 === 0 || vs()) G.saveSoon(); }
        bump(pts); paint();
    }

    /* ---------- the Big Question ---------- */
    const rows = () => (board ? board.kd.filter((r) => r[0] !== m().no && (U.race || (m().rv || []).includes(r[0]))) : []), nextBig = () => Math.max(S0().bq, +G.extra.nb || 0);
    /** Twice a second: is it time? Everyone's page asks the same clock. */
    function beat() {
        if (dead || G.over || G.paused()) return; const left = G.leftMs(), s = S0(); if (left == null || !s.bg) return; const j = nextBig();
        if (!big) { if (j >= s.bg) return; const at = R.bigAt(s, j) * 1000; if (left > at) return; if (left < at - 12000) { G.extra.nb = j + 1; G.keep(); return; } big = { j, step: "warn", end: at - (WARN_S + R.BIG_S) * 1000, at }; G.close(); hand = ""; ghost = null; U.sfx("start"); }
        if (big.step === "warn") { box.dataset.k = box.dataset.k || ""; const n = Math.ceil((left - big.at) / 1000 + WARN_S); if (n > 0) { boxOf("Big Question", vs() ? "Both coves stop. Same question, side by side." : "Every cove stops. Everyone gets the same question.", el("p", "cvcount", String(n))); return; } askBig(); return; }
        if (big.step === "ask") { const n = Math.max(0, Math.ceil((left - big.end) / 1000)); set(big.chip, "Big Question · " + n + " s"); if (left <= big.end) { G.close(); done(null); } return; }
        if (big.step === "wait") { const l = rows(), all = l.length && l.every((r) => { const b = R.readBig(r[5]); return b && b.j >= big.j; }); if (all || left < big.end - WAIT_S * 1000) judge(); return; }
        if (big.step === "pick" && Date.now() > big.until) choose("f");
    }
    function askBig() { const i = R.bigIx(S0(), big.j), q = G.qs[i]; G.extra.nb = big.j + 1; G.keep(); box.hidden = true; if (!q) { big = null; return; } big.step = "ask"; big.chip = el("span", "pchip cvchip", "Big Question"); const b = big; G.openBig({ k: big.j, q, chip: big.chip, send(text, ms) { if (big !== b) return; const r = G.happen(["q", b.j, text, Math.round(ms / 100)]); if (U.answered && r) U.answered(i, r.ok); done(r); } }); }
    /** Their answer is in (or time ran out: r is null). */
    function done(r) {
        big.mine = r; const q = G.qs[R.bigIx(S0(), big.j)]; big.ans = q ? String(q.a) : ""; if (r && r.ok) { bump(co); bump(pts); U.sfx("right"); } else U.sfx("miss"); if (r) { if (vs()) G.save(); else G.saveSoon(); }
        if (vs()) { big.step = "wait"; const l = rows(); boxOf(r && r.ok ? "Right! +" + coins(R.BIG_CO) : r ? "Not this time" : "Time", r && r.ok ? "You took " + (r.ds / 10).toFixed(1) + " seconds. Waiting for " + (l.length === 1 ? l[0][1] : "everyone else") + "…" : "Waiting for " + (l.length === 1 ? l[0][1] : "everyone else") + "…", ...answer(r)); beat(); return; }
        big.step = "show"; if (r && r.ok) fast(); boxOf(r && r.ok ? "Right! +" + coins(R.BIG_CO) : r ? "Not this time" : "Time", r && r.ok ? "And your defenses work twice as fast for " + BOOST_S + " seconds." : "Read the answer, then go on. It costs nothing.", ...answer(r), btn("pbtn go", "Back to the cove", over));
    }
    const answer = (r) => (r && r.ok ? [] : [(() => { const a = el("p", "wkans"); a.append(el("small", null, "The answer"), U.mathEl("b", null, big.ans)); return a; })()]);
    /** Both are in: the quickest right answer picks an extra. A tie counts for both. */
    function judge() {
        const l = rows(), them = l.map((r) => ({ nm: r[1], b: R.readBig(r[5]) })).filter((x) => x.b && x.b.j === big.j && x.b.ok).sort((a, b) => a.b.ds - b.b.ds)[0], me = big.mine && big.mine.ok ? big.mine : null;
        if (me && (!them || me.ds <= them.b.ds)) { big.step = "pick"; big.until = Date.now() + PICK_S * 1000; const x = R.sentFor(l.length ? Math.max(...l.map((r) => +r[4] || 0)) : S0().wv), a = btn("cvpick", null, () => choose("s")), b = btn("cvpick", null, () => choose("f")); a.append(icon("wave"), el("b", null, "Send a " + x.v), el("span", null, "It floats into " + (l.length === 1 ? l[0][1] + "'s" : "every other") + " cove")); b.append(icon("bolt"), el("b", null, "Double speed"), el("span", null, "Your defenses, for " + BOOST_S + " seconds")); const row = el("div", "cvpicks"); row.append(a, b); U.sfx("win"); boxOf("You got it first!", them ? them.nm + " took " + (them.b.ds / 10).toFixed(1) + " seconds, you took " + (me.ds / 10).toFixed(1) + ". Pick one:" : "Pick one:", row); try { a.focus({ preventScroll: true }); } catch (e) { /* ok */ } return; }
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
        const r = rows().sort((a, b) => b[3] - a[3])[0]; if (!r) return; const key = r[0] + "|" + r[4] + "|" + r[7]; if (rv && rv.key === key) { rv.row = r; return; } const c = R.readCove(r[7]), m2 = c.m;
        if (rv && rv.row[0] === r[0] && rv.row[4] === r[4] && rv.m === m2) { rv.c.lt = c.lt; rv.c.tw.length = 0; rv.c.tw.push(...c.tw); rv.key = key; rv.row = r; return; } rv = { row: r, key, c, m: m2, sim: null, rest: 1.5 }; F2.clear();
    }
    /** A number the other side sent me: once each. */
    function sent() { rows().forEach((r) => { const b = R.readBig(r[5]), k = r[0] + ":" + (b ? b.j : ""); if (!b || b.what !== "s" || (G.extra.got || []).includes(k)) return; G.extra.got = (G.extra.got || []).concat([k]); G.keep(); const x = R.sentFor(S0().wv); x.by = r[1]; if (sim) sim.send(x.v, x.k, x.by); else incoming.push(x); U.sfx("boing"); showSign(r[1] + " sent you a " + x.v + "!", "It comes in at the end of " + (sim ? "this" : "the next") + " wave.", 4); }); }

    /* ---------- the words and buttons ---------- */
    function paint() {
        if (dead) return; const s = S0(); const H = have(); set(coN, String(H)); { const n = "Coins: " + H; if (co.getAttribute("aria-label") !== n) co.setAttribute("aria-label", n); }
        set(wt, R.coveName(s.mp) + " · Wave " + (s.wv + 1)); const L = clamp(s.lt - (sim ? sim.lost : 0), 0, R.LIGHT), lit = s.dm ? 0 : L; lf.style.width = (100 * lit) / R.LIGHT + "%"; set(ln, String(lit)); lm.classList.toggle("low", lit <= 6); { const x = "Lamp: " + lit + " of " + R.LIGHT; if (lm.getAttribute("aria-label") !== x) { lm.setAttribute("aria-label", x); lm.title = x; } }
        const team = m().tm && board && board.teams ? board.teams.find((x) => x.t === m().tm.t) : null, place = team && team.sc > 0 ? 1 + board.teams.filter((x) => x.sc > team.sc).length : 0, key = s.sc + "|" + rank + "|" + (board ? board.np : 0) + "|" + place;
        if (pts.dataset.k !== key) { pts.dataset.k = key; pts.textContent = ""; pts.append(icon("star"), el("b", null, String(s.sc))); if (m().tm) pts.append(el("small", null, m().tm.ic + " " + m().tm.nm + (place ? ", " + U.ordinal(place) : ""))); else if (!vs() && rank && board.np > 1 && s.sc > 0) pts.append(el("small", null, U.ordinal(rank) + " of " + board.np)); }
        side.classList.toggle("notime", !(ST.room && ST.room.ends)); set(tmb, G.clockText()); const l = G.leftMs(); tm.classList.toggle("hot", l != null && l < 30000);
        const d = vs(); if (two.hidden === d) { two.hidden = !d; root.classList.toggle("duel", d); size(); } if (d) { set(tagA, "You · " + s.sc); set(tagB, rv ? rv.row[1] + " · " + rv.row[3] + (root.classList.contains("slim") ? "" : " · Wave " + ((+rv.row[4] || 0) + 1)) : "Waiting for your classmate"); } tagA.hidden = !d;
        drawTray(); drawHint();
    }
    function drawHint() {
        const s = S0(), n = s.wv + 1, T = s.tw.filter(Boolean), list = told.n === n ? told.l : ((told = { n, l: S.waveOf(n, !!s.ng) }), told.l), neg = list.some((c) => c.v < 0), pos = list.some((c) => c.v > 0), has = (k) => T.some((q) => q[0] === k), any = T.some((q) => !["m", "p", "h"].includes(q[0])); let x = "";
        if (G.over || big || G.paused()) x = ""; else if (hand) x = S.TOWERS[hand].n + ": " + S.TOWERS[hand].say.replace(/^./, (c) => c.toLowerCase()) + (root.classList.contains("slim") ? "." : ". Pick a spot by the water."); else if (!T.length) x = "Pick a defense, then a spot by the water."; else if (sim) x = ""; else if (s.dm) x = "Answer a question to light the lamp again."; else if (neg && !has("p") && !any) x = "Red balloons are coming. They are below zero, so a Plus Cannon pops them."; else if (pos && !has("m") && !any) x = "Green balloons are coming. They are above zero, so a Minus Cannon pops them."; else if (n > 1 && n < 5 && T.length && !T.some((q) => q[3] + q[4])) x = "Tap a defense to upgrade it. Each has two paths."; else if (!s.gt && n < 5) x = "One right answer opens the next two waves.";
        if (hint.textContent !== x) hint.textContent = x; hint.hidden = !x;
    }
    function drawTray() {
        const s = S0(), t = sel >= 0 ? s.tw[sel] : null; if (sel >= 0 && !t) sel = -1; const H = have(), pw = G.extra.pw || {}, key = JSON.stringify([H, s.gt, s.on, s.wv, sel, t, hand, sp, auto, s.dm, G.over, !!big, G.paused(), !!art, s.st, pw.g, pw.n]); if (key === trayKey) return; trayKey = key;
        Object.entries(buys).forEach(([k, b]) => { b.classList.toggle("on", hand === k); b.classList.toggle("short", H < S.TOWERS[k].cost); b.setAttribute("aria-pressed", String(hand === k)); if (art && !b.pic.firstChild) b.pic.append(D.icon(k, 0, 0, 72, art)); });
        shop.hidden = !!t; info.hidden = !t; if (t) panel(t); next.hidden = !!t; if (!t) coming();
        const ready = s.gt && !s.dm, primary = !ready && !s.on; go.hidden = s.on || !ready; quick.classList.toggle("on", sp > 1); ask.classList.toggle("ghosty", !primary); set(go.children[1], "Start wave " + (s.wv + 1) + (s.gt > 1 ? " · " + s.gt + " ready" : "")); set(ask.children[1], primary ? (s.dm ? "Answer to light the lamp" : "Answer to open 2 waves") : "Answer for " + R.pay(s) + " coins"); set(quick.children[1], sp + "× speed"); auton.setAttribute("aria-pressed", String(auto)); auton.classList.toggle("on", auto);
        Object.entries(pow).forEach(([k, b]) => { const f = clamp((+pw[k] || 0) / POWERS[k].need, 0, 1); b.fill.style.width = 100 * f + "%"; b.classList.toggle("full", f >= 1); b.setAttribute("aria-label", POWERS[k].n + ", " + POWERS[k].say.toLowerCase() + (f >= 1 ? ", ready" : ", " + Math.floor(100 * f) + "% full")); });
    }
    /** What the next wave brings, so a defense can be picked for it: each kind, its biggest number, and how many. */
    function coming() {
        const s = S0(), n = s.wv + 1; if (next.dataset.k === n + "|" + s.on + !!art) return; next.dataset.k = n + "|" + s.on + !!art; next.textContent = ""; const l = S.waveOf(s.on ? n + 1 : n, !!s.ng), count = new Map(); l.forEach((c) => { const k = c.k + (c.v < 0 ? "-" : "+"), o = count.get(k) || { k: c.k, v: c.v, n: 0 }; o.n++; if (Math.abs(c.v) > Math.abs(o.v)) o.v = c.v; count.set(k, o); });
        next.append(el("b", "cvh", (s.on ? "After this, wave " + (n + 1) : "Wave " + n) + " brings")); const row = el("div", "cvnums"); [...count.values()].slice(0, 8).forEach((o) => { const x = el("span", "cvchipb"); if (art) x.append(D.chip(o.k, o.v, 44, art)); x.append(el("small", null, "×" + o.n)); x.title = (S.KIND[o.k].n || "Balloons") + " up to " + S.numText(o.v); x.setAttribute("aria-label", o.n + " " + (S.KIND[o.k].n || "balloon") + ", up to " + S.numText(o.v)); x.setAttribute("role", "img"); row.append(x); }); next.append(row);
    }
    /** The defense they tapped: its two paths, who it goes for, and picking it up. */
    function panel(t) {
        const T = S.TOWERS[t[0]], i = sel, H = have(); info.textContent = ""; info.style.setProperty("--c", T.c); const h = el("div", "cvih"), pic = el("span", "cvpic"); if (art) pic.append(D.icon(t[0], t[3], t[4], 84, art)); const tx = el("div"), top = t[3] >= t[4] ? T.a[t[3] - 1] : T.b[t[4] - 1]; tx.append(el("b", null, top && Math.max(t[3], t[4]) > 2 ? top[0] : T.n), el("span", null, T.say)); const x = btn("cvx", null, () => { sel = -1; paint(); }); x.append(icon("x")); x.setAttribute("aria-label", "Back to the defenses"); h.append(pic, tx, x); info.append(h); const ups = el("div", "cvups");
        ["a", "b"].forEach((w) => {
            const at = w === "a" ? t[3] : t[4], n = R.nextOf(t, w), row = el("div", "cvpath " + w), dots = el("span", "cvdots"); for (let j = 0; j < S.TOP; j++) dots.append(el("i", j < at ? "on" : "")); dots.setAttribute("aria-label", at + " of " + S.TOP); dots.setAttribute("role", "img"); row.append(dots);
            if (n) { const b = btn("cvup" + (H < n[2] ? " short" : ""), null, () => upgrade(i, w)), y = el("span"); y.append(el("b", null, n[0]), el("small", null, n[1])); b.append(y, price(n[2])); row.append(b); } else { const p = el("p", "cvtop"); p.append(icon(at === S.TOP ? "star" : "lock"), el("span", null, at === S.TOP ? T[w][3][0] + ", at the top" : "Stops here: the other path is the main one")); row.append(p); } ups.append(row);
        }); info.append(ups);
        const foot = el("div", "cvfoot"); if (T.aim) { const a = btn("cvback", null, () => aimAt(i)); a.append(icon("aim"), el("span", null, S.AIMS[t[5]] + (t[5] === 3 ? "" : " one") + " first")); a.title = "Who it goes for. Tap to change."; set(a.children[1], "Aims at: " + S.AIMS[t[5]].toLowerCase()); foot.append(a); }
        const p = btn("cvback", null, () => pickUp(i)); p.append(icon("back"), el("span", null, S0().on ? "Pick up after the wave" : "Pick up, +" + R.spent(t))); p.disabled = !!S0().on; foot.append(p); info.append(foot);
    }

    /* ---------- which cove: once, before anything is built ---------- */
    function pickCove() {
        const s = S0(); if (s.wv || s.on || s.tw.some(Boolean) || G.extra.mp || G.over || big) return; const row = el("div", "cvmaps");
        MAP.MAPS.forEach((M, i) => { const b = btn("cvmap", null, () => { if (i !== s.mp) G.happen(["m", i]); G.extra.mp = 1; G.keep(); U.sfx("start"); box.hidden = true; D.loadMap(i, U.site || "").catch(() => {}); if (vs()) G.saveSoon(); paint(); try { cv.focus({ preventScroll: true }); } catch (e) { /* ok */ } }), p = el("i", "cvthumb"); p.style.backgroundImage = 'url("' + (U.site || "") + 'art/cove/maps.webp?v=1")'; p.style.backgroundPosition = "0 " + 25 * i + "%"; b.append(p, el("b", null, M.n), el("span", null, M.say), el("small", null, ["", "Easy", "Medium", "Hard"][M.hard])); row.append(b); });
        boxOf("Pick your cove", "It's yours for the whole game, and so is everything you build.", row); box.firstChild.classList.add("wide");
    }

    /* ---------- mouse, touch and keys ---------- */
    const inside = (e) => { const r = cv.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
    const aim = (e) => { if (!hand) return; const [x, y] = F.toCove(e.clientX, e.clientY); ghost = Object.assign({ t: hand }, near(x, y)); };
    const onMove = (e) => { if (drag && !hand && can() && have() >= S.TOWERS[drag].cost && inside(e)) { hand = drag; sel = -1; paint(); } if (hand && (inside(e) || drag)) aim(e); }, onUp = (e) => { const was = drag; drag = false; if (was && hand && inside(e) && can()) { tapAt = Date.now(); const [x, y] = F.toCove(e.clientX, e.clientY); put(x, y); } };
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp); window.addEventListener("pointercancel", () => { drag = false; });
    cv.addEventListener("pointerdown", (e) => { if (!can() || e.button > 0) return; aim(e); cv.focus({ preventScroll: true }); });
    cv.addEventListener("click", (e) => {
        if (!can() || Date.now() - tapAt < 350) return; const [x, y] = F.toCove(e.clientX, e.clientY); if (hand) { put(x, y); return; }
        let best = -1, bd = 36 * 36; S0().tw.forEach((q, i) => { if (!q) return; const d = (q[1] - x) * (q[1] - x) + (q[2] - 14 - y) * (q[2] - 14 - y); if (d < bd) { bd = d; best = i; } }); sel = best === sel ? -1 : best; if (best >= 0) U.sfx("tap"); paint();
    });
    const typing = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); };
    const onKey = (e) => {
        if (dead || !root.isConnected || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (k === "escape") { if (G.big || big) { e.preventDefault(); return; } if (G.asking) { G.close(); e.preventDefault(); } else if (hand || sel >= 0) { hand = ""; ghost = null; sel = -1; paint(); e.preventDefault(); } return; }
        if (typing() || G.asking || big || G.over || e.repeat) return; const kinds = Object.keys(buys), i = "12345678".indexOf(k); if (i >= 0 && kinds[i]) { sel = -1; take(kinds[i]); e.preventDefault(); } else if (k === "e") { G.open(); e.preventDefault(); } else if (k === " " && !(document.activeElement && document.activeElement.tagName === "BUTTON")) { start(); e.preventDefault(); } else if ((k === "u" || k === "i") && sel >= 0) { upgrade(sel, k === "u" ? "a" : "b"); e.preventDefault(); } else if (k === "q" || k === "w") { power(k === "q" ? "g" : "n"); e.preventDefault(); }
    }; document.addEventListener("keydown", onKey); const quiet = (e) => e.preventDefault(); root.addEventListener("contextmenu", quiet);
    function size() { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; const flat = w >= 600 && h < 540; root.classList.toggle("slim", w < 700 && !flat); root.classList.toggle("tall", w >= 700 && h > w * 1.1); root.classList.toggle("flat", flat); root.classList.toggle("short", h < 690); document.body.style.setProperty("--wkt", Math.round(root.getBoundingClientRect().top) + "px"); F.size(); if (!two.hidden) F2.size(); }
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(size) : null; if (ro) { ro.observe(root); ro.observe(one); }

    /* ---------- every frame ---------- */
    let paintAt = 0;
    /** The wave's sounds, a few at a time, and what popping fills. */
    function heardFx(l, ts) {
        const has = (k, f) => l.find((x) => x.k === k && (!f || f(x))), pops = l.filter((x) => x.k === "pop").length; if (pops) { const pw = (G.extra.pw = G.extra.pw || {}); Object.keys(POWERS).forEach((k) => { const was = full(k); pw[k] = Math.min(POWERS[k].need, (+pw[k] || 0) + pops); if (!was && full(k)) { bump(pow[k]); U.sfx("bonus"); } }); }
        if (has("pop", (x) => x.kind === "grand")) U.sfx("cvbig"); else if (pops && ts - popAt > 45) { popAt = ts; const x = has("pop"); U.sfx("cvpop", (1.35 - 0.12 * x.z) * (0.92 + Math.random() * 0.2)); } if (has("leak")) { U.sfx("land"); bump(lm); } if (has("rip")) U.sfx("cvrip", 0.9 + Math.random() * 0.3);
        if (ts - shotAt > 90) { const k = has("boom") ? "cvboom" : has("burst") ? "cvburst" : has("zap") ? "cvzap" : has("ring") ? "cvbell" : has("gust") ? "cvice" : has("fire", (x) => x.t === "m" || x.t === "p") ? "cvshot" : ""; if (k) { shotAt = ts; U.sfx(k, 0.92 + Math.random() * 0.16); } }
    }
    function frame(ts) {
        raf = 0; if (dead) return; raf = requestAnimationFrame(frame); if (!root.isConnected || document.hidden) { last = 0; return; } if (last && ts - last < 15) return; const dt = last ? Math.min(0.08, (ts - last) / 1000) : 0; last = ts; if (G.asking) return;   // the whole screen is the question
        const stop = G.paused() || G.over || !!big, s = S0(); if (s.on && !sim && !stop) begin();   // a reload in the middle of a wave: it starts over
        if (!stop) { if (banner > 0) { banner -= dt; if (banner <= 0) sign.hidden = true; } if (sim) { acc = Math.min(acc + dt * sp, 0.2); while (acc >= S.DT && sim) { acc -= S.DT; sim.step(); if (sim.fx.length) { heardFx(sim.fx, ts); F.news(sim.fx, true); sim.fx = []; } if (sim.lost >= s.lt || sim.done()) finished(); } } else if (auto && !s.on && s.gt && !s.dm && s.tw.some(Boolean) && !hand && sel < 0) { autoT += dt; if (autoT > AUTO_S) start(); } if (rv && !two.hidden) { if (rv.sim) { rv.acc = Math.min((rv.acc || 0) + dt, 0.2); while (rv.acc >= S.DT) { rv.acc -= S.DT; rv.sim.step(); } if (rv.sim.fx.length) { F2.news(rv.sim.fx, false); rv.sim.fx = []; } if (rv.sim.done()) { rv.sim = null; rv.rest = 3; } } else if (rv.c.tw.length && (rv.rest -= dt) <= 0) rv.sim = S.makeSim(rv.m, S.waveOf((+rv.row[4] || 0) + 1, !!s.ng), rv.c.tw, !!s.ng); } }
        F.draw({ m: R.coveOf(s), tw: s.tw, sim, dt: stop ? 0 : dt, lamp: s.dm ? 0 : clamp(s.lt - (sim ? sim.lost : 0), 0, R.LIGHT) / R.LIGHT, sel, ghost: hand ? ghost : null });
        if (!two.hidden) F2.draw({ m: rv ? rv.m : R.coveOf(s), tw: rv ? rv.c.tw : [], sim: rv && rv.sim, dt: stop ? 0 : dt, lamp: rv ? rv.c.lt / R.LIGHT : 1, sel: -1, ghost: null });
        if (ts - paintAt > 220) { paintAt = ts; paint(); }
    }
    sound(); paint();
    D.loadArt(U.site || "").then((a) => { if (dead) return; art = a; F.art(a); F2.art(a); D.loadMap(R.coveOf(S0()), a.base).catch(() => {}); G.ready(); size(); paint(); pickCove(); raf = requestAnimationFrame(frame); try { cv.focus({ preventScroll: true }); } catch (e) { /* ok */ } }, () => G.shade("The cove didn't load.", "Check the Wi-Fi, then reload. Your game is saved.", btn("pbtn go", "Reload", () => location.reload())));
    const api = {
        el: root, view: (v) => G.view(v), state: () => ({ S: S0(), sim, big, rv, board, sel, hand, asking: G.asking }), debug: { G, F, begin, put: (k, x, y) => { hand = k; put(x, y); }, up: upgrade, power, paint },
        stop() { if (dead) return; dead = true; if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); document.removeEventListener("keydown", onKey); window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); G.stop(); root.remove(); },
    };
    return api;
}
