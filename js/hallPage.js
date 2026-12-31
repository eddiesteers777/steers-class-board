/* ==========================================
   Anchor Board — the Arcade Hall's page (Dec 22 2026, QUEUE 328): everything around the 3D. The header, the prompt, the panel beside
   whatever you walked up to, the Game list, Comfort, the walking pad, and the moment a machine's screen turns into the real game.

   js/hubArcade.js loads this file (and css/hall.css) only when a student taps Walk around. It lies over the normal Arcade page, which
   stays underneath and works as always, so the leaderboard, the class game and the saves are the page's own. Nothing in here saves
   or fetches: where you walk, what you look at, which board you pick and the Comfort settings are forgotten when the page closes.

   Phase 2 (Dec 22): the class game's gate, Play a classmate, and the student's own places. Their words are js/hallWords.js; opening one is the
   page's own Store, room, work or view. A pet (or a small light) leads to what is due next.

   The Wardrobe (Dec 22, QUEUE 346): a second room behind the double doors, with the racks, the Store and Make it yours. Trying things on opens the page's own
   panels beside the room's stage: open(what, fit) gives them fit, which shows the look on the stage instead of in the page's dressing room.
   The town (Dec 24, QUEUE 375): the front doors open on the square of Anchor Harbor, with the Main Lobby, the Wardrobe's own building and the dock. The ferry goes to
   My Path, which is a page of its own, and so is the lobby. The zip line at the end of the seaside walk goes to the fair's island (QUEUE 387, js/fairPage.js), for a class whose teacher has opened it: for any other there is no
   word of it here, and none of its files is loaded.
   at: "" just inside the front door, a stop's id, or one of: "me" (straight into the Wardrobe, at the stage), "ward" (just inside the Wardrobe's door), "in:dock" (on the dock, off
   the ferry), "in:zip" (on the seaside walk, off the zip line from the fair), "in:town" (outside the lobby's ferry door, looking at the harbor). Only the room they begin in is made, besides the hall.

   makeHall(o) -> { sync(playing, xp), close() }
   o: { nm, per, at (where to begin: above), ready() (the scores have loaded, or won't), facts(id) (a game) -> { tag, d, facts: [[name, words]], go: [[button, fn]] },
        depth() (does this class have a dive?), pick() (today's machine), board() -> { d, err }, waiting() -> words about XP still to save, or "",
        tg() -> { open, t, n, kids, msg, busy, joined, soon (counting down) }, join(), gate, duel (are those here at all), roomNote() (why a room ended),
        counts() -> null, or { gs: [the games that count], r, n } game work their teacher gave that this student hasn't finished (Dec 25, QUEUE 391 step 2),
        you() (js/hallWords.js; null for the teacher), open(what, fit) (js/hallWords.js's [what, which]) -> "leaving" when the page is going somewhere else, "fit" when its panel is open beside the Wardrobe's stage, left(why), over (the ferry's crossing that is on while this is made, js/crossing.js, or nothing) } why: "" they left, "lost" or "slow" the 3D stopped, "load" it never started
        game() -> { id, t, c }: the machine to be playing on, or null when what has the page isn't one of the machine's games (js/cabPlay.js, Dec 23).
   sync: hubArcade calls it each time the page draws. playing: a game (or the class game's waiting room) has the page. xp: earned since the hall was last up.
========================================== */
import { layout, stop, STOPS, GROUPS, RACKS, ROOMS, W as WARDROOM, isCab, isGame, isPlay, isTable, inWard, inTown } from "./hallStops.js?v=13";
import { LANDED, ZIPASHORE, outside, fairStop, toHall, toHallYaw } from "./townMap.js?v=20";
import { PLACES, SHUT, NOWALK, NOPARK, NOFAIR, FAIRNOW, place, brief, dues, nextUp, paintOf, guide } from "./hallWords.js?v=11";
import { makeCabPlay } from "./cabPlay.js?v=26";
import { makeSound } from "./hallSound.js?v=4";
import { pic } from "./crossing.js?v=23";
import { soundOn, setSound } from "./hubCelebrate.js?v=4";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
const FONTS = "https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap", OPENING = 440;
/** Where they begin when it isn't in the hall (js/hall3d.js start), or null. The way to look, yaw, is in degrees on the hall's map. */
const startOf = (at) => {
    const on = (room, x, z, yaw) => ({ room, x, z, yaw: (yaw * Math.PI) / 180 + Math.PI }), before = (s, d) => { const a = (s.yaw * Math.PI) / 180; return on("town", s.x + d * Math.sin(a), s.z + d * Math.cos(a), s.yaw + 180); };
    const off = { "in:dock": LANDED, "in:zip": ZIPASHORE }[at]; if (off) return on("town", ...toHall(off.x, off.z), toHallYaw(off.yaw)); if (at === "in:town") { const d = outside("ferry"), a = (d.yaw * Math.PI) / 180; return on("town", ...toHall(d.x + 190 * Math.sin(a), d.z + 190 * Math.cos(a)), toHallYaw(0)); }
    if (at === "ward" || inWard(at)) return on("ward", 0, WARDROOM.N + 92, 0); if (/^by:/.test(at) && inTown(at.slice(3))) return Object.assign(before(stop(at.slice(3)), 170), { park: { kick: "west", snap: "north" }[at.slice(3)] || true });   // Dec 27, QUEUE 414: picked on the harbor map: in front of the stand, with nothing opened
    return inTown(at) ? before(stop(at), 130) : null;
};
const comfort = { look: 1, wide: 66, jump: null, bob: null, tier: 0 };   // kept only while this page is open. tier: how plain this Chromebook needed the picture, so the next visit starts there

export function makeHall(o) {
    const body = document.body, root = el("div", "hl"), stage = el("div", "hl-stage"), blinkEl = el("div", "hl-blink"), skip = el("p", "hl-skip"), ui = el("div", "hl-ui"), top = el("div", "hl-top"), tools = el("div", "hl-tools"), tip = el("ul", "hl-tip hl-pop off"), pad = el("div", "hl-pad"), nub = el("i"),
        prompt = btn("hl-prompt hl-pop off", null, () => { if (hall && hall.near) hall.visit(hall.near.id); }), panel = el("section", "hl-panel hl-pop off"), sheetEl = el("section", "hl-sheet hl-pop off"), note = el("div", "hl-note hl-pop off"), wait = el("div", "hl-wait"), live = el("p", "hl-sr"), tag = el("div", "hl-tryon"), load = el("p", "hl-load hl-pop off");
    root.setAttribute("role", "region"); root.setAttribute("aria-label", "Arcade hall"); stage.tabIndex = 0; stage.setAttribute("role", "application"); const NAMES = { hall: "Arcade hall", town: "Town square", ward: "Wardrobe" }, NAMED = { town: "town square", ward: "Wardrobe", park: "park" }, walking = () => stage.setAttribute("aria-label", NAMES[hall ? hall.room : "hall"] + ". Walk with the arrow keys. Press E to step up to something. The Game list button opens every game without walking."); stage.setAttribute("aria-label", NAMES.hall);
    skip.setAttribute("aria-hidden", "true"); pad.setAttribute("aria-hidden", "true"); pad.append(nub); live.setAttribute("aria-live", "polite"); tip.setAttribute("aria-label", "How to get around"); panel.setAttribute("aria-labelledby", "hl-ptitle"); sheetEl.setAttribute("role", "dialog"); sheetEl.setAttribute("aria-labelledby", "hl-stitle");
    [prompt, panel, sheetEl, note].forEach((e) => { e.inert = true; });
    const pkey = el("kbd", null, "E"), pw = el("span"), pname = el("b"), pverb = el("span"); pkey.setAttribute("aria-hidden", "true"); pw.append(pname, pverb); prompt.append(pkey, pw);
    const title = el("h1", null, "Arcade hall"), brand = el("div", "hl-brand"), logo = el("img"), bw = el("div"); logo.src = "brand/logo.svg"; logo.alt = ""; bw.append(title, el("span", null, [o.nm, o.per ? o.per + " period" : ""].filter(Boolean).join(", "))); brand.append(logo, bw);
    const sheetBtn = (cls, words, k) => { const b = btn(cls, words, () => sheet(k, b)); b.dataset.sheet = k; b.setAttribute("aria-expanded", "false"); return b; };
    tools.append(btn("hl-tool", o.home ? o.home.t : "Leave", () => leave("")), sheetBtn("hl-tool", "Comfort", "comfort"), sheetBtn("hl-tool first", "Game list", "list")); tools.firstChild.setAttribute("aria-label", o.home ? o.home.d : "Leave the hall"); top.append(brand, tools);
    load.setAttribute("role", "status"); ui.append(top, note, tip, pad, prompt, load, panel, sheetEl); root.append(stage, blinkEl, el("div", "hl-vig"), skip, ui, el("div", "hl-beam"), tag, wait, live);

    let hall = null, board = null, seenBoard = "", dead = false, away = false; const machine = makeCabPlay({ calm: () => root.classList.contains("calm") });
    /** Read words out. keep: they still get said when something else is said straight after. */
    let saying = 0, kept = ""; const say = (t, keep) => { clearTimeout(saying); if (kept) t = kept + " " + t; kept = keep ? t : ""; live.textContent = ""; saying = setTimeout(() => { live.textContent = t; kept = ""; }, 40); }, tall = matchMedia("(max-aspect-ratio:1/1)"), less = matchMedia("(prefers-reduced-motion: reduce)"), touch = () => root.classList.contains("touch"), ends = [];
    const on = (t, name, fn, how) => { t.addEventListener(name, fn, how); ends.push(() => t.removeEventListener(name, fn, how)); };
    /** Bring something in, or send it off. Off means gone for the eye, the pointer, the Tab key and a screen reader. */
    const show = (e, yes) => { e.classList.toggle("off", !yes); e.inert = !yes; }, rest = () => stage.focus({ preventScroll: true });
    /** Less motion: asked for by the device, or by the student under Comfort. */
    const calm = () => root.classList.toggle("calm", less.matches || !!(hall && hall.set.jump)); on(less, "change", calm); calm();

    /* ---------- what is going on. going: the game a push is on its way to. won: XP just earned here. later: something picked while the view
       was still backing out, done as soon as it lands ---------- */
    let going = null, won = null, later = null, began = -1e9, last = null, passing = false, you = yours(), youWas = JSON.stringify(paintOf(you)), playingNow = false;
    /** A stop's words and what its buttons do: a game's are the page's own, a place's are js/hallWords.js. */
    /** What is this student's own right now, and which machine or table their pet leads to for game work: the first of its games that stands in the hall. */
    function yours() { const y = o.you ? o.you() : null; if (y && y.gw) y.gw.id = y.gw.gs.find((g) => STOPS.some((s) => s.id === g)) || ""; return y; }
    const counting = () => (o.counts && o.counts()) || { gs: [], r: 0, n: 0 };
    const asks = (s) => !!s && (isGame(s) || isPlay(s)), about = (id) => { if (asks(stop(id))) return o.facts(id); const p = place(id, you, o.tg()), n = id === "duel" ? o.roomNote() : ""; return n ? Object.assign(p, { d: n }) : p; };
    /** Do what a button says. k: which button, or what to open (js/hallWords.js). "leaving": the page is on its way somewhere else. */
    const run = (id, k, fit) => { const g = about(id).go, q = Array.isArray(k) ? k : (g[k] || g[0] || [])[1]; return typeof q === "function" ? (q(), "") : q ? o.open(q, fit) : ""; };
    /** Which doors their teacher has closed right now. */
    /** The machines, tables and stands that wear "Counts today": not a stand of Harbor Park while the park is closed (its game opens from the Game list). */
    const signed = () => { const off = closed().park; return counting().gs.filter((id) => !(off && ROOMS.town.stops.some((s) => s.id === id && isPlay(s)))); };
    const closed = () => ({ ward: !!(you && you.shut), walk: !(you && you.walk), park: !!(you && you.noPark), fair: !(you && you.fair) }), noSea = () => !!you && you.sea === false, isTown = () => STOPS.some((s) => s.id === "town");
    /** Is this here to walk to? In the hall, out on the square, or in the Wardrobe while it is open to this class. */
    const here = (id) => STOPS.some((s) => s.id === id) || (isTown() && (inTown(id) ? !(noSea() && (id === "ferry" || id === "lob-ferry")) : inWard(id) && !closed().ward && RACKS.some((s) => s.id === id)));
    const now = () => performance.now(), backing = () => !!hall && hall.inside === "out", after = (fn) => { later = fn; };

    /* ---------- the panel beside whatever you walked up to ---------- */
    const acts = (list) => { const f = el("div", "hl-row"); list.forEach(([cls, t, fn]) => f.append(btn(cls, t, fn))); f.append(btn("hl-ghost", "Step back", () => hall && hall.back())); return f; };
    function boardParts() {
        const t = el("h2"), d = el("p", "hl-d"), mine = el("div", "hl-mine"), hint = el("p", "hl-hint"), groups = [["Which board", () => board.picks(), () => board.pick, (k) => board.set(k)], ["Whose scores", () => board.whos(), () => board.who, (k) => board.set(null, k)]].map(([name, list, now2, pick]) => {
            const w = el("div", "hl-chips"), h = el("h3", null, name); w.setAttribute("role", "group"); w.setAttribute("aria-label", name); let was = "";
            return { h, w, sync() {   // the buttons stay the same ones, so the keyboard's place is never lost
                const all = board.open ? list() : [], key = all.join("|"), held = w.contains(document.activeElement); h.hidden = w.hidden = !all.length; if (key !== was) { was = key; w.replaceChildren(...all.map(([k, words]) => { const b = btn("hl-chip", words, () => { pick(k); changed(); }); b.dataset.k = k; return b; })); }
                for (const b of w.children) { const yes = b.dataset.k === now2(); b.classList.toggle("on", yes); b.setAttribute("aria-pressed", String(yes)); if (yes) { if (held) { b.focus({ preventScroll: true }); inView(b); } if (w.scrollWidth > w.clientWidth) w.scrollTo({ left: b.offsetLeft - (w.clientWidth - b.offsetWidth) / 2, behavior: root.classList.contains("calm") ? "auto" : "smooth" }); } }
            } };
        });
        panel.append(el("p", "hl-tag", "Scores"), t, d); groups.forEach((g) => panel.append(g.h, g.w)); panel.append(mine, hint, acts([])); let mineWas = "";
        panel.sync = () => {
            t.textContent = board.title(); d.textContent = board.about(); groups.forEach((g) => g.sync());
            const y = board.yours(), k = y ? (board.showMe ? "me " + y.n + board.val(y) : "ask") : ""; if (k !== mineWas) { mineWas = k; mine.replaceChildren(...(!k ? [] : k === "ask" ? [btn("hl-ghost", "Find my place", () => { board.showMe = true; panel.sync(); mine.tabIndex = -1; mine.focus({ preventScroll: true }); inView(mine); say("You are number " + y.n + " with " + board.val(y) + "."); })] : [el("b", null, "You're number " + y.n), el("span", null, board.val(y))])); }   // top 10 up front; their own place only if they look for it, as on the page
            const w = o.waiting(); hint.textContent = (w && board.isXp() ? "Your new XP shows here after it saves. " : "") + (touch() || !board.open ? "" : "Arrow keys work too: left and right change the board, up and down change whose scores."); hint.hidden = !hint.textContent;
        }; panel.sync(); return t;
    }
    /** Keep a button in the part of the panel you can see, above the row that stays at the bottom. */
    function inView(b) { const r = b.getBoundingClientRect(), p = panel.getBoundingClientRect(), y = Math.min(p.bottom, panel.lastChild.getBoundingClientRect().top); if (r.bottom > y - 6) panel.scrollTop += r.bottom - y + 10; else if (r.top < p.top + 12) panel.scrollTop -= p.top + 16 - r.top; }
    function changed() { hall.flip(); panel.sync && panel.sync(); say(board.words()); }
    /** Everything in the hall, as buttons: what is due next, every game, and the places. In the drawer, and in the panel at the Game list stand. */
    function gameList(into, close) {
        const row = (s, small, buttons) => { const li = el("li"), n = el("b", null, s.t), r = el("span", "hl-acts"); li.style.setProperty("--c", s.c); if (small) n.append(el("small", null, small)); buttons.forEach(([cls, words, fn]) => { const b = btn(cls, words, fn); b.setAttribute("aria-label", words + ": " + s.t); r.append(b); }); li.append(n, r); return li; }, walk = (id) => ["hl-walk", "Walk there", () => { close(); walkTo(id); }];
        const part = (name, rows) => { if (!rows.length) return; const ul = el("ul", "hl-list"); ul.append(...rows); into.append(el("h3", null, name), ul); return ul; };
        const next = dues(you), cnt = counting(), more = o.more ? o.more() : [], other = (g) => { if (dead || away || !hall || hall.inside) return; const go = () => { if (!dead && !away && hall && !hall.inside) g.go(); }; close(); if (backing()) after(go); else go(); };
        if (next.length) part("Do next", next.map((n, i) => row({ t: n.t, c: "#F2B33D" }, n.when, (STOPS.some((s) => s.id === n.id) ? [i ? walk(n.id) : ["hl-walk", "Follow " + guide(you), () => { close(); follow(); }]] : []).concat([["hl-play" + (i ? "" : " go"), n.go, () => openGame(n.id, n.open)]])))).classList.add("next");   // its display went up only if there was one when the hall opened
        // Dec 25: the games that count for their game work, together and first, wherever they stand. Below, only the others
        const stands = isTown() ? ROOMS.town.stops.filter(isPlay) : [], counted = (id) => cnt.gs.includes(id);
        part("Counts today, " + cnt.r + " of " + cnt.n + " right", cnt.gs.map((id) => { const x = STOPS.find((q) => q.id === id) || stands.find((q) => q.id === id), s = x && o.facts(id).go.length && !(isPlay(x) && closed().park) ? x : null, g = !s && more.find((q) => q.id === id); return s ? row(s, o.facts(id).tag, [walk(id), ["hl-play", "Play", () => openGame(id, 0)]]) : g ? row({ t: g.t, c: "#2FA9C6" }, g.tag, [["hl-play", "Play", () => other(g)]]) : null; }).filter(Boolean));
        for (const [g, { t }] of Object.entries(GROUPS)) part(t, STOPS.filter((s) => isGame(s) && s.g === g && !counted(s.id)).map((s) => { const i = o.facts(s.id), due = (i.facts.find(([k]) => k === "From your teacher") || [])[1]; return row(s, (due ? "From your teacher: " + due : i.tag) + (s.id === o.pick() ? ", today's pick" : ""), [walk(s.id), ["hl-play", "Play", () => openGame(s.id, s.id === "blitz" ? i.go.length - 1 : 0)]]); }));
        if (isTown()) part("Harbor Park", stands.filter((s) => !counted(s.id)).map((s) => { const i = o.facts(s.id), off = closed().park; return row(s, off ? "Closed for now" : i.go.length ? i.tag : "Opens when your class gets to its math", off ? [] : [walk(s.id)].concat(i.go.length ? [["hl-play", "Play", () => openGame(s.id, 0)]] : [])); }));   // Dec 24: the games out on the courts and the field
        part("More games", more.filter((g) => !counted(g.id)).map((g) => row({ t: g.t, c: "#2FA9C6" }, g.tag, [["hl-play", "Play", () => other(g)]])));   // no machine to walk to: they open on the page, and the hall comes back after
        const OPEN = { work: ["view", "work"], path: ["view", "path"], ferry: ["walk"], zip: ["fair"], paint: ["paint"], stats: ["view", "stats"], store: ["store"], me: ["studio", 0], style: ["studio", "looks"] };
        for (const [name, ids] of PLACES) if (name === "Wardrobe" && you && you.shut) { if (isTown()) part(name, [row(stop("ward"), "Closed for now", [])]); } else part(name, (name === "Wardrobe" ? RACKS.filter((s) => here(s.id)) : [...STOPS, ...ROOMS.town.stops.filter((s) => here(s.id))]).filter((s) => ids.includes(s.id) && s.id !== { hall: "in", town: "town" }[hall ? hall.room : "hall"]).sort((x, y) => ids.indexOf(x.id) - ids.indexOf(y.id)).map((s) => row(s, brief(s.id, you, o.tg()), [walk(s.id)].concat(s.id === "town" || s.id === "in" || (s.id === "ferry" && closed().walk) || (s.id === "zip" && closed().fair) ? [] : s.id === "lob-arcade" ? [["hl-play", "Go in", () => { close(); lobby(s.id); }]] :
            s.id === "class" ? (o.tg().open ? [["hl-play", "Join", () => { close(); o.join(); }]] : []) : s.id === "duel" ? [["hl-play", "Start", () => openGame("duel", ["room", "make"])], ["hl-play", "Join", () => openGame("duel", ["room", "join"])]] : [["hl-play", s.id === "zip" ? "Ride" : "Open", () => openGame(s.id, OPEN[s.id])]]))).concat(name === "Around town" && you && you.fair && isTown() && !here("zip") ? [row({ t: "Zip line to the fair", c: "#FF9A62" }, "Open now", [["hl-play", "Ride", () => { const go = () => { if (!dead && !away && hall && !hall.inside) start("zip", ["fair"]); }; close(); if (backing()) after(go); else go(); }]])] : []));   // the fair opened while they were in here: its station stands in the town they come out to next time, so from here it opens at once
    }
    /** What the Game list says about them and the class right now: when it changes while the list is up, the list is made again. */
    const listKey = () => JSON.stringify([dues(you), counting(), closed(), hall ? hall.room : "", PLACES.map(([, ids]) => ids.map((x) => brief(x, you, o.tg()))), isTown() && ROOMS.town.stops.filter(isPlay).map((s) => o.facts(s.id).go.length)]);
    /** Put a stop's words in the panel (or, right after a game, what it earned). */
    function fill(id) {
        const key = id + (won ? " won " + won.xp : ""); if (panel.dataset.key === key) return; panel.dataset.key = key; const s = stop(id); let t; panel.style.setProperty("--c", s.c); panel.className = panel.className.replace(/ (is|won)\S*/g, "") + " is-" + id + (won ? " won" : ""); panel.sync = null; panel.replaceChildren();
        if (won) { t = el("h2", null, "+" + won.xp + " XP"); const k = won.k; panel.append(el("p", "hl-tag", s.t), t, el("p", "hl-d", (won.xp > 60 ? "More XP than this machine has tickets for. " : "One ticket for every XP you earned. ") + (o.waiting() || "It's in your total.")), acts([["hl-main", "Play again", () => openGame(id, k)]])); }
        else if (id === "board") t = boardParts();
        else if (id === "list") { t = el("h2", null, "Game list"); panel.append(el("p", "hl-tag", "Everything in the hall"), t); gameList(panel, () => {}); panel.append(acts([])); const was = listKey(); panel.sync = () => { if (listKey() === was) return; const held = panel.contains(document.activeElement); stale(); fill("list"); if (held) aim(); }; }
        else {
            const i = about(id), d = el("p", "hl-d"), dl = el("dl"); t = el("h2", null, s.t); panel.append(el("p", "hl-tag", i.tag), t, d, dl); let row = null, was = "", goWas = null;
            const put = (i) => {   // the same panel, with the words as they are now
                const k = JSON.stringify([i.d, i.facts]), g = i.go.map(([w, q]) => w + (Array.isArray(q) ? q : "")).join("|"); if (k !== was) { was = k; d.textContent = i.d; dl.hidden = !i.facts.length; dl.replaceChildren(...i.facts.map(([a, b]) => { const r = el("div"); r.append(el("dt", null, a), el("dd", null, b)); return r; })); }
                if (g === goWas) return; const held = !!row && row.contains(document.activeElement), next = acts(i.go.map(([words, what], k) => [k ? "hl-ghost" : "hl-main", words, () => (id === "class" ? o.tg().busy || o.join() : openGame(id, asks(s) ? k : what))])); goWas = g; if (row) row.replaceWith(next); else panel.append(next); row = next; if (held) aim();
            };
            put(i); if (!isGame(s)) panel.sync = () => put(about(id));
        }
        t.id = "hl-ptitle"; panel.scrollTop = 0;
    }
    const aim = () => { const b = panel.querySelector(".hl-main, .hl-chip.on, .hl-play, .hl-ghost"); if (!b) return; b.focus({ preventScroll: true }); if (b.closest(".hl-list")) return; const r = b.getBoundingClientRect(), p = panel.getBoundingClientRect(); if (r.bottom > p.bottom - 6) panel.scrollTop += r.bottom - p.bottom + 12; };
    /** Words about a game can change while you play it (a new best, a try used), so they are read again each time you step up. */
    const stale = () => { panel.dataset.key = ""; };
    function showPanel(id) { fill(id); if (panel.sync) panel.sync(); show(panel, true); if (!open) aim(); say(won ? "You earned " + won.xp + " XP." : stop(id).t + ". " + (id === "board" ? board.words() : id === "list" ? "" : about(id).d)); }

    /* ---------- into a game and back ---------- */
    let tvEnd = 0; const tvStop = () => { clearTimeout(tvEnd); for (const e of [root, body]) e.classList.remove("hl-tvin", "hl-tvout"); void root.offsetWidth; }, tv = (name) => { tvStop(); if (root.classList.contains("calm")) return; for (const e of [root, body]) e.classList.add(name); tvEnd = setTimeout(tvStop, OPENING + 60); };
    /** Go to a stop: walk up if need be, move into its screen, open what it is for. k: which of its buttons, or what to open. Safe to ask twice, from anywhere, at any moment. */
    function openGame(id, k) {
        if (dead || away || !hall || hall.inside === "in") return; closeSheet(); if (!here(id)) { if (inWard(id) && you && you.shut) toast(SHUT); else run(id, k); return; } if (id === "ferry" && closed().walk) { toast(NOWALK); return; } if (id === "zip" && closed().fair) { toast(NOFAIR); return; } if (isPlay(stop(id)) && closed().park) { toast(NOPARK); return; } if (backing()) { after(() => openGame(id, k)); return; }
        won = null; stale(); show(panel, false); show(prompt, false); rest(); going = { id, k }; say((hall.dock === id ? "Opening " : "Walking to ") + stop(id).t + "."); if (id !== "zip" && (id !== "ferry" || (Array.isArray(k) && k[1] === "flat"))) { hall.dive(id, () => start(id, k)); return; }
        const g = going; root.classList.add("sailing"); (id === "zip" ? hall.zip() : hall.sail()).then((yes) => { if (dead) return; if (yes) { if (!away) start(id, k); } else { root.classList.remove("sailing"); if (going === g) going = null; } });   // the ferry takes them out before My Path opens, and the zip line before the fair does
    }
    /** The Main Lobby from the Game list: walked up to from the square, opened at once from indoors. */
    function lobby(id) { const k = ["lobby", id.slice(4)]; if (dead || away || !hall || hall.inside) return; if (hall.room === "town") openGame(id, k); else start(id, k); }
    /** The screen fills the view: the real game takes over. It draws the page, and the page calls sync(true). */
    function start(id, k) {
        going = null; last = { id, k }; const r = run(id, k, inWard(id) && id !== "style" ? fit : null), out = () => { if (!dead && !away && hall && hall.inside === "on") hall.surface(0, () => landed(id)); }; if (dead || away || !hall) return; if (r === "fit") { root.classList.add("fitting"); ui.inert = true; stage.setAttribute("aria-label", "Your character on the stage. The left and right arrow keys turn it round."); return; }
        if (r === "leaving") { root.classList.add("leaving"); skip.textContent = "Opening it now\u2026"; say("Opening it now."); setTimeout(() => { skipWords(); out(); }, 5000); return; }   // the page is on its way to the assignment. If it never gets there, back out
        out();   // nothing opened: back out again
    }
    /** While the page's Make it yours or Store is open beside the Wardrobe's stage. room: the same call the page's own dressing room takes (js/char3d.js room). closed: the panel shut. */
    const fit = {
        room(v) {
            if (dead || !hall || hall.room !== "ward") return false; const on = v.on || {}, t = v.title ? v.title.textContent : ""; hall.wear({ look: v.lk, pet: on.pe || "", hd: on.hd || "", hn: on.hn || "", au: on.au || "", title: t, note: v.note || "", part: v.part || "body", back: !!v.yaw });
            const k = [v.nm, t, v.note].join("|"); if (tag.dataset.k !== k) { tag.dataset.k = k; tag.replaceChildren(el("b", null, v.nm || o.nm), ...(t ? [el("span", null, t)] : []), ...(v.note ? [el("small", null, v.note)] : []), el("em", null, touch() ? "Drag to spin" : "Drag, or use the arrow keys, to turn yourself round")); } return true;
        },
        closed() { if (dead) return; root.classList.remove("fitting"); ui.inert = false; walking(); began = now(); if (!hall) return; hall.wear(null); fresh(); const id = hall.dock; if (id && hall.inside === "on") hall.surface(0, () => landed(id)); },
        /** The Escape that closed the panel has done its job (js/hall3d.js would step back with it). */
        used(e) { used = e; },
    };
    const skipWords = () => { root.classList.remove("leaving"); skip.textContent = touch() ? "Tap to skip" : "Press any key to skip"; };
    /** Joined at the gate: through the light, then the waiting room. */
    function pass() { passing = true; show(panel, false); rest(); hall.dive("class", () => { passing = false; if (dead || away) return; if (playingNow) hide(); else hall.surface(0, () => landed("class")); }); }
    /** Their pet (or the small light) runs ahead to what is due next, and they walk after it. */
    function follow() {
        const n = nextUp(you); if (!hall || (n && !here(n.id))) return; if (!n) { toast("You're all caught up."); return; }
        if (backing()) { after(follow); return; } if (hall.dock === n.id) { walkTo(n.id); return; } won = null; stale(); rest(); const g = guide(you); say(g[0].toUpperCase() + g.slice(1) + " is leading you to " + stop(n.id).t + "."); hall.visit(n.id, { lead: true });
    }
    function landed(id) { if (dead || !hall) return; const go = later; later = null; if (go) { setTimeout(go, 0); return; } fresh(); hall.refit(); showPanel(id); }
    /** Put the machine round the game that has the page (js/cabPlay.js), or take it away when that isn't one of the machine's games. */
    const onMachine = () => { const m = o.game ? o.game() : null; if (m) machine.on(m.id, m); else machine.off(); return !!m; };
    /** A game has the page: out of its way, with the clock stopped. */
    function hide() {
        away = true; later = null; sound.rest(true); closeSheet(); show(panel, false); show(prompt, false); body.classList.remove("hl-on"); root.classList.add("away"); root.inert = true; if (!onMachine()) tv("hl-tvin"); if (!hall) return;
        if (hall.inside === "in") { const p = hall.P; hall.place(p.x, p.z, p.yaw, 0); root.classList.remove("docked", "diving"); going = null; } else hall.refit(); hall.sleep(true);
    }
    /** The game is over, or they left it: the hall comes back where it was. xp: paid out in tickets. */
    function back(xp) {
        began = now(); away = passing = false; sound.rest(false); skipWords(); const framed = machine.up; machine.off(); body.classList.add("hl-on"); root.classList.remove("away"); root.inert = false; if (!framed) tv("hl-tvout"); const was = toasting; fresh(); const news = toasting !== was ? note.textContent : ""; if (!hall) return;
        hall.sleep(false); const id = hall.dock, on = id && hall.inside === "on", cab = on && isCab(stop(id)); stale(); hall.frame(0, 0.001, true);   // the window may have changed while the hall slept: measure again before the view pulls out
        won = xp > 0 && cab ? { id, k: last && last.id === id ? last.k : 0, xp } : null; rest();
        if (xp > 0 && !cab) toast("+" + xp + " XP", news); if (on) { hall.surface(won ? xp : 0, () => landed(id)); hall.frame(0, 0.001); return; }   // the machine's own screen shows before the page folds away
        if (id && !hall.busy) landed(id);
    }
    /** The page has drawn itself again. */
    function sync(playing, xp) {
        if (dead) return; playingNow = playing; const g = playing && !away && hall && !hall.busy && !hall.inside && hall.dock === "class" ? o.tg() : null;
        if (g && g.joined && !g.soon) { pass(); return; } if (playing && !away) { if (!passing || o.tg().soon) hide(); } else if (!playing && away) back(xp); else if (!playing) fresh(); else onMachine();   // counting down already: no time for a walk through the light
    }
    /** New scores, or a class game that opened or closed. */
    function fresh() {
        const { d, err } = o.board(); if (board) { const k = JSON.stringify(d || null) + err; if (k !== seenBoard) { seenBoard = k; board.take(d, err); if (hall) hall.flip(true); if (panel.sync && hall && hall.dock === "board") panel.sync(); } }
        you = yours(); const y = paintOf(you), yk = JSON.stringify(y); if (yk !== youWas) { youWas = yk; if (hall) hall.mine(y); } if (hall) hall.counts(signed());
        const off = closed(); for (const [k, words] of [["ward", SHUT], ["walk", NOWALK], ["park", NOPARK], ["fair", NOFAIR]]) if (off[k] !== shutWas[k] && (hall || k !== "fair")) { shutWas = Object.assign({}, shutWas, { [k]: off[k] }); if (hall && k !== "walk" && k !== "fair") hall.shut(off[k], k); if (off[k] && isTown() && !(k === "walk" && noSea())) toast(words); else if (k === "fair" && isTown() && !here("zip")) toast(FAIRNOW); }   // the fair opened, and this town has no zip line, since it was made before that: they are told how to get to it (when the hall is up, not while it is still opening). My Path or the fair closed: nobody is moved, the ferry (or the zip line) only stops (paintOf tells the town)
        const g = o.tg(), at = hall && hall.dock, gate = at === "class" && !hall.inside; if (hall && g.open !== lit) { lit = g.open; hall.gate(lit); if (gate && !panel.inert) say(lit ? "The gate is open. " + about("class").d : "The class game closed."); }
        if (hall && hall.near && ["class", "ward", "ferry", "zip"].includes(hall.near.id)) pverb.textContent = brief(hall.near.id, you, g);
        if (hall && at && at !== "board" && !panel.inert && panel.sync) panel.sync(); if (open === "list") relist();
        if (g.msg !== msgWas) { msgWas = g.msg; if (g.msg && !g.open && !gate) toast(g.msg); }   // "Your teacher closed the class game", once
        if (toasting) return; const k = g.open && !gate ? g.t + "|" + g.n + "|" + g.msg + "|" + g.busy : ""; if (k === noteWas) return; const words = k && g.t + "|" + g.msg; noteWas = k; if (!k) { show(note, false); noteSaid = ""; return; } if (words !== noteSaid) { noteSaid = words; say(gameWords(), true); }   // read out once, not each time someone joins
        const p = el("p"), b = btn("hl-main sm", g.busy ? "Joining\u2026" : "Join", () => o.join()), held = note.contains(document.activeElement); p.append(el("b", null, g.t), el("span", g.msg ? "" : "n", g.msg || g.n)); b.disabled = g.busy; note.replaceChildren(p, b); show(note, true); if (held) joining = true; if (joining && !g.busy) { joining = false; if (held || document.activeElement === body) b.focus({ preventScroll: true }); }   // a greyed-out Join can't keep the keyboard: it gets it back
    }
    let shutWas = closed(), toasting = 0, joining = false, lit = false, noteWas = "", noteSaid = "", gameWords = () => { const g = o.tg(); return g.t + ". " + (g.msg || g.n); }, msgWas = o.tg().msg; const toast = (t, then) => { clearTimeout(toasting); const p = el("p"); p.append(el("b", null, t)); note.replaceChildren(p); noteWas = "toast"; show(note, true); say(t, true); toasting = setTimeout(() => { toasting = 0; if (dead) return; if (then) toast(then); else fresh(); }, 4200); };   // then: what is said after it

    /* ---------- the drawer: every game without walking, and Comfort ---------- */
    let open = "", from = null, listWas = "", relist = () => {}; const opener = (k) => tools.querySelector('[data-sheet="' + k + '"]');
    function closeSheet(again) { if (!open) return; open = ""; show(sheetEl, false); root.classList.remove("sheeted"); tools.querySelectorAll("[data-sheet]").forEach((b) => b.setAttribute("aria-expanded", "false")); if (again) { if (hall && hall.dock && !hall.busy && !panel.inert) aim(); else if (from && from.offsetParent) from.focus({ preventScroll: true }); else rest(); } }
    function sheet(k, b) {
        if (!hall) return; if (open === k) { closeSheet(true); return; } open = k; from = b || opener(k); tools.querySelectorAll("[data-sheet]").forEach((x) => x.setAttribute("aria-expanded", String(x === from))); sheetEl.replaceChildren();
        const h = el("div", "hl-shead"), t = el("h2", null, k === "list" ? "Game list" : "Comfort"); t.id = "hl-stitle"; h.append(t, btn("hl-x", "Close", () => closeSheet(true))); sheetEl.append(h);
        if (k === "list") { sheetEl.append(el("p", "hl-d", "No walking needed. Open anything from here, or have the hall walk you there.")); const box = el("div", "hl-games"), fillBox = () => { listWas = listKey(); box.replaceChildren(); gameList(box, () => closeSheet()); }; fillBox(); sheetEl.append(box); relist = () => { if (listKey() === listWas) return; const f = document.activeElement, was = box.contains(f) ? f.getAttribute("aria-label") : null, y = sheetEl.scrollTop; fillBox(); sheetEl.scrollTop = y; if (was != null) ([...box.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === was) || h.lastChild).focus({ preventScroll: true }); }; const s = stop("board"), li = el("li"), n = el("b", null, board.name()), r = el("span", "hl-acts"), ul = el("ul", "hl-list"); li.style.setProperty("--c", s.c); r.append(btn("hl-walk", "Walk there", () => { closeSheet(); walkTo("board"); })); r.firstChild.setAttribute("aria-label", "Walk there: " + board.name()); li.append(n, r); ul.append(li); sheetEl.append(el("h3", null, "Scores"), ul); }
        else comfortParts();
        root.classList.add("sheeted"); show(sheetEl, true); sheetEl.scrollTop = 0; h.lastChild.focus({ preventScroll: true });
    }
    function comfortParts() {
        const range = (name, lo, hi, st, key, words) => { const w = el("label", "hl-rng"), i = el("input"), v = el("output"), put = () => { v.textContent = words(+i.value); i.setAttribute("aria-valuetext", words(+i.value)); i.style.setProperty("--p", ((i.value - lo) / (hi - lo)) * 100 + "%"); }; w.htmlFor = i.id = "hl-c-" + key; i.type = "range"; i.min = lo; i.max = hi; i.step = st; i.value = hall.set[key]; put(); i.oninput = () => { hall.set[key] = comfort[key] = +i.value; put(); }; w.append(el("span", null, name), v, i); sheetEl.append(w); };
        range("Look speed", 0.4, 1.8, 0.2, "look", (v) => Math.round(v * 100) + "%"); range("How wide you see", 54, 82, 2, "wide", (v) => v + "\u00B0");
        const c = el("label", "hl-chk"), i = el("input"); i.type = "checkbox"; i.id = "hl-c-jump"; i.setAttribute("role", "switch"); i.checked = hall.set.jump; i.onchange = () => { hall.set.jump = comfort.jump = i.checked; calm(); }; c.append(el("span", null, "Jump straight to things instead of gliding"), i); sheetEl.append(c);
        const sw = (id, words, now, set) => { const c2 = el("label", "hl-chk"), i2 = el("input"); i2.type = "checkbox"; i2.id = id; i2.setAttribute("role", "switch"); i2.checked = now; i2.onchange = () => set(i2.checked); c2.append(el("span", null, words), i2); sheetEl.append(c2); };
        sw("hl-c-bob", "Walk sway: the view moves a little with each step", hall.set.bob, (v) => { hall.set.bob = comfort.bob = v; });
        sw("hl-c-snd", "Sound: footsteps, waves, wind and gulls", soundOn(), (v) => { setSound(v); sound.sync(); });   // the site's one sound switch, the same as on the Arcade page
        if (!touch()) { const k = el("dl", "hl-keys"); [[["Arrow keys"], "walk and turn"], [["A", "D"], "step to the side"], [["E"], "step up to something"], [["Esc"], "step back"]].forEach(([a, b]) => { const dt = el("dt"); a.forEach((x) => dt.append(el("kbd", null, x))); k.append(dt, el("dd", null, b)); }); sheetEl.append(el("h3", null, "Keys"), k); }
        sheetEl.append(el("p", "hl-hint", "The view never shakes. If this Chromebook is set to reduce motion, jumping starts on and walk sway starts off."));
    }
    function walkTo(id) { if (!hall || !here(id)) return; if (isPlay(stop(id)) && closed().park) { toast(NOPARK); return; } if (backing()) { after(() => walkTo(id)); return; } if (hall.dock === id && !hall.busy) { show(panel, true); aim(); return; } won = null; stale(); rest(); say("Walking to " + stop(id).t + "."); hall.visit(id); }

    /* ---------- Escape goes back one step, wherever you are. The second half of a double tap or a held key never counts ---------- */
    /** How long after t this click or key happened: by its own time, since a slow computer can get round to it late. */
    const gone = (e, t) => { const d = e.timeStamp - t; return d < -3e3 ? now() - t : d; }, soon = (e) => gone(e, began) < 420;
    let used = null;   // the Escape that closes the Store wakes the hall before it gets here: it has done its job
    on(window, "keydown", (e) => {
        if (away || dead) { used = e; return; } if (e.repeat && (e.code === "Enter" || e.code === "Space") && e.target.closest && e.target.closest("button")) { e.preventDefault(); return; }
        if (!hall) { if (e.code === "Escape") leave(""); return; }
        if (hall.inside === "in") { if (e.code !== "Tab" && soon(e)) { e.preventDefault(); e.stopImmediatePropagation(); } return; }
        if (e.code === "Escape" && root.classList.contains("fitting")) { used = e; return; }
        if (e.code === "Escape" && open) { e.stopImmediatePropagation(); closeSheet(true); }
    }, true);
    for (const box of [sheetEl, panel]) box.addEventListener("keydown", (e) => {   // these keys scroll the drawer, they don't walk behind it. Set by hand, so a slow device scrolls at once
        if (box === panel ? hall && hall.dock !== "list" : false) return; if (e.code === "Escape") return; if (box === sheetEl) e.stopPropagation(); const page = box.clientHeight * 0.85, by = { ArrowDown: 56, ArrowUp: -56, PageDown: page, PageUp: -page, End: 1e5, Home: -1e5 }[e.code];
        if (by && e.target.tagName !== "INPUT" && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); e.stopPropagation(); box.scrollTop += by; }
    });
    let poked = -1e9, shifted = -1e9; stage.addEventListener("pointerdown", (e) => { poked = now(); if (hall && hall.inside && soon(e)) e.stopPropagation(); else if (open && hall) { e.stopPropagation(); closeSheet(); rest(); } }, true);

    stage.addEventListener("mousedown", (e) => { if (hall && hall.dock && !panel.inert && !open) e.preventDefault(); });   // a click on the picture leaves the keyboard on the panel's button
    top.addEventListener("mousedown", (e) => { if (!e.target.closest("button")) e.preventDefault(); });
    for (const box of [panel, note]) box.addEventListener("click", (e) => { if (e.detail && gone(e, box === note ? Math.max(poked, shifted) : poked) < 420) { e.preventDefault(); e.stopPropagation(); } }, true);   // jumping, the panel can come up under the second click of a double click, and the note moves as you set off

    /* ---------- the walking pad for touch, and how to get around ---------- */
    let pid = null; const letGo = () => { pid = null; nub.style.transform = ""; if (hall) hall.stick(0, 0); }, padMove = (e) => { const r = pad.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } nub.style.transform = "translate(" + x * R * 0.55 + "px," + y * R * 0.55 + "px)"; const z = (v) => (Math.abs(v) < 0.14 ? 0 : v); if (hall) hall.stick(z(x), z(y)); };
    pad.addEventListener("pointerdown", (e) => { if (pid !== null) return; pid = e.pointerId; try { pad.setPointerCapture(pid); } catch { /* fine */ } padMove(e); moved(); }); pad.addEventListener("pointermove", (e) => { if (e.pointerId === pid) padMove(e); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => pad.addEventListener(n, (e) => { if (e.pointerId === pid) letGo(); })); on(window, "blur", letGo);
    let started = false; const moved = () => { if (started || !hall) return; started = true; setTimeout(() => show(tip, false), 2600); };
    function hands(t) {
        root.classList.toggle("touch", t); skipWords();
        tip.replaceChildren(...(t ? [["Pad", "Walk"], ["Drag", "Look"], ["Tap", "Go there"]] : [["Arrow keys", "Walk"], ["Drag", "Look"], ["Click", "Go there"], ["E", "Step up"]]).concat(nextUp(you) ? [[you.pet ? "Your pet" : "The light", "Leads to what's next"]] : []).map(([a, b]) => { const li = el("li"); li.append(el("kbd", null, a), el("span", null, b)); return li; })); tip.inert = false;
    }
    hands(matchMedia("(pointer: coarse)").matches); on(window, "pointerdown", (e) => { if (e.pointerType === "touch" && !touch()) hands(true); }, true);   // a Chromebook with a touch screen gets the pad at the first touch
    on(window, "keydown", (e) => { if (away) return; moved(); if (touch() && !matchMedia("(pointer: coarse)").matches && /^(Arrow|Key[WASDE]$)/.test(e.code)) hands(false); });   // back on the keys: their hints come back too
    stage.addEventListener("pointerdown", moved);

    /* ---------- how much of the window is left for what you walked up to: measured from the real panel, so nothing is ever behind it ---------- */
    const head = () => ui.style.setProperty("--hd", Math.ceil(tools.getBoundingClientRect().bottom) + "px"); if (typeof ResizeObserver === "function") { const r = new ResizeObserver(head); r.observe(top); ends.push(() => r.disconnect()); } on(window, "resize", head);
    const low = matchMedia("(max-width:71.99em) and (min-aspect-ratio:1/1)"); let room = null; const free = () => {
        const W = innerWidth, H = innerHeight; if (away && room) return room; if (hall && hall.room === "ward" && (hall.inside === "in" || hall.inside === "on")) return innerWidth <= 760 ? { w: 0.98, h: 0.36, x: 0, y: 0.62 } : { w: ((W - Math.min(430, W)) / W) * 0.96, h: 0.86, x: -Math.min(430, W) / W, y: 0 };   // beside the page's own panel (css/hub.css .hs-panel)
        const y = tools.getBoundingClientRect().bottom + 10; if (hall && hall.dock) fill(hall.dock);
        if (tall.matches) { const p = panel.offsetHeight / H; return (room = { w: 0.96, h: Math.max(0.24, 1 - p - y / H - 0.01), x: 0, y: p - y / H }); }
        const w = panel.offsetWidth + 40, n = low.matches && !note.classList.contains("off") ? 72 : 0; return (room = { w: ((W - w) / W) * 0.94, h: Math.max(0.3, 1 - (y + 16 + n) / H), x: -w / W, y: -(y - 16 - n) / H });   // n: the class game's note, along the bottom in a small window
    };

    /* ---------- opening the doors, and closing them ---------- */
    const bar = el("i"), words = el("p", null, "Opening the hall"); words.setAttribute("role", "status"); { const pic = el("img"), t = el("div", "hl-bar"); pic.src = "brand/logo.svg"; pic.alt = ""; t.append(bar); wait.append(pic, words, t, btn("hl-ghost", "Never mind", () => leave(""))); }
    pic(wait, inWard(o.at) || o.at === "ward" ? "ward" : !o.at || !startOf(o.at) ? "arcade" : "town");
    let over = o.over || null; const ashore = () => { const c = over; over = null; if (c) c.end(); };
    const step = (k) => { bar.style.width = Math.round(k * 100) + "%"; };
    const VERB = { board: "Change the board", list: "See every game" };
    const sound = makeSound(); ends.push(() => sound.end());   // footsteps, and the sea outside the front door: only with the site's sound on (js/hallSound.js)
    async function openDoors() {
        step(0.04); const f = el("link"); f.rel = "stylesheet"; f.href = FONTS; if (!document.querySelector('link[href="' + FONTS + '"]')) document.head.append(f);
        const [{ openHall }, { makeBoard }] = await Promise.all([import("./hall3d.js?v=51"), import("./hallBoard.js?v=13"), o.ready()]); if (dead) return; if (over) { await over.up(); if (dead) return; } step(0.2);
        const faces = ['800 40px "Bricolage Grotesque"', '700 30px "Instrument Sans"', '500 30px "Instrument Sans"', '8px "Press Start 2P"'].map((x) => document.fonts.load(x, "A\u00D7\u00F7").catch(() => {}));
        await Promise.race([Promise.all(faces), new Promise((r) => setTimeout(r, 2500))]); if (dead) return;   // the machines' signs are painted once, so their letters come first
        you = yours(); lit = o.tg().open; fairStop(!!you && you.fair != null); layout({ depth: !!o.depth(), class: o.gate, duel: o.duel, work: !!you, path: !!(you && you.path), stats: !!you, town: !!you && !o.home, solo: o.solo ? o.solo() : [] }); you = yours(); hands(touch()); const { d, err } = o.board(); seenBoard = JSON.stringify(d || null) + err; board = makeBoard(d, err); const mine = paintOf(you), games = STOPS.filter(isGame).map((s) => ({ id: s.id, t: s.t, c: s.c }));
        const wanted = isTown() ? startOf(o.at) : null, begin = wanted && wanted.room === "ward" && closed().ward ? null : wanted; if (begin) words.textContent = begin.room === "ward" ? "Opening the Wardrobe" : "Opening the town square";
        const h = await openHall(stage, { home: !!over && o.at !== "in:zip", breathe: over ? over.breathe : null, start: begin || undefined, data: { pick: o.pick(), games, counts: signed(), open: lit, you: mine, shut: shutWas = closed() }, board, free, tier: comfort.tier, quit: () => dead, progress: (k) => step(0.25 + 0.75 * k), force: !!window.HALL_FORCE, manual: !!window.HALL_MANUAL, footstep: (k, v) => sound.step(k, v), listen: (w, k, sea) => sound.set(w, k, sea), hear: (w, k) => sound.hear(w, k),
            near(s) { root.classList.toggle("near", !!s); if (!s) { if (prompt.contains(document.activeElement)) rest(); show(prompt, false); return; } prompt.style.setProperty("--c", s.c); pname.textContent = s.id === "board" ? board.name() : s.t; pverb.textContent = s.id === "board" && !board.open ? "Take a look" : VERB[s.id] || (isTable(s) ? "Pull up a chair" : "") || brief(s.id, you, o.tg()) || "Step up and play"; show(prompt, true); say((s.kind === "door" ? "The doors to the " + pname.textContent + " are" : pname.textContent + " is") + " in front of you. " + (touch() ? "Tap" : "Press E") + " to step up."); },
            /** Through the doors: which room they are in now. */
            entered(r) {
                title.textContent = NAMES[r]; root.setAttribute("aria-label", NAMES[r]); for (const k of ["ward", "town"]) root.classList.toggle(k, r === k); if (!hall) return;   // still opening: they are told where they are at the end of that
                walking(); say(r === "hall" ? "You're back in the Arcade hall." : where(r)); if (open === "list") relist(); },
            /** They are at a door, and what is behind it is still being made. */
            opening(id) { if (!id) { show(load, false); return; } load.textContent = "Opening the " + NAMED[id] + "\u2026"; if (id === "park") say("Opening the park."); show(load, true); },
            stuck(id) { const g = going; root.classList.remove("docked"); if (g) { going = null; run(g.id, g.k); } else toast("The " + NAMED[id] + " didn't open. Check the wifi and try again."); },
            /** On the way into something, or off it. yes: "home" and "in:zip" are coming in to town, on the ferry and on the zip line. */
            diving(yes) { root.classList.toggle("diving", !!yes); if (!yes) root.classList.remove("sailing"); if (yes) { began = now(); show(panel, false); rest(); if (yes === "home") { say("The ferry is coming in to town. " + (touch() ? "Tap" : "Press any key") + " to skip ahead."); return; } if (yes === "in:zip") { say("You're riding in to town on the zip line. " + (touch() ? "Tap" : "Press any key") + " to skip ahead."); return; } if (inWard(hall.dock)) return; say((hall.dock === "zip" ? "Up the stairs, and away over the water. " : hall.dock === "ferry" ? "The ferry is leaving. " : "Opening " + stop(hall.dock).t + ". ") + (touch() ? "Tap" : "Press any key") + " to skip ahead."); } },
            leaving() { stale(); root.classList.add("docked"); show(tip, false); show(prompt, false); started = true; letGo(); shifted = now(); if (!hall.busy) { poked = shifted; return; } if (ui.contains(document.activeElement) && !open) rest(); show(panel, false); },   // jumping: you are already there, and the panel is up
            docked(id) { began = now(); if (won && won.id !== id) won = null; fresh(); hall.refit(); showPanel(id); }, undocked() { began = now(); going = null; won = null; root.classList.remove("docked"); show(panel, false); if (!open) rest(); fresh(); }, petted: follow, used: (e) => e === used,
            dockKey(e, id) { if (id !== "board" || panel.inert || open || !board.open) return false; const m = { ArrowLeft: () => board.turn(-1), ArrowRight: () => board.turn(1), ArrowUp: () => board.people(-1), ArrowDown: () => board.people(1) }[e.code]; if (!m) return false; m(); changed(); return true; },
            pressed(id, k) {   // the machine's own GO, and the desk's four buttons
                if (panel.inert || open || won) return; if (id === "board") { if (board.open) { [() => board.turn(-1), () => board.turn(1), () => board.people(-1), () => board.people(1)][k](); changed(); } return; } const b = panel.querySelector(".hl-main"); if (b) b.click(); },
            soon, blink() { blinkEl.classList.remove("go"); void blinkEl.offsetWidth; blinkEl.classList.add("go"); }, gone: (why) => fall(why) });
        if (dead) { h.stop(); return; } let how = ""; if (over) { h.sleep(true); how = await over.land(); if (dead) { h.stop(); return; } h.sleep(false); }
        hall = h; ashore(); if (window.HALL_FORCE) window.__hall = h; if (comfort.jump !== null) h.set.jump = comfort.jump; if (comfort.bob !== null) h.set.bob = comfort.bob; h.set.look = comfort.look; h.set.wide = comfort.wide;
        youWas = JSON.stringify(mine); calm(); head(); root.classList.add("ready"); wait.inert = true; ui.inert = false; if (away) { h.sleep(true); sound.rest(true); return; } fresh(); walking(); if (wanted && !begin) toast(SHUT); const fine = !wanted || hall.room === wanted.room;   // the room they were to begin in didn't open: they are in the hall, and they have been told
        if (fine && o.at !== "ward" && here(o.at)) { hall.visit(o.at, { fast: true }); return; }
        if (begin && (o.at === "in:zip" || (o.at === "in:dock" && how === "there"))) { await hall.comeIn(o.at); if (dead || !hall) return; }
        if (!started) show(tip, true); rest(); say(where(hall.room) + " " + (touch() ? "Use the pad to walk." : "Walk with the arrow keys.") + " The Game list button opens every game without walking.");
    }
    /** What a screen reader hears about the room they are in. */
    const where = (r) => ({ hall: "You're in the Arcade hall.", ward: "You're in the Wardrobe. Your character is on the stage, and the racks are round the walls.", town: "You're outside, on the town square, with the Arcade on one side and the Wardrobe on the other." + (noSea() ? " The Main Lobby is behind you as you look at the harbor." : " The dock and the ferry are down by the water, and the Main Lobby is at the other end.") + (closed().park ? "" : " Harbor Park is past the lobby, with a stand by each game.") + (here("zip") && !closed().fair ? " The zip line to the fair is at the end of the seaside walk." : "") })[r];
    /** The 3D stopped (taken away, or too slow here). Whatever was being opened still opens, on the normal page. */
    function fall(why) { const g = going, was = away; leave(why); if (g && !was) run(g.id, g.k); }
    function close() {
        if (dead) return; dead = true; ashore(); tvStop(); machine.end(); clearTimeout(toasting); ends.forEach((f) => f()); if (hall) { comfort.tier = hall.info().tier; hall.stop(); } hall = null; root.remove(); body.classList.remove("hl-on");
    }
    function leave(why) {
        if (dead) return; close(); if (!why) { const c = el("div"); c.style.cssText = "position:fixed;inset:0;z-index:55"; body.append(c); setTimeout(() => c.remove(), 420); }   // the second click of a double click on Leave lands on nothing
        o.left(why || "");
    }

    ui.inert = true; body.append(root); body.classList.add("hl-on"); head(); wait.querySelector("button").focus({ preventScroll: true });
    openDoors().catch((e) => { if (dead) return; console.warn("The hall didn't open:", e); leave("load"); });
    return { sync, close };
}
