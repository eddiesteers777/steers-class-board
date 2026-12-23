/* ==========================================
   Anchor Board — Student codes (codes.html, Students > Students > Codes). Eddie, Dec 15 2026.
   Each period's student hub link (to post on Schoology, or show as a QR), who has made their code, when they last
   signed in, who is locked out, and Reset code. Tap a student for their profile: code, last visit and every open
   assignment with how far they got.
   Dec 16: an Arcade switch for each period (Eddie: "Yes" to turning the Arcade off for one class period). On by default.
   Dec 17: Give tokens (Eddie, phase 3: a teacher "give tokens" button). Pick students or the whole class, how many and
   why (a fixed list, so nothing typed reaches a student); each student's tokens show on their row.
   Dec 17: School hours (Eddie: "a lock on all those features other than completing assignments ... at specific times of
   the day ... aligns with my planning calendar"). One window for every period; outside it, and all day with no school
   (weekends, days off on the school year, days marked no school on the week plan), the hub's Arcade, Store and Make it
   yours show with a lock. Off by default. Preview the hub: a made-up student in the Student view frame (peek.html?h=1),
   everything opens and nothing saves.
   Dec 22: a Wardrobe switch for each period, like the Arcade's (Eddie: "close that room off so kids don't get distracted"). Open by default;
   closed, that class can't open the Store or Make it yours. Their games and work stay open (hub op tWard).
   Dec 22: Assign a dive. One standard a period for Depth Finder in the Arcade; it's picked for them when the game opens, and
   the row says who has done a full dive on it since (hub ops tDive, tDiveDone). Practice, never a grade.
   Everything goes through the hub server (functions-hub/, callable "hub"): codes are never readable, not here either.
   Writes nothing to Firestore itself.
========================================== */
import { sharedPeriod, saveSharedPeriod } from "./studentsNav.js?v=8";
import * as H from "./hubWords.js?v=3";
import { blueprintFor } from "./readiness.js?v=1";
import qrcode from "./vendor/qrcode.js?v=1";
import { GIVE_WHY, TOKENS, tokenSvg } from "./storeCore.js?v=1";

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const ICON = {
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
    open: '<path d="M14 3h7v7M21 3l-9 9"/><path d="M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    unlock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.5-2"/>',
    ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    next: '<path d="m9 6 6 6-6 6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8c-2-4-6-4-6-1.5S9 8 12 8zm0 0c2-4 6-4 6-1.5S15 8 12 8z"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M10.8 12.2 20 3M16 7l3 3M14 9l2 2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    way: '<path d="M9 21h6M10 21l.8-11h2.4l.8 11M9.5 10h5M10.5 10V6.5L12 4l1.5 2.5V10M4 7.5l3.4.9M20 7.5l-3.4.9"/>',
    shirt: '<path d="M8 3.5 4 5.8 2.5 10l3.3 1.4V20.5h12.4v-9.1l3.3-1.4L20 5.8l-4-2.3a4 4 0 0 1-8 0z"/>',
    pad: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3"/><circle cx="16" cy="11.5" r=".6"/><circle cx="18" cy="13.5" r=".6"/>',
};
const svg = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + "</svg>";
const iconBtn = (cls, ic, text, fn) => { const b = btn(cls, null, fn); b.innerHTML = svg(ic) + "<span></span>"; b.lastChild.textContent = text; return b; };
const remember = (k, v) => { try { if (v === undefined) return localStorage.getItem("anchorboard-codes-" + k); localStorage.setItem("anchorboard-codes-" + k, v); } catch (e) { return null; } return null; };
const CLS_NAME = { "7th": "7th Grade", "8th": "8th Grade", "8th-acc": "8th Accelerated" };

function qrSvg(text, label) {
    const q = qrcode(0, "M"); q.addData(text); q.make();
    const n = q.getModuleCount(), m = 2, s = n + m * 2;
    let d = ""; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += "M" + (c + m) + " " + (r + m) + "h1v1h-1z";
    const w = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    w.setAttribute("viewBox", "0 0 " + s + " " + s); w.setAttribute("role", "img"); w.setAttribute("aria-label", label || "QR code");
    w.setAttribute("shape-rendering", "crispEdges");
    w.innerHTML = '<rect width="' + s + '" height="' + s + '" fill="#fff"/><path fill="#081B45" d="' + d + '"/>';
    return w;
}

export async function mountCodes(opts = {}) {
    const store = await import("./boardStore.js?v=63");
    const PER = opts.periods || (await import("../data/weeks.js?v=64")).PERIODS, WK = opts.periods ? [] : (await import("../data/weeks.js?v=64")).WEEKS;
    /** The teacher's own name for a class ("Math 7"), for the student page (Dec 21; a new teacher's class ids are c1, c2). */
    const labelOf = (c) => { const w = (WK || []).find((x) => x.classes && x.classes[c]); return w ? String(w.classes[c].label || "").slice(0, 40) : ""; };
    const status = (t, s) => { const n = $("status"); n.textContent = t; n.dataset.state = s || "wait"; };
    const S = { period: [sharedPeriod(""), remember("period")].find((p) => p && PER.some((x) => x[0] === p)) || PER[0][0], links: null, arcOff: null, mpOff: null, wardOff: null, wardErr: null, arcAll: true, dive: {}, diveDone: new Map(), stds: null, divePick: "", hrs: null, hrsEdit: null, hrsErr: "", tp: null, tpEdit: null, tpMsg: "", kids: new Map(), err: "", sure: "", pick: "", work: new Map(), busy: "", give: null };

    PER.forEach(([k]) => { const b = btn(null, k + " period", () => { S.period = k; S.sure = ""; remember("period", k); saveSharedPeriod(k); S.divePick = ""; loadKids(); if (S.dive[k]) loadDive(k); draw(); syncTabs(); }); b.dataset.k = k; $("periodTabs").append(b); });
    const syncTabs = () => [...$("periodTabs").children].forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === S.period)));
    syncTabs();

    const user = await store.ready();
    if (!user) { location.replace("login.html"); return; }
    let call = opts.call;
    if (!call) {
        const { app } = await import("./firebase.js");
        const { getFunctions, httpsCallable } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-functions.js");
        const fn = httpsCallable(getFunctions(app, "us-central1"), "hub", { timeout: 30000 });
        call = async (data) => (await fn(data)).data;
    }
    const why = (e) => {
        const c = String((e && e.code) || "").replace(/^functions\//, "");
        if (c === "not-found" && !/roster|name/i.test(e.message || "")) return "The student codes server isn't on yet. It starts when this update is pushed. Try again in a few minutes.";
        if (c === "internal" || c === "unavailable" || c === "deadline-exceeded") return "Couldn't reach the student codes server. Try again in a minute.";
        return (e && e.message) || "Something went wrong.";
    };

    async function loadLinks() {
        try { const r = await call({ op: "tLinks", pers: PER.map(([p, c]) => [p, c, labelOf(c)]) }); S.links = r.links || {}; S.arcOff = r.arcOff || {}; S.mpOff = r.mpOff || null; S.wardOff = r.wardOff || {}; S.arcAll = r.arcAll !== false; S.dive = r.dive || {}; loadDive(); S.hrs = r.hrs || { on: false, s: "08:00", e: "15:30", yr: false }; S.tp = r.tp || { on: false, nm: "", lock: 0, fails: 0 }; S.err = ""; status("Live", "ok"); }
        catch (e) { S.err = why(e); status("Not connected", "bad"); }
        draw();
    }
    async function loadKids(p = S.period) {
        try { const r = await call({ op: "tKids", per: p }); S.kids.set(p, r.kids || []); }
        catch (e) { if (!S.err) S.err = why(e); }
        if (p === S.period) draw();
    }
    async function loadWork(nm) {
        const k = S.period + "|" + nm; S.work.set(k, null); drawKid();
        try { S.work.set(k, (await call({ op: "tWork", per: S.period, nm })).items || []); } catch (e) { S.work.set(k, { err: why(e) }); }
        drawKid();
    }

    /* ---------- the page ---------- */
    const linkOf = (p) => (S.links && H.okLink(S.links[p]) ? H.hubUrl(location.origin, S.links[p]) : "");
    let kb = "";   // the switch the keyboard was on: the page is drawn again after a save and every 20 seconds, and it stays there
    function draw() {
        const out = $("out"), at = document.activeElement; if (at && at !== document.body) kb = at.classList.contains("cdSw") ? at.getAttribute("aria-label") : ""; out.replaceChildren();
        if (S.err) { const b = el("div", "cdErr"); b.setAttribute("role", "alert"); b.append(el("b", null, "Student codes aren't working yet"), el("span", null, S.err)); b.append(btn("btn ghost", "Try again", () => { S.err = ""; loadLinks(); loadKids(); draw(); })); out.append(b); }
        out.append(linkCard(), arcCard(), wardCard()); if (S.mpOff && blueprintFor((PER.find((x) => x[0] === S.period) || [])[1])) out.append(pathCard()); out.append(hoursCard(), tpCard(), kidsCard());
        if (!kb) return; const sw = [...out.querySelectorAll(".cdSw")].find((b) => b.getAttribute("aria-label") === kb); if (sw && sw.disabled) return; kb = ""; if (sw) sw.focus({ preventScroll: true });   // still saving: when it's done
    }
    function linkCard() {
        const c = el("section", "cdLink"), url = linkOf(S.period), cls = (PER.find((x) => x[0] === S.period) || [])[1];
        const t = el("div", "cdLinkT");
        t.append(el("p", "cdKick", S.period + " period" + (CLS_NAME[cls] || labelOf(cls) ? " · " + (CLS_NAME[cls] || labelOf(cls)) : "")), el("h2", null, "Student link"),
            el("p", "cdSub", "Post this once where your students find their work (Schoology, Google Classroom, Canvas) for " + S.period + " period. Students tap their name and type their own code. It never changes unless you make a new one. On the board: Panels > Student link shows it as a QR for whatever period is up."));
        const box = el("div", "cdUrl"); box.append(el("code", null, url || (S.err ? "Not available" : "Making the link…")));
        t.append(box);
        const row = el("div", "cdBtns");
        const copy = iconBtn("btn go", "copy", "Copy link", async () => { try { await navigator.clipboard.writeText(url); copy.lastChild.textContent = "Copied"; setTimeout(() => { copy.lastChild.textContent = "Copy link"; }, 1600); } catch (e) { copy.lastChild.textContent = "Select and copy the link"; } });
        const open = el("a", "btn ghost"); open.href = url || "#"; open.target = "_blank"; open.rel = "noopener"; open.innerHTML = svg("open") + "<span>Open as a student</span>";
        const big = iconBtn("btn ghost", "qr", "Show QR big", () => bigQr(url));
        [copy, big].forEach((b) => { b.disabled = !url; }); if (!url) open.setAttribute("aria-disabled", "true");
        // Dec 17: a made-up student in a Chromebook or phone frame; everything opens, nothing saves (js/peekPage.js ?h=1)
        const pv = el("a", "btn ghost"); pv.href = "peek.html?h=1"; pv.target = "_blank"; pv.rel = "noopener"; pv.innerHTML = svg("eye") + "<span>Preview the hub</span>";
        pv.title = "See the hub as a made-up student. Everything opens and nothing saves.";
        row.append(copy, open, big, pv); t.append(row);
        if (S.sure === "link") {
            const w = el("div", "cdSure"); w.append(el("span", null, "The old link stops working right away. Post the new one after."));
            w.append(btn("btn danger", "Make a new link", async () => { S.sure = ""; S.busy = "link"; draw(); try { S.links = (await call({ op: "tNew", per: S.period, cls, lb: labelOf(cls) })).links; } catch (e) { S.err = why(e); } S.busy = ""; draw(); }), btn("btn ghost", "Cancel", () => { S.sure = ""; draw(); }));
            t.append(w);
        } else t.append(btn("cdLinkNew", S.busy === "link" ? "Making a new link…" : "Link got shared outside class? Make a new link", () => { S.sure = "link"; draw(); }));
        c.append(t);
        const q = el("div", "cdQr"); if (url) q.append(qrSvg(url, "QR code for the " + S.period + " period student link")); else q.append(el("div", "cdQrWait"));
        c.append(q);
        return c;
    }
    function bigQr(url) {
        const d = $("qrBig"); d.replaceChildren();
        const x = btn("cdX", null, () => d.close()); x.innerHTML = svg("x"); x.setAttribute("aria-label", "Close");
        d.append(x, el("p", "cdKick", S.period + " period"), el("h2", null, "Scan to see your work"), qrSvg(url, "QR code for the student link"), el("p", "cdSub", url.replace(/^https?:\/\//, "").replace(/#.*/, "") + " · tap your name, type your code"));
        d.showModal();
    }
    /* ---------- the Arcade switch for this period ---------- */
    function arcCard() {
        const c = el("section", "cdArc"), ready = !!S.arcOff, on = !ready || !S.arcOff[S.period], busy = S.busy === "arc";
        const ic = el("span", "cdArcIc"); ic.innerHTML = svg("pad");
        const t = el("div", "cdArcT");
        t.append(el("h2", null, "Arcade"), el("p", "cdSub", "Math games on the Student hub. A right answer on the first try earns XP toward character pieces, never grades, coins or levels."));
        const st = el("p", "cdArcSt" + (on ? " on" : ""), !ready ? (S.err ? "Not available" : "Loading…") : busy ? "Saving…" : on ? "On for " + S.period + " period" : "Off for " + S.period + " period. Students stop seeing it the next time their page loads.");
        st.setAttribute("aria-live", "polite");
        t.append(st);
        const sw = btn("cdSw", null, () => setArc(!on)); sw.append(el("i"));
        sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(on)); sw.setAttribute("aria-label", "Arcade for " + S.period + " period");
        sw.disabled = !ready || busy;
        c.append(ic, t, sw);
        // Dec 16: the leaderboards. This period's board shows whenever the Arcade is on; the all-classes one has its own switch.
        const row = el("div", "cdArcRow"), rt = el("div", "cdArcT"), allOn = S.arcAll, busy2 = S.busy === "arcAll";
        rt.append(el("h3", null, "Leaderboard for all your classes"),
            el("p", "cdSub", "Students always see their own period's board. This one ranks every period with the Arcade on. Students see first names, scores and the period."),
            el("p", "cdArcSt" + (allOn ? " on" : ""), !ready ? "" : busy2 ? "Saving…" : allOn ? "On for every period" : "Off. Each period sees only its own board."));
        const sw2 = btn("cdSw", null, () => setArcAll(!allOn)); sw2.append(el("i"));
        sw2.setAttribute("role", "switch"); sw2.setAttribute("aria-checked", String(allOn)); sw2.setAttribute("aria-label", "Leaderboard for all classes");
        sw2.disabled = !ready || busy2;
        row.append(rt, sw2); c.append(row);
        if (ready && on) c.append(diveRow());
        return c;
    }
    /* ---------- the My Path switch for this period (Dec 22), only for a class on the ACAP ---------- */
    function pathCard() {
        const c = el("section", "cdArc cdPath"), on = !S.mpOff[S.period], busy = S.busy === "mp", ic = el("span", "cdArcIc"), t = el("div", "cdArcT"); ic.innerHTML = svg("way");
        const see = el("a", "cdSee", "See it as a student"); see.href = "hub.html?demo&preview&view=path"; see.target = "_blank"; see.rel = "noopener";
        t.append(el("h2", null, "My Path"), el("p", "cdSub", "A 3D lighthouse and islands, one island for each ACAP standard. Each student sees their own readiness from your tests, quizzes, bellringers and assignments, next to their own earlier work. Practice there is kept apart and never changes a grade."), see);
        const st = el("p", "cdArcSt" + (on ? " on" : ""), busy ? "Saving…" : on ? "On for " + S.period + " period" : "Off for " + S.period + " period. Students stop seeing it the next time their page loads."); st.setAttribute("aria-live", "polite"); t.append(st);
        const sw = btn("cdSw", null, () => setPath(!on)); sw.append(el("i")); sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(on)); sw.setAttribute("aria-label", "My Path for " + S.period + " period"); sw.disabled = busy;
        c.append(ic, t, sw); return c;
    }
    async function setPath(on) {
        S.busy = "mp"; draw();
        try { S.mpOff = (await call({ op: "tPath", per: S.period, on })).mpOff || {}; } catch (e) { S.err = why(e); }
        S.busy = ""; draw();
    }
    /* ---------- the Wardrobe switch for this period (Dec 22) ---------- */
    function wardCard() {
        const c = el("section", "cdWard"), p = S.period, games = !(S.arcOff && S.arcOff[p]), ready = !!S.wardOff, on = !ready || !S.wardOff[p], busy = S.busy === "ward", bad = !busy && S.wardErr && S.wardErr.p === p ? S.wardErr.t : "";
        const ic = el("span", "cdArcIc"); ic.innerHTML = svg("shirt");
        const t = el("div", "cdArcT");
        t.append(el("h2", null, "Wardrobe"), el("p", "cdSub", "Close it and this class can't open the Store or Make it yours, but their " + (games ? "games and their work stay" : "work stays") + " open."));
        const st = el("p", "cdArcSt" + (on ? " on" : ""), !ready ? (S.err ? "Not available" : "Loading…") : busy ? "Saving…" : on ? "Open for " + p + " period" : "Closed for " + p + " period. A student who has it open now sees it close within about half a minute.");
        st.setAttribute("aria-live", "polite");
        const msg = el("p", "cdWardMsg", bad); msg.setAttribute("aria-live", "polite"); st.id = "cdWardSt"; msg.id = "cdWardMsg";
        t.append(st, msg);
        const sw = btn("cdSw", null, () => setWard(!on)); sw.append(el("i"));
        sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(on)); sw.setAttribute("aria-label", "Wardrobe for " + p + " period"); sw.setAttribute("aria-describedby", "cdWardSt cdWardMsg");   // read with the switch, a save that failed too
        sw.disabled = !ready || busy;
        c.append(ic, t, sw);
        return c;
    }
    async function setWard(on) {
        const p = S.period; S.busy = "ward"; S.wardErr = null; draw();
        try { S.wardOff = (await call({ op: "tWard", per: p, on })).wardOff || {}; }
        catch (e) { S.wardErr = { p, t: "Didn't save, so it's still " + (on ? "closed" : "open") + ". " + why(e) }; }
        if (S.busy === "ward") S.busy = "";
        draw();
    }
    /* ---------- Assign a dive (Dec 22): one standard for this period's Depth Finder ---------- */
    async function loadDive(p = S.period) {
        if (!S.stds) {
            try { const [{ topicOf }, { DIVE_STDS }] = await Promise.all([import("./findCore.js?v=2"), import("./diveStds.js?v=1")]); S.stds = DIVE_STDS.map((s) => [s, topicOf(s) || s]); } catch (e) { S.stds = null; }
            draw();
        }
        if (!S.dive[p]) return;
        try { const r = await call({ op: "tDiveDone", per: p }); if (S.dive[p]) S.diveDone.set(p, r.kids || []); } catch (e) { S.diveDone.set(p, null); }
        if (p === S.period) draw();
    }
    async function setDive(std) {
        const p = S.period; S.busy = "dive"; draw();
        try { const r = await call({ op: "tDive", per: p, std }); S.diveDone.delete(p); if (r.dive) S.dive[p] = r.dive; else delete S.dive[p]; S.divePick = ""; }
        catch (e) { S.err = why(e); }
        S.busy = ""; draw(); if (S.dive[p]) loadDive(p);
    }
    function diveRow() {
        const p = S.period, row = el("div", "cdDiveRow"), t = el("div", "cdArcT"), dv = S.dive[p], busy = S.busy === "dive", kids = S.diveDone.get(p), cls = (PER.find((x) => x[0] === p) || [])[1], name = (s) => ((S.stds || []).find((x) => x[0] === s) || [s, s])[1];
        t.append(el("h3", null, "Assign a dive"), el("p", "cdSub", "Pick a standard for Depth Finder. It's already chosen when " + p + " period opens the game, and it says it's from you. Practice only, never a grade."));
        const st = el("p", "cdArcSt" + (dv ? " on" : "")); st.setAttribute("aria-live", "polite");
        if (busy) st.textContent = "Saving…"; else if (!dv) st.textContent = "None right now."; else { const n = kids ? kids.filter((k) => k.done).length : 0; st.textContent = dv.s + " " + name(dv.s) + (kids ? ". " + n + " of " + kids.length + " have done it." : ""); }
        t.append(st);
        if (dv && kids && !busy) { const left = kids.filter((k) => !k.done).map((k) => k.nm); if (left.length && left.length < kids.length) t.append(el("p", "cdSub", "Not yet: " + left.join(", "))); }
        const acts = el("div", "cdHrsTimes"), l = el("label", "cdHrsT"), s = el("select"), first = el("option", null, S.stds ? "Pick a standard" : "Loading…"); first.value = ""; s.append(first);
        const mine = cls === "7th" ? "7." : cls === "8th" ? "8." : "", list = (S.stds || []).filter(([x]) => (mine ? x.startsWith(mine) : true)); list.forEach(([x, nm]) => { const o = el("option", null, x + "  " + nm); o.value = x; s.append(o); });
        s.value = S.divePick; s.disabled = busy || !S.stds; s.onchange = () => { S.divePick = s.value; go.disabled = !s.value || (dv && dv.s === s.value); }; l.append(el("span", null, "Standard"), s);
        const go = btn("btn go cdDiveGo", dv ? "Change it" : "Assign", () => { if (S.divePick) setDive(S.divePick); }); go.disabled = busy || !S.divePick || (dv && dv.s === S.divePick); acts.append(l, go);
        if (dv) { const x = btn("btn ghost", "Take it back", () => setDive(null)); x.disabled = busy; acts.append(x); }
        t.append(acts); row.append(t); return row;
    }
    /* ---------- School hours (Dec 17): one window for every period ---------- */
    const hm = (v) => { const m = /^(\d{2}):(\d{2})$/.exec(v || ""); if (!m) return ""; const h = +m[1]; return (h % 12 || 12) + ":" + m[2] + (h < 12 ? " AM" : " PM"); };
    function hoursCard() {
        const c = el("section", "cdHrs"), h = S.hrs, ready = !!h, busy = S.busy === "hrs", ed = S.hrsEdit || (h ? { s: h.s, e: h.e } : { s: "08:00", e: "15:30" });
        const ic = el("span", "cdArcIc"); ic.innerHTML = svg("clock");
        const t = el("div", "cdArcT");
        t.append(el("h2", null, "School hours"), el("p", "cdSub", "Outside these hours, and all day when there's no school, the Arcade, My Path, the Store and Make it yours stay on the Student hub with a lock. Assignments always open."));
        const st = el("p", "cdArcSt" + (h && h.on ? " on" : ""), !ready ? (S.err ? "Not available" : "Loading…") : busy ? "Saving…" : h.on ? "On for every period, " + hm(h.s) + " to " + hm(h.e) + "." : "Off. Everything on the hub is open all the time.");
        st.setAttribute("aria-live", "polite"); t.append(st);
        const sw = btn("cdSw", null, () => saveHours(!(h && h.on))); sw.append(el("i"));
        sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(!!(h && h.on))); sw.setAttribute("aria-label", "School hours lock for every period");
        sw.disabled = !ready || busy;
        c.append(ic, t, sw);
        const row = el("div", "cdArcRow cdHrsRow"), rt = el("div", "cdArcT"), times = el("div", "cdHrsTimes");
        const box = (lab, k) => { const l = el("label", "cdHrsT"), i = el("input"); i.type = "time"; i.value = ed[k]; i.step = 300; i.disabled = !ready || busy;
            i.oninput = () => { S.hrsEdit = Object.assign({}, S.hrsEdit || ed, { [k]: i.value }); S.hrsErr = ""; drawSave(); }; l.append(el("span", null, lab), i); return l; };
        times.append(box("Opens", "s"), box("Closes", "e"));
        const save = btn("btn go cdHrsSave", "Save hours", () => saveHours(h && h.on));
        const drawSave = () => { const e = S.hrsEdit, ok = e && /^\d{2}:\d{2}$/.test(e.s) && /^\d{2}:\d{2}$/.test(e.e) && e.s < e.e;
            save.hidden = !e || !h || (e.s === h.s && e.e === h.e); save.disabled = !ok || busy; msg.textContent = e && !ok ? "Pick an opening time before the closing time." : S.hrsErr || ""; };
        const msg = el("p", "cdHrsMsg"); msg.setAttribute("aria-live", "polite");
        times.append(save);
        rt.append(times, msg, el("p", "cdSub cdHrsDays", yearWords()));
        row.append(rt); c.append(row);
        drawSave();
        return c;
    }
    /* ---------- Teacher sign-in (Dec 18): the teacher's own PIN, to play in class games from any class page ---------- */
    function tpCard() {
        const c = el("section", "cdHrs cdTp"), tp = S.tp, ready = !!tp, busy = S.busy === "tp", ed = S.tpEdit;
        const ic = el("span", "cdArcIc"); ic.innerHTML = svg("key");
        const t = el("div", "cdArcT");
        t.append(el("h2", null, "Teacher sign-in"), el("p", "cdSub", "Your own PIN for Teacher sign-in at the bottom of every class page, and in Vault Raid and Live Arena. You join games as a player, marked Teacher. Nothing you play counts toward leaderboards, tokens or the class boss."));
        const locked = ready && tp.on && (tp.lock === -1 || tp.lock > Date.now());
        const st = el("p", "cdArcSt" + (ready && tp.on && !locked ? " on" : ""), !ready ? (S.err ? "Not available" : "Loading…") : busy ? "Saving…" : locked ? "Locked after too many wrong tries." : tp.on ? "On. You play as " + tp.nm + "." : "Off. No PIN is set.");
        st.setAttribute("aria-live", "polite"); t.append(st);
        c.append(ic, t);
        const row = el("div", "cdArcRow cdHrsRow"), rt = el("div", "cdArcT");
        if (ready && !ed) {
            const acts = el("div", "cdHrsTimes");
            acts.append(btn("btn " + (tp.on ? "ghost" : "go"), tp.on ? "Change PIN or name" : "Set a PIN", () => { S.tpEdit = { nm: tp.nm || "", a: "", b: "" }; S.tpMsg = ""; draw(); }));
            if (locked) acts.append(btn("btn go", "Unlock", () => saveTp({ unlock: true })));
            if (tp.on) acts.append(btn("btn ghost", "Turn off", () => saveTp({ pin: null })));
            acts.querySelectorAll("button").forEach((b) => { b.disabled = busy; });
            rt.append(acts);
        } else if (ready) {
            const f = el("div", "cdHrsTimes");
            const box = (lab, k, kind) => { const l = el("label", "cdHrsT"), i = el("input"); i.value = ed[k]; i.disabled = busy; i.autocomplete = "off";
                if (kind === "pin") { i.type = "password"; i.inputMode = "numeric"; i.maxLength = 8; i.pattern = "[0-9]*"; i.autocomplete = "new-password"; }
                else { i.maxLength = 20; i.placeholder = "Mr. Rivera"; }
                i.oninput = () => { if (kind === "pin") i.value = i.value.replace(/\D/g, "").slice(0, 8); ed[k] = i.value; S.tpMsg = ""; msg.textContent = ""; }; l.append(el("span", null, lab), i); return l; };
            f.append(box("Name students see", "nm"), box("PIN (4 to 8 numbers)", "a", "pin"), box("PIN again", "b", "pin"));
            const save = btn("btn go cdHrsSave", "Save", () => {
                const nm = ed.nm.trim();
                if (nm.length < 2) { S.tpMsg = "Type the name students see, like Mr. Rivera."; draw(); return; }
                if (tp.on && !ed.a && !ed.b) { saveTp({ nm }); return; }   // a new name, same PIN
                if (!/^\d{4,8}$/.test(ed.a)) { S.tpMsg = "Your PIN is 4 to 8 numbers."; draw(); return; }
                if (ed.a !== ed.b) { S.tpMsg = "The two PINs don't match."; draw(); return; }
                saveTp({ pin: ed.a, nm });
            });
            const cancel = btn("btn ghost", "Cancel", () => { S.tpEdit = null; S.tpMsg = ""; draw(); });
            save.disabled = cancel.disabled = busy;
            f.append(save, cancel);
            const msg = el("p", "cdHrsMsg", S.tpMsg || ""); msg.setAttribute("aria-live", "polite");
            rt.append(f, msg, el("p", "cdSub cdHrsDays", tp.on ? "Leave the PIN boxes empty to keep your PIN and change only the name. A new PIN signs you out on every device." : "Pick numbers that aren't all the same or in a row. Only a scrambled copy is kept, so nobody can read it back."));
        }
        if (ready && !ed && S.tpMsg) { const m = el("p", "cdHrsMsg", S.tpMsg); m.setAttribute("aria-live", "polite"); rt.append(m); }
        row.append(rt); c.append(row);
        return c;
    }
    async function saveTp(d) {
        S.busy = "tp"; draw();
        try { S.tp = (await call(Object.assign({ op: "tPin" }, d))).tp; S.tpEdit = null; S.tpMsg = ""; }
        catch (x) { S.tpMsg = "Didn't save. " + why(x); }
        S.busy = ""; draw();
    }
    let YEAR = null;   // the school year the hours go with: the teacher's saved one (and the Calera account's), else none
    async function yearFor() {
        if (YEAR) return YEAR;
        try {
            const [{ SCHOOL_YEAR, CAL_SOURCE }, { PACK }] = await Promise.all([import("./schoolCal.js?v=59"), import("../data/weeks.js?v=64")]);
            if (!(CAL_SOURCE === "saved" || PACK === "calera")) return (YEAR = { yr: null });
            const off = (SCHOOL_YEAR.events || []).filter((x) => x[2] === "off" || x[2] === "work").map((x) => [x[0], x[1]]);
            YEAR = { yr: { first: SCHOOL_YEAR.first, last: SCHOOL_YEAR.last, off } };
        } catch (e) { YEAR = { yr: null }; }
        return YEAR;
    }
    const yearWords = () => "Locked all day: " + (YEAR && YEAR.yr ? "weekends, days off on your school year, and days you mark no school on the week plan." : "weekends and days you mark no school on the week plan. Save your school year in Settings to add holidays and breaks.");
    yearFor().then(() => { const n = document.querySelector(".cdHrsDays"); if (n) n.textContent = yearWords(); });   // text only: a redraw would close an open menu
    async function saveHours(on) {
        const e = S.hrsEdit || { s: S.hrs.s, e: S.hrs.e };
        S.busy = "hrs"; draw();
        try {
            const { yr } = await yearFor(), tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
            S.hrs = (await call({ op: "tHours", on: !!on, s: e.s, e: e.e, tz, yr })).hrs; S.hrsEdit = null;
        } catch (x) { S.hrsErr = "Didn't save. " + why(x); }
        S.busy = ""; draw();
    }
    async function setArcAll(on) {
        S.busy = "arcAll"; draw();
        try { S.arcAll = (await call({ op: "tArcadeAll", on })).arcAll !== false; }
        catch (e) { S.err = why(e); }
        S.busy = ""; draw();
    }
    async function setArc(on) {
        S.busy = "arc"; draw();
        try { S.arcOff = (await call({ op: "tArcade", per: S.period, on })).arcOff || {}; }
        catch (e) { S.err = why(e); }
        S.busy = ""; draw();
    }
    function kidsCard() {
        const c = el("section", "cdKids"), list = S.kids.get(S.period);
        const head = el("div", "cdKidsH");
        const made = (list || []).filter((k) => k.set).length, locked = (list || []).filter((k) => k.lock).length;
        head.append(el("h2", null, "Students"), el("span", "cdCount", list ? made + " of " + list.length + " made a code" + (locked ? " · " + locked + " locked" : "") : "Loading…"));
        if (list && list.length) head.append(iconBtn("btn go sm cdGiveBtn", "gift", "Give tokens", () => openGive([])));
        c.append(head);
        if (!list) { const sk = el("div", "pgSkel"); sk.setAttribute("aria-hidden", "true"); sk.append(el("i"), el("i")); c.append(sk); return c; }
        if (!list.length) { c.append(el("p", "cdSub", "No roster for " + S.period + " period yet. Add one on the Rosters page.")); return c; }
        const q = ($("sxFindIn") && $("sxFindIn").value || "").trim().toLowerCase();
        const ul = el("ul", "cdList");
        list.filter((k) => !q || k.nm.toLowerCase().includes(q)).forEach((k) => {
            const li = el("li", "cdRow" + (k.lock ? " locked" : k.set ? " set" : ""));
            const who = btn("cdWho", null, () => openKid(k.nm)); who.append(el("b", null, k.nm), el("small", null, k.lastAt ? "Last signed in " + H.whenWords(k.lastAt) : k.resetAt && !k.set ? "Code reset " + H.whenWords(k.resetAt) : "Hasn't signed in yet"));
            const st = el("span", "cdSt"); st.innerHTML = svg(k.lock ? "lock" : k.set ? "ok" : "next"); st.append(document.createTextNode(k.lock ? (k.lock === -1 ? "Locked until reset" : "Locked for now") : k.set ? "Code made" : "No code yet"));
            const tk = el("span", "cdTk"); tk.title = (k.tk || 0) + " tokens"; tk.innerHTML = tokenSvg(16); tk.append(el("b", null, String(k.tk || 0)));
            li.append(who, tk, st, resetBtn(k));
            ul.append(li);
        });
        c.append(ul);
        c.append(el("p", "cdHelp", "Unlock lets a locked student try their same code again right away. Reset clears the code and signs that student out on every Chromebook, and next time they make a new code. Nobody can see a code, you included."));
        return c;
    }
    function resetBtn(k) {
        const key = S.period + "|" + k.nm;
        if (!k.set && !k.lock) return el("span", "cdNone");
        if (S.sure === key) {
            const w = el("span", "cdSureRow");
            w.append(btn("btn danger sm", "Reset " + k.nm, () => doReset(k.nm)), btn("btn ghost sm", "Cancel", () => { S.sure = ""; draw(); drawKid(); }));
            return w;
        }
        const reset = iconBtn("btn ghost sm cdReset", "reset", S.busy === key ? "Resetting…" : "Reset code", () => { S.sure = key; draw(); drawKid(); });
        if (!k.lock || !k.set) return reset;
        const w = el("span", "cdActs");
        w.append(iconBtn("btn go sm cdUnlock", "unlock", S.busy === key + "|u" ? "Unlocking…" : "Unlock", () => doUnlock(k.nm)), reset);
        return w;
    }
    async function doUnlock(nm) {
        const key = S.period + "|" + nm; S.sure = ""; S.busy = key + "|u"; draw(); drawKid();
        try { await call({ op: "tUnlock", per: S.period, nm }); await loadKids(); }
        catch (e) { S.err = why(e); }
        S.busy = ""; draw(); drawKid();
    }
    async function doReset(nm) {
        const key = S.period + "|" + nm; S.sure = ""; S.busy = key; draw(); drawKid();
        try { await call({ op: "tReset", per: S.period, nm }); await loadKids(); }
        catch (e) { S.err = why(e); }
        S.busy = ""; draw(); drawKid();
    }

    /* ---------- one student's profile ---------- */
    function openKid(nm) { S.pick = nm; const d = $("kid"); drawKid(); if (!d.open) d.showModal(); if (!S.work.has(S.period + "|" + nm)) loadWork(nm); }
    function drawKid() {
        const d = $("kid"); if (!S.pick) return;
        const k = (S.kids.get(S.period) || []).find((x) => x.nm === S.pick) || { nm: S.pick };
        d.replaceChildren();
        const x = btn("cdX", null, () => d.close()); x.innerHTML = svg("x"); x.setAttribute("aria-label", "Close");
        const top = el("header", "cdKidH"); top.append(el("p", "cdKick", S.period + " period"), el("h2", null, k.nm)); d.append(x, top);
        const facts = el("dl", "cdFacts");
        const f = (a, b) => { facts.append(el("dt", null, a), el("dd", null, b)); };
        f("Code", k.lock ? (k.lock === -1 ? "Locked until you reset it" : "Locked for now (too many wrong tries)") : k.set ? "Made " + H.whenWords(k.setAt) : "Not made yet");
        f("Last signed in", k.lastAt ? H.whenWords(k.lastAt) : "Never");
        if (k.fails && !k.lock) f("Wrong tries", String(k.fails));
        d.append(facts);
        f("Tokens", String(k.tk || 0));
        const r = el("div", "cdKidBtns"); r.append(resetBtn(k), iconBtn("btn ghost sm", "gift", "Give tokens", () => { d.close(); openGive([k.nm]); })); d.append(r);
        d.append(el("h3", null, "Open assignments"));
        const w = S.work.get(S.period + "|" + k.nm);
        if (w == null) d.append(el("p", "cdSub", "Loading…"));
        else if (w.err) d.append(el("p", "cdSub", w.err));
        else if (!w.length) d.append(el("p", "cdSub", "Nothing open for " + k.nm + " right now."));
        else {
            const ul = el("ul", "cdWork");
            w.forEach((it) => { const s = H.statusWords(it), due = H.dueWords(it.due), li = el("li", "s-" + s.tone + (due.late && it.st !== "done" ? " late" : ""));
                const t = el("div"); t.append(el("b", null, it.t), el("small", null, it.ty + (due.text ? " · " + due.text : "")));
                li.append(t, el("span", "cdWst", s.text)); ul.append(li); });
            d.append(ul);
        }
        d.append(el("p", "cdHelp", "What " + H.firstName(k.nm) + " sees on their own page. Scores show only after you release them."));
    }
    /* ---------- Give tokens (Dec 17) ---------- */
    const giveBox = el("dialog", "pgKid cdKid cdGive"); giveBox.setAttribute("aria-label", "Give tokens"); document.body.append(giveBox);
    giveBox.addEventListener("close", () => { S.give = null; });
    function openGive(nms) { S.give = { per: S.period, nms: new Set(nms), n: 2, why: GIVE_WHY[0], busy: false, msg: "", done: "" }; drawGive(); if (!giveBox.open) giveBox.showModal(); }
    function drawGive() {
        const g = S.give; if (!g) return;
        const list = (S.kids.get(g.per) || []).map((k) => k.nm), all = list.length > 0 && list.every((nm) => g.nms.has(nm));
        giveBox.replaceChildren();
        const x = btn("cdX", null, () => giveBox.close()); x.innerHTML = svg("x"); x.setAttribute("aria-label", "Close");
        const top = el("header", "cdKidH"); top.append(el("p", "cdKick", g.per + " period"), el("h2", null, "Give tokens"));
        giveBox.append(x, top);
        const chip = (on, text, fn, cls) => { const b = btn("cdChip" + (on ? " on" : "") + (cls ? " " + cls : ""), text, fn); b.setAttribute("aria-pressed", String(on)); return b; };
        const sec = (t) => { giveBox.append(el("h3", "cdGiveH", t)); const w = el("div", "cdChips"); giveBox.append(w); return w; };
        const who = sec("Who");
        who.append(chip(all, "Whole class", () => { g.nms = all ? new Set() : new Set(list); g.done = ""; drawGive(); }, "all"));
        list.forEach((nm) => who.append(chip(g.nms.has(nm), nm, () => { if (g.nms.has(nm)) g.nms.delete(nm); else g.nms.add(nm); g.done = ""; drawGive(); })));
        const how = sec("How many each");
        [1, 2, 5, 10].forEach((n) => how.append(chip(g.n === n, String(n), () => { g.n = n; g.done = ""; drawGive(); })));
        const why = sec("Why (students see this)");
        GIVE_WHY.forEach((w) => why.append(chip(g.why === w, w, () => { g.why = w; g.done = ""; drawGive(); })));
        const foot = el("div", "cdGiveFoot"), count = g.nms.size;
        if (g.msg) foot.append(el("p", "cdGiveMsg bad", g.msg));
        if (g.done) foot.append(el("p", "cdGiveMsg ok", g.done));
        const go = iconBtn("btn go cdGiveGo", "gift", g.busy ? "Giving…" : count ? "Give " + g.n + (g.n === 1 ? " token" : " tokens") + " to " + (all ? "the whole class" : count === 1 ? [...g.nms][0] : count + " students") : "Pick students first", doGive);
        go.disabled = g.busy || !count;
        foot.append(go);
        giveBox.append(foot, el("p", "cdHelp", "Students see it the next time they open their page, with the reason. Up to " + TOKENS.giveMax + " at a time. Tokens buy looks only in their Store (titles, auras and pets), never points."));
    }
    async function doGive() {
        const g = S.give; if (!g || g.busy || !g.nms.size) return;
        g.busy = true; g.msg = ""; drawGive();
        try {
            const r = await call({ op: "tGive", per: g.per, nms: [...g.nms], n: g.n, why: g.why });
            if (S.give !== g) return;
            g.done = "Given: " + r.n + (r.n === 1 ? " token" : " tokens") + " to " + (r.given === 1 ? [...g.nms][0] : r.given + " students") + ".";
            await loadKids(g.per);
        } catch (e) { if (S.give === g) g.msg = why(e); }
        g.busy = false; if (S.give === g) drawGive();
    }
    $("kid").addEventListener("close", () => { S.pick = ""; if (S.sure && S.sure.indexOf(S.period + "|") === 0) { S.sure = ""; draw(); } });
    document.addEventListener("input", (e) => { if (e.target && e.target.id === "sxFindIn") draw(); });

    draw();
    loadLinks(); loadKids();
    // During class a student can lock themselves out while this page is open: look again every 20 seconds.
    setInterval(() => { if (!document.hidden && !S.busy && !S.sure && !S.err && !(document.activeElement && document.activeElement.tagName === "SELECT")) loadKids(); }, 20e3);
}
