/* ==========================================
   Anchor Board — the Students page shell (Dec 1, 2026).
   Eddie: "the student page more user friendly ... premium feel, functionally better ... simply to navigate (lots of tabs)".

   Before: seven pages (Progress, Profiles, Grades, Assignments, Fact Blitz, Class Data, Student Work), each with the
   Students tab row on top, then its own period row, then its own view row: three rows of tabs, 25 tab buttons.
   Now: one hero card in the teacher's colour scheme (title, the one period picker, Find a student) and one row of
   six tabs: Today, Students, Mastery, Assignments, Grades (Dec 12; were Standards and Work), Check-ins (Dec 12). A tab with more than one part shows one small switch under it.

   The seven pages stay their own files (old links and bookmarks keep working); this shell sits on top of each:
   - it hides the page's own title, intro, period row and view row, and drives them (clicking the hidden buttons),
     so every page keeps its own code and data exactly as it was;
   - a link to another part is page.html?view=x, and the shell opens that view on load.
   Only the Students section uses this. The Plan section's tab row (js/studentsNav.js) is not touched.
========================================== */
import { sharedPeriod, saveSharedPeriod } from "./studentsNav.js?v=8";
import { scrollHint } from "./scrollHint.js?v=1";

/* [tab key, label, icon, parts]; a part is [page, view (the page's own data-v, "" for none), label]. The first part is where the tab opens. */
const TABS = [
    ["today", "Today", "sun", [["progress.html", "today", "Today"]]],
    // Dec 12 (Eddie: "All 7"): Accommodations are about a student, so they sit with that student's other parts here.
    ["students", "Students", "users", [["progress.html", "students", "Scores"], ["profiles.html", "students", "Game levels"], ["fluency.html", "progress", "Fact Blitz"], ["work.html", "kid", "Papers"], ["fluency.html", "extra", "Accommodations"],
        // Dec 15 (Eddie: one link per period, kids pick their name and type their own code): the student hub's links and codes
        ["codes.html", "", "Codes"]]],
    // Dec 16 (Eddie: "Put it live"): Practice paths (each student's next steps) sits beside Test readiness, which it is built from.
    // Dec 12: "Mastery" says what the tab shows (how the class is doing on each standard); Standards is the Plan page.
    ["standards", "Mastery", "layers", [["progress.html", "class", "Class"], ["progress.html", "questions", "Questions"], ["progress.html", "ready", "Test readiness"], ["progress.html", "paths", "Practice paths"], ["profiles.html", "topics", "Topics"]]],
    /* Dec 11 (Eddie: "limit all those tabs and buttons", picked option A): the parts sit in groups. A part's 4th field
       is its group, the 5th a one-line note shown in that group's menu.
       Dec 12: the tab is "Assignments", the same word as the Pages card; Fact Blitz checks are assignments the class
       plays at once, so they sit with the others; Papers keep their own group. */
    ["work", "Assignments", "clip", [["assign.html", "list", "All assignments", "Assignments", "Every assignment, by folder"], ["fluency.html", "checks", "Fact Blitz checks", "Assignments", "Timed fact checks the class plays at once"],
        ["assign.html", "last", "Last action", "Assignments", "Each student's last problem and when"],
        // Dec 25 (Eddie: "an easy way to assign students work and sometimes they can play the game of their choice"): a standard, the games that fit it, and who's done
        ["gamework.html", "", "Game work", "Game work", ""],
        ["work.html", "week", "Papers", "Papers", "Every scanned page, filed by week"], ["work.html", "in", "Bring in a stack", "Papers", "Drop a copier PDF; it splits by student"],
        ["work.html", "scan", "Collect scans", "Papers", "Students take pictures of their work"], ["work.html", "phone", "Scan with my phone", "Papers", "You scan each student's papers"]]],
    // Dec 11 (Eddie: "do the same menu grouping for the Grades tab"): 5 parts in 3 groups; Setup stands alone (no menu)
    ["grades", "Grades", "book", [["grades.html", "table", "Gradebook", "Gradebook", "Every score for a period and nine weeks"], ["assign.html", "table", "Assignment table", "Gradebook", "Each assignment's scores, student by student"],
        ["grades.html", "add", "Add scores", "Add scores", "Type in scores for a quiz, paper or project"], ["data.html", "", "Class Data", "Add scores", "Bring in results from other sites"],
        ["grades.html", "setup", "Setup", "Setup", ""]]],
    // Dec 12 (Eddie: "under students and be called check ins"): who is failing or missing work, with a family update drafted for each
    ["checkins", "Check-ins", "msg", [["checkins.html", "", "Check-ins"]]]
];
const ICON = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    layers: '<path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
    clip: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 14l2 2 4-4"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M8 8l1.5 1.5L12 7M14 8h3M8 13l1.5 1.5L12 12M14 13h3"/>',
    msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>'
};
const svg = (k, c) => '<svg' + (c ? ' class="' + c + '"' : "") + ' viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + "</svg>";

const CSS = `
.sxh{position:relative;overflow:hidden;background:var(--s-grad,linear-gradient(135deg,#173F86,#0B2559 55%,#081B45));color:#fff;border-radius:22px;padding:20px 24px;margin:4px 0 0;display:flex;align-items:center;gap:14px 18px;flex-wrap:wrap;
  box-shadow:0 2px 6px rgba(var(--s-rgb,8,27,69),.18),0 24px 60px -24px rgba(var(--s-rgb,8,27,69),.65);border:1px solid rgba(255,255,255,.08)}
.sxh::before{content:"";position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;background:radial-gradient(700px 260px at 75% -40px,rgba(255,255,255,.16),transparent 70%),linear-gradient(115deg,rgba(255,255,255,.10) 0%,rgba(255,255,255,0) 38%)}
.sxh>*{position:relative}
.sxh .sxt{flex:1 1 240px;min-width:0}
.sxh .sxk{margin:0 0 2px;color:#F2B33D;font-weight:700;font-size:.8rem;letter-spacing:.06em;text-transform:uppercase}
.sxh h1{margin:0;color:#fff;font-size:2.1rem;line-height:1.1}
.sxh .sxc{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.sxg{position:relative;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border-radius:13px;color:#fff;font:inherit;font-weight:600;
  background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:inset 0 1px 0 rgba(255,255,255,.18)}
.sxg svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.sxg select{appearance:none;-webkit-appearance:none;background:transparent;border:0;color:#fff;font:inherit;font-weight:600;padding:0 22px 0 0;min-height:42px;cursor:pointer;outline:none}
.sxg select option{color:#0E1B3A}
.sxg .sxchev{position:absolute;right:12px;pointer-events:none;width:16px;height:16px;opacity:.85}
/* Dec 12: the period picker (a button and a styled list, not the browser's plain one) */
.sxpg{padding:0}
.sxpg>button{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:12px;min-height:50px;padding:5px 12px 5px 16px;border-radius:12px;cursor:pointer;color:#fff;width:100%}
.sxpg>button:hover{background:rgba(255,255,255,.08)}
.sxpg>button:focus-visible{outline:3px solid #F2B33D;outline-offset:2px}
.sxpg>button[aria-expanded="true"]{background:rgba(255,255,255,.14)}
.sxpgT{display:flex;flex-direction:column;line-height:1.15;min-width:0;flex:1}
.sxpgK{font-size:.66rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#F2B33D}
.sxpgT b{font-size:1rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sxpg .sxpgDown{width:18px;height:18px;opacity:.85;transition:transform .15s}
.sxpg>button[aria-expanded="true"] .sxpgDown{transform:rotate(180deg)}
.sxpgMenu{position:fixed;z-index:400;overflow-y:auto;overscroll-behavior:contain;padding:6px;border-radius:18px;
  background:rgba(255,255,255,.97);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid rgba(var(--s-rgb,8,27,69),.12);
  box-shadow:0 24px 48px -18px rgba(8,27,69,.45),0 4px 12px -6px rgba(8,27,69,.2);color:rgb(var(--s-rgb,8,27,69));animation:sxpgIn .14s ease-out}
@keyframes sxpgIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.sxpgOpt{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:6px 10px;border:0;border-radius:12px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.sxpgOpt:hover,.sxpgOpt:focus-visible{background:rgba(var(--s-rgb,8,27,69),.06);outline:none}
.sxpgOpt:focus-visible{box-shadow:inset 0 0 0 2px rgba(var(--s-rgb,8,27,69),.4)}
.sxpgOpt[aria-selected="true"]{background:var(--s-tint,#E6EEFA)}
.sxpgTick{flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;visibility:hidden}
.sxpgOpt[aria-selected="true"] .sxpgTick{visibility:visible}
.sxpgOptT{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.2}
.sxpgOptT b{font-weight:700;font-size:.98rem}
.sxpgOptT span{font-size:.82rem;color:rgba(var(--s-rgb,8,27,69),.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sxpgOptT span:empty{display:none}
.sxpgSep{height:1px;margin:6px 10px;background:rgba(var(--s-rgb,8,27,69),.12)}
html[data-mode="dark"] .sxpgMenu{background:rgba(20,28,48,.97);color:#E8EEF9;border-color:rgba(255,255,255,.12)}
html[data-mode="dark"] .sxpgOpt[aria-selected="true"]{background:rgba(127,174,221,.18)}
html[data-mode="dark"] .sxpgOptT span{color:rgba(232,238,249,.65)}
html[data-mode="dark"] .sxpgSep{background:rgba(255,255,255,.12)}
.sxg input{background:transparent;border:0;color:#fff;font:inherit;font-weight:500;width:170px;min-height:42px;outline:none;padding:0}
.sxg input::placeholder{color:rgba(255,255,255,.72)}
.sxg:focus-within{border-color:rgba(255,255,255,.55);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 0 0 3px rgba(127,174,221,.45)}
.sxh .wk-space{margin:0}
.sxg[hidden]{display:none}
.sxn{display:flex;gap:4px;margin:14px 0 0;padding:4px;border-radius:16px;background:var(--k-glass,rgba(255,255,255,.72));border:1px solid var(--k-line,#DCE2EC);
  -webkit-backdrop-filter:var(--k-glass-blur,blur(18px));backdrop-filter:var(--k-glass-blur,blur(18px));box-shadow:var(--k-shadow,0 10px 28px -12px rgba(8,27,69,.22));position:relative;z-index:6}   /* Dec 5: scrolls with the page, so nothing slides under it */
.sxn a{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:0 6px;border-radius:12px;color:var(--c-mute,#55627F);font-weight:600;text-decoration:none;white-space:nowrap;transition:background .2s,color .2s}
.sxn a svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.sxn a:hover{color:var(--c-ink,#0E1B3A);background:var(--k-track,rgba(8,27,69,.06))}
.sxn a[aria-current]{background:linear-gradient(180deg,color-mix(in srgb,var(--s-hi,#173F86) 85%,var(--s-sky,#7FAEDD)),var(--s-mid,#0B2559));color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 8px 18px -10px rgba(var(--s-rgb,8,27,69),.8)}
.sxn a:focus-visible,.sxs a:focus-visible{outline:3px solid #7FAEDD;outline-offset:2px}
.sxbar{display:flex;align-items:flex-end;gap:10px 16px;margin:12px 0 0;flex-wrap:wrap}
.sxbar[hidden]{display:none}
.sxs{display:flex;gap:6px;flex-wrap:wrap;flex:1 1 auto;min-width:0}
.sxbar>.shw{flex:1 1 auto}
.sxtools{display:flex;gap:10px;margin-left:auto;align-items:flex-end}
.sxtools .field{margin:0}
.sxtools:empty{display:none}
.sxs a{display:inline-flex;align-items:center;min-height:38px;padding:0 14px;border-radius:99px;font-weight:600;font-size:.92rem;text-decoration:none;color:var(--c-mute,#55627F);border:1px solid var(--k-line2,#D5DCE9);background:var(--c-surface,#fff);white-space:nowrap}
.sxs a:hover{color:var(--c-ink,#0E1B3A)}
.sxs a[aria-current]{color:var(--s-acc2,#10358A);background:var(--s-tint,#E6EEFA);border-color:var(--s-tint2,#BFD0EE)}
/* Dec 10 (Eddie: "way to close"): the space sits under the row itself. It was on the next element, which is the
   page's own hidden title, so the first thing you see sat right against the row (0 px). */
body.sx-on main > .sxbar:not([hidden]){margin-bottom:18px}
body.sx-on main > .sxn:has(+ .sxbar[hidden]){margin-bottom:18px}
body.sx-on .sxhide{display:none!important}
body.sx-on :is(.pgBarRow,.wk-bar,.cdbar):not(:has(> :not(.sxhide))){display:none}
body.sx-on .pgBarRow{margin-top:0}
.sxfind-none{display:none!important}
@media (max-width:999px){
  .sxh{padding:16px;border-radius:18px;gap:12px}
  .sxh h1{font-size:1.7rem}
  .sxh .sxc{width:100%}
  .sxh .sxc .sxg{flex:1 1 0;min-width:0}
  .sxh .sxc #sxPer{flex:0 0 auto}
  .sxg input{width:100%;min-width:0}
  .sxg select{width:100%}
  .sxn{margin-top:12px}
  .sxn a{flex-direction:column;gap:2px;min-height:56px;font-size:max(12px,.74rem)}
  /* Dec 5 (Eddie's live look): the parts wrap onto a second row instead of scrolling, so none is cut mid-word */
  .sxs{flex-wrap:wrap}
  .shw>.sxs.shr{overflow:visible;-webkit-mask:none;mask:none}
  .sxs a{flex:none;min-height:44px;padding:0 12px;font-size:.86rem}
  .sxbar{flex-direction:column;align-items:stretch}
  .sxs,.sxbar>.shw{width:100%}
  .sxtools{margin-left:0}
  body.sx-on .pgTiles{grid-template-columns:1fr 1fr;gap:10px}
  body.sx-on .pgTile{padding:12px 14px}
}
/* Dec 12: six tabs no longer fit one row on a phone, so they sit in two rows of three */
@media (max-width:599px){.sxn{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}}
/* Dec 11: grouped parts (Work): a pill per group, its arrow opens a menu of the group's parts */
.sxgp{position:relative;display:inline-flex;align-items:stretch;border-radius:99px;border:1px solid var(--k-line2,#D5DCE9);background:var(--c-surface,#fff)}
.sxs .sxgp>a{border:0;background:transparent;padding-right:4px;border-radius:99px 0 0 99px}
.sxgp.on{color:var(--s-acc2,#10358A);background:var(--s-tint,#E6EEFA);border-color:var(--s-tint2,#BFD0EE)}
.sxs .sxgp.on>a{color:var(--s-acc2,#10358A);background:transparent}
.sxgpC{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;min-width:34px;padding:0 10px 0 2px;border-radius:0 99px 99px 0;color:var(--c-mute,#55627F)}
.sxgp.on .sxgpC{color:var(--s-acc2,#10358A)}
.sxgpC svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;transition:transform .15s}
.sxgpC[aria-expanded="true"] svg{transform:rotate(180deg)}
.sxgpC:hover,.sxs .sxgp>a:hover{color:var(--c-ink,#0E1B3A)}
.sxgpC:focus-visible{outline:3px solid #7FAEDD;outline-offset:2px}
.sxbar:has(.sxmenu){position:relative;z-index:20}
.sxmenu{position:absolute;left:0;top:calc(100% + 6px);z-index:30;min-width:290px;max-width:calc(100vw - 32px);padding:6px;border-radius:14px;background:var(--c-surface,#fff);border:1px solid var(--k-line2,#D5DCE9);box-shadow:0 18px 40px -12px rgba(8,27,69,.35)}
.sxs .sxmenu a{display:flex;flex-direction:column;align-items:flex-start;gap:1px;min-height:0;padding:9px 12px;border:0;border-radius:10px;background:transparent;white-space:normal;color:var(--c-ink,#0E1B3A);font-size:.95rem}
.sxs .sxmenu a small{color:var(--c-mute,#55627F);font-weight:500;font-size:.84rem}
.sxs .sxmenu a:hover,.sxs .sxmenu a:focus-visible{background:var(--k-track,rgba(8,27,69,.06));outline:none}
.sxs .sxmenu a[aria-current]{background:var(--s-tint,#E6EEFA);color:var(--s-acc2,#10358A);border:0}
html[data-mode="dark"] .sxgp{background:rgba(255,255,255,.04)}
html[data-mode="dark"] .sxgp.on{background:color-mix(in srgb,var(--s-sky) 22%,transparent)}
html[data-mode="dark"] .sxs .sxgp.on>a,html[data-mode="dark"] .sxgp.on .sxgpC{color:#fff}
html[data-mode="dark"] .sxs .sxgp>a{background:transparent}
html[data-mode="dark"] .sxs a{background:rgba(255,255,255,.04)}
html[data-mode="dark"] .sxs a[aria-current]{color:#fff;background:color-mix(in srgb,var(--s-sky) 22%,transparent)}
`;

const $ = (s, r = document) => r.querySelector(s);
const href = (page, view) => {
    const p = [];
    if (new URLSearchParams(location.search).has("demo")) p.push("demo");   // stay in sample data across tabs
    if (view) p.push("view=" + view);
    return page + (p.length ? "?" + p.join("&") : "");
};
const pressed = (b) => b && (b.getAttribute("aria-pressed") === "true" || b.getAttribute("aria-selected") === "true");

/** Draw the shell on one of the Students pages. `here` is the page's file name. */
export function mountStudentsShell(here) {
    if ($(".sxn")) return;
    const main = $("main"); if (!main) return;
    if (!$("#sxCss")) { const st = document.createElement("style"); st.id = "sxCss"; st.textContent = CSS; document.head.appendChild(st); }
    document.body.classList.add("sx-on");
    const q = new URLSearchParams(location.search);

    // the page's own title and intro go; Student Work's scan-space chip moves into the hero
    const h1 = main.querySelector("h1"), intro = h1 && h1.nextElementSibling && h1.nextElementSibling.matches("p.sub") ? h1.nextElementSibling : null;
    const wkHero = $(".wk-hero", main), space = $("#space");
    [h1, intro, wkHero].forEach((e) => e && e.classList.add("sxhide"));

    // hero
    const hero = document.createElement("section"); hero.className = "sxh asHead";
    hero.innerHTML = '<div class="sxt"><p class="sxk" id="sxKick">Your classes</p><h1>Students</h1></div><div class="sxc">' +
        '<div class="sxg sxpg" id="sxPer" hidden><button type="button" id="sxPerBtn" aria-haspopup="listbox" aria-expanded="false" aria-controls="sxPerMenu"><span class="sxpgT"><span class="sxpgK">Period</span><b id="sxPerName"></b></span>' + svg("chev", "sxpgDown") + "</button></div>" +
        '<label class="sxg" id="sxFind">' + svg("search") + '<input id="sxFindIn" type="search" placeholder="Find a student" aria-label="Find a student" autocomplete="off"></label></div>';
    if (space) hero.querySelector(".sxc").prepend(space);

    // the five tabs
    const nav = document.createElement("nav"); nav.className = "sxn"; nav.setAttribute("aria-label", "Students");
    const tabLinks = TABS.map(([k, label, ic, parts]) => {
        const a = document.createElement("a"); a.href = href(parts[0][0], parts[0][1]); a.dataset.k = k;
        a.innerHTML = svg(ic) + "<span>" + label + "</span>"; nav.appendChild(a); return a;
    });
    const bar = document.createElement("div"); bar.className = "sxbar";
    const sub = document.createElement("nav"); sub.className = "sxs"; sub.setAttribute("aria-label", "Part");
    const tools = document.createElement("div"); tools.className = "sxtools";
    bar.append(sub, tools); scrollHint(sub);
    main.prepend(hero, nav, bar);
    // the page's own settings for what is showing (Needs help below, Grading period) sit at the right of that row
    [...main.querySelectorAll(":is(.pgBarRow, .cdbar) > label.field")].forEach((f) => { if (f.querySelector("#cut, #term")) tools.appendChild(f); });

    // the page's own view row: hidden, driven from here
    const views = $("#views") || $("#viewTabs");
    if (views) views.classList.add("sxhide");
    const viewBtn = (v) => views && [...views.querySelectorAll("button[data-v]")].find((b) => b.dataset.v === v);
    const nowView = () => {
        if (!views) return "";
        const b = [...views.querySelectorAll("button[data-v]")].find(pressed);
        return b ? b.dataset.v : "";
    };

    // which tab and part is showing: this page, its current view
    let openG = "";   // Dec 11: the group whose menu is open ("" for none)
    const closeMenu = () => { if (openG) { openG = ""; draw(); } };
    document.addEventListener("click", (e) => { if (openG && !e.target.closest(".sxgp")) closeMenu(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && openG) { const k = openG; closeMenu(); const c = [...sub.querySelectorAll(".sxgpC")].find((x) => x.title === "More in " + k); if (c) c.focus(); } });
    const draw = () => {
        const v = nowView();
        let tab = TABS.find((t) => t[3].some((p) => p[0] === here && p[1] === v)) || TABS.find((t) => t[3].some((p) => p[0] === here));
        tabLinks.forEach((a) => (a.dataset.k === tab[0] ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
        sub.replaceChildren();
        const parts = tab[3];
        sub.hidden = parts.length < 2;
        bar.hidden = sub.hidden && !tools.children.length;
        const isCur = ([pg, pv]) => pg === here && (pv === v || !pv || !views);
        const goTo = (a, pg, pv) => { if (pg === here && pv && viewBtn(pv)) a.onclick = (e) => { e.preventDefault(); openG = ""; viewBtn(pv).click(); history.replaceState(null, "", href(pg, pv)); draw(); }; else a.onclick = () => { openG = ""; }; };
        if (parts.some((p) => p[3])) {
            // Dec 11: grouped. The pill opens the group's first part; on the group already showing, it opens the menu.
            const groups = []; parts.forEach((p) => { let g = groups.find((x) => x.k === p[3]); if (!g) groups.push(g = { k: p[3], parts: [] }); g.parts.push(p); });
            if (openG && !groups.some((g) => g.k === openG)) openG = "";
            groups.forEach((g) => {
                if (g.parts.length === 1) {   // a group of one is a plain pill, no menu
                    const [pg, pv] = g.parts[0], a = document.createElement("a"); a.href = href(pg, pv); a.textContent = g.k;
                    if (isCur(g.parts[0])) a.setAttribute("aria-current", "page");
                    goTo(a, pg, pv); sub.appendChild(a); return;
                }
                const on = g.parts.some(isCur), wrap = document.createElement("span"); wrap.className = "sxgp" + (on ? " on" : "");
                const [pg, pv] = g.parts[0], a = document.createElement("a"); a.href = href(pg, pv); a.textContent = g.k;
                if (on) a.setAttribute("aria-current", "page");
                const cb = document.createElement("button"); cb.type = "button"; cb.className = "sxgpC"; cb.innerHTML = svg("chev");
                cb.setAttribute("aria-haspopup", "menu"); cb.setAttribute("aria-expanded", String(openG === g.k)); cb.setAttribute("aria-label", "More in " + g.k); cb.title = "More in " + g.k;
                const toggle = (focusFirst) => { openG = openG === g.k ? "" : g.k; draw(); if (openG && focusFirst) { const f = sub.querySelector(".sxmenu a"); if (f) f.focus(); } else if (!openG) { const c = [...sub.querySelectorAll(".sxgpC")].find((x) => x.title === "More in " + g.k); if (c) c.focus(); } };
                cb.onclick = (e) => { e.stopPropagation(); toggle(e.detail === 0); };
                if (on) a.onclick = (e) => { e.preventDefault(); e.stopPropagation(); toggle(e.detail === 0); }; else goTo(a, pg, pv);
                wrap.append(a, cb);
                if (openG === g.k) {
                    const m = document.createElement("div"); m.className = "sxmenu"; m.setAttribute("role", "menu"); m.setAttribute("aria-label", g.k);
                    g.parts.forEach(([ppg, ppv, label, , note]) => {
                        const it = document.createElement("a"); it.href = href(ppg, ppv); it.setAttribute("role", "menuitem");
                        const b = document.createElement("b"); b.textContent = label; it.append(b);
                        if (note) { const sm = document.createElement("small"); sm.textContent = note; it.append(sm); }
                        if (isCur([ppg, ppv])) it.setAttribute("aria-current", "page");
                        goTo(it, ppg, ppv); m.append(it);
                    });
                    m.onkeydown = (e) => {
                        const its = [...m.querySelectorAll("a")], i = its.indexOf(document.activeElement);
                        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); its[(i + (e.key === "ArrowDown" ? 1 : its.length - 1)) % its.length].focus(); }
                    };
                    wrap.append(m);
                    requestAnimationFrame(() => { const r = m.getBoundingClientRect(), over = r.right - (window.innerWidth - 16); if (over > 0) m.style.left = -over + "px"; });
                }
                sub.appendChild(wrap);
            });
        } else parts.forEach(([pg, pv, label]) => {
            const a = document.createElement("a"); a.href = href(pg, pv); a.textContent = label;
            if (isCur([pg, pv])) a.setAttribute("aria-current", "page");
            goTo(a, pg, pv);
            sub.appendChild(a);
        });
        // Dec 5 (formatting audit): the big heading names the page you're on, not "Students" everywhere, and
        // Find a student shows only on the tabs where it finds someone (Today and Students).
        const cur = parts.find(([pg, pv]) => pg === here && (pv === v || !pv || !views)) || parts[0];
        const title = cur === parts[0] && ["today", "students", "standards", "grades"].includes(tab[0]) ? tab[1] : cur[2];
        const h1 = hero.querySelector("h1"); if (h1.textContent !== title) h1.textContent = title;
        const fw = $("#sxFind"), showFind = tab[0] === "today" || tab[0] === "students"; if (fw.hidden === showFind) fw.hidden = !showFind;
        // a same-page tab switches without loading the page again
        tabLinks.forEach((a) => {
            const t = TABS.find((x) => x[0] === a.dataset.k), [pg, pv] = t[3][0];
            a.onclick = pg === here && pv && viewBtn(pv) ? (e) => { e.preventDefault(); viewBtn(pv).click(); history.replaceState(null, "", href(pg, pv)); draw(); } : null;
        });
        filter();
    };
    if (views) {
        new MutationObserver(draw).observe(views, { subtree: true, attributes: true, attributeFilter: ["aria-pressed", "aria-selected"] });
        // after the page's own script has wired its buttons (it runs right after this one)
        const want = q.get("view");
        // a page may wire its buttons only after its data loads, so wait (up to 8 s) for the button to have its handler
        if (want && viewBtn(want)) {
            const t0 = Date.now();
            const go = () => {
                const b = viewBtn(want);
                if (nowView() === want) return draw();
                if (b && b.onclick) { b.click(); return draw(); }
                if (Date.now() - t0 < 8000) setTimeout(go, 60);
            };
            setTimeout(go, 0);
        }
    }

    // one period picker: it mirrors the page's own period buttons (hidden) and clicks them.
    // Dec 2 (audit fix 11): Assignments, Assignment table and Fact Blitz draw their period row inside the page
    // (.asPerTabs), so the picker used to vanish there and a second period row showed under it. It now mirrors
    // whichever period row the view has, and the line above the title always names the class when it can.
    /* Dec 12 (Eddie, photo of the browser's plain list: "This dropdown needs to be improved"): the period picker is a
       button that opens a styled list in the teacher's colours, the same as Assignments' Showing list: each period
       with its class under it, a tick on the one showing, All periods last. Arrow keys, Home, End, Esc. */
    const perWrap = $("#sxPer"), pbtn = $("#sxPerBtn"), pname = $("#sxPerName"), kick = $("#sxKick");
    let LABELS = null, pmenu = null;
    import("../data/weeks.js?v=64").then((m) => {   // period -> its class's name ("1st" -> "8th Grade"), the same words the other tabs show
        const names = {}; (m.WEEKS || []).forEach((w) => Object.entries(w.classes || {}).forEach(([c, x]) => { if (!names[c] && x && x.label) names[c] = x.label; }));
        LABELS = new Map((m.PERIODS || []).map(([k, c]) => [k, names[c] || ""])); syncPer(); }).catch(() => {});
    const perRow = () => { const p = $("#periodTabs"); if (p && !p.hidden && p.querySelector("button")) return p; return main.querySelector(".asPerTabs"); };
    const setText = (n, t) => { if (n.textContent !== t) n.textContent = t; };
    const keyOf = (b) => b.dataset.k || b.textContent.trim().replace(/\s+period$/i, "");
    const subOf = (b) => { const k = keyOf(b); if (/^all$/i.test(k) || /^all\b/i.test(b.textContent.trim())) return "Every class"; return (b.title && b.title !== b.textContent.trim() ? b.title : (LABELS && LABELS.get(k))) || ""; };
    function syncPer() {
        const per = perRow();
        if (per && !per.classList.contains("sxhide")) per.classList.add("sxhide");
        const bs = per ? [...per.querySelectorAll("button")] : [];
        if (perWrap.hidden !== !bs.length) perWrap.hidden = !bs.length;
        const on = bs.find(pressed);
        setText(pname, on ? on.textContent.trim() : "Pick a period");
        const label = on ? subOf(on) : "";
        setText(kick, label && label !== "Every class" ? label : "Your classes");
        if (pbtn.getAttribute("aria-label") !== "Period: " + pname.textContent + ". Change period") pbtn.setAttribute("aria-label", "Period: " + pname.textContent + ". Change period");
    }
    function pClose(back) {
        if (!pmenu) return; pmenu.remove(); pmenu = null; pbtn.setAttribute("aria-expanded", "false");
        document.removeEventListener("pointerdown", pOut, true); window.removeEventListener("resize", pPlace); window.removeEventListener("scroll", pScroll, true);
        if (back) pbtn.focus();
    }
    function pOut(e) { if (pmenu && !pmenu.contains(e.target) && !pbtn.contains(e.target)) pClose(false); }
    function pScroll(e) { if (pmenu && !(e.target instanceof Node && pmenu.contains(e.target))) pClose(false); }
    function pPlace() {
        if (!pmenu) return;
        const r = pbtn.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight;
        const w = Math.min(280, vw - 24); pmenu.style.width = w + "px";
        pmenu.style.left = Math.max(12, Math.min(r.right - w, vw - w - 12)) + "px";
        if (r.left < vw / 2) pmenu.style.left = Math.max(12, Math.min(r.left, vw - w - 12)) + "px";   // a phone puts the button on the left
        const below = vh - r.bottom - 16, above = r.top - 16;
        if (below < 220 && above > below) { pmenu.style.top = ""; pmenu.style.bottom = (vh - r.top + 8) + "px"; pmenu.style.maxHeight = above + "px"; }
        else { pmenu.style.bottom = ""; pmenu.style.top = (r.bottom + 8) + "px"; pmenu.style.maxHeight = Math.max(160, below) + "px"; }
    }
    function pOpen() {
        if (pmenu) { pClose(true); return; }
        const per = perRow(); const bs = per ? [...per.querySelectorAll("button")] : []; if (!bs.length) return;
        const m = document.createElement("div"); m.className = "sxpgMenu"; m.id = "sxPerMenu"; m.setAttribute("role", "listbox"); m.setAttribute("aria-label", "Period");
        const opts = [];
        bs.forEach((b) => {
            const all = /^all$/i.test(keyOf(b)) || /^all\b/i.test(b.textContent.trim());
            if (all && opts.length) { const hr = document.createElement("div"); hr.className = "sxpgSep"; hr.setAttribute("role", "presentation"); m.append(hr); }
            const o = document.createElement("button"); o.type = "button"; o.className = "sxpgOpt"; o.tabIndex = -1;
            o.setAttribute("role", "option"); o.setAttribute("aria-selected", String(pressed(b)));
            const sub = subOf(b);
            o.innerHTML = svg("tick", "sxpgTick") + '<span class="sxpgOptT"><b></b><span></span></span>';
            o.querySelector("b").textContent = b.textContent.trim(); o.querySelector(".sxpgOptT span").textContent = sub;
            o.onclick = () => { pClose(true); if (!pressed(b)) { b.click(); if (b.dataset.k && !all) saveSharedPeriod(b.dataset.k); } };
            m.append(o); opts.push(o);
        });
        m.addEventListener("keydown", (e) => {
            const i = opts.indexOf(document.activeElement);
            const go = (j) => { e.preventDefault(); opts[(j + opts.length) % opts.length].focus(); };
            if (e.key === "ArrowDown") go(i + 1); else if (e.key === "ArrowUp") go(i - 1);
            else if (e.key === "Home") go(0); else if (e.key === "End") go(opts.length - 1);
            else if (e.key === "Escape") { e.preventDefault(); pClose(true); }
            else if (e.key === "Tab") pClose(false);
        });
        document.body.append(m); pmenu = m; pbtn.setAttribute("aria-expanded", "true"); pPlace();
        document.addEventListener("pointerdown", pOut, true); window.addEventListener("resize", pPlace); window.addEventListener("scroll", pScroll, true);
        const cur = opts.find((o) => o.getAttribute("aria-selected") === "true") || opts[0]; cur.focus({ preventScroll: true }); cur.scrollIntoView({ block: "nearest" });
    }
    pbtn.onclick = pOpen;
    pbtn.addEventListener("keydown", (e) => { if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !pmenu) { e.preventDefault(); pOpen(); } });
    new MutationObserver(syncPer).observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-pressed", "hidden"] });
    syncPer();

    // Find a student: filters the student list on Scores; from anywhere else it opens Scores with the name filled in
    const find = $("#sxFindIn");
    const rows = () => [...document.querySelectorAll("#out .pgRow, #out .pfRow")];
    function filter() {
        const t = find.value.trim().toLowerCase();
        rows().forEach((r) => r.classList.toggle("sxfind-none", !!t && !r.textContent.toLowerCase().includes(t)));
    }
    const onScores = () => here === "progress.html" && nowView() === "students";
    find.oninput = () => { if (onScores() || here === "profiles.html") filter(); };
    find.onkeydown = (e) => {
        if (e.key !== "Enter" || here === "codes.html") return;   // Codes filters its own list as you type
        const t = find.value.trim(); if (!t) return;
        if (onScores()) { const hit = rows().filter((r) => !r.classList.contains("sxfind-none")); if (hit.length === 1) hit[0].click(); return; }
        location.href = href("progress.html", "students") + "&find=" + encodeURIComponent(t);
    };
    if (q.get("find")) {
        find.value = q.get("find");
        const out = $("#out");
        if (out) new MutationObserver(() => {
            filter();
            const hit = rows().filter((r) => !r.classList.contains("sxfind-none"));
            if (hit.length === 1 && !out.dataset.sxOpened) { out.dataset.sxOpened = "1"; hit[0].click(); }
        }).observe(out, { childList: true });
    }

    draw();
    return { sharedPeriod };
}
