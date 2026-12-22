/* The page around the hall: the header, the prompt, the panels, the plain list, and the moment a screen turns into a page.
   Sample data only: the hub's own made-up student and made-up leaderboards. Nothing here saves or fetches. */
import { openHall, LOOKS } from "./hall.js";
import { stop, STOPS, GAMES } from "./stations.js";
import { makeBoard } from "./board.js";
import { GOAL } from "./ball.js";
import { demoBoard } from "@repo/hubDemo.js";
import { lookOf } from "@repo/hubLook.js";
const $ = (s) => document.querySelector(s), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
const d3 = new Date(Date.now() + 3 * 864e5).toLocaleDateString("en-US", { weekday: "short" }), now = new Date(), day = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
const DATA = {
    look: lookOf("Avery B.", ""), pet: "pe-slime", pick: "blitz", classOpen: true, tokens: 42,
    work: [{ t: "Scientific notation check", ty: "Quiz", due: "Due tomorrow", go: "Start" }, { t: "Practice: 8.11 Multi-step equations", ty: "Practice", due: "Due " + d3, go: "Keep going" }],
    path: [{ t: "8.3 Integer exponents", n: "Now: warm-up for 8.5" }, { t: "8.5 Scientific notation", n: "Next" }, { t: "8.2 Irrational numbers", n: "After that" }],
    stats: [["1", "lock cracked"], ["260", "XP"], ["120", "coins to spend"], ["6", "games played"]],
};
/* What each stop says and opens. go: [button, which real screen]. */
const INFO = {
    blitz: { tag: "Facts", d: "One minute. How many facts can you get right?", facts: [["Today's pick", "Perfect squares, goal 20 a minute"], ["Your best", "New"]], go: [["Play today's set", "today"], ["Pick another set", "blitz"]] },
    golf: { tag: "Slope", d: "Type the slope that sends the ball to the flag.", facts: [["Your best", "4 in a row"]], go: [["Play", "golf"]] },
    bridge: { tag: "Equations", d: "Find the x that keeps both sides even, plank by plank.", facts: [["Your best", "New"]], go: [["Play", "bridge"]] },
    drop: { tag: "Board game", d: "Every right answer brings in the next piece. Clear rows before the stack reaches the top.", facts: [["Practice with", "Slope Golf, Balance Bridge or any Fact Blitz set"]], go: [["Play", "boards"]] },
    merge: { tag: "Board game", d: "Every right answer earns 3 slides. Join matching tiles to make bigger numbers.", facts: [["Practice with", "Slope Golf, Balance Bridge or any Fact Blitz set"]], go: [["Play", "boards"]] },
    grid: { tag: "Board game", d: "Every right answer opens a square. Use the numbers to work out which ones are safe.", facts: [["Practice with", "Slope Golf, Balance Bridge or any Fact Blitz set"]], go: [["Play", "boards"]] },
    class: { tag: "Class game", d: "Your teacher has a game open: Fact Blitz, Multiplication. Everyone starts at the same time.", facts: [["In the lobby", "14 students"]], go: [["Join", "join"]] },
    duel: { tag: "Challenge", d: "Start a Fact Blitz room, 1v1 or a group of up to 6. Classmates in your class join with your code.", facts: [], go: [["Start a room", "room"]] },
    work: { tag: "Due soon", d: "2 to do", facts: DATA.work.map((x) => [x.due, x.t]), go: [["Open My work", "work"]] },
    path: { tag: "One step at a time", d: "When you finish a step, the next one opens on its own.", facts: DATA.path.map((x) => [x.n, x.t]), go: [["Keep going", "path"]] },
    store: { tag: "Tokens", d: "Titles, auras, pets and extras for your character.", facts: [["You have", DATA.tokens + " tokens"]], go: [["Open the Store", "store"]] },
    me: { tag: "Your character", d: "Change hair, clothes, colors and more. This is you in the hall.", facts: [], go: [["Make it yours", "me"]] },
    stats: { tag: "How you're doing", d: "Locks you've cracked and what opens next.", facts: DATA.stats.map(([n, t]) => [t[0].toUpperCase() + t.slice(1), n]), go: [["Open My stats", "stats"]] },
};
/** The hub's sample leaderboards, scaled so Avery's XP is the same 260 that My stats shows. */
const sameXp = (d) => { const seen = new Set(), k = 260 / 1390; JSON.stringify(d, (key, v) => { if (v && typeof v === "object" && typeof v.xp === "number" && v.nm && !seen.has(v)) { seen.add(v); v.xp = Math.round(v.xp * k); } return v; }); return d; };
const board = makeBoard(sameXp(demoBoard({}, day))), body = document.body, ui = $("#ui"), stage = $("#stage"), panel = $("#panel"), prompt = $("#prompt"), tip = $("#tip"), live = $("#live"), sheetEl = $("#sheet"), gameEl = $("#game"); let hall = null;
const say = (t) => { live.textContent = ""; setTimeout(() => { live.textContent = t; }, 40); }, tall = matchMedia("(max-aspect-ratio:1/1)"), less = matchMedia("(prefers-reduced-motion: reduce)"), touch = () => body.classList.contains("touch");
/** Bring something in, or send it off. Off means gone for the eye, the pointer, the Tab key and a screen reader. */
const show = (e, on) => { e.classList.toggle("off", !on); e.inert = !on; }, rest = () => stage.focus({ preventScroll: true });
/** Less motion: asked for by the device, or by the student under Comfort. */
const calm = () => body.classList.toggle("calm", less.matches || !!(hall && hall.set.jump)); less.addEventListener("change", calm); calm();

/* ---------- what is going on. going: the page a push is on its way to. playing: the page that is open. won: XP just earned here.
   later: something picked while the view was still backing out, done as soon as it lands. turn: a newer choice cancels an older timer ---------- */
let going = null, playing = null, won = null, later = null, turn = 0, began = -1e9, came = -1e9;
const now0 = () => performance.now(), backing = () => !!hall && hall.inside === "out", after = (fn) => { later = fn; };

/* ---------- the panel beside whatever you walked up to ---------- */
const acts = (list) => { const f = el("div", "row"); list.forEach(([cls, t, fn]) => f.append(btn(cls, t, fn))); f.append(btn("ghost", "Step back", () => hall && hall.back())); return f; };
function boardParts() {
    const t = el("h2"), d = el("p", "d"), groups = [["Which board", () => board.picks(), () => board.pick, (k) => board.set(k)], ["Whose scores", () => board.whos(), () => board.who, (k) => board.set(null, k)]].map(([name, list, on, pick]) => {
        const w = el("div", "chips"), h = el("h3", null, name); w.setAttribute("role", "group"); w.setAttribute("aria-label", name); let was = "";
        return { h, w, sync() {   // the buttons stay the same ones, so the keyboard's place is never lost
            const all = list(), key = all.join("|"), held = w.contains(document.activeElement); if (key !== was) { was = key; w.replaceChildren(...all.map(([k, words]) => { const b = btn("chip", words, () => { pick(k); changed(); }); b.dataset.k = k; return b; })); }
            for (const b of w.children) { const yes = b.dataset.k === on(); b.classList.toggle("on", yes); b.setAttribute("aria-pressed", String(yes)); if (yes) { if (held) b.focus({ preventScroll: true }); if (w.scrollWidth > w.clientWidth) w.scrollTo({ left: b.offsetLeft - (w.clientWidth - b.offsetWidth) / 2, behavior: body.classList.contains("calm") ? "auto" : "smooth" }); } }
        } };
    });
    panel.append(el("p", "tag", "Leaderboard"), t, d); groups.forEach((g) => panel.append(g.h, g.w)); if (!touch()) panel.append(el("p", "hint", "Arrow keys work too: left and right change the board, up and down change whose scores.")); panel.append(acts([]));
    panel.sync = () => { t.textContent = board.title(); d.textContent = board.note() + "."; groups.forEach((g) => g.sync()); }; panel.sync(); return t;
}
function changed() { hall.flip(); panel.sync && panel.sync(); say(board.words()); }
/** Put a stop's words in the panel (or, right after a game, what it earned). */
function fill(id) {
    const key = id + (won ? " won " + won.xp : ""); if (panel.dataset.key === key) return; panel.dataset.key = key; const s = stop(id), i = INFO[id]; let t; panel.style.setProperty("--c", s.c); panel.className = panel.className.replace(/ (is|won)\S*/g, "") + " is-" + id + (won ? " won" : ""); panel.sync = null; panel.replaceChildren();
    if (won) { const k = won.k; t = el("h2", null, "+" + won.xp + " XP"); panel.append(el("p", "tag", s.t), t, el("p", "d", "One ticket for every XP you earned. It's already in your total."), acts([["main", "Play again", () => openGame(id, k)]])); }
    else if (id === "board") t = boardParts();
    else {
        t = el("h2", null, s.t); panel.append(el("p", "tag", i.tag), t, el("p", "d", i.d)); if (i.facts.length) { const dl = el("dl"); i.facts.forEach(([a, b]) => { const r = el("div"); r.append(el("dt", null, a), el("dd", null, b)); dl.append(r); }); panel.append(dl); }
        panel.append(acts(i.go.map(([words, k], n) => [n ? "ghost" : "main", words, () => openGame(id, k)])));
    }
    t.id = "ptitle"; panel.scrollTop = 0;
}
const aim = () => { const b = panel.querySelector(".main, .chip.on"); if (!b) return; b.focus({ preventScroll: true }); const r = b.getBoundingClientRect(), p = panel.getBoundingClientRect(); if (r.bottom > p.bottom - 6) panel.scrollTop += r.bottom - p.bottom + 12; };
function showPanel(id) { fill(id); if (panel.sync) panel.sync(); show(panel, true); if (!open) aim(); say(won ? "You earned " + won.xp + " XP." : stop(id).t + ". " + (id === "board" ? board.words() : INFO[id].d)); }

/* ---------- the real screen a stop opens ---------- */
const SHOT_WORDS = { today: "Fact Blitz: Perfect squares", blitz: "Fact Blitz sets", golf: "Slope Golf", bridge: "Balance Bridge", boards: "Board games: pick what to practice", join: "The class game", room: "Start a room", work: "My work", path: "My path", store: "The Store", me: "Make it yours", stats: "My stats" };
const PAID = [...GAMES, "duel"], SAMPLE_XP = 18, OPENING = 440, shot = $("#shot"), far = $("#far");
/** Get the page's picture ready while the view is still on its way, so it is there the moment the screen opens. */
function warm(k) { if (shot.dataset.k === k) return; shot.dataset.k = k; shot.src = SHOTS[k]; shot.alt = "Today's hub screen: " + SHOT_WORDS[k]; const paint = () => { if (shot.dataset.k === k) try { far.getContext("2d").drawImage(shot, 0, 0, far.width, far.height); } catch { /* no picture behind the picture */ } }; (shot.decode ? shot.decode() : Promise.resolve()).then(paint, paint); }
let tvEnd = 0; const tv = (name) => { clearTimeout(tvEnd); body.classList.remove("tv-in", "tv-out"); void body.offsetWidth; body.classList.add(name); tvEnd = setTimeout(() => body.classList.remove(name), OPENING + 60); };
/** Go to a stop's page: walk up if need be, move into its screen, open. Safe to ask twice, from anywhere, at any moment. */
function openGame(id, k) {
    if (playing || (hall && hall.inside === "in")) return; turn++; closeSheet(); if (backing()) { after(() => openGame(id, k)); return; }
    won = null; warm(k); show(panel, false); show(prompt, false); if (!hall) { arrive(id, k); return; } rest(); going = { id, k }; say((hall.dock === id ? "Opening " : "Walking to ") + stop(id).t + "."); hall.dive(id, () => arrive(id, k));
}
/** The screen fills the view: it becomes the page. */
function arrive(id, k) {
    if (playing) return; going = null; playing = { id, k }; came = now0(); warm(k); $("#gname").textContent = SHOT_WORDS[k]; $("#gwin").hidden = !PAID.includes(id); if (hall) { hall.refit(); hall.sleep(true); }
    body.classList.add("paged"); gameEl.classList.add("on"); gameEl.inert = false; ui.inert = stage.inert = true; tv("tv-in"); $("#gname").focus({ preventScroll: true }); say(SHOT_WORDS[k] + " is open. " + (touch() ? "Tap Back to the hall when you are done." : "Press Escape to go back to the hall."));
}
/** Leave the page the way it came. xp: what it earned (the mock-up uses a sample number), paid out in tickets. */
function closeGame(xp = 0) {
    if (!playing) return; const wait = OPENING - (now0() - came); if (wait > 0) { const me = playing; setTimeout(() => { if (playing === me) closeGame(xp); }, wait); return; }   // let it finish opening first
    const { id, k } = playing; playing = null; turn++; won = xp && hall ? { id, k, xp } : null; panel.dataset.key = ""; gameEl.classList.remove("on"); gameEl.inert = true; ui.inert = stage.inert = false; body.classList.remove("paged"); tv("tv-out");
    if (!hall) { openList(); if (xp) say("You earned " + xp + " XP."); return; }
    rest(); hall.sleep(false); hall.frame(0, 0.001, true);   // the phone may have been turned while the hall slept: measure again before the view pulls out
    hall.surface(xp, () => { if (!hall) return; const go = later; later = null; if (go) { setTimeout(go, 0); return; } hall.refit(); showPanel(id); });
    hall.frame(0, 0.001);   // the machine's own screen is behind the page before the page folds away
}

/* ---------- the drawer: the plain list, comfort, how it works ---------- */
let open = "", from = null; const opener = (k) => document.querySelector('[data-sheet="' + k + '"]');
function closeSheet(back) { if (!open) return; open = ""; show(sheetEl, false); body.classList.remove("sheeted"); document.querySelectorAll("[data-sheet]").forEach((b) => b.setAttribute("aria-expanded", "false")); if (back) { if (hall && hall.dock && !hall.busy && !panel.inert) aim(); else if (from && from.offsetParent) from.focus({ preventScroll: true }); else rest(); } if (back && !hall) openList(); }
const openList = () => { if (open !== "list") sheet("list", opener("list")); };
function sheet(k, b) {
    if (open === k) { if (hall || k !== "list") closeSheet(true); return; } open = k; from = b; document.querySelectorAll("[data-sheet]").forEach((x) => x.setAttribute("aria-expanded", String(x === b))); sheetEl.replaceChildren(); sheetEl.classList.toggle("paper", k === "how");
    const h = el("div", "shead"), t = el("h2", null, { list: "Everything in the hall", comfort: "Comfort", how: "How this works" }[k]); t.id = "stitle"; t.tabIndex = -1; h.append(t); if (hall || k !== "list") h.append(btn("x", "Close", () => closeSheet(true))); sheetEl.append(h); ({ list: listParts, comfort: comfortParts, how: howParts })[k]();
    body.classList.add("sheeted"); show(sheetEl, true); sheetEl.scrollTop = 0; h.lastChild.focus({ preventScroll: true });
}
function listParts() {
    if (hall) { const w = DATA.work[0], g = el("div", "next"), q = el("p"); q.append(el("span", null, w.due), el("b", null, w.t)); g.append(q, btn("main sm", "Follow your pet", () => { closeSheet(); follow(); })); sheetEl.append(g); }
    sheetEl.append(el("p", "d", hall ? "No walking needed. Open anything from here, or have the hall walk you there." : "The 3D hall can't run on this device right now. Everything in it is right here."));
    [["Games", GAMES], ["Play together", ["class", "duel"]], ["Your things", ["work", "path", "stats", "store", "me"]], ["Scores", ["board"]]].forEach(([name, ids]) => {
        if (!hall && ids[0] === "board") return; const ul = el("ul", "list"); sheetEl.append(el("h3", null, name), ul); ids.forEach((id) => {
            const s = stop(id), li = el("li"), n = el("b", null, s.t), r = el("span", "acts"); li.style.setProperty("--c", s.c); n.append(el("small", null, id === "board" ? "See who's on top" : INFO[id].tag + (id === DATA.pick ? ", today's pick" : "")));
            if (hall) r.append(btn("walk sm", "Walk there", () => { closeSheet(); walkTo(id); })); if (id !== "board") r.append(btn("play sm", GAMES.includes(id) ? "Play" : "Open", () => openGame(id, INFO[id].go[0][1]))); r.querySelectorAll("button").forEach((b) => b.setAttribute("aria-label", b.textContent + ": " + s.t)); li.append(n, r); ul.append(li); });
    });
}
function comfortParts() {
    const range = (id, name, lo, hi, st, v, set, words) => { const w = el("label", "rng"), i = el("input"), o = el("output"), put = () => { o.textContent = words(+i.value); i.setAttribute("aria-valuetext", words(+i.value)); i.style.setProperty("--p", ((i.value - lo) / (hi - lo)) * 100 + "%"); }; w.htmlFor = i.id = id; i.type = "range"; i.min = lo; i.max = hi; i.step = st; i.value = v; put(); i.oninput = () => { set(+i.value); put(); }; w.append(el("span", null, name), o, i); sheetEl.append(w); };
    range("c-look", "Look speed", 0.4, 1.8, 0.2, hall.set.look, (v) => { hall.set.look = v; }, (v) => Math.round(v * 100) + "%"); range("c-wide", "How wide you see", 54, 82, 2, hall.set.wide, (v) => { hall.set.wide = v; }, (v) => v + "\u00B0");
    const flip = (id, words, on, set) => { const c = el("label", "chk"), i = el("input"); i.type = "checkbox"; i.id = id; i.setAttribute("role", "switch"); i.checked = on; i.onchange = () => set(i.checked); c.append(el("span", null, words), i); sheetEl.append(c); };
    flip("c-jump", "Jump straight to things instead of gliding", hall.set.jump, (v) => { hall.set.jump = v; calm(); }); flip("c-sound", "Sound", hall.noise.on, (v) => { hall.sound(v); if (v) hall.noise.play("ready"); });
    const k = el("dl", "keys"); [[["Arrow keys"], "walk and turn"], [["A", "D"], "step to the side"], [["E"], "step up to something"], [["Esc"], "step back"]].forEach(([a, b]) => { const dt = el("dt"); a.forEach((x) => dt.append(el("kbd", null, x))); k.append(dt, el("dd", null, b)); }); if (!touch()) sheetEl.append(el("h3", null, "Keys"), k);
    sheetEl.append(el("p", "hint", "The view never bobs or shakes. If this device is set to reduce motion, jumping starts on. Sound always starts off."));
}
function howParts() {
    if (hall) sheetEl.append(looksRow()); sheetEl.append(el("p", "hint", "Paper is for the teacher. Students would never see this drawer or the paper tab."));
    if (hall) { const u = el("ul", "how"); sheetEl.append(el("h3", null, "Five things to try"), u); TRY.forEach(([a, b, go]) => { const li = el("li", "try"), q = el("p"), x = btn("pbtn", "Show me", () => { closeSheet(); rest(); demo(go); }); x.setAttribute("aria-label", "Show me: " + a); q.append(el("b", null, a), b); li.append(q, x); u.append(li); }); }
    const ul = el("ul", "how"); [["Same games, new front door.", "Every machine opens the game students already have. The rules, XP and scores don't change."], ["Walking never saves.", "Where you stand, where you look and which leaderboard you pick stay on the Chromebook. Only a finished game saves, the same one save as today."], ["The leaderboard is read, not written.", "Changing the board only changes which of the already loaded scores are shown."], ["Slow Chromebooks still work.", "The hall drops its floor shine first, then sharpness, then shadows. If that isn't enough, the student gets the plain list."]].forEach(([a, b]) => { const li = el("li"); li.append(el("b", null, a), b); ul.append(li); });
    sheetEl.append(el("h3", null, "What it does and doesn't change"), ul, el("p", "hint", "Avery and every name and score here are made up. Pressing Play shows a picture of the real screen."));
}
/* ---------- going places ---------- */
function walkTo(id) { if (backing()) { after(() => walkTo(id)); return; } if (hall.dock === id && !hall.busy) { show(panel, true); aim(); return; } won = null; rest(); say("Walking to " + stop(id).t + "."); hall.visit(id); }
function follow() { if (backing()) { after(follow); return; } if (hall.dock === "work" && !hall.busy) { aim(); return; } if (hall.dock) hall.back(); rest(); say("Following your pet to My work."); hall.lead("work"); }
/** Show one of the five, from wherever you are: let go of what you're doing, blink to the right place, then begin. */
function demo(go) { if (backing()) { after(() => demo(go)); return; } won = null; if (hall.dock) hall.back(); const me = ++turn; go((ms, fn) => setTimeout(() => { if (hall && me === turn && !hall.dock && !hall.inside) fn(); }, ms)); }
const blink = () => { const b = $("#blink"); b.classList.remove("go"); void b.offsetWidth; b.classList.add("go"); }, put = (x, z, tx, tz, pitch) => { blink(); hall.place(x, z, Math.atan2(x - tx, z - tz), pitch); };   // stand at x, z and face tx, tz
const TRY = [
    ["Fall into the game", "Pick a game and the view slowly moves into its screen. Tap or press a key to skip ahead.", () => { put(-70, -30, -246, -112); openGame("golf", "golf"); }],
    ["Machines wake up", "Walk near one and it hops, lights up and starts its demo.", (wait) => { put(...(innerWidth < innerHeight ? [28, 22, -246, -112] : [20, 60, -230, -150])); wait(500, () => hall.walk(-128, -58)); }],
    ["Tickets", "Finish a game and the machine prints one ticket for every XP.", () => { hall.visit("golf", { fast: true, then: () => setTimeout(() => { if (!hall || hall.dock !== "golf" || hall.inside) return; won = { id: "golf", k: "golf", xp: SAMPLE_XP }; panel.dataset.key = ""; hall.surface(SAMPLE_XP, () => { hall.refit(); showPanel("golf"); }); }, 0) }); }],
    ["Kick the ball", "Walk into it or tap it. Knock a machine, or find the goal.", (wait) => { put(GOAL.x + 107, GOAL.z - 374, GOAL.x + 16, GOAL.z, -0.1); hall.ball.reset(GOAL.x + 60, GOAL.z - 210); wait(900, () => hall.shoot(GOAL.x, GOAL.z)); }],
    ["Follow your pet", "Tap your pet and it leads you to what's due next.", (wait) => { put(40, 330, 0, 100); wait(500, follow); }],
];
document.querySelectorAll("[data-sheet]").forEach((b) => { b.onclick = () => { if (hall || b.dataset.sheet !== "comfort") sheet(b.dataset.sheet, b); }; });
$("#gback").onclick = () => closeGame(); $("#gwin").onclick = () => closeGame(SAMPLE_XP); prompt.onclick = () => { if (hall && hall.near) hall.visit(hall.near.id); };

/* ---------- Escape goes back one step, wherever you are. The second half of a double tap or a held key never counts ---------- */
const soon = () => now0() - began < 420;
addEventListener("keydown", (e) => {
    if (e.repeat && (e.code === "Enter" || e.code === "Space") && e.target.closest && e.target.closest("button")) { e.preventDefault(); return; }
    if (hall && hall.inside === "in") { if (e.code !== "Tab" && soon()) { e.preventDefault(); e.stopImmediatePropagation(); } return; }
    if (e.code !== "Escape") return; if (playing) { e.stopImmediatePropagation(); closeGame(); } else if (open && (hall || open !== "list")) { e.stopImmediatePropagation(); closeSheet(true); }
}, true);
sheetEl.addEventListener("keydown", (e) => {   // these keys scroll the drawer, they don't walk behind it. Set by hand, so a slow device scrolls at once
    if (e.code === "Escape") return; e.stopPropagation(); const page = sheetEl.clientHeight * 0.85, by = { ArrowDown: 56, ArrowUp: -56, PageDown: page, PageUp: -page, End: 1e5, Home: -1e5 }[e.code];
    if (by && e.target.tagName !== "INPUT" && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); sheetEl.scrollTop += by; }
});
stage.addEventListener("pointerdown", (e) => { if (hall && hall.inside === "in" && soon()) e.stopPropagation(); else if (open && hall) { e.stopPropagation(); closeSheet(); rest(); } }, true);

/* ---------- looks ---------- */
let look = Object.keys(LOOKS)[0]; function looksRow() { const r = el("div", "looks"); r.setAttribute("role", "group"); r.setAttribute("aria-label", "Looks to compare"); Object.entries(LOOKS).forEach(([k, t]) => { const b = btn("lk", t, () => setLook(k)); b.dataset.k = k; r.append(b); }); marks(r); return r; }
const marks = (r) => r.querySelectorAll(".lk").forEach((b) => { const on = b.dataset.k === look; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
function setLook(k) { if (!hall) return; if (k !== look) { look = k; hall.look(k); marks(document); say("Now showing: " + LOOKS[k] + "."); } if (open === "how" && tall.matches) closeSheet(true); }
$("#looks").replaceWith(Object.assign(looksRow(), { id: "looks" }));

/* ---------- the walking pad for touch, and how to get around ---------- */
const pad = $("#pad"), nub = pad.firstElementChild; let pid = null; const letGo = () => { pid = null; nub.style.transform = ""; if (hall) hall.stick(0, 0); }, padMove = (e) => { const r = pad.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } nub.style.transform = "translate(" + x * R * 0.55 + "px," + y * R * 0.55 + "px)"; const z = (v) => (Math.abs(v) < 0.14 ? 0 : v); if (hall) hall.stick(z(x), z(y)); };
pad.addEventListener("pointerdown", (e) => { if (pid !== null) return; pid = e.pointerId; try { pad.setPointerCapture(pid); } catch { /* fine */ } padMove(e); seen(); }); pad.addEventListener("pointermove", (e) => { if (e.pointerId === pid) padMove(e); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => pad.addEventListener(n, (e) => { if (e.pointerId === pid) letGo(); })); addEventListener("blur", letGo);
let started = false; const seen = () => { if (started) return; started = true; setTimeout(() => show(tip, false), 2600); };
function hands(on) {
    body.classList.toggle("touch", on); $("#skip").textContent = on ? "Tap to skip" : "Press any key to skip";
    tip.replaceChildren(...(on ? [["Pad", "Walk"], ["Drag", "Look"], ["Tap", "Go there"], ["Your pet", "What's due"]] : [["Arrow keys", "Walk"], ["Drag", "Look"], ["Click", "Go there"], ["Your pet", "What's due"]]).map(([a, b]) => { const li = el("li"); li.append(el("kbd", null, a), el("span", null, b)); return li; })); tip.inert = false;
}
hands(matchMedia("(pointer: coarse)").matches); addEventListener("pointerdown", (e) => { if (e.pointerType === "touch" && !touch()) hands(true); }, true);   // a Chromebook with a touch screen gets the pad at the first touch
addEventListener("keydown", seen); stage.addEventListener("pointerdown", seen);

/* ---------- open the doors ---------- */
const head = () => ui.style.setProperty("--hd", Math.ceil($(".tools").getBoundingClientRect().bottom) + "px"); new ResizeObserver(head).observe($("#top")); addEventListener("resize", head); head();   // the header can be one row or two
/** The part of the window the page leaves free for what you walked up to: measured from the real panel, so nothing is ever behind it. */
const free = () => {
    const W = innerWidth, H = innerHeight, top = $(".tools").getBoundingClientRect().bottom + 10; if (hall && hall.dock) fill(hall.dock);
    if (tall.matches) { const p = panel.offsetHeight / H; return { w: 0.96, h: Math.max(0.24, 1 - p - top / H - 0.01), x: 0, y: p - top / H }; }
    const w = panel.offsetWidth + 40; return { w: ((W - w) / W) * 0.94, h: Math.max(0.3, 1 - (top + 16) / H), x: -w / W, y: -(top - 16) / H };
};
const VERB = { board: "Change the board", me: "Step up", store: "Step up", stats: "Take a look", work: "Take a look", path: "Take a look", class: "Step up" };
async function start() {
    const fonts = ['800 40px "Bricolage Grotesque"', '700 30px "Instrument Sans"', '500 30px "Instrument Sans"', '8px "Press Start 2P"'].map((f) => document.fonts.load(f, "A\u00D7\u00F7").catch(() => {})); await Promise.race([Promise.all(fonts), new Promise((r) => setTimeout(r, 2500))]); await new Promise((r) => setTimeout(r, 30));
    try {
        const g = document.createElement("canvas").getContext("webgl2"); if (!g) throw new Error("no 3D here"); const x = g.getExtension("WEBGL_lose_context"); if (x) x.loseContext();
        hall = await openHall(stage, { data: DATA, board, free, force: !!window.HALL_FORCE, manual: !!window.HALL_MANUAL,
            near(s) { body.classList.toggle("near", !!s); if (!s) { if (prompt.contains(document.activeElement)) rest(); show(prompt, false); return; } prompt.style.setProperty("--c", s.c); $("#pname").textContent = s.t; $("#pverb").textContent = VERB[s.id] || "Step up and play"; show(prompt, true); say(s.t + " is in front of you. " + (touch() ? "Tap" : "Press E") + " to step up."); },
            diving(on) { body.classList.toggle("diving", on); if (on) { began = now0(); show(panel, false); rest(); say("Opening " + stop(hall.dock).t + ". " + (touch() ? "Tap" : "Press any key") + " to skip ahead."); } },
            goal(n) { const g = $("#goal"); g.textContent = n > 1 ? "Goal! That's " + n : "Goal!"; g.classList.remove("go"); void g.offsetWidth; g.classList.add("go"); say(g.textContent); },
            leaving() {
                turn++; body.classList.add("docked"); show(tip, false); show(prompt, false); started = true; letGo(); if (!hall.busy) return;   // jumping: you are already there, and the panel (or the page) is up
                if (ui.contains(document.activeElement) && !open) rest(); show(panel, false);
            },
            docked(id) { hall.refit(); showPanel(id); }, undocked() { going = null; won = null; body.classList.remove("docked"); show(panel, false); if (!open) rest(); },
            dockKey(e, id) { if (id !== "board" || panel.inert || open) return false; const m = { ArrowLeft: () => board.turn(-1), ArrowRight: () => board.turn(1), ArrowUp: () => board.people(-1), ArrowDown: () => board.people(1) }[e.code]; if (!m) return false; m(); changed(); return true; },
            blink, gone: flat });
        window.__hall = hall; calm(); body.classList.add("ready"); if (!started) show(tip, true);
    } catch (e) { console.error(e); flat(); }
}
/** No 3D (none to begin with, lost part way, or too slow): a picture, and the same list. Whatever was being opened still opens. */
function flat() {
    const h = hall; hall = null; later = null; turn++; if (h) h.stop(); body.classList.remove("diving", "docked", "near"); body.classList.add("ready", "flat"); $('[data-sheet="comfort"]').hidden = true; show(panel, false); show(prompt, false); show(tip, false); calm(); stage.setAttribute("aria-label", "Arcade hall. Use the Game list to open everything in it.");
    if (going) { const g = going; arrive(g.id, g.k); } else if (!playing) { open = ""; openList(); }
}
start();
