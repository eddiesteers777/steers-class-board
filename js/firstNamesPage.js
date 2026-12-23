/* ==========================================
   Anchor Board — "First names only" box on the Rosters page (Dec 16). Shows what will change, asks for a different
   name for any student whose first name repeats in a period, and runs js/firstNamesRun.js once. After the switch
   (teacher/{uid}/settings/privacy firstNames) it only says it is done.
========================================== */
import * as F from "./firstNames.js?v=2";

export function mountFirstNames(host, { store }) {
    const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
    const S = { periods: null, done: 0, over: {}, busy: false, msg: "", res: null, err: "" };
    host.className = "imp"; host.setAttribute("aria-labelledby", "fnH");

    function draw() {
        host.textContent = "";
        host.append(el("h2", null, "First names only")); host.lastChild.id = "fnH";
        if (S.done && !S.res) { host.append(el("p", "sub", "Done: the site saves students by first name only.")); return; }
        if (!S.periods) { host.append(el("p", "sub", "Loading…")); return; }
        const plan = F.planNames(S.periods, S.over), all = Object.values(plan.pairs).flat(), moving = all.filter(([o, n]) => o !== n);
        if (!S.res && !moving.length) { host.append(el("p", "sub", "Every saved name is already a first name.")); return; }
        if (S.res) {
            const r = S.res, ok = !r.failed.length && !r.left.length;
            host.append(el("p", "sub", ok ? "Done. " + r.changed + " saved records now use first names only. The backup file is in your Downloads." : "Finished with problems: " + r.changed + " records changed."));
            if (r.failed.length) host.append(el("p", "count2", "Could not change: " + r.failed.slice(0, 6).join(", ") + (r.failed.length > 6 ? " and " + (r.failed.length - 6) + " more" : "")));
            if (r.left.length) host.append(el("p", "count2", "Old names still in " + r.left.length + " records. Run it again."));
            host.append(el("p", "count2", r.hub && !r.hub.err ? "Student hub: " + (r.hub.moved || 0) + " students keep their code, tokens and Store looks under the new name." + (r.hub.kids ? " " + r.hub.kids + " old codes cleared for names no longer on a list." : "") : "Student hub records were not moved (" + ((r.hub && r.hub.err) || "not reached") + "). Run it again later."));
            if (!ok) host.append(runBtn("Run it again"));
            return;
        }
        host.append(el("p", "sub", "Changes every saved name from first name and last initial to first name only (\"Ava R.\" becomes \"Ava\"): rosters, grades, scores, screeners, accommodations, game levels, seating, notes, and students' saved work. A backup file of everything downloads to this computer first. Students make a new Student hub code the next time they open the hub."));
        // the first names that repeat before any change (boxes stay up after a new name is typed), and any still repeating
        const base = F.planNames(S.periods, {}), reps = Object.entries(plan.repeats);
        Object.entries(base.repeats).forEach(([per, names], i) => {
            if (!i) host.append(el("p", "count2", "These first names repeat in a period. Give each student a name of their own (24 letters at most):"));
            const set = new Set(names.map(F.normName));
            base.pairs[per].filter(([, n]) => set.has(F.normName(n))).forEach(([o]) => {
                const row = el("div", "rowx"), lab = el("label", "sub", per + " period, " + o + " →"), inp = el("input");
                inp.type = "text"; inp.maxLength = 24; inp.value = S.over[per + "|" + o] || F.firstOf(o); inp.id = "fn-" + per + "-" + o.replace(/\W+/g, "");
                lab.htmlFor = inp.id; lab.style.margin = "0";
                inp.style.cssText = "font:inherit;min-height:44px;border:1px solid var(--k-bd,#D5DCE9);border-radius:12px;padding:8px 10px;max-width:220px";
                inp.onchange = () => { const v = inp.value.trim(); if (v && v !== F.firstOf(o)) S.over[per + "|" + o] = v; else delete S.over[per + "|" + o]; draw(); };
                row.append(lab, inp); host.append(row);
            });
        });
        if (reps.length) host.append(el("p", "count2", "Still the same: " + reps.map(([p, n]) => p + " period " + n.join(", ")).join("; ") + ". Change one of them, then the button turns on."));
        const b = runBtn("Switch to first names"); b.disabled = S.busy || reps.length > 0; host.append(b);
        const st = el("p", "count2", S.err || S.msg); st.setAttribute("role", "status"); host.append(st);
    }
    function runBtn(text) {
        const b = el("button", "btn go", S.busy ? "Working…" : text); b.type = "button"; b.disabled = S.busy;
        b.onclick = async () => {
            if (!confirm("Change every saved name to first names only? A backup downloads first. This can't be undone from the site.")) return;
            S.busy = true; S.err = ""; draw();
            try {
                const run = await import("./firstNamesRun.js?v=3");
                const { app } = await import("./firebase.js");
                const { getFunctions, httpsCallable } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-functions.js");
                const fn = httpsCallable(getFunctions(app, "us-central1"), "hub", { timeout: 60000 });
                S.res = await run.runSwitch({ overrides: S.over, say: (t) => { S.msg = t; const n = host.querySelector("[role=status]"); if (n) n.textContent = t; }, hubCall: async (d) => (await fn(d)).data });
            } catch (e) { S.err = (e && e.message) || "Something went wrong. Nothing more was changed."; }
            S.busy = false; draw();
            if (S.res && !S.res.failed.length) setTimeout(() => location.reload(), 6000);
        };
        return b;
    }
    store.watch("rosters/all", (s) => { if (s.pending) return; S.periods = (s.exists && s.data && s.data.periods) || {}; if (!S.busy) draw(); }, () => {});
    store.watch("settings/privacy", (s) => { if (s.pending) return; S.done = +((s.exists && s.data && s.data.firstNames) || 0); if (!S.busy) draw(); }, () => {});
    draw();
}
