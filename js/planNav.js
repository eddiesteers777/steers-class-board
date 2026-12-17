/* ==========================================
   Anchor Board — the Plan row (Dec 1, Eddie: "There are a lot of tabs ... Could we simplify it?", then "Tabs plus clean-up").
   Ten tabs became four, each with a small row for the pages inside it:
     This Week   Plan (plan.html) · Check (review.html) · Print (review.html?step=print, and the Week Builder)
                 plus ONE week picker for all three steps (the pages' own week pickers are hidden)
     Calendar    the Planner
     Standards   Map (timeline) · Order (timeline cards) · List (standards.html)
     Materials   Question Bank · Worksheets · Library · Walkthroughs (Dec 2, audit fix 12: was a button on the Bank's header only)
   Class Pages moved out of Plan to Settings > Classes, school year and data (Home, index.html, and the phone Settings, js/topbar.js).
   Dec 12 (Eddie: "All 7"): each Plan page now sits in this row. This Week adds Quick lesson (lesson.html, after the
   three numbered steps; it has no week picker), Standards adds Plan one (std.html), Materials adds Question Maker
   (maker.html). Class Pages has its own row under Classes in the Pages card. A new teacher's This Week is Quick lesson.
   The pages stay their own files, so old links and bookmarks keep working.

   Week picker protocol (This Week only):
     the page tells the row which week it shows:  window.dispatchEvent(new CustomEvent("planweek:show", { detail: { id, label, dates, sent, approved } }))
     the row asks the page to open a week:        window.planWeekGo(week)   (week from js/planWeeks.js); a page without it is reloaded with ?week=
   A starter account (not the Calera pack) keeps only the pages it can open: Standards List, Worksheets and Library.
========================================== */
import { schoolWeeks, weekById, currentWeek } from "./planWeeks.js?v=1";
import { scrollHint } from "./scrollHint.js?v=1";

const CALERA_ONLY = ["plan.html", "review.html", "builder.html", "planner.html", "timeline.html", "bank.html", "walk.html", "maker.html"];
const WEEK_STEPS = ["plan.html", "review.html", "builder.html"];   // the pages the week picker drives
const P = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>";
const I = {
    week: P('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/><path d="M8.5 15l2 2 4-4"/>'),
    cal: P('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18M7 14h2M11 14h2M15 14h2M7 18h2M11 18h2"/>'),
    std: P('<path d="M3 17l5-5 4 4 8-8"/><path d="M15 8h5v5"/>'),
    mat: P('<path d="M4 4h6v16H4zM14 4l6 2-4 14-6-2z"/>'),
    ok: P('<path d="M5 12l5 5L20 7"/>'),
    left: P('<path d="M15 6l-6 6 6 6"/>'),
    right: P('<path d="M9 6l6 6-6 6"/>'),
};
// [key, name, small line, [[sub key, label, href, file]]]
const TABS = [
    ["week", "This Week", "Plan, check, print, quick lesson", [["plan", "Plan", "plan.html", "plan.html"], ["check", "Check", "review.html", "review.html"], ["print", "Print", "review.html?step=print", "review.html"], ["quick", "Quick lesson", "lesson.html", "lesson.html"]]],
    ["cal", "Calendar", "Day, week, month, year", [["cal", "Calendar", "planner.html", "planner.html"]]],
    ["std", "Standards", "Your year, unit by unit", [["map", "Map", "timeline.html?view=map", "timeline.html"], ["cards", "Order", "timeline.html?view=cards", "timeline.html"], ["list", "List", "standards.html", "standards.html"], ["one", "Plan one", "std.html", "std.html"]]],
    ["mat", "Materials", "Bank, maker, worksheets, library", [["bank", "Question Bank", "bank.html", "bank.html"], ["maker", "Question Maker", "maker.html", "maker.html"], ["ws", "Worksheets", "worksheets.html", "worksheets.html"], ["lib", "Library", "library.html", "library.html"], ["walk", "Walkthroughs", "walk.html", "walk.html"]]],
];
const CSS = `
.pn{max-width:1240px;margin:16px auto 4px;padding:0 18px;box-sizing:border-box}
.pn-in{background:var(--k-glass,#fff);-webkit-backdrop-filter:var(--k-glass-blur);backdrop-filter:var(--k-glass-blur);border:1px solid var(--k-glass-line,#D5DCE9);box-shadow:var(--k-shadow);border-radius:20px;padding:6px}
.pn-tabs{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px}
.pn-t{display:flex;align-items:center;gap:10px;min-height:56px;padding:0 14px;border-radius:14px;color:var(--c-ink,#0E1B3A);text-decoration:none;min-width:0}
.pn-t svg{width:22px;height:22px;flex:0 0 22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;color:var(--s-acc2,#173F86)}
.pn-t span{min-width:0}
.pn-t b{display:block;font-family:"Bricolage Grotesque",system-ui,sans-serif;font-weight:700;font-size:16px;line-height:1.15;white-space:nowrap}
.pn-t small{display:block;font-size:12.5px;color:var(--c-mute,#55627F);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pn-t:hover{background:var(--s-tint,#EEF1F6)}
.pn-t[aria-current]{background:var(--s-grad,#081B45);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 6px 16px -6px rgba(var(--s-rgb,8,27,69),.5)}
.pn-t[aria-current] svg{color:#fff}
.pn-t[aria-current] small{color:rgba(255,255,255,.78)}
.pn-t:focus-visible,.pn-seg a:focus-visible,.pn-wk button:focus-visible{outline:3px solid #7FAEDD;outline-offset:2px}
.pn-sub{display:flex;align-items:center;gap:12px;margin-top:6px;padding:6px 6px 2px 8px;border-top:1px solid var(--k-glass-line,#D5DCE9)}
.pn-sub[hidden]{display:none}
.pn-seg{display:inline-flex;gap:2px;padding:3px;border-radius:12px;background:var(--s-tint,#EEF1F6)}
.pn-seg a{display:inline-flex;align-items:center;gap:8px;min-height:38px;padding:0 14px;border-radius:9px;font-weight:600;font-size:14.5px;color:var(--c-mute,#55627F);text-decoration:none;white-space:nowrap}
.pn-seg a i{font-style:normal;display:inline-grid;place-items:center;width:20px;height:20px;border-radius:999px;font-size:12px;font-weight:700;background:var(--k-glass-line,#D5DCE9);color:var(--c-ink,#0E1B3A)}
.pn-seg a i.ok{background:var(--k-ok-bg,#E4F6EC);color:var(--k-ok-ink,#1E7A4C)}
.pn-seg a i svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.pn-seg a[aria-current]{background:var(--c-surface,#fff);color:var(--c-ink,#0E1B3A);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.pn-wk{margin-left:auto;display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:12px;background:var(--s-tint,#EEF1F6)}
.pn-wk button{width:38px;height:38px;border:0;border-radius:9px;background:transparent;color:var(--c-ink,#0E1B3A);display:grid;place-items:center;cursor:pointer}
.pn-wk button:hover:not(:disabled){background:var(--c-surface,#fff)}
.pn-wk button:disabled{opacity:.35;cursor:default}
.pn-wk button svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.pn-wk span{min-width:160px;text-align:center;padding:0 6px;font-size:14.5px;color:var(--c-mute,#55627F);white-space:nowrap}
.pn-wk span b{color:var(--c-ink,#0E1B3A);font-weight:700;margin-right:6px}
body.pn-on .tl-view{display:none!important}
body.pn-week .wp-wk,body.pn-week #weeks,body.pn-week .bw-week{display:none!important}
@media (max-width:640px){
 .pn{margin-top:10px;padding:0 12px}
 .pn-in{padding:5px;border-radius:18px}
 .pn-tabs{gap:2px}
 .pn-t{flex-direction:column;justify-content:center;gap:4px;min-height:58px;padding:4px 2px;text-align:center}
 .pn-t b{font-size:13px}
 .pn-t small{display:none}
 .pn-sub{padding:6px 2px 1px;flex-wrap:wrap;gap:6px}
 .pn-sub>.shw{width:100%}
 .pn-seg{display:flex;width:100%;border-radius:12px}
 .pn-seg a{flex:1 0 auto;justify-content:center;padding:0 12px;font-size:13.5px;min-height:42px}
 .pn-wk{margin-left:0;width:100%;justify-content:space-between}
 .pn-wk button{width:42px;height:42px}
}
@media print{.pn{display:none!important}}`;

const qs = new URLSearchParams(location.search), demo = qs.has("demo");
// a Plan link that keeps the week (This Week) and sample data (?demo)
const link = (href, week) => { const u = new URL(href, location.href); if (week) u.searchParams.set("week", week); if (demo) u.searchParams.set("demo", ""); return u.pathname.split("/").pop() + u.search.replace(/demo=(?=&|$)/, "demo"); };

/** Draw the Plan row under the page header. `here` is this page's file name. */
export function mountPlanNav(here) {
    if (document.querySelector(".pn")) return null;
    if (!document.getElementById("pnCss")) { const st = document.createElement("style"); st.id = "pnCss"; st.textContent = CSS; document.head.appendChild(st); }
    const tab = TABS.find((t) => t[3].some((s) => s[3] === here)) || (here === "builder.html" ? TABS[0] : null);
    const nav = document.createElement("nav"); nav.className = "pn"; nav.setAttribute("aria-label", "Plan");
    const subKey = () => {
        if (here === "builder.html") return "print";
        if (here === "review.html") return new URLSearchParams(location.search).get("step") === "print" ? "print" : "check";
        if (here === "timeline.html") { const on = document.querySelector('#view button[aria-pressed="true"]'); return on && on.dataset.view === "cards" ? "cards" : "map"; }
        const s = tab && tab[3].find((x) => x[3] === here); return s ? s[0] : "";
    };
    let pack = null, wk = null;   // wk: the week This Week shows
    const done = (id) => { try { return JSON.parse(sessionStorage.getItem("plan-steps:" + id) || "{}"); } catch (e) { return {}; } };

    function draw() {
        const keepIt = (file) => !pack || pack === "calera" || !CALERA_ONLY.includes(file);
        const tabs = TABS.map((t) => [t, t[3].filter((s) => keepIt(s[3]))]).filter((x) => x[1].length);
        let h = '<div class="pn-in"><div class="pn-tabs">';
        tabs.forEach(([t, subs]) => {
            const href = link(subs[0][2], t[0] === "week" && wk && WEEK_STEPS.includes(subs[0][3]) ? wk.id : "");
            h += '<a class="pn-t" href="' + href + '"' + (t === tab ? ' aria-current="page"' : "") + ">" + I[t[0]] + "<span><b>" + t[1] + "</b><small>" + t[2] + "</small></span></a>";
        });
        h += "</div>";
        const mine = tab && (tabs.find((x) => x[0] === tab) || [null, []])[1];
        if (mine && (mine.length > 1 || (tab[0] === "week" && WEEK_STEPS.includes(here)))) {
            const cur = subKey(), st = wk ? done(wk.id) : {};
            h += '<div class="pn-sub"><div class="pn-seg" role="group" aria-label="' + tab[1] + '">';
            mine.forEach((s, i) => {
                const step = tab[0] === "week" && WEEK_STEPS.includes(s[3]);   // Plan, Check and Print are numbered steps; Quick lesson isn't
                const href = link(s[2], step && wk ? wk.id : "");
                const tick = step && ((s[0] === "plan" && st.sent) || (s[0] === "check" && st.approved));
                const num = step ? "<i" + (tick ? ' class="ok" aria-label="done">' + I.ok : ">" + (i + 1)) + "</i>" : "";
                h += '<a href="' + href + '" data-sub="' + s[0] + '"' + (s[0] === cur ? ' aria-current="page"' : "") + ">" + num + s[1] + "</a>";
            });
            h += "</div>";
            if (tab[0] === "week" && WEEK_STEPS.includes(here)) h += '<div class="pn-wk" role="group" aria-label="Week"><button type="button" data-go="-1" aria-label="Previous school week">' + I.left + '</button><span id="pnWk" aria-live="polite"></span><button type="button" data-go="1" aria-label="Next school week">' + I.right + "</button></div>";
            h += "</div>";
        }
        h += "</div>";
        nav.innerHTML = h;
        scrollHint(nav.querySelector(".pn-seg"));
        drawWeek();
        // Timeline: Map and Order switch the view in place (the page's own Map/Cards switch is hidden, one place per job)
        if (here === "timeline.html") nav.querySelectorAll('[data-sub="map"],[data-sub="cards"]').forEach((a) => {
            a.onclick = (e) => { const b = document.querySelector('#view button[data-view="' + a.dataset.sub + '"]'); if (b) { e.preventDefault(); b.click(); } };
        });
        nav.querySelectorAll(".pn-wk button").forEach((b) => { b.onclick = () => step(+b.dataset.go); });
    }
    function drawWeek() {
        const s = nav.querySelector("#pnWk"); if (!s) return;
        s.textContent = "";
        if (wk) { const b = document.createElement("b"); b.textContent = wk.label; s.append(b, document.createTextNode(wk.dates || "")); } else s.textContent = "Loading…";
        const list = schoolWeeks(), i = wk ? list.findIndex((w) => w.id === wk.id) : -1;
        const [prev, next] = nav.querySelectorAll(".pn-wk button");
        if (prev) prev.disabled = i <= 0; if (next) next.disabled = i < 0 || i >= list.length - 1;
    }
    function step(dir) {
        const list = schoolWeeks(), i = wk ? list.findIndex((w) => w.id === wk.id) : -1, to = list[i + dir];
        if (!to) return;
        if (typeof window.planWeekGo === "function") { if (window.planWeekGo(to) === false) return; wk = Object.assign({}, to); draw(); }
        else { const u = new URL(location.href); u.searchParams.set("week", to.id); location.href = u.href; }
    }
    if (tab && tab[0] === "week" && WEEK_STEPS.includes(here)) {
        wk = weekById(qs.get("week")) || currentWeek();
        const shown = (d) => {
            d = d || {}; if (!d.id) return;
            const base = weekById(d.id) || {};
            wk = { id: d.id, label: d.label || base.label || d.id, dates: d.dates || base.dates || "", monday: d.monday || base.monday || "" };
            if ("sent" in d || "approved" in d) { const st = done(d.id); if ("sent" in d) st.sent = !!d.sent; if ("approved" in d) st.approved = !!d.approved; try { sessionStorage.setItem("plan-steps:" + d.id, JSON.stringify(st)); } catch (er) { /* private window */ } }
            draw();
        };
        window.addEventListener("planweek:show", (e) => shown(e && e.detail));
        if (window.planWeekShown) shown(window.planWeekShown);   // the page told us before the row was up
        document.body.classList.add("pn-week");   // the row's picker replaces the page's own
    }
    draw();
    document.body.classList.add("pn-on");
    const head = document.querySelector("header.cbar");
    if (head) head.after(nav); else document.body.prepend(nav);
    // Line the row up with the page's own column (pages differ in width).
    const main = document.querySelector("main");
    if (main) { const cs = getComputedStyle(main); if (cs.maxWidth && cs.maxWidth !== "none") nav.style.maxWidth = cs.maxWidth; nav.style.paddingLeft = cs.paddingLeft; nav.style.paddingRight = cs.paddingRight; }
    if (here === "timeline.html") { const v = document.getElementById("view"); if (v) new MutationObserver(() => draw()).observe(v, { attributes: true, subtree: true, attributeFilter: ["aria-pressed"] }); }
    if (!CALERA_ONLY.includes(here)) import("../data/weeks.js?v=64").then((m) => { pack = m.PACK; if (pack !== "calera") draw(); }).catch(() => {});
    return nav;
}
