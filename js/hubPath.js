/* ==========================================
   Anchor Board — Student hub, "My path" (Dec 16 2026 preview; Eddie: "Build the preview").

   A student sees only their own practice path: the step to do now and the next two, plus the steps already done.
   Each new step starts on its own when the one before is done (Eddie, Dec 14: "Start on its own"); the teacher
   sees every step on Student Progress > Mastery > Practice paths and can pin, skip or pause.

   The student is never shown a state (Not Yet, Developing, Secure), a score, a test name or a prediction: only what
   to do next and why, in plain words. Words are pure (tools/hub/path-view.test.mjs); pathView draws.

   path = { paused, steps: [{ k, code, name, lv:[1..3], for, c (assignment code once made), st (new|go), pct }],
            done: [{ k, code, name, at }] }
========================================== */
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const ICON = {
    practice: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    floor: '<rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="8.5" y="3" width="7" height="7" rx="1"/>',
    recheck: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    first: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
    path: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>',
};
export function icon(k) { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICON[k] || ICON.practice; return s; }

export const KIND_KID = { practice: "Practice", back: "Warm-up", floor: "Building block", recheck: "Keep it fresh", first: "New skill" };

/** "Starts easy", "Starts easy, then on level", "On level", "On level, then a challenge". */
export function levelWords(lv) {
    const a = [...new Set((lv || []).filter((x) => x >= 1 && x <= 3))].sort();
    if (!a.length) return "";
    const w = { 1: "Starts easy", 2: "On level", 3: "A challenge" };
    if (a.length === 1) return w[a[0]];
    return w[a[0]] + ", then " + (a[a.length - 1] === 2 ? "on level" : "a challenge");
}

/** The step's title, label and why line, in a student's words. */
export function stepWords(s) {
    const code = s.code ? s.code + " " : "", title = (code + short(s.name)).trim() || "Practice";
    const why = {
        practice: "Your next skill to build.",
        back: s.for ? "This is a skill underneath " + s.for + ". It makes " + s.for + " easier." : "A skill underneath your next one.",
        floor: s.for ? "A quick skill that helps with " + s.for + "." : "A quick skill that helps with your next one.",
        recheck: "You've got this one. A quick round keeps it strong.",
        first: "Your class has learned this. Give it a first try.",
    }[s.k] || "Your next skill to build.";
    return { label: KIND_KID[s.k] || "Practice", title, why, level: levelWords(s.lv) };
}
/** The first part of a long standard, for a card title. */
export function short(t, n = 64) {
    const s = String(t || "").split(/[;:]|\.\s/)[0].trim();
    if (s.length <= n) return s.replace(/\.$/, "");
    const cut = s.slice(0, n); return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,\s]+$/, "") + "…";
}
/** "Step 1 is ready", "4 steps done" etc. for the top card. */
export function pathCount(path) {
    const n = ((path && path.done) || []).length;
    return n === 0 ? "Your first step is ready." : n === 1 ? "1 step done. Keep it going." : n >= 4 ? "You're on a roll. Keep it going." : n + " steps done. Keep it going.";
}

/** The "My path" view. opts.open(step) opens the step's practice (step.c, its join code). opts.sample: the made-up page, every Now step has a button. opts.under: it sits under the walk-around My Path's card. */
export function pathView(path, opts = {}) {
    const wrap = el("section", "hp");
    const top = el("div", "hp-top"), ic = el("span", "hp-topic"); ic.append(icon("path"));
    const t = el("div", "hp-topt");
    t.append(el("h2", null, opts.under ? "Your next steps" : "My path"), el("p", null, "One step at a time. When you finish a step, the next one opens on its own."));
    top.append(ic, t);
    if (path && !path.paused && (path.steps || []).length) top.append(el("span", "hp-count", pathCount(path)));
    wrap.append(top);

    if (!path || path.paused || !(path.steps || []).length) {
        const e = el("div", "hp-empty"), ei = el("div", "hp-emptyic"); ei.append(icon(path && path.paused ? "pause" : "check"));
        e.append(ei, el("b", null, path && path.paused ? "Your path is on hold" : "Nothing on your path right now"),
            el("span", null, path && path.paused ? "Your teacher paused it for now. Your assignments are still under My work." : "When there's a next skill for you, it shows up here."));
        wrap.append(e); return wrap;
    }

    const rail = el("ol", "hp-rail");
    path.steps.forEach((s, i) => {
        const w = stepWords(s), now = i === 0, li = el("li", "hp-step k-" + s.k + (now ? " now" : " later"));
        const dot = el("span", "hp-dot"); dot.append(now ? icon(s.k) : el("b", null, String(i + 1)));
        const card = el("article", "hp-card");
        const head = el("div", "hp-head");
        head.append(el("span", "hp-kind", (now ? "Now · " : "Step " + (i + 1) + " · ") + w.label));
        if (w.level) head.append(el("span", "hp-lv", w.level));
        card.append(head, el("h3", null, w.title), el("p", "hp-why", w.why));
        if (now) {
            if (s.st === "go") { const row = el("div", "hp-prog"), bar = el("span", "hp-bar"), fill = el("i"); fill.style.width = Math.round((s.pct || 0) * 100) + "%"; bar.append(fill); row.append(el("span", null, Math.round((s.pct || 0) * 100) + "% done"), bar); card.append(row); }
            if (s.st === "done") { const l = el("p", "hp-lock hp-next"); l.append(icon("check"), el("span", null, "Nice work. Your next step is on its way.")); card.append(l); }
            else if (s.c || opts.sample) { const go = el("button", "pbtn go hp-go", s.st === "go" ? "Keep going" : "Start"); go.type = "button"; go.onclick = () => opts.open && opts.open(s); card.append(go); }
            else { const l = el("p", "hp-lock hp-next"); l.append(icon("lock"), el("span", null, "Getting this step ready for you. Check back soon.")); card.append(l); }
        } else {
            const l = el("p", "hp-lock"); l.append(icon("lock"), el("span", null, "Opens when you finish step " + i + "."));
            card.append(l);
        }
        li.append(dot, card); rail.append(li);
    });
    wrap.append(rail);

    const done = (path.done || []).slice(0, 4);   // Dec 21: the server already sends the newest first
    if (done.length) {
        const d = el("div", "hp-done"); d.append(el("h3", null, "Done lately"));
        const ul = el("ul");
        done.forEach((s) => { const li = el("li"), c = el("span", "hp-ck"); c.append(icon("check")); li.append(c, el("span", null, stepWords(s).title)); ul.append(li); });
        d.append(ul); wrap.append(d);
    }
    return wrap;
}
