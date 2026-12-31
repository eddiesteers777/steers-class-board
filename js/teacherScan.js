/* ==========================================
   Anchor Board — Teacher scan (the "Scan with my phone" tab of Student Work, work.html). Dec 3, 2026.
   Eddie: "if I do it on my phone as the teacher, could you just make it quick and efficient for me to do? I could
   select their name and then scan and then quickly select the assignment it is then move on to the next kid."
   "Save it as the photo. The stacks are usually mixed with all of their assignments from different days from that week."

   Tap a name, the camera takes the picture by itself (paper found, straightened, letter shape, turned; saved as the
   photo, no clean-up), tap which assignment it is (this period's assignments this week and last, or a new one), then
   the camera opens again for the back of that paper and saves it with no tap (Done: one-sided skips it), then waits
   for the next paper; Next student goes back to the names. Each page is filed into Student Work at
   once, matched to that name, through the same code as the students' own scans (js/workPage.js).
   Private: teacher/{uid}/work/... only.
========================================== */
import { openCamera, stopCamera, blockedHtml, mountPreview, useHalves, finish, PAGE, SIDE } from "./scanCam.js?v=16";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const errOf = (e) => (e && e.code) || (e && e.message) || "connection";

/**
 * ctx: { host, periods: [[key, label]], period(), setPeriod(k), roster(per), sets(per, fromIso) -> index entries on or
 *        after fromIso (newest first), full(ids) -> sets, newSet(meta) -> set (saved with its first page),
 *        addPage(set, who, page) -> pid, removePage(set, pid), todayIso(), fmtDate(iso), status(t, s), open(set) }
 */
export function mountPhoneScan(ctx) {
    const S = { sets: [], cam: null, pv: null, last: null, busy: false, from: "", seen: new Set() };   // seen: page 1s filed by their code since the page opened
    const host = ctx.host;
    const card = (...kids) => { host.replaceChildren(...kids); host.scrollIntoView({ block: "start" }); };   // the scan, not the page header, at the top of a phone screen
    // the Monday of last week: papers handed in late, or on Monday for last week, still find their assignment
    const fromIso = () => { const d = new Date(ctx.todayIso() + "T12:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 7); return d.toLocaleDateString("en-CA"); };
    const pagesOf = (who) => S.sets.reduce((n, s) => n + (s.pages || []).filter((p) => !p.gone && p.s === who).length, 0);
    const bar = (title, sub, ...right) => { const h = el("div", "ps-bar"), l = el("div", "ps-what"); l.append(el("b", null, title), el("span", null, sub)); h.append(l, ...right); return h; };

    function stopCam() { if (S.pv) S.pv.stop(); S.pv = null; if (S.cam) stopCamera(S.cam); S.cam = null; }

    /** This period's assignments from last Monday on, with their pages (for the counts and for filing). */
    async function load() {
        S.from = fromIso();
        const ids = ctx.sets(ctx.period(), S.from).map((m) => m.id);
        S.sets = ids.length ? (await ctx.full(ids)).filter(Boolean) : [];
        S.sets.sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(a.title).localeCompare(String(b.title)));
    }

    /* ---------- 1. the names ---------- */
    async function names(loadFirst = true) {
        stopCam(); S.count = 0;
        if (loadFirst) { host.replaceChildren(el("p", "ps-note", "Loading…")); try { await load(); } catch (e) { ctx.status("Could not load (" + errOf(e) + ")", "bad"); } }
        const per = ctx.period(), kids = ctx.roster(per), wrap = el("div", "ps");
        wrap.append(el("h2", "ps-h", "Scan papers with your phone"));
        const tabs = el("div", "ps-chips"); tabs.setAttribute("role", "group"); tabs.setAttribute("aria-label", "Period");
        for (const [k, label] of ctx.periods) { const b = btn("ps-chip", k, () => { ctx.setPeriod(k); S.last = null; names(); }); b.title = label; b.setAttribute("aria-pressed", String(k === per)); tabs.append(b); }
        if (ctx.anyCodes && ctx.anyCodes()) {   // Dec 31: papers printed as named copies say whose they are
            const go = btn("btn go ps-big", "Scan papers with codes", () => coded()); go.id = "psCoded";
            wrap.append(go, el("p", "ps-lead", "Named copies: just hold up one page after another, any student, any order. Each files itself."), el("h3", "ps-sub", "No code on the paper?"));
        }
        wrap.append(tabs, el("p", "ps-lead", "Tap a name, hold up one paper, and tap which assignment it is. Then flip it over: the back saves by itself. Tap Done for a one-sided paper."));
        if (S.last) wrap.append(undoLine());
        if (!kids.length) wrap.append(el("p", "ps-note err", "There is no class list for " + per + " period. Add it in Students first."));
        const grid = el("div", "ps-names");
        for (const k of kids) {
            const n = pagesOf(k), b = btn("ps-name" + (n ? " done" : ""), null, () => camera(k));
            b.append(el("b", null, k), el("span", null, n ? "✓ " + n + (n === 1 ? " page" : " pages") + " this week" : "none yet"));
            b.dataset.name = k; grid.append(b);
        }
        wrap.append(grid, el("p", "ps-mute", "Counts are pages filed in this school week and last week (since " + ctx.fmtDate(S.from) + ")."));
        card(wrap);
    }

    /* ---------- 2. the camera ----------
       Dec 3, Eddie: "when it doesn't make me hit a button that says scan another it just assumes and gets ready for
       another one and if it is just a one sided paper I can hit done." He chose "expect the back": after a front is
       filed the camera opens again for its back and saves it with no tap; "Done: one-sided" skips the back.
       mode: "" (first paper for this student), "back" (the back of S.last's paper), "next" (the next paper).
       After a picture the same side is still in view, so "back" and "next" wait for the paper to change first. */
    async function camera(who, mode = "") {
        if (S.pv) S.pv.stop(); S.pv = null;
        const into = mode === "back" && S.last ? S.last.set : null; if (mode === "back" && !into) mode = "next";
        const wrap = el("div", "ps"), pvHost = el("div", "ps-pv"), take = btn("btn go ps-big", "Take picture"), note = el("p", "ps-note");
        take.id = "psSnap"; take.disabled = true; note.setAttribute("role", "status");
        const sub = into ? "Flip it over: the back of " + into.title : mode === "next" ? "Next paper" : "Hold up one paper";
        wrap.append(bar(who, sub, btn("btn ps-change", "Back to names", () => names(false))));
        if (S.last && S.last.who === who && mode) wrap.append(undoLine(() => camera(who)));
        wrap.append(pvHost, take, note);
        const acts = el("div", "ps-acts");
        if (into) { const d = btn("btn ps-big", "Done: one-sided", () => camera(who, "next")); d.id = "psDone"; acts.append(d); }
        if (mode) { const n = btn("btn ps-big", "Next student", () => names(false)); n.id = "psNext"; acts.append(n); }
        if (mode) wrap.append(acts);
        card(wrap);
        if (!S.cam) {
            note.textContent = "Starting the camera…";
            try { S.cam = await openCamera(); }
            catch (e) { note.textContent = ""; const b = el("div"); b.innerHTML = blockedHtml(e); pvHost.replaceChildren(b); return; }
            if (!host.contains(pvHost)) { stopCam(); return; }   // left while it started
            note.textContent = "";
        }
        const weak = useHalves(S.cam);
        const go = async (how) => {
            if (take.disabled && how !== "auto") return;
            take.disabled = true; acts.querySelectorAll("button").forEach((x) => { x.disabled = true; }); note.textContent = "Taking the picture…"; note.classList.remove("err");
            let shot;
            try { shot = await S.pv.snap(how); S.pv.stop(); }
            catch (err) { note.textContent = "The picture did not work (" + (err.name || err) + "). Try again."; note.classList.add("err"); take.disabled = false; acts.querySelectorAll("button").forEach((x) => { x.disabled = false; }); S.pv.resume(); return; }
            if (!into) return pick(who, shot, mode);
            if (shot.meta && shot.meta.sideways) return check(who, shot, into);   // on its side: turn it before saving
            if (await save(into, who, shot, note)) return camera(who, "next");     // the back: saved with no tap
            check(who, shot, into);                                               // not saved (Wi-Fi): keep the picture, tap to try again
        };
        S.pv = mountPreview(pvHost, S.cam, { aspect: weak ? SIDE : PAGE, label: weak ? "Paper sideways: top of the page on the left" : "Hold the paper here", photoOnly: true,
            waitChange: into ? "Flip the paper over for its back" : mode === "next" ? "Show the next paper" : "",
            onReady: () => { take.disabled = false; }, onAuto: () => go("auto") });
        take.onclick = () => go("button");
    }
    /* ---------- the camera, for papers with a scan code (Dec 31) ----------
       Eddie: "make it easy, seamless … only a few clicks". The code on the page names the student and the paper, so a page
       is one hold-up and no taps: it files, says whose it was, and waits for the page to change. A page whose code will
       not read (or a spare copy) asks for the name, then goes back to the camera. */
    async function coded(say = "") {
        if (S.pv) S.pv.stop(); S.pv = null;
        const wrap = el("div", "ps"), pvHost = el("div", "ps-pv"), take = btn("btn go ps-big", "Take picture"), note = el("p", "ps-note");
        take.id = "psSnap"; take.disabled = true; note.setAttribute("role", "status");
        wrap.append(bar("Papers with codes", S.count ? S.count + (S.count === 1 ? " page filed" : " pages filed") : "Hold up one page", btn("btn ps-change", "Done", () => { S.count = 0; names(); })));
        if (S.last) wrap.append(undoLine(() => { S.count = Math.max(0, (S.count || 0) - 1); coded(); }));
        wrap.append(pvHost, take, note); card(wrap); note.textContent = say;
        if (!S.cam) {
            note.textContent = "Starting the camera…";
            try { S.cam = await openCamera(); }
            catch (e) { note.textContent = ""; const b = el("div"); b.innerHTML = blockedHtml(e); pvHost.replaceChildren(b); return; }
            if (!host.contains(pvHost)) { stopCam(); return; }
            note.textContent = "";
        }
        const weak = useHalves(S.cam);
        const go = async (how) => {
            if (take.disabled && how !== "auto") return;
            take.disabled = true; note.textContent = "Reading the code…"; note.classList.remove("err");
            let shot, hit;
            try { shot = await S.pv.snap(how); S.pv.stop(); hit = await ctx.readCode(shot.out.url); }
            catch (err) { note.textContent = "The picture did not work (" + (err.name || err) + "). Try again."; note.classList.add("err"); take.disabled = false; S.pv.resume(); return; }
            const id = hit.ok && hit.first ? [hit.run, hit.per, hit.name, hit.title].join("|") : "";   // the same page 1 shown again is not filed twice
            if (id && S.seen.has(id)) { coded("Already saved: " + hit.name + ", page 1. Show the next page."); return; }
            if (hit.ok && hit.name) { if (hit.turn) shot = await finish({ ...shot, spin: ((shot.spin || 0) + hit.turn) % 4 }); return fileCoded(shot, hit, hit.name, note, take); }
            whose(shot, hit);
        };
        S.pv = mountPreview(pvHost, S.cam, { aspect: weak ? SIDE : PAGE, label: weak ? "Paper sideways: top of the page on the left" : "Hold the page here", photoOnly: true,
            waitChange: S.last ? "Show the next page" : "", awayOk: true, onReady: () => { take.disabled = false; }, onAuto: () => go("auto") });
        take.onclick = () => go("button");
    }
    async function fileCoded(shot, hit, who, note, take) {
        let set = null;
        try { set = await ctx.codedSet(hit); } catch (e) { note.textContent = "Could not open the assignment (" + errOf(e) + "). Tap to try again."; note.classList.add("err"); if (take) take.disabled = false; if (S.pv) S.pv.resume(); return false; }
        if (await save(set, who, shot, note)) { S.count = (S.count || 0) + 1; if (hit.first && hit.name) S.seen.add(S.last.id = [hit.run, hit.per, hit.name, hit.title].join("|")); coded(); return true; }
        whose(shot, hit, who); return false;   // not saved (Wi-Fi): keep the picture, tap to try again
    }
    /** The code didn't give a name: the picture, and the class list to tap. */
    function whose(shot, hit, was = "") {
        const why = was ? "Not saved. Check the Wi-Fi, then tap " + was + " again." : hit.ok ? "A spare copy: whose is it?" : hit.why === "unknown" ? "This code is from a print that isn't saved. Whose is it?" : "No code could be read. Whose is it?";
        const wrap = shotView("Whose paper is this?", shot, hit.ok ? hit.title : "", (s) => whose(s, hit, was), () => coded());
        wrap.classList.add("ps-pick"); wrap.append(el("h3", "ps-sub", why));
        const note = el("p", "ps-note"), per = hit.per || ctx.period(), grid = el("div", "ps-names");
        if (!hit.ok) { const tabs = el("div", "ps-chips"); for (const [k] of ctx.periods) { const b = btn("ps-chip", k, () => { ctx.setPeriod(k); whose(shot, hit); }); b.setAttribute("aria-pressed", String(k === per)); tabs.append(b); } wrap.append(tabs); }
        for (const k of ctx.roster(per)) grid.append(btn("ps-name", k, async () => { if (S.busy) return; if (hit.ok) return fileCoded(shot, hit, k, note); await load().catch(() => {}); pick(k, shot, "", () => { S.count = (S.count || 0) + 1; coded(); }); }));
        const skip = btn("btn ps-big", "Skip this page", () => coded()); skip.id = "psSkip";
        wrap.append(grid, skip, note); card(wrap);
    }

    /** "Saved Ava R.: Warm-up, page 2. Undo". On the camera, after Undo the paper in view is taken as a new paper
     *  (a wrong assignment, or the next paper that was saved as a back), so it asks which assignment it is. */
    function undoLine(after = null) {
        const u = el("div", "ps-undo"), L = S.last;
        u.append(el("span", null, "Saved " + L.who + ": " + L.set.title + ", page " + L.page + "."));
        const b = btn("btn ps-undo-b", "Undo", async () => {
            b.disabled = true;
            try { await ctx.removePage(L.set, L.pid); S.seen.delete(L.id); if (S.last === L) S.last = null; ctx.status("Removed", "ok"); if (after) after(); else names(false); }
            catch (er) { b.disabled = false; ctx.status("Could not undo (" + errOf(er) + ")", "bad"); }
        });
        b.id = "psUndo"; u.append(b);
        return u;
    }

    /** The picture, with Turn left / Turn right and Retake; `actions` below it. */
    function shotView(who, shot, sub, redraw, retake) {
        const wrap = el("div", "ps");
        wrap.append(bar(who, sub, btn("btn ps-change", "Back to names", () => names(false))));
        if (shot.meta && shot.meta.sideways) wrap.append(el("div", "scverdict warn ps-side", "This page is on its side. Tap ↺ Turn left or Turn right ↻ to stand it up."));
        const img = el("img", "scshot ps-shot"); img.src = shot.out.url; img.alt = "The paper for " + who; wrap.append(img);
        const fix = el("div", "ps-acts small");
        const turn = (q, text) => { const b = btn("btn", text, async () => { fix.querySelectorAll("button").forEach((x) => { x.disabled = true; }); redraw(await finish({ ...shot, spin: ((shot.spin || 0) + q) % 4 })); }); b.dataset.turn = String(q); return b; };
        const r = btn("btn", "Retake", retake); r.id = "psRetake";
        fix.append(turn(3, "↺ Turn left"), turn(1, "Turn right ↻"), r);
        wrap.append(fix);
        return wrap;
    }
    async function save(set, who, shot, note) {
        S.busy = true; note.textContent = "Saving…"; note.classList.remove("err");
        try {
            const pid = await ctx.addPage(set, who, { img: shot.out.url, w: shot.out.w, h: shot.out.h, bytes: shot.out.bytes });
            if (!S.sets.includes(set)) S.sets.unshift(set);
            const page = set.pages.filter((p) => !p.gone && p.s === who).length;
            S.last = { who, set, pid, page }; ctx.status("Saved", "ok"); return true;
        } catch (e) { note.textContent = "Not saved (" + errOf(e) + "). Check the Wi-Fi and tap again."; note.classList.add("err"); ctx.status("Could not save (" + errOf(e) + ")", "bad"); return false; }
        finally { S.busy = false; }
    }

    /* ---------- 3. which assignment is it? ---------- */
    function pick(who, shot, mode = "", then = null) {
        const wrap = shotView(who, shot, "Which assignment is this?", (s) => pick(who, s, mode, then), () => (then ? coded() : camera(who, mode)));
        wrap.classList.add("ps-pick");   // a smaller picture, so the assignments show without scrolling
        const note = el("p", "ps-note"); note.setAttribute("role", "status");
        wrap.append(el("h3", "ps-sub", "Which assignment is this?"));
        const list = el("div", "ps-list");
        const file = async (b, getSet) => {
            if (S.busy) return; list.querySelectorAll("button").forEach((x) => { x.disabled = true; });
            let set = null; try { set = await getSet(); } catch (e) { note.textContent = "Could not start it (" + errOf(e) + ")."; note.classList.add("err"); }
            if (set && await save(set, who, shot, note)) return then ? then() : camera(who, "back");
            list.querySelectorAll("button").forEach((x) => { x.disabled = false; });
        };
        if (!S.sets.length) list.append(el("p", "ps-mute", "No assignments for " + ctx.period() + " period since " + ctx.fmtDate(S.from) + ". Add one below."));
        for (const set of S.sets) {
            const has = (set.pages || []).filter((p) => !p.gone && p.s === who).length;
            const b = btn("ps-asg", null); b.append(el("b", null, set.title), el("span", null, ctx.fmtDate(set.date) + (has ? " · " + who + " has " + has + (has === 1 ? " page" : " pages") + " here" : "")));
            b.onclick = () => file(b, async () => set); list.append(b);
        }
        // a new one, right here
        const box = el("details", "ps-new"), sum = el("summary", null, "+ New assignment"), title = el("input"), date = el("input"), kind = el("select"), go = btn("btn go", "Save to the new assignment");
        title.type = "text"; title.id = "psTitle"; title.placeholder = "Example: Triangle Angle Sum exit ticket"; title.autocomplete = "off";
        date.type = "date"; date.id = "psDate"; date.value = ctx.todayIso();
        kind.id = "psKind"; for (const [v, t] of [["graded", "To grade"], ["kept", "Keep on file, not graded"]]) { const o = el("option", null, t); o.value = v; kind.append(o); }
        const lab = (text, f) => { const l = el("label", "ps-field"); l.append(el("span", null, text), f); return l; };
        go.id = "psNewGo";
        go.onclick = () => { const t = title.value.trim(); if (!t) { title.focus(); note.textContent = "Give it a name first."; return; } file(go, () => ctx.newSet({ title: t, period: ctx.period(), date: date.value || ctx.todayIso(), kind: kind.value })); };
        title.onkeydown = (e) => { if (e.key === "Enter") go.click(); };
        const row = el("div", "ps-row2"); row.append(lab("Date on the paper", date), lab("What it is", kind));
        box.append(sum, lab("Assignment", title), row, go); list.append(box);
        wrap.append(list, note);
        card(wrap);
    }
    /** The back of a paper: straight into the same assignment. */
    function check(who, shot, into) {
        const wrap = shotView(who, shot, "Back of: " + into.title, (s) => check(who, s, into), () => camera(who, "back"));
        const note = el("p", "ps-note"); note.setAttribute("role", "status");
        const ok = btn("btn go ps-big", "Save the back", async () => { if (S.busy) return; ok.disabled = true; if (await save(into, who, shot, note)) camera(who, "next"); else ok.disabled = false; });
        ok.id = "psSaveBack"; wrap.append(ok, note); card(wrap);
    }

    return { draw: () => names(), stop: () => stopCam(),
        codes: () => { if (!S.cam && host.querySelector(".ps-names") && !host.querySelector(".ps-shot, #psCoded")) names(false); } };   // the prints loaded after the names were drawn: show the button
}
