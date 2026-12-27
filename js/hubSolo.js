/* ==========================================
   Anchor Board — a class game in the Student hub's Arcade, alone or raced (Dec 23 2026). Eddie: "I want this game to also be in the
   arcade as well so players can play it individually or vs". One of these runs each game in js/soloGames.js.

   The game plays in its own page (solo.html, js/soloPage.js) in a frame over the whole window, so the class game's styles and keys and the
   hub's never meet. Everything behind it is put away meanwhile, the way Depth Finder does it (js/hubDepth.js). Nothing loads until a student
   presses Play.
   Alone: no clock. Ten answers at a time go in the Arcade's waiting list ({ g, n, r, st, hi, q, bt }) and its one save.
   A race (js/hubRooms.js): everyone starts on the same second. A racer's place is sent when they get somewhere new, at most every LIVE_MS,
   and that answer brings back everyone else's; with nothing to send, the room is asked every ASK_MS (a cached read, no save).

   makeSolo(ctx, id) -> { id, def, card(best), words(best), open(gone), view(), active(), busy(), stop(), warm(), race(at, net, done) }
                                  within() -> what solo.html begins with, for a game that only borrows the questions (def.within)
   ctx: the one The Climb gets in js/hubArcade.js, and nm. race: at: this page's performance clock; net: { live(x), ask(), sd (the race's own number), nms (who is in it) } -> the room; done({ v, q, early } | null)
========================================== */
import { el, btn, homeOf, backTo } from "./hubClimb.js?v=34";
import { makeFull } from "./hubDepth.js?v=33";
import { cabCard } from "./cabCard.js?v=26";
import { SOLO } from "./soloGames.js?v=52";

export const LIVE_MS = 20e3, ASK_MS = 10e3, HOT_MS = 25e3, HOT_ASK = 2500, LONG_ASK = 4e3, REST_ASK = 15e3;   // hot: a Big Question was just answered, so for a little while the room hears and is asked sooner
const SHELL = "position:fixed;inset:0;z-index:59;overflow:hidden;outline:0;background:#081B45;display:grid;place-items:center;color:#F4F7FB";
/** Everything behind the game is put away. Returns the undo. */
function putAway(root) {
    const page = document.documentElement, was = page.style.overflow, off = [...document.body.children].filter((n) => n !== root && !n.inert && !n.classList.contains("cel") && !n.classList.contains("gw-bar") && !/^(SCRIPT|STYLE|LINK|NOSCRIPT)$/.test(n.tagName));
    off.forEach((n) => { n.inert = true; }); page.style.overflow = "hidden"; page.classList.add("dive-on");
    return () => { off.forEach((n) => { n.inert = false; }); page.style.overflow = was; page.classList.remove("dive-on"); };
}

export function makeSolo(ctx, id) {
    const def = SOLO[id]; let warmed = false, G = null;   // { root, frame, full, back(), race, ready }
    const stds = (start) => { const s = ctx.stds(start) || {}; return { now: s.now || [], old: s.old || [] }; };

    /** What js/soloPage.js needs to begin. */
    const opening = (s, race) => ({ t: "begin", g: id, home: homeOf(ctx), hand: ctx.hand && !race ? ctx.hand() : 10, need: ctx.need && !race ? ctx.need() : 0, key: ctx.key, nm: ctx.nm || "You", lk: ctx.lk(), now: s.now, old: s.old, cl: ctx.cl(), sets: ctx.sets ? ctx.sets() : null, race: race ? { at: Math.max(0, race.at - performance.now()), sd: race.net.sd || 0, nms: race.net.nms || [] } : null });

    /** A game of Harbor Park while the teacher has the park closed for this class (Dec 24), or one of the fair's while the fair is (Dec 25). */
    const shutNow = () => !!(def.park && ctx.noPark && ctx.noPark()) || !!(def.fair && ctx.noFair && ctx.noFair());

    function show(race, gone) {   // gone: told once, when the game is off the page
        if (G) return; const me = G = { root: el("div", "hsolo"), full: makeFull(), race, gone, ready: false, scored: false }, r = me.root; me.full.enter();
        r.setAttribute("role", "dialog"); r.setAttribute("aria-modal", "true"); r.setAttribute("aria-label", def.t); r.style.cssText = SHELL;
        const wait = el("p", null, "Loading " + def.t + "…"); wait.setAttribute("role", "status"); wait.style.cssText = "font:700 1.3rem var(--display,sans-serif)"; const out = btn("pbtn ghost", def.fair && !homeOf(ctx) ? "Back to the fair" : backTo(ctx), () => leave()); out.style.cssText = "margin-top:14px;color:#F4F7FB;display:none"; const box = el("div"); box.style.cssText = "text-align:center"; box.append(wait, out); r.append(box);
        const f = me.frame = el("iframe"); f.title = def.t; f.allow = "autoplay; fullscreen"; f.src = new URL("../solo.html?v=2", import.meta.url).href; f.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0;visibility:hidden"; r.append(f);
        me.slow = setTimeout(() => { if (G === me && !me.ready) out.style.display = ""; }, 3500);
        me.hear = (e) => { if (G !== me || e.source !== f.contentWindow || e.origin !== location.origin || !e.data) return; heard(me, e.data); }; window.addEventListener("message", me.hear);
        try { ctx.redraw(); } catch (e) { console.error(e); }   // the page behind; the game doesn't need it
        document.body.append(r); me.back = putAway(r);
        /* "Try it on" on the level-up card opens the character panel, which lives on the page behind: the game makes way. */
        me.eye = new MutationObserver((l) => { if (G === me && l.some((x) => [...x.addedNodes].some((n) => n.classList && n.classList.contains("hs-wrap")))) leave(); }); me.eye.observe(document.body, { childList: true });
    }
    function heard(me, d) {
        if (d.t === "ready") {
            me.ready = true; me.frame.style.visibility = ""; try { me.frame.contentWindow.focus(); } catch (e) { /* ok */ }
            const s = me.race && ctx.mix ? Object.assign({ now: [], old: [] }, ctx.mix()) : stds(true); me.frame.contentWindow.postMessage(opening(s, me.race), location.origin);
            if (me.race) follow(me);
        } else if (d.t === "tick") { if (ctx.tick && !me.race && Array.isArray(d.q)) ctx.tick({ g: id, q: d.q }); }   // Dec 25: one more answer, for the game work bar
        else if (d.t === "round") { if (d.r && d.r.g === id && d.r.n > 0) ctx.add(d.r, !!me.race); }
        else if (d.t === "live") { if (me.race) { if (def.big && me.now && d.h !== me.now.h) me.hot = Date.now(); me.now = { v: d.v, h: d.h, l: d.l, ...(d.b || def.turns ? { b: d.b || "" } : {}) }; me.told = false; if (def.turns) { if (!!d.w !== !!me.wait) me.waitAt = Date.now(); me.wait = !!d.w; if (me.kick) me.kick(); } } }
        else if (d.t === "done") score(me, Object.assign({ v: d.v, q: d.q }, def.turns ? { early: 1, b: d.b, fo: d.fo } : {}));
        else if (d.t === "leave") { if (me.race) score(me, d.q && d.q.length ? Object.assign({ v: d.v, q: d.q, early: 1 }, def.turns ? { b: d.b, fo: d.fo } : {}) : null); else leave(); }
    }
    /* ---------- a race: where everyone is ---------- */
    function follow(me) {
        if (def.turns) { followTurns(me); return; }
        let sent = 0, asked = 0, busy = false;
        me.beat = setInterval(async () => {
            const t = Date.now(); if (G !== me || busy || me.scored || document.hidden || performance.now() < me.race.at) return; const hot = me.hot && t - me.hot < HOT_MS, send = me.now && !me.told && (t - sent >= LIVE_MS || (hot && me.sentH !== me.now.h)); if (!send && t - Math.max(asked, sent) < (hot ? HOT_ASK : ASK_MS)) return;
            busy = true; let r = null; try { if (send) { me.told = true; me.sentH = me.now.h; sent = t; r = await me.race.net.live(Object.assign({ lk: ctx.lk() }, me.now)); } else { asked = t; r = await me.race.net.ask(); } } catch (e) { if (send) me.told = false; } busy = false;
            if (G !== me || !r || !r.lv) return; const list = (r.nms || []).filter((n) => n !== ctx.nm).map((n) => { const x = r.lv[n] || [0, 0, 0, ""]; return { nm: n, v: x[0], h: x[1], l: x[2], lk: x[3], b: x[4] || "" }; });
            me.frame.contentWindow.postMessage({ t: "rivals", list }, location.origin);
        }, 1000);
    }
    /** A game of turns (the Game Table): a move goes out the moment it is made, and while a student waits for one the room is asked every few seconds. */
    function followTurns(me) {
        let sentB = null, at = 0, busy = false, gone = 0, last = ""; const other = (me.race.net.nms || []).find((n) => n !== ctx.nm) || "";
        const step = async () => {
            const t = Date.now(); if (G !== me || busy || me.scored || !me.now || performance.now() < me.race.at) return; const send = me.now.b !== sentB; if (!send && t - at < (!me.wait ? REST_ASK : t - me.waitAt < 45e3 ? HOT_ASK : LONG_ASK)) return; if (send && gone > 0 && t - at < HOT_ASK) return;
            busy = true; at = t; const b = me.now.b; let r = null; try { r = send ? await me.race.net.live({ v: 0, h: me.now.h, l: 0, b, lk: ctx.lk() }) : await me.race.net.ask(); if (send && r && r.lv) sentB = b; } catch (e) { /* the next look tries again */ } busy = false; if (G !== me || !r) return;
            if (!r.lv) { if (r.st === "none" && ++gone >= 3 && other) me.frame.contentWindow.postMessage({ t: "rivals", list: [{ nm: other, v: 0, h: 0, l: 0, lk: "", b: last, out: true }] }, location.origin); return; } gone = 0;
            const x = r.lv[other] || [0, 0, 0, "", ""], has = (n) => Object.prototype.hasOwnProperty.call(r.sc || {}, n); last = x[4] || ""; me.frame.contentWindow.postMessage({ t: "rivals", list: [{ nm: other, v: x[0], h: x[1], l: 0, lk: x[3], b: last, out: has(other), ...(has(ctx.nm) ? { fin: r.sc[ctx.nm] } : {}) }] }, location.origin);
            if (me.now && me.now.b !== sentB) step();
        };
        me.kick = step; me.beat = setInterval(step, 500);
    }
    /** A race is over for this student: its score goes to the room once, and the room shows the results. */
    function score(me, x) { if (me.scored) return; me.scored = true; const cb = me.race.done; shut(); cb(x); ctx.redraw(); }

    /** Takes the game down. stop: tell it first, so the answers since the last ten still count. */
    function shut() {
        const me = G; if (!me) return false; G = null; clearTimeout(me.slow); clearInterval(me.beat); me.eye.disconnect(); window.removeEventListener("message", me.hear); me.root.remove(); me.back(); me.full.exit(); if (me.gone) me.gone(); return true;
    }
    function leave() { if (!shut()) return; ctx.redraw(); if (def.fair) return; const p = document.querySelector('[data-cab="' + id + '"] .ar-play'); if (p) p.focus({ preventScroll: true }); }
    const me = {
        id, def, view: () => el("section", "ar-game dp-away"), open: (gone) => { if (!shutNow()) show(null, gone); }, closed: shutNow, active: () => !!G, busy: () => !!G, racing: () => !!(G && G.race),
        stop() { if (!G) return; const x = G; try { const s = x.frame.contentWindow.__soloEnd; if (typeof s === "function") { const r = s(); if (r && r.n > 0) ctx.add(r, !!x.race); } } catch (e) { /* it never loaded */ } if (x.race && !x.scored) { x.scored = true; const cb = x.race.done; shut(); cb(null); } else shut(); },
        /** What it is, in words, or null when the class has no standards marked. best: { bt: their best score, … } (js/hubArcade.js best). */
        words(best) { if (def.within) return null; const s = stds(), all = [...s.now, ...s.old]; if (!all.length || (def.only && !all.some((x) => def.only.some((c) => String(x) === c || String(x).startsWith(c + " "))))) return null; return { tag: def.tag, d: def.d, best: best && best.bt ? def.unit(best.bt) : "" }; },
        card(best) { const w = me.words(best); return w && cabCard({ id, t: def.t, tag: w.tag, d: w.d, off: shutNow() ? "Closed" : "", note: shutNow() ? "Your teacher closed Harbor Park for now." : "", best: w.best ? "Best: " + w.best : "", open: () => show(null) }); },
        /** Fetch it ahead of time (a room is open), so nobody is still loading when the race starts. */
        warm() { if (warmed) return; warmed = true; Promise.all([def.load(), import("./gameBank.js?v=1").then((m) => { const s = stds(); return m.bankFor(s.now, s.old); })]).catch(() => { warmed = false; }); (def.art || []).forEach((u) => { new Image().src = new URL("../" + u, import.meta.url).href; }); },
        /** For a game that is somewhere else and only borrows the questions (js/kartAsk.js): what to begin with, or null when the class has no standards marked. */
        within() { const s = stds(); return s.now.length || s.old.length ? opening(s, null) : null; },
        race(at, net, done) { show({ at, net, done }); },
    };
    return me;
}
