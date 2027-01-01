/* ==========================================
   Anchor Board — the Student hub card on the Remote (Dec 23 2026), Class tab. Eddie: "I could close off the arcade that day and I could close off
   the path that day and I could close off the wardrobe that day ... it's intentional and it's not out of control. It's controlled by the teacher".
   Dec 26 (QUEUE 400): the 3D world, by class. Eddie: "maybe there's like a setting or a toggle I could do for each class period ... they spawn into that specific room or area, but they can't go anywhere else ... or I can just not mess with it at all".
   One pick of six, first on the card: just the hub's own page (every class starts there), one area only, quick travel, or the whole town.
   For the period the Remote is on: a switch for each door of the lobby, everyone to the lobby in one tap, what is open right now with Bring the class in,
   how far their game work is (Dec 25, QUEUE 391), and who has answered this week's question. It follows the Remote's period until another one is tapped here.
   Reads and saves through the hub server (functions-hub ops tHub, tDoors, tBring) and only while the card is open and in view.
   mountHubCard(a, anchor), syncHubCard(). a: { el, mode, signedIn, period(), periods() [[per, cls]], today(), call? (tests) }
========================================== */
import { blueprintFor } from "./readiness.js?v=1";

const ICON = { arc: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3M16 12h.01M18 14h.01"/>', mp: '<path d="M9 21h6M10 21l.8-11h2.4l.8 11M10.5 10V6.5L12 4l1.5 2.5V10M4 7.5l3.4.9M20 7.5l-3.4.9"/>', wd: '<path d="M8 3.5 4 5.8 2.5 10l3.3 1.4V20.5h12.4v-9.1l3.3-1.4L20 5.8l-4-2.3a4 4 0 0 1-8 0z"/>', pk: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17M6.2 5.8c3.4 3.4 3.4 9 0 12.4M17.8 5.8c-3.4 3.4-3.4 9 0 12.4"/>', fr: '<circle cx="12" cy="10.5" r="7.5"/><path d="M12 3v15M4.5 10.5h15M6.7 5.2l10.6 10.6M17.3 5.2 6.7 15.8M8.5 21 12 10.5 15.5 21M7 21h10"/>' };
const DOORS = [["arc", "Arcade", "#F2B33D"], ["mp", "My Path", "#3FD6C8"], ["wd", "Wardrobe", "#A98BFF"], ["pk", "Harbor Park", "#46D08A"], ["fr", "Fair island", "#FF8A80"]];
/** Is this door open to them? The park (Dec 24) is out past the Arcade, so it is closed whenever the Arcade is; a server from before it had a switch has it open.
    The fair's island (Dec 24, QUEUE 387) is a zip line from the town, so it is closed with the Arcade too, and it starts closed for every class. */
const openTo = (d, k) => (k === "pk" ? d.pk !== false && !!d.arc : k === "fr" ? d.fr === true && !!d.arc : !!d[k]);
/** Where they can walk: what the server calls it (functions-hub/lobby.js AREAS), its name, the line that says what the pick does, its picture. */
const WALK = [
    ["", "Hub page", "Students click a game and play, with no 3D to load. Every class starts here.", '<rect x="3" y="4.5" width="18" height="13" rx="2.5"/><path d="M3 9h18M9 21h6M7 13h3M14 13h3"/>'],
    ["arc", "Arcade only", "Students start in the Arcade and play any game there. Nothing else opens but My work.", ICON.arc],
    ["pk", "Park only", "Students start in Harbor Park: the fields, the courts and the two stadiums. Nothing else opens but My work.", ICON.pk],
    ["fr", "Fair only", "Students start at the fair: go-karts, putt-putt, the midway and the rides. Nothing else opens but My work.", ICON.fr],
    ["go", "Quick travel", "Students tap a place and land in it. Only that place loads.", '<path d="M12 21s7-6.2 7-11.3A7 7 0 0 0 5 9.7C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.7" r="2.5"/>'],
    ["all", "Whole town", "Students walk everywhere, from the main lobby. This one is the most for a Chromebook to run.", '<path d="M3 20h18M5 20V9l4-3 4 3v11M13 20v-8h6v8M8 12h2M8 16h2M16 15.5h.01"/>'],
];
const areaIn = (r) => (typeof r.ar === "string" ? r.ar : "all"), one = (a) => /^(arc|pk|fr)$/.test(a);   // a server from before this has everyone in the whole town
const LIVE = { notes: "Live notes are open", room: "A review game is open", arena: "A Live Arena game is open", game: "The class game is open" };
const FOLD = "anchor-hub-card", EVERY = 30e3, WHO = 120e3;
let api = null, box = null, body = null, count = null, call = null, picked = "", under = "", timer = 0, tries = 0, told = "", drawn = "", armed = "";
const D = new Map();   // per -> { r, kids, at, who, err, busy, brought }

const per = () => picked || under;
const clsOf = (p) => (api.periods().find((x) => x[0] === p) || [])[1] || "";
/** r: what the server said. A server from before the fair says nothing about it, and there is no switch for it. */
const doorsFor = (p, r) => DOORS.filter(([k]) => (!r || !/^(pk|fr)$/.test(k) || /^(go|all)$/.test(areaIn(r))) && (k === "mp" ? blueprintFor(clsOf(p)) : k !== "fr" || (r && r.d && typeof r.d.fr === "boolean")));
const words = (e) => { const c = String((e && e.code) || "").replace(/^functions\//, ""); return c === "not-found" || c === "internal" || c === "unavailable" || c === "deadline-exceeded" ? "Couldn't reach the student hub. Try again in a minute." : (e && e.message) || "Something went wrong."; };
async function hub(data) {
    if (!call) { if (api.call) call = api.call; else { const { app } = await import("./firebase.js"), { getFunctions, httpsCallable } = await import("https://www.gstatic.com/firebasejs/12.1.0/firebase-functions.js"), fn = httpsCallable(getFunctions(app, "us-central1"), "hub", { timeout: 30000 }); call = async (d) => (await fn(d)).data; } }
    return call(data);
}

export function mountHubCard(a, anchor) {
    api = a; const { el } = a; box = el("details", "menu fold hubmenu"); box.id = "hubMenu"; box.hidden = true; let open = true; try { open = localStorage.getItem(FOLD) !== "0"; } catch (e) { /* open */ } box.open = open;
    const sum = el("summary", null, "Student hub "); count = el("span", "count"); sum.appendChild(count); box.appendChild(sum); body = el("div", "shbody"); box.appendChild(body);
    box.addEventListener("toggle", () => { try { localStorage.setItem(FOLD, box.open ? "1" : "0"); } catch (e) { /* ok */ } if (box.open) tick(true); });
    if (anchor && anchor.after) anchor.after(box); else document.querySelector(".rail").prepend(box);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") tick(); });
    if (window.IntersectionObserver) new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) tick(); }).observe(box);   // the Class tab was opened
    return box;
}
/** Called with the board's redraw. */
export function syncHubCard() {
    if (!api || !box) return; const on = api.mode() === "remote" && api.signedIn(); box.hidden = !on; if (!on) return;
    const p = api.period(); if (p !== under) { under = p; picked = ""; armed = ""; draw(); tick(); } else if (!drawn) draw();
}
const seen = () => box && !box.hidden && box.open && box.offsetParent !== null && document.visibilityState === "visible";
async function tick(now) {
    clearTimeout(timer); if (!seen() || !per()) return; const p = per(), d = D.get(p) || {}, age = Date.now() - (d.at || 0); if (now || age > 8e3) await load(p); clearTimeout(timer); if (seen()) timer = setTimeout(tick, EVERY);
}
async function load(p) {
    const d = D.get(p) || {}; D.set(p, d); if (d.busy || d.loading) return; d.loading = true; const who = !(Date.now() - (d.who || 0) < WHO), my = ++tries, sv = d.sv || 0;   // sv: how many saves there have been. What was asked before one is out of date once it is saved
    try { const r = await hub({ op: "tHub", per: p, cls: clsOf(p), date: api.today(), who }); if (!d.busy && (d.sv || 0) === sv) { d.r = r; d.err = ""; d.at = Date.now(); if (who) { d.kids = r.kids || null; d.who = Date.now(); } } } catch (e) { d.at = Date.now(); if (!d.r) d.err = words(e); if (my) console.warn("Student hub card:", e && e.code); }
    d.loading = false; draw();
}
/** The bell ringer students start themselves (functions-hub/bell.js): the switch, who is done, how each problem went, Time's up. */
function bellEl(head, B, p, r, d) {
    const { el } = api, b = r.bl; if (!b) return; const say = (t, x) => { const q = el("p", "shp", t); if (x) q.classList.add(x); body.appendChild(q); return q; }, going = b.on && !b.x && b.n;
    head("Bell ringer", !b.on ? "" : !b.n ? "None today" : b.x ? "Closed for today" : b.fin + " of " + b.of + " done");
    const row = el("div", "shrow"), ic = document.createElementNS("http://www.w3.org/2000/svg", "svg"), w = el("span"), sw = B("cdSw", null, "bell", () => save(p, { op: "tBell", on: !b.on, date: api.today() }, { bl: Object.assign({}, b, { on: !b.on, x: false, fin: b.fin || 0, of: b.of || 0 }) }).then(() => load(p)));
    ic.setAttribute("viewBox", "0 0 24 24"); ic.setAttribute("aria-hidden", "true"); ic.innerHTML = '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>'; row.style.setProperty("--c", "#46D08A"); w.append(el("b", null, "Students start it"), el("small", null, b.on ? "On" : "Off")); sw.appendChild(el("i")); sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(b.on)); sw.setAttribute("aria-label", "Students start the bell ringer themselves, " + p + " period"); sw.disabled = !!d.busy; row.append(ic, w, sw); body.appendChild(row);
    if (!b.on) { say("Turn it on and today's posted problems open from a button on the hub. Two tries each, and the first one is the score."); return; }
    if (!b.n) { say("No bell ringer problems are on the class page for today, or they have no answers in your week yet."); return; }
    if (b.of) { const bar = el("div", "shbar"), i = el("i"); i.style.width = Math.round((b.fin / b.of) * 100) + "%"; bar.appendChild(i); body.appendChild(bar); }
    if (b.ps && b.ps.some((q) => q.of)) { const g = el("ul", "shps"); b.ps.forEach((q) => { const li = el("li", null, ""), pc = q.of && !q.own ? q.right / q.of : 1; li.append(el("b", null, String(q.n)), el("span", null, q.own ? q.of + " did it" : q.right + " of " + q.of)); if (!q.own && q.of >= 3 && pc < 0.6) li.className = "low"; li.setAttribute("aria-label", "Problem " + q.n + ": " + (q.own ? q.of + " did it on paper" : q.right + " of " + q.of + " right the first time")); g.appendChild(li); }); say("Right the first time, by problem"); body.appendChild(g); }
    if (going && b.not && b.not.length && b.fin + (b.going || 0) > 0) say("Not done yet: " + b.not.join(", "));
    const t = B("shbtn", b.x ? "Open it again" : "Time's up", "belltime", () => save(p, { op: "tBell", x: !b.x, date: api.today() }, { bl: Object.assign({}, b, { x: !b.x }) })); t.disabled = !!d.busy; body.appendChild(t);
    say(b.x ? "It's closed for today. Everything they answered is kept." : "Time's up takes everyone off it. Scores go to Student Progress when the class is done.");
}
/** Game work (Dec 25, QUEUE 391): the standard this class has, how many are done and who to check on. Giving and changing it is the dashboard's (gamework.html), one tap away. A server from before it says nothing of it. */
let topic = null; const some = (l) => (l.length > 8 ? l.slice(0, 7).join(", ") + " and " + (l.length - 7) + " more" : l.join(", "));
function gameEl(head, p, r) {
    const { el } = api, w = r.gw, xs = r.gwx || []; if (w === undefined) return; const say = (t) => body.appendChild(el("p", "shp", /[.]$/.test(t) ? t : t + ".")), go = el("a", "shbtn", w || xs.length ? "Open Game work" : "Give game work"); go.href = "gamework.html?per=" + encodeURIComponent(p); go.dataset.k = "gw";
    head("Game work", !w ? (xs.length ? "A few have their own" : "None right now") : w.of ? w.done + " of " + w.of + " done" : "");
    if (w) {
        if (!topic) import("./gameWorkCard.js?v=8").then((m) => { topic = m.topic; drawn = ""; draw(); }).catch(() => { /* the code says it too */ });
        const l = el("p", "shgw"), t = topic && topic(w.s); l.append(el("b", null, w.s), ...(t && t !== w.s ? [document.createTextNode(" " + t)] : [])); body.appendChild(l); if (w.of) { const bar = el("div", "shbar"), i = el("i"); i.style.width = Math.round((w.done / w.of) * 100) + "%"; bar.appendChild(i); body.appendChild(bar); }
        say(w.n + " right in " + (w.g === 1 ? "one game" : "any of " + w.g + " games") + (w.lk ? ". Everything else waits until they finish." : ".")); if (w.help.length) say("Check in with " + some(w.help)).classList.add("shcheck");
        if (!w.of) say(xs.length ? "Everyone in this class has their own." : "No class list for this period yet."); else if (w.done === w.of) say("Everyone is done."); else if (w.not.length && w.not.length < w.of) say("Not started: " + some(w.not)); else if (w.not.length) say("Nobody has started yet.");
    }
    /* Dec 25, step 3: the few with their own */
    if (xs.length) { const u = el("ul", "shfew"); xs.forEach((x) => { const li = el("li"); li.append(el("b", null, x.who.join(", ")), document.createTextNode(" " + x.s + ", " + (x.of === 1 ? (x.done ? "done" : x.not.length ? "not started" : "working on it") : x.done + " of " + x.of + " done") + (x.help.length ? ". Check in" + (x.of === 1 ? "" : " with " + x.help.join(", ")) : ""))); u.append(li); }); say(w ? "With their own work" : "Nothing for the whole class. With their own work"); body.appendChild(u); }
    if (!w && !xs.length) say("Pick a standard and the games that count for it. It shows on their hub.");
    body.appendChild(go);
}
/** Where they can walk. One pick, saved as it is tapped. */
function walkEl(head, B, p, r, d) {
    if (typeof r.ar !== "string") return; const { el } = api, now = areaIn(r), g = el("div", "shwalk"); head("Where they can walk"); g.setAttribute("role", "radiogroup"); g.setAttribute("aria-label", "Where " + p + " period can walk");
    WALK.forEach(([k, t, , pic], i) => {
        const on = k === now, b = B(null, null, "w" + k, () => { if (k !== now) save(p, { op: "tDoors", ar: k }, { ar: k }); }), ic = document.createElementNS("http://www.w3.org/2000/svg", "svg"); ic.setAttribute("viewBox", "0 0 24 24"); ic.setAttribute("aria-hidden", "true"); ic.innerHTML = pic;
        b.append(ic, el("span", null, t)); b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(on)); b.tabIndex = on ? 0 : -1; b.disabled = !!d.busy;
        b.onkeydown = (e) => { const n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (n) { e.preventDefault(); const l = [...g.children]; l[(i + n + l.length) % l.length].focus(); } }; g.appendChild(b);
    });
    body.appendChild(g); body.appendChild(el("p", "shp", WALK.find((w) => w[0] === now)[2])); const m = el("a", "shbtn", "See the harbor map"); m.href = "harbor.html?per=" + encodeURIComponent(p); m.dataset.k = "map"; body.appendChild(m);   // Dec 27, QUEUE 414: every place at once, with these switches
}
/** Save, and show it straight away; put it back if it didn't go through. */
async function save(p, data, guess) {
    const d = D.get(p); if (!d || !d.r || d.busy) return; const was = d.r; d.sv = (d.sv || 0) + 1; d.busy = true; d.err = ""; d.r = Object.assign({}, was, guess); draw();
    try { const r = await hub(Object.assign({ per: p }, data)); if (r.d) d.r = Object.assign({}, d.r, { d: r.d, all: r.all, ...(typeof r.ar === "string" && { ar: r.ar }) }); if (data.op === "tBell") d.r = Object.assign({}, d.r, { bl: Object.assign({}, d.r.bl, { on: r.on, x: r.x }) }); if (data.op === "tBring") d.brought = Date.now(); } catch (e) { d.r = was; d.err = "That didn't save. " + words(e); }
    d.busy = false; d.at = Date.now(); draw();
}

function draw() {
    if (!body) return; const { el } = api, p = per(), d = D.get(p) || {}, r = d.r, ds = doorsFor(p, r), usual = ds.filter(([k]) => k !== "fr"), up = r ? usual.filter(([k]) => openTo(r.d, k)).length : 0, brought = d.brought && Date.now() - d.brought < 20e3; let open = r ? ds.filter(([k]) => openTo(r.d, k)).length : 0;
    const key = JSON.stringify([p, r, d.kids, d.err, d.busy, brought, api.periods().map((x) => x[0])]); if (key === drawn) return; drawn = key;
    const held = document.activeElement && body.contains(document.activeElement) ? document.activeElement.dataset.k : ""; const B = (cls, t, k, fn) => { const b = el("button", cls, t); b.type = "button"; b.dataset.k = k; b.onclick = fn; return b; };
    const ar = r ? areaIn(r) : "all", lock = one(ar);
    count.textContent = !r ? "" : lock ? WALK.find((w) => w[0] === ar)[1] : up === usual.length ? "Doors open" : up ? up + " of " + usual.length + " open" : "Doors closed"; count.classList.toggle("off", !!r && !lock && up < usual.length);   // the fair is a treat, closed most days: it isn't counted as a door that is missing
    body.replaceChildren();
    const tabs = el("div", "outper"); api.periods().forEach(([x]) => { const b = B(null, x, "p" + x, () => { picked = x; draw(); tick(true); }); b.setAttribute("aria-pressed", String(x === p)); b.setAttribute("aria-label", x + " period"); tabs.appendChild(b); }); body.appendChild(tabs);
    const err = el("p", "outbad", d.err || ""); err.setAttribute("role", "status"); if (d.err) body.appendChild(err);
    if (!r) { if (!d.err) body.appendChild(el("p", "shp", "Loading\u2026")); else body.appendChild(B("shbtn", "Try again", "again", () => { d.err = ""; tick(true); })); return; }
    if (r.link === false) { const n = el("p", "shp", "This period doesn't have its student link yet. Make it on "); const l = el("a", null, "Students, Codes"); l.href = "codes.html"; n.appendChild(l); n.appendChild(document.createTextNode(" and post it for the class.")); body.appendChild(n); return; }
    const head = (t, s) => { const h = el("h3", "shh", t); if (s) h.appendChild(el("em", null, s)); body.appendChild(h); };
    walkEl(head, B, p, r, d);
    if (!lock) head("Doors", "My work is always open");
    if (!lock) for (const [k, t, c] of ds) {
        const on = openTo(r.d, k), off = (k === "pk" || k === "fr") && !r.d.arc, row = el("div", "shrow"), ic = document.createElementNS("http://www.w3.org/2000/svg", "svg"), w = el("span"), sw = B("cdSw", null, "d" + k, () => save(p, { op: "tDoors", [k]: !on }, { d: Object.assign({}, r.d, { [k]: !on }), all: false }));
        ic.setAttribute("viewBox", "0 0 24 24"); ic.setAttribute("aria-hidden", "true"); ic.innerHTML = ICON[k]; row.style.setProperty("--c", c); w.appendChild(el("b", null, t)); w.appendChild(el("small", null, on ? "Open" : off && r.d[k] ? "Closed with the Arcade" : "Closed")); sw.appendChild(el("i")); sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(on)); sw.setAttribute("aria-label", t + " for " + p + " period"); sw.disabled = !!d.busy || off; row.append(ic, w, sw); body.appendChild(row);
    }
    if (lock) open = 1; const all = B("shbtn", !open ? "Open the doors again" : ar === "all" ? "Everyone to the lobby" : "Only My work", "all", () => save(p, { op: "tDoors", all: !open }, open ? { d: Object.fromEntries(Object.keys(r.d).map((k) => [k, false])), all: true, ...(typeof r.ar === "string" && ar !== "all" && { ar: "" }) } : {})); all.disabled = !!d.busy; body.appendChild(all);
    body.appendChild(el("p", "shp", lock ? "Only My work takes everyone out to the hub page, until you open it again. What they finished is kept." : ar !== "all" ? (open ? "Closing a door sends anyone behind it back to the hub page within about half a minute. Only My work closes them all. What they finished is kept." : "Students are on the hub page with the week, My work and the Join button.") : open ? "Closing a door sends anyone behind it back to the lobby within about half a minute, or out of the park" + (ds.length > usual.length ? " or the fair" : "") + " and back to the town. What they finished is kept." + (ds.length > usual.length ? " The fair island stays closed until you open it. Students ride there on the zip line in town." : "") : "Students are in the lobby with the week's board, My work and the Join button."));
    bellEl(head, B, p, r, d);
    gameEl(head, p, r);
    head("Happening now");
    if (r.lv) {
        const l = el("p", "shlive", (LIVE[r.lv.k] || LIVE.game) + " for " + p + " period"); l.prepend(el("i")); body.appendChild(l);
        const g = B("shbtn go", brought ? "On their way" : "Bring the class in", "bring", () => save(p, { op: "tBring", k: r.lv.k }, {})); g.disabled = !!d.busy || brought; body.appendChild(g); if (brought) setTimeout(() => { drawn = ""; draw(); }, 20.5e3);
        body.appendChild(el("p", "shp", "Every hub page that's open for this class goes there after a 3 second count. A student in the middle of an assignment stays put."));
    } else body.appendChild(el("p", "shp", "Nothing yet. Start live notes, a class game or a review game the way you do now, and a Join button lights up on the hub."));
    if (r.ag && d.kids && d.kids.length) {
        const yes = d.kids.filter((x) => x.seen).length, not = d.kids.filter((x) => !x.seen).map((x) => x.nm); head("Seen this week's agenda", yes + " of " + d.kids.length);
        const bar = el("div", "shbar"), i = el("i"); i.style.width = Math.round((yes / d.kids.length) * 100) + "%"; bar.appendChild(i); body.appendChild(bar);
        body.appendChild(el("p", "shp", !not.length ? "Everyone has answered this week's question." : "Not yet: " + not.join(", ")));
    } else { head("Seen this week's agenda"); body.appendChild(el("p", "shp", r.ag ? "No class list for this period yet." : "This week isn't on your class page yet, so the week on the hub is empty. It fills in once the class page has this week.")); }
    if (held) { const b = [...body.querySelectorAll("button, a.shbtn")].find((x) => x.dataset.k === held); if (b && !b.disabled) b.focus({ preventScroll: true }); }
}
