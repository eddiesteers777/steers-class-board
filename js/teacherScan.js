/* ==========================================
   Anchor Board — Teacher scan (the "Scan with my phone" tab of Student Work, work.html). Dec 3, 2026.
   Eddie: "if I do it on my phone as the teacher, could you just make it quick and efficient for me to do? I could
   select their name and then scan and then quickly select the assignment it is then move on to the next kid."
   "Save it as the photo. The stacks are usually mixed with all of their assignments from different days from that week."

   Tap a name, the camera takes the picture by itself (paper found, straightened, letter shape, turned; saved as the
   photo, no clean-up), tap which assignment it is (this period's assignments this week and last, or a new one), then
   Back of this paper / Another paper for the same student / Next student. Each page is filed into Student Work at
   once, matched to that name, through the same code as the students' own scans (js/workPage.js).
   Private: teacher/{uid}/work/... only.
========================================== */
import { openCamera, stopCamera, blockedHtml, mountPreview, useHalves, finish, PAGE, SIDE } from "./scanCam.js?v=14";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; if (fn) b.onclick = fn; return b; };
const errOf = (e) => (e && e.code) || (e && e.message) || "connection";

/**
 * ctx: { host, periods: [[key, label]], period(), setPeriod(k), roster(per), sets(per, fromIso) -> index entries on or
 *        after fromIso (newest first), full(ids) -> sets, newSet(meta) -> set (saved with its first page),
 *        addPage(set, who, page) -> pid, removePage(set, pid), todayIso(), fmtDate(iso), status(t, s), open(set) }
 */
export function mountPhoneScan(ctx) {
    const S = { sets: [], cam: null, pv: null, last: null, busy: false, from: "" };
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
        stopCam();
        if (loadFirst) { host.replaceChildren(el("p", "ps-note", "Loading…")); try { await load(); } catch (e) { ctx.status("Could not load (" + errOf(e) + ")", "bad"); } }
        const per = ctx.period(), kids = ctx.roster(per), wrap = el("div", "ps");
        wrap.append(el("h2", "ps-h", "Scan papers with your phone"));
        const tabs = el("div", "ps-chips"); tabs.setAttribute("role", "group"); tabs.setAttribute("aria-label", "Period");
        for (const [k, label] of ctx.periods) { const b = btn("ps-chip", k, () => { ctx.setPeriod(k); S.last = null; names(); }); b.title = label; b.setAttribute("aria-pressed", String(k === per)); tabs.append(b); }
        wrap.append(tabs, el("p", "ps-lead", "Tap a name, hold up one paper, and tap which assignment it is. Then the next paper, or the next student."));
        if (S.last) {
            const u = el("div", "ps-undo"), L = S.last;
            u.append(el("span", null, "Saved " + L.who + ": " + L.set.title + ", page " + L.page + "."), btn("btn ps-undo-b", "Undo", async (e) => {
                e.target.disabled = true;
                try { await ctx.removePage(L.set, L.pid); S.last = null; ctx.status("Removed", "ok"); names(false); } catch (er) { e.target.disabled = false; ctx.status("Could not undo (" + errOf(er) + ")", "bad"); }
            }));
            wrap.append(u);
        }
        if (!kids.length) wrap.append(el("p", "ps-note err", "There is no class list for " + per + " period. Add it in Students first."));
        const grid = el("div", "ps-names");
        for (const k of kids) {
            const n = pagesOf(k), b = btn("ps-name" + (n ? " done" : ""), null, () => camera(k));
            b.append(el("b", null, k), el("span", null, n ? "✓ " + n + (n === 1 ? " page" : " pages") + " this week" : "none yet"));
            b.dataset.name = k; grid.append(b);
        }
        wrap.append(grid, el("p", "ps-mute", "Counts are pages filed since " + ctx.fmtDate(S.from) + " (this week and last)."));
        card(wrap);
    }

    /* ---------- 2. the camera ---------- */
    async function camera(who, into = null) {
        const wrap = el("div", "ps"), pvHost = el("div", "ps-pv"), take = btn("btn go ps-big", "Take picture"), note = el("p", "ps-note");
        take.id = "psSnap"; take.disabled = true; note.setAttribute("role", "status");
        wrap.append(bar(who, into ? "Back of: " + into.set.title : "Hold up one paper", btn("btn ps-change", "Back to names", () => names(false))), pvHost, take, note); card(wrap);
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
            take.disabled = true; note.textContent = "Taking the picture…"; note.classList.remove("err");
            try { const shot = await S.pv.snap(how); S.pv.stop(); if (into) check(who, shot, into); else pick(who, shot); }
            catch (err) { note.textContent = "The picture did not work (" + (err.name || err) + "). Try again."; note.classList.add("err"); take.disabled = false; S.pv.resume(); }
        };
        S.pv = mountPreview(pvHost, S.cam, { aspect: weak ? SIDE : PAGE, label: weak ? "Paper sideways: top of the page on the left" : "Hold the paper here", photoOnly: true,
            onReady: () => { take.disabled = false; }, onAuto: () => go("auto") });
        take.onclick = () => go("button");
    }

    /** The picture, with Turn left / Turn right and Retake; `actions` below it. */
    function shotView(who, shot, sub, redraw, retake) {
        const wrap = el("div", "ps");
        wrap.append(bar(who, sub));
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
    function pick(who, shot) {
        const wrap = shotView(who, shot, "Which assignment is this?", (s) => pick(who, s), () => camera(who));
        wrap.classList.add("ps-pick");   // a smaller picture, so the assignments show without scrolling
        const note = el("p", "ps-note"); note.setAttribute("role", "status");
        wrap.append(el("h3", "ps-sub", "Which assignment is this?"));
        const list = el("div", "ps-list");
        const file = async (b, getSet) => {
            if (S.busy) return; list.querySelectorAll("button").forEach((x) => { x.disabled = true; });
            let set = null; try { set = await getSet(); } catch (e) { note.textContent = "Could not start it (" + errOf(e) + ")."; note.classList.add("err"); }
            if (set && await save(set, who, shot, note)) return saved(who, set);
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
        const wrap = shotView(who, shot, "Back of: " + into.set.title, (s) => check(who, s, into), () => camera(who, into));
        const note = el("p", "ps-note"); note.setAttribute("role", "status");
        const ok = btn("btn go ps-big", "Save the back", async () => { if (S.busy) return; ok.disabled = true; if (await save(into.set, who, shot, note)) saved(who, into.set); else ok.disabled = false; });
        ok.id = "psSaveBack"; wrap.append(ok, note); card(wrap);
    }

    /* ---------- 4. saved: the next paper ---------- */
    function saved(who, set) {
        const wrap = el("div", "ps"), n = set.pages.filter((p) => !p.gone && p.s === who).length;
        wrap.append(bar(who, "Saved to " + set.title + " (" + ctx.fmtDate(set.date) + "), " + n + (n === 1 ? " page" : " pages")));
        wrap.append(el("div", "scverdict ok", "Saved: " + set.title + "."));
        const acts = el("div", "ps-acts");
        const another = btn("btn go ps-big", "Another paper for " + who, () => camera(who)); another.id = "psAnother";
        const back = btn("btn ps-big", "Back of this paper", () => camera(who, { set })); back.id = "psBack";
        const next = btn("btn ps-big", "Next student", () => names(false)); next.id = "psNext";
        const undo = btn("btn", "Undo", async () => { undo.disabled = true; try { await ctx.removePage(S.last.set, S.last.pid); S.last = null; ctx.status("Removed", "ok"); names(false); } catch (e) { undo.disabled = false; ctx.status("Could not undo (" + errOf(e) + ")", "bad"); } });
        undo.id = "psUndo";
        acts.append(another, back, next, undo); wrap.append(acts);
        card(wrap);
    }

    return { draw: () => names(), stop: () => stopCam() };
}
