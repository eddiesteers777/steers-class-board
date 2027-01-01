/* ==========================================
   Anchor Board — one Arcade game in a page of its own (solo.html, Dec 23 2026), shown over the Student hub by js/hubSolo.js.
   It stands in for the two things a class game has and a student alone doesn't: the join page (js/play.js) and the teacher's
   Remote (js/arenaLive.js). The game itself (js/soloGames.js) is the one from class and can't tell the difference.

   Nothing here saves or fetches: it tells the hub's page, and the Arcade's one save carries it.
   From the hub:  { t: "begin", g, home: "my games" when it was opened from game work, hand: answers in a round (10; 5 for game work), need: right answers left to finish it (0: none; that one is handed in at once), key, nm, lk, now, old, cl, sets, race: { at: ms until the start, sd: the race's own number, the same for everyone in it, nms: who is in it } | null }, { t: "rivals", list: [{ nm, v, h, l, lk, b, out (they left), fin (my score, when the room already has one) }] },
                  for a game that only borrows the questions (Kart Country, js/kartAsk.js): { t: "ask", item } show the next one now, { t: "hand" } hand in the answers so far
   To the hub:    { t: "ready" }, { t: "round", r } ten answers (five for game work) (js/climbCore.js climbRound's shape, with bt: the best score), { t: "tick", q } the answers since the last round, after each one (for the game work bar), { t: "live", v, h, l } somewhere new,
                  { t: "done", v, q } a race is over (q: 1 or 0 for each answer; a game of turns adds b: all my moves, fo: their score, early: 1), { t: "leave", v, q }, { t: "none", why: "" (this class has no questions) | "net" (they didn't load) }, { t: "set" } ready to play, { t: "asked", ok: true | false | null (left alone) }
========================================== */
import { SOLO, isSolo } from "./soloGames.js?v=53";
import { makeQs } from "./soloQs.js?v=8";
import * as V from "./vaultCore.js?v=80";
import * as Buddy from "./buddy.js?v=2";
import * as RA from "./readAloud.js?v=5";
import { el, btn, mathEl, makeSfx, answerBox, confetti, toast, ordinal, fitQ } from "./playKit.js?v=4";
import { createStudentPad } from "./studentPad.js?v=10";

const main = document.getElementById("main"), HUB = window.parent !== window ? window.parent : null, say = (m) => { if (HUB) HUB.postMessage(m, self.origin === "null" ? "*" : self.origin); };
const day = () => new Date().toISOString().slice(0, 10), REST_MS = 6 * 3600e3;
let G = null;   // the game on this page

const card = (title, sub, ...more) => { const c = el("section", "pcard"); c.setAttribute("role", "status"); c.append(el("h1", null, title), el("p", "plead", sub), ...more); main.replaceChildren(c); };

const backTo = (def, o) => "Back to " + (o.home || (def.fair ? "the fair" : "the Arcade"));   // where a game was opened from
async function begin(o) {
    if (G || !isSolo(o.g)) return; const def = SOLO[o.g], me = G = { o, def, game: null, log: [], all: [], sent: 0, start: 0 }, race = o.race || null; let pre = "anchorboard-solo-" + o.key + ":" + o.g + ":" + (race ? "race:" : "");
    if (race) me.start = Date.now() + Math.max(0, +race.at || 0);
    const store = { get: (k) => { try { return localStorage.getItem(k === "mute" ? "anchorboard-play-mute" : pre + k) || ""; } catch (e) { return ""; } }, set: (k, v) => { try { localStorage.setItem(k === "mute" ? "anchorboard-play-mute" : pre + k, v); } catch (e) { /* private window */ } } };   // sound on or off is the one from class
    main.replaceChildren(Object.assign(el("section", "pcard"), { innerHTML: "" })); main.firstChild.append(el("p", "plead", "Getting your questions…"));
    let parts; try { parts = await Promise.all([def.load(), o.sets || def.built ? null : import("./gameBank.js?v=2").then((m) => m.bankFor(o.now, o.old))]); } catch (e) { G = null; say({ t: "none", why: "net" }); card("The game didn't load", "Check the Wi-Fi and try again.", btn("pbtn go", "Try again", () => begin(o)), btn("pbtn ghost", backTo(def, o), () => say({ t: "leave", v: 0, q: [] }))); return; }
    if (G !== me) return; const [{ R, mount }, bank] = parts;
    /* Some games can be played more than one way alone: pick first. Each way keeps its own place on this Chromebook. */
    let way = null; const ways = !race && !o.sets && def.ways ? def.ways(R, o) : null; if (ways) { way = await pickWay(me, ways); if (G !== me || !way) return; if (way.k !== "free") pre += way.k + ":"; } const built = way && way.ks ? way : def.built ? def.built(R, o) : null;
    /* The visit: its questions and where the climb began. Alone, one from the last few hours goes on where it stopped. */
    let vis = null; if (!race && !o.sets) try { vis = JSON.parse(store.get("visit") || "null"); } catch (e) { vis = null; }
    const seed = Math.floor(Math.random() * 2147483646) + 1, Q = built ? { qs: built.ks.map((k, i) => ({ q: R.KINDS[k].n, a: "", c: built.std[i], ch: null, f: "" })), next: () => null, mark: () => null } : def.built ? null : makeQs({ now: o.now, old: o.old, cl: o.cl, sets: o.sets, bank, seed });   /* def.built: the game makes its own problems, so the problem templates aren't even loaded */
    if (!Q || (def.built && !built)) { say({ t: "none", why: "" }); G = null; card("No questions for this class yet", "Your teacher hasn't marked a standard this game can use.", btn("pbtn go", backTo(def, o), () => say({ t: "leave", v: 0, q: [] }))); return; }
    const form = (q) => (q.f != null && q.f !== "" ? q.f : q.ch ? "mc" : V.answerKind(q.a) || "");
    if (!(vis && Date.now() - vis.at < REST_MS && vis.stds === String([o.now, o.old]) && vis.n === Q.qs.length)) vis = { id: "v" + seed, at: Date.now(), stds: String([o.now, o.old]), n: Q.qs.length };
    const X = race && def.big ? makeQs({ now: o.now, old: o.old, cl: Object.fromEntries([...(o.now || []), ...(o.old || [])].map((s) => [s, { lv: 2 }])), sets: o.sets, bank, seed: race.sd || 1, n: def.big }) : null, more = X ? X.qs.slice(0, def.big) : [];   // Big Questions: made from the race's own number, on level, so everyone in it gets the same ones
    const sd = race && race.sd ? race.sd : parseInt(vis.id.slice(1), 10), wk = def.fresh ? def.fresh(R, Q.qs.length, sd, !!race, way, o) : R.fresh(Q.qs.length, sd); if (!race && !built && def.carry) def.carry(R, store, wk, vis.id); const ST = { code: vis.id, me: { status: "play" }, uid: "me", room: { snd: true, work: false, ends: race ? me.start + def.secs * 1000 : 0, paused: race && me.start > Date.now() ? me.start : 0 } };
    store.set("visit", JSON.stringify(Object.assign(vis, { at: Date.now() })));
    const m = { no: 0, nm: o.nm, lk: o.lk, game: o.g, status: "play", rz: 0, wk, qs: Q.qs.concat(more).map((q, i) => R.hide(q, i, form(q))) };
    let hear = null, rivals = []; const S = () => me.game.state().S, row = (p) => def.row(p), now = () => def.now(S()); me.now = now;
    const news = () => { if (!hear || !me.game) return; const x = now(), kd = [row({ no: 0, nm: o.nm, lk: o.lk, v: x.v, h: x.h, l: x.l, b: x.b, en: S().en })].concat(rivals.map((r, i) => row({ no: i + 1, nm: r.nm, lk: r.lk || Buddy.seedLook(r.nm), v: +r.v || 0, h: +r.h || 0, l: +r.l || 0, b: r.b || "", en: 0, out: r.out, fin: r.fin }))).sort((a, b) => b[3] - a[3]); hear({ status: "play", kd, np: kd.length, tot: 0, lit: 0, feed: [] }); };
    const take = () => { if (!me.log.length) return null; let st = 0, c = 0; me.log.forEach((x) => { c = x[2] ? c + 1 : 0; st = Math.max(st, c); }); const r = me.log.filter((x) => x[2]).length; const x = { g: o.g, n: me.log.length, r, st, hi: r, bt: built && !def.built ? 0 : Math.round(now().v), q: me.log }; me.log = []; return x; };
    const round = () => { const r = take(); if (r) say({ t: "round", r }); };
    const pad = createStudentPad({ grow: true }), sfx = makeSfx(() => store.get("mute") !== "1");
    const U = { ST, el, btn, mathEl, answerBox, sfx, toast, confetti, ordinal, store, RA, pad, fitQ, site: "", solo: true, race: !!race, math: { now: o.now, old: o.old, cl: o.cl, sets: o.sets, work: o.hand === 5 },   // math: who may be asked about their own game (js/statMath.js planFor)
        myLook: (x) => (x && x.lk) || o.lk, seedLook: (n) => Buddy.seedLook(n), clock: null,
        board(fn) { hear = fn; return () => { hear = null; }; },
        send() { setTimeout(() => { if (G !== me || !me.game) return; news(); if (race) say(Object.assign({ t: "live" }, now())); }, 0); return Promise.resolve(true); },
        /* A game of turns against a classmate (js/tablePlay.js): who is at the table, "I moved", and "it is over, show who won". */
        names: (race && race.nms) || [], live() { if (G === me && me.game && race && !me.told) say(Object.assign({ t: "live" }, now())); }, finish() { if (G === me && race) finish(me); },
        /** An answer went in. Returns the question to put in its place next time: the same standard with new numbers. */
        answered(i, ok, bp) { if (bp && !bp.first) return null; if (i >= Q.qs.length && !(bp && bp.own)) { const x = X && X.mark(i - Q.qs.length, ok, day()); me.all.push(ok ? 1 : 0); if (x) me.log.push(x); return null; } const x = bp && bp.own ? [...bp.own, ok ? 1 : 0] : built ? [built.std[i], bp.lv, ok ? 1 : 0] : Q.mark(i, ok, day()); me.all.push(ok ? 1 : 0); if (x) { me.log.push(x); const there = o.need > 0 && !me.there && me.all.filter(Boolean).length >= o.need; if (there) me.there = true; if (there || me.log.length >= (o.hand === 5 ? 5 : 10)) setTimeout(round, 0); else if (!race) say({ t: "tick", q: me.log }); } if (bp && bp.own) return null; const q = Q.next(i); return q ? R.show(R.hide(q, i, form(q)), i) : null; },
        asked: (ok) => say({ t: "asked", ok }), leave: () => out() };
    me.round = round; me.take = take; me.news = news; me.rivals = (l) => { rivals = (Array.isArray(l) ? l : []).slice(0, 8); news(); };
    const out = () => { if (G !== me) return; if (me.game) round(); const x = me.game ? now() : { v: 0 }; say(Object.assign({ t: "leave", v: Math.round(x.v), q: me.all }, def.turns ? { b: x.b, fo: x.over ? x.fo : 100 } : {})); shut(); };
    me.out = out;
    main.replaceChildren(); me.game = mount(U, m); main.append(me.game.el); news(); say({ t: "set" });
    if (race) countIn(me, ST);
}
/** Which way to play? Resolves with the one they picked. */
function pickWay(me, ways) {
    return new Promise((done) => { const c = el("section", "pcard soloways"), row = el("div", "soloway"); c.append(el("h1", null, me.def.t), row); ways.forEach((w) => { const b = btn("solowb", null, () => done(w)); b.append(el("b", null, w.t), el("span", null, w.d)); row.append(b); }); c.append(btn("pbtn ghost", backTo(me.def, me.o), () => { say({ t: "leave", v: 0, q: [] }); shut(); done(null); })); main.replaceChildren(c); try { row.firstChild.focus({ preventScroll: true }); } catch (e) { /* ok */ } });
}
/** Everyone starts on the same second; a race that ends hands over its score once the game has added the last jumps. */
function countIn(me, ST) {
    const box = el("div", "wkcount"), n = el("b"); box.setAttribute("role", "timer"); box.append(el("span", null, me.def.race), n); main.append(box);
    const t = setInterval(() => {
        if (G !== me) { clearInterval(t); box.remove(); return; } const left = me.start - Date.now(), over = Date.now() - ST.room.ends;
        if (left > 0) { const s = String(Math.ceil(left / 1000)); if (n.textContent !== s) n.textContent = s; return; }
        if (box.isConnected) { ST.room.paused = 0; box.remove(); me.game.view(Object.assign({}, { no: 0, nm: me.o.nm, lk: me.o.lk, game: me.o.g, status: "play", rz: 0 })); }
        if (me.told) clearInterval(t); else if (over > 1800) { clearInterval(t); finish(me); }
    }, 100);
}
/** The race is over here: its score, once. */
function finish(me) { if (me.told) return; me.told = true; me.round(); const x = me.now(); say(Object.assign({ t: "done", v: Math.round(x.v), q: me.all }, me.def.turns ? { b: x.b, fo: x.fo, early: 1 } : {})); }
function shut() { const me = G; G = null; if (me && me.game) try { me.game.stop(); } catch (e) { console.error(e); } main.replaceChildren(); }

window.addEventListener("message", (e) => {
    if (e.source !== HUB || (self.origin !== "null" && e.origin !== self.origin) || !e.data || typeof e.data !== "object") return; const d = e.data;
    if (d.t === "begin") begin(d); else if (d.t === "rivals" && G && G.rivals) G.rivals(d.list); else if (d.t === "ask" && G && G.game && G.game.ask) G.game.ask(d.item); else if (d.t === "hand" && G && G.round && G.game) G.round();
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !e.defaultPrevented && G && G.out && G.game && !document.querySelector(".mastg.open,.wickg.open")) setTimeout(() => G && G.out && G.out()); });
/** The hub is closing this page now (a class change, sign out): the answers since the last ten, handed over on the spot. */
window.__soloEnd = () => { if (!G || !G.take) return null; const r = G.take(); shut(); return r; };
RA.mountReading();   // their easy-read font and language, picked on the join page
if (HUB) say({ t: "ready" }); else card("Play this in the Arcade", "Open your Student hub, then the Arcade.");
