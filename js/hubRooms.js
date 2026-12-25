/* ==========================================
   Anchor Board — Student hub Arcade: rooms students start themselves (Dec 18, 2026; Eddie: "Is there a way for kids to
   start a live game their self and play with other students in that class period? 1v1 or group").

   A student taps Start a room, picks 1v1 or a group (up to 6) and a Fact Blitz set, and gets a 4-digit code. Classmates in
   the same class period tap Join with a code. The host presses Start, every Chromebook counts down to the same second
   (the server's clock, as Start together does), and the one-minute run starts on each. When the minute ends each
   player's run goes to the server once (it scores the log itself) and the room shows who got the most right.

   Saves: opening 1, each join 1, Start 1, each player's result 1. So a 1v1 is about 5 small saves and a group of 6 about
   13. While a room waits, each Chromebook checks it every 2.5 seconds by the class link (op room, cached on the server
   for 2 seconds, so a room's checks share reads). The run's XP saves with the Arcade's usual save.
   The rules are on the server (functions-hub/core.js ROOM); this page only shows what the server says.

   makeRooms(ctx) -> { card(), view(), active(), busy(), leave(), open("make" | "join", a game to have picked), note() }
   ctx: { call(op, data) (op rOpen | rJoin | room | rStart | rScore | rLeave), blitz (js/hubBlitz.js), nm, lk(), redraw(),
          el, btn, icon }
========================================== */
import { GROUPS, shortName } from "./hubBlitz.js?v=13";
import { SOLO, isSolo } from "./soloGames.js?v=27";   // Dec 23: a room can race a class game too (Crow's Nest)
import * as F from "./factCore.js?v=3";
import * as Buddy from "./buddy.js?v=3";

const POLL = 2500;
/** What a room plays, in words: a game, or a Fact Blitz set. */
const setName = (k) => (isSolo(k) ? SOLO[k].t : shortName(k));

export function makeRooms(ctx) {
    const { el, btn, icon } = ctx;
    /* step: "" (the Arcade lobby) | make | join | room | results */
    const D = { step: "", cap: 2, set: "mul", typed: "", code: "", r: null, closed: false, busy: false, msg: "", off: 0, timer: 0, armed: false, mine: null };

    function take(r, t0) {
        if (!r || typeof r !== "object") return;
        const t1 = Date.now(); if (r.now) D.off = +r.now - (t0 + t1) / 2;
        // Dec 21: the server lets a finished room go. The results stay on the page as they last stood; a player with no
        // score by then didn't finish. Before, the page went to an empty "Waiting for everyone's score".
        if (D.step === "results" && r.st === "none" && D.r && (D.r.nms || []).length) { D.closed = true; return; }
        D.r = r; if (r.st === "lobby" && r.in && isSolo(r.set) && ctx.solos) ctx.solos[r.set].warm();
    }
    async function call(op, data) {
        D.busy = true; D.msg = ""; ctx.redraw();
        const t0 = Date.now();
        try {
            const r = await ctx.call(op, data);
            if (r && r.bad) { D.msg = r.bad; return null; }
            take(r, t0); return r;
        } catch (e) { D.msg = (e && e.message) || "That didn't go through. Try again."; return null; }
        finally { D.busy = false; ctx.redraw(); }
    }
    const local = (at) => performance.now() + (at - (Date.now() + D.off));

    /* ---------- following the room ---------- */
    function schedule() {
        clearTimeout(D.timer); D.timer = 0;
        if (!(D.step === "room" || D.step === "results") || !D.code || D.closed || D.armed) return;   // armed: the game is on, nothing to ask until it ends
        const r = D.r || {};
        if (D.step === "results" && r.st !== "run" && r.st !== "done") return;
        if (D.step === "results" && r.nms && r.nms.every((n) => Object.prototype.hasOwnProperty.call(r.sc || {}, n))) return;   // everyone's in
        D.timer = setTimeout(check, POLL);
    }
    async function check() {
        if (document.visibilityState !== "visible") { schedule(); return; }
        const t0 = Date.now(), look = () => JSON.stringify([D.step, D.r && [D.r.st, D.r.at, D.r.nms, D.r.sc, D.r.in, D.r.me, D.r.tch], D.closed, D.armed, D.msg]), was = look(), code = D.code;
        let r = null; try { r = await ctx.call("room", { code }); } catch (e) { /* try again next time */ }
        if (D.code !== code) return;   // they left while it was asking
        if (r) take(r, t0);
        follow(); if (look() !== was) ctx.redraw(); schedule();   // Dec 21: drawn only when something changed
    }
    function follow() {
        const r = D.r || {};
        if (D.step === "room") {
            if (r.st === "none") { D.step = ""; D.msg = r.me || D.mine === "host" ? "" : "The room closed."; D.code = ""; ctx.redraw(); return; }
            if (r.st !== "lobby" && !r.in) { D.step = ""; D.code = ""; D.msg = "That game started without you."; return; }
            if ((r.st === "count" || r.st === "run") && r.at && !D.armed && r.at > Date.now() + D.off - 5e3) {
                D.armed = true;
                if (isSolo(r.set) && ctx.solos) ctx.solos[r.set].race(local(r.at), { sd: (Math.floor(r.at / 1000) % 2147483646) + 1, live: (x) => ctx.call("rLive", Object.assign({ code: D.code }, x)), ask: () => ctx.call("room", { code: D.code }), nms: (r.nms || []).slice() }, done);
                else ctx.blitz.duel(r.set, local(r.at), done);
            }
        }
    }
    /** The minute is over: send the run once, then show the room's results. */
    async function done(run) {
        if (!run) { leave(true); return; }   // Dec 21: left before answering anything; the room counts it as 0 so nobody waits
        D.step = "results"; D.armed = false; D.mine = run; D.closed = false;
        const t0 = Date.now();
        try { const r = await ctx.call("rScore", isSolo((D.r || {}).set) ? { code: D.code, v: run.v, q: run.q, ...(run.early ? { early: 1 } : {}), ...(run.b != null ? { b: run.b, fo: run.fo } : {}) } : { code: D.code, lg: run.lg, r: run.r }); take(r, t0); } catch (e) { D.msg = "Your score didn't send. It still counts for your XP."; }
        ctx.redraw(); schedule();
    }

    /* ---------- actions ---------- */
    async function open() {
        const r = await call("rOpen", { cap: D.cap, set: D.set });
        if (r) { D.code = r.code; D.step = "room"; D.mine = "host"; D.closed = false; ctx.redraw(); schedule(); }   // Dec 21: the code shows at once (it waited for the next check, 2.5 seconds)
    }
    async function join() {
        const code = D.typed.replace(/\D/g, "");
        if (code.length !== 4) { D.msg = "Type the 4-digit code."; ctx.redraw(); return; }
        const r = await call("rJoin", { code });
        if (r) { D.code = code; D.step = "room"; D.mine = "guest"; D.closed = false; follow(); ctx.redraw(); schedule(); }
    }
    async function start() { const r = await call("rStart", {}); if (r) { follow(); ctx.redraw(); schedule(); } }
    async function leave(quiet) {
        clearTimeout(D.timer); D.timer = 0;
        const code = D.code; D.step = ""; D.code = ""; D.r = null; D.armed = false; D.closed = false; D.typed = ""; if (!quiet) D.msg = "";
        ctx.redraw();
        if (code) { try { await ctx.call("rLeave", { code }); } catch (e) { /* the room closes itself */ } }
    }

    /* ---------- the screens ---------- */
    function card() {
        const c = el("article", "ar-tg ar-rm"), t = el("div", "ar-tgt");
        t.append(el("span", "ar-tag", "Challenge"), el("h3", null, "Play a classmate"),
            el("p", null, "Race " + Object.values(SOLO).filter((x) => x.race && !x.turns).map((x) => x.t).join(", ") + " or Fact Blitz, 1v1 or a group of up to 6. Or sit down one on one: " + Object.values(SOLO).filter((x) => x.turns).map((x) => x.t).join(", ").replace(/, ([^,]+)$/, " or $1") + ". Classmates in your class join with your code."));
        if (D.msg && !D.step) t.append(el("p", "ar-tgmsg", D.msg));
        const f = el("div", "ar-rmbtns");
        const a = btn("ar-play", null, () => { D.step = "make"; D.msg = ""; ctx.redraw(); }); a.append(icon("plus"), el("span", null, "Start a room"));
        const b = btn("ar-play ar-ghost", null, () => { D.step = "join"; D.msg = ""; D.typed = ""; ctx.redraw(); }); b.append(icon("users"), el("span", null, "Join with a code"));
        f.append(a, b); c.append(t, f); return c;
    }
    function bar(title, sub, back) {
        const b = el("div", "ar-gbar"), x = btn("ar-gx", null, back);
        x.append(icon("back"), el("span", null, "Arcade")); x.setAttribute("aria-label", "Back to the Arcade");
        const tt = el("div", "ar-gtitle"); tt.append(el("b", null, title), el("span", null, sub));
        b.append(x, tt); return b;
    }
    function makeView() {
        const box = el("section", "ar-game ar-rmx");
        box.append(bar("Start a room", "Pick how many and what to play", () => { D.step = ""; D.msg = ""; ctx.redraw(); }));
        const w = el("div", "ar-rmmake");
        const g1 = el("div", "fbz-group"); g1.append(el("h3", null, "Who plays"));
        const sz = el("div", "ar-rmsize"); sz.setAttribute("role", "group"); sz.setAttribute("aria-label", "Room size");
        [[2, "1v1", "You and one classmate"], [6, "Group", "Up to 6 players"]].forEach(([n, k, d]) => {
            const b = btn("ar-rmopt" + (D.cap === n ? " on" : ""), null, () => { D.cap = n; if (n > 2 && isSolo(D.set) && SOLO[D.set].turns) D.set = "mul"; ctx.redraw(); });
            b.append(icon(n === 2 ? "duel" : "users"), el("b", null, k), el("small", null, d)); b.setAttribute("aria-pressed", String(D.cap === n)); sz.append(b);
        });
        g1.append(sz); w.append(g1);
        const all = Object.keys(SOLO).filter((k) => SOLO[k].race && ctx.solos && ctx.solos[k].words({}));   // only the ones this class has questions for
        for (const [name, games] of [["Board and card games, 1v1", all.filter((k) => SOLO[k].turns)], ["Race in a game", all.filter((k) => !SOLO[k].turns)]]) {
            if (!games.length) continue; const g = el("div", "fbz-group"), row = el("div", "ar-rmsize"); g.append(el("h3", null, name)); row.setAttribute("role", "group"); row.setAttribute("aria-label", name);
            games.forEach((k) => { const two = SOLO[k].turns, b = btn("ar-rmopt" + (D.set === k ? " on" : ""), null, () => { D.set = k; if (two) D.cap = 2; ctx.redraw(); }); b.append(icon(two ? "duel" : "play"), el("b", null, SOLO[k].t), el("small", null, two ? SOLO[k].short : SOLO[k].race)); b.setAttribute("aria-pressed", String(D.set === k)); row.append(b); });
            g.append(row); w.append(g);
        }
        GROUPS.forEach(([title, sets]) => {
            const g = el("div", "fbz-group"); g.append(el("h3", null, title));
            const row = el("div", "fbz-sets");
            sets.forEach((k) => {
                const s = F.SETS.find((x) => x[0] === k); if (!s) return;
                const b = btn("fbz-set" + (D.set === k ? " hot" : ""), null, () => { D.set = k; ctx.redraw(); });
                b.append(el("span", "fbz-sym" + (s[2].replace(/\s/g, "").length > 2 ? " long" : ""), s[2]), el("b", null, shortName(k)));
                b.setAttribute("aria-pressed", String(D.set === k)); row.append(b);
            });
            g.append(row); w.append(g);
        });
        const foot = el("div", "ar-rmfoot");
        if (D.msg) foot.append(el("p", "ar-tgmsg", D.msg));
        const go = btn("pbtn go", D.busy ? "Opening…" : "Open the room", open); go.disabled = D.busy;
        foot.append(go); w.append(foot); box.append(w); return box;
    }
    function joinView() {
        const box = el("section", "ar-tgwait"), c = el("div", "ar-tgcard ar-rmcard");
        c.append(el("span", "ar-tag", "Challenge"), el("h2", null, "Join a room"), el("p", null, "Type the code your classmate gives you."));
        const inp = el("input", "ar-rmcode"); inp.type = "text"; inp.inputMode = "numeric"; inp.maxLength = 4; inp.autocomplete = "off"; inp.value = D.typed;
        inp.setAttribute("aria-label", "Room code, 4 numbers"); inp.placeholder = "0000";
        inp.oninput = () => { D.typed = inp.value.replace(/\D/g, "").slice(0, 4); inp.value = D.typed; };
        inp.onkeydown = (e) => { if (e.key === "Enter") join(); };
        setTimeout(() => { if (inp.isConnected && document.activeElement !== inp) inp.focus(); }, 30);
        c.append(inp);
        if (D.msg) c.append(el("p", "ar-tgmsg", D.msg));
        const row = el("div", "ar-overbtns");
        const j = btn("pbtn go", D.busy ? "Joining…" : "Join", join); j.disabled = D.busy;
        row.append(btn("pbtn ghost", "Back", () => { D.step = ""; D.msg = ""; ctx.redraw(); }), j);
        c.append(row); box.append(c); return box;
    }
    function roomView() {
        const r = D.r || {}, box = el("section", "ar-tgwait"), c = el("div", "ar-tgcard ar-rmcard");
        const counting = r.st === "count";
        c.append(el("span", "ar-tag", (r.cap === 2 ? "1v1" : "Group") + " · " + setName(r.set)));
        if (r.me) { const code = el("div", "ar-rmbig"); code.append(el("small", null, "Room code"), el("b", null, r.code || D.code)); c.append(code, el("p", null, counting ? "Get ready!" : "Tell classmates in your class to tap Join with a code.")); }
        else c.append(el("h2", null, counting ? "Get ready!" : "You're in!"), el("p", null, counting ? r.host + " pressed Start." : "Waiting for " + (r.host || "the host") + " to start. Keep this page open."));
        const list = el("ul", "ar-rmlist"), cap = r.cap || D.cap;
        (r.nms || []).forEach((n) => { const li = el("li", "ar-rmp" + (n === ctx.nm ? " mine" : "")); li.append(icon("user"), el("span", null, n + (n === ctx.nm ? " (you)" : ""))); if (n === r.host) li.append(el("em", null, "Host")); if (n && n === r.tch) li.append(el("em", "ar-rmtch", "Teacher")); list.append(li); });
        for (let i = (r.nms || []).length; i < cap; i++) { const li = el("li", "ar-rmp empty"); li.append(icon("user"), el("span", null, i === (r.nms || []).length ? "Waiting for a classmate…" : "Open spot")); list.append(li); if (cap > 2 && i >= (r.nms || []).length) break; }
        c.append(list);
        if (D.msg) c.append(el("p", "ar-tgmsg", D.msg));
        const row = el("div", "ar-overbtns");
        row.append(btn("pbtn ghost", r.me ? "Close room" : "Leave", () => leave()));
        if (r.me && !counting) { const n = (r.nms || []).length, s = btn("pbtn go", D.busy ? "Starting…" : n < 2 ? "Start (needs 2)" : "Start", start); s.disabled = D.busy || n < 2; row.append(s); }
        c.append(row); box.append(c); return box;
    }
    function resultsView() {
        const r = D.r || {}, sc = r.sc || {}, box = el("section", "ar-tgwait"), c = el("div", "ar-tgcard ar-rmcard ar-rmres");
        const rows = (r.nms || []).map((n) => ({ n, v: Object.prototype.hasOwnProperty.call(sc, n) ? sc[n] : null })).sort((a, b) => (b.v ?? -1) - (a.v ?? -1));
        const all = rows.length && (D.closed ? rows.some((x) => x.v != null) : rows.every((x) => x.v != null)), top = all ? rows[0].v : null, winners = all ? rows.filter((x) => x.v === top).map((x) => x.n) : [];
        const head = !all ? (D.closed ? "Game over" : "Waiting for everyone's score…") : winners.length > 1 ? "It's a tie!" : winners[0] === ctx.nm ? "You won!" : winners[0] + " won";
        const ch = el("div", "ar-tgbuddy"); ch.innerHTML = Buddy.svg(ctx.lk(), { size: 120 });
        setTimeout(() => { if (ch.isConnected) Buddy.animate(ch, { move: all && winners.includes(ctx.nm) ? "dance" : "cheer" }); }, 30);
        c.append(ch, el("span", "ar-tag", (r.cap === 2 ? "1v1" : "Group") + " · " + setName(r.set)), el("h2", null, head));
        const ol = el("ol", "ar-rmlist ar-rmrank");
        rows.forEach((x, i) => { const li = el("li", "ar-rmp" + (x.n === ctx.nm ? " mine" : "") + (all && x.v === top ? " win" : "")); li.append(el("i", null, String(i + 1)), el("span", null, x.n + (x.n === ctx.nm ? " (you)" : "") + (x.n === r.tch ? " · Teacher" : "")), el("b", null, x.v == null ? (D.closed ? "didn't finish" : "playing…") : isSolo(r.set) ? (SOLO[r.set].result || SOLO[r.set].unit)(x.v) : x.v + " right")); ol.append(li); });
        c.append(ol);
        if (D.msg) c.append(el("p", "ar-tgmsg", D.msg));
        c.append(el("p", "ar-overnote", isSolo(r.set) ? "Every right answer earned Arcade XP." : "Your right answers earn XP like any Fact Blitz run."));
        const row = el("div", "ar-overbtns");
        row.append(btn("pbtn ghost", "Back to the Arcade", () => leave(true)));
        if (D.mine && r.me) row.append(btn("pbtn go", "New room", () => { leave(true); D.step = "make"; ctx.redraw(); }));
        c.append(row); box.append(c); return box;
    }

    return {
        card,
        view: () => (D.step === "make" ? makeView() : D.step === "join" ? joinView() : D.step === "room" ? roomView() : D.step === "results" ? resultsView() : null),
        active: () => !!D.step,
        /** Dec 22: straight to "make" or "join" (the 3D hall's machine for two). note: what the card would say, "The room closed." */
        open(step, set) { if (D.step) return; D.step = step; if (set) { D.set = set; if (isSolo(set) && SOLO[set].turns) D.cap = 2; } D.msg = ""; D.typed = ""; ctx.redraw(); }, note: () => (D.step ? "" : D.msg),
        busy: () => D.step === "room" || D.armed,
        leave: () => { if (D.step === "room" && !D.armed) leave(true); else if (D.step && D.step !== "room") { clearTimeout(D.timer); D.step = ""; } },
    };
}
