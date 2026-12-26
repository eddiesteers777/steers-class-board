/* ==========================================
   Anchor Board — the part every play-at-your-own-pace Live Arena game shares, on a student's Chromebook. Dec 23 2026.
   A new mini game brings its rules (a file like js/mastCore.js) and its world; this brings the rest: the game kept safe on
   the Chromebook, the few saves, the clock, one tab at a time, and the full-screen question with the whiteboard.
   It is js/wickPlay.js's own way of doing each of these, taken out so it can be used again; Wickwood itself still runs its own
   copy. First used by Crow's Nest (js/mastPlay.js). css/wick.css holds the look (.wickg and .wk…).

   o: { key, rules, root, words: { back, backTip, close, right(r), streak(n), lost, over, overSub, moved } , flush(), reset(), opened(), closed(), answered(r), finish(), paint(), heard(d, mine) }
   In the Student hub's Arcade (js/soloPage.js) U also has answered(i, ok), which may hand back a new question for place i, and leave().
   openBig({ k, q, chip, send(text, ms) }): one question of the game's own over the whole screen, the same for everyone in the room and with no way back until it is answered or closed (Lighthouse Defense's Big Question).
   openOwn(q): the next question is one the game made itself, from what the student has done in it (js/statMath.js), and the usual one waits its turn. o.own: { right(q, text), nudge(q, text), board(el, q) } checks and shows it; its answer goes on the list as ["m", 1 or 0].
   chip(): something to say at the top of a question, as an element or null (Kart Country: what a right answer earns). once: one question at a time; after a miss the way on is out, not the next question.
   flush: put what the world has been counting on the list (called before an answer or a save). reset: the Remote sent a new copy.
========================================== */
import * as CK from "./choiceKey.js?v=1";

const NS = "http://www.w3.org/2000/svg", LATE_MS = 90000, AWAY_MS = 15000, GAP_MS = 15000, TAB = Math.random().toString(36).slice(2);
export const FAST_MS = 4000, FAST_S = 20;   // a wrong answer within 4 seconds of seeing the question was a guess: a longer look at the answer
export const lineIcon = (paths, cls) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "wkic" + (cls ? " " + cls : "")); s.innerHTML = paths; return s; };
const FOLD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg><span></span>';

export function soloGame(U, m0, o) {
    const { el, btn, ST } = U, R = o.rules, root = o.root, W = o.words;
    let m = m0, qs = (m.qs || []).map(R.show), S = null, list = [], base = 0, first = true, saved = 0, due = 0, over = false, dead = false, sentN = -1, cut = false, away = false, tries = 0, pending = 0, rz = +m.rz || 0, look = { until: 0, run: 0, q: -1 }, extra = {};
    /* rn: which round, when a game has several (js/steadRounds.js). Each round is a new game on this Chromebook. */
    const GAME = ST.code + "-" + m.no + (m.rn ? "-" + m.rn : ""), copy = (x) => JSON.parse(JSON.stringify(x));

    /* ---------- keeping the game safe on this Chromebook ---------- */
    const keep = () => { if (!away) U.store.set(o.key, JSON.stringify({ g: GAME, tab: TAB, s: S, base, list, rz, look, x: extra })); };
    (function begin() {
        let k = null; try { k = JSON.parse(U.store.get(o.key) || "null"); } catch (e) { /* none */ }
        if (k && k.g === GAME && k.s && Array.isArray(k.list) && k.rz === rz && k.s.nq === m.wk.nq && k.s.en >= m.wk.en) { S = k.s; if (k.look && k.look.until) look = k.look; if (k.x) extra = k.x; base = Math.max(+k.base || 0, m.wk.en); list = k.list.slice(base - (+k.base || 0)); }   // the Remote's copy only comes now and then, so this Chromebook is usually ahead of it
        else { S = copy(m.wk); base = S.en; }
        keep();
    })();
    /** Something happened: apply it here at once, and put it on the list for the next save. */
    function happen(ev) { const r = R.apply(S, ev, qs); if (r) { list.push(ev); keep(); } return r; }
    function save() {
        if (away) return; o.flush(); due = 0; if (sentN === S.en) return; const out = {}; if (over && !list.length && o.more) { o.more(out, true); if (!Object.keys(out).length) return; }   // time's up and every answer is already in: a build they went on with still has to go (Dec 23)
        else { if (!list.length) return; out.tl = R.pack(base, list); cut = out.tl.n < S.en; } sentN = S.en; saved = Date.now(); pending = pending || saved;
        if (first) { out.lk = U.myLook(m); first = false; } if (o.more && out.tl) o.more(out, over);   // more: something else to send along (Cloudstead's build)
        const failed = () => { sentN = -1; tries++; if (o.unsent) o.unsent(); }; Promise.resolve(U.send(out)).then((ok) => { if (ok === false) failed(); else { tries = 0; pending = 0; } }, failed);
    }
    /** Worth a save, but never two within 15 seconds: quick climbers would send twice as many. */
    function saveSoon() { due = Math.max(Date.now(), saved + GAP_MS); if (due <= Date.now()) save(); }
    function heard(n) { if (n > base) { list.splice(0, n - base); base = Math.min(n, S.en); keep(); if (cut && list.length) { sentN = -1; save(); } } }
    const stuck = () => !over && (tries > 0 || (pending && Date.now() - pending > 12000));

    /* ---------- time ---------- */
    let myOff = null; const stopClock = U.clock ? U.clock((n) => { myOff = n; }) : null;
    const paused = () => !!(ST.room && +ST.room.paused);
    /** Time left, by the database's clock (the Remote's and this one's may both be off). Null: no limit. */
    function leftMs() { const q = ST.room || {}; if (!q.ends) return null; if (+q.paused) return Math.max(0, q.ends - q.paused); const fix = q.off != null && myOff != null ? +q.off - myOff : 0; return Math.max(0, q.ends + fix - Date.now()); }
    const clockText = () => { const l = leftMs(); return l == null ? "" : Math.floor(l / 60000) + ":" + ("0" + Math.floor((l % 60000) / 1000)).slice(-2); };
    /** Twice a second, also in a tab that isn't showing. */
    function beat() {
        if (dead) return; const q = ST.room || {}; if (!over && !+q.paused && (q.wrap || leftMs() === 0 || (ST.me && ST.me.status === "rest"))) { finish(); return; } o.paint();
        if (due && Date.now() >= due && !over) save(); else if ((over && sentN < 0 && tries && Date.now() - saved > 3000) || list.length && ((over && sentN < 0) || (tries && Date.now() - saved > 8000) || (!over && Date.now() - Math.max(saved, began) > LATE_MS && list.some((x) => x[0] === "a" || x[0] === "b")))) { sentN = -1; save(); }
        const bad = stuck(); if (bad !== !lost.hidden) lost.hidden = !bad;
    }
    const began = Date.now(), beatT = setInterval(beat, 500), onHide = () => { if (document.visibilityState === "hidden" && !dead && !over && Date.now() - saved > AWAY_MS) { o.flush(); if (list.length) save(); } }; document.addEventListener("visibilitychange", onHide);
    /** The same game opened in another tab: that one plays on, this one stops, so neither undoes the other. */
    const onStore = (e) => { if (!e.newValue || !e.key || !e.key.endsWith("-" + o.key) || away || dead) return; let k = null; try { k = JSON.parse(e.newValue); } catch (x) { return; } if (k && k.g === GAME && k.tab !== TAB) { away = over = true; close(); shade("This game is open in another tab.", "Play there, or play here instead.", btn("pbtn go", "Play here", () => location.reload())); } }; window.addEventListener("storage", onStore);
    function finish() { if (over) return; close(); o.finish(); o.flush(); over = true; sentN = -1; due = 0; setTimeout(save, Math.random() * 1500); shade(W.over, W.overSub); cover.classList.add("clear"); o.paint(); }

    /* ---------- the screen's shared parts ---------- */
    const cover = el("div", "wkcover on"), pane = el("section", "wkpane"), lost = el("div", "wklost"); pane.hidden = true; pane.tabIndex = -1; pane.setAttribute("role", "dialog"); pane.setAttribute("aria-label", "Question"); lost.hidden = true; lost.setAttribute("role", "status"); lost.append(el("b", null, "Not saved yet."), el("span", null, W.lost)); cover.append(el("b", null, W.loading)); root.append(lost, pane, cover);
    /** A word over the whole screen. */
    function shade(title, sub, more) { cover.textContent = ""; cover.append(el("b", null, title)); if (sub) cover.append(el("span", null, sub)); if (more) cover.append(more); cover.classList.remove("gone", "clear"); cover.classList.add("on"); }
    function ready() { cover.classList.add("gone"); setTimeout(() => { if (!over) cover.classList.remove("on"); }, 400); }

    /* ---------- the question: the whole screen, laid out like Vault Raid's, on the site's one whiteboard (nothing drawn is sent) ---------- */
    const fresh = new Map(); let fb = null, big = null, own = null, waitT = 0, padFor = "", folded = "", seenAt = 0, seenK = "";
    const lookS = () => Math.max(0, Math.min(FAST_S, Math.ceil((look.until - Date.now()) / 1000)));   // capped: a clock that jumped back never makes the wait longer
    function answerEl(q) {
        const L = (q.f === "ms" || q.f === "ord") && Array.isArray(q.ch) ? String(q.a).toUpperCase().split(/[\s,]+/).map((x) => "ABCDE".indexOf(x)).filter((i) => i >= 0 && q.ch[i] != null) : []; if (!L.length) return U.mathEl("b", null, String(q.a));
        const x = el(q.f === "ord" ? "ol" : "ul", "wkanl"); L.forEach((i) => x.append(U.mathEl("li", null, String(q.ch[i])))); return x;
    }
    function open() { if (over || paused() || !pane.hidden) return; o.flush(); fb = !o.once && lookS() > 0 && (look.own || qs[look.q]) ? { ok: false, q: look.q, own: look.own } : null; pane.hidden = false; root.classList.add("open", "full"); o.opened(); question(); if (fb) pane.focus({ preventScroll: true }); }
    function openOwn(q) { own = q; open(); if (pane.hidden) own = null; }
    function openBig(b) { if (over) return; close(); o.flush(); fb = null; big = b; pane.hidden = false; root.classList.add("open", "full"); o.opened(); question(); }
    function close() { if (pane.hidden) return; clearTimeout(waitT); big = own = null; pane.hidden = true; pane.textContent = ""; root.classList.remove("open", "full"); ST.box = null; o.closed(); }
    function question() {
        pane.textContent = ""; const missed = !big && !!fb && !fb.ok, mine = big ? null : missed ? fb.own : own, i = big || mine ? -1 : missed ? fb.q : R.nowQ(S); if (!missed && fresh.has(i)) { qs[i] = fresh.get(i); fresh.delete(i); } const q = big ? big.q : mine || qs[i];
        if (!q) { pane.append(el("p", "plead", "Getting your question…")); return; }
        if (!missed) { const k = big ? "big" + big.k : S.n + "|" + (mine ? "own" : i); if (padFor !== k) { padFor = k; if (U.pad) U.pad.clear(); } if (seenK !== k) { seenK = k; seenAt = Date.now(); } }   // after a miss their work stays, next to the right answer
        const need = !missed && !big && !!(ST.room && ST.room.work), card = el("section", "pcard qview vrq wkq"), qc = el("div", "pqcard fit"), left = el("div", "pqleft"), top = el("div", "pqtop");
        if (big && big.chip) top.append(big.chip); if (fb && fb.ok) top.append(el("span", "pchip wkok", W.right(fb)));
        const st = !missed && !big && S.st >= 2 && R.bonusOf(S.st + 1) ? W.streak(S.st) : ""; if (st) top.append(el("span", "pchip wkrow3", st));
        if (!missed && !big && o.chip) { const c = o.chip(); if (c) top.append(c); } if (missed) top.append(el("span", "pchip wkno", "Not this time")); if (q.c) top.append(el("span", "pchip", q.c));
        { const say = U.RA.speakBtn(() => ({ q: q.q, choices: Array.isArray(q.ch) && q.ch.length >= 2 ? q.ch : null })); if (say) top.append(say); }
        const fold = btn("pvfold", null, () => { const on = !qc.classList.contains("folded"); qc.classList.toggle("folded", on); folded = on ? padFor : ""; fold.lastChild.textContent = on ? "Show" : "Hide"; fold.setAttribute("aria-expanded", String(!on)); if (U.fitQ) U.fitQ(); });
        fold.innerHTML = FOLD; const hide = !missed && folded === padFor; fold.lastChild.textContent = hide ? "Show" : "Hide"; fold.setAttribute("aria-expanded", String(!hide)); fold.title = "Hide or show the problem"; if (hide) qc.classList.add("folded"); top.append(fold);
        left.append(top, U.mathEl("p", "pq arqt", q.q)); { const x = U.RA.esLine(q.q, (t) => U.mathEl("p", null, t)); if (x) left.append(x); } if (mine) { const b = o.own.board(el, mine); if (b) left.append(b); }
        if (missed) { const a = el("p", "wkans"); a.append(el("small", null, q.f === "ord" ? "The right order" : q.f === "ms" ? "The true ones" : "The answer"), answerEl(q)); left.append(a); if (mine && mine.why) left.append(el("p", "wkwhy", mine.why)); }
        qc.append(left);
        const host = el("div", "wbpaper ppaper"); host.id = "padhost"; host.append(el("p", "ptag", missed ? "Look back at your work" : need ? "Show your work here (needed to submit)" : "Show your work here"));
        const stage = el("div", "pvstage"), dock = el("div", "pvdock"), back = btn("pbtn ghost wkgo", W.back(S), close); back.title = W.backTip;
        if (missed) {
            const go = btn("pbtn go", "", () => { if (go.disabled) return; fb = null; if (o.once) close(); else question(); }), on = o.once ? W.on : "Next question", row = el("div", "wkdockrow"); row.append(back, el("p", "pnote", (look.fast ? "That was quick. Read this one again. " : look.run >= 2 ? "Two misses in a row, so take a longer look. " : "") + (mine ? "" : "You'll see it again soon.")), go); dock.append(row); if (o.once) back.remove();
            const tick = () => { const n = lookS(); go.disabled = n > 0; go.textContent = n > 0 ? on + " in " + n : on; if (n > 0) waitT = setTimeout(tick, 250); else try { if (!pane.hidden) go.focus(); } catch (e) { /* ok */ } }; clearTimeout(waitT); tick();
        } else {
            const f = el("form", "pform ans"), box = U.answerBox(q.f || "", q.ch), err = el("p", "pnote err", ""), sub = el("button", "pbtn go arsubmit", "Submit"); sub.type = "submit"; ST.box = box;
            if (box.wide) { const c = el("div", "pvch"); c.append(box.wide); f.append(c); f.classList.add("wch"); } err.setAttribute("role", "status");
            f.onsubmit = (e) => {
                e.preventDefault(); const r = box.read(), s = r.t || ""; if (over) return;
                if (r.err || !s) { err.textContent = r.err || "Type your answer first."; return; }
                if (paused()) { err.textContent = "The game is paused. Submit again when your teacher starts it."; return; }
                if (need && U.pad && !U.pad.shown()) { err.textContent = "Show your work on the pad first, then submit."; return; }
                if (big) { const b = big, ms = Date.now() - seenAt; close(); b.send(CK.sendText(s, q.ch), ms); return; }
                if (mine) { const n = o.own.nudge(mine, s); if (n) { err.textContent = n; return; } }   // the right number in the wrong form: they fix it, and nothing is counted
                answer(i, CK.sendText(s, q.ch), mine);
            };
            if (!big) f.prepend(back); f.append(box.el, sub); dock.append(f, err);
            if (!root.classList.contains("slim")) setTimeout(() => { try { if (!pane.hidden) { if (q.ch) pane.focus({ preventScroll: true }); else box.focus(); } } catch (e) { /* ok */ } }, 30);
        }
        stage.append(host, qc); card.append(stage, dock); pane.append(card); if (U.pad) U.pad.mount(host); if (U.fitQ) U.fitQ();
    }
    function answer(i, text, mine) {
        const quick = Date.now() - seenAt < FAST_MS, r = happen(mine ? ["m", o.own.right(mine, text) ? 1 : 0] : ["a", i, text]); if (!r) { question(); return; } fb = r; if (mine) { r.own = mine; own = null; } if (U.answered) { const n = U.answered(i, r.ok, mine ? { first: true, own: [mine.std, mine.lv] } : undefined); if (n) fresh.set(i, n); }   // the Arcade: this one comes back with new numbers
        if (r.ok) look = { until: 0, run: 0, q: -1 }; else { const run = look.run >= 2 ? 1 : look.run + 1; look = { until: Date.now() + Math.max(quick ? FAST_S : 0, run >= 2 ? R.COOL_S : R.LOOK_S) * 1000, run, q: r.q, fast: quick ? 1 : 0, ...(mine && { own: mine }) }; } keep();
        U.sfx(r.ok ? (R.bonusOf(S.st) > 0 && !r.again ? "streak" : "right") : "miss"); o.answered(r); question(); pane.scrollTop = 0;
    }

    const stopBoard = U.board ? U.board((d) => { if (dead || !d || !d.kd) return; const mine = d.kd.find((r) => r[0] === m.no); if (mine) heard(+mine[6] || 0); o.heard(d, mine); }) : null;
    return {
        get S() { return S; }, get m() { return m; }, get over() { return over; }, get dead() { return dead; }, get asking() { return !pane.hidden; }, get list() { return list; }, get qs() { return qs; }, extra, happen, keep, save, saveSoon, open, openOwn, openBig, close, get big() { return !!big; }, paused, leftMs, clockText, shade, ready, cover,
        view(v) {
            m = v; if (v.qs && v.qs.length) qs = v.qs.map(R.show); if ((+v.rz || 0) !== rz && v.wk) { rz = +v.rz || 0; S = copy(v.wk); list = []; base = S.en; sentN = -1; keep(); close(); o.reset(); }
            if (over && !away && ST.room && !ST.room.wrap && leftMs() > 1500) { over = false; cover.classList.remove("on", "clear"); } o.paint();
        },
        stop() { if (dead) return; dead = true; clearInterval(beatT); clearTimeout(waitT); if (U.pad) U.pad.clear(); if (stopClock) stopClock(); if (stopBoard) stopBoard(); document.removeEventListener("visibilitychange", onHide); window.removeEventListener("storage", onStore); if (!away && ST.me && ST.me.status === "done") U.store.set(o.key, ""); },
    };
}
