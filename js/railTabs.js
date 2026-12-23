/* Anchor Board — the Remote's left panel in four tabs (remote.html only). Eddie, Dec 3, 2026: "make the [left] side
   panel on the remote screen more user friendly, functional, premium".
   The panel had grown to about nine screens of scrolling on a Chromebook: every panel switch, all 30 board looks and the
   whole Sound menu sat open above the things used every class (Live notes, Class tally, Who's out).
   Now a tab strip sits at the top of the panel and stays put:
     Teach   the day's slides, the screens, More screens, Edit lesson, Files
     Class   Live notes, Class tally, Who's out, Class Tracker, Card check
     Panels  every panel switch, with Find a panel (type to narrow, Enter turns on the first match, Esc clears)
     Setup   Board look, Sound, Bell timeline, Record a lesson, Start each class on the seating chart (one open at a time)
   Badges on the tabs show how many panels are on, how many students are out, and a green dot while Live notes runs.
   With the panel folded to its slim strip («), the four tab icons stay; tapping one opens the panel on that tab.
   The tab is kept on this device (localStorage), like the panel's width.
   Nothing moves in the page's HTML and no other script changes: each item in the panel is tagged with its tab, and
   css/railtabs.css hides the other tabs' items. Anything new added to the panel later lands in Setup until it is sorted.
   Phones and narrow windows (860px and under) keep their own layout: every rule is in css/railtabs.css under
   body.console:not(.phone):not(.board) at min-width 861px. The one place for "Show on another screen" is the Menu. */
const KEY = "anchorboard-rail-tab";
const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
const put = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* private window: works, not remembered */ } };
const svg = (d) => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
const TABS = [
    { k: "teach", label: "Teach", tip: "Slides, screens and files", icon: "M3 4.5h18v11H3zM12 15.5V19M8 19.5h8" },
    { k: "class", label: "Class", tip: "Live notes, class tally and who's out", icon: "M15.5 20v-1.2a3.6 3.6 0 0 0-3.6-3.6H7.1a3.6 3.6 0 0 0-3.6 3.6V20M9.5 11.6a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8M20.5 20v-1.2a3.6 3.6 0 0 0-2.6-3.45M15.4 4.95a3.4 3.4 0 0 1 0 6.5" },
    { k: "panels", label: "Panels", tip: "Turn panels on the board on and off", icon: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z" },
    { k: "setup", label: "Setup", tip: "Board look, sound, bell timeline and recording", icon: "M4 6h9M17 6h3M15 4v4M4 12h3M11 12h9M9 10v4M4 18h11M19 18h1M17 16v4" },
];
/** Which tab an item of the panel belongs to. */
function tabOf(e) {
    const id = e.id, href = e.getAttribute("href") || "";
    if (e.classList.contains("railh") || ["slPick", "screens", "scrMore", "editDay", "filesMenu"].includes(id)) return "teach";
    if (["outMenu", "codesMenu", "hubMenu", "notesOpen", "tallyOpen"].includes(id) || /^(tracker|cards)\.html/.test(href)) return "class";
    if (id === "toolsMenu") return "panels";
    return "setup";
}
const wide = () => matchMedia("(min-width: 861px)").matches && !document.body.classList.contains("phone") && !document.body.classList.contains("board");

function mount() {
    const rail = document.querySelector(".cbody > .rail");
    if (!rail || rail.dataset.tabs) return;
    rail.dataset.tabs = "1";
    const body = document.body;
    let cur = TABS.some((t) => t.k === get()) ? get() : "teach";

    /* the strip */
    const head = document.createElement("div"); head.className = "railtabs";
    const list = document.createElement("div"); list.className = "rtlist"; list.setAttribute("role", "tablist"); list.setAttribute("aria-label", "Panel sections");
    const btns = {}, badges = {};
    TABS.forEach((t) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "rtab"; b.dataset.k = t.k; b.id = "rtab-" + t.k;
        b.setAttribute("role", "tab"); b.title = t.tip;
        b.innerHTML = svg(t.icon) + '<span class="rtl">' + t.label + "</span>";
        const g = document.createElement("i"); g.className = "rtbadge"; g.hidden = true; b.appendChild(g); badges[t.k] = g;
        b.onclick = () => { const folded = body.classList.contains("railmin"); pick(t.k, true); if (folded) { const tog = rail.querySelector(".railtoggle"); if (tog) tog.click(); } };
        list.appendChild(b); btns[t.k] = b;
    });
    list.addEventListener("keydown", (e) => {
        const ks = TABS.map((t) => t.k), i = ks.indexOf(cur);
        const n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        let j = n ? (i + n + ks.length) % ks.length : e.key === "Home" ? 0 : e.key === "End" ? ks.length - 1 : -1;
        if (j < 0) return;
        e.preventDefault(); pick(ks[j], true); btns[ks[j]].focus();
    });
    head.appendChild(list);
    rail.insertBefore(head, rail.firstChild);
    const takeToggle = () => { const tog = rail.querySelector(":scope > .railtoggle"); if (tog) head.appendChild(tog); };
    takeToggle();

    /* Panels: find a panel */
    let q = "";
    const find = document.createElement("label"); find.className = "rtfind";
    find.innerHTML = svg("M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4");
    const inp = document.createElement("input"); inp.type = "search"; inp.placeholder = "Find a panel"; inp.setAttribute("aria-label", "Find a panel"); inp.autocomplete = "off"; inp.spellcheck = false;
    const none = document.createElement("p"); none.className = "rtnone"; none.hidden = true; none.setAttribute("role", "status");
    find.appendChild(inp);
    function filter() {
        const dock = document.getElementById("dock"); if (!dock) return;
        const w = q.trim().toLowerCase(); let shown = 0, grp = null, grpHas = false;
        const close = () => { if (grp) grp.classList.toggle("rt-nomatch", !!w && !grpHas); };
        [...dock.children].forEach((c) => {
            if (c.classList.contains("dockh")) { close(); grp = c; grpHas = false; return; }
            if (!c.classList.contains("psw")) return;
            const l = (c.querySelector(".pswl") || c).textContent.toLowerCase(), ok = !w || l.includes(w);
            c.classList.toggle("rt-nomatch", !ok); if (ok) { shown++; grpHas = true; }
        });
        close();
        none.hidden = !w || shown > 0; none.textContent = w && !shown ? "No panel called “" + q.trim() + "”. Try another word, or see All panels and layouts." : "";
    }
    inp.addEventListener("input", () => { q = inp.value; filter(); });
    inp.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && inp.value) { e.preventDefault(); inp.value = q = ""; filter(); return; }
        if (e.key !== "Enter" || !q.trim()) return;
        const first = document.querySelector("#dock > .psw:not(.rt-nomatch)"); if (first) { e.preventDefault(); first.click(); }
    });
    let dockSeen = null;
    const dockWatch = new MutationObserver(() => { if (q) filter(); });

    /* Setup: one section open at a time */
    const setupFold = (d) => {
        if (d.dataset.rtacc) return; d.dataset.rtacc = "1";
        if (wide()) d.open = false;
        d.addEventListener("toggle", () => {
            if (!d.open || !wide() || d.dataset.rtab !== "setup") return;
            rail.querySelectorAll(':scope > details[data-rtab="setup"][open]').forEach((o) => { if (o !== d) o.open = false; });
        });
    };

    /* badges */
    const num = (id) => { const e = document.getElementById(id); const m = e ? /\d+/.exec(e.textContent) : null; return m ? +m[0] : 0; };
    function badge() {
        const set = (k, n, label) => {
            const g = badges[k], txt = n ? String(n) : "";
            if (g.textContent !== txt) g.textContent = txt;   // only on a change: this runs on every change in the panel
            if (g.hidden !== !n) g.hidden = !n;
            btns[k].setAttribute("aria-label", TABS.find((t) => t.k === k).label + (n ? ", " + label : ""));
        };
        set("panels", num("toolCount"), num("toolCount") + " on");
        const out = num("outCount"), ln = document.getElementById("notesOpen"), live = !!(ln && ln.classList.contains("on"));
        set("class", out, out + " out");
        btns.class.classList.toggle("rtlive", live);
        if (live) btns.class.setAttribute("aria-label", btns.class.getAttribute("aria-label") + ", Live notes running");
    }

    /* tag every item of the panel with its tab, and show only the open tab's items */
    function sort() {
        takeToggle();
        if (head !== rail.firstElementChild) rail.insertBefore(head, rail.firstChild);
        [...rail.children].forEach((c) => {
            if (c === head || c.classList.contains("railtoggle")) return;
            if (!c.dataset.rtab) c.dataset.rtab = tabOf(c);
            if (c.id === "toolsMenu" && !find.isConnected) { const s = c.querySelector(":scope > summary"); if (s) s.after(find, none); else c.prepend(find, none); }
            if (c.tagName === "DETAILS" && c.dataset.rtab === "setup") setupFold(c);
            c.classList.toggle("rt-off", c.dataset.rtab !== cur);
        });
        const dock = document.getElementById("dock");
        if (dock && dock !== dockSeen) { dockSeen = dock; dockWatch.observe(dock, { childList: true }); }
        badge();
    }
    function pick(k, keep) {
        cur = k; if (keep) put(k);
        TABS.forEach((t) => { const on = t.k === k; btns[t.k].setAttribute("aria-selected", String(on)); btns[t.k].tabIndex = on ? 0 : -1; });
        rail.dataset.tab = k;
        if (k === "panels" && wide()) { const tm = document.getElementById("toolsMenu"); if (tm && !tm.open) tm.open = true; }
        sort();
        if (keep) rail.scrollTop = 0;
    }

    /* the strip shows icons only when the panel is narrow */
    const fit = () => head.classList.toggle("rtcompact", rail.getBoundingClientRect().width < 236);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(rail);
    fit();
    list.setAttribute("aria-orientation", "horizontal");
    new MutationObserver(() => list.setAttribute("aria-orientation", body.classList.contains("railmin") ? "vertical" : "horizontal")).observe(body, { attributes: true, attributeFilter: ["class"] });

    new MutationObserver(sort).observe(rail, { childList: true });
    /* the counts change as panels go on and students are marked out */
    new MutationObserver(badge).observe(rail, { subtree: true, characterData: true, childList: true, attributes: true, attributeFilter: ["class"] });
    pick(cur, false);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
