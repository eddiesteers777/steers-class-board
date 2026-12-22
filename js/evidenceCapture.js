/* ==========================================
   Anchor Board — STEM Evidence, live capture (evidence.html, Dec 21, 2026).
   Pick a period, tap Start: a 20-minute clock and big buttons. The first tap always saves; the smaller buttons under it
   add detail and can wait until after class. The running capture is kept on this device, so a reload or a locked
   phone picks up where it was. Every tap is "Entered by me". Rules: js/captureCore.js.
   A colleague's page (observe.html, js/observePage.js) runs this same capture with X.obs: seats are numbers, the
   questions are about "the teacher", and every tap is "Entered by observer".
========================================== */
import * as K from "./captureCore.js?v=3";
import { drawRoom, nameParts, seatList } from "./seats.js?v=7";
import { isOut } from "./attendanceCore.js?v=2";

const RUN = "anchorboard-evidence-run:", PREF = "anchorboard-evidence-pref:", DEF = ["wait", "seat"];
let lock = null;
async function awake(on) {
    try { if (!on) { if (lock) await lock.release(); lock = null; } else if ("wakeLock" in navigator && !lock && document.visibilityState === "visible") { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } } catch { /* the screen follows its own sleep setting */ }
}

export function makeCapture(X) {
    const { el, btn, chip, kept, D, PER } = X, rk = RUN + X.uid, pk = PREF + X.uid, pref = Object.assign({ focus: DEF, names: 1 }, kept(pk) || {}), obs = !!X.obs, SRC = obs ? "obs" : "me", say2 = (mine, theirs) => (obs ? theirs : mine); if (obs) pref.names = 0;
    let R = kept(rk), root = null, host = {}, tick = 0, done = null, flash = "";
    const savePref = () => kept(pk, pref), keep = () => kept(rk, R), entry = (id) => ((D.days.get(R.day) || {}).ev || {})[id];
    const list = () => (X.day(R.day) || []).filter((e) => e.run === R.id);
    document.addEventListener("visibilitychange", () => { if (R && document.visibilityState === "visible") awake(true); });

    // ---------- the students there: seats from the chart, or numbers when a period has no chart ----------
    function room(per) {
        const p = (D.chart.periods || {})[per], at = p ? seatList(p).filter((s) => p.seats[s.key]) : [];
        if (at.length) return { p, seats: at.map((s, i) => ({ key: s.key, n: i + 1, name: p.seats[s.key], out: isOut(D.out, per, p.seats[s.key]) })) };
        return { p: null, seats: (D.rosters[per] || []).map((x, i) => ({ key: "n:" + (i + 1), n: i + 1, name: "", out: false })) };
    }
    const here = (per) => (obs ? X.here() : room(per).seats.filter((s) => !s.out).length);

    // ---------- before Start ----------
    const S = { per: "", topic: "", std: "", own: 0, day: "" };
    function fillPlan(per) { const pl = X.plan(per, X.today()); if (!S.own) { S.topic = pl.topic; S.std = pl.stds.join(", "); } }
    function setup() {
        const now = X.now(); if (!S.per) S.per = now; if (S.per) fillPlan(S.per);
        const c = el("section", "evCard"); c.append(el("h2", null, obs ? "Students here today" : "Which period?")); if (obs) c.append(X.hereStep(paint));
        const ps = el("div", "evPers"); PER.forEach(([p]) => { const b = btn(null, null, () => { if (S.per !== p) { S.per = p; S.own = 0; } paint(); }); b.dataset.k = "per" + p; b.append(el("b", null, p), el("small", null, p === now ? "Right now" : " ")); b.setAttribute("aria-pressed", String(S.per === p)); ps.append(b); }); if (!obs) c.append(ps);
        const go = btn("btn go evStart", S.per ? "Start " + K.RUN_MIN + " minutes, " + S.per + " period" : "Pick a period to start", start); go.disabled = !S.per; go.dataset.k = "start"; c.append(go);
        if (S.per) c.append(X.about(S.per, X.today(), () => S, (o) => { Object.assign(S, o); S.own = 1; }));
        const f = el("section", "evCard"), row = el("div", "evChips"); f.append(el("h2", null, "What are you watching for?"), el("p", "evNote", "Pick one or two. They get the big buttons. Everything else is one tap away under More."));
        K.TOOLS.forEach((t) => row.append(chip(t.label, pref.focus.includes(t.id), () => { const at = pref.focus.indexOf(t.id); if (at >= 0) pref.focus.splice(at, 1); else pref.focus = pref.focus.concat(t.id).slice(-2); savePref(); paint(); }, "f" + t.id))); f.append(row);
        root.append(c, f);
    }
    function start() {
        const at = Date.now(), day = X.today(); done = null;
        R = { id: K.newId(), day, p: S.per, topic: S.topic.trim(), std: S.std, start: at, end: at + K.RUN_MIN * 60000, focus: pref.focus.slice(), open: "", act: null, tech: null, wait: null, cur: {}, hist: [], ck: 0 };
        X.lastPer = R.p; writeRun(); awake(true); paint(); scrollTo(0, 0);
    }
    const writeRun = (o) => X.put(R.day, R.id, Object.assign({ k: "run", at: R.start, p: R.p, topic: R.topic, std: R.std, src: SRC, run: R.id, focus: R.focus, n: here(R.p), due: 0, end: 0 }, o));

    // ---------- taps ----------
    const mark = () => R.hist.push({ ids: [], act: R.act, tech: R.tech && Object.assign({}, R.tech), wait: R.wait && Object.assign({}, R.wait), cur: Object.assign({}, R.cur), ck: R.ck }) && (R.hist = R.hist.slice(-40));
    const add = (k, o) => { const id = X.put(R.day, null, Object.assign({ k, at: Date.now(), p: R.p, topic: R.topic, std: R.std, src: SRC, run: R.id }, o)); const h = R.hist[R.hist.length - 1]; if (h) h.ids.push(id); return id; };
    const change = (id, o) => { const e = entry(id); if (e && !e.x) X.put(R.day, id, Object.assign({}, e, o)); };
    const act = (fn, say) => { try { if (navigator.vibrate) navigator.vibrate(12); } catch { /* ok */ } mark(); fn(); flash = say || "Saved"; keep(); paint(); };
    const refine = (fn) => { fn(); keep(); paint(); };
    function undo() {
        const h = R.hist.pop(); if (!h) return;
        h.ids.forEach((id) => { const e = entry(id); if (e && !e.x) X.put(R.day, id, K.removed(e)); });
        Object.assign(R, { act: h.act, tech: h.tech, wait: h.wait, cur: h.cur, ck: h.ck }); flash = "Undone"; keep(); paint();
    }
    const endAct = (now) => { if (R.act && now - R.act.at >= 1000) add("act", { a: R.act.a, at: R.act.at, ms: now - R.act.at }); R.act = null; };
    const endTech = (now) => { if (R.tech) R.cur.tech = add("tech", { at: R.tech.at, ms: now - R.tech.at, n: R.tech.n }); R.tech = null; };
    function finish(now) {
        mark(); endAct(now); endTech(now); if (R.wait && R.wait.w1 != null) add("wait", { at: R.wait.at, w1: R.wait.w1 });
        writeRun({ end: now, due: R.focus.includes("check") ? K.checksDue(R.start, now) : 0 });
        done = { id: R.id, day: R.day, p: R.p }; X.lastPer = R.p; R = null; keep(); kept(rk, null); awake(false); S.per = ""; S.own = 0; paint(); scrollTo(0, 0);
    }

    // ---------- the tools ----------
    const big = (text, fn, k, cls) => { const b = btn("evBig" + (cls ? " " + cls : ""), text, fn); b.dataset.k = k; return b; };
    const chips = (opts, on, fn, k) => { const r = el("div", "evChips"); opts.forEach((o) => { const [id, l] = Array.isArray(o) ? o : [o, o]; r.append(chip(l, on(id), () => fn(id), k + id)); }); return r; };
    const flip = (l, x) => ((l || []).includes(x) ? l.filter((y) => y !== x) : (l || []).concat(x));
    const secs = (ms) => Math.round(ms / 100) / 10;
    const curOf = (k) => { const e = R.cur[k] && entry(R.cur[k]); return e && !e.x ? e : null; };
    const howRow = (c, k, ask, opts) => { const e = curOf(k); if (!e) return; c.append(el("p", "evAskL", ask), chips(opts, (o) => (e.how || []).includes(o), (o) => refine(() => change(R.cur[k], { how: flip(e.how, o) })), k + "h")); };
    const DRAW = {
        block(c) { c.append(big("Student hit a roadblock", () => act(() => { R.cur.block = add("block", { how: [] }); }, "Roadblock saved"), "block")); howRow(c, "block", say2("How did you respond? You can also add this after class.", "How did the teacher respond?"), K.HOW); },
        check(c) {
            c.append(el("p", "evAskL", "Are students interacting right now?"));
            const say = (fmt) => act(() => { R.cur.check = add("check", { fmt }); R.ck = K.checksDue(R.start, Date.now()); }, "Check saved"), r = el("div", "evGrid");
            K.FORMAT.forEach(([id, l]) => r.append(big(l, () => say(id), "ck" + id))); r.append(big("Not interacting", () => say("no"), "ckno", "quiet")); c.append(r);
            const e = curOf("check"); if (e && e.fmt !== "no") c.append(el("p", "evAskL", "Is the talk about math?"), chips([[1, "Yes, math"], [0, "No"]], (v) => e.ac === v, (v) => refine(() => change(R.cur.check, { ac: v })), "ac"));
        },
        group(c) { const r = el("div", "evGrid"); K.GROUP.forEach(([id, l0]) => { const l = say2(l0, l0.replace("I helped", "the teacher helped")); r.append(big(l, () => act(() => { const n = add("group", { g: id }); R.cur.group = id === "conflict" ? n : ""; }, l + " saved"), "g" + id)); }); c.append(r); howRow(c, "group", say2("How did you help?", "How did the teacher help?"), K.FIX); },
        tech(c) {
            const most = Math.max(1, here(R.p)), n = R.tech ? R.tech.n : R.techN || 1, set = (v) => refine(() => { v = Math.min(99, Math.max(1, v)); R.techN = v; if (R.tech) R.tech.n = v; const e = curOf("tech"); if (e && !R.tech) change(R.cur.tech, { n: v }); });
            if (R.tech) { const b = big("Fixed", () => act(() => endTech(Date.now()), "Tech problem saved"), "tech", "on"), s = el("span", "evClock"); s.dataset.since = R.tech.at; b.append(s); c.append(b); }
            else c.append(big("Tech problem started", () => act(() => { R.tech = { at: Date.now(), n: 1 }; R.techN = 1; R.cur.tech = ""; }, "Clock is running"), "tech"));
            if (R.tech || curOf("tech")) { const r = el("div", "evStep"); r.append(el("span", null, "Students affected"), btn("evChip", "−", () => set(n - 1)), el("b", null, String(n)), btn("evChip", "+", () => set(n + 1)), btn("evChip", "Whole class, " + most, () => set(most))); r.children[1].setAttribute("aria-label", "One fewer student"); r.children[3].setAttribute("aria-label", "One more student"); c.append(r); }
        },
        act(c) {
            const r = el("div", "evGrid three"); K.ACT.forEach(([id, l]) => { const on = R.act && R.act.a === id, b = big(l, () => act(() => { const t = Date.now(); endAct(t); R.act = on ? null : { a: id, at: t }; }, on ? l + " stopped" : l + " started"), "act" + id, on ? "on" : ""), s = el("span", "evClock"); b.setAttribute("aria-pressed", String(!!on)); s.dataset.act = id; s.dataset.base = list().filter((e) => e.k === "act" && e.a === id).reduce((n, e) => n + (e.ms || 0), 0); if (on) s.dataset.since = R.act.at; b.append(s); r.append(b); });
            c.append(r, el("p", "evHint", R.act ? "Tap another one when the class changes. Tap the lit one to stop." : "Tap what the class is doing. The clock runs until you tap another."));
        },
        wait(c) {
            const w = R.wait, t = () => Date.now();
            if (!w) c.append(big(say2("I asked a question", "The teacher asked a question"), () => act(() => { R.wait = { at: t(), from: t() }; }, "Clock is running"), "wait"));
            else if (w.w1 == null) { const b = big("Student answered", () => act(() => { R.wait = { at: w.at, w1: secs(t() - w.from), from: t() }; }, say2("Got it. Tap again when you speak.", "Got it. Tap again when the teacher speaks.")), "wait", "on"), s = el("span", "evClock"); s.dataset.since = w.from; b.append(s); c.append(b, btn("btn ghost", "Nobody answered", () => act(() => { add("wait", { at: w.at, w1: secs(t() - w.from), no: 1 }); R.wait = null; }, "Saved"))); }
            else { const b = big(say2("I spoke", "The teacher spoke"), () => act(() => { add("wait", { at: w.at, w1: w.w1, w2: secs(t() - w.from) }); R.wait = null; }, "Wait time saved"), "wait", "on"), s = el("span", "evClock"); s.dataset.since = w.from; b.append(s); c.append(b, btn("btn ghost", "Only save the first one", () => act(() => { add("wait", { at: w.at, w1: w.w1 }); R.wait = null; }, "Wait time saved"))); }
            c.append(el("p", "evHint", say2("Asked, answered, I spoke. Three taps give both wait times.", "Asked, answered, the teacher spoke. Three taps give both wait times.")));
        },
        q(c) { const r = el("div", "evGrid"); K.LEVEL.forEach(([id, l]) => { const b = big(l, () => act(() => add("q", { lv: id }), l + " question saved"), "q" + id); b.append(el("small", null, "Level " + id)); r.append(b); }); c.append(r); },
        seat(c) {
            const m = room(R.p), l = list(), z = K.responding(l, here(R.p)), count = new Map(); l.forEach((e) => { if (e.k === "seat") count.set(e.seat, (count.get(e.seat) || 0) + 1); });
            const h = el("div", "evSeatTop"); h.append(el("p", null, z.of ? z.n + " of " + z.of + " answered" : D.got ? "No students found for this period" : "Loading your class…"), el("b", null, z.pct == null ? "" : z.pct + "%"));
            if (m.p && !obs) h.append(btn("evChip", pref.names ? "Hide names" : "Show names", () => { pref.names = pref.names ? 0 : 1; savePref(); paint(); })); c.append(h);
            if (!m.seats.length) { if (D.got) c.append(el("p", "evHint", say2("Add this period's students or a seating chart, then tap who answers here.", "This link has no seats. The other tools still work."))); return; }
            const tap = (s) => act(() => add("seat", { seat: s.key }), "Answer saved");
            if (m.p && innerWidth >= 700) {
                const box = el("div", "evRoom"), p = pref.names ? m.p : Object.assign({}, m.p, { seats: Object.fromEntries(m.seats.map((s) => [s.key, String(s.n)])) }); c.append(box); drawRoom(box, p, { flip: !!pref.flip });
                m.seats.forEach((s) => { const cell = box.querySelector('[data-seat="' + s.key + '"]'); if (!cell) return; const n = count.get(s.key) || 0; cell.classList.toggle("did", n > 0); cell.classList.toggle("away", s.out); if (s.out) return; cell.tabIndex = 0; cell.setAttribute("role", "button"); cell.setAttribute("aria-label", (pref.names ? nameParts(s.name)[0] : "Seat " + s.n) + (n ? ", answered " + n : "")); cell.dataset.k = "s" + s.key; if (n) cell.append(el("span", "evTimes", String(n))); cell.onclick = () => tap(s); cell.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(s); } }; });
                c.append(btn("btn ghost", pref.flip ? "Front of the room at the top" : "Front of the room at the bottom", () => { pref.flip = pref.flip ? 0 : 1; savePref(); paint(); }));
            } else {
                const g = el("div", "evSeats"); m.seats.forEach((s) => { const n = count.get(s.key) || 0, b = btn(n ? "did" : "", s.name && pref.names ? nameParts(s.name)[0] : String(s.n), () => tap(s)); b.dataset.k = "s" + s.key; if (s.out) { b.disabled = true; b.append(el("small", null, "Out")); } else if (n) b.append(el("span", "evTimes", String(n))); g.append(b); }); c.append(g);
                if (!m.p) c.append(el("p", "evHint", "No seating chart for this period yet, so these are numbers. Pick one per student."));
            }
        },
        resp(c) {
            const n = list().filter((e) => e.k === "resp").length, e = curOf("resp");
            c.append(el("p", "evAskL", e ? "Response " + n + " of " + K.RESP_MAX + ". " + say2("What did you do next?", "What did the teacher do next?") : n >= K.RESP_MAX ? "You have " + K.RESP_MAX + " responses, which is the most for one capture." : "What did the student say? " + n + " of " + K.RESP_MAX + " so far"));
            if (!e) { if (n < K.RESP_MAX) c.append(chips(K.SAID, () => false, (r) => act(() => { R.cur.resp = add("resp", { r, f: "" }); }, "Response saved"), "rs")); return; }
            c.append(chips(K.FOLLOW, (f) => e.f === f, (f) => refine(() => change(R.cur.resp, { f: e.f === f ? "" : f })), "rf"));
            words(c, "resp", "The words, if you have a second"); c.append(btn("btn ghost", "Next student", () => refine(() => { R.cur.resp = ""; })));
        },
        exp(c) {
            const e = curOf("exp"); c.append(el("p", "evAskL", "What did you hear in the student's explanation? Tap all that fit."));
            const r = el("div", "evGrid"); K.EXP.forEach(([id, l]) => { const on = !!(e && e[id]), b = big(l, () => (e ? refine(() => change(R.cur.exp, { [id]: on ? 0 : 1 })) : act(() => { R.cur.exp = add("exp", { [id]: 1 }); }, "Explanation saved")), "x" + id, on ? "on" : ""); b.setAttribute("aria-pressed", String(on)); r.append(b); }); c.append(r);
            if (e) { words(c, "exp", "The words, if you have a second"); c.append(btn("btn ghost", "Next student", () => refine(() => { R.cur.exp = ""; }))); }
        }
    };
    function words(c, k, ph) { const t = el("textarea"), w = X.nameWarn(), id = R.cur[k]; t.rows = 1; t.value = (entry(id) || {}).t || ""; t.placeholder = ph; t.setAttribute("aria-label", ph); t.dataset.k = k + "t"; t.oninput = () => { change(id, { t: t.value }); w.check(t.value); X.grow(t); }; w.check(t.value); c.append(t, w); }
    const toolCard = (id) => { const c = el("section", "evCard evTool"); c.dataset.tool = id; c.append(el("h2", null, K.KIND[id])); DRAW[id](c); return c; };

    // ---------- while it runs ----------
    function running() {
        const bar = el("div", "evBar"), t = el("div", "evTime"); host.time = el("b"); host.left = el("small"); t.append(host.time, host.left);
        const u = btn("btn ghost", "Undo", undo); u.disabled = !R.hist.length; u.dataset.k = "undo";
        const fin = btn("btn ghost", "Finish", () => finish(Date.now())); fin.dataset.k = "finish"; host.more = btn("btn ghost", "+5 min", () => refine(() => { R.end = Math.max(R.end, Date.now()) + 300000; })); bar.append(t, u, host.more, fin);
        const say = el("p", "evSaid", flash || R.p + " period" + (R.topic ? ", " + R.topic : "")); say.setAttribute("role", "status"); host.due = el("div");
        const main = el("div", "evTools"); R.focus.forEach((id) => { if (DRAW[id]) main.append(toolCard(id)); }); if (R.open && !R.focus.includes(R.open)) main.prepend(toolCard(R.open));
        const more = el("section", "evCard"), row = el("div", "evChips"); more.append(el("h2", null, R.focus.length ? "More" : "Tap one"));
        K.TOOLS.filter((x) => !R.focus.includes(x.id)).forEach((x) => { const on = (x.id === "tech" && R.tech) || (x.id === "act" && R.act) || (x.id === "wait" && R.wait), n = list().filter((e) => e.k === x.id).length; row.append(chip(x.label + (on ? ", running" : n ? ", " + n : ""), R.open === x.id, () => { refine(() => { R.open = R.open === x.id ? "" : x.id; }); if (R.open) scrollTo(0, 0); }, "m" + x.id)); }); more.append(row);
        const note = el("section", "evCard"), ta = el("textarea"), w = X.nameWarn(), sv = btn("btn", "Save note", () => { const v = (R.note || "").trim(); if (v) act(() => { add("note", { t: v }); R.note = ""; }, "Note saved"); });
        note.append(el("h2", null, "Quick note")); ta.rows = 1; ta.value = R.note || ""; ta.placeholder = "Counts, not names. The keyboard's microphone works here."; ta.setAttribute("aria-label", "Quick note"); ta.dataset.k = "note"; ta.oninput = () => { R.note = ta.value; keep(); w.check(ta.value); X.grow(ta); }; w.check(ta.value); note.append(ta, w, sv);
        root.append(bar, say, host.due, main, more, note); clockNow();
    }
    function clockNow() {
        if (!R || !root || !root.isConnected || !host.time) return; const now = Date.now(), left = R.end - now;
        host.time.textContent = left >= 0 ? K.clock(left) : "Time's up"; host.left.textContent = left >= 0 ? "left, " + R.p + " period" : K.clock(-left) + " over, still saving"; host.time.parentElement.dataset.over = left < 0 ? "1" : ""; host.more.hidden = left > 300000;
        root.querySelectorAll(".evClock").forEach((s) => { const base = +(s.dataset.base || 0), ms = base + (s.dataset.since ? now - +s.dataset.since : 0), v = ms || s.dataset.since ? K.clock(ms) : ""; if (s.textContent !== v) s.textContent = v; });
        const due = R.focus.includes("check") && K.checksDue(R.start, now) > R.ck; const card = root.querySelector('[data-tool="check"]'); if (card && card.classList.contains("due") !== due) { card.classList.toggle("due", due); card.querySelector("h2").textContent = due ? "Time for a check" : K.KIND.check; if (due) card.parentElement.prepend(card); }
    }
    // ---------- after Finish ----------
    function finished() {
        const all = X.day(done.day) || [], run = all.find((e) => e.id === done.id); if (!run) { done = null; return setup(); }
        const mine = all.filter((e) => e.run === done.id && e.k !== "run"), lines = K.runLines(run, mine), c = el("section", "evCard"), ul = el("ul", "evSum");
        c.append(el("h2", null, done.p + " period captured"), el("p", "evNote", X.time(run.at) + " to " + X.time(run.end) + say2(". It's in your log.", ". The teacher can see it now. You can close this page or start another.")));
        lines.forEach((l) => ul.append(el("li", null, l.t))); const notes = mine.filter((e) => e.k === "note").length; if (notes) ul.append(el("li", null, notes + (notes === 1 ? " note." : " notes.")));
        c.append(ul.children.length ? ul : el("p", "evNote", "Nothing was tapped this time.")); const r = el("div", "evRow"); if (!obs) r.append(btn("btn go", "Add the after-class log", () => X.go("after", { per: done.p, day: done.day }))); r.append(btn("btn ghost", "Start another", () => { done = null; paint(); })); c.append(r); root.append(c);
    }
    const sig = () => { const d = R || done; return d ? JSON.stringify(X.day(d.day)) : ""; }; let seen = "";
    function paint() {
        if (!root) return; seen = sig(); const f = document.activeElement, k = f && f.dataset ? f.dataset.k : "", sel = f && f.tagName === "TEXTAREA" ? [f.selectionStart, f.selectionEnd] : null;
        document.body.classList.toggle("evRun", !!R); root.replaceChildren(); host = {}; if (R) running(); else if (done) finished(); else setup();
        root.querySelectorAll("textarea").forEach(X.grow);
        if (k) { const n = [...root.querySelectorAll("[data-k]")].find((x) => x.dataset.k === k && !x.disabled); if (n) { n.focus({ preventScroll: true }); if (sel && n.setSelectionRange) n.setSelectionRange(...sel); } }
    }
    const typing = () => { const f = document.activeElement; return f && root && root.contains(f) && /^(TEXTAREA|INPUT|SELECT)$/.test(f.tagName); };
    return {
        draw(r) {
            root = r; flash = "";
            if (R) { X.day(R.day); if (Date.now() - R.end > 3600000) { finish(Math.max(R.end, R.act ? R.act.at : 0, R.tech ? R.tech.at : 0)); } else awake(true); }   // left open: it ends when its clock did
            paint(); clearInterval(tick); tick = setInterval(clockNow, 250);
            let q = 0; const off = X.listen((what) => { clearTimeout(q); q = setTimeout(() => { if (root && !typing() && (what !== "day" || seen !== sig())) paint(); }, 60); });   // the day arriving, or another device
            return () => { clearInterval(tick); clearTimeout(q); off(); root = null; document.body.classList.remove("evRun"); };
        }
    };
}
